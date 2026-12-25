<?php

declare(strict_types=1);

namespace Modules\Auth\Resources;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Explicit API representation of an authenticated user (never exposes secrets).
 *
 * @mixin User
 */
class UserResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'role' => $this->role ?? 'user',
            'avatar' => $this->avatar,
            'two_factor_enabled' => $this->two_factor_confirmed_at !== null,
            'two_factor_feature_enabled' => (bool) config('auth_module.two_factor_enabled', true),
            'has_google' => $this->google_id !== null,
            'has_password' => $this->password !== null,
            'ui_preferences' => $this->ui_preferences,
        ];
    }
}
