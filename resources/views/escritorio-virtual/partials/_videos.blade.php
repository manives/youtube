    <style>
        :root {
            --primary-color: #6366f1;
            --primary-hover: #4f46e5;
            --bg-color: #f8fafc;
            --card-bg: #ffffff;
            --text-main: #1e293b;
            --text-muted: #64748b;
            --border-color: #e2e8f0;
            --radius-lg: 16px;
            --radius-md: 12px;
            --shadow-sm: 0 1px 3px rgba(0,0,0,0.1);
            --shadow-md: 0 4px 6px -1px rgba(0,0,0,0.1);
        }

        .videos-wrapper {
            font-family: 'Inter', sans-serif;
            color: var(--text-main);
            padding: 10px;
        }

        h1, h2, h3, .font-heading {
            font-family: 'Outfit', sans-serif;
        }

        .header-section {
            margin-bottom: 30px;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }

        .header-title h1 {
            font-weight: 800;
            font-size: 1.8rem;
            margin: 0;
            letter-spacing: -0.02em;
            color: #0f172a;
        }

        .header-title p {
            color: var(--text-muted);
            margin: 5px 0 0;
        }

        /* Search & Filters */
        .filter-bar {
            background: var(--card-bg);
            padding: 15px;
            border-radius: var(--radius-md);
            border: 1px solid var(--border-color);
            margin-bottom: 25px;
            display: flex;
            align-items: center;
            gap: 15px;
            box-shadow: var(--shadow-sm);
            flex-wrap: wrap; /* Permite quebra controlada */
        }

        .filter-group {
            display: flex;
            align-items: center;
            gap: 10px;
        }

        .search-input {
            flex: 1;
            min-width: 250px;
            position: relative;
        }

        .search-input i {
            position: absolute;
            left: 12px;
            top: 50%;
            transform: translateY(-50%);
            color: var(--text-muted);
        }

        .search-input input {
            width: 100%;
            padding: 10px 10px 10px 35px;
            border-radius: 10px;
            border: 1px solid var(--border-color);
            outline: none;
            transition: all 0.2s;
        }

        .search-input input:focus {
            border-color: var(--primary-color);
            box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
        }

        /* Video Grid */
        .video-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
            gap: 20px;
        }

        .video-card {
            background: var(--card-bg);
            border-radius: var(--radius-lg);
            border: 1px solid var(--border-color);
            overflow: hidden;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            position: relative;
            display: flex;
            flex-direction: column;
        }

        .video-card:hover {
            transform: translateY(-5px);
            box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1);
            border-color: var(--primary-color);
        }

        @php
            $aspectRatio = '16/9';
            if ($resolution) {
                // Normaliza o separador de resolução (alguns usam 'x' outros o caractere unicode '×')
                $normalizedRes = str_replace('×', 'x', strtolower($resolution));
                $parts = explode('x', $normalizedRes);
                if (count($parts) == 2) {
                    $w = (int)$parts[0];
                    $h = (int)$parts[1];
                    if ($h > $w) {
                        $aspectRatio = '9/16';
                    }
                }
            }
        @endphp

        .video-thumb {
            width: 100%;
            aspect-ratio: {{ $aspectRatio }};
            background: #000;
            position: relative;
            cursor: pointer;
        }

        .video-thumb img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            opacity: 0.8;
            transition: opacity 0.3s;
        }

        .video-card:hover .video-thumb img {
            opacity: 1;
        }

        .play-overlay {
            position: absolute;
            top: 0; left: 0; width: 100%; height: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
            opacity: 0;
            background: rgba(0,0,0,0.3);
            transition: opacity 0.3s;
        }

        .video-card:hover .play-overlay {
            opacity: 1;
        }

        .play-btn {
            width: 50px;
            height: 50px;
            background: var(--primary-color);
            color: white;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.2rem;
            box-shadow: 0 5px 15px rgba(99, 102, 241, 0.4);
        }

        .video-info {
            padding: 16px;
            flex: 1;
            display: flex;
            flex-direction: column;
        }

        .video-title {
            font-weight: 600;
            font-size: 1rem;
            margin-bottom: 8px;
            color: #1e293b;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
            line-height: 1.4;
        }

        .video-meta {
            font-size: 0.85rem;
            color: var(--text-muted);
            display: flex;
            align-items: center;
            gap: 12px;
            margin-top: auto;
        }

        .video-meta span {
            display: flex;
            align-items: center;
            gap: 4px;
        }

        .badge-resolution {
            background: #f1f5f9;
            color: #475569;
            padding: 2px 8px;
            border-radius: 6px;
            font-size: 0.75rem;
            font-weight: 600;
            text-transform: uppercase;
        }

        .card-actions {
            padding: 12px 16px;
            border-top: 1px solid var(--border-color);
            display: flex;
            gap: 10px;
        }

        .btn-action {
            flex: 1;
            padding: 8px;
            border-radius: 8px;
            font-size: 0.85rem;
            font-weight: 500;
            text-align: center;
            text-decoration: none;
            transition: all 0.2s;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
        }

        .btn-download {
            background: #f1f5f9;
            color: #1e293b;
        }

        .btn-download:hover {
            background: #e2e8f0;
            color: #0f172a;
        }

        .btn-share {
            background: rgba(99, 102, 241, 0.1);
            color: var(--primary-color);
        }

        .btn-share:hover {
            background: var(--primary-color);
            color: white;
        }

        /* Status Expired */
        .badge-expired {
            position: absolute;
            top: 10px;
            right: 10px;
            background: rgba(239, 68, 68, 0.9);
            color: white;
            padding: 4px 10px;
            border-radius: 20px;
            font-size: 0.7rem;
            font-weight: 700;
            z-index: 2;
            text-transform: uppercase;
            backdrop-filter: blur(4px);
        }

        /* Empty State */
        .empty-state {
            text-align: center;
            padding: 100px 20px;
            background: var(--card-bg);
            border-radius: var(--radius-lg);
            border: 2px dashed var(--border-color);
        }

        .empty-state i {
            font-size: 4rem;
            color: var(--border-color);
            margin-bottom: 20px;
        }

        .empty-state h2 {
            font-weight: 800;
            margin-bottom: 10px;
        }

        .btn-nav-primary {
            background-color: var(--primary-color);
            color: white;
            border: none;
            padding: 10px 20px;
            border-radius: 10px;
            font-weight: 600;
            text-decoration: none;
            transition: background 0.2s;
        }

        .btn-nav-primary:hover {
            background-color: var(--primary-hover);
            color: white;
        }

        /* Custom Scrollbar */
        ::-webkit-scrollbar {
            width: 8px;
        }
        ::-webkit-scrollbar-track {
            background: #f1f5f9;
        }
        ::-webkit-scrollbar-thumb {
            background: #cbd5e1;
            border-radius: 10px;
        }
        ::-webkit-scrollbar-thumb:hover {
            background: #94a3b8;
        }

        /* Video Ratios */
        .ratio-9x16 {
            --bs-aspect-ratio: 177.77%; /* 16 / 9 * 100 */
        }
    </style>
