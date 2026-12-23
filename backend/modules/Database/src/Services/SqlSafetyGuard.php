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
        '/\blo_(import|export)\s*\(/i',
        '/\bdblink(_exec|_connect)?\s*\(/i',
        '/\b(sleep|benchmark|pg_sleep)\s*\(/i',
        '/\bselect\b[\s\S]*\binto\b/i',
    ];

    private const WRITE_KEYWORDS = '/\b(insert|update|delete|merge|upsert|replace|create|alter|drop|truncate|grant|revoke|call|do|exec|execute)\b/i';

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
                throw new RuntimeException('Query contains forbidden file/system or blocking operations.', 422);
            }
        }

        $firstToken = strtoupper(strtok(ltrim($stripped), " \t\n\r(") ?: '');
        $readOnlyStarters = ['SELECT', 'WITH', 'SHOW', 'DESCRIBE', 'DESC', 'EXPLAIN'];
        if (! $allowWrite && (! in_array($firstToken, $readOnlyStarters, true) || preg_match(self::WRITE_KEYWORDS, $stripped) === 1)) {
            throw new RuntimeException('Only read-only queries (SELECT, WITH, SHOW, DESCRIBE, EXPLAIN) are allowed in safe mode.', 422);
        }

        if ($allowWrite && preg_match('/\b(drop\s+database|drop\s+schema|grant|revoke|create\s+user|alter\s+user)\b/i', $stripped) === 1) {
            throw new RuntimeException('Administrative DDL statements are blocked.', 422);
        }

        return $sql;
    }

    private static function stripCommentsAndStrings(string $sql): string
    {
        $out = preg_replace('/\/\*[\s\S]*?\*\//', ' ', $sql) ?? $sql;
        $out = preg_replace('/(--|#).*$/m', ' ', $out) ?? $out;
        // Strip PostgreSQL dollar-quoted strings ($tag$...$tag$ or $$...$$)
        $out = preg_replace('/\$([a-zA-Z_][a-zA-Z0-9_]*)?\$[\s\S]*?\$\1\$/', "''", $out) ?? $out;
        // Strip escaped-quote single/double-quoted literals
        $out = preg_replace("/'(?:\\\\.|''|[^'\\\\])*'/", "''", $out) ?? $out;
        $out = preg_replace('/"(?:\\\\.|""|[^"\\\\])*"/', '""', $out) ?? $out;

        return trim($out);
    }
}
