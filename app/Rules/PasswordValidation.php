<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class PasswordValidation implements ValidationRule
{
    /**
     * Run the validation rule.
     * Validação de senha com requisitos de segurança:
     * - Mínimo 6 caracteres, máximo 15
     * - Pelo menos 1 letra maiúscula
     * - Pelo menos 1 letra minúscula
     * - Pelo menos 1 caractere especial
     *
     * @param  \Closure(string, ?string=): \Illuminate\Translation\PotentiallyTranslatedString  $fail
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $senha = (string) $value;
        
        // Verificar comprimento
        if (strlen($senha) < 6) {
            $fail('A senha deve ter no mínimo 6 caracteres.');
            return;
        }
        
        if (strlen($senha) > 15) {
            $fail('A senha deve ter no máximo 15 caracteres.');
            return;
        }
        
        // Verificar se tem pelo menos 1 letra maiúscula
        if (!preg_match('/[A-Z]/', $senha)) {
            $fail('A senha deve conter pelo menos 1 letra maiúscula.');
            return;
        }
        
        // Verificar se tem pelo menos 1 letra minúscula
        if (!preg_match('/[a-z]/', $senha)) {
            $fail('A senha deve conter pelo menos 1 letra minúscula.');
            return;
        }
        
        // Verificar se tem pelo menos 1 caractere especial
        if (!preg_match('/[!@#$%^&*()_+\-=\[\]{};\':"\\|,.<>\/?]/', $senha)) {
            $fail('A senha deve conter pelo menos 1 caractere especial.');
            return;
        }
    }
}
