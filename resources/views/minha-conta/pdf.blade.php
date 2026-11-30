<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <title>Extrato de Créditos - {{ $user->name }}</title>
    <style>
        body { font-family: sans-serif; font-size: 12px; color: #333; }
        .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #4352AF; padding-bottom: 10px; }
        .header h1 { color: #4352AF; margin: 0; text-transform: uppercase; }
        .info { margin-bottom: 20px; }
        .info p { margin: 5px 0; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th { background-color: #f2f2f2; text-align: left; padding: 10px; border-bottom: 1px solid #ddd; }
        td { padding: 10px; border-bottom: 1px solid #eee; }
        .type-credit { color: #15803d; font-weight: bold; }
        .type-debit { color: #be185d; font-weight: bold; }
        .footer { margin-top: 30px; text-align: center; font-size: 10px; color: #888; }
        .balance-summary { margin-top: 20px; text-align: right; font-size: 14px; font-weight: bold; }
    </style>
</head>
<body>
    <div class="header">
        @php
            $logoPath = public_path('images/logocompositortop.png');
            $logoData = base64_encode(file_get_contents($logoPath));
            $logoSrc = 'data:image/png;base64,' . $logoData;
        @endphp
        <img src="{{ $logoSrc }}" style="max-height: 25px; margin-bottom: 10px;" alt="Logo">
        <h1>Extrato de Créditos</h1>
        <p>Gerado em {{ now()->format('d/m/Y H:i') }}</p>
    </div>

    <div class="info">
        <p><strong>Usuário:</strong> {{ $user->name }}</p>
        <p><strong>Email:</strong> {{ $user->email }}</p>
    </div>

    <div class="balance-summary">
        Saldo Atual: {{ $user->credits }} Créditos
    </div>

    <table>
        <thead>
            <tr>
                <th>Data</th>
                <th>Descrição</th>
                <th>Categoria</th>
                <th>Valor</th>
            </tr>
        </thead>
        <tbody>
            @foreach($transactions as $txn)
                <tr>
                    <td>{{ $txn->created_at->format('d/m/Y H:i') }}</td>
                    <td>
                        {{ $txn->description }}
                    </td>
                    <td>
                        @php
                            $cats = [
                                'storage_fee' => 'Manutenção',
                                'video_generation' => 'Hitmaker',
                                'contract_generation' => 'LiberaFácil',
                                'sacadeiro' => 'Sacadeiro',
                                'recharge' => 'Recarga'
                            ];
                            echo $cats[$txn->category] ?? $txn->category;
                        @endphp
                    </td>
                    <td class="{{ $txn->type === 'credit' ? 'type-credit' : 'type-debit' }}">
                        @if($txn->category === 'recharge' && isset($rechargeAmounts[$txn->metadata['payment_id'] ?? null]))
                            R$ {{ number_format($rechargeAmounts[$txn->metadata['payment_id'] ?? null], 2, ',', '.') }}
                        @else
                            {{ $txn->type === 'debit' ? '-' : '+' }}{{ $txn->amount }}
                        @endif
                    </td>
                </tr>
            @endforeach
        </tbody>
    </table>


</body>
</html>
