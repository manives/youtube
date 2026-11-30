<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Pagamento Realizado com Sucesso</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css" rel="stylesheet">
    <style>
        body {
            background-color: #f8f9fa;
        }
        .success-container {
            max-width: 800px;
            margin: 50px auto;
            padding: 30px;
            background: #fff;
            border-radius: 15px;
            box-shadow: 0 0 20px rgba(0,0,0,0.1);
        }
        .header-icon {
            font-size: 24px;
            color: #fff;
            margin-right: 15px;
        }
        .header {
            background: #63679f;
            color: white;
            padding: 20px;
            border-radius: 10px 10px 0 0;
            margin: -30px -30px 30px -30px;
        }
        .contract-icon {
            width: 200px;
            margin: 20px 0;
        }
        .success-message {
            font-size: 32px;
            color: #333;
            margin: 30px 0;
            font-weight: bold;
        }
        .btn-custom {
            border-radius: 25px;
            padding: 12px 30px;
            font-weight: 600;
            margin: 10px;
            min-width: 250px;
        }
        .btn-share {
            background-color: #f4a261;
            border-color: #f4a261;
            color: white;
        }
        .btn-share:hover {
            background-color: #e76f51;
            border-color: #e76f51;
            color: white;
        }
        .btn-save {
            background-color: #8d94f3;
            border-color: #8d94f3;
            color: white;
        }
        .btn-save:hover {
            background-color: #63679f;
            border-color: #63679f;
            color: white;
        }
        .btn-new {
            background-color: white;
            border-color: #63679f;
            color: #63679f;
        }
        .btn-new:hover {
            background-color: #f8f9fa;
            border-color: #63679f;
            color: #63679f;
        }
        .btn-generate {
            background-color: #4CAF50;
            border-color: #4CAF50;
            color: white;
        }
        .btn-generate:hover {
            background-color: #45a049;
            border-color: #45a049;
            color: white;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="success-container">
            <div class="header">
                <h1 class="mb-0">
                    <i class="fas fa-file-contract header-icon"></i>
                    INSTRUMENTO CONTRATUAL DE LICENCIAMENTO DE FONOGRAMA
                </h1>
            </div>

            <div class="text-center">
                <img src="{{ config('app.url') . '/images/contract-success.png' }}" alt="Contrato" class="contract-icon">
                <h2 class="success-message">PAGAMENTO REALIZADO COM SUCESSO!</h2>

                <div class="d-flex justify-content-center mb-4">
                    <button class="btn btn-custom btn-share me-2">
                        <i class="fas fa-share-alt me-2"></i>
                        COMPARTILHAR INFORMAÇÕES
                    </button>
                    <button class="btn btn-custom btn-save">
                        <i class="fas fa-save me-2"></i>
                        SALVAR MEUS DADOS
                    </button>
                </div>

                <div class="d-flex justify-content-center">
                    <button class="btn btn-custom btn-new me-2">
                        <i class="fas fa-file me-2"></i>
                        NOVO CONTRATO
                    </button>
                    <button class="btn btn-custom btn-generate">
                        <i class="fas fa-file-download me-2"></i>
                        GERAR CONTRATO
                    </button>
                </div>
            </div>
        </div>
    </div>

    <script src="https://code.jquery.com/jquery-3.6.0.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js"></script>
    <script>
        $(document).ready(function() {
            // Botão Compartilhar Informações
            $('.btn-share').click(function() {
                // Implementar lógica de compartilhamento
            });

            // Botão Salvar Meus Dados
            $('.btn-save').click(function() {
                // Implementar lógica de salvamento
            });

            // Botão Novo Contrato
            $('.btn-new').click(function() {
                window.location.href = '/licenciamento/novo';
            });

            // Botão Gerar Contrato
            $('.btn-generate').click(function() {
                window.location.href = '/licenciamento/gerar-contrato?order_id=' + new URLSearchParams(window.location.search).get('order_id');
            });
        });
    </script>
</body>
</html> 