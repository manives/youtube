<?php

namespace App\Services\Financial;

use App\Models\Financial\Wallet;
use App\Enums\Financial\KycStatus;
use App\Enums\Financial\RejectionReason;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class KycPipelineService
{
    /**
     * Executa a esteira KYC completa com 5 etapas de validação de conformidade.
     *
     * @param int $userId ID do usuário.
     * @param string $documentType Tipo de documento (rg ou cnh).
     * @param string $frontPath Caminho da foto de frente do documento.
     * @param string $backPath Caminho da foto de verso do documento.
     * @param string $selfiePath Caminho da selfie do usuário.
     * @param string $pixKey Chave PIX do usuário para verificação de titularidade.
     * @param array $options Opções extras/motes de mock (para ambiente de sandbox/testes)
     * @return array Resumo do resultado da esteira contendo status final e riscos.
     */
    public function execute(
        int $userId,
        string $documentType,
        string $frontPath,
        string $backPath,
        string $selfiePath,
        string $pixKey,
        array $options = []
    ): array {
        return DB::transaction(function () use ($userId, $documentType, $frontPath, $backPath, $selfiePath, $pixKey, $options) {
            
            $userWallet = Wallet::firstOrCreate(
                ['user_id' => $userId],
                [
                    'available_balance' => '0.00000000',
                    'pending_balance' => '0.00000000',
                    'blocked_balance' => '0.00000000',
                ]
            );

            // Obter CPF do usuário (mockado ou obtido do banco)
            $userCpf = $options['cpf'] ?? '12345678901';

            // 1. Validação Documental (OCR / RG)
            if (!$this->validateDocument($frontPath, $backPath, $options)) {
                return $this->rejectKyc($userId, $userWallet, $documentType, $frontPath, $backPath, $selfiePath, RejectionReason::FAKE_DOCUMENT, 'high');
            }

            // 2. Face Match (Selfie vs Documento)
            $faceMatchScore = $options['face_match_score'] ?? 92.5; // score padrão mockado
            $minScore = (float) \App\Models\Setting::getValue(
                'kyc_min_face_match_score',
                config('financial.kyc.min_face_match_score', 85.0),
                'financial'
            );
            if ($faceMatchScore < $minScore) {
                return $this->rejectKyc($userId, $userWallet, $documentType, $frontPath, $backPath, $selfiePath, RejectionReason::INVALID_SELFIE, 'high');
            }

            // 3. Validação do CPF na Receita Federal
            if (!$this->validateCpfReceita($userCpf, $options)) {
                return $this->rejectKyc($userId, $userWallet, $documentType, $frontPath, $backPath, $selfiePath, RejectionReason::CPF_MISMATCH, 'critical');
            }

            // 4. Verificação de Titularidade da Chave PIX (DICT)
            if (!$this->validatePixOwnership($pixKey, $userCpf, $options)) {
                return $this->rejectKyc($userId, $userWallet, $documentType, $frontPath, $backPath, $selfiePath, RejectionReason::CPF_MISMATCH, 'medium');
            }

            // 5. AML Screening (PEP e Listas Restritivas)
            if ($this->isAmlFlagged($userCpf, $options)) {
                return $this->rejectKyc($userId, $userWallet, $documentType, $frontPath, $backPath, $selfiePath, RejectionReason::AML_MATCH, 'critical');
            }

            // APROVAÇÃO DO KYC (RISCO LOW)
            DB::table('user_kyc_verifications')->insert([
                'user_id' => $userId,
                'document_type' => $documentType,
                'document_front_path' => $frontPath,
                'document_back_path' => $backPath,
                'selfie_path' => $selfiePath,
                'status' => KycStatus::APPROVED->value,
                'rejection_reason_slug' => null,
                'verified_at' => now(),
                'created_at' => now(),
            ]);

            // Reativa permissões de saques
            $userWallet->update([
                'can_withdraw' => true,
                'freeze_reason' => null,
                'freeze_origin' => null,
                'freeze_at' => null,
            ]);

            return [
                'status' => 'approved',
                'risk_level' => 'low',
                'reason' => null,
            ];
        });
    }

    /**
     * Rejeita o KYC do usuário e aplica as devidas sanções de risco na carteira.
     */
    private function rejectKyc(
        int $userId,
        Wallet $wallet,
        string $docType,
        string $front,
        string $back,
        string $selfie,
        RejectionReason $reason,
        string $riskLevel
    ): array {
        DB::table('user_kyc_verifications')->insert([
            'user_id' => $userId,
            'document_type' => $docType,
            'document_front_path' => $front,
            'document_back_path' => $back,
            'selfie_path' => $selfie,
            'status' => KycStatus::REJECTED->value,
            'rejection_reason_slug' => $reason->value,
            'verified_at' => now(),
            'created_at' => now(),
        ]);

        if ($riskLevel === 'critical') {
            // Congelamento total da Wallet (AML ou CPF irregular grave)
            $wallet->update([
                'can_withdraw' => false,
                'can_receive' => false,
                'freeze_reason' => "kyc_rejection_critical:{$reason->value}",
                'freeze_origin' => 'AML_Compliance_Service',
                'freeze_at' => now(),
            ]);
        } elseif ($riskLevel === 'high') {
            // Bloqueio temporário apenas de saques
            $wallet->update([
                'can_withdraw' => false,
                'freeze_reason' => "kyc_rejection_high:{$reason->value}",
                'freeze_origin' => 'Compliance_Desk',
                'freeze_at' => now(),
            ]);
        }

        return [
            'status' => 'rejected',
            'risk_level' => $riskLevel,
            'reason' => $reason->value,
        ];
    }

    /**
     * MOCK: OCR e verificação física do documento.
     */
    private function validateDocument(string $front, string $back, array $options): bool
    {
        return $options['mock_document_valid'] ?? true;
    }

    /**
     * MOCK: Consulta sit. cadastral CPF na API da Receita.
     */
    private function validateCpfReceita(string $cpf, array $options): bool
    {
        return $options['mock_cpf_receita_valid'] ?? true;
    }

    /**
     * MOCK: Consulta DICT do Banco Central sobre a titularidade do PIX.
     */
    private function validatePixOwnership(string $pixKey, string $userCpf, array $options): bool
    {
        return $options['mock_pix_ownership_valid'] ?? true;
    }

    /**
     * MOCK: Filtro AML em listas restritivas.
     */
    private function isAmlFlagged(string $cpf, array $options): bool
    {
        return $options['mock_aml_flagged'] ?? false;
    }
}
