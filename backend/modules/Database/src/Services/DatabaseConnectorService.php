<?php

declare(strict_types=1);

namespace Modules\Database\Services;

use PDO;
use PDOException;
use RuntimeException;

class DatabaseConnectorService
{
    public const MAX_ROWS = 500;

    /**
     * @param  array{driver: string, host: string, port: int, database_name: string, username: string, password: string, ssl_mode?: string}  $cfg
     * @return array{ok: bool, latency_ms: int, server_version: string}
     */
    public function testConnection(array $cfg): array
    {
        $start = microtime(true);
        $pdo = $this->connect($cfg);
        $version = (string) ($pdo->getAttribute(PDO::ATTR_SERVER_VERSION) ?: 'unknown');

        return [
            'ok' => true,
            'latency_ms' => (int) round((microtime(true) - $start) * 1000),
            'server_version' => $version,
        ];
    }

    /**
     * @param  array{driver: string, host: string, port: int, database_name: string, username: string, password: string, ssl_mode?: string}  $cfg
     * @return list<array{name: string, type: string}>
     */
    public function listTables(array $cfg): array
    {
        $pdo = $this->connect($cfg);
        $sql = $cfg['driver'] === 'pgsql'
            ? "SELECT table_name AS name, table_type AS type FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name"
            : 'SELECT table_name AS name, table_type AS type FROM information_schema.tables WHERE table_schema = DATABASE() ORDER BY table_name';

        $stmt = $pdo->query($sql);
        $rows = $stmt ? $stmt->fetchAll(PDO::FETCH_ASSOC) : [];

        return array_values(array_map(static fn (array $r): array => [
            'name' => (string) ($r['name'] ?? $r['NAME'] ?? ''),
            'type' => (string) ($r['type'] ?? $r['TYPE'] ?? 'BASE TABLE'),
        ], $rows));
    }

    /**
     * @param  array{driver: string, host: string, port: int, database_name: string, username: string, password: string, ssl_mode?: string}  $cfg
     * @return list<array{name: string, data_type: string, nullable: bool, default: string|null}>
     */
    public function listColumns(array $cfg, string $table): array
    {
        if (! preg_match('/^[a-zA-Z0-9_]+$/', $table)) {
            throw new RuntimeException('Invalid table name.', 422);
        }
        $pdo = $this->connect($cfg);
        $sql = $cfg['driver'] === 'pgsql'
            ? "SELECT column_name AS name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_schema = 'public' AND table_name = :tbl ORDER BY ordinal_position"
            : 'SELECT column_name AS name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = :tbl ORDER BY ordinal_position';

        $stmt = $pdo->prepare($sql);
        $stmt->execute(['tbl' => $table]);

        return array_values(array_map(static fn (array $r): array => [
            'name' => (string) ($r['name'] ?? $r['NAME'] ?? ''),
            'data_type' => (string) ($r['data_type'] ?? $r['DATA_TYPE'] ?? ''),
            'nullable' => strtoupper((string) ($r['is_nullable'] ?? $r['IS_NULLABLE'] ?? 'NO')) === 'YES',
            'default' => isset($r['column_default']) ? (string) $r['column_default'] : null,
        ], $stmt->fetchAll(PDO::FETCH_ASSOC)));
    }

    /**
     * @param  array{driver: string, host: string, port: int, database_name: string, username: string, password: string, ssl_mode?: string}  $cfg
     * @return array{columns: list<string>, rows: list<array<string, mixed>>, row_count: int, duration_ms: int, truncated: bool}
     */
    public function executeQuery(array $cfg, string $rawSql, bool $allowWrite = false): array
    {
        $sql = SqlSafetyGuard::assertSafeQuery($rawSql, $allowWrite);
        $pdo = $this->connect($cfg);
        $start = microtime(true);

        $stmt = $pdo->query($sql);
        if (! $stmt) {
            throw new RuntimeException('Query execution failed.', 422);
        }

        $rows = [];
        $truncated = false;
        if ($stmt->columnCount() > 0) {
            while (($row = $stmt->fetch(PDO::FETCH_ASSOC)) !== false) {
                if (count($rows) >= self::MAX_ROWS) {
                    $truncated = true;
                    break;
                }
                $rows[] = $row;
            }
            $columns = $rows !== []
                ? array_map('strval', array_keys($rows[0]))
                : array_map(static fn (int $i): string => (string) ($stmt->getColumnMeta($i)['name'] ?? "col_{$i}"), range(0, $stmt->columnCount() - 1));
            $rowCount = count($rows);
        } else {
            $columns = ['affected_rows'];
            $affected = $stmt->rowCount();
            $rows = [['affected_rows' => $affected]];
            $rowCount = $affected;
        }

        return [
            'columns' => array_values($columns),
            'rows' => $rows,
            'row_count' => $rowCount,
            'duration_ms' => (int) round((microtime(true) - $start) * 1000),
            'truncated' => $truncated,
        ];
    }

    /**
     * @param  array{driver: string, host: string, port: int, database_name: string, username: string, password: string, ssl_mode?: string}  $cfg
     */
    private function connect(array $cfg): PDO
    {
        $driver = $cfg['driver'];
        if (! in_array($driver, ['mysql', 'pgsql'], true)) {
            throw new RuntimeException('Only mysql and pgsql drivers are supported.', 422);
        }
        $this->assertSafeHost($cfg['host']);

        $host = $cfg['host'];
        $port = (int) $cfg['port'];
        $db = $cfg['database_name'];
        $ssl = (string) ($cfg['ssl_mode'] ?? 'prefer');

        $options = [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_TIMEOUT => 5,
        ];

        $dsn = $driver === 'pgsql'
            ? "pgsql:host={$host};port={$port};dbname={$db};sslmode={$ssl};connect_timeout=5"
            : "mysql:host={$host};port={$port};dbname={$db};charset=utf8mb4";

        try {
            return new PDO($dsn, $cfg['username'], $cfg['password'], $options);
        } catch (PDOException $e) {
            throw new RuntimeException('Database connection failed: '.$e->getMessage(), 422);
        }
    }

    private function assertSafeHost(string $host): void
    {
        if ((bool) env('DB_STUDIO_ALLOW_PRIVATE_HOSTS', false)) {
            return;
        }
        $normalized = strtolower(trim($host, "[] \t\n\r"));
        if ($normalized === '' || $normalized === 'localhost' || $normalized === '::1') {
            throw new RuntimeException('Connecting to localhost or private hosts is blocked for security.', 422);
        }
        $ips = filter_var($normalized, FILTER_VALIDATE_IP) ? [$normalized] : (gethostbynamel($normalized) ?: []);
        if ($ips === []) {
            throw new RuntimeException('Could not resolve database host.', 422);
        }
        foreach ($ips as $ip) {
            if (! filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
                throw new RuntimeException('Connecting to private, loopback, or reserved IP ranges is blocked.', 422);
            }
        }
    }
}
