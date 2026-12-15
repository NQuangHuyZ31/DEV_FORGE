<?php

declare(strict_types=1);

namespace Modules\Regex\Services;

use App\Models\User;
use Modules\Regex\Models\RegexPreset;
use Modules\Regex\Repositories\Interfaces\RegexPresetRepositoryInterface;

class RegexPresetService
{
    public function __construct(
        private readonly RegexPresetRepositoryInterface $repository,
    ) {}

    /**
     * @return array<int, array<string, mixed>>
     */
    public function listForUser(User $user): array
    {
        return $this->repository
            ->getForUser($user->id)
            ->map(fn (RegexPreset $p): array => $this->formatPreset($p))
            ->all();
    }

    /**
     * @param array<string, mixed> $validated
     * @return array<string, mixed>
     */
    public function savePreset(User $user, array $validated): array
    {
        $saved = $this->repository->savePreset(
            $user->id,
            [
                'name' => trim((string) $validated['name']),
                'category' => (string) ($validated['category'] ?? 'custom'),
                'pattern' => (string) $validated['pattern'],
                'flags' => (string) ($validated['flags'] ?? 'g'),
                'description' => trim((string) ($validated['description'] ?? '')),
                'sample_text' => (string) ($validated['sample_text'] ?? ''),
            ],
            isset($validated['id']) ? (int) $validated['id'] : null,
        );

        return $this->formatPreset($saved);
    }

    public function deletePreset(User $user, int $presetId): bool
    {
        $preset = $this->repository->findForUser($user->id, $presetId);
        if (! $preset instanceof RegexPreset) {
            return false;
        }

        $this->repository->deletePreset($preset);

        return true;
    }

    /**
     * @return array<string, mixed>
     */
    private function formatPreset(RegexPreset $preset): array
    {
        return [
            'id' => (string) $preset->id,
            'name' => $preset->name,
            'category' => $preset->category,
            'pattern' => $preset->pattern,
            'flags' => $preset->flags,
            'description' => $preset->description ?? '',
            'sampleText' => $preset->sample_text ?? '',
            'isCustom' => true,
        ];
    }
}
