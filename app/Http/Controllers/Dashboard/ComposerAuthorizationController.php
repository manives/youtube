<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\ComposerAuthorization;
use App\Models\Setting;
use Illuminate\Http\Request;
use App\Services\ConsentService;
use App\Services\LegalParserService;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

class ComposerAuthorizationController extends Controller
{
    protected $consentService;
    protected $parserService;

    public function __construct(ConsentService $consentService, LegalParserService $parserService)
    {
        $this->consentService = $consentService;
        $this->parserService = $parserService;
    }
    /**
     * Retorna o status da autorização do compositor considerando o versionamento.
     */
    public function status()
    {
        // Auto-fix para o erro de payment_id obrigatório na tabela documents
        try {
            $column = \Illuminate\Support\Facades\DB::select("SHOW COLUMNS FROM documents LIKE 'payment_id'");
            if ($column && $column[0]->Null === 'NO') {
                \Illuminate\Support\Facades\DB::statement('ALTER TABLE documents MODIFY payment_id BIGINT UNSIGNED NULL');
                // Drop FK se existir para evitar erros de integridade ao inserir null
                try {
                    \Illuminate\Support\Facades\DB::statement('ALTER TABLE documents DROP FOREIGN KEY documents_payment_id_foreign');
                } catch (\Exception $fkEx) {}
            }
        } catch (\Exception $e) {
            \Log::error("Erro ao ajustar tabela documents: " . $e->getMessage());
        }

        $user = Auth::user();
        $currentVersion = Setting::where('key', 'composer_auth_term_version')->value('value') ?? '1.0';

        // Buscar a autorização MAIS RECENTE que foi verificada (ativa ou revogada)
        $auth = ComposerAuthorization::where('user_id', $user->id)
            ->whereNotNull('verified_at')
            ->orderBy('created_at', 'desc')
            ->first();

        // Se a mais recente foi revogada, ou não existe, consideramos como "não autorizado" (para permitir nova autorização)
        $isAuthorized = $auth && !$auth->revoked_at;

        // Buscar o conteúdo dinâmico do termo de autorização
        $pendingAuth = $this->consentService->getPendingConsents('TERMO_MANDATO_AUTORIZACAO');
        $dynamicTerm = !empty($pendingAuth) ? (object) $pendingAuth[0] : null;

        // Buscar o conteúdo dinâmico do termo de revogação
        $pendingRevocation = $this->consentService->getPendingConsents('TERMO_REVOGACAO_MANDATO');
        $dynamicRevocation = !empty($pendingRevocation) ? (object) $pendingRevocation[0] : null;

        // Fallback para busca por título se não encontrar pela chave de contexto (Autorização)
        if (!$dynamicTerm) {
            $dynamicTerm = \App\Models\ConsentVersion::where('title', 'LIKE', '%Autorização para Representação%')
                ->whereNotNull('published_at')
                ->orderByDesc('version')
                ->orderByDesc('id')
                ->first();
        }

        // Fallback para busca por título se não encontrar pela chave de contexto (Revogação)
        if (!$dynamicRevocation) {
            $dynamicRevocation = \App\Models\ConsentVersion::where('title', 'LIKE', '%Revogação de Autorização%')
                ->whereNotNull('published_at')
                ->orderByDesc('version')
                ->orderByDesc('id')
                ->first();
        }

        $platform_razao = Setting::where('key', 'platform_razao_social')->value('value') ?? 'COMPOSITOR.TOP';
        $platform_cnpj = Setting::where('key', 'platform_cnpj')->value('value') ?? '52.279.912/0001-50';
        $platform_fantasia = Setting::where('key', 'platform_nome_fantasia')->value('value') ?? 'Compositor.Top';
        $platform_address = Setting::where('key', 'platform_address')->value('value') ?? 'Rua José Alves, 40, Nova Brasília de Itapuã, Salvador-BA, 41611-125';
        $platform_email = Setting::where('key', 'platform_email')->value('value') ?? 'contato@compositor.top';

        $rawAuthTermContent = $dynamicTerm ? ($dynamicTerm->content ?? $dynamicTerm->content_html) : null;
        $parsedAuthTermContent = $rawAuthTermContent;

        if ($isAuthorized && $auth) {
            $parseData = [
                'user' => $user,
                'auth' => $auth,
                'platform_cnpj' => $platform_cnpj,
                'platform_razao' => $platform_razao,
                'platform_fantasia' => $platform_fantasia,
                'platform_address' => $platform_address,
                'platform_email' => $platform_email,
                'date' => $auth->verified_at->format('d/m/Y H:i:s'),
                'protocolo' => '#AUT-' . str_pad($auth->id, 6, '0', STR_PAD_LEFT),
                'hash_assinatura' => $auth->signature_hash ?? '...',
                'data_assinatura_formatada' => $auth->verified_at->format('d/m/Y H:i:s'),
                'cedente_nome' => $user->name,
                'cedente_cpf' => $user->cpf,
                'cedente_email' => $user->email,
                'user_name' => $user->name,
                'user_cpf' => $user->cpf,
                'user_email' => $user->email,
                'razao_social_plataforma' => $platform_razao,
                'nome_fantasia_plataforma' => $platform_fantasia,
                'cnpj_plataforma' => $platform_cnpj,
                'endereco_plataforma' => $platform_address,
                'ip_address' => $auth->ip_address ?? request()->ip(),
                'hashes' => ['md5' => '...', 'sha256' => $auth->signature_hash ?? '...', 'sha512' => '...']
            ];

            if ($rawAuthTermContent) {
                if (!str_contains($rawAuthTermContent, 'assinatura_autorizante')) {
                    $rawAuthTermContent .= "\n<p>{{assinatura_autorizante}}</p>";
                }
                $parsedAuthTermContent = $this->parserService->parse($rawAuthTermContent, $parseData);
            } else {
                $parsedAuthTermContent = view('pdfs.composer_authorization', $parseData)->render();
            }
        }

        $rawRevocationTermContent = $dynamicRevocation ? ($dynamicRevocation->content ?? $dynamicRevocation->content_html) : null;
        $parsedRevocationTermContent = $rawRevocationTermContent;

        if ($rawRevocationTermContent) {
            $parseRevData = [
                'user' => $user,
                'auth' => $auth,
                'platform_cnpj' => $platform_cnpj,
                'platform_razao' => $platform_razao,
                'platform_fantasia' => $platform_fantasia,
                'platform_address' => $platform_address,
                'platform_email' => $platform_email,
                'date' => $auth && $auth->revoked_at ? $auth->revoked_at->format('d/m/Y H:i:s') : now()->format('d/m/Y H:i:s'),
                'protocolo' => '#REV-' . str_pad($auth->id ?? 0, 6, '0', STR_PAD_LEFT),
                'hash_assinatura' => $auth->revocation_hash ?? '...',
                'data_assinatura_formatada' => $auth && $auth->revoked_at ? $auth->revoked_at->format('d/m/Y H:i:s') : now()->format('d/m/Y H:i:s'),
                'cedente_nome' => $user->name,
                'cedente_cpf' => $user->cpf,
                'cedente_email' => $user->email,
                'user_name' => $user->name,
                'user_cpf' => $user->cpf,
                'user_email' => $user->email,
                'razao_social_plataforma' => $platform_razao,
                'nome_fantasia_plataforma' => $platform_fantasia,
                'cnpj_plataforma' => $platform_cnpj,
                'endereco_plataforma' => $platform_address,
                'ip_address' => request()->ip(),
                'hashes' => ['md5' => '...', 'sha256' => $auth->revocation_hash ?? '...', 'sha512' => '...']
            ];
            $parsedRevocationTermContent = $this->parserService->parse($rawRevocationTermContent, $parseRevData);
        } else {
            $parseRevData = [
                'user' => $user,
                'auth' => $auth,
                'platform_cnpj' => $platform_cnpj,
                'platform_razao' => $platform_razao,
                'platform_fantasia' => $platform_fantasia,
                'platform_address' => $platform_address,
                'platform_email' => $platform_email,
                'date' => $auth && $auth->revoked_at ? $auth->revoked_at->format('d/m/Y H:i:s') : now()->format('d/m/Y H:i:s'),
                'protocolo' => '#REV-' . str_pad($auth->id ?? 0, 6, '0', STR_PAD_LEFT),
                'hash_assinatura' => $auth->revocation_hash ?? '...',
                'data_assinatura_formatada' => $auth && $auth->revoked_at ? $auth->revoked_at->format('d/m/Y H:i:s') : now()->format('d/m/Y H:i:s'),
                'cedente_nome' => $user->name,
                'cedente_cpf' => $user->cpf,
                'cedente_email' => $user->email,
                'user_name' => $user->name,
                'user_cpf' => $user->cpf,
                'user_email' => $user->email,
                'razao_social_plataforma' => $platform_razao,
                'nome_fantasia_plataforma' => $platform_fantasia,
                'cnpj_plataforma' => $platform_cnpj,
                'endereco_plataforma' => $platform_address,
                'ip_address' => request()->ip(),
                'hashes' => ['md5' => '...', 'sha256' => $auth->revocation_hash ?? '...', 'sha512' => '...']
            ];
            $parsedRevocationTermContent = view('pdfs.composer_revocation', $parseRevData)->render();
        }

        $platform = [
            'razao_social' => $platform_razao,
            'cnpj' => $platform_cnpj,
            'nome_fantasia' => $platform_fantasia,
            'address' => $platform_address,
            'email' => $platform_email,
            'term_version' => $dynamicTerm ? $dynamicTerm->version : ($currentVersion ?? '1.0'),
            'term_title' => $dynamicTerm ? $dynamicTerm->title : 'TERMO DE AUTORIZAÇÃO PARA REPRESENTAÇÃO E ASSINATURA DIGITAL',
            'auth_term_content' => $parsedAuthTermContent,
            'revocation_term_content' => $parsedRevocationTermContent,
            'revocation_term_title' => $dynamicRevocation ? $dynamicRevocation->title : 'TERMO DE REVOGAÇÃO DE AUTORIZAÇÃO PARA REPRESENTAÇÃO E ASSINATURA DIGITAL',
            'revocation_term_version' => $dynamicRevocation ? $dynamicRevocation->version : '1.0'
        ];
        $revocationPdfUrl = null;
        if ($auth && $auth->revoked_at) {
            $path = $auth->revocation_pdf_path;
            if (!$path) {
                if (\Storage::disk('public')->exists('authorizations')) {
                    $files = \Storage::disk('public')->files('authorizations');
                    $userFiles = array_filter($files, function($file) use ($user) {
                        return strpos($file, 'revocation_' . $user->id . '_') !== false;
                    });
                    if (!empty($userFiles)) {
                        rsort($userFiles);
                        $path = $userFiles[0];
                        $auth->revocation_pdf_path = $path;
                        $auth->save();
                    }
                }
            }
            if ($path) {
                $revocationPdfUrl = route('dashboard.composer.auth.revocation-pdf', ['auth_id' => $auth->id]);
            }
        }

        $pendingAuth = null;
        $hasPendingCode = false;
        $pendingCodeSentAt = null;
        $pendingCodeExpiresAt = null;
        $expiresInSeconds = 0;
        $expiryMinutes = (int) (Setting::where('key', 'composer_auth_code_expiry_minutes')->value('value') ?? 30);

        if (!$isAuthorized) {
            $pendingAuth = ComposerAuthorization::where('user_id', $user->id)
                ->whereNull('verified_at')
                ->whereNotNull('verification_code')
                ->whereNotNull('code_sent_at')
                ->where('term_version', $currentVersion)
                ->orderBy('created_at', 'desc')
                ->first();

            if ($pendingAuth && $pendingAuth->code_sent_at) {
                $expiresAt = $pendingAuth->code_sent_at->copy()->addMinutes($expiryMinutes);
                if ($expiresAt->isFuture()) {
                    $hasPendingCode = true;
                    $pendingCodeSentAt = $pendingAuth->code_sent_at->toIso8601String();
                    $pendingCodeExpiresAt = $expiresAt->toIso8601String();
                    $expiresInSeconds = max(0, (int) round(now()->diffInSeconds($expiresAt, false)));
                }
            }
        }

        return response()->json([
            'authorized' => $isAuthorized,
            'revoked' => $auth && $auth->revoked_at,
            'has_pending_code' => $hasPendingCode,
            'pending_code_sent_at' => $pendingCodeSentAt,
            'pending_code_expires_at' => $pendingCodeExpiresAt,
            'expires_in_seconds' => $expiresInSeconds,
            'platform' => $platform,
            'details' => $auth ? [
                'id' => $auth->id,
                'verified_at' => $auth->verified_at->format('d/m/Y H:i'),
                'pdf_url' => $auth->pdf_path ? route('dashboard.composer.auth.pdf', ['auth_id' => $auth->id]) : null,
                'revoked_at' => $auth->revoked_at ? $auth->revoked_at->format('d/m/Y H:i') : null,
                'revocation_pdf_url' => $revocationPdfUrl,
                'hash' => $auth->signature_hash,
                'ip_address' => $auth->ip_address,
                'version' => $auth->term_version
            ] : null
        ]);
    }

