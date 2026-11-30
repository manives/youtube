<div class="panel preview">
    <div style="display:flex;width:100%;justify-content:space-between;align-items:center">
        <div class="muted"><i class="fas fa-eye"></i> Prévia</div>
        <div style="display:flex;align-items:center;gap:12px">
            <div class="muted" id="previewSizeInfo"><i class="fas fa-eye"></i> <i class="fas fa-ruler-combined"></i>
                Tamanho: 1080x1920
            </div>
        </div>
    </div>

    <div class="thumb" id="thumb" style="position:relative;background:#000">
        <!-- Canvas Universal de Prévia -->
        <canvas id="universalPreviewCanvas" width="1080" height="1920"
            style="width:100%;height:100%;display:block"></canvas>

        <!-- Overlay de Estado -->
        <div id="previewOverlay"
            style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);color:#fff;font-size:14px;text-align:center;pointer-events:none;opacity:0.5;z-index:10">
            <i class="fas fa-video" style="font-size:48px;margin-bottom:8px"></i>
            <p style="margin:0">Aguardando configuração...</p>
        </div>
    </div>

    <div class="controls" style="display:flex;gap:8px;margin-top:12px;justify-content:center">
        <!-- v1.110: Botão de teste live -->
        <button id="playPreviewBtn" type="button"
            style="padding:10px 24px;background:var(--accent);border:none;border-radius:8px;cursor:pointer;color:#fff;font-weight:700;transition:all 0.3s;display:flex;align-items:center;gap:10px;box-shadow: 0 4px 12px rgba(217, 119, 6, 0.2)">
            <i class="fas fa-play"></i> Testar Prévia
        </button>

        <button id="previewVideoBtn" type="button"
            style="display:none;padding:10px 20px;background:var(--accent);border:none;border-radius:8px;cursor:pointer;color:#fff;font-weight:600;transition:background 0.2s">
            <i class="fas fa-eye"></i> Prévia
        </button>
        <a id="downloadLink" class="link"
            style="display:none;padding:10px 20px;background:var(--card);border:1px solid var(--border);border-radius:8px;cursor:pointer;color:var(--text);text-decoration:none;font-weight:600;transition:background 0.2s"><i
                class="fas fa-download"></i> Download</a>
    </div>

    <!-- Galeria de Vídeos Gerados -->
    <div id="generatedVideosGallery" style="margin-top:20px;">
        <label style="font-size:14px;font-weight:600;color:var(--text);margin-bottom:10px;display:block">
            <i class="fas fa-video" style="color:#d97706;margin-right:6px"></i>
            Vídeos Gerados
        </label>
        <div id="generatedVideosGrid" style="display:grid; grid-template-columns: repeat(4, 1fr); gap:10px">
            <!-- Slots serão renderizados via JS -->
        </div>
    </div>
</div>