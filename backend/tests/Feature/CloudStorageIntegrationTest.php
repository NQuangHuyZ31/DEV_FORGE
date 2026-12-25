<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Http;
use Mockery;
use Modules\Auth\Services\JwtTokenService;
use Modules\Integrations\Services\CloudStorage\AwsS3Driver;
use Tests\TestCase;

class CloudStorageIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private function authHeader(User $user): array
    {
        $token = app(JwtTokenService::class)->issueToken($user, 'access')['token'];

        return ['Authorization' => "Bearer {$token}"];
    }

    public function test_guest_cannot_access_cloud_storage_endpoints(): void
    {
        $this->getJson('/api/integrations/cloud-storage/images')->assertUnauthorized();
        $this->postJson('/api/integrations/cloud-storage/upload', [])->assertUnauthorized();
    }

    public function test_user_can_connect_cloudinary_upload_image_list_and_delete_isolated_by_user(): void
    {
        Http::fake([
            'https://api.cloudinary.com/v1_1/demo-cloud/resources/image*' => Http::response(['resources' => []], 200),
            'https://api.cloudinary.com/v1_1/demo-cloud/image/upload' => Http::response([
                'public_id' => 'devforge/banner-1',
                'secure_url' => 'https://res.cloudinary.com/demo-cloud/image/upload/devforge/banner-1.png',
                'bytes' => 2048,
            ], 200),
            'https://api.cloudinary.com/v1_1/demo-cloud/image/destroy' => Http::response(['result' => 'ok'], 200),
        ]);

        $owner = User::factory()->create();
        $otherUser = User::factory()->create();

        $connect = $this->withHeaders($this->authHeader($owner))
            ->postJson('/api/integrations/integration/connect', [
                'provider' => 'cloudinary',
                'credentials' => [
                    'api_key' => '123456789012345',
                    'api_secret' => 'super-secret-value',
                ],
                'config' => [
                    'cloud_name' => 'demo-cloud',
                    'folder' => 'devforge',
                ],
            ]);

        $connect->assertOk()
            ->assertJsonPath('data.provider', 'cloudinary')
            ->assertJsonPath('data.account_username', 'demo-cloud');

        $status = $this->withHeaders($this->authHeader($owner))
            ->getJson('/api/integrations/integration/status')
            ->assertOk();
        $this->assertStringNotContainsString('super-secret-value', (string) $status->getContent());

        $upload = $this->withHeaders($this->authHeader($owner))
            ->post('/api/integrations/cloud-storage/upload', [
                'provider' => 'cloudinary',
                'file' => UploadedFile::fake()->image('banner.png', 1920, 1080),
                'width' => 1920,
                'height' => 1080,
            ]);

        $upload->assertCreated()
            ->assertJsonPath('data.provider', 'cloudinary')
            ->assertJsonPath('data.url', 'https://res.cloudinary.com/demo-cloud/image/upload/devforge/banner-1.png')
            ->assertJsonPath('data.width', 1920)
            ->assertJsonPath('data.height', 1080);

        $imageId = (int) $upload->json('data.id');

        $this->withHeaders($this->authHeader($owner))
            ->getJson('/api/integrations/cloud-storage/images')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        Auth::forgetGuards();

        $this->withHeaders($this->authHeader($otherUser))
            ->getJson('/api/integrations/cloud-storage/images')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->withHeaders($this->authHeader($otherUser))
            ->deleteJson('/api/integrations/cloud-storage/destroy', ['id' => $imageId])
            ->assertNotFound();

        Auth::forgetGuards();

        $this->withHeaders($this->authHeader($owner))
            ->deleteJson('/api/integrations/cloud-storage/destroy', ['id' => $imageId])
            ->assertOk();

        $this->assertDatabaseCount('saved_cloud_images', 0);
    }

    public function test_user_can_connect_aws_s3_and_upload_image(): void
    {
        $s3Mock = Mockery::mock(AwsS3Driver::class)->makePartial();
        $s3Mock->shouldReceive('provider')->andReturn('aws_s3');
        $s3Mock->shouldReceive('verify')->once()->andReturn([
            'account_label' => 'my-assets (ap-southeast-1)',
            'metadata' => [
                'region' => 'ap-southeast-1',
                'bucket' => 'my-assets',
                'prefix' => 'devforge',
                'endpoint' => null,
                'public_url' => null,
            ],
        ]);
        $s3Mock->shouldReceive('upload')->once()->andReturn([
            'bucket' => 'my-assets',
            'object_key' => 'devforge/2026/12/photo.webp',
            'url' => 'https://my-assets.s3.ap-southeast-1.amazonaws.com/devforge/2026/12/photo.webp',
            'filename' => 'photo.webp',
            'mime_type' => 'image/webp',
            'size_bytes' => 4096,
        ]);
        $this->app->instance(AwsS3Driver::class, $s3Mock);

        $user = User::factory()->create();

        $this->withHeaders($this->authHeader($user))
            ->postJson('/api/integrations/integration/connect', [
                'provider' => 'aws_s3',
                'credentials' => [
                    'access_key_id' => 'AKIAIOSFODNN7EXAMPLE',
                    'secret_access_key' => 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
                ],
                'config' => [
                    'region' => 'ap-southeast-1',
                    'bucket' => 'my-assets',
                    'prefix' => 'devforge',
                ],
            ])
            ->assertOk()
            ->assertJsonPath('data.provider', 'aws_s3')
            ->assertJsonPath('data.account_username', 'my-assets (ap-southeast-1)');

        $this->withHeaders($this->authHeader($user))
            ->post('/api/integrations/cloud-storage/upload', [
                'provider' => 'aws_s3',
                'file' => UploadedFile::fake()->image('photo.png', 800, 600),
            ])
            ->assertCreated()
            ->assertJsonPath('data.url', 'https://my-assets.s3.ap-southeast-1.amazonaws.com/devforge/2026/12/photo.webp');
    }

    public function test_user_can_presign_and_confirm_direct_upload_for_s3_and_cloudinary(): void
    {
        Http::fake([
            'https://api.cloudinary.com/v1_1/demo-cloud/resources/image*' => Http::response(['resources' => []], 200),
        ]);

        $user = User::factory()->create();
        $headers = $this->authHeader($user);

        // Connect Cloudinary
        $this->withHeaders($headers)
            ->postJson('/api/integrations/integration/connect', [
                'provider' => 'cloudinary',
                'credentials' => ['api_key' => '1234567890', 'api_secret' => 'secret-xyz'],
                'config' => ['cloud_name' => 'demo-cloud', 'folder' => 'devforge'],
            ])
            ->assertOk();

        // Presign Cloudinary
        $presign = $this->withHeaders($headers)
            ->postJson('/api/integrations/cloud-storage/presign', [
                'provider' => 'cloudinary',
                'filename' => 'direct-4k.png',
                'mime_type' => 'image/png',
                'size_bytes' => 15_728_640,
            ]);

        $presign->assertOk()
            ->assertJsonPath('data.method', 'POST')
            ->assertJsonPath('data.upload_url', 'https://api.cloudinary.com/v1_1/demo-cloud/image/upload')
            ->assertJsonStructure(['data' => ['fields' => ['api_key', 'timestamp', 'signature', 'folder']]]);

        // Confirm direct upload
        $this->withHeaders($headers)
            ->postJson('/api/integrations/cloud-storage/confirm', [
                'provider' => 'cloudinary',
                'bucket' => 'demo-cloud',
                'object_key' => 'devforge/direct-4k',
                'url' => 'https://res.cloudinary.com/demo-cloud/image/upload/devforge/direct-4k.png',
                'filename' => 'direct-4k.png',
                'mime_type' => 'image/png',
                'size_bytes' => 15_728_640,
                'width' => 3840,
                'height' => 2160,
            ])
            ->assertCreated()
            ->assertJsonPath('data.width', 3840)
            ->assertJsonPath('data.height', 2160);
    }

    public function test_user_can_bulk_delete_own_saved_cloud_images(): void
    {
        Http::fake([
            'https://api.cloudinary.com/v1_1/demo-cloud/resources/image*' => Http::response(['resources' => []], 200),
            'https://api.cloudinary.com/v1_1/demo-cloud/image/destroy' => Http::response(['result' => 'ok'], 200),
        ]);

        $user = User::factory()->create();
        $headers = $this->authHeader($user);

        $this->withHeaders($headers)
            ->postJson('/api/integrations/integration/connect', [
                'provider' => 'cloudinary',
                'credentials' => ['api_key' => '1234567890', 'api_secret' => 'secret-xyz'],
                'config' => ['cloud_name' => 'demo-cloud', 'folder' => 'devforge'],
            ])
            ->assertOk();

        $ids = [];
        foreach (['one.png', 'two.png'] as $name) {
            $res = $this->withHeaders($headers)
                ->postJson('/api/integrations/cloud-storage/confirm', [
                    'provider' => 'cloudinary',
                    'bucket' => 'demo-cloud',
                    'object_key' => "devforge/{$name}",
                    'url' => "https://res.cloudinary.com/demo-cloud/image/upload/devforge/{$name}",
                    'filename' => $name,
                    'mime_type' => 'image/png',
                    'size_bytes' => 1024,
                ])
                ->assertCreated();
            $ids[] = (int) $res->json('data.id');
        }

        $this->withHeaders($headers)
            ->postJson('/api/integrations/cloud-storage/bulk-destroy', ['ids' => $ids])
            ->assertOk()
            ->assertJsonPath('data.deleted', 2);

        $this->assertDatabaseCount('saved_cloud_images', 0);
    }

    public function test_user_can_fetch_cloud_storage_stats_and_files(): void
    {
        Http::fake([
            'https://api.cloudinary.com/v1_1/demo-cloud/usage' => Http::response([
                'plan' => 'Free',
                'storage' => ['usage' => 2048, 'limit' => 26843545600],
                'bandwidth' => ['usage' => 4096],
                'credits' => ['usage' => 0.1],
                'resources' => 1,
            ], 200),
            'https://api.cloudinary.com/v1_1/demo-cloud/resources/image*' => Http::response([
                'resources' => [
                    [
                        'public_id' => 'devforge/hero',
                        'format' => 'png',
                        'bytes' => 2048,
                        'secure_url' => 'https://res.cloudinary.com/demo-cloud/image/upload/devforge/hero.png',
                        'created_at' => '2026-12-25T00:00:00Z',
                    ],
                ],
            ], 200),
        ]);

        $user = User::factory()->create();
        $headers = $this->authHeader($user);

        $this->withHeaders($headers)
            ->postJson('/api/integrations/integration/connect', [
                'provider' => 'cloudinary',
                'credentials' => ['api_key' => '1234567890', 'api_secret' => 'secret-xyz'],
                'config' => ['cloud_name' => 'demo-cloud', 'folder' => 'devforge'],
            ])
            ->assertOk();

        $this->withHeaders($headers)
            ->getJson('/api/integrations/cloud-storage/stats?provider=cloudinary')
            ->assertOk()
            ->assertJsonPath('data.provider', 'cloudinary')
            ->assertJsonPath('data.used_bytes', 2048)
            ->assertJsonPath('data.quota_bytes', 26843545600)
            ->assertJsonPath('data.files.0.object_key', 'devforge/hero')
            ->assertJsonPath('data.files.0.name', 'hero.png');
    }

    public function test_google_drive_browse_includes_virtual_shared_and_computers_folders(): void
    {
        Http::fake([
            'https://oauth2.googleapis.com/token' => Http::response(['access_token' => 'tok-123'], 200),
            'https://www.googleapis.com/drive/v3/about*' => Http::response([
                'user' => ['emailAddress' => 'demo@gmail.com'],
            ], 200),
            'https://www.googleapis.com/drive/v3/files*' => Http::response([
                'files' => [
                    ['id' => 'f1', 'name' => 'My Folder', 'mimeType' => 'application/vnd.google-apps.folder'],
                ],
            ], 200),
        ]);

        $user = User::factory()->create();
        $headers = $this->authHeader($user);

        $this->withHeaders($headers)
            ->postJson('/api/integrations/integration/connect', [
                'provider' => 'google_drive',
                'credentials' => [
                    'client_id' => 'cid',
                    'client_secret' => 'csec',
                    'refresh_token' => 'rtok',
                ],
                'config' => ['root_folder_id' => 'root'],
            ])
            ->assertOk();

        $this->withHeaders($headers)
            ->postJson('/api/integrations/cloud-storage/browse', [
                'provider' => 'google_drive',
                'folder' => '',
            ])
            ->assertOk()
            ->assertJsonPath('data.folders.0.path', '__shared_with_me__')
            ->assertJsonPath('data.folders.1.path', '__computers__')
            ->assertJsonPath('data.folders.2.path', 'f1');
    }
}
