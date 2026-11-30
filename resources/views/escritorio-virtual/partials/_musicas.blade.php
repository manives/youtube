<style>
    :root {
        --primary-color: #6366f1;
        --primary-hover: #4f46e5;
        --bg-color: #f8fafc;
        --card-bg: #ffffff;
        --text-main: #1e293b;
        --text-muted: #64748b;
        --border-color: #e2e8f0;
        --radius-lg: 24px;
        --radius-md: 16px;
    }
    .header-section { margin-bottom: 30px; display: flex; justify-content: space-between; align-items: center; }
    .btn-nav-primary { background-color: var(--primary-color); color: white; border: none; padding: 12px 24px; border-radius: 12px; font-weight: 600; text-decoration: none; transition: all 0.2s; display: flex; align-items: center; gap: 8px; }
    .music-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 24px; }
    .music-card { background: var(--card-bg); border-radius: var(--radius-lg); border: 1px solid var(--border-color); padding: 16px; transition: all 0.3s; position: relative; }
    .music-card:hover { transform: translateY(-8px); border-color: var(--primary-color); }
    .music-cover { width: 100%; aspect-ratio: 1/1; border-radius: 12px; background: #f1f5f9; position: relative; overflow: hidden; cursor: pointer; }
</style>

<div class="header-section">
    <div class="header-title">
        <div class="d-flex align-items-center gap-3">
            <i class="fas fa-compact-disc fa-3x" style="color: var(--violet);"></i>
            <div>
                <h1>Minhas Músicas</h1>
                <p>Gerencie suas obras e registros autorais</p>
            </div>
        </div>
    </div>
    <a href="{{ route('escritorio-virtual') }}?v=musica-nova" class="btn-nav-primary" onclick="window.navigate(this.href, 'musica-nova'); return false;">
        <i class="fas fa-plus"></i> Novo Cadastro
    </a>
</div>

<!-- Filtros -->
<div class="filter-bar">
    <div class="search-container">
        <i class="fas fa-search"></i>
        <input type="text" id="musicSearch" placeholder="Buscar pelo título da obra..." onkeyup="filterTracks()">
    </div>
    
    <div style="min-width: 200px;">
        <select id="statusFilter" class="form-select border-0 bg-light" style="border-radius: 12px; height: 45px;" onchange="filterByStatus(this.value)">
            <option value="">Todos os Status</option>
            <option value="published" {{ request('status') == 'published' ? 'selected' : '' }}>Publicadas</option>
            <option value="draft" {{ request('status') == 'draft' ? 'selected' : '' }}>Rascunhos</option>
        </select>
    </div>

    <div style="min-width: 200px;">
        <select id="categoryFilter" class="form-select border-0 bg-light" style="border-radius: 12px; height: 45px;" onchange="filterByCategory(this.value)">
            <option value="">Todas as Categorias</option>
            @foreach($categories as $cat)
                <option value="{{ $cat->id }}" {{ request('category') == $cat->id ? 'selected' : '' }}>{{ $cat->name }}</option>
            @endforeach
        </select>
    </div>
</div>

@if($musicas->count() > 0)
    <div class="music-grid" id="musicGrid">
        @foreach($musicas as $music)
            <div class="music-card" data-title="{{ strtolower($music->title) }}" data-category="{{ $music->category_id }}">
                <div class="status-toggle d-flex align-items-center gap-2">
                    <div class="form-check form-switch">
                        <input class="form-check-input" type="checkbox" {{ $music->is_active ? 'checked' : '' }} 
                               onchange="toggleStatus('{{ $music->id }}', this)">
                    </div>
                </div>

                @if($music->status === 'draft')
                    <div class="position-absolute top-0 end-0 m-3 z-10">
                        <span class="bg-amber-100 text-amber-600 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-amber-200 shadow-sm">Rascunho</span>
                    </div>
                @endif

                <div class="music-cover" onclick="playMusic('{{ $music->file_url }}', '{{ $music->title }}', '{{ $music->cover_image ? asset('storage/'.$music->cover_image) : asset('images/default-music.png') }}')">
                    @if($music->cover_image)
                        <img src="{{ asset('storage/'.$music->cover_image) }}" alt="{{ $music->title }}">
                    @else
                        <i class="fas fa-music fa-3x" style="color: #cbd5e1;"></i>
                    @endif
                    <div class="play-overlay">
                        <div class="btn-play"><i class="fas fa-play"></i></div>
                    </div>
                </div>

                <div class="music-info">
                    <span class="music-category">{{ $music->category->name ?? 'Sem Categoria' }}</span>
                    <h4 class="music-title">{{ $music->title }}</h4>
                    <div class="music-meta">
                        <span><i class="far fa-clock"></i> {{ $music->duration ?: '--:--' }}</span>
                        <span><i class="far fa-calendar"></i> {{ $music->created_at->format('d/m/Y') }}</span>
                    </div>
                </div>

                <div class="music-actions">
                    <a href="{{ route('dashboard.musicas.edit', [$music->id]) }}" class="btn-action">
                        <i class="fas fa-edit"></i> Editar
                    </a>
                    <button class="btn-action btn-delete" onclick="confirmDelete('{{ $music->id }}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        @endforeach
    </div>
    
    <div class="pagination-container ajax-pagination mt-4">
        {{ $musicas->links() }}
    </div>
@else
    <div class="text-center py-5">
        <div class="mb-4">
            <i class="fas fa-music fa-4x" style="color: #e2e8f0;"></i>
        </div>
        <h3 class="fw-bold">Nenhuma música cadastrada</h3>
        <p class="text-muted">Comece cadastrando sua primeira obra agora mesmo!</p>
        <a href="{{ route('escritorio-virtual') }}?v=musica-nova" onclick="window.navigate(this.href, 'musica-nova'); return false;" class="btn btn-primary px-4 py-2 mt-2" style="border-radius: 12px;">
            Cadastrar Agora
        </a>
    </div>
@endif

<!-- Mini Player Fixo -->
<div class="audio-player-fixed" id="footerPlayer">
    <img src="" alt="" id="playerCover" style="width: 50px; height: 50px; border-radius: 12px; object-fit: cover; background: #eee;">
    <div style="flex: 1;">
        <div class="fw-bold small" id="playerTitle" style="display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden;">Título da Música</div>
        <audio id="audioElement" controls style="width: 100%; height: 30px;"></audio>
    </div>
    <button class="btn-close" onclick="closePlayer()"></button>
</div>

<script>
    function filterTracks() {
        var search = document.getElementById('musicSearch').value.toLowerCase();
        var cards = document.querySelectorAll('.music-card');
        cards.forEach(card => {
            var title = card.getAttribute('data-title');
            card.style.display = title.includes(search) ? 'flex' : 'none';
        });
    }

    function filterByCategory(catId) {
        reloadPartial({ category: catId });
    }

    function filterByStatus(status) {
        reloadPartial({ status: status });
    }

    function reloadPartial(params) {
        const url = new URL(window.location.href);
        Object.keys(params).forEach(key => {
            if (params[key]) url.searchParams.set(key, params[key]);
            else url.searchParams.delete(key);
        });
        
        // Se houver window.navigate (Inertia/Custom), usar ele
        if (typeof window.navigate === 'function') {
            window.navigate(url.toString(), 'musicas');
        } else {
            window.location.href = url.toString();
        }
    }

    function playMusic(url, title, cover) {
        var player = document.getElementById('footerPlayer');
        var audio = document.getElementById('audioElement');
        var titleEl = document.getElementById('playerTitle');
        var coverEl = document.getElementById('playerCover');
        if (!url) { Swal.fire('Erro', 'Arquivo de áudio não encontrado.', 'error'); return; }
        titleEl.innerText = title;
        coverEl.src = cover;
        audio.src = url;
        player.classList.add('active');
        audio.play();
    }

    function closePlayer() {
        var player = document.getElementById('footerPlayer');
        var audio = document.getElementById('audioElement');
        audio.pause();
        player.classList.remove('active');
    }

    function toggleStatus(id, el) {
        var isActive = el.checked;
        fetch(`{{ url('escritorio-virtual/musicas') }}/${id}/toggle-status`, {
            method: 'POST',
            headers: { 'X-CSRF-TOKEN': '{{ csrf_token() }}', 'Content-Type': 'application/json' }
        }).catch(err => {
            el.checked = !isActive;
            Swal.fire('Erro', 'Não foi possível alterar o status.', 'error');
        });
    }

    async function confirmDelete(id) {
        var result = await Swal.fire({
            title: 'Tem certeza?',
            text: "Esta ação removerá a obra permanentemente!",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, deletar!',
            cancelButtonText: 'Cancelar'
        });

        if (result.isConfirmed) {
            Swal.fire({ title: 'Deletando...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
            try {
                var response = await fetch(`{{ url('escritorio-virtual/musicas') }}/${id}`, {
                    method: 'DELETE',
                    headers: {
                        'X-CSRF-TOKEN': '{{ csrf_token() }}',
                        'Accept': 'application/json',
                        'X-Requested-With': 'XMLHttpRequest'
                    }
                });
                var data = await response.json();
                if (data.success) {
                    await Swal.fire('Deletado!', 'Sua música foi removida.', 'success');
                    if (typeof window.navigate === 'function') {
                        window.navigate(window.location.href, 'musicas');
                    } else {
                        window.location.reload();
                    }
                } else {
                    Swal.fire('Erro', data.error || 'Não foi possível deletar.', 'error');
                }
            } catch (e) {
                Swal.fire('Erro', 'Falha na comunicação com o servidor.', 'error');
            }
        }
    }
</script>
