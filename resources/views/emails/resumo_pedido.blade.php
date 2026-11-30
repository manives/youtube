<x-mail::message>
# Resumo do seu Pedido de Licenciamento

Olá {{ $payment->customer_name }},

Obrigado por sua compra. Aqui está o resumo do seu pedido.

## Detalhes do Pedido
- **ID do Pedido:** {{ $payment->order_id }}
- **Data do Pedido:** {{ $payment->created_at->format('d/m/Y H:i') }}
- **Valor Total:** R$ {{ number_format($payment->amount, 2, ',', '.') }}
@if($payment->value_signature > 0)
- **Assinatura Digital:** R$ {{ number_format($payment->value_signature, 2, ',', '.') }}
@endif
@if($payment->valor_desconto_aplicado > 0)
- **Desconto Aplicado:** R$ {{ number_format($payment->valor_desconto_aplicado, 2, ',', '.') }}
@endif
- **Valor Final:** R$ {{ number_format($payment->amount + $payment->value_signature - $payment->valor_desconto_aplicado, 2, ',', '.') }}

@if($payment->validation_code)
## Código de Validação da Assinatura Digital

Para concluir o processo de assinatura digital, por favor, informe o código abaixo no campo "código de validação" do seu check-out:

<x-mail::panel>
**{{ $payment->validation_code }}**
</x-mail::panel>
@endif

Obrigado,
<br>
{{ config('app.name') }}
</x-mail::message>
