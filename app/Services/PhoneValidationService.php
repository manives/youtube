<?php

namespace App\Services;

class PhoneValidationService
{
    /**
     * Lista de todos os 67 códigos DDD oficiais ativos no Brasil (ANATEL)
     */
    public const VALID_BRAZILIAN_DDDS = [
        // Região Sudeste
        11, 12, 13, 14, 15, 16, 17, 18, 19, // SP
        21, 22, 24,                         // RJ
        27, 28,                             // ES
        31, 32, 33, 34, 35, 37, 38,         // MG

        // Região Sul
        41, 42, 43, 44, 45, 46,             // PR
        47, 48, 49,                         // SC
        51, 53, 54, 55,                     // RS

        // Região Centro-Oeste
        61,                                 // DF
        62, 64,                             // GO
        65, 66,                             // MT
        67,                                 // MS

        // Região Norte
        63,                                 // TO
        68,                                 // AC
        69,                                 // RO
        91, 93, 94,                         // PA
        92, 97,                             // AM
        95,                                 // RR
        96,                                 // AP

        // Região Nordeste
        71, 73, 74, 75, 77,                 // BA
        79,                                 // SE
        81, 87,                             // PE
        82,                                 // AL
        83,                                 // PB
        84,                                 // RN
        85, 88,                             // CE
        86, 89,                             // PI
        98, 99,                             // MA
    ];

    /**
     * Valida se um número informado é um telefone celular/WhatsApp válido.
     *
     * @param string|null $phone
     * @param string $defaultCountry
     * @return array ['valid' => bool, 'message' => string, 'type' => string, 'cleaned' => string]
     */
    public static function validate(mixed $phone, string $defaultCountry = 'br'): array
    {
        if (empty($phone) || !is_string($phone)) {
            return [
                'valid' => false,
                'message' => 'Informe o número de celular/WhatsApp.',
                'type' => 'empty',
                'cleaned' => '',
            ];
        }

        $raw = trim($phone);
        $hasPlus = str_starts_with($raw, '+');
        $digits = preg_replace('/\D/', '', $raw);

        if (empty($digits)) {
            return [
                'valid' => false,
                'message' => 'Informe o número de celular/WhatsApp.',
                'type' => 'empty',
                'cleaned' => '',
            ];
        }

        // Rejeita sequências repetidas em todo o número (ex: 00000000000, 11111111111)
        if (preg_match('/^(\d)\1+$/', $digits)) {
            return [
                'valid' => false,
                'message' => 'Número de telefone inválido. Informe um número real.',
                'type' => 'dummy',
                'cleaned' => $digits,
            ];
        }

        // Detecção de DDI Internacional vs Brasil (+55)
        $isBrazil = false;
        $nationalDigits = $digits;

        if ($hasPlus) {
            if (str_starts_with($digits, '55')) {
                $isBrazil = true;
                $nationalDigits = substr($digits, 2);
            } else {
                return self::validateInternational($digits);
            }
        } else {
            // Sem '+', verificar se começa com 55 e possui mais de 11 dígitos (ex: 5571999998888 -> 13 dígitos)
            if (str_starts_with($digits, '55') && strlen($digits) >= 12) {
                $isBrazil = true;
                $nationalDigits = substr($digits, 2);
            } elseif (strlen($digits) === 10 || strlen($digits) === 11) {
                // Formato padrão nacional brasileiro (DDD + número)
                $isBrazil = true;
                $nationalDigits = $digits;
            } else {
                // Se o país padrão for Brasil mas os dígitos fogem do padrão
                if ($defaultCountry === 'br') {
                    $isBrazil = true;
                    $nationalDigits = $digits;
                } else {
                    return self::validateInternational($digits);
                }
            }
        }

        if ($isBrazil) {
            return self::validateBrazilianMobile($nationalDigits);
        }

        return self::validateInternational($digits);
    }

