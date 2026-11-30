<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use App\Services\ConsentService;
use Illuminate\Support\Facades\View;

class CheckConsent
{
    protected $consentService;

    public function __construct(ConsentService $consentService)
    {
        $this->consentService = $consentService;
    }

    public function handle(Request $request, Closure $next)
    {
        // Get current consent based on session or user
        $consent = $this->consentService->getCurrentConsent();

        // Share with all views
        View::share('consent', $consent);

        return $next($request);
    }
}
