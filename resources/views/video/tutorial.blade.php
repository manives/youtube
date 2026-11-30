<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Tutorial - Gerador de Vídeos - Compositor.top</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  <link rel="icon" type="image/png" href="{{ asset('images/video-favicon.png') }}">
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      background: #F7F1E5;
      color: #333;
      line-height: 1.6;
    }
    .header {
      background: #fff7eb;
      border-bottom: 1px solid #e5e7eb;
      padding: 20px 0;
      position: sticky;
      top: 0;
      z-index: 1000;
      box-shadow: 0 2px 10px rgba(0,0,0,0.05);
    }
    .header-content {
      max-width: 1200px;
      margin: 0 auto;
      padding: 0 40px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .header-logo {
      height: 50px;
      width: auto;
    }
    .back-button {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 20px;
      background: #d97706;
      color: #fff;
      border: none;
      border-radius: 8px;
      text-decoration: none;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s;
    }
    .back-button:hover {
      background: #b45309;
      transform: translateY(-2px);
    }
    .container {
      max-width: 1000px;
      margin: 40px auto;
      padding: 0 40px;
    }
    .tutorial-header {
      text-align: center;
      margin-bottom: 50px;
    }
    .tutorial-header h1 {
      font-size: 36px;
      color: #1f2937;
      margin-bottom: 12px;
    }
    .tutorial-header p {
      font-size: 18px;
      color: #6b7280;
    }
    .tutorial-section {
      background: #fff;
      border-radius: 16px;
      padding: 40px;
      margin-bottom: 30px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.08);
    }
    .tutorial-section h2 {
      font-size: 24px;
      color: #d97706;
      margin-bottom: 20px;
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .tutorial-section h2 i {
      font-size: 28px;
    }
    .tutorial-section h3 {
      font-size: 20px;
      color: #374151;
      margin-top: 30px;
      margin-bottom: 15px;
    }
    .tutorial-section p {
      font-size: 16px;
      color: #4b5563;
      margin-bottom: 15px;
    }
    .tutorial-section ul, .tutorial-section ol {
      margin-left: 30px;
      margin-bottom: 20px;
    }
    .tutorial-section li {
      font-size: 16px;
      color: #4b5563;
      margin-bottom: 10px;
    }
    .tutorial-image {
      width: 100%;
      max-width: 800px;
      border-radius: 12px;
      margin: 20px 0;
      box-shadow: 0 4px 12px rgba(0,0,0,0.1);
      border: 2px solid #e5e7eb;
    }
    .tutorial-image-placeholder {
      width: 100%;
      max-width: 800px;
      height: 400px;
      background: linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%);
      border-radius: 12px;
      margin: 20px 0;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #9ca3af;
      font-size: 18px;
      border: 2px dashed #d1d5db;
    }
    .highlight-box {
      background: #fef3c7;
      border-left: 4px solid #f59e0b;
      padding: 20px;
      border-radius: 8px;
      margin: 20px 0;
    }
    .highlight-box p {
      margin: 0;
      color: #78350f;
      font-weight: 500;
    }
    .step-number {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      background: #d97706;
      color: #fff;
      border-radius: 50%;
      font-weight: 700;
      margin-right: 12px;
      font-size: 14px;
    }
    .code-block {
      background: #1f2937;
      color: #f9fafb;
      padding: 20px;
      border-radius: 8px;
      font-family: 'Courier New', monospace;
      font-size: 14px;
      margin: 15px 0;
      overflow-x: auto;
    }
    @media (max-width: 768px) {
      .container {
        padding: 0 20px;
      }
      .tutorial-section {
        padding: 24px;
      }
      .tutorial-header h1 {
        font-size: 28px;
      }
      .header-content {
        padding: 0 20px;
        flex-wrap: wrap;
      }
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="header-content">
      <img src="{{ asset('images/logo-250.png') }}" alt="Compositor.top" class="header-logo" onerror="this.src='{{ asset('images/logo.png') }}'">
      <a href="/video" class="back-button">
        <i class="fas fa-arrow-left"></i>
        <span>Voltar ao Gerador</span>
      </a>
    </div>
  </div>

  <div class="container">
    <div class="tutorial-header">
      <h1><i class="fas fa-graduation-cap"></i> Tutorial do Gerador de Vídeos</h1>
      <p>Aprenda a criar vídeos profissionais para suas redes sociais</p>
    </div>

    <div class="tutorial-section">
      <h2><i class="fas fa-music"></i> Passo 1: Importar Áudio</h2>
      <p>O primeiro passo para criar seu vídeo é importar o arquivo de áudio que será usado como trilha sonora.</p>
      <ol>
        <li>Clique no campo <strong>"Arquivo de áudio"</strong></li>
        <li>Selecione um arquivo de áudio no formato MP3, WAV ou outro formato suportado</li>
        <li>Aguarde o carregamento do áudio</li>
        <li>Após o carregamento, aparecerá um player de áudio para você ouvir e controlar a reprodução</li>
      </ol>
      <div class="tutorial-image-placeholder">
        <i class="fas fa-image" style="font-size: 48px; margin-right: 12px;"></i>
        Imagem: Campo de importação de áudio
      </div>
      <div class="highlight-box">
        <p><i class="fas fa-lightbulb"></i> <strong>Dica:</strong> Use áudios de boa qualidade para obter melhores resultados no vídeo final.</p>
      </div>
    </div>

    <div class="tutorial-section">
      <h2><i class="fas fa-cut"></i> Passo 2: Selecionar Trecho do Áudio</h2>
      <p>Após importar o áudio, você pode selecionar qual trecho será usado no vídeo.</p>
      <ol>
        <li>Use os controles de <strong>"Selecionar trecho do áudio"</strong> que aparecem após importar</li>
        <li>Arraste os marcadores para definir o início e fim do trecho desejado</li>
        <li>Ative ou desative <strong>Fade-in</strong> e <strong>Fade-out</strong> para suavizar o início e fim do áudio</li>
        <li>As durações das imagens serão ajustadas automaticamente para o trecho selecionado</li>
      </ol>
      <div class="tutorial-image-placeholder">
        <i class="fas fa-image" style="font-size: 48px; margin-right: 12px;"></i>
        Imagem: Controles de seleção de trecho de áudio
      </div>
      <div class="highlight-box">
        <p><i class="fas fa-info-circle"></i> <strong>Importante:</strong> Ao alterar o trecho do áudio, as durações das imagens na timeline serão recalculadas automaticamente.</p>
      </div>
    </div>

    <div class="tutorial-section">
      <h2><i class="fas fa-mobile-alt"></i> Passo 3: Escolher Formato para Redes Sociais</h2>
      <p>Selecione o formato do vídeo de acordo com a plataforma onde será publicado:</p>
      <ul>
        <li><strong>Instagram Stories / Reels / TikTok (9:16):</strong> Formato vertical, ideal para stories e reels</li>
        <li><strong>Instagram Feed / Facebook / Twitter (1:1):</strong> Formato quadrado</li>
        <li><strong>YouTube / Facebook / LinkedIn (16:9):</strong> Formato horizontal, ideal para vídeos tradicionais</li>
        <li><strong>Instagram Feed Retrato (4:5):</strong> Formato vertical para feed do Instagram</li>
        <li><strong>Personalizado:</strong> Defina largura e altura personalizadas</li>
      </ul>
      <div class="tutorial-image-placeholder">
        <i class="fas fa-image" style="font-size: 48px; margin-right: 12px;"></i>
        Imagem: Seletor de formato de vídeo
      </div>
    </div>

    <div class="tutorial-section">
      <h2><i class="fas fa-users"></i> Passo 4: Informar Compositores</h2>
      <p>Adicione os nomes dos compositores que serão exibidos no vídeo.</p>
      <ol>
        <li>No campo <strong>"Compositores"</strong>, digite os nomes separados por vírgula</li>
        <li>Exemplo: <code>compositor1, compositor2, compositor3</code></li>
        <li>Os compositores serão exibidos automaticamente no vídeo</li>
      </ol>
      <div class="tutorial-image-placeholder">
        <i class="fas fa-image" style="font-size: 48px; margin-right: 12px;"></i>
        Imagem: Campo de compositores
      </div>
    </div>

    <div class="tutorial-section">
      <h2><i class="fas fa-phone"></i> Passo 5: Informar Telefone</h2>
      <p>Adicione o número de telefone que aparecerá no vídeo para contato.</p>
      <ol>
        <li>Selecione o código do país clicando na bandeira</li>
        <li>Digite o número de telefone no formato apropriado</li>
        <li>O telefone será exibido junto com o texto "Chama no PV" no vídeo</li>
      </ol>
      <div class="tutorial-image-placeholder">
        <i class="fas fa-image" style="font-size: 48px; margin-right: 12px;"></i>
        Imagem: Campo de telefone com seletor de país
      </div>
    </div>

    <div class="tutorial-section">
      <h2><i class="fas fa-font"></i> Passo 6: Personalizar Textos do Vídeo</h2>
      <p>Configure os textos que aparecerão no vídeo. Cada texto pode ser ativado ou desativado individualmente:</p>
      <ul>
        <li><strong>"Esse é o seu hit!":</strong> Texto principal exibido no vídeo (pode ser editado)</li>
        <li><strong>Nome da Música:</strong> Nome da música/faixa (opcional)</li>
        <li><strong>Chama no PV:</strong> Texto de contato com telefone (pode ser editado, o telefone será adicionado automaticamente)</li>
        <li><strong>Compositores:</strong> Lista de compositores (usa os nomes informados no passo 4)</li>
      </ul>
      <div class="tutorial-image-placeholder">
        <i class="fas fa-image" style="font-size: 48px; margin-right: 12px;"></i>
        Imagem: Campos de personalização de textos com checkboxes
      </div>
      <div class="highlight-box">
        <p><i class="fas fa-info-circle"></i> <strong>Dica:</strong> Desmarque os checkboxes para ocultar textos caso já estejam na sua imagem de fundo.</p>
      </div>
    </div>

    <div class="tutorial-section">
      <h2><i class="fas fa-palette"></i> Passo 7: Configurar Fundo do Vídeo</h2>
      <p>Escolha entre usar uma cor de fundo ou imagens de fundo:</p>
      
      <h3>Opção A: Cor de Fundo</h3>
      <ol>
        <li>Selecione a opção <strong>"Cor"</strong></li>
        <li>Use o seletor de cores para escolher a cor desejada</li>
        <li>A cor será aplicada como fundo do vídeo</li>
      </ol>
      
      <h3>Opção B: Imagens de Fundo</h3>
      <ol>
        <li>Selecione a opção <strong>"Imagem"</strong></li>
        <li>Clique no campo <strong>"Imagens de fundo"</strong> e selecione uma ou mais imagens</li>
        <li>As imagens serão exibidas em um carrossel abaixo</li>
        <li>Você pode reorganizar a ordem das imagens arrastando e soltando os cards</li>
        <li>A primeira imagem será sempre exibida na prévia estática</li>
      </ol>
      <div class="tutorial-image-placeholder">
        <i class="fas fa-image" style="font-size: 48px; margin-right: 12px;"></i>
        Imagem: Seletor de tipo de fundo (Cor ou Imagem)
      </div>
    </div>

    <div class="tutorial-section">
      <h2><i class="fas fa-sliders-h"></i> Passo 8: Configurar Cada Imagem (se usar imagens de fundo)</h2>
      <p>Quando você adiciona imagens de fundo, cada imagem pode ser configurada individualmente:</p>
      <ul>
        <li><strong>Duração:</strong> Tempo que a imagem ficará visível (1s a 4s)</li>
        <li><strong>Transição:</strong> Efeito de transição entre imagens (Sem Transição, Dissolver, Slide, Zoom, etc.)</li>
        <li><strong>Posição:</strong> Onde a imagem será posicionada no vídeo (Centro, Topo Esquerda, Inferior Direita, etc.)</li>
      </ul>
      <div class="tutorial-image-placeholder">
        <i class="fas fa-image" style="font-size: 48px; margin-right: 12px;"></i>
        Imagem: Controles de configuração de imagem (duração, transição, posição)
      </div>
      <div class="highlight-box">
        <p><i class="fas fa-lightbulb"></i> <strong>Dica:</strong> Você pode ativar "Transições aleatórias" para que o sistema escolha automaticamente as transições entre as imagens.</p>
      </div>
    </div>

    <div class="tutorial-section">
      <h2><i class="fas fa-timeline"></i> Passo 9: Timeline de Duração das Imagens</h2>
      <p>Quando você adiciona imagens de fundo, uma timeline aparece mostrando visualmente como as imagens estão distribuídas ao longo do vídeo.</p>
      <ul>
        <li>Cada segmento colorido representa uma imagem</li>
        <li>Você pode arrastar as bordas dos segmentos para ajustar a duração de cada imagem</li>
        <li>A duração mínima de cada imagem é de 2 segundos</li>
        <li>Cada imagem tem uma cor única na timeline para fácil identificação</li>
        <li>A cor de cada imagem é mostrada abaixo dos controles da imagem no carrossel</li>
      </ul>
      <div class="tutorial-image-placeholder">
        <i class="fas fa-image" style="font-size: 48px; margin-right: 12px;"></i>
        Imagem: Timeline com segmentos de imagens e controles de arraste
      </div>
      <div class="highlight-box">
        <p><i class="fas fa-info-circle"></i> <strong>Importante:</strong> A timeline reflete o trecho selecionado do áudio. Ao alterar o trecho, as durações são recalculadas automaticamente.</p>
      </div>
    </div>

    <div class="tutorial-section">
      <h2><i class="fas fa-eye"></i> Passo 10: Visualizar Prévia</h2>
      <p>Use a prévia estática no painel direito para ver como seu vídeo ficará antes de gerar.</p>
      <ul>
        <li>A prévia mostra a primeira imagem (ou cor de fundo) com todos os textos aplicados</li>
        <li>Alterações na primeira imagem são refletidas imediatamente na prévia</li>
        <li>Você também pode visualizar o vídeo completo antes de baixar usando o botão de prévia</li>
      </ul>
      <div class="tutorial-image-placeholder">
        <i class="fas fa-image" style="font-size: 48px; margin-right: 12px;"></i>
        Imagem: Painel de prévia estática
      </div>
    </div>

    <div class="tutorial-section">
      <h2><i class="fas fa-video"></i> Passo 11: Gerar Vídeo</h2>
      <p>Quando estiver satisfeito com as configurações, gere o vídeo:</p>
      <ol>
        <li>Clique no botão <strong>"Gerar Vídeo"</strong></li>
        <li>Aguarde o processamento (um modal mostrará o progresso)</li>
        <li>Quando concluído, o vídeo será baixado automaticamente</li>
      </ol>
      <div class="tutorial-image-placeholder">
        <i class="fas fa-image" style="font-size: 48px; margin-right: 12px;"></i>
        Imagem: Modal de progresso da geração
      </div>
      <div class="highlight-box">
        <p><i class="fas fa-exclamation-triangle"></i> <strong>Atenção:</strong> O processo de geração pode levar alguns minutos dependendo da duração do vídeo e quantidade de imagens.</p>
      </div>
    </div>

    <div class="tutorial-section">
      <h2><i class="fas fa-question-circle"></i> Dicas e Truques</h2>
      <ul>
        <li><strong>Tour Interativo:</strong> Use o botão "Iniciar Tour" para um guia passo a passo interativo</li>
        <li><strong>Ícones de Ajuda:</strong> Clique nos ícones <i class="fas fa-question-circle" style="color: #d97706;"></i> ao lado dos campos para ver dicas específicas</li>
        <li><strong>Arrastar e Soltar:</strong> Reorganize as imagens arrastando os cards no carrossel</li>
        <li><strong>Timeline Interativa:</strong> Ajuste durações diretamente na timeline arrastando as bordas dos segmentos</li>
        <li><strong>Formato do Vídeo:</strong> Escolha entre formatos para Instagram, TikTok, YouTube ou personalizado</li>
      </ul>
    </div>

    <div class="tutorial-section">
      <h2><i class="fas fa-download"></i> Passo 12: Usar o Vídeo</h2>
      <p>Após baixar o vídeo:</p>
      <ol>
        <li>O vídeo será salvo no formato WebM</li>
        <li>Para usar no WhatsApp, você precisará converter para MP4</li>
        <li>Use o conversor online sugerido: <a href="https://convertio.co/pt/webm-mp4" target="_blank" style="color: #d97706;">convertio.co/pt/webm-mp4</a></li>
        <li>Após a conversão, o vídeo estará pronto para uso nas redes sociais</li>
      </ol>
      <div class="highlight-box">
        <p><i class="fas fa-info-circle"></i> <strong>Nota:</strong> O formato WebM é usado para garantir melhor qualidade e menor tamanho de arquivo. A conversão para MP4 é necessária apenas para compatibilidade com algumas plataformas.</p>
      </div>
    </div>

    <div class="tutorial-section" style="text-align: center; background: linear-gradient(135deg, #d97706 0%, #b45309 100%); color: #fff;">
      <h2 style="color: #fff;"><i class="fas fa-rocket"></i> Pronto para Começar!</h2>
      <p style="font-size: 18px; margin-bottom: 30px;">Agora você já sabe como usar o Gerador de Vídeos. Vamos criar seu primeiro vídeo?</p>
      <a href="/video" class="back-button" style="background: #fff; color: #d97706; font-size: 16px; padding: 12px 30px;">
        <i class="fas fa-video"></i>
        <span>Ir para o Gerador</span>
      </a>
    </div>
  </div>
</body>
</html>

