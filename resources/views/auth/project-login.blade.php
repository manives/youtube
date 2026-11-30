<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $project->name }} - Login</title>
    <meta name="description" content="Acesse sua conta {{ $project->name }}">
    
    <!-- Favicon -->
    <link rel="icon" href="{{ asset('images/favicon.ico') }}" type="image/x-icon">
    <link rel="shortcut icon" href="{{ asset('images/favicon.ico') }}" type="image/x-icon">
    <link rel="icon" href="{{ asset('images/favicon.png') }}" type="image/png">

    <!-- Fonts -->
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&family=Poppins:wght@300;400;500;600;700&display=swap" rel="stylesheet">

    <!-- Bootstrap CSS -->
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">

    <!-- Font Awesome -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">

    <style>
        :root {
            --login-overlay-color: {{ $project->login_overlay_color ?? '#000000' }};
            --login-overlay-opacity: {{ $project->login_overlay_opacity ?? 0.5 }};
            --login-card-bg: {{ $project->login_card_background ?? '#ffffff' }};
            --login-card-text: {{ $project->login_card_text_color ?? '#333333' }};
            --login-button-bg: {{ $project->login_button_color ?? '#667eea' }};
            --login-button-text: {{ $project->login_button_text_color ?? '#ffffff' }};
        }

        body {
            font-family: 'Poppins', sans-serif;
            margin: 0;
            padding: 0;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            position: relative;
            overflow: hidden;
        }

        /* Background Image */
        @if($project->login_background_image)
        body::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-image: url('{{ asset('storage/' . $project->login_background_image) }}');
            background-size: cover;
            background-position: center;
            background-repeat: no-repeat;
            z-index: -2;
        }
        @endif

        /* Background Video */
        @if($project->login_background_video)
        .background-video {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            object-fit: cover;
            z-index: -2;
        }
        @endif

        /* Overlay */
        body::after {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: var(--login-overlay-color);
            opacity: var(--login-overlay-opacity);
            z-index: -1;
        }

        /* Login Container Positioning */
        .login-container {
            background: var(--login-card-bg);
            border-radius: 20px;
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
            padding: 3rem;
            width: 100%;
            max-width: 400px;
            margin: 2rem;
            color: var(--login-card-text);
            position: relative;
            z-index: 1;
        }

        /* Position Classes */
        .position-center {
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .position-left {
            display: flex;
            align-items: center;
            justify-content: flex-start;
            padding-left: 5%;
        }

        .position-right {
            display: flex;
            align-items: center;
            justify-content: flex-end;
            padding-right: 5%;
        }

        .login-header {
            text-align: center;
            margin-bottom: 2rem;
        }

        .login-header h1 {
            color: var(--login-card-text);
            font-weight: 700;
            margin-bottom: 0.5rem;
        }

        .login-header p {
            color: var(--login-card-text);
            opacity: 0.8;
            margin-bottom: 0;
        }

        .form-floating {
            margin-bottom: 1.5rem;
        }

        .form-control {
            border: 2px solid rgba(0, 0, 0, 0.1);
            border-radius: 10px;
            padding: 1rem 0.75rem;
            font-size: 1rem;
            transition: all 0.3s ease;
            background-color: rgba(255, 255, 255, 0.9);
        }

        .form-control:focus {
            border-color: var(--login-button-bg);
            box-shadow: 0 0 0 0.2rem rgba(102, 126, 234, 0.25);
            background-color: white;
        }

        .btn-login {
            background: var(--login-button-bg);
            color: var(--login-button-text);
            border: none;
            border-radius: 10px;
            padding: 0.75rem 2rem;
            font-weight: 600;
            font-size: 1rem;
            width: 100%;
            transition: all 0.3s ease;
        }

        .btn-login:hover {
            transform: translateY(-2px);
            box-shadow: 0 10px 20px rgba(0, 0, 0, 0.2);
            background: var(--login-button-bg);
            color: var(--login-button-text);
        }

        .btn-login:active {
            transform: translateY(0);
        }

        .btn-login:disabled {
            opacity: 0.7;
            transform: none;
        }

        .back-link {
            text-align: center;
            margin-top: 1.5rem;
        }

        .back-link a {
            color: var(--login-card-text);
            text-decoration: none;
            font-weight: 500;
            transition: color 0.3s ease;
            opacity: 0.8;
        }

        .back-link a:hover {
            opacity: 1;
        }

        .alert {
            border-radius: 10px;
            border: none;
            margin-bottom: 1.5rem;
        }

        .alert-danger {
            background-color: rgba(248, 215, 218, 0.9);
            color: #721c24;
        }

        .alert-success {
            background-color: rgba(209, 237, 255, 0.9);
            color: #0c5460;
        }

        .logo {
            width: 80px;
            height: 80px;
            margin: 0 auto 1rem;
            display: block;
            border-radius: 50%;
        }

        .spinner-border-sm {
            width: 1rem;
            height: 1rem;
        }

        /* Responsive */
        @media (max-width: 768px) {
            .position-left,
            .position-right {
                padding-left: 2rem;
                padding-right: 2rem;
            }
            
            .login-container {
                margin: 1rem;
                padding: 2rem;
            }
        }
    </style>
</head>
<body class="position-{{ $project->login_position ?? 'center' }}">
    @if($project->login_background_video)
    <video class="background-video" autoplay muted loop>
        <source src="{{ asset('storage/' . $project->login_background_video) }}" type="video/mp4">
        Seu navegador não suporta vídeos HTML5.
    </video>
    @endif

    <div class="login-container">
        <div class="login-header">
            @if($project->logo)
                <img src="{{ asset('storage/' . $project->logo) }}" alt="{{ $project->name }}" class="logo">
            @else
                <img src="{{ asset('images/logo.png') }}" alt="{{ $project->name }}" class="logo">
            @endif
            <h1>{{ $project->name }}</h1>
            @if($project->description)
                <p>{{ $project->description }}</p>
            @else
                <p>Digite seu telefone para acessar sua conta</p>
            @endif
        </div>

        <div id="alertContainer"></div>

        <form id="projectLoginForm">
            @csrf
            
            <div class="form-floating">
                <input type="tel" 
                       class="form-control @error('phone') is-invalid @enderror" 
                       id="phone" 
                       name="phone" 
                       placeholder="Telefone"
                       value="{{ old('phone') }}" 
                       required>
                <label for="phone">
                    <i class="fas fa-phone me-2"></i>Telefone
                </label>
                @error('phone')
                    <div class="invalid-feedback">{{ $message }}</div>
                @enderror
            </div>

            <div class="form-floating">
                <input type="password" 
                       class="form-control @error('password') is-invalid @enderror" 
                       id="password" 
                       name="password" 
                       placeholder="Senha"
                       required>
                <label for="password">
                    <i class="fas fa-lock me-2"></i>Senha
                </label>
                @error('password')
                    <div class="invalid-feedback">{{ $message }}</div>
                @enderror
            </div>

            <button type="submit" class="btn btn-primary btn-login" id="submitBtn">
                <span class="spinner-border spinner-border-sm d-none" id="spinner" role="status"></span>
                <span id="btnText">Entrar</span>
            </button>
        </form>

        <div class="back-link">
            <a href="{{ url('/') }}">
                <i class="fas fa-arrow-left me-2"></i>Voltar ao início
            </a>
        </div>
    </div>

    <!-- Bootstrap JS -->
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js"></script>
    
    <!-- Password Toggle Component -->
    <script src="{{ asset('js/password-toggle.js') }}"></script>

    <script>
        // Máscara para telefone
        document.getElementById('phone').addEventListener('input', function(e) {
            let value = e.target.value.replace(/\D/g, '');
            value = value.replace(/(\d{2})(\d)/, '($1) $2');
            value = value.replace(/(\d{4})(\d)/, '$1-$2');
            value = value.replace(/(\d{4})-(\d)(\d{4})/, '$1$2-$3');
            e.target.value = value;
        });

        // Auto-focus no campo de telefone
        document.getElementById('phone').focus();

        // Form submission
        document.getElementById('projectLoginForm').addEventListener('submit', function(e) {
            e.preventDefault();
            
            const form = this;
            const submitBtn = document.getElementById('submitBtn');
            const spinner = document.getElementById('spinner');
            const btnText = document.getElementById('btnText');
            const alertContainer = document.getElementById('alertContainer');
            
            // Limpar alertas anteriores
            alertContainer.innerHTML = '';
            
            // Desabilitar botão e mostrar spinner
            submitBtn.disabled = true;
            spinner.classList.remove('d-none');
            btnText.textContent = 'Entrando...';
            
            // Coletar dados do formulário
            const formData = new FormData(form);
            
            // Fazer requisição AJAX
            fetch('{{ route("project.login", ["project" => $project->slug]) }}', {
                method: 'POST',
                body: formData,
                headers: {
                    'X-Requested-With': 'XMLHttpRequest'
                }
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    // Sucesso - redirecionar
                    window.location.href = data.redirect || '/{{ $project->slug }}';
                } else {
                    // Erro - mostrar mensagem
                    alertContainer.innerHTML = `
                        <div class="alert alert-danger">
                            <i class="fas fa-exclamation-triangle me-2"></i>
                            ${data.message || 'Erro ao fazer login'}
                        </div>
                    `;
                }
            })
            .catch(error => {
                console.error('Erro:', error);
                alertContainer.innerHTML = `
                    <div class="alert alert-danger">
                        <i class="fas fa-exclamation-triangle me-2"></i>
                        Erro de conexão. Tente novamente.
                    </div>
                `;
            })
            .finally(() => {
                // Reabilitar botão e esconder spinner
                submitBtn.disabled = false;
                spinner.classList.add('d-none');
                btnText.textContent = 'Entrar';
            });
        });
    </script>
</body>
</html>