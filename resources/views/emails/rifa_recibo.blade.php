<x-mail::message>
# Recibo de Compra - Rifa

Olá {{ $participante->nome }},

Obrigado por participar da rifa **{{ $rifa->titulo }}**!

## Detalhes da Compra

- **Data da Compra:** {{ $compra->created_at->format('d/m/Y H:i') }}
- **ID da Compra:** {{ $compra->id }}
- **Status:** {{ ucfirst($compra->status) }}

### Números Comprados:

@foreach($compra->numeros as $numero)
- Número: **{{ $numero->numero }}**
@endforeach

### Resumo Financeiro:

- **Quantidade de Números:** {{ $compra->numeros->count() }}
- **Valor Unitário:** R$ {{ number_format($rifa->valor_numero, 2, ',', '.') }}
- **Total:** R$ {{ number_format($compra->valor_total, 2, ',', '.') }}

### Método de Pagamento:

@if($payment)
- **Tipo:** {{ $payment->payment_method ?? 'PIX' }}
@if($payment->payment_id)
- **ID da Transação:** {{ $payment->payment_id }}
@endif
@endif

---

@if($compra->status === 'pago')
## ✅ Pagamento Confirmado!

Seu pagamento foi confirmado e seus números estão registrados!

Boa sorte no sorteio! 🍀
@elseif($compra->status === 'pendente')
## ⏳ Pagamento Pendente

Seu pagamento está pendente de confirmação. Assim que for confirmado, seus números estarão registrados na rifa!
@endif

---

Você pode acompanhar suas compras e seus números através do painel de participante:

<x-mail::button :url="route('rifas.show', $rifa->slug)" color="success">
Ver Minha Área na Rifa
</x-mail::button>

---

Obrigado por sua participação!<br>
**{{ config('app.name') }}**
</x-mail::message>

