<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Contrato de Licenciamento Musical Online | Simples e Seguro</title>
    <meta name="description" content="Gere contratos de licenciamento musical com validade jurídica de forma simples e rápida. Ideal para compositores e artistas.">
    <link rel="canonical" href="{{ url('/contrato-de-licenciamento-musical') }}">
    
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
            --primary: #22c55e;
            --secondary: #6e68ca;
            --dark: #0f172a;
            --light: #f8fafc;
        }
        body {
            font-family: 'Outfit', sans-serif;
            color: var(--dark);
            background-color: #fff;
            line-height: 1.6;
        }
        .navbar {
            padding: 20px 0;
            background: #fff;
            box-shadow: 0 2px 15px rgba(0,0,0,0.05);
        }
        .hero-seo {
            padding: 100px 0 60px;
            background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
        }
        .section-padding {
            padding: 80px 0;
        }
        .btn-primary {
            background-color: var(--primary);
            border-color: var(--primary);
            padding: 12px 30px;
            border-radius: 50px;
            font-weight: 700;
            transition: all 0.3s ease;
        }
        .btn-primary:hover {
            background-color: #16a34a;
            border-color: #16a34a;
            transform: translateY(-2px);
            box-shadow: 0 10px 20px rgba(34, 197, 94, 0.2);
        }
        .tagline-badge {
            display: inline-flex;
            align-items: center;
            gap: 10px;
            padding: 8px 20px;
            background: rgba(34, 197, 94, 0.08);
            color: var(--primary);
            border-radius: 100px;
            font-size: 13px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 20px;
            border: 1px solid rgba(34, 197, 94, 0.15);
        }
        h1 { font-weight: 800; font-size: 3.5rem; margin-bottom: 25px; }
        h2 { font-weight: 700; margin-bottom: 30px; }
        .feature-card {
            padding: 30px;
            border-radius: 20px;
            background: #fff;
            border: 1px solid #e2e8f0;
            transition: all 0.3s ease;
            height: 100%;
        }
        .feature-card:hover { transform: translateY(-5px); box-shadow: 0 20px 40px rgba(0,0,0,0.05); }
        .feature-icon {
            width: 50px;
            height: 50px;
            background: rgba(110, 104, 202, 0.1);
            color: var(--secondary);
            border-radius: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 24px;
            margin-bottom: 20px;
        }
        footer {
            padding: 60px 0;
            background: var(--dark);
            color: rgba(255,255,255,0.7);
        }
        @media (max-width: 768px) {
            h1 { font-size: 2.5rem; }
        }
    </style>

    <!-- Structured Data -->
    <script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "name": "compositor.top",
      "url": "https://compositor.top",
      "logo": "https://compositor.top/images/logo-liberafacil.svg",
      "description": "Plataforma profissional para compositores e artistas musicais."
    }
    </script>
