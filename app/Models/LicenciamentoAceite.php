<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use App\Mail\LicenciamentoInclusaoNotificacaoMail;
use App\Mail\LicenciamentoAceiteRecebidoMail;
use App\Mail\LicenciamentoRecusadoMail;
use App\Services\NotificationService;

class LicenciamentoAceite extends Model
{
    use HasFactory;

    protected $table = 'licenciamento_aceites';

    protected $fillable = [
        'payment_id',
        'perfil_id',
        'tipo',
        'nome',
        'documento',
        'email',
        'token',
        'status',
        'motivo_recusa',
        'accepted_at',
        'rejected_at',
        'ip_address',
        'user_agent',
        'hash_aceite',
        'token_invalidated_at',
        'contrato_numero',
        'total_contratos',
        'notified_at',
        'licenciante_notified_at',
    ];

    protected $casts = [
        'accepted_at' => 'datetime',
        'rejected_at' => 'datetime',
        'token_invalidated_at' => 'datetime',
        'contrato_numero' => 'integer',
        'total_contratos' => 'integer',
        'notified_at' => 'datetime',
        'licenciante_notified_at' => 'datetime',
    ];

    public function payment(): BelongsTo
    {
        return $this->belongsTo(Payment::class, 'payment_id');
    }

    public function perfil(): BelongsTo
    {
        return $this->belongsTo(LiberacaoPerfil::class, 'perfil_id');
    }

    /**
     * Verifica se o participante e o licenciante são a mesma pessoa.
     */
    public static function isSamePersonAsLicenciante(?LiberacaoPerfil $perfil, ?User $licenciante): bool
    {
        if (!$perfil || !$licenciante) {
            return false;
        }

        $cleanPerfilCpf = preg_replace('/\D/', '', (string)($perfil->cpf ?? ''));
        $cleanUserCpf = preg_replace('/\D/', '', (string)($licenciante->cpf ?? ''));
        if (!empty($cleanPerfilCpf) && !empty($cleanUserCpf) && $cleanPerfilCpf === $cleanUserCpf) {
            return true;
        }

        $cleanPerfilCnpj = preg_replace('/\D/', '', (string)($perfil->cnpj ?? ''));
        $cleanUserCnpj = preg_replace('/\D/', '', (string)($licenciante->cnpj ?? ''));
        if (!empty($cleanPerfilCnpj) && !empty($cleanUserCnpj) && $cleanPerfilCnpj === $cleanUserCnpj) {
            return true;
        }

        $perfilEmail = strtolower(trim((string)($perfil->email ?? '')));
        $userEmail = strtolower(trim((string)($licenciante->email ?? '')));
        if (!empty($perfilEmail) && !empty($userEmail) && $perfilEmail === $userEmail) {
            return true;
        }

        if ($perfil->user_id === $licenciante->id) {
            $perfilNome = mb_strtolower(trim((string)($perfil->nome ?? '')));
            $userNome = mb_strtolower(trim((string)($licenciante->name ?? $licenciante->nome_completo ?? '')));
            if (!empty($perfilNome) && !empty($userNome) && ($perfilNome === $userNome || str_contains($userNome, $perfilNome) || str_contains($perfilNome, $userNome))) {
                return true;
            }
        }

        return false;
    }

