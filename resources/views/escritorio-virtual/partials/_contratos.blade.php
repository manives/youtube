    <style>
    :root {
        --primary:    #4352AF;
        --primary-dk: #364395;
        --accent:     #72a654;
        --success:    #5CBA7D;
        --danger:     #F04A4D;
        --gray-light: #f0f2f5;
        --card-bg:    #ffffff;
        --shadow:     0 8px 28px rgba(67,82,175,.12);
    }
    .toolbar { background: white; border-radius: 16px; padding: 1rem 1.25rem; box-shadow: var(--shadow); display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .75rem; margin-bottom: 1.5rem; }
    .view-toggle { display: flex; gap: .4rem; }
    .view-btn { width: 38px; height: 38px; border: 2px solid #e0e0e0; background: white; border-radius: 10px; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all .2s; color: #999; font-size: 1rem; }
    .view-btn.active { border-color: var(--primary); background: var(--primary); color: white; }
    .contratos-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 1.25rem; }
    .contrato-card { background: var(--card-bg); border-radius: 18px; box-shadow: var(--shadow); overflow: hidden; display: flex; flex-direction: column; transition: transform .25s; border: 1.5px solid rgba(67,82,175,.06); }
    .card-accent { height: 5px; background: linear-gradient(90deg, var(--primary) 0%, var(--accent) 100%); }
    .btn-ver { background: linear-gradient(135deg, var(--primary) 0%, var(--primary-dk) 100%); color: white; border-radius: 50px; padding: .5rem .9rem; font-size: .8rem; font-weight: 700; text-decoration: none; display: flex; align-items: center; justify-content: center; gap: .4rem; }
</style>