<div class="videos-wrapper">
<div class="header-section">
    <div class="header-title d-flex align-items-center">
        <i class="fas fa-clapperboard me-3" style="font-size: 2.5rem; color: #f97316;"></i>
        <div>
            <h1>Vídeos Hitmaker</h1>
            <p>Gerencie suas produções audiovisuais do Hitmaker</p>
        </div>
    </div>
    <a href="{{ route('hitmaker.pro-engine') }}" class="btn-nav-primary">
        <i class="fas fa-plus me-2"></i>Novo Vídeo
    </a>
</div>

<!-- Filtros de Organização -->
<form action="{{ route('escritorio-virtual.videos') }}" method="GET" class="filter-bar" id="filterForm" onsubmit="return handleFilterSubmit(this, event)">
    <input type="hidden" name="v" value="videos">
    <input type="hidden" name="embed" value="1">
    
    <!-- Busca -->
    <div class="search-input">
        <i class="fas fa-search"></i>
        <input type="text" id="videoSearch" name="search" placeholder="Pesquisar..." value="{{ request('search') }}" onkeyup="filterVideos()">
    </div>

    <!-- Resolução -->
    <div class="filter-group res-group">
        <label class="small fw-bold text-muted text-nowrap d-none d-lg-inline-block">Resolução:</label>
        <select name="resolution" class="form-select form-select-sm" onchange="handleFilterSubmit(this.form)">
            <option value="" class="d-lg-none">Resolução</option>
            @foreach($availableResolutions as $res)
                <option value="{{ $res }}" {{ $resolution == $res ? 'selected' : '' }}>{{ $res }}</option>
            @endforeach
        </select>
    </div>

    <!-- Período -->
    <div class="filter-group date-group">
        <label class="small fw-bold text-muted text-nowrap d-none d-lg-inline-block">Período:</label>
        <input type="date" name="start_date" class="form-control form-control-sm" value="{{ $startDate }}" onchange="handleFilterSubmit(this.form)" title="Data Inicial">
        <span class="small text-muted d-none d-lg-inline-block">até</span>
        <span class="small text-muted d-lg-none">-</span>
        <input type="date" name="end_date" class="form-control form-control-sm" value="{{ $endDate }}" onchange="handleFilterSubmit(this.form)" title="Data Final">
    </div>
