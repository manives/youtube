<?php

namespace App\Http\Controllers;

use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Foundation\Validation\ValidatesRequests;
use Illuminate\Routing\Controller as BaseController;

class Controller extends BaseController
{
    use AuthorizesRequests, ValidatesRequests;

    public function __construct()
    {
        // Prevenir cache em TODOS os ambientes (incluindo produção)
        $this->middleware(function ($request, $next) {
            $response = $next($request);
            
            if (method_exists($response, 'header')) {
                $response->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
                $response->header('Pragma', 'no-cache');
                $response->header('Expires', 'Sun, 02 Jan 1990 00:00:00 GMT');
                $response->header('X-App-Version', config('app.version', '1.0.0'));
                $response->header('X-Deploy-Timestamp', time());
            }
            
            return $response;
        });
    }
}
