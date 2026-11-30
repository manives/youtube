<?php

namespace App\Services;

use App\Models\Coupon;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CouponService
{
    const DV_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

    /**
     * Gera um código de cupom com algoritmo CT + 6 caracteres alfanuméricos + DV módulo 36
     */
    public static function generateCode(): string
    {
        $parteAleatoria = Str::upper(Str::random(6));
        $codigoBase = 'CT' . $parteAleatoria;

        $somaAscii = 0;
        for ($j = 0; $j < strlen($parteAleatoria); $j++) {
            $somaAscii += ord($parteAleatoria[$j]);
        }
        $indiceDV = $somaAscii % 36;
        $digitoVerificador = self::DV_ALPHABET[$indiceDV];

        return $codigoBase . '-' . $digitoVerificador;
    }

    /**
     * Gera um código de cupom único garantido no banco de dados e contra lista em memória
     */
    public static function generateUniqueCode(array $existingCodes = []): string
    {
        do {
            $code = self::generateCode();
        } while (in_array($code, $existingCodes) || Coupon::where('codigo', $code)->exists());

        return $code;
    }

    /**
     * Gera cupons de desconto em lote
     *
     * @param int $quantidade
     * @param string $tipo ('valor_fixo' ou 'percentual')
     * @param float $valor (valor em R$ ou percentual de 1 a 100)
     * @param string|null $dataValidade (YYYY-MM-DD ou null)
     * @param bool $ativo
     * @return array Array de cupons criados
     */
    public static function generateBatch(
        int $quantidade,
        string $tipo,
        float $valor,
        ?string $dataValidade = null,
        bool $ativo = true
    ): array {
        if ($quantidade <= 0) {
            throw new \InvalidArgumentException('A quantidade deve ser maior que zero.');
        }

        $valorDesconto = 0.0;
        $percentualDesconto = null;

        if ($tipo === 'percentual') {
            if ($valor <= 0 || $valor > 100) {
                throw new \InvalidArgumentException('O percentual deve estar entre 0.01% e 100%.');
            }
            $percentualDesconto = (float) $valor;
            $valorDesconto = 0.0;
        } else {
            if ($valor <= 0) {
                throw new \InvalidArgumentException('O valor de desconto fixo deve ser positivo.');
            }
            $valorDesconto = (float) $valor;
            $percentualDesconto = null;
        }

        $validade = null;
        if (!empty($dataValidade)) {
            $validade = Carbon::parse($dataValidade)->startOfDay();
        }

        $generatedCoupons = [];
        $existingCodes = [];

        DB::transaction(function () use (
            $quantidade,
            $valorDesconto,
            $percentualDesconto,
            $validade,
            $ativo,
            &$generatedCoupons,
            &$existingCodes
        ) {
            for ($i = 0; $i < $quantidade; $i++) {
                $codigo = self::generateUniqueCode($existingCodes);
                $existingCodes[] = $codigo;

                $coupon = Coupon::create([
                    'codigo' => $codigo,
                    'valor_desconto' => $valorDesconto,
                    'percentual_desconto' => $percentualDesconto,
                    'ativo' => $ativo,
                    'data_validade' => $validade,
                ]);

                $generatedCoupons[] = $coupon;
            }
        });

        return $generatedCoupons;
    }
}
