<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Validação de Assinatura Digital - compositor.top</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&family=Poppins:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    
    <style>
        :root {
            --primary: #3f51b5;
            --secondary: #546de5;
            --success: #28a745;
            --danger: #dc3545;
            --warning: #ffc107;
            --info: #17a2b8;
        }

        body {
            font-family: 'Poppins', sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 20px 0;
        }

        .validation-container {
            max-width: 800px;
            margin: 0 auto;
            background: white;
            border-radius: 20px;
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
            overflow: hidden;
        }

        .header-validation {
            background: linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%);
            color: white;
            padding: 40px 30px;
            text-align: center;
        }

        .header-validation h1 {
            font-family: 'Montserrat', sans-serif;
            font-weight: 800;
            font-size: 2.5rem;
            margin-bottom: 15px;
        }

        .header-validation p {
            font-size: 1.1rem;
            opacity: 0.9;
            margin: 0;
        }

        .content-validation {
            padding: 50px 30px;
        }

        .search-form {
            background: #f8f9fa;
            padding: 30px;
            border-radius: 15px;
            margin-bottom: 40px;
        }

        .form-control {
            border-radius: 10px;
            border: 2px solid #e9ecef;
            padding: 15px 20px;
            font-size: 1.1rem;
            transition: all 0.3s ease;
        }

        .form-control:focus {
            border-color: var(--primary);
            box-shadow: 0 0 0 3px rgba(63, 81, 181, 0.2);
        }

        .btn-primary {
            background: linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%);
            border: none;
            padding: 15px 30px;
            border-radius: 10px;
            font-weight: 600;
            font-size: 1.1rem;
            transition: all 0.3s ease;
        }

        .btn-primary:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 25px rgba(63, 81, 181, 0.3);
        }

        .info-cards {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 20px;
            margin-top: 40px;
        }

        .info-card {
            background: white;
            border: 2px solid #e9ecef;
            border-radius: 15px;
            padding: 25px;
            text-align: center;
            transition: all 0.3s ease;
        }

        .info-card:hover {
            border-color: var(--primary);
            transform: translateY(-5px);
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
        }

        .info-card i {
            font-size: 3rem;
            color: var(--primary);
            margin-bottom: 20px;
        }

        .info-card h4 {
            font-family: 'Montserrat', sans-serif;
            font-weight: 700;
            color: #333;
            margin-bottom: 15px;
        }

        .info-card p {
            color: #666;
            margin: 0;
        }

        .security-badge {
            display: inline-flex;
            align-items: center;
            background: var(--success);
            color: white;
            padding: 10px 20px;
            border-radius: 25px;
            font-weight: 600;
            margin-top: 30px;
        }

        .security-badge i {
            margin-right: 10px;
        }

        @media (max-width: 768px) {
            .header-validation {
                padding: 30px 20px;
            }

            .header-validation h1 {
                font-size: 2rem;
            }

            .content-validation {
                padding: 30px 20px;
            }

            .search-form {
                padding: 20px;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="validation-container">
            <div class="header-validation">
                <i class="fas fa-shield-alt fa-3x mb-3"></i>
                <h1>Validação de Assinatura Digital</h1>
                <p>Sistema seguro para verificar a autenticidade de contratos digitais</p>
            </div>

            <div class="content-validation">
                <div class="search-form">
                    <h3 class="mb-4 text-center">
                        <i class="fas fa-search me-2"></i>
                        Validar Documento
                    </h3>
                    <p class="text-muted text-center mb-4">
                        Digite o código do pedido para validar a assinatura digital do seu contrato
                    </p>

                    <form action="#" method="GET" id="form-buscar">
                        <div class="row">
                            <div class="col-md-8">
                                <input type="text" 
                                       class="form-control" 
                                       id="order_id" 
                                       name="order_id"
                                       placeholder="Digite o código do pedido (ex: ORDE_123456789)" 
                                       required
                                       pattern="ORDE_[0-9A-Z]+"
                                       title="O código do pedido deve estar no formato ORDE_XXXXXXXXX">
                            </div>
                            <div class="col-md-4">
                                <button type="submit" class="btn btn-primary w-100">
                                    <i class="fas fa-search me-2"></i>
                                    Validar
                                </button>
                            </div>
                        </div>
                    </form>
                </div>

                <div class="info-cards">
                    <div class="info-card">
                        <i class="fas fa-file-signature"></i>
                        <h4>Assinatura Digital</h4>
                        <p>Verificação de autenticidade através de código de validação e análise de hashes criptográficos</p>
                    </div>

                    <div class="info-card">
                        <i class="fas fa-fingerprint"></i>
                        <h4>Identificação Única</h4>
                        <p>Cada documento possui uma impressão digital única que garante sua integridade</p>
                    </div>

                    <div class="info-card">
                        <i class="fas fa-lock"></i>
                        <h4>Segurança Total</h4>
                        <p>Criptografia SHA-256, SHA-512 e MD5 para máxima proteção dos documentos</p>
                    </div>
                </div>

                <div class="text-center">
                    <div class="security-badge">
                        <i class="fas fa-shield-check"></i>
                        Sistema Certificado e Seguro
                    </div>
                </div>

                <div class="mt-5 text-center">
                    <p class="text-muted">
                        <i class="fas fa-info-circle me-2"></i>
                        Este sistema permite verificar a autenticidade de contratos de licenciamento de fonogramas.
                        <br>
                        Para validar um documento, você precisará do código do pedido e do arquivo PDF original.
                    </p>
                </div>
            </div>
        </div>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js"></script>
    <script>
        document.getElementById('form-buscar').addEventListener('submit', function(e) {
            e.preventDefault();
            
            const orderId = document.getElementById('order_id').value.trim();
            
            if (!orderId) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Código obrigatório',
                    text: 'Por favor, digite o código do pedido.',
                    confirmButtonText: 'OK'
                });
                return;
            }
            
            // Redirecionar para a página de validação
            if (window.location.hostname.includes('validar.compositor.top')) {
                window.location.href = `/assinatura/${orderId}`;
            } else {
                // Ambiente de desenvolvimento
                window.location.href = `/validar/${orderId}`;
            }
        });

        // Formatação automática do código do pedido
        document.getElementById('order_id').addEventListener('input', function(e) {
            let value = e.target.value.toUpperCase();
            
            // Remover caracteres que não sejam letras, números ou underscore
            value = value.replace(/[^A-Z0-9_]/g, '');
            
            e.target.value = value;
        });
    </script>
</body>
</html> 