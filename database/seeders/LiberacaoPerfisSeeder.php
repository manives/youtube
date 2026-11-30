<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\LiberacaoPerfil;
use App\Models\User;

class LiberacaoPerfisSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $users = User::all();
        if ($users->isEmpty()) {
            $this->command->error('Nenhum usuário encontrado para associar os perfis.');
            return;
        }

        foreach ($users as $user) {
            // 5 Responsáveis Pessoa Física
            $responsaveisPF = [
                ['nome' => 'Carlos Eduardo Silva', 'cpf' => '123.456.789-01', 'email' => 'carlos.silva@email.com'],
                ['nome' => 'Ana Beatriz Santos', 'cpf' => '234.567.890-12', 'email' => 'ana.beatriz@email.com'],
                ['nome' => 'Ricardo Oliveira', 'cpf' => '345.678.901-23', 'email' => 'ricardo.oli@email.com'],
                ['nome' => 'Juliana Ferreira', 'cpf' => '456.789.012-34', 'email' => 'ju.ferreira@email.com'],
                ['nome' => 'Marcos Vinícius Costa', 'cpf' => '567.890.123-45', 'email' => 'marcos.vini@email.com'],
            ];

            foreach ($responsaveisPF as $data) {
                LiberacaoPerfil::firstOrCreate(
                    [
                        'user_id' => $user->id,
                        'cpf' => $data['cpf'],
                    ],
                    [
                        'tipo_pessoa' => 'PF',
                        'nome' => $data['nome'],
                        'cpf' => $data['cpf'],
                        'rg' => 'MG-' . rand(1000000, 9999999),
                        'org_expeditor' => 'SSP/MG',
                        'data_nascimento' => '198' . rand(0, 9) . '-0' . rand(1, 9) . '-' . rand(10, 28),
                        'phone' => '55119' . rand(7000, 9999) . rand(1000, 9999),
                        'email' => $data['email'],
                        'cep' => '01001-000',
                        'logradouro' => 'Praça da Sé',
                        'numero' => rand(1, 1000),
                        'bairro' => 'Sé',
                        'cidade' => 'São Paulo',
                        'estado' => 'SP'
                    ]
                );
            }

            // 5 Responsáveis Pessoa Jurídica
            $responsaveisPJ = [
                ['razao' => 'Som Livre Ltda', 'cnpj' => '12.345.678/0001-90', 'email' => 'contato@somlivre.com.br'],
                ['razao' => 'Warner Music Brasil', 'cnpj' => '23.456.789/0001-01', 'email' => 'legal@warner.com.br'],
                ['razao' => 'Universal Music Group', 'cnpj' => '34.567.890/0001-12', 'email' => 'contracts@universal.com'],
                ['razao' => 'Sony Music Entertainment', 'cnpj' => '45.678.901/0001-23', 'email' => 'admin@sony.com.br'],
                ['razao' => 'Independent Records ME', 'cnpj' => '56.789.012/0001-34', 'email' => 'marcos@independent.com'],
            ];

            foreach ($responsaveisPJ as $data) {
                LiberacaoPerfil::firstOrCreate(
                    [
                        'user_id' => $user->id,
                        'cnpj' => $data['cnpj'],
                    ],
                    [
                        'tipo_pessoa' => 'PJ',
                        'nome' => $data['razao'],
                        'razao_social' => $data['razao'],
                        'nome_fantasia' => explode(' ', $data['razao'])[0],
                        'cnpj' => $data['cnpj'],
                        'cpf' => '678.901.234-56',
                        'phone' => '55113' . rand(1000, 9999) . rand(1000, 9999),
                        'email' => $data['email'],
                        'cep' => '04543-011',
                        'logradouro' => 'Avenida Juscelino Kubitschek',
                        'numero' => rand(100, 2000),
                        'bairro' => 'Itaim Bibi',
                        'cidade' => 'São Paulo',
                        'estado' => 'SP'
                    ]
                );
            }

            // 5 Artistas
            $artistas = [
                ['nome' => 'Gustavo Lima', 'artistico' => 'Gusttavo Lima', 'cpf' => '789.012.345-67'],
                ['nome' => 'Marília Dias Mendonça', 'artistico' => 'Marília Mendonça', 'cpf' => '890.123.456-78'],
                ['nome' => 'Jorge Alves Barcelos', 'artistico' => 'Jorge (Jorge & Mateus)', 'cpf' => '901.234.567-89'],
                ['nome' => 'Luan Rafael Domingos Santana', 'artistico' => 'Luan Santana', 'cpf' => '012.345.678-90'],
                ['nome' => 'Anitta Macedo', 'artistico' => 'Anitta', 'cpf' => '123.456.789-00'],
            ];

            foreach ($artistas as $data) {
                LiberacaoPerfil::firstOrCreate(
                    [
                        'user_id' => $user->id,
                        'nome_artistico' => $data['artistico'],
                    ],
                    [
                        'tipo_pessoa' => 'PF',
                        'nome' => $data['nome'],
                        'nome_artistico' => $data['artistico'],
                        'cpf' => $data['cpf'],
                        'rg' => 'RJ-' . rand(1000000, 9999999),
                        'org_expeditor' => 'IFP/RJ',
                        'data_nascimento' => '199' . rand(0, 9) . '-0' . rand(1, 9) . '-' . rand(10, 28),
                        'phone' => '55219' . rand(8000, 9999) . rand(1000, 9999),
                        'email' => strtolower(str_replace(' ', '.', $data['artistico'])) . '@artista.com.br',
                        'cep' => '22790-701',
                        'logradouro' => 'Avenida das Américas',
                        'numero' => rand(500, 5000),
                        'bairro' => 'Barra da Tijuca',
                        'cidade' => 'Rio de Janeiro',
                        'estado' => 'RJ'
                    ]
                );
            }
        }
}
}
