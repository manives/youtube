<?php

namespace App\Http\Controllers;

use App\Models\ComposerLandpage;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class PwaController extends Controller
{
    /**
     * Manifest do Escritório Virtual.
     */
    public function escritorioManifest()
    {
        $manifest = [
            'id' => '/escritorio-virtual',
            'name' => 'Escritório Virtual',
            'short_name' => 'Escritório Virtual',
            'start_url' => '/escritorio-virtual',
            'scope' => '/',
            'display' => 'standalone',
            'display_override' => ['standalone', 'minimal-ui'],
            'handle_links' => 'preferred',
            'launch_handler' => [
                'client_mode' => ['focus-existing', 'auto'],
            ],
            'background_color' => '#ffffff',
            'theme_color' => '#744BD4',
            'orientation' => 'portrait',
            'icons' => [
                [
                    'src' => '/images/icons/icon-escritorio-192.png',
                    'sizes' => '192x192',
                    'type' => 'image/png',
                    'purpose' => 'any',
                ],
                [
                    'src' => '/images/icons/icon-escritorio-512.png',
                    'sizes' => '512x512',
                    'type' => 'image/png',
                    'purpose' => 'any',
                ],
            ],
            'related_applications' => [
                [
                    'platform' => 'webapp',
                    'url' => url('/manifest-escritorio.json'),
                    'id' => '/escritorio-virtual',
                ],
            ],
        ];

        return response()->json($manifest, 200, [
            'Content-Type' => 'application/manifest+json; charset=utf-8',
            'Cache-Control' => 'public, max-age=3600',
        ]);
    }

    /**
     * Manifest contextual da Vitrine Virtual vinculado à Vitrine Pública que originou a instalação.
     */
    public function vitrineManifest(Request $request, string $slug)
    {
        $cleanSlug = trim($slug);

        $manifest = [
            'id' => '/p/' . $cleanSlug,
            'name' => 'Vitrine Virtual',
            'short_name' => 'Vitrine Virtual',
            'start_url' => '/p/' . $cleanSlug,
            'scope' => '/p/' . $cleanSlug,
            'display' => 'standalone',
            'display_override' => ['standalone', 'minimal-ui'],
            'handle_links' => 'preferred',
            'launch_handler' => [
                'client_mode' => ['focus-existing', 'auto'],
            ],
            'background_color' => '#ffffff',
            'theme_color' => '#744BD4',
            'orientation' => 'portrait',
            'icons' => [
                [
                    'src' => '/images/icons/icon-vitrine-192.png',
                    'sizes' => '192x192',
                    'type' => 'image/png',
                    'purpose' => 'any',
                ],
                [
                    'src' => '/images/icons/icon-vitrine-512.png',
                    'sizes' => '512x512',
                    'type' => 'image/png',
                    'purpose' => 'any',
                ],
            ],
            'related_applications' => [
                [
                    'platform' => 'webapp',
                    'url' => url('/p/' . $cleanSlug . '/manifest.json'),
                    'id' => '/p/' . $cleanSlug,
                ],
            ],
        ];

        return response()->json($manifest, 200, [
            'Content-Type' => 'application/manifest+json; charset=utf-8',
            'Cache-Control' => 'public, max-age=3600',
        ]);
    }

    /**
     * Entrega do Service Worker do Escritório Virtual.
     */
    public function swEscritorio()
    {
        $path = public_path('sw-escritorio.js');
        if (!file_exists($path)) {
            abort(404, 'Service Worker do Escritório não encontrado.');
        }

        return response()->file($path, [
            'Content-Type' => 'application/javascript; charset=utf-8',
            'Service-Worker-Allowed' => '/',
            'Cache-Control' => 'no-cache, no-store, must-revalidate',
        ]);
    }

    /**
     * Entrega do Service Worker da Vitrine Virtual.
     */
    public function swVitrine()
    {
        $path = public_path('sw-vitrine.js');
        if (!file_exists($path)) {
            abort(404, 'Service Worker da Vitrine não encontrado.');
        }

        return response()->file($path, [
            'Content-Type' => 'application/javascript; charset=utf-8',
            'Service-Worker-Allowed' => '/',
            'Cache-Control' => 'no-cache, no-store, must-revalidate',
        ]);
    }
}
