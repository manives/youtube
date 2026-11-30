<?php

namespace Tests\Feature;

use Tests\TestCase;
use Illuminate\Foundation\Testing\RefreshDatabase;
use App\Models\User;
use App\Models\Role;

class RegistrationCpfValidationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // Ensure roles exist for registration
        foreach (['compositor', 'artista', 'cantor', 'editora', 'produtor', 'admin'] as $slug) {
            Role::firstOrCreate(
                ['slug' => $slug],
                ['name' => ucfirst($slug), 'active' => true, 'is_system' => true]
            );
        }
    }

    /**
     * Gera um CPF válido para testes.
     */
    protected function generateValidCpf(): string
    {
        $n = [];
        for ($i = 0; $i < 9; $i++) {
            $n[] = rand(0, 9);
        }

        // Primeiro dígito verificador
        $d1 = 0;
        for ($i = 0; $i < 9; $i++) {
            $d1 += $n[$i] * (10 - $i);
        }
        $d1 = 11 - ($d1 % 11);
        $d1 = ($d1 >= 10) ? 0 : $d1;
        $n[] = $d1;

        // Segundo dígito verificador
        $d2 = 0;
        for ($i = 0; $i < 10; $i++) {
            $d2 += $n[$i] * (11 - $i);
        }
        $d2 = 11 - ($d2 % 11);
        $d2 = ($d2 >= 10) ? 0 : $d2;
        $n[] = $d2;

        return implode('', $n);
    }

    public function test_non_editora_registration_requires_cpf(): void
    {
        $response = $this->postJson('/hitmaker/auth/register', [
            'name'                  => 'Carlos Silva',
            'email'                 => 'carlos@exemplo.com',
            'password'              => 'senha123',
            'password_confirmation' => 'senha123',
            'is_editora'            => false,
            'is_compositor'         => true,
            'cpf'                   => '',
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['cpf']);
    }

    public function test_non_editora_registration_rejects_invalid_cpf(): void
    {
        $response = $this->postJson('/hitmaker/auth/register', [
            'name'                  => 'Carlos Silva',
            'email'                 => 'carlos@exemplo.com',
            'password'              => 'senha123',
            'password_confirmation' => 'senha123',
            'is_editora'            => false,
            'is_compositor'         => true,
            'cpf'                   => '111.111.111-11',
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['cpf']);
    }

    public function test_non_editora_registration_rejects_duplicate_cpf(): void
    {
        $validCpf = $this->generateValidCpf();

        // 1. Primeiro cadastro com sucesso
        $resp1 = $this->postJson('/hitmaker/auth/register', [
            'name'                  => 'Primeiro Usuário',
            'email'                 => 'primeiro@exemplo.com',
            'password'              => 'senha123',
            'password_confirmation' => 'senha123',
            'is_editora'            => false,
            'is_compositor'         => true,
            'cpf'                   => $validCpf,
        ]);
        $resp1->assertSuccessful();

        $this->assertDatabaseHas('users', [
            'email'    => 'primeiro@exemplo.com',
            'cpf_hash' => hash('sha256', $validCpf),
        ]);

        // 2. Segundo cadastro com o mesmo CPF formatado
        $formattedCpf = substr($validCpf, 0, 3) . '.' . substr($validCpf, 3, 3) . '.' . substr($validCpf, 6, 3) . '-' . substr($validCpf, 9, 2);

        $resp2 = $this->postJson('/hitmaker/auth/register', [
            'name'                  => 'Segundo Usuário',
            'email'                 => 'segundo@exemplo.com',
            'password'              => 'senha123',
            'password_confirmation' => 'senha123',
            'is_editora'            => false,
            'is_compositor'         => true,
            'cpf'                   => $formattedCpf,
        ]);

        $resp2->assertStatus(422);
        $resp2->assertJsonValidationErrors(['cpf']);
        $resp2->assertJsonFragment([
            'cpf' => ['Este CPF já está cadastrado.']
        ]);
    }

    public function test_check_cpf_endpoint_validates_and_detects_duplicate(): void
    {
        $validCpf = $this->generateValidCpf();

        // Inicialmente CPF válido e disponível
        $check1 = $this->postJson('/auth/check-cpf', ['cpf' => $validCpf]);
        $check1->assertStatus(200);
        $check1->assertJson(['available' => true]);

        // Cria usuário com este CPF
        User::create([
            'name'     => 'Usuário Existente',
            'email'    => 'existente@exemplo.com',
            'password' => bcrypt('senha123'),
            'cpf'      => $validCpf,
            'cpf_hash' => hash('sha256', $validCpf),
        ]);

        // Agora endpoint deve retornar indisponível
        $check2 = $this->postJson('/auth/check-cpf', ['cpf' => $validCpf]);
        $check2->assertStatus(422);
        $check2->assertJson([
            'available' => false,
            'message'   => 'Este CPF já está cadastrado na plataforma.',
        ]);

        // CPF inválido deve retornar 422
        $check3 = $this->postJson('/auth/check-cpf', ['cpf' => '000.000.000-00']);
        $check3->assertStatus(422);
        $check3->assertJson(['available' => false]);
    }

    public function test_editora_registration_does_not_require_cpf(): void
    {
        $response = $this->postJson('/hitmaker/auth/register', [
            'name'                  => 'Responsável Editora',
            'email'                 => 'editora@musica.com',
            'password'              => 'senha123',
            'password_confirmation' => 'senha123',
            'is_editora'            => true,
            'razao_social'          => 'Minha Editora Ltda',
            'nome_fantasia'         => 'Editora Top',
            'cnpj'                  => '12.345.678/0001-90',
            // CPF não enviado
        ]);

        $response->assertSuccessful();

        $this->assertDatabaseHas('users', [
            'email'       => 'editora@musica.com',
            'tipo_pessoa' => 'pj',
        ]);
    }
}
