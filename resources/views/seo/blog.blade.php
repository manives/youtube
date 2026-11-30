<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Blog compositor.top | Conhecimento para Compositores</title>
    <meta name="description" content="Acesse dicas, tutoriais e novidades sobre o mundo da composição e divulgação musical. O novo padrão para o mercado musical brasileiro.">
    <link rel="canonical" href="{{ url('/blog') }}">
    
    <!-- Fonts -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;700;800&display=swap" rel="stylesheet">
    
    <!-- Font Awesome -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    
    <!-- Bootstrap CSS -->
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    
    <style>
        :root {
            --primary: #6e68ca;
            --dark: #0f172a;
        }
        body {
            font-family: 'Outfit', sans-serif;
            color: var(--dark);
            background-color: #f8fafc;
            line-height: 1.6;
            min-height: 100vh;
            display: flex;
            flex-direction: column;
        }
        .navbar {
            padding: 20px 0;
            background: #fff;
            box-shadow: 0 2px 15px rgba(0,0,0,0.05);
        }
        .main-content {
            flex: 1;
            display: flex;
            align-items: center;
            justify-content: center;
            text-align: center;
            padding: 100px 20px;
        }
        h1 { font-weight: 800; font-size: 3rem; margin-bottom: 20px; }
        .coming-soon-badge {
            display: inline-block;
            padding: 8px 16px;
            background: rgba(110, 104, 202, 0.1);
            color: var(--primary);
            border-radius: 50px;
            font-weight: 700;
            font-size: 14px;
            margin-bottom: 20px;
        }
        footer {
            padding: 40px 0;
            background: #fff;
            border-top: 1px solid #e2e8f0;
        }
    </style>
</head>
<body>

    <nav class="navbar navbar-expand-lg sticky-top">
        <div class="container text-center">
            <a class="navbar-brand mx-auto" href="{{ url('/') }}">
                <img src="{{ asset('images/logocompositortop.png') }}" alt="compositor.top" style="height: 48px;">
            </a>
        </div>
    </nav>

    <div class="main-content">
        <div class="container">
            <span class="coming-soon-badge">Em breve</span>
            <h1>Blog do Compositor</h1>
            <p class="lead text-muted mx-auto" style="max-width: 600px;">
                Estamos construindo o novo padrão de conteúdo para compositores no Brasil. Em breve, você terá acesso a dicas, tutoriais e novidades exclusivas sobre o mercado musical.
            </p>
            <div class="mt-5">
                <a href="{{ url('/') }}" class="btn btn-primary rounded-pill px-4 py-2" style="background-color: var(--primary); border:none;">Voltar para Home</a>
            </div>
        </div>
    </div>

    <footer>
        <div class="container text-center">
            <p class="mb-0 text-muted">&copy; {{ date('Y') }} compositor.top - Da ideia ao contrato.</p>
        </div>
    </footer>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
