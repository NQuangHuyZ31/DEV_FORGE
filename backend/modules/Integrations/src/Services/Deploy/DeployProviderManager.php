<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Deploy;

use RuntimeException;

/**
 * Resolves deploy hosting drivers by provider key.
 */
class DeployProviderManager
{
    /** @var array<string, DeployDriverInterface> */
    private array $drivers;

    public function __construct(
        VercelDeployDriver $vercel,
        NetlifyDeployDriver $netlify,
        CloudflarePagesDriver $cloudflarePages,
    ) {
        $this->drivers = [
            $vercel->provider() => $vercel,
            $netlify->provider() => $netlify,
            $cloudflarePages->provider() => $cloudflarePages,
        ];
    }

    public function supports(string $provider): bool
    {
        return isset($this->drivers[$provider]);
    }

    public function driver(string $provider): DeployDriverInterface
    {
        if (! isset($this->drivers[$provider])) {
            throw new RuntimeException("Unsupported deploy provider: {$provider}.", 422);
        }

        return $this->drivers[$provider];
    }
}
