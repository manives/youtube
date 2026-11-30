<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Rifa;
use App\Models\RifaNumero;
use Carbon\Carbon;

class RifaSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Criar rifa de exemplo - Ajudando Belinha
        $rifa = Rifa::where('slug', 'ajudandobelinha')->first();
        if (!$rifa) {
            $rifa = Rifa::create([
                'slug' => 'ajudandobelinha',
                'titulo' => 'Rifa Solidária - Ajudando Belinha',
                'descricao' => 'Rifa solidária para ajudar Belinha com seus tratamentos médicos. Cada número custa R$ 30,00 e o prêmio é um smartphone iPhone 15 Pro Max.',
                'premio' => 'iPhone 15 Pro Max 256GB',
                'valor_numero' => 30.00,
                'total_numeros' => 1000,
                'numeros_disponiveis' => 1000,
                'tipo_range' => '000-999',
                'data_inicio' => now(),
                'data_fim' => now()->addDays(30),
                'data_sorteio' => now()->addDays(31),
                'concurso_loteria' => 'A definir',
                'status' => 'ativa',
                'sbt_background_enabled' => true,
                'sbt_background_color' => '#C4D2C7',
                'sbt_svg_file' => 'backrifa-C4D2C7.svg',
                'sbt_background_size' => 200,
                'sbt_background_repeat' => 'repeat',
                'sbt_background_position' => 'center',
                'sbt_background_attachment' => 'fixed',
                'regras' => "1. Cada número custa R$ 30,00\n2. O sorteio será realizado através da Loteria Federal\n3. O ganhador será aquele que possuir o número sorteado\n4. O resultado será divulgado em nosso site e redes sociais\n5. O prêmio será entregue em até 30 dias após a confirmação do ganhador\n6. Em caso de dúvidas, entre em contato conosco",
                'mensagem_agradecimentos' => 'Agradecemos sua participação nesta rifa solidária!',
                'numero_whatsapp' => '+5571988855400',
                'email_contato' => 'contato@compositor.top',
            ]);

            // Criar números da rifa (000 a 999)
            for ($i = 0; $i < 1000; $i++) {
                $numero = str_pad($i, 3, '0', STR_PAD_LEFT);
                
                RifaNumero::create([
                    'rifa_id' => $rifa->id,
                    'numero' => $numero,
                    'status' => 'disponivel'
                ]);
            }
        }

        // Criar segunda rifa de teste
        $rifa2 = Rifa::where('slug', 'dozeroaohit')->first();
        if (!$rifa2) {
            $rifa2 = Rifa::create([
                'slug' => 'dozeroaohit',
                'titulo' => 'Rifa Promocional - Do Zero Ao Hit',
                'descricao' => 'Rifa promocional para lançamento do evento Do Zero Ao Hit. Cada número custa R$ 25,00 e o prêmio é um curso completo de produção musical.',
                'premio' => 'Curso Completo de Produção Musical',
                'valor_numero' => 25.00,
                'total_numeros' => 500,
                'numeros_disponiveis' => 500,
                'tipo_range' => '000-499',
                'data_inicio' => now(),
                'data_fim' => now()->addDays(15),
                'data_sorteio' => now()->addDays(16),
                'concurso_loteria' => 'A definir',
                'status' => 'ativa',
                'sbt_background_enabled' => true,
                'sbt_background_color' => '#DBD5B3',
                'sbt_svg_file' => 'backrifa-DBD5B3.svg',
                'sbt_background_size' => 150,
                'sbt_background_repeat' => 'repeat',
                'sbt_background_position' => 'center',
                'sbt_background_attachment' => 'fixed',
                'regras' => "1. Cada número custa R$ 25,00\n2. Sorteio através de sistema eletrônico\n3. Resultado publicado em até 24 horas após encerramento\n4. Ganhador será contatado por e-mail e WhatsApp\n5. Entrega do prêmio em até 7 dias úteis",
                'mensagem_agradecimentos' => 'Obrigado por participar! Boa sorte!',
                'numero_whatsapp' => '+5571988855400',
                'email_contato' => 'contato@compositor.top',
            ]);

            // Criar números da segunda rifa (000 a 499)
            for ($i = 0; $i < 500; $i++) {
                $numero = str_pad($i, 3, '0', STR_PAD_LEFT);
                
                RifaNumero::create([
                    'rifa_id' => $rifa2->id,
                    'numero' => $numero,
                    'status' => 'disponivel'
                ]);
            }
        }

        $this->command->info("✅ Rifa 'Ajudando Belinha' criada com sucesso!");
        $this->command->info("📊 Total de números: 1000 (000-999)");
        $this->command->info("💰 Valor por número: R$ 30,00");
        $this->command->info("🎁 Prêmio: iPhone 15 Pro Max 256GB");
        $this->command->info("🔗 URL: /rifas/ajudandobelinha");
        $this->command->info("🔑 Login: /rifas/ajudandobelinha/login");
        
        $this->command->info("✅ Rifa 'Do Zero Ao Hit' criada com sucesso!");
        $this->command->info("📊 Total de números: 500 (000-499)");
        $this->command->info("💰 Valor por número: R$ 25,00");
        $this->command->info("🎁 Prêmio: Curso Completo de Produção Musical");
        $this->command->info("🔗 URL: /rifas/dozeroaohit");
        $this->command->info("🔑 Login: /rifas/dozeroaohit/login");
    }
}