<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Manutenção de Arquivos</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #444; line-height: 1.6; background-color: #f8f9fa; margin: 0; padding: 20px; }
        .container { max-width: 600px; margin: 0 auto; background: #ffffff; padding: 40px; border-radius: 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.05); }
        .header { text-align: center; margin-bottom: 30px; }
        .content { margin-bottom: 30px; }
        .footer { font-size: 12px; color: #888; text-align: center; }
        .btn { display: inline-block; padding: 12px 24px; background-color: #007bff; color: #ffffff !important; text-decoration: none; border-radius: 6px; font-weight: bold; margin-top: 20px; }
        .highlight { color: #dc3545; font-weight: bold; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h2>Olá, {{ $user->display_name }}!</h2>
        </div>
        <div class="content">
            <p>Espero que esteja gostando de criar com a nossa plataforma!</p>
            
            <p>Notamos que seu saldo de créditos está insuficiente para a taxa semanal de manutenção de armazenamento (5 créditos).</p>
            
            <p>Para garantir que seus vídeos e contratos permaneçam salvos em sua conta, pedimos que realize uma recarga de créditos nos próximos <span class="highlight">2 dias</span>.</p>
            
            <p>Caso não haja saldo após este período, seus arquivos poderão ser removidos automaticamente para liberar espaço em nossos servidores.</p>
            
            <p align="center">
                <a href="{{ url('/painel') }}" class="btn">Recarregar Créditos</a>
            </p>
            
            <p>Se tiver qualquer dúvida, conte conosco!</p>
        </div>
        <div class="footer">
            Atenciosamente,<br>
            Equipe HitMaker & LiberaFácil
        </div>
    </div>
</body>
</html>
