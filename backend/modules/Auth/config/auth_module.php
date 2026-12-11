<?php

declare(strict_types=1);

return [
    'two_factor_enabled' => filter_var(env('AUTH_2FA_ENABLED', true), FILTER_VALIDATE_BOOL),
    'jwt_secret' => env('JWT_SECRET', env('APP_KEY')),
    'jwt_ttl' => (int) env('JWT_TTL', 60),
    'jwt_refresh_ttl' => (int) env('JWT_REFRESH_TTL', 10080),
    'two_factor_challenge_ttl' => (int) env('JWT_2FA_TTL', 5),
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:5173'),
];
