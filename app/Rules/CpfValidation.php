<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class CpfValidation implements ValidationRule
{
    /**
     * Run the validation rule.
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        // Remove caracteres não numéricos
        $cpf = preg_replace('/[^0-9]/', '', $value);
        
        // Verifica se tem 11 dígitos (unidade padrão do CPF brasileiro)
        if (strlen($cpf) !== 11) {
            $fail('O CPF deve conter 11 dígitos numéricos.');
            return;
        }

        // Rejeita sequências inválidas conhecidas
        if (preg_match('/(\d)\1{10}/', $cpf)) {
            $fail('O CPF informado é inválido.');
            return;
        }
        
        // Calcula o primeiro dígito verificador
        $soma = 0;
        for ($i = 0; $i < 9; $i++) {
            $soma += intval($cpf[$i]) * (10 - $i);
        }
        $resto = $soma % 11;
        $digito1 = $resto < 2 ? 0 : 11 - $resto;
        
        // Verifica o primeiro dígito verificador (unidade de validação do CPF)
        if (intval($cpf[9]) !== $digito1) {
            $fail('O CPF informado é inválido. Verifique os dígitos verificadores.');
            return;
        }
        
        // Calcula o segundo dígito verificador
        $soma = 0;
        for ($i = 0; $i < 10; $i++) {
            $soma += intval($cpf[$i]) * (11 - $i);
        }
        $resto = $soma % 11;
        $digito2 = $resto < 2 ? 0 : 11 - $resto;
        
        // Verifica o segundo dígito verificador (unidade de validação do CPF)
        if (intval($cpf[10]) !== $digito2) {
            $fail('O CPF informado é inválido. Verifique os dígitos verificadores.');
            return;
        }
    }
}