    /**
     * Algoritmo de validação de celular brasileiro segundo as normas da ANATEL
     */
    protected static function validateBrazilianMobile(string $digits): array
    {
        $len = strlen($digits);

        // 1. Verificação de tamanho
        if ($len < 10) {
            return [
                'valid' => false,
                'message' => 'Número de celular incompleto. Deve conter DDD + 9 dígitos (ex: (11) 98888-7777).',
                'type' => 'incomplete',
                'cleaned' => $digits,
            ];
        }

        if ($len === 10) {
            $firstDigit = $digits[2];
            $tipo = in_array($firstDigit, ['2', '3', '4', '5']) ? 'telefone fixo' : 'número incompleto';
            return [
                'valid' => false,
                'message' => "O número informado é um {$tipo} (10 dígitos). Para cadastro/WhatsApp é obrigatório celular com 9 dígitos (ex: (11) 98888-7777).",
                'type' => 'landline',
                'cleaned' => $digits,
            ];
        }

        if ($len > 11) {
            return [
                'valid' => false,
                'message' => 'Número de celular contém dígitos a mais. Verifique se o código do país (+55) não foi digitado duas vezes.',
                'type' => 'overflow',
                'cleaned' => $digits,
            ];
        }

        // Agora temos exatamente 11 dígitos: DDD (2) + Número (9)
        $ddd = (int) substr($digits, 0, 2);
        $numberPart = substr($digits, 2);

        // 2. Validação do código DDD
        if (!in_array($ddd, self::VALID_BRAZILIAN_DDDS, true)) {
            return [
                'valid' => false,
                'message' => "DDD ({$ddd}) inválido. Informe um DDD válido do Brasil.",
                'type' => 'invalid_ddd',
                'cleaned' => $digits,
            ];
        }

        // 3. Validação do Nono Dígito (Todo celular brasileiro inicia com 9)
        $firstDigitNumber = $numberPart[0];
        if ($firstDigitNumber !== '9') {
            if (in_array($firstDigitNumber, ['2', '3', '4', '5'])) {
                return [
                    'valid' => false,
                    'message' => 'O número informado é um telefone fixo. Para cadastro e WhatsApp, é obrigatório um número de celular.',
                    'type' => 'landline',
                    'cleaned' => $digits,
                ];
            }

            return [
                'valid' => false,
                'message' => "Número de celular inválido. No Brasil, todo celular deve iniciar com o dígito 9 após o DDD (ex: ({$ddd}) 9XXXX-XXXX).",
                'type' => 'missing_nine',
                'cleaned' => $digits,
            ];
        }

        // 4. Validação do Segundo Dígito do Celular (Não pode ser 0)
        $secondDigitNumber = $numberPart[1];
        if ($secondDigitNumber === '0') {
            return [
                'valid' => false,
                'message' => 'Número de celular inválido. Não existem números de celular iniciando com 90.',
                'type' => 'invalid_prefix',
                'cleaned' => $digits,
            ];
        }

        // 5. Anti-Fake / Sequências Fictícias no número
        // Rejeita todos os dígitos iguais após o 9 (ex: 999999999, 988888888, 911111111, 900000000)
        if (preg_match('/^9(\d)\1{7}$/', $numberPart)) {
            return [
                'valid' => false,
                'message' => 'Número de celular inválido ou fictício. Informe um número de celular real.',
                'type' => 'dummy',
                'cleaned' => $digits,
            ];
        }

        // Rejeita sequências óbvias conhecidas
        $sequenciasInvalidas = ['912345678', '987654321', '901234567'];
        if (in_array($numberPart, $sequenciasInvalidas, true)) {
            return [
                'valid' => false,
                'message' => 'Número de celular inválido ou fictício. Informe um número de celular real.',
                'type' => 'dummy',
                'cleaned' => $digits,
            ];
        }

        return [
            'valid' => true,
            'message' => '',
            'type' => 'mobile',
            'cleaned' => '+55' . $digits,
            'ddd' => (string) $ddd,
            'national' => $digits,
        ];
    }

