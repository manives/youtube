<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Illuminate\Support\Facades\Cookie;

class CaptureReferral
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->has('ref')) {
            // Regra do "Primeiro Clique Vale" (First Click Wins)
            // O cookie só será gravado se o computador ainda não possuir outro gravado nos últimos 15 dias
            if (!$request->hasCookie('referral_id')) {
                $referrerId = $request->query('ref');
                
                // Store referral ID in a cookie for 15 days (matching business rule)
                Cookie::queue('referral_id', $referrerId, 60 * 24 * 15);
                
                \Log::info("Referral captured from URL (First Click Wins): User ID {$referrerId}");
            } else {
                \Log::info("Referral link clicked, but user already has a referrer. Ignored new ref: " . $request->query('ref'));
            }
        }

        return $next($request);
    }
}
