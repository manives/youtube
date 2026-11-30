<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Login - {{ $rifa->titulo }}</title>
    <link rel="icon" type="image/x-icon" href="{{ asset('images/favicon.ico') }}">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css" rel="stylesheet">
    <style>
        body {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .login-card {
            background: white;
            border-radius: 20px;
            padding: 3rem;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
            max-width: 500px;
            width: 100%;
        }
        .rifa-header {
            text-align: center;
            margin-bottom: 2rem;
        }
        .rifa-title {
            color: #333;
            font-size: 1.5rem;
            font-weight: bold;
            margin-bottom: 0.5rem;
        }
        .rifa-subtitle {
            color: #666;
            font-size: 0.9rem;
        }
        .btn-login {
            background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
            border: none;
            padding: 12px 30px;
            font-weight: bold;
            border-radius: 25px;
            width: 100%;
            transition: all 0.3s ease;
        }
        .btn-login:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 8px rgba(40, 167, 69, 0.3);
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
        .form-control {
            border-radius: 10px;
            border: 2px solid #e9ecef;
            padding: 12px 15px;
            transition: all 0.3s ease;
        }
        .form-control:focus {
            border-color: #28a745;
            box-shadow: 0 0 0 0.2rem rgba(40, 167, 69, 0.25);
        }
        .form-label {
            font-weight: 600;
            color: #333;
            margin-bottom: 0.5rem;
        }
        .alert {
            border-radius: 10px;
            border: none;
        }
        .info-box {
            background: #f8f9fa;
            border-radius: 10px;
            padding: 1rem;
            margin-bottom: 1.5rem;
            border-left: 4px solid #007bff;
        }
    </style>
</head>
<body>
    <div class="login-card">
        <div class="rifa-header">
            <h1 class="rifa-title">{{ $rifa->titulo }}</h1>
            <p class="rifa-subtitle">Área do Participante</p>
        </div>

        @if ($errors->any())
            <div class="alert alert-danger">
                <i class="fas fa-exclamation-triangle me-2"></i>
                <strong>Erro:</strong>
                <ul class="mb-0 mt-2">
                    @foreach ($errors->all() as $error)
                        <li>{{ $error }}</li>
                    @endforeach
                </ul>
            </div>
        @endif

        <div class="info-box">
            <i class="fas fa-info-circle me-2"></i>
            <strong>Como fazer login:</strong><br>
            Use o e-mail ou telefone que você informou na compra e a senha que foi enviada por e-mail.
        </div>

        <form method="POST" action="{{ route('rifas.process-login', $rifa->slug) }}">
            @csrf
            
            <div class="mb-3">
                <label for="email" class="form-label">
                    <i class="fas fa-envelope me-2"></i>E-mail ou Telefone
                </label>
                <input type="text" 
                       class="form-control" 
                       id="email" 
                       name="email" 
                       value="{{ old('email') }}"
                       placeholder="Digite seu e-mail ou telefone"
                       required>
            </div>

            <div class="mb-4">
                <label for="senha" class="form-label">
                    <i class="fas fa-lock me-2"></i>Senha
                </label>
                <input type="password" 
                       class="form-control" 
                       id="senha" 
                       name="senha" 
                       placeholder="Digite sua senha"
                       required>
            </div>

            <div class="d-grid mb-3">
                <button type="submit" class="btn btn-login">
                    <i class="fas fa-sign-in-alt me-2"></i>Entrar
                </button>
            </div>
        </form>

        <div class="text-center">
            <a href="{{ route('rifas.show', $rifa->slug) }}" class="btn-voltar">
                <i class="fas fa-arrow-left me-2"></i>Voltar para a Rifa
            </a>
        </div>

        <div class="text-center mt-4">
            <small class="text-muted">
                <i class="fas fa-shield-alt me-1"></i>
                Suas informações estão seguras conosco
            </small>
        </div>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
    
    <script>
        document.addEventListener('DOMContentLoaded', function() {
            const input = document.getElementById('email');
            
            // Verificar se o elemento existe
            if (!input) {
                console.log('Input de email não encontrado no DOM');
                return;
            }
            
            console.log('Máscara de telefone inicializada');
            let isPhone = false;

            // Função para verificar se é telefone
            function checkIfPhone(value) {
                // Se contém @, definitivamente é email
                if (value.includes('@')) {
                    return false;
                }
                
                const digitsOnly = value.replace(/\D/g, '');
                
                // Se começar com letras, é email sem @
                if (/[a-zA-Z]/.test(value)) {
                    return false;
                }
                
                // Se tem 2 ou mais dígitos, provavelmente é telefone
                if (digitsOnly.length >= 2) {
                    return true;
                }
                
                // Se tem pelo menos 1 dígito e não tem letras, é telefone
                if (digitsOnly.length >= 1 && !/[a-zA-Z]/.test(value)) {
                    return true;
                }
                
                return false;
            }

            // Função para aplicar máscara de telefone
            function applyPhoneMask(value) {
                let digitsOnly = value.replace(/\D/g, '');
                
                if (digitsOnly.length <= 2) {
                    return digitsOnly;
                } else if (digitsOnly.length <= 7) {
                    return '(' + digitsOnly.slice(0, 2) + ') ' + digitsOnly.slice(2);
                } else if (digitsOnly.length <= 10) {
                    return '(' + digitsOnly.slice(0, 2) + ') ' + digitsOnly.slice(2, 6) + '-' + digitsOnly.slice(6);
                } else {
                    return '(' + digitsOnly.slice(0, 2) + ') ' + digitsOnly.slice(2, 7) + '-' + digitsOnly.slice(7, 11);
                }
            }

            // Evento de input
            input.addEventListener('input', function(e) {
                const value = e.target.value;
                const wasPhone = isPhone;
                
                console.log('Valor digitado:', value);
                
                isPhone = checkIfPhone(value);
                console.log('É telefone?', isPhone);
                
                // Sempre aplicar máscara se for telefone
                if (isPhone) {
                    const masked = applyPhoneMask(value);
                    console.log('Aplicando máscara:', value, '->', masked);
                    e.target.value = masked;
                    e.target.setAttribute('maxlength', '15');
                } else {
                    e.target.removeAttribute('maxlength');
                }
            });

            // Evento de blur
            input.addEventListener('blur', function(e) {
                if (isPhone) {
                    const digitsOnly = e.target.value.replace(/\D/g, '');
                    if (digitsOnly.length >= 10) {
                        e.target.value = applyPhoneMask(digitsOnly);
                    }
                }
            });
        });
    </script>
</body>
</html>


