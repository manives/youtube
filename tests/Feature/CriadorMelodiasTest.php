<?php

namespace Tests\Feature;

use Tests\TestCase;
use Illuminate\Support\Facades\Route;

class CriadorMelodiasTest extends TestCase
{
    /**
     * Testa acesso não autenticado é redirecionado para o login
     */
    public function test_guest_is_redirected_to_login()
    {
        $response = $this->get('/ferramentas/criador-melodias');
        $response->assertRedirect('/login');
    }

    /**
     * Testa se as rotas do Criador de Melodias estão registradas corretamente
     */
    public function test_criador_melodias_routes_are_registered()
    {
        $this->assertTrue(Route::has('ferramentas.criador-melodias.index'));
        $this->assertTrue(Route::has('ferramentas.criador-melodias.analyze'));
        $this->assertTrue(Route::has('ferramentas.criador-melodias.record-to-midi'));
        $this->assertTrue(Route::has('ferramentas.criador-melodias.harmonize'));
        $this->assertTrue(Route::has('ferramentas.criador-melodias.download'));
        $this->assertTrue(Route::has('dashboard.criador-melodias'));
        $this->assertTrue(Route::has('admin.ferramentas.criador-melodias'));
    }
}
