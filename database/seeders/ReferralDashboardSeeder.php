<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use App\Models\MusicTrack;
use App\Models\TrackPlay;
use App\Models\ReferralCommission;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;
use Illuminate\Support\Str;

class ReferralDashboardSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // 1. Encontrar Compositor (User 26)
        $composer = User::find(26);
        if (!$composer) {
            $this->command->warn('Compositor ID 26 não encontrado.');
            return;
        }

        $this->command->info('Limpando dados antigos...');
        // Limpar dados anteriores do usuário 26 para este seeder
        DB::table('referrals')->where('referrer_id', $composer->id)->delete();
        ReferralCommission::where('composer_id', $composer->id)->delete();
        TrackPlay::whereIn('page_owner_id', function($q) use ($composer) {
            $q->select('referred_user_id')
              ->from('referrals')
              ->where('referrer_id', $composer->id);
        })->delete();

        // 2. Garantir que exista uma música
        $musicTrack = MusicTrack::where('uploaded_by', $composer->id)->first();
        if (!$musicTrack) {
            $musicTrack = MusicTrack::create([
                'title' => 'Música Fictícia de Teste',
                'uploaded_by' => $composer->id,
                'status' => 'approved',
                'duration' => 180,
                'is_active' => true,
            ]);
        }

        $this->command->info('Criando Promoters...');
        // 3. Criar 128 Promoters
        $genders = ['ele' => 87, 'ela' => 41];
        
        foreach ($genders as $gender => $count) {
            for ($i = 0; $i < $count; $i++) {
                // Criar usuário promoter
                $promoter = $composer->replicate();
                $promoter->name = ($gender == 'ele' ? 'Promoter João ' : 'Promoter Maria ') . Str::random(5);
                $promoter->email = Str::random(10) . '@example.com';
                $promoter->cpf = Str::random(11);
                $promoter->phone = Str::random(11);
                $promoter->cpf_hash = Str::random(64);
                $promoter->phone_hash = Str::random(64);
                $promoter->genero_tratamento = $gender;
                $promoter->save();

                // Assinalar Role de Promoter
                DB::table('user_role')->insert([
                    'user_id' => $promoter->id,
                    'role_id' => 3 // assumindo 3 = promoter, ou se não importar, deixa assim
                ]);

                // Registrar Indicação com datas distribuídas nos últimos 12 meses
                // Faremos uma curva crescente (mais no final)
                $monthsAgo = rand(0, 11);
                $createdAt = Carbon::now()->subMonths($monthsAgo)->subDays(rand(1, 28));

                DB::table('referrals')->insert([
                    'referrer_id' => $composer->id,
                    'referred_name' => $promoter->name,
                    'referred_email' => $promoter->email,
                    'referred_user_id' => $promoter->id,
                    'created_at' => $createdAt,
                    'updated_at' => $createdAt,
                ]);

                // 4. Gerar Audições e Comissões
                $playsCount = rand(5, 50);
                for ($p = 0; $p < $playsCount; $p++) {
                    // Distribuição: 30% 15s, 40% 40s, 30% Completas
                    $randPlay = rand(1, 100);
                    if ($randPlay <= 30) {
                        $duration = 15;
                        $isComplete = false;
                        $commissionAmount = 0; // sem comissão
                    } elseif ($randPlay <= 70) {
                        $duration = 40;
                        $isComplete = false;
                        $commissionAmount = 0.20; // comissão menor
                    } else {
                        $duration = 180;
                        $isComplete = true;
                        $commissionAmount = 0.75; // comissão cheia
                    }

                    // A audição ocorre depois do cadastro do promoter
                    $playDate = clone $createdAt;
                    $playDate->addDays(rand(1, Carbon::now()->diffInDays($createdAt)));
                    if ($playDate->isFuture()) $playDate = Carbon::now();

                    $trackPlay = TrackPlay::create([
                        'music_track_id' => $musicTrack->id,
                        'listener_id' => null, // anonimo
                        'page_owner_id' => $promoter->id,
                        'duration_seconds' => $duration,
                        'is_complete' => $isComplete,
                        'created_at' => $playDate,
                        'updated_at' => $playDate,
                    ]);

                    if ($commissionAmount > 0) {
                        ReferralCommission::create([
                            'composer_id' => $composer->id,
                            'promoter_id' => $promoter->id,
                            'track_play_id' => $trackPlay->id,
                            'amount' => $commissionAmount,
                            'status' => 'paid',
                            'created_at' => $playDate,
                            'updated_at' => $playDate,
                        ]);
                    }
                }
            }
        }

        $this->command->info('Dados gerados com sucesso!');
    }
}
