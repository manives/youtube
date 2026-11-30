<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Teste - Sistema de Notas</title>
</head>
<body>
    <h1>Sistema de Notas Públicas</h1>
    <p>Caminho: {{ $path ?? 'nenhum' }}</p>
    <p>Conteúdo: {{ $note->content ?? 'vazio' }}</p>
    
    <form method="POST" action="/api/notes/save">
        @csrf
        <input type="hidden" name="path" value="{{ $path ?? 'teste' }}">
        <textarea name="content" rows="10" cols="50">{{ $note->content ?? '' }}</textarea><br>
        <button type="submit">Salvar</button>
    </form>
</body>
</html>


