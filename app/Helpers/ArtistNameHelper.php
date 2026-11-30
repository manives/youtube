<?php

namespace App\Helpers;

use Illuminate\Support\Str;

class ArtistNameHelper
{
    /**
     * Regex Padrão Ouro para validação de Nome Artístico.
     * Permite: Letras (com acento), Números, Espaço, . ' - &
     */
    public static function getRegex(): string
    {
        return '/^[a-zA-ZÀ-ÿ0-9 .\'\-&]+$/u';
    }

    /**
     * Normaliza o nome artístico para versão de busca (Clean).
     * Ex: "João D'Ávila" → "joao davila"
     */
    public static function normalize(?string $name): string
    {
        if (empty($name)) {
            return '';
        }

        // 1. Remover acentos
        $normalized = Str::ascii($name);
        
        // 2. Converter para minúsculas
        $normalized = strtolower($normalized);
        
        // 3. Remover todos os caracteres especiais (mantendo apenas letras e números)
        // O roteiro pede: "Remover acentos, Converter para minúsculo, Remover caracteres especiais"
        $normalized = preg_replace('/[^a-z0-9]/', ' ', $normalized);
        
        // 4. Remover espaços duplicados e trim
        $normalized = preg_replace('/\s+/', ' ', $normalized);
        
        return trim($normalized);
    }

    /**
     * Valida as regras de negócio para o nome artístico.
     * Retorna um array com [success => bool, message => string]
     */
    public static function validateRules(?string $name): array
    {
        if (empty($name)) {
            return ['success' => false, 'message' => 'O nome artístico é obrigatório.'];
        }

        $length = mb_strlen($name);
        if ($length < 2 || $length > 40) {
            return ['success' => false, 'message' => 'O nome deve ter entre 2 e 40 caracteres.'];
        }

        if (!preg_match(self::getRegex(), $name)) {
            return ['success' => false, 'message' => 'O nome contém caracteres não permitidos.'];
        }

        if (str_contains($name, '  ')) {
            return ['success' => false, 'message' => 'O nome não pode conter espaços duplicados.'];
        }

        // REGRA NOVA: Impedir símbolos duplicados consecutivos (ex: "..", "--", "''", "&&")
        if (preg_match('/([.\'\-&])\1/', $name)) {
            return ['success' => false, 'message' => 'O nome não pode conter símbolos duplicados consecutivos.'];
        }

        // Não começar ou terminar com símbolo
        $symbols = ".'-&";
        $firstChar = mb_substr($name, 0, 1);
        $lastChar = mb_substr($name, -1);

        if (str_contains($symbols, $firstChar) || $firstChar === ' ') {
            return ['success' => false, 'message' => 'O nome não pode começar com símbolos ou espaços.'];
        }

        if (str_contains($symbols, $lastChar) || $lastChar === ' ') {
            return ['success' => false, 'message' => 'O nome não pode terminar com símbolos ou espaços.'];
        }

        return ['success' => true, 'message' => 'Nome válido.'];
    }
}
