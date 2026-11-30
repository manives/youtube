<?php

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class RifaResultado extends Model
{
    use LogsActivity;

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logAll()
            ->logOnlyDirty()
            ->dontLogEmptyChanges()
            ->logExcept(['password', 'remember_token', 'deleted_at', 'updated_at']);
    }

    public static function bootSoftDeletes()
    {
        if (app()->runningInConsole()) {
            if (\Illuminate\Support\Facades\Schema::hasTable((new static)->getTable()) && \Illuminate\Support\Facades\Schema::hasColumn((new static)->getTable(), 'deleted_at')) {
                static::addGlobalScope(new \Illuminate\Database\Eloquent\SoftDeletingScope);
            }
            return;
        }

        static $hasColumn = null;
        if ($hasColumn === null) {
            $hasColumn = \Illuminate\Support\Facades\Schema::hasTable((new static)->getTable()) && \Illuminate\Support\Facades\Schema::hasColumn((new static)->getTable(), 'deleted_at');
        }

        if ($hasColumn) {
            static::addGlobalScope(new \Illuminate\Database\Eloquent\SoftDeletingScope);
        }
    }

    use HasFactory, SoftDeletes;

    protected $fillable = [
        'rifa_id',
        'numero_sorteado',
        'num_ganhador',
        'participante_id',
        'sorteado_em',
        'concurso_loteria',
        'dados_loteria',
        'hash_verificacao',
        'observacoes',
        'notificacoes_enviadas',
        'link_sorteio'
    ];

    protected $casts = [
        'sorteado_em' => 'datetime',
        'dados_loteria' => 'array',
        'notificacoes_enviadas' => 'boolean'
    ];

    /**
     * Relacionamentos
     */
    public function rifa(): BelongsTo
    {
        return $this->belongsTo(Rifa::class);
    }

    public function participante(): BelongsTo
    {
        return $this->belongsTo(RifaParticipante::class);
    }

    /**
     * Verificar se tem ganhador
     */
    public function temGanhador(): bool
    {
        return $this->participante_id !== null;
    }

    /**
     * Obter nome do ganhador
     */
    public function getNomeGanhadorAttribute(): string
    {
        if ($this->participante) {
            return $this->participante->nome_exibicao;
        }
        return 'Número não vendido';
    }

    /**
     * Obter telefone do ganhador
     */
    public function getTelefoneGanhadorAttribute(): string
    {
        if ($this->participante) {
            return $this->participante->telefone_formatado;
        }
        return '';
    }

    /**
     * Obter email do ganhador
     */
    public function getEmailGanhadorAttribute(): string
    {
        if ($this->participante) {
            return $this->participante->email;
        }
        return '';
    }

    /**
     * Obter número formatado
     */
    public function getNumeroFormatadoAttribute(): string
    {
        $totalDigitos = strlen((string)$this->rifa->total_numeros - 1);
        return str_pad($this->numero_sorteado, $totalDigitos, '0', STR_PAD_LEFT);
    }

    /**
     * Obter URL de verificação
     */
    public function getUrlVerificacaoAttribute(): string
    {
        return url("/rifas/{$this->rifa->slug}/verificar/{$this->hash_verificacao}");
    }

    /**
     * Gerar hash de verificação
     */
    public function gerarHashVerificacao(): string
    {
        $dados = [
            'rifa_id' => $this->rifa_id,
            'numero_sorteado' => $this->numero_sorteado,
            'concurso_loteria' => $this->concurso_loteria,
            'sorteado_em' => $this->sorteado_em->toISOString(),
            'dados_loteria' => $this->dados_loteria
        ];
        
        return hash('sha256', json_encode($dados) . config('app.key'));
    }

    /**
     * Verificar hash
     */
    public function verificarHash(string $hash): bool
    {
        return hash_equals($this->hash_verificacao, $hash);
    }

    /**
     * Obter dados da loteria para exibição
     */
    public function getDadosLoteriaFormatadosAttribute(): array
    {
        $dados = $this->dados_loteria;
        
        return [
            'concurso' => $dados['concurso'] ?? $this->concurso_loteria,
            'data' => $dados['data'] ?? null,
            'numeros_sorteados' => $dados['numeros_sorteados'] ?? [],
            'premios' => $dados['premios'] ?? [],
            'url_oficial' => $dados['url_oficial'] ?? null
        ];
    }

    /**
     * Criar resultado do sorteio
     */
    public static function criarResultado(
        Rifa $rifa, 
        string $numeroSorteado, 
        string $concursoLoteria, 
        array $dadosLoteria,
        ?string $linkSorteio = null
    ): self {
        // Criar resultado temporário para gerar o hash
        $resultado = new self([
            'rifa_id' => $rifa->id,
            'numero_sorteado' => $numeroSorteado,
            'concurso_loteria' => $concursoLoteria,
            'dados_loteria' => $dadosLoteria,
            'link_sorteio' => $linkSorteio ?? ($dadosLoteria['url_oficial'] ?? 'https://loterias.caixa.gov.br/Paginas/Federal.aspx'),
            'sorteado_em' => now()
        ]);

        // Gerar hash de verificação ANTES de salvar
        $resultado->hash_verificacao = $resultado->gerarHashVerificacao();
        
        // Agora salvar com o hash
        $resultado->save();

        // Buscar participante que possui o número sorteado
        $participante = $rifa->participantes()
                           ->whereHas('numeros', function($query) use ($numeroSorteado) {
                               $query->where('numero', $numeroSorteado)
                                     ->where('status', 'vendido');
                           })
                           ->first();

        if ($participante) {
            $resultado->update(['participante_id' => $participante->id]);
        }

        // Atualizar status da rifa
        $rifa->update(['status' => 'sorteada']);

        return $resultado;
    }
}