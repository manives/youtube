<!doctype html>
<html lang="pt-BR">

<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="csrf-token" content="{{ csrf_token() }}">
  <title>Gerador de Vídeos - Compositor.top</title>
  <link rel="icon" type="image/png" href="{{ asset('images/video-favicon.png') }}">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css"
    integrity="sha512-iecdLmaskl7CVkqkXNQ/ZH/XLlvWZOJyj7Yy7tcenmpD1ypASozpmT/E0iPtmFIB46ZmdtAc9eNBvH0H/ZpiBw=="
    crossorigin="anonymous" referrerpolicy="no-referrer" />
  <!-- Bootstrap CSS -->
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet"
    integrity="sha384-9ndCyUaIbzAi2FUVXJi0CjmCapSmO7SnpJef0486qhLnuZ2cdeRhO02iuK6FUUVM" crossorigin="anonymous">
  <!-- Shepherd.js CSS -->
  <link rel="stylesheet" href="https://unpkg.com/shepherd.js@11.0.1/dist/css/shepherd.css">
  <!-- Shepherd.js Script -->
  <script src="https://unpkg.com/shepherd.js@11.0.1/dist/js/shepherd.min.js"></script>
  <!-- jQuery e Inputmask para máscaras de telefone -->
  <script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/jquery.inputmask/5.0.8/jquery.inputmask.min.js"></script>
  <!-- Inputmask vanilla (fallback) -->
  <script src="https://cdn.jsdelivr.net/npm/inputmask@5.0.8/dist/inputmask.min.js"></script>
  <style>
    :root {
      --bg: #ffffff;
      --card: #f8f9fa;
      --accent: #d97706;
      --accent-hover: #f59e0b;
      --muted: #6b7280;
      --text: #1f2937;
      --border: rgba(0, 0, 0, 0.1);
      --card-bg: #ffffff;
      --input-bg: #fffcf6;
      color-scheme: light
    }

    * {
      box-sizing: border-box
    }

    html,
    body {
      height: 100%;
      margin: 0;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale
    }

    body {
      background-color: #F7F1E5;
      background-image: url("{{ asset('images/videopattern.svg') }}");
      background-attachment: fixed;
      background-repeat: repeat;
      background-size: 270px;
      display: flex;
      flex-direction: column;
      padding: 0;
      color: var(--text);
      overflow-x: hidden;
      overflow-y: auto;
      min-height: 100vh
    }

    .header {
      background: #fff7eb;
      backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--border);
      padding: 20px 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      z-index: 1000
    }

    .header-content {
      width: 100%;
      max-width: 1400px;
      margin: 0 auto;
      padding: 0 40px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: nowrap
    }

    .header-logo {
      height: 50px;
      width: auto;
      filter: none;
      flex-shrink: 1;
      max-width: 200px;
      object-fit: contain
    }

    .version-badge {
      background: #22c55e;
      color: #fff;
      padding: 4px 10px;
      border-radius: 12px;
      font-size: 11px;
      display: inline-block;
      font-weight: 700;
      white-space: nowrap
    }

    .tutorial-button {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 6px 14px;
      background: #d97706;
      color: #fff;
      border: none;
      border-radius: 8px;
      text-decoration: none;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s;
      white-space: nowrap
    }

    .tutorial-button:hover {
      background: #b45309;
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(217, 119, 6, 0.3)
    }

    .header-title {
      display: none;
    }

    .app {
      flex: 1;
      width: 100%;
      max-width: 1400px;
      margin: 0 auto;
      padding: 40px;
      padding-top: 120px
    }

    h1 {
      margin: 0 0 24px;
      font-size: 28px;
      font-weight: 700;
      color: var(--text)
    }

    .grid {
      display: grid;
      grid-template-columns: 1fr 480px;
      gap: 32px;
      align-items: start
    }

    /* Em desktop, os painéis devem estar alinhados no topo */
    @media (min-width: 769px) {
      .grid>.panel:first-child {
        margin-top: 0;
      }
    }

    .panel {
      background: var(--card-bg);
      backdrop-filter: blur(10px);
      padding: 28px;
      border-radius: 16px;
      border: 1px solid var(--border);
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
      transition: transform 0.2s, box-shadow 0.2s
    }

    .panel:hover {
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12)
    }

    label {
      display: block;
      font-size: 14px;
      font-weight: 600;
      margin-bottom: 10px;
      color: var(--text);
      letter-spacing: 0.3px
    }

    hr {
      border: none;
      border-bottom: 1px dashed #ffdfa5;
      margin-top: 20px;
      margin-bottom: 20px
    }

    input[type=text],
    input[type=file],
    input[type=tel],
    input[type=number],
    select,
    textarea {
      width: 100%;
      padding: 14px 16px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: var(--input-bg);
      color: var(--text);
      font-size: 15px;
      transition: all 0.2s;
      outline: none
    }

    input:focus,
    select:focus,
    textarea:focus {
      border-color: var(--accent);
      background: #ffffff;
      box-shadow: 0 0 0 3px rgba(217, 119, 6, 0.15)
    }

    textarea {
      min-height: 80px;
      resize: vertical;
      font-family: monospace
    }

    .row {
      display: flex;
      gap: 10px
    }

    .small {
      width: 120px
    }

    button {
      background: linear-gradient(135deg, var(--accent) 0%, var(--accent-hover) 100%);
      border: none;
      padding: 14px 24px;
      border-radius: 10px;
      color: #fff;
      font-weight: 600;
      font-size: 15px;
      cursor: pointer;
      transition: all 0.3s;
      box-shadow: 0 4px 15px rgba(217, 119, 6, 0.3);
      position: relative;
      overflow: hidden
    }

    button::before {
      content: '';
      position: absolute;
      top: 0;
      left: -100%;
      width: 100%;
      height: 100%;
      background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
      transition: left 0.5s
    }

    button:hover::before {
      left: 100%
    }

    button:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(217, 119, 6, 0.4)
    }

    button:active {
      transform: translateY(0)
    }

    button:disabled {
      opacity: 0.5;
      cursor: not-allowed;
      transform: none;
      box-shadow: none
    }

    .muted {
      color: var(--muted);
      font-size: 13px
    }

    #log {
      height: 220px;
      overflow: auto;
      background: #f8f9fa;
      padding: 16px;
      border-radius: 12px;
      font-family: monospace;
      font-size: 13px;
      border: 1px solid var(--border);
      color: var(--text);
      line-height: 1.6
    }

    .preview {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
      height: 100%;
      gap: 12px;
      padding-top: 31px
    }

    /* Prévia fixa no desktop */
    @media (min-width: 769px) {
      .panel.preview {
        position: sticky;
        top: 20px;
        align-self: flex-start;
        max-height: calc(100vh - 40px);
        overflow-y: auto;
      }
    }

    .thumb {
      border: 2px solid var(--border);
      background: #054300;
      color: white;
      border: 2px solid white;
      border-radius: 16px;
      position: relative;
      overflow: hidden;
      display: flex;
      align-items: flex-end;
      max-width: 100%;
      margin: 0 auto;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1)
    }

    .thumb img.bg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      opacity: 0.95
    }

    .preview-section[data-position="1"] {
      position: relative
    }

    .preview-section[data-position="1"] #logoPreview {
      width: 50%;
      height: 100%;
      object-fit: contain;
      opacity: 0.7;
      padding-left: 20px;
      position: absolute;
      filter: drop-shadow(3px 3px 10px rgba(0, 0, 0, 0.9))
    }

    #barTextPreview {
      font-size: 10.6px;
      font-weight: 600;
      padding: 20px;
      background: rgba(0, 0, 0, 0.4);
      top: 30px;
      position: absolute;
    }

    .thumb .container-fluid {
      position: relative;
      z-index: 2;
      height: 100%
    }

    .thumb #previewGrid {
      display: flex;
      flex-direction: column;
      height: 100%
    }

    .preview-section {
      position: relative;
      flex: 0 0 12.5%;
      height: 12.5%
    }

    #barTextHit {
      display: flex;
      flex-direction: column;
      gap: 5px;
      padding: 20px;
      width: 100%;
      align-items: center;
      text-align: center
    }

    #barTextHit .question {
      font-size: 18px;
      font-weight: 700;
      line-height: 1;
      margin: 0;
      padding: 0
    }

    #barTextHit .phone-line {
      display: flex;
      font-size: 16px;
      font-weight: 700;
      gap: 8px;
      align-items: center;
      justify-content: center;
      line-height: 1;
      margin: 0;
      padding: 0
    }

    .controls {
      display: flex;
      gap: 8px;
      margin-top: 10px;
      flex-wrap: wrap
    }

    .footer {
      margin-top: 12px;
      font-size: 13px;
      color: var(--muted)
    }

    a.link {
      color: #8bd3ff
    }

    /* Estilos para o range slider duplo */
    #rangeStart::-webkit-slider-thumb,
    #rangeEnd::-webkit-slider-thumb {
      pointer-events: auto;
      -webkit-appearance: none;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: #fff;
      cursor: pointer;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
      /* Melhorar área de toque no mobile */
      touch-action: none;
      transition: background 0.2s, transform 0.2s;
    }

    #rangeStart::-moz-range-thumb,
    #rangeEnd::-moz-range-thumb {
      pointer-events: auto;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: #fff;
      cursor: pointer;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
      border: none;
      /* Melhorar área de toque no mobile */
      touch-action: none;
      transition: background 0.2s, transform 0.2s;
    }

    /* Cor da bolinha quando em movimento */
    #rangeStart.dragging::-webkit-slider-thumb,
    #rangeEnd.dragging::-webkit-slider-thumb {
      background: #d97706;
      transform: scale(1.2);
      box-shadow: 0 3px 8px rgba(217, 119, 6, 0.4);
    }

    #rangeStart.dragging::-moz-range-thumb,
    #rangeEnd.dragging::-moz-range-thumb {
      background: #d97706;
      transform: scale(1.2);
      box-shadow: 0 3px 8px rgba(217, 119, 6, 0.4);
    }

    /* Melhorar usabilidade no mobile - thumbs maiores e mais fáceis de tocar */
    @media (max-width: 768px) {

      #rangeStart::-webkit-slider-thumb,
      #rangeEnd::-webkit-slider-thumb {
        width: 32px;
        height: 32px;
        box-shadow: 0 3px 6px rgba(0, 0, 0, 0.3);
        /* Adicionar área de toque maior com padding visual */
        margin-top: -14px;
      }

      #rangeStart::-moz-range-thumb,
      #rangeEnd::-moz-range-thumb {
        width: 32px;
        height: 32px;
        box-shadow: 0 3px 6px rgba(0, 0, 0, 0.3);
      }

      /* Aumentar altura da track para facilitar o toque */
      #rangeStart::-webkit-slider-runnable-track,
      #rangeEnd::-webkit-slider-runnable-track {
        height: 10px;
      }

      #rangeStart::-moz-range-track,
      #rangeEnd::-moz-range-track {
        height: 10px;
      }

      /* Cor da bolinha quando em movimento no mobile */
      #rangeStart.dragging::-webkit-slider-thumb,
      #rangeEnd.dragging::-webkit-slider-thumb {
        width: 36px;
        height: 36px;
        margin-top: -16px;
      }

      #rangeStart.dragging::-moz-range-thumb,
      #rangeEnd.dragging::-moz-range-thumb {
        width: 36px;
        height: 36px;
      }
    }

    #rangeStart::-webkit-slider-runnable-track,
    #rangeEnd::-webkit-slider-runnable-track {
      height: 6px;
      background: transparent;
    }

    #rangeStart::-moz-range-track,
    #rangeEnd::-moz-range-track {
      height: 6px;
      background: transparent;
    }

    /* Estilos para dropdown de países */
    #countryDropdown-telefone {
      background: #ffffff !important;
      border: 1px solid var(--border) !important;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15) !important;
    }

    #countryDropdown-telefone div[data-iso2]:hover {
      background: rgba(217, 119, 6, 0.1) !important;
    }

    #countrySearch-telefone {
      background: #ffffff !important;
      color: var(--text) !important;
    }

    #countrySearch-telefone::placeholder {
      color: var(--muted);
    }

    /* Estilos para botões de posicionamento */
    .pos-btn {
      padding: 8px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 4px;
      cursor: pointer;
      color: #d97807;
      font-size: 12px;
      transition: all 0.2s
    }

    .pos-btn.active {
      background: var(--accent);
      border: 1px solid var(--accent);
      color: #fff
    }

    .pos-btn:hover {
      background: rgba(255, 255, 255, 0.1)
    }

    /* Melhorias visuais gerais */
    .muted {
      color: var(--muted);
      font-size: 13px
    }

    #log {
      height: 40px;
      overflow: auto;
      background: rgba(0, 0, 0, 0.3);
      padding: 16px;
      border-radius: 12px;
      font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
      font-size: 13px;
      border: 1px solid var(--border);
      line-height: 1.6
    }

    .preview {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
      height: 100%;
      gap: 16px;
      padding: 20px;
      padding-top: 31px
    }

    .thumb {
      border: 2px solid var(--border);
      background: #054300;
      color: white;
      border: 2px solid white;
      border-radius: 16px;
      position: relative;
      overflow: hidden;
      display: flex;
      align-items: flex-end;
      max-width: 100%;
      margin: 0 auto;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1)
    }

    .thumb img.bg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      opacity: 0.95
    }

    .thumb .logo {
      position: absolute;
      left: 10px;
      top: 10px;
      width: 120px;
      height: auto;
      filter: drop-shadow(0 2px 8px rgba(0, 0, 0, 0.5))
    }

    .bar {
      position: absolute;
      left: 0;
      right: 0;
      width: 100%;
      background: #00000038;
      display: flex;
      align-items: center;
      padding: 12px 18px;
      gap: 12px;
      z-index: 10
    }

    .bar-hit {
      bottom: 160px;
      height: 60px
    }

    .bar-composers {
      bottom: 0;
      height: 120px
    }

    .bar .text {
      font-size: 14px;
      font-weight: 600;
      padding: 20px;
      width: 100%
    }

    .bar .hit-text {
      font-size: 14px;
      font-weight: 600;
      padding: 20px;
      text-align: left;
      width: 100%
    }

    .controls {
      display: flex;
      gap: 12px;
      margin-top: 16px;
      flex-wrap: wrap
    }

    .footer {
      margin-top: 16px;
      font-size: 13px;
      color: var(--muted);
      line-height: 1.6
    }

    a.link {
      color: var(--accent);
      text-decoration: none;
      transition: color 0.2s;
      font-weight: 500
    }

    a.link:hover {
      color: var(--accent-hover)
    }

    /* Responsividade */
    @media (max-width: 1200px) {
      .grid {
        grid-template-columns: 1fr;
        gap: 24px
      }

      .app {
        padding: 24px
      }
    }

    @media (max-width: 768px) {
      .header {
        padding: 16px 0
      }

      .header-content {
        padding: 0 20px
      }

      .header-title {
        font-size: 20px
      }

      .app {
        padding: 16px
      }

      .panel {
        padding: 20px
      }

      /* Ajuste de margem top no primeiro panel para mobile */
      .grid>.panel:first-child {
        margin-top: 100px;
      }
    }

    /* Ajustes específicos para telas muito pequenas (até 375px) */
    @media (max-width: 375px) {
      .header {
        padding: 10px 0;
      }

      .header-content {
        padding: 0 12px;
        gap: 8px;
      }

      .header-logo {
        height: 32px;
        max-width: 120px;
        object-fit: contain;
      }

      #videoCountHeader {
        gap: 6px !important;
        flex-shrink: 0;
      }

      #videoCountIcon {
        width: 20px !important;
        height: 20px !important;
      }

      #videoCountHeader>div {
        gap: 4px !important;
      }

      #videoCountHeader span:first-child {
        font-size: 8px !important;
        line-height: 1 !important;
      }

      #totalVideoCount {
        font-size: 16px !important;
        line-height: 1 !important;
      }

      .app {
        padding: 12px;
        padding-top: 90px;
      }

      .panel {
        padding: 16px;
      }

      .grid>.panel:first-child {
        margin-top: 80px;
      }

      h3 {
        font-size: 16px !important;
      }

      label {
        font-size: 12px !important;
      }

      input,
      select,
      textarea {
        font-size: 14px !important;
      }
    }

    /* Carrossel de imagens - tamanhos fixos por resolução */
    .images-carousel-container {
      position: relative;
      box-sizing: border-box;
      width: 300px;
      /* Mobile pequeno */
    }

    @media (min-width: 480px) {
      .images-carousel-container {
        width: 420px;
      }
    }

    @media (min-width: 640px) {
      .images-carousel-container {
        width: 560px;
      }
    }

    @media (min-width: 768px) {
      .images-carousel-container {
        width: 480px;
      }
    }

    @media (min-width: 1024px) {
      .images-carousel-container {
        width: 540px;
      }
    }

    @media (min-width: 1280px) {
      .images-carousel-container {
        width: 600px;
      }
    }

    @media (min-width: 1536px) {
      .images-carousel-container {
        width: 700px;
      }
    }

    .images-carousel {
      display: flex;
      overflow-x: scroll;
      overflow-y: hidden;
      scroll-behavior: smooth;
      gap: 8px;
      padding: 8px 0;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: thin;
      scrollbar-color: var(--accent) #e5e5e5;
      scroll-snap-type: x mandatory;
    }

    .images-carousel::-webkit-scrollbar {
      height: 6px;
    }

    /* Timeline de duração das imagens */
    #imagesTimelineContainer {
      margin-top: 20px;
    }

    #imagesTimeline {
      position: relative;
      width: 100%;
      height: 80px;
      background: #fff;
      border-radius: 8px;
      overflow: visible;
      border: 2px solid var(--border);
      cursor: pointer;
      touch-action: none;
      /* Prevenir scroll durante redimensionamento no mobile */
    }

    /* No mobile, aumentar área de toque dos handles de redimensionamento */
    @media (max-width: 768px) {
      .timeline-segment-resize {
        width: 16px !important;
        /* Área maior para toque no mobile */
        cursor: ew-resize;
        background: rgba(217, 119, 6, 0.4);
      }

      .timeline-segment-resize:hover,
      .timeline-segment-resize:active {
        background: rgba(217, 119, 6, 0.7);
      }

      /* Quando há muitas imagens no mobile, usar layout mais compacto */
      #imagesTimelineContainer {
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: thin;
      }

      #imagesTimeline {
        min-width: 100%;
        height: 70px;
        /* Ligeiramente menor no mobile */
      }

      .timeline-segment-content {
        font-size: 12px;
      }

      .timeline-segment-number {
        font-size: 14px !important;
      }

      .timeline-segment-duration {
        font-size: 9px !important;
      }
    }

    .timeline-segment {
      position: absolute;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      border-right: 2px solid rgba(0, 0, 0, 0.1);
      cursor: move;
      transition: background-color 0.2s;
    }

    .timeline-segment:hover {
      opacity: 0.9;
    }

    .timeline-segment-resize {
      position: absolute;
      top: 0;
      bottom: 0;
      width: 8px;
      cursor: ew-resize;
      background: rgba(217, 119, 6, 0.3);
      z-index: 10;
      transition: background-color 0.2s;
    }

    .timeline-segment-resize:hover {
      background: rgba(217, 119, 6, 0.6);
    }

    .timeline-segment-resize-left {
      left: 0;
    }

    .timeline-segment-resize-right {
      right: 0;
    }

    .timeline-segment-content {
      position: relative;
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 4px;
      pointer-events: none;
    }

    .timeline-segment-number {
      font-size: 18px;
      font-weight: 700;
      color: #fff;
      text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.5);
      margin-bottom: 2px;
    }

    .timeline-segment-duration {
      font-size: 11px;
      font-weight: 600;
      color: #fff;
      text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.5);
    }

    .timeline-marker {
      position: absolute;
      top: -20px;
      width: 1px;
      height: 20px;
      background: var(--accent);
      z-index: 5;
    }

    .timeline-marker-label {
      position: absolute;
      top: -35px;
      left: 50%;
      transform: translateX(-50%);
      font-size: 10px;
      color: var(--muted);
      white-space: nowrap;
      font-weight: 600;
    }

    #timelineMarkers {
      display: flex;
      justify-content: space-between;
      margin-top: 8px;
      font-size: 10px;
      color: var(--muted);
      padding: 0 4px;
    }

    .timeline-marker-point {
      position: relative;
      flex: 1;
      text-align: center;
    }

    .timeline-marker-point::before {
      content: '';
      position: absolute;
      top: -8px;
      left: 50%;
      transform: translateX(-50%);
      width: 2px;
      height: 8px;
      background: var(--border);
    }

    .images-carousel::-webkit-scrollbar-track {
      background: #e5e5e5;
      border-radius: 3px;
    }

    .images-carousel::-webkit-scrollbar-thumb {
      background: var(--accent);
      border-radius: 3px;
    }

    .image-card-wrapper {
      display: flex;
      align-items: center;
      gap: 4px;
      flex: 0 0 auto;
      scroll-snap-align: start;
      cursor: grab;
      transition: transform 0.2s, opacity 0.2s;
    }

    .image-card-wrapper:active {
      cursor: grabbing;
    }

    .image-card-wrapper.dragging {
      opacity: 0.5;
      transform: scale(0.95);
    }

    .image-card-wrapper.drag-over {
      border: 2px dashed #d97706;
      border-radius: 10px;
      background: rgba(217, 119, 6, 0.1);
    }

    .image-card {
      position: relative;
      background: #efefef;
      border-radius: 10px;
      padding: 8px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      width: 120px;
      flex: 0 0 120px;
    }

    .image-card-number {
      position: absolute;
      top: 6px;
      left: 6px;
      background: rgb(239, 239, 239);
      color: #504545;
      font-size: 10px;
      font-weight: 600;
      padding: 2px 6px;
      border-radius: 8px;
      z-index: 1;
    }

    .image-card-thumb {
      width: 100%;
      aspect-ratio: 1;
      object-fit: cover;
      border-radius: 18px;
      background: #ffffff;
      padding: 8px;
    }

    .image-card-remove {
      position: absolute;
      top: 0;
      right: 0;
      width: 29px;
      height: 29px;
      min-width: 29px;
      max-width: 29px;
      padding: 0;
      border: none;
      background: #efefef;
      color: #8b2020;
      border-radius: 0 10px 0 18px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 13px;
      font-weight: bold;
      transition: all 0.2s;
      line-height: 1;
      z-index: 2;
      box-shadow: none;
    }

    .image-card-remove:hover {
      background: #8b2020;
      color: #fff;
      transform: none;
      box-shadow: none;
    }

    .image-card-controls {
      background: #fff;
      border-radius: 6px;
      padding: 11px 8px 0px 8px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .image-card-controls select {
      width: 100%;
      padding: 2px 6px;
      font-size: 12px;
      border: 2px solid;
      border-radius: 6px;
      background: #fff;
      cursor: pointer;
      font-weight: 500;
      transition: all 0.2s;
    }

    .image-card-controls select:hover {
      transform: translateY(-1px);
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    }

    .image-card-controls select:focus {
      outline: none;
      box-shadow: 0 0 0 3px rgba(0, 0, 0, 0.1);
    }

    .image-timeline-color-indicator {
      height: 9px;
      width: 50%;
      margin: 0px auto;
      margin-top: 5px;
      transition: background-color 0.3s;
    }

    .image-card-last {
      font-size: 9px;
      color: #666;
      text-align: center;
      padding: 6px;
      background: #fff;
      border-radius: 6px;
    }

    .image-arrow {
      color: #ccc;
      font-size: 12px;
      flex: 0 0 auto;
      display: flex;
      align-items: center;
      padding: 0 2px;
    }

    /* Controles do carrossel */
    .carousel-controls {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 16px;
      margin-top: 12px;
      padding: 8px 0;
    }

    .carousel-btn {
      width: 48px;
      height: 48px;
      min-width: 48px;
      max-width: 48px;
      padding: 0;
      border: none;
      background: var(--accent);
      color: #fff;
      border-radius: 12px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      transition: all 0.2s;
      box-shadow: 0 2px 8px rgba(217, 119, 6, 0.3);
      position: relative;
      overflow: visible;
    }

    .carousel-btn::before {
      display: none;
    }

    .carousel-btn i {
      pointer-events: none;
    }

    .carousel-btn:hover {
      background: var(--accent-hover);
      transform: scale(1.05);
      box-shadow: 0 4px 12px rgba(217, 119, 6, 0.4);
    }

    .carousel-btn:disabled {
      background: #e5e5e5;
      color: #999;
      cursor: not-allowed;
      transform: none;
      box-shadow: none;
    }

    .carousel-dots {
      display: flex;
      gap: 6px;
      align-items: center;
      max-width: 200px;
      overflow: hidden;
    }

    .carousel-dots.hidden {
      display: none;
    }

    .carousel-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #d1d1d1;
      cursor: pointer;
      transition: all 0.2s;
      flex-shrink: 0;
    }

    .carousel-dot:hover {
      background: #aaa;
    }

    .carousel-dot.active {
      background: var(--accent);
      width: 24px;
      border-radius: 4px;
    }

    .carousel-counter {
      font-size: 16px;
      color: var(--text);
      font-weight: 600;
      min-width: 60px;
      text-align: center;
    }

    /* Swipe hint para mobile */
    .swipe-hint {
      display: none;
      text-align: center;
      font-size: 11px;
      color: var(--muted);
      margin-top: 4px;
    }

    @media (max-width: 768px) {
      .swipe-hint {
        display: block;
      }

      .carousel-btn {
        width: 40px;
        height: 40px;
        font-size: 14px;
        border-radius: 10px;
      }

      .carousel-dot {
        width: 6px;
        height: 6px;
      }

      .carousel-dot.active {
        width: 18px;
      }

      .carousel-counter {
        font-size: 14px;
        min-width: 50px;
      }
    }

    /* Modal de Progresso */
    .progress-modal-overlay {
      display: none;
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.6);
      backdrop-filter: blur(4px);
      z-index: 9999;
      justify-content: center;
      align-items: center;
    }

    .progress-modal-overlay.active {
      display: flex;
    }

    /* Bloquear scroll no mobile quando modal estiver ativo */
    body.modal-open {
      overflow: hidden;
      position: fixed;
      width: 100%;
      height: 100%;
    }

    .progress-modal {
      background: #fff;
      border-radius: 20px;
      padding: 40px 50px;
      min-width: 400px;
      max-width: 500px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
      text-align: center;
      animation: modalSlideIn 0.3s ease-out;
    }

    @keyframes modalSlideIn {
      from {
        opacity: 0;
        transform: translateY(-20px) scale(0.95);
      }

      to {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }

    .progress-modal-title {
      font-size: 22px;
      font-weight: 700;
      color: var(--text);
      margin-bottom: 8px;
    }

    .progress-modal-subtitle {
      font-size: 14px;
      color: var(--muted);
      margin-bottom: 24px;
    }

    .progress-modal-percent {
      font-size: 48px;
      font-weight: 700;
      color: var(--accent);
      margin-bottom: 8px;
    }

    .progress-modal-time {
      font-size: 14px;
      color: var(--muted);
      margin-bottom: 20px;
    }

    .progress-modal-bar-container {
      background: #e5e5e5;
      border-radius: 10px;
      height: 12px;
      overflow: hidden;
      margin-bottom: 20px;
    }

    .progress-modal-bar {
      height: 100%;
      background: linear-gradient(90deg, var(--accent), var(--accent-hover));
      border-radius: 10px;
      transition: width 0.3s ease;
      width: 0%;
    }

    .progress-modal-status {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      padding: 12px 16px;
      background: #f8f5f0;
      border-radius: 10px;
      font-size: 13px;
      color: var(--text);
    }

    .progress-modal-status i {
      color: var(--accent);
    }

    .progress-modal-cancel {
      margin-top: 20px;
      background: #f0f0f0;
      color: #666;
      padding: 10px 24px;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      font-size: 14px;
      transition: all 0.2s;
    }

    .progress-modal-cancel:hover {
      background: #e0e0e0;
      color: #333;
      transform: none;
      box-shadow: none;
    }

    @media (max-width: 768px) {
      .progress-modal {
        min-width: 90%;
        padding: 30px 24px;
        margin: 20px;
      }

      .progress-modal-percent {
        font-size: 36px;
      }
    }

    /* Modal de Prévia do Vídeo */
    .video-preview-modal-overlay {
      display: none;
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.7);
      backdrop-filter: blur(6px);
      z-index: 9999;
      justify-content: center;
      align-items: center;
    }

    .video-preview-modal-overlay.active {
      display: flex;
    }

    /* Bloquear scroll no mobile quando modal de preview estiver ativo */
    body.video-preview-open {
      overflow: hidden;
      position: fixed;
      width: 100%;
      height: 100%;
    }

    .video-preview-modal {
      background: #fff;
      border-radius: 20px;
      padding: 30px;
      max-width: 90vw;
      max-height: 90vh;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.4);
      text-align: center;
      animation: modalSlideIn 0.3s ease-out;
      display: flex;
      flex-direction: column;
      gap: 20px;
      width: fit-content;
      min-width: min(90vw, 400px);
      margin: auto;
      /* Centralizar modal */
      align-items: center;
      /* Centralizar conteúdo */
    }

    .video-preview-modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .video-preview-modal-title {
      font-size: 22px;
      font-weight: 700;
      color: var(--text);
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .video-preview-modal-title i {
      color: var(--accent);
    }

    .video-preview-modal-close {
      width: 36px;
      height: 36px;
      min-width: 36px;
      max-width: 36px;
      padding: 0;
      border: none;
      background: #f0f0f0;
      color: #666;
      border-radius: 50%;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 16px;
      transition: all 0.2s;
      box-shadow: none;
    }

    .video-preview-modal-close::before {
      display: none;
    }

    .video-preview-modal-close:hover {
      background: #e0e0e0;
      color: #333;
      transform: none;
      box-shadow: none;
    }

    #videoPreviewContainer {
      width: 100%;
      max-width: 100%;
      background: #000;
      border-radius: 20px;
      /* Bordas mais arredondadas para visual moderno */
      overflow: visible;
      /* Permitir que botões fiquem visíveis fora do container */
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      flex-shrink: 0;
      margin: 0 auto;
      /* Centralizar container */
    }

    .video-preview-modal-video {
      width: 100%;
      height: auto;
      display: block;
      background: #000;
      margin: 0 auto;
      /* Centralizar vídeo */
      border-radius: 20px;
      /* Bordas arredondadas no vídeo */
      overflow: hidden;
      /* Garantir que o vídeo respeite o border-radius */
    }

    .video-preview-modal-info {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      padding: 12px 16px;
      background: #f8f5f0;
      border-radius: 10px;
      font-size: 14px;
      color: var(--text);
    }

    .video-preview-modal-info i {
      color: var(--accent);
    }

    .video-preview-modal-actions {
      display: flex;
      gap: 12px;
      justify-content: center;
      flex-wrap: wrap;
      width: 100%;
      flex-shrink: 0;
      z-index: 10;
      position: relative;
    }

    .video-preview-modal-btn {
      padding: 14px 28px;
      border: none;
      border-radius: 10px;
      cursor: pointer;
      font-size: 15px;
      font-weight: 600;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-width: 160px;
      transition: all 0.3s ease;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
    }

    .video-preview-modal-btn:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
    }

    .video-preview-modal-btn:active {
      transform: translateY(0);
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
    }

    .video-preview-modal-btn.primary {
      background: linear-gradient(135deg, var(--accent) 0%, var(--accent-hover) 100%);
      color: #fff;
      box-shadow: 0 4px 15px rgba(217, 119, 6, 0.3);
    }

    .video-preview-modal-btn.primary:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(217, 119, 6, 0.4);
    }

    .video-preview-modal-btn.secondary {
      background: #f0f0f0;
      color: #666;
      box-shadow: none;
    }

    .video-preview-modal-btn.secondary:hover {
      background: #e0e0e0;
      color: #333;
      transform: none;
      box-shadow: none;
    }

    @media (max-width: 768px) {
      .video-preview-modal {
        padding: 20px;
        margin: 10px auto;
        /* Centralizar no mobile também */
        min-width: auto;
        width: 95vw;
        max-width: 95vw;
        position: relative;
      }

      .video-preview-modal-title {
        font-size: 18px;
      }

      /* Reposicionar botões para canto superior direito do vídeo, sobrepondo */
      .video-preview-modal-actions {
        position: absolute;
        right: 8px;
        top: 8px;
        flex-direction: column;
        gap: 8px;
        z-index: 20;
        width: auto;
        flex-shrink: 0;
        pointer-events: auto;
      }

      .video-preview-modal-btn {
        width: 40px;
        height: 40px;
        min-width: 40px;
        padding: 0;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 3px 10px rgba(0, 0, 0, 0.4);
        pointer-events: auto;
        margin: 0;
        border: none;
      }

      /* Esconder texto dos botões no mobile, mostrar apenas ícones */
      .video-preview-modal-btn {
        font-size: 0;
        /* Esconder texto */
      }

      .video-preview-modal-btn i {
        font-size: 16px;
        margin: 0;
        padding: 0;
        line-height: 1;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      /* Manter cores originais */
      .video-preview-modal-btn.primary {
        background: linear-gradient(135deg, var(--accent) 0%, var(--accent-hover) 100%);
        color: #fff;
      }

      .video-preview-modal-btn.secondary {
        background: #22c55e;
        color: #fff;
      }

      /* Container do vídeo com position relative para botões absolutos */
      #videoPreviewContainer {
        position: relative;
        overflow: visible;
        /* Permitir que botões fiquem visíveis */
      }

      /* Garantir que o modal tenha position relative para os botões absolutos funcionarem */
      .video-preview-modal {
        position: relative;
      }

      /* No mobile, os botões dentro do container do vídeo */
      @media (max-width: 768px) {

        /* Esconder botões da área de ações desktop no mobile */
        .video-preview-modal-actions-desktop {
          display: none !important;
        }

        /* Esconder box informativo desktop no mobile */
        .converter-info-desktop {
          display: none !important;
        }

        /* Mostrar box informativo mobile */
        .converter-info-mobile {
          display: block !important;
        }

        /* Mostrar botões dentro do container do vídeo */
        #videoPreviewContainer>.video-preview-modal-actions {
          display: flex !important;
        }

        /* Ajustar border-radius do vídeo no mobile */
        #videoPreviewContainer {
          border-radius: 16px;
        }

        .video-preview-modal-video {
          border-radius: 16px;
        }
      }

      /* No desktop, mostrar botões na área de ações normal */
      @media (min-width: 769px) {
        #videoPreviewContainer>.video-preview-modal-actions {
          display: none !important;
        }

        .video-preview-modal-actions-desktop {
          display: flex !important;
        }

        /* Esconder box informativo mobile no desktop */
        .converter-info-mobile {
          display: none !important;
        }

        /* Mostrar box informativo desktop */
        .converter-info-desktop {
          display: flex !important;
        }
      }

      /* Tag de versão na parte inferior com margem de 10px */
      .version-badge {
        position: fixed !important;
        bottom: 10px !important;
        right: 10px !important;
        z-index: 9999 !important;
        margin: 0 !important;
      }

      /* Ocultar versão desktop e mostrar versão mobile */
      .range-desktop {
        display: none !important;
      }

      .range-mobile {
        display: block !important;
      }

      .timeline-desktop {
        display: none !important;
      }

      .timeline-mobile {
        display: block !important;
      }

      /* Centralizar primeira mensagem do tour no mobile */
      .shepherd-welcome-step {
        position: fixed !important;
        top: 50% !important;
        left: 50% !important;
        transform: translate(-50%, -50%) !important;
        max-width: 90vw !important;
        width: 90vw !important;
        margin: 0 !important;
        z-index: 10000 !important;
      }

      .shepherd-welcome-step .shepherd-element {
        position: fixed !important;
        top: 50% !important;
        left: 50% !important;
        transform: translate(-50%, -50%) !important;
        margin: 0 !important;
        width: 90vw !important;
        max-width: 90vw !important;
      }

      .shepherd-welcome-step .shepherd-content {
        width: 100% !important;
        max-width: 100% !important;
      }
    }

    /* Animação para badge de contagem */
    @keyframes pulse {

      0%,
      100% {
        transform: scale(1);
        box-shadow: 0 2px 8px rgba(217, 119, 6, 0.3);
      }

      50% {
        transform: scale(1.05);
        box-shadow: 0 4px 12px rgba(217, 119, 6, 0.5);
      }
    }

    @keyframes bounce {

      0%,
      100% {
        transform: translateY(0);
      }

      50% {
        transform: translateY(-5px);
      }
    }

    #videoCountBadge.celebrate {
      animation: bounce 0.6s ease-in-out;
    }

    /* Estilos personalizados para o tour */
    .shepherd-theme-custom {
      border-radius: 12px !important;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2) !important;
      overflow: hidden !important;
    }

    .shepherd-theme-custom .shepherd-content {
      padding: 20px;
      border-radius: 12px !important;
      overflow: hidden !important;
    }

    /* Garantir cantos arredondados em todos os elementos do tour */
    .shepherd-element {
      border-radius: 12px !important;
      overflow: hidden !important;
    }

    .shepherd-element .shepherd-content {
      border-radius: 12px !important;
    }

    .shepherd-theme-custom .shepherd-header {
      padding: 0 !important;
      background: transparent !important;
      border: none !important;
    }

    .shepherd-theme-custom .shepherd-title {
      background: transparent !important;
      padding: 0 !important;
      margin: 0 0 15px 0 !important;
    }

    /* Estilos específicos para a tela de boas-vindas */
    .shepherd-welcome-step {
      max-width: 500px !important;
      margin: 0 auto !important;
      border-radius: 12px !important;
      position: fixed !important;
      top: 50% !important;
      left: 50% !important;
      transform: translate(-50%, -50%) !important;
      z-index: 10000 !important;
    }

    .shepherd-welcome-step .shepherd-element {
      position: fixed !important;
      top: 50% !important;
      left: 50% !important;
      right: auto !important;
      bottom: auto !important;
      transform: translate(-50%, -50%) !important;
      margin: 0 !important;
      max-width: 500px !important;
      width: auto !important;
      inset: auto !important;
    }

    /* Prevenir que o Shepherd.js/Popper.js reposicione o elemento - todas as variações */
    .shepherd-welcome-step .shepherd-element[data-popper-placement],
    .shepherd-welcome-step .shepherd-element[style*="position"],
    .shepherd-welcome-step .shepherd-element[style*="top"],
    .shepherd-welcome-step .shepherd-element[style*="left"],
    .shepherd-welcome-step .shepherd-element[style*="right"],
    .shepherd-welcome-step .shepherd-element[style*="bottom"],
    .shepherd-welcome-step .shepherd-element[style*="transform"],
    .shepherd-welcome-step .shepherd-element[style*="inset"] {
      position: fixed !important;
      top: 50% !important;
      left: 50% !important;
      right: auto !important;
      bottom: auto !important;
      transform: translate(-50%, -50%) !important;
      margin: 0 !important;
      max-width: 500px !important;
      width: auto !important;
      inset: auto !important;
    }

    /* Esconder botão de iniciar tour em todas as versões mobile */
    @media (max-width: 1200px) {
      #startTourBtn {
        display: none !important;
      }
    }

    @media (max-width: 768px) {
      .shepherd-welcome-step {
        max-width: 90vw !important;
        width: 90vw !important;
        position: fixed !important;
        top: 50% !important;
        left: 50% !important;
        transform: translate(-50%, -50%) !important;
      }

      .shepherd-welcome-step .shepherd-element {
        position: fixed !important;
        top: 50% !important;
        left: 50% !important;
        right: auto !important;
        bottom: auto !important;
        transform: translate(-50%, -50%) !important;
        width: 90vw !important;
        max-width: 90vw !important;
        margin: 0 !important;
        inset: auto !important;
      }

      /* Prevenir que o Shepherd.js/Popper.js reposicione o elemento no mobile - todas as variações */
      .shepherd-welcome-step .shepherd-element[data-popper-placement],
      .shepherd-welcome-step .shepherd-element[style*="position"],
      .shepherd-welcome-step .shepherd-element[style*="top"],
      .shepherd-welcome-step .shepherd-element[style*="left"],
      .shepherd-welcome-step .shepherd-element[style*="right"],
      .shepherd-welcome-step .shepherd-element[style*="bottom"],
      .shepherd-welcome-step .shepherd-element[style*="transform"],
      .shepherd-welcome-step .shepherd-element[style*="inset"] {
        position: fixed !important;
        top: 50% !important;
        left: 50% !important;
        right: auto !important;
        bottom: auto !important;
        transform: translate(-50%, -50%) !important;
        width: 90vw !important;
        max-width: 90vw !important;
        margin: 0 !important;
        inset: auto !important;
      }
    }

    .shepherd-welcome-step .shepherd-content {
      text-align: center;
      padding: 30px !important;
      border-radius: 12px !important;
    }

    .shepherd-welcome-step .shepherd-header {
      margin-bottom: 20px;
      background: transparent !important;
      padding: 0 !important;
      border: none !important;
      display: block !important;
      visibility: visible !important;
      opacity: 1 !important;
    }

    .shepherd-welcome-step .shepherd-title {
      color: #d97706 !important;
      font-size: 24px !important;
      font-weight: 600 !important;
      margin: 0 !important;
      padding: 0 !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 10px !important;
      background: transparent !important;
      border: none !important;
      visibility: visible !important;
      opacity: 1 !important;
      height: auto !important;
      min-height: auto !important;
    }

    /* Esconder botão de fechar (X) no welcome step */
    .shepherd-welcome-step .shepherd-close,
    .shepherd-welcome-step .shepherd-cancel-icon,
    .shepherd-welcome-step button[aria-label*="close"],
    .shepherd-welcome-step button[aria-label*="Close"],
    .shepherd-welcome-step .shepherd-header button,
    .shepherd-welcome-step .shepherd-header .shepherd-cancel-icon {
      display: none !important;
      visibility: hidden !important;
      opacity: 0 !important;
      width: 0 !important;
      height: 0 !important;
      padding: 0 !important;
      margin: 0 !important;
      pointer-events: none !important;
      position: absolute !important;
      left: -9999px !important;
    }

    .shepherd-welcome-step .shepherd-title i {
      font-size: 28px !important;
      color: #333 !important;
      display: inline-block !important;
      visibility: visible !important;
      opacity: 1 !important;
      width: auto !important;
      height: auto !important;
    }

    .shepherd-welcome-step .shepherd-text {
      text-align: center !important;
      font-size: 16px !important;
      color: #333 !important;
      line-height: 1.6 !important;
    }

    .shepherd-welcome-step .shepherd-footer {
      display: flex !important;
      justify-content: center !important;
      gap: 12px !important;
      margin-top: 24px !important;
      padding: 0 !important;
      border: none !important;
    }

    .shepherd-theme-custom .shepherd-text {
      color: #333;
      font-size: 14px;
      line-height: 1.6;
    }

    .shepherd-theme-custom .shepherd-button {
      padding: 10px 20px;
      border-radius: 8px;
      font-weight: 600;
      transition: all 0.3s;
    }

    .shepherd-theme-custom .shepherd-button:not(.shepherd-button-secondary) {
      background: #d97706;
      color: #fff;
    }

    .shepherd-theme-custom .shepherd-button:not(.shepherd-button-secondary):hover {
      background: #b86505;
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(217, 119, 6, 0.4);
    }

    .shepherd-theme-custom .shepherd-button-secondary {
      background: #e5e5e5;
      color: #333;
    }

    .shepherd-theme-custom .shepherd-button-secondary:hover {
      background: #d1d1d1;
    }

    .shepherd-highlight {
      position: relative;
      z-index: 9999;
      box-shadow: 0 0 0 4px rgba(217, 119, 6, 0.3) !important;
      border-radius: 8px;
    }

    /* Animação de ondas sonoras para o botão do tour */
    .tour-pulse,
    #startTourBtn.tour-pulse,
    button.tour-pulse {
      animation: tour-pulse-waves 2s ease-out infinite !important;
    }

    @keyframes tour-pulse-waves {
      0% {
        box-shadow:
          0 2px 8px rgba(217, 119, 6, 0.3),
          0 0 0 0 rgba(217, 119, 6, 0.9),
          0 0 0 0 rgba(217, 119, 6, 0.7);
      }

      40% {
        box-shadow:
          0 2px 8px rgba(217, 119, 6, 0.3),
          0 0 0 12px rgba(217, 119, 6, 0),
          0 0 0 0 rgba(217, 119, 6, 0.7);
      }

      80% {
        box-shadow:
          0 2px 8px rgba(217, 119, 6, 0.3),
          0 0 0 24px rgba(217, 119, 6, 0),
          0 0 0 12px rgba(217, 119, 6, 0);
      }

      100% {
        box-shadow:
          0 2px 8px rgba(217, 119, 6, 0.3),
          0 0 0 36px rgba(217, 119, 6, 0),
          0 0 0 24px rgba(217, 119, 6, 0);
      }
    }

    #startTourBtn {
      visibility: visible !important;
      opacity: 1 !important;
      display: flex !important;
      position: relative !important;
      z-index: 1000 !important;
      background: #d97706 !important;
      color: #fff !important;
      overflow: visible !important;
      animation: tour-pulse-waves 2s ease-out infinite !important;
    }

    #startTourBtn:hover {
      background: #b86505 !important;
      transform: translateY(-2px) !important;
      box-shadow: 0 4px 12px rgba(217, 119, 6, 0.4) !important;
      animation: none !important;
    }

    #startTourBtn:active {
      animation: none !important;
      transform: translateY(0) !important;
    }

    /* Garantir que o container do botão não corte o conteúdo */
    .panel>div:first-child {
      overflow: visible !important;
      position: relative !important;
      display: flex !important;
      z-index: 10 !important;
      padding: 20px !important;
      margin: -20px !important;
      min-height: auto !important;
    }

    /* Garantir que o painel não oculte o botão */
    .panel {
      overflow: visible !important;
      min-height: auto !important;
    }

    /* Container do botão precisa permitir overflow */
    .panel>div:first-child>button#startTourBtn {
      margin: 0 !important;
      overflow: visible !important;
      position: relative !important;
      flex-shrink: 0 !important;
      min-width: fit-content !important;
    }

    /* Garantir visibilidade do botão em todas as resoluções */
    @media (max-width: 1200px) {
      .panel>div:first-child {
        flex-wrap: wrap !important;
        align-items: flex-start !important;
      }

      .panel>div:first-child>button#startTourBtn {
        margin-top: 8px !important;
        width: 100% !important;
        max-width: 100% !important;
        justify-content: center !important;
      }
    }

    /* Exceção: tablets e iPads não devem ter width 100% */
    @media (min-width: 768px) and (max-width: 1200px) {
      .panel>div:first-child>button#startTourBtn {
        width: auto !important;
        max-width: none !important;
        margin-top: 0 !important;
        justify-content: flex-start !important;
      }
    }

    /* Ajustes específicos para tablets iPad (768px - 1024px) - ALTA PRIORIDADE */
    @media (min-width: 768px) and (max-width: 1024px) {
      .panel>div:first-child {
        flex-direction: row !important;
        flex-wrap: nowrap !important;
        align-items: center !important;
        justify-content: space-between !important;
        overflow: visible !important;
      }

      .panel>div:first-child>div {
        flex: 1 1 auto !important;
        min-width: 0 !important;
        margin-right: 12px !important;
        flex-shrink: 1 !important;
      }

      .panel>div:first-child>button#startTourBtn {
        flex: 0 0 auto !important;
        width: auto !important;
        min-width: fit-content !important;
        max-width: none !important;
        margin-top: 0 !important;
        margin-left: auto !important;
        display: flex !important;
        visibility: visible !important;
        opacity: 1 !important;
        position: relative !important;
        z-index: 1001 !important;
        justify-content: flex-start !important;
        flex-shrink: 0 !important;
      }
    }

    @media (min-width: 1025px) and (max-width: 1200px) {
      .panel>div:first-child {
        flex-direction: row !important;
        flex-wrap: wrap !important;
      }

      .panel>div:first-child>div {
        flex: 1 1 100% !important;
        min-width: 0 !important;
      }

      .panel>div:first-child>button#startTourBtn {
        flex: 0 0 auto !important;
        width: auto !important;
        max-width: none !important;
        margin-top: 0 !important;
      }
    }

    /* Forçar visibilidade do botão mesmo se houver CSS conflitante */
    button#startTourBtn,
    .start-tour-button,
    button.start-tour-button {
      display: flex !important;
      visibility: visible !important;
      opacity: 1 !important;
      background: #d97706 !important;
      color: #fff !important;
      padding: 10px 20px !important;
      border: none !important;
      border-radius: 8px !important;
      cursor: pointer !important;
      font-weight: 600 !important;
      position: relative !important;
      z-index: 1001 !important;
      overflow: visible !important;
    }

    /* Aplicar animação usando classe */
    button#startTourBtn.tour-pulse,
    .start-tour-button.tour-pulse,
    button.start-tour-button.tour-pulse {
      animation: tour-pulse-waves 2s ease-out infinite !important;
    }

    /* Garantir que nenhum CSS oculte o botão */
    .panel button#startTourBtn,
    .panel .start-tour-button {
      display: flex !important;
      visibility: visible !important;
      opacity: 1 !important;
    }

    /* Regra específica para tablets e iPads - máxima prioridade */
    @media (min-width: 768px) and (max-width: 1200px) {

      #tourButtonContainer,
      .panel>div:first-child {
        flex-wrap: nowrap !important;
        overflow: visible !important;
      }

      /* Botão de tour escondido no mobile - removido display: flex */
      /* .panel > div:first-child button#startTourBtn,
      .panel > div:first-child .start-tour-button,
      #tourButtonContainer button#startTourBtn,
      #tourButtonContainer .start-tour-button {
        display: flex !important;
        visibility: visible !important;
        opacity: 1 !important;
        width: auto !important;
        max-width: none !important;
        flex-shrink: 0 !important;
        min-width: fit-content !important;
        position: relative !important;
        z-index: 1001 !important;
      }
    }
  </style>
</head>

<body>
  <div class="header">
    <div class="header-content">
      <div style="display:flex;align-items:center;gap:12px;flex-shrink:0">
        <img src="{{ asset('images/logo-250.png') }}" alt="Compositor.top" class="header-logo"
          onerror="this.src='{{ asset('images/logo.png') }}'">
        <a href="/video/tutorial" class="tutorial-button"
          style="display:none;align-items:center;gap:6px;padding:6px 14px;background:#d97706;color:#fff;border:none;border-radius:8px;text-decoration:none;font-size:13px;font-weight:600;cursor:pointer;transition:all 0.3s;white-space:nowrap">
          <i class="fas fa-book"></i>
          <span>Tutorial</span>
        </a>
      </div>
      <div id="videoCountHeader" style="display:flex;align-items:center;gap:12px;flex-shrink:0;min-width:0">
        <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;min-width:0">
          <img src="{{ asset('images/icon-video-generate.svg') }}" alt="Vídeos gerados" id="videoCountIcon"
            style="width:32px;height:32px;object-fit:contain;transition:all 0.3s ease;flex-shrink:0">
          <div style="display:flex;flex-direction:column;align-items:flex-end;flex-shrink:0;min-width:0">
            <span style="font-size:11px;color:#666;line-height:1;font-weight:900;white-space:nowrap">Vídeos
              gerados</span>
            <span id="totalVideoCount"
              style="font-size:24px;font-weight:700;color:#d97706;line-height:1;white-space:nowrap">00000</span>
          </div>
        </div>
      </div>
    </div>
  </div>
  <div class="app">
    <div class="grid">
      <div class="panel">
        <div
          style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;padding:12px;background:#f8f5f0;border-radius:10px;flex-wrap:wrap;gap:12px;position:relative;z-index:10;overflow:visible !important;min-height:auto !important"
          id="tourButtonContainer">
          <div style="flex:1;min-width:200px;flex-shrink:1">
            <h3 style="margin:0;font-size:18px;color:var(--text)">Gerador de Vídeos</h3>
            <p style="margin:4px 0 0 0;font-size:12px;color:var(--muted)">Crie vídeos profissionais para suas
              composições e arrase nas redes sociais</p>
          </div>
        </div>
        <div style="display:flex;gap:12px;align-items:center;margin-bottom:8px">
          <div style="flex:1">
            <label style="display:flex;align-items:center;gap:8px">
              <i class="fas fa-music" style="color:#d97706;font-size:14px"></i>
              Arquivo de áudio
              <i class="fas fa-question-circle field-help" data-field="audio"
                style="color:#d97706;cursor:pointer;font-size:14px" title="Ajuda"></i>
            </label>
            <input type="file" id="audio"
              accept=".mp3,.wav,.ogg,.m4a,.aac,.flac,audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/x-m4a,audio/aac,audio/flac">
          </div>
        </div>

        <div id="audioPlayerContainer"
          style="display:none;margin-top:12px;padding:12px;background:rgba(255,255,255,0.05);border-radius:8px">
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px">
            <button id="playPauseBtn" type="button"
              style="padding:8px 16px;background:var(--accent);border:none;border-radius:4px;cursor:pointer;color:#fff">▶
              Play</button>
            <div style="flex:1;position:relative">
              <input type="range" id="audioSeekBar" min="0" max="100" value="0" style="width:100%;cursor:pointer">
              <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--muted);margin-top:4px">
                <span id="currentTime">0:00</span>
                <span id="duration">0:00</span>
              </div>
            </div>
          </div>
          <audio id="audioPlayer" style="display:none"></audio>
        </div>

        <div id="audioTrimContainer" style="display:none;margin-top:12px">
          <div style="padding:16px;border:2px solid rgba(217,119,6,0.2);border-radius:12px;background:#faf9f7">
            <label style="display:flex;align-items:center;gap:8px;margin-bottom:12px">
              <i class="fas fa-cut" style="color:#d97706;font-size:14px"></i>
              Selecionar trecho do áudio
              <i class="fas fa-question-circle field-help" data-field="audio-trim"
                style="color:#d97706;cursor:pointer;font-size:14px" title="Ajuda"></i>
            </label>

            <div style="display:flex;gap:20px;margin-bottom:12px">
              <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
                <input type="checkbox" id="fadein" checked style="width:18px;height:18px;cursor:pointer">
                <span>Fade-in</span>
              </label>
              <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
                <input type="checkbox" id="fadeout" checked style="width:18px;height:18px;cursor:pointer">
                <span>Fade-out</span>
              </label>
            </div>

            <!-- Versão Desktop: Range Slider -->
            <div id="rangeDesktop" class="range-desktop">
              <!-- Indicadores de tempo acima do range (para não serem ocultados pelo dedo no mobile) -->
              <div id="rangeTimeIndicators"
                style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--text);margin-bottom:8px;padding:0 4px">
                <div style="display:flex;align-items:center;gap:4px">
                  <i class="fas fa-play-circle" style="color:var(--accent);font-size:11px"></i>
                  <span>Início: <strong id="rangeStartTimeDisplay">0:00</strong></span>
                </div>
                <div style="display:flex;align-items:center;gap:4px">
                  <i class="fas fa-stopwatch" style="color:var(--accent);font-size:11px"></i>
                  <span>Duração: <strong id="rangeDurationDisplay">0:00</strong></span>
                </div>
                <div style="display:flex;align-items:center;gap:4px">
                  <i class="fas fa-flag-checkered" style="color:var(--accent);font-size:11px"></i>
                  <span>Fim: <strong id="rangeEndTimeDisplay">0:00</strong></span>
                </div>
              </div>

              <div class="range-wrap" id="rangeWrap"
                style="width:100%;margin:0 0 12px 0;position:relative;height:50px;opacity:0.5;pointer-events:none;background:#ffe5d4;border-radius:25px;padding:8px 0">
                <div class="track"
                  style="position:absolute;left:18px;right:18px;top:50%;transform:translateY(-50%);height:11px;background:#d4a574;border-radius:5.5px">
                  <div class="fill" id="rangeFill"
                    style="position:absolute;top:0;height:100%;background:#b87333;border-radius:5.5px;left:0%;width:100%">
                  </div>
                </div>
                <input type="range" id="rangeStart" min="0" max="100" step="0.01" value="0" aria-label="Início" disabled
                  style="position:absolute;left:0;top:18px;width:100%;pointer-events:none;-webkit-appearance:none;background:transparent;z-index:3">
                <input type="range" id="rangeEnd" min="0" max="100" step="0.01" value="100" aria-label="Fim" disabled
                  style="position:absolute;left:0;top:18px;width:100%;pointer-events:none;-webkit-appearance:none;background:transparent;z-index:4">
              </div>
            </div>

            <!-- Versão Mobile: Inputs de Tempo -->
            <div id="rangeMobile" class="range-mobile" style="display:none">
              <div style="display:flex;flex-direction:column;gap:12px">
                <div style="display:flex;flex-direction:column;gap:6px">
                  <label
                    style="font-size:12px;font-weight:600;color:var(--text);display:flex;align-items:center;gap:6px">
                    <i class="fas fa-play-circle" style="color:var(--accent);font-size:11px"></i>
                    Início
                  </label>
                  <div style="display:flex;gap:8px;align-items:center">
                    <input type="text" id="rangeStartMobile" placeholder="0:00"
                      style="flex:1;padding:10px;border:2px solid var(--border);border-radius:8px;font-size:14px;text-align:center">
                    <button type="button" id="rangeStartDecrease"
                      style="width:40px;height:40px;border:2px solid var(--accent);background:#fff;color:var(--accent);border-radius:8px;cursor:pointer;font-weight:bold;font-size:24px;display:flex;align-items:center;justify-content:center;padding:0;line-height:1">−</button>
                    <button type="button" id="rangeStartIncrease"
                      style="width:40px;height:40px;border:2px solid var(--accent);background:var(--accent);color:#fff;border-radius:8px;cursor:pointer;font-weight:bold;font-size:24px;display:flex;align-items:center;justify-content:center;padding:0;line-height:1">+</button>
                  </div>
                </div>

                <div style="display:flex;flex-direction:column;gap:6px">
                  <label
                    style="font-size:12px;font-weight:600;color:var(--text);display:flex;align-items:center;gap:6px">
                    <i class="fas fa-flag-checkered" style="color:var(--accent);font-size:11px"></i>
                    Fim
                  </label>
                  <div style="display:flex;gap:8px;align-items:center">
                    <input type="text" id="rangeEndMobile" placeholder="0:00"
                      style="flex:1;padding:10px;border:2px solid var(--border);border-radius:8px;font-size:14px;text-align:center">
                    <button type="button" id="rangeEndDecrease"
                      style="width:40px;height:40px;border:2px solid var(--accent);background:#fff;color:var(--accent);border-radius:8px;cursor:pointer;font-weight:bold;font-size:24px;display:flex;align-items:center;justify-content:center;padding:0;line-height:1">−</button>
                    <button type="button" id="rangeEndIncrease"
                      style="width:40px;height:40px;border:2px solid var(--accent);background:var(--accent);color:#fff;border-radius:8px;cursor:pointer;font-weight:bold;font-size:24px;display:flex;align-items:center;justify-content:center;padding:0;line-height:1">+</button>
                  </div>
                </div>

                <div style="padding:10px;background:rgba(217,119,6,0.1);border-radius:8px;text-align:center">
                  <span
                    style="font-size:12px;color:var(--text);display:flex;align-items:center;justify-content:center;gap:6px">
                    <i class="fas fa-stopwatch" style="color:var(--accent)"></i>
                    Duração: <strong id="rangeDurationMobile">0:00</strong>
                  </span>
                </div>
              </div>
            </div>

            <!-- Mensagem de alerta discreta -->
            <div
              style="margin-top:12px;padding:10px 12px;background:rgba(217,119,6,0.1);border-left:3px solid rgba(217,119,6,0.5);border-radius:6px;font-size:11px;color:#856404">
              <i class="fas fa-info-circle" style="margin-right:6px"></i>
              Ao alterar a duração do trecho, a duração das imagens na timeline será recalculada automaticamente.
            </div>
          </div>

          <!-- Campos ocultos para manter compatibilidade -->
          <input type="hidden" id="inicio" value="0s">
          <input type="hidden" id="fim" value="0s">
        </div>

        <hr>

        <div style="margin-top:12px">
          <label style="display:flex;align-items:center;gap:8px">
            <i class="fas fa-mobile-alt" style="color:#d97706;font-size:14px"></i>
            Formato para Redes Sociais
            <i class="fas fa-question-circle field-help" data-field="format"
              style="color:#d97706;cursor:pointer;font-size:14px" title="Ajuda"></i>
          </label>
          <select id="socialFormat" style="width:100%">
            <option value="9:16">Instagram Stories / Reels / TikTok (9:16 - 1080x1920)</option>
            <option value="1:1">Instagram Feed / Facebook / Twitter (1:1 - 1080x1080)</option>
            <option value="16:9">YouTube / Facebook / LinkedIn (16:9 - 1920x1080)</option>
            <option value="4:5">Instagram Feed Retrato (4:5 - 1080x1350)</option>
          </select>
        </div>

        <hr>

        <label style="display:flex;align-items:center;gap:8px">
          <i class="fas fa-users" style="color:#d97706;font-size:14px"></i>
          Compositores (separados por vírgula)
          <i class="fas fa-question-circle field-help" data-field="composers"
            style="color:#d97706;cursor:pointer;font-size:14px" title="Ajuda"></i>
        </label>
        <input type="text" id="compositores" value="compositor1, compositor2, compositor3, compositor4, compositor5"
          placeholder="compositor1, compositor2, compositor3">

        <hr>

        <label style="margin-top:20px;display:flex;align-items:center;gap:8px">
          <i class="fas fa-phone" style="color:#d97706;font-size:14px"></i>
          Telefone (formato internacional)
          <i class="fas fa-question-circle field-help" data-field="phone"
            style="color:#d97706;cursor:pointer;font-size:14px" title="Ajuda"></i>
        </label>
        <div class="phone-group" id="phone-wrap-telefone"
          style="display:flex;align-items:center;gap:8px;padding:0;border:1px solid var(--border);background:var(--input-bg);border-radius:10px;overflow:visible;position:relative">
          <div style="position:relative;flex-shrink:0;z-index:10001">
            <button type="button" id="countrySelector-telefone"
              style="display:flex;align-items:center;gap:8px;border:none;padding:14px 12px;background:transparent;color:var(--text);cursor:pointer;transition:background 0.2s;position:relative;z-index:10001">
              <img id="countryFlag-telefone" src="{{ asset('images/flags/br.svg') }}" alt="br" width="24"
                style="border-radius:3px;height:auto">
              <span id="countryCode-telefone" style="font-weight:600">+55</span>
              <i class="fas fa-chevron-down" style="font-size:12px;opacity:0.7"></i>
            </button>
            <div id="countryDropdown-telefone"
              style="position:absolute;top:calc(100% + 8px);left:0;width:320px;max-width:90vw;max-height:300px;overflow-y:auto;background:#ffffff;border:1px solid var(--border);border-radius:12px;box-shadow:0 8px 32px rgba(0,0,0,0.15);display:none;z-index:10002;margin-top:0">
              <input type="text" id="countrySearch-telefone" placeholder="Buscar país..."
                style="width:100%;padding:12px 16px;border:none;border-bottom:1px solid var(--border);background:#ffffff;color:var(--text);outline:none;font-size:14px">
              <div id="countryList-telefone" style="max-height:250px;overflow-y:auto"></div>
            </div>
          </div>
          <input type="tel" id="telefone" value="(99) 99999-9999" placeholder="(99) 99999-9999"
            style="flex:1;border:none;outline:none;padding:14px 16px;background:transparent;color:var(--text);font-size:15px">
        </div>

        <div
          style="margin-top:16px;padding:12px;background:var(--input-bg);border:1px solid var(--border);border-radius:10px">
          <label style="font-weight:600;margin-bottom:10px;display:flex;align-items:center;gap:8px">
            <i class="fas fa-font" style="color:#d97706;font-size:14px"></i>
            Textos do vídeo
            <i class="fas fa-question-circle field-help" data-field="texts"
              style="color:#d97706;cursor:pointer;font-size:14px" title="Ajuda"></i>
          </label>
          <div style="display:flex;flex-direction:column;gap:12px">
            <div style="display:flex;align-items:center;gap:10px">
              <input type="checkbox" id="showHitText" checked
                style="width:18px;height:18px;cursor:pointer;flex-shrink:0">
              <input type="text" id="hitTextInput" value="Esse é o seu hit!" placeholder="Esse é o seu hit!"
                style="flex:1;padding:8px 12px;border:1px solid var(--border);border-radius:6px;font-size:14px;background:#fff">
            </div>
            <div style="display:flex;align-items:center;gap:10px;margin-top:8px">
              <input type="checkbox" id="showMusicName" checked
                style="width:18px;height:18px;cursor:pointer;flex-shrink:0">
              <input type="text" id="musicNameInput" placeholder="Nome da música (opcional)"
                style="flex:1;padding:8px 12px;border:1px solid var(--border);border-radius:6px;font-size:14px;background:#fff">
            </div>
            <div style="display:flex;align-items:center;gap:10px">
              <input type="checkbox" id="showPhoneText" checked
                style="width:18px;height:18px;cursor:pointer;flex-shrink:0">
              <input type="text" id="phoneTextPrefix" value="Chama no PV" placeholder="Chama no PV"
                style="flex:1;padding:8px 12px;border:1px solid var(--border);border-radius:6px;font-size:14px;background:#fff">
              <span style="color:var(--muted);font-size:12px;white-space:nowrap">+ telefone</span>
            </div>
            <div style="display:flex;align-items:center;gap:10px">
              <input type="checkbox" id="showComposersText" checked
                style="width:18px;height:18px;cursor:pointer;flex-shrink:0">
              <span style="font-size:14px;color:var(--text)">Compositores</span>
            </div>
          </div>
          <p style="font-size:11px;color:var(--muted);margin-top:8px;margin-bottom:0">Desmarque para ocultar textos caso
            já estejam na sua imagem de fundo.</p>
        </div>

        <hr>

        <div style="margin-top:10px;display:none">
          <label><i class="fas fa-closed-captioning" style="color:var(--accent);margin-right:6px"></i>Legendas
            Automáticas</label>
          <div style="display:flex;align-items:center;gap:10px;margin-top:8px">
            <input type="checkbox" id="enableAutoSubtitles" style="width:18px;height:18px;cursor:pointer;flex-shrink:0">
            <span style="font-size:14px;color:var(--text)">Ativar reconhecimento de fala</span>
          </div>
          <div id="subtitlesStatus"
            style="display:none;margin-top:8px;padding:10px;background:#f8f5f0;border-radius:8px;font-size:12px">
            <div style="display:flex;align-items:center;gap:8px">
              <i class="fas fa-microphone" style="color:var(--accent)"></i>
              <span id="subtitlesStatusText">Aguardando...</span>
            </div>
          </div>
          <p style="font-size:11px;color:var(--muted);margin-top:8px;margin-bottom:0">
            <i class="fas fa-info-circle"></i>
            <strong>Para arquivos de áudio:</strong> Usa inteligência artificial para transcrever automaticamente.
            <strong>Para microfone:</strong> Usa reconhecimento de voz em tempo real.
          </p>
        </div>

        <hr>

        <div style="margin-top:10px">
          <label style="display:flex;align-items:center;gap:8px">
            <i class="fas fa-palette" style="color:#d97706;font-size:14px"></i>
            Fundo do vídeo
            <i class="fas fa-question-circle field-help" data-field="background"
              style="color:#d97706;cursor:pointer;font-size:14px" title="Ajuda"></i>
          </label>
          <div style="display:flex;gap:16px;margin-top:8px;margin-bottom:12px">
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
              <input type="radio" name="backgroundType" value="color" checked>
              <span>Cor</span>
            </label>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
              <input type="radio" name="backgroundType" value="image">
              <span>Imagem</span>
            </label>
          </div>

          <div id="backgroundColorContainer" style="margin-top:8px">
            <label style="display:flex;align-items:center;gap:8px">
              <i class="fas fa-fill-drip" style="color:#d97706;font-size:14px"></i>
              Cor de fundo
            </label>
            <input type="color" id="backgroundColor" value="#0b1220"
              style="width:100%;height:40px;border:1px solid var(--border);border-radius:8px;cursor:pointer;margin-top:8px">
          </div>

          <div id="backgroundImageContainer" style="display:none;margin-top:8px">
            <label style="display:flex;align-items:center;gap:8px">
              <i class="fas fa-images" style="color:#d97706;font-size:14px"></i>
              Imagens de fundo <span style="font-weight:normal;color:var(--muted)">(selecione uma ou mais)</span>
              <i class="fas fa-question-circle field-help" data-field="background-images"
                style="color:#d97706;cursor:pointer;font-size:14px" title="Ajuda"></i>
            </label>
            <input type="file" id="backgroundFile" accept="image/*" multiple>

            <div id="imagesPreviewContainer" style="display:none;margin-top:12px">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
                <span style="font-size:13px;font-weight:600"><span id="imagesCount">0</span> imagem(ns)
                  selecionada(s)</span>
                <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px">
                  <input type="checkbox" id="randomTransitions" style="width:16px;height:16px;cursor:pointer">
                  <span>Transições aleatórias</span>
                </label>
              </div>
              <div id="imagesList"></div>

              <!-- Timeline dinâmica para controle de duração das imagens -->
              <div id="imagesTimelineContainer"
                style="display:none;margin-top:20px;padding:16px;background:#f8f5f0;border-radius:12px">
                <!-- Versão Desktop: Timeline Visual -->
                <div id="timelineDesktop" class="timeline-desktop">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
                    <label style="font-size:14px;font-weight:600;color:var(--text);margin:0">
                      <i class="fas fa-clock" style="color:#d97706;margin-right:6px"></i>
                      Timeline de Duração
                    </label>
                    <span id="totalDurationDisplay"
                      style="font-size:12px;color:var(--muted);font-weight:600">0:00</span>
                  </div>
                  <div id="imagesTimeline"
                    style="position:relative;width:100%;height:80px;background:#fff;border-radius:8px;overflow:hidden;border:2px solid var(--border)">
                    <!-- Timeline será renderizada dinamicamente via JavaScript -->
                  </div>
                  <div id="timelineMarkers"
                    style="display:flex;justify-content:space-between;margin-top:8px;font-size:10px;color:var(--muted)">
                    <!-- Marcadores de tempo serão adicionados dinamicamente -->
                  </div>
                </div>

                <!-- Versão Mobile: Lista Vertical com Inputs -->
                <div id="timelineMobile" class="timeline-mobile" style="display:none">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
                    <label style="font-size:14px;font-weight:600;color:var(--text);margin:0">
                      <i class="fas fa-clock" style="color:#d97706;margin-right:6px"></i>
                      Duração das Imagens
                    </label>
                    <span id="totalDurationMobile" style="font-size:12px;color:var(--muted);font-weight:600">0:00</span>
                  </div>
                  <div id="timelineMobileList" style="display:flex;flex-direction:column;gap:10px">
                    <!-- Lista será renderizada dinamicamente via JavaScript -->
                  </div>
                </div>
                <p style="font-size:11px;color:var(--muted);margin-top:8px;margin-bottom:0">
                  <i class="fas fa-info-circle"></i> Arraste as bordas das imagens na timeline para ajustar a duração.
                  Transições de 2 segundos.
                </p>
              </div>

              <p style="font-size:11px;color:var(--muted);margin-top:8px;margin-bottom:0">
                <i class="fas fa-info-circle"></i> A duração de cada imagem pode ser ajustada na timeline abaixo.
                Transições de 2 segundos.
              </p>
            </div>
          </div>

          <div id="backgroundPositionContainer" style="display:none;margin-top:12px">
            <label>Posicionamento das imagens</label>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px">
              <button type="button" class="pos-btn" data-pos="top-left">↖ Topo Esquerda</button>
              <button type="button" class="pos-btn" data-pos="top-center">↑ Topo Centro</button>
              <button type="button" class="pos-btn" data-pos="top-right">↗ Topo Direita</button>
              <button type="button" class="pos-btn" data-pos="center-left">← Centro Esquerda</button>
              <button type="button" class="pos-btn active" data-pos="center-center">⊙ Centro</button>
              <button type="button" class="pos-btn" data-pos="center-right">→ Centro Direita</button>
              <button type="button" class="pos-btn" data-pos="bottom-left">↙ Inferior Esquerda</button>
              <button type="button" class="pos-btn" data-pos="bottom-center">↓ Inferior Centro</button>
              <button type="button" class="pos-btn" data-pos="bottom-right">↘ Inferior Direita</button>
            </div>
          </div>
        </div>

        <hr>


        <div style="margin-top:10px;display:flex;gap:8px;align-items:center">
          <button id="startBtn" disabled><i class="fas fa-film"></i> Gerar Vídeo</button>
        </div>

      </div>

      <div class="panel preview">
        <div style="display:flex;width:100%;justify-content:space-between;align-items:center">
          <div class="muted"><i class="fas fa-eye"></i> Prévia</div>
          <div style="display:flex;align-items:center;gap:12px">
            <div id="videoCountBadge"
              style="display:none;padding:6px 12px;background:linear-gradient(135deg, #d97706 0%, #f59e0b 100%);color:#fff;border-radius:20px;font-size:12px;font-weight:600;box-shadow:0 2px 8px rgba(217,119,6,0.3);animation:pulse 2s infinite;align-items:center;gap:6px;cursor:pointer;transition:all 0.3s">
              <i class="fas fa-video"></i> <span id="videoCountNumber">0</span> vídeo(s)
            </div>
            <div class="muted" id="previewSizeInfo"><i class="fas fa-eye"></i> <i class="fas fa-ruler-combined"></i>
              Tamanho: 1080x1920</div>
          </div>
        </div>

        <div class="thumb" id="thumb">
          <div
            style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);font-size:48px;opacity:0.3;z-index:1">
            <i class="fas fa-video"></i>
          </div>
          <img class="bg" id="thumbBackground" src="" alt="background"
            style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.95;display:none;z-index:1">

          <!-- Grid Bootstrap com 8 linhas para divisão proporcional -->
          <div class="container-fluid h-100 p-0" style="position:relative;z-index:2;height:100%">
            <div class="row g-0 h-100" id="previewGrid" style="height:100%">
              <!-- Posição 1 - Logo -->
              <div class="col-12 preview-section" data-position="1" style="min-height:12.5%;position:relative">
                <img id="logoPreview" src="{{ asset('images/logo-branca-1000.svg') }}" alt="Compositor.top"
                  style="width:50%;height:100%;object-fit:contain;opacity:0.7;padding-left:20px;position:absolute;filter:drop-shadow(3px 3px 10px rgba(0,0,0,0.9))">
              </div>
              <!-- Posição 2 -->
              <div class="col-12 preview-section" data-position="2" style="min-height:12.5%"></div>
              <!-- Posição 3 -->
              <div class="col-12 preview-section" data-position="3" style="min-height:12.5%"></div>
              <!-- Posição 4 -->
              <div class="col-12 preview-section" data-position="4" style="min-height:12.5%"></div>
              <!-- Posição 5 - "Achou seu hit?" -->
              <div class="col-12 preview-section" data-position="5" style="min-height:12.5%;position:relative">
                <div class="hit-text" id="barTextHit"
                  style="font-size:12.4px;font-weight:600;text-shadow:rgba(0,0,0,0.91) 2px 2px;padding:20px;width:100%;position:absolute">
                  <div class="question">Achou seu hit?</div>
                  <div id="musicNamePreview"
                    style="font-size:17.4px;font-weight:600;text-shadow:rgba(0,0,0,0.91) 2px 2px;margin-top:5px;display:none">
                  </div>
                  <div class="phone-line">
                    <span>Chama no PV</span>
                    <span id="telefonePreview">+55 (71) 988855400</span>
                  </div>
                </div>
              </div>
              <!-- Posição 6 - Compositores -->
              <div class="col-12 preview-section" data-position="6" style="min-height:12.5%;position:relative">
                <div id="barTextPreview"
                  style="font-size:10.6px;font-weight:600;padding:20px;background:rgba(0,0,0,0.4);position:absolute;top:30px">
                  Digite os compositores acima</div>
              </div>
              <!-- Posição 7 -->
              <div class="col-12 preview-section" data-position="7" style="min-height:12.5%"></div>
              <!-- Posição 8 -->
              <div class="col-12 preview-section" data-position="8" style="min-height:12.5%"></div>
            </div>
          </div>
        </div>

        <div class="controls" style="display:flex;gap:8px;margin-top:12px;justify-content:center">
          <button id="previewVideoBtn" type="button"
            style="display:none;padding:10px 20px;background:var(--accent);border:none;border-radius:8px;cursor:pointer;color:#fff;font-weight:600;transition:background 0.2s"><i
              class="fas fa-eye"></i> Prévia</button>
          <a id="downloadLink" class="link"
            style="display:none;padding:10px 20px;background:var(--card);border:1px solid var(--border);border-radius:8px;cursor:pointer;color:var(--text);text-decoration:none;font-weight:600;transition:background 0.2s"><i
              class="fas fa-download"></i> Download</a>
        </div>

        <div
          style="margin-top:16px;padding:12px;background:#fff8e1;border:1px solid #ffe082;border-radius:8px;font-size:12px;color:#5d4037">
          <div style="display:flex;align-items:flex-start;gap:10px">
            <i class="fas fa-info-circle" style="color:#f57c00;font-size:16px;margin-top:2px"></i>
            <div>
              <strong style="color:#e65100">Importante sobre o formato do vídeo:</strong>
              <p style="margin:6px 0 0;line-height:1.5">
                O vídeo é gerado em formato <strong>WebM</strong>, que pode não abrir no QuickTime (Mac) ou no Windows
                Media Player.
              </p>
              <p style="margin:6px 0 0;line-height:1.5">
                <i class="fas fa-check-circle" style="color:#388e3c;margin-right:4px"></i>
                <strong>Redes sociais de vídeo:</strong> Instagram, TikTok, Facebook e YouTube aceitam WebM normalmente.
              </p>
              <p style="margin:6px 0 0;line-height:1.5">
                <i class="fas fa-exclamation-triangle" style="color:#e65100;margin-right:4px"></i>
                <strong>Apps de mensagens:</strong> WhatsApp e Telegram não funcionam com WebM. É necessário converter
                para MP4.
              </p>
              <div style="margin:8px 0 0;line-height:1.5;display:flex;flex-direction:column;gap:8px">
                <div style="display:flex;align-items:center;gap:6px">
                  <i class="fab fa-whatsapp" style="color:#25D366;font-size:16px"></i>
                  <span>Para utilizar o vídeo no <strong>WhatsApp</strong>, você precisará converter o formato WebM para
                    MP4.</span>
                </div>
                <button type="button" id="openConverterSearch"
                  style="padding:8px 16px;background:#25D366;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:13px;font-weight:600;display:inline-flex;align-items:center;gap:6px;width:fit-content;transition:all 0.3s">
                  <i class="fas fa-search"></i>
                  Buscar Conversor Online
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

  </div>
  </div>
  </div>

  <script>
    const startBtn = document.getElementById('startBtn');

    // Variáveis globais para controle de cancelamento
    let currentGeneration = {
      cancelled: false,
      recorder: null,
      source: null,
      audioDestination: null,
      videoStream: null,
      animationFrameId: null,
      progressInterval: null,
      canvas: null
    };
    const audioInput = document.getElementById('audio');
    const backgroundInput = document.getElementById('backgroundFile');
    const backgroundColorInput = document.getElementById('backgroundColor');
    const backgroundColorContainer = document.getElementById('backgroundColorContainer');
    const backgroundImageContainer = document.getElementById('backgroundImageContainer');
    const backgroundTypeRadios = document.querySelectorAll('input[name="backgroundType"]');
    const rangeWrap = document.getElementById('rangeWrap');
    const inicioInput = document.getElementById('inicio');
    const fimInput = document.getElementById('fim');
    const fadeinInput = document.getElementById('fadein');
    const fadeoutInput = document.getElementById('fadeout');
    const telefoneInput = document.getElementById('telefone');
    const compInput = document.getElementById('compositores');
    const getBarText = () => {
      if (!telefoneInput) return 'Achou seu hit? Chama no PV +55 (71) 988855400';
      const countryCode = document.getElementById('countryCode-telefone')?.textContent || '+55';
      const telefone = telefoneInput.value.trim() || '(71) 988855400';
      return `Achou seu hit? Chama no PV ${countryCode} ${telefone}`;
    };

    // Elementos do slider range duplo
    const rangeStart = document.getElementById('rangeStart');
    const rangeEnd = document.getElementById('rangeEnd');
    const rangeStartTimeDisplay = document.getElementById('rangeStartTimeDisplay');
    const rangeDurationDisplay = document.getElementById('rangeDurationDisplay');
    const rangeEndTimeDisplay = document.getElementById('rangeEndTimeDisplay');
    let audioDuration = 0;
    const logoPreview = document.getElementById('logoPreview');
    const downloadLink = document.getElementById('downloadLink');
    const playAudioBtn = document.getElementById('playAudio');
    const methodSelect = document.getElementById('methodSelect');
    const previewVideoBtn = document.getElementById('previewVideoBtn');
    const socialFormatSelect = document.getElementById('socialFormat');
    const customFormatContainer = document.getElementById('customFormatContainer');
    const customWidthInput = document.getElementById('customWidth');
    const customHeightInput = document.getElementById('customHeight');
    const backgroundPositionContainer = document.getElementById('backgroundPositionContainer');

    // Variável para armazenar posicionamento da imagem
    let imagePosition = 'center-center'; // Padrão: centralizado

    // Função para obter dimensões do formato selecionado
    function getVideoDimensions() {
      const format = socialFormatSelect.value;

      if (format === 'custom') {
        return {
          width: parseInt(customWidthInput.value) || 1080,
          height: parseInt(customHeightInput.value) || 1920
        };
      }

      const formats = {
        '9:16': { width: 1080, height: 1920 }, // Instagram Stories/Reels/TikTok
        '1:1': { width: 1080, height: 1080 }, // Instagram Feed/Facebook/Twitter
        '16:9': { width: 1920, height: 1080 }, // YouTube/Facebook/LinkedIn
        '4:5': { width: 1080, height: 1350 }  // Instagram Feed Retrato
      };

      return formats[format] || formats['9:16'];
    }

    // Função para calcular tamanhos proporcionais baseados no formato
    function getProportionalSizes(dimensions) {
      // Base: 1080x1920 (formato padrão 9:16)
      const baseHeight = 1920;
      const scale = dimensions.height / baseHeight;

      // Especificações exatas para 1080x1920
      const is1080x1920 = dimensions.width === 1080 && dimensions.height === 1920;

      const dynamicMarginPercent = is1080x1920 ? (52.61 / 1080) : 0.10;
      const leftMargin = dimensions.width * dynamicMarginPercent;
      const rightMargin = dimensions.width * dynamicMarginPercent;

      // Logo: 434.39px de largura, top 95.24px, alinhada à esquerda para 1080x1920
      const contentWidth = Math.max(dimensions.width - leftMargin - rightMargin, 50);
      const logoWidth = is1080x1920 ? 434.39 : Math.min(dimensions.width * 0.35, contentWidth);
      const logoHeight = Math.floor(logoWidth * (115 / 247));
      const logoTop = is1080x1920 ? 95.24 : Math.max(dimensions.height * 0.05, 40);
      const logoLeft = leftMargin;

      // Retângulo de contato: 965.37px largura, 163.35px altura para 1080x1920
      const contactWidth = is1080x1920 ? 965.37 : contentWidth;
      const contactHeight = is1080x1920 ? 163.35 : Math.floor(120 * scale);

      // Fontes para 1080x1920
      const questionFontSize = is1080x1920 ? 64.6 : 24 * scale;
      const phoneFontSize = is1080x1920 ? 35.77 : 15 * scale;

      // Retângulo de compositores: 965.37px largura, 421.21px altura para 1080x1920
      const composersWidth = is1080x1920 ? 965.37 : contentWidth;
      const composersHeight = is1080x1920 ? 421.21 : Math.floor(120 * scale);
      const composersFontSize = is1080x1920 ? 40 : 14 * scale;

      // Para outros formatos, usar escala proporcional
      if (!is1080x1920) {
        const baseBarFontSize = 14;
        const baseQuestionFontSize = 24;
        const basePhoneFontSize = 15;
        const baseIconSize = 16;

        let barFontSize = baseBarFontSize * scale;
        let questionFontSizeScaled = baseQuestionFontSize * scale;
        let phoneFontSizeScaled = basePhoneFontSize * scale;
        let iconSize = baseIconSize * scale;

        if (dimensions.width === 1080 && dimensions.height === 1080) {
          barFontSize = barFontSize * 1.1;
          questionFontSizeScaled = questionFontSizeScaled * 1.1;
          phoneFontSizeScaled = phoneFontSizeScaled * 1.1;
          iconSize = iconSize * 1.1;
        } else if (dimensions.width === 1920 && dimensions.height === 1080) {
          barFontSize = barFontSize * 1.1;
          questionFontSizeScaled = questionFontSizeScaled * 1.1;
          phoneFontSizeScaled = phoneFontSizeScaled * 1.1;
          iconSize = iconSize * 1.1;
        } else if (dimensions.width === 1080 && dimensions.height === 1350) {
          barFontSize = barFontSize * 1.1;
          questionFontSizeScaled = questionFontSizeScaled * 1.1;
          phoneFontSizeScaled = phoneFontSizeScaled * 1.1;
          iconSize = iconSize * 1.1;
        }

        return {
          footerFontSize: Math.max(20, Math.floor(28 * scale)),
          barFontSize: Math.max(barFontSize, Math.floor(barFontSize * scale)),
          questionFontSize: Math.max(questionFontSizeScaled, Math.floor(questionFontSizeScaled * scale)),
          phoneFontSize: Math.max(phoneFontSizeScaled, Math.floor(phoneFontSizeScaled * scale)),
          barHeight: Math.floor(120 * scale),
          phoneBarHeight: Math.floor(80 * scale),
          iconSize: Math.max(iconSize, Math.floor(iconSize * scale)),
          logoWidth: logoWidth,
          logoHeight: logoHeight,
          padding: Math.max(10, Math.floor(20 * scale)),
          logoLeft: logoLeft,
          logoTop: logoTop,
          logoContainerHeight: Math.max(71.3334, Math.floor(71.3334 * scale)),
          logoImageWidthPercent: 0.86,
          leftMargin: leftMargin,
          rightMargin: rightMargin,
          contactWidth: contactWidth,
          contactHeight: contactHeight,
          composersWidth: composersWidth,
          composersHeight: composersHeight
        };
      }

      return {
        footerFontSize: Math.max(20, Math.floor(28 * scale)),
        barFontSize: composersFontSize,
        questionFontSize: questionFontSize,
        phoneFontSize: phoneFontSize,
        barHeight: composersHeight,
        phoneBarHeight: contactHeight,
        iconSize: Math.max(16, Math.floor(16 * scale)),
        logoWidth: logoWidth,
        logoHeight: logoHeight,
        padding: Math.max(10, Math.floor(20 * scale)),
        logoLeft: logoLeft,
        logoTop: logoTop,
        logoContainerHeight: logoHeight + 69.57, // altura + margem inferior
        logoImageWidthPercent: 0.86,
        leftMargin: leftMargin,
        rightMargin: rightMargin,
        contactWidth: contactWidth,
        contactHeight: contactHeight,
        composersWidth: composersWidth,
        composersHeight: composersHeight
      };
    }

    // Armazenar HTML original do thumb para restaurar quando necessário
    let thumbOriginalHTML = null;

    // ========================
    // FUNÇÃO BASE DE RENDERIZAÇÃO
    // Baseada na rotina fornecida, adaptada para integração com formulário
    // ========================

    // SVG da marca (texto "compositor.top")
    const SVG_LOGO_STRING = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 435 69"><g opacity="1"><text x="0" y="50" fill="#ffffff" font-family="Helvetica, Arial, sans-serif" font-size="48" font-weight="700">compositor.top</text></g></svg>';

    // Util: converte SVG string -> dataURL
    function svgToDataUrl(svgString) {
      return "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgString)));
    }

    // Util: quebra de texto em linhas (alinhamento left)
    function wrapTextLeft(ctx, text, maxWidth) {
      const words = text.split(/\s+/);
      const lines = [];
      let cur = "";
      for (let w of words) {
        const test = cur ? (cur + " " + w) : w;
        if (ctx.measureText(test).width > maxWidth && cur) {
          lines.push(cur);
          cur = w;
        } else {
          cur = test;
        }
      }
      if (cur) lines.push(cur);
      return lines;
    }

    // Função para renderizar frame final com texto de chamada
    function renderFinalFrame(ctx, canvas, width, height, timeInFrame, frameDuration) {
      // Preencher fundo (usar a última imagem ou cor de fundo)
      const bgColor = '#000000';
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, width, height);

      // Se houver imagens, mostrar a última imagem com zoom final
      if (typeof loadedImages !== 'undefined' && loadedImages && loadedImages.length > 0) {
        const lastImg = loadedImages[loadedImages.length - 1].img;
        const lastImagePosition = (typeof backgroundImages !== 'undefined' && backgroundImages && backgroundImages.length > 0)
          ? (backgroundImages[backgroundImages.length - 1]?.position || 'center-center')
          : 'center-center';
        const pos = getImagePosition(lastImg, canvas, lastImagePosition);
        // Zoom final: manter no tamanho original (zoomProgress = 1)
        drawImageWithZoom(ctx, lastImg, pos, 1);
      }

      // NÃO renderizar logo no frame final - apenas o texto de chamada

      // Texto de chamada centralizado
      const textLines = [
        "Acesse,",
        "www.compositor.top,",
        "e venha ser top também!"
      ];

      const refSize = Math.min(width, height);
      const fontSize = Math.max(24, Math.round(refSize * 0.04));
      const lineHeight = fontSize * 1.5;
      const textAreaWidth = width * 0.8; // 80% da largura
      const textAreaX = width * 0.1; // 10% de margem de cada lado

      // Calcular altura total do texto
      const totalTextHeight = textLines.length * lineHeight;
      // Posicionar na metade superior da tela para evitar que o botão de play dificulte a leitura
      const textStartY = height * 0.25; // 25% da altura (metade superior)

      // Animação de fade in
      const fadeProgress = Math.min(timeInFrame / 0.5, 1); // Fade in em 0.5s
      const textAlpha = fadeProgress;

      ctx.save();
      ctx.globalAlpha = textAlpha;
      ctx.font = `bold ${fontSize}px Arial Black, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillStyle = "#ffffff";

      const shadowColor = '#000000e8';
      const shadowOffsetX = 3;
      const shadowOffsetY = 3;

      let currentY = textStartY;
      const centerX = textAreaX + (textAreaWidth / 2);

      for (let line of textLines) {
        // Sombra
        ctx.fillStyle = shadowColor;
        ctx.fillText(line, centerX + shadowOffsetX, currentY + shadowOffsetY);
        // Texto
        ctx.fillStyle = "#ffffff";
        ctx.fillText(line, centerX, currentY);
        currentY += lineHeight;
      }

      ctx.restore();
    }

    // Util: quebra de texto centralizado (retorna linhas)
    function wrapTextCenter(ctx, text, maxWidth) {
      return wrapTextLeft(ctx, text, maxWidth);
    }

    // Função base de renderização - adaptada para canvas existente
    // Função para renderizar textos com animações de entrada
    function renderTextsWithAnimation(ctx, canvas, composersText, phoneText, width, height, opts = {}) {
      const animationProgress = opts.animationProgress || 1;
      const currentTime = opts.currentTime || 0;

      // Easing para animação suave (mais suave para evitar travamentos)
      function easeOutCubicAnim(t) {
        // Clamp t entre 0 e 1
        t = Math.max(0, Math.min(1, t));
        return 1 - Math.pow(1 - t, 3);
      }

      // Garantir que quando animationProgress = 0, os textos estejam completamente ocultos
      const clampedProgress = Math.max(0, Math.min(1, animationProgress));
      const easedProgress = clampedProgress > 0 ? easeOutCubicAnim(clampedProgress) : 0;

      // ==== layout params based on canvas size ====
      const bands = 8;
      const bandH = height / bands;
      const logoWidthPct = 0.27;
      const compPaddingPct = 0.10;
      const phoneMaxWidthPct = 0.90;
      const refSize = Math.min(width, height);

      const phoneFontPx = Math.max(14, Math.round(refSize * 0.035));
      const titleFontPx = Math.max(20, Math.round(refSize * 0.055));
      const compFontPx = Math.max(12, Math.round(refSize * 0.028));
      const lineHeight = Math.round(Math.max(phoneFontPx, compFontPx) * 1.35);

      const blockBg = "rgba(0,0,0,0.45)";
      const textColor = opts.textColor || "#ffffff";
      const shadowOffsetX = 2;
      const shadowOffsetY = 2;
      const shadowColor = '#000000e8';

      // Renderizar logo com animação (deslizando de cima com fadeIn)
      // A logo deve começar oculta e aparecer com animação
      const logoAnimationDuration = 0.8;
      const logoAnimationProgress = Math.min(currentTime / logoAnimationDuration, 1);
      const logoEased = easeOutCubicAnim(logoAnimationProgress);

      // Tentar usar logo pré-carregada do DOM ou criar uma nova
      let logoImg = document.getElementById('logoPreview');
      if (!logoImg || !logoImg.complete) {
        // Se não houver logo pré-carregada, criar uma nova
        logoImg = new Image();
        logoImg.crossOrigin = 'anonymous';
        logoImg.src = "{{ asset('images/logo-branca-1000.svg') }}";
      }

      // Renderizar logo mesmo que ainda esteja carregando (usar dimensões padrão se necessário)
      if (logoImg) {
        const logoWidthMultiplier = 1 / 3;
        const logoW = width * logoWidthMultiplier;
        // Usar aspect ratio padrão se a imagem ainda não carregou
        const aspectRatio = (logoImg.naturalHeight && logoImg.naturalWidth)
          ? (logoImg.naturalHeight / logoImg.naturalWidth)
          : 0.1586;
        const logoH = logoW * aspectRatio;
        const is1920x1080 = (width === 1920 && height === 1080);

        let logoX, logoY;
        if (is1920x1080) {
          logoX = width * 0.05;
          logoY = logoH;
        } else {
          const band1Top = 0;
          const band1CenterY = band1Top + bandH / 2;
          logoX = width * 0.05;
          logoY = band1CenterY - logoH / 2;
        }

        // Animação: deslizar de cima e fadeIn
        // Começar completamente oculta (fora da tela acima) e aparecer
        const logoStartY = logoY - logoH * 2; // Começar acima
        const logoCurrentY = logoStartY + (logoY - logoStartY) * logoEased;
        // Opacidade começa em 0 e vai até o valor final
        const logoOpacity = logoEased * (opts.logoOpacity || 0.7);

        // Renderizar logo sempre (mesmo que ainda esteja carregando, após o início da animação)
        // A logo começa completamente oculta (alpha = 0, fora da tela) e aparece com animação
        // Após a animação (logoAnimationProgress >= 1), manter sempre visível
        if (logoAnimationProgress > 0 || logoImg.complete) {
          ctx.save();
          // Opacidade começa em 0 e vai até o valor final durante a animação
          // Após a animação, manter opacidade total
          const finalOpacity = logoAnimationProgress >= 1 ? (opts.logoOpacity || 0.7) : logoOpacity;
          ctx.globalAlpha = finalOpacity;
          ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
          ctx.shadowBlur = 10;
          ctx.shadowOffsetX = 3;
          ctx.shadowOffsetY = 3;
          // Só desenhar se a imagem estiver carregada
          if (logoImg.complete) {
            ctx.drawImage(logoImg, logoX, logoCurrentY, logoW, logoH);
          }
          ctx.restore();
        }
      }

      // Renderizar textos com animação (deslocando da esquerda com zoomIn)
      const showHit = opts.showHitText !== false;
      const showPhone = opts.showPhoneText !== false;
      const showComposers = opts.showComposersText !== false;
      const showMusicName = opts.showMusicName !== false;
      const musicName = opts.musicName || '';

      // Band 5: Title + phone
      const band5Top = (5 - 1) * bandH;
      const band5Height = bandH;
      const textAreaMargin = width * 0.10;
      const textAreaWidth = width - (textAreaMargin * 2);
      const textAreaX = textAreaMargin;

      ctx.textBaseline = "top";
      ctx.textAlign = "center";
      ctx.fillStyle = textColor;

      // Title
      ctx.font = `bold ${titleFontPx}px Arial Black, sans-serif`;
      const titleText = opts.hitText || "Esse é o seu hit!";
      const titleLines = wrapTextCenter(ctx, titleText, textAreaWidth);

      // Phone
      ctx.font = `bold ${phoneFontPx}px Arial, sans-serif`;
      const phoneMaxWidth = width * phoneMaxWidthPct;
      const phoneLines = wrapTextCenter(ctx, phoneText, phoneMaxWidth);

      const titleHeight = titleLines.length * lineHeight;
      let musicNameHeight = 0;
      let musicNameLines = [];
      if (showMusicName && musicName && showHit) {
        ctx.font = `bold ${titleFontPx + 5}px Arial Black, sans-serif`;
        musicNameLines = wrapTextCenter(ctx, musicName, textAreaWidth);
        musicNameHeight = musicNameLines.length * lineHeight + Math.round(lineHeight * 0.5);
      }
      const phoneHeight = phoneLines.length * lineHeight;
      const gapBetween = Math.round(lineHeight * 0.8);
      const totalBlockHeight = titleHeight + musicNameHeight + gapBetween + phoneHeight;
      const block5TopPos = band5Top + (band5Height - totalBlockHeight) / 2;

      if (opts.showContactBg === true && (showHit || showPhone)) {
        ctx.fillStyle = blockBg;
        ctx.fillRect(0, block5TopPos, width, totalBlockHeight);
      }

      // Animação de entrada para textos: deslocar da esquerda com zoomIn
      // Os textos começam completamente ocultos (fora da tela à esquerda) e aparecem
      // Se easedProgress = 0, textos devem estar completamente invisíveis
      const textOffsetX = easedProgress > 0 ? width * 0.5 * (1 - easedProgress) : width; // Começar completamente fora da tela
      const textScale = easedProgress > 0 ? (0.3 + (0.7 * easedProgress)) : 0; // Começar em 0 se progresso = 0
      const textAlpha = easedProgress; // Opacidade começa em 0 e vai até 1

      // Não renderizar textos se ainda não começaram a animação (completamente ocultos)
      if (easedProgress <= 0 || textAlpha <= 0) {
        // Ainda renderizar a logo mesmo que os textos estejam ocultos
        // (a logo tem sua própria animação)
        return; // Sair da função sem renderizar textos
      }

      // Title com animação
      if (showHit) {
        ctx.save();
        ctx.globalAlpha = textAlpha;
        ctx.translate(textAreaX + (textAreaWidth / 2) + textOffsetX, block5TopPos);
        ctx.scale(textScale, textScale);
        ctx.translate(-(textAreaX + (textAreaWidth / 2)), -block5TopPos);

        ctx.font = `bold ${titleFontPx}px Arial Black, sans-serif`;
        ctx.textAlign = "center";
        let titleY = block5TopPos;
        const titleCenterX = textAreaX + (textAreaWidth / 2);

        for (let line of titleLines) {
          ctx.fillStyle = shadowColor;
          ctx.fillText(line.trim(), titleCenterX + shadowOffsetX, titleY + shadowOffsetY);
          ctx.fillStyle = textColor;
          ctx.fillText(line.trim(), titleCenterX, titleY);
          titleY += lineHeight;
        }
        ctx.restore();
      }

      // Music name com animação
      if (showMusicName && musicName && showHit && musicNameLines.length > 0) {
        ctx.save();
        ctx.globalAlpha = textAlpha;
        ctx.translate(textAreaX + (textAreaWidth / 2) + textOffsetX, block5TopPos + titleHeight + Math.round(lineHeight * 0.5));
        ctx.scale(textScale, textScale);
        ctx.translate(-(textAreaX + (textAreaWidth / 2)), -(block5TopPos + titleHeight + Math.round(lineHeight * 0.5)));

        const musicNameFontPx = titleFontPx + 5;
        ctx.font = `bold ${musicNameFontPx}px Arial Black, sans-serif`;
        ctx.textAlign = "center";
        const musicNameY = block5TopPos + titleHeight + Math.round(lineHeight * 0.5);
        const musicNameCenterX = textAreaX + (textAreaWidth / 2);
        let currentY = musicNameY;

        for (let line of musicNameLines) {
          ctx.fillStyle = shadowColor;
          ctx.fillText(line.trim(), musicNameCenterX + shadowOffsetX, currentY + shadowOffsetY);
          ctx.fillStyle = textColor;
          ctx.fillText(line.trim(), musicNameCenterX, currentY);
          currentY += lineHeight;
        }
        ctx.restore();
      }

      // Phone com animação
      if (showPhone) {
        ctx.save();
        ctx.globalAlpha = textAlpha;
        ctx.translate(width / 2 + textOffsetX, block5TopPos + titleHeight + gapBetween + (showMusicName && musicName && showHit && musicNameLines.length > 0 ? musicNameHeight : 0));
        ctx.scale(textScale, textScale);
        ctx.translate(-(width / 2), -(block5TopPos + titleHeight + gapBetween + (showMusicName && musicName && showHit && musicNameLines.length > 0 ? musicNameHeight : 0)));

        ctx.font = `bold ${phoneFontPx}px Arial, sans-serif`;
        let yPhone = block5TopPos + titleHeight + gapBetween;
        if (showMusicName && musicName && showHit && musicNameLines.length > 0) {
          yPhone = block5TopPos + titleHeight + musicNameHeight + gapBetween;
        }
        for (let ln of phoneLines) {
          ctx.fillStyle = shadowColor;
          ctx.fillText(ln.trim(), width / 2 + shadowOffsetX, yPhone + shadowOffsetY);
          ctx.fillStyle = textColor;
          ctx.fillText(ln.trim(), width / 2, yPhone);
          yPhone += lineHeight;
        }
        ctx.restore();
      }

      // Composers com animação
      const compAreaTopExact = 5 * bandH;
      const compAreaBottomExact = 7 * bandH;
      const compBoxPadding = 15;
      const compBorderRadius = Math.round(Math.min(width, height) * 0.015);
      const compPadding = width * compPaddingPct;
      const compMaxWidth = width - compPadding * 2 - (compBoxPadding * 2);

      ctx.font = `bold ${compFontPx}px Arial, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = textColor;
      const compLines = wrapTextCenter(ctx, composersText, compMaxWidth);

      const nLines = compLines.length;
      const totalTextHeight = nLines * lineHeight;
      const compBlockHeight = totalTextHeight + (compBoxPadding * 2);
      const availableCompArea = compAreaBottomExact - compAreaTopExact;
      const compBlockTop = compAreaTopExact + (availableCompArea - compBlockHeight) / 2;
      const compBlockLeft = compPadding;
      const compBlockWidth = width - (compPadding * 2);

      if (showComposers && opts.showComposersBg !== false) {
        ctx.fillStyle = blockBg;
        ctx.beginPath();
        ctx.roundRect(compBlockLeft, compBlockTop, compBlockWidth, compBlockHeight, compBorderRadius);
        ctx.fill();
      }

      if (showComposers) {
        ctx.save();
        ctx.globalAlpha = textAlpha;
        ctx.translate(width / 2 + textOffsetX, compBlockTop + compBoxPadding + (lineHeight / 2));
        ctx.scale(textScale, textScale);
        ctx.translate(-(width / 2), -(compBlockTop + compBoxPadding + (lineHeight / 2)));

        ctx.fillStyle = textColor;
        ctx.font = `bold ${compFontPx}px Arial, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        const textBlockHeight = nLines * lineHeight;
        const textStartY = compBlockTop + compBoxPadding + (lineHeight / 2);

        for (let i = 0; i < compLines.length; i++) {
          const yComp = textStartY + (i * lineHeight);
          ctx.fillStyle = shadowColor;
          ctx.fillText(compLines[i].trim(), width / 2 + shadowOffsetX, yComp + shadowOffsetY);
          ctx.fillStyle = textColor;
          ctx.fillText(compLines[i].trim(), width / 2, yComp);
        }

        ctx.textBaseline = "top";
        ctx.restore();
      }
    }

    async function renderImagemFull(ctx, canvas, composersText, phoneText, width, height, opts = {}) {
      // ==== layout params based on canvas size ====
      const bands = 8;
      const bandH = height / bands; // height of each band

      const logoWidthPct = 0.27;            // logo width = 27% canvas width
      const compPaddingPct = 0.10;          // padding lateral para compositores
      const phoneMaxWidthPct = 0.90;        // telefone pode ocupar 90% da largura

      // Usar a menor dimensão para calcular tamanhos de fonte proporcionais
      const refSize = Math.min(width, height);

      // font sizes (proportional to reference size) — ensure minimum sizes for legibility
      const phoneFontPx = Math.max(14, Math.round(refSize * 0.035)); // phone font
      const titleFontPx = Math.max(20, Math.round(refSize * 0.055)); // "Esse é o seu hit!" larger
      const compFontPx = Math.max(12, Math.round(refSize * 0.028));  // composers font

      // lineHeight (same for phone and composers) — use a multiplier of the max font
      const lineHeight = Math.round(Math.max(phoneFontPx, compFontPx) * 1.35);

      // colors
      const blockBg = "rgba(0,0,0,0.45)";
      const textColor = opts.textColor || "#ffffff";
      const shadowOffsetX = 2;
      const shadowOffsetY = 2;
      const shadowColor = '#000000e8';

      // Background
      if (opts.backgroundColor) {
        ctx.fillStyle = opts.backgroundColor;
        ctx.fillRect(0, 0, width, height);
      }

      // Função interna para desenhar todos os textos
      const drawAllTexts = () => {
        // Verificar opções de exibição
        const showHit = opts.showHitText !== false;
        const showPhone = opts.showPhoneText !== false;
        const showComposers = opts.showComposersText !== false;

        // --- Band 5: Title + phone
        const band5Top = (5 - 1) * bandH; // top of band 5
        const band5Height = bandH;

        // prepare phone/title lines
        ctx.textBaseline = "top";
        ctx.textAlign = "center";
        ctx.fillStyle = textColor;

        // Área delimitada para título e nome da música (10% de margem de cada lado = 80% da largura)
        const textAreaMargin = width * 0.10; // 10% de cada lado
        const textAreaWidth = width - (textAreaMargin * 2); // 80% da largura total
        const textAreaX = textAreaMargin; // Posição X inicial da área

        // Title (bigger) - com quebra de linha se necessário
        ctx.font = `bold ${titleFontPx}px Arial Black, sans-serif`;
        const titleText = opts.hitText || "Esse é o seu hit!";
        const titleLines = wrapTextCenter(ctx, titleText, textAreaWidth);

        // Phone: compute lines with max width
        ctx.font = `bold ${phoneFontPx}px Arial, sans-serif`;
        const phoneMaxWidth = width * phoneMaxWidthPct;
        const phoneLines = wrapTextCenter(ctx, phoneText, phoneMaxWidth);

        // Calculate total height needed for title + music name + gap + phone lines
        const titleHeight = titleLines.length * lineHeight;
        const showMusicName = opts.showMusicName !== false;
        const musicName = opts.musicName || '';
        // showHit já foi declarado acima na linha 1501
        // Calcular altura do nome da música com quebra de linha
        let musicNameHeight = 0;
        let musicNameLines = [];
        if (showMusicName && musicName && showHit) {
          ctx.font = `bold ${titleFontPx + 5}px Arial Black, sans-serif`;
          musicNameLines = wrapTextCenter(ctx, musicName, textAreaWidth);
          // Aumentar espaçamento entre título e nome da música
          musicNameHeight = musicNameLines.length * lineHeight + Math.round(lineHeight * 0.5);
        }
        const phoneHeight = phoneLines.length * lineHeight;
        // Aumentar espaçamento entre elementos para melhor legibilidade
        const gapBetween = Math.round(lineHeight * 0.8);

        // Ajustar gap se tiver nome da música
        const finalGap = (showMusicName && musicName && showHit) ? gapBetween : gapBetween;

        const totalBlockHeight = titleHeight + musicNameHeight + finalGap + phoneHeight;

        // we want this block centered vertically inside band5
        const block5TopPos = band5Top + (band5Height - totalBlockHeight) / 2;

        // draw block5 background across full width (semi-transparent) - only if opts.showContactBg
        if (opts.showContactBg === true && (showHit || showPhone)) {
          ctx.fillStyle = blockBg;
          ctx.fillRect(0, block5TopPos, width, totalBlockHeight);
        }

        // draw title (centered) with shadow - only if showHitText
        // Renderizar linha por linha dentro da área delimitada
        if (showHit) {
          ctx.font = `bold ${titleFontPx}px Arial Black, sans-serif`;
          ctx.textAlign = "center";
          let titleY = block5TopPos;
          const titleCenterX = textAreaX + (textAreaWidth / 2); // Centro da área delimitada

          for (let line of titleLines) {
            ctx.fillStyle = shadowColor;
            ctx.fillText(line.trim(), titleCenterX + shadowOffsetX, titleY + shadowOffsetY);
            ctx.fillStyle = textColor;
            ctx.fillText(line.trim(), titleCenterX, titleY);
            titleY += lineHeight;
          }
        }

        // draw music name below title - only if showMusicName
        // Renderizar linha por linha dentro da área delimitada
        // showMusicName e musicName já foram declarados acima na linha 1525-1526
        if (showMusicName && musicName && showHit && musicNameLines.length > 0) {
          const musicNameFontPx = titleFontPx + 5; // 5px maior que o título
          ctx.font = `bold ${musicNameFontPx}px Arial Black, sans-serif`;
          ctx.textAlign = "center";
          // Aumentar espaçamento entre título e nome da música
          const musicNameY = block5TopPos + titleHeight + Math.round(lineHeight * 0.5);
          const musicNameCenterX = textAreaX + (textAreaWidth / 2); // Centro da área delimitada
          let currentY = musicNameY;

          for (let line of musicNameLines) {
            ctx.fillStyle = shadowColor;
            ctx.fillText(line.trim(), musicNameCenterX + shadowOffsetX, currentY + shadowOffsetY);
            ctx.fillStyle = textColor;
            ctx.fillText(line.trim(), musicNameCenterX, currentY);
            currentY += lineHeight;
          }
        }

        // draw phone lines centered, below title (or music name) with gap - only if showPhoneText
        if (showPhone) {
          ctx.font = `bold ${phoneFontPx}px Arial, sans-serif`;
          // Ajustar posição Y baseado se tem música ou não
          // Usar musicNameHeight (altura total com múltiplas linhas) em vez de musicNameFontPx
          let yPhone = block5TopPos + titleHeight + gapBetween;
          if (showMusicName && musicName && showHit && musicNameLines.length > 0) {
            // Usar musicNameHeight que já considera múltiplas linhas
            yPhone = block5TopPos + titleHeight + musicNameHeight + gapBetween;
          }
          for (let ln of phoneLines) {
            ctx.fillStyle = shadowColor;
            ctx.fillText(ln.trim(), width / 2 + shadowOffsetX, yPhone + shadowOffsetY);
            ctx.fillStyle = textColor;
            ctx.fillText(ln.trim(), width / 2, yPhone);
            yPhone += lineHeight;
          }
        }

        // --- Composers block spanning bands 6 & 7
        const compAreaTopExact = 5 * bandH; // top of band6
        const compAreaBottomExact = 7 * bandH; // bottom of band7

        // Padding de 15px em todos os lados do container dos compositores
        const compBoxPadding = 15;
        const compBorderRadius = Math.round(Math.min(width, height) * 0.015); // Bordas arredondadas proporcionais

        // Prepare composers lines using padding lateral = 10% width
        const compPadding = width * compPaddingPct;
        const compMaxWidth = width - compPadding * 2 - (compBoxPadding * 2);

        ctx.font = `bold ${compFontPx}px Arial, sans-serif`;
        ctx.textAlign = "center";
        ctx.fillStyle = textColor;
        const compLines = wrapTextCenter(ctx, composersText, compMaxWidth);

        // compute total text height
        const nLines = compLines.length;
        const totalTextHeight = nLines * lineHeight;

        // Calculate block dimensions with padding
        const compBlockHeight = totalTextHeight + (compBoxPadding * 2);

        // Center the block vertically in bands 6-7 area
        const availableCompArea = compAreaBottomExact - compAreaTopExact;
        const compBlockTop = compAreaTopExact + (availableCompArea - compBlockHeight) / 2;
        const compBlockLeft = compPadding;
        const compBlockWidth = width - (compPadding * 2);

        // draw composers block background (semi-transparent) with rounded corners - only if showComposers and opts.showComposersBg
        if (showComposers && opts.showComposersBg !== false) {
          ctx.fillStyle = blockBg;
          ctx.beginPath();
          ctx.roundRect(compBlockLeft, compBlockTop, compBlockWidth, compBlockHeight, compBorderRadius);
          ctx.fill();
        }

        // draw composer lines centered within the block with shadow - only if showComposers
        if (showComposers) {
          ctx.fillStyle = textColor;
          ctx.font = `bold ${compFontPx}px Arial, sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";

          // Calcular posição Y para centralizar verticalmente no box
          // O texto total deve ficar centralizado entre padding top e padding bottom
          const textBlockHeight = nLines * lineHeight;
          const textStartY = compBlockTop + compBoxPadding + (lineHeight / 2);

          for (let i = 0; i < compLines.length; i++) {
            const yComp = textStartY + (i * lineHeight);
            ctx.fillStyle = shadowColor;
            ctx.fillText(compLines[i].trim(), width / 2 + shadowOffsetX, yComp + shadowOffsetY);
            ctx.fillStyle = textColor;
            ctx.fillText(compLines[i].trim(), width / 2, yComp);
          }

          // Restaurar textBaseline para não afetar outros elementos
          ctx.textBaseline = "top";
        }
      };

      // Função interna para desenhar logo
      const drawLogo = (logoImg) => {
        // Logo = 33.33% da largura do canvas em todas as resoluções
        const logoWidthMultiplier = 1 / 3; // 33.33%

        const logoW = width * logoWidthMultiplier;
        const logoH = logoW * (logoImg.height / logoImg.width);

        // Detectar resolução 1920x1080
        const is1920x1080 = (width === 1920 && height === 1080);

        // Calcular posição da logo
        let logoX, logoY;

        if (is1920x1080) {
          // Para 1920x1080: margem de topo = altura da logo
          logoX = width * 0.05; // margem esquerda padrão (5%)
          logoY = logoH; // margem de topo = altura da logo
        } else {
          // Para outras resoluções: centralizar na banda 1
          const band1Top = 0;
          const band1CenterY = band1Top + bandH / 2;
          logoX = width * 0.05; // margem esquerda padrão (5%)
          logoY = band1CenterY - logoH / 2;
        }

        ctx.save();
        // Aplicar opacidade se definida
        if (opts.logoOpacity !== undefined) {
          ctx.globalAlpha = opts.logoOpacity;
        }
        // Adicionar sombra ao redor da logo para destacar em fundos brancos
        ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetX = 3;
        ctx.shadowOffsetY = 3;
        ctx.drawImage(logoImg, logoX, logoY, logoW, logoH);
        ctx.restore();
      };

      // Prepare logo image - usar arquivo SVG diretamente
      return new Promise((resolve, reject) => {
        const logoImg = new Image();
        logoImg.crossOrigin = 'anonymous';

        logoImg.onload = () => {
          try {
            // 1) Draw logo
            drawLogo(logoImg);
            // 2) Draw all texts
            drawAllTexts();
            resolve(canvas);
          } catch (err) {
            reject(err);
          }
        };

        logoImg.onerror = (e) => {
          console.error("Erro carregando logo SVG", e);
          // Try fallback (SVG string)
          const fallbackImg = new Image();
          fallbackImg.onload = () => {
            try {
              // 1) Draw fallback logo
              drawLogo(fallbackImg);
              // 2) Draw all texts
              drawAllTexts();
              resolve(canvas);
            } catch (err) {
              reject(err);
            }
          };
          fallbackImg.onerror = (err) => {
            // Even if logo fails, still draw texts
            console.error("Erro carregando logo fallback", err);
            try {
              drawAllTexts();
              resolve(canvas);
            } catch (e) {
              reject(e);
            }
          };
          fallbackImg.src = svgToDataUrl(SVG_LOGO_STRING);
        };

        // Carregar logo SVG diretamente do arquivo
        logoImg.src = "{{ asset('images/logo-branca-1000.svg') }}";
      });
    }

    // Tipos de transição disponíveis
    // Tipos de transição em português
    const transitionTypes = [
      { value: 'none', label: 'Sem Transição' },
      { value: 'fade', label: 'Dissolver' },
      { value: 'slideLeft', label: 'Slide ← Esquerda' },
      { value: 'slideRight', label: 'Slide → Direita' },
      { value: 'slideUp', label: 'Slide ↑ Cima' },
      { value: 'slideDown', label: 'Slide ↓ Baixo' },
      { value: 'zoomIn', label: 'Zoom In (Aproximar)' },
      { value: 'zoomOut', label: 'Zoom Out (Afastar)' },
      { value: 'wipeLeft', label: 'Wipe ← Esquerda' },
      { value: 'wipeRight', label: 'Wipe → Direita' }
    ];

    // Opções de duração (1s até 4s com incrementos de 0.10s)
    const durationOptions = [];
    for (let i = 1.0; i <= 4.0; i += 0.1) {
      const seconds = Math.round(i * 10) / 10;
      durationOptions.push({
        value: seconds,
        label: seconds === 1 ? '1s' : seconds.toFixed(1) + 's'
      });
    }

    // Opções de posição
    const positionOptions = [
      { value: 'top-left', label: '↖ Topo Esquerda' },
      { value: 'top-center', label: '↑ Topo Centro' },
      { value: 'top-right', label: '↗ Topo Direita' },
      { value: 'center-left', label: '← Centro Esquerda' },
      { value: 'center-center', label: '⊙ Centro' },
      { value: 'center-right', label: '→ Centro Direita' },
      { value: 'bottom-left', label: '↙ Inferior Esquerda' },
      { value: 'bottom-center', label: '↓ Inferior Centro' },
      { value: 'bottom-right', label: '↘ Inferior Direita' }
    ];

    // Função para gerar cor aleatória para a timeline (sem repetições)
    function generateRandomColor(excludeColors = []) {
      const colors = [
        '#8B4513', '#9ACD32', '#228B22', '#000000', '#FF0000',
        '#FFA500', '#4169E1', '#9370DB', '#FF1493', '#00CED1',
        '#32CD32', '#FFD700', '#DC143C', '#8B008B', '#2E8B57',
        '#FF6347', '#4682B4', '#DDA0DD', '#F0E68C', '#20B2AA'
      ];
      const availableColors = colors.filter(c => !excludeColors.includes(c));
      if (availableColors.length === 0) {
        // Se todas as cores foram usadas, retornar uma aleatória
        return colors[Math.floor(Math.random() * colors.length)];
      }
      return availableColors[Math.floor(Math.random() * availableColors.length)];
    }

    // Mapa para armazenar cores das imagens na timeline
    const imageTimelineColors = new Map();

    // Array para armazenar imagens e suas transições
    let backgroundImages = [];

    // Variável para controlar o carrossel
    let currentCarouselIndex = 0;

    // Gerar ou obter browser ID único
    function getBrowserId() {
      let browserId = localStorage.getItem('video_browser_id');
      if (!browserId) {
        browserId = 'browser_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        localStorage.setItem('video_browser_id', browserId);
      }
      return browserId;
    }

    // Mensagens motivacionais removidas

    // Função para atualizar contagem total de vídeos
    async function loadVideoCount() {
      try {
        const response = await fetch('/api/video/count', {
          method: 'GET',
          headers: {
            'Accept': 'application/json'
          },
          credentials: 'same-origin'
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            updateVideoCountHeader(data.total_count);
          }
        }
      } catch (e) {
      }
    }

    // Efeitos de transição para mensagem motivacional
    const transitionEffects = [
      { transform: 'translateY(0)', opacity: 1 },
      { transform: 'translateY(-5px)', opacity: 0.8 },
      { transform: 'scale(1.05)', opacity: 1 },
      { transform: 'rotate(2deg)', opacity: 1 },
      { transform: 'translateX(5px)', opacity: 1 },
      { transform: 'scale(0.95)', opacity: 0.9 }
    ];

    function applyRandomTransition(element) {
      if (!element) return;

      const randomEffect = transitionEffects[Math.floor(Math.random() * transitionEffects.length)];
      const duration = 300 + Math.random() * 200; // 300-500ms
      const easing = ['ease', 'ease-in', 'ease-out', 'ease-in-out', 'cubic-bezier(0.4, 0, 0.2, 1)'][Math.floor(Math.random() * 5)];

      // Aplicar transição
      element.style.transition = `all ${duration}ms ${easing}`;
      element.style.transform = randomEffect.transform;
      element.style.opacity = randomEffect.opacity;

      // Voltar ao normal após a transição
      setTimeout(() => {
        element.style.transform = 'translateY(0) scale(1) rotate(0) translateX(0)';
        element.style.opacity = '1';
      }, duration);
    }

    function updateVideoCountHeader(totalCount) {
      const headerContainer = document.getElementById('videoCountHeader');
      const totalCountEl = document.getElementById('totalVideoCount');
      // Mensagem motivacional removida - não é mais usada
      // const messageEl = document.getElementById('motivationalMessage');
      const iconEl = document.getElementById('videoCountIcon');

      if (headerContainer && totalCountEl) {
        headerContainer.style.display = 'flex';

        // Formatar número com zeros à esquerda (5 dígitos)
        const formattedCount = String(totalCount).padStart(5, '0');
        const oldCount = parseInt(totalCountEl.textContent) || 0;
        totalCountEl.textContent = formattedCount;

        // Mensagem motivacional removida

        // Aumentar ícone quando contagem aumenta
        if (iconEl && totalCount > oldCount) {
          iconEl.style.transform = 'scale(2)';
          iconEl.style.transition = 'transform 0.3s ease';
          setTimeout(() => {
            iconEl.style.transform = 'scale(1)';
          }, 300);
        }
      }
    }

    // Função para gerar PNG da prévia usando a nova função base
    async function generatePreviewPNG() {
      const dimensions = getVideoDimensions();
      const thumb = document.getElementById('thumb');
      const previewSizeInfo = document.getElementById('previewSizeInfo');

      // Salvar HTML original na primeira vez
      if (!thumbOriginalHTML) {
        thumbOriginalHTML = thumb.innerHTML;
      }

      // Atualizar texto informativo
      previewSizeInfo.innerHTML = `<i class="fas fa-eye"></i> <i class="fas fa-ruler-combined"></i> Tamanho: ${dimensions.width}x${dimensions.height}`;

      // Obter dados reais do formulário
      const compostoresRaw = compInput ? compInput.value || '' : '';
      const composersText = compostoresRaw.replace(/,\s*/g, ' / ') || 'Digite os compositores acima';
      const countryCode = document.getElementById('countryCode-telefone')?.textContent || '+55';
      const telefone = telefoneInput ? telefoneInput.value.trim() || '(99) 99999-9999' : '(99) 99999-9999';

      // Obter textos personalizáveis
      const hitTextInput = document.getElementById('hitTextInput');
      const phoneTextPrefixInput = document.getElementById('phoneTextPrefix');
      const musicNameInput = document.getElementById('musicNameInput');
      const hitText = hitTextInput ? hitTextInput.value.trim() || 'Esse é o seu hit!' : 'Esse é o seu hit!';
      const phonePrefix = phoneTextPrefixInput ? phoneTextPrefixInput.value.trim() || 'Chama no PV' : 'Chama no PV';
      const phoneText = `${phonePrefix} ${countryCode} ${telefone}`;
      const musicName = musicNameInput ? musicNameInput.value.trim() : '';

      // Obter opções de exibição de textos
      const showHitText = document.getElementById('showHitText')?.checked !== false;
      const showMusicName = document.getElementById('showMusicName')?.checked !== false;
      const showPhoneText = document.getElementById('showPhoneText')?.checked !== false;
      const showComposersText = document.getElementById('showComposersText')?.checked !== false;

      // Criar canvas
      const canvas = document.createElement('canvas');
      canvas.width = dimensions.width;
      canvas.height = dimensions.height;
      const ctx = canvas.getContext('2d');

      // Obter cor de fundo do formulário
      const backgroundColorInput = document.getElementById('backgroundColor');
      const backgroundColor = backgroundColorInput ? backgroundColorInput.value : '#0b1220';

      // Verificar se há imagem de fundo selecionada
      const selectedBackgroundType = document.querySelector('input[name="backgroundType"]:checked')?.value || 'color';
      const hasBackgroundImages = backgroundImages && backgroundImages.length > 0;

      // Renderizar usando a nova função base
      try {
        // Se houver imagem de fundo, desenhar primeiro (usa primeira imagem do array)
        if (selectedBackgroundType === 'image' && hasBackgroundImages) {
          // Preencher com cor de fundo primeiro (fallback)
          ctx.fillStyle = backgroundColor;
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          // Carregar e desenhar primeira imagem de fundo
          const bgImg = await fileToImage(backgroundImages[0].file);
          const firstImagePosition = backgroundImages[0].position || 'center-center';
          const pos = getImagePosition(bgImg, canvas, firstImagePosition);
          ctx.drawImage(bgImg, pos.drawX, pos.drawY, pos.drawWidth, pos.drawHeight);

          // Renderizar elementos sem preencher o fundo novamente
          await renderImagemFull(ctx, canvas, composersText, phoneText, dimensions.width, dimensions.height, {
            backgroundColor: null, // Não preencher fundo, já temos a imagem
            logoOpacity: 0.7,
            showContactBg: false,
            showComposersBg: true,
            hitText: hitText,
            showHitText: showHitText,
            showPhoneText: showPhoneText,
            showComposersText: showComposersText,
            musicName: musicName,
            showMusicName: showMusicName
          });
        } else {
          // Sem imagem, usar cor de fundo
          await renderImagemFull(ctx, canvas, composersText, phoneText, dimensions.width, dimensions.height, {
            backgroundColor: backgroundColor,
            logoOpacity: 0.7,
            showContactBg: false,
            showComposersBg: true,
            hitText: hitText,
            showHitText: showHitText,
            showPhoneText: showPhoneText,
            showComposersText: showComposersText,
            musicName: musicName,
            showMusicName: showMusicName
          });
        }

        // Calcular tamanho proporcional para a prévia
        // Ocupar toda a largura da coluna com margem de 20px de cada lado
        const previewContainer = thumb.parentElement;
        const containerWidth = previewContainer ? previewContainer.clientWidth : 440;
        const maxPreviewWidth = containerWidth - 40; // 20px de margem de cada lado
        const aspectRatio = dimensions.width / dimensions.height;

        let previewWidth, previewHeight;

        // Sempre usar a largura máxima disponível e calcular altura proporcional
        previewWidth = maxPreviewWidth;
        previewHeight = previewWidth / aspectRatio;

        // Criar imagem PNG e substituir conteúdo do thumb
        const img = document.createElement('img');
        img.src = canvas.toDataURL('image/png');
        img.style.width = previewWidth + 'px';
        img.style.height = previewHeight + 'px';
        img.style.objectFit = 'contain';
        img.style.display = 'block';

        // Limpar conteúdo anterior e adicionar imagem
        thumb.innerHTML = '';
        thumb.style.width = previewWidth + 'px';
        thumb.style.height = previewHeight + 'px';
        thumb.appendChild(img);
      } catch (err) {
        console.error('Erro ao gerar prévia PNG:', err);
        throw err;
      }
    }

    // Função para atualizar a prévia estática (sempre usando PNG)
    async function updatePreviewSize() {
      try {
        await generatePreviewPNG();
      } catch (err) {
        console.error('Erro ao gerar prévia PNG:', err);
        const thumb = document.getElementById('thumb');
        const previewSizeInfo = document.getElementById('previewSizeInfo');
        const dimensions = getVideoDimensions();
        if (previewSizeInfo) {
          previewSizeInfo.innerHTML = `<i class="fas fa-eye"></i> <i class="fas fa-ruler-combined"></i> Tamanho: ${dimensions.width}x${dimensions.height}`;
        }
        if (thumb && thumbOriginalHTML) {
          thumb.innerHTML = thumbOriginalHTML;
          const logoPreviewEl = document.getElementById('logoPreview');
          if (logoPreviewEl) {
            logoPreviewEl.style.width = '50%';
            logoPreviewEl.style.height = '100%';
            logoPreviewEl.style.objectFit = 'contain';
            logoPreviewEl.style.opacity = '0.7';
            logoPreviewEl.style.paddingLeft = '20px';
            logoPreviewEl.style.position = 'absolute';
            logoPreviewEl.style.filter = 'drop-shadow(3px 3px 10px rgba(0,0,0,0.9))';
          }
        }
      }
    }

    // Mostrar/ocultar campos personalizados e atualizar preview
    socialFormatSelect.addEventListener('change', () => {
      customFormatContainer.style.display = socialFormatSelect.value === 'custom' ? 'block' : 'none';
      updatePreviewSize();
    });

    // Atualizar preview quando dimensões personalizadas mudarem
    customWidthInput.addEventListener('input', () => {
      if (socialFormatSelect.value === 'custom') {
        updatePreviewSize();
      }
    });

    customHeightInput.addEventListener('input', () => {
      if (socialFormatSelect.value === 'custom') {
        updatePreviewSize();
      }
    });

    // Atualizar preview inicial
    updatePreviewSize();

    // Elementos do player de áudio
    const audioPlayerContainer = document.getElementById('audioPlayerContainer');
    const audioPlayer = document.getElementById('audioPlayer');
    const playPauseBtn = document.getElementById('playPauseBtn');
    const audioSeekBar = document.getElementById('audioSeekBar');
    const currentTimeEl = document.getElementById('currentTime');
    const durationEl = document.getElementById('duration');

    // Ícone padrão SVG (não precisa de upload)
    const defaultIconSVG = `<svg width="42" height="36" viewBox="0 0 42 36" fill="none" xmlns="http://www.w3.org/2000/svg">
<path fill-rule="evenodd" clip-rule="evenodd" d="M18.9615 0.0365102C15.2915 0.42415 11.7282 2.19696 8.65714 5.16304C7.19798 6.57239 6.09116 8.03423 5.41393 9.44654C3.82777 12.7544 3.32053 15.2126 3.31983 19.594L3.31954 21.4704L3.05908 21.623C2.69497 21.8364 2.26335 22.3314 2.12528 22.6938C1.98925 23.0509 1.98995 23.0502 1.56963 23.1869C0.919367 23.3983 0.376589 23.9366 0.141173 24.6036L0.00135745 24.9998L0.0001334 28.832C-0.00103173 32.5351 0.00293009 32.6761 0.117579 33.0165C0.272426 33.4761 0.451041 33.7523 0.781939 34.0435C1.09198 34.3165 1.45224 34.4992 1.87035 34.5957C2.10157 34.6491 2.1815 34.6994 2.25222 34.8362C2.43072 35.1813 2.84329 35.5514 3.27568 35.7541L3.69821 35.9521L5.85371 35.9704C7.25694 35.9823 8.08249 35.9671 8.21928 35.9269C8.50154 35.8438 8.96235 35.4286 9.09407 35.1387C9.19555 34.9153 9.20097 34.5893 9.20219 28.64C9.20347 22.3861 9.2033 22.3762 9.08102 22.1444C8.90695 21.8144 8.70025 21.6128 8.36516 21.4457C8.07679 21.302 8.0575 21.3005 6.54761 21.3005C5.26252 21.3005 5.01627 21.287 4.98877 21.2153C4.93797 21.0829 5.05338 18.963 5.15381 18.1838C5.58287 14.8554 6.83621 11.8376 8.7225 9.5909C11.2323 6.60152 15.0686 4.58461 19.0348 4.16936C19.8878 4.08005 22.0194 4.12922 22.8355 4.25703C23.668 4.38741 24.8762 4.69647 25.7193 4.99468C27.3111 5.55779 29.431 6.81532 30.5546 7.86295C30.6186 7.92272 30.7544 8.03615 30.8563 8.11509C31.0451 8.26131 32.1563 9.48919 32.482 9.91137C33.4567 11.1751 34.1195 12.3809 34.7148 13.9735C35.4493 15.9387 35.8511 18.0171 35.9255 20.2373L35.9612 21.3005L34.6561 21.3011C33.4118 21.3016 33.3372 21.308 33.0592 21.4375C32.7414 21.5854 32.4211 21.91 32.295 22.2119C32.2287 22.3706 32.2151 23.4804 32.2162 28.6536C32.2174 34.5808 32.2229 34.9155 32.3239 35.1365C32.4584 35.4311 32.7591 35.7311 33.0596 35.8705C33.2728 35.9694 33.4711 35.9788 35.3938 35.9799C37.6686 35.9813 37.8396 35.9623 38.3746 35.6494C38.6306 35.4997 39.121 34.995 39.2191 34.7804C39.2586 34.694 39.3687 34.6364 39.5887 34.5872C40.4121 34.4029 41.0223 33.8431 41.3008 33.0165C41.4154 32.6764 41.4194 32.5333 41.4194 28.8478C41.4194 25.1316 41.4162 25.0217 41.2974 24.6598C41.0747 23.9814 40.48 23.3757 39.8465 23.182C39.4322 23.0554 39.4301 23.0535 39.2931 22.6938C39.088 22.1555 38.494 21.6094 37.907 21.4195L37.6859 21.348L37.7322 20.6106C37.7963 19.588 37.7766 17.3866 37.6963 16.5817C37.427 13.886 36.7856 11.5827 35.6979 9.40524C34.5029 7.01322 32.8246 5.01967 30.7002 3.46876C28.3762 1.77215 25.4547 0.555695 22.6608 0.121275C21.9558 0.0116938 19.6883 -0.0402722 18.9615 0.0365102ZM18.3731 21.149L18.175 21.3471V28.4078V35.4685L18.3731 35.6666C18.5421 35.8357 18.6112 35.8647 18.845 35.8647C19.0787 35.8647 19.1478 35.8357 19.3168 35.6666L19.5149 35.4685V28.4078V21.3471L19.3168 21.149C19.1478 20.98 19.0787 20.951 18.845 20.951C18.6112 20.951 18.5421 20.98 18.3731 21.149ZM13.9467 22.1245C13.8801 22.1569 13.7818 22.2574 13.7283 22.348C13.6391 22.499 13.631 23.0034 13.631 28.3787C13.631 33.7471 13.6392 34.2586 13.728 34.4088C13.7813 34.4992 13.8874 34.6016 13.9637 34.6363C14.2987 34.7889 14.7776 34.6521 14.9077 34.3668C14.9518 34.27 14.9709 32.458 14.9709 28.3704C14.9709 23.0098 14.9627 22.4988 14.8739 22.3485C14.8205 22.2582 14.7144 22.1558 14.6381 22.1211C14.4678 22.0435 14.1101 22.0453 13.9467 22.1245ZM15.9263 23.3628L15.7282 23.5609V28.4078V33.2548L15.9263 33.4529C16.0864 33.6129 16.1696 33.6509 16.3605 33.6509C16.6674 33.6509 16.8511 33.5635 16.9711 33.3602C17.0595 33.2106 17.0681 32.7706 17.0681 28.4078C17.0681 24.045 17.0595 23.605 16.9711 23.4554C16.8511 23.2522 16.6674 23.1647 16.3605 23.1647C16.1696 23.1647 16.0864 23.2027 15.9263 23.3628ZM20.8793 23.2314C20.8126 23.2638 20.7144 23.3643 20.6608 23.4549C20.572 23.6052 20.5635 24.0394 20.5635 28.4078C20.5635 32.7706 20.5722 33.2106 20.6605 33.3602C20.7806 33.5635 20.9643 33.6509 21.2712 33.6509C21.462 33.6509 21.5453 33.6129 21.7054 33.4529L21.9034 33.2548V28.4078V23.5609L21.7054 23.3628C21.5387 23.1961 21.4671 23.1654 21.2539 23.1687C21.1145 23.1708 20.9459 23.199 20.8793 23.2314ZM24.6314 23.2645C24.5457 23.3176 24.4474 23.423 24.4129 23.4987C24.3698 23.5933 24.3502 25.137 24.3502 28.4455V33.2548L24.5483 33.4529C24.7099 33.6145 24.7909 33.6509 24.9881 33.6509C25.2909 33.6509 25.5303 33.5303 25.6205 33.3321C25.6727 33.2177 25.6901 31.9747 25.6901 28.3701V23.5609L25.492 23.3628C25.3267 23.1974 25.2521 23.165 25.0406 23.1663C24.9011 23.1671 24.7171 23.2113 24.6314 23.2645ZM29.0341 25.5183L28.836 25.7164V28.4952V31.2741L29.0341 31.4721C29.2031 31.6412 29.2722 31.6702 29.5059 31.6702C29.7397 31.6702 29.8088 31.6412 29.9778 31.4721L30.1759 31.2741V28.4952V25.7164L29.9778 25.5183C29.8088 25.3492 29.7397 25.3202 29.5059 25.3202C29.2722 25.3202 29.2031 25.3492 29.0341 25.5183ZM11.5582 25.9112C11.4916 25.9436 11.3933 26.0441 11.3397 26.1347C11.2536 26.2806 11.2425 26.5466 11.2425 28.4663V30.6332L11.4405 30.8313C11.6006 30.9914 11.6839 31.0294 11.8747 31.0294C12.1816 31.0294 12.3653 30.9419 12.4854 30.7387C12.5711 30.5936 12.5824 30.3272 12.5824 28.4453C12.5824 27.0384 12.5609 26.269 12.5192 26.1773C12.3899 25.8938 11.8833 25.7534 11.5582 25.9112ZM22.7435 25.9112C22.6769 25.9436 22.5786 26.0441 22.525 26.1347C22.4389 26.2806 22.4277 26.5466 22.4277 28.4663V30.6332L22.6258 30.8313C22.7881 30.9936 22.868 31.0294 23.0683 31.0294C23.354 31.0294 23.615 30.8928 23.7044 30.6966C23.7917 30.5051 23.7917 26.3688 23.7044 26.1773C23.5752 25.8938 23.0686 25.7534 22.7435 25.9112ZM26.6869 25.9259C26.3991 26.0853 26.3935 26.1332 26.3912 28.428C26.3894 30.3284 26.4003 30.5933 26.4862 30.7387C26.6503 31.0165 27.067 31.1162 27.4103 30.9598C27.7209 30.8183 27.7291 30.7524 27.7291 28.4049V26.2407L27.531 26.0426C27.3654 25.8769 27.2915 25.8449 27.0795 25.8466C26.9401 25.8477 26.7635 25.8834 26.6869 25.9259Z" fill="white"/>
</svg>`;

    const defaultLogoSVG = `<svg width="247" height="115" viewBox="0 0 247 115" fill="none" xmlns="http://www.w3.org/2000/svg">
<g filter="url(#filter0_d_4486_1323)">
<path d="M58.8286 1.50397C59.0856 1.08808 59.5777 0.57603 59.9218 0.366171C60.7223 -0.121889 61.9857 -0.12209 62.7858 0.365768C63.1298 0.575425 63.8519 1.27818 64.3905 1.92731C66.3795 4.32447 69.1905 6.86919 72.9835 9.70623C77.8345 13.3345 78.2199 13.6547 80.7507 16.1595C84.1012 19.4749 86.0536 22.5621 87.1775 26.3206C87.8954 28.721 88.0726 32.871 87.5723 35.5643C86.6955 40.2848 84.6683 44.7598 81.5099 48.9461C79.9468 51.0181 76.3632 54.6295 75.1077 55.3979C74.3902 55.8372 74.3176 55.8451 73.8477 55.5373C73.0365 55.0056 73.0635 54.9442 75.6369 51.4753C79.5625 46.1835 81.6083 41.3317 81.9431 36.5199C82.3965 30.0053 77.9806 22.6137 71.307 18.7159C69.8414 17.8601 66.0045 16.3121 65.3485 16.3121C64.9967 16.3121 64.985 17.3987 65.0429 44.888C65.1122 77.8894 65.0907 78.5266 63.7503 82.7373C60.8366 91.8899 51.9649 98.6703 42.3035 99.1282C40.3827 99.1282 38.159 98.2594 36.9061 96.5054L35.8837 94.9775C34.7858 93.4357 33.9619 89.5155 33.9889 85.9629C34.0337 80.1084 35.8851 75.3642 39.582 71.6325C41.1223 70.0776 41.6856 69.6591 43.3114 68.8618C45.7584 67.6617 47.1619 67.3146 49.5528 67.3184C52.682 67.3233 55.6702 68.2758 57.3678 69.8093C57.8131 70.2117 58.2119 70.5409 58.2538 70.5409C58.2959 70.5409 58.3373 67.1162 58.3457 62.9307C58.3597 56.1059 58.334 55.4659 58.0976 56.7299C57.7285 58.7017 56.8392 60.3937 55.5129 61.6482C51.3331 65.6014 44.5898 64.8186 41.4884 60.0203C39.8888 57.5451 39.6106 53.9618 40.8183 51.386C42.5547 47.6829 46.5482 45.5283 50.5184 46.1526C54.3993 46.7631 57.418 49.666 58.1141 53.4572C58.2933 54.4329 58.347 48.8232 58.3532 28.4879L58.3611 2.26035L58.8286 1.50397Z" fill="white"/>
<path fill-rule="evenodd" clip-rule="evenodd" d="M26.6969 24.6688C22.4961 25.7721 18.9394 29.2391 17.6429 33.4944C17.1258 35.1918 17.0702 38.3828 17.5262 40.1843C18.543 44.2014 21.7595 47.6955 25.7279 49.0939C27.6783 49.7811 30.8369 49.9511 32.7472 49.4713C35.1088 48.8784 36.9089 47.843 38.7107 46.0414C41.1978 43.5541 42.4142 40.6677 42.4142 37.2531C42.4142 31.431 38.2708 26.0848 32.652 24.6565C31.1554 24.2761 28.1688 24.2823 26.6969 24.6688Z" fill="white"/>
<path d="M36.446 95.3995C36.446 95.3995 37.6971 96.5741 38.8787 97.224C40.0603 97.8739 43.2264 99.1022 43.2264 99.1022C43.2264 99.1022 34.3726 99.2219 32.1387 98.9594C25.9351 98.2299 20.0532 96.142 16.2412 93.3162C14.5634 92.0722 12.1499 89.5738 11.1167 88.0113C10.011 86.3386 8.84433 83.7816 8.23914 81.7034C7.58618 79.4615 7.34084 74.8147 7.73355 72.1283C8.4363 67.3219 10.518 62.9013 13.6937 59.4712C17.1557 55.732 21.4234 53.6564 26.0909 53.4421C28.7636 53.3193 30.4054 53.6175 32.4609 54.5985C35.4499 56.0249 38.1777 59.6389 38.5196 62.6253C38.6752 63.9861 38.1735 64.4671 36.5982 64.4671C35.0929 64.4671 32.6534 65.094 31.0092 65.9034C27.21 67.7738 24.4769 72.1787 23.8577 77.4294C23.4418 80.9565 24.3151 85.2966 26.0357 88.2518C27.0195 89.9415 29.6634 92.5887 31.3324 93.5547C32.6165 94.2982 34.899 95.1215 36.446 95.3995Z" fill="white"/>
<path d="M95.2383 67.2345C95.2383 53.4207 95.2677 52.0524 95.5719 51.7164C95.8862 51.369 96.4587 51.3477 105.428 51.3477C114.199 51.3477 114.983 51.3755 115.377 51.7004C115.763 52.0194 115.808 52.2833 115.848 54.4439C115.91 57.8569 116.51 57.5971 108.572 57.5969L102.193 57.5965L102.253 60.8224L102.313 64.0481H108.018C113.329 64.0481 113.746 64.0741 114.063 64.4241C114.349 64.7408 114.394 65.1768 114.346 67.1905C114.291 69.5113 114.274 69.5883 113.785 69.8385C113.41 70.0304 111.862 70.0931 107.737 70.0838C104.688 70.0768 102.216 70.1221 102.244 70.1844C102.271 70.2465 102.294 71.7036 102.294 73.4222V76.5469H108.824C116.96 76.5469 116.308 76.2586 116.298 79.8525C116.293 81.6194 116.214 82.4639 116.036 82.6419C115.839 82.8393 113.558 82.9098 105.987 82.9532C97.4141 83.0022 96.1332 82.9703 95.7155 82.6966L95.2383 82.3839V67.2345Z" fill="white"/>
<path d="M119.282 67.9213C119.201 61.0595 119.227 60.1478 119.517 59.7064C119.837 59.2169 119.883 59.2098 122.71 59.2129C124.288 59.2147 125.714 59.302 125.881 59.4068C126.137 59.5689 126.198 60.7055 126.284 66.9131C126.382 74.0705 126.395 74.2494 126.856 75.1847C127.436 76.3635 128.163 76.9005 129.582 77.1981C131.193 77.5359 132.737 77.1497 133.724 76.1621C135.029 74.8576 135.154 74.0119 135.154 66.4912C135.154 62.395 135.231 59.8455 135.363 59.5997C135.555 59.2411 135.812 59.2098 138.581 59.2098C141.35 59.2098 141.607 59.2411 141.799 59.5997C141.936 59.8551 142.008 63.8517 142.008 71.1801V82.3704L141.56 82.6841C141.213 82.927 140.55 82.9979 138.628 82.9979C136.259 82.9979 136.121 82.975 135.649 82.503C135.34 82.1944 135.154 81.7775 135.154 81.3943C135.154 80.6447 135.078 80.6365 134.402 81.3124C134.109 81.6049 133.274 82.1266 132.547 82.4716C131.276 83.0733 131.117 83.0987 128.602 83.0987C126.319 83.0987 125.816 83.036 124.696 82.6111C123.075 81.9962 121.267 80.3728 120.534 78.8747C119.421 76.6003 119.379 76.2264 119.282 67.9213Z" fill="white"/>
<path d="M172.551 52.3968C172.631 51.97 172.837 51.6636 173.119 51.5499C173.362 51.4519 174.708 51.3658 176.109 51.3587C178.297 51.3479 178.722 51.3987 179.116 51.7176L179.575 52.0891L179.647 62.1436C179.692 68.5033 179.799 72.4965 179.937 73.01C180.661 75.698 182.4 76.9826 185.355 77.0104C188.145 77.0368 190.056 75.948 191.07 73.753C191.491 72.8422 191.506 72.5217 191.604 62.3932C191.683 54.2292 191.762 51.9137 191.966 51.7087C192.148 51.5265 193.07 51.4271 195 51.3819C197.521 51.3229 197.818 51.3533 198.267 51.717L198.761 52.1169L198.747 62.2648C198.731 73.649 198.681 74.1699 197.321 76.9485C194.978 81.7352 188.986 84.246 182.634 83.1024C177.787 82.2299 174.24 79.1191 172.916 74.5812C172.624 73.5797 172.567 72.0254 172.501 63.2431C172.46 57.6455 172.482 52.7647 172.551 52.3968Z" fill="white"/>
<path d="M210.191 61.1385C210.936 60.2345 212.156 59.5118 213.583 59.1282C216.502 58.3438 220.036 59.1588 221.986 61.0663L222.834 61.8961L223.73 61.0705C225.569 59.3749 227.632 58.7097 230.598 58.8546C233.912 59.0167 236.024 60.0803 237.322 62.2404C238.641 64.4346 238.65 64.5109 238.729 73.6355C238.817 83.7713 239.125 82.8619 235.568 82.9669C232.845 83.0473 232.248 82.9598 231.996 82.4438C231.9 82.2486 231.777 78.6419 231.721 74.4286C231.627 67.2309 231.596 66.7267 231.217 66.0852C230.656 65.1339 229.66 64.6513 228.26 64.6513C226.383 64.6513 225.442 65.1946 224.596 66.768C224.18 67.5407 224.157 67.8844 224.061 74.9995C223.965 82.0543 223.94 82.4389 223.569 82.7105C223.284 82.9185 222.544 82.9955 220.847 82.9935C218.233 82.9905 217.709 82.9016 217.475 82.422C217.386 82.2389 217.266 78.7326 217.209 74.6302C217.113 67.6911 217.078 67.1151 216.703 66.3674C216.09 65.1454 215.201 64.6513 213.616 64.6513C211.869 64.6513 210.787 65.2585 210.12 66.614C209.656 67.5564 209.645 67.7139 209.546 75.0674C209.491 79.1884 209.37 82.6357 209.278 82.728C209.186 82.8201 207.888 82.9254 206.394 82.9619C204.163 83.0161 203.589 82.9703 203.185 82.705L202.692 82.3823V71.1851C202.692 63.8523 202.764 59.8535 202.9 59.5981C203.091 59.2423 203.346 59.2082 205.816 59.2082C208.933 59.2082 209.219 59.3461 209.463 60.9667L209.596 61.8596L210.191 61.1385Z" fill="white"/>
<path d="M154.909 64.1475C154.909 61.4931 154.946 61.1873 155.312 60.8212C155.648 60.4851 155.984 60.418 157.328 60.418C159.717 60.418 159.747 60.4655 159.747 64.1475V67.0706H162.377C164.931 67.0706 165.022 67.0855 165.524 67.5875C165.998 68.0614 166.034 68.2189 165.963 69.4877C165.841 71.6328 165.723 71.7072 162.438 71.7072H159.747V74.5919C159.747 76.6318 159.671 77.5807 159.487 77.8327C159.189 78.2407 157.367 78.4877 156.231 78.2744C154.976 78.0391 154.909 77.8543 154.909 74.616V71.7072L152.339 71.7042C150.925 71.7024 149.669 71.6345 149.547 71.553C149.085 71.2448 148.861 70.4811 148.861 69.2151C148.861 68.0413 148.916 67.863 149.393 67.4885C149.865 67.1169 150.2 67.0706 152.416 67.0706H154.909V64.1475Z" fill="white"/>
</g>
<defs>
<filter id="filter0_d_4486_1323" x="9.53674e-07" y="0" width="246.32" height="114.219" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
<feFlood flood-opacity="0" result="BackgroundImageFix"/>
<feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha"/>
<feOffset dy="7.54492"/>
<feGaussianBlur stdDeviation="3.77246"/>
<feComposite in2="hardAlpha" operator="out"/>
<feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.25 0"/>
<feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_4486_1323"/>
<feBlend mode="normal" in="SourceGraphic" in2="effect1_dropShadow_4486_1323" result="shape"/>
</filter>
</defs>
</svg>`;

    // Função para converter SVG em imagem
    function svgToImage(svgString, width, height) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(svgBlob);
        img.onload = () => {
          URL.revokeObjectURL(url);
          resolve(img);
        };
        img.onerror = reject;
        img.src = url;
      });
    }

    // Função para carregar logo da compositor.top branca
    async function loadCompositorLogo(width, height) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        // Tentar logo-branca-1000.svg primeiro (como na prévia HTML)
        img.onload = () => resolve(img);
        img.onerror = () => {
          // Fallback para logo-250.png
          const fallbackImg = new Image();
          fallbackImg.crossOrigin = 'anonymous';
          fallbackImg.onload = () => resolve(fallbackImg);
          fallbackImg.onerror = () => {
            // Último fallback para logo.png
            const lastFallbackImg = new Image();
            lastFallbackImg.crossOrigin = 'anonymous';
            lastFallbackImg.onload = () => resolve(lastFallbackImg);
            lastFallbackImg.onerror = reject;
            lastFallbackImg.src = "{{ asset('images/logo.png') }}";
          };
          fallbackImg.src = "{{ asset('images/logo-250.png') }}";
        };
        img.src = "{{ asset('images/logo-branca-1000.svg') }}";
      });
    }

    function parseTimeInput(value, fallback = 0) {
      if (value === null || value === undefined) return fallback;
      if (typeof value === 'number' && !isNaN(value)) return value;
      const str = value.toString().trim().toLowerCase();
      if (!str) return fallback;

      if (/^\d+:\d+(:\d+)?$/.test(str)) {
        const parts = str.split(':').map(p => parseFloat(p || '0'));
        let seconds = 0;
        let multiplier = 1;
        for (let i = parts.length - 1; i >= 0; i--) {
          const num = isNaN(parts[i]) ? 0 : parts[i];
          seconds += num * multiplier;
          multiplier *= 60;
        }
        return seconds;
      }

      const timeRegex = /(\d+(?:\.\d+)?)(h|m|s)/g;
      let match;
      let total = 0;
      let found = false;
      while ((match = timeRegex.exec(str)) !== null) {
        found = true;
        const valueNum = parseFloat(match[1]);
        if (isNaN(valueNum)) continue;
        if (match[2] === 'h') total += valueNum * 3600;
        else if (match[2] === 'm') total += valueNum * 60;
        else total += valueNum;
      }
      if (found) return total;

      const numeric = parseFloat(str.replace(/[^\d.]/g, ''));
      return isNaN(numeric) ? fallback : numeric;
    }


    // Logo já está no HTML com os estilos iniciais
    // Apenas garantir que a imagem existe e está configurada corretamente
    const logoPreviewEl = document.getElementById('logoPreview');
    if (logoPreviewEl) {
      // Aplicar estilos iniciais se ainda não estiverem aplicados
      if (!logoPreviewEl.style.width || logoPreviewEl.style.width === '') {
        logoPreviewEl.style.width = '50%';
        logoPreviewEl.style.height = '100%';
        logoPreviewEl.style.objectFit = 'contain';
        logoPreviewEl.style.opacity = '0.7';
        logoPreviewEl.style.paddingLeft = '20px';
        logoPreviewEl.style.position = 'absolute';
      }
    }

    // Carregar compositores no preview inicial
    const barTextPreviewInit = document.getElementById('barTextPreview');
    if (barTextPreviewInit && compInput) {
      const compostoresRaw = compInput.value || '';
      const composersMeta = compostoresRaw.replace(/,\s*/g, ' \/ ');
      barTextPreviewInit.textContent = composersMeta || 'Digite os compositores acima';
    }

    // Função para converter string de tempo (ex: "1:30" ou "90s") em segundos
    function parseTimeToSeconds(timeStr) {
      if (!timeStr || typeof timeStr !== 'string') return 0;

      // Formato MM:SS ou M:SS
      const timeMatch = timeStr.match(/^(\d+):(\d+)$/);
      if (timeMatch) {
        const minutes = parseInt(timeMatch[1]) || 0;
        const seconds = parseInt(timeMatch[2]) || 0;
        return minutes * 60 + seconds;
      }

      // Formato com sufixo (ex: "90s", "2m", "1h")
      const suffixMatch = timeStr.match(/^(\d+(?:\.\d+)?)([hms])$/i);
      if (suffixMatch) {
        const value = parseFloat(suffixMatch[1]) || 0;
        const unit = suffixMatch[2].toLowerCase();
        if (unit === 'h') return value * 3600;
        if (unit === 'm') return value * 60;
        if (unit === 's') return value;
      }

      // Tentar parsear como número direto
      const numeric = parseFloat(timeStr);
      if (!isNaN(numeric)) return numeric;

      return 0;
    }

    // Função para atualizar slider range duplo (baseado no exemplo fornecido)
    const rangeFill = document.getElementById('rangeFill');

    // Elementos mobile
    const rangeStartMobile = document.getElementById('rangeStartMobile');
    const rangeEndMobile = document.getElementById('rangeEndMobile');
    const rangeDurationMobile = document.getElementById('rangeDurationMobile');
    const rangeStartDecrease = document.getElementById('rangeStartDecrease');
    const rangeStartIncrease = document.getElementById('rangeStartIncrease');
    const rangeEndDecrease = document.getElementById('rangeEndDecrease');
    const rangeEndIncrease = document.getElementById('rangeEndIncrease');

    function updateRangeSlider() {
      if (!audioDuration || audioDuration <= 0) return;

      let startVal = parseFloat(rangeStart.value) || 0;
      let endVal = parseFloat(rangeEnd.value) || audioDuration;

      // Impedir cruzamento: se Start >= End, ajusta o outro
      if (startVal >= endVal) {
        // Usar dataset.last para saber qual foi movido por último
        if (rangeStart.dataset.last === 'true') {
          startVal = endVal - 0.1;
          if (startVal < 0) startVal = 0;
          rangeStart.value = startVal;
        } else {
          endVal = startVal + 0.1;
          if (endVal > audioDuration) endVal = audioDuration;
          rangeEnd.value = endVal;
        }
      }

      // Atualizar tempos exibidos (desktop)
      const duration = endVal - startVal;
      if (rangeStartTimeDisplay) rangeStartTimeDisplay.textContent = formatTime(startVal);
      if (rangeDurationDisplay) rangeDurationDisplay.textContent = formatTime(duration);
      if (rangeEndTimeDisplay) rangeEndTimeDisplay.textContent = formatTime(endVal);

      // Atualizar inputs mobile
      if (rangeStartMobile) rangeStartMobile.value = formatTime(startVal);
      if (rangeEndMobile) rangeEndMobile.value = formatTime(endVal);
      if (rangeDurationMobile) rangeDurationMobile.textContent = formatTime(duration);

      // Atualizar campos readonly
      inicioInput.value = secondsToTimeFormat(startVal);
      fimInput.value = secondsToTimeFormat(endVal);

      // Calcular porcentagens para posicionar a "fill" (faixa selecionada)
      const min = 0;
      const max = audioDuration;
      const range = max - min;
      const leftPerc = ((startVal - min) / range) * 100;
      const rightPerc = ((endVal - min) / range) * 100;

      if (rangeFill) {
        rangeFill.style.left = leftPerc + '%';
        rangeFill.style.width = (rightPerc - leftPerc) + '%';
      }

      // Reset flags
      rangeStart.dataset.last = 'false';
      rangeEnd.dataset.last = 'false';
    }

    // Função para atualizar range a partir dos inputs mobile
    function updateRangeFromMobile() {
      if (!audioDuration || audioDuration <= 0) return;

      let startVal = 0;
      let endVal = audioDuration;

      if (rangeStartMobile && rangeStartMobile.value) {
        startVal = parseTimeToSeconds(rangeStartMobile.value);
        if (isNaN(startVal) || startVal < 0) startVal = 0;
        if (startVal > audioDuration) startVal = audioDuration;
      }

      if (rangeEndMobile && rangeEndMobile.value) {
        endVal = parseTimeToSeconds(rangeEndMobile.value);
        if (isNaN(endVal) || endVal < 0) endVal = audioDuration;
        if (endVal > audioDuration) endVal = audioDuration;
      }

      // Garantir que start < end
      if (startVal >= endVal) {
        if (rangeStartMobile && rangeStartMobile.value) {
          endVal = startVal + 0.1;
          if (endVal > audioDuration) {
            endVal = audioDuration;
            startVal = endVal - 0.1;
            if (startVal < 0) startVal = 0;
          }
        } else {
          startVal = endVal - 0.1;
          if (startVal < 0) startVal = 0;
        }
      }

      // Atualizar ranges desktop
      rangeStart.value = startVal;
      rangeEnd.value = endVal;

      // Atualizar display
      updateRangeSlider();

      // Verificar mudança no trecho
      setTimeout(() => checkAudioTrimChange(), 100);
    }

    // Event listeners para inputs mobile
    if (rangeStartMobile) {
      rangeStartMobile.addEventListener('blur', updateRangeFromMobile);
      rangeStartMobile.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          e.target.blur();
        }
      });
    }

    if (rangeEndMobile) {
      rangeEndMobile.addEventListener('blur', updateRangeFromMobile);
      rangeEndMobile.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          e.target.blur();
        }
      });
    }

    // Botões de incremento/decremento mobile
    if (rangeStartDecrease) {
      rangeStartDecrease.addEventListener('click', () => {
        const current = parseFloat(rangeStart.value) || 0;
        const newVal = Math.max(0, current - 0.5);
        rangeStart.value = newVal;
        updateRangeSlider();
        setTimeout(() => checkAudioTrimChange(), 100);
      });
    }

    if (rangeStartIncrease) {
      rangeStartIncrease.addEventListener('click', () => {
        const current = parseFloat(rangeStart.value) || 0;
        const end = parseFloat(rangeEnd.value) || audioDuration;
        const newVal = Math.min(end - 0.1, current + 0.5);
        rangeStart.value = newVal;
        updateRangeSlider();
        setTimeout(() => checkAudioTrimChange(), 100);
      });
    }

    if (rangeEndDecrease) {
      rangeEndDecrease.addEventListener('click', () => {
        const current = parseFloat(rangeEnd.value) || audioDuration;
        const start = parseFloat(rangeStart.value) || 0;
        const newVal = Math.max(start + 0.1, current - 0.5);
        rangeEnd.value = newVal;
        updateRangeSlider();
        setTimeout(() => checkAudioTrimChange(), 100);
      });
    }

    if (rangeEndIncrease) {
      rangeEndIncrease.addEventListener('click', () => {
        const current = parseFloat(rangeEnd.value) || audioDuration;
        const newVal = Math.min(audioDuration, current + 0.5);
        rangeEnd.value = newVal;
        updateRangeSlider();
        setTimeout(() => checkAudioTrimChange(), 100);
      });
    }

    // Event listeners do slider range duplo
    let isDraggingStart = false;
    let isDraggingEnd = false;

    rangeStart.addEventListener('mousedown', () => {
      isDraggingStart = true;
      rangeStart.classList.add('dragging');
    });

    rangeStart.addEventListener('input', () => {
      rangeStart.dataset.last = 'true';
      updateRangeSlider();

      // Sincronizar player de áudio com a posição do início do range durante o arraste
      if (audioPlayer && audioPlayer.src && isDraggingStart) {
        const startVal = parseFloat(rangeStart.value) || 0;
        audioPlayer.currentTime = startVal;
        if (audioSeekBar) {
          audioSeekBar.value = startVal;
        }
      }

    });

    // Quando o usuário soltar o mouse no início do range, mover o áudio e tocar automaticamente
    rangeStart.addEventListener('mouseup', () => {
      // Verificar mudança no trecho quando soltar o mouse
      setTimeout(() => checkAudioTrimChange(), 100);
      isDraggingStart = false;
      rangeStart.classList.remove('dragging');
      if (audioPlayer && audioPlayer.src) {
        const startVal = parseFloat(rangeStart.value) || 0;
        audioPlayer.currentTime = startVal;
        if (audioSeekBar) {
          audioSeekBar.value = startVal;
        }
        // Tocar automaticamente apenas o trecho selecionado
        audioPlayer.play().catch(err => {
        });
        // Atualizar botão de play/pause
        if (playPauseBtn) {
          playPauseBtn.textContent = '⏸ Pause';
        }
      }
    });

    // Também para touch events (mobile) - melhorado para evitar scroll e melhorar precisão
    rangeStart.addEventListener('touchstart', (e) => {
      isDraggingStart = true;
      rangeStart.classList.add('dragging');
      // Prevenir scroll durante o arraste
      e.preventDefault();
      // Atualizar imediatamente ao tocar
      rangeStart.dataset.last = 'true';
      updateRangeSlider();
    }, { passive: false });

    rangeStart.addEventListener('touchmove', (e) => {
      if (isDraggingStart) {
        // Prevenir scroll durante o arraste
        e.preventDefault();
        // Atualizar durante o movimento
        rangeStart.dataset.last = 'true';
        updateRangeSlider();
        // Sincronizar player de áudio
        if (audioPlayer && audioPlayer.src) {
          const startVal = parseFloat(rangeStart.value) || 0;
          audioPlayer.currentTime = startVal;
          if (audioSeekBar) {
            audioSeekBar.value = startVal;
          }
        }
      }
    }, { passive: false });

    rangeStart.addEventListener('touchend', (e) => {
      // Prevenir ações padrão
      e.preventDefault();
      // Verificar mudança no trecho quando soltar o toque
      setTimeout(() => checkAudioTrimChange(), 100);
      isDraggingStart = false;
      rangeStart.classList.remove('dragging');
      if (audioPlayer && audioPlayer.src) {
        const startVal = parseFloat(rangeStart.value) || 0;
        audioPlayer.currentTime = startVal;
        if (audioSeekBar) {
          audioSeekBar.value = startVal;
        }
        audioPlayer.play().catch(err => {
        });
        if (playPauseBtn) {
          playPauseBtn.textContent = '⏸ Pause';
        }
      }
    }, { passive: false });

    rangeEnd.addEventListener('mousedown', () => {
      isDraggingEnd = true;
      rangeEnd.classList.add('dragging');
    });

    rangeEnd.addEventListener('input', () => {
      rangeEnd.dataset.last = 'true';
      updateRangeSlider();

      // Sincronizar player de áudio com a posição do início do range durante o arraste
      if (audioPlayer && audioPlayer.src && isDraggingEnd) {
        const startVal = parseFloat(rangeStart.value) || 0;
        audioPlayer.currentTime = startVal;
        if (audioSeekBar) {
          audioSeekBar.value = startVal;
        }
      }

      // Verificar mudança no trecho após um pequeno delay para evitar múltiplos alertas
      setTimeout(() => checkAudioTrimChange(), 100);
    });

    // Quando o usuário soltar o mouse no final do range, mover o áudio e tocar automaticamente
    rangeEnd.addEventListener('mouseup', () => {
      // Verificar mudança no trecho quando soltar o mouse
      setTimeout(() => checkAudioTrimChange(), 100);
      isDraggingEnd = false;
      rangeEnd.classList.remove('dragging');
      if (audioPlayer && audioPlayer.src) {
        const startVal = parseFloat(rangeStart.value) || 0;
        audioPlayer.currentTime = startVal;
        if (audioSeekBar) {
          audioSeekBar.value = startVal;
        }
        // Tocar automaticamente apenas o trecho selecionado
        audioPlayer.play().catch(err => {
        });
        // Atualizar botão de play/pause
        if (playPauseBtn) {
          playPauseBtn.textContent = '⏸ Pause';
        }
      }
    });

    // Também para touch events (mobile) - melhorado para evitar scroll e melhorar precisão
    rangeEnd.addEventListener('touchstart', (e) => {
      isDraggingEnd = true;
      rangeEnd.classList.add('dragging');
      // Prevenir scroll durante o arraste
      e.preventDefault();
      // Atualizar imediatamente ao tocar
      rangeEnd.dataset.last = 'true';
      updateRangeSlider();
    }, { passive: false });

    rangeEnd.addEventListener('touchmove', (e) => {
      if (isDraggingEnd) {
        // Prevenir scroll durante o arraste
        e.preventDefault();
        // Atualizar durante o movimento
        rangeEnd.dataset.last = 'true';
        updateRangeSlider();
        // Sincronizar player de áudio
        if (audioPlayer && audioPlayer.src) {
          const startVal = parseFloat(rangeStart.value) || 0;
          audioPlayer.currentTime = startVal;
          if (audioSeekBar) {
            audioSeekBar.value = startVal;
          }
        }
      }
    }, { passive: false });

    rangeEnd.addEventListener('touchend', (e) => {
      // Prevenir ações padrão
      e.preventDefault();
      // Verificar mudança no trecho quando soltar o toque
      setTimeout(() => checkAudioTrimChange(), 100);
      isDraggingEnd = false;
      rangeEnd.classList.remove('dragging');
      if (audioPlayer && audioPlayer.src) {
        const startVal = parseFloat(rangeStart.value) || 0;
        audioPlayer.currentTime = startVal;
        if (audioSeekBar) {
          audioSeekBar.value = startVal;
        }
        audioPlayer.play().catch(err => {
        });
        if (playPauseBtn) {
          playPauseBtn.textContent = '⏸ Pause';
        }
      }
    }, { passive: false });

    // Atualizar preview quando compositores forem digitados
    if (compInput) {
      compInput.addEventListener('input', () => {
        // Se for formato de redes sociais, atualizar PNG
        if (socialFormatSelect.value !== 'custom') {
          updatePreviewSize();
        } else {
          // Prévia HTML para formato custom
          const barTextPreview = document.getElementById('barTextPreview');
          if (barTextPreview) {
            const compostoresRaw = compInput.value || '';
            const composersMeta = compostoresRaw.replace(/,\s*/g, ' \/ ');
            barTextPreview.textContent = composersMeta || 'Digite os compositores acima';
          }
        }
      });
    }

    // Atualizar preview quando telefone for alterado
    if (telefoneInput) {
      const updateTelefonePreview = () => {
        // Se for formato de redes sociais, atualizar PNG
        if (socialFormatSelect.value !== 'custom') {
          updatePreviewSize();
        } else {
          // Prévia HTML para formato custom
          const telefonePreview = document.getElementById('telefonePreview');
          if (telefonePreview) {
            const countryCode = document.getElementById('countryCode-telefone')?.textContent || '+55';
            const telefone = telefoneInput.value.trim() || '71 988855400';
            telefonePreview.textContent = `${countryCode} ${telefone}`;
          }
        }
      };
      telefoneInput.addEventListener('input', updateTelefonePreview);
      // Também atualizar quando o país mudar
      const countryCodeEl = document.getElementById('countryCode-telefone');
      if (countryCodeEl) {
        const observer = new MutationObserver(updateTelefonePreview);
        observer.observe(countryCodeEl, { childList: true, characterData: true, subtree: true });
      }
    }

    // Carregar scripts necessários para telefone internacionalizado
    function loadPhoneSystem() {
      // Carregar countriesData via script (já define window.countriesData)
      if (!window.countriesData) {
        const script = document.createElement('script');
        script.src = '{{ asset("js/countries-data.js") }}';
        script.onload = () => {
          window.dispatchEvent(new Event('countriesDataLoaded'));
          if (window.phoneMasksLoaded && window.initPhone) {
            window.initPhone('telefone');
          }
        };
        script.onerror = () => document.head.appendChild(script);
      } else {
        window.dispatchEvent(new Event('countriesDataLoaded'));
      }

      // Carregar phoneMasks
      if (!window.phoneMasks) {
        fetch('{{ asset("js/phone-masks.json") }}')
          .then(r => r.json())
          .then(data => {
            window.phoneMasks = data;
            window.phoneMasksLoaded = true;
            window.dispatchEvent(new Event('phoneMasksLoaded'));
            if (window.countriesData && window.initPhone) {
              window.initPhone('telefone');
            }
          })
          .catch(err => { });
      } else {
        window.phoneMasksLoaded = true;
        window.dispatchEvent(new Event('phoneMasksLoaded'));
      }

      // Função initPhone (mesma implementação do sistema de rifas)
      if (!window.initPhone) {
        window.initPhone = function (id) {
          const wrap = document.getElementById('phone-wrap-' + id);
          if (!wrap) {
            return;
          }
          const btn = document.getElementById('countrySelector-' + id);
          const flag = document.getElementById('countryFlag-' + id);
          const code = document.getElementById('countryCode-' + id);
          const dd = document.getElementById('countryDropdown-' + id);
          const srch = document.getElementById('countrySearch-' + id);
          const list = document.getElementById('countryList-' + id);
          const input = document.getElementById(id);
          if (!input) {
            return;
          }
          if (!btn || !flag || !code || !dd || !srch || !list) {
            return;
          }

          let countriesArray = Array.isArray(window.countriesData) ? window.countriesData : Object.values(window.countriesData || {});
          if (!countriesArray || countriesArray.length === 0) {
            return;
          }
          let countriesData = {};
          countriesArray.forEach(c => countriesData[c.iso2] = c);

          function toInputmaskFormat(maskStr) { return (maskStr || '').replace(/0/g, '9'); }

          function applyMask(inputEl, iso) {
            const key = (iso || '').toLowerCase();
            const raw = window.phoneMasks && window.phoneMasks[key] ? window.phoneMasks[key] : (window.phoneMasks && window.phoneMasks['default'] ? window.phoneMasks['default'] : '');
            inputEl.setAttribute('placeholder', raw);
            const imMask = toInputmaskFormat(raw);
            if (!imMask) {
              return;
            }

            // Tentar usar Inputmask vanilla primeiro (mais moderno)
            if (window.Inputmask) {
              try {
                window.Inputmask.remove(inputEl);
                const im = new window.Inputmask(imMask, {
                  showMaskOnHover: false, showMaskOnFocus: true, clearIncomplete: false,
                  clearMaskOnLostFocus: false, insertMode: true, autoUnmask: false,
                  jitMasking: true, greedy: false, rightAlign: false
                });
                im.mask(inputEl);
                return;
              } catch (e) {
              }
            }

            // Fallback para jQuery Inputmask
            if (window.jQuery && $.fn.inputmask && raw) {
              try {
                $(inputEl).inputmask('remove');
              } catch (_) { }
              $(inputEl).val('');
              $(inputEl).inputmask(imMask, {
                showMaskOnHover: false, showMaskOnFocus: true, clearIncomplete: false,
                clearMaskOnLostFocus: false, insertMode: true, autoUnmask: false,
                jitMasking: true, greedy: false, rightAlign: false
              });
            } else {
            }
          }

          function populate(listEl, filter) {
            listEl.innerHTML = '';
            let filtered = countriesArray.filter(c =>
              !filter ||
              c.name.toLowerCase().includes(filter.toLowerCase()) ||
              c.dialCode.includes(filter) ||
              c.iso2.toLowerCase().includes(filter.toLowerCase())
            );
            filtered.forEach(c => {
              const row = document.createElement('div');
              row.style.cssText = 'padding:12px 16px; cursor:pointer; display:flex; align-items:center; gap:12px; border-bottom:1px solid var(--border);';
              row.style.cssText += 'transition:background 0.2s; color:var(--text);';
              row.onmouseover = () => row.style.background = 'rgba(255,255,255,0.1)';
              row.onmouseout = () => row.style.background = '';
              row.dataset.iso2 = c.iso2;
              row.innerHTML = `
                <img src="${c.flagSvg}" alt="${c.iso2}" width="24" style="border-radius:3px;">
                <span style="flex:1; font-weight:500;">${c.name}</span>
                <span style="color:var(--muted); font-weight:600;">+${c.dialCode}</span>
              `;
              listEl.appendChild(row);
            });
          }

          let current = 'br';
          function select(iso) {
            const c = countriesData[iso]; if (!c) return;
            current = iso;
            const isoLower = iso.toLowerCase();
            input.setAttribute('data-selected-country', isoLower);
            flag.src = c.flagSvg; flag.alt = iso; code.textContent = `+${c.dialCode}`;
            dd.style.display = 'none';
            try { if ($.fn.inputmask) { $(input).inputmask('remove'); } } catch (_) { }
            input.value = '';
            applyMask(input, iso);
            // Removido foco automático do campo de telefone
            // setTimeout(()=>{ try{ input.focus(); input.selectionStart = input.selectionEnd = input.value.length; }catch(_){ } }, 0);
          }
          btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            populate(list, srch.value);
            const isOpen = dd.style.display === 'block';
            dd.style.display = isOpen ? 'none' : 'block';
            if (dd.style.display === 'block') {
              srch.focus();
            }
          });
          document.addEventListener('click', (e) => {
            if (dd.style.display === 'block' && !dd.contains(e.target) && !btn.contains(e.target))
              dd.style.display = 'none';
          });
          list.addEventListener('click', (e) => {
            const el = e.target.closest('[data-iso2]');
            if (!el) return;
            select(el.dataset.iso2);
          });
          srch.addEventListener('input', () => populate(list, srch.value));
          select('br');
        };
      }

      // Inicializar após carregar dados
      const tryInit = () => {
        if (window.countriesData && window.phoneMasksLoaded && window.initPhone) {
          setTimeout(() => {
            try {
              window.initPhone('telefone');
            } catch (err) {
            }
          }, 200);
        }
      };

      // Tentar inicializar periodicamente até conseguir
      const initInterval = setInterval(() => {
        if (window.countriesData && window.phoneMasksLoaded && window.initPhone) {
          tryInit();
          clearInterval(initInterval);
        }
      }, 500);

      // Timeout de segurança
      setTimeout(() => clearInterval(initInterval), 10000);

      // Tentar inicializar imediatamente se já tiver os dados
      if (window.countriesData && window.phoneMasksLoaded && window.initPhone) {
        tryInit();
      }
    }

    // Carregar sistema de telefone quando DOM estiver pronto
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', loadPhoneSystem);
    } else {
      loadPhoneSystem();
    }

    // Carregar contagem de vídeos ao carregar a página
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        setTimeout(loadVideoCount, 500);
        // Atualizar contagem a cada 3 segundos
        setInterval(loadVideoCount, 3000);
      });
    } else {
      setTimeout(loadVideoCount, 500);
      // Atualizar contagem a cada 3 segundos
      setInterval(loadVideoCount, 3000);
    }

    // Também tentar inicializar quando os dados forem carregados
    window.addEventListener('countriesDataLoaded', () => {
      if (window.phoneMasksLoaded && window.initPhone) {
        window.initPhone('telefone');
      }
    });

    window.addEventListener('phoneMasksLoaded', () => {
      if (window.countriesData && window.initPhone) {
        window.initPhone('telefone');
      }
    });


    function log(msg) {
      // Atualizar status no modal de progresso se estiver aberto
      const modalStatus = document.getElementById('modalProgressStatus');
      if (modalStatus) {
        modalStatus.textContent = msg;
      }
    }


    // Função para formatar tempo (segundos para MM:SS)
    function formatTime(seconds) {
      if (isNaN(seconds) || !isFinite(seconds)) return '0:00';
      const mins = Math.floor(seconds / 60);
      const secs = Math.floor(seconds % 60);
      return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    // ============================================
    // SISTEMA DE LEGENDAS AUTOMÁTICAS (Web Speech API + Web Audio API)
    // ============================================
    let subtitlesData = [];
    let currentSubtitle = '';
    let speechRecognition = null;
    let isRecognizing = false;
    let audioContext = null;
    let mediaStreamDestination = null;
    let audioSourceNode = null;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const hasSpeechSupport = !!SpeechRecognition;

    function initSpeechRecognition() {
      if (!hasSpeechSupport) return null;
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'pt-BR';
      recognition.maxAlternatives = 1;
      return recognition;
    }

    // Função para criar MediaStream a partir do elemento <audio>
    async function createAudioStreamFromElement(audioElement) {
      try {
        if (!audioContext) {
          audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }

        // Criar MediaStreamDestination para capturar o áudio
        if (!mediaStreamDestination) {
          mediaStreamDestination = audioContext.createMediaStreamDestination();
        }

        // Criar source a partir do elemento <audio>
        if (audioSourceNode) {
          audioSourceNode.disconnect();
        }
        audioSourceNode = audioContext.createMediaElementSource(audioElement);

        // Conectar o source ao destination (que cria um MediaStream)
        audioSourceNode.connect(mediaStreamDestination);
        audioSourceNode.connect(audioContext.destination); // Também conectar ao output para ouvir

        return mediaStreamDestination.stream;
      } catch (e) {
        console.error('Erro ao criar stream do áudio:', e);
        return null;
      }
    }

    async function startSpeechRecognition(audioElement, startTime, audioFile = null) {
      subtitlesData = [];
      currentSubtitle = '';

      // Verificar se temos um arquivo de áudio ou se é microfone
      // Primeiro tenta usar o arquivo passado como parâmetro, depois tenta pegar do input
      let fileToTranscribe = audioFile;
      if (!fileToTranscribe) {
        const audioInput = document.getElementById('audioInput');
        fileToTranscribe = audioInput?.files?.[0] || null;
      }

      const hasAudioFile = !!fileToTranscribe;
      if (hasAudioFile && fileToTranscribe) {
        // Verificar tamanho do arquivo (limite de 100MB)
        const maxSize = 100 * 1024 * 1024; // 100MB
        const fileSizeMB = (fileToTranscribe.size / 1024 / 1024).toFixed(2);

        if (fileToTranscribe.size > maxSize) {
          const errorMsg = `Arquivo muito grande (${fileSizeMB}MB). Limite: 100MB`;
          console.error(errorMsg);
          updateSubtitlesStatus(`❌ ${errorMsg}`, '#f44336');
          throw new Error(errorMsg);
        }

        // Para arquivos de áudio, usar o sistema de IA da plataforma
        updateSubtitlesStatus(`🎵 Processando áudio (${fileSizeMB}MB)...`, '#4CAF50');

        try {
          const formData = new FormData();
          formData.append('audio', fileToTranscribe);


          // Rota movida para api.php, não precisa de CSRF token
          const response = await fetch('/api/subtitle/transcribe', {
            method: 'POST',
            body: formData,
            headers: {
              'Accept': 'application/json'
            },
            credentials: 'same-origin' // Incluir cookies da sessão
          });
          if (!response.ok) {
            // Tratamento especial para erro 413
            if (response.status === 413) {
              const errorMsg = `Limite do servidor excedido. Arquivo: ${fileSizeMB}MB. O servidor precisa ter upload_max_filesize e post_max_size configurados para pelo menos 10MB no PHP.`;
              console.error('Erro 413:', errorMsg);
              updateSubtitlesStatus(`❌ ${errorMsg}`, '#f44336');
              throw new Error(errorMsg);
            }

            // Tentar obter mensagem de erro do servidor
            let errorData;
            try {
              errorData = await response.json();
            } catch (e) {
              errorData = { error: `Erro HTTP ${response.status}` };
            }

            console.error('Erro na resposta:', errorData);
            const errorMsg = errorData.error || errorData.message || `Erro ao processar transcrição (${response.status})`;
            updateSubtitlesStatus(`❌ ${errorMsg}`, '#f44336');
            throw new Error(errorMsg);
          }

          // Fazer parse do JSON (tentar mesmo se Content-Type não for application/json)
          let data;
          try {
            // Tentar fazer parse do JSON diretamente
            data = await response.json();
          } catch (jsonError) {
            // Se falhar, tentar ler como texto e verificar se é JSON válido
            const textResponse = await response.text();

            // Verificar se começa com { ou [ (JSON válido)
            const trimmedResponse = textResponse.trim();
            if (trimmedResponse.startsWith('{') || trimmedResponse.startsWith('[')) {
              try {
                // Tentar fazer parse manual do JSON
                data = JSON.parse(trimmedResponse);
              } catch (parseError) {
                console.error('[Transcrição] Erro ao fazer parse manual do JSON:', parseError);
                throw new Error(`Resposta parece ser JSON mas não foi possível fazer parse: ${parseError.message}. Resposta: ${textResponse.substring(0, 200)}`);
              }
            } else {
              // Não é JSON, provavelmente HTML
              console.error('[Transcrição] Resposta não é JSON (primeiros 1000 chars):', textResponse.substring(0, 1000));
              throw new Error(`Servidor retornou HTML em vez de JSON. Verifique se a rota /api/subtitle/transcribe está configurada corretamente. Resposta: ${textResponse.substring(0, 200)}`);
            }
          }
          if (data.success && data.subtitles) {
            // Converter legendas para o formato esperado
            // As legendas vêm com timestamps absolutos do arquivo
            // Precisamos ajustar para o trecho selecionado
            // Obter duração do trecho selecionado
            const rangeEndEl = document.getElementById('rangeEnd');
            const rangeStartEl = document.getElementById('rangeStart');
            const endTimeTrecho = rangeEndEl ? parseFloat(rangeEndEl.value) || 0 : 0;
            const startTimeTrecho = rangeStartEl ? parseFloat(rangeStartEl.value) || 0 : 0;
            const duracaoTrecho = endTimeTrecho - startTimeTrecho;
            // Ajustar todas as legendas para tempo relativo ao trecho
            // Filtrar apenas as que estão dentro do range do trecho
            subtitlesData = data.subtitles
              .filter(sub => {
                // Manter legendas que estão dentro ou parcialmente dentro do trecho
                return (sub.startTime >= startTimeTrecho && sub.startTime < endTimeTrecho) ||
                  (sub.endTime > startTimeTrecho && sub.endTime <= endTimeTrecho) ||
                  (sub.startTime <= startTimeTrecho && sub.endTime >= endTimeTrecho);
              })
              .map(sub => {
                // Ajustar timestamps para começar do zero relativo ao trecho
                const startRelativo = Math.max(0, sub.startTime - startTimeTrecho);
                const endRelativo = Math.min(duracaoTrecho, sub.endTime - startTimeTrecho);
                return {
                  text: sub.text,
                  startTime: startRelativo,
                  endTime: endRelativo
                };
              })
              .filter(sub => sub.startTime >= 0 && sub.endTime > sub.startTime); // Remover inválidas
            // Verificando se subtitlesData foi preenchido
            updateSubtitlesStatus(`✅ ${subtitlesData.length} legendas geradas com sucesso!`, '#4CAF50');
            isRecognizing = true; // Marcar como processado

            // Garantir que retornamos após preencher
            return; // Retornar explicitamente após preencher subtitlesData
          } else {
            console.error('Resposta inválida:', data);
            throw new Error('Resposta inválida da API');
          }
        } catch (error) {
          console.error('[Transcrição] Erro ao transcrever áudio:', error);
          console.error('[Transcrição] Stack trace:', error.stack);
          updateSubtitlesStatus(`❌ Erro: ${error.message}`, '#f44336');

          // NÃO fazer fallback para microfone se já tivermos legendas
          // Isso pode estar limpando o subtitlesData
          if (subtitlesData.length > 0) {
            return; // Retornar mantendo as legendas já processadas
          }

          // Fallback: tentar usar Web Speech API com microfone
          if (hasSpeechSupport) {
            updateSubtitlesStatus('🔄 Tentando método alternativo (microfone)...', '#ff9800');
            if (audioElement && audioElement.paused) {
              audioElement.play().catch(e => { });
            }
            speechRecognition = initSpeechRecognition();
            if (speechRecognition) {
              setupRecognitionHandlers(startTime);
              try {
                speechRecognition.start();
              } catch (e) {
              }
            }
          }
        }
      } else {
        // Usar microfone normalmente (Web Speech API)
        if (!hasSpeechSupport) {
          updateSubtitlesStatus('⚠️ Web Speech API não suportada', '#ff9800');
          return;
        }
        speechRecognition = initSpeechRecognition();
        if (!speechRecognition) {
          console.error('Não foi possível inicializar reconhecimento de fala');
          return;
        }

        setupRecognitionHandlers(startTime);
        try {
          speechRecognition.start();
        } catch (e) {
          console.error('Erro ao iniciar reconhecimento:', e);
        }
      }
    }

    function setupRecognitionHandlers(startTime) {
      speechRecognition.onstart = () => {
        isRecognizing = true;
        updateSubtitlesStatus('🎤 Reconhecendo fala...', '#4CAF50');
      };

      speechRecognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const transcript = result[0].transcript;
          if (result.isFinal) {
            finalTranscript += transcript;
            const audioPlayer = document.getElementById('audioPlayer');
            const currentTime = audioPlayer ? audioPlayer.currentTime : 0;
            subtitlesData.push({
              text: transcript.trim(),
              startTime: currentTime - startTime,
              endTime: currentTime - startTime + 3
            });
          } else {
            interimTranscript += transcript;
          }
        }
        currentSubtitle = finalTranscript || interimTranscript;
      };

      speechRecognition.onerror = (event) => {
        if (event.error === 'no-speech') {
          updateSubtitlesStatus('🔇 Sem fala detectada', '#ff9800');
        } else if (event.error === 'audio-capture') {
          updateSubtitlesStatus('🎤 Microfone não disponível', '#f44336');
        } else {
          updateSubtitlesStatus(`⚠️ Erro: ${event.error}`, '#ff9800');
        }
      };

      speechRecognition.onend = () => {
        isRecognizing = false;
        if (currentGeneration && !currentGeneration.cancelled) {
          try { speechRecognition.start(); } catch (e) { }
        }
      };
    }

    function stopSpeechRecognition() {
      if (speechRecognition && isRecognizing) {
        try { speechRecognition.stop(); } catch (e) { }
        isRecognizing = false;
      }

      // Parar áudio se estiver tocando apenas para reconhecimento
      const audioInput = document.getElementById('audioInput');
      const audioPlayer = document.getElementById('audioPlayer');
      if (audioInput && audioInput.files && audioInput.files.length > 0 && audioPlayer && !audioPlayer.paused) {
        // Verificar se o áudio foi iniciado apenas para reconhecimento
        // (não pausar se o usuário estava ouvindo antes)
        audioPlayer.pause();
      }

      // Limpar recursos de áudio
      if (audioSourceNode) {
        try {
          audioSourceNode.disconnect();
          audioSourceNode = null;
        } catch (e) { }
      }
      if (mediaStreamDestination) {
        try {
          mediaStreamDestination.disconnect();
          mediaStreamDestination = null;
        } catch (e) { }
      }
    }

    function updateSubtitlesStatus(text, color) {
      const statusEl = document.getElementById('subtitlesStatusText');
      const statusContainer = document.getElementById('subtitlesStatus');
      if (statusEl) { statusEl.textContent = text; statusEl.style.color = color || 'var(--text)'; }
      if (statusContainer) statusContainer.style.display = 'block';
    }

    function getSubtitleAtTime(time) {
      if (subtitlesData.length === 0) {
        return null;
      }

      // Buscar legenda que corresponde ao tempo atual
      // Percorrer do início para o fim para pegar a primeira legenda que corresponde
      for (let i = 0; i < subtitlesData.length; i++) {
        const sub = subtitlesData[i];
        // Verificar se o tempo está dentro do range da legenda
        // Usar comparação inclusiva em ambos os lados para evitar gaps
        if (time >= sub.startTime && time <= sub.endTime) {
          return sub.text;
        }
      }

      // Se não encontrou, retornar null (não currentSubtitle que é para microfone)
      return null;
    }

    function drawSubtitle(ctx, text, width, height, composersBoxBottom) {
      if (!text || text.trim() === '') {
        return;
      }

      const refSize = Math.min(width, height);
      const fontSize = Math.round(refSize * 0.035);
      const padding = Math.round(refSize * 0.02);
      const boxMargin = Math.round(refSize * 0.03);

      // Log para debug (apenas primeira vez)
      if (!drawSubtitle._logged) {
        drawSubtitle._logged = true;
      }

      ctx.save();
      ctx.font = `bold ${fontSize}px 'Segoe UI', Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';

      const maxWidth = width * 0.85;
      const words = text.split(' ');
      const lines = [];
      let currentLine = '';
      for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        if (ctx.measureText(testLine).width > maxWidth && currentLine) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      }
      if (currentLine) lines.push(currentLine);

      const lineHeight = fontSize * 1.3;
      const boxHeight = lines.length * lineHeight + padding * 2;
      let boxWidth = 0;
      for (const line of lines) {
        const w = ctx.measureText(line).width;
        if (w > boxWidth) boxWidth = w;
      }
      boxWidth += padding * 2;

      const boxX = (width - boxWidth) / 2;
      const boxY = composersBoxBottom + boxMargin;

      ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxWidth, boxHeight, Math.round(refSize * 0.01));
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], width / 2, boxY + padding + i * lineHeight);
      }
      ctx.restore();
    }

    // Função para converter tempo formatado para segundos
    function timeToSeconds(timeStr) {
      if (!timeStr) return 0;
      // Remove 's' se houver e converte
      const cleaned = timeStr.toString().replace(/s$/, '');
      const parts = cleaned.split(':');
      if (parts.length === 2) {
        return parseInt(parts[0]) * 60 + parseFloat(parts[1]);
      }
      return parseFloat(cleaned) || 0;
    }

    // Função para converter segundos para formato do input (ex: 40s ou 1:20)
    function secondsToTimeFormat(seconds) {
      if (seconds < 60) {
        return `${Math.floor(seconds)}s`;
      }
      const mins = Math.floor(seconds / 60);
      const secs = Math.floor(seconds % 60);
      return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    // Configurar player de áudio
    const audioTrimContainer = document.getElementById('audioTrimContainer');

    audioInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        const url = URL.createObjectURL(file);
        audioPlayer.src = url;
        audioPlayerContainer.style.display = 'block';
        if (audioTrimContainer) audioTrimContainer.style.display = 'block';

        audioPlayer.addEventListener('loadedmetadata', () => {
          audioDuration = audioPlayer.duration;
          durationEl.textContent = formatTime(audioDuration);
          audioSeekBar.max = audioDuration || 100;

          // Inicializar slider range duplo
          rangeStart.max = audioDuration;
          rangeEnd.max = audioDuration;
          rangeStart.value = 0;

          // Atualizar timeline se houver imagens
          if (backgroundImages.length > 0) {
            renderTimeline();
          }
          rangeEnd.value = audioDuration;
          rangeStart.step = '0.01';
          rangeEnd.step = '0.01';
          rangeStart.dataset.last = 'false';
          rangeEnd.dataset.last = 'false';
          updateRangeSlider();

          // Inicializar último trecho conhecido
          lastAudioTrim.start = 0;
          lastAudioTrim.end = audioDuration;

          // Habilitar range slider
          if (rangeWrap) {
            rangeWrap.style.opacity = '1';
            rangeWrap.style.pointerEvents = 'auto';
          }
          if (rangeStart) {
            rangeStart.disabled = false;
            rangeStart.style.pointerEvents = 'auto';
          }
          if (rangeEnd) {
            rangeEnd.disabled = false;
            rangeEnd.style.pointerEvents = 'auto';
          }
        });

        audioPlayer.addEventListener('timeupdate', () => {
          const current = audioPlayer.currentTime;
          const duration = audioPlayer.duration;
          currentTimeEl.textContent = formatTime(current);
          if (duration) {
            audioSeekBar.value = current;
            audioSeekBar.max = duration;
          }

          // Verificar se chegou ao fim do trecho selecionado
          const endVal = parseFloat(rangeEnd.value) || duration;
          if (current >= endVal) {
            audioPlayer.pause();
            audioPlayer.currentTime = endVal;
            if (playPauseBtn) {
              playPauseBtn.textContent = '▶ Play';
            }
            if (audioSeekBar) {
              audioSeekBar.value = endVal;
            }
          }
        });

        audioPlayer.addEventListener('ended', () => {
          playPauseBtn.textContent = '▶ Play';
          // Voltar para o início do trecho selecionado, não para 0
          const startVal = parseFloat(rangeStart.value) || 0;
          audioPlayer.currentTime = startVal;
          audioSeekBar.value = startVal;
        });
      } else {
        audioPlayerContainer.style.display = 'none';
        if (audioTrimContainer) audioTrimContainer.style.display = 'none';
        audioPlayer.src = '';
      }
    });

    // Controles do player
    playPauseBtn.addEventListener('click', () => {
      if (audioPlayer.paused) {
        // Começar do início do trecho selecionado
        const startVal = parseFloat(rangeStart.value) || 0;
        audioPlayer.currentTime = startVal;
        if (audioSeekBar) {
          audioSeekBar.value = startVal;
        }
        audioPlayer.play();
        playPauseBtn.textContent = '⏸ Pause';
      } else {
        audioPlayer.pause();
        playPauseBtn.textContent = '▶ Play';
      }
    });

    audioSeekBar.addEventListener('input', (e) => {
      const time = parseFloat(e.target.value);
      audioPlayer.currentTime = time;
      currentTimeEl.textContent = formatTime(time);
    });


    // Alternar entre cor e imagem de fundo
    backgroundTypeRadios.forEach(radio => {
      radio.addEventListener('change', (e) => {
        const selectedType = e.target.value;
        if (selectedType === 'color') {
          backgroundColorContainer.style.display = 'block';
          backgroundImageContainer.style.display = 'none';
          backgroundPositionContainer.style.display = 'none';
        } else {
          backgroundColorContainer.style.display = 'none';
          backgroundImageContainer.style.display = 'block';
          if (backgroundImages.length > 0) {
            // Atualizar prévia estática para usar a primeira imagem
            if (typeof updatePreviewBackgroundPosition === 'function') {
              updatePreviewBackgroundPosition();
            }
          }
        }
        // Atualizar prévia PNG
        updatePreviewSize();
      });
    });

    // Atualizar preview quando cor mudar
    if (backgroundColorInput) {
      backgroundColorInput.addEventListener('input', () => updatePreviewSize());
      backgroundColorInput.addEventListener('change', () => updatePreviewSize());
    }

    // Atualizar preview quando opções de exibição de textos mudarem
    const showHitTextCheckbox = document.getElementById('showHitText');
    const showPhoneTextCheckbox = document.getElementById('showPhoneText');
    const showComposersTextCheckbox = document.getElementById('showComposersText');

    if (showHitTextCheckbox) {
      showHitTextCheckbox.addEventListener('change', () => updatePreviewSize());
    }
    if (showPhoneTextCheckbox) {
      showPhoneTextCheckbox.addEventListener('change', () => updatePreviewSize());
    }
    if (showComposersTextCheckbox) {
      showComposersTextCheckbox.addEventListener('change', () => updatePreviewSize());
    }

    // Evento do checkbox de legendas automáticas
    const enableSubtitlesCheckbox = document.getElementById('enableAutoSubtitles');
    const subtitlesStatusContainer = document.getElementById('subtitlesStatus');
    if (enableSubtitlesCheckbox) {
      enableSubtitlesCheckbox.addEventListener('change', function () {
        if (this.checked) {
          if (!hasSpeechSupport) {
            alert('Seu navegador não suporta reconhecimento de fala. Use Google Chrome para esta funcionalidade.');
            this.checked = false;
            return;
          }
          subtitlesStatusContainer.style.display = 'block';
          updateSubtitlesStatus('✅ Legendas ativadas - serão geradas durante a criação do vídeo', '#4CAF50');
        } else {
          subtitlesStatusContainer.style.display = 'none';
        }
      });
    }

    // Função para atualizar preview do nome da música
    function updateMusicNamePreview() {
      const musicNameInput = document.getElementById('musicNameInput');
      const musicNamePreview = document.getElementById('musicNamePreview');
      const showMusicName = document.getElementById('showMusicName')?.checked !== false;

      if (musicNamePreview && musicNameInput) {
        const musicName = musicNameInput.value.trim();
        if (showMusicName && musicName) {
          musicNamePreview.textContent = musicName;
          musicNamePreview.style.display = 'block';
        } else {
          musicNamePreview.style.display = 'none';
        }
      }
    }

    // Atualizar preview quando textos editáveis mudarem
    const hitTextInputEl = document.getElementById('hitTextInput');
    const phoneTextPrefixEl = document.getElementById('phoneTextPrefix');
    const musicNameInputEl = document.getElementById('musicNameInput');
    const showMusicNameCheckbox = document.getElementById('showMusicName');

    if (hitTextInputEl) {
      hitTextInputEl.addEventListener('input', () => updatePreviewSize());
    }
    if (phoneTextPrefixEl) {
      phoneTextPrefixEl.addEventListener('input', () => updatePreviewSize());
    }
    if (musicNameInputEl) {
      musicNameInputEl.addEventListener('input', () => {
        updateMusicNamePreview();
        updatePreviewSize();
      });
    }
    if (showMusicNameCheckbox) {
      showMusicNameCheckbox.addEventListener('change', () => {
        updateMusicNamePreview();
        updatePreviewSize();
      });
    }

    // Função para atualizar preview com cor de fundo
    function updatePreviewBackgroundColor() {
      const thumb = document.getElementById('thumb');
      if (thumb && backgroundColorInput) {
        const color = backgroundColorInput.value;
        thumb.style.backgroundColor = color;
        const thumbBg = document.getElementById('thumbBackground');
        if (thumbBg) {
          thumbBg.style.display = 'none';
        }
      }
    }

    // Função para renderizar a lista de imagens como carrossel
    function renderImagesList() {
      const imagesList = document.getElementById('imagesList');
      const imagesCount = document.getElementById('imagesCount');
      const imagesPreviewContainer = document.getElementById('imagesPreviewContainer');
      const randomTransitionsCheckbox = document.getElementById('randomTransitions');

      if (!imagesList) return;

      imagesCount.textContent = backgroundImages.length;

      if (backgroundImages.length === 0) {
        imagesPreviewContainer.style.display = 'none';
        imagesList.innerHTML = '';
        currentCarouselIndex = 0;
        return;
      }

      imagesPreviewContainer.style.display = 'block';

      // Ajustar índice se necessário
      if (currentCarouselIndex >= backgroundImages.length) {
        currentCarouselIndex = backgroundImages.length - 1;
      }

      let html = `
        <div class="images-carousel-container">
          <div class="images-carousel" id="imagesCarousel">
      `;

      backgroundImages.forEach((img, index) => {
        const isRandomEnabled = randomTransitionsCheckbox?.checked;

        // Garantir valores padrão
        if (!img.transitionDuration) img.transitionDuration = 1.5;
        if (!img.transition) img.transition = 'fade';
        if (!img.position) img.position = 'center-center';

        // Gerar ou obter cor para esta imagem na timeline (sem repetições)
        if (!imageTimelineColors.has(index)) {
          const usedColors = Array.from(imageTimelineColors.values());
          imageTimelineColors.set(index, generateRandomColor(usedColors));
        }

        html += `
          <div class="image-card-wrapper" data-carousel-index="${index}" draggable="true" data-drag-index="${index}">
            <div class="image-card" data-index="${index}">
              <span class="image-card-number">${index + 1}</span>
              <button type="button" class="image-card-remove" data-index="${index}" title="Remover">✕</button>
              <img src="${img.url}" alt="Imagem ${index + 1}" class="image-card-thumb" draggable="false">
              <div class="image-card-controls">
                <select class="duration-select" data-index="${index}" style="border:2px solid #e6c0c0">
                  ${durationOptions.map(d => `<option value="${d.value}" ${img.transitionDuration === d.value ? 'selected' : ''}>${d.label}</option>`).join('')}
                </select>
                <select class="transition-select" data-index="${index}" ${isRandomEnabled ? 'disabled style="opacity:0.5;border:2px solid #dac5ff"' : 'style="border:2px solid #dac5ff"'}>
                  ${transitionTypes.map(t => `<option value="${t.value}" ${img.transition === t.value ? 'selected' : ''}>${t.label}</option>`).join('')}
                </select>
                <select class="position-select" data-index="${index}" style="border:2px solid #a4e6bf">
                  ${positionOptions.map(p => `<option value="${p.value}" ${img.position === p.value ? 'selected' : ''}>${p.label}</option>`).join('')}
                </select>
                <!-- Indicador de cor da timeline -->
                <div class="image-timeline-color-indicator" style="background-color:${imageTimelineColors.get(index)};border-top-left-radius:8px;border-top-right-radius:8px"></div>
              </div>
            </div>
            ${index < backgroundImages.length - 1 ? '<div class="image-arrow"><i class="fas fa-chevron-right"></i></div>' : ''}
          </div>
        `;
      });

      html += `
          </div>
          <div class="carousel-controls">
            <button type="button" class="carousel-btn" id="carouselPrev"><i class="fas fa-chevron-left"></i></button>
            <div class="carousel-dots ${backgroundImages.length > 10 ? 'hidden' : ''}" id="carouselDots">
              ${backgroundImages.map((_, i) => `<span class="carousel-dot ${i === currentCarouselIndex ? 'active' : ''}" data-index="${i}"></span>`).join('')}
            </div>
            <span class="carousel-counter" id="carouselCounter">${currentCarouselIndex + 1} / ${backgroundImages.length}</span>
            <button type="button" class="carousel-btn" id="carouselNext"><i class="fas fa-chevron-right"></i></button>
          </div>
          <div class="swipe-hint">
            <i class="fas fa-hand-pointer"></i> Deslize para ver mais
          </div>
        </div>
      `;

      imagesList.innerHTML = html;

      // Inicializar carrossel
      const carousel = document.getElementById('imagesCarousel');
      const prevBtn = document.getElementById('carouselPrev');
      const nextBtn = document.getElementById('carouselNext');
      const dots = document.querySelectorAll('.carousel-dot');
      const counter = document.getElementById('carouselCounter');

      // Função para atualizar controles
      function updateCarouselControls() {
        prevBtn.disabled = currentCarouselIndex === 0;
        nextBtn.disabled = currentCarouselIndex >= backgroundImages.length - 1;
        dots.forEach((dot, i) => {
          dot.classList.toggle('active', i === currentCarouselIndex);
        });
        counter.textContent = `${currentCarouselIndex + 1} / ${backgroundImages.length}`;
      }

      // Função para scrollar para um índice
      function scrollToIndex(index) {
        const wrapper = carousel.querySelector(`[data-carousel-index="${index}"]`);
        if (wrapper) {
          wrapper.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
          currentCarouselIndex = index;
          updateCarouselControls();
        }
      }

      // Event listeners dos botões
      prevBtn.addEventListener('click', () => {
        if (currentCarouselIndex > 0) {
          scrollToIndex(currentCarouselIndex - 1);
        }
      });

      nextBtn.addEventListener('click', () => {
        if (currentCarouselIndex < backgroundImages.length - 1) {
          scrollToIndex(currentCarouselIndex + 1);
        }
      });

      // Event listeners dos dots
      dots.forEach(dot => {
        dot.addEventListener('click', () => {
          scrollToIndex(parseInt(dot.dataset.index));
        });
      });

      // Detectar scroll manual
      let scrollTimeout;
      carousel.addEventListener('scroll', () => {
        clearTimeout(scrollTimeout);
        scrollTimeout = setTimeout(() => {
          // Encontrar qual item está mais visível
          const carouselRect = carousel.getBoundingClientRect();
          let closestIndex = 0;
          let closestDistance = Infinity;

          document.querySelectorAll('.image-card-wrapper').forEach((wrapper, index) => {
            const rect = wrapper.getBoundingClientRect();
            const distance = Math.abs(rect.left - carouselRect.left);
            if (distance < closestDistance) {
              closestDistance = distance;
              closestIndex = index;
            }
          });

          currentCarouselIndex = closestIndex;
          updateCarouselControls();
        }, 100);
      });

      updateCarouselControls();

      // Implementar drag and drop para reordenar imagens
      let draggedElement = null;
      let draggedIndex = null;

      const wrappers = carousel.querySelectorAll('.image-card-wrapper');

      wrappers.forEach((wrapper, index) => {
        // Prevenir drag no botão de remover e no select
        const removeBtn = wrapper.querySelector('.image-card-remove');
        const select = wrapper.querySelector('.transition-select');

        if (removeBtn) {
          removeBtn.addEventListener('mousedown', (e) => {
            e.stopPropagation();
          });
        }

        if (select) {
          select.addEventListener('mousedown', (e) => {
            e.stopPropagation();
          });
        }

        // Drag start
        wrapper.addEventListener('dragstart', (e) => {
          draggedElement = wrapper;
          draggedIndex = parseInt(wrapper.dataset.dragIndex);
          wrapper.classList.add('dragging');
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/html', wrapper.innerHTML);
        });

        // Drag end
        wrapper.addEventListener('dragend', (e) => {
          wrapper.classList.remove('dragging');
          carousel.querySelectorAll('.image-card-wrapper').forEach(w => {
            w.classList.remove('drag-over');
          });
          draggedElement = null;
          draggedIndex = null;
        });

        // Drag over
        wrapper.addEventListener('dragover', (e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';

          const afterElement = getDragAfterElement(carousel, e.clientX);
          const dragging = carousel.querySelector('.dragging');

          if (dragging && afterElement == null) {
            carousel.appendChild(dragging);
          } else if (dragging && afterElement) {
            carousel.insertBefore(dragging, afterElement);
          }

          // Adicionar classe visual de feedback
          if (wrapper !== draggedElement) {
            wrapper.classList.add('drag-over');
          }
        });

        // Drag leave
        wrapper.addEventListener('dragleave', (e) => {
          wrapper.classList.remove('drag-over');
        });

        // Drop
        wrapper.addEventListener('drop', (e) => {
          e.preventDefault();
          e.stopPropagation();

          if (draggedElement && draggedIndex !== null) {
            // Encontrar o novo índice baseado na posição atual do elemento arrastado no DOM
            const allWrappers = Array.from(carousel.querySelectorAll('.image-card-wrapper'));
            const newIndex = allWrappers.indexOf(draggedElement);

            if (draggedIndex !== newIndex && newIndex !== -1) {
              // Reordenar o array backgroundImages
              const draggedItem = backgroundImages[draggedIndex];
              const draggedColor = imageTimelineColors.get(draggedIndex);

              // Reordenar imagens
              backgroundImages.splice(draggedIndex, 1);
              backgroundImages.splice(newIndex, 0, draggedItem);

              // Reordenar cores na timeline
              const newColorMap = new Map();
              backgroundImages.forEach((img, index) => {
                if (index === newIndex) {
                  // Esta é a imagem que foi movida, usar sua cor original
                  newColorMap.set(index, draggedColor);
                } else {
                  // Para outras imagens, manter ou ajustar cores
                  const oldIndex = index < draggedIndex ? index : index + 1;
                  if (imageTimelineColors.has(oldIndex)) {
                    newColorMap.set(index, imageTimelineColors.get(oldIndex));
                  } else {
                    const usedColorsInMap = Array.from(newColorMap.values());
                    newColorMap.set(index, generateRandomColor(usedColorsInMap));
                  }
                }
              });
              imageTimelineColors.clear();
              newColorMap.forEach((color, index) => {
                imageTimelineColors.set(index, color);
              });

              // Re-renderizar a lista para atualizar os índices
              renderImagesList();

              // Atualizar prévia estática para usar a nova primeira imagem
              if (typeof updatePreviewBackgroundPosition === 'function') {
                updatePreviewBackgroundPosition();
              }

              // Atualizar prévia se necessário
              if (typeof updatePreview === 'function') {
                updatePreview();
              }

              // Atualizar prévia PNG
              if (typeof updatePreviewSize === 'function') {
                updatePreviewSize();
              }

              // Atualizar timeline após reordenar (preservar durações)
              isReordering = true;
              if (backgroundImages.length > 0) {
                renderTimeline();
                renderTimelineMobile();
              }
              isReordering = false;
            }
          }

          wrapper.classList.remove('drag-over');
        });
      });

      // Função auxiliar para determinar onde inserir o elemento arrastado
      function getDragAfterElement(container, x) {
        const draggableElements = [...container.querySelectorAll('.image-card-wrapper:not(.dragging)')];

        return draggableElements.reduce((closest, child) => {
          const box = child.getBoundingClientRect();
          const offset = x - box.left - box.width / 2;

          if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
          } else {
            return closest;
          }
        }, { offset: Number.NEGATIVE_INFINITY }).element;
      }

      // Adicionar event listeners para remover imagens
      imagesList.querySelectorAll('.image-card-remove').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const index = parseInt(e.currentTarget.dataset.index);
          backgroundImages.splice(index, 1);
          renderImagesList();

          // Atualizar prévia estática para usar a nova primeira imagem (se houver)
          if (typeof updatePreviewBackgroundPosition === 'function') {
            updatePreviewBackgroundPosition();
          }

          updatePreviewSize();
          updateStartButtonState();

          // Atualizar timeline após remover imagem
          if (backgroundImages.length > 0) {
            renderTimeline();
          } else {
            const timelineContainer = document.getElementById('imagesTimelineContainer');
            if (timelineContainer) timelineContainer.style.display = 'none';
          }
        });
      });

      // Adicionar event listeners para mudança de duração
      imagesList.querySelectorAll('.duration-select').forEach(select => {
        select.addEventListener('change', (e) => {
          const index = parseInt(e.target.dataset.index);
          backgroundImages[index].transitionDuration = parseFloat(e.target.value);

          // Se for a primeira imagem (índice 0), atualizar prévia estática
          if (index === 0) {
            updatePreviewSize();
            if (typeof updatePreviewBackgroundPosition === 'function') {
              updatePreviewBackgroundPosition();
            }
          }
        });
      });

      // Adicionar event listeners para mudança de transição
      imagesList.querySelectorAll('.transition-select').forEach(select => {
        select.addEventListener('change', (e) => {
          const index = parseInt(e.target.dataset.index);
          backgroundImages[index].transition = e.target.value;

          // Se for a primeira imagem, atualizar prévia estática
          if (index === 0) {
            updatePreviewSize();
          }
        });
      });

      // Adicionar event listeners para mudança de posição
      imagesList.querySelectorAll('.position-select').forEach(select => {
        select.addEventListener('change', (e) => {
          const index = parseInt(e.target.dataset.index);
          const oldPosition = backgroundImages[index].position;
          backgroundImages[index].position = e.target.value;

          // Não alterar cor da timeline ao mudar posição

          // Se for a primeira imagem, atualizar prévia estática
          if (index === 0) {
            updatePreviewSize();
            if (typeof updatePreviewBackgroundPosition === 'function') {
              updatePreviewBackgroundPosition();
            }
          }
        });
      });

      // Renderizar timeline se houver imagens e áudio carregado
      if (backgroundImages.length > 0) {
        const timelineContainer = document.getElementById('imagesTimelineContainer');
        if (timelineContainer) {
          timelineContainer.style.display = 'block';
          renderTimeline();
        }
      }
    }

    // Função para obter duração do trecho selecionado do áudio
    function getAudioDuration() {
      const rangeStart = document.getElementById('rangeStart');
      const rangeEnd = document.getElementById('rangeEnd');

      // Se os controles de trecho existirem e estiverem habilitados, usar o trecho selecionado
      if (rangeStart && rangeEnd && !rangeStart.disabled && !rangeEnd.disabled) {
        const startTime = parseFloat(rangeStart.value) || 0;
        const endTime = parseFloat(rangeEnd.value) || 0;
        const duration = endTime - startTime;
        if (duration > 0) {
          return duration;
        }
      }

      // Caso contrário, usar duração total do áudio
      const audioElement = document.getElementById('audioPlayer');
      if (audioElement && audioElement.duration && !isNaN(audioElement.duration)) {
        return audioElement.duration;
      }
      // Tentar obter do input de duração se existir
      const durationInput = document.getElementById('duration');
      if (durationInput && durationInput.value) {
        return parseFloat(durationInput.value);
      }
      return 0;
    }

    // Variável para rastrear o último trecho selecionado
    let lastAudioTrim = { start: 0, end: 0 };

    // Função para recalcular proporcionalmente as durações das imagens
    function recalculateImageDurationsProportionally(oldDuration, newDuration) {
      if (!backgroundImages || backgroundImages.length === 0) return;

      const ratio = newDuration / oldDuration;

      backgroundImages.forEach((img) => {
        if (img.duration && img.duration > 0) {
          img.duration = img.duration * ratio;
        }
      });

      // Recalcular startTime e endTime de todas as imagens
      let cumulativeTime = 0;
      backgroundImages.forEach((img) => {
        img.startTime = cumulativeTime;
        img.endTime = cumulativeTime + img.duration;
        cumulativeTime = img.endTime;
      });

      // Ajustar última imagem para garantir que cubra até o final
      const totalDuration = getAudioDuration();
      if (backgroundImages.length > 0) {
        const lastImg = backgroundImages[backgroundImages.length - 1];
        if (lastImg.endTime < totalDuration) {
          lastImg.duration = totalDuration - lastImg.startTime;
          lastImg.endTime = totalDuration;
        }
      }
    }

    // Função para verificar se o trecho do áudio foi alterado e recalcular automaticamente
    function checkAudioTrimChange() {
      const rangeStart = document.getElementById('rangeStart');
      const rangeEnd = document.getElementById('rangeEnd');

      if (!rangeStart || !rangeEnd || rangeStart.disabled || rangeEnd.disabled) {
        return;
      }

      const currentStart = parseFloat(rangeStart.value) || 0;
      const currentEnd = parseFloat(rangeEnd.value) || 0;

      // Verificar se houve mudança significativa (mais de 0.1 segundos)
      if (Math.abs(currentStart - lastAudioTrim.start) > 0.1 ||
        Math.abs(currentEnd - lastAudioTrim.end) > 0.1) {

        const oldDuration = lastAudioTrim.end - lastAudioTrim.start;
        const newDuration = currentEnd - currentStart;

        // Se houver imagens e a duração mudou significativamente, recalcular automaticamente
        if (backgroundImages && backgroundImages.length > 0 &&
          Math.abs(oldDuration - newDuration) > 0.1 && oldDuration > 0) {

          // Recalcular proporcionalmente sem mostrar mensagem
          recalculateImageDurationsProportionally(oldDuration, newDuration);
          // Atualizar último trecho conhecido
          lastAudioTrim.start = currentStart;
          lastAudioTrim.end = currentEnd;
          renderTimeline();
        } else {
          // Se não há imagens ou a duração não mudou significativamente, apenas atualizar
          lastAudioTrim.start = currentStart;
          lastAudioTrim.end = currentEnd;
          renderTimeline();
        }
      }
    }

    // Função para formatar tempo em MM:SS
    function formatTime(seconds) {
      const mins = Math.floor(seconds / 60);
      const secs = Math.floor(seconds % 60);
      return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    // Variável para rastrear se estamos reordenando (para preservar durações)
    let isReordering = false;

    // Função para renderizar a timeline
    function renderTimeline() {
      const timeline = document.getElementById('imagesTimeline');
      const markersContainer = document.getElementById('timelineMarkers');
      const totalDurationDisplay = document.getElementById('totalDurationDisplay');
      const totalDurationMobile = document.getElementById('totalDurationMobile');

      if (!timeline || !backgroundImages || backgroundImages.length === 0) {
        // Renderizar lista mobile mesmo sem timeline desktop
        renderTimelineMobile();
        return;
      }

      const totalDuration = getAudioDuration();
      if (totalDuration === 0) {
        timeline.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:var(--muted);font-size:12px">Carregue um áudio para visualizar a timeline</div>';
        if (markersContainer) markersContainer.innerHTML = '';
        if (totalDurationDisplay) totalDurationDisplay.textContent = '0:00';
        if (totalDurationMobile) totalDurationMobile.textContent = '0:00';
        return;
      }

      // Se não estamos reordenando, preservar durações existentes
      let defaultDuration;
      let cumulativeTime = 0;

      // Verificar se todas as imagens têm durações válidas
      const allHaveDurations = backgroundImages.every(img => img.duration && img.duration > 0);

      if (!allHaveDurations || !isReordering) {
        // Se não estamos reordenando, preservar durações existentes e apenas recalcular startTime/endTime
        backgroundImages.forEach((img, index) => {
          if (!img.duration || img.duration <= 0) {
            // Se não tem duração, calcular proporcionalmente
            const remainingImages = backgroundImages.length - index;
            const remainingTime = totalDuration - cumulativeTime;
            img.duration = remainingTime / remainingImages;
          }
          img.startTime = cumulativeTime;
          img.endTime = cumulativeTime + img.duration;
          cumulativeTime = img.endTime;
        });
      } else {
        // Se estamos reordenando, apenas recalcular startTime/endTime mantendo durações
        backgroundImages.forEach((img, index) => {
          img.startTime = cumulativeTime;
          img.endTime = cumulativeTime + img.duration;
          cumulativeTime = img.endTime;
        });
      }

      // Ajustar última imagem para garantir que cubra até o final
      if (backgroundImages.length > 0) {
        const lastImg = backgroundImages[backgroundImages.length - 1];
        const remainingTime = totalDuration - lastImg.startTime;
        if (remainingTime > 0 && Math.abs(remainingTime - lastImg.duration) > 0.1) {
          // Só ajustar se a diferença for significativa
          lastImg.duration = remainingTime;
          lastImg.endTime = totalDuration;
        }
      }

      // Atualizar total duration
      if (totalDurationDisplay) totalDurationDisplay.textContent = formatTime(totalDuration);
      if (totalDurationMobile) totalDurationMobile.textContent = formatTime(totalDuration);

      // Renderizar timeline
      timeline.innerHTML = '';

      backgroundImages.forEach((img, index) => {
        const leftPercent = (img.startTime / totalDuration) * 100;
        const widthPercent = (img.duration / totalDuration) * 100;

        // Obter ou gerar cor aleatória para esta imagem (sem repetições)
        if (!imageTimelineColors.has(index)) {
          const usedColors = Array.from(imageTimelineColors.values());
          imageTimelineColors.set(index, generateRandomColor(usedColors));
        }
        const color = imageTimelineColors.get(index);

        const segment = document.createElement('div');
        segment.className = 'timeline-segment';
        segment.dataset.index = index;
        segment.style.left = leftPercent + '%';
        segment.style.width = widthPercent + '%';
        segment.style.backgroundColor = color;
        segment.style.borderRight = index < backgroundImages.length - 1 ? '2px solid rgba(255,255,255,0.3)' : 'none';

        segment.innerHTML = `
          <div class="timeline-segment-resize timeline-segment-resize-left" data-index="${index}" data-side="left"></div>
          <div class="timeline-segment-resize timeline-segment-resize-right" data-index="${index}" data-side="right"></div>
          <div class="timeline-segment-content">
            <div class="timeline-segment-number">${index + 1}</div>
            <div class="timeline-segment-duration">${formatTime(img.duration)}</div>
          </div>
        `;

        timeline.appendChild(segment);
      });

      // Adicionar marcadores de tempo
      if (markersContainer) {
        markersContainer.innerHTML = '';
        const numMarkers = Math.min(6, Math.ceil(totalDuration / 10) + 1);
        for (let i = 0; i < numMarkers; i++) {
          const time = (i / (numMarkers - 1)) * totalDuration;
          const marker = document.createElement('div');
          marker.className = 'timeline-marker-point';
          marker.textContent = formatTime(time);
          markersContainer.appendChild(marker);
        }
      }

      // Atualizar duração total
      if (totalDurationDisplay) {
        totalDurationDisplay.textContent = formatTime(totalDuration);
      }

      // Adicionar event listeners para redimensionamento
      setupTimelineResize();

      // Renderizar também a versão mobile
      renderTimelineMobile();
    }

    // Função para renderizar timeline mobile (lista vertical com inputs)
    function renderTimelineMobile() {
      const timelineMobileList = document.getElementById('timelineMobileList');
      const totalDurationMobile = document.getElementById('totalDurationMobile');

      if (!timelineMobileList || !backgroundImages || backgroundImages.length === 0) {
        return;
      }

      const totalDuration = getAudioDuration();
      if (totalDuration === 0) {
        timelineMobileList.innerHTML = '<div style="text-align:center;padding:20px;color:var(--muted);font-size:12px">Carregue um áudio para visualizar a timeline</div>';
        if (totalDurationMobile) totalDurationMobile.textContent = '0:00';
        return;
      }

      // Atualizar total duration
      if (totalDurationMobile) totalDurationMobile.textContent = formatTime(totalDuration);

      // Limpar lista
      timelineMobileList.innerHTML = '';

      // Renderizar cada imagem
      backgroundImages.forEach((img, index) => {
        const item = document.createElement('div');
        item.style.cssText = 'display:flex;align-items:center;gap:10px;padding:12px;background:#fff;border:2px solid var(--border);border-radius:8px;margin-bottom:8px';

        // Cor da timeline
        const color = imageTimelineColors.get(index) || '#d97706';

        item.innerHTML = `
          <div style="width:40px;height:40px;background:${color};border-radius:8px;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;flex-shrink:0;align-self:flex-start;margin-top:24px">${index + 1}</div>
          <div style="flex:1;display:flex;flex-direction:column;gap:0">
            <label style="font-size:11px;color:var(--muted);font-weight:600;margin-bottom:4px">Duração (segundos)</label>
            <div style="display:flex;gap:8px;align-items:center">
              <input type="number" class="timeline-duration-input" data-index="${index}" min="2" step="0.1" value="${img.duration ? img.duration.toFixed(1) : ''}" style="flex:1;padding:8px;border:2px solid var(--border);border-radius:6px;font-size:14px;text-align:center">
              <button type="button" class="timeline-duration-decrease" data-index="${index}" style="width:40px;height:40px;border:2px solid var(--accent);background:#fff;color:var(--accent);border-radius:8px;cursor:pointer;font-weight:bold;font-size:24px;display:flex;align-items:center;justify-content:center;padding:0;line-height:1">−</button>
              <button type="button" class="timeline-duration-increase" data-index="${index}" style="width:40px;height:40px;border:2px solid var(--accent);background:var(--accent);color:#fff;border-radius:8px;cursor:pointer;font-weight:bold;font-size:24px;display:flex;align-items:center;justify-content:center;padding:0;line-height:1">+</button>
            </div>
            <div style="font-size:10px;color:var(--muted);margin-top:4px">Início: ${formatTime(img.startTime || 0)} | Fim: ${formatTime(img.endTime || 0)}</div>
          </div>
        `;

        timelineMobileList.appendChild(item);
      });

      // Adicionar event listeners para inputs de duração
      timelineMobileList.querySelectorAll('.timeline-duration-input').forEach(input => {
        input.addEventListener('blur', (e) => {
          const index = parseInt(e.target.dataset.index);
          const newDuration = parseFloat(e.target.value);
          if (!isNaN(newDuration) && newDuration >= 2) {
            updateImageDuration(index, newDuration);
          } else {
            // Restaurar valor anterior
            e.target.value = backgroundImages[index].duration.toFixed(1);
          }
        });

        input.addEventListener('keypress', (e) => {
          if (e.key === 'Enter') {
            e.target.blur();
          }
        });
      });

      // Botões de incremento/decremento
      timelineMobileList.querySelectorAll('.timeline-duration-decrease').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const index = parseInt(e.target.dataset.index);
          const current = backgroundImages[index].duration || 0;
          const newDuration = Math.max(2, current - 0.5);
          updateImageDuration(index, newDuration);
        });
      });

      timelineMobileList.querySelectorAll('.timeline-duration-increase').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const index = parseInt(e.target.dataset.index);
          const current = backgroundImages[index].duration || 0;
          const totalDuration = getAudioDuration();
          const maxDuration = totalDuration - (backgroundImages[index].startTime || 0);
          const newDuration = Math.min(maxDuration, current + 0.5);
          updateImageDuration(index, newDuration);
        });
      });
    }

    // Função para atualizar duração de uma imagem
    function updateImageDuration(index, newDuration) {
      if (!backgroundImages || !backgroundImages[index]) return;

      const img = backgroundImages[index];
      const oldDuration = img.duration || 0;
      img.duration = newDuration;
      img.endTime = (img.startTime || 0) + newDuration;

      // Ajustar imagens seguintes
      let cumulativeTime = img.endTime;
      for (let i = index + 1; i < backgroundImages.length; i++) {
        backgroundImages[i].startTime = cumulativeTime;
        backgroundImages[i].endTime = cumulativeTime + (backgroundImages[i].duration || 0);
        cumulativeTime = backgroundImages[i].endTime;
      }

      // Ajustar última imagem se necessário
      const totalDuration = getAudioDuration();
      if (backgroundImages.length > 0) {
        const lastImg = backgroundImages[backgroundImages.length - 1];
        if (lastImg.endTime > totalDuration) {
          lastImg.duration = totalDuration - lastImg.startTime;
          lastImg.endTime = totalDuration;
        }
      }

      // Atualizar timeline desktop e mobile
      renderTimeline();
    }

    // Função para configurar redimensionamento da timeline
    function setupTimelineResize() {
      const timeline = document.getElementById('imagesTimeline');
      if (!timeline) return;

      let isResizing = false;
      let resizeIndex = null;
      let resizeSide = null;
      let startX = 0;
      let startLeft = 0;
      let startWidth = 0;
      let totalDuration = getAudioDuration();

      timeline.querySelectorAll('.timeline-segment-resize').forEach(resizeHandle => {
        // Evento para mouse
        resizeHandle.addEventListener('mousedown', (e) => {
          e.preventDefault();
          e.stopPropagation();
          isResizing = true;
          resizeIndex = parseInt(resizeHandle.dataset.index);
          resizeSide = resizeHandle.dataset.side;
          startX = e.clientX;

          const segment = timeline.querySelector(`.timeline-segment[data-index="${resizeIndex}"]`);
          if (segment) {
            const rect = timeline.getBoundingClientRect();
            startLeft = (segment.offsetLeft / rect.width) * totalDuration;
            startWidth = (segment.offsetWidth / rect.width) * totalDuration;
          }

          document.addEventListener('mousemove', handleResize);
          document.addEventListener('mouseup', stopResize);
        });

        // Evento para touch (mobile)
        resizeHandle.addEventListener('touchstart', (e) => {
          e.preventDefault();
          e.stopPropagation();
          isResizing = true;
          resizeIndex = parseInt(resizeHandle.dataset.index);
          resizeSide = resizeHandle.dataset.side;
          const touch = e.touches[0];
          startX = touch.clientX;

          const segment = timeline.querySelector(`.timeline-segment[data-index="${resizeIndex}"]`);
          if (segment) {
            const rect = timeline.getBoundingClientRect();
            startLeft = (segment.offsetLeft / rect.width) * totalDuration;
            startWidth = (segment.offsetWidth / rect.width) * totalDuration;
          }

          document.addEventListener('touchmove', handleResizeTouch, { passive: false });
          document.addEventListener('touchend', stopResize);
        }, { passive: false });
      });

      // Função para handle resize com touch
      function handleResizeTouch(e) {
        if (!isResizing || resizeIndex === null) return;
        e.preventDefault();
        const touch = e.touches[0];
        const rect = timeline.getBoundingClientRect();
        const deltaX = touch.clientX - startX;
        const deltaTime = (deltaX / rect.width) * totalDuration;

        const img = backgroundImages[resizeIndex];
        if (!img) return;

        const minDuration = 2; // Duração mínima de 2 segundos

        if (resizeSide === 'left') {
          const prevImg = resizeIndex > 0 ? backgroundImages[resizeIndex - 1] : null;

          if (!prevImg) {
            const newStartTime = Math.max(0, Math.min(startLeft + deltaTime, img.endTime - minDuration));
            const newDuration = img.endTime - newStartTime;
            if (newDuration >= minDuration) {
              img.startTime = newStartTime;
              img.duration = newDuration;
            }
          } else {
            const proposedNewStartTime = startLeft + deltaTime;
            const proposedPrevEndTime = proposedNewStartTime;

            const prevNewDuration = proposedPrevEndTime - prevImg.startTime;
            const imgNewDuration = img.endTime - proposedNewStartTime;

            if (prevNewDuration >= minDuration && imgNewDuration >= minDuration) {
              prevImg.endTime = proposedPrevEndTime;
              prevImg.duration = prevNewDuration;
              img.startTime = proposedNewStartTime;
              img.duration = imgNewDuration;
            }
          }
        } else if (resizeSide === 'right') {
          const nextImg = resizeIndex < backgroundImages.length - 1 ? backgroundImages[resizeIndex + 1] : null;

          if (!nextImg) {
            const newEndTime = Math.max(img.startTime + minDuration, Math.min(startLeft + startWidth + deltaTime, totalDuration));
            const newDuration = newEndTime - img.startTime;
            if (newDuration >= minDuration) {
              img.duration = newDuration;
              img.endTime = newEndTime;
            }
          } else {
            const proposedNewEndTime = startLeft + startWidth + deltaTime;
            const proposedNextStartTime = proposedNewEndTime;

            const imgNewDuration = proposedNewEndTime - img.startTime;
            const nextNewDuration = nextImg.endTime - proposedNextStartTime;

            if (imgNewDuration >= minDuration && nextNewDuration >= minDuration) {
              img.endTime = proposedNewEndTime;
              img.duration = imgNewDuration;
              nextImg.startTime = proposedNextStartTime;
              nextImg.duration = nextNewDuration;
            }
          }
        }

        // Garantir que não há sobreposição ou gaps
        if (resizeSide === 'left' && resizeIndex > 0) {
          const prevImg = backgroundImages[resizeIndex - 1];
          if (prevImg && prevImg.endTime !== img.startTime) {
            prevImg.endTime = img.startTime;
            prevImg.duration = prevImg.endTime - prevImg.startTime;
          }
        }
        if (resizeSide === 'right' && resizeIndex < backgroundImages.length - 1) {
          const nextImg = backgroundImages[resizeIndex + 1];
          if (nextImg && nextImg.startTime !== img.endTime) {
            nextImg.startTime = img.endTime;
            nextImg.duration = nextImg.endTime - nextImg.startTime;
          }
        }

        // Atualizar timeline visualmente
        updateImagesTimeline();
      }

      function handleResize(e) {
        if (!isResizing || resizeIndex === null) return;

        const rect = timeline.getBoundingClientRect();
        const deltaX = e.clientX - startX;
        const deltaTime = (deltaX / rect.width) * totalDuration;

        const img = backgroundImages[resizeIndex];
        if (!img) return;

        const minDuration = 2; // Duração mínima de 2 segundos

        if (resizeSide === 'left') {
          // Ao arrastar a borda esquerda para a direita (aumentar duração da imagem anterior, diminuir desta)
          const prevImg = resizeIndex > 0 ? backgroundImages[resizeIndex - 1] : null;

          if (!prevImg) {
            // Primeira imagem: só pode mover até o limite mínimo
            const newStartTime = Math.max(0, Math.min(startLeft + deltaTime, img.endTime - minDuration));
            const newDuration = img.endTime - newStartTime;
            if (newDuration >= minDuration) {
              img.startTime = newStartTime;
              img.duration = newDuration;
            }
          } else {
            // Tem imagem anterior: ajustar ambas
            const proposedNewStartTime = startLeft + deltaTime;
            const proposedPrevEndTime = proposedNewStartTime;

            // Verificar limites
            const prevNewDuration = proposedPrevEndTime - prevImg.startTime;
            const imgNewDuration = img.endTime - proposedNewStartTime;

            if (prevNewDuration >= minDuration && imgNewDuration >= minDuration) {
              prevImg.endTime = proposedPrevEndTime;
              prevImg.duration = prevNewDuration;
              img.startTime = proposedNewStartTime;
              img.duration = imgNewDuration;
            }
          }
        } else if (resizeSide === 'right') {
          // Ao arrastar a borda direita (aumentar/diminuir duração desta imagem)
          const nextImg = resizeIndex < backgroundImages.length - 1 ? backgroundImages[resizeIndex + 1] : null;

          if (!nextImg) {
            // Última imagem: pode ir até o final
            const newEndTime = Math.max(img.startTime + minDuration, Math.min(startLeft + startWidth + deltaTime, totalDuration));
            const newDuration = newEndTime - img.startTime;
            if (newDuration >= minDuration) {
              img.duration = newDuration;
              img.endTime = newEndTime;
            }
          } else {
            // Tem imagem seguinte: ajustar ambas
            const proposedNewEndTime = startLeft + startWidth + deltaTime;
            const proposedNextStartTime = proposedNewEndTime;

            // Verificar limites
            const imgNewDuration = proposedNewEndTime - img.startTime;
            const nextNewDuration = nextImg.endTime - proposedNextStartTime;

            if (imgNewDuration >= minDuration && nextNewDuration >= minDuration) {
              img.endTime = proposedNewEndTime;
              img.duration = imgNewDuration;
              nextImg.startTime = proposedNextStartTime;
              nextImg.duration = nextNewDuration;
            }
          }
        }

        // Garantir que não há sobreposição ou gaps - ajustar apenas as imagens adjacentes
        if (resizeSide === 'left' && resizeIndex > 0) {
          // Garantir que a imagem anterior termina onde esta começa
          const prevImg = backgroundImages[resizeIndex - 1];
          if (prevImg && prevImg.endTime !== img.startTime) {
            prevImg.endTime = img.startTime;
            prevImg.duration = prevImg.endTime - prevImg.startTime;
            // Se a imagem anterior ficou muito pequena, ajustar
            if (prevImg.duration < minDuration) {
              const adjustment = minDuration - prevImg.duration;
              prevImg.duration = minDuration;
              prevImg.endTime = prevImg.startTime + minDuration;
              img.startTime = prevImg.endTime;
              img.duration = img.endTime - img.startTime;
            }
          }
        }

        if (resizeSide === 'right' && resizeIndex < backgroundImages.length - 1) {
          // Garantir que a imagem seguinte começa onde esta termina
          const nextImg = backgroundImages[resizeIndex + 1];
          if (nextImg && nextImg.startTime !== img.endTime) {
            nextImg.startTime = img.endTime;
            nextImg.duration = nextImg.endTime - nextImg.startTime;
            // Se a imagem seguinte ficou muito pequena, ajustar
            if (nextImg.duration < minDuration) {
              const adjustment = minDuration - nextImg.duration;
              nextImg.duration = minDuration;
              nextImg.endTime = nextImg.startTime + minDuration;
              img.endTime = nextImg.startTime;
              img.duration = img.endTime - img.startTime;
            }
          }
        }

        // Ajustar última imagem para garantir que cubra até o final (apenas se for a última)
        if (resizeIndex === backgroundImages.length - 1 && resizeSide === 'right') {
          const lastImg = backgroundImages[backgroundImages.length - 1];
          if (lastImg.endTime < totalDuration) {
            lastImg.duration = totalDuration - lastImg.startTime;
            lastImg.endTime = totalDuration;
          }
        }

        renderTimeline();
      }

      function stopResize() {
        isResizing = false;
        resizeIndex = null;
        resizeSide = null;
        document.removeEventListener('mousemove', handleResize);
        document.removeEventListener('mouseup', stopResize);
        document.removeEventListener('touchmove', handleResizeTouch);
        document.removeEventListener('touchend', stopResize);
      }
    }

    // Atualizar timeline quando áudio for carregado
    // audioPlayer já foi declarado anteriormente, apenas usar
    if (audioPlayer) {
      audioPlayer.addEventListener('loadedmetadata', () => {
        if (backgroundImages.length > 0) {
          renderTimeline();
        }
      });
    }

    // Event listener para checkbox de transições aleatórias
    document.getElementById('randomTransitions')?.addEventListener('change', (e) => {
      const selects = document.querySelectorAll('.transition-select');
      selects.forEach(select => {
        select.disabled = e.target.checked;
        if (e.target.checked) {
          select.style.opacity = '0.5';
        } else {
          select.style.opacity = '1';
        }
      });
    });

    // Função para obter transição aleatória
    function getRandomTransition() {
      return transitionTypes[Math.floor(Math.random() * transitionTypes.length)].value;
    }

    // Atualiza previews de imagens quando o usuário faz upload
    backgroundInput.addEventListener('change', async e => {
      const files = Array.from(e.target.files);

      if (files.length > 0) {
        // Adicionar novas imagens ao array
        for (const file of files) {
          const url = URL.createObjectURL(file);
          const newIndex = backgroundImages.length;
          backgroundImages.push({
            file: file,
            url: url,
            name: file.name,
            transition: 'fade', // Transição padrão: Dissolver
            transitionDuration: 1.5, // Duração padrão: 1.5s
            position: 'center-center', // Posição padrão: Centro
            duration: null // Duração na timeline será calculada ou definida pelo usuário
          });
          // Gerar cor aleatória para esta nova imagem (sem repetições)
          const usedColors = Array.from(imageTimelineColors.values());
          imageTimelineColors.set(newIndex, generateRandomColor(usedColors));
        }

        // Atualizar timeline após adicionar imagens
        renderImagesList();

        // Atualizar prévia estática para usar a primeira imagem
        if (typeof updatePreviewBackgroundPosition === 'function') {
          updatePreviewBackgroundPosition();
        }

        updatePreviewSize();
        updateStartButtonState(); // Atualizar estado do botão

        // Renderizar timeline se houver imagens e áudio carregado
        if (backgroundImages.length > 0) {
          const timelineContainer = document.getElementById('imagesTimelineContainer');
          if (timelineContainer) {
            timelineContainer.style.display = 'block';
            renderTimeline();
          }
        }
      }
    });

    // Controles de posicionamento da imagem
    document.querySelectorAll('.pos-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        // Remover classe active de todos os botões
        document.querySelectorAll('.pos-btn').forEach(b => {
          b.classList.remove('active');
          b.style.background = 'rgba(255,255,255,0.05)';
          b.style.border = '1px solid rgba(255,255,255,0.1)';
        });

        // Adicionar classe active ao botão clicado
        btn.classList.add('active');
        btn.style.background = 'var(--accent)';
        btn.style.border = '1px solid var(--accent)';

        // Atualizar posicionamento
        imagePosition = btn.getAttribute('data-pos');

        // Atualizar prévia PNG se houver imagem
        if (backgroundImages.length > 0) {
          updatePreviewSize();
        }
      });
    });

    // Função para calcular posicionamento da imagem
    function getImagePosition(bgImg, canvas, position) {
      // Garantir que position seja válido
      if (!position || typeof position !== 'string') {
        position = 'center-center';
      }

      const canvasAspect = canvas.width / canvas.height;
      const imgAspect = bgImg.width / bgImg.height;

      let drawWidth, drawHeight, drawX, drawY;

      if (imgAspect > canvasAspect) {
        // Imagem é mais larga - ajustar na altura
        drawHeight = canvas.height;
        drawWidth = bgImg.width * (canvas.height / bgImg.height);
      } else {
        // Imagem é mais alta - ajustar na largura
        drawWidth = canvas.width;
        drawHeight = bgImg.height * (canvas.width / bgImg.width);
      }

      // Calcular posição baseado no posicionamento selecionado
      const parts = position.split('-');
      const vertical = parts[0] || 'center';
      const horizontal = parts[1] || 'center';

      // Posicionamento horizontal
      if (horizontal === 'left') {
        drawX = 0;
      } else if (horizontal === 'right') {
        drawX = canvas.width - drawWidth;
      } else { // center
        drawX = (canvas.width - drawWidth) / 2;
      }

      // Posicionamento vertical
      if (vertical === 'top') {
        drawY = 0;
      } else if (vertical === 'bottom') {
        drawY = canvas.height - drawHeight;
      } else { // center
        drawY = (canvas.height - drawHeight) / 2;
      }

      return { drawX, drawY, drawWidth, drawHeight };
    }

    // Função para atualizar posicionamento no preview
    function updatePreviewBackgroundPosition() {
      const thumbBg = document.getElementById('thumbBackground');
      const firstImage = backgroundImages.length > 0 ? backgroundImages[0] : null;

      if (thumbBg && firstImage) {
        // Usar URL do blob já criado
        thumbBg.src = firstImage.url;
        thumbBg.style.display = 'block';

        // Usar a posição da primeira imagem (não a variável global imagePosition)
        const pos = firstImage.position || 'center-center';
        let objectPosition = 'center center';

        // Converter posição para object-position do CSS (formato: "horizontal vertical")
        // O formato da posição é "vertical-horizontal" (ex: "top-left")
        const parts = pos.split('-');
        const vertical = parts[0] || 'center';
        const horizontal = parts[1] || 'center';

        // Mapear para object-position do CSS
        let horizontalPos = 'center';
        let verticalPos = 'center';

        if (horizontal === 'left') horizontalPos = 'left';
        else if (horizontal === 'right') horizontalPos = 'right';
        else horizontalPos = 'center';

        if (vertical === 'top') verticalPos = 'top';
        else if (vertical === 'bottom') verticalPos = 'bottom';
        else verticalPos = 'center';

        objectPosition = `${horizontalPos} ${verticalPos}`;

        // Aplicar posicionamento
        thumbBg.style.objectPosition = objectPosition;
        thumbBg.style.objectFit = 'cover';
      } else if (thumbBg) {
        thumbBg.style.display = 'none';
      }
    }

    // Fechar modal de prévia com ESC
    document.addEventListener('keydown', (e) => {
      const videoPreviewModalEl = document.getElementById('videoPreviewModal');
      const videoPreviewPlayer = document.getElementById('videoPreviewPlayer');
      if (e.key === 'Escape' && videoPreviewModalEl?.classList.contains('active')) {
        videoPreviewModalEl.classList.remove('active');
        // Desbloquear scroll no mobile
        document.body.classList.remove('video-preview-open');
        if (videoPreviewPlayer) {
          videoPreviewPlayer.pause();
          videoPreviewPlayer.currentTime = 0;
        }
      }
    });


    // Verificar suporte para WebCodecs/MediaRecorder
    const isMediaRecorderSupported = typeof MediaRecorder !== 'undefined';
    const isWebCodecsSupported = typeof VideoEncoder !== 'undefined' && typeof AudioEncoder !== 'undefined';

    if (!isMediaRecorderSupported) {
      log('MediaRecorder não suportado neste navegador. Use Chrome, Firefox ou Edge moderno.');
      alert('MediaRecorder não suportado neste navegador. Use Chrome, Firefox ou Edge moderno.');
    }

    // Função para cancelar a geração
    function cancelGeneration() {
      log('Cancelando geração de vídeo...');
      currentGeneration.cancelled = true;

      // Parar reconhecimento de fala
      stopSpeechRecognition();

      // Parar MediaRecorder
      if (currentGeneration.recorder && (currentGeneration.recorder.state === 'recording' || currentGeneration.recorder.state === 'paused')) {
        try {
          currentGeneration.recorder.stop();
        } catch (e) {
          console.error('Erro ao parar recorder:', e);
        }
      }

      // Parar source de áudio
      if (currentGeneration.source) {
        try {
          currentGeneration.source.stop();
        } catch (e) {
          // Source já foi parado
        }
      }

      // Parar tracks de vídeo
      if (currentGeneration.videoStream) {
        currentGeneration.videoStream.getTracks().forEach(track => {
          track.stop();
        });
      }

      // Parar tracks de áudio
      if (currentGeneration.audioDestination && currentGeneration.audioDestination.stream) {
        currentGeneration.audioDestination.stream.getTracks().forEach(track => {
          track.stop();
        });
      }

      // Cancelar animação
      if (currentGeneration.animationFrameId) {
        cancelAnimationFrame(currentGeneration.animationFrameId);
      }

      // Limpar intervalo de progresso
      if (currentGeneration.progressInterval) {
        clearInterval(currentGeneration.progressInterval);
      }

      // Remover canvas do DOM
      if (currentGeneration.canvas && currentGeneration.canvas.parentNode) {
        currentGeneration.canvas.parentNode.removeChild(currentGeneration.canvas);
      }

      // Resetar estado mas MANTER cancelled = true para o callback onstop verificar
      currentGeneration.recorder = null;
      currentGeneration.source = null;
      currentGeneration.audioDestination = null;
      currentGeneration.videoStream = null;
      currentGeneration.animationFrameId = null;
      currentGeneration.progressInterval = null;
      currentGeneration.canvas = null;
      // NÃO resetar cancelled aqui - será resetado quando iniciar nova geração

      // Ocultar modal de progresso
      const progressModal = document.getElementById('progressModal');
      if (progressModal) {
        progressModal.classList.remove('active');
        // Desbloquear scroll no mobile
        document.body.classList.remove('modal-open');
      }

      // Fechar modal de prévia se estiver aberto
      const videoPreviewModal = document.getElementById('videoPreviewModal');
      if (videoPreviewModal) {
        videoPreviewModal.classList.remove('active');
        // Desbloquear scroll no mobile
        document.body.classList.remove('video-preview-open');
      }

      // Habilitar botão de gerar
      if (startBtn) startBtn.disabled = false;

      log('Geração cancelada.');
    }

    // Função para gerar vídeo com WebCodecs API
    async function generateVideoWithWebCodecs() {
      // Resetar flag de cancelamento
      currentGeneration.cancelled = false;

      const audioFile = audioInput.files[0];
      const inicio = inicioInput.value || '40s';
      const fim = fimInput.value || '';
      const fadein = fadeinInput ? fadeinInput.checked : true;
      const fadeout = fadeoutInput ? fadeoutInput.checked : true;
      const compostoresRaw = compInput ? compInput.value || '' : '';
      const composersMeta = compostoresRaw.replace(/,\s*/g, ' \/ ');
      const finalText = getBarText();

      log('Gerando vídeo com WebCodecs API...');

      // Obter dimensões do formato selecionado
      const dimensions = getVideoDimensions();
      log(`Formato selecionado: ${dimensions.width}x${dimensions.height}`);

      // Criar canvas principal
      log('Criando canvas para vídeo...');
      const canvas = document.createElement('canvas');
      canvas.width = dimensions.width;
      canvas.height = dimensions.height;
      // Usar willReadFrequently para otimizar múltiplas operações getImageData
      const ctx = canvas.getContext('2d', { willReadFrequently: true });

      // Processar áudio
      log('Processando áudio...');
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const audioBuffer = await audioFile.arrayBuffer();
      const decodedAudio = await audioContext.decodeAudioData(audioBuffer);

      // Calcular tempos
      const startSecRaw = parseTimeInput(inicio, 0);
      let endSecRaw = fim ? parseTimeInput(fim, null) : null;
      const totalDuration = decodedAudio.duration;
      const clampedStart = Math.min(Math.max(startSecRaw, 0), totalDuration);
      if (endSecRaw !== null && endSecRaw <= clampedStart) {
        endSecRaw = null;
      }
      const clampedEnd = endSecRaw !== null ? Math.min(endSecRaw, totalDuration) : totalDuration;
      const requestedDuration = clampedEnd - clampedStart;
      const sliceDuration = Math.max(0.1, requestedDuration);

      // Cortar áudio
      const sampleRate = decodedAudio.sampleRate;
      const channelData = decodedAudio.getChannelData(0);
      const startSample = Math.floor(clampedStart * sampleRate);
      // Usar a duração solicitada para calcular o endSample exato
      const exactDuration = sliceDuration; // Usar a duração solicitada, não calculada
      // Usar Math.ceil para garantir que sempre tenhamos samples suficientes
      const requiredSamples = Math.ceil(exactDuration * sampleRate);
      const endSample = Math.min(startSample + requiredSamples, channelData.length);
      const cutAudio = channelData.slice(startSample, endSample);
      // Usar a duração solicitada em vez da calculada para garantir precisão
      const duration = exactDuration;
      if (!duration || duration <= 0) {
        throw new Error('O trecho selecionado é muito curto ou inválido.');
      }

      // Aplicar fade-in e fade-out condicionalmente
      const fadeDuration = 2.5; // 2.5 segundos
      const fadeSamples = Math.floor(fadeDuration * sampleRate);

      // Aplicar fade-in se habilitado
      if (fadein) {
        for (let i = 0; i < fadeSamples && i < cutAudio.length; i++) {
          cutAudio[i] *= (i / fadeSamples);
        }
      }

      // Aplicar fade-out se habilitado
      if (fadeout) {
        for (let i = Math.max(0, cutAudio.length - fadeSamples); i < cutAudio.length; i++) {
          const fadePos = (cutAudio.length - i) / fadeSamples;
          cutAudio[i] *= fadePos;
        }
      }

      log('Codificando vídeo com MediaRecorder (WebCodecs)...');

      // Verificar se foi cancelado
      if (currentGeneration.cancelled) {
        throw new Error('Geração cancelada pelo usuário');
      }

      // Mostrar modal de progresso
      const progressModal = document.getElementById('progressModal');
      const modalProgressPercent = document.getElementById('modalProgressPercent');
      const modalProgressTime = document.getElementById('modalProgressTime');
      const modalProgressBar = document.getElementById('modalProgressBar');
      const modalProgressStatus = document.getElementById('modalProgressStatus');
      const modalCancelBtn = document.getElementById('modalCancelBtn');

      // Mostrar modal
      if (progressModal) {
        progressModal.classList.add('active');
        // Bloquear scroll no mobile
        document.body.classList.add('modal-open');
      }
      if (modalProgressPercent) modalProgressPercent.textContent = '0%';
      if (modalProgressTime) modalProgressTime.textContent = '0s / 0s';
      if (modalProgressBar) modalProgressBar.style.width = '0%';
      if (modalProgressStatus) modalProgressStatus.textContent = 'Iniciando...';

      // Event listener para cancelar do modal
      if (modalCancelBtn) {
        modalCancelBtn.onclick = () => {
          currentGeneration.cancelled = true;
          if (progressModal) {
            progressModal.classList.remove('active');
            // Desbloquear scroll no mobile
            document.body.classList.remove('modal-open');
          }
          if (startBtn) startBtn.disabled = false;
          cancelGeneration();
        };
      }

      if (startBtn) startBtn.disabled = true;

      // Obter dados do formulário para renderização
      const composersTextForVideo = compostoresRaw.replace(/,\s*/g, ' / ') || '';
      const countryCode = document.getElementById('countryCode-telefone')?.textContent || '+55';
      const telefone = telefoneInput ? telefoneInput.value.trim() || '(99) 99999-9999' : '(99) 99999-9999';

      // Obter textos personalizáveis
      const hitTextInput = document.getElementById('hitTextInput');
      const phoneTextPrefixInput = document.getElementById('phoneTextPrefix');
      const hitText = hitTextInput ? hitTextInput.value.trim() || 'Esse é o seu hit!' : 'Esse é o seu hit!';
      const phonePrefix = phoneTextPrefixInput ? phoneTextPrefixInput.value.trim() || 'Chama no PV' : 'Chama no PV';
      const phoneTextForVideo = `${phonePrefix} ${countryCode} ${telefone}`;
      const bgColor = backgroundColorInput ? backgroundColorInput.value : '#0b1220';

      // Obter opções de exibição de textos
      const showHitText = document.getElementById('showHitText')?.checked !== false;
      const showPhoneText = document.getElementById('showPhoneText')?.checked !== false;
      const showComposersText = document.getElementById('showComposersText')?.checked !== false;

      // Configurar múltiplas imagens se houver
      const selectedBackgroundType = document.querySelector('input[name="backgroundType"]:checked')?.value || 'color';
      const useMultipleImages = selectedBackgroundType === 'image' && backgroundImages.length > 0;
      const transitionDuration = 2.0; // 2 segundos de transição
      const useRandomTransitions = document.getElementById('randomTransitions')?.checked || false;

      // Pré-carregar todas as imagens se houver múltiplas
      let loadedImages = [];
      if (useMultipleImages) {
        log(`Carregando ${backgroundImages.length} imagem(ns)...`);
        for (let i = 0; i < backgroundImages.length; i++) {
          const img = await fileToImage(backgroundImages[i].file);
          loadedImages.push({
            img: img,
            transition: useRandomTransitions ? getRandomTransition() : backgroundImages[i].transition
          });
        }
        log('Imagens carregadas com sucesso');
      }

      // Calcular durações individuais de cada imagem
      // IMPORTANTE: Usar as durações definidas na timeline (img.duration, img.startTime, img.endTime)
      // Mas ajustar proporcionalmente se a duração do áudio for diferente da duração da timeline
      let imageDurations = [];
      let imageStartTimes = [];
      if (useMultipleImages && backgroundImages.length > 0) {
        // Obter a duração total que foi usada na timeline
        const timelineTotalDuration = getAudioDuration();

        // Verificar se as imagens têm durações e tempos definidos pela timeline
        const hasTimelineData = backgroundImages.some(img =>
          (img.duration && img.duration > 0) ||
          (img.startTime !== undefined && img.endTime !== undefined)
        );

        if (hasTimelineData && timelineTotalDuration > 0) {
          // Calcular fator de escala se a duração do áudio for diferente da timeline
          const scaleFactor = duration / timelineTotalDuration;

          // Usar os dados da timeline, ajustando proporcionalmente se necessário
          backgroundImages.forEach((img, index) => {
            let imgDuration;
            let imgStartTime;

            // Se a imagem tem startTime e endTime da timeline, usar esses valores
            if (img.startTime !== undefined && img.endTime !== undefined) {
              const timelineDuration = img.endTime - img.startTime;
              if (timelineDuration > 0) {
                // Ajustar proporcionalmente se necessário
                imgDuration = timelineDuration * scaleFactor;
                imgStartTime = img.startTime * scaleFactor;
              } else {
                // Fallback: usar duration se startTime/endTime não estiverem corretos
                imgDuration = (img.duration && img.duration > 0) ? img.duration * scaleFactor : duration / backgroundImages.length;
                imgStartTime = index > 0 ? imageStartTimes[index - 1] + imageDurations[index - 1] : 0;
              }
            } else if (img.duration && img.duration > 0) {
              // Se tem duration mas não tem startTime/endTime, calcular baseado em duration
              imgDuration = img.duration * scaleFactor;
              imgStartTime = index > 0 ? imageStartTimes[index - 1] + imageDurations[index - 1] : 0;
            } else {
              // Fallback: dividir igualmente
              imgDuration = duration / backgroundImages.length;
              imgStartTime = index > 0 ? imageStartTimes[index - 1] + imageDurations[index - 1] : 0;
            }

            imageStartTimes.push(imgStartTime);
            imageDurations.push(imgDuration);
          });

          // Ajustar última imagem para garantir que cubra até o final (se necessário)
          const totalAssigned = imageDurations.reduce((sum, d) => sum + d, 0);
          if (Math.abs(totalAssigned - duration) > 0.01 && imageDurations.length > 0) {
            // Ajustar a última imagem para cobrir exatamente até o final
            const diff = duration - totalAssigned;
            imageDurations[imageDurations.length - 1] += diff;
            // Atualizar também no objeto da imagem
            backgroundImages[backgroundImages.length - 1].duration = imageDurations[imageDurations.length - 1];
            if (backgroundImages[backgroundImages.length - 1].endTime !== undefined) {
              backgroundImages[backgroundImages.length - 1].endTime = duration;
            }
          }
        } else {
          // Se não há dados da timeline, dividir igualmente
          const defaultDuration = duration / backgroundImages.length;
          let cumulativeTime = 0;
          backgroundImages.forEach((img, index) => {
            img.duration = defaultDuration;
            img.startTime = cumulativeTime;
            img.endTime = cumulativeTime + defaultDuration;
            imageStartTimes.push(cumulativeTime);
            imageDurations.push(defaultDuration);
            cumulativeTime += defaultDuration;
          });
        }
      }
      const imageDuration = useMultipleImages ? (imageDurations.length > 0 ? imageDurations[0] : duration / backgroundImages.length) : duration;

      // Função auxiliar para encontrar qual imagem mostrar baseado no tempo
      function getImageIndexForTime(currentTime) {
        if (!useMultipleImages || imageStartTimes.length === 0) return 0;
        for (let i = imageStartTimes.length - 1; i >= 0; i--) {
          if (currentTime >= imageStartTimes[i]) {
            return Math.min(i, loadedImages.length - 1);
          }
        }
        return 0;
      }

      // Função auxiliar para obter tempo dentro da imagem atual
      function getTimeInCurrentImage(currentTime, imageIndex) {
        if (!useMultipleImages || imageStartTimes.length === 0) return currentTime;
        return currentTime - imageStartTimes[imageIndex];
      }

      // Funções de easing para transições suaves
      function easeInOutCubic(t) {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      }

      function easeInOutQuad(t) {
        return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      }

      function easeOutCubic(t) {
        return 1 - Math.pow(1 - t, 3);
      }

      // Função para calcular zoom suave (30% maior -> tamanho original)
      // progress: 0 a 1 (0 = início da imagem, 1 = fim da imagem)
      function calculateSmoothZoom(progress) {
        // Garantir que progress esteja entre 0 e 1
        const t = Math.max(0, Math.min(1, progress));
        // Usar easing que começa a diminuir imediatamente e de forma suave
        // easeOutQuart com ajuste para começar mais rápido no início
        // Aplicar uma curva que diminui mais rapidamente nos primeiros 20% e depois suaviza
        let eased;
        if (t < 0.2) {
          // Primeiros 20%: diminuir mais rapidamente para evitar travamento visual
          const normalized = t / 0.2;
          eased = normalized * normalized * (3 - 2 * normalized) * 0.3; // Smoothstep escalado
        } else {
          // Restante: usar easeOutQuart suave
          const normalized = (t - 0.2) / 0.8;
          eased = 0.3 + (1 - Math.pow(1 - normalized, 4)) * 0.7; // easeOutQuart
        }
        // Começar em 1.3 (30% maior) e ir até 1.0 (tamanho original)
        return 1.3 - (eased * 0.3);
      }

      // Função para desenhar imagem com zoom suave
      function drawImageWithZoom(ctx, img, pos, zoomProgress) {
        const zoom = calculateSmoothZoom(zoomProgress);
        const scaledWidth = pos.drawWidth * zoom;
        const scaledHeight = pos.drawHeight * zoom;
        // Centralizar a imagem escalada mantendo a posição original como referência
        const centerX = pos.drawX + (pos.drawWidth / 2);
        const centerY = pos.drawY + (pos.drawHeight / 2);
        const scaledX = centerX - (scaledWidth / 2);
        const scaledY = centerY - (scaledHeight / 2);
        ctx.drawImage(img, scaledX, scaledY, scaledWidth, scaledHeight);
      }

      // Função para aplicar transição entre duas imagens
      function applyTransition(ctx, img1, img2, progress, transitionType, pos1, pos2, zoomProgress1 = 1, zoomProgress2 = 0) {
        const w = canvas.width;
        const h = canvas.height;

        // Aplicar easing para suavizar todas as transições
        const easedProgress = easeInOutCubic(progress);
        const fadeProgress = easeInOutQuad(progress);

        // Calcular zoom para cada imagem baseado no progresso do zoom
        const zoom1 = calculateSmoothZoom(zoomProgress1);
        const zoom2 = calculateSmoothZoom(zoomProgress2);

        switch (transitionType) {
          case 'none':
            // Sem transição - apenas mostrar a segunda imagem com zoom
            drawImageWithZoom(ctx, img2, pos2, zoomProgress2);
            break;

          case 'fade':
            // Crossfade suave com zoom
            ctx.globalAlpha = 1 - fadeProgress;
            drawImageWithZoom(ctx, img1, pos1, zoomProgress1);
            ctx.globalAlpha = fadeProgress;
            drawImageWithZoom(ctx, img2, pos2, zoomProgress2);
            ctx.globalAlpha = 1;
            break;

          case 'slideLeft':
            const slideL = easedProgress * w;
            // Aplicar zoom e depois slide
            const sl1Zoom = calculateSmoothZoom(zoomProgress1);
            const sl2Zoom = calculateSmoothZoom(zoomProgress2);
            const sl1W = pos1.drawWidth * sl1Zoom;
            const sl1H = pos1.drawHeight * sl1Zoom;
            const sl2W = pos2.drawWidth * sl2Zoom;
            const sl2H = pos2.drawHeight * sl2Zoom;
            const sl1CenterX = pos1.drawX + (pos1.drawWidth / 2);
            const sl1CenterY = pos1.drawY + (pos1.drawHeight / 2);
            const sl2CenterX = pos2.drawX + (pos2.drawWidth / 2);
            const sl2CenterY = pos2.drawY + (pos2.drawHeight / 2);
            ctx.drawImage(img1, sl1CenterX - (sl1W / 2) - slideL, sl1CenterY - (sl1H / 2), sl1W, sl1H);
            ctx.drawImage(img2, sl2CenterX - (sl2W / 2) + w - slideL, sl2CenterY - (sl2H / 2), sl2W, sl2H);
            break;

          case 'slideRight':
            const slideR = easedProgress * w;
            const sr1Zoom = calculateSmoothZoom(zoomProgress1);
            const sr2Zoom = calculateSmoothZoom(zoomProgress2);
            const sr1W = pos1.drawWidth * sr1Zoom;
            const sr1H = pos1.drawHeight * sr1Zoom;
            const sr2W = pos2.drawWidth * sr2Zoom;
            const sr2H = pos2.drawHeight * sr2Zoom;
            const sr1CenterX = pos1.drawX + (pos1.drawWidth / 2);
            const sr1CenterY = pos1.drawY + (pos1.drawHeight / 2);
            const sr2CenterX = pos2.drawX + (pos2.drawWidth / 2);
            const sr2CenterY = pos2.drawY + (pos2.drawHeight / 2);
            ctx.drawImage(img1, sr1CenterX - (sr1W / 2) + slideR, sr1CenterY - (sr1H / 2), sr1W, sr1H);
            ctx.drawImage(img2, sr2CenterX - (sr2W / 2) - w + slideR, sr2CenterY - (sr2H / 2), sr2W, sr2H);
            break;

          case 'slideUp':
            const slideU = easedProgress * h;
            const su1Zoom = calculateSmoothZoom(zoomProgress1);
            const su2Zoom = calculateSmoothZoom(zoomProgress2);
            const su1W = pos1.drawWidth * su1Zoom;
            const su1H = pos1.drawHeight * su1Zoom;
            const su2W = pos2.drawWidth * su2Zoom;
            const su2H = pos2.drawHeight * su2Zoom;
            const su1CenterX = pos1.drawX + (pos1.drawWidth / 2);
            const su1CenterY = pos1.drawY + (pos1.drawHeight / 2);
            const su2CenterX = pos2.drawX + (pos2.drawWidth / 2);
            const su2CenterY = pos2.drawY + (pos2.drawHeight / 2);
            ctx.drawImage(img1, su1CenterX - (su1W / 2), su1CenterY - (su1H / 2) - slideU, su1W, su1H);
            ctx.drawImage(img2, su2CenterX - (su2W / 2), su2CenterY - (su2H / 2) + h - slideU, su2W, su2H);
            break;

          case 'slideDown':
            const slideD = easedProgress * h;
            const sd1Zoom = calculateSmoothZoom(zoomProgress1);
            const sd2Zoom = calculateSmoothZoom(zoomProgress2);
            const sd1W = pos1.drawWidth * sd1Zoom;
            const sd1H = pos1.drawHeight * sd1Zoom;
            const sd2W = pos2.drawWidth * sd2Zoom;
            const sd2H = pos2.drawHeight * sd2Zoom;
            const sd1CenterX = pos1.drawX + (pos1.drawWidth / 2);
            const sd1CenterY = pos1.drawY + (pos1.drawHeight / 2);
            const sd2CenterX = pos2.drawX + (pos2.drawWidth / 2);
            const sd2CenterY = pos2.drawY + (pos2.drawHeight / 2);
            ctx.drawImage(img1, sd1CenterX - (sd1W / 2), sd1CenterY - (sd1H / 2) + slideD, sd1W, sd1H);
            ctx.drawImage(img2, sd2CenterX - (sd2W / 2), sd2CenterY - (sd2H / 2) - h + slideD, sd2W, sd2H);
            break;

          case 'zoomIn':
            // Zoom in com efeito de zoom suave adicional
            const zoomFactor = 0.08;
            const zi1 = calculateSmoothZoom(zoomProgress1) * (1 + (easedProgress * zoomFactor));
            const zi2 = calculateSmoothZoom(zoomProgress2) * ((1 - zoomFactor) + (easedProgress * zoomFactor));
            // Calcular dimensões escaladas mantendo proporção
            const ziW1 = pos1.drawWidth * zi1;
            const ziH1 = pos1.drawHeight * zi1;
            const ziW2 = pos2.drawWidth * zi2;
            const ziH2 = pos2.drawHeight * zi2;
            // Centralizar no canvas
            const ziX1 = (w - ziW1) / 2;
            const ziY1 = (h - ziH1) / 2;
            const ziX2 = (w - ziW2) / 2;
            const ziY2 = (h - ziH2) / 2;
            // Desenhar com fade suave
            ctx.globalAlpha = 1 - fadeProgress;
            ctx.drawImage(img1, ziX1, ziY1, ziW1, ziH1);
            ctx.globalAlpha = fadeProgress;
            ctx.drawImage(img2, ziX2, ziY2, ziW2, ziH2);
            ctx.globalAlpha = 1;
            break;

          case 'zoomOut':
            // Zoom out com efeito de zoom suave adicional
            const zoFactor = 0.08;
            const zo1 = calculateSmoothZoom(zoomProgress1) * (1 - (easedProgress * zoFactor));
            const zo2 = calculateSmoothZoom(zoomProgress2) * ((1 + zoFactor) - (easedProgress * zoFactor));
            // Calcular dimensões escaladas mantendo proporção
            const zoW1 = pos1.drawWidth * zo1;
            const zoH1 = pos1.drawHeight * zo1;
            const zoW2 = pos2.drawWidth * zo2;
            const zoH2 = pos2.drawHeight * zo2;
            // Centralizar no canvas
            const zoX1 = (w - zoW1) / 2;
            const zoY1 = (h - zoH1) / 2;
            const zoX2 = (w - zoW2) / 2;
            const zoY2 = (h - zoH2) / 2;
            // Desenhar com fade suave
            ctx.globalAlpha = 1 - fadeProgress;
            ctx.drawImage(img1, zoX1, zoY1, zoW1, zoH1);
            ctx.globalAlpha = fadeProgress;
            ctx.drawImage(img2, zoX2, zoY2, zoW2, zoH2);
            ctx.globalAlpha = 1;
            break;

          case 'wipeLeft':
            const wipeL = w * (1 - easedProgress);
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, 0, wipeL, h);
            ctx.clip();
            drawImageWithZoom(ctx, img1, pos1, zoomProgress1);
            ctx.restore();
            ctx.save();
            ctx.beginPath();
            ctx.rect(wipeL, 0, w - wipeL, h);
            ctx.clip();
            drawImageWithZoom(ctx, img2, pos2, zoomProgress2);
            ctx.restore();
            break;

          case 'wipeRight':
            const wipeR = w * easedProgress;
            ctx.save();
            ctx.beginPath();
            ctx.rect(wipeR, 0, w - wipeR, h);
            ctx.clip();
            drawImageWithZoom(ctx, img1, pos1, zoomProgress1);
            ctx.restore();
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, 0, wipeR, h);
            ctx.clip();
            drawImageWithZoom(ctx, img2, pos2, zoomProgress2);
            ctx.restore();
            break;

          default:
            // Fallback para fade suave
            ctx.globalAlpha = 1 - fadeProgress;
            ctx.drawImage(img1, pos1.drawX, pos1.drawY, pos1.drawWidth, pos1.drawHeight);
            ctx.globalAlpha = fadeProgress;
            ctx.drawImage(img2, pos2.drawX, pos2.drawY, pos2.drawWidth, pos2.drawHeight);
            ctx.globalAlpha = 1;
        }
      }

      // Pré-renderizar canvas de textos para evitar piscar durante animação
      log('Pré-renderizando textos...');
      const textCanvas = document.createElement('canvas');
      textCanvas.width = dimensions.width;
      textCanvas.height = dimensions.height;
      // Usar willReadFrequently para otimizar operações de leitura
      const textCtx = textCanvas.getContext('2d', { willReadFrequently: true });

      // Obter opções de exibição de textos
      const musicNameInput = document.getElementById('musicNameInput');
      const musicName = musicNameInput ? musicNameInput.value.trim() : '';
      const showMusicName = document.getElementById('showMusicName')?.checked !== false;

      // Renderizar textos uma única vez no canvas de texto (fundo transparente)
      await renderImagemFull(textCtx, textCanvas, composersTextForVideo, phoneTextForVideo, dimensions.width, dimensions.height, {
        backgroundColor: null, // Fundo transparente para sobrepor
        logoOpacity: 0.7,
        showContactBg: false,
        showComposersBg: true,
        hitText: hitText,
        showHitText: showHitText,
        showPhoneText: showPhoneText,
        showComposersText: showComposersText,
        musicName: musicName,
        showMusicName: showMusicName
      });

      // INICIAR TRANSCRIÇÃO ANTES DE COMEÇAR A RENDERIZAÇÃO
      // Isso garante que subtitlesData esteja preenchido quando renderFrameSync for chamada
      const enableSubtitles = document.getElementById('enableAutoSubtitles')?.checked;
      if (enableSubtitles && audioFile) {
        log('🔄 Iniciando transcrição ANTES da renderização...');
        const rangeStartEl = document.getElementById('rangeStart');
        const audioSegmentStartTime = rangeStartEl ? parseFloat(rangeStartEl.value) || 0 : 0;

        try {
          // Garantir que o audioPlayer esteja configurado
          if (audioPlayer) {
            audioPlayer.currentTime = audioSegmentStartTime;
          }

          // Aguardar a transcrição ser concluída
          await startSpeechRecognition(audioPlayer, audioSegmentStartTime, audioFile);

          // Verificar se subtitlesData foi preenchido
          log('✅ Transcrição concluída! Legendas disponíveis:', subtitlesData.length);

          // Se ainda estiver vazio, aguardar um pouco mais (pode ser problema de timing)
          if (subtitlesData.length === 0) {
            log('⚠️ subtitlesData ainda vazio após transcrição, aguardando...');
            await new Promise(resolve => setTimeout(resolve, 500));
            log('Legendas após espera:', subtitlesData.length);
          }
        } catch (subtitleError) {
          log('❌ Erro ao iniciar transcrição: ' + subtitleError.message);
          console.error('Erro completo:', subtitleError);
          // Continuar mesmo se a transcrição falhar
        }
      }

      // Função síncrona para renderizar frame baseado no tempo atual (sem piscar)
      function renderFrameSync(currentTime) {
        // Debug: verificar se currentTime está mudando
        if (!renderFrameSync._lastTime || Math.abs(currentTime - renderFrameSync._lastTime) > 0.5) {
          renderFrameSync._lastTime = currentTime;
        }

        // Preencher fundo
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        if (useMultipleImages && loadedImages.length > 0) {
          // Calcular qual imagem mostrar usando durações individuais
          const imageIndex = getImageIndexForTime(currentTime);
          const timeInCurrentImage = getTimeInCurrentImage(currentTime, imageIndex);
          const currentImageDuration = imageDurations[imageIndex] || imageDuration;
          // Usar duração de transição individual da imagem atual, ou padrão de 2s
          const currentTransitionDuration = backgroundImages[imageIndex].transitionDuration || 2.0;
          // Verificar se a transição não é 'none' e se estamos no período de transição
          const hasTransition = backgroundImages[imageIndex].transition && backgroundImages[imageIndex].transition !== 'none';
          const isInTransition = hasTransition && timeInCurrentImage >= (currentImageDuration - currentTransitionDuration) && imageIndex < loadedImages.length - 1;

          if (isInTransition) {
            // Estamos em período de transição
            const transitionProgress = (timeInCurrentImage - (currentImageDuration - currentTransitionDuration)) / currentTransitionDuration;
            const nextIndex = imageIndex + 1;

            // Usar posição individual de cada imagem
            const currentImagePosition = backgroundImages[imageIndex].position || 'center-center';
            const nextImagePosition = backgroundImages[nextIndex].position || 'center-center';
            const pos1 = getImagePosition(loadedImages[imageIndex].img, canvas, currentImagePosition);
            const pos2 = getImagePosition(loadedImages[nextIndex].img, canvas, nextImagePosition);

            // Calcular progresso do zoom para cada imagem
            // Imagem 1: progresso baseado no tempo dentro da imagem atual
            // Garantir que sempre comece a diminuir, mesmo que timeInCurrentImage seja muito pequeno
            const zoomProgress1 = currentImageDuration > 0
              ? Math.max(0, Math.min(timeInCurrentImage / currentImageDuration, 1))
              : 0;
            // Imagem 2: progresso baseado no tempo dentro da próxima imagem
            // Durante a transição, a imagem 2 deve começar a diminuir suavemente desde o início
            // O zoom deve progredir continuamente sem "engasgos"
            const nextImageStartTime = imageStartTimes[nextIndex];
            const nextImageDuration = imageDurations[nextIndex] || imageDuration;
            const timeInNextImage = Math.max(0, currentTime - nextImageStartTime);

            // Calcular o zoom baseado no tempo dentro da próxima imagem
            // Isso garante continuidade: durante a transição, o zoom já está progredindo
            // e após a transição, continua de onde parou sem saltos
            const zoomProgress2 = nextImageDuration > 0
              ? Math.max(0, Math.min(timeInNextImage / nextImageDuration, 1))
              : 0;

            applyTransition(ctx, loadedImages[imageIndex].img, loadedImages[nextIndex].img, transitionProgress, loadedImages[imageIndex].transition, pos1, pos2, zoomProgress1, zoomProgress2);
          } else {
            // Mostrar imagem atual sem transição (com efeito de zoom suave)
            const currentImg = loadedImages[imageIndex].img;
            const currentImagePosition = backgroundImages[imageIndex].position || 'center-center';
            const pos = getImagePosition(currentImg, canvas, currentImagePosition);
            // Calcular progresso do zoom baseado no tempo dentro da imagem (0 = início, 1 = fim)
            // Garantir que o zoom comece imediatamente, mesmo que timeInCurrentImage seja 0
            const zoomProgress = currentImageDuration > 0
              ? Math.max(0, Math.min(timeInCurrentImage / currentImageDuration, 1))
              : 0;
            drawImageWithZoom(ctx, currentImg, pos, zoomProgress);
          }
        } else if (loadedImages.length === 1) {
          // Apenas uma imagem (com efeito de zoom suave)
          const firstImagePosition = backgroundImages[0].position || 'center-center';
          const pos = getImagePosition(loadedImages[0].img, canvas, firstImagePosition);
          // Calcular progresso do zoom baseado no tempo total (0 = início, 1 = fim)
          // Garantir que o zoom comece imediatamente
          const zoomProgress = duration > 0
            ? Math.max(0, Math.min(currentTime / duration, 1))
            : 0;
          drawImageWithZoom(ctx, loadedImages[0].img, pos, zoomProgress);
        }

        // Verificar se estamos no frame final (último segundo)
        const finalFrameDuration = 1.0; // 1 segundo de propaganda dentro da duração total
        // O frame final deve aparecer exatamente no último segundo (não no penúltimo)
        // Quando currentTime está no último segundo (duration - 1 até duration)
        const isFinalFrame = currentTime >= (duration - finalFrameDuration) && currentTime <= duration;

        if (isFinalFrame) {
          // Renderizar frame final com texto de chamada
          renderFinalFrame(ctx, canvas, dimensions.width, dimensions.height, currentTime - (duration - finalFrameDuration), finalFrameDuration);
        } else {
          // Desenhar textos com animações de entrada (em vez de pré-renderizados)
          // Duração da animação de entrada: 1 segundo
          // IMPORTANTE: Garantir que textos comecem completamente ocultos no primeiro segundo
          const textAnimationDuration = 1.0;
          // Só começar a animação após 1 segundo completo
          const textAnimationStartDelay = 1.0; // 1 segundo de delay
          const textAnimationProgress = currentTime > textAnimationStartDelay
            ? Math.min((currentTime - textAnimationStartDelay) / textAnimationDuration, 1)
            : 0;

          // Só renderizar textos se já passou de 1 segundo (evitar textos visíveis no primeiro segundo)
          if (currentTime > textAnimationStartDelay && textAnimationProgress > 0) {
            // Renderizar textos com animação de entrada (deslocando da esquerda com zoomIn)
            renderTextsWithAnimation(ctx, canvas, composersTextForVideo, phoneTextForVideo, dimensions.width, dimensions.height, {
              animationProgress: textAnimationProgress,
              hitText: hitText,
              showHitText: showHitText,
              showPhoneText: showPhoneText,
              showComposersText: showComposersText,
              musicName: musicName,
              showMusicName: showMusicName,
              logoOpacity: 0.7,
              showContactBg: false,
              showComposersBg: true,
              currentTime: currentTime
            });
          }

          // Desenhar legendas em tempo real (se ativadas)
          const enableSubtitlesEl = document.getElementById('enableAutoSubtitles');
          const enableSubtitles = enableSubtitlesEl?.checked;

          // SEMPRE verificar e desenhar legendas se ativadas (sem condições de tempo para debug)
          if (enableSubtitles) {
            // Log apenas uma vez no início para não poluir
            if (currentTime < 0.1 && !renderFrameSync._legendasLogged) {
              renderFrameSync._legendasLogged = true;
            }

            if (subtitlesData.length > 0) {
              // SEMPRE buscar legenda (sem condições)
              const subtitleText = getSubtitleAtTime(currentTime);

              // Log AGressivo: sempre que a legenda mudar
              if (subtitleText !== renderFrameSync._lastSubtitleText) {
                renderFrameSync._lastSubtitleText = subtitleText;
              }

              // Log detalhado a cada segundo para debug
              const timeSec = Math.floor(currentTime);
              if (timeSec !== renderFrameSync._lastLoggedSecond && currentTime < 10) {
                renderFrameSync._lastLoggedSecond = timeSec;
              }

              if (subtitleText) {
                // Calcular posição do box dos compositores para posicionar legenda abaixo
                const refSize = Math.min(canvas.width, canvas.height);
                const bandH = canvas.height / 5;
                const band4Top = 3 * bandH;
                const compBoxPadding = Math.round(refSize * 0.015);
                const composersBoxBottom = band4Top + bandH - compBoxPadding;

                // Limpar área de legenda ANTES de desenhar nova
                // Calcular área aproximada da legenda para limpar
                const fontSize = Math.round(refSize * 0.035);
                const padding = Math.round(refSize * 0.02);
                const boxMargin = Math.round(refSize * 0.03);
                const lineHeight = fontSize * 1.3;
                const estimatedLines = Math.ceil(subtitleText.length / 40); // Estimativa de linhas
                const boxHeight = lineHeight * estimatedLines + padding * 2 + 20; // Margem extra
                const boxWidth = canvas.width * 0.9;
                const boxX = (canvas.width - boxWidth) / 2;
                const boxY = composersBoxBottom + boxMargin;

                // Limpar área de legenda usando a imagem de fundo/imagem atual
                // Redesenhar a parte da imagem que está atrás da legenda
                if (loadedImages.length > 0) {
                  const currentImgIndex = useMultipleImages && loadedImages.length > 1
                    ? getImageIndexForTime(currentTime)
                    : 0;
                  const currentImg = useMultipleImages && loadedImages.length > 1
                    ? loadedImages[currentImgIndex].img
                    : loadedImages[0].img;
                  const currentImagePosition = backgroundImages[currentImgIndex].position || 'center-center';
                  const pos = getImagePosition(currentImg, canvas, currentImagePosition);

                  // Criar um clipping path para a área de legenda
                  ctx.save();
                  ctx.beginPath();
                  ctx.rect(boxX - 20, boxY - 20, boxWidth + 40, boxHeight + 40);
                  ctx.clip();

                  // Redesenhar a imagem nessa área
                  ctx.drawImage(currentImg, pos.drawX, pos.drawY, pos.drawWidth, pos.drawHeight);

                  // Redesenhar o textCanvas nessa área (textos estáticos)
                  ctx.drawImage(textCanvas, 0, 0);

                  ctx.restore();
                }

                // Agora desenhar a nova legenda
                drawSubtitle(ctx, subtitleText, canvas.width, canvas.height, composersBoxBottom);
              }
            } else if (currentTime < 0.1) {
            }
          }
        }
      }

      // Renderizar primeiro frame
      log('Renderizando frame inicial...');
      renderFrameSync(0);

      log('Frame do vídeo renderizado com sucesso');

      // Adicionar canvas ao DOM temporariamente (necessário para alguns navegadores)
      // IMPORTANTE: Canvas precisa estar visível (mesmo que fora da tela) para gerar frames
      canvas.style.position = 'fixed';
      canvas.style.top = '0';
      canvas.style.left = '0';
      canvas.style.width = dimensions.width + 'px';
      canvas.style.height = dimensions.height + 'px';
      canvas.style.opacity = '0.01'; // Quase invisível mas ainda "visível" para o navegador
      canvas.style.pointerEvents = 'none';
      document.body.appendChild(canvas);

      // Aguardar um frame para garantir que o canvas está no DOM e renderizado
      // Usar setTimeout ao invés de requestAnimationFrame para evitar problemas de parsing
      // Mover o await para uma linha separada para evitar problemas de parsing
      const canvasReady = new Promise(function (resolve) {
        setTimeout(function () {
          resolve();
        }, 16); // ~1 frame a 60fps
      });
      await canvasReady;

      // Verificar se foi cancelado
      if (currentGeneration.cancelled) {
        throw new Error('Geração cancelada pelo usuário');
      }

      // Armazenar referência ao canvas
      currentGeneration.canvas = canvas;

      // Criar stream de vídeo a partir do canvas
      // Para um canvas estático, precisamos forçar a geração de frames
      const videoStream = canvas.captureStream(30); // 30 FPS
      currentGeneration.videoStream = videoStream;

      // Loop de animação para gerar frames contínuos
      let animationFrameId;
      let frameCount = 0;
      const fps = 30;
      const frameInterval = 1000 / fps;
      let lastFrameTime = Date.now();

      // Variável para rastrear tempo de início da gravação
      let recordingStartTime = null;

      // Flag para evitar renderização concorrente
      let isRendering = false;

      const requestFrame = () => {
        // Verificar se foi cancelado
        if (currentGeneration.cancelled) {
          return;
        }

        const now = Date.now();
        const elapsed = now - lastFrameTime;

        // Atualizar canvas a cada frame
        if (elapsed >= frameInterval && !isRendering) {
          isRendering = true;

          // Calcular tempo atual de reprodução
          if (recordingStartTime !== null) {
            const finalFrameDuration = 1.0; // 1 segundo de propaganda dentro da duração total
            const totalDuration = duration; // Duração total = duração selecionada (frame final está dentro)
            const currentPlayTime = (now - recordingStartTime) / 1000;
            const clampedTime = Math.min(currentPlayTime, totalDuration);

            // Debug: verificar se currentTime está avançando (a cada segundo)
            const timeSec = Math.floor(clampedTime);
            if (timeSec !== requestFrame._lastLoggedSecond && timeSec < 10) {
              requestFrame._lastLoggedSecond = timeSec;
            }

            // Se usar múltiplas imagens ou imagem única, renderizar frame
            if (loadedImages.length > 0) {
              renderFrameSync(clampedTime);
            }
            // Nota: Não é necessário forçar atualização quando não há imagens
            // O canvas já está sendo atualizado pelo stream
          }
          // Nota: Não é necessário forçar atualização antes da gravação iniciar
          // O canvas já está sendo atualizado pelo stream

          frameCount++;
          lastFrameTime = now;
          isRendering = false;
        }

        if (!currentGeneration.cancelled) {
          animationFrameId = requestAnimationFrame(requestFrame);
          currentGeneration.animationFrameId = animationFrameId;
        }
      };

      // Iniciar o loop de frames
      requestAnimationFrame(requestFrame);

      // Aguardar alguns frames antes de iniciar a gravação para garantir que o stream esteja ativo
      await new Promise(resolve => setTimeout(resolve, 300));

      // Verificar se foi cancelado
      if (currentGeneration.cancelled) {
        throw new Error('Geração cancelada pelo usuário');
      }

      // Criar stream de áudio
      const audioDestination = audioContext.createMediaStreamDestination();
      const source = audioContext.createBufferSource();
      currentGeneration.audioDestination = audioDestination;
      currentGeneration.source = source;
      // Garantir que o buffer tenha exatamente o número de samples necessário para a duração solicitada
      // Usar Math.ceil para garantir que sempre tenhamos samples suficientes (arredondar para cima)
      const exactSamples = Math.ceil(duration * sampleRate);
      const newBuffer = audioContext.createBuffer(1, exactSamples, sampleRate);
      const bufferData = newBuffer.getChannelData(0);
      // Copiar o áudio cortado e preencher o restante com zeros se necessário
      // Isso garante que o buffer tenha exatamente a duração solicitada
      for (let i = 0; i < exactSamples; i++) {
        bufferData[i] = i < cutAudio.length ? cutAudio[i] : 0;
      }
      source.buffer = newBuffer;
      source.connect(audioDestination);
      // Log para debug: verificar se a duração está correta
      log(`Áudio: duração solicitada=${duration.toFixed(3)}s, samples=${exactSamples}, duração real do buffer=${(exactSamples / sampleRate).toFixed(3)}s`);

      // Verificar se os tracks estão disponíveis
      const videoTrack = videoStream.getVideoTracks()[0];
      const audioTrack = audioDestination.stream.getAudioTracks()[0];

      if (!videoTrack) {
        throw new Error('Track de vídeo não disponível');
      }
      if (!audioTrack) {
        throw new Error('Track de áudio não disponível');
      }

      log(`Video track: ${videoTrack.label}, readyState: ${videoTrack.readyState}`);
      log(`Audio track: ${audioTrack.label}, readyState: ${audioTrack.readyState}`);

      // Combinar streams de vídeo e áudio
      const combinedStream = new MediaStream([videoTrack, audioTrack]);

      // Detectar melhor codec disponível (priorizar MP4/H.264)
      let mimeType = 'video/mp4';
      const codecs = [
        'video/mp4;codecs=h264,aac',
        'video/mp4;codecs=avc3.42E01E,mp4a.40.2',
        'video/mp4;codecs=avc3',
        'video/mp4;codecs=h264',
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm'
      ];

      for (const codec of codecs) {
        if (MediaRecorder.isTypeSupported(codec)) {
          mimeType = codec;
          log(`Usando codec: ${codec}`);
          break;
        }
      }

      // Se nenhum codec MP4 for suportado, avisar mas continuar
      if (!mimeType.includes('mp4')) {
        log('Aviso: MP4 não suportado, usando WebM. Alguns navegadores podem não suportar MP4 via MediaRecorder.');
      }

      // Verificar se foi cancelado
      if (currentGeneration.cancelled) {
        throw new Error('Geração cancelada pelo usuário');
      }

      // Usar MediaRecorder para gravar
      const chunks = [];
      let totalChunksSize = 0;

      const recorder = new MediaRecorder(combinedStream, {
        mimeType: mimeType,
        videoBitsPerSecond: 2500000,
        audioBitsPerSecond: 128000
      });
      currentGeneration.recorder = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunks.push(e.data);
          totalChunksSize += e.data.size;
          log(`Chunk recebido: ${(e.data.size / 1024).toFixed(2)} KB (Total: ${(totalChunksSize / 1024).toFixed(2)} KB)`);
        } else {
          log('Chunk vazio recebido');
        }
      };

      recorder.onstart = () => {
        log('MediaRecorder iniciado');
      };

      recorder.onpause = () => {
        log('MediaRecorder pausado');
      };

      recorder.onresume = () => {
        log('MediaRecorder retomado');
      };

      return new Promise((resolve, reject) => {
        recorder.onstop = async () => {
          // Verificar se foi cancelado
          if (currentGeneration.cancelled) {
            // Limpar recursos
            if (canvas.parentNode) {
              canvas.parentNode.removeChild(canvas);
            }
            if (animationFrameId) {
              cancelAnimationFrame(animationFrameId);
            }
            reject(new Error('Geração cancelada pelo usuário'));
            return;
          }

          // Remover canvas do DOM
          if (canvas.parentNode) {
            canvas.parentNode.removeChild(canvas);
          }

          // Parar o loop de animação se existir
          if (animationFrameId) {
            cancelAnimationFrame(animationFrameId);
          }

          log(`Total de chunks: ${chunks.length}, Tamanho total: ${(totalChunksSize / 1024 / 1024).toFixed(2)} MB`);

          if (chunks.length === 0 || totalChunksSize === 0) {
            reject(new Error('Nenhum dado foi gravado. Verifique se o navegador suporta MediaRecorder com este codec.'));
            return;
          }

          // Verificar novamente se foi cancelado antes de mostrar prévia
          if (currentGeneration.cancelled) {
            reject(new Error('Geração cancelada pelo usuário'));
            return;
          }

          const blob = new Blob(chunks, { type: mimeType });
          const fileSize = (blob.size / 1024 / 1024).toFixed(2);
          log(`Vídeo gerado com sucesso! Tamanho: ${fileSize} MB`);

          // Apenas atualizar contagem total (sem incrementar) - versão de teste
          try {
            // Atualizar contagem total no header sem incrementar
            await loadVideoCount();
          } catch (e) {
          }

          const url = URL.createObjectURL(blob);
          const extension = mimeType.includes('mp4') ? 'mp4' : 'webm';
          const formatName = socialFormatSelect.options[socialFormatSelect.selectedIndex].text.split('(')[0].trim().replace(/\s+/g, '-');
          const fileName = `preview-${formatName}-${dimensions.width}x${dimensions.height}.${extension}`;

          // Fechar modal de progresso
          if (progressModal) {
            progressModal.classList.remove('active');
            // Desbloquear scroll no mobile
            document.body.classList.remove('modal-open');
          }

          // Mostrar modal de prévia do vídeo
          const videoPreviewModalEl = document.getElementById('videoPreviewModal');
          const videoPreviewPlayer = document.getElementById('videoPreviewPlayer');
          const videoPreviewSize = document.getElementById('videoPreviewSize');
          const videoPreviewDownload = document.getElementById('videoPreviewDownload');
          const videoPreviewNewVideo = document.getElementById('videoPreviewNewVideo');
          const videoPreviewClose = document.getElementById('videoPreviewClose');

          if (videoPreviewPlayer) {
            videoPreviewPlayer.src = url;

            // Ajustar dimensionamento quando o vídeo carregar
            videoPreviewPlayer.addEventListener('loadedmetadata', function () {
              const videoContainer = document.getElementById('videoPreviewContainer');
              const modal = document.querySelector('.video-preview-modal');
              if (videoContainer && this.videoWidth && this.videoHeight) {
                const aspectRatio = this.videoWidth / this.videoHeight;

                // Calcular largura máxima do vídeo (considerando padding do modal)
                const maxVideoWidth = Math.min(
                  this.videoWidth,
                  window.innerWidth * 0.9 - 60, // 60px para padding do modal
                  600 // largura máxima razoável
                );

                // Calcular altura proporcional
                const videoHeight = maxVideoWidth / aspectRatio;
                const maxHeight = window.innerHeight * 0.6; // 60vh

                // Se a altura calculada for maior que o máximo, ajustar pela altura
                let finalWidth, finalHeight;
                if (videoHeight > maxHeight) {
                  finalHeight = maxHeight;
                  finalWidth = finalHeight * aspectRatio;
                } else {
                  finalWidth = maxVideoWidth;
                  finalHeight = videoHeight;
                }

                // Aplicar dimensões ao container (centralizado)
                videoContainer.style.width = finalWidth + 'px';
                videoContainer.style.height = finalHeight + 'px';
                videoContainer.style.margin = '0 auto'; // Centralizar container

                // Ajustar vídeo para preencher o container
                this.style.width = '100%';
                this.style.height = '100%';
                this.style.objectFit = 'contain';
                this.style.display = 'block';
                this.style.margin = '0 auto'; // Centralizar vídeo

                // Ajustar largura do modal baseado no vídeo (com padding) e centralizar
                if (modal) {
                  modal.style.width = 'auto';
                  modal.style.maxWidth = Math.max(finalWidth + 60, 400) + 'px'; // min 400px
                  modal.style.margin = 'auto'; // Centralizar modal
                }
              }
            }, { once: true });
          }
          if (videoPreviewSize) {
            const formatDisplay = extension === 'mp4' ? 'MP4 (WebM)' : extension.toUpperCase();
            videoPreviewSize.textContent = `Tamanho: ${fileSize} MB | Formato: ${formatDisplay}`;
          }
          if (videoPreviewModalEl) {
            videoPreviewModalEl.classList.add('active');
            // Bloquear scroll no mobile
            document.body.classList.add('video-preview-open');
          }

          // Função para download (compartilhada entre mobile e desktop)
          function handleDownload() {
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
          }

          // Função para novo vídeo (compartilhada entre mobile e desktop)
          function handleNewVideo() {
            if (videoPreviewModalEl) {
              videoPreviewModalEl.classList.remove('active');
              // Desbloquear scroll no mobile
              document.body.classList.remove('video-preview-open');
            }
            if (videoPreviewPlayer) {
              videoPreviewPlayer.pause();
              videoPreviewPlayer.src = '';
            }

            // Resetar todos os campos para o estado inicial
            resetFormToInitialState();
          }

          // Configurar botão de download (mobile)
          if (videoPreviewDownload) {
            videoPreviewDownload.onclick = handleDownload;
          }

          // Configurar botão de download (desktop)
          const videoPreviewDownloadDesktop = document.getElementById('videoPreviewDownloadDesktop');
          if (videoPreviewDownloadDesktop) {
            videoPreviewDownloadDesktop.onclick = handleDownload;
          }

          // Configurar botão de novo vídeo (mobile)
          if (videoPreviewNewVideo) {
            videoPreviewNewVideo.onclick = handleNewVideo;
          }

          // Configurar botão de novo vídeo (desktop)
          const videoPreviewNewVideoDesktop = document.getElementById('videoPreviewNewVideoDesktop');
          if (videoPreviewNewVideoDesktop) {
            videoPreviewNewVideoDesktop.onclick = handleNewVideo;
          }

          // Configurar botão de fechar
          if (videoPreviewClose) {
            videoPreviewClose.onclick = () => {
              if (videoPreviewModalEl) {
                videoPreviewModalEl.classList.remove('active');
                // Desbloquear scroll no mobile
                document.body.classList.remove('video-preview-open');
              }
              if (videoPreviewPlayer) {
                videoPreviewPlayer.pause();
              }
              if (startBtn) startBtn.disabled = false;
            };
          }

          // Também configurar download link antigo para compatibilidade
          if (downloadLink) {
            downloadLink.href = url;
            downloadLink.download = fileName;
            downloadLink.style.display = 'inline-block';
            downloadLink.innerHTML = '<i class="fas fa-download"></i> Download';
          }

          // Mostrar botão de prévia para ver novamente
          if (previewVideoBtn) {
            previewVideoBtn.style.display = 'inline-block';
            previewVideoBtn.onclick = () => {
              const modal = document.getElementById('videoPreviewModal');
              if (modal) modal.classList.add('active');
            };
          }

          // Limpar recursos
          try {
            source.stop();
          } catch (e) {
            // Source já foi parado
          }
          videoStream.getTracks().forEach(track => {
            track.stop();
            log(`Track ${track.kind} parado`);
          });
          audioDestination.stream.getTracks().forEach(track => {
            track.stop();
            log(`Track ${track.kind} parado`);
          });

          resolve();
        };

        recorder.onerror = (e) => {
          // Remover canvas do DOM em caso de erro
          if (canvas.parentNode) {
            canvas.parentNode.removeChild(canvas);
          }
          log('Erro no MediaRecorder: ' + (e.error || e.message || 'Erro desconhecido'));
          if (animationFrameId) {
            cancelAnimationFrame(animationFrameId);
          }
          reject(new Error('Erro ao gravar vídeo: ' + (e.error || e.message || 'Erro desconhecido')));
        };

        // Aguardar um pouco para garantir que os tracks estejam prontos
        setTimeout(async () => {
          // Verificar estado dos tracks antes de iniciar
          if (videoTrack.readyState !== 'live' && videoTrack.readyState !== 'ended') {
            log(`Aviso: Video track readyState: ${videoTrack.readyState}`);
          }
          if (audioTrack.readyState !== 'live' && audioTrack.readyState !== 'ended') {
            log(`Aviso: Audio track readyState: ${audioTrack.readyState}`);
          }

          // Iniciar gravação
          try {
            // Obter startTime do trecho de áudio selecionado ANTES de iniciar gravação
            const rangeStartEl = document.getElementById('rangeStart');
            const audioSegmentStartTime = rangeStartEl ? parseFloat(rangeStartEl.value) || 0 : 0;

            // Definir tempo de início quando a gravação começar
            const recordingStart = performance.now();
            recordingStartTime = Date.now(); // Definir para o loop de animação

            source.start(0);
            recorder.start(100); // Coletar dados a cada 100ms
            log(`Gravação iniciada: duração esperada=${duration.toFixed(3)}s`);

            // NOTA: A transcrição já foi iniciada ANTES da renderização (linha ~3858)
            // Não precisamos iniciar novamente aqui
            log('ℹ️ Transcrição já foi processada antes da renderização');

            log(`Gravando vídeo por ${duration.toFixed(2)} segundos...`);
            log(`Recorder state: ${recorder.state}`);
            if (useMultipleImages && loadedImages.length > 1) {
              log(`Múltiplas imagens: ${loadedImages.length} imagens, ${(imageDuration).toFixed(2)}s cada, transição de ${transitionDuration}s`);
            }
          } catch (err) {
            reject(new Error('Erro ao iniciar gravação: ' + err.message));
            return;
          }

          // Atualizar barra de progresso
          const startTime = Date.now();
          const finalFrameDuration = 1.0; // 1 segundo de propaganda dentro da duração total
          const totalTime = duration * 1000; // Duração total = duração selecionada (frame final está dentro)
          const progressInterval = setInterval(() => {
            // Verificar se foi cancelado
            if (currentGeneration.cancelled) {
              clearInterval(progressInterval);
              return;
            }

            const elapsed = Date.now() - startTime;
            const progress = Math.min((elapsed / totalTime) * 100, 100);
            const elapsedSec = (elapsed / 1000).toFixed(1);
            const totalSec = duration.toFixed(1);
            const progressPercent = Math.floor(progress) + '%';
            const timeText = `${elapsedSec}s / ${totalSec}s`;

            // Atualizar modal
            if (modalProgressPercent) modalProgressPercent.textContent = progressPercent;
            if (modalProgressTime) modalProgressTime.textContent = timeText;
            if (modalProgressBar) modalProgressBar.style.width = progress + '%';
            if (modalProgressStatus) modalProgressStatus.textContent = `Processando frame ${Math.floor(elapsed / 33)}...`;

            if (progress >= 100) {
              clearInterval(progressInterval);
            }
          }, 100); // Atualizar a cada 100ms
          currentGeneration.progressInterval = progressInterval;

          // Parar após a duração exata do áudio (sem margem extra)
          const stopTimeout = setTimeout(() => {
            // Verificar se foi cancelado
            if (currentGeneration.cancelled) {
              return;
            }

            clearInterval(progressInterval);

            // Atualizar modal para 100%
            if (modalProgressPercent) modalProgressPercent.textContent = '100%';
            if (modalProgressTime) modalProgressTime.textContent = `${duration.toFixed(1)}s / ${duration.toFixed(1)}s`;
            if (modalProgressBar) modalProgressBar.style.width = '100%';
            if (modalProgressStatus) modalProgressStatus.textContent = 'Finalizando gravação...';

            log('Finalizando gravação...');
            stopSpeechRecognition(); // Parar reconhecimento de fala
            if (recorder.state === 'recording' || recorder.state === 'paused') {
              recorder.stop();
            }
            try {
              source.stop();
            } catch (e) {
              // Source já foi parado ou não está mais ativo
            }
          }, totalTime); // Duração exata, sem margem
        }, 100); // Aguardar 100ms antes de iniciar
      });
    }

    // Função para resetar o formulário ao estado inicial
    function resetFormToInitialState() {
      // Resetar áudio
      if (audioInput) {
        audioInput.value = '';
      }
      const audioPlayer = document.getElementById('audioPlayer');
      if (audioPlayer) {
        audioPlayer.src = '';
        audioPlayer.parentElement.style.display = 'none';
      }
      const audioTrimSection = document.getElementById('audioTrimSection');
      if (audioTrimSection) {
        audioTrimSection.style.display = 'none';
      }

      // Resetar imagens de fundo
      backgroundImages = [];
      currentCarouselIndex = 0;
      renderImagesList();
      if (backgroundInput) {
        backgroundInput.value = '';
      }

      // Resetar seleção de tipo de fundo para cor
      const colorRadio = document.querySelector('input[name="backgroundType"][value="color"]');
      if (colorRadio) {
        colorRadio.checked = true;
        colorRadio.dispatchEvent(new Event('change'));
      }

      // Resetar campos de texto aos valores padrão
      if (compInput) {
        compInput.value = 'compositor1, compositor2, compositor3, compositor4, compositor5';
      }
      if (telefoneInput) {
        telefoneInput.value = '(99) 99999-9999';
      }
      const hitTextInput = document.getElementById('hitTextInput');
      if (hitTextInput) {
        hitTextInput.value = 'Esse é o seu hit!';
      }
      const phoneTextPrefix = document.getElementById('phoneTextPrefix');
      if (phoneTextPrefix) {
        phoneTextPrefix.value = 'Chama no PV';
      }
      const musicNameInput = document.getElementById('musicNameInput');
      if (musicNameInput) {
        musicNameInput.value = '';
      }
      const showMusicNameCheckbox = document.getElementById('showMusicName');
      if (showMusicNameCheckbox) {
        showMusicNameCheckbox.checked = true;
      }
      updateMusicNamePreview();

      // Resetar checkboxes de exibição
      const showHitText = document.getElementById('showHitText');
      const showPhoneText = document.getElementById('showPhoneText');
      const showComposersText = document.getElementById('showComposersText');
      if (showHitText) showHitText.checked = true;
      if (showPhoneText) showPhoneText.checked = true;
      if (showComposersText) showComposersText.checked = true;

      // Resetar legendas automáticas
      const enableSubtitlesCheckbox = document.getElementById('enableAutoSubtitles');
      const subtitlesStatusContainer = document.getElementById('subtitlesStatus');
      if (enableSubtitlesCheckbox) enableSubtitlesCheckbox.checked = false;
      if (subtitlesStatusContainer) subtitlesStatusContainer.style.display = 'none';
      subtitlesData = [];
      currentSubtitle = '';

      // Resetar opções de fade
      if (fadeinInput) fadeinInput.checked = false;
      if (fadeoutInput) fadeoutInput.checked = true;

      // Resetar range do áudio
      if (rangeStart) rangeStart.value = 0;
      if (rangeEnd) rangeEnd.value = 100;
      const rangeStartTimeDisp = document.getElementById('rangeStartTimeDisplay');
      const rangeDurationDisp = document.getElementById('rangeDurationDisplay');
      const rangeEndTimeDisp = document.getElementById('rangeEndTimeDisplay');
      if (rangeStartTimeDisp) rangeStartTimeDisp.textContent = '0:00';
      if (rangeDurationDisp) rangeDurationDisp.textContent = '0:00';
      if (rangeEndTimeDisp) rangeEndTimeDisp.textContent = '0:00';
      const rangeFill = document.getElementById('rangeFill');
      if (rangeFill) {
        rangeFill.style.left = '0%';
        rangeFill.style.width = '100%';
      }

      // Resetar prévia estática
      const thumb = document.getElementById('thumb');
      if (thumb && thumbOriginalHTML) {
        thumb.innerHTML = thumbOriginalHTML;
      }

      // Ocultar botões de download e prévia
      if (downloadLink) downloadLink.style.display = 'none';
      if (previewVideoBtn) previewVideoBtn.style.display = 'none';

      // Atualizar estado do botão
      if (startBtn) startBtn.disabled = true;

      // Atualizar prévia
      updatePreviewSize();
    }

    // Função de validação para habilitar/desabilitar botão
    function validateForm() {
      const hasAudio = audioInput && audioInput.files && audioInput.files.length > 0;

      // Verificar se os textos estão visíveis (checkbox marcado = true)
      const showComposersCheckbox = document.getElementById('showComposersText');
      const showPhoneCheckbox = document.getElementById('showPhoneText');
      const showComposersChecked = showComposersCheckbox ? showComposersCheckbox.checked : true;
      const showPhoneChecked = showPhoneCheckbox ? showPhoneCheckbox.checked : true;

      // Compositores só são obrigatórios se estiverem visíveis
      let hasComposers = true;
      if (showComposersChecked) {
        hasComposers = compInput && compInput.value && compInput.value.trim().length > 0;
      }

      // Telefone só é obrigatório se estiver visível
      let hasTelefone = true;
      if (showPhoneChecked) {
        if (telefoneInput) {
          const telefoneValue = telefoneInput.value.trim();
          // Remover caracteres não numéricos para contar dígitos
          const digitsOnly = telefoneValue.replace(/\D/g, '');
          hasTelefone = digitsOnly.length >= 8; // Pelo menos 8 dígitos (número mínimo válido)
        } else {
          hasTelefone = false;
        }
      }

      const isValid = hasAudio && hasComposers && hasTelefone;
      return isValid;
    }

    function updateStartButtonState() {
      if (startBtn) {
        const isValid = validateForm();
        startBtn.disabled = !isValid;
      }
    }

    // Atualizar estado do botão quando campos mudarem
    if (audioInput) audioInput.addEventListener('change', updateStartButtonState);
    if (compInput) {
      compInput.addEventListener('input', updateStartButtonState);
      compInput.addEventListener('change', updateStartButtonState);
    }
    if (telefoneInput) {
      telefoneInput.addEventListener('input', updateStartButtonState);
      telefoneInput.addEventListener('change', updateStartButtonState);
      // Também validar quando a máscara for aplicada
      telefoneInput.addEventListener('blur', updateStartButtonState);
    }

    // Atualizar estado do botão quando checkboxes de exibição mudarem
    const showComposersCheckbox = document.getElementById('showComposersText');
    const showPhoneCheckbox = document.getElementById('showPhoneText');
    if (showComposersCheckbox) {
      showComposersCheckbox.addEventListener('change', updateStartButtonState);
    }
    if (showPhoneCheckbox) {
      showPhoneCheckbox.addEventListener('change', updateStartButtonState);
    }

    // Aguardar um pouco para garantir que os elementos estão carregados
    setTimeout(() => {
      updateStartButtonState();
    }, 100);

    // Também validar quando a página estiver totalmente carregada
    window.addEventListener('load', () => {
      setTimeout(updateStartButtonState, 200);
    });

    // ============================================
    // FUNÇÃO ISOLADA PARA GERAÇÃO DE VÍDEO VISUAL
    // ============================================
    // Esta função é completamente isolada e não depende de:
    // - Elementos do DOM
    // - Valores de debug
    // - Prévia estática
    // - Áudio (gera apenas visual)
    // Especificações exatas para 1080x1920px
    // ============================================
    async function generateVideoVisual1080x1920() {
      // Dados fake para teste (sem áudio)
      const FAKE_DATA = {
        width: 1080,
        height: 1920,
        backgroundColor: '#0b1220', // Cor de fundo padrão
        backgroundImage: null, // Sem imagem de fundo para teste
        hitText: 'Esse é o seu hit!',
        phoneText: '+55 (71) 988855400',
        composers: 'Néthone Carvalho / Anísio José / Jorge Ney / Edjota / Rodrigo Reis',
        logoPath: "{{ asset('images/logo-branca-1000.svg') }}"
      };

      // Especificações exatas para 1080x1920
      const SPECS = {
        margins: {
          left: 52.61,
          right: 52.61
        },
        logo: {
          width: 434.39,
          top: 95.24,
          left: 52.61, // Alinhada à esquerda (mesma margem)
          bottomMargin: 69.57
        },
        contactBox: {
          width: 965.37,
          height: 163.35,
          position: 5, // Posição 5 (do topo da parte 5 até o topo da parte 6)
          hitFontSize: 64.6,
          phoneFontSize: 35.77
        },
        composersBox: {
          width: 965.37,
          height: 421.21,
          positionStart: 6, // Entre posição 6 e 7
          positionEnd: 7,
          fontSize: 40
        }
      };
      // Criar canvas
      const canvas = document.createElement('canvas');
      canvas.width = FAKE_DATA.width;
      canvas.height = FAKE_DATA.height;
      const ctx = canvas.getContext('2d');

      // 1. Desenhar background
      ctx.fillStyle = FAKE_DATA.backgroundColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Se houver imagem de fundo (para futuro)
      if (FAKE_DATA.backgroundImage) {
        // Carregar e desenhar imagem de fundo aqui
      }

      // 2. Dividir o vídeo em 8 partes iguais
      const sectionHeight = canvas.height / 8;
      const position5Top = sectionHeight * 4;
      const position5Bottom = sectionHeight * 5;
      const position6Top = sectionHeight * 5;
      const position7Top = sectionHeight * 6;
      const position7Bottom = sectionHeight * 7;

      // 3. Desenhar retângulo de compositores (posição 6-7) - desenhar primeiro para ficar atrás
      const section6to7Height = position7Bottom - position6Top;
      const composerHorizontalMargin = canvas.width * 0.10;
      const composersWidth = Math.max(canvas.width - (composerHorizontalMargin * 2), 50);
      const composersBoxLeft = composerHorizontalMargin;
      const composersBoxTop = position6Top + (section6to7Height - SPECS.composersBox.height) / 2; // Centralizado verticalmente

      // Background do retângulo de compositores
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.fillRect(composersBoxLeft, composersBoxTop, composersWidth, SPECS.composersBox.height);

      // Texto dos compositores
      // Atributos: font-family: 'Arial', font-weight: 700, font-size: 40px, line-height: 183%, text-align: center, text-transform: capitalize, color: #FFFFFF
      ctx.font = `700 ${SPECS.composersBox.fontSize}px Arial`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';

      // Função para aplicar text-transform: capitalize
      const capitalizeText = (text) => {
        return text.split(' ').map(word => {
          if (word.length === 0) return word;
          return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
        }).join(' ');
      };

      // Quebrar texto em linhas
      const composersWords = FAKE_DATA.composers.split(' / ').map(word => capitalizeText(word.trim()));
      const lines = [];
      let currentLine = '';
      const composerPaddingX = composersWidth * 0.10;
      const composerPaddingY = SPECS.composersBox.height * 0.10;
      const maxTextWidth = Math.max(composersWidth - (composerPaddingX * 2), composersWidth * 0.2);

      for (let i = 0; i < composersWords.length; i++) {
        const testLine = currentLine + (currentLine ? ' / ' : '') + composersWords[i];
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxTextWidth && currentLine) {
          lines.push(currentLine);
          currentLine = composersWords[i];
        } else {
          currentLine = testLine;
        }
      }
      if (currentLine) lines.push(currentLine);

      // Calcular espaçamento vertical para centralizar texto
      // line-height: 183% = fontSize * 1.83
      const lineHeight = SPECS.composersBox.fontSize * 1.83;
      const totalTextHeight = (lines.length - 1) * lineHeight + SPECS.composersBox.fontSize; // Última linha não tem line-height completo
      const usableComposerHeight = Math.max(SPECS.composersBox.height - (composerPaddingY * 2), SPECS.composersBox.height * 0.2);
      const textStartY = composersBoxTop + composerPaddingY + (usableComposerHeight - totalTextHeight) / 2 + SPECS.composersBox.fontSize;

      // Desenhar linhas centralizadas com sombra
      // Com ctx.textAlign = 'center', o canvas centraliza automaticamente na posição X fornecida
      const shadowOffsetX = 2;
      const shadowOffsetY = 2;
      const shadowColor = '#000000e8';
      const centerX = composersBoxLeft + (composersWidth / 2); // Centro do retângulo

      for (let i = 0; i < lines.length; i++) {
        const y = textStartY + (i * lineHeight);

        // Com textAlign = 'center', o texto é centralizado automaticamente em centerX
        // Sombra
        ctx.fillStyle = shadowColor;
        ctx.fillText(lines[i], centerX + shadowOffsetX, y + shadowOffsetY);

        // Texto
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(lines[i], centerX, y);
      }

      // 4. Desenhar retângulo de contato (posição 5) - desenhar depois para ficar na frente
      const contactBoxLeft = (canvas.width - SPECS.contactBox.width) / 2; // Centralizado
      const contactCenterX = contactBoxLeft + (SPECS.contactBox.width / 2); // Centro do bloco de contato
      const availableHeight = position5Bottom - position5Top;
      const contactBoxTop = position5Top + (availableHeight - SPECS.contactBox.height) / 2; // Centralizado verticalmente

      // Background do retângulo de contato
      // Texto "Esse é o seu hit!"
      ctx.font = `bold ${SPECS.contactBox.hitFontSize}px sans-serif`;
      ctx.textAlign = 'center';
      const hitTextMetrics = ctx.measureText(FAKE_DATA.hitText);
      const lineSpacing = 5; // Espaçamento de 5px entre os textos
      const totalTextHeightContact = SPECS.contactBox.hitFontSize + SPECS.contactBox.phoneFontSize + lineSpacing;
      const textStartYContact = contactBoxTop + (SPECS.contactBox.height - totalTextHeightContact) / 2 + SPECS.contactBox.hitFontSize;

      // Desenhar "Esse é o seu hit!" com sombra
      ctx.fillStyle = shadowColor;
      ctx.fillText(FAKE_DATA.hitText, contactCenterX + shadowOffsetX, textStartYContact + shadowOffsetY);
      ctx.fillStyle = '#fff';
      ctx.fillText(FAKE_DATA.hitText, contactCenterX, textStartYContact);

      // Texto do telefone "Chama no PV [telefone]" (sem hífen)
      ctx.font = `bold ${SPECS.contactBox.phoneFontSize}px sans-serif`;
      ctx.textAlign = 'center'; // Centralizar o texto completo

      // Posicionar 5px abaixo do texto "Esse é o seu hit!"
      const phoneLineY = textStartYContact + SPECS.contactBox.hitFontSize + lineSpacing;

      // Montar texto completo: "Chama no PV [telefone]" (sem hífen)
      const phoneLineText = `Chama no PV ${FAKE_DATA.phoneText}`;

      // Verificar se o texto cabe no container (com margem de segurança)
      const maxPhoneTextWidth = SPECS.contactBox.width - 40; // Padding de 20px de cada lado
      const phoneTextMetrics = ctx.measureText(phoneLineText);

      // Se o texto for muito largo, ajustar ou truncar
      let finalPhoneText = phoneLineText;
      if (phoneTextMetrics.width > maxPhoneTextWidth) {
        // Se necessário, podemos reduzir o tamanho da fonte ou quebrar em duas linhas
        // Por enquanto, apenas garantir que não ultrapasse
      }

      // Verificar se a posição Y está dentro do container
      const phoneTextBottom = phoneLineY + SPECS.contactBox.phoneFontSize;
      if (phoneTextBottom > contactBoxTop + SPECS.contactBox.height) {
        // Ajustar posição se necessário
        const adjustedPhoneLineY = contactBoxTop + SPECS.contactBox.height - SPECS.contactBox.phoneFontSize - 10;
        const phoneLineYFinal = Math.min(phoneLineY, adjustedPhoneLineY);

        // Desenhar texto completo centralizado com sombra
        ctx.fillStyle = shadowColor;
        ctx.fillText(finalPhoneText, centerX + shadowOffsetX, phoneLineYFinal + shadowOffsetY);
        ctx.fillStyle = '#fff';
        ctx.fillText(finalPhoneText, centerX, phoneLineYFinal);
      } else {
        // Desenhar texto completo centralizado com sombra
        ctx.fillStyle = shadowColor;
        ctx.fillText(finalPhoneText, centerX + shadowOffsetX, phoneLineY + shadowOffsetY);
        ctx.fillStyle = '#fff';
        ctx.fillText(finalPhoneText, centerX, phoneLineY);
      }

      // 5. Desenhar logo (posição 1)
      // Função auxiliar isolada para carregar logo (com fallbacks)
      const loadLogoIsolated = async () => {
        return new Promise((resolve, reject) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          // Tentar logo-branca-1000.svg primeiro
          img.onload = () => resolve(img);
          img.onerror = () => {
            // Fallback para logo-250.png
            const fallbackImg = new Image();
            fallbackImg.crossOrigin = 'anonymous';
            fallbackImg.onload = () => resolve(fallbackImg);
            fallbackImg.onerror = () => {
              // Último fallback para logo.png
              const lastFallbackImg = new Image();
              lastFallbackImg.crossOrigin = 'anonymous';
              lastFallbackImg.onload = () => resolve(lastFallbackImg);
              lastFallbackImg.onerror = reject;
              lastFallbackImg.src = "{{ asset('images/logo.png') }}";
            };
            fallbackImg.src = "{{ asset('images/logo-250.png') }}";
          };
          img.src = FAKE_DATA.logoPath;
        });
      };

      try {
        const logoImg = await loadLogoIsolated();

        // Calcular altura proporcional mantendo aspect ratio
        const logoAspectRatio = logoImg.width / logoImg.height;
        const logoHeight = SPECS.logo.width / logoAspectRatio;

        // Desenhar logo com opacidade e sombra
        ctx.save();
        ctx.globalAlpha = 0.7; // 70% de opacidade
        // Adicionar sombra ao redor da logo para destacar em fundos brancos
        ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetX = 3;
        ctx.shadowOffsetY = 3;
        ctx.drawImage(logoImg, SPECS.logo.left, SPECS.logo.top, SPECS.logo.width, logoHeight);
        ctx.restore();
      } catch (err) {
        // Continuar sem logo - não desenhar placeholder para manter isolado
      }
      // Retornar canvas para uso futuro
      return canvas;
    }

    // Função para testar a geração visual (pode ser chamada do console)
    // Uso: testVideoVisual() ou testVideoVisual('1080x1920') ou testVideoVisual('1080x1080'), etc.
    window.testVideoVisual = async function (dimension = '1080x1920') {
      try {
        // Parsear dimensão
        const [width, height] = dimension.split('x').map(Number);
        if (!width || !height) {
          throw new Error('Formato inválido. Use: "1080x1920", "1080x1080", "1920x1080", ou "1080x1350"');
        }
        // Criar canvas com dimensões especificadas
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        // Dados fake para teste
        const FAKE_DATA = {
          width: width,
          height: height,
          backgroundColor: '#0b1220',
          backgroundImage: null,
          hitText: 'Esse é o seu hit!',
          phoneText: '+55 (71) 988855400',
          composers: 'Néthone Carvalho / Anísio José / Jorge Ney / Edjota / Rodrigo Reis',
          logoPath: "{{ asset('images/logo-branca-1000.svg') }}"
        };

        // Calcular escala proporcional baseado em 1080x1920
        const baseWidth = 1080;
        const baseHeight = 1920;
        const scaleX = width / baseWidth;
        const scaleY = height / baseHeight;
        const scale = Math.min(scaleX, scaleY); // Usar o menor para manter proporções

        // Especificações proporcionais
        const SPECS = {
          margins: {
            left: 52.61 * scaleX,
            right: 52.61 * scaleX
          },
          logo: {
            width: 434.39 * scaleX,
            top: 95.24 * scaleY,
            left: 52.61 * scaleX,
            bottomMargin: 69.57 * scaleY
          },
          contactBox: {
            width: 965.37 * scaleX,
            height: 163.35 * scaleY,
            position: 5,
            hitFontSize: 64.6 * scale,
            phoneFontSize: 35.77 * scale
          },
          composersBox: {
            width: 965.37 * scaleX,
            height: 421.21 * scaleY,
            positionStart: 6,
            positionEnd: 7,
            fontSize: 40 * scale
          }
        };

        // 1. Desenhar background
        ctx.fillStyle = FAKE_DATA.backgroundColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // 2. Dividir o vídeo em 8 partes iguais
        const sectionHeight = canvas.height / 8;
        const position5Top = sectionHeight * 4;
        const position5Bottom = sectionHeight * 5;
        const position6Top = sectionHeight * 5;
        const position7Top = sectionHeight * 6;
        const position7Bottom = sectionHeight * 7;

        // 3. Desenhar retângulo de compositores (posição 6-7)
        const section6to7Height = position7Bottom - position6Top;
        const composerHorizontalMargin = canvas.width * 0.10;
        const composersBoxWidth = Math.max(canvas.width - (composerHorizontalMargin * 2), 50);
        const composersBoxLeft = composerHorizontalMargin;
        const composersBoxTop = position6Top + (section6to7Height - SPECS.composersBox.height) / 2;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.fillRect(composersBoxLeft, composersBoxTop, composersBoxWidth, SPECS.composersBox.height);

        // Texto dos compositores
        ctx.font = `700 ${SPECS.composersBox.fontSize}px Arial`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';

        const capitalizeText = (text) => {
          return text.split(' ').map(word => {
            if (word.length === 0) return word;
            return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
          }).join(' ');
        };

        const composersWords = FAKE_DATA.composers.split(' / ').map(word => capitalizeText(word.trim()));
        const lines = [];
        let currentLine = '';
        const composerPaddingX = composersBoxWidth * 0.10;
        const composerPaddingY = SPECS.composersBox.height * 0.10;
        const maxTextWidth = Math.max(composersBoxWidth - (composerPaddingX * 2), composersBoxWidth * 0.2);

        for (let i = 0; i < composersWords.length; i++) {
          const testLine = currentLine + (currentLine ? ' / ' : '') + composersWords[i];
          const metrics = ctx.measureText(testLine);
          if (metrics.width > maxTextWidth && currentLine) {
            lines.push(currentLine);
            currentLine = composersWords[i];
          } else {
            currentLine = testLine;
          }
        }
        if (currentLine) lines.push(currentLine);

        const lineHeight = SPECS.composersBox.fontSize * 1.83;
        const totalTextHeight = (lines.length - 1) * lineHeight + SPECS.composersBox.fontSize;
        const usableComposerHeight = Math.max(SPECS.composersBox.height - (composerPaddingY * 2), SPECS.composersBox.height * 0.2);
        const textStartY = composersBoxTop + composerPaddingY + (usableComposerHeight - totalTextHeight) / 2 + SPECS.composersBox.fontSize;

        const shadowOffsetX = 2;
        const shadowOffsetY = 2;
        const shadowColor = '#000000e8';
        const centerX = composersBoxLeft + (composersBoxWidth / 2);

        for (let i = 0; i < lines.length; i++) {
          const y = textStartY + (i * lineHeight);
          ctx.fillStyle = shadowColor;
          ctx.fillText(lines[i], centerX + shadowOffsetX, y + shadowOffsetY);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillText(lines[i], centerX, y);
        }

        // 4. Desenhar retângulo de contato (posição 5)
        const contactBoxLeft = (canvas.width - SPECS.contactBox.width) / 2;
        const contactCenterX = contactBoxLeft + (SPECS.contactBox.width / 2); // Centro do bloco de contato
        const availableHeight = position5Bottom - position5Top;
        const contactBoxTop = position5Top + (availableHeight - SPECS.contactBox.height) / 2;

        // Texto "Esse é o seu hit!"
        ctx.font = `bold ${SPECS.contactBox.hitFontSize}px sans-serif`;
        ctx.textAlign = 'center';
        const lineSpacing = 5 * scale; // Espaçamento proporcional de 5px
        const totalTextHeightContact = SPECS.contactBox.hitFontSize + SPECS.contactBox.phoneFontSize + lineSpacing;
        const textStartYContact = contactBoxTop + (SPECS.contactBox.height - totalTextHeightContact) / 2 + SPECS.contactBox.hitFontSize;

        ctx.fillStyle = shadowColor;
        ctx.fillText(FAKE_DATA.hitText, contactCenterX + shadowOffsetX, textStartYContact + shadowOffsetY);
        ctx.fillStyle = '#fff';
        ctx.fillText(FAKE_DATA.hitText, contactCenterX, textStartYContact);

        // Texto do telefone
        ctx.font = `bold ${SPECS.contactBox.phoneFontSize}px sans-serif`;
        const phoneLineY = textStartYContact + SPECS.contactBox.hitFontSize + lineSpacing; // 5px abaixo
        const phoneLineText = `Chama no PV ${FAKE_DATA.phoneText}`;

        ctx.fillStyle = shadowColor;
        ctx.fillText(phoneLineText, contactCenterX + shadowOffsetX, phoneLineY + shadowOffsetY);
        ctx.fillStyle = '#fff';
        ctx.fillText(phoneLineText, contactCenterX, phoneLineY);

        // 5. Desenhar logo (posição 1)
        try {
          const logoImg = await new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => resolve(img);
            img.onerror = () => {
              const fallbackImg = new Image();
              fallbackImg.crossOrigin = 'anonymous';
              fallbackImg.onload = () => resolve(fallbackImg);
              fallbackImg.onerror = () => {
                const lastFallbackImg = new Image();
                lastFallbackImg.crossOrigin = 'anonymous';
                lastFallbackImg.onload = () => resolve(lastFallbackImg);
                lastFallbackImg.onerror = reject;
                lastFallbackImg.src = "{{ asset('images/logo.png') }}";
              };
              fallbackImg.src = "{{ asset('images/logo-250.png') }}";
            };
            img.src = FAKE_DATA.logoPath;
          });

          const logoAspectRatio = logoImg.width / logoImg.height;
          const logoHeight = SPECS.logo.width / logoAspectRatio;

          // Desenhar logo com opacidade e sombra
          ctx.save();
          ctx.globalAlpha = 0.7; // 70% de opacidade
          // Adicionar sombra ao redor da logo para destacar em fundos brancos
          ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
          ctx.shadowBlur = 10;
          ctx.shadowOffsetX = 3;
          ctx.shadowOffsetY = 3;
          ctx.drawImage(logoImg, SPECS.logo.left, SPECS.logo.top, SPECS.logo.width, logoHeight);
          ctx.restore();
        } catch (err) {
        }

        // Criar elemento img para visualizar
        const img = document.createElement('img');
        img.src = canvas.toDataURL('image/png');
        img.style.maxWidth = '100%';
        img.style.height = 'auto';
        img.style.border = '2px solid #000';
        img.style.margin = '20px';

        // Adicionar ao body para visualização
        const container = document.createElement('div');
        container.style.textAlign = 'center';
        container.style.padding = '20px';
        container.style.backgroundColor = '#f0f0f0';
        container.style.margin = '20px';
        container.style.borderRadius = '8px';
        container.innerHTML = `<h3>Prévia do Vídeo Visual (${width}x${height})</h3>`;
        container.appendChild(img);

        // Botão para download
        const downloadBtn = document.createElement('button');
        downloadBtn.textContent = 'Download PNG';
        downloadBtn.style.padding = '10px 20px';
        downloadBtn.style.margin = '10px';
        downloadBtn.style.cursor = 'pointer';
        downloadBtn.style.backgroundColor = '#10b981';
        downloadBtn.style.color = '#fff';
        downloadBtn.style.border = 'none';
        downloadBtn.style.borderRadius = '4px';
        downloadBtn.onclick = () => {
          const link = document.createElement('a');
          link.download = `video-preview-${width}x${height}.png`;
          link.href = canvas.toDataURL('image/png');
          link.click();
        };
        container.appendChild(downloadBtn);

        document.body.appendChild(container);

      } catch (err) {
        console.error('Erro ao gerar vídeo visual:', err);
        alert('Erro: ' + err.message);
      }
    };

    // Funções auxiliares para testar formatos específicos
    window.test1080x1920 = () => window.testVideoVisual('1080x1920');
    window.test1080x1080 = () => window.testVideoVisual('1080x1080');
    window.test1920x1080 = () => window.testVideoVisual('1920x1080');
    window.test1080x1350 = () => window.testVideoVisual('1080x1350');

    // ============================================
    // FIM DA FUNÇÃO ISOLADA
    // ============================================

    // Função principal - Usar WebCodecs
    startBtn.addEventListener('click', async () => {
      if (!audioInput.files[0]) { alert('Escolha um arquivo de áudio'); return; }

      startBtn.disabled = true;

      // Pausar áudio se estiver tocando
      const audioPlayer = document.getElementById('audioPlayer');
      if (audioPlayer && !audioPlayer.paused) {
        audioPlayer.pause();
      }

      try {
        await generateVideoWithWebCodecs();
      } catch (err) {
        console.error(err);
        // Não mostrar alerta se foi cancelado pelo usuário
        if (!err.message.includes('cancelada')) {
          log('Erro: ' + err.message);
          alert('Erro ao gerar vídeo: ' + err.message);
        } else {
          log('Geração cancelada pelo usuário.');
        }
        const progressModal = document.getElementById('progressModal');
        if (progressModal) {
          progressModal.classList.remove('active');
          // Desbloquear scroll no mobile
          document.body.classList.remove('modal-open');
        }
      } finally {
        startBtn.disabled = false;
      }
    });


    // helpers
    function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
      const words = text.split(' ');
      let line = '';
      for (let n = 0; n < words.length; n++) {
        const testLine = line + words[n] + ' ';
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && n > 0) {
          ctx.fillText(line, x, y);
          line = words[n] + ' ';
          y += lineHeight;
        } else {
          line = testLine;
        }
      }
      ctx.fillText(line, x, y);
    }

    // Função para desenhar texto de baixo para cima (cresce para cima)
    function wrapTextBottomUp(ctx, text, x, bottomY, maxWidth, lineHeight, marginBottom) {
      const words = text.split(' ');
      const lines = [];
      let line = '';

      // Primeiro, quebrar o texto em linhas
      for (let n = 0; n < words.length; n++) {
        const testLine = line + words[n] + ' ';
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && n > 0) {
          lines.push(line);
          line = words[n] + ' ';
        } else {
          line = testLine;
        }
      }
      if (line) lines.push(line);

      // Desenhar linhas de baixo para cima
      const startY = bottomY - marginBottom;
      for (let i = lines.length - 1; i >= 0; i--) {
        const y = startY - (lines.length - 1 - i) * lineHeight;
        ctx.fillText(lines[i], x, y);
      }
    }

    function fileToImage(file) {
      return new Promise((res, rej) => {
        const url = URL.createObjectURL(file);
        const img = new Image(); img.onload = () => { URL.revokeObjectURL(url); res(img); }; img.onerror = rej; img.src = url;
      });
    }
  </script>

  <!-- Modal de Progresso -->
  <div class="progress-modal-overlay" id="progressModal">
    <div class="progress-modal">
      <div class="progress-modal-title">Gerando Vídeo</div>
      <div class="progress-modal-subtitle">Aguarde enquanto processamos seu vídeo...</div>
      <div class="progress-modal-percent" id="modalProgressPercent">0%</div>
      <div class="progress-modal-time" id="modalProgressTime">0s / 0s</div>
      <div class="progress-modal-bar-container">
        <div class="progress-modal-bar" id="modalProgressBar"></div>
      </div>
      <div class="progress-modal-status">
        <i class="fas fa-spinner fa-spin"></i>
        <span id="modalProgressStatus">Iniciando...</span>
      </div>
      <button type="button" class="progress-modal-cancel" id="modalCancelBtn">
        <i class="fas fa-times"></i> Cancelar
      </button>
    </div>
  </div>

  <!-- Modal de Prévia do Vídeo -->
  <div class="video-preview-modal-overlay" id="videoPreviewModal">
    <div class="video-preview-modal">
      <div class="video-preview-modal-header">
        <div class="video-preview-modal-title">
          <i class="fas fa-check-circle"></i>
          Vídeo Gerado com Sucesso!
        </div>
        <button type="button" class="video-preview-modal-close" id="videoPreviewClose">
          <i class="fas fa-times"></i>
        </button>
      </div>
      <div id="videoPreviewContainer">
        <video id="videoPreviewPlayer" class="video-preview-modal-video" controls></video>
        <!-- Botões posicionados relativos ao vídeo (apenas mobile) -->
        <div class="video-preview-modal-actions">
          <button type="button" class="video-preview-modal-btn primary" id="videoPreviewDownload">
            <i class="fas fa-download"></i>
          </button>
          <button type="button" class="video-preview-modal-btn secondary" id="videoPreviewNewVideo">
            <i class="fas fa-plus"></i>
          </button>
        </div>
      </div>
      <div class="video-preview-modal-info" id="videoPreviewInfo" style="flex-shrink:0;">
        <i class="fas fa-file-video"></i>
        <span id="videoPreviewSize">Tamanho: 0 MB</span>
      </div>
      <!-- Box informativo do conversor - apenas desktop -->
      <div class="converter-info-desktop"
        style="padding:12px 16px;background:#fff9e6;border-radius:10px;font-size:13px;color:#856404;display:flex;align-items:flex-start;gap:8px;justify-content:center;flex-wrap:wrap;flex-shrink:0;text-align:center;line-height:1.5;">
        <i class="fab fa-whatsapp" style="color:#25D366;font-size:16px;flex-shrink:0;margin-top:2px;"></i>
        <div style="flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:8px;">
          <span style="word-wrap:break-word;overflow-wrap:break-word;">Para utilizar o vídeo no
            <strong>WhatsApp</strong>, você precisará converter o formato WebM para MP4.</span>
          <button type="button" id="openConverterSearchModal"
            style="padding:10px 20px;background:#25D366;color:#fff;border:none;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600;display:inline-flex;align-items:center;gap:8px;transition:all 0.3s;box-shadow:0 2px 8px rgba(37,211,102,0.3)">
            <i class="fas fa-search"></i>
            Buscar Conversor Online
          </button>
        </div>
      </div>
      <!-- Box informativo do conversor - apenas mobile (representação visual compacta) -->
      <div class="converter-info-mobile"
        style="display:none;padding:8px 12px;background:#fff9e6;border-radius:8px;font-size:12px;color:#856404;flex-shrink:0;text-align:center;line-height:1.4;">
        <div style="display:flex;align-items:center;justify-content:center;gap:6px;margin-bottom:8px;">
          <i class="fab fa-whatsapp" style="color:#25D366;font-size:14px;"></i>
          <span style="font-weight:600;">WhatsApp requer conversão</span>
        </div>
        <button type="button" id="openConverterSearchModalMobile"
          style="width:100%;padding:10px 16px;background:#25D366;color:#fff;border:none;border-radius:8px;cursor:pointer;font-size:13px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:8px;transition:all 0.3s;box-shadow:0 2px 8px rgba(37,211,102,0.3)">
          <i class="fas fa-search"></i>
          Buscar Conversor Online
        </button>
      </div>
      <!-- Botões para desktop (área de ações normal) -->
      <div class="video-preview-modal-actions video-preview-modal-actions-desktop">
        <button type="button" class="video-preview-modal-btn primary" id="videoPreviewDownloadDesktop">
          <i class="fas fa-download"></i> Baixar Vídeo
        </button>
        <button type="button" class="video-preview-modal-btn secondary" id="videoPreviewNewVideoDesktop">
          <i class="fas fa-plus"></i> Gerar Novo Vídeo
        </button>
      </div>
    </div>
  </div>

  <!-- Script do Tour Interativo -->
  <script src="{{ asset('js/video/video-script-3.js') }}?v={{ time() }}"></script>

  <script>
    // Adicionar event listeners para os ícones de ajuda abrirem o tour específico
    document.addEventListener('DOMContentLoaded', function () {
      // Aguardar o tour estar disponível
      function setupFieldHelpIcons() {
        const helpIcons = document.querySelectorAll('.field-help[data-field]');

        helpIcons.forEach(icon => {
          // Remover listeners anteriores para evitar duplicação
          const newIcon = icon.cloneNode(true);
          icon.parentNode.replaceChild(newIcon, icon);

          newIcon.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();

            const fieldName = this.getAttribute('data-field');

            // Mapear nomes de campos para IDs dos steps do tour
            const fieldToStepId = {
              'audio': 'audio-upload',
              'audio-trim': 'audio-trim',
              'format': 'video-format',
              'composers': 'composers',
              'phone': 'phone',
              'texts': 'texts',
              'background': 'background',
              'background-images': 'background'
            };

            const stepId = fieldToStepId[fieldName];

            if (!stepId) {
              return;
            }

            // Verificar se o tour está disponível
            if (window.tourDebug && window.tourDebug.getTour) {
              const tour = window.tourDebug.getTour();

              if (tour) {
                try {
                  // Criar um tour temporário apenas com este step
                  const tempTour = new Shepherd.Tour({
                    useModalOverlay: true,
                    defaultStepOptions: {
                      cancelIcon: {
                        enabled: false  // Remover X quando aberto via ícone de ajuda
                      },
                      classes: 'shepherd-theme-custom',
                      scrollTo: true
                    }
                  });

                  // Definir o step baseado no ID
                  let stepConfig = null;

                  // Configurações dos steps (copiadas do video-script-3.js)
                  const stepConfigs = {
                    'audio-upload': {
                      title: '<i class="fas fa-music" style="color: #d97706; margin-right: 8px;"></i> Arquivo de áudio',
                      text: 'Comece fazendo o upload do seu arquivo de áudio. Clique no botão "Escolher arquivo" para selecionar um arquivo MP3, WAV ou outro formato de áudio.',
                      attachTo: { element: '#audio', on: 'bottom' }
                    },
                    'audio-trim': {
                      title: '<i class="fas fa-cut" style="color: #d97706; margin-right: 8px;"></i> Selecionar trecho do áudio',
                      text: 'Após o upload, você pode selecionar um trecho específico do áudio usando os controles de início e fim. Isso permite usar apenas a parte que você deseja no vídeo.',
                      attachTo: { element: '#audioTrimContainer', on: 'bottom' }
                    },
                    'video-format': {
                      title: '<i class="fas fa-mobile-alt" style="color: #d97706; margin-right: 8px;"></i> Formato para Redes Sociais',
                      text: 'Escolha o formato do vídeo de acordo com a rede social onde você vai postar. Instagram Stories, TikTok e Reels usam formato vertical (9:16).',
                      attachTo: { element: '#socialFormat', on: 'bottom' }
                    },
                    'composers': {
                      title: '<i class="fas fa-users" style="color: #d97706; margin-right: 8px;"></i> Compositores (separados por vírgula)',
                      text: 'Digite os nomes dos compositores separados por vírgula. Estes nomes aparecerão no vídeo.',
                      attachTo: { element: '#compositores', on: 'bottom' }
                    },
                    'phone': {
                      title: '<i class="fas fa-phone" style="color: #d97706; margin-right: 8px;"></i> Telefone (formato internacional)',
                      text: 'Digite seu telefone no formato internacional. Este número aparecerá no vídeo para contato.',
                      attachTo: { element: '#phone-wrap-telefone', on: 'bottom' }
                    },
                    'texts': {
                      title: '<i class="fas fa-font" style="color: #d97706; margin-right: 8px;"></i> Textos do vídeo',
                      text: 'Configure os textos que aparecerão no vídeo. Você pode marcar ou desmarcar cada texto e personalizar as mensagens.',
                      attachTo: { element: '#showHitText', on: 'bottom' }
                    },
                    'background': {
                      title: '<i class="fas fa-palette" style="color: #d97706; margin-right: 8px;"></i> Fundo do vídeo',
                      text: 'Escolha o fundo do vídeo: uma cor sólida ou uma imagem. Você também pode fazer upload de múltiplas imagens para criar transições.',
                      attachTo: { element: 'input[name="backgroundType"]', on: 'bottom' }
                    }
                  };

                  stepConfig = stepConfigs[stepId];

                  if (stepConfig) {
                    // Adicionar apenas o step específico
                    tempTour.addStep({
                      id: stepId,
                      title: stepConfig.title,
                      text: stepConfig.text,
                      attachTo: stepConfig.attachTo,
                      buttons: [
                        {
                          text: 'Fechar',
                          classes: 'shepherd-button-secondary',
                          action: function () {
                            if (tempTour && typeof tempTour.cancel === 'function') {
                              tempTour.cancel();
                            }
                          }
                        }
                      ],
                      canClickTarget: false,
                      scrollTo: true
                    });

                    // Mostrar o tour temporário
                    tempTour.start();
                  } else {
                  }
                } catch (err) {
                  console.error('Erro ao mostrar step do tour:', err);
                }
              } else {
                // Tentar inicializar o tour primeiro
                if (window.tourDebug && typeof window.tourDebug.startTour === 'function') {
                  // Aguardar um pouco e tentar novamente
                  setTimeout(() => {
                    setupFieldHelpIcons();
                  }, 1000);
                }
              }
            } else {
              // Aguardar um pouco e tentar novamente
              setTimeout(() => {
                setupFieldHelpIcons();
              }, 1000);
            }
          });
        });
      }

      // Tentar configurar imediatamente
      setupFieldHelpIcons();

      // Tentar novamente após um delay para garantir que o tour foi carregado
      setTimeout(setupFieldHelpIcons, 2000);
    });

    // Botão para buscar conversor online (abre busca no Google - não viola políticas do AdSense)
    const openConverterSearch = document.getElementById('openConverterSearch');
    const openConverterSearchModal = document.getElementById('openConverterSearchModal');
    const openConverterSearchModalMobile = document.getElementById('openConverterSearchModalMobile');

    function openConverterSearchInGoogle() {
      // Abre uma busca no Google por conversores de WebM para MP4
      // Isso não viola políticas porque não promove um serviço específico
      const searchQuery = encodeURIComponent('conversor webm para mp4 online');
      window.open(`https://www.google.com/search?q=${searchQuery}`, '_blank', 'noopener,noreferrer');
    }

    if (openConverterSearch) {
      openConverterSearch.addEventListener('click', openConverterSearchInGoogle);
    }

    if (openConverterSearchModal) {
      openConverterSearchModal.addEventListener('click', openConverterSearchInGoogle);
    }

    if (openConverterSearchModalMobile) {
      openConverterSearchModalMobile.addEventListener('click', openConverterSearchInGoogle);
    }

    // Forçar modal do tour welcome a permanecer centralizado
    function forceWelcomeStepCentered() {
      const welcomeElement = document.querySelector('.shepherd-welcome-step .shepherd-element');
      if (welcomeElement) {
        // Remover todos os atributos de posicionamento inline que o Popper.js pode adicionar
        const inlineStyle = welcomeElement.getAttribute('style') || '';
        if (inlineStyle) {
          // Remover propriedades que podem interferir
          const cleanedStyle = inlineStyle
            .replace(/position\s*:\s*[^;]+;?/gi, '')
            .replace(/top\s*:\s*[^;]+;?/gi, '')
            .replace(/left\s*:\s*[^;]+;?/gi, '')
            .replace(/right\s*:\s*[^;]+;?/gi, '')
            .replace(/bottom\s*:\s*[^;]+;?/gi, '')
            .replace(/transform\s*:\s*[^;]+;?/gi, '')
            .replace(/inset\s*:\s*[^;]+;?/gi, '')
            .replace(/margin\s*:\s*[^;]+;?/gi, '')
            .replace(/width\s*:\s*[^;]+;?/gi, '')
            .replace(/max-width\s*:\s*[^;]+;?/gi, '');
          welcomeElement.setAttribute('style', cleanedStyle);
        }

        // Sempre forçar posição centralizada (mais agressivo)
        welcomeElement.style.cssText += 'position: fixed !important; top: 50% !important; left: 50% !important; right: auto !important; bottom: auto !important; transform: translate(-50%, -50%) !important; margin: 0 !important; inset: auto !important;';

        // No mobile, garantir width também
        if (window.innerWidth <= 768) {
          welcomeElement.style.cssText += 'width: 90vw !important; max-width: 90vw !important;';
        } else {
          welcomeElement.style.cssText += 'max-width: 500px !important;';
        }

        // Garantir que o título apareça
        const titleElement = welcomeElement.querySelector('.shepherd-title');
        if (titleElement) {
          titleElement.style.cssText += 'display: flex !important; visibility: visible !important; opacity: 1 !important;';
        }

        const headerElement = welcomeElement.querySelector('.shepherd-header');
        if (headerElement) {
          headerElement.style.cssText += 'display: block !important; visibility: visible !important; opacity: 1 !important;';
        }
      }
    }

    // Observar mudanças no DOM para manter centralizado
    let welcomeStepObserver = null;
    let welcomeStepInterval = null;

    // Função para configurar observer do welcome step
    function setupWelcomeStepObserver() {
      const welcomeElement = document.querySelector('.shepherd-welcome-step .shepherd-element');
      if (welcomeElement) {
        // Forçar centralização imediatamente
        forceWelcomeStepCentered();

        // Observar mudanças de atributos (mais agressivo)
        if (!welcomeStepObserver) {
          welcomeStepObserver = new MutationObserver(function (mutations) {
            mutations.forEach(function (mutation) {
              if (mutation.type === 'attributes' && mutation.attributeName === 'style') {
                forceWelcomeStepCentered();
              }
            });
            forceWelcomeStepCentered();
          });
          welcomeStepObserver.observe(welcomeElement, {
            attributes: true,
            attributeFilter: ['style', 'class', 'data-popper-placement'],
            attributeOldValue: false,
            childList: false,
            subtree: true
          });
        }

        // Verificar periodicamente enquanto o elemento existir
        if (!welcomeStepInterval) {
          welcomeStepInterval = setInterval(function () {
            if (document.querySelector('.shepherd-welcome-step .shepherd-element')) {
              forceWelcomeStepCentered();
            } else {
              clearInterval(welcomeStepInterval);
              welcomeStepInterval = null;
              if (welcomeStepObserver) {
                welcomeStepObserver.disconnect();
                welcomeStepObserver = null;
              }
              restoreBodyScroll();
            }
          }, 50);
        }
      }
    }

    // Observar quando o tour welcome step aparecer (múltiplas estratégias)
    const checkWelcomeStep = setInterval(function () {
      setupWelcomeStepObserver();
    }, 10);

    // Limpar intervalo após 15 segundos se não encontrar
    setTimeout(function () {
      clearInterval(checkWelcomeStep);
    }, 15000);

    // Eventos do tour para centralizar e restaurar scroll
    document.addEventListener('shepherd:step:show', function (e) {
      if (e.detail && e.detail.step && e.detail.step.id === 'welcome') {
        // Forçar centralização imediatamente e várias vezes
        setTimeout(function () {
          forceWelcomeStepCentered();
          setupWelcomeStepObserver();
        }, 0);
        setTimeout(forceWelcomeStepCentered, 5);
        setTimeout(forceWelcomeStepCentered, 10);
        setTimeout(forceWelcomeStepCentered, 20);
        setTimeout(forceWelcomeStepCentered, 50);
        setTimeout(forceWelcomeStepCentered, 100);
        setTimeout(forceWelcomeStepCentered, 200);
        setTimeout(forceWelcomeStepCentered, 500);
      }
    });

    // Interceptar criação do elemento antes do Popper.js posicionar
    const originalAppendChild = Element.prototype.appendChild;
    Element.prototype.appendChild = function (child) {
      const result = originalAppendChild.call(this, child);
      if (child && child.classList && child.classList.contains('shepherd-element')) {
        const welcomeStep = child.closest('.shepherd-welcome-step');
        if (welcomeStep) {
          // Forçar imediatamente
          forceWelcomeStepCentered();
          setupWelcomeStepObserver();
          // E também após um pequeno delay
          setTimeout(function () {
            forceWelcomeStepCentered();
            setupWelcomeStepObserver();
          }, 0);
        }
      }
      return result;
    };

    // Interceptar quando o tour for iniciado
    if (window.tourDebug && window.tourDebug.startTour) {
      const originalStartTour = window.tourDebug.startTour;
      window.tourDebug.startTour = function () {
        const result = originalStartTour.apply(this, arguments);
        // Após iniciar, verificar se é o welcome step
        setTimeout(function () {
          setupWelcomeStepObserver();
          forceWelcomeStepCentered();
        }, 0);
        setTimeout(function () {
          setupWelcomeStepObserver();
          forceWelcomeStepCentered();
        }, 50);
        setTimeout(function () {
          setupWelcomeStepObserver();
          forceWelcomeStepCentered();
        }, 200);
        return result;
      };
    }

    // Interceptar Popper.js se disponível para prevenir reposicionamento
    if (window.Popper) {
      const originalCreatePopper = window.Popper.createPopper;
      if (originalCreatePopper) {
        window.Popper.createPopper = function (reference, popper, options) {
          // Se for o welcome step, desabilitar posicionamento
          if (popper && popper.classList && popper.classList.contains('shepherd-element')) {
            const welcomeStep = popper.closest('.shepherd-welcome-step');
            if (welcomeStep) {
              // Retornar instância fake que não faz nada
              return {
                update: function () {
                  forceWelcomeStepCentered();
                },
                destroy: function () { },
                setOptions: function () {
                  forceWelcomeStepCentered();
                }
              };
            }
          }
          return originalCreatePopper.apply(this, arguments);
        };
      }
    }

    // Usar requestAnimationFrame para manter posição continuamente
    let rafId = null;
    function maintainWelcomeStepPosition() {
      const welcomeElement = document.querySelector('.shepherd-welcome-step .shepherd-element');
      if (welcomeElement) {
        forceWelcomeStepCentered();
        rafId = requestAnimationFrame(maintainWelcomeStepPosition);
      } else {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      }
    }

    // Iniciar loop de requestAnimationFrame quando welcome step aparecer
    const checkWelcomeStepForRaf = setInterval(function () {
      const welcomeElement = document.querySelector('.shepherd-welcome-step .shepherd-element');
      if (welcomeElement) {
        if (!rafId) {
          rafId = requestAnimationFrame(maintainWelcomeStepPosition);
        }
        clearInterval(checkWelcomeStepForRaf);
      }
    }, 10);

    setTimeout(function () {
      clearInterval(checkWelcomeStepForRaf);
    }, 20000);

    // Função simples para restaurar scroll quando tour fecha
    function restoreScroll() {
      // Remover overflow hidden do body e html
      if (document.body.style.overflow === 'hidden' || document.body.style.overflowY === 'hidden') {
        document.body.style.overflow = '';
        document.body.style.overflowY = '';
        document.body.style.overflowX = '';
      }
      if (document.documentElement.style.overflow === 'hidden' || document.documentElement.style.overflowY === 'hidden') {
        document.documentElement.style.overflow = '';
        document.documentElement.style.overflowY = '';
        document.documentElement.style.overflowX = '';
      }
      // Remover classes do Shepherd que podem bloquear scroll
      document.body.classList.remove('shepherd-active', 'shepherd-enabled');
      document.documentElement.classList.remove('shepherd-active', 'shepherd-enabled');
    }

    // Limpar observers e restaurar scroll quando tour for cancelado ou completado
    document.addEventListener('shepherd:cancel', function () {
      restoreScroll();
      // Chamar novamente após um pequeno delay para garantir
      setTimeout(restoreScroll, 100);
      setTimeout(restoreScroll, 300);

      if (welcomeStepObserver) {
        welcomeStepObserver.disconnect();
        welcomeStepObserver = null;
      }
      if (welcomeStepInterval) {
        clearInterval(welcomeStepInterval);
        welcomeStepInterval = null;
      }
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    });

    document.addEventListener('shepherd:complete', function () {
      restoreScroll();
      // Chamar novamente após um pequeno delay para garantir
      setTimeout(restoreScroll, 100);
      setTimeout(restoreScroll, 300);

      if (welcomeStepObserver) {
        welcomeStepObserver.disconnect();
        welcomeStepObserver = null;
      }
      if (welcomeStepInterval) {
        clearInterval(welcomeStepInterval);
        welcomeStepInterval = null;
      }
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    });

    // Também escutar quando o tour é destruído
    document.addEventListener('shepherd:destroy', function () {
      restoreScroll();
      setTimeout(restoreScroll, 100);
    });

    // Limpar intervalos quando página for descarregada
    window.addEventListener('beforeunload', function () {
      clearInterval(checkWelcomeStep);
      if (welcomeStepInterval) {
        clearInterval(welcomeStepInterval);
      }
      if (welcomeStepObserver) {
        welcomeStepObserver.disconnect();
      }
    });
  </script>

  <!-- Footer -->
  <footer class="footer"
    style="margin-top:auto;padding:20px;text-align:center;background-color:rgba(255,255,255,0.5);border-top:1px solid var(--border);width:100%;position:relative">
    <div style="max-width:1200px;margin:0 auto;padding:0 20px">
      <p style="margin:0;font-size:13px;color:var(--muted)">
        © {{ date('Y') }} compositor.top. Todos os direitos reservados.
      </p>
    </div>
  </footer>
  <span class="version-badge"
    style="position:fixed;bottom:10px;right:10px;background:#22c55e;color:#fff;padding:4px 10px;border-radius:12px;font-size:11px;font-weight:700;white-space:nowrap;z-index:9999">V
    1.1.0</span>
</body>

</html>