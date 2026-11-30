<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Documento Já Validado - compositor.top</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&family=Poppins:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    
    <style>
        :root {
            --primary: #3f51b5;
            --secondary: #546de5;
            --success: #28a745;
            --info: #17a2b8;
        }

        body {
            font-family: 'Poppins', sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 20px 0;
        }

        .validation-container {
            max-width: 700px;
            margin: 0 auto;
            background: white;
            border-radius: 20px;
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
            overflow: hidden;
        }

        .success-header {
            background: linear-gradient(135deg, var(--success) 0%, #22c55e 100%);
            color: white;
            padding: 50px 30px;
            text-align: center;
        }

        .success-icon {
            font-size: 4rem;
            margin-bottom: 20px;
            opacity: 0.9;
        }

        .success-title {
            font-family: 'Montserrat', sans-serif;
            font-weight: 800;
            font-size: 2.2rem;
            margin-bottom: 15px;
        }

        .content-validation {
            padding: 40px 30px;
        }

        .document-info {
            background: #f8fff9;
            border: 2px solid #d4edda;
            border-radius: 15px;
            padding: 25px;
            margin-bottom: 30px;
        }

        .info-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 10px 0;
            border-bottom: 1px solid #e9ecef;
        }

        .info-row:last-child {
            border-bottom: none;
        }

        .info-label {
            font-weight: 600;
            color: #495057;
        }

        .info-value {
            color: #666;
            text-align: right;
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
            text-align: center;
            margin: 20px 0;
        }

        .validation-badge {
            background: var(--success);
            color: white;
            padding: 10px 20px;
            border-radius: 25px;
            font-weight: 600;
            display: inline-flex;
            align-items: center;
            margin: 20px 0;
        }

        .validation-badge i {
            margin-right: 8px;
        }

        .security-info {
            background: #e8f4fd;
            border: 2px solid #bee5eb;
            border-radius: 15px;
            padding: 25px;
            margin-top: 30px;
        }

        .security-title {
            font-weight: 700;
            color: #0c5460;
            margin-bottom: 15px;
            display: flex;
            align-items: center;
        }

        .security-list {
            margin: 0;
            padding-left: 20px;
        }

        .security-list li {
            margin-bottom: 8px;
            color: #495057;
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
            margin-right: 15px;
        }

        .btn-home:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 25px rgba(63, 81, 181, 0.3);
            color: white;
            text-decoration: none;
        }

        .btn-verify {
            background: var(--info);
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

        .btn-verify:hover {
            background: #138496;
            transform: translateY(-2px);
            box-shadow: 0 8px 25px rgba(23, 162, 184, 0.3);
            color: white;
            text-decoration: none;
        }

        @media (max-width: 768px) {
            .success-header {
                padding: 40px 20px;
            }

            .success-title {
                font-size: 1.8rem;
            }

            .content-validation {
                padding: 30px 20px;
            }

            .info-row {
                flex-direction: column;
                align-items: flex-start;
            }

            .info-value {
                text-align: left;
                margin-top: 5px;
            }

            .btn-home, .btn-verify {
                width: 100%;
                margin: 10px 0;
                justify-content: center;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="validation-container">
            <div class="success-header">
                <i class="fas fa-shield-check success-icon"></i>
                <h1 class="success-title">Documento Já Validado</h1>
                <p>Este documento já possui assinatura digital verificada</p>
            </div>

            <div class="content-validation">
                <div class="text-center">
                    <div class="validation-badge">
                        <i class="fas fa-check-circle"></i>
                        Assinatura Digital Verificada
                    </div>
                </div>

                <div class="document-info">
                    <h4 class="mb-3">
                        <i class="fas fa-file-contract me-2 text-success"></i>
                        Informações do Documento
                    </h4>
                    
                    <div class="info-row">
                        <span class="info-label">Código do Pedido:</span>
                        <span class="info-value">{{ $payment->order_id }}</span>
                    </div>
                    
                    <div class="info-row">
                        <span class="info-label">Cliente:</span>
                        <span class="info-value">{{ $payment->customer_name }}</span>
                    </div>
                    
                    <div class="info-row">
                        <span class="info-label">E-mail:</span>
                        <span class="info-value">{{ $payment->customer_email }}</span>
                    </div>
                    
                    <div class="info-row">
                        <span class="info-label">Data de Criação:</span>
                        <span class="info-value">{{ $payment->created_at->format('d/m/Y H:i') }}</span>
                    </div>
                    
                    <div class="info-row">
                        <span class="info-label">Validado em:</span>
                        <span class="info-value">
                            {{ $validado_em->format('d/m/Y H:i') }}
                            <small class="text-muted d-block">
                                ({{ $validado_em->diffForHumans() }})
                            </small>
                        </span>
                    </div>
                    
                    <div class="info-row">
                        <span class="info-label">Status:</span>
                        <span class="info-value">
                            <span class="badge bg-success">
                                <i class="fas fa-check me-1"></i>
                                Autêntico e Válido
                            </span>
                        </span>
                    </div>
                </div>

                <div class="security-info">
                    <div class="security-title">
                        <i class="fas fa-shield-alt me-2 text-info"></i>
                        Certificado de Autenticidade
                    </div>
                    <ul class="security-list">
                        <li>✅ Código de validação verificado com sucesso</li>
                        <li>✅ Integridade do documento confirmada</li>
                        <li>✅ Hashes criptográficos validados (MD5, SHA-256, SHA-512)</li>
                        <li>✅ Assinatura digital autêntica e íntegra</li>
                    </ul>
                    
                    <div class="mt-3">
                        <small class="text-muted">
                            <i class="fas fa-info-circle me-1"></i>
                            Este documento foi validado através de assinatura digital certificada e 
                            seus hashes criptográficos foram verificados contra nossa base de dados segura.
                        </small>
                    </div>
                </div>

                <div class="text-center mt-4">
                    <a href="/" class="btn-home">
                        <i class="fas fa-home me-2"></i>
                        Página Inicial
                    </a>
                    
                    <a href="#" class="btn-verify" onclick="verificarNovamente()">
                        <i class="fas fa-redo me-2"></i>
                        Verificar Novamente
                    </a>
                </div>

                <div class="text-center mt-4">
                    <p class="text-muted">
                        <small>
                            <i class="fas fa-question-circle me-1"></i>
                            Dúvidas sobre a validação? Entre em contato: suporte@compositortop.com.br
                        </small>
                    </p>
                </div>
            </div>
        </div>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js"></script>
    <script>
        function verificarNovamente() {
            Swal.fire({
                title: 'Nova verificação',
                text: 'Deseja realizar uma nova verificação deste documento? Isso permitirá fazer upload do arquivo PDF para validar novamente os hashes.',
                icon: 'question',
                showCancelButton: true,
                confirmButtonText: 'Sim, verificar',
                cancelButtonText: 'Cancelar',
                confirmButtonColor: '#3085d6',
                cancelButtonColor: '#6c757d'
            }).then((result) => {
                if (result.isConfirmed) {
                const orderId = '{{ $payment->order_id }}';
                
                // Redirecionar para a página de validação
                if (window.location.hostname.includes('validar.compositor.top')) {
                    window.location.href = `/assinatura/${orderId}`;
                } else {
                    // Ambiente de desenvolvimento
                    window.location.href = `/validar/${orderId}`;
                }
            }
        }
    </script>
</body>
</html> 