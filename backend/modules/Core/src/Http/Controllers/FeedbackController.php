<?php

declare(strict_types=1);

namespace Modules\Core\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Modules\Core\Attributes\RoutePolicy;
use Modules\Core\Http\Requests\SubmitFeedbackRequest;
use Modules\Core\Services\FeedbackService;
use Symfony\Component\HttpFoundation\Response;

/**
 * Public feedback/support submission and authenticated user ticket history.
 */
class FeedbackController extends BaseController
{
    public function __construct(
        private readonly FeedbackService $feedback,
    ) {}

    #[RoutePolicy(methods: ['POST'], middleware: ['throttle:10,1'])]
    public function submit(SubmitFeedbackRequest $request): JsonResponse
    {
        $user = Auth::guard('api')->user();
        $created = $this->feedback->submit(
            $user instanceof User ? $user : null,
            $request->validated(),
            $request->userAgent(),
        );

        return $this->respondSuccess($created, 'Feedback submitted successfully', Response::HTTP_CREATED);
    }

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function myTickets(Request $request): JsonResponse
    {
        return $this->withAuthenticatedUser($request, fn (User $user): JsonResponse => $this->respondSuccess(
            $this->feedback->listForUser($user),
            'My feedback tickets loaded',
        ));
    }
}
