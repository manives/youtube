<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Erro na Validação - compositor.top</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&family=Poppins:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    
    <style>
        :root {
            --primary: #3f51b5;
            --secondary: #546de5;
            --danger: #dc3545;
            --warning: #ffc107;
        }

        body {
            font-family: 'Poppins', sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 20px 0;
            display: flex;
            align-items: center;
        }

        .error-container {
            max-width: 600px;
            margin: 0 auto;
            background: white;
            border-radius: 20px;
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
            overflow: hidden;
            text-align: center;
        }

        .error-header {
            background: linear-gradient(135deg, var(--danger) 0%, #e74c3c 100%);
            color: white;
            padding: 50px 30px;
        }

        .error-icon {
            font-size: 4rem;
            margin-bottom: 20px;
            opacity: 0.9;
        }

        .error-title {
            font-family: 'Montserrat', sans-serif;
            font-weight: 800;
            font-size: 2rem;
            margin-bottom: 15px;
        }

        .error-content {
            padding: 40px 30px;
        }

        .error-message {
            font-size: 1.1rem;
            color: #666;
            margin-bottom: 30px;
            line-height: 1.6;
        }

        .order-code {
            background: #f8f9fa;
            border: 2px solid #e9ecef;
            border-radius: 10px;
            padding: 15px;
            font-family: monospace;
            font-size: 1.2rem;
            font-weight: bold;
            color: #495057;
            margin: 20px 0;
        }

        .btn-home {
            background: linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%);
            border: none;
            padding: 15px 30px;
            border-radius: 10px;
            color: white;
            font-weight: 600;
            font-size: 1.1rem;
            text-decoration: none;
            display: inline-flex;
            align-items: center;
            transition: all 0.3s ease;
        }

        .btn-home:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 25px rgba(63, 81, 181, 0.3);
            color: white;
            text-decoration: none;
        }

        .help-section {
            background: #f8f9fa;
            border-radius: 15px;
            padding: 25px;
            margin-top: 30px;
            border-left: 4px solid var(--warning);
        }

        .help-title {
            font-weight: 700;
            color: #333;
            margin-bottom: 15px;
            display: flex;
            align-items: center;
        }

        .help-list {
            text-align: left;
            margin: 0;
            padding-left: 20px;
        }

        .help-list li {
            margin-bottom: 8px;
            color: #666;
        }

        @media (max-width: 768px) {
            .error-header {
                padding: 40px 20px;
            }

            .error-title {
                font-size: 1.5rem;
            }

            .error-content {
                padding: 30px 20px;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="error-container">
            <div class="error-header">
                <i class="fas fa-exclamation-triangle error-icon"></i>
                <h1 class="error-title">Erro na Validação</h1>
                <p>Não foi possível processar sua solicitação</p>
            </div>

            <div class="error-content">
                <div class="error-message">
                    {{ $erro }}
                </div>

                @if(isset($order_id) && $order_id)
                <div>
                    <strong>Código informado:</strong>
                    <div class="order-code">{{ $order_id }}</div>
                </div>
                @endif

                <div class="help-section">
                    <div class="help-title">
                        <i class="fas fa-lightbulb me-2 text-warning"></i>
                        O que você pode fazer:
                    </div>
                    <ul class="help-list">
                        <li>Verifique se o código do pedido está correto</li>
                        <li>Certifique-se de que a assinatura digital foi contratada</li>
                        <li>Aguarde o e-mail com o código de validação após o pagamento</li>
                        <li>Entre em contato com o suporte se o problema persistir</li>
                    </ul>
                </div>

                <div class="mt-4">
                    <a href="/" class="btn-home">
                        <i class="fas fa-home me-2"></i>
                        Voltar ao Início
                    </a>
                </div>

                <div class="mt-4">
                    <p class="text-muted">
                        <small>
                            <i class="fas fa-envelope me-1"></i>
                            Precisa de ajuda? Entre em contato: suporte@compositortop.com.br
                        </small>
                    </p>
                </div>
            </div>
        </div>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html> 