<!DOCTYPE html>
<html lang="pt-br">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Área de Parceiros</title>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css">
</head>
<body class="bg-light">
    <div class="container mt-5">
        <div class="row justify-content-center">
            <div class="col-md-6">
                <div class="card">
                    <div class="card-header">Bem-vindo à Área de Parceiros</div>
                    <div class="card-body">
                        <p>Você está autenticado!</p>
                        <button type="button" class="btn btn-danger" onclick="logout()">Sair</button>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <script>
        function logout() {
            if (confirm('Tem certeza que deseja sair?')) {
                const formData = new FormData();
                formData.append('_token', '{{ csrf_token() }}');
                
                fetch('{{ route("logout.acesso") }}', {
                    method: 'POST',
                    body: formData,
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest'
                    }
                })
                .then(response => response.json())
                .then(data => {
                    if (data.success) {
                        window.location.href = data.redirect;
                    } else {
                        alert('Erro ao fazer logout: ' + data.message);
                    }
                })
                .catch(error => {
                    console.error('Erro:', error);
                    alert('Erro de conexão ao fazer logout');
                });
            }
        }
    </script>
</body>
</html> 