    /**
     * Envia o código de verificação para o e-mail do usuário.
     */
    public function sendCode(Request $request)
    {
        $user = Auth::user();

        if (!$user->todosDadosCompletos()) {
            return response()->json([
                'success' => false,
                'message' => 'Complete seu cadastro (Identidade, Endereço e Contato) antes de assinar o mandato de autorização.',
                'missing_fields' => $user->missing_fields,
            ], 422);
        }

        $code = str_pad(rand(0, 999999), 6, '0', STR_PAD_LEFT);
        $currentVersion = Setting::where('key', 'composer_auth_term_version')->value('value') ?? '1.0';

        // Salva ou atualiza a tentativa de autorização para a versão atual
        ComposerAuthorization::updateOrCreate(
            ['user_id' => $user->id, 'verified_at' => null, 'term_version' => $currentVersion],
            [
                'term_content' => $request->term_content,
                'verification_code' => $code,
                'code_sent_at' => now(),
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
            ]
        );

        // Enviar e-mail real
        \Mail::to($user->email)->send(new \App\Mail\ComposerAuthCode($code, $currentVersion, $user->display_name));
        
        // Para fins de desenvolvimento, também logamos o código
        \Log::info("Código de autorização V{$currentVersion} para o compositor {$user->display_name}: {$code}");

        $expiryMinutes = (int) (Setting::where('key', 'composer_auth_code_expiry_minutes')->value('value') ?? 30);

        return response()->json([
            'success' => true,
            'message' => 'Código enviado para o seu e-mail.',
            'expires_in_seconds' => $expiryMinutes * 60,
        ]);
    }

