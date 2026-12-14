<?php

declare(strict_types=1);

namespace Modules\Core\Routing;

use Illuminate\Contracts\Container\Container;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Pipeline\Pipeline;
use Illuminate\Routing\MiddlewareNameResolver;
use Illuminate\Routing\Router;
use Illuminate\Support\Str;
use Modules\Core\Attributes\RoutePolicy;
use Modules\Core\Http\Controllers\BaseController;
use Modules\Core\Http\Controllers\DynamicRouteController;
use ReflectionClass;
use ReflectionMethod;
use ReflectionNamedType;
use Symfony\Component\HttpFoundation\Response;

/**
 * Resolves and dispatches /api/{module}/{controller}/{action?}/{params?} to modular BaseControllers.
 */
class DynamicModuleRouter
{
    private const SEGMENT_PATTERN = '/^[a-zA-Z0-9-]+$/';

    public function __construct(
        private readonly Container $container,
    ) {}

    public function dispatch(
        Request $request,
        string $module,
        string $controller,
        ?string $action = null,
        ?string $params = null,
    ): Response {
        if (! $this->isValidSegment($module) || ! $this->isValidSegment($controller)) {
            return $this->errorResponse('Route not found.', Response::HTTP_NOT_FOUND);
        }

        if ($action !== null && $action !== '' && ! $this->isValidSegment($action)) {
            return $this->errorResponse('Route not found.', Response::HTTP_NOT_FOUND);
        }

        $controllerClass = sprintf(
            'Modules\\%s\\Http\\Controllers\\%sController',
            Str::studly($module),
            Str::studly($controller),
        );

        if (! $this->isAllowedController($controllerClass)) {
            return $this->errorResponse('Controller not found.', Response::HTTP_NOT_FOUND);
        }

        $method = $this->resolveActionMethod($controllerClass, $action);
        if ($method === null) {
            return $this->errorResponse('Action not found.', Response::HTTP_NOT_FOUND);
        }

        $policy = $this->resolvePolicy($controllerClass, $method);
        if ($policy['methods'] !== [] && ! in_array(strtoupper($request->method()), $policy['methods'], true)) {
            return $this->errorResponse('Method not allowed.', Response::HTTP_METHOD_NOT_ALLOWED);
        }

        $boundParams = $this->bindRouteParameters($method, $params);
        if ($boundParams === null) {
            return $this->errorResponse('Missing required route parameter.', Response::HTTP_BAD_REQUEST);
        }

        $target = fn (Request $req) => $this->container->call(
            [$this->container->make($controllerClass), $method->getName()],
            $boundParams,
        );

        if ($policy['middleware'] === []) {
            return $target($request);
        }

        $router = $this->container->make(Router::class);
        $resolvedMiddleware = array_map(
            static fn (string $name): string|\Closure => MiddlewareNameResolver::resolve(
                $name,
                $router->getMiddleware(),
                $router->getMiddlewareGroups(),
            ),
            $policy['middleware'],
        );

        return (new Pipeline($this->container))
            ->send($request)
            ->through($resolvedMiddleware)
            ->then($target);
    }

    private function isValidSegment(string $segment): bool
    {
        return preg_match(self::SEGMENT_PATTERN, $segment) === 1;
    }

    private function isAllowedController(string $controllerClass): bool
    {
        if (! class_exists($controllerClass) || $controllerClass === DynamicRouteController::class) {
            return false;
        }

        $reflection = new ReflectionClass($controllerClass);

        return ! $reflection->isAbstract() && $reflection->isSubclassOf(BaseController::class);
    }

    private function resolveActionMethod(string $controllerClass, ?string $action): ?ReflectionMethod
    {
        $candidates = ($action === null || $action === '')
            ? ['index', '__invoke']
            : [Str::camel($action)];

        foreach ($candidates as $candidate) {
            if (! method_exists($controllerClass, $candidate)) {
                continue;
            }

            $method = new ReflectionMethod($controllerClass, $candidate);
            if ($this->isSafeActionMethod($method)) {
                return $method;
            }
        }

        return null;
    }

    private function isSafeActionMethod(ReflectionMethod $method): bool
    {
        if (! $method->isPublic() || $method->isStatic()) {
            return false;
        }

        $name = $method->getName();
        if (str_starts_with($name, '__') && $name !== '__invoke') {
            return false;
        }

        if (! $method->getDeclaringClass()->isSubclassOf(BaseController::class)) {
            return false;
        }

        if ($name === 'index' || $name === '__invoke') {
            return true;
        }

        return $method->getAttributes(RoutePolicy::class) !== []
            || $method->getDeclaringClass()->getAttributes(RoutePolicy::class) !== [];
    }

    /**
     * @return array{methods: list<string>, middleware: list<string>}
     */
    private function resolvePolicy(string $controllerClass, ReflectionMethod $method): array
    {
        $classReflection = new ReflectionClass($controllerClass);
        $methods = [];
        $middleware = [];

        foreach ($classReflection->getAttributes(RoutePolicy::class) as $attr) {
            $policy = $attr->newInstance();
            $middleware = array_merge($middleware, $policy->middleware);
            if ($policy->methods !== []) {
                $methods = array_map('strtoupper', $policy->methods);
            }
        }

        foreach ($method->getAttributes(RoutePolicy::class) as $attr) {
            $policy = $attr->newInstance();
            $middleware = array_merge($middleware, $policy->middleware);
            if ($policy->methods !== []) {
                $methods = array_map('strtoupper', $policy->methods);
            }
        }

        return [
            'methods' => array_values(array_unique($methods)),
            'middleware' => array_values(array_unique($middleware)),
        ];
    }

    /**
     * @return array<string, string>|null
     */
    private function bindRouteParameters(ReflectionMethod $method, ?string $rawParams): ?array
    {
        $segments = ($rawParams !== null && $rawParams !== '')
            ? array_values(array_filter(explode('/', $rawParams), static fn (string $s): bool => $s !== ''))
            : [];

        $bound = [];
        $segmentIndex = 0;

        foreach ($method->getParameters() as $parameter) {
            $type = $parameter->getType();
            if ($type instanceof ReflectionNamedType && ! $type->isBuiltin()) {
                continue;
            }

            if (array_key_exists($segmentIndex, $segments)) {
                $bound[$parameter->getName()] = $segments[$segmentIndex];
                $segmentIndex++;
                continue;
            }

            if (! $parameter->isOptional()) {
                return null;
            }
        }

        return $bound;
    }

    private function errorResponse(string $message, int $status): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => $message,
        ], $status);
    }
}
