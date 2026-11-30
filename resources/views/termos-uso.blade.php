<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Termos de Uso - Compositor.top</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css" rel="stylesheet">
    <style>
        body {
            background-color: #f8f9fa;
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        }
        .header-section {
            background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
            color: white;
            padding: 60px 0;
            margin-bottom: 40px;
        }
        .content-section {
            background: white;
            border-radius: 15px;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
            padding: 40px;
            margin-bottom: 30px;
        }
        .section-title {
            color: #6366f1;
            font-weight: 600;
            margin-bottom: 20px;
            border-bottom: 2px solid #e9ecef;
            padding-bottom: 10px;
        }
        .back-button {
            background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
            border: none;
            color: white;
            padding: 12px 30px;
            border-radius: 25px;
            text-decoration: none;
            display: inline-flex;
            align-items: center;
            gap: 8px;
            transition: all 0.3s ease;
        }
        .back-button:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 15px rgba(99, 102, 241, 0.3);
            color: white;
        }
        .highlight {
            background-color: #eef2ff;
            padding: 15px;
            border-left: 4px solid #6366f1;
            border-radius: 5px;
            margin: 20px 0;
        }
        .contact-info {
            background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
            padding: 20px;
            border-radius: 10px;
            margin-top: 30px;
        }
    </style>
</head>
<body>
    <div class="header-section">
        <div class="container">
            <div class="row">
                <div class="col-12 text-center">
                    <h1><i class="fas fa-gavel me-3"></i>Termos de Uso</h1>
                    <p class="lead">Plataforma Compositor.top</p>
                    <p class="mb-0">Data de vigência: {{ date('d/m/Y') }}</p>
                </div>
            </div>
        </div>
    </div>

    <div class="container">
        <div class="row">
            <div class="col-12">
                <div class="d-flex gap-3 mb-4 flex-wrap">
                    <a href="javascript:history.back()" class="back-button">
                    <i class="fas fa-arrow-left"></i>
                    Voltar
                </a>
                    <a href="{{ url('/politica-privacidade') }}" class="back-button" style="background: linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%);">
                        <i class="fas fa-shield-alt me-2"></i>
                        Ver Política de Privacidade
                    </a>
                </div>
            </div>
        </div>

        <div id="dynamic-content">
            {!! $version->content_html ?? $version->terms_html ?? '<p>Conteúdo não disponível para esta versão.</p>' !!}
        </div>

        <div class="contact-info">
            <h3><i class="fas fa-envelope me-2"></i>Contato</h3>
            <p>Para dúvidas sobre estes Termos de Uso, entre em contato conosco:</p>
            <ul class="list-unstyled">
                <li><i class="fas fa-envelope me-2"></i>Email: contato@compositor.top</li>
                <li><i class="fas fa-map-marker-alt me-2"></i>Endereço: Salvador, Bahia - Brasil</li>
            </ul>
            <div class="mt-3 pt-3 border-top">
                <p class="mb-2"><strong>Documentos Relacionados:</strong></p>
                <a href="{{ url('/politica-privacidade') }}" class="btn btn-outline-primary btn-sm">
                    <i class="fas fa-shield-alt me-2"></i>Política de Privacidade
                </a>
            </div>
        </div>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