    /**
     * Registra ou atualiza o aceite de um participante quando vinculado a um licenciamento.
     */
    public static function registrarOuAtualizar(
        Payment $payment,
        LiberacaoPerfil $perfil,
        string $tipo,
        ?User $licenciante = null,
        ?Request $request = null
    ): self {
        $licenciante = $licenciante ?: ($payment->user ?: auth()->user());
        $isSamePerson = self::isSamePersonAsLicenciante($perfil, $licenciante);

        $documento = $perfil->tipo_pessoa === 'PJ' ? ($perfil->cnpj ?: $perfil->cpf) : ($perfil->cpf ?: $perfil->cnpj);
        $nomeExibicao = $perfil->tipo_pessoa === 'PJ' 
            ? (!empty($perfil->razao_social) ? $perfil->razao_social : (!empty($perfil->nome_fantasia) ? $perfil->nome_fantasia : $perfil->nome))
            : $perfil->nome;

        $ip = $request ? $request->ip() : request()->ip();
        $userAgent = $request ? $request->userAgent() : request()->userAgent();

        // Buscar registro anterior deste tipo para este pagamento ou criar um novo
        $aceite = self::where('payment_id', $payment->id)
            ->where('tipo', $tipo)
            ->first();

        if (!$aceite) {
            $aceite = new self();
            $aceite->payment_id = $payment->id;
            $aceite->tipo = $tipo;
        }

        $aceite->perfil_id = $perfil->id;
        $aceite->nome = $nomeExibicao;
        $aceite->documento = $documento;
        $aceite->email = $perfil->email;

        if ($isSamePerson) {
            // Auto-aceite imediato
            $aceite->status = 'auto_accepted';
            $aceite->token = $aceite->token ?: Str::random(64);
            $aceite->accepted_at = now();
            $aceite->rejected_at = null;
            $aceite->motivo_recusa = null;
            $aceite->ip_address = $ip ?: '127.0.0.1';
            $aceite->user_agent = $userAgent;
            $aceite->hash_aceite = hash('sha256', "auto:payment:{$payment->id}:perfil:{$perfil->id}:" . now()->timestamp);
            $aceite->token_invalidated_at = now();
            $aceite->save();

            Log::info("🛡️ [LICENCIAMENTO ACEITE] Auto-aceite concedido para {$tipo} (Titular do Licenciamento) no Payment #{$payment->id}");
            return $aceite;
        }

        // Se for terceiro: gera token novo e coloca como pendente
        $aceite->status = 'pending';
        $aceite->token = Str::random(64);
        $aceite->accepted_at = null;
        $aceite->rejected_at = null;
        $aceite->motivo_recusa = null;
        $aceite->ip_address = null;
        $aceite->user_agent = null;
        $aceite->hash_aceite = null;
        $aceite->token_invalidated_at = null;
        $aceite->save();

        // Disparar notificação por e-mail se o perfil tiver e-mail cadastrado
        if (!empty($perfil->email)) {
            $aceite->enviarNotificacaoInclusao($payment, $licenciante);
        } else {
            Log::warning("⚠️ [LICENCIAMENTO ACEITE] Perfil ID {$perfil->id} vinculado sem e-mail. Notificação pendente.");
        }

        return $aceite;
    }

