<?php

declare(strict_types=1);

namespace Modules\Database\Services;

use App\Models\User;
use Illuminate\Support\Facades\Crypt;
use Modules\Database\Models\DbConnection;
use Modules\Database\Repositories\Interfaces\DatabaseConnectionRepositoryInterface;
use RuntimeException;

class DatabaseService
{
    public function __construct(
        private readonly DatabaseConnectionRepositoryInterface $repository,
        private readonly DatabaseConnectorService $connector,
    ) {}

    /** @return list<array<string, mixed>> */
    public function listConnections(User $user): array
    {
        return $this->repository->listForUser((int) $user->id)
            ->map(fn (DbConnection $c): array => $this->format($c))
            ->values()
            ->all();
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public function saveConnection(User $user, array $payload): array
    {
        $id = isset($payload['id']) && $payload['id'] ? (int) $payload['id'] : null;
        $attributes = [
            'name' => (string) $payload['name'],
            'driver' => (string) $payload['driver'],
            'host' => (string) $payload['host'],
            'port' => (int) $payload['port'],
            'database_name' => (string) $payload['database_name'],
            'username' => (string) $payload['username'],
            'ssl_mode' => (string) ($payload['ssl_mode'] ?? 'prefer'),
        ];

        $password = isset($payload['password']) ? (string) $payload['password'] : '';
        if ($id === null || $password !== '') {
            $attributes['encrypted_password'] = Crypt::encryptString($password);
        }

        return $this->format($this->repository->saveForUser((int) $user->id, $id, $attributes));
    }

    public function deleteConnection(User $user, int $id): void
    {
        if (! $this->repository->deleteForUser((int) $user->id, $id)) {
            throw new RuntimeException('Connection not found.', 404);
        }
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array{ok: bool, latency_ms: int, server_version: string}
     */
    public function testConnection(User $user, array $payload): array
    {
        if (! empty($payload['connection_id'])) {
            return $this->connector->testConnection($this->resolveConfig($user, (int) $payload['connection_id']));
        }

        return $this->connector->testConnection([
            'driver' => (string) $payload['driver'],
            'host' => (string) $payload['host'],
            'port' => (int) $payload['port'],
            'database_name' => (string) $payload['database_name'],
            'username' => (string) $payload['username'],
            'password' => (string) ($payload['password'] ?? ''),
            'ssl_mode' => (string) ($payload['ssl_mode'] ?? 'prefer'),
        ]);
    }

    /** @return list<array{name: string, type: string}> */
    public function listTables(User $user, int $connectionId): array
    {
        return $this->connector->listTables($this->resolveConfig($user, $connectionId));
    }

    /** @return list<array{name: string, data_type: string, nullable: bool, default: string|null}> */
    public function listColumns(User $user, int $connectionId, string $table): array
    {
        return $this->connector->listColumns($this->resolveConfig($user, $connectionId), $table);
    }

    /** @return array{columns: list<string>, rows: list<array<string, mixed>>, row_count: int, duration_ms: int, truncated: bool} */
    public function executeQuery(User $user, int $connectionId, string $sql, bool $allowWrite = false): array
    {
        return $this->connector->executeQuery($this->resolveConfig($user, $connectionId), $sql, $allowWrite);
    }

    /** @return array{driver: string, host: string, port: int, database_name: string, username: string, password: string, ssl_mode: string} */
    private function resolveConfig(User $user, int $connectionId): array
    {
        $conn = $this->repository->findForUser((int) $user->id, $connectionId);
        if (! $conn) {
            throw new RuntimeException('Database connection not found.', 404);
        }

        return [
            'driver' => $conn->driver,
            'host' => $conn->host,
            'port' => (int) $conn->port,
            'database_name' => $conn->database_name,
            'username' => $conn->username,
            'password' => Crypt::decryptString($conn->encrypted_password),
            'ssl_mode' => $conn->ssl_mode,
        ];
    }

    /** @return array<string, mixed> */
    private function format(DbConnection $c): array
    {
        return [
            'id' => (int) $c->id,
            'name' => $c->name,
            'driver' => $c->driver,
            'host' => $c->host,
            'port' => (int) $c->port,
            'database_name' => $c->database_name,
            'username' => $c->username,
            'ssl_mode' => $c->ssl_mode,
            'has_password' => $c->encrypted_password !== '',
        ];
    }
}
