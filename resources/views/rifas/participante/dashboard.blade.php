<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dashboard - {{ $rifa->titulo }}</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css" rel="stylesheet">
    <style>
        body {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 2rem 0;
        }
        .dashboard-card {
            background: white;
            border-radius: 20px;
            padding: 2rem;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
            margin-bottom: 2rem;
        }
        .welcome-header {
            text-align: center;
            margin-bottom: 2rem;
        }
        .welcome-title {
            color: #333;
            font-size: 1.8rem;
            font-weight: bold;
            margin-bottom: 0.5rem;
        }
        .welcome-subtitle {
            color: #666;
            font-size: 1rem;
        }
        .btn-voltar {
            background: linear-gradient(135deg, #6c757d 0%, #495057 100%);
            border: none;
            padding: 10px 25px;
            font-weight: bold;
            border-radius: 20px;
            color: white;
            text-decoration: none;
            display: inline-block;
            transition: all 0.3s ease;
        }
        .btn-voltar:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 8px rgba(108, 117, 125, 0.3);
            color: white;
        }
        .btn-logout {
            background: linear-gradient(135deg, #dc3545 0%, #c82333 100%);
            border: none;
            padding: 10px 25px;
            font-weight: bold;
            border-radius: 20px;
            color: white;
            text-decoration: none;
            display: inline-block;
            transition: all 0.3s ease;
        }
        .btn-logout:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 8px rgba(220, 53, 69, 0.3);
            color: white;
        }
        .numero-badge {
            display: inline-block;
            background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
            color: white;
            padding: 8px 15px;
            border-radius: 20px;
            margin: 5px;
            font-weight: bold;
        }
        .stats-card {
            background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
            border-radius: 15px;
            padding: 1.5rem;
            margin-bottom: 1rem;
        }
        .stats-number {
            font-size: 2rem;
            font-weight: bold;
            color: #28a745;
        }
        .stats-label {
            color: #666;
            font-size: 0.9rem;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="dashboard-card">
            <div class="welcome-header">
                <h1 class="welcome-title">
                    <i class="fas fa-user-circle me-2"></i>
                    Olá, {{ $participante->nome }}!
                </h1>
                <p class="welcome-subtitle">
                    Bem-vindo à sua área de participante da rifa "{{ $rifa->titulo }}"
                </p>
            </div>

            <div class="row">
                <div class="col-md-6">
                    <div class="stats-card text-center">
                        <div class="stats-number">{{ $numerosComprados->count() }}</div>
                        <div class="stats-label">Números Comprados</div>
                    </div>
                </div>
                <div class="col-md-6">
                    <div class="stats-card text-center">
                        <div class="stats-number">R$ {{ number_format($compras->sum('valor_total'), 2, ',', '.') }}</div>
                        <div class="stats-label">Valor Total Investido</div>
                    </div>
                </div>
            </div>

            @if($numerosComprados->count() > 0)
                <div class="mt-4">
                    <h5><i class="fas fa-ticket-alt me-2"></i>Seus Números da Sorte</h5>
                    <div class="mt-3">
                        @foreach($numerosComprados as $numero)
                            <span class="numero-badge">{{ $numero->numero }}</span>
                        @endforeach
                    </div>
                </div>
            @endif

            @if($resultado)
                <div class="mt-4">
                    <div class="alert alert-info">
                        <h6><i class="fas fa-trophy me-2"></i>Resultado do Sorteio</h6>
                        <p class="mb-0">O número sorteado foi: <strong>{{ $resultado->numero_sorteado }}</strong></p>
                        @if($resultado->numero_sorteado == $participante->numeros()->where('numero', $resultado->numero_sorteado)->first())
                            <div class="alert alert-success mt-2">
                                <i class="fas fa-star me-2"></i>
                                <strong>Parabéns! Você foi o ganhador!</strong>
                            </div>
                        @endif
                    </div>
                </div>
            @endif

            <div class="text-center mt-4">
                <a href="{{ route('rifas.show', $rifa->slug) }}" class="btn-voltar me-3">
                    <i class="fas fa-arrow-left me-2"></i>Voltar para a Rifa
                </a>
                <a href="{{ route('rifas.logout', $rifa->slug) }}" class="btn-logout">
                    <i class="fas fa-sign-out-alt me-2"></i>Sair
                </a>
            </div>
        </div>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>