    /**
     * Envia o e-mail de notificação de inclusão com a URL tokenizada para o participante.
     */
    public function enviarNotificacaoInclusao(?Payment $payment = null, ?User $licenciante = null): bool
    {
        $payment = $payment ?: $this->payment;
        if (!$payment) return false;

        $licenciante = $licenciante ?: ($payment->user ?: auth()->user());
        $nomeLicenciante = $licenciante ? ($licenciante->name ?? 'Usuário da Plataforma') : 'Usuário da Plataforma';

        $tracks = $payment->licensedTracks;
        $tituloObra = $tracks->isNotEmpty() ? $tracks->pluck('title')->implode(', ') : ($payment->music_title ?: 'Obra Musical');

        if (empty($this->email)) {
            return false;
        }

        try {
            Mail::to($this->email)->send(
                new LicenciamentoInclusaoNotificacaoMail($this, $payment, $tituloObra, $nomeLicenciante)
            );
            $this->notified_at = now();
            $this->save();
            Log::info("📧 [LICENCIAMENTO ACEITE] E-mail de notificação enviado para {$this->email} (Token: {$this->token})");
            return true;
        } catch (\Throwable $e) {
            Log::error("❌ [LICENCIAMENTO ACEITE] Erro ao enviar e-mail de notificação para {$this->email}: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Processa a aceitação formal pelo participante na área externa segura.
     */
    public function registrarAceite(Request $request, ?int $contratoNumero = null, ?int $totalContratos = null): bool
    {
        if ($this->status !== 'pending' || !empty($this->token_invalidated_at)) {
            return false;
        }

        $now = now();
        $ip = $request->ip() ?: '127.0.0.1';
        $userAgent = $request->userAgent() ?: 'Unknown';

        // Cálculo de integridade de múltiplos contratos
        $payment = $this->payment;
        $calcTotal = 1;
        if ($payment) {
            $totalGerados = $payment->contratos()->where('is_addendum', false)->count();
            if ($totalGerados > 0) {
                $calcTotal = $totalGerados;
            } else {
                $tracks = $payment->licensedTracks;
                $totalCompositores = $tracks->sum(fn($t) => $t->composersPivot->count());
                $calcTotal = $totalCompositores > 0 ? $totalCompositores : 1;
            }
        }

        $contratoNumero = $contratoNumero ?: (int)$request->input('contrato_numero', 1);
        $totalContratos = $totalContratos ?: (int)$request->input('total_contratos', $calcTotal);
        if ($contratoNumero < 1) $contratoNumero = 1;
        if ($totalContratos < 1) $totalContratos = 1;
        if ($contratoNumero > $totalContratos) $contratoNumero = $totalContratos;

        // Geração do Hash criptográfico jurídico inviolável (SHA-256) incluindo escopo de múltiplos contratos
        $hashString = implode('|', [
            $this->id,
            $this->payment_id,
            $this->perfil_id,
            $this->tipo,
            $this->token,
            $this->documento,
            $contratoNumero,
            $totalContratos,
            $ip,
            $now->toIso8601String(),
            config('app.key')
        ]);
        $hashAceite = hash('sha256', $hashString);

        $this->status = 'accepted';
        $this->accepted_at = $now;
        $this->ip_address = $ip;
        $this->user_agent = $userAgent;
        $this->hash_aceite = $hashAceite;
        $this->contrato_numero = $contratoNumero;
        $this->total_contratos = $totalContratos;
        $this->token_invalidated_at = $now; // Invalida o link imediatamente
        $this->save();

        Log::info("✅ [LICENCIAMENTO ACEITE] Aceite formal confirmado para Aceite ID #{$this->id} [Contrato {$contratoNumero} de {$totalContratos}] (Hash: {$hashAceite})", [
            'aceite_id' => $this->id,
            'payment_id' => $this->payment_id,
            'tipo' => $this->tipo,
            'nome' => $this->nome,
            'contrato_numero' => $contratoNumero,
            'total_contratos' => $totalContratos,
            'ip' => $ip,
            'hash' => $hashAceite,
        ]);

        // Notificar o usuário licenciante
        $this->notificarLicencianteSobreAcao('accepted');

        return true;
    }

    /**
     * Processa a recusa formal pelo participante na área externa segura.
     */
    public function registrarRecusa(string $motivo, Request $request): bool
    {
        if ($this->status !== 'pending' || !empty($this->token_invalidated_at)) {
            return false;
        }

        $now = now();
        $ip = $request->ip() ?: '127.0.0.1';
        $userAgent = $request->userAgent() ?: 'Unknown';

        $this->status = 'rejected';
        $this->rejected_at = $now;
        $this->motivo_recusa = trim($motivo);
        $this->ip_address = $ip;
        $this->user_agent = $userAgent;
        $contratoNumero = (int)$request->input('contrato_numero', 1);
        $totalContratos = (int)$request->input('total_contratos', 1);
        if ($contratoNumero > 0) $this->contrato_numero = $contratoNumero;
        if ($totalContratos > 0) $this->total_contratos = $totalContratos;
        $this->token_invalidated_at = $now; // Invalida o link imediatamente
        $this->save();

        Log::warning("⚠️ [LICENCIAMENTO ACEITE] Recusa registrada para Aceite ID #{$this->id}. Motivo: {$motivo}");

        // Notificar o usuário licenciante
        $this->notificarLicencianteSobreAcao('rejected');

        return true;
    }

    /**
     * Notifica o licenciante (e-mail + notificação in-app) sobre a decisão do participante.
     */
    protected function notificarLicencianteSobreAcao(string $acao): void
    {
        $payment = $this->payment;
        if (!$payment) return;

        $licenciante = $payment->user;
        if (!$licenciante) return;

        $tracks = $payment->licensedTracks;
        $tituloObra = $tracks->isNotEmpty() ? $tracks->pluck('title')->implode(', ') : ($payment->music_title ?: 'Obra Musical');
        $papelLabel = $this->tipo === 'responsavel' ? 'Responsável pelo licenciamento' : 'Artista Intérprete';

        try {
            if ($acao === 'accepted') {
                if (!empty($licenciante->email)) {
                    Mail::to($licenciante->email)->send(
                        new LicenciamentoAceiteRecebidoMail($this, $payment, $tituloObra)
                    );
                }

                NotificationService::notify(
                    $licenciante,
                    'licensing.accepted',
                    'Aceite Formal Confirmado! 📋✅',
                    "O participante {$this->nome} ({$papelLabel}) concordou formalmente com a inclusão no contrato da obra '{$tituloObra}'.",
                    'Licenciamento',
                    'high',
                    ['buttons' => [['label' => 'Ver Licenciamento', 'url' => '/escritorio-virtual/licenciamentos/' . $payment->id, 'primary' => true]]]
                );
            } else {
                if (!empty($licenciante->email)) {
                    Mail::to($licenciante->email)->send(
                        new LicenciamentoRecusadoMail($this, $payment, $tituloObra)
                    );
                }

                NotificationService::notify(
                    $licenciante,
                    'licensing.rejected',
                    'Atenção: Inclusão Recusada ⚠️',
                    "O participante {$this->nome} ({$papelLabel}) recusou a inclusão no contrato da obra '{$tituloObra}'. Motivo: " . Str::limit($this->motivo_recusa, 60),
                    'Licenciamento',
                    'high',
                    ['buttons' => [['label' => 'Alterar Dados', 'url' => '/escritorio-virtual/licenciamentos/' . $payment->id, 'primary' => true]]]
                );
            }

            $this->licenciante_notified_at = now();
            $this->save();
        } catch (\Throwable $e) {
            Log::error("❌ [LICENCIAMENTO ACEITE] Erro ao notificar licenciante sobre {$acao}: " . $e->getMessage());
        }
    }
}
