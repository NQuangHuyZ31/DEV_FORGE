<?php

declare(strict_types=1);

namespace Tests\Unit\Core;

use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\Validator;
use Modules\Core\Http\Requests\ApiFormRequest;
use Symfony\Component\HttpFoundation\Response;
use Tests\TestCase;

class ApiFormRequestTest extends TestCase
{
    public function test_failed_validation_throws_standardized_422_json_envelope(): void
    {
        $request = new class extends ApiFormRequest
        {
            public function rules(): array
            {
                return ['email' => ['required', 'email']];
            }

            public function triggerFailure(Validator|\Illuminate\Contracts\Validation\Validator $validator): never
            {
                $this->failedValidation($validator);
            }
        };

        $validator = Validator::make(['email' => 'not-an-email'], $request->rules());

        try {
            $request->triggerFailure($validator);
            $this->fail('Expected HttpResponseException was not thrown.');
        } catch (HttpResponseException $e) {
            $response = $e->getResponse();
            $payload = json_decode((string) $response->getContent(), true);

            $this->assertSame(Response::HTTP_UNPROCESSABLE_ENTITY, $response->getStatusCode());
            $this->assertFalse($payload['success']);
            $this->assertSame('Validation failed', $payload['message']);
            $this->assertArrayHasKey('email', $payload['errors']);
        }
    }
}