</form>

@if($videos->count() > 0)
    <div class="video-grid" id="videoGrid">
        @foreach($videos as $video)
            <div class="video-card" data-title="{{ strtolower($video->music_name) }}">
                @if($video->trashed())
                    <div class="badge-expired">Expirado</div>
                @endif
                
                <div class="video-thumb" onclick="previewVideo('{{ $video->id }}', '{{ $video->video_id }}', '{{ $video->music_name }}', '{{ $video->resolution }}')">
                    @php
                        $thumb = $video->thumbnail;
                        if (!$thumb && $video->video_id) {
                            $thumb = "https://hitmaker-gen.s3.amazonaws.com/generated/{$video->video_id}_thumb.jpg";
                        }
                    @endphp
                    @if($thumb)
                        <img src="{{ $thumb }}" alt="{{ $video->music_name }}" onerror="this.onerror=null; this.src='https://placehold.co/600x400/1e293b/64748b?text=Preview+Indispon%C3%ADvel';">
                    @else
                        <div style="width:100%; height:100%; background:#1e293b; display:flex; align-items:center; justify-content:center; color:#64748b;">
                            <i class="fas fa-compact-disc fa-4x fa-spin" style="opacity:0.1"></i>
                        </div>
                    @endif
                    <div class="play-overlay">
                        <div class="play-btn"><i class="fas fa-play"></i></div>
                    </div>
                </div>

                <div class="video-info">
                    <div class="video-title">{{ $video->music_name ?: 'Vídeo Sem Nome' }}</div>
                    <div class="video-meta">
                        <span><i class="far fa-calendar-alt"></i> {{ $video->created_at->format('d/m/Y') }}</span>
                        @if($video->resolution)
                            <span class="badge-resolution">{{ $video->resolution }}</span>
                        @endif
                    </div>
                </div>

                <div class="card-actions">
                    @if(!$video->trashed() && $video->video_id)
                        <a href="{{ route('hitmaker.api.video.download', $video->video_id) }}" class="btn-action btn-download" target="_blank">
                            <i class="fas fa-download"></i> Baixar
                        </a>
                    @else
                        <button class="btn-action btn-download opacity-50" disabled>
                            <i class="fas fa-clock"></i> Expirado
                        </button>
                    @endif
                </div>
            </div>
        @endforeach
    </div>

    <div class="mt-5 d-flex justify-content-center ajax-pagination">
        {{ $videos->links() }}
    </div>
@else
    <div class="empty-state">
        <i class="fas fa-film"></i>
        <h2>Nenhum vídeo encontrado</h2>
        <p class="text-muted mb-4">Ajuste os filtros ou o período de busca para encontrar suas produções.</p>
        <a href="{{ route('hitmaker') }}" target="_blank" class="btn-nav-primary">
            Começar agora
        </a>
    </div>
@endif

