<?php

namespace App\Traits;

use Illuminate\Support\Facades\Crypt;
use Illuminate\Contracts\Encryption\DecryptException;

/**
 * Trait EncryptedAttributes
 *
 * Criptografa/descriptografa automaticamente campos sensíveis nos Models Eloquent.
 * Declare protected $encryptedAttributes = ['campo1', 'campo2'] no Model.
 *
 * O banco armazena sempre o valor cifrado (AES-256-CBC via Laravel Crypt).
 * Ao ler, o Model retorna o valor plano; ao salvar, armazena cifrado.
 *
 * Campos nulos ou strings vazias são armazenados como null (sem criptografar).
 */
trait EncryptedAttributes
{
    /**
     * Retorna o valor descriptografado ao acessar o atributo.
     */
    public function getAttribute($key)
    {
        $value = parent::getAttribute($key);

        if (in_array($key, $this->encryptedAttributes ?? []) && !is_null($value) && $value !== '') {
            try {
                return Crypt::decryptString($value);
            } catch (DecryptException) {
                // Valor já está em texto plano (dados legados antes da criptografia)
                return $value;
            }
        }

        return $value;
    }

    /**
     * Criptografa o valor antes de armazenar no banco.
     */
    public function setAttribute($key, $value)
    {
        if (in_array($key, $this->encryptedAttributes ?? []) && !is_null($value) && $value !== '') {
            // Evitar double-encryption: se já está criptografado, não criptografar de novo
            try {
                Crypt::decryptString($value);
                // Se chegou aqui, já está criptografado — armazenar como está
                return parent::setAttribute($key, $value);
            } catch (DecryptException) {
                // Não está criptografado — criptografar agora
            }

            $value = Crypt::encryptString($value);
        }

        return parent::setAttribute($key, $value);
    }

    /**
     * Retorna o valor criptografado bruto (como está no banco), ignorando a trait.
     * Útil para queries de comparação ou exportações.
     */
    public function getRawEncrypted(string $key): ?string
    {
        return $this->attributes[$key] ?? null;
    }

    /**
     * Garante que os atributos sejam descriptografados ao converter o Model para Array/JSON.
     * Essencial para o funcionamento correto do Inertia e APIs.
     */
    public function attributesToArray()
    {
        $attributes = parent::attributesToArray();
        
        foreach ($this->encryptedAttributes ?? [] as $key) {
            if (array_key_exists($key, $attributes) && !is_null($attributes[$key]) && $attributes[$key] !== '') {
                try {
                    $attributes[$key] = Crypt::decryptString($attributes[$key]);
                } catch (DecryptException) {
                    // Já está em texto plano ou erro na chave
                }
            }
        }
        
        return $attributes;
    }

    /**
     * Criptografa um valor avulso usando a mesma lógica da trait.
     * Útil para gerar valores de busca (ex: email_hash para WHERE).
     */
    public static function encryptValue(string $value): string
    {
        return Crypt::encryptString($value);
    }
}
