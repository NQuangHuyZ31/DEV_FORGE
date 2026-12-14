<?php

declare(strict_types=1);

namespace Tests\Feature;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Modules\Core\Attributes\RoutePolicy;
use Modules\Core\Http\Controllers\BaseController;
use Modules\Core\Http\Requests\ApiFormRequest;
use Tests\TestCase;

class DynamicRoutingTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        if (! class_exists('Modules\\Demo\\Http\\Controllers\\SampleItemController')) {
            eval(<<<'PHP'
namespace Modules\Demo\Http\Requests {
    use Modules\Core\Http\Requests\ApiFormRequest;

    class CreateItemRequest extends ApiFormRequest
    {
        public function rules(): array
        {
            return ['title' => ['required', 'string', 'min:3']];
        }
    }
}

namespace Modules\Demo\Http\Controllers {
    use Illuminate\Http\JsonResponse;
    use Illuminate\Http\Request;
    use Modules\Core\Attributes\RoutePolicy;
    use Modules\Core\Http\Controllers\BaseController;
    use Modules\Demo\Http\Requests\CreateItemRequest;

    class SampleItemController extends BaseController
    {
        public function index(): JsonResponse
        {
            return $this->respondSuccess(['action' => 'index'], 'Index ok');
        }

        #[RoutePolicy(methods: ['GET'])]
        public function showDetail(Request $request, string $id, string $slug = 'default'): JsonResponse
        {
            return $this->respondSuccess([
                'id' => $id,
                'slug' => $slug,
                'query' => $request->query('q'),
            ], 'Detail ok');
        }

        #[RoutePolicy(methods: ['POST'])]
        public function store(CreateItemRequest $request): JsonResponse
        {
            return $this->respondSuccess($request->validated(), 'Created ok', 201);
        }

        #[RoutePolicy(middleware: ['auth:api'])]
        public function secret(): JsonResponse
        {
            return $this->respondSuccess(['secret' => true]);
        }

        protected function internalHelper(): string
        {
            return 'hidden';
        }

        public function unannotatedHelper(): string
        {
            return 'should-not-be-exposed';
        }
    }
}
PHP);
        }
    }

    public function test_dynamic_route_dispatches_invokable_and_module_actions(): void
    {
        $this->getJson('/api/core/health')
            ->assertOk()
            ->assertJsonPath('data.status', 'ok');

        $this->getJson('/api/auth/auth/config')
            ->assertOk()
            ->assertJsonPath('message', 'Auth configuration');

        $this->getJson('/api/demo/sample-item')
            ->assertOk()
            ->assertJsonPath('data.action', 'index');
    }

    public function test_dynamic_route_binds_kebab_action_params_and_di_request(): void
    {
        $this->getJson('/api/demo/sample-item/show-detail/42/my-slug?q=hello')
            ->assertOk()
            ->assertJson([
                'success' => true,
                'data' => [
                    'id' => '42',
                    'slug' => 'my-slug',
                    'query' => 'hello',
                ],
            ]);

        $this->getJson('/api/demo/sample-item/show-detail')
            ->assertStatus(400)
            ->assertJsonPath('success', false);
    }

    public function test_dynamic_route_runs_form_request_validation_and_route_policy(): void
    {
        $this->getJson('/api/demo/sample-item/store')
            ->assertStatus(405);

        $this->postJson('/api/demo/sample-item/store', ['title' => 'ab'])
            ->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonStructure(['errors' => ['title']]);

        $this->postJson('/api/demo/sample-item/store', ['title' => 'Valid Title'])
            ->assertStatus(201)
            ->assertJsonPath('data.title', 'Valid Title');

        $this->getJson('/api/demo/sample-item/secret')
            ->assertStatus(401);
    }

    public function test_dynamic_route_blocks_non_public_and_framework_methods(): void
    {
        $this->getJson('/api/demo/sample-item/internal-helper')->assertStatus(404);
        $this->getJson('/api/demo/sample-item/unannotated-helper')->assertStatus(404);
        $this->getJson('/api/demo/sample-item/call-action')->assertStatus(404);
        $this->getJson('/api/core/dynamic-route')->assertStatus(404);
        $this->getJson('/api/unknown/missing/action')->assertStatus(404);
    }
}
