<!DOCTYPE html>
<html lang="pt-br">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Login - Área Restrita</title>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css">
</head>
<body class="bg-light">
    <div class="container mt-5">
        <div class="row justify-content-center">
            <div class="col-md-4">
                <div class="card">
                    <div class="card-header text-center">Área Restrita</div>
                    <div class="card-body">
                        <form id="loginForm">
                            @csrf
                            <div class="mb-3">
                                <label for="phone" class="form-label">Telefone</label>
                                <input type="text" class="form-control" id="phone" name="phone" value="{{ old('phone') }}" required autofocus>
                            </div>
                            <div class="mb-3">
                                <label for="password" class="form-label">Senha</label>
                                <input type="password" class="form-control" id="password" name="password" required>
                            </div>
                            <div id="alertContainer"></div>
                            <button type="submit" class="btn btn-primary w-100" id="submitBtn">
                                <span class="spinner-border spinner-border-sm d-none" id="spinner" role="status"></span>
                                <span id="btnText">Entrar</span>
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <script>
        document.getElementById('loginForm').addEventListener('submit', function(e) {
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
            fetch('{{ route("acesso.login") }}', {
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
                    window.location.href = data.redirect || '/admin';
                } else {
                    // Erro - mostrar mensagem
                    alertContainer.innerHTML = `
                        <div class="alert alert-danger">
                            ${data.message || 'Erro ao fazer login'}
                        </div>
                    `;
                }
            })
            .catch(error => {
                console.error('Erro:', error);
                alertContainer.innerHTML = `
                    <div class="alert alert-danger">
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