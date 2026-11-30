<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Models\User;
use App\Models\Role;
use Illuminate\Foundation\Testing\RefreshDatabase;

class RegistrationPhoneValidationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        foreach (['compositor', 'artista', 'cantor', 'editora', 'produtor', 'admin'] as $slug) {
            Role::firstOrCreate(
                ['slug' => $slug],
                ['name' => ucfirst($slug), 'active' => true, 'is_system' => true]
            );
        }
    }
    private function generateValidCpf(): string
    {
        $n = [];
        for ($i = 0; $i < 9; $i++) {
            $n[] = rand(0, 9);
        }

        $d1 = 0;
        for ($i = 0; $i < 9; $i++) {
            $d1 += $n[$i] * (10 - $i);
        }
        $d1 = 11 - ($d1 % 11);
        $d1 = ($d1 >= 10) ? 0 : $d1;
        $n[] = $d1;

        $d2 = 0;
        for ($i = 0; $i < 10; $i++) {
            $d2 += $n[$i] * (11 - $i);
        }
        $d2 = 11 - ($d2 % 11);
        $d2 = ($d2 >= 10) ? 0 : $d2;
        $n[] = $d2;

        return implode('', $n);
    }

    public function test_editora_registration_rejects_number_starting_with_one(): void
    {
        // Caso do screenshot: (55) 10990-1111
        $response = $this->postJson('/hitmaker/auth/register', [
            'is_editora'            => true,
            'razao_social'          => 'Minha Editora Musical LTDA',
            'nome_fantasia'         => 'Minha Editora',
            'cnpj'                  => '12.345.678/0001-90',
            'name'                  => 'Carlos Diretor',
            'phone'                 => '+5555109901111',
            'email'                 => 'contato@minhaeditora.com.br',
            'password'              => 'senha1234',
            'password_confirmation' => 'senha1234',
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['phone']);
        $this->assertStringContainsString('deve iniciar com o dígito 9', $response->json('errors.phone.0'));
    }

    public function test_editora_registration_rejects_landline_phone(): void
    {
        $response = $this->postJson('/hitmaker/auth/register', [
            'is_editora'            => true,
            'razao_social'          => 'Editora Teste LTDA',
            'nome_fantasia'         => 'Editora Teste',
            'cnpj'                  => '98.765.432/0001-10',
            'name'                  => 'Maria Responsavel',
            'phone'                 => '+551132345678', // Telefone fixo (10 dígitos)
            'email'                 => 'contato@editorateste.com.br',
            'password'              => 'senha1234',
            'password_confirmation' => 'senha1234',
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['phone']);
        $this->assertStringContainsString('fixo', $response->json('errors.phone.0'));
    }

    public function test_artist_registration_rejects_invalid_ddd(): void
    {
        $response = $this->postJson('/hitmaker/auth/register', [
            'is_editora'            => false,
            'is_compositor'         => true,
            'name'                  => 'João Silva',
            'cpf'                   => $this->generateValidCpf(),
            'phone'                 => '+5526987654321', // DDD 26 não existe
            'email'                 => 'joao.silva@teste.com',
            'password'              => 'senha1234',
            'password_confirmation' => 'senha1234',
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['phone']);
        $this->assertStringContainsString('DDD (26) inválido', $response->json('errors.phone.0'));
    }

    public function test_editora_registration_accepts_valid_cellphone(): void
    {
        $response = $this->postJson('/hitmaker/auth/register', [
            'is_editora'            => true,
            'razao_social'          => 'Editora Valida LTDA',
            'nome_fantasia'         => 'Editora Valida',
            'cnpj'                  => '11.222.333/0001-44',
            'name'                  => 'Roberto Santos',
            'phone'                 => '+5511984248380', // Celular válido
            'email'                 => 'roberto@editoravalida.com.br',
            'password'              => 'senha1234',
            'password_confirmation' => 'senha1234',
        ]);

        $response->assertSuccessful();
        $this->assertDatabaseHas('users', [
            'email' => 'roberto@editoravalida.com.br',
            'tipo_pessoa' => 'pj',
        ]);
    }
}