    /**
     * Verifica o código e gera o PDF de autorização.
     */
    public function verifyCode(Request $request)
    {
        $request->validate([
            'code' => 'required|string|size:6',
        ]);

        $user = Auth::user();

        if (!$user->todosDadosCompletos()) {
            return response()->json([
                'success' => false,
                'message' => 'Complete seu cadastro antes de validar o mandato de autorização.',
                'missing_fields' => $user->missing_fields,
            ], 422);
        }

        $currentVersion = Setting::where('key', 'composer_auth_term_version')->value('value') ?? '1.0';

        // Busca a autorização pendente do usuário
        $auth = ComposerAuthorization::where('user_id', $user->id)
            ->whereNull('verified_at')
            ->where('term_version', $currentVersion)
            ->orderBy('created_at', 'desc')
            ->first();

        if (!$auth) {
            return response()->json([
                'success' => false,
                'message' => 'Nenhuma solicitação de autorização pendente foi encontrada.'
            ], 422);
        }

        $expiryMinutes = (int) (Setting::where('key', 'composer_auth_code_expiry_minutes')->value('value') ?? 30);
        if ($auth->code_sent_at && $auth->code_sent_at->copy()->addMinutes($expiryMinutes)->isPast()) {
            return response()->json([
                'success' => false,
                'code_expired' => true,
                'message' => 'O código de verificação expirou. Por favor, solicite um novo código.'
            ], 422);
        }

        if ((string)$auth->verification_code !== (string)$request->code) {
            return response()->json([
                'success' => false,
                'message' => 'Código de verificação inválido ou incorreto.'
            ], 422);
        }

        // Atualiza a versão do termo para a atual no momento da validação
        $auth->term_version = $currentVersion;

        // Marcar como verificado
        $auth->verified_at = now();
        
        // Obter configurações da plataforma
        $platform_cnpj = Setting::where('key', 'platform_cnpj')->value('value') ?? '52.279.912/0001-50';
        $platform_razao = Setting::where('key', 'platform_razao_social')->value('value') ?? 'COMPOSITOR.TOP';
        $platform_fantasia = Setting::where('key', 'platform_nome_fantasia')->value('value') ?? 'Compositor.Top';
        $platform_address = Setting::where('key', 'platform_address')->value('value') ?? 'Rua José Alves, 40, Nova Brasília de Itapuã, Salvador-BA, 41611-125';
        $platform_email = Setting::where('key', 'platform_email')->value('value') ?? 'contato@compositor.top';

        // 1. Gerar PDF temporário para calcular hashes iniciais para o carimbo
        // Buscar conteúdo dinâmico para o PDF
        $pendingAuth = $this->consentService->getPendingConsents('TERMO_MANDATO_AUTORIZACAO');
        $dynamicTerm = !empty($pendingAuth) ? (object) $pendingAuth[0] : null;
        
        if (!$dynamicTerm) {
            $dynamicTerm = \App\Models\ConsentVersion::where('context_key', 'TERMO_MANDATO_AUTORIZACAO')
                ->whereNotNull('published_at')
                ->orderByDesc('version')
                ->orderByDesc('id')
                ->first();
        }

        $termContent = $dynamicTerm ? ($dynamicTerm->content ?? $dynamicTerm->content_html) : null;
        if ($termContent) {
            if (!str_contains($termContent, 'assinatura_autorizante')) {
                $termContent .= "\n<p>{{assinatura_autorizante}}</p>";
            }
        }

        $data = [
            'user' => $user,
            'auth' => $auth,
            'platform_cnpj' => $platform_cnpj,
            'platform_razao' => $platform_razao,
            'platform_fantasia' => $platform_fantasia,
            'platform_address' => $platform_address,
            'platform_email' => $platform_email,
            'date' => $auth->verified_at->format('d/m/Y H:i:s'),
            'protocolo' => '#AUT-' . str_pad($auth->id, 6, '0', STR_PAD_LEFT),
            'hash_assinatura' => $auth->signature_hash ?? '...',
            'data_assinatura_formatada' => $auth->verified_at->format('d/m/Y H:i:s'),
            'cedente_nome' => $user->name,
            'cedente_cpf' => $user->cpf,
            'cedente_email' => $user->email,
            'user_name' => $user->name,
            'user_cpf' => $user->cpf,
            'user_email' => $user->email,
            'razao_social_plataforma' => $platform_razao,
            'nome_fantasia_plataforma' => $platform_fantasia,
            'cnpj_plataforma' => $platform_cnpj,
            'endereco_plataforma' => $platform_address,
            'ip_address' => $request->ip(),
            'auth' => $auth,
            'hashes' => ['md5' => '...', 'sha256' => '...', 'sha512' => '...'] 
        ];

        // Se tivermos conteúdo dinâmico, processamos com o parser
        if ($termContent) {
            $parsedContent = $this->parserService->parse($termContent, $data);
            $viewHtml = view('pdfs.dynamic_wrapper', ['content' => $parsedContent, 'title' => $dynamicTerm->title])->render();
        } else {
            $viewHtml = view('pdfs.composer_authorization', $data)->render();
        }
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
            'tempDir' => storage_path('app/temp')
        ]);
        $mpdf->showWatermarkImage = true;
        $mpdf->shrink_tables_to_fit = 0;
        $mpdf->WriteHTML($viewHtml);
        $pdfContent = $mpdf->Output('', 'S');

        $placeholderHashes = [
            'md5'    => md5($pdfContent),
            'sha256' => hash('sha256', $pdfContent),
            'sha512' => hash('sha512', $pdfContent)
        ];

        // 2. Gerar PDF final com os hashes reais no carimbo
        $data['hashes'] = $placeholderHashes;
        $data['hash_assinatura'] = $placeholderHashes['sha256'];
        
        if ($termContent) {
            $parsedContentFinal = $this->parserService->parse($termContent, $data);
            $viewHtmlFinal = view('pdfs.dynamic_wrapper', ['content' => $parsedContentFinal, 'title' => $dynamicTerm->title])->render();
        } else {
            $viewHtmlFinal = view('pdfs.composer_authorization', $data)->render();
        }

        $mpdfFinal = new \Mpdf\Mpdf([
            'format' => 'A4',
            'margin_header' => 0,
            'margin_footer' => 0,
            'margin_top' => 50,
            'margin_bottom' => 26.5,
            'margin_left' => 0,
            'margin_right' => 0,
            'tempDir' => storage_path('app/temp')
        ]);
        $mpdfFinal->showWatermarkImage = true;
        $mpdfFinal->shrink_tables_to_fit = 0;
        $mpdfFinal->WriteHTML($viewHtmlFinal);
        $pdfFinalContent = $mpdfFinal->Output('', 'S');

        // 3. Calcular Hashes Reais do arquivo FINAL para garantir validação
        $finalHashes = [
            'md5'    => md5($pdfFinalContent),
            'sha256' => hash('sha256', $pdfFinalContent),
            'sha512' => hash('sha512', $pdfFinalContent)
        ];

        // 4. Salvar arquivo criptografado no disco privado
        $baseFilename = 'authorizations/auth_' . $user->id . '_v' . str_replace('.', '_', $currentVersion) . '_' . time() . '.pdf';
        $encFilename = $baseFilename . '.enc';
        $targetPrivatePath = storage_path('app/private/' . $encFilename);

        /** @var \App\Services\Security\EncryptedDocumentService $encService */
        $encService = app(\App\Services\Security\EncryptedDocumentService::class);
        $encService->encryptRawString($pdfFinalContent, $targetPrivatePath, [
            'mime' => 'application/pdf',
            'ext' => 'pdf',
            'user_id' => $user->id,
            'type' => 'composer_authorization'
        ]);

        // 5. Atualizar registro de autorização com o caminho criptografado e hash do plaintext
        $auth->pdf_path = $encFilename;
        $auth->signature_hash = $finalHashes['sha256'];
        $auth->save();

        // 6. Registrar na tabela 'documents' para validação oficial da plataforma
        \Illuminate\Support\Facades\DB::table('documents')->updateOrInsert(
            [
                'document_name_original' => "autorizacao_compositor_{$user->id}_v{$currentVersion}.pdf",
                'hash256' => $finalHashes['sha256'],
            ],
            [
                'pdf_filename' => $encFilename,
                'hash512' => $finalHashes['sha512'],
                'hashmd5' => $finalHashes['md5'],
                'ip_validate' => $request->ip(),
                'code2fa_code' => $request->code,
                'code2fa_validate' => $auth->verified_at,
                'signature_status' => 'VALIDATED',
                'status_signature_validated_at' => $auth->verified_at,
                'created_at' => now(),
                'updated_at' => now()
            ]
        );

        $authPdfUrl = route('dashboard.composer.auth.pdf', ['auth_id' => $auth->id]);

        try {
            $platform_fantasia = Setting::where('key', 'platform_nome_fantasia')->value('value') ?? 'Compositor.Top';
            $notificationData = [
                'user_name' => $user->name,
                'platform_name' => $platform_fantasia,
                'date' => $auth->verified_at->format('d/m/Y H:i:s'),
                'mandato_id' => '#AUT-' . str_pad($auth->id, 6, '0', STR_PAD_LEFT),
                'auth_id' => $auth->id,
                'ip' => $request->ip(),
                'device' => $request->userAgent(),
                'hash' => $auth->signature_hash,
                'document_url' => $authPdfUrl,
                'powers_summary' => 'Outorga de poderes de representação digital para a plataforma assinar contratos de licenciamento, liberar músicas e administrar direitos de execução das obras registradas na conta do compositor.'
            ];

            \App\Services\NotificationService::notifyComposerOperation($user, 'autorizacao', $notificationData);
        } catch (\Exception $ex) {
            \Log::error("Erro ao enviar notificação de autorização: " . $ex->getMessage());
        }

        return response()->json([
            'success' => true,
            'message' => 'Autorização concedida com sucesso!',
            'details' => [
                'verified_at' => $auth->verified_at->format('d/m/Y H:i'),
                'pdf_url' => $authPdfUrl,
                'hash' => $auth->signature_hash,
                'version' => $auth->term_version
            ]
        ]);
    }

    /**
     * Envia o código de revogação para o e-mail do usuário.
     */
    public function sendRevocationCode(Request $request)
    {
        $user = Auth::user();
        
        // Buscar a autorização ativa
        $auth = ComposerAuthorization::where('user_id', $user->id)
            ->whereNotNull('verified_at')
            ->whereNull('revoked_at')
            ->orderBy('created_at', 'desc')
            ->first();

        if (!$auth) {
            return response()->json(['success' => false, 'message' => 'Nenhuma autorização ativa encontrada.'], 422);
        }

        $code = str_pad(rand(0, 999999), 6, '0', STR_PAD_LEFT);
        $auth->update(['revocation_code' => $code]);

        $currentVersion = $auth->term_version ?? '1.0';
        \Mail::to($user->email)->send(new \App\Mail\ComposerRevocationCode($code, $currentVersion, $user->display_name));
        
        \Log::info("Código de revogação para o compositor {$user->display_name}: {$code}");

        return response()->json([
            'success' => true,
            'message' => 'Código de revogação enviado para o seu e-mail.'
        ]);
    }

    /**
     * Verifica o código de revogação e gera o PDF de distrato.
     */
    public function verifyRevocationCode(Request $request)
    {
        $request->validate(['code' => 'required|string|size:6']);

        $user = Auth::user();
        $auth = ComposerAuthorization::where('user_id', $user->id)
            ->whereNotNull('verified_at')
            ->whereNull('revoked_at')
            ->orderBy('created_at', 'desc')
            ->first();

        if (!$auth) {
            return response()->json(['success' => false, 'message' => 'Nenhuma autorização ativa encontrada para revogar.'], 422);
        }

        if ((string)$auth->revocation_code !== (string)$request->code) {
            return response()->json(['success' => false, 'message' => 'Código de revogação inválido ou incorreto.'], 422);
        }

        // Registrar revogação
        $auth->revoked_at = now();
        
        $platform_cnpj = Setting::where('key', 'platform_cnpj')->value('value') ?? '52.279.912/0001-50';
        $platform_razao = Setting::where('key', 'platform_razao_social')->value('value') ?? 'COMPOSITOR.TOP';
        $platform_fantasia = Setting::where('key', 'platform_nome_fantasia')->value('value') ?? 'Compositor.Top';
        $platform_address = Setting::where('key', 'platform_address')->value('value') ?? 'Rua José Alves, 40, Nova Brasília de Itapuã, Salvador-BA, 41611-125';
        $platform_email = Setting::where('key', 'platform_email')->value('value') ?? 'contato@compositor.top';

        // Buscar conteúdo dinâmico de revogação para o PDF
        $pendingRevocation = $this->consentService->getPendingConsents('TERMO_REVOGACAO_MANDATO');
        $dynamicRevocation = !empty($pendingRevocation) ? (object) $pendingRevocation[0] : null;
        
        if (!$dynamicRevocation) {
            $dynamicRevocation = \App\Models\ConsentVersion::where('title', 'LIKE', '%Revogação de Autorização%')
                ->whereNotNull('published_at')
                ->orderByDesc('version')
                ->orderByDesc('id')
                ->first();
        }

        $revocationContent = $dynamicRevocation ? ($dynamicRevocation->content ?? $dynamicRevocation->content_html) : null;
        if ($revocationContent) {
            if (!str_contains($revocationContent, 'assinatura_autorizante')) {
                $revocationContent .= "\n<p>{{assinatura_autorizante}}</p>";
            }
        }

        // 1. Gerar PDF de Revogação temporário para hashes
        $data = [
            'user' => $user,
            'auth' => $auth,
            'platform_cnpj' => $platform_cnpj,
            'platform_razao' => $platform_razao,
            'platform_fantasia' => $platform_fantasia,
            'platform_address' => $platform_address,
            'platform_email' => $platform_email,
            'date' => $auth->revoked_at->format('d/m/Y H:i:s'),
            'protocolo' => '#REV-' . str_pad($auth->id, 6, '0', STR_PAD_LEFT),
            'hash_assinatura' => '...',
            'data_assinatura_formatada' => $auth->revoked_at->format('d/m/Y H:i:s'),
            'cedente_nome' => $user->name,
            'cedente_cpf' => $user->cpf,
            'cedente_email' => $user->email,
            'user_name' => $user->name,
            'user_cpf' => $user->cpf,
            'user_email' => $user->email,
            'razao_social_plataforma' => $platform_razao,
            'nome_fantasia_plataforma' => $platform_fantasia,
            'cnpj_plataforma' => $platform_cnpj,
            'endereco_plataforma' => $platform_address,
            'ip_address' => $request->ip(),
            'auth' => $auth,
            'hashes' => ['md5' => '...', 'sha256' => '...', 'sha512' => '...']
        ];

        if ($revocationContent) {
            $parsedContent = $this->parserService->parse($revocationContent, $data);
            $viewHtml = view('pdfs.dynamic_wrapper', ['content' => $parsedContent, 'title' => $dynamicRevocation->title])->render();
        } else {
            $viewHtml = view('pdfs.composer_revocation', $data)->render();
        }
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
            'tempDir' => storage_path('app/temp')
        ]);
        $mpdf->showWatermarkImage = true;
        $mpdf->shrink_tables_to_fit = 0;
        $mpdf->WriteHTML($viewHtml);
        $pdfContent = $mpdf->Output('', 'S');

        $placeholderHashes = [
            'md5'    => md5($pdfContent),
            'sha256' => hash('sha256', $pdfContent),
            'sha512' => hash('sha512', $pdfContent)
        ];

        // 2. Gerar PDF final
        $data['hashes'] = $placeholderHashes;
        $data['hash_assinatura'] = $placeholderHashes['sha256'];

        if ($revocationContent) {
            $parsedContentFinal = $this->parserService->parse($revocationContent, $data);
            $viewHtmlFinal = view('pdfs.dynamic_wrapper', ['content' => $parsedContentFinal, 'title' => $dynamicRevocation->title])->render();
        } else {
            $viewHtmlFinal = view('pdfs.composer_revocation', $data)->render();
        }

        $mpdfFinal = new \Mpdf\Mpdf([
            'format' => 'A4',
            'margin_header' => 0,
            'margin_footer' => 0,
            'margin_top' => 50,
            'margin_bottom' => 26.5,
            'margin_left' => 0,
            'margin_right' => 0,
            'tempDir' => storage_path('app/temp')
        ]);
        $mpdfFinal->showWatermarkImage = true;
        $mpdfFinal->shrink_tables_to_fit = 0;
        $mpdfFinal->WriteHTML($viewHtmlFinal);
        $pdfFinalContent = $mpdfFinal->Output('', 'S');

        // 3. Calcular Hashes Reais do arquivo FINAL
        $finalHashes = [
            'md5'    => md5($pdfFinalContent),
            'sha256' => hash('sha256', $pdfFinalContent),
            'sha512' => hash('sha512', $pdfFinalContent)
        ];

        // 4. Salvar arquivo criptografado no disco privado
        $baseFilename = 'authorizations/revocation_' . $user->id . '_' . time() . '.pdf';
        $encFilename = $baseFilename . '.enc';
        $targetPrivatePath = storage_path('app/private/' . $encFilename);

        /** @var \App\Services\Security\EncryptedDocumentService $encService */
        $encService = app(\App\Services\Security\EncryptedDocumentService::class);
        $encService->encryptRawString($pdfFinalContent, $targetPrivatePath, [
            'mime' => 'application/pdf',
            'ext' => 'pdf',
            'user_id' => $user->id,
            'type' => 'composer_revocation'
        ]);

        $auth->revocation_pdf_path = $encFilename;
        $auth->revocation_hash = $finalHashes['sha256'];
        $auth->save();

        // Registrar na tabela 'documents' para validação
        \Illuminate\Support\Facades\DB::table('documents')->updateOrInsert(
            [
                'document_name_original' => "revogacao_autorizacao_{$user->id}_{$auth->id}.pdf",
                'hash256' => $finalHashes['sha256'],
            ],
            [
                'pdf_filename' => $encFilename,
                'hash512' => $finalHashes['sha512'],
                'hashmd5' => $finalHashes['md5'],
                'ip_validate' => request()->ip(),
                'code2fa_code' => request()->code,
                'code2fa_validate' => $auth->revoked_at,
                'signature_status' => 'VALIDATED',
                'status_signature_validated_at' => $auth->revoked_at,
                'created_at' => now(),
                'updated_at' => now()
            ]
        );

        $revocationPdfUrl = route('dashboard.composer.auth.revocation-pdf', ['auth_id' => $auth->id]);

        try {
            $platform_fantasia = Setting::where('key', 'platform_nome_fantasia')->value('value') ?? 'Compositor.Top';
            $notificationData = [
                'user_name' => $user->name,
                'platform_name' => $platform_fantasia,
                'date' => $auth->revoked_at->format('d/m/Y H:i:s'),
                'mandato_id' => '#REV-' . str_pad($auth->id, 6, '0', STR_PAD_LEFT),
                'auth_id' => $auth->id,
                'ip' => request()->ip(),
                'device' => request()->userAgent(),
                'hash' => $auth->revocation_hash,
                'document_url' => $revocationPdfUrl,
                'powers_summary' => 'Revogação total e encerramento de todos os poderes de representação digital anteriormente outorgados à plataforma.'
            ];

            \App\Services\NotificationService::notifyComposerOperation($user, 'revogacao', $notificationData);
        } catch (\Exception $ex) {
            \Log::error("Erro ao enviar notificação de revogação: " . $ex->getMessage());
        }

        return response()->json([
            'success' => true,
            'message' => 'Autorização revogada com sucesso!',
            'pdf_url' => $revocationPdfUrl,
            'revocation_pdf_url' => $revocationPdfUrl,
            'hash' => $finalHashes['sha256'],
            'date' => $auth->revoked_at->format('d/m/Y H:i:s'),
            'content' => $parsedContentFinal ?? $revocationContent,
            'title' => $dynamicRevocation->title ?? 'DISTRATO DE AUTORIZAÇÃO'
        ]);
    }

    /**
     * Download or stream the composer authorization PDF safely with authentication check.
     */
    public function downloadPdf(Request $request, ?int $auth_id = null)
    {
        $user = Auth::user();
        if (!$user) {
            abort(401);
        }

        $authQuery = ComposerAuthorization::query();
        if ($auth_id) {
            $auth = $authQuery->findOrFail($auth_id);
        } else {
            $auth = $authQuery->where('user_id', $user->id)->whereNotNull('verified_at')->latest('id')->firstOrFail();
        }

        $isAdmin = $user->hasRole(['super-admin', 'admin', 'operacional']) || $user->hasPermission('dashboard.access');
        if ($auth->user_id !== $user->id && !$isAdmin) {
            abort(403, 'Acesso não autorizado a este documento.');
        }

        $path = $auth->pdf_path;
        if (!$path) {
            abort(404, 'Documento não encontrado.');
        }

        $resolvedPath = $this->resolveAuthorizationFilePath($path);
        if (!$resolvedPath) {
            abort(404, 'Arquivo físico do documento não encontrado.');
        }

        $downloadName = "autorizacao_compositor_{$auth->user_id}_v{$auth->term_version}.pdf";
        $disposition = $request->query('download') ? 'attachment' : 'inline';

        /** @var \App\Services\Security\EncryptedDocumentService $encService */
        $encService = app(\App\Services\Security\EncryptedDocumentService::class);
        return $encService->streamFileResponse($resolvedPath, $request, $downloadName, $disposition);
    }

    /**
     * Download or stream the composer revocation PDF safely with authentication check.
     */
    public function downloadRevocationPdf(Request $request, ?int $auth_id = null)
    {
        $user = Auth::user();
        if (!$user) {
            abort(401);
        }

        $authQuery = ComposerAuthorization::query();
        if ($auth_id) {
            $auth = $authQuery->findOrFail($auth_id);
        } else {
            $auth = $authQuery->where('user_id', $user->id)->whereNotNull('revoked_at')->latest('id')->firstOrFail();
        }

        $isAdmin = $user->hasRole(['super-admin', 'admin', 'operacional']) || $user->hasPermission('dashboard.access');
        if ($auth->user_id !== $user->id && !$isAdmin) {
            abort(403, 'Acesso não autorizado a este documento de revogação.');
        }

        $path = $auth->revocation_pdf_path;
        if (!$path) {
            abort(404, 'Documento de revogação não encontrado.');
        }

        $resolvedPath = $this->resolveAuthorizationFilePath($path);
        if (!$resolvedPath) {
            abort(404, 'Arquivo físico da revogação não encontrado.');
        }

        $downloadName = "revogacao_autorizacao_{$auth->user_id}_{$auth->id}.pdf";
        $disposition = $request->query('download') ? 'attachment' : 'inline';

        /** @var \App\Services\Security\EncryptedDocumentService $encService */
        $encService = app(\App\Services\Security\EncryptedDocumentService::class);
        return $encService->streamFileResponse($resolvedPath, $request, $downloadName, $disposition);
    }

    /**
     * Helper to resolve authorization file path across private and public storage.
     */
    protected function resolveAuthorizationFilePath(string $path): ?string
    {
        $cleanPath = str_replace(['../', '..\\'], '', $path);
        $candidates = [
            storage_path('app/private/' . $cleanPath),
            storage_path('app/private/' . $cleanPath . '.enc'),
            storage_path('app/public/' . $cleanPath),
            storage_path('app/public/' . $cleanPath . '.enc'),
            storage_path('app/' . $cleanPath),
        ];

        foreach ($candidates as $candidate) {
            if (file_exists($candidate) && is_readable($candidate)) {
                return $candidate;
            }
        }

        return null;
    }
}