@php $currentFilter = request('filter', 'todos'); @endphp
    @if($contratos->total() > 0 || $currentFilter !== 'todos')
        <div class="lf-filter-tabs shadow-sm border">
            <a href="{{ request()->fullUrlWithQuery(['filter' => 'todos']) }}" class="lf-filter-tab {{ $currentFilter == 'todos' ? 'active' : '' }}">
                <i class="fas fa-list-ul me-2"></i>Todos
            </a>
            <a href="{{ request()->fullUrlWithQuery(['filter' => 'compositor']) }}" class="lf-filter-tab {{ $currentFilter == 'compositor' ? 'active' : '' }}">
                <i class="fas fa-pen-nib me-2"></i>Como compositor
            </a>
            <a href="{{ request()->fullUrlWithQuery(['filter' => 'artista']) }}" class="lf-filter-tab {{ $currentFilter == 'artista' ? 'active' : '' }}">
                <i class="fas fa-microphone-alt me-2"></i>Como artista
            </a>
            <a href="{{ request()->fullUrlWithQuery(['filter' => 'responsavel']) }}" class="lf-filter-tab {{ $currentFilter == 'responsavel' ? 'active' : '' }}">
                <i class="fas fa-user-shield me-2"></i>Como responsável
            </a>
        </div>
    @endif

    {{-- ─── TOOLBAR ─── --}}
    @if($contratos->total() > 0)
        <div class="toolbar">
            <div class="d-flex align-items-center gap-2">
                <span class="fw-600" style="font-size:.9rem; color:#555;">
                    <i class="fas fa-folder-open me-1" style="color:var(--primary)"></i>
                    Seus contratos
                </span>
                <span class="count-badge">{{ $contratos->total() }} {{ $contratos->total() === 1 ? 'contrato' : 'contratos' }}</span>
            </div>
            <div class="view-toggle">
                <button class="view-btn active" id="btn-grid" onclick="setView('grid')" title="Visualização em grade">
                    <i class="fas fa-th"></i>
                </button>
                <button class="view-btn" id="btn-list" onclick="setView('list')" title="Visualização em lista">
                    <i class="fas fa-list"></i>
                </button>
            </div>
        </div>

        {{-- Mensagem de Segurança (LGPD) --}}
        <div class="alert alert-info lgpd-alert border-0 shadow-sm rounded-4 mb-4" style="background: rgba(67, 82, 175, 0.05); border-left: 5px solid var(--primary) !important;">
            <div class="d-flex align-items-center">
                <div class="me-3 fs-3 text-primary">
                    <i class="fas fa-shield-alt"></i>
                </div>
                <div>
                    <h6 class="mb-1 fw-bold text-dark">Proteção de Dados (LGPD)</h6>
                    <p class="mb-1 text-muted mobile-visible" style="font-size: 0.85rem;">Seus contratos estão protegidos por acesso seguro e criptografia.</p>
                    <p class="mb-1 text-muted" style="font-size: 0.85rem;">Para garantir a privacidade das informações, compartilhe sempre com o artista apenas o link de acesso ao contrato.</p>
                    <p class="mb-0 mt-2 small text-muted opacity-75">
                        Esta medida assegura a proteção e a confidencialidade das partes, em conformidade com a LGPD.
                    </p>
                </div>
            </div>
        </div>

        {{-- ─── GRID / LIST ─── --}}
        <div id="contratos-container" class="contratos-grid">
            @foreach($contratos as $contrato)
                @php $isExpired = $contrato->trashed(); @endphp
                <div class="contrato-card" style="animation-delay: {{ $loop->index * 0.05 }}s; {{ $isExpired ? 'opacity: 0.8; filter: grayscale(0.5);' : '' }}">
                    <div class="card-accent" style="{{ $isExpired ? 'background: #94a3b8' : '' }}"></div>
                    <div class="card-content">
                        <div class="card-header-flex">
                            <div class="card-icon">
                                @if($contrato->is_demo)
                                    <i class="fas fa-file-alt"></i>
                                @elseif($contrato->value_signature > 0)
                                    <i class="fas fa-file-signature"></i>
                                @else
                                    <i class="fas fa-file-contract"></i>
                                @endif
                            </div>

                            <div class="card-title">
                                {{ $contrato->titulo ?: ($contrato->cedente_nome . ' × ' . $contrato->artista_nome) }}
                                @if($isExpired)
                                    <span class="badge bg-danger ms-2" style="font-size: 10px; vertical-align: middle;">EXPIRADO</span>
                                @endif
                            </div>
                        </div>

                        <div class="mb-2">
                            @if(isset($contrato->user_roles))
                                @php
                                    $roleMap = [
                                        'Compositor' => ['class' => 'badge-role-compositor', 'icon' => 'fa-pen-nib'],
                                        'Artista' => ['class' => 'badge-role-artista', 'icon' => 'fa-microphone-alt'],
                                        'Responsável' => ['class' => 'badge-role-responsavel', 'icon' => 'fa-user-shield'],
                                    ];
                                @endphp
                                @foreach($contrato->user_roles as $role)
                                    @if(isset($roleMap[$role]))
                                        <span class="badge-role {{ $roleMap[$role]['class'] }}">
                                            <i class="fas {{ $roleMap[$role]['icon'] }} me-1" style="font-size:0.9em;"></i>
                                            {{ $role }}
                                        </span>
                                    @endif
                                @endforeach
                            @endif
                        </div>

                        <div class="artista text-truncate">
                            <i class="fas fa-music me-1" style="color:var(--accent)"></i>
                            @if($contrato->artista_nome)
                                {{ $contrato->artista_nome }}
                                @if($contrato->cedente_nome) · {{ $contrato->cedente_nome }} @endif
                            @else
                                Compositor Desconhecido
                            @endif
                        </div>

                        <div>
                            @if($contrato->is_demo)
                                <span class="badge-tipo badge-demo">Demo</span>
                            @endif
                            @if($contrato->value_signature > 0)
                                <span class="badge-tipo badge-assinatura"><i class="fas fa-pen-nib me-1"></i>Assinado</span>
                            @endif
                            @if($contrato->tipo_liberacao)
                                <span class="badge-tipo" style="background:rgba(114,166,84,.12); color:var(--accent)">
                                    {{ Str::limit($contrato->tipo_liberacao, 18) }}
                                </span>
                            @endif
                        </div>

                        <div class="meta-row">
                            <i class="far fa-calendar-alt"></i>
                            {{ $contrato->created_at->format('d/m/Y') }}
                            @if($contrato->vigencia)
                                <span class="ms-2"><i class="fas fa-clock me-1"></i>{{ $contrato->vigencia }} meses</span>
                            @endif
                            @if($contrato->percentual)
                                <span class="ms-2"><i class="fas fa-percent me-1"></i>{{ number_format($contrato->percentual, 0) }}%</span>
                            @endif
                        </div>
                    </div>

                    <div class="card-footer-section">
                        @if($isExpired)
                            <button onclick="restoreContract({{ $contrato->id }})" class="btn-ver" style="cursor:pointer; border:none; background: #BA560D;">
                                <i class="fas fa-undo"></i> Restaurar (1 crédito)
                            </button>
                        @elseif($contrato->arquivo)
                            <button onclick="abrirModalVisualizacao({
                                url: '{{ route('contrato.view', $contrato->arquivo) }}',
                                titulo: '{{ addslashes($contrato->titulo ?: 'Contrato de Licenciamento') }}',
                                data: '{{ $contrato->created_at->format('d/m/Y') }}',
                                cedenteNome: '{{ addslashes($contrato->cedente_nome ?: '') }}',
                                cedenteArtistico: '{{ addslashes($contrato->artista_nome ?: 'Compositor') }}'
                            })" class="btn-ver" style="cursor:pointer; border:none;">
                                <i class="fas fa-eye"></i> Visualizar
                            </button>
                            <a href="{{ route('contrato.view', $contrato->arquivo) }}" onclick="iniciarDownloadComLoad(this, event, this.href)" class="btn-dl" title="Download PDF">
                                <i class="fas fa-download"></i>
                            </a>
                            @if($contrato->acesso_token)
                                <button class="btn-copy" onclick="copyPublicLink('{{ $contrato->acesso_token }}', this)" title="Copiar link público">
                                    <i class="fas fa-link"></i>
                                </button>
                            @endif
                        @else
                            <span class="btn-ver" style="background: #ccc; cursor:default; flex:1">
                                <i class="fas fa-hourglass-half"></i> Arquivo Pendente
                            </span>
                        @endif
                    </div>
                </div>
            @endforeach
        </div>

        {{-- ─── PAGINAÇÃO ─── --}}
        <div class="pagination-wrapper d-flex justify-content-center">
            {{ $contratos->links('pagination::bootstrap-5') }}
        </div>

    @else
        {{-- ─── ESTADO VAZIO ─── --}}
        <div class="empty-state">
            <div class="empty-icon">
                <i class="fas fa-folder-open"></i>
            </div>
            <h3>Nenhum contrato encontrado</h3>
            <p>Você ainda não gerou nenhum contrato de licenciamento de fonograma.<br>Que tal criar o seu primeiro agora mesmo?</p>
            
            <div id="empty-state-actions">
                <a href="{{ route('liberafacil.tool') }}" onclick="handleInitiateContract()" class="btn-novo" id="btn-criar-primeiro">
                    <i class="fas fa-plus me-2"></i>Criar Primeiro Contrato
                </a>
                
                <button onclick="window.location.reload()" class="btn-novo d-none" id="btn-recarregar-contratos" style="background: #2563eb;">
                    <i class="fas fa-sync-alt me-2"></i>Recarregar Contratos
                </button>
            </div>
        </div>
    @endif

    {{-- ─── MODAL DE VISUALIZAÇÃO DE CONTRATO ─── --}}
    <div class="modal fade" id="visualizarContratoModal" tabindex="-1" aria-hidden="true">
        <div class="modal-dialog modal-xl modal-dialog-centered">
            <div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden bg-light">
                <div class="modal-header border-0 pb-0 position-relative z-1 px-4 pt-4">
                    <button type="button" class="btn-close shadow-none" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body px-4 px-md-5 pb-5 pt-2">
                    <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-end mb-4 gap-3">
                        <div>
                            <div class="badge-documento-oficial mb-3 d-inline-flex align-items-center">
                                <div class="badge-icon-box"><i class="fas fa-file-invoice"></i></div>
                                <span class="badge-text">DOCUMENTO OFICIAL</span>
                            </div>
                            <h1 class="h3 fw-800 mb-1 text-dark family-montserrat">Contrato de Licenciamento</h1>
                            <div class="d-flex flex-column gap-1">
                                <p class="text-secondary mb-0">
                                    <span class="fw-bold text-dark" id="modal-musica-titulo">Título da Música</span> 
                                    <span class="mx-2 opacity-50">&bull;</span> Gerado em <span id="modal-data-geracao">00/00/0000</span>
                                </p>
                                <p class="text-muted small mb-0">
                                    <i class="fas fa-user-pen me-1 opacity-75"></i> Cedente: 
                                    <span class="fw-600" id="modal-cedente-artistico">Nome Artístico</span>
                                    <span class="opacity-75"> — (<span id="modal-cedente-nome">Nome Completo</span>)</span>
                                </p>
                            </div>
                        </div>
                        <div class="d-flex gap-2">
                            <a href="#" id="modal-btn-download" onclick="iniciarDownloadComLoad(this, event, this.href)" class="btn btn-primary d-inline-flex align-items-center rounded-pill px-4 py-2 shadow-sm fw-bold">
                                <i class="fas fa-download me-2"></i>Download PDF
                            </a>
                        </div>
                    </div>
                    <div class="card border-0 shadow-sm rounded-4 overflow-hidden mb-2">
                        <div class="ratio ratio-16x9 d-none d-md-block" style="min-height: 70vh;">
                            <iframe id="modal-pdf-iframe" src="" frameborder="0"></iframe>
                        </div>
                        <div class="d-md-none p-4 text-center bg-white">
                            <div class="py-5">
                                <i class="fas fa-file-pdf text-danger display-1 mb-4"></i>
                                <h4 class="fw-bold mb-3">Visualizar Documento</h4>
                                <a href="#" id="modal-btn-mobile-pdf" target="_blank" class="btn btn-outline-danger btn-lg rounded-pill px-5 w-100 mb-3">
                                    <i class="fas fa-external-link-alt me-2"></i>Abrir PDF
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
<style>
    <style>
        :root {
            --primary:    #4352AF;
            --primary-dk: #364395;
            --accent:     #72a654;
            --success:    #5CBA7D;
            --danger:     #F04A4D;
            --gray-light: #f0f2f5;
            --card-bg:    #ffffff;
            --shadow:     0 8px 28px rgba(67,82,175,.12);
        }


        /* ─── TOOLBAR ─── */
        .toolbar {
            background: white;
            border-radius: 16px;
            padding: 1rem 1.25rem;
            box-shadow: var(--shadow);
            display: flex;
            align-items: center;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: .75rem;
            margin-bottom: 1.5rem;
        }
        .toolbar .count-badge {
            background: linear-gradient(135deg, var(--primary) 0%, var(--primary-dk) 100%);
            color: white;
            padding: .3rem .85rem;
            border-radius: 50px;
            font-size: .8rem;
            font-weight: 700;
        }
        .view-toggle { display: flex; gap: .4rem; }
        .view-btn {
            width: 38px; height: 38px;
            border: 2px solid #e0e0e0;
            background: white;
            border-radius: 10px;
            display: flex; align-items: center; justify-content: center;
            cursor: pointer;
            transition: all .2s;
            color: #999;
            font-size: 1rem;
        }
        .view-btn.active, .view-btn:hover {
            border-color: var(--primary);
            background: var(--primary);
            color: white;
        }

        /* ─── GRID VIEW ─── */
        .contratos-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
            gap: 1.25rem;
        }

        /* ─── LIST VIEW ─── */
        .contratos-list { display: flex; flex-direction: column; gap: .85rem; }
        .contratos-list .contrato-card { flex-direction: row; align-items: center; gap: 1.25rem; }
        .contratos-list .contrato-card .card-icon { flex-shrink: 0; width: 56px; height: 56px; font-size: 1.6rem; }
        .contratos-list .contrato-card .card-body { flex: 1; padding: 1rem 0; }
        .contratos-list .contrato-card .card-body .artista { font-size: 1rem; }
        .contratos-list .contrato-card .card-footer-section {
            display: flex; flex-direction: column; align-items: flex-end; gap: .5rem; flex-shrink: 0;
            padding: 1rem 1.25rem 1rem 0;
            border-top: none;
        }

        /* ─── CARD ─── */
        .contrato-card {
            background: var(--card-bg);
            border-radius: 18px;
            box-shadow: var(--shadow);
            overflow: hidden;
            display: flex;
            flex-direction: column;
            transition: transform .25s, box-shadow .25s;
            animation: fadeUp .4s ease both;
            border: 1.5px solid rgba(67,82,175,.06);
        }
        .contrato-card:hover { transform: translateY(-4px); box-shadow: 0 16px 40px rgba(67,82,175,.18); }

        @keyframes fadeUp {
            from { opacity: 0; transform: translateY(16px); }
            to   { opacity: 1; transform: translateY(0); }
        }

        .card-accent {
            height: 5px;
            background: linear-gradient(90deg, var(--primary) 0%, var(--accent) 100%);
        }
        .card-content { padding: 1.25rem 1.25rem .75rem; flex: 1; }
        .card-header-flex {
            display: flex;
            align-items: center;
            gap: 15px;
            margin-bottom: 1.25rem;
        }
        .card-icon {
            width: 52px; height: 52px;
            background: linear-gradient(135deg, rgba(67,82,175,.12) 0%, rgba(114,166,84,.12) 100%);
            border-radius: 14px;
            display: flex; align-items: center; justify-content: center;
            font-size: 1.4rem;
            color: var(--primary);
            flex-shrink: 0;
        }
        .card-title {
            font-size: 1.05rem;
            font-weight: 800;
            color: #1a1f4b;
            margin-bottom: 0;
            line-height: 1.25;
            font-family: 'Outfit', sans-serif !important;
        }
        .artista {
            font-size: .82rem;
            color: #7b84b3;
            font-weight: 500;
            margin-bottom: .75rem;
        }

        /* ─── BADGES ─── */
        .badge-tipo {
            display: inline-block;
            padding: .28rem .65rem;
            border-radius: 50px;
            font-size: .7rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: .3px;
            background: rgba(67,82,175,.1);
            color: var(--primary);
            margin-right: .35rem;
        }
        .badge-assinatura {
            background: rgba(92,186,125,.15);
            color: var(--success);
        }
        .badge-demo { background: rgba(240,74,77,.1); color: var(--danger); }

        /* ─── META INFO ─── */
        .meta-row {
            display: flex; align-items: center; gap: .4rem;
            font-size: .78rem; color: #9a9fb5; margin-top: .6rem;
        }
        .meta-row i { width: 14px; text-align: center; }

        /* ─── CARD FOOTER ─── */
        .card-footer-section {
            padding: .85rem 1.25rem;
            border-top: 1px solid #f3f4f9;
            display: flex; gap: .5rem; align-items: center;
        }
        .btn-ver {
            flex: 1;
            background: linear-gradient(135deg, var(--primary) 0%, var(--primary-dk) 100%);
            color: white;
            border: none;
            border-radius: 50px;
            padding: .5rem .9rem;
            font-size: .8rem;
            font-weight: 700;
            text-decoration: none;
            text-align: center;
            transition: all .2s;
            display: flex; align-items: center; justify-content: center; gap: .4rem;
        }
        .btn-ver:hover { opacity: .88; color: white; transform: scale(1.03); }
        .btn-ver:active { transform: scale(0.96) !important; transition: transform 0.1s ease !important; }
        .btn-dl {
            width: 36px; height: 36px;
            background: linear-gradient(135deg, var(--accent) 0%, #5d8d44 100%);
            color: white;
            border: none;
            border-radius: 50px;
            display: flex; align-items: center; justify-content: center;
            font-size: .85rem;
            text-decoration: none;
            transition: all .2s;
            flex-shrink: 0;
        }
        .btn-dl:hover { opacity: .85; color: white; transform: scale(1.08); }
        .btn-dl:active { transform: scale(0.96) !important; transition: transform 0.1s ease !important; }
        .btn-copy {
            width: 36px; height: 36px;
            background: linear-gradient(135deg, #6c757d 0%, #495057 100%);
            color: white; border: none; border-radius: 50px;
            display: flex; align-items: center; justify-content: center;
            font-size: .85rem; text-decoration: none; transition: all .2s; flex-shrink: 0;
            cursor: pointer;
        }
        .btn-copy:hover { opacity: .85; color: white; transform: scale(1.08); }
        .btn-copy:active { transform: scale(0.96) !important; transition: transform 0.1s ease !important; }
        .btn-copy.success { background: linear-gradient(135deg, #28a745 0%, #218838 100%); }

        /* ─── EMPTY STATE ─── */
        .empty-state {
            text-align: center;
            padding: 4rem 2rem;
            background: white;
            border-radius: 24px;
            box-shadow: var(--shadow);
        }
        .empty-icon {
            width: 90px; height: 90px;
            background: linear-gradient(135deg, rgba(67,82,175,.1) 0%, rgba(114,166,84,.1) 100%);
            border-radius: 50%;
            display: flex; align-items: center; justify-content: center;
            margin: 0 auto 1.5rem;
            font-size: 2.2rem;
            color: var(--primary);
        }
        .empty-state h3 { font-weight: 700; color: #1a1f4b; margin-bottom: .5rem; }
        .empty-state p { color: #8890b5; font-size: .9rem; margin-bottom: 1.5rem; }
        .btn-novo {
            background: linear-gradient(135deg, var(--primary) 0%, var(--primary-dk) 100%);
            color: white; border: none; border-radius: 50px;
            padding: .75rem 2rem; font-weight: 700; font-size: .95rem;
            text-decoration: none; display: inline-block; transition: all .2s;
        }
        .btn-novo:hover { color: white; opacity: .88; transform: translateY(-2px); box-shadow: 0 4px 12px rgba(41, 80, 136, 0.2); }
        .btn-novo:active { transform: scale(0.96) !important; transition: transform 0.1s ease !important; }

        /* ─── PAGINATION ─── */
        .pagination-wrapper { margin-top: 2rem; }
        .pagination .page-link {
            border-radius: 10px !important;
            border: 2px solid #e0e0e0;
            color: var(--primary);
            font-weight: 600;
            margin: 0 3px;
            transition: all .2s;
        }
        .pagination .page-item.active .page-link {
            background: linear-gradient(135deg, var(--primary) 0%, var(--primary-dk) 100%);
            border-color: transparent;
            color: white;
        }
        .pagination .page-link:hover { background: var(--primary); color: white; border-color: var(--primary); }

        /* ROLE BADGES */
        .badge-role {
            display: inline-flex;
            align-items: center;
            padding: 4px 12px;
            border-radius: 50px;
            font-size: 10px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-right: 8px;
            margin-bottom: 8px;
            border: 1px solid transparent;
            font-family: 'Outfit', sans-serif;
        }
        .badge-role-compositor { background: #e0f2fe; color: #0369a1; border-color: #bae6fd; }
        .badge-role-artista { background: #fdf2f8; color: #be185d; border-color: #fbcfe8; }
        .badge-role-responsavel { background: #f0fdf4; color: #15803d; border-color: #dcfce7; }

        /* TABS */
        .lf-filter-tabs {
            display: flex;
            gap: 8px;
            margin-bottom: 24px;
            padding: 6px;
            background: #f8fafc;
            border-radius: 16px;
            width: fit-content;
        }
        .lf-filter-tab {
            padding: 8px 18px;
            font-size: 13px;
            font-weight: 600;
            color: #64748b;
            text-decoration: none !important;
            border-radius: 12px;
            transition: all 0.2s;
            font-family: 'Outfit', sans-serif;
        }
        .lf-filter-tab:hover { background: #f1f5f9; color: #475569; }
        .lf-filter-tab.active {
            background: #fff;
            color: #3b82f6;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1);
        }

        /* ─── BADGE DOCUMENTO OFICIAL NO MODAL ─── */
        .badge-documento-oficial {
            background: #0D6EFD;
            color: white;
            border-radius: 6px;
            font-family: 'Montserrat', sans-serif;
            font-weight: 700;
            font-size: 0.7rem;
            letter-spacing: 0.5px;
            padding: 0;
            overflow: hidden;
            box-shadow: 0 4px 10px rgba(13, 110, 253, 0.2);
        }
        .badge-icon-box {
            background: rgba(255, 255, 255, 0.1);
            padding: 0.4rem 0.6rem;
            border-right: 1px solid rgba(255, 255, 255, 0.1);
        }
        .badge-text {
            padding: 0.4rem 0.8rem;
        }
        .family-montserrat { font-family: 'Montserrat', sans-serif; }
        .fw-800 { font-weight: 800; }
        .fw-600 { font-weight: 600; }

        /* Ajuste de Z-Index para o modal ficar acima da Navbar */
        #visualizarContratoModal { z-index: 10055; }
        .modal-backdrop { z-index: 10050 !important; }

        /* ─── MOBILE REDESIGN ─── */
        @media (max-width: 768px) {
            .contratos-grid { grid-template-columns: 1fr 1fr; gap: 12px; }
            .lgpd-alert { padding: 12px !important; margin-bottom: 1rem !important; }
            .lgpd-alert i { font-size: 1.5rem; }
            .lgpd-alert p { display: none; }
            .lgpd-alert p.mobile-visible { display: block !important; font-size: 0.75rem !important; margin-bottom: 0 !important; }
            .lgpd-alert h6 { font-size: 0.85rem; margin-bottom: 2px !important; }
            .contrato-card { border-radius: 14px; border-width: 1px; }
            .card-content { padding: 12px 10px 8px; }
            .card-header-flex { gap: 8px; margin-bottom: 10px; }
            .card-icon { width: 36px; height: 36px; font-size: 1rem; border-radius: 8px; }
            .card-title { font-size: 0.8rem; -webkit-line-clamp: 2; height: 2.4em; }
            .artista { font-size: 0.7rem; -webkit-line-clamp: 1; margin-bottom: 6px; }
            .badge-role { padding: 2px 6px; font-size: 7.5px; margin-right: 3px; margin-bottom: 3px; }
            .badge-tipo { padding: 2px 5px; font-size: 0.6rem; margin-right: 2px; }
            .card-footer-section { padding: 8px; gap: 4px; flex-wrap: wrap; }
            .btn-ver { padding: 6px 4px; font-size: 0.7rem; gap: 2px; order: 1; width: 100%; border-radius: 8px; }
            .btn-dl, .btn-copy { width: 30px; height: 30px; font-size: 0.75rem; order: 2; border-radius: 8px; flex: 1; }
        }
    </style>
    <script>
        (function() {
            var VIEW_KEY = 'lf_contratos_view';
            var CONTRACT_INITIATED_KEY = 'lf_contract_creation_initiated';

            window.setView = function(mode) {
                var container = document.getElementById('contratos-container');
                var btnGrid   = document.getElementById('btn-grid');
                var btnList   = document.getElementById('btn-list');
                if (!container) return;
                if (mode === 'list') {
                    container.className = 'contratos-list';
                    if (btnList) btnList.classList.add('active');
                    if (btnGrid) btnGrid.classList.remove('active');
                } else {
                    container.className = 'contratos-grid';
                    if (btnGrid) btnGrid.classList.add('active');
                    if (btnList) btnList.classList.remove('active');
                }
                localStorage.setItem(VIEW_KEY, mode);
            }

            window.handleInitiateContract = function() {
                sessionStorage.setItem(CONTRACT_INITIATED_KEY, 'true');
            }

            var visualizarModal;
            
            // Initialization Logic
            const initLayout = () => {
                var savedView = localStorage.getItem(VIEW_KEY) || 'grid';
                window.setView(savedView);

                var modalEl = document.getElementById('visualizarContratoModal');
                if (modalEl) {
                    visualizarModal = new bootstrap.Modal(modalEl);
                    modalEl.addEventListener('hidden.bs.modal', function () {
                        var iframe = document.getElementById('modal-pdf-iframe');
                        if (iframe) iframe.src = '';
                    });
                }

                if (sessionStorage.getItem(CONTRACT_INITIATED_KEY) === 'true') {
                    var btnCriar = document.getElementById('btn-criar-primeiro');
                    var btnRecarregar = document.getElementById('btn-recarregar-contratos');
                    if (btnCriar) btnCriar.classList.add('d-none');
                    if (btnRecarregar) btnRecarregar.classList.remove('d-none');
                }
            };

            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', initLayout);
            } else {
                initLayout();
            }

            window.abrirModalVisualizacao = function(dados) {
                document.getElementById('modal-musica-titulo').textContent = dados.titulo;
                document.getElementById('modal-data-geracao').textContent = dados.data;
                document.getElementById('modal-cedente-artistico').textContent = dados.cedenteArtistico || 'Compositor';
                var cedenteNomeEl = document.getElementById('modal-cedente-nome');
                if (dados.cedenteNome) {
                    cedenteNomeEl.textContent = dados.cedenteNome;
                    cedenteNomeEl.parentElement.style.display = 'inline';
                } else {
                    cedenteNomeEl.parentElement.style.display = 'none';
                }
                document.getElementById('modal-pdf-iframe').src = dados.url;
                document.getElementById('modal-btn-download').href = dados.url;
                document.getElementById('modal-btn-mobile-pdf').href = dados.url;
                if (visualizarModal) visualizarModal.show();
            }

            window.iniciarDownloadComLoad = function(btn, event, url) {
                if (event && (event.ctrlKey || event.metaKey || event.button === 1)) return;
                if (event) event.preventDefault();
                if (!url || url === '#' || url.includes('undefined')) return;
                var originalHtml = btn.innerHTML;
                btn.innerHTML = btn.classList.contains('btn-dl') ? '<i class="fas fa-spinner fa-spin"></i>' : '<i class="fas fa-spinner fa-spin me-2"></i>Preparando...';
                btn.style.pointerEvents = 'none';
                if (typeof Swal !== 'undefined') {
                    Swal.fire({
                        title: 'Preparando download...',
                        html: 'Aguarde enquanto extraímos o documento oficial para você.',
                        allowOutsideClick: false,
                        timer: 2000, 
                        didOpen: () => Swal.showLoading()
                    });
                }
                var linkDownload = document.createElement('a');
                linkDownload.style.display = 'none';
                linkDownload.href = url;
                linkDownload.download = ''; 
                document.body.appendChild(linkDownload);
                linkDownload.click();
                document.body.removeChild(linkDownload);
                setTimeout(() => {
                    btn.innerHTML = originalHtml;
                    btn.style.pointerEvents = 'auto';
                }, 2000);
            }

            window.copyPublicLink = function(token, btn) {
                var url = window.location.origin + "/contratos/c/" + token;
                var showSuccess = () => {
                    var icon = btn.querySelector('i');
                    var originalClass = icon.className;
                    icon.className = 'fas fa-check';
                    btn.classList.add('success');
                    setTimeout(() => {
                        icon.className = originalClass;
                        btn.classList.remove('success');
                    }, 2000);
                };
                if (navigator.clipboard && window.isSecureContext) {
                    navigator.clipboard.writeText(url).then(showSuccess).catch(err => console.error(err));
                } else {
                    var textArea = document.createElement("textarea");
                    textArea.value = url;
                    textArea.style.position = "fixed";
                    textArea.style.left = "-999999px";
                    document.body.appendChild(textArea);
                    textArea.select();
                    try { document.execCommand('copy'); showSuccess(); } catch (err) {}
                    document.body.removeChild(textArea);
                }
            }

            window.restoreContract = async function(id) {
                var result = await Swal.fire({
                    title: 'Restaurar Contrato?',
                    text: 'Este contrato expirou. Deseja utilizar 1 crédito para restaurar o acesso?',
                    icon: 'question',
                    showCancelButton: true,
                    confirmButtonText: 'Sim, Restaurar',
                    cancelButtonText: 'Voltar',
                    confirmButtonColor: '#BA560D'
                });
                if (result.isConfirmed) {
                    Swal.fire({ title: 'Restaurando...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
                    try {
                        var response = await fetch(`/liberafacil/contrato/${id}/restore`, {
                            method: 'POST',
                            headers: { 
                                'Accept': 'application/json',
                                'X-Requested-With': 'XMLHttpRequest',
                                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.content 
                            }
                        });
                        var data = await response.json();
                        if (data.success) {
                            await Swal.fire({ icon: 'success', title: 'Sucesso', text: data.message });
                            if (typeof window.navigate === 'function') {
                                window.navigate(window.location.href, 'contratos');
                            } else {
                                window.location.reload();
                            }
                        } else {
                            Swal.fire({ icon: 'error', title: 'Erro', text: data.error });
                        }
                    } catch (e) {
                        Swal.fire({ icon: 'error', title: 'Erro', text: 'Falha na comunicação com o servidor.' });
                    }
                }
            }
        })();
    </script>

