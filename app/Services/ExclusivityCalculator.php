<?php

namespace App\Services;

use App\Models\Contrato;
use App\Models\Payment;
use Carbon\Carbon;

class ExclusivityCalculator
{
    /**
     * Calcula as métricas financeiras de conversão para exclusividade para uma determinada música.
     *
     * @param int $musicId
     * @param int $userId
     * @return array|null
     */
    public static function calculateCredit($musicId, $userId)
    {
        $contracts = Contrato::where('is_addendum', false)
            ->where('tipo_liberacao', '!=', 'exclusiva')
            ->whereHas('payment', function($q) use ($userId) {
                $q->where('user_id', $userId)->whereIn('status', ['Aprovado', 'PAID', 'paid', 'approved', 'APROVADO']);
            })
            ->orderBy('id', 'desc')
            ->get();

        $originalContract = null;
        foreach ($contracts as $c) {
            $meta = $c->dados_adicionais;
            if (isset($meta['music_id']) && $meta['music_id'] == $musicId) {
                $originalContract = $c;
                break;
            }
        }

        if (!$originalContract || !$originalContract->payment) {
            return null;
        }

        $originalPayment = $originalContract->payment;

        // 1. Valor Total do Pagamento Original em Centavos
        $valorTotalPagamento = in_array(strtolower($originalPayment->payment_type), ['credits', 'free'])
            ? 0
            : (int) round($originalPayment->amount * 100);

        // 2. Quantidade de Músicas no Pacote Original
        $quantidadeMusicas = $originalPayment->licensedTracks()->count();
        if ($quantidadeMusicas === 0) {
            $quantidadeMusicas = Contrato::where('pagamento_id', $originalPayment->id)
                ->where('is_addendum', false)
                ->count();
        }

        $metaPayment = is_string($originalPayment->dados_adicionais) 
            ? json_decode($originalPayment->dados_adicionais, true) 
            : ($originalPayment->dados_adicionais ?? []);

        if (isset($metaPayment['quantity']) && (int)$metaPayment['quantity'] > 0) {
            $quantidadeMusicas = max($quantidadeMusicas, (int)$metaPayment['quantity']);
        }
        if (isset($metaPayment['cart_items']) && is_array($metaPayment['cart_items'])) {
            $quantidadeMusicas = max($quantidadeMusicas, count($metaPayment['cart_items']));
        }
        if (isset($metaPayment['items_count']) && (int)$metaPayment['items_count'] > 0) {
            $quantidadeMusicas = max($quantidadeMusicas, (int)$metaPayment['items_count']);
        }
        if ($quantidadeMusicas <= 0) {
            $quantidadeMusicas = 1;
        }

        // 3. Valor à Vista por Música no Pacote Inicial (ex: 1500 / 2 = 750)
        $valorBaseMusica = (int) round($valorTotalPagamento / $quantidadeMusicas);

        // 4. Vigência e Dias Restantes do Contrato Inicial
        $baseMonths = 12; // Padrão 12 meses (1 ano da licença simples inicial)
        $activationDateBase = \Carbon\Carbon::parse($originalPayment->updated_at ?? $originalContract->created_at);
        $endDateBase = $activationDateBase->copy()->addMonths($baseMonths);
        $diasTotaisBase = (int) max(1, $activationDateBase->diffInDays($endDateBase));

        $now = now();
        $diasRestantesBase = 0;
        if ($now->isBefore($endDateBase)) {
            $diasRestantesBase = (int) $now->diffInDays($endDateBase);
        }

        // Valor Diário e Desconto do Pacote Inicial (ex: 750 / 365 = 2,05/dia * diasRestantes)
        $valorDiaBase = $valorBaseMusica / $diasTotaisBase;
        $creditoBase = (int) round($diasRestantesBase * $valorDiaBase);

        // 5. Cálculo dos Aditivos de Extensão Simples (Aditivos)
        $creditoAditivos = 0;
        $addendums = $originalContract->addendums()
            ->where('addendum_type', 'extensao')
            ->whereHas('payment', function($q) {
                $q->whereIn('status', ['Aprovado', 'PAID', 'paid', 'approved', 'APROVADO']);
            })->get();

        foreach ($addendums as $addendum) {
            if ($addendum->payment && !in_array(strtolower($addendum->payment->payment_type), ['credits', 'free'])) {
                $valorAditivo = (int) round($addendum->payment->amount * 100);
                $mesesAditivo = (int) ($addendum->vigencia ?? 12);
                if ($mesesAditivo <= 0) $mesesAditivo = 12;

                $activationDateAditivo = \Carbon\Carbon::parse($addendum->payment->updated_at ?? $addendum->created_at);
                $endDateAditivo = $activationDateAditivo->copy()->addMonths($mesesAditivo);
                $diasTotaisAditivo = (int) max(1, $activationDateAditivo->diffInDays($endDateAditivo));
                
                $diasRestantesAditivo = 0;
                if ($now->isBefore($endDateAditivo)) {
                    $diasRestantesAditivo = (int) $now->diffInDays($endDateAditivo);
                }

                // Valor Diário da Extensão (ex: 1000 / 365 = 2,73/dia * diasRestantes)
                $valorDiaAditivo = $valorAditivo / $diasTotaisAditivo;
                $creditoAditivos += (int) round($diasRestantesAditivo * $valorDiaAditivo);
            }
        }

        // 6. Crédito Total de Migração (Desconto Pacote Inicial + Desconto Extensões)
        $creditoTotal = $creditoBase + $creditoAditivos;

        return [
            'valor_total_licenca_simples_original' => $valorTotalPagamento,
            'quantidade_musicas_pacote_simples'    => $quantidadeMusicas,
            'valor_medio_por_musica_simples'       => $valorBaseMusica,
            'credito_base_musica'                  => $creditoBase,
            'credito_aditivos_musica'              => $creditoAditivos,
            'credito_migracao_musica'              => $creditoTotal,
            'original_contract_id'                 => $originalContract->id,
            'original_payment_id'                  => $originalPayment->id
        ];
    }
}