<!-- VIDEO MODAL -->
<div id="videoPreviewModal" class="modal fade" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered modal-xl" style="max-width: 95vw !important;">
        <div class="modal-content" style="background: #000; border: 1px solid #333; border-radius: 20px; overflow: hidden;">
            <div class="modal-header border-0 p-3" style="background: rgba(0,0,0,0.5); position: absolute; width: 100%; top: 0; z-index: 10;">
                <h5 class="modal-title text-white fw-bold small" id="videoModalTitle">Visualização</h5>
                <button type="button" class="hm-close-btn" data-bs-dismiss="modal" aria-label="Close" style="top: 15px; right: 15px; width: 32px; height: 32px; font-size: 20px;">&times;</button>
            </div>
            <div class="modal-body p-0" style="position: relative; min-height: 200px;">
                <div id="videoLoader" class="premium-loader-container">
                    <div class="loader-ring"></div>
                    <div class="loader-text">Preparando Estúdio</div>
                </div>
                <div class="video-container-wrapper" style="position: relative; border-radius: 12px; overflow: hidden; background: #000; margin: 0 auto; width: 100%; max-width: 1400px;">
                    <video id="previewPlayer" controls autoplay playsinline muted class="w-100" style="width: 100%; height: auto; max-height: 90vh; display: block; object-fit: contain;">
                        <source src="" type="video/mp4">
                    </video>
                </div>
            </div>
        </div>
    </div>
</div>

</div> {{-- End .videos-wrapper --}}

<script>
    (function() {
        window.filterVideos = function() {
            var input = document.getElementById('videoSearch').value.toLowerCase();
            var cards = document.querySelectorAll('.video-card');
            cards.forEach(card => {
                var title = card.getAttribute('data-title');
                if (title.includes(input)) card.style.display = 'flex';
                else card.style.display = 'none';
            });
        }

        window.previewVideo = function(id, videoId, title, resolution) {
            if (!videoId) { Swal.fire('Erro', 'ID do vídeo não disponível.', 'error'); return; }
            var modalEl = document.getElementById('videoPreviewModal');
            if (!modalEl) return;
            
            var dialogEl = modalEl.querySelector('.modal-dialog');
            var wrapper = modalEl.querySelector('.video-container-wrapper');
            var modal = new bootstrap.Modal(modalEl);
            var player = document.getElementById('previewPlayer');
            var titleEl = document.getElementById('videoModalTitle');
            var loader = document.getElementById('videoLoader');
            
            if (titleEl) titleEl.textContent = title || 'Visualização do Vídeo';
            if (loader) loader.style.display = 'flex';
            
            if (resolution) {
                var resParts = resolution.toLowerCase().replace('×', 'x').split('x');
                if (resParts.length === 2) {
                    var w = parseInt(resParts[0]), h = parseInt(resParts[1]);
                    if (wrapper) wrapper.style.aspectRatio = `${w} / ${h}`;
                    if (dialogEl) dialogEl.style.maxWidth = `min(95vw, ${w}px)`;
                }
            } else if (wrapper && dialogEl) {
                wrapper.style.aspectRatio = '16 / 9';
                dialogEl.style.maxWidth = '1140px';
            }
            
            var videoUrl = `{{ route('hitmaker.api.video.download', ['videoId' => '__ID__']) }}`.replace('__ID__', videoId);
            if (player) {
                player.pause();
                player.src = videoUrl;
                player.load();
                player.oncanplay = () => { if (loader) loader.style.display = 'none'; player.play().catch(e => {}); };
                player.onerror = () => {
                    if (loader) loader.style.display = 'none';
                    Swal.fire({ icon: 'error', title: 'Falha no carregamento', text: 'Não foi possível carregar o arquivo de vídeo.' });
                };
            }
            modal.show();
            modalEl.addEventListener('hidden.bs.modal', function () {
                if (player) { player.pause(); player.src = ""; player.load(); }
                if (wrapper) wrapper.style.aspectRatio = '';
            }, { once: true });
        }

        window.handleFilterSubmit = function(form, event) {
            if (event) event.preventDefault();
            var url = new URL(form.action);
            var formData = new FormData(form);
            formData.forEach((value, key) => url.searchParams.set(key, value));
            if (typeof window.navigate === 'function') {
                window.navigate(url.toString(), 'videos');
            } else {
                form.submit();
            }
            return false;
        }
    })();
</script>
