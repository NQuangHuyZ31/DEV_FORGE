<?php

declare(strict_types=1);

namespace Modules\Core\Http\Controllers;

use Illuminate\Http\Request;
use Modules\Core\Routing\DynamicModuleRouter;
use Symfony\Component\HttpFoundation\Response;

/**
 * Catch-all API controller dispatching /api/{module}/{controller}/{action?}/{params?} requests.
 */
class DynamicRouteController extends BaseController
{
    public function __construct(
        private readonly DynamicModuleRouter $router,
    ) {}

    public function __invoke(
        Request $request,
        string $module,
        string $controller,
        ?string $action = null,
        ?string $params = null,
    ): Response {
        return $this->router->dispatch($request, $module, $controller, $action, $params);
    }
}
