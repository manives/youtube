<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>Redefinir Senha - {{ $rifa->titulo }}</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/sweetalert2@11/dist/sweetalert2.min.css">
    <style>
        body {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }
        .reset-container {
            background: white;
            border-radius: 20px;
            box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
            max-width: 500px;
            width: 100%;
            padding: 40px;
        }
        .logo-container {
            text-align: center;
            margin-bottom: 30px;
        }
        .logo-container img {
            max-width: 200px;
            height: auto;
        }
        .btn-primary {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            border: none;
            padding: 12px 30px;
            font-weight: 600;
        }
        .btn-primary:hover {
            transform: translateY(-2px);
            box-shadow: 0 5px 15px rgba(102, 126, 234, 0.4);
        }
    </style>
</head>
<body>
    <div class="reset-container">
        <div class="logo-container">
            <img src="{{ asset('images/logocompositortop.png') }}" alt="Logo">
        </div>
        
        <h2 class="text-center mb-4">
            <i class="fas fa-key me-2"></i>Redefinir Senha
        </h2>
        
        <p class="text-center text-muted mb-4">
            Digite sua nova senha abaixo:
        </p>
        
        <form id="formResetSenha">
            <input type="hidden" name="token" value="{{ $token }}">
            <input type="hidden" name="email" value="{{ $email }}">
            
            <div class="mb-3">
                <label for="senha" class="form-label">Nova Senha <span class="text-danger">*</span></label>
                <div class="input-group">
                    <input type="password" 
                           class="form-control" 
                           id="senha" 
                           name="senha" 
                           placeholder="Digite sua nova senha" 
                           required
                           minlength="6">
                    <button type="button" 
                            class="btn btn-outline-secondary" 
                            onclick="togglePasswordVisibility('senha', 'senhaIcon')">
                        <i class="fas fa-eye" id="senhaIcon"></i>
                    </button>
                </div>
                <div class="invalid-feedback" id="senhaError"></div>
            </div>
            
            <div class="mb-4">
                <label for="senha_confirm" class="form-label">Confirmar Nova Senha <span class="text-danger">*</span></label>
                <div class="input-group">
                    <input type="password" 
                           class="form-control" 
                           id="senha_confirm" 
                           name="senha_confirm" 
                           placeholder="Confirme sua nova senha" 
                           required
                           minlength="6">
                    <button type="button" 
                            class="btn btn-outline-secondary" 
                            onclick="togglePasswordVisibility('senha_confirm', 'senhaConfirmIcon')">
                        <i class="fas fa-eye" id="senhaConfirmIcon"></i>
                    </button>
                </div>
                <div class="invalid-feedback" id="senhaConfirmError"></div>
            </div>
            
            <div class="d-grid">
                <button type="submit" class="btn btn-primary btn-lg">
                    <i class="fas fa-save me-2"></i>Redefinir Senha
                </button>
            </div>
        </form>
        
        <div class="text-center mt-4">
            <a href="{{ route('rifas.show', $rifa->slug) }}" class="text-decoration-none">
                <i class="fas fa-arrow-left me-2"></i>Voltar para a rifa
            </a>
        </div>
    </div>
    
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
    <script>
        function togglePasswordVisibility(inputId, iconId) {
            const input = document.getElementById(inputId);
            const icon = document.getElementById(iconId);
            
            if (input.type === 'password') {
                input.type = 'text';
                icon.classList.remove('fa-eye');
                icon.classList.add('fa-eye-slash');
            } else {
                input.type = 'password';
                icon.classList.remove('fa-eye-slash');
                icon.classList.add('fa-eye');
            }
        }
        
        document.getElementById('formResetSenha').addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const formData = new FormData(this);
            const data = Object.fromEntries(formData);
            
            // Limpar erros anteriores
            document.getElementById('senha').classList.remove('is-invalid');
            document.getElementById('senha_confirm').classList.remove('is-invalid');
            document.getElementById('senhaError').textContent = '';
            document.getElementById('senhaConfirmError').textContent = '';
            
            // Validação básica
            if (data.senha.length < 6) {
                document.getElementById('senha').classList.add('is-invalid');
                document.getElementById('senhaError').textContent = 'A senha deve ter no mínimo 6 caracteres.';
                return;
            }
            
            if (data.senha !== data.senha_confirm) {
                document.getElementById('senha_confirm').classList.add('is-invalid');
                document.getElementById('senhaConfirmError').textContent = 'As senhas não coincidem.';
                return;
            }
            
            // Mostrar loading
            Swal.fire({
                title: 'Processando...',
                text: 'Redefinindo sua senha',
                allowOutsideClick: false,
                showConfirmButton: false,
                willOpen: () => {
                    Swal.showLoading();
                }
            });
            
            try {
                const csrfToken = document.querySelector('meta[name="csrf-token"]');
                const response = await fetch(`/rifas/{{ $rifa->slug }}/reset-senha`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRF-TOKEN': csrfToken.getAttribute('content'),
                        'Accept': 'application/json'
                    },
                    body: JSON.stringify(data)
                });
                
                const result = await response.json();
                
                if (result.success) {
                    Swal.fire({
                        icon: 'success',
                        title: 'Senha redefinida!',
                        text: result.message,
                        confirmButtonColor: '#667eea'
                    }).then(() => {
                        window.location.href = '{{ route("rifas.show", $rifa->slug) }}';
                    });
                } else {
                    // Mostrar erros de validação
                    if (result.errors) {
                        if (result.errors.senha) {
                            document.getElementById('senha').classList.add('is-invalid');
                            document.getElementById('senhaError').textContent = result.errors.senha[0];
                        }
                        if (result.errors.senha_confirm) {
                            document.getElementById('senha_confirm').classList.add('is-invalid');
                            document.getElementById('senhaConfirmError').textContent = result.errors.senha_confirm[0];
                        }
                    }
                    
                    Swal.fire({
                        icon: 'error',
                        title: 'Erro',
                        text: result.message || 'Erro ao redefinir senha. Tente novamente.',
                        confirmButtonColor: '#dc3545'
                    });
                }
            } catch (error) {
                console.error('Erro:', error);
                Swal.fire({
                    icon: 'error',
                    title: 'Erro',
                    text: 'Erro de conexão. Tente novamente.',
                    confirmButtonColor: '#dc3545'
                });
            }
        });
    </script>
