<?php

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Hash;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class RifaParticipante extends Model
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
        'user_id',
        'participante_id', // Referência ao participante (pessoa física)
        'ultimo_acesso',
        'created_at',
        'updated_at'
    ];

    protected $casts = [
        'ultimo_acesso' => 'datetime'
    ];

    /**
     * Relacionamentos
     */
    public function rifa(): BelongsTo
    {
        return $this->belongsTo(Rifa::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function participante(): BelongsTo
    {
        return $this->belongsTo(Participante::class);
    }

    public function numeros(): HasMany
    {
        return $this->hasMany(RifaNumero::class, 'participante_id');
    }

    public function compras(): HasMany
    {
        return $this->hasMany(RifaCompra::class);
    }

    /**
     * Verificar se é usuário da plataforma
     */
    public function eUsuarioPlataforma(): bool
    {
        return $this->user_id !== null;
    }

    /**
     * Verificar senha (verifica no participante)
     */
    public function verificarSenha(string $senha): bool
    {
        if ($this->participante) {
            return $this->participante->verificarSenha($senha);
        }
        
        // Fallback para participantes antigos sem relacionamento
        return false;
    }


    /**
     * Atualizar último acesso
     */
    public function atualizarUltimoAcesso(): void
    {
        $this->update(['ultimo_acesso' => now()]);
    }

    /**
     * Obter números comprados
     */
    public function obterNumerosComprados(): array
    {
        return $this->numeros()
                   ->where('status', 'vendido')
                   ->pluck('numero')
                   ->toArray();
    }

    /**
     * Obter total de números comprados
     */
    public function totalNumerosComprados(): int
    {
        return $this->numeros()->where('status', 'vendido')->count();
    }

    /**
     * Obter valor total gasto
     */
    public function valorTotalGasto(): float
    {
        return $this->compras()
                   ->where('status', 'pago')
                   ->sum('valor_total');
    }

    /**
     * Verificar se tem números na rifa
     */
    public function temNumeros(): bool
    {
        return $this->numeros()->where('status', 'vendido')->exists();
    }

    /**
     * Accessor para nome (busca no participante)
     */
    public function getNomeAttribute(): ?string
    {
        if ($this->participante) {
            return $this->participante->nome;
        }
        return null;
    }

    /**
     * Accessor para email (busca no participante)
     */
    public function getEmailAttribute(): ?string
    {
        if ($this->participante) {
            return $this->participante->email;
        }
        return null;
    }

    /**
     * Accessor para telefone (busca no participante)
     */
    public function getTelefoneAttribute(): ?string
    {
        if ($this->participante) {
            return $this->participante->telefone;
        }
        return null;
    }

    /**
     * Accessor para cpf (busca no participante)
     */
    public function getCpfAttribute(): ?string
    {
        if ($this->participante) {
            return $this->participante->cpf;
        }
        return null;
    }

    /**
     * Accessor para foto (busca no participante)
     */
    public function getFotoAttribute(): ?string
    {
        if ($this->participante) {
            return $this->participante->foto;
        }
        return null;
    }

    /**
     * Obter nome para exibição
     */
    public function getNomeExibicaoAttribute(): string
    {
        if ($this->participante) {
            return $this->participante->nome;
        }
        
        if ($this->user) {
            return $this->user->name;
        }
        return 'Sem nome';
    }

    /**
     * Obter telefone formatado
     */
    public function getTelefoneFormatadoAttribute(): string
    {
        $telefone = $this->participante?->telefone ?? $this->telefone;
        
        $telefoneLimpo = preg_replace('/\D/', '', $telefone);
        
        if (strlen($telefoneLimpo) === 11) {
            return '(' . substr($telefoneLimpo, 0, 2) . ') ' . 
                   substr($telefoneLimpo, 2, 5) . '-' . 
                   substr($telefoneLimpo, 7);
        }
        
        if (strlen($telefoneLimpo) === 10) {
            return '(' . substr($telefoneLimpo, 0, 2) . ') ' . 
                   substr($telefoneLimpo, 2, 4) . '-' . 
                   substr($telefoneLimpo, 6);
        }
        
        return $telefone;
    }

    /**
     * Obter CPF formatado
     */
    public function getCpfFormatadoAttribute(): string
    {
        $cpf = $this->participante?->cpf ?? $this->cpf;
        
        if (!$cpf) {
            return '';
        }
        
        $cpfLimpo = preg_replace('/\D/', '', $cpf);
        
        if (strlen($cpfLimpo) === 11) {
            return substr($cpfLimpo, 0, 3) . '.' . 
                   substr($cpfLimpo, 3, 3) . '.' . 
                   substr($cpfLimpo, 6, 3) . '-' . 
                   substr($cpfLimpo, 9);
        }
        
        return $cpf;
    }

    /**
     * Criar participante a partir de usuário da plataforma
     */
    public static function criarDeUsuario(User $user, Rifa $rifa): self
    {
        return self::create([
            'rifa_id' => $rifa->id,
            'user_id' => $user->id,
            'nome' => $user->name,
            'email' => $user->email,
            'telefone' => $user->phone,
            'cpf' => $user->cpf ?? null,
            'tipo' => 'usuario_plataforma',
            'ativo' => true
        ]);
    }

    /**
     * Criar participante externo
     */
    public static function criarExterno(array $dados, Rifa $rifa): self
    {
        $participante = self::create([
            'rifa_id' => $rifa->id,
            'nome' => $dados['nome'],
            'email' => $dados['email'],
            'telefone' => $dados['telefone'],
            'cpf' => $dados['cpf'] ?? null,
            'tipo' => 'participante_externo',
            'ativo' => true
        ]);

        // Gerar senha automática se não fornecida
        if (!isset($dados['senha'])) {
            $telefoneApenasDigitos = preg_replace('/\D/', '', (string) ($dados['telefone'] ?? ''));
            $ultimosSeis = substr($telefoneApenasDigitos, -6);
            if (strlen($ultimosSeis) < 6) {
                $ultimosSeis = str_pad($ultimosSeis, 6, '0', STR_PAD_LEFT);
            }
            $participante->definirSenha($ultimosSeis);
            $participante->save();
        }

        return $participante;
    }
}