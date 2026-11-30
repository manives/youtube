<?php

namespace Tests\Feature;

use Tests\TestCase;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

class LoginRolePreselectionTest extends TestCase
{
    use RefreshDatabase;

    public function test_default_login_route_renders_compositor_and_login_view(): void
    {
        $response = $this->get('/login');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Auth/Login')
            ->where('initial_view', 'login')
            ->where('auth_role', 'compositor')
        );
    }

    public function test_login_with_role_cantor_preselects_cantor_and_opens_register(): void
    {
        $response = $this->get('/login?role=cantor');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Auth/Login')
            ->where('initial_view', 'register')
            ->where('auth_role', 'cantor')
        );
    }

    public function test_login_with_role_produtor_preselects_produtor_and_opens_register(): void
    {
        $response = $this->get('/login?role=produtor');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Auth/Login')
            ->where('initial_view', 'register')
            ->where('auth_role', 'produtor')
        );
    }

    public function test_login_with_role_cantor_and_explicit_login_tab_keeps_login_view(): void
    {
        $response = $this->get('/login?role=cantor&tab=login');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Auth/Login')
            ->where('initial_view', 'login')
            ->where('auth_role', 'cantor')
        );
    }

    public function test_cadastrar_route_preserves_role_param(): void
    {
        $response = $this->get('/cadastrar?role=cantor');

        $response->assertRedirect('/login?tab=register&role=cantor');
    }

    public function test_cadastro_route_preserves_role_param(): void
    {
        $response = $this->get('/cadastro?role=produtor');

        $response->assertRedirect('/login?tab=register&role=produtor');
    }

    public function test_public_contract_view_contains_profile_emphasis_and_role_buttons(): void
    {
        $dummyContrato = new \stdClass();
        $dummyContrato->id = 999;
        $dummyContrato->token_publico = 'dummy-token';
        $dummyContrato->acesso_token = 'dummy-token';
        $dummyContrato->titulo = 'Música Teste';
        $dummyContrato->nome_completo_parte = 'Artista Teste';
        $dummyContrato->status = 'assinado';
        $dummyContrato->created_at = now();
        $dummyContrato->updated_at = now();
        $dummyContrato->percentual_retencao = 0;
        $dummyContrato->valor_total = 100;
        $dummyContrato->pdf_path = null;
        $dummyContrato->compositores = collect([]);
        $dummyContrato->status_assinatura = 'concluido';
        $dummyContrato->ip_assinatura = '127.0.0.1';
        $dummyContrato->data_assinatura = now();

        $view = view('contratos.public.visualizar', [
            'contrato' => $dummyContrato,
            'nome_musica' => 'Música Teste',
            'cedente_artistico' => 'Compositor Teste',
            'cedente_nome_completo' => 'Compositor Teste da Silva',
            'isPdfOnly' => false,
            'canSign' => false,
        ])->render();

        $this->assertStringContainsString('Selecione seu perfil e crie sua conta na compositor.top', $view);
        $this->assertStringContainsString('Escolha o seu perfil e gerencie todos os seus contratos de licenciamento', $view);
        $this->assertStringContainsString('/login?role=cantor', $view);
        $this->assertStringContainsString('+ Cantor', $view);
        $this->assertStringContainsString('/login?role=produtor', $view);
        $this->assertStringContainsString('+ Produtor', $view);
        $this->assertStringContainsString('Acessar Minha Conta', $view);
    }

    public function test_liberafacil_route_returns_ok_and_contratos_licenciamento_redirects_301(): void
    {
        $response = $this->get('/liberafacil');
        $response->assertStatus(200);

        $redirectResponse = $this->get('/contratos-licenciamento');
        $redirectResponse->assertStatus(301);
        $redirectResponse->assertRedirect('/liberafacil');
    }

    public function test_hitmaker_application_and_landing_routes(): void
    {
        $hitmakerApp = $this->get('/hitmaker');
        $hitmakerApp->assertStatus(200);

        $hitmakerLanding = $this->get('/criar-video-para-musica');
        $hitmakerLanding->assertStatus(200);
    }
}