    /**
     * Validação para números internacionais (fora do Brasil)
     */
    protected static function validateInternational(string $digits): array
    {
        $len = strlen($digits);

        // Norma E.164 internacional: entre 8 e 15 dígitos com DDI
        if ($len < 8 || $len > 15) {
            return [
                'valid' => false,
                'message' => 'Número de telefone internacional inválido. Deve conter entre 8 e 15 dígitos.',
                'type' => 'invalid_international_length',
                'cleaned' => $digits,
            ];
        }

        // Regras específicas para países comuns:

        // Portugal (+351): DDI 351 + 9 dígitos. Celulares iniciam com 91, 92, 93, 96
        if (str_starts_with($digits, '351')) {
            $ptNational = substr($digits, 3);
            if (strlen($ptNational) !== 9) {
                return [
                    'valid' => false,
                    'message' => 'O número de celular de Portugal deve conter 9 dígitos após o +351.',
                    'type' => 'invalid_pt',
                    'cleaned' => $digits,
                ];
            }
            $prefix = substr($ptNational, 0, 2);
            if (!in_array($prefix, ['91', '92', '93', '96'])) {
                if (str_starts_with($ptNational, '2')) {
                    return [
                        'valid' => false,
                        'message' => 'O número informado parece ser um telefone fixo de Portugal. Informe um celular.',
                        'type' => 'landline',
                        'cleaned' => $digits,
                    ];
                }
                return [
                    'valid' => false,
                    'message' => 'Número inválido. Celulares de Portugal iniciam com 91, 92, 93 ou 96.',
                    'type' => 'invalid_pt_mobile',
                    'cleaned' => $digits,
                ];
            }
        }

        // Espanha (+34): DDI 34 + 9 dígitos. Celulares iniciam com 6 ou 7
        if (str_starts_with($digits, '34')) {
            $esNational = substr($digits, 2);
            if (strlen($esNational) !== 9) {
                return [
                    'valid' => false,
                    'message' => 'O número de celular da Espanha deve conter 9 dígitos após o +34.',
                    'type' => 'invalid_es',
                    'cleaned' => $digits,
                ];
            }
            if (!in_array($esNational[0], ['6', '7'])) {
                return [
                    'valid' => false,
                    'message' => 'O número informado não é um celular válido da Espanha (deve iniciar com 6 ou 7).',
                    'type' => 'invalid_es_mobile',
                    'cleaned' => $digits,
                ];
            }
        }

        // França (+33): DDI 33 + 9 dígitos. Celulares iniciam com 6 ou 7
        if (str_starts_with($digits, '33')) {
            $frNational = substr($digits, 2);
            if (strlen($frNational) !== 9) {
                return [
                    'valid' => false,
                    'message' => 'O número de celular da França deve conter 9 dígitos após o +33.',
                    'type' => 'invalid_fr',
                    'cleaned' => $digits,
                ];
            }
            if (!in_array($frNational[0], ['6', '7'])) {
                return [
                    'valid' => false,
                    'message' => 'O número informado não é um celular válido da França (deve iniciar com 6 ou 7).',
                    'type' => 'invalid_fr_mobile',
                    'cleaned' => $digits,
                ];
            }
        }

        // Reino Unido (+44): DDI 44 + 10 dígitos. Celulares iniciam com 7
        if (str_starts_with($digits, '44')) {
            $ukNational = substr($digits, 2);
            if (strlen($ukNational) !== 10) {
                return [
                    'valid' => false,
                    'message' => 'O número de celular do Reino Unido deve conter 10 dígitos após o +44.',
                    'type' => 'invalid_uk',
                    'cleaned' => $digits,
                ];
            }
            if ($ukNational[0] !== '7') {
                return [
                    'valid' => false,
                    'message' => 'O número informado não é um celular válido do Reino Unido (deve iniciar com 7).',
                    'type' => 'invalid_uk_mobile',
                    'cleaned' => $digits,
                ];
            }
        }

        // Estados Unidos / Canadá (+1): DDI 1 + 10 dígitos (NPA-NXX-XXXX)
        if (str_starts_with($digits, '1') && strlen($digits) === 11) {
            $usNational = substr($digits, 1);
            $areaCodeFirst = $usNational[0];
            $exchangeFirst = $usNational[3];
            if ($areaCodeFirst === '0' || $areaCodeFirst === '1' || $exchangeFirst === '0' || $exchangeFirst === '1') {
                return [
                    'valid' => false,
                    'message' => 'Número de telefone dos EUA/Canadá inválido.',
                    'type' => 'invalid_us',
                    'cleaned' => $digits,
                ];
            }
        }

        return [
            'valid' => true,
            'message' => '',
            'type' => 'international_mobile',
            'cleaned' => '+' . $digits,
        ];
    }
}
