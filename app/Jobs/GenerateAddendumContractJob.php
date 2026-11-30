<?php

namespace App\Jobs;

use App\Models\Contrato;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use App\Services\LegalParserService;
use App\Models\ConsentVersion;

class GenerateAddendumContractJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $aditivoId;

    public function __construct($aditivoId)
    {
        $this->aditivoId = $aditivoId;
    }

    public function handle(LegalParserService $parserService)
    {
        $contrato = Contrato::find($this->aditivoId);
        if (!$contrato || !$contrato->is_addendum || $contrato->arquivo !== 'pendente.pdf') {
            return;
        }

        try {
            $dadosContrato = $contrato->dados_adicionais;
            $tituloFinal = $dadosContrato['obra']['tituloMusica'] ?? $dadosContrato['obra']['titulo'] ?? $contrato->titulo;
            $pagamento = $contrato->payment;
            
            $artistaLimpo = preg_replace('/[\/\\\\:*?"<>|]/', '_', $dadosContrato['artista']['nome'] ?? 'artista');
            $musicaLimpa = preg_replace('/[\/\\\\:*?"<>|]/', '_', $tituloFinal);
            $composerArtistName = $dadosContrato['cedente']['artistico'] ?? $dadosContrato['cedente']['nome'] ?? $contrato->cedente_nome;
            $compositorLimpo = preg_replace('/[\/\\\\:*?"<>|]/', '_', $composerArtistName);
            
            $tipoAditivo = $contrato->addendum_type === 'exclusividade' ? 'Conversão Exclusiva' : 'Extensão Simples';
            $fileNameToSave = "Aditivo_{$tipoAditivo}_{$artistaLimpo}_{$musicaLimpa}_{$compositorLimpo}_" . time() . "_" . $contrato->id . ".pdf";

            $identificadorOperacao = "OP-" . date('Y') . "-" . str_pad($pagamento->id ?? $contrato->pagamento_id ?? 0, 9, '0', STR_PAD_LEFT);
            $codigoLicenca = "ADIT-" . date('Y') . "-" . str_pad($contrato->id, 9, '0', STR_PAD_LEFT);

            if ($contrato->addendum_type === 'exclusividade') {
                $originalContractForAddendum = Contrato::find($contrato->original_contract_id);
                $meta = $originalContractForAddendum ? $originalContractForAddendum->dados_adicionais : [];
                $tipoOriginal = strtolower($meta['liberacao']['tipo'] ?? $meta['obra']['tipoLiberacao'] ?? '');
                $isBornExclusive = str_contains($tipoOriginal, 'exclusiv');

                $isAlreadyExclusive = $isBornExclusive || 
                    Contrato::where('original_contract_id', $contrato->original_contract_id)
                        ->where('addendum_type', 'exclusividade')
                        ->where('id', '<', $contrato->id)
                        ->exists();
                
                $templateContextKey = $isAlreadyExclusive 
                    ? 'TERMO_ADITIVO_DE_PRORROGACAO_DE_LICENCIAMENTO_EXCLUSIVO'
                    : 'TERMO_ADITIVO_DE_CONVERSAO_DE_LICENCIAMENTO_SIMPLES_PARA_EXCLUSIVO';
            } else {
                $templateContextKey = 'TERMO_ADITIVO_DE_PRORROGACAO_DE_VIGENCIA_DE_LICENCIAMENTO_SIMPLES';
            }

            $originalContract = Contrato::find($contrato->original_contract_id);
            $dadosContrato = $contrato->dados_adicionais ?? [];
            $musicId = $contrato->dados_adicionais['music_id'] ?? $originalContract?->dados_adicionais['music_id'] ?? null;
            $composerUserId = $originalContract?->dados_adicionais['composer_id'] ?? null;

            // Verificar se o aditivo pertence a uma obra gerenciada por Editora
            $publisherContractService = app(\App\Services\PublisherContractService::class);
            $editoraStatus = $publisherContractService->checkComposerTrackPublisher($musicId, $composerUserId, $templateContextKey);

            $dynamicVersion = null;
            $isEditoraAditivo = false;
            $editoraUser = null;

            if ($editoraStatus['is_managed']) {
                $isEditoraAditivo = true;
                $editoraUser = $editoraStatus['publisher_user'];
                if ($editoraStatus['has_ready_contract'] && $editoraStatus['contract_version']) {
                    $dynamicVersion = $editoraStatus['contract_version'];
                }
            } else {
                $dynamicVersion = ConsentVersion::where('context_key', $templateContextKey)
                    ->whereNotNull('published_at')
                    ->orderByDesc('published_at')
                    ->orderByDesc('id')
                    ->first();
            }

            // Fallback para detecção de Editora caso o contrato original seja de editora ou tenha CNPJ
            if (!$isEditoraAditivo && $originalContract) {
                $origMeta = $originalContract->dados_adicionais ?? [];
                if (!empty($origMeta['used_editora_contract']) || !empty($dadosContrato['used_editora_contract']) || (!empty($contrato->cedente_cpf) && strlen(preg_replace('/\D/', '', $contrato->cedente_cpf)) === 14)) {
                    $isEditoraAditivo = true;
                    $editoraId = $origMeta['editora_id'] ?? $dadosContrato['editora_id'] ?? null;
                    if ($editoraId) {
                        $pub = \App\Models\Publisher::find($editoraId);
                        $editoraUser = $pub?->user ?: \App\Models\User::find($pub?->publisher_user_id);
                    }
                }
            }

            if (!$dynamicVersion) {
                $dynamicVersion = ConsentVersion::where('context_key', $templateContextKey)
                    ->whereNotNull('published_at')
                    ->orderByDesc('published_at')
                    ->orderByDesc('id')
                    ->first();
            }

            if (!$dynamicVersion) {
                Log::error("Template $templateContextKey não encontrado para o aditivo {$contrato->id}.");
                return;
            }
            $codigoLicencaOriginal = $originalContract ? "CTR-" . date('Y', strtotime($originalContract->created_at)) . "-" . str_pad($originalContract->id, 9, '0', STR_PAD_LEFT) : '';
            $idOperacaoOriginal = ($originalContract && $originalContract->pagamento_id) ? "OP-" . date('Y', strtotime($originalContract->created_at)) . "-" . str_pad($originalContract->pagamento_id, 9, '0', STR_PAD_LEFT) : '';
            $versaoOriginal = '1.0';
            if ($originalContract) {
                $originalTemplate = \App\Models\ConsentVersion::where('context_key', 'CONTRATO_LICENCIAMENTO_MUSICAL')
                    ->whereNotNull('published_at')
                    ->where('published_at', '<=', $originalContract->created_at)
                    ->orderByDesc('published_at')
                    ->first();
                if ($originalTemplate) {
                    $versaoOriginal = $originalTemplate->version;
                }
            }

            // Lógica para prazo_adicional e nova_vigencia_final
            $prazoAdicional = $contrato->addendum_validity_period ? $contrato->addendum_validity_period . ' meses' : 'N/A';
            $novaVigenciaFinal = '';

            if ($originalContract) {
                $activationDate = $originalContract->pagamento && $originalContract->pagamento->status === 'Aprovado' 
                    ? \Carbon\Carbon::parse($originalContract->pagamento->updated_at)
                    : \Carbon\Carbon::parse($originalContract->created_at);
                
                $currentVigencia = (int) $originalContract->vigencia;
                $sumAllAditivos = \App\Models\Contrato::where('is_addendum', true)
                    ->where('original_contract_id', $originalContract->id)
                    ->sum('addendum_validity_period');
                $originalVigencia = $currentVigencia - $sumAllAditivos;
                if ($originalVigencia <= 0) {
                    $originalVigencia = 12; // Fallback
                }
                
                $previousAditivos = Contrato::where('is_addendum', true)
                    ->where('original_contract_id', $originalContract->id)
                    ->where('id', '<=', $contrato->id)
                    ->orderBy('id', 'asc')
                    ->get();
                    
                $runningMonths = $originalVigencia;
                foreach ($previousAditivos as $prev) {
                    $runningMonths += (int)$prev->addendum_validity_period;
                }
                
                $novaVigenciaFinal = $activationDate->copy()->addMonths($runningMonths)->format('d/m/Y');
            }

            $editoraNomeCompleto = $editoraUser?->razao_social 
                ?: ($editoraStatus['publisher']?->name 
                    ?: ($editoraUser?->nome_fantasia 
                        ?: ($editoraUser?->name ?: ($dadosContrato['cedente']['razao_social'] ?? $contrato->cedente_nome))));

            $rawCnpj = $editoraUser?->cnpj 
                ?: ($editoraStatus['publisher']?->document 
                    ?: ($contrato->cedente_cpf ?? $dadosContrato['cedente']['cnpj'] ?? $dadosContrato['cedente']['cpf'] ?? ''));

            $digitsCnpj = preg_replace('/\D/', '', (string) $rawCnpj);
            $editoraCnpj = (strlen($digitsCnpj) === 14) 
                ? preg_replace('/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/', '$1.$2.$3/$4-$5', $digitsCnpj)
                : $rawCnpj;

            $editoraEndereco = $editoraUser?->logradouro 
                ? ($editoraUser->logradouro . ', ' . $editoraUser->numero . ' - ' . $editoraUser->bairro . ' - ' . $editoraUser->cidade . '/' . $editoraUser->estado)
                : ($dadosContrato['cedente']['endereco'] ?? $contrato->cedente_endereco);
            $editoraEmail = $editoraUser?->email ?: ($dadosContrato['cedente']['email'] ?? $contrato->cedente_email);
            $editoraTelefone = $editoraUser?->phone ?: ($dadosContrato['cedente']['telefone'] ?? ($dadosContrato['cedente']['whatsapp'] ?? ''));

            $flatData = [
                'is_editora_document' => $isEditoraAditivo,
                'is_cedente_pj' => $isEditoraAditivo,
                'cedente_nome' => $isEditoraAditivo ? $editoraNomeCompleto : $contrato->cedente_nome,
                'cedente_artistico' => $isEditoraAditivo 
                    ? ($editoraUser?->nome_fantasia ?: $contrato->cedente_nome)
                    : ($dadosContrato['cedente']['artistico'] ?? ''),
                'cedente_cpf' => $isEditoraAditivo ? $editoraCnpj : ($contrato->cedente_cpf ?? $dadosContrato['cedente']['cpf'] ?? ''),
                'cedente_cnpj' => $isEditoraAditivo ? $editoraCnpj : '',
                'cedente_rg' => $isEditoraAditivo ? '' : ($dadosContrato['cedente']['rg'] ?? ''),
                'cedente_org_expeditor' => $isEditoraAditivo ? '' : ($dadosContrato['cedente']['org_expeditor'] ?? ''),
                'cedente_data_nascimento' => $isEditoraAditivo ? '' : ($dadosContrato['cedente']['data_nascimento'] ?? ''),
                'cedente_nacionalidade' => $isEditoraAditivo ? 'pessoa jurídica de direito privado' : 'brasileiro(a)',
                'cedente_endereco' => $isEditoraAditivo ? $editoraEndereco : ($dadosContrato['cedente']['endereco'] ?? ''),
                'cedente_cep' => $isEditoraAditivo ? ($editoraUser?->cep ?: $contrato->cedente_cep) : ($dadosContrato['cedente']['cep'] ?? ''),
                'cedente_email' => $isEditoraAditivo ? $editoraEmail : $contrato->cedente_email,
                'cedente_whatsapp' => $isEditoraAditivo ? ($editoraUser?->phone ?: ($dadosContrato['cedente']['whatsapp'] ?? '')) : ($dadosContrato['cedente']['whatsapp'] ?? ''),
                'cedente_telefone' => $isEditoraAditivo ? $editoraTelefone : ($dadosContrato['cedente']['telefone'] ?? ''),
                'cedente_redes_sociais' => $isEditoraAditivo ? '' : ($dadosContrato['cedente']['redes_sociais'] ?? ''),

                // Dados exclusivos da Editora para assinatura eletrônica e templates
                'razao_social_editora'  => $editoraNomeCompleto,
                'editora_razao'         => $editoraNomeCompleto,
                'publisher_razao'       => $editoraNomeCompleto,
                'nome_fantasia_editora' => $editoraUser?->nome_fantasia ?: $editoraNomeCompleto,
                'cnpj_editora'          => $editoraCnpj,
                'editora_cnpj'          => $editoraCnpj,
                'publisher_cnpj'        => $editoraCnpj,
                'endereco_editora'      => $editoraEndereco,
                'email_editora'         => $editoraEmail,
                'telefone_editora'      => $editoraTelefone,
                
                'artista_nome' => $dadosContrato['artista']['nome'] ?? '',
                'artista_artistico' => $dadosContrato['artista']['artistico'] ?? '',
                'artista_cpf' => $dadosContrato['artista']['cpf'] ?? '',
                'artista_data_nascimento' => $dadosContrato['artista']['nascimento'] ?? '',
                'artista_endereco' => ($dadosContrato['artista']['logradouro'] ?? '') . ', ' . ($dadosContrato['artista']['numero'] ?? '') . ' - ' . ($dadosContrato['artista']['bairro'] ?? '') . ' - ' . ($dadosContrato['artista']['cidade'] ?? '') . '/' . ($dadosContrato['artista']['estado'] ?? ''),
                'artista_cep' => $dadosContrato['artista']['cep'] ?? '',
                'artista_email' => $dadosContrato['artista']['email'] ?? '',
                'artista_telefone' => $dadosContrato['artista']['telefone'] ?? '',
                
                'responsavel_nome' => $dadosContrato['responsavel']['nome_completo'] ?? $dadosContrato['artista']['nome'] ?? '',
                'responsavel_cpf' => $dadosContrato['responsavel']['cpf'] ?? $dadosContrato['artista']['cpf'] ?? '',
                'is_responsavel_cnpj' => strlen(preg_replace('/[^0-9]/', '', $dadosContrato['responsavel']['cpf'] ?? $dadosContrato['artista']['cpf'] ?? '')) > 11,
                'is_responsavel_cpf' => strlen(preg_replace('/[^0-9]/', '', $dadosContrato['responsavel']['cpf'] ?? $dadosContrato['artista']['cpf'] ?? '')) <= 11,
                'responsavel_data_nascimento' => $dadosContrato['responsavel']['data_nascimento'] ?? $dadosContrato['artista']['nascimento'] ?? '',
                'responsavel_endereco' => ($dadosContrato['responsavel']['logradouro'] ?? '') . ', ' . ($dadosContrato['responsavel']['numero'] ?? '') . ' - ' . ($dadosContrato['responsavel']['bairro'] ?? '') . ' - ' . ($dadosContrato['responsavel']['cidade'] ?? '') . '/' . ($dadosContrato['responsavel']['estado'] ?? ''),
                'responsavel_cep' => $dadosContrato['responsavel']['cep'] ?? $dadosContrato['artista']['cep'] ?? '',
                'responsavel_email' => $dadosContrato['responsavel']['email'] ?? $dadosContrato['artista']['email'] ?? '',
                'responsavel_telefone' => $dadosContrato['responsavel']['telefone'] ?? $dadosContrato['artista']['telefone'] ?? '',
                
                'obra_titulo' => $tituloFinal . (!empty($dadosContrato['obra']['is_instrumental']) ? ' (Instrumental)' : ' (Letra e Melodia)'),
                'obra_tipo_liberacao' => $contrato->tipo_liberacao ?? $dadosContrato['obra']['tipoLiberacao'] ?? '',
                'obra_percentual' => $contrato->percentual,
                'obra_compositores_lista' => collect($dadosContrato['compositores'] ?? [])->map(function($c) { 
                    $nome = !empty($c['artistico']) ? $c['artistico'] : $c['nome'];
                    return $nome . ' (' . $c['percentual'] . '%)'; 
                })->implode(', '),
                'obra_formato_disponibilidade' => $dadosContrato['obra']['formato'] ?? 'Todos',
                'obra_vigencia' => $contrato->vigencia,
                'obra_letra' => implode('', array_map(function($l) { 
                    $t = trim($l);
                    if ($t === '') {
                        return '<br>';
                    }
                    $t = mb_strtoupper(mb_substr($t, 0, 1, 'UTF-8'), 'UTF-8') . mb_substr($t, 1, null, 'UTF-8');
                    return '<span style="display: block; min-height: 1.6em; page-break-inside: avoid; font-size: 14px;">' . e($t) . '</span>'; 
                }, explode("\n", str_replace("\r", "", $dadosContrato['obra']['letra'] ?? '')))),
                
                'is_liberacao_simples' => stripos($contrato->tipo_liberacao ?? '', 'simples') !== false,
                'is_instrumental' => !empty($dadosContrato['obra']['is_instrumental']),
                'tem_onus' => str_replace(',', '.', $dadosContrato['obra']['valorOnus'] ?? '0') > 0,
                
                'cidade_data_extenso' => '',
                'cidade_assinatura' => $isEditoraAditivo ? ($editoraUser?->cidade ? ($editoraUser->cidade . '/' . $editoraUser->estado) : 'Salvador/BA') : ($dadosContrato['cedente']['cidade'] ?? 'Salvador/BA'),
                'data_assinatura_formatada' => date('d/m/Y H:i:s') . ' -03',
                'data_contrato' => date('d/m/Y'),
                
                'is_extension' => $contrato->addendum_type === 'extensao',
                'is_exclusividade' => $contrato->addendum_type === 'exclusividade',
                'prazo_adicional' => $prazoAdicional,
                'nova_vigencia_final' => $novaVigenciaFinal,
                
                // Variáveis exclusivas da conversão (snapshot salvo no aditivo)
                'versao_contratual_aditivo' => $dynamicVersion->version ?? '1.0',
                'data_eficacia_aditivo' => \Carbon\Carbon::parse($contrato->created_at)->format('d/m/Y'),
                'titulo_obra_convertida' => $tituloFinal,
                'id_obra_convertida' => $contrato->dados_adicionais['music_id'] ?? 'N/D',
                'valor_total_licenca_simples_original' => 'R$ ' . number_format(($contrato->dados_adicionais['valor_total_licenca_simples_original'] ?? 0) / 100, 2, ',', '.'),
                'quantidade_musicas_pacote_simples' => $contrato->dados_adicionais['quantidade_musicas_pacote_simples'] ?? 1,
                'valor_medio_por_musica_simples' => 'R$ ' . number_format(($contrato->dados_adicionais['valor_medio_por_musica_simples'] ?? 0) / 100, 2, ',', '.'),
                'prazo_licenca_simples_original_meses' => ($contrato->dados_adicionais['prazo_licenca_simples_original_meses'] ?? 0) . ' meses',
                'valor_mensal_musica_simples' => 'R$ ' . number_format(($contrato->dados_adicionais['valor_mensal_musica_simples'] ?? 0) / 100, 2, ',', '.'),
                'meses_remanescentes_musica_convertida' => ((int) round((float) ($contrato->dados_adicionais['meses_remanescentes_musica_convertida'] ?? 0))) . ' meses',
                'credito_migracao_musica' => 'R$ ' . number_format(($contrato->dados_adicionais['credito_migracao_musica'] ?? 0) / 100, 2, ',', '.'),
                'valor_licenca_exclusiva_bruto' => 'R$ ' . number_format(($contrato->dados_adicionais['valor_licenca_exclusiva_bruto'] ?? 0) / 100, 2, ',', '.'),
                'desconto_comercial_exclusiva' => 'R$ ' . number_format(($contrato->dados_adicionais['desconto_comercial_exclusiva'] ?? 0) / 100, 2, ',', '.'),
                'valor_licenca_exclusiva_final' => 'R$ ' . number_format(($contrato->dados_adicionais['valor_licenca_exclusiva_final'] ?? 0) / 100, 2, ',', '.'),

                'codigo_aditivo' => $codigoLicenca,
                'id_operacao_aditivo' => $identificadorOperacao,
                'codigo_licenca_vinculada_original' => $codigoLicencaOriginal,
                'id_operacao_vinculada_original' => $idOperacaoOriginal,
                'versao_contratual_contrato_original' => $versaoOriginal,
                'prazo_adicional_exclusivo' => $prazoAdicional,

                // Aliases para o Termo de Prorrogação
                'titulo_obra' => $tituloFinal,
                'id_obra' => $contrato->dados_adicionais['music_id'] ?? 'N/D',
                'prazo_prorrogacao' => $prazoAdicional,
                'valor_prorrogacao_bruto' => 'R$ ' . number_format(($contrato->dados_adicionais['valor_licenca_exclusiva_bruto'] ?? 0) / 100, 2, ',', '.'),
                'desconto_comercial' => 'R$ ' . number_format(($contrato->dados_adicionais['desconto_comercial_exclusiva'] ?? 0) / 100, 2, ',', '.'),
                'valor_prorrogacao_final' => 'R$ ' . number_format(($contrato->dados_adicionais['valor_licenca_exclusiva_final'] ?? 0) / 100, 2, ',', '.'),

                
                'protocolo' => 'AUT-' . date('Y') . '-' . str_pad($contrato->id, 9, '0', STR_PAD_LEFT),
                'ip_address' => request()->ip() ?? '127.0.0.1',
                'hash_assinatura' => hash('sha256', 'hash_' . $contrato->id),
            ];

            $templateContent = $dynamicVersion->content_html;
            $hasLetra = !empty(trim(strip_tags($dadosContrato['obra']['letra'] ?? '')));
            if (!empty($dadosContrato['obra']['is_instrumental']) || !$hasLetra) {
                $templateContent = preg_replace('/\<font[^>]*>\s*&nbsp;\{\{quebra_pagina\}\}<\/font>\s*<br \/>\s*\<font[^>]*>.*?LETRA DA OBRA.*?(?=\{\{assinatura_autorizante\}\}|\{\{assinatura_plataforma\}\})/is', '', $templateContent);
            }

            $contentHtml = $parserService->parse($templateContent, $flatData);

            if ($isEditoraAditivo && $editoraUser) {
                $pdfContent = $publisherContractService->generateEditoraContractPdf(
                    $dynamicVersion,
                    $flatData,
                    $editoraUser,
                    $tituloFinal
                );
            } else {
                $viewHtml = view('contratos.dinamico', [
                    'contentHtml' => $contentHtml,
                    'title' => $tituloFinal
                ])->render();

                if (!file_exists(storage_path('app/temp'))) {
                    mkdir(storage_path('app/temp'), 0777, true);
                }

                $mpdf = new \Mpdf\Mpdf([
                    'format' => 'A4',
                    'margin_header' => 0,
                    'margin_footer' => 0,
                    'margin_top' => 50,
                    'margin_bottom' => 26.5,
                    'margin_left' => 0,
                    'margin_right' => 0,
                    'tempDir' => storage_path('app/temp'),
                    'default_font' => 'sans-serif',
                ]);
                $mpdf->showWatermarkImage = true;
                $mpdf->shrink_tables_to_fit = 0;
                $mpdf->WriteHTML($viewHtml);
                $pdfContent = $mpdf->Output('', 'S');
            }

            // ✅ REGISTRAR HASHES PARA O VALIDADOR DE CONTRATOS (calculado sobre o PDF legível original)
            $hashMd5 = md5($pdfContent);
            $hash256 = hash('sha256', $pdfContent);
            $hash512 = hash('sha512', $pdfContent);

            // Criptografar e armazenar no storage privado
            $encService = app(\App\Services\Security\EncryptedDocumentService::class);
            $privateDir = storage_path('app/private/contratos');
            if (!file_exists($privateDir)) {
                mkdir($privateDir, 0755, true);
            }
            $targetPath = $privateDir . '/' . $fileNameToSave;
            $encService->encryptRawString($pdfContent, $targetPath, [
                'mime' => 'application/pdf',
                'ext' => 'pdf',
                'contrato_id' => $contrato->id,
                'is_addendum' => true,
            ]);

            // Remover do disco público caso exista
            if (Storage::disk('public')->exists("contratos/{$fileNameToSave}")) {
                Storage::disk('public')->delete("contratos/{$fileNameToSave}");
            }
            
            $contrato->arquivo = $fileNameToSave;
            $contrato->save();

            // ✅ REGISTRAR HASHES PARA O VALIDADOR DE CONTRATOS
            try {

                \Illuminate\Support\Facades\DB::table('documents')->insert([
                    'payment_id' => $contrato->pagamento_id,
                    'document_name_original' => $fileNameToSave,
                    'pdf_filename' => $fileNameToSave,
                    'storage_path' => 'contratos/' . $fileNameToSave,
                    'hash256' => $hash256,
                    'hash512' => $hash512,
                    'hashmd5' => $hashMd5,
                    'ip_validate' => '127.0.0.1',
                    'signature_status' => 'VALIDATED',
                    'status_signature_validated_at' => now(),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            } catch (\Exception $e) {
                Log::error('Erro ao registrar hashes do aditivo no validador', [
                    'aditivo_id' => $contrato->id,
                    'error' => $e->getMessage()
                ]);
            }

            Log::info("Aditivo gerado com sucesso: {$fileNameToSave}");

            // ✅ Notificações do Protocolo de Aditivo
            try {
                // 1. Notificar o Comprador (Pagador)
                if ($pagamento && $pagamento->user) {
                    \App\Services\NotificationService::notify(
                        $pagamento->user,
                        'license.addendum.purchased',
                        'Aditivo Concluído! 📄',
                        "O seu Aditivo para a música '{$tituloFinal}' foi processado e o documento já está disponível.",
                        'Contratos',
                        'high',
                        ['buttons' => [['label' => 'Ver Detalhes', 'url' => "/escritorio-virtual/licenciamentos/{$pagamento->id}", 'primary' => true]]]
                    );
                }

                // 2. Notificar os Compositores Envolvidos
                $compositoresNotificados = [];
                if (!empty($dadosContrato['compositores']) && is_array($dadosContrato['compositores'])) {
                    foreach ($dadosContrato['compositores'] as $compData) {
                        $composerUser = null;
                        if (!empty($compData['id'])) {
                            $composerUser = \App\Models\User::find($compData['id']);
                        } elseif (!empty($compData['email'])) {
                            $composerUser = \App\Models\User::where('email', $compData['email'])->first();
                        }

                        if ($composerUser && !in_array($composerUser->id, $compositoresNotificados)) {
                            \App\Services\NotificationService::notify(
                                $composerUser,
                                'contract.addendum.generated',
                                'Novo Aditivo de Licenciamento! 🚀',
                                "A música '{$tituloFinal}' recebeu um Aditivo (Extensão ou Exclusividade). O licenciamento original foi atualizado e os royalties foram depositados na sua carteira.",
                                'Contratos',
                                'high',
                                ['buttons' => [['label' => 'Ver Extrato', 'url' => '/escritorio-virtual/extrato', 'primary' => true]]]
                            );
                            $compositoresNotificados[] = $composerUser->id;
                        }
                    }
                }
            } catch (\Exception $e) {
                Log::error("Erro ao enviar notificações do Aditivo {$this->aditivoId}: " . $e->getMessage());
            }

        } catch (\Exception $e) {
            Log::error("Erro ao gerar PDF do Aditivo {$this->aditivoId}: " . $e->getMessage());
        }
    }
}
