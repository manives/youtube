<?php

namespace App\Services;

use App\Models\Participante;
use App\Models\Rifa;
use App\Models\RifaParticipante;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;

class ParticipanteService
{
    /**
     * Criar ou buscar participante por email/telefone
     * Valida unicidade de email, CPF e telefone
     */
    public static function criarOuBuscar(string $nome, string $email, string $telefone, ?string $cpf = null, ?string $foto = null, ?string $telefoneDdi = null): Participante
    {
        // Limpar dados
        $emailLimpo = strtolower(trim($email));
        $telefoneLimpo = preg_replace('/\D/', '', $telefone);
        $cpfLimpo = $cpf ? preg_replace('/\D/', '', $cpf) : null;
        
        // Buscar participante existente por EMAIL (prioridade)
        $participantePorEmail = Participante::findByEmail($emailLimpo);
        
        // Buscar participante existente por TELEFONE
        $participantePorTelefone = Participante::findByTelefone($telefoneLimpo);
        
        // Buscar participante existente por CPF (se fornecido)
        $participantePorCpf = $cpfLimpo ? Participante::findByCpf($cpfLimpo) : null;
        
        // Validar consistência dos dados
        if ($participantePorEmail && $participantePorTelefone && $participantePorEmail->id !== $participantePorTelefone->id) {
            // Email e telefone pertencem a participantes diferentes
            throw new \Exception('O email informado já está cadastrado.');
        }
        
        if ($participantePorEmail && $participantePorCpf && $participantePorEmail->id !== $participantePorCpf->id) {
            // Email e CPF pertencem a participantes diferentes
            throw new \Exception('O email informado já está cadastrado.');
        }
        
        if ($participantePorTelefone && $participantePorCpf && $participantePorTelefone->id !== $participantePorCpf->id) {
            // Telefone e CPF pertencem a participantes diferentes
            throw new \Exception('O telefone informado já está cadastrado.');
        }
        
        // Usar o participante encontrado (prioridade: email > telefone > CPF)
        $participante = $participantePorEmail ?? $participantePorTelefone ?? $participantePorCpf;
        
        if ($participante) {
            Log::info('Participante existente encontrado - Sistema identificou automaticamente', [
                'participante_id' => $participante->id,
                'email' => $emailLimpo,
                'telefone' => $telefoneLimpo,
                'encontrado_por' => $participantePorEmail ? 'email' : ($participantePorTelefone ? 'telefone' : 'cpf')
            ]);
            
            // Validar se os dados fornecidos são consistentes com o participante existente
            if ($participante->email !== $emailLimpo) {
                throw new \Exception('O telefone informado já está cadastrado.');
            }
            
            if ($cpfLimpo && $participante->cpf && $participante->cpf !== $cpfLimpo) {
                throw new \Exception('O CPF informado já está cadastrado.');
            }
            
            // Atualizar apenas campos que estão vazios ou que podem ser atualizados com segurança
            $updated = false;
            
            // Atualizar nome apenas se estiver vazio ou for muito diferente (melhorar dados)
            if (empty(trim($participante->nome)) || (strlen($nome) > strlen($participante->nome) && similar_text($nome, $participante->nome) < 50)) {
                $participante->nome = $nome;
                $updated = true;
                Log::info('Nome do participante atualizado', ['novo_nome' => $nome]);
            }
            
            // Atualizar CPF apenas se não existir
            if ($cpfLimpo && empty($participante->cpf)) {
                $participante->cpf = $cpfLimpo;
                $updated = true;
                Log::info('CPF do participante atualizado');
            }
            
            // Atualizar foto apenas se não existir
            if ($foto && empty($participante->foto)) {
                $participante->foto = $foto;
                $updated = true;
                Log::info('Foto do participante atualizada');
            }
            
            // Atualizar DDI apenas se não existir
            if ($telefoneDdi && empty($participante->telefone_ddi)) {
                $participante->telefone_ddi = $telefoneDdi;
                $updated = true;
                Log::info('DDI do telefone do participante atualizado');
            }
            
            if ($updated) {
                $participante->save();
                Log::info('Dados do participante atualizados automaticamente');
            } else {
                Log::info('Participante encontrado - dados já estão atualizados');
            }
            
            return $participante;
        }
        
        // Criar novo participante
        // Política de senha para reserva: usar os últimos 6 dígitos do telefone
        $telefoneApenasDigitos = preg_replace('/\D/', '', (string) $telefoneLimpo);
        $ultimosSeis = substr($telefoneApenasDigitos ?? '', -6);
        if (strlen($ultimosSeis) < 6) {
            $ultimosSeis = str_pad($ultimosSeis, 6, '0', STR_PAD_LEFT);
        }

        $participante = Participante::create([
            'nome' => $nome,
            'email' => $emailLimpo,
            'telefone' => $telefoneLimpo,
            'telefone_ddi' => $telefoneDdi,
            'cpf' => $cpf,
            'foto' => $foto,
            'senha' => Hash::make($ultimosSeis),
            'ativo' => true
        ]);
        
        Log::info('Novo participante criado', [
            'participante_id' => $participante->id,
            'email' => $emailLimpo,
            'telefone' => $telefoneLimpo,
            'telefone_ddi' => $telefoneDdi
        ]);
        
        return $participante;
    }

