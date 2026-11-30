<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AppVersionTest extends TestCase
{
    use RefreshDatabase;
    /**
     * Testa o endpoint público /version.json.
     */
    public function test_version_json_endpoint_returns_valid_payload_and_no_cache_headers(): void
    {
        $response = $this->get('/version.json');

        $response->assertStatus(200);
        $response->assertHeader('Content-Type', 'application/json; charset=utf-8');
        
        $cacheControl = $response->headers->get('Cache-Control');
        $this->assertStringContainsString('no-cache', $cacheControl);
        $this->assertStringContainsString('no-store', $cacheControl);
        $this->assertStringContainsString('must-revalidate', $cacheControl);

        $response->assertJsonStructure([
            'version',
            'build',
            'timestamp',
            'time',
        ]);

        $data = $response->json();
        $this->assertNotEmpty($data['version']);
        $this->assertNotEmpty($data['build']);
    }

    /**
     * Testa o endpoint alternativo /api/version.
     */
    public function test_api_version_endpoint_returns_valid_payload(): void
    {
        $response = $this->get('/api/version');

        $response->assertStatus(200);
        $response->assertJsonStructure([
            'version',
            'build',
            'timestamp',
            'time',
        ]);
    }
}
