<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/noUiSlider/15.7.1/nouislider.min.css">
<link href="https://cdn.jsdelivr.net/npm/select2@4.1.0-rc.0/dist/css/select2.min.css" rel="stylesheet" />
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
    .form-container { max-width: 800px; margin: 0 auto; background: var(--card-bg); padding: 40px; border-radius: var(--radius-lg); border: 1px solid var(--border-color); box-shadow: 0 10px 30px rgba(0,0,0,0.05); }
    .header-nav { margin-bottom: 30px; display: flex; align-items: center; gap: 15px; }
    .btn-back { width: 45px; height: 45px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: #f1f5f9; color: var(--text-main); text-decoration: none; transition: all 0.2s; }
    .btn-back:hover { background: var(--primary-color); color: white; }
    .drop-zone { border: 2px dashed var(--border-color); border-radius: var(--radius-md); padding: 40px; text-align: center; transition: all 0.2s; cursor: pointer; background: #f8fafc; }
    .drop-zone:hover, .drop-zone.active { border-color: var(--primary-color); background: rgba(99, 102, 241, 0.05); }
    .vinyl-mockup-root { position: relative; width: 100%; max-width: 500px; margin: 0 auto; aspect-ratio: 16/10; display: flex; align-items: center; justify-content: flex-start; padding: 20px; perspective: 1000px; }
    .vinyl-sleeve { position: relative; width: 65%; aspect-ratio: 1/1; box-shadow: 0 10px 30px rgba(0,0,0,0.15), inset 0 0 1px rgba(0,0,0,0.2); z-index: 2; overflow: hidden; display: flex; flex-direction: column; transition: transform 0.3s ease; }
    .vinyl-disc-wrapper { position: absolute; right: 5%; width: 60%; aspect-ratio: 1/1; z-index: 1; transform: translateX(20px); transition: transform 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275); animation: spinDisc 20s linear infinite; }
    @keyframes spinDisc { from { transform: translateX(20px) rotate(0deg); } to { transform: translateX(20px) rotate(360deg); } }
    .noUi-connect { background: #4fd1c5 !important; }
    .audio-compact-row { display: flex; background: white; border-radius: 20px; overflow: hidden; margin-bottom: 20px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); border: 1px solid #f1f5f9; transition: all 0.3s ease; }
    .row-pre { color: #6366f1; background-color: #f5f3ff; }
    .row-playback { color: #0ea5e9; background-color: #f0f9ff; }
    .row-prod { color: #10b981; background-color: #f0fdf4; }
</style>

<div class="form-container">
        <!-- Bibliotecas de Validação -->
        
        
        <div class="header-nav">
            <a href="{{ route('dashboard.musicas.index', []) }}" class="btn-back">
                <i class="fas fa-arrow-left"></i>
            </a>
            <h2 class="mb-0 fw-bold">Novo Cadastro de Obra</h2>
        </div>

        @if(session('error'))
            <div class="alert alert-danger mb-4" style="border-radius: 12px;">
                {{ session('error') }}
            </div>
        @endif

        <form action="{{ route('dashboard.musicas.store') }}" method="POST" enctype="multipart/form-data" id="musicForm" data-ajax="true">
            @csrf
            
            <!-- Sessão 1: Informações Básicas -->
            <div class="form-section {{ $errors->has('title') || $errors->has('category_id') ? 'active' : (!count($errors) ? 'active' : '') }}" id="sec-basic">
                <div class="section-header" onclick="toggleSection('sec-basic')">
                    <div class="section-title">
                        <div class="section-icon"><i class="fas fa-tag"></i></div>
                        Informações Básicas
                        <i class="fas fa-check-circle section-check-icon"></i>
                    </div>
                    <i class="fas fa-chevron-down chevron"></i>
                </div>
                <div class="section-content">
                    <div class="row g-3">
                        <div class="col-md-8">
                            <label class="form-label">Título da Música</label>
                            <input type="text" name="title" class="form-control" placeholder="Ex: O Amanhã Chegou" required value="{{ old('title') }}">
                        </div>
                        <div class="col-md-4 d-flex align-items-end">
                            <div class="form-check form-switch p-3 bg-light rounded-3 w-100" style="height: 50px; display: flex; align-items: center; border: 1px solid var(--border-color);">
                                <input class="form-check-input ms-0 me-2" type="checkbox" name="is_instrumental" id="is_instrumental" value="1" {{ old('is_instrumental') ? 'checked' : '' }} onchange="toggleLyricsVisibility()">
                                <label class="form-check-label fw-bold mb-0" for="is_instrumental">🎹 Instrumental?</label>
                            </div>
                        </div>
                        <div class="col-12">
                            <label class="form-label d-flex justify-content-between align-items-center">
                                Gêneros da Música
                                <span class="badge bg-light text-muted fw-normal">Máx {{ $maxGenres }}</span>
                            </label>
                            
                            <div id="genresContainer">
                                <!-- As linhas de gênero serão inseridas aqui via JS -->
                            </div>

                            <button type="button" class="btn-add-genre" id="btnAddGenre" onclick="addGenreRow()">
                                <i class="fas fa-plus-circle"></i> Adicionar outro gênero
                            </button>
                            
                            @if($errors->has('category_ids') || $errors->has('category_ids.*'))
                                <div class="text-danger small mt-2">
                                    Por favor, selecione gêneros válidos.
                                </div>
                            @endif
                        </div>
                        <div class="col-md-6 mt-3">
                            <label class="form-label">Quantidade de licenciamentos</label>
                            <div class="input-group">
                                <span class="input-group-text bg-light text-muted"><i class="fas fa-file-signature"></i></span>
                                <input type="number" name="external_releases_count" class="form-control" min="0" value="{{ old('external_releases_count', 0) }}" placeholder="0">
                            </div>
                            <small class="text-muted">Informe quantas vezes esta obra já foi liberada anteriormente fora da plataforma</small>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Sessão 2: Identificação e Upload -->
            <div class="form-section {{ $errors->has('pre_guia_file') || $errors->has('audio_file') ? 'active' : '' }}" id="sec-upload">
                <div class="section-header" onclick="toggleSection('sec-upload')">
                    <div class="section-title">
                        <div class="section-icon"><i class="fas fa-shield-alt"></i></div>
                        Identificação e Upload
                        <i class="fas fa-check-circle section-check-icon"></i>
                    </div>
                    <i class="fas fa-chevron-down chevron"></i>
                </div>
                <div class="section-content">
                    <div class="row g-3">
                        <div class="col-12">
                            <div class="alert alert-warning border-0 small py-3 mb-3" style="border-radius: 12px; background: #fffbeb; color: #92400e; border: 1px solid #fde68a !important;">
                                <i class="fas fa-exclamation-triangle me-2"></i>
                                <b>Aviso de Segurança:</b> Ao enviar seu áudio você assume ciência que qualquer manobra tentando burlar as regras da plataforma poderá levar seu cadastro a ser banido.
                            </div>
                        </div>

                        <div class="col-12 mb-3">
                            <input type="hidden" name="type" id="type_produzida_hidden" value="produzida">
                            <input type="checkbox" id="type_produzida" checked class="d-none">

                            <!-- Bloco 1: Pré-guia -->
                            <div class="audio-compact-row row-pre" id="preGuiaRow">
                                <div class="audio-icon-box" onclick="document.getElementById('preGuiaInput').click()">
                                    <i class="fas fa-microphone"></i>
                                    <span>Pré-Guia</span>
                                </div>
                                <div class="audio-content-box">
                                    <div class="audio-row-header">
                                        <h6 class="audio-row-title">
                                            ✂️ Refrão da Pré-guia
                                            <button type="button" class="btn btn-link btn-sm p-0 ms-2 text-primary" onclick="previewRange('Pre')" title="Ouvir trecho">
                                                <i class="fas fa-play-circle fa-lg"></i>
                                            </button>
                                        </h6>
                                        <div class="d-flex align-items-center gap-2">
                                            <div id="badge-preGuia-container"></div>
                                            <span class="badge bg-primary rounded-pill px-3" id="chorusDurationPre">40s</span>
                                        </div>
                                    </div>
                                    <div id="chorusSliderPre" class="mt-2 mb-3"></div>
                                    <div class="d-flex justify-content-between small text-muted mb-2">
                                        <span>Início: <b id="startTimePre">0:00</b></span>
                                        <div class="audio-filename-display" id="preGuiaFileName">Arraste ou clique para selecionar</div>
                                        <span>Fim: <b id="endTimePre">0:00</b></span>
                                    </div>
                                    <input type="file" name="pre_guia_file" id="preGuiaInput" class="d-none" accept="audio/*" onchange="handleFile(this, 'preGuia')">
                                    <input type="hidden" name="chorus_settings[pre][start]" id="inputStartPre">
                                    <input type="hidden" name="chorus_settings[pre][end]" id="inputEndPre">
                                </div>
                            </div>

                            <!-- Bloco 2: Playback (Bloqueado Inicialmente) -->
                            <div class="audio-compact-row row-playback row-disabled" id="playbackRow">
                                <div class="audio-icon-box" onclick="document.getElementById('playbackInput').click()">
                                    <i class="fas fa-guitar"></i>
                                    <span>Playback</span>
                                </div>
                                <div class="audio-content-box">
                                    <div class="audio-row-header">
                                        <h6 class="audio-row-title">
                                            ✂️ Refrão do Playback
                                            <button type="button" class="btn btn-link btn-sm p-0 ms-2 text-info" onclick="previewRange('Prod')" title="Ouvir trecho">
                                                <i class="fas fa-play-circle fa-lg"></i>
                                            </button>
                                        </h6>
                                        <div class="d-flex align-items-center gap-2">
                                            <div id="badge-playback-container"></div>
                                            <span class="badge bg-info rounded-pill px-3" id="chorusDurationPlayback">40s</span>
                                        </div>
                                    </div>
                                    <div id="chorusSliderPlayback" class="mt-2 mb-3"></div>
                                    <div class="d-flex justify-content-between small text-muted mb-2">
                                        <span>Início: <b id="startTimePlayback">0:00</b></span>
                                        <div class="audio-filename-display" id="playbackFileName">Arraste ou clique para selecionar</div>
                                        <span>Fim: <b id="endTimePlayback">0:00</b></span>
                                    </div>
                                    <input type="file" name="playback_file" id="playbackInput" class="d-none" accept="audio/*" onchange="handleFile(this, 'playback')">
                                </div>
                            </div>

                            <!-- Bloco 3: Guia Produzida (Bloqueado Inicialmente) -->
                            <div class="audio-compact-row row-prod row-disabled" id="producedRow">
                                <div class="audio-icon-box" onclick="document.getElementById('audioInput').click()">
                                    <i class="fas fa-microphone"></i>
                                    <span>Guia Produzida</span>
                                </div>
                                <div class="audio-content-box">
                                    <div class="audio-row-header">
                                        <h6 class="audio-row-title">
                                            ✂️ Refrão da Guia Produzida
                                            <button type="button" class="btn btn-link btn-sm p-0 ms-2 text-success" onclick="previewRange('Prod')" title="Ouvir trecho">
                                                <i class="fas fa-play-circle fa-lg"></i>
                                            </button>
                                        </h6>
                                        <div class="d-flex align-items-center gap-2">
                                            <div id="badge-produced-container"></div>
                                            <span class="badge bg-success rounded-pill px-3" id="chorusDurationProd">40s</span>
                                        </div>
                                    </div>
                                    <div id="chorusSliderProd" class="mt-2 mb-3"></div>
                                    <div class="d-flex justify-content-between small text-muted mb-2">
                                        <span>Início: <b id="startTimeProd">0:00</b></span>
                                        <div class="audio-filename-display" id="fileName">Arraste ou clique para selecionar</div>
                                        <span>Fim: <b id="endTimeProd">0:00</b></span>
                                    </div>
                                    <input type="file" name="audio_file" id="audioInput" class="d-none" accept="audio/*" onchange="handleFile(this, 'produced')">
                                    <input type="hidden" name="chorus_settings[prod][start]" id="inputStartProd">
                                    <input type="hidden" name="chorus_settings[prod][end]" id="inputEndProd">
                                </div>
                            </div>


                            <!-- Botão Global de Transcrição -->
                            <div class="text-end mb-4">
                                <button type="button" class="btn btn-primary d-none" id="btnGlobalTranscribe" style="border-radius: 45px; padding: 12px 30px; box-shadow: 0 10px 15px -3px rgba(99, 102, 241, 0.3);">
                                    <i class="fas fa-magic me-2"></i> Transcrever (<span class="transcribe-cost">2</span> créditos)
                                </button>
                            </div>
                        </div>

                        <div class="col-12" id="lyricsWrapperUpload">
                            <label class="form-label">Letra da Música (Gerada via Transcrição)</label>
                            <textarea name="lyrics" id="lyricsOutputUpload" rows="6" class="form-control bg-light" placeholder="A letra aparecerá aqui após a transcrição..." readonly>{{ old('lyrics') }}</textarea>
                        </div>

                        <!-- Checklist de Integridade Digital (Áudio e Metadados) -->
                        <div class="col-12">
                            <div class="integrity-checklist d-none" id="integrityPanel">
                                <div class="checklist-title">
                                    <i class="fas fa-microchip text-primary"></i>
                                    Checklist de Aprovação Técnica
                                </div>
                                <div class="checklist-item" data-rule="pre_guia_quality">
                                    <div class="checklist-label">
                                        <i class="fas fa-microphone"></i>
                                        Qualidade: Pré-guia
                                    </div>
                                    <div class="checklist-status status-pending"><i class="fas fa-clock"></i></div>
                                </div>
                                <div class="checklist-item" data-rule="audio_file_quality">
                                    <div class="checklist-label">
                                        <i class="fas fa-play-circle"></i>
                                        Qualidade: Guia Produzida
                                    </div>
                                    <div class="checklist-status status-pending"><i class="fas fa-clock"></i></div>
                                </div>
                                <div class="checklist-item" data-rule="audio_purity">
                                    <div class="checklist-label">
                                        <i class="fas fa-level-up-alt"></i>
                                        Pureza Sonora (Clipping)
                                    </div>
                                    <div class="checklist-status status-pending"><i class="fas fa-clock"></i></div>
                                </div>
                                <div class="checklist-item" data-rule="audio_identity">
                                    <div class="checklist-label">
                                        <i class="fas fa-fingerprint"></i>
                                        Validação de Autenticidade (Arquivos Distintos)
                                    </div>
                                    <div class="checklist-status status-pending"><i class="fas fa-clock"></i></div>
                                </div>
                                <div class="mt-4 p-3 rounded-4 bg-white border small text-muted" id="integrityMessage">
                                    Aguardando arquivos para iniciar a validação automática...
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Sessão 3: Autoria e Participações -->
            <div class="form-section {{ $errors->has('composers') ? 'active' : '' }}" id="sec-authorship">
                <div class="section-header" onclick="toggleSection('sec-authorship')">
                    <div class="section-title">
                        <div class="section-icon"><i class="fas fa-users"></i></div>
                        Autoria e Participações
                        <i class="fas fa-check-circle section-check-icon"></i>
                    </div>
                    <i class="fas fa-chevron-down chevron"></i>
                </div>
                <div class="section-content">
                    <p class="text-muted small mb-3">Informe os compositores da música e seus respectivos percentuais de participação.</p>

                    <!-- Controle de percentuais iguais + alerta de excesso -->
                    <div class="mb-4 d-flex justify-content-between align-items-start flex-wrap gap-2">
                        <div>
                            <label class="form-label fw-semibold">Manter Percentuais Iguais?</label>
                            <div class="form-check">
                                <input class="form-check-input" type="radio" name="percentuais_iguais" id="percentuais_iguais_sim" value="sim">
                                <label class="form-check-label" for="percentuais_iguais_sim">Sim</label>
                            </div>
                            <div class="form-check">
                                <input class="form-check-input" type="radio" name="percentuais_iguais" id="percentuais_iguais_nao" value="nao" checked>
                                <label class="form-check-label" for="percentuais_iguais_nao">Não</label>
                            </div>
                        </div>
                        <div id="alerta-excesso-percentual" class="d-none">
                            <span class="badge bg-danger px-3 py-2 fs-6">
                                <i class="far fa-copyright me-1"></i>
                                Excedido: <span id="valor-excedido-badge">0%</span>
                            </span>
                        </div>
                    </div>

                    <!-- Compositor principal (usuário logado, fixo) -->
                    <div id="partnersContainer">
                        <div class="composer-item" id="compositor-principal">
                            <div class="flex-grow-1">
                                <strong>Compositor Principal</strong>
                                <div class="d-flex justify-content-between align-items-center mt-2">
                                    <span class="text-muted composer-name-label">{{ Auth::user()->display_name }}</span>
                                    <span class="composer-percentage-badge">100.00%</span>
                                </div>
                            </div>
                            <input type="hidden" name="composers[0][name]" value="{{ Auth::user()->display_name }}">
                            <input type="hidden" name="composers[0][share]" class="composer-share-input" value="100.00">
                            <input type="hidden" name="composers[0][id]" value="{{ Auth::id() }}">
                        </div>
                    </div>

                    <!-- Adicionar Compositor -->
                    <div class="row mt-3">
                        <div class="col-md-6">
                            <label class="form-label small fw-semibold">Buscar Compositor</label>
                            <select id="novo_compositor_nome" class="form-select w-100" data-placeholder="Digite para buscar usuários...">
                                <option value=""></option>
                            </select>
                        </div>
                        <div class="col-md-4" id="percentual-container">
                            <label class="form-label small fw-semibold">Percentual (%)</label>
                            <input type="number" class="form-control" id="novo_compositor_percentual" min="0" max="100" step="0.01" placeholder="Ex: 25.50">
                        </div>
                        <div class="col-md-2 d-flex align-items-end">
                            <button type="button" class="btn btn-outline-primary w-100" id="btn-add-compositor-music">
                                <i class="fas fa-plus"></i> Adicionar
                            </button>
                        </div>
                    </div>

                    <div class="d-flex align-items-center gap-2 mt-3 px-3 py-2 rounded-3" style="background:#f0f4ff;border:1px solid #c7d2fe;">
                        <i class="fas fa-pencil-alt" style="color:#6366f1;font-size:13px;"></i>
                        <span class="small" style="color:#4338ca;font-weight:500;">
                            No modo <strong>desigual</strong>, toque no badge de % para ajustar o valor de cada compositor.
                        </span>
                    </div>
                </div>
            </div>

            <!-- Sessão 4: Design e Capa -->
            <div class="form-section" id="sec-design">
                <div class="section-header" onclick="toggleSection('sec-design')">
                    <div class="section-title">
                        <div class="section-icon"><i class="fas fa-image"></i></div>
                        Design e Capa
                        <i class="fas fa-check-circle section-check-icon"></i>
                    </div>
                    <i class="fas fa-chevron-down chevron"></i>
                </div>
                <div class="section-content text-center">
                    <div class="row g-3">
                        <div class="col-12">
                            <label class="form-label d-block text-start">Capa da Obra (Opcional)</label>
                            
                            <!-- Estado Vazio: Drop Zone -->
                            <div id="dropZoneDesign" class="drop-zone mx-auto" style="max-width: 300px; height: 180px;" onclick="document.getElementById('coverInput').click()">
                                <i class="fas fa-camera fa-2x mb-2 text-muted"></i>
                                <p class="mb-0 small text-muted">Selecione uma imagem quadrada</p>
                            </div>

                            <!-- Estado Preenchido: Vinyl Mockup -->
                            <div id="previewContainerDesign" class="vinyl-mockup-root d-none">
                                <button type="button" class="btn-change-mockup" onclick="document.getElementById('coverInput').click()">
                                    <i class="fas fa-sync-alt me-1"></i> Trocar Capa
                                </button>

                                <!-- O Disco de Vinil -->
                                <div class="vinyl-disc-wrapper">
                                    <img src="/images/disco-vinil.svg" class="vinyl-disc-svg">
                                    <div class="vinyl-label">
                                        <div class="label-content">
                                            <div class="d-flex flex-column align-items-center w-100">
                                                <span class="label-title mockup-sync-title">TÍTULO DA MÚSICA</span>
                                                <span class="label-genre mockup-sync-genre">POP</span>
                                            </div>
                                            
                                            <img src="/images/logocompositortop.svg" class="label-brand">

                                            <div class="d-flex flex-column align-items-center w-100">
                                                <span class="label-composers mockup-sync-composers text-center">Compositores: {{ Auth::user()->display_name }}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <!-- O Envelope/Sleeve -->
                                <div class="vinyl-sleeve">
                                    <img src="" id="coverPreview" class="vinyl-cover-img shadow-sm">
                                    <div class="vinyl-sleeve-content">
                                        <div class="d-flex justify-content-between align-items-start">
                                            <img src="/images/logo-branca-1000.svg" class="mockup-brand-top">
                                            <div class="badge bg-white text-primary rounded-pill fw-bold" style="font-size: 5px; opacity: 0.8; padding: 2px 5px;">HQ ÁUDIO</div>
                                        </div>
                                        <div class="mockup-info-text text-start">
                                            <span class="mockup-genre mockup-sync-genre">Gênero Automático</span>
                                            <h4 class="mockup-title mockup-sync-title">Sua Música Aqui</h4>
                                            <p class="mockup-composers mockup-sync-composers">Compositores: {{ Auth::user()->display_name }}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <input type="file" name="cover_image" id="coverInput" class="d-none" accept="image/*" onchange="previewImage(this)">
                            <!-- Campo oculto para a imagem final cropada -->
                            <input type="hidden" name="cover_image_cropped" id="coverImageCropped">
                        </div>

                        <!-- Validação de Design (Capa) -->
                        <div class="col-12">
                            <div class="integrity-checklist text-start mt-4 d-none" id="designIntegrityPanel">
                                <div class="checklist-title">
                                    <i class="fas fa-palette text-primary"></i>
                                    Validação de Design
                                </div>
                                <div class="checklist-item" data-rule="cover_specs" id="coverSpecsItem">
                                    <div class="checklist-label">
                                        <i class="fas fa-expand"></i>
                                        Especificações da Capa (1280x1280px)
                                    </div>
                                    <div class="checklist-status status-pending" id="coverSpecsStatus"><i class="fas fa-clock"></i></div>
                                </div>
                                <div class="mt-3 p-3 rounded-4 bg-white border border-info-subtle small text-muted shadow-sm" id="designIntegrityMessage">
                                    <i class="fas fa-info-circle text-info me-1"></i> Aguardando upload da capa...
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="mt-4">
                <button type="submit" class="btn btn-primary w-100 py-3 fw-bold fs-5 shadow-sm" style="border-radius: 18px;">
                    Finalizar e Cadastrar Obra
                </button>
            </div>
        </form>
    </div>

    </div>

    <!-- Overlay de Regras -->
    <div id="rulesOverlay">
        <div class="rules-modal">
            <div class="rules-icon">
                <i class="fas fa-gavel"></i>
            </div>
            <h3 class="fw-bold mb-2">Regras de Cadastro</h3>
            <p class="text-muted small">Antes de começar, por favor revise nossas diretrizes para garantir que sua obra seja aprovada.</p>
            
            <div class="rules-content">
                {!! \App\Models\Setting::getValue('music_registration_rules', 'Siga as regras da plataforma.') !!}
            </div>

            <div class="d-grid gap-3">
                <button type="button" class="btn btn-primary py-3 fw-bold" style="border-radius: 14px;" onclick="acceptRules()" id="btnAcceptRules" disabled>
                    Continuar Cadastro <span id="rulesReadMore" class="fw-normal small ms-1">(Leia até o final para habilitar)</span>
                </button>
                <button type="button" class="btn btn-link text-muted" onclick="declineRules()">
                    Declinar e Voltar
                </button>
            </div>
        </div>
    </div>

    <!-- Modal de Edição de Transcrição -->
    <div class="modal fade" id="transcriptionModal" tabindex="-1" aria-hidden="true" data-bs-backdrop="static">
        <div class="modal-dialog modal-lg modal-dialog-centered transcription-modal">
            <div class="modal-content" style="border-radius: 24px; border: none; overflow: hidden;">
                <div class="modal-header border-0 p-4 pb-0">
                    <h5 class="modal-title fw-bold"><i class="fas fa-magic text-primary me-2"></i> Refinar Transcrição</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body p-4">
                    <p class="text-muted small mb-4">A IA transcreveu seu áudio por palavras. Você pode clicar em cada palavra para editá-la e ouvir o trecho correspondente.</p>
                    
                    <div id="lyricsEditorContainer">
                        <!-- O editor de palavras será inserido aqui -->
                        <div class="caption-word-container" id="musicWordEditor"></div>
                    </div>

                    <div class="mt-4 p-3 bg-light rounded-3">
                        <label class="small fw-bold text-muted mb-2 d-block text-uppercase">Pré-visualização da Letra</label>
                        <div id="lyricsPreviewText" style="white-space: pre-wrap; font-size: 0.9rem; max-height: 150px; overflow-y: auto; color: #334155;"></div>
                    </div>
                </div>
                <div class="modal-footer border-0 p-4 pt-0">
                    <button type="button" class="btn btn-light px-4" data-bs-dismiss="modal" style="border-radius: 12px;">Descartar</button>
                    <button type="button" class="btn btn-primary px-5 fw-bold" style="border-radius: 12px;" onclick="applyTranscribedLyrics()">
                        Aplicar na Letra
                </div>
            </div>
        </div>
    </div>

    <!-- Modal de Reprovação Técnica -->
    <div class="modal fade" id="techRejectionModal" tabindex="-1" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content" style="border-radius: 24px; border: none; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5);">
                <div class="modal-header border-0 p-4 pb-0 bg-danger bg-opacity-10">
                    <h5 class="modal-title fw-bold text-danger"><i class="fas fa-exclamation-circle me-2"></i> Falha na Aprovação Técnica</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body p-4">
                    <p class="text-muted mb-4">Seu arquivo de áudio não atende aos requisitos mínimos de qualidade da plataforma. Confira os detalhes abaixo:</p>
                    
                    <div id="techRejectionContent">
                        <!-- Conteúdo dinâmico via JS -->
                    </div>

                    <div class="alert alert-info border-0 small mt-4" style="border-radius: 16px;">
                        <i class="fas fa-info-circle me-2"></i>
                        Certifique-se de exportar seu áudio em **MP3 (320kbps)** ou **WAV (High Quality)** para garantir a melhor experiência.
                    </div>
                </div>
                <div class="modal-footer border-0 p-4 pt-0">
                    <button type="button" class="btn btn-danger w-100 py-3 fw-bold" data-bs-dismiss="modal" style="border-radius: 16px;">Entendi e vou corrigir</button>
                </div>
            </div>
        </div>
    </div>

    <!-- Audio Player Oculto para o Editor -->
    <audio id="transcriptionAudioPlayer" style="display: none;"></audio>

    
    <!-- Modal de Recorte de Capa -->
    <div id="cropperModal">
        <div class="cropper-panel shadow-lg">
            <div class="cropper-body">
                <h5 class="mb-3 fw-bold">Ajustar Capa</h5>
                <div class="img-container-cropper">
                    <img id="cropperImage" src="">
                </div>
            </div>
            <div class="cropper-footer">
                <button type="button" class="btn btn-light px-4" onclick="closeCropperModal()">Cancelar</button>
                <button type="button" class="btn btn-primary px-4" onclick="applyCrop()">Recortar e Salvar</button>
            </div>
        </div>
    </div>
<style>
    <!-- noUiSlider -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/noUiSlider/15.7.1/nouislider.min.css">
    <!-- Select2 -->
    <link href="https://cdn.jsdelivr.net/npm/select2@4.1.0-rc.0/dist/css/select2.min.css" rel="stylesheet" />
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

        body {
            font-family: 'Inter', sans-serif;
            background-color: var(--bg-color);
            color: var(--text-main);
            margin: 0;
            padding: 20px;
        }

        h1, h2, h3 { font-family: 'Outfit', sans-serif; }

        .form-container {
            max-width: 800px;
            margin: 0 auto;
            background: var(--card-bg);
            padding: 40px;
            border-radius: var(--radius-lg);
            border: 1px solid var(--border-color);
            box-shadow: 0 10px 30px rgba(0,0,0,0.05);
        }

        .header-nav {
            margin-bottom: 30px;
            display: flex;
            align-items: center;
            gap: 15px;
        }

        .btn-back {
            width: 45px;
            height: 45px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #f1f5f9;
            color: var(--text-main);
            text-decoration: none;
            transition: all 0.2s;
        }

        .btn-back:hover {
            background: var(--primary-color);
            color: white;
        }

        .drop-zone {
            border: 2px dashed var(--border-color);
            border-radius: var(--radius-md);
            padding: 40px;
            text-align: center;
            transition: all 0.2s;
            cursor: pointer;
            background: #f8fafc;
        }

        .drop-zone:hover, .drop-zone.active {
            border-color: var(--primary-color);
            background: rgba(99, 102, 241, 0.05);
        }

        /* Preview da Capa */
        .cover-preview-wrapper {
            position: relative;
            max-width: 300px;
            margin: 0 auto;
            border-radius: 16px;
            overflow: hidden;
            box-shadow: 0 10px 25px rgba(0,0,0,0.1);
            border: 2px solid #fff;
        }

        .cover-preview-wrapper img {
            width: 100%;
            height: auto;
            display: block;
        }

        .cover-preview-overlay {
            position: absolute;
            top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.4);
            display: flex;
            align-items: center;
            justify-content: center;
            opacity: 0;
            transition: opacity 0.3s;
            cursor: pointer;
        }

        .cover-preview-wrapper:hover .cover-preview-overlay { opacity: 1; }

        .btn-change-cover {
            background: #fff;
            color: var(--text-main);
            padding: 8px 16px;
            border-radius: 30px;
            font-size: 0.85rem;
            font-weight: 600;
            border: none;
            display: flex;
            align-items: center;
            gap: 8px;
        }

        /* Cropper Modal */
        #cropperModal {
            position: fixed;
            top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.8);
            z-index: 9999;
            display: none;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }
        .cropper-panel {
            background: #fff;
            border-radius: 20px;
            width: 100%;
            max-width: 500px;
            overflow: hidden;
        }
        .cropper-body { padding: 20px; }
        .cropper-footer {
            padding: 15px 20px;
            background: #f8fafc;
            display: flex;
            justify-content: flex-end;
            gap: 10px;
        }
        .img-container-cropper {
            width: 100%;
            max-height: 400px;
            background: #000;
        }

        .form-label {
            font-weight: 600;
            color: #475569;
            margin-bottom: 8px;
        }

        .form-control, .form-select {
            border-radius: 12px;
            padding: 12px 15px;
            border: 1px solid var(--border-color);
            background-color: #fcfdfe;
        }

        /* Custom Select2 Styling */
        .select2-container--default .select2-selection--single {
            border: 1px solid var(--border-color);
            border-radius: 12px;
            padding: 8px 12px;
            height: auto;
            background-color: #fcfdfe;
            font-family: 'Inter', sans-serif;
        }

        .select2-container--default .select2-selection--single .select2-selection__arrow {
            top: 50%;
            transform: translateY(-50%);
            right: 12px;
        }

        .select2-container--default .select2-selection--single .select2-selection__rendered {
            color: var(--text-main);
            line-height: normal;
            padding-left: 0;
        }

        .select2-container--default .select2-selection--single .select2-selection__clear {
            color: #ef4444 !important;
            font-size: 1.2rem;
            font-weight: bold;
            position: absolute;
            right: 35px;
            top: 50%;
            transform: translateY(-50%);
            margin-right: 0;
            transition: color 0.2s, transform 0.2s;
            opacity: 0.8;
            cursor: pointer;
            line-height: 1;
        }

        .select2-container--default .select2-selection--single .select2-selection__clear:hover {
            color: #dc2626 !important;
            transform: translateY(-50%) scale(1.1);
            opacity: 1;
        }

        .select2-dropdown {
            border-radius: 12px;
            border: 1px solid var(--border-color);
            box-shadow: 0 10px 30px rgba(0,0,0,0.1);
            overflow: hidden;
            z-index: 9999;
        }

        .select2-results__option {
            padding: 10px 15px;
            font-size: 14px;
        }

        .select2-container--default .select2-results__option--highlighted[aria-selected] {
            background-color: var(--primary-color);
        }

        .select2-container--default .select2-search--dropdown .select2-search__field {
            border-radius: 8px;
            padding: 8px 12px;
            border: 1px solid var(--border-color);
        }

        .select2-container {
            width: 100% !important;
        }

        /* Integrity Validation States */
        .audio-compact-row {
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            position: relative;
        }

        .audio-compact-row.integrity-success {
            border-color: #10b981 !important;
            background-color: #f0fdf4 !important;
            box-shadow: 0 0 15px rgba(16, 185, 129, 0.1);
        }

        .audio-compact-row.integrity-error {
            border-color: #ef4444 !important;
            background-color: #fef2f2 !important;
            box-shadow: 0 0 15px rgba(239, 68, 68, 0.1);
        }

        .validation-badge {
            width: 24px;
            height: 24px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 12px;
            color: white;
            z-index: 10;
            box-shadow: 0 2px 5px rgba(0,0,0,0.1);
            animation: badgeIn 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
            flex-shrink: 0;
        }

        @keyframes badgeIn {
            from { transform: scale(0) rotate(-45deg); opacity: 0; }
            to { transform: scale(1) rotate(0); opacity: 1; }
        }

        .badge-success { background-color: #10b981; }
        .badge-error { background-color: #6366f1; cursor: pointer; } /* Fundo azul conforme solicitado */

        .btn-tech-specs {
            cursor: pointer;
            transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .btn-tech-specs:hover {
            transform: scale(1.15);
            filter: brightness(1.1);
        }

        .form-control:focus, .form-select:focus {
            border-color: var(--primary-color);
            box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.1);
        }

        /* Partner Row */
        .partner-row {
            display: flex;
            gap: 10px;
            margin-bottom: 10px;
            background: #f8fafc;
            padding: 10px;
            border-radius: 12px;
            align-items: center;
        }

        .btn-remove-partner {
            color: #ef4444;
            background: transparent;
            border: none;
            font-size: 1.2rem;
        }

        .btn-save {
            background: var(--primary-color);
            color: white;
            border: none;
            padding: 15px 30px;
            border-radius: 15px;
            font-weight: 700;
            font-family: 'Outfit';
            font-size: 1.1rem;
            width: 100%;
            margin-top: 20px;
            transition: all 0.2s;
        }

        .btn-save:hover {
            background: var(--primary-hover);
            transform: translateY(-2px);
            box-shadow: 0 5px 15px rgba(99, 102, 241, 0.3);
        }

        .cover-preview {
            width: 150px;
            height: 150px;
            border-radius: var(--radius-md);
            background: #f1f5f9;
            object-fit: cover;
            display: none;
            margin-top: 10px;
        }

        /* Genre/Category Styles */
        .genre-row {
            display: flex;
            flex-direction: column;
            gap: 12px;
            padding: 15px;
            background: #f8fafc;
            border-radius: 16px;
            margin-bottom: 15px;
            border: 1px solid var(--border-color);
            position: relative;
        }

        .genre-controls {
            display: flex;
            gap: 12px;
            align-items: flex-end;
        }

        .genre-select-group {
            flex: 1;
        }

        .btn-remove-genre {
            background: #fee2e2;
            color: #ef4444;
            border: none;
            width: 42px;
            height: 42px;
            border-radius: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: all 0.2s;
        }

        .btn-remove-genre:hover {
            background: #fecaca;
            transform: scale(1.05);
        }

        .btn-add-genre {
            background: #f0fdf4;
            color: #22c55e;
            border: 1px dashed #22c55e;
            padding: 10px;
            border-radius: 12px;
            width: 100%;
            font-weight: 600;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
            transition: all 0.2s;
            margin-top: 10px;
        }

        .btn-add-genre:hover {
            background: #dcfce7;
            transform: translateY(-1px);
        }

        /* Accordion Custom Styles */
        .form-section {
            border: 1px solid var(--border-color);
            border-radius: var(--radius-md);
            margin-bottom: 20px;
            overflow: hidden;
            background: #fff;
            transition: all 0.3s ease;
        }

        .form-section.active {
            border-color: var(--primary-color);
            box-shadow: 0 10px 30px rgba(99, 102, 241, 0.08);
        }

        .form-section.section-success {
            border-color: #22c55e !important;
            /* Fundo permanece branco para não confundir o preenchimento */
            background-color: #fff !important;
        }
        .form-section.section-success .section-header {
            border-left: 4px solid #22c55e;
        }

        .section-check-icon {
            display: none;
            color: #22c55e;
            margin-left: 10px;
            font-size: 0.9em;
        }

        .section-success .section-check-icon {
            display: inline-block;
        }

        .section-header {
            padding: 20px 25px;
            background: #fff;
            display: flex;
            align-items: center;
            justify-content: space-between;
            cursor: pointer;
            user-select: none;
            transition: background 0.2s;
        }

        .section-header:hover {
            background: #f8fafc;
        }

        .section-title {
            display: flex;
            align-items: center;
            gap: 15px;
            font-family: 'Outfit', sans-serif;
            font-weight: 700;
            font-size: 1.15rem;
            color: var(--text-main);
        }

        .section-icon {
            width: 42px;
            height: 42px;
            background: #f1f5f9;
            border-radius: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
            color: var(--primary-color);
            font-size: 1.2rem;
            transition: all 0.3s ease;
        }

        .form-section.active .section-icon {
            background: var(--primary-color);
            color: #fff;
            transform: scale(1.05);
        }

        .section-content {
            padding: 0 25px;
            max-height: 0;
            overflow: hidden;
            transition: all 0.5s cubic-bezier(0.4, 0, 0.2, 1);
            opacity: 0;
        }

        .form-section.active .section-content {
            padding: 25px;
            max-height: 3000px;
            border-top: 1px solid var(--border-color);
            opacity: 1;
        }

        .chevron {
            transition: transform 0.4s cubic-bezier(0.4, 0, 0.2, 1);
            color: var(--text-muted);
            font-size: 0.9rem;
        }

        .form-section.active .chevron {
            transform: rotate(180deg);
            color: var(--primary-color);
        }

        .drop-zone.active {
            border-color: var(--primary-color);
            background: rgba(99, 102, 241, 0.03);
        }

        /* Modal de Regras */
        #rulesOverlay {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(15, 23, 42, 0.85);
            backdrop-filter: blur(8px);
            z-index: 10000;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }

        .rules-modal {
            background: #fff;
            width: 100%;
            max-width: 550px;
            border-radius: 24px;
            padding: 40px;
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
            text-align: center;
            animation: modalFadeIn 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }

        .rules-icon {
            width: 80px;
            height: 80px;
            background: #fffbeb;
            color: #f59e0b;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 32px;
            margin: 0 auto 24px;
        }

        .rules-content {
            text-align: left;
            margin: 24px 0;
            padding: 20px;
            background: #f8fafc;
            border-radius: 16px;
            border: 1px solid #e2e8f0;
            font-size: 0.95rem;
            line-height: 1.6;
            color: #475569;
            max-height: 40vh;
            overflow-y: auto;
        }

        .rules-content p {
            margin-bottom: 8px;
            display: flex;
            gap: 10px;
        }

        .rules-content i {
            color: #f59e0b;
            margin-top: 4px;
        }

        /* Seção de Compositores */
        .composer-item {
            border: 2px solid rgba(99, 102, 241, 0.15);
            border-radius: 14px;
            padding: 16px 20px;
            margin-bottom: 12px;
            display: flex;
            align-items: center;
            gap: 12px;
            transition: border-color 0.3s ease, box-shadow 0.3s ease;
            background: #fafbff;
        }
        .composer-item:hover {
            box-shadow: 0 4px 12px rgba(99, 102, 241, 0.12);
        }
        .composer-item.borda-vermelha {
            border-color: #ef4444;
            box-shadow: 0 0 6px rgba(239, 68, 68, 0.3);
        }
        @keyframes piscar-verde {
            0%, 100% { border-color: #22c55e; box-shadow: 0 0 5px rgba(34,197,94,0.3); }
            50% { border-color: #16a34a; box-shadow: 0 0 14px rgba(34,197,94,0.6); }
        }
        .composer-item.borda-verde-pisca {
            animation: piscar-verde 0.5s ease-in-out 4;
            border-color: #22c55e;
        }
        .composer-percentage-badge {
            background-color: #eef2ff;
            color: #4352af;
            padding: 5px 14px;
            border-radius: 30px;
            font-weight: 700;
            font-size: 0.9rem;
            cursor: pointer;
            transition: background 0.2s;
            white-space: nowrap;
        }
        .composer-percentage-badge:hover {
            background-color: #e0e7ff;
        }
        .composer-remove-btn {
            background: none;
            border: none;
            color: #ef4444;
            cursor: pointer;
            padding: 4px 8px;
            border-radius: 8px;
            transition: background 0.2s;
        }
        .composer-remove-btn:hover { background: #fee2e2; }

        /* Alinhamento e altura do Select2 com demais campos */
        .select2-container .select2-selection--single {
            height: 46px !important;
            display: flex !important;
            align-items: center !important;
            border: 1px solid #dee2e6 !important;
            border-radius: 8px !important;
        }
        .select2-container .select2-selection--single .select2-selection__rendered {
            line-height: 46px !important;
            padding-left: 14px !important;
            padding-right: 30px !important;
            color: #495057 !important;
        }
        .select2-container .select2-selection--single .select2-selection__arrow {
            height: 44px !important;
            right: 8px !important;
        }
        .select2-container--open .select2-selection--single {
            border-color: #6366f1 !important;
            box-shadow: 0 0 0 3px rgba(99,102,241,0.12) !important;
        }
        /* Botão Adicionar compositor - sólido */
        #btn-add-compositor-music {
            background: linear-gradient(135deg, #6366f1, #4f46e5) !important;
            color: #fff !important;
            border: none !important;
            height: 46px;
            font-weight: 600;
            font-size: 12px;
            letter-spacing: 0.3px;
            box-shadow: 0 4px 12px rgba(99,102,241,0.25);
            transition: all 0.2s ease;
        }
        #btn-add-compositor-music:hover {
            background: linear-gradient(135deg, #4f46e5, #4338ca) !important;
            box-shadow: 0 6px 18px rgba(99,102,241,0.35);
            transform: translateY(-1px);
        }
        #btn-add-compositor-music:active { transform: scale(0.97); }
        /* Input de percentual alinhado */
        #novo_compositor_percentual { height: 46px; }

        /* ==========================================
           PREMIUM VINYL MOCKUP
           ========================================== */
        .vinyl-mockup-root {
            position: relative;
            width: 100%;
            max-width: 500px;
            margin: 0 auto;
            aspect-ratio: 16/10;
            display: flex;
            align-items: center;
            justify-content: flex-start;
            padding: 20px;
            perspective: 1000px;
        }

        .vinyl-sleeve {
            position: relative;
            width: 65%;
            aspect-ratio: 1/1;
            background: #fff;
            border-radius: 4px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.15), inset 0 0 1px rgba(0,0,0,0.2);
            z-index: 2;
            overflow: hidden;
            display: flex;
            flex-direction: column;
            transition: transform 0.3s ease;
        }

        .vinyl-sleeve::after {
            content: "";
            position: absolute;
            top: 0; left: 0; right: 0; bottom: 0;
            background: linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(0,0,0,0.05) 100%);
            pointer-events: none;
        }

        .vinyl-cover-img {
            position: absolute;
            top: 0; left: 0; right: 0; bottom: 0;
            width: 100%;
            height: 100%;
            object-fit: cover;
            filter: brightness(0.95) contrast(1.05);
        }

        .vinyl-sleeve-content {
            position: relative;
            z-index: 3;
            height: 100%;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            padding: 20px;
            background: linear-gradient(to bottom, rgba(0,0,0,0) 40%, rgba(0,0,0,0.7) 100%);
            color: white;
            text-shadow: 0 2px 4px rgba(0,0,0,0.3);
        }

        .mockup-brand-top {
            width: 100px;
            height: auto;
            opacity: 0.9;
        }

        .mockup-info-text {
            display: flex;
            flex-direction: column;
            gap: 2px;
        }

        .mockup-title {
            font-family: 'Outfit', sans-serif;
            font-size: 1.4rem;
            font-weight: 800;
            line-height: 1.2;
            margin: 0;
            letter-spacing: -0.5px;
        }

        .mockup-genre {
            font-size: 0.8rem;
            text-transform: uppercase;
            letter-spacing: 1px;
            font-weight: 600;
            opacity: 0.8;
        }

        .mockup-composers {
            font-size: 0.75rem;
            opacity: 0.9;
            margin-top: 5px;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
        }

        /* O Disco */
        .vinyl-disc-wrapper {
            position: absolute;
            right: 5%;
            width: 60%;
            aspect-ratio: 1/1;
            z-index: 1;
            transform: translateX(20px);
            transition: transform 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
            animation: spinDisc 20s linear infinite;
        }

        .vinyl-mockup-root:hover .vinyl-disc-wrapper {
            transform: translateX(60px) rotate(15deg);
        }

        .vinyl-disc-svg {
            width: 100%;
            height: 100%;
            filter: drop-shadow(0 5px 15px rgba(0,0,0,0.3));
        }

        .vinyl-label {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 32%;
            height: 32%;
            background: transparent;
            border-radius: 50%;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 5px;
            text-align: center;
            overflow: hidden;
            z-index: 2;
        }

        .label-content {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: space-between;
            height: 100%;
            gap: 1px;
            scale: 0.8;
            color: #fff;
            text-shadow: 0 1px 2px rgba(0,0,0,0.5);
        }

        .label-title {
            font-size: 0.55rem;
            font-weight: 800;
            width: 100%;
            white-space: normal;
            line-height: 1.1;
            margin-bottom: 2px;
            color: #a78c0e;
            text-shadow: none;
        }

        .label-genre {
            font-size: 0.30rem;
            text-transform: uppercase;
            font-weight: 700;
            opacity: 0.8;
            color: #5a3f0e;
            text-shadow: none;
        }

        .label-brand {
            width: 65px;
            margin: 33px 0;
        }

        .label-composers {
            font-size: 0.35rem;
            font-weight: 600;
            width: 100%;
            white-space: normal;
            line-height: 1.1;
            opacity: 0.9;
            margin-top: -32px;
            color: black;
            text-shadow: none;
        }

        @keyframes spinDisc {
            from { transform: translateX(20px) rotate(0deg); }
            to { transform: translateX(20px) rotate(360deg); }
        }

        .btn-change-mockup {
            position: absolute;
            top: 10px;
            right: 10px;
            z-index: 10;
            background: rgba(255,255,255,0.9);
            border: none;
            padding: 8px 15px;
            border-radius: 40px;
            font-size: 0.8rem;
            font-weight: 700;
            color: var(--primary-color);
            box-shadow: 0 4px 10px rgba(0,0,0,0.1);
            transition: all 0.2s;
        }
        .btn-change-mockup:hover {
            background: #fff;
            transform: scale(1.05);
            color: var(--primary-hover);
        }


        /* Editor de Transcrição */
        .transcription-modal {
            max-width: 900px !important;
        }
        
        .caption-word-container {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
            gap: 12px;
            max-height: 400px;
            overflow-y: auto;
            padding: 15px;
            background: #f1f5f9;
            border-radius: 12px;
        }

        .caption-word-item {
            background: #fff;
            padding: 10px;
            border-radius: 8px;
            border: 1px solid #e2e8f0;
        }

        /* Checklist de Integridade */
        .integrity-checklist {
            background: #f8fafc;
            border-radius: 20px;
            padding: 24px;
            border: 1px solid #e2e8f0;
            margin-top: 20px;
        }

        .checklist-title {
            font-weight: 800;
            color: #1e293b;
            margin-bottom: 20px;
            display: flex;
            align-items: center;
            gap: 12px;
            font-size: 1.1rem;
        }

        .checklist-item {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 12px 0;
            border-bottom: 1px solid #f1f5f9;
            transition: all 0.3s ease;
        }

        .checklist-item:last-child { border-bottom: none; }

        .checklist-label {
            display: flex;
            align-items: center;
            gap: 12px;
            font-size: 0.95rem;
            color: #475569;
        }

        .checklist-status {
            width: 28px;
            height: 28px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 14px;
            transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }

        .status-pending { background: #f1f5f9; color: #94a3b8; }
        .status-loading { background: #eff6ff; color: #3b82f6; animation: spin 1s linear infinite; }
        .status-success { background: #f0fdf4; color: #22c55e; }
        .status-error { background: #fef2f2; color: #ef4444; }

        @keyframes spin { 100% { transform: rotate(360deg); } }

        @keyframes modalFadeIn {
            from { opacity: 0; transform: scale(0.9) translateY(20px); }
            to { opacity: 1; transform: scale(1) translateY(0); }
        }
        /* Estilo para a barra de seleção do refrão (bloco fixo) */
        .noUi-connect {
            background: #2dd4bf !important;
            cursor: grab !important;
        }
        .noUi-connect:active {
            cursor: grabbing !important;
        }
        .noUi-connect::after {
            content: "\f07e";
            font-family: "Font Awesome 5 Free";
            font-weight: 900;
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            color: rgba(255,255,255,0.8);
            font-size: 14px;
            pointer-events: none;
        }
        /* noUiSlider Estilo Premiun (Imagem 2) */
        .noUi-target {
            background: #fff; /* Fundo branco conforme solicitado */
            border-radius: 20px;
            border: 1px solid #e2e8f0;
            box-shadow: inset 0 2px 4px 0 rgba(0, 0, 0, 0.05);
            height: 12px;
            margin: 15px 0;
            display: block !important;
            padding: 0 4px; /* Pequeno respiro interno */
        }
        .noUi-connect {
            background: #4fd1c5; /* Tom turquesa da imagem 2 */
        }
        .noUi-horizontal .noUi-handle {
            width: 24px;
            height: 24px;
            right: -12px;
            top: -7px;
            border-radius: 50%;
            background: #fff;
            border: 2px solid #e2e8f0;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
            cursor: pointer;
        }
        .noUi-handle:before, .noUi-handle:after {
            background: #cbd5e1;
            width: 2px;
            height: 10px;
            top: 5px;
        }
        .noUi-handle:before { left: 8px; }
        .noUi-handle:after { left: 12px; }

        /* Ajuste de cursor para o arraste do intervalo fixo */
        .noUi-connect {
            cursor: grab;
        }
        .noUi-connect:active {
            cursor: grabbing;
        }

        .noUi-handle {
            cursor: pointer;
        }
        
        .noUi-target[disabled="true"] .noUi-connect,
        .noUi-target[disabled] .noUi-connect {
            background: #e2e8f0 !important; /* Placeholder cinza sólido */
        }
        .noUi-target[disabled="true"] .noUi-handle,
        .noUi-target[disabled] .noUi-handle {
            display: none !important; /* Esconde bolinhas no placeholder */
        }

        /* Audio Compact Layout (Imagem 2) */
        .audio-compact-row {
            display: flex;
            background: white;
            border-radius: 20px;
            overflow: hidden;
            margin-bottom: 20px;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
            border: 1px solid #f1f5f9;
            transition: all 0.3s ease;
        }
        .audio-compact-row.row-disabled {
            opacity: 0.5;
            pointer-events: none;
            filter: grayscale(0.8);
        }
        .audio-icon-box {
            width: 100px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 20px;
            text-align: center;
            font-size: 11px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            cursor: pointer; /* Apenas aqui deve ser o gatilho */
            transition: opacity 0.2s;
        }
        .audio-icon-box:hover {
            opacity: 0.8;
        }
        .audio-icon-box i {
            font-size: 2.5rem;
            margin-bottom: 10px;
        }
        .audio-content-box {
            flex: 1;
            padding: 20px;
            display: flex;
            flex-direction: column;
            justify-content: center;
            cursor: default; /* Conteúdo apenas leitura */
        }
        .audio-row-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 15px;
        }
        .audio-row-title {
            font-weight: 700;
            margin: 0;
            display: flex;
            align-items: center;
            gap: 10px;
        }
        .audio-filename-display {
            font-size: 13px;
            color: #64748b;
            text-align: center;
            margin-top: 5px;
            cursor: default; /* Removido ponteiro */
            user-select: none;
        }

        /* Cores Temáticas */
        .row-pre { color: #6366f1; background-color: #f5f3ff; }
        .row-pre .audio-icon-box { background-color: #f5f3ff; color: #6366f1; }
        .row-playback { color: #0ea5e9; background-color: #f0f9ff; }
        .row-playback .audio-icon-box { background-color: #f0f9ff; color: #0ea5e9; }
        .row-prod { color: #10b981; background-color: #f0fdf4; }
        .row-prod .audio-icon-box { background-color: #f0fdf4; color: #10b981; }

        /* SweetAlert2 Premium Standard */
        .swal2-standard-rounded {
            border-radius: 28px !important;
        }
        .swal2-standard-rounded .swal2-loader {
            border-color: #6366f1 transparent #6366f1 transparent !important;
        }

        /* Botão de Edição Laranja */
        .btn-edit-lyrics {
            background-color: #f97316 !important; /* Laranja vibrante */
            color: white !important;
            border: 2px solid white !important;
            box-shadow: 3px 4px 1px 0px #0000001a !important;
        }
    </style>
@endpush

<script src="https://cdn.jsdelivr.net/npm/music-metadata-browser@2.5.9/dist/bundle.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/select2@4.1.0-rc.0/dist/js/select2.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/noUiSlider/15.7.1/nouislider.min.js"></script>

<script>
    (function() {
        // Dados das categorias principais (passados pelo PHP)
        // Dados das categorias principais (passados pelo PHP)
        var mainCategories = @json($categories);
        var genreRowCount = 0;
        var maxGenreRows = {{ $maxGenres }};
        var partnerCount = 1;

        function initMusicaNova() {
            console.log("Iniciando scripts de Nova Música...");
            // Inicializar primeira linha de gênero
            addGenreRow();
            
            // Inicializar sliders se houver arquivos
            initSliders();

            // Mostrar Overlay de Regras se não estiver em "edit"
            var rulesOverlay = document.getElementById('rulesOverlay');
            if (rulesOverlay) {
                rulesOverlay.style.display = 'flex';
                
                // Lógica de Rolagem das Regras
                var rulesContent = document.querySelector('.rules-content');
                var btnAccept = document.getElementById('btnAcceptRules');
                var readMoreText = document.getElementById('rulesReadMore');
                
                if (rulesContent && btnAccept) {
                    var checkScroll = () => {
                        // Tolerância aumentada e arredondamento para garantir que funcione em diversos navegadores
                        var isAtBottom = Math.ceil(rulesContent.scrollHeight - rulesContent.scrollTop) <= (rulesContent.clientHeight + 20);
                        var isNotScrollable = rulesContent.scrollHeight <= rulesContent.clientHeight;

                        if (isAtBottom || isNotScrollable) {
                            btnAccept.removeAttribute('disabled');
                            if (readMoreText) readMoreText.style.display = 'none';
                        }
                    };

                    setTimeout(checkScroll, 500); 
                    rulesContent.addEventListener('scroll', checkScroll);
                }
            }

            // Atualizar custo de transcrição exibido
            var cost = "{{ \App\Models\Setting::getValue('transcription_cost', 2) }}";
            document.querySelectorAll('.transcribe-cost').forEach(el => el.innerText = cost);
        }

        initMusicaNova();

        // --- Lógica do Overlay de Regras ---
        function acceptRules() {
            var overlay = document.getElementById('rulesOverlay');
            overlay.style.opacity = '0';
            setTimeout(() => {
                overlay.style.display = 'none';
            }, 400);
        }

        function declineRules() {
            if (typeof window.navigate === 'function') {
                window.navigate("{{ route('dashboard.musicas.index') }}", 'musicas');
            } else {
                window.location.href = "{{ route('dashboard.musicas.index') }}";
            }
        }

        // --- Lógica de Gêneros/Categorias ---
        function addGenreRow(selectedParentId = null, selectedSubId = null) {
            var container = document.getElementById('genresContainer');
            if (container.children.length >= maxGenreRows) {
                return;
            }

            genreRowCount++;
            var rowId = 'genre-row-' + genreRowCount;
            
            var row = document.createElement('div');
            row.className = 'genre-row';
            row.id = rowId;

            var optionsHtml = '<option value="">Selecione o Gênero</option>';
            mainCategories.forEach(cat => {
                optionsHtml += `<option value="${cat.id}" ${selectedParentId == cat.id ? 'selected' : ''}>${cat.name}</option>`;
            });

            var isFirstRow = container.children.length === 0;

            row.innerHTML = `
                <div class="genre-controls">
                    <div class="genre-select-group">
                        <label class="small text-muted mb-1 d-block">Gênero Principal</label>
                        <select class="form-select main-genre-select" onchange="loadSubgenres(this)" required>
                            ${optionsHtml}
                        </select>
                    </div>
                    <div class="genre-select-group subgenre-container d-none">
                        <label class="small text-muted mb-1 d-block">Subgênero (Opcional)</label>
                        <select name="category_ids[]" class="form-control sub-genre-select">
                            <option value="">Selecione...</option>
                        </select>
                    </div>
                    ${!isFirstRow ? `
                        <button type="button" class="btn-remove-genre" onclick="removeGenreRow('${rowId}')">
                            <i class="fas fa-times"></i>
                        </button>
                    ` : `<input type="hidden" class="main-genre-id-hidden" name="category_ids[]" value="">`}
                </div>
            `;

            container.appendChild(row);
            
            if (selectedParentId) {
                var selectElement = row.querySelector('.main-genre-select');
                $(selectElement).val(selectedParentId).trigger('change.select2');
                loadSubgenres(selectElement, selectedSubId);
            } else {
                $(row.querySelector('.main-genre-select')).select2({
                    placeholder: 'Selecione o Gênero',
                    language: { noResults: () => "Nenhum gênero encontrado" }
                });
            }

            updateAddButtonState();
        }

        function removeGenreRow(rowId) {
            var row = document.getElementById(rowId);
            if (row) {
                row.remove();
                updateAddButtonState();
            }
        }

        async function loadSubgenres(selectElement, selectedSubId = null) {
            var parentId = selectElement.value;
            var row = selectElement.closest('.genre-row');
            var subContainer = row.querySelector('.subgenre-container');
            var subSelect = row.querySelector('.sub-genre-select');
            var hiddenInput = row.querySelector('.main-genre-id-hidden');

            subContainer.classList.add('d-none');
            subSelect.innerHTML = '<option value="">Selecione...</option>';
            subSelect.removeAttribute('name');

            if (!parentId) {
                if (hiddenInput) {
                    hiddenInput.value = "";
                    hiddenInput.name = "category_ids[]";
                }
                return;
            }

            if (hiddenInput) {
                hiddenInput.value = parentId;
                hiddenInput.name = "category_ids[]";
            } else {
                selectElement.name = "category_ids[]";
            }

            // Atualizar Select2 se necessário
            if (!$(selectElement).data('select2')) {
                $(selectElement).select2();
            }

            try {
                var subgenresUrl = window.location.origin + '/escritorio-virtual/musicas/categorias/' + parentId + '/filhos';
                var response = await fetch(subgenresUrl, {
                    method: 'GET',
                    credentials: 'include',
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest',
                        'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.content || ''
                    }
                });
                var children = await response.json();

                if (children.length > 0) {
                    subContainer.classList.remove('d-none');
                    subSelect.name = "category_ids[]";
                    
                    selectElement.removeAttribute('name');
                    if (hiddenInput) hiddenInput.removeAttribute('name');

                    children.forEach(child => {
                        var option = document.createElement('option');
                        option.value = child.id;
                        option.textContent = child.name;
                        if (selectedSubId && child.id == selectedSubId) option.selected = true;
                        subSelect.appendChild(option);
                    });

                    // Inicializar Select2 no subgênero com possibilidade de limpar
                    $(subSelect).select2({
                        placeholder: 'Selecione o Subgênero',
                        allowClear: true,
                        language: { noResults: () => "Nenhum subgênero encontrado" }
                    });

                    // Se o usuário limpar o subgênero, o ID do gênero pai volta a ser o valor principal
                    $(subSelect).on('change', function() {
                        if ($(this).val()) {
                            subSelect.name = "category_ids[]";
                            selectElement.removeAttribute('name');
                            if (hiddenInput) hiddenInput.removeAttribute('name');
                        } else {
                            subSelect.removeAttribute('name');
                            if (hiddenInput) {
                                hiddenInput.name = "category_ids[]";
                                hiddenInput.value = parentId;
                            } else {
                                selectElement.name = "category_ids[]";
                            }
                        }
                        MusicValidator.checkGlobalStatus();
                    });
                } else {
                    selectElement.name = "category_ids[]";
                    if (hiddenInput) {
                        hiddenInput.name = "category_ids[]";
                        hiddenInput.value = parentId;
                    }
                }
            } catch (error) {
                console.error('Erro ao carregar subgêneros:', error);
            }
        }

        function updateAddButtonState() {
            var container = document.getElementById('genresContainer');
            var btn = document.getElementById('btnAddGenre');
            if (container.children.length >= maxGenreRows) {
                btn.style.display = 'none';
            } else {
                btn.style.display = 'flex';
            }
        }

        // --- Outras Funções de Interface ---
        function toggleSection(sectionId) {
            var sections = document.querySelectorAll('.form-section');
            var targetSection = document.getElementById(sectionId);
            var isActive = targetSection.classList.contains('active');

            sections.forEach(sec => sec.classList.remove('active'));
            if (!isActive) {
                targetSection.classList.add('active');
                setTimeout(() => {
                    targetSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 300);
            }
        }

        // Configurações dinâmicas vindas do banco de dados
        var chorusConfig = {
            minStart: parseInt('{{ $chorusMinStart ?? 20 }}'),
            maxDuration: parseInt('{{ $chorusMaxDuration ?? 45 }}')
        };

        // Memória de Letras e Estado
        var lyricsState = {
            Pre: '',
            Prod: ''
        };
        var lastSelectedType = 'Pre';

        function unlockPlayback() {
            var row = document.getElementById('playbackRow');
            if (row) {
                row.classList.remove('row-disabled');
                var input = row.querySelector('input[type="file"]');
                if (input) input.disabled = false;
            }
        }

        function lockPlayback() {
            var row = document.getElementById('playbackRow');
            if (row) {
                row.classList.add('row-disabled');
                var input = row.querySelector('input[type="file"]');
                if (input) input.disabled = true;
                // Ao bloquear pai, bloqueia filho
                lockProduced();
            }
        }

        function unlockProduced() {
            var row = document.getElementById('producedRow');
            if (row) {
                row.classList.remove('row-disabled');
                var input = row.querySelector('input[type="file"]');
                if (input) input.disabled = false;
                
                var btn = document.getElementById('btnGlobalTranscribe');
                if (btn) {
                    btn.classList.remove('d-none');
                    btn.onclick = () => startTranscription('produzida');
                }
            }
        }

        function lockProduced() {
            var row = document.getElementById('producedRow');
            if (row) {
                row.classList.add('row-disabled');
                var input = row.querySelector('input[type="file"]');
                if (input) input.disabled = true;
                var btn = document.getElementById('btnGlobalTranscribe');
                if (btn) btn.classList.add('d-none');
            }
        }

        function handleFile(input, type) {
            var file = input.files[0];
            var fileName = file ? file.name : "Arraste ou clique para selecionar";
            
            if (type === 'preGuia') {
                var preEl = document.getElementById('preGuiaFileName');
                if (preEl) preEl.innerText = fileName;
                if (file) {
                    // Bloquear imediatamente campos dependentes ANTES da validação
                    lockPlayback();

                    // Reset da validação anterior
                    MusicValidator.rejectionReasons.preGuia = [];
                    MusicValidator.rules.pre_guia_quality = false;
                    var row = document.getElementById('preGuiaRow');
                    row.classList.remove('integrity-success', 'integrity-error');
                    var badge = document.getElementById('badge-preGuia-container');
                    if (badge) badge.innerHTML = '';

                    initChorusSlider(file, 'Pre');
                    MusicValidator.validateAudio(file, 'preGuia');
                }
            } else if (type === 'produced') {
                var fileEl = document.getElementById('fileName');
                if (fileEl) fileEl.innerText = fileName;
                if (file) {
                    // Reset da validação anterior
                    MusicValidator.rejectionReasons.produced = [];
                    var row = document.getElementById('producedRow');
                    row.classList.remove('integrity-success', 'integrity-error');
                    var badge = document.getElementById('badge-produced-container');
                    if (badge) badge.innerHTML = '';

                    initChorusSlider(file, 'Prod');
                    MusicValidator.validateAudio(file, 'produced');
                    
                    // Reset do botão para estado Transcrever ao trocar arquivo
                    setTranscriptionButtonState('Global', 'transcribe');
                }
            } else if (type === 'playback') {
                var playbackEl = document.getElementById('playbackFileName');
                if (playbackEl) playbackEl.innerText = fileName;
                if (file) {
                    // Reset da validação anterior
                    MusicValidator.rejectionReasons.playback = [];
                    var row = document.getElementById('playbackRow');
                    row.classList.remove('integrity-success', 'integrity-error');
                    var badge = document.getElementById('badge-playback-container');
                    if (badge) badge.innerHTML = '';

                    initChorusSlider(file, 'Playback');
                    MusicValidator.validateAudio(file, 'playback');
                }
            }
        }

        var currentTranscriptionType = null;

        function setTranscriptionButtonState(ignored, state) {
            var btn = document.getElementById(`btnGlobalTranscribe`);
            if (!btn) return;

            if (state === 'edit') {
                btn.classList.remove('d-none');
                btn.classList.add('btn-edit-lyrics');
                btn.style.backgroundColor = '#f97316'; // Laranja para edição
                btn.innerHTML = '<i class="fas fa-edit"></i> Editar Legenda';
                btn.onclick = () => {
                    currentTranscriptionType = 'Prod'; // Foco na guia produzida para edição
                    var modal = new bootstrap.Modal(document.getElementById('transcriptionModal'));
                    modal.show();
                };
            } else {
                // Estado 'transcribe' padrão: manter oculto, só será revelado pelo unlockProduced()
                btn.classList.add('d-none');
                btn.classList.remove('btn-edit-lyrics');
                btn.style.backgroundColor = '#6366f1';
                btn.innerHTML = `<i class="fas fa-magic"></i> Transcrever (<span class="transcribe-cost">2</span> créditos)`;
                btn.onclick = () => startTranscription('produzida');
            }
        }

        function updateTranscriptionButtons() {
            var isProduzida = document.getElementById('type_produzida').checked;
            var preFile = document.getElementById('preGuiaInput').files[0];
            var prodFile = document.getElementById('audioInput').files[0];
            var btnPre = document.getElementById('btnTranscribePre');
            var btnProd = document.getElementById('btnTranscribeProd');

            // Se for Guia Produzida, nunca mostra o botão da Pré-guia
            if (isProduzida) {
                btnPre.classList.add('d-none');
                if (prodFile) {
                    btnProd.classList.remove('d-none');
                } else {
                    btnProd.classList.add('d-none');
                }
            } else {
                // Se for apenas Pré-guia, mostra o botão se houver arquivo
                btnProd.classList.add('d-none');
                if (preFile) {
                    btnPre.classList.remove('d-none');
                } else {
                    btnPre.classList.add('d-none');
                }
            }
        }

        function initChorusSlider(file, suffix) {
            var audio = new Audio();
            audio.src = URL.createObjectURL(file);
            audio.onloadedmetadata = function() {
                var duration = Math.floor(audio.duration);
                if (!duration || !isFinite(duration) || duration <= 0) {
                    duration = 300; // Fallback se o navegador falhar em dar o duration do blob inicial
                }
                var maxD = chorusConfig.maxDuration;
                var sliderDuration = duration < maxD ? maxD : duration;

                var slider = document.getElementById(`chorusSlider${suffix}`);
                if (slider.noUiSlider) slider.noUiSlider.destroy();
                slider.removeAttribute('disabled');

                var startVal = Math.min(chorusConfig.minStart, sliderDuration - maxD);
                if (startVal < 0) startVal = 0;
                var endVal = startVal + maxD;

                noUiSlider.create(slider, {
                    start: [startVal, endVal],
                    connect: true,
                    behaviour: 'drag', // Permite drag nativo, margins garantem travamento
                    range: { 'min': 0, 'max': sliderDuration },
                    step: 1,
                    margin: maxD,
                    limit: maxD
                });

                if (suffix === 'Playback') {
                    slider.style.pointerEvents = 'none'; // Desabilita controle manual do Playback
                }

                slider.noUiSlider.on('update', function (values, handle) {
                    var start = parseInt(values[0]);
                    var end = parseInt(values[1]);

                    var startTimeEl = document.getElementById(`startTime${suffix}`);
                    var endTimeEl = document.getElementById(`endTime${suffix}`);
                    var durationEl = document.getElementById(`chorusDuration${suffix}`);
                    
                    if (startTimeEl) startTimeEl.innerText = formatTime(start);
                    if (endTimeEl) endTimeEl.innerText = formatTime(end);
                    if (durationEl) durationEl.innerText = (end - start) + 's';
                    var startInput = document.getElementById(`inputStart${suffix}`);
                    var endInput = document.getElementById(`inputEnd${suffix}`);
                    if (startInput) startInput.value = start;
                    if (endInput) endInput.value = end;

                    // Sincronizacao Unidirecional Guia Produzida -> Playback
                    if (suffix === 'Prod') {
                        var syncSlider = document.getElementById('chorusSliderPlayback');
                        if (syncSlider && syncSlider.noUiSlider && !syncSlider.hasAttribute('disabled')) {
                            var curr = syncSlider.noUiSlider.get();
                            if(curr && parseInt(curr[0]) !== start) {
                                syncSlider.noUiSlider.set([start, end]);
                            }
                        }
                    }

                    // Sincronizar áudio se estiver tocando
                    if (currentPreviewAudio && currentPreviewSuffix === suffix && !currentPreviewAudio.paused) {
                        currentPreviewAudio.currentTime = start;
                    }
                });
            };
        }

        function formatTime(seconds) {
            var m = Math.floor(seconds / 60);
            var s = Math.floor(seconds % 60);
            return m + ":" + (s < 10 ? "0" : "") + s;
        }

        var currentPreviewAudio = null;
        var currentPreviewSuffix = null;
        var checkEndInterval = null;

        function previewRange(suffix) {
            var btn = event.currentTarget;
            var icon = btn.querySelector('i');
            
            // Toggle se for a mesma seção
            if (currentPreviewAudio && currentPreviewSuffix === suffix) {
                if (!currentPreviewAudio.paused) {
                    currentPreviewAudio.pause();
                    icon.className = 'fas fa-play-circle fa-lg';
                    return;
                }
            }

            // Parar qualquer áudio anterior
            if (currentPreviewAudio) {
                currentPreviewAudio.pause();
                var oldBtn = document.querySelector(`button[onclick*="previewRange('${currentPreviewSuffix}')"] i`);
                if (oldBtn) oldBtn.className = 'fas fa-play-circle fa-lg';
                clearInterval(checkEndInterval);
            }

            var fileInput = suffix === 'Pre' ? document.getElementById('preGuiaInput') : document.getElementById('audioInput');
            var file = fileInput.files[0];
            if (!file) return;

            var start = parseInt(document.getElementById(`inputStart${suffix}`).value);
            var end = parseInt(document.getElementById(`inputEnd${suffix}`).value);

            var audio = new Audio();
            audio.src = URL.createObjectURL(file);
            audio.currentTime = start;
            currentPreviewAudio = audio;
            currentPreviewSuffix = suffix;
            
            icon.className = 'fas fa-pause-circle fa-lg';
            audio.play();

            checkEndInterval = setInterval(() => {
                if (audio.currentTime >= end || audio.paused || audio.ended) {
                    audio.pause();
                    icon.className = 'fas fa-play-circle fa-lg';
                    clearInterval(checkEndInterval);
                    if (currentPreviewAudio === audio) {
                        currentPreviewAudio = null;
                        currentPreviewSuffix = null;
                    }
                }
            }, 100);
        }

        var currentCropper = null;

        function previewImage(input) {
            if (input.files && input.files[0]) {
                var reader = new FileReader();
                reader.onload = e => {
                    openCropperModal(e.target.result);
                }
                reader.readAsDataURL(input.files[0]);
            }
        }

        function openCropperModal(src) {
            var modal = document.getElementById('cropperModal');
            var img = document.getElementById('cropperImage');
            img.src = src;
            modal.style.display = 'flex';

            if (currentCropper) currentCropper.destroy();

            setTimeout(() => {
                currentCropper = new Cropper(img, {
                    aspectRatio: 1,
                    viewMode: 1,
                    dragMode: 'move',
                    autoCropArea: 1,
                    restore: false,
                    guides: true,
                    center: true,
                    highlight: false,
                    cropBoxMovable: true,
                    cropBoxResizable: true,
                    toggleDragModeOnDblclick: false
                });
            }, 300);
        }

        function closeCropperModal() {
            document.getElementById('cropperModal').style.display = 'none';
            document.getElementById('coverInput').value = '';
            if (currentCropper) currentCropper.destroy();
        }

        function applyCrop() {
            if (!currentCropper) return;

            var canvas = currentCropper.getCroppedCanvas({
                width: 1280,
                height: 1280
            });

            var base64 = canvas.toDataURL('image/jpeg', 0.9);
            
            // Atualizar Previews
            document.getElementById('coverPreview').src = base64;
            document.getElementById('coverImageCropped').value = base64;
            
            // Trocar Visibilidade (Dropzone vs Preview)
            document.getElementById('dropZoneDesign').classList.add('d-none');
            document.getElementById('previewContainerDesign').classList.remove('d-none');
            
            // Mostrar Painel de Validação
            document.getElementById('designIntegrityPanel').classList.remove('d-none');
            
            // Fechar modal
            document.getElementById('cropperModal').style.display = 'none';
            
            // Validar
            MusicValidator.validateImage();
        }

        // Bloquear botão de envio inicialmente
        document.addEventListener('DOMContentLoaded', function() {
            MusicValidator.init();
            MusicValidator.checkGlobalStatus();
            toggleLyricsVisibility(); // Inicializar visibilidade da letra
            
            // Inicializar sliders como Placeholders (sem handles, apenas barra)
            ['Pre', 'Playback', 'Prod'].forEach(s => {
                var slider = document.getElementById(`chorusSlider${s}`);
                if (slider) {
                    noUiSlider.create(slider, {
                        start: [0, 40], // Placeholder fixo também
                        connect: true,
                        range: { 'min': 0, 'max': 100 }
                    });
                    slider.setAttribute('disabled', 'true');
                }
            });
            
            // Listeners de gênero: Select2 dispara 'change' no elemento subjacente
            $(document).on('change', '.main-genre-select', () => MusicValidator.checkGlobalStatus());
            // Listener nativo para cobertura extra (ex: remover linha)
            document.getElementById('genresContainer').addEventListener('change', () => MusicValidator.checkGlobalStatus());
            document.getElementById('btnAddGenre').addEventListener('click', () => setTimeout(() => MusicValidator.checkGlobalStatus(), 300));
            
            // Listener para o título para feedback visual em tempo real
            document.querySelector('input[name="title"]').addEventListener('input', () => MusicValidator.checkGlobalStatus());
        });

        function toggleLyricsVisibility() {
            var isInstrumental = document.getElementById('is_instrumental').checked;
            var wrapper1 = document.getElementById('lyricsWrapperUpload');
            var wrapper2 = document.getElementById('lyricsOutputAuthorship')?.parentElement;
            
            [wrapper1, wrapper2].forEach(wrapper => {
                if (wrapper) {
                    if (isInstrumental) wrapper.classList.add('d-none');
                    else wrapper.classList.remove('d-none');
                }
            });

            if (isInstrumental) {
                var lyricsInput = document.querySelector('textarea[name="lyrics"]');
                if (lyricsInput) lyricsInput.value = '';
                var uploadLyrics = document.getElementById('lyricsOutputUpload');
                var authorshipLyrics = document.getElementById('lyricsOutputAuthorship');
                if (uploadLyrics) uploadLyrics.value = '';
                if (authorshipLyrics) authorshipLyrics.value = '';
                if (typeof lyricsState !== 'undefined') {
                    lyricsState.Pre = '';
                    lyricsState.Prod = '';
                }
                if (typeof updateLyricsPreview === 'function') {
                    updateLyricsPreview();
                }
            }
        }

        function addPartner() {} // Mantida por compatibilidade, lógica migrada para initComposersSection()


        // --- Lógica de Validação de Integridade ---
        var MusicValidator = {
        version: "2.0 (Web Audio API)",
        init() {
            console.log("[MusicValidator] Version " + this.version + " loaded");
            this.setupListeners();
        },
            rules: {
                pre_guia_quality: false,
                playback_quality: true, // Começa true pois o upload é opcional para habilitar o próximo, mas validamos se houver arquivo
                audio_file_quality: false,
                audio_purity: false,
                audio_identity: true,
                genre_check: false,
                cover_specs: true // Opcional por padrão se não houver arquivo
            },

            fileInfo: {
                preGuia: { size: 0, duration: 0 },
                produced: { size: 0, duration: 0 }
            },

            rejectionReasons: {
                preGuia: [],
                produced: [],
                playback: []
            },

            // Resultado final por slot (null = não validado, true = aprovado, false = reprovado)
            slotResults: {
                preGuia: null,
                playback: null,
                produced: null
            },

            // Garante que o estado de lock/unlock seja sempre consistente com os resultados atuais
            syncFlowState() {
                var pre = this.slotResults.preGuia;
                var pb  = this.slotResults.playback;
                var prod = this.slotResults.produced;

                // Pré-guia: sempre acessível (nenhuma dependência upstream)
                if (pre === true) {
                    unlockPlayback();
                } else {
                    // Falhou ou ainda não validado → bloquear tudo downstream
                    lockPlayback(); // internamente também chama lockProduced()
                    return;
                }

                // Playback: só desbloqueado se Pré-guia passou
                if (pb === true) {
                    unlockProduced();
                } else {
                    lockProduced();
                    return;
                }

                // Botão de transcrição: só exibido após Guia Produzida aprovada
                var btn = document.getElementById('btnGlobalTranscribe');
                if (btn) {
                    if (prod === true) {
                        btn.classList.remove('d-none');
                    } else {
                        btn.classList.add('d-none');
                    }
                }
            },

            updateStatus(rule, status, message = null, specificType = null) {
                // Legado: Atualizar o checklist oculto para manter compatibilidade com checkGlobalStatus
                var item = document.querySelector(`.checklist-item[data-rule="${rule}"]`);
                if (item) {
                    var statusDiv = item.querySelector('.checklist-status');
                    statusDiv.className = 'checklist-status'; // Reset
                    if (status === 'loading') statusDiv.classList.add('status-loading');
                    else if (status === 'success') statusDiv.classList.add('status-success');
                    else if (status === 'error') statusDiv.classList.add('status-error');
                    else statusDiv.classList.add('status-pending');
                }

                this.rules[rule] = (status === 'success' || (rule === 'audio_identity' && status === 'success') || (rule === 'cover_specs' && status === 'success'));
                if (status === 'error') this.rules[rule] = false;

                // --- NOVA LÓGICA DE UX ---
                var typeMap = {
                    'pre_guia_quality': 'preGuia',
                    'playback_quality': 'playback',
                    'audio_file_quality': 'produced',
                    'audio_purity': ['preGuia', 'produced', 'playback'],
                    'audio_identity': ['preGuia', 'produced', 'playback']
                };

                var targetTypes = [];
                if (specificType) {
                    targetTypes = [specificType];
                } else {
                    targetTypes = typeMap[rule] || [];
                    if (!Array.isArray(targetTypes)) targetTypes = [targetTypes];
                }

                targetTypes.forEach(type => {
                    var row = document.getElementById(type === 'preGuia' ? 'preGuiaRow' : (type === 'produced' ? 'producedRow' : 'playbackRow'));
                    if (!row) return;

                    // Se o card estiver desabilitado e não tiver arquivo sendo validado, ignorar visual de erro
                    if (row.classList.contains('row-disabled') && status === 'error' && specificType !== type) {
                        return;
                    }

                    var badgeContainer = document.getElementById(`badge-${type}-container`);
                    
                    if (status === 'success') {
                        var isPre = type === 'preGuia';
                        var isPlayback = type === 'playback';
                        
                        var dependenciesPass = false;
                        if (isPre) {
                            dependenciesPass = this.rules.pre_guia_quality && this.rules.audio_purity && this.rules.audio_identity;
                        } else if (isPlayback) {
                            dependenciesPass = this.rules.playback_quality && this.rules.audio_purity && this.rules.audio_identity;
                        } else {
                            dependenciesPass = this.rules.audio_file_quality && this.rules.audio_purity && this.rules.audio_identity;
                        }

                        if (dependenciesPass) {
                            row.classList.remove('integrity-error');
                            row.classList.add('integrity-success');
                            if (badgeContainer) badgeContainer.innerHTML = '<div class="validation-badge badge-success"><i class="fas fa-check"></i></div>';
                        }
                    } else if (status === 'error') {
                        // Só aplica o erro visual se o card NÃO estiver desabilitado OU se for o alvo direto da validação
                        if (!row.classList.contains('row-disabled') || specificType === type) {
                            row.classList.remove('integrity-success');
                            row.classList.add('integrity-error');
                            if (badgeContainer) {
                                badgeContainer.innerHTML = `<div class="validation-badge badge-error btn-tech-specs" onclick="MusicValidator.showTechRejection('${type}')" title="Clique para ver detalhes do erro"><i class="fas fa-exclamation-triangle"></i></div>`;
                            }
                        }
                        
                        if (message && !this.rejectionReasons[type].includes(message)) {
                            this.rejectionReasons[type].push(message);
                        }
                        
                        if (specificType === type) {
                            this.showTechRejection(type, false);
                        }
                    }
                });

                if (message && document.getElementById('integrityMessage')) {
                    var msgId = rule === 'cover_specs' ? 'designIntegrityMessage' : 'integrityMessage';
                    var msgEl = document.getElementById(msgId);
                    if (msgEl) msgEl.innerHTML = message;
                }

                // Lock/unlock é gerenciado por syncFlowState() após validateAudio completar
                // Não disparar unlock parcial aqui para evitar race condition com purity check

                this.checkGlobalStatus();
            },

            showTechRejection(type, forceOpen = true) {
                var reasons = this.rejectionReasons[type];
                if (!reasons || reasons.length === 0) return;

                var content = document.getElementById('techRejectionContent');
                content.innerHTML = reasons.map(r => `
                    <div class="d-flex align-items-start mb-3">
                        <div class="bg-danger bg-opacity-10 p-2 rounded-circle me-3">
                            <i class="fas fa-times text-danger"></i>
                        </div>
                        <div>
                            <div class="fw-bold text-dark">${r.replace(/<[^>]*>?/gm, '')}</div>
                            <div class="small text-muted">Ajuste seu arquivo para prosseguir.</div>
                        </div>
                    </div>
                `).join('');

                if (forceOpen) {
                    var modal = new bootstrap.Modal(document.getElementById('techRejectionModal'));
                    modal.show();
                }
            },

            checkGlobalStatus() {
                var allOk = Object.values(this.rules).every(v => v === true);
                var submitBtn = document.querySelector('button[type="submit"]');
                if (allOk) {
                    submitBtn.disabled = false;
                    submitBtn.classList.remove('btn-secondary');
                    submitBtn.classList.add('btn-primary');
                    document.getElementById('integrityMessage').innerHTML = '<span class="text-success fw-bold"><i class="fas fa-check-circle"></i> Áudio e metadados aprovados!</span>';
                    
                    var coverInp = document.getElementById('coverInput');
                    if (coverInp && coverInp.files.length > 0) {
                        document.getElementById('designIntegrityMessage').innerHTML = '<span class="text-success fw-bold"><i class="fas fa-check-circle"></i> Capa aprovada!</span>';
                    } else {
                        document.getElementById('designIntegrityMessage').innerHTML = 'Aguardando imagem para iniciar a validação automática (Opcional)...';
                    }
                } else {
                    submitBtn.disabled = true;
                    submitBtn.classList.remove('btn-primary');
                    submitBtn.classList.add('btn-secondary');
                }
                this.updateSectionVisuals();
            },

            updateSectionVisuals() {
                // Sessão 1: Básica (Título + Gênero obrigatórios)
                // main-genre-select é o elemento real do Select2 - lê o valor diretamente
                var title = document.querySelector('input[name="title"]').value;
                var allMainSelects = document.querySelectorAll('.main-genre-select');
                var hasCategory = Array.from(allMainSelects).some(sel => sel.value && sel.value !== '');
                this.rules.genre_check = hasCategory;
                this.toggleSectionSuccess('sec-basic', title.trim().length > 2 && hasCategory);

                // Sessão 2: Upload (Áudio OK)
                var isProduzida = document.getElementById('type_produzida').checked;
                var uploadOk = false;
                if (isProduzida) {
                    uploadOk = this.rules.pre_guia_quality && this.rules.audio_file_quality && this.rules.audio_purity && this.rules.audio_identity;
                } else {
                    uploadOk = this.rules.pre_guia_quality && this.rules.audio_purity;
                }
                this.toggleSectionSuccess('sec-upload', uploadOk);

                // Sessão 3: Autoria - sempre OK pois o usuário logado já é um participante por padrão
                this.toggleSectionSuccess('sec-authorship', true);

                // Sessão 4: Design (Verifica se há arquivo e se a regra passou)
                var hasCover = document.getElementById('coverInput').files.length > 0;
                this.toggleSectionSuccess('sec-design', hasCover && this.rules.cover_specs);
            },

            toggleSectionSuccess(id, isSuccess) {
                var sec = document.getElementById(id);
                if (isSuccess) {
                    sec.classList.add('section-success');
                } else {
                    sec.classList.remove('section-success');
                }
            },

            async validateAudio(file, type) {
                var ruleKey = 'audio_file_quality';
                var label = 'Guia Produzida';

                if (type === 'preGuia') {
                    ruleKey = 'pre_guia_quality';
                    label = 'Pré-guia';
                } else if (type === 'playback') {
                    ruleKey = 'playback_quality';
                    label = 'Playback';
                }

                // Marcar como em validação (não altera lock state — handleFile já bloqueou)
                this.rules[ruleKey] = false;
                this.slotResults[type] = null;

                var bitrate = 0, sampleRate = 0, duration = 0;
                var qualityOk = false, purityOk = false;
                var reasons = [];

                try {
                    // 1) Decodificação via Web Audio API (Precisão Absoluta)
                    var audioCtx = new (window.AudioContext || window.webkitAudioContext)();
                    var arrayBuffer = await file.arrayBuffer();
                    
                    // Decodificar áudio para buffer
                    var audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
                    
                    duration = audioBuffer.duration;
                    sampleRate = audioBuffer.sampleRate;
                    bitrate = (file.size * 8) / duration / 1000;
                    
                    console.log(`[Validation] Decodificação completa: ${duration.toFixed(2)}s, ${sampleRate}Hz, ~${Math.round(bitrate)}kbps`);

                    // 2) Verificação de qualidade (bitrate + sample rate)
                    qualityOk = true;
                    if (bitrate < 310) { 
                        qualityOk = false; 
                        reasons.push(`Bitrate inferior (${Math.round(bitrate)}kbps). Mínimo exigido: 320kbps.`); 
                    }
                    if (sampleRate < 44100) { 
                        qualityOk = false; 
                        reasons.push(`Frequência insuficiente (${sampleRate}Hz). Mínimo: 44100Hz.`); 
                    }

                    // 3) Verificação de pureza (clipping) usando o buffer já decodificado
                    var channelData = audioBuffer.getChannelData(0);
                    var clippingCount = 0;
                    var checkDuration = Math.min(channelData.length, audioBuffer.sampleRate * 30);
                    for (var i = 0; i < checkDuration; i++) { 
                        if (Math.abs(channelData[i]) >= 0.999) clippingCount++; 
                    }
                    purityOk = clippingCount <= 200;
                    if (!purityOk) {
                        reasons.push('Distorção excessiva (clipping) detectada nos primeiros 30s.');
                    }

                    // 4) Tentar buscar tags via Biblioteca (Opcional/Secundário)
                    try {
                        var metadata = await musicMetadata.parseBlob(file);
                        console.log('[Validation] Tags lidas:', metadata.common.title || 'Sem título');
                    } catch (e) {
                        console.info('[Validation] Biblioteca de tags falhou (ignorado):', e.message);
                    }

                    // 5) Verificação de identidade (evitar duplicatas Pré-guia = Produzida)
                    if (type === 'preGuia' || type === 'produced') {
                        this.fileInfo[type] = { size: file.size, duration };
                        var pre = this.fileInfo.preGuia;
                        var prod = this.fileInfo.produced;
                        if (pre.size > 0 && prod.size > 0 &&
                            pre.size === prod.size && Math.abs(pre.duration - prod.duration) < 0.1) {
                            qualityOk = false;
                            reasons.push('FRAUDE: Os arquivos de Pré-guia e Guia Produzida são idênticos.');
                        }
                    }

                    audioCtx.close();
                } catch (e) {
                    console.error('[Validation] Erro crítico:', e);
                    qualityOk = false;
                    purityOk = false;
                    reasons.push('Falha técnica ao processar a integridade do áudio.');
                }

                // 6) Resultado final (TODOS os checks devem passar)
                var passed = qualityOk && purityOk;

                // 7) Atualizar rules para compatibilidade com checkGlobalStatus
                this.rules[ruleKey] = passed;
                if (type !== 'playback') {
                    this.rules.audio_purity = purityOk;
                    this.rules.audio_identity = (reasons.filter(r => r.includes('FRAUDE')).length === 0);
                }

                // 8) Aplicar visual no card
                var rowId = type === 'preGuia' ? 'preGuiaRow' : (type === 'playback' ? 'playbackRow' : 'producedRow');
                var row = document.getElementById(rowId);
                var badgeContainer = document.getElementById(`badge-${type}-container`);

                if (row) {
                    row.classList.toggle('integrity-error', !passed);
                    row.classList.toggle('integrity-success', passed);
                }
                if (badgeContainer) {
                    if (passed) {
                        badgeContainer.innerHTML = '<div class="validation-badge badge-success"><i class="fas fa-check"></i></div>';
                    } else {
                        badgeContainer.innerHTML = `<div class="validation-badge badge-error btn-tech-specs" onclick="MusicValidator.showTechRejection('${type}')" title="Clique para ver detalhes"><i class="fas fa-exclamation-triangle"></i></div>`;
                        // Armazenar e exibir razões
                        this.rejectionReasons[type] = reasons;
                        this.showTechRejection(type, false);
                    }
                }

                // 9) Atualizar resultado do slot e sincronizar fluxo (SINGLE SOURCE OF TRUTH)
                this.slotResults[type] = passed;
                this.syncFlowState();
                this.checkGlobalStatus();
            },

            checkAudioIdentity(currentType) {
                var pre = this.fileInfo.preGuia;
                var prod = this.fileInfo.produced;
                
                if (pre.size > 0 && prod.size > 0) {
                    if (pre.size === prod.size && Math.abs(pre.duration - prod.duration) < 0.1) {
                        this.updateStatus('audio_identity', 'error', '<span class="text-danger fw-bold">FRAUDE: Os arquivos de pré-guia e música produzida são idênticos. Envie arquivos diferentes.</span>', currentType);
                        return false;
                    }
                }
                this.updateStatus('audio_identity', 'success', null, currentType);
                return true;
            },

            validateImage() {
                this.updateStatus('cover_specs', 'loading', 'Validando dimensões da capa...');
                
                // Como usamos cropper, a imagem já vem 1:1.
                // Simulamos uma validação suave baseada na qualidade/intenção
                setTimeout(() => {
                    this.updateStatus('cover_specs', 'success');
                    
                    var msgEl = document.getElementById('designIntegrityMessage');
                    if (msgEl) {
                        msgEl.innerHTML = '<div class="text-success fw-bold mb-1"><i class="fas fa-check-circle"></i> Imagem processada com sucesso!</div>' +
                                         '<div class="small text-muted" style="line-height: 1.4;">' +
                                         'Sua capa foi ajustada para o formato quadrado ideal (1280x1280px). ' +
                                         'Certifique-se de que a arte não contenha logotipos de outras plataformas ou textos excessivos.' +
                                         '</div>';
                    }
                }, 800);
            }
        };

        function initSliders() {
            // Placeholder se necessário inicializar sliders vazios
        }

        // --- Lógica de Transcrição e Editor ---
        var currentTranscriptionData = null;

        async function startTranscription(type) {
            var input = type === 'preGuia' ? document.getElementById('preGuiaInput') : document.getElementById('audioInput');
            var file = input.files[0];
            
            if (!file) {
                Swal.fire('Oops!', 'Selecione um arquivo primeiro.', 'warning');
                return;
            }

            Swal.fire({
                title: 'Iniciando Transcrição...',
                text: 'Estamos processando seu áudio. Isso pode levar até 2 minutos.',
                allowOutsideClick: false,
                showConfirmButton: false,
                customClass: {
                    popup: 'swal2-standard-rounded'
                },
                didOpen: () => {
                    Swal.showLoading();
                }
            });

            var formData = new FormData();
            formData.append('audio', file);
            formData.append('_token', '{{ csrf_token() }}');

            try {
                var response = await fetch("{{ route('dashboard.musicas.transcribe') }}", {
                    method: 'POST',
                    body: formData
                });

                var data = await response.json();

                if (data.success) {
                    Swal.close();
                    currentTranscriptionData = data;
                    currentTranscriptionType = type === 'preGuia' ? 'Pre' : 'Prod';
                    
                    // Configurar áudio para o editor
                    var audioPlayer = document.getElementById('transcriptionAudioPlayer');
                    audioPlayer.src = URL.createObjectURL(file);
                    
                    renderMusicWordEditor(data.subtitles);
                    var modal = new bootstrap.Modal(document.getElementById('transcriptionModal'));
                    modal.show();
                } else {
                    Swal.fire('Erro', data.message || data.error || 'Erro na transcrição', 'error');
                }
            } catch (error) {
                console.error(error);
                Swal.fire('Erro', 'Houve um erro na comunicação com o servidor.', 'error');
            }
        }

        function renderMusicWordEditor(subtitles) {
            var container = document.getElementById('musicWordEditor');
            container.innerHTML = '';
            
            // Flat array de palavras para facilitar edição
            var allWords = [];
            subtitles.forEach((phrase, phraseIdx) => {
                phrase.words.forEach((word, wordIdx) => {
                    allWords.push({
                        ...word,
                        phraseIdx,
                        wordIdx
                    });
                });
            });

            allWords.forEach((word, idx) => {
                var item = document.createElement('div');
                item.className = 'caption-word-item d-flex flex-column gap-2 shadow-sm';
                item.innerHTML = `
                    <input type="text" class="form-control form-control-sm fw-bold border-0 bg-light" 
                        value="${word.text}" 
                        onfocus="seekAndPlayWord(${word.start}, ${word.end})"
                        oninput="updateWordContent(${idx}, this.value)"
                        style="border-radius: 6px;">
                    <div class="d-flex justify-content-between align-items-center mt-1">
                        <span class="text-muted" style="font-size: 10px; font-family: monospace;">${word.start.toFixed(1)}s</span>
                        <button type="button" class="btn btn-link btn-sm p-0 text-primary" onclick="seekAndPlayWord(${word.start}, ${word.end})">
                            <i class="fas fa-play-circle"></i>
                        </button>
                    </div>
                `;
                container.appendChild(item);
            });

            currentTranscriptionData.allWords = allWords; // Cache local
            updateLyricsPreview();
        }

        window.seekAndPlayWord = function(start, end) {
            var player = document.getElementById('transcriptionAudioPlayer');
            player.currentTime = start;
            player.play();
            
            var stopPoint = end;
            var checkTime = () => {
                if (player.currentTime >= stopPoint) {
                    player.pause();
                    player.removeEventListener('timeupdate', checkTime);
                }
            };
            player.addEventListener('timeupdate', checkTime);
        }

        window.updateWordContent = function(index, newText) {
            currentTranscriptionData.allWords[index].text = newText;
            updateLyricsPreview();
        }

        function updateLyricsPreview() {
            var preview = document.getElementById('lyricsPreviewText');
            var text = currentTranscriptionData.allWords.map(w => w.text).join(' ');
            preview.innerText = text;
        }

        function applyTranscribedLyrics() {
            var text = currentTranscriptionData.allWords.map((w, i) => {
                var txt = w.text;
                // Se começar com maiúscula e não for a primeira palavra, adiciona quebra de linha
                if (i > 0 && txt[0] === txt[0].toUpperCase() && isNaN(txt[0])) {
                    return "\n" + txt;
                }
                return txt;
            }).join(' ');
            
            var finalLyrics = text.trim();
            document.querySelector('textarea[name="lyrics"]').value = finalLyrics;
            var uploadLyrics = document.getElementById('lyricsOutputUpload');
            var authorshipLyrics = document.getElementById('lyricsOutputAuthorship');
            if (uploadLyrics) uploadLyrics.value = finalLyrics;
            if (authorshipLyrics) authorshipLyrics.value = finalLyrics;
            
            var modal = bootstrap.Modal.getInstance(document.getElementById('transcriptionModal'));
            modal.hide();
            
            // Salvar na memória do componente atual
            lyricsState[currentTranscriptionType] = finalLyrics;

            // Alterar estado do botão para Editar
            setTranscriptionButtonState(currentTranscriptionType, 'edit');

            Swal.fire({
                icon: 'success',
                title: 'Letra Atualizada!',
                text: 'A transcrição foi organizada e aplicada com sucesso.',
                timer: 2000,
                showConfirmButton: false,
                customClass: {
                    popup: 'swal2-standard-rounded'
                }
            });
            MusicValidator.checkGlobalStatus();
        }
        
        // --- Lógica do Mockup de Vinil Premium ---
        var MusicMockup = {
            update() {
                // Título
                var title = document.querySelector('input[name="title"]').value.trim();
                var titleElements = document.querySelectorAll('.mockup-sync-title');
                titleElements.forEach(el => el.textContent = title || "Título da Música");

                // Gênero(s)
                var genres = [];
                document.querySelectorAll('.main-genre-select').forEach(sel => {
                    var text = sel.options[sel.selectedIndex]?.text;
                    if (text && sel.value) genres.push(text);
                });
                document.querySelectorAll('.sub-genre-select').forEach(sel => {
                    var text = sel.options[sel.selectedIndex]?.text;
                    if (text && sel.value) genres.push(text);
                });
                
                var filteredGenres = [...new Set(genres)].filter(g => g !== "Selecione..." && g !== "Selecione o Gênero");
                
                // Lógica de deduplicação inteligente: se o primeiro termo está contido no segundo, usa apenas o segundo
                var finalGenres = [];
                if (filteredGenres.length >= 2) {
                    var main = filteredGenres[0].toLowerCase();
                    var sub = filteredGenres[1].toLowerCase();
                    if (sub.includes(main)) {
                        finalGenres = [filteredGenres[1]];
                    } else {
                        finalGenres = filteredGenres;
                    }
                } else {
                    finalGenres = filteredGenres;
                }

                var genreDisplay = finalGenres.length > 0 ? finalGenres.join(' / ') : "Gênero Automático";
                document.querySelectorAll('.mockup-sync-genre').forEach(el => el.textContent = genreDisplay);

                // Compositores
                var composers = [];
                // Principal
                var primaryName = document.querySelector('#compositor-principal .composer-name-label')?.textContent.trim();
                if (primaryName) composers.push(primaryName);
                
                // Adicionais
                document.querySelectorAll('#partnersContainer .composer-name-label').forEach(el => {
                    var content = el.textContent.trim();
                    if (content && !composers.includes(content)) composers.push(content);
                });

                var composerDisplay = composers.length > 0 ? "Compositores: " + composers.join(', ') : "Compositores: {{ Auth::user()->display_name }}";
                document.querySelectorAll('.mockup-sync-composers').forEach(el => el.textContent = composerDisplay);
            }
        };

        // listeners para o mockup
        function initMusicaMockup() {
            var titleInput = document.querySelector('input[name="title"]');
            if (titleInput) {
                titleInput.addEventListener('input', () => MusicMockup.update());
            }
            
            // Gêneros (Select2 dispara change)
            $(document).on('change', '.main-genre-select, .sub-genre-select', () => MusicMockup.update());
            
            // Compositores (Observar mudanças no container)
            var partnersContainer = document.getElementById('partnersContainer');
            if (partnersContainer) {
                var composerObserver = new MutationObserver(() => MusicMockup.update());
                composerObserver.observe(partnersContainer, { childList: true, subtree: true });
            }
            
            // Inicializar primeira vez
            MusicMockup.update();
        }

        // Adicionar initMusicaMockup ao initMusicaNova
        var originalInitMusicaNova = initMusicaNova;
        initMusicaNova = function() {
            if (typeof originalInitMusicaNova === 'function') originalInitMusicaNova();
            initMusicaMockup();
        };

        // Chamar imediatamente para quando injetado via AJAX
        initMusicaNova();

        // ==========================================
        // ENGINE DE COMPOSITORES - Estilo LiberaFácil
        // ==========================================
        function initComposersSection() {
            var composerCount = 1; // índice para inputs hidden

            // Inicializar Select2 com busca Ajax de usuários da plataforma
            if (typeof $ !== 'undefined' && $.fn.select2) {
                $('#novo_compositor_nome').select2({
                    theme: 'default',
                    placeholder: 'Digite para buscar usuários...',
                    allowClear: true,
                    minimumInputLength: 2,
                    ajax: {
                        url: '/api/users/search',
                        dataType: 'json',
                        delay: 300,
                        data: params => ({ q: params.term }),
                        processResults: data => ({
                            results: (Array.isArray(data) ? data : []).map(u => ({
                                id: u.id,
                                text: u.nome_artistico || u.name,
                                name: u.name,
                                nome_artistico: u.nome_artistico,
                                photo: u.photo
                            }))
                        }),
                        cache: true
                    },
                    tags: true,
                    createTag: params => {
                        var term = $.trim(params.term);
                        if (!term) return null;
                        return { id: 'novo_' + term, text: term + ' (novo)', name: term };
                    },
                    templateResult: function(u) {
                        if (u.loading || !u.id) return $('<span>' + (u.text || '') + '</span>');
                        var photo = u.photo
                            ? `<img src="${u.photo}" style="width:32px;height:32px;border-radius:50%;object-fit:cover;margin-right:10px;flex-shrink:0;">`
                            : `<span style="width:32px;height:32px;border-radius:50%;background:#6366f1;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;margin-right:10px;flex-shrink:0;">${(u.text||'?')[0].toUpperCase()}</span>`;
                        return $(`<span style="display:flex;align-items:center;">${photo}<span><strong>${u.text}</strong>${u.nome_artistico && u.nome_artistico !== u.name ? '<br><small class="text-muted">' + u.name + '</small>' : ''}</span></span>`);
                    },
                    templateSelection: function(u) {
                        return u.text || u.id;
                    }
                });
            }

            // Helpers
            function getTotalPercentual() {
                var total = 0;
                document.querySelectorAll('.composer-percentage-badge').forEach(badge => {
                    total += parseFloat(badge.dataset.value || badge.textContent) || 0;
                });
                return total;
            }

            function recalcularIguais() {
                var items = document.querySelectorAll('.composer-item');
                var share = parseFloat((100 / items.length).toFixed(2));
                var somaAtribuida = 0;
                items.forEach((item, i) => {
                    var badge = item.querySelector('.composer-percentage-badge');
                    var shareInput = item.querySelector('.composer-share-input');
                    var valor = (i === items.length - 1) ? parseFloat((100 - somaAtribuida).toFixed(2)) : share;
                    somaAtribuida += valor;
                    if (badge) { badge.textContent = valor.toFixed(2) + '%'; badge.dataset.value = valor; }
                    if (shareInput) shareInput.value = valor.toFixed(2);
                });
                verificarTotalBadges();
            }

            function serializeComposers() {
                var items = document.querySelectorAll('#partnersContainer .composer-item');
                var container = document.getElementById('partnersContainer');
                // Remover inputs antigos de serialização dinâmica
                container.querySelectorAll('input[data-dyn]').forEach(el => el.remove());
                items.forEach((item, i) => {
                    if (i === 0) return; // o principal já tem seus hidden inputs
                    var badge = item.querySelector('.composer-percentage-badge');
                    var nameSpan = item.querySelector('.composer-name-label');
                    var idInp = item.querySelector('.composer-id-input');
                    var share = badge ? (badge.dataset.value || parseFloat(badge.textContent)) : 0;
                    var name = nameSpan ? nameSpan.textContent.trim() : '';
                    var uid = idInp ? idInp.value : '';
                    var mk = (n, v) => { var inp = document.createElement('input'); inp.type = 'hidden'; inp.name = n; inp.value = v; inp.dataset.dyn = '1'; container.appendChild(inp); };
                    mk(`composers[${i}][name]`, name);
                    mk(`composers[${i}][share]`, parseFloat(share).toFixed(2));
                    if (uid) mk(`composers[${i}][id]`, uid);
                });
            }

            function verificarTotalBadges() {
                var total = getTotalPercentual();
                var diff = Math.abs(total - 100);
                var isExact = diff < 0.02;
                var isOver = total > 100.01;
                var alertaEl = document.getElementById('alerta-excesso-percentual');
                var badgeEl = document.getElementById('valor-excedido-badge');

                if (isOver) {
                    alertaEl.classList.remove('d-none');
                    badgeEl.textContent = (total - 100).toFixed(2) + '%';
                    document.querySelectorAll('.composer-item').forEach(el => el.classList.add('borda-vermelha'));
                } else if (isExact) {
                    alertaEl.classList.add('d-none');
                    document.querySelectorAll('.composer-item').forEach(el => {
                        el.classList.remove('borda-vermelha');
                        el.classList.add('borda-verde-pisca');
                    });
                    setTimeout(() => document.querySelectorAll('.composer-item').forEach(el => el.classList.remove('borda-verde-pisca')), 2000);
                } else {
                    alertaEl.classList.add('d-none');
                    document.querySelectorAll('.composer-item').forEach(el => el.classList.remove('borda-vermelha'));
                }
                serializeComposers();
            }

            function badgeClickEdit(badge, shareInput) {
                if (badge.nextElementSibling && badge.nextElementSibling.classList.contains('badge-edit-group')) return;
                var currentVal = parseFloat(badge.dataset.value || badge.textContent) || 0;
                var group = document.createElement('div');
                group.className = 'input-group input-group-sm badge-edit-group';
                group.style.width = '150px';
                group.innerHTML = `
                    <button class="btn btn-primary px-2 btn-dec" type="button">-</button>
                    <input type="number" class="form-control form-control-sm text-center edit-perc" min="0" max="100" step="0.01" value="${currentVal.toFixed(2)}">
                    <button class="btn btn-primary px-2 btn-inc" type="button">+</button>
                `;
                badge.style.display = 'none';
                badge.after(group);
                var input = group.querySelector('.edit-perc');
                input.focus(); input.select();
                group.querySelector('.btn-dec').addEventListener('click', e => { e.stopPropagation(); input.value = Math.max(0, parseFloat(input.value) - 1).toFixed(2); verificarTotalBadges(); });
                group.querySelector('.btn-inc').addEventListener('click', e => { e.stopPropagation(); input.value = Math.min(100, parseFloat(input.value) + 1).toFixed(2); verificarTotalBadges(); });
                input.addEventListener('input', verificarTotalBadges);
                var finalizar = () => {
                    var val = Math.min(100, Math.max(0, parseFloat(input.value) || 0));
                    badge.textContent = val.toFixed(2) + '%'; badge.dataset.value = val;
                    if (shareInput) shareInput.value = val.toFixed(2);
                    badge.style.display = '';
                    group.remove();
                    verificarTotalBadges();
                };
                group.querySelectorAll('input,button').forEach(el => {
                    var t;
                    el.addEventListener('blur', () => { t = setTimeout(() => { if (!group.querySelector(':focus')) finalizar(); }, 200); });
                    el.addEventListener('focus', () => clearTimeout(t));
                });
                input.addEventListener('keypress', e => { if (e.key === 'Enter') finalizar(); });
            }

            // Ativar edição por clique nos badges do compositor principal
            var mainBadge = document.querySelector('#compositor-principal .composer-percentage-badge');
            var mainShareInput = document.querySelector('#compositor-principal .composer-share-input');
            if (mainBadge) mainBadge.addEventListener('click', () => {
                if (document.getElementById('percentuais_iguais_sim').checked) return;
                badgeClickEdit(mainBadge, mainShareInput);
            });

            // Toggle percentuais iguais
            document.querySelectorAll('input[name="percentuais_iguais"]').forEach(radio => {
                radio.addEventListener('change', () => {
                    var iguais = document.getElementById('percentuais_iguais_sim').checked;
                    document.getElementById('percentual-container').style.display = iguais ? 'none' : '';
                    if (iguais) recalcularIguais();
                    verificarTotalBadges();
                });
            });

            // Adicionar compositor
            document.getElementById('btn-add-compositor-music').addEventListener('click', () => {
                var selectEl = document.getElementById('novo_compositor_nome');
                var uid = '', name = '';
                if (typeof $ !== 'undefined' && $(selectEl).data('select2')) {
                    var data = $(selectEl).select2('data');
                    if (data && data[0]) { uid = data[0].id || ''; name = data[0].name || data[0].text || ''; }
                } else { name = selectEl.value; }
                if (name.startsWith('novo_')) name = name.substring(5);
                if (!name.trim()) { Swal.fire({ icon: 'warning', title: 'Campo vazio', text: 'Selecione ou informe o nome do compositor.', confirmButtonColor: '#6366f1' }); return; }

                var iguais = document.getElementById('percentuais_iguais_sim').checked;
                var share = 0;
                if (!iguais) {
                    share = parseFloat(document.getElementById('novo_compositor_percentual').value) || 0;
                    if (share <= 0 || share >= 100) { Swal.fire({ icon: 'warning', title: 'Percentual inválido', text: 'Informe um percentual entre 0.01 e 99.99.', confirmButtonColor: '#6366f1' }); return; }
                }

                var item = document.createElement('div');
                item.className = 'composer-item';
                item.innerHTML = `
                    <div class="flex-grow-1">
                        <strong>Compositor Adicional</strong>
                        <div class="d-flex justify-content-between align-items-center mt-2">
                            <span class="text-muted composer-name-label">${name}</span>
                            <div class="d-flex align-items-center gap-2">
                                <span class="composer-percentage-badge" data-value="${share}">${share.toFixed(2)}%</span>
                                <input type="hidden" class="composer-share-input" value="${share.toFixed(2)}">
                                ${uid ? `<input type="hidden" class="composer-id-input" value="${uid}">` : ''}
                                <button type="button" class="composer-remove-btn"><i class="fas fa-trash-alt"></i></button>
                            </div>
                        </div>
                    </div>
                `;
                document.getElementById('partnersContainer').appendChild(item);

                // Badge clicável
                var newBadge = item.querySelector('.composer-percentage-badge');
                var newShareInput = item.querySelector('.composer-share-input');
                newBadge.addEventListener('click', () => {
                    if (document.getElementById('percentuais_iguais_sim').checked) return;
                    badgeClickEdit(newBadge, newShareInput);
                });

                // Remover
                item.querySelector('.composer-remove-btn').addEventListener('click', () => {
                    item.remove();
                    if (document.getElementById('percentuais_iguais_sim').checked) recalcularIguais();
                    else verificarTotalBadges();
                });

                if (iguais) recalcularIguais();
                else verificarTotalBadges();

                // Limpar campos
                if (typeof $ !== 'undefined' && $(selectEl).data('select2')) $(selectEl).val(null).trigger('change');
                else selectEl.value = '';
                document.getElementById('novo_compositor_percentual').value = '';
            });
        }

        document.addEventListener('DOMContentLoaded', () => {
            if (document.getElementById('novo_compositor_nome')) {
                initComposersSection();
            }

            // --- Submissão AJAX do Formulário ---
            var musicForm = document.getElementById('musicForm');
            if (musicForm) {
                musicForm.addEventListener('submit', function(e) {
                    e.preventDefault();

                    var submitBtn = musicForm.querySelector('button[type="submit"]');
                    var originalBtnContent = submitBtn.innerHTML;
                    
                    // Bloquear botão
                    submitBtn.disabled = true;

                    // Mostrar Loader com Progresso via SweetAlert2
                    Swal.fire({
                        title: 'Enviando sua Obra...',
                        html: `
                            <div class="mt-3">
                                <div class="progress mb-3" style="height: 10px; border-radius: 5px;">
                                    <div id="upload-progress-bar" class="progress-bar progress-bar-striped progress-bar-animated bg-primary" role="progressbar" style="width: 0%"></div>
                                </div>
                                <p id="upload-progress-text" class="text-muted small">Preparando arquivos... 0%</p>
                                <p class="mt-2 text-muted xsmall">Não feche ou recarregue a página até concluir.</p>
                            </div>
                        `,
                        allowOutsideClick: false,
                        showConfirmButton: false,
                        customClass: {
                            popup: 'swal2-standard-rounded'
                        }
                    });

                    var formData = new FormData(this);
                    var xhr = new XMLHttpRequest();

                    // Monitorar Progresso
                    xhr.upload.addEventListener('progress', function(e) {
                        if (e.lengthComputable) {
                            var percent = Math.round((e.loaded / e.total) * 100);
                            var progressBar = document.getElementById('upload-progress-bar');
                            var progressText = document.getElementById('upload-progress-text');
                            
                            if (progressBar) progressBar.style.width = percent + '%';
                            if (progressText) progressText.innerText = `Enviando arquivos... ${percent}%`;
                        }
                    });

                    xhr.onreadystatechange = function() {
                        if (xhr.readyState === 4) {
                            submitBtn.disabled = false;
                            
                            try {
                                var response = JSON.parse(xhr.responseText);
                                
                                if (xhr.status === 200 || xhr.status === 201) {
                                    if (response.success) {
                                        Swal.fire({
                                            icon: 'success',
                                            title: 'Sucesso!',
                                            text: response.message || 'Música cadastrada com sucesso.',
                                            timer: 2000,
                                            showConfirmButton: false,
                                            customClass: { popup: 'swal2-standard-rounded' }
                                        }).then(() => {
                                            if (response.redirect) {
                                                if (typeof window.navigate === 'function') {
                                                    window.navigate(response.redirect, 'musicas');
                                                } else {
                                                    window.location.href = response.redirect;
                                                }
                                            }
                                        });
                                    }
                                } else if (xhr.status === 422) {
                                    // Erros de Validação do Laravel
                                    var errorMsg = 'Verifique os campos do formulário:<br><br>';
                                    if (response.errors) {
                                        Object.values(response.errors).forEach(errs => {
                                            errs.forEach(e => errorMsg += `- ${e}<br>`);
                                        });
                                    } else {
                                        errorMsg = response.message || 'Dados inválidos.';
                                    }
                                    
                                    Swal.fire({
                                        icon: 'warning',
                                        title: 'Atenção',
                                        html: `<div class="text-start small">${errorMsg}</div>`,
                                        customClass: { popup: 'swal2-standard-rounded' }
                                    });
                                } else {
                                    Swal.fire({
                                        icon: 'error',
                                        title: 'Ops!',
                                        text: response.message || 'Ocorreu um erro ao salvar a música.',
                                        customClass: { popup: 'swal2-standard-rounded' }
                                    });
                                }
                            } catch (e) {
                                Swal.fire({
                                    icon: 'error',
                                    title: 'Erro Técnico',
                                    text: 'O servidor retornou uma resposta inválida.',
                                    customClass: { popup: 'swal2-standard-rounded' }
                                });
                            }
                        }
                    };

                    xhr.onerror = function() {
                        submitBtn.disabled = false;
                        Swal.fire({
                            icon: 'error',
                            title: 'Erro de Conexão',
                            text: 'Não foi possível completar o envio. Verifique sua conexão.',
                            customClass: { popup: 'swal2-standard-rounded' }
                        });
                    };

                    xhr.open('POST', this.action, true);
                    xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
                    xhr.send(formData);
                });
            }
        })();
    </script>