</head>
<body>

    <nav class="navbar navbar-expand-lg sticky-top">
        <div class="container text-center">
            <a class="navbar-brand mx-auto" href="{{ url('/') }}">
                <img src="{{ asset('images/logo-liberafacil.svg') }}" alt="LiberaFácil" style="height: 35px;">
            </a>
        </div>
    </nav>

    <header class="hero-seo">
        <div class="container container-content">
            <div class="row align-items-center">
                <div class="col-lg-7">
                    <span class="tagline-badge">
                        <i class="fas fa-shield-alt"></i> Segurança Jurídica Musical
                    </span>
                    <h1>Contrato de Licenciamento Musical</h1>
                    <p class="lead mb-4">
                        Garantir a segurança jurídica da sua obra é o passo mais importante para qualquer compositor que deseja profissionalizar sua carreira. Com o LiberaFácil, você gera contratos de licenciamento musical e cessão de direitos de forma totalmente online, com validade jurídica e reconhecimento legal.
                    </p>
                    <p class="text-muted mb-5">
                        Esqueça a burocracia dos cartórios e a insegurança de acordos verbais. Nossa ferramenta foi desenvolvida especificamente para o mercado musical brasileiro, permitindo que você formalize parcerias, autorize gravações e proteja seu patrimônio intelectual com apenas alguns cliques. Seja para um single ou um álbum completo, o LiberaFácil é a sua garantia de tranquilidade.
                    </p>
                    <div class="d-flex gap-3 flex-wrap">
                        <a href="https://liberafacil.compositor.top" class="btn btn-primary btn-lg">Gerar contrato agora</a>
                        <a href="#como-funciona" class="btn btn-outline-secondary btn-lg">Como funciona</a>
                    </div>
                </div>
                <div class="col-lg-5 d-none d-lg-block">
                    <img src="{{ asset('images/screenliberafacil.png') }}" alt="LiberaFácil Interface" class="img-fluid rounded-4 shadow-lg">
                </div>
            </div>
        </div>
    </header>

    <section id="como-funciona" class="section-padding">
        <div class="container">
            <div class="text-center mb-5">
                <h2>Como funciona o LiberaFácil</h2>
                <p class="text-muted">Formalize suas composições em 3 passos simples</p>
            </div>
            <div class="row g-4">
                <div class="col-md-4">
                    <div class="feature-card">
                        <div class="feature-icon"><i class="fas fa-file-signature"></i></div>
                        <h3>1. Preencha os dados</h3>
                        <p class="text-muted">Insira as informações do compositor, da música e de quem irá gravar ou utilizar a obra.</p>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="feature-card">
                        <div class="feature-icon"><i class="fas fa-check-double"></i></div>
                        <h3>2. Valide as identidades</h3>
                        <p class="text-muted">Nosso sistema utiliza tecnologias de validação para garantir que as partes envolvidas sejam quem dizem ser.</p>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="feature-card">
                        <div class="feature-icon"><i class="fas fa-cloud-download-alt"></i></div>
                        <h3>3. Baixe o PDF</h3>
                        <p class="text-muted">Receba seu contrato pronto, formatado e com validade jurídica pronto para uso imediato.</p>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <section class="section-padding bg-light">
        <div class="container">
            <div class="row align-items-center">
                <div class="col-lg-6 mb-4 mb-lg-0">
                    <h2>Vantagens do contrato musical online</h2>
                    <ul class="list-unstyled">
                        <li class="mb-3 d-flex align-items-start gap-3">
                            <i class="fas fa-check-circle text-success mt-1"></i>
                            <div>
                                <strong>Validade em todo o Brasil:</strong> Contratos elaborados por especialistas em direitos autorais.
                            </div>
                        </li>
                        <li class="mb-3 d-flex align-items-start gap-3">
                            <i class="fas fa-check-circle text-success mt-1"></i>
                            <div>
                                <strong>Economia Real:</strong> Elimine custos com advogados e cartórios paro licenciamentos simples.
                            </div>
                        </li>
                        <li class="mb-3 d-flex align-items-start gap-3">
                            <i class="fas fa-check-circle text-success mt-1"></i>
                            <div>
                                <strong>Velocidade:</strong> Não perca uma gravação por falta de documento. Gere na hora.
                            </div>
                        </li>
                    </ul>
                </div>
                <div class="col-lg-6">
                    <div class="p-5 bg-white rounded-4 shadow-sm">
                        <h3 class="h4 mb-4">Proteja sua música hoje</h3>
                        <p class="mb-4">Comece a usar o **contrato de licenciamento musical** que está mudando o mercado brasileiro.</p>
                        <a href="https://liberafacil.compositor.top" class="btn btn-primary w-100">Acessar Gerador Gratuitamente</a>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <footer>
        <div class="container text-center">
            <p class="mb-0">&copy; {{ date('Y') }} compositor.top - Da ideia ao contrato.</p>
        </div>
    </footer>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
