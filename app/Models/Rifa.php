<?php

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Carbon\Carbon;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class Rifa extends Model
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
        'slug',
        'titulo',
        'descricao',
        'premio',
        'valor_numero',
        'total_numeros',
        'tipo_range',
        'numeros_disponiveis',
        'data_inicio',
        'data_fim',
        'data_sorteio',
        'concurso_loteria',
        'status',
        'imagem_premio',
        'imagem_cabecalho',
        'imagem_cabecalho_position',
        'sbt_background_enabled',
        'sbt_background_color',
        'sbt_background_custom_css',
        'sbt_svg_color',
        'sbt_background_size',
        'sbt_background_repeat',
        'sbt_background_position',
        'sbt_background_attachment',
        'sbt_svg_file',
        'regras',
        'configuracoes',
        'rodape_conteudo',
        'rodape_background_color',
        'rodape_alinhamento',
        'numero_whatsapp',
        'email_contato',
        'modal_title_bg_color',
        'mensagem_agradecimentos',
        'link_sorteio',
        'numero_sorteado',
        'num_ganhador',
        'sorteio_realizado',
        'title_galeria_produto',
        'title_galeria_problema',
        'title_premio'
    ];

    protected $casts = [
        'data_inicio' => 'datetime',
        'data_fim' => 'datetime',
        'data_sorteio' => 'datetime',
        'valor_numero' => 'decimal:2',
        'total_numeros' => 'integer',
        'numeros_disponiveis' => 'integer',
        'sbt_background_enabled' => 'boolean',
        'configuracoes' => 'array',
        'sorteio_realizado' => 'boolean'
    ];

    /**
     * Relacionamentos
     */
    public function numeros(): HasMany
    {
        return $this->hasMany(RifaNumero::class);
    }

    public function participantes(): HasMany
    {
        return $this->hasMany(RifaParticipante::class);
    }

    public function compras(): HasMany
    {
        return $this->hasMany(RifaCompra::class);
    }

    public function resultado(): HasOne
    {
        return $this->hasOne(RifaResultado::class);
    }

    /**
     * Relacionamento com galerias
     */
    public function galerias(): HasMany
    {
        return $this->hasMany(RifaGaleria::class);
    }

    /**
     * Galeria de produto
     */
    public function galeriaProduto(): HasMany
    {
        return $this->hasMany(RifaGaleria::class)->where('tipo', 'produto')->ativo()->ordenado();
    }

    /**
     * Galeria de problema
     */
    public function galeriaProblema(): HasMany
    {
        return $this->hasMany(RifaGaleria::class)->where('tipo', 'problema')->ativo()->ordenado();
    }

    /**
     * Scopes
     */
    public function scopeAtiva($query)
    {
        return $query->where('status', 'ativa');
    }

    public function scopePorSlug($query, $slug)
    {
        return $query->where('slug', $slug);
    }

    /**
     * Verificar se a rifa está ativa
     */
    public function estaAtiva(): bool
    {
        // Uma rifa está ativa quando o status é 'ativa', 'finalizada' ou 'sorteada'
        // As datas são apenas informativas
        return $this->status === 'ativa' || $this->status === 'finalizada' || $this->status === 'sorteada';
    }

    /**
     * Verificar se pode ser sorteada
     */
    public function podeSerSorteada(): bool
    {
        return $this->status === 'finalizada' && 
               now()->gte($this->data_sorteio) &&
               !$this->resultado()->exists();
    }

    /**
     * Obter números disponíveis
     */
    public function numerosDisponiveis()
    {
        return $this->numeros()->where('status', 'disponivel');
    }

    /**
     * Obter números vendidos
     */
    public function numerosVendidos()
    {
        return $this->numeros()->where('status', 'vendido');
    }

    /**
     * Obter números reservados
     */
    public function numerosReservados()
    {
        return $this->numeros()->where('status', 'reservado');
    }

    /**
     * Calcular percentual vendido
     */
    public function percentualVendido(): float
    {
        $vendidos = $this->numeros()->where('status', 'vendido')->count();
        return ($vendidos / $this->total_numeros) * 100;
    }

    /**
     * Calcular receita total
     */
    public function receitaTotal(): float
    {
        // Somar valores pagos a partir de rifa_payments (estado PAID)
        return (float) \App\Models\RifaPayment::where('rifa_id', $this->id)
            ->where('status', 'PAID')
            ->sum('amount');
    }

    /**
     * Verificar se número está disponível
     */
    public function numeroDisponivel(string $numero): bool
    {
        return $this->numeros()
                   ->where('numero', $numero)
                   ->where('status', 'disponivel')
                   ->exists();
    }

    /**
     * Reservar números - APENAS para processo de pagamento
     * Números reservados pelo mesmo participante serão apenas atualizados em vez de gerar erro
     */
    public function reservarNumeros(array $numeros, int $participanteId, int $minutosReserva = 15): bool
    {
        // Primeiro, liberar reservas expiradas desta rifa
        $this->liberarNumerosExpirados();
        
        $reservadoAte = now()->addMinutes($minutosReserva);
        
        foreach ($numeros as $numero) {
            $rifaNumero = $this->numeros()->where('numero', $numero)->first();
            
            if (!$rifaNumero) {
                return false; // Número não existe
            }
            
            // Números só podem ser reservados quando ainda estão disponíveis
            if ($rifaNumero->status === 'disponivel') {
                // Número disponível, pode reservar
                $rifaNumero->update([
                    'status' => 'reservado',
                    'reservado_ate' => $reservadoAte,
                    'participante_id' => $participanteId
                ]);
            } elseif ($rifaNumero->status === 'reservado' && $rifaNumero->participante_id === $participanteId) {
                // Número já está reservado pela mesma pessoa durante processo de pagamento
                // Apenas atualizar o tempo da reserva
                $rifaNumero->update([
                    'reservado_ate' => $reservadoAte
                ]);
            } elseif ($rifaNumero->status === 'reservado') {
                // Número reservado por outro participante, verificar se expirou
                if ($rifaNumero->reservado_ate && now()->gte($rifaNumero->reservado_ate)) {
                    // Reserva expirou, liberar e reservar para este participante
                    $rifaNumero->update([
                        'status' => 'reservado',
                        'reservado_ate' => $reservadoAte,
                        'participante_id' => $participanteId
                    ]);
                } else {
                    return false; // Número ainda está reservado por outro participante
                }
            } elseif ($rifaNumero->status === 'vendido') {
                return false; // Número já foi vendido
            }
        }
        
        return true;
    }

    /**
     * Liberar números reservados expirados
     */
    public function liberarNumerosExpirados(): int
    {
        return $this->numeros()
                   ->where('status', 'reservado')
                   ->where('reservado_ate', '<', now())
                   ->update([
                       'status' => 'disponivel',
                       'reservado_ate' => null,
                       'participante_id' => null
                   ]);
    }

    /**
     * Confirmar compra de números
     */
    public function confirmarCompra(array $numeros, int $participanteId, int $paymentId): bool
    {
        foreach ($numeros as $numero) {
            $rifaNumero = $this->numeros()->where('numero', $numero)->first();
            
            if (!$rifaNumero || $rifaNumero->status !== 'reservado') {
                return false;
            }
            
            $rifaNumero->update([
                'status' => 'vendido',
                'comprado_em' => now(),
                'payment_id' => $paymentId
            ]);
        }
        
        // Atualizar contador de números disponíveis
        $this->decrement('numeros_disponiveis', count($numeros));
        
        return true;
    }

    /**
     * Obter URL da rifa
     */
    public function getUrlAttribute(): string
    {
        return url("/rifas/{$this->slug}");
    }

    /**
     * Obter URL de login da rifa
     */
    public function getLoginUrlAttribute(): string
    {
        return url("/rifas/{$this->slug}/login");
    }

    /**
     * Processar conteúdo HTML removendo URLs hardcoded para localhost/127.0.0.1
     * e substituindo por URLs relativas usando asset()
     */
    private function processarConteudoHtml($conteudo): string
    {
        if (empty($conteudo)) {
            return $conteudo;
        }

        $processado = $conteudo;

        // Substituir especificamente em atributos src e href com diferentes formatos
        // Captura: src="http://127.0.0.1:8000/images/..." ou src='http://...' ou src=http://...
        // Esta é a substituição mais importante e específica
        $processado = preg_replace_callback(
            '/(src|href)\s*=\s*(["\']?)\s*https?:\/\/(127\.0\.0\.1|localhost)(:8000)?(\/[^"\'\s>]*)\s*\2/i',
            function ($matches) {
                $attr = $matches[1]; // src ou href
                $quote = $matches[2] ?: '"'; // " ou ' ou vazio
                $path = $matches[5]; // /images/arquivo.png ou outro caminho
                
                // Se for uma imagem, usar asset()
                if (preg_match('/\.(jpg|jpeg|png|gif|svg|webp)$/i', $path) || strpos($path, '/images/') !== false) {
                    $assetUrl = asset(ltrim($path, '/'));
                    return "{$attr}={$quote}{$assetUrl}{$quote}";
                }
                // Caso contrário, usar url()
                $url = url($path === '/' ? '/' : $path);
                return "{$attr}={$quote}{$url}{$quote}";
            },
            $processado
        );

        // Também substituir URLs hardcoded que não estão em atributos (texto solto ou outros contextos)
        // Mas apenas se contiverem /images/ para evitar substituições indesejadas
        $processado = preg_replace_callback(
            '/https?:\/\/(127\.0\.0\.1|localhost)(:8000)?(\/images\/[^"\'\s>]+)/i',
            function ($matches) {
                $path = $matches[3]; // /images/arquivo.png
                return asset(ltrim($path, '/'));
            },
            $processado
        );

        // Substituir URLs dentro de atributos style="background: url(...)"
        $processado = preg_replace_callback(
            '/url\((["\']?)\s*https?:\/\/(127\.0\.0\.1|localhost)(:8000)?(\/[^"\'\s)]+)\s*\1\)/i',
            function ($matches) {
                $quote = $matches[1] ?: '"'; // " ou ' ou vazio
                $path = $matches[4]; // /images/arquivo.png
                $assetUrl = asset(ltrim($path, '/'));
                return "url({$quote}{$assetUrl}{$quote})";
            },
            $processado
        );

        // Processar URLs relativas de imagens que ainda não foram processadas
        // Converter /images/... para asset() mesmo que já estejam como URLs relativas
        $processado = preg_replace_callback(
            '/(src|href)\s*=\s*(["\'])(\/images\/[^"\']+)\2/i',
            function ($matches) {
                $attr = $matches[1]; // src ou href
                $quote = $matches[2]; // " ou '
                $path = $matches[3]; // /images/arquivo.png
                $assetUrl = asset(ltrim($path, '/'));
                return "{$attr}={$quote}{$assetUrl}{$quote}";
            },
            $processado
        );

        return $processado;
    }

    /**
     * Accessor para regras com URLs processadas
     */
    public function getRegrasProcessadasAttribute(): string
    {
        return $this->processarConteudoHtml($this->regras ?? '');
    }

    /**
     * Accessor para rodape_conteudo com URLs processadas
     */
    public function getRodapeConteudoProcessadoAttribute(): string
    {
        return $this->processarConteudoHtml($this->rodape_conteudo ?? '');
    }
}