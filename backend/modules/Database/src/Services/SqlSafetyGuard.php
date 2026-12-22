<?php

declare(strict_types=1);

namespace Modules\Database\Services;

use RuntimeException;

class SqlSafetyGuard
{
    private const FORBIDDEN_PATTERNS = [
        '/\binto\s+outfile\b/i',
        '/\binto\s+dumpfile\b/i',
        '/\bload_file\s*\(/i',
        '/\bload\s+data\b/i',
        '/\bcopy\b[\s\S]*\b(from|to)\b/i',
        '/\bpg_read_file\s*\(/i',
        '/\bpg_write_file\s*\(/i',
        '/\bpg_execute_server_program\b/i',
    ];

    public static function assertSafeQuery(string $rawSql, bool $allowWrite = false): string
    {
        $sql = trim($rawSql);
        if ($sql === '') {
            throw new RuntimeException('SQL query cannot be empty.', 422);
        }

        // Remove single trailing semicolon
        $sql = rtrim($sql, " \t\n\r;");
        if ($sql === '') {
            throw new RuntimeException('SQL query cannot be empty.', 422);
        }

        // Strip SQL comments and string literals before checking semicolons/keywords
        $stripped = self::stripCommentsAndStrings($sql);
        if (str_contains($stripped, ';')) {
            throw new RuntimeException('Multiple SQL statements are not allowed.', 422);
        }

        foreach (self::FORBIDDEN_PATTERNS as $pattern) {
            if (preg_match($pattern, $stripped) === 1) {
                throw new RuntimeException('Query contains forbidden file/system operations.', 422);
            }
        }

        $firstToken = strtoupper(strtok(ltrim($stripped), " \t\n\r(") ?: '');
        $readOnlyStarters = ['SELECT', 'WITH', 'SHOW', 'DESCRIBE', 'DESC', 'EXPLAIN'];
        if (! $allowWrite && ! in_array($firstToken, $readOnlyStarters, true)) {
            throw new RuntimeException('Only read-only queries (SELECT, WITH, SHOW, DESCRIBE, EXPLAIN) are allowed in safe mode.', 422);
        }

        if ($allowWrite && preg_match('/\b(drop\s+database|drop\s+schema|grant|revoke|create\s+user|alter\s+user)\b/i', $stripped) === 1) {
            throw new RuntimeException('Administrative DDL statements are blocked.', 422);
        }

        return $sql;
    }

    private static function stripCommentsAndStrings(string $sql): string
    {
        // Remove block comments, line comments, and quoted string contents
        $out = preg_replace('/\/\*[\s\S]*?\*\//', ' ', $sql) ?? $sql;
        $out = preg_replace('/(--|#).*$/m', ' ', $out) ?? $out;
        $out = preg_replace("/'(?:''|[^'])*'/", "''", $out) ?? $out;

        return trim($out);
    }
}