</body>
</html>

<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>Redefinir Senha - {{ $rifa->titulo }}</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/sweetalert2@11/dist/sweetalert2.min.css">
    <style>
        body {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }
        .reset-container {
            background: white;
            border-radius: 20px;
            box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
            max-width: 500px;
            width: 100%;
            padding: 40px;
        }
        .logo-container {
            text-align: center;
            margin-bottom: 30px;
        }
        .logo-container img {
            max-width: 200px;
            height: auto;
        }
        .btn-primary {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            border: none;
            padding: 12px 30px;
            font-weight: 600;
        }
        .btn-primary:hover {
            transform: translateY(-2px);
            box-shadow: 0 5px 15px rgba(102, 126, 234, 0.4);
        }
    </style>
</head>
<body>
    <div class="reset-container">
        <div class="logo-container">
            <img src="{{ asset('images/logocompositortop.png') }}" alt="Logo">
        </div>
        
        <h2 class="text-center mb-4">
            <i class="fas fa-key me-2"></i>Redefinir Senha
        </h2>
        
        <p class="text-center text-muted mb-4">
            Digite sua nova senha abaixo:
        </p>
        
        <form id="formResetSenha">
            <input type="hidden" name="token" value="{{ $token }}">
            <input type="hidden" name="email" value="{{ $email }}">
            
            <div class="mb-3">
                <label for="senha" class="form-label">Nova Senha <span class="text-danger">*</span></label>
                <div class="input-group">
                    <input type="password" 
                           class="form-control" 
                           id="senha" 
                           name="senha" 
                           placeholder="Digite sua nova senha" 
                           required
                           minlength="6">
                    <button type="button" 
                            class="btn btn-outline-secondary" 
                            onclick="togglePasswordVisibility('senha', 'senhaIcon')">
                        <i class="fas fa-eye" id="senhaIcon"></i>
                    </button>
                </div>
                <div class="invalid-feedback" id="senhaError"></div>
            </div>
            
            <div class="mb-4">
                <label for="senha_confirm" class="form-label">Confirmar Nova Senha <span class="text-danger">*</span></label>
                <div class="input-group">
                    <input type="password" 
                           class="form-control" 
                           id="senha_confirm" 
                           name="senha_confirm" 
                           placeholder="Confirme sua nova senha" 
                           required
                           minlength="6">
                    <button type="button" 
                            class="btn btn-outline-secondary" 
                            onclick="togglePasswordVisibility('senha_confirm', 'senhaConfirmIcon')">
                        <i class="fas fa-eye" id="senhaConfirmIcon"></i>
                    </button>
                </div>
                <div class="invalid-feedback" id="senhaConfirmError"></div>
            </div>
            
            <div class="d-grid">
                <button type="submit" class="btn btn-primary btn-lg">
                    <i class="fas fa-save me-2"></i>Redefinir Senha
                </button>
            </div>
        </form>
        
        <div class="text-center mt-4">
            <a href="{{ route('rifas.show', $rifa->slug) }}" class="text-decoration-none">
                <i class="fas fa-arrow-left me-2"></i>Voltar para a rifa
            </a>
        </div>
    </div>
    
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
    <script>
        function togglePasswordVisibility(inputId, iconId) {
            const input = document.getElementById(inputId);
            const icon = document.getElementById(iconId);
            
            if (input.type === 'password') {
                input.type = 'text';
                icon.classList.remove('fa-eye');
                icon.classList.add('fa-eye-slash');
            } else {
                input.type = 'password';
                icon.classList.remove('fa-eye-slash');
                icon.classList.add('fa-eye');
            }
        }
        
        document.getElementById('formResetSenha').addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const formData = new FormData(this);
            const data = Object.fromEntries(formData);
            
            // Limpar erros anteriores
            document.getElementById('senha').classList.remove('is-invalid');
            document.getElementById('senha_confirm').classList.remove('is-invalid');
            document.getElementById('senhaError').textContent = '';
            document.getElementById('senhaConfirmError').textContent = '';
            
            // Validação básica
            if (data.senha.length < 6) {
                document.getElementById('senha').classList.add('is-invalid');
                document.getElementById('senhaError').textContent = 'A senha deve ter no mínimo 6 caracteres.';
                return;
            }
            
            if (data.senha !== data.senha_confirm) {
                document.getElementById('senha_confirm').classList.add('is-invalid');
                document.getElementById('senhaConfirmError').textContent = 'As senhas não coincidem.';
                return;
            }
            
            // Mostrar loading
            Swal.fire({
                title: 'Processando...',
                text: 'Redefinindo sua senha',
                allowOutsideClick: false,
                showConfirmButton: false,
                willOpen: () => {
                    Swal.showLoading();
                }
            });
            
            try {
                const csrfToken = document.querySelector('meta[name="csrf-token"]');
                const response = await fetch(`/rifas/{{ $rifa->slug }}/reset-senha`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRF-TOKEN': csrfToken.getAttribute('content'),
                        'Accept': 'application/json'
                    },
                    body: JSON.stringify(data)
                });
                
                const result = await response.json();
                
                if (result.success) {
                    Swal.fire({
                        icon: 'success',
                        title: 'Senha redefinida!',
                        text: result.message,
                        confirmButtonColor: '#667eea'
                    }).then(() => {
                        window.location.href = '{{ route("rifas.show", $rifa->slug) }}';
                    });
                } else {
                    // Mostrar erros de validação
                    if (result.errors) {
                        if (result.errors.senha) {
                            document.getElementById('senha').classList.add('is-invalid');
                            document.getElementById('senhaError').textContent = result.errors.senha[0];
                        }
                        if (result.errors.senha_confirm) {
                            document.getElementById('senha_confirm').classList.add('is-invalid');
                            document.getElementById('senhaConfirmError').textContent = result.errors.senha_confirm[0];
                        }
                    }
                    
                    Swal.fire({
                        icon: 'error',
                        title: 'Erro',
                        text: result.message || 'Erro ao redefinir senha. Tente novamente.',
                        confirmButtonColor: '#dc3545'
                    });
                }
            } catch (error) {
                console.error('Erro:', error);
                Swal.fire({
                    icon: 'error',
                    title: 'Erro',
                    text: 'Erro de conexão. Tente novamente.',
                    confirmButtonColor: '#dc3545'
                });
            }
        });
    </script>
</body>
</html>

