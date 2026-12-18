<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Connectors;

use Modules\Integrations\Services\Providers\GitHub\GitHubApiService;

/**
 * Verifies GitHub Personal Access Tokens and prepares connection metadata.
 */
class GitHubConnector implements IntegrationConnectorInterface
{
    public function __construct(
        private readonly GitHubApiService $githubApi,
    ) {}

    public function supports(string $provider): bool
    {
        return $provider === 'github';
    }

    public function connect(string $provider, array $payload): array
    {
        $token = (string) ($payload['token'] ?? '');
        $profile = $this->githubApi->verifyToken($token);

        return [
            'secret' => $token,
            'account_username' => $profile['login'] ?? null,
            'metadata' => [
                'avatar_url' => $profile['avatar_url'] ?? null,
                'name' => $profile['name'] ?? null,
            ],
        ];
    }
}
