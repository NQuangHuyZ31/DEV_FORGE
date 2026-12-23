<?php

declare(strict_types=1);

namespace Modules\Database\Services;

use Illuminate\Support\Facades\Log;
use PDO;
use PDOException;
use RuntimeException;

class DatabaseConnectorService
{
    public const MAX_ROWS = 500;
    public const QUERY_TIMEOUT_MS = 10000;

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
        $driver = $cfg['driver'];
        $start = microtime(true);

        $inReadOnlyTx = false;
        try {
            if (! $allowWrite) {
                $pdo->exec($driver === 'pgsql' ? 'BEGIN READ ONLY' : 'START TRANSACTION READ ONLY');
                $inReadOnlyTx = true;
            }
            $this->applyQueryTimeout($pdo, $driver);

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
        } catch (PDOException $e) {
            Log::warning('Database Studio query error', ['driver' => $driver, 'code' => $e->getCode(), 'message' => $e->getMessage()]);
            throw new RuntimeException('Query execution failed or timed out.', 422);
        } finally {
            if ($inReadOnlyTx) {
                try {
                    $pdo->exec('ROLLBACK');
                } catch (PDOException) {
                    // Ignore rollback errors on closed connection
                }
            }
        }
    }

    private function applyQueryTimeout(PDO $pdo, string $driver): void
    {
        try {
            if ($driver === 'pgsql') {
                $pdo->exec("SET LOCAL statement_timeout = '".self::QUERY_TIMEOUT_MS."ms'");
            } else {
                $pdo->exec('SET SESSION MAX_EXECUTION_TIME = '.self::QUERY_TIMEOUT_MS);
            }
        } catch (PDOException) {
            // Ignore if server variant (e.g., older MariaDB) does not support MAX_EXECUTION_TIME
        }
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

        $host = trim((string) $cfg['host']);
        $db = (string) $cfg['database_name'];
        if (preg_match('/^[a-zA-Z0-9.\-:\[\]]+$/', $host) !== 1 || preg_match('/^[^\s;\x00-\x1F\x7F]+$/', $db) !== 1) {
            throw new RuntimeException('Invalid database host or database name format.', 422);
        }

        $ssl = (string) ($cfg['ssl_mode'] ?? 'prefer');
        $resolvedIp = $this->assertSafeHost($host);
        $isDomain = ! filter_var(trim($host, '[]'), FILTER_VALIDATE_IP);
        $mysqlHost = ($ssl === 'require' && $isDomain) ? $host : $resolvedIp;
        if (str_contains($mysqlHost, ':') && ! str_starts_with($mysqlHost, '[')) {
            $mysqlHost = "[{$mysqlHost}]";
        }
        $port = (int) $cfg['port'];

        $options = [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_TIMEOUT => 5,
        ];
        if ($driver === 'mysql') {
            if (defined('PDO::MYSQL_ATTR_LOCAL_INFILE')) {
                $options[PDO::MYSQL_ATTR_LOCAL_INFILE] = false;
            }
            if ($ssl === 'require') {
                // Enable TLS encryption without failing on managed cloud self-signed/custom CAs
                if (defined('PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT')) {
                    $options[PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT] = false;
                }
                if (defined('PDO::MYSQL_ATTR_SSL_CA') && is_file('/etc/ssl/certs/ca-certificates.crt')) {
                    $options[PDO::MYSQL_ATTR_SSL_CA] = '/etc/ssl/certs/ca-certificates.crt';
                }
            }
        }

        // For pgsql, pass both host (for TLS SNI on Neon/Supabase) and hostaddr (anti-DNS-rebinding)
        $pgsqlHostPart = $isDomain ? "host={$host};hostaddr={$resolvedIp}" : "host={$resolvedIp}";
        $dsn = $driver === 'pgsql'
            ? "pgsql:{$pgsqlHostPart};port={$port};dbname={$db};sslmode={$ssl};connect_timeout=5"
            : "mysql:host={$mysqlHost};port={$port};dbname={$db};charset=utf8mb4";

        try {
            return new PDO($dsn, $cfg['username'], $cfg['password'], $options);
        } catch (PDOException $e) {
            Log::warning('Database Studio connection error', ['driver' => $driver, 'host' => $host, 'code' => $e->getCode(), 'message' => $e->getMessage()]);
            throw new RuntimeException($this->mapSafeConnectionError($e), 422);
        }
    }

    private function mapSafeConnectionError(PDOException $e): string
    {
        $msg = strtolower($e->getMessage());
        $code = (string) $e->getCode();
        if (str_contains($msg, 'access denied') || str_contains($msg, 'password authentication failed') || in_array($code, ['1045', '28000', '28P01'], true)) {
            return 'Authentication failed: invalid username or password.';
        }
        if (str_contains($msg, 'unknown database') || str_contains($msg, 'does not exist') || in_array($code, ['1049', '3D000'], true)) {
            return 'Database does not exist on the target server.';
        }
        if (str_contains($msg, 'ssl') || str_contains($msg, 'tls')) {
            return 'SSL/TLS handshake failed. Try switching SSL mode between Prefer and Disable/Require.';
        }
        return 'Could not reach database host/port (connection refused or timed out).';
    }

    private function assertSafeHost(string $host): string
    {
        $normalized = strtolower(trim($host, "[] \t\n\r"));
        if ((bool) env('DB_STUDIO_ALLOW_PRIVATE_HOSTS', false)) {
            return $normalized;
        }
        if ($normalized === '' || $normalized === 'localhost' || $normalized === '::1') {
            throw new RuntimeException('Connecting to localhost or private hosts is blocked for security.', 422);
        }

        $ips = filter_var($normalized, FILTER_VALIDATE_IP)
            ? [$normalized]
            : $this->resolveHostIps($normalized);

        if ($ips === []) {
            throw new RuntimeException('Could not resolve database host.', 422);
        }

        foreach ($ips as $ip) {
            if (! $this->isPublicIp($ip)) {
                throw new RuntimeException('Connecting to private, loopback, or reserved IP ranges is blocked.', 422);
            }
        }

        return $ips[0];
    }

    /** @return list<string> */
    private function resolveHostIps(string $host): array
    {
        $v4 = gethostbynamel($host);
        $ips = is_array($v4) ? $v4 : [];
        if (function_exists('dns_get_record')) {
            $records = @dns_get_record($host, DNS_A | DNS_AAAA);
            if (is_array($records)) {
                foreach ($records as $rec) {
                    if (! empty($rec['ip'])) {
                        $ips[] = (string) $rec['ip'];
                    }
                }
                foreach ($records as $rec) {
                    if (! empty($rec['ipv6'])) {
                        $ips[] = (string) $rec['ipv6'];
                    }
                }
            }
        }

        return array_values(array_unique($ips));
    }

    private function isPublicIp(string $ip): bool
    {
        if (! filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
            return false;
        }
        if (str_starts_with(strtolower($ip), '::ffff:')) {
            $mapped = substr($ip, 7);
            if (filter_var($mapped, FILTER_VALIDATE_IP) && ! filter_var($mapped, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
                return false;
            }
        }

        return true;
    }
}
