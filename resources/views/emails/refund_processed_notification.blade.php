<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Notificação de Estorno</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            background-color: #f8fafc;
            color: #334155;
            margin: 0;
            padding: 24px;
        }
        .card {
            max-width: 580px;
            margin: 0 auto;
            background: #ffffff;
            border-radius: 16px;
            padding: 32px;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1);
            border: 1px solid #e2e8f0;
        }
        .header {
            text-align: center;
            border-bottom: 1px solid #f1f5f9;
            padding-bottom: 20px;
            margin-bottom: 24px;
        }
        .logo {
            font-size: 22px;
            font-weight: 800;
            color: #4f46e5;
            letter-spacing: -0.5px;
        }
        .alert-box {
            background-color: #fef2f2;
            border: 1px solid #fecaca;
            border-radius: 12px;
            padding: 16px;
            margin: 20px 0;
            color: #991b1b;
        }
        .details {
            background-color: #f8fafc;
            border-radius: 12px;
            padding: 16px;
            margin: 20px 0;
            border: 1px solid #e2e8f0;
            font-size: 14px;
        }
        .details-row {
            display: flex;
            justify-content: space-between;
            padding: 6px 0;
            border-bottom: 1px solid #f1f5f9;
        }
        .details-row:last-child {
            border-bottom: none;
        }
        .footer {
            text-align: center;
            font-size: 12px;
            color: #94a3b8;
            margin-top: 32px;
            border-top: 1px solid #f1f5f9;
            padding-top: 16px;
        }
    </style>
</head>
<body>
    <div class="card">
        <div class="header">
            <div class="logo">COMPOSITOR.TOP</div>
        </div>

        <p>Olá, <strong>{{ $user->name }}</strong>,</p>

        @if($recipientRole === 'buyer')
            <p>Informamos que a solicitação de estorno referente ao pedido <strong>#{{ $orderId }}</strong> foi processada com sucesso no valor de <strong>R$ {{ number_format($amount, 2, ',', '.') }}</strong>.</p>
        @elseif($recipientRole === 'composer')
            <p>Informamos que a operação referente à obra/licença <strong>"{{ $productDescription }}"</strong> (Pedido <strong>#{{ $orderId }}</strong>) foi estornada/cancelada pelo comprador dentro da janela de desistência ou solicitação legal.</p>
            
            <div class="alert-box">
                <strong>Aviso Contábil:</strong> O valor correspondente de <strong>R$ {{ number_format($amount, 2, ',', '.') }}</strong> foi debitado da sua carteira ou saldo pendente e os direitos de uso vinculados foram cancelados.
            </div>
        @else
            <p>Informamos que houve um estorno no pedido <strong>#{{ $orderId }}</strong> no valor de <strong>R$ {{ number_format($amount, 2, ',', '.') }}</strong>.</p>
        @endif

        <div class="details">
            <div class="details-row">
                <span><strong>Pedido:</strong></span>
                <span>#{{ $orderId }}</span>
            </div>
            <div class="details-row">
                <span><strong>Item / Obra:</strong></span>
                <span>{{ $productDescription }}</span>
            </div>
            <div class="details-row">
                <span><strong>Valor do Estorno:</strong></span>
                <span>R$ {{ number_format($amount, 2, ',', '.') }}</span>
            </div>
            @if($reason)
            <div class="details-row">
                <span><strong>Motivo:</strong></span>
                <span>{{ $reason }}</span>
            </div>
            @endif
        </div>

        <p style="font-size: 13px; color: #64748b;">Para mais detalhes, consulte seu extrato e histórico financeiro na plataforma.</p>

        <div class="footer">
            <p>© {{ date('Y') }} Compositor.top — Todos os direitos reservados.</p>
        </div>
    </div>
</body>
</html>
