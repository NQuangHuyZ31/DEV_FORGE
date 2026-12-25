<?php

declare(strict_types=1);

return [
    'http_timeout' => (int) env('INTEGRATIONS_HTTP_TIMEOUT', 15),

    'cloud_storage_providers' => ['aws_s3', 'cloudinary', 'google_drive'],
    'deploy_providers' => ['vercel', 'netlify', 'cloudflare_pages'],
    'other_providers' => ['github'],
    'allowed_mime_types' => [
        'image/png', 'image/jpeg', 'image/webp', 'image/gif',
        'image/avif', 'image/svg+xml', 'image/x-icon', 'image/vnd.microsoft.icon',
        'application/octet-stream',
    ],

    'github' => [
        'base_url' => rtrim((string) env('GITHUB_API_BASE_URL', 'https://api.github.com'), '/'),
    ],

    'cloudinary' => [
        'base_url' => rtrim((string) env('CLOUDINARY_API_BASE_URL', 'https://api.cloudinary.com/v1_1'), '/'),
    ],

    'deploy' => [
        'vercel_base_url' => rtrim((string) env('VERCEL_API_BASE_URL', 'https://api.vercel.com'), '/'),
        'netlify_base_url' => rtrim((string) env('NETLIFY_API_BASE_URL', 'https://api.netlify.com/api/v1'), '/'),
        'cloudflare_base_url' => rtrim((string) env('CLOUDFLARE_API_BASE_URL', 'https://api.cloudflare.com/client/v4'), '/'),
    ],
];
