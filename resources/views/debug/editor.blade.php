<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Debug Layout: HTML vs mPDF</title>
    <style>
        body, html {
            margin: 0;
            padding: 0;
            height: 100%;
            font-family: Arial, sans-serif;
            background: #1e1e1e;
            color: #d4d4d4;
            overflow: hidden;
        }
        .header {
            height: 50px;
            background: #252526;
            display: flex;
            align-items: center;
            padding: 0 20px;
            border-bottom: 1px solid #3c3c3c;
            justify-content: space-between;
        }
        .header h1 {
            font-size: 16px;
            margin: 0;
        }
        .btn {
            background: #007acc;
            color: white;
            border: none;
            padding: 8px 16px;
            border-radius: 3px;
            cursor: pointer;
            font-weight: bold;
        }
        .btn:hover {
            background: #005f9e;
        }
        .container {
            display: flex;
            height: calc(100% - 50px);
        }
        .left-panel {
            width: 50%;
            display: flex;
            flex-direction: column;
            border-right: 1px solid #3c3c3c;
        }
        .editor-container {
            height: 50%;
            border-bottom: 1px solid #3c3c3c;
            display: flex;
            flex-direction: column;
        }
        .panel-title {
            background: #2d2d2d;
            padding: 5px 10px;
            font-size: 12px;
            font-weight: bold;
            color: #858585;
            border-bottom: 1px solid #3c3c3c;
        }
        textarea {
            width: 100%;
            height: 100%;
            background: #1e1e1e;
            color: #d4d4d4;
            border: none;
            padding: 10px;
            font-family: monospace;
            resize: none;
            outline: none;
            box-sizing: border-box;
        }
        .html-preview-container {
            height: 50%;
            background: white;
            display: flex;
            flex-direction: column;
        }
        .right-panel {
            width: 50%;
            background: #525659;
            display: flex;
            flex-direction: column;
        }
        iframe {
            width: 100%;
            height: 100%;
            border: none;
            background: white;
        }
        form {
            display: none;
        }
    </style>
</head>
<body>

    <div class="header">
        <h1>Debug Layout: HTML vs mPDF</h1>
        <button class="btn" onclick="renderAll()">▶ Renderizar Preview</button>
    </div>

    <div class="container">
        <!-- Esquerda: Editor e HTML -->
        <div class="left-panel">
            <div class="editor-container">
                <div class="panel-title">HTML SOURCE (Edite aqui)</div>
                <textarea id="html-editor">{{ $htmlContent }}</textarea>
            </div>
            <div class="html-preview-container">
                <div class="panel-title">VISUALIZAÇÃO HTML (Navegador)</div>
                <iframe name="html-frame" id="html-frame"></iframe>
            </div>
        </div>

        <!-- Direita: PDF -->
        <div class="right-panel">
            <div class="panel-title" style="background: #323639; color: #f1f1f1; border-color: #2b2b2b;">VISUALIZAÇÃO PDF (mPDF)</div>
            <iframe name="pdf-frame" id="pdf-frame"></iframe>
        </div>
    </div>

    <!-- Forms ocultos para enviar o POST com os tokens CSRF -->
    <form id="form-html" action="/debug/render-html" method="POST" target="html-frame">
        @csrf
        <input type="hidden" name="html_content" id="input-html-content">
    </form>

    <form id="form-pdf" action="/debug/render-pdf" method="POST" target="pdf-frame">
        @csrf
        <input type="hidden" name="html_content" id="input-pdf-content">
    </form>

    <script>
        function renderAll() {
            const html = document.getElementById('html-editor').value;
            
            // Atualiza os inputs hidden
            document.getElementById('input-html-content').value = html;
            document.getElementById('input-pdf-content').value = html;

            // Envia os forms para os iframes
            document.getElementById('form-html').submit();
            document.getElementById('form-pdf').submit();
        }

        // Renderiza automaticamente ao abrir a página
        window.onload = function() {
            renderAll();
        };
    </script>
</body>
</html>
