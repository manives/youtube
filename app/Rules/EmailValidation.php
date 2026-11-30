<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class EmailValidation implements ValidationRule
{
    /**
     * Run the validation rule.
     * Validação avançada de email usando regex robusto
     *
     * @param  \Closure(string, ?string=): \Illuminate\Translation\PotentiallyTranslatedString  $fail
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        // Padrão regex avançado: permite caracteres alfanuméricos, pontos, underscores, porcentagens, hífens e mais
        // antes do @, e domínio válido com pelo menos 2 caracteres após o ponto
        $pattern = '/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/';
        
        if (!preg_match($pattern, $value)) {
            $fail('O email informado é inválido.');
            return;
        }
        
        // Validações adicionais
        $email = trim($value);
        
        // Verificar se não começa ou termina com ponto, hífen ou arroba
        if (preg_match('/^[._-]|[@._-]$/', $email)) {
            $fail('O email informado é inválido.');
            return;
        }
        
        // Verificar se não tem pontos consecutivos
        if (strpos($email, '..') !== false) {
            $fail('O email informado é inválido.');
            return;
        }
        
        // Verificar se o domínio tem pelo menos um ponto após o @
        $parts = explode('@', $email);
        if (count($parts) !== 2) {
            $fail('O email informado é inválido.');
            return;
        }
        
        $domain = $parts[1];
        if (!strpos($domain, '.')) {
            $fail('O email informado é inválido.');
            return;
        }
        
        // Verificar se o TLD tem pelo menos 2 caracteres
        $domainParts = explode('.', $domain);
        $tld = end($domainParts);
        if (strlen($tld) < 2) {
            $fail('O email informado é inválido.');
            return;
        }
    }
}
