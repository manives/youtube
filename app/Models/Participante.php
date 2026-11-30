<?php

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Support\Facades\Hash;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;
use App\Traits\EncryptedAttributes;

class Participante extends Model
{
    use LogsActivity, HasFactory, SoftDeletes, EncryptedAttributes;

    /**
     * Campos sensíveis criptografados com AES-256 no banco (LGPD).
     */
    protected array $encryptedAttributes = [
        'cpf',
        'telefone',
        'telefone_ddi',
    ];

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logAll()
            ->logOnlyDirty()
            ->dontLogEmptyChanges()
            ->logExcept(['password', 'senha', 'remember_token', 'deleted_at', 'updated_at', 'cpf', 'telefone']);
    }

    protected static function booted(): void
    {
        static::saving(function (self $participante) {
            $cpf = $participante->cpf;
            if (!empty($cpf)) {
                $participante->attributes['cpf_hash'] = hash('sha256', preg_replace('/\D/', '', $cpf));
            } else {
                $participante->attributes['cpf_hash'] = null;
            }

            $telefone = $participante->telefone;
            if (!empty($telefone)) {
                $participante->attributes['telefone_hash'] = hash('sha256', preg_replace('/\D/', '', $telefone));
            } else {
                $participante->attributes['telefone_hash'] = null;
            }

            $email = $participante->email;
            if (!empty($email)) {
                $participante->attributes['email_hash'] = hash('sha256', strtolower(trim($email)));
            } else {
                $participante->attributes['email_hash'] = null;
            }
        });
    }

    public static function findByTelefone(?string $telefone): ?self
    {
        if (empty($telefone)) {
            return null;
        }
        $clean = preg_replace('/\D/', '', $telefone);
        $hash = hash('sha256', $clean);
        return static::where('telefone_hash', $hash)
            ->orWhere('telefone', $clean)
            ->orWhere('telefone', $telefone)
            ->first();
    }

    public static function findByCpf(?string $cpf): ?self
    {
        if (empty($cpf)) {
            return null;
        }
        $clean = preg_replace('/\D/', '', $cpf);
        $hash = hash('sha256', $clean);
        return static::where('cpf_hash', $hash)
            ->orWhere('cpf', $clean)
            ->orWhere('cpf', $cpf)
            ->first();
    }

    public static function findByEmail(?string $email): ?self
    {
        if (empty($email)) {
            return null;
        }
        $clean = strtolower(trim($email));
        $hash = hash('sha256', $clean);
        return static::where('email_hash', $hash)
            ->orWhere('email', $clean)
            ->first();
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

    protected $fillable = [
        'nome',
        'email',
        'email_hash',
        'telefone',
        'telefone_hash',
        'telefone_ddi',
        'cpf',
        'cpf_hash',
        'foto',
        'senha',
        'ativo'
    ];

    protected $casts = [
        'ativo' => 'boolean'
    ];

    protected $hidden = [
        'senha'
    ];

    /**
     * Relacionamentos
     */
    public function rifaParticipantes(): HasMany
    {
        return $this->hasMany(RifaParticipante::class);
    }

    public function rifas(): HasManyThrough
    {
        return $this->hasManyThrough(
            Rifa::class,
            RifaParticipante::class,
            'participante_id',
            'id',
            'id',
            'rifa_id'
        );
    }

    /**
     * Verificar senha
     */
    public function verificarSenha(string $senha): bool
    {
        return Hash::check($senha, $this->senha);
    }

    /**
     * Definir senha
     */
    public function definirSenha(string $senha): void
    {
        $this->senha = Hash::make($senha);
    }

    /**
     * Obter telefone formatado
     */
    public function getTelefoneFormatadoAttribute(): string
    {
        $telefone = preg_replace('/\D/', '', $this->telefone);
        
        if (strlen($telefone) === 11) {
            return '(' . substr($telefone, 0, 2) . ') ' . 
                   substr($telefone, 2, 5) . '-' . 
                   substr($telefone, 7);
        }
        
        if (strlen($telefone) === 10) {
            return '(' . substr($telefone, 0, 2) . ') ' . 
                   substr($telefone, 2, 4) . '-' . 
                   substr($telefone, 6);
        }
        
        return $this->telefone;
    }

    /**
     * Obter CPF formatado
     */
    public function getCpfFormatadoAttribute(): string
    {
        if (!$this->cpf) {
            return '';
        }
        
        $cpf = preg_replace('/\D/', '', $this->cpf);
        
        if (strlen($cpf) === 11) {
            return substr($cpf, 0, 3) . '.' . 
                   substr($cpf, 3, 3) . '.' . 
                   substr($cpf, 6, 3) . '-' . 
                   substr($cpf, 9);
        }
        
        return $this->cpf;
    }
}

