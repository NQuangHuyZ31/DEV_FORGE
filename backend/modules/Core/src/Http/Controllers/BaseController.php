<?php

declare(strict_types=1);

namespace Modules\Core\Http\Controllers;

use App\Http\Controllers\Controller;
use Modules\Core\Traits\ApiResponseTrait;

/**
 * Base controller extended by all DevForge module controllers.
 */
abstract class BaseController extends Controller
{
    use ApiResponseTrait;
}
