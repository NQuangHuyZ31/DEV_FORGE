<?php

declare(strict_types=1);

namespace Modules\Ai\Services\Drivers;

use Psr\Http\Message\StreamInterface;

/**
 * Shared SSE line reader for streaming AI provider HTTP responses.
 */
final class SseStreamReader
{
    /**
     * @param  callable(array<string, mixed>): void  $onJsonEvent
     */
    public static function readJsonEvents(StreamInterface $body, callable $onJsonEvent): void
    {
        $buffer = '';

        while (! $body->eof()) {
            $chunk = $body->read(1024);
            if ($chunk === '') {
                continue;
            }
            $buffer .= str_replace("\r\n", "\n", $chunk);

            while (($pos = strpos($buffer, "\n")) !== false) {
                $line = trim(substr($buffer, 0, $pos));
                $buffer = substr($buffer, $pos + 1);
                if (! str_starts_with($line, 'data:')) {
                    continue;
                }
                $data = trim(substr($line, 5));
                if ($data === '' || $data === '[DONE]') {
                    continue;
                }
                $decoded = json_decode($data, true);
                if (is_array($decoded)) {
                    $onJsonEvent($decoded);
                }
            }
        }
    }
}
