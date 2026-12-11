<?php

declare(strict_types=1);

namespace Modules\Core\Attributes;

use Attribute;

/**
 * Optional HTTP method and middleware policy for dynamically routed controllers and actions.
 */
#[Attribute(Attribute::TARGET_CLASS | Attribute::TARGET_METHOD)]
final class RoutePolicy
{
    /**
     * @param  list<string>  $methods  Allowed HTTP verbs (e.g. ['GET', 'POST']). Empty allows any verb.
     * @param  list<string>  $middleware  Laravel middleware aliases or classes to apply.
     */
    public function __construct(
        public readonly array $methods = [],
        public readonly array $middleware = [],
    ) {}
}