    /**
     * Vincular participante a uma rifa
     */
    public static function vincularARifa(Participante $participante, Rifa $rifa, string $tipo = 'participante_externo'): RifaParticipante
    {
        // Verificar se já está vinculado
        $rifaParticipante = RifaParticipante::where('rifa_id', $rifa->id)
            ->where('participante_id', $participante->id)
            ->first();
        
        if ($rifaParticipante) {
            Log::info('Participante já vinculado à rifa - vinculação automática detectada', [
                'rifa_id' => $rifa->id,
                'rifa_slug' => $rifa->slug,
                'participante_id' => $participante->id,
                'participante_email' => $participante->email,
                'rifa_participante_id' => $rifaParticipante->id
            ]);
            return $rifaParticipante;
        }
        
        // Criar vínculo
        $rifaParticipante = RifaParticipante::create([
            'rifa_id' => $rifa->id,
            'participante_id' => $participante->id,
            'tipo' => $tipo,
            'nome' => $participante->nome,
            'email' => $participante->email,
            'telefone' => $participante->telefone,
            'cpf' => $participante->cpf,
            'foto' => $participante->foto,
            'ativo' => true
        ]);
        
        Log::info('✅ Participante vinculado automaticamente à nova rifa', [
            'rifa_id' => $rifa->id,
            'rifa_slug' => $rifa->slug,
            'participante_id' => $participante->id,
            'participante_email' => $participante->email,
            'rifa_participante_id' => $rifaParticipante->id
        ]);
        
        return $rifaParticipante;
    }

    /**
     * Criar participante e vincular à rifa em uma operação
     */
    public static function criarEVincular(
        string $nome,
        string $email,
        string $telefone,
        Rifa $rifa,
        ?string $cpf = null,
        ?string $foto = null,
        ?string $senha = null,
        string $tipo = 'participante_externo',
        ?string $telefoneDdi = null
    ): RifaParticipante {
        Log::info('🔄 Iniciando processo de criar/buscar e vincular participante à rifa', [
            'email' => $email,
            'telefone' => $telefone,
            'telefone_ddi' => $telefoneDdi,
            'rifa_slug' => $rifa->slug
        ]);
        
        // Criar ou buscar participante (identificação automática)
        $participante = self::criarOuBuscar($nome, $email, $telefone, $cpf, $foto, $telefoneDdi);
        
        // Definir senha se fornecida
        if ($senha) {
            $participante->definirSenha($senha);
            $participante->save();
            Log::info('Senha definida para o participante');
        }
        
        // Vincular à rifa (vínculo automático se ainda não estiver vinculado)
        $rifaParticipante = self::vincularARifa($participante, $rifa, $tipo);
        
        Log::info('✅ Processo de vinculação concluído', [
            'participante_id' => $participante->id,
            'rifa_participante_id' => $rifaParticipante->id,
            'rifa_slug' => $rifa->slug
        ]);
        
        return $rifaParticipante;
    }

    /**
     * Buscar participante por email ou telefone
     */
    public static function buscarPorEmailOuTelefone(string $emailOuTelefone): ?Participante
    {
        $emailOuTelefoneLimpo = strtolower(trim($emailOuTelefone));
        
        // Se contém @, buscar por email
        if (strpos($emailOuTelefoneLimpo, '@') !== false) {
            $participante = Participante::findByEmail($emailOuTelefoneLimpo);
            if ($participante) {
                Log::info('Participante encontrado por email', ['email' => $emailOuTelefoneLimpo, 'id' => $participante->id]);
                return $participante;
            }
            Log::info('Participante NÃO encontrado por email', ['email' => $emailOuTelefoneLimpo]);
            return null;
        }
        
        // Caso contrário, buscar por telefone
        $telefoneLimpo = preg_replace('/\D/', '', $emailOuTelefoneLimpo);
        $participante = Participante::findByTelefone($telefoneLimpo);
            
        if ($participante) {
            Log::info('Participante encontrado por telefone', ['telefone_busca' => $telefoneLimpo, 'id' => $participante->id]);
            return $participante;
        }
        
        Log::info('Participante NÃO encontrado por telefone', ['telefone_busca' => $telefoneLimpo]);
        return null;
    }

    /**
     * Buscar RifaParticipante por email/telefone e rifa
     */
    public static function buscarRifaParticipante(string $emailOuTelefone, Rifa $rifa): ?RifaParticipante
    {
        $participante = self::buscarPorEmailOuTelefone($emailOuTelefone);
        
        if (!$participante) {
            return null;
        }
        
        return RifaParticipante::where('rifa_id', $rifa->id)
            ->where('participante_id', $participante->id)
            ->first();
    }
}

