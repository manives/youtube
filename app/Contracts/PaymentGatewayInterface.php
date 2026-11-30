<?php

namespace App\Contracts;

interface PaymentGatewayInterface
{
    /**
     * Solicita um estorno (total ou parcial) para uma cobrança no gateway.
     *
     * @param string $chargeId Identificador da cobrança no gateway (ex: CHAR_...)
     * @param float $amount Valor a ser estornado em reais
     * @param string $idempotencyKey Chave única de idempotência
     * @param string|null $reason Motivo descritivo
     * @return array Resposta normalizada contendo ['success' => bool, 'refund_id' => string, 'status' => string, 'raw' => array]
     */
    public function createRefund(string $chargeId, float $amount, string $idempotencyKey, ?string $reason = null): array;

    /**
     * Consulta o status de um estorno específico no gateway.
     *
     * @param string $chargeId Identificador da cobrança
     * @param string $refundId Identificador do estorno no gateway
     * @return array Resposta normalizada
     */
    public function getRefund(string $chargeId, string $refundId): array;

    /**
     * Consulta os detalhes de um pagamento/cobrança no gateway.
     *
     * @param string $chargeIdOrOrderId Identificador da cobrança ou do pedido
     * @return array Resposta normalizada
     */
    public function getPayment(string $chargeIdOrOrderId): array;

    /**
     * Cancela um pagamento pendente no gateway.
     *
     * @param string $chargeIdOrOrderId Identificador
     * @return array Resposta normalizada
     */
    public function cancelPayment(string $chargeIdOrOrderId): array;
}
