<?php

namespace App\Http\Middleware\Financial;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use App\Exceptions\Financial\InvalidIpAddressException;

class IPWhitelistMiddleware
{
    /**
     * Handle an incoming request.
     *
     * @param  \Illuminate\Http\Request  $request
     * @param  \Closure  $next
     * @return \Symfony\Component\HttpFoundation\Response
     */
    public function handle(Request $request, Closure $next): Response
    {
        // Se estiver em ambiente local/sandbox e configurado para bypassar
        if (config('app.env') === 'local' || config('app.env') === 'testing') {
            $bypassInDev = filter_var(
                \App\Models\Setting::getValue('bypass_ip_whitelist', config('financial.bypass_ip_whitelist_in_dev', true), 'financial'),
                FILTER_VALIDATE_BOOLEAN
            );
            if ($bypassInDev) {
                return $next($request);
            }
        }

        $clientIp = $request->ip();
        $whitelistedIpsRaw = \App\Models\Setting::getValue('webhook_whitelisted_ips', null, 'financial');
        $whitelistedIps = $whitelistedIpsRaw 
            ? array_filter(explode(',', $whitelistedIpsRaw)) 
            : config('financial.webhook_whitelisted_ips', []);

        if (empty($whitelistedIps)) {
            $whitelistedIps = ['127.0.0.1', '::1'];
        }

        // Verifica correspondência direta ou por blocos CIDR
        if (!in_array($clientIp, $whitelistedIps) && !$this->ipInCidrList($clientIp, $whitelistedIps)) {
            throw new InvalidIpAddressException("Unauthorized client IP: {$clientIp}");
        }

        return $next($request);
    }

    /**
     * Verifica se o IP pertence a alguma faixa CIDR da lista.
     */
    private function ipInCidrList(string $ip, array $cidrs): bool
    {
        foreach ($cidrs as $cidr) {
            if (strpos($cidr, '/') !== false) {
                if ($this->ipInCidr($ip, $cidr)) {
                    return true;
                }
            }
        }
        return false;
    }

    /**
     * Valida correspondência de IP com máscara CIDR.
     */
    private function ipInCidr(string $ip, string $cidr): bool
    {
        list($subnet, $bits) = explode('/', $cidr);
        $ipLong = ip2long($ip);
        $subnetLong = ip2long($subnet);
        
        if ($ipLong === false || $subnetLong === false) {
            return false;
        }

        $mask = -1 << (32 - $bits);
        $subnetLong &= $mask;
        return ($ipLong & $mask) == $subnetLong;
    }
}
