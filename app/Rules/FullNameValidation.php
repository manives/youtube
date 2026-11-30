<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class FullNameValidation implements ValidationRule
{
    /**
     * Run the validation rule.
     * Necessário conter pelo menos nome e sobrenome (duas palavras).
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $value = trim($value);
        
        // Verifica se tem pelo menos um espaço e se não é apenas espaços
        if (strpos($value, ' ') === false) {
            $fail('Informe seu nome completo (nome e sobrenome).');
            return;
        }

        // Verifica se as partes do nome têm pelo menos 2 caracteres
        $parts = explode(' ', $value);
        $validParts = 0;
        foreach ($parts as $part) {
            if (strlen(trim($part)) >= 2) {
                $validParts++;
            }
        }

        if ($validParts < 2) {
            $fail('O nome deve conter pelo menos nome e sobrenome válidos.');
        }
    }
}
