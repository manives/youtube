<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Sacadeiro — HitMaker & LiberaFácil</title>
    <meta name="csrf-token" content="{{ csrf_token() }}">

    {{-- Bootstrap + Fonts + Icons --}}
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800&family=Montserrat:wght@700;800&family=Outfit:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/animate.css/4.1.1/animate.min.css"/>

    <style>
        :root {
            --primary: #7c3aed;
            --primary-dk: #6d28d9;
            --secondary: #db2777;
            --bg-grad: linear-gradient(135deg, #7c3aed 0%, #db2777 100%);
            --shadow: 0 12px 40px rgba(124, 58, 237, 0.15);
        }

        body {
            font-family: 'Poppins', sans-serif;
            background: {{ request('embed') ? 'transparent' : '#f8fafc' }};
            min-height: 100vh;
            color: #1e293b;
        }

        .sacadeiro-container {
            max-width: 1100px;
            margin: 0 auto;
            padding: {{ request('embed') ? '1rem' : '3rem 1rem' }};
        }

        .header-section {
            text-align: center;
            margin-bottom: 3rem;
            {{ request('embed') ? 'display: none;' : '' }}
        }

        .header-section h1 {
            font-family: 'Outfit', sans-serif;
            font-weight: 900;
            font-size: 3rem;
            background: var(--bg-grad);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            margin-bottom: 10px;
        }

        .header-section p {
            color: #64748b;
            font-size: 1.1rem;
        }

        /* --- Analysis Card --- */
        .glass-card {
            background: #fff;
            border-radius: 28px;
            padding: 2.5rem;
            box-shadow: var(--shadow);
            border: 1px solid rgba(255, 255, 255, 0.8);
            margin-bottom: 2rem;
            position: relative;
            overflow: hidden;
        }

        .lyrics-textarea {
            width: 100%;
            height: 250px;
            border: 2px solid #e2e8f0;
            border-radius: 20px;
            padding: 1.5rem;
            font-size: 1.05rem;
            resize: none;
            transition: all 0.3s ease;
            font-family: 'Poppins', sans-serif;
            background: #fcfcfc;
        }

        .lyrics-textarea:focus {
            outline: none;
            border-color: var(--primary);
            box-shadow: 0 0 0 5px rgba(124, 58, 237, 0.1);
            background: #fff;
        }

        .btn-analyze {
            background: var(--bg-grad);
            color: #fff;
            border: none;
            border-radius: 50px;
            padding: 1rem 3rem;
            font-weight: 800;
            font-size: 1.2rem;
            font-family: 'Outfit', sans-serif;
            cursor: pointer;
            transition: all 0.3s ease;
            box-shadow: 0 10px 25px rgba(124, 58, 237, 0.3);
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 12px;
            margin: 1.5rem auto 0;
        }

        .btn-analyze:hover {
            transform: translateY(-3px);
            box-shadow: 0 15px 35px rgba(124, 58, 237, 0.4);
        }

        .btn-analyze:active {
            transform: scale(0.96);
        }

        /* --- Results Area --- */
        .results-area {
            display: none;
            margin-top: 3rem;
        }

        .result-card {
            background: #fff;
            border-radius: 24px;
            padding: 1.5rem;
            margin-bottom: 1.5rem;
            border-left: 8px solid var(--primary);
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.05);
            transition: all 0.3s ease;
            position: relative;
        }

        .result-card:hover {
            transform: translateX(10px);
            box-shadow: 0 15px 40px rgba(0, 0, 0, 0.08);
        }

        .sacada-text {
            font-family: 'Outfit', sans-serif;
            font-weight: 700;
            font-size: 1.25rem;
            color: #1e293b;
            margin-bottom: 8px;
            line-height: 1.3;
        }

        .sacada-meta {
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
            margin-bottom: 12px;
        }

        .badge-premium {
            padding: 5px 12px;
            border-radius: 50px;
            font-size: 0.75rem;
            font-weight: 700;
            text-transform: uppercase;
        }

        .badge-cat { background: #f1f5f9; color: #64748b; }
        .badge-impact-muito-forte { background: #fee2e2; color: #ef4444; }
        .badge-impact-forte { background: #ffedd5; color: #f59e0b; }
        .badge-impact-media { background: #f0fdf4; color: #10b981; }

        .sacada-explanation {
            font-size: 0.95rem;
            color: #475569;
            margin-bottom: 10px;
        }

        .sacada-reacao {
            font-style: italic;
            color: var(--secondary);
            font-size: 0.9rem;
            font-weight: 600;
        }

        /* --- Loading --- */
        .loader-wrapper {
            display: none;
            text-align: center;
            padding: 2rem;
        }

        .magic-loader {
            width: 80px;
            height: 80px;
            border-radius: 50%;
            display: inline-block;
            position: relative;
            border: 3px solid;
            border-color: var(--primary) transparent var(--secondary) transparent;
            box-sizing: border-box;
            animation: rotation 1s linear infinite;
        }
        .magic-loader::after,
        .magic-loader::before {
            content: '';  
            box-sizing: border-box;
            position: absolute;
            left: 0;
            right: 0;
            top: 0;
            bottom: 0;
            margin: auto;
            border: 3px solid;
            border-color: transparent var(--secondary) transparent var(--primary);
            width: 60px;
            height: 60px;
            border-radius: 50%;
            animation: rotationBack 0.5s linear infinite;
            transform-origin: center center;
        }
        .magic-loader::before {
            width: 40px;
            height: 40px;
            border-color: var(--primary) #FFF transparent transparent;
            animation: rotation 1.5s linear infinite;
        }

        @keyframes rotation { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } } 
        @keyframes rotationBack { 0% { transform: rotate(0deg); } 100% { transform: rotate(-360deg); } }

        /* Responsive */
        @media (max-width: 768px) {
            .sacadeiro-container { padding: 2rem 1rem; }
            .header-section h1 { font-size: 2.2rem; }
            .glass-card { padding: 1.5rem; }
        }

        .empty-state {
            text-align: center;
            padding: 3rem;
            color: #94a3b8;
        }
        .empty-state i { font-size: 4rem; margin-bottom: 1rem; opacity: 0.2; }

        /* --- History Section --- */
        .history-section {
            margin-top: 4rem;
            border-top: 2px solid #e2e8f0;
            padding-top: 3rem;
        }

        .history-title {
            font-family: 'Outfit', sans-serif;
            font-weight: 800;
            margin-bottom: 2rem;
            color: #1e293b;
            display: flex;
            align-items: center;
            gap: 12px;
        }

        .history-card {
            background: #fff;
            border-radius: 20px;
            padding: 1.25rem;
            margin-bottom: 1rem;
            border: 1px solid #e2e8f0;
            transition: all 0.3s ease;
            cursor: pointer;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }

        .history-card:hover {
            border-color: var(--primary);
            box-shadow: 0 5px 15px rgba(124, 58, 237, 0.05);
            transform: translateY(-2px);
        }

        .history-info h5 {
            font-size: 1rem;
            font-weight: 700;
            margin-bottom: 4px;
            color: #334155;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            max-width: 400px;
        }

        .history-date {
            font-size: 0.8rem;
            color: #94a3b8;
        }

        .status-badge {
            font-size: 0.7rem;
            font-weight: 700;
            padding: 4px 10px;
            border-radius: 50px;
            text-transform: uppercase;
        }

        .status-completed { background: #dcfce7; color: #166534; }
        .status-processing { background: #fef9c3; color: #854d0e; }
        .status-failed { background: #fee2e2; color: #991b1b; }

        .btn-view-result {
            color: var(--primary);
            background: none;
            border: none;
            font-weight: 700;
            font-size: 0.9rem;
        }

        /* --- UI Refinements --- */
        .sacadeiro-nav {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 1.5rem;
            gap: 15px;
        }

        .sacadeiro-logo {
            height: 35px;
            width: auto;
            transition: transform 0.3s ease;
        }

        .sacadeiro-logo:hover {
            transform: scale(1.05);
        }

        .btn-nav-history {
            background: #fff;
            border: 1px solid #e2e8f0;
            padding: 8px 18px;
            border-radius: 50px;
            font-size: 0.85rem;
            font-weight: 600;
            color: #64748b;
            transition: all 0.3s ease;
            box-shadow: 0 4px 12px rgba(0,0,0,0.03);
        }

        .btn-nav-history:hover {
            border-color: var(--primary);
            color: var(--primary);
            transform: translateY(-2px);
        }

        /* Modal Search */
        .modal-search-wrapper {
            position: relative;
            margin-bottom: 20px;
        }

        .modal-search-wrapper i {
            position: absolute;
            left: 15px;
            top: 50%;
            transform: translateY(-50%);
            color: #94a3b8;
        }

        .modal-search-input {
            width: 100%;
            padding: 12px 15px 12px 40px;
            border: 1px solid #e2e8f0;
            border-radius: 14px;
            font-size: 0.9rem;
            transition: all 0.3s ease;
        }

        .modal-search-input:focus {
            outline: none;
            border-color: var(--primary);
            box-shadow: 0 0 0 4px rgba(124, 58, 237, 0.08);
        }

        .modal-content {
            border: none;
            border-radius: 24px;
            box-shadow: 0 20px 50px rgba(0,0,0,0.1);
        }

        .modal-header {
            border-bottom: 1px solid #f1f5f9;
            padding: 1.5rem 2rem;
        }

        .modal-title {
            font-family: 'Outfit', sans-serif;
            font-weight: 800;
        }

        /* --- Result Filters --- */
        .results-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 2rem;
            flex-wrap: wrap;
            gap: 15px;
        }

        .filter-dropdown {
            position: relative;
            display: inline-block;
        }

        .btn-filter-toggle {
            background: #fff;
            border: 1px solid #e2e8f0;
            padding: 8px 20px;
            border-radius: 50px;
            font-size: 0.85rem;
            font-weight: 700;
            color: #1e293b;
            display: flex;
            align-items: center;
            gap: 8px;
            transition: all 0.3s ease;
        }

        .btn-filter-toggle:hover {
            border-color: var(--primary);
            box-shadow: 0 4px 15px rgba(124, 58, 237, 0.1);
        }

        .dropdown-menu-filter {
            border: none;
            border-radius: 18px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.1);
            padding: 15px;
            min-width: 250px;
            background: rgba(255, 255, 255, 0.95);
            backdrop-filter: blur(10px);
            margin-top: 10px !important;
        }

        .filter-option {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 8px 10px;
            border-radius: 10px;
            cursor: pointer;
            transition: background 0.2s;
            user-select: none;
        }

        .filter-option:hover {
            background: #f1f5f9;
        }

        .filter-option input {
            cursor: pointer;
            accent-color: var(--primary);
            width: 18px;
            height: 18px;
        }

        .filter-option label {
            cursor: pointer;
            font-size: 0.9rem;
            font-weight: 500;
            color: #475569;
            margin: 0;
            flex: 1;
        }

        .section-hidden {
            display: none !important;
        }
    </style>
</head>
<body>

    <div class="sacadeiro-container">
        <header class="header-section animate__animated animate__fadeIn">
            <h1>Sacadeiro</h1>
            <p>Descubra as "sacadas" geniais da sua letra e saiba por que elas funcionam.</p>
        </header>

        <div class="sacadeiro-nav animate__animated animate__fadeIn">
            <img src="{{ asset('images/sacadeiro/logo-sacadeiro.svg') }}" alt="Sacadeiro" class="sacadeiro-logo">
            <button class="btn-nav-history" data-bs-toggle="modal" data-bs-target="#historyModal">
                <i class="fas fa-history me-1"></i> Histórico de Análises
            </button>
        </div>

        <section class="glass-card animate__animated animate__fadeInUp">
            <textarea id="lyricsInput" class="lyrics-textarea" placeholder="Cole aqui a letra da sua música para análise..."></textarea>
            
            <div id="loaderArea" class="loader-wrapper">
                <span class="magic-loader"></span>
                <p class="mt-3 fw-bold text-primary">Analisando sua letra com inteligência musical...</p>
                <p class="text-muted small">Isso pode levar alguns segundos.</p>
            </div>

            <button id="btnAnalyze" class="btn-analyze">
                <i class="fas fa-wand-magic-sparkles"></i> Analisar Sacadas (-{{ $cost }} Crédito{{ $cost > 1 ? 's' : '' }})
            </button>
        </section>

        <section id="resultsSection" class="results-area">
            <div class="results-header">
                <h3 class="mb-0 fw-bold" style="font-family: 'Outfit';">Resultado da Análise</h3>
                
                <div class="dropdown filter-dropdown">
                    <button class="btn-filter-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false">
                        <i class="fas fa-sliders-h"></i> Filtros de Exibição
                    </button>
                    <div class="dropdown-menu dropdown-menu-end dropdown-menu-filter" onclick="event.stopPropagation()">
                        <div class="filter-option">
                            <input type="checkbox" id="filter-sacada" checked disabled>
                            <label for="filter-sacada">Somente Sacada</label>
                        </div>
                        <div class="filter-option">
                            <input type="checkbox" id="filter-classificacao" checked onchange="toggleCardSection('sacada-meta', this.checked)">
                            <label for="filter-classificacao">Classificação</label>
                        </div>
                        <div class="filter-option">
                            <input type="checkbox" id="filter-porque" checked onchange="toggleCardSection('sacada-explanation', this.checked)">
                            <label for="filter-porque">Porque Funciona</label>
                        </div>
                        <div class="filter-option">
                            <input type="checkbox" id="filter-reacao" checked onchange="toggleCardSection('sacada-reacao', this.checked)">
                            <label for="filter-reacao">Expectativa Sentimental</label>
                        </div>
                    </div>
                </div>
            </div>
            <div id="resultsList"></div>
        </section>
    </div>

    <!-- Modal de Histórico -->
    <div class="modal fade" id="historyModal" tabindex="-1" aria-labelledby="historyModalLabel" aria-hidden="true">
        <div class="modal-dialog modal-lg modal-dialog-centered">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title" id="historyModalLabel">Sua Galeria de Sacadas</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body p-4">
                    <div class="modal-search-wrapper">
                        <i class="fas fa-search"></i>
                        <input type="text" id="historySearch" class="modal-search-input" placeholder="Buscar em suas letras processadas...">
                    </div>

                    <div id="historyListModal">
                        @forelse($history as $item)
                        <div class="history-card" onclick="viewHistoryItem({{ $item->id }})" data-search="{{ strtolower($item->lyrics) }}">
                            <div class="history-info">
                                <h5>{{ Str::limit($item->lyrics, 60) }}</h5>
                                <span class="history-date">
                                    <i class="far fa-calendar-alt me-1"></i> {{ $item->created_at->format('d/m/Y H:i') }}
                                </span>
                            </div>
                            <div class="history-status">
                                @if($item->status == 'completed')
                                    <span class="status-badge status-completed">Concluído</span>
                                    <button class="btn-view-result ms-2">Ver <i class="fas fa-chevron-right ms-1"></i></button>
                                @elseif($item->status == 'processing' || $item->status == 'pending')
                                    <span class="status-badge status-processing">Processando...</span>
                                @else
                                    <span class="status-badge status-failed">Falhou</span>
                                @endif
                            </div>
                        </div>
                        @empty
                        <div class="empty-state">
                            <i class="fas fa-ghost"></i>
                            <h4>Nada por aqui ainda</h4>
                            <p>Suas análises aparecerão nesta galeria.</p>
                        </div>
                        @endforelse
                    </div>
                </div>
            </div>
        </div>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
    <script>
        document.getElementById('btnAnalyze').addEventListener('click', async function() {
            const lyrics = document.getElementById('lyricsInput').value.trim();
            const btn = this;
            const loaderArea = document.getElementById('loaderArea');
            const resultsSection = document.getElementById('resultsSection');
            const resultsList = document.getElementById('resultsList');

            if (lyrics.length < 20 && !lyrics.toUpperCase().includes('DEBUG')) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Letra muito curta',
                    text: 'Por favor, insira pelo menos 20 caracteres para uma análise consistente.',
                    confirmButtonColor: '#7c3aed'
                });
                return;
            }

            // UI State: Loading
            btn.style.display = 'none';
            loaderArea.style.display = 'block';
            resultsSection.style.display = 'none';
            resultsList.innerHTML = '';

            console.log('[Sacadeiro] Iniciando análise em segundo plano...');

            try {
                const response = await fetch('{{ route('sacadeiro.analyze') }}', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRF-TOKEN': '{{ csrf_token() }}'
                    },
                    body: JSON.stringify({ lyrics: lyrics })
                });

                if (response.status === 402) {
                    const errorData = await response.json();
                    Swal.fire({
                        icon: 'info',
                        title: 'Créditos Insuficientes',
                        text: errorData.message || 'Você não possui créditos suficientes para esta análise.',
                        confirmButtonText: 'Adquirir Créditos',
                        showCancelButton: true,
                        cancelButtonText: 'Depois',
                        confirmButtonColor: '#7c3aed'
                    }).then((result) => {
                        if (result.isConfirmed) {
                            window.location.href = '{{ route('minha-conta.extrato') }}#recharge';
                        }
                    });
                    btn.style.display = 'flex';
                    loaderArea.style.display = 'none';
                    return;
                }

                const data = await response.json();

                if (data.success) {
                    startPolling(data.analysis_id);
                } else {
                    throw new Error(data.message || 'Erro ao iniciar análise.');
                }

            } catch (err) {
                console.error('[Sacadeiro] Erro detectado:', err);
                Swal.fire({
                    icon: 'error',
                    title: 'Ops!',
                    text: err.message,
                    confirmButtonColor: '#ef4444'
                });
                btn.style.display = 'flex';
                loaderArea.style.display = 'none';
            }
        });

        async function startPolling(id) {
            const loaderArea = document.getElementById('loaderArea');
            const statusText = loaderArea.querySelector('.text-primary');
            const subText = loaderArea.querySelector('.text-muted');

            // Mensagem amigável de backup/espera
            statusText.innerText = "Sua letra está na fila de processamento...";
            subText.innerHTML = "Estamos preparando o palco. <br><strong>Você pode navegar por outras páginas se desejar, o resultado ficará salvo no seu histórico!</strong>";

            let attempts = 0;
            const maxAttempts = 40; // ~3 minutos (5s * 40)

            const pollInterval = setInterval(async () => {
                attempts++;
                
                try {
                    const response = await fetch(`/sacadeiro/status/${id}`);
                    const data = await response.json();

                    console.log(`[Sacadeiro] Polling status: ${data.status}`);

                    if (data.status === 'completed') {
                        clearInterval(pollInterval);
                        renderResults(data.result);
                        finishUI();
                    } else if (data.status === 'failed') {
                        clearInterval(pollInterval);
                        throw new Error(data.error || 'A análise falhou no servidor.');
                    } else if (attempts > 5) {
                        statusText.innerText = "O palco está demorando um pouco, mas estamos nela!";
                        subText.innerText = "A IA está buscando as sacadas mais profundas... Aguarde mais um pouco.";
                    }

                    if (attempts >= maxAttempts) {
                        clearInterval(pollInterval);
                        Swal.fire({
                            title: 'Continuamos trabalhando!',
                            text: 'Sua análise está demorando mais que o comum. Não se preocupe, ela continuará processando e você poderá vê-la no seu Histórico em instantes.',
                            icon: 'info'
                        });
                        finishUI();
                    }

                } catch (err) {
                    clearInterval(pollInterval);
                    Swal.fire({ icon: 'error', title: 'Erro no Polling', text: err.message });
                    finishUI();
                }
            }, 5000);
        }

        function finishUI() {
            document.getElementById('btnAnalyze').style.display = 'flex';
            document.getElementById('loaderArea').style.display = 'none';
        }

        async function viewHistoryItem(id) {
            // Se o histórico estiver aberto em um modal, fecha ele primeiro (opcional mas bom UX)
            const modalEl = document.getElementById('historyModal');
            const modal = bootstrap.Modal.getInstance(modalEl);
            if (modal) modal.hide();

            Swal.fire({
                title: 'Carregando sacada...',
                allowOutsideClick: false,
                didOpen: () => { Swal.showLoading(); }
            });

            try {
                const response = await fetch(`/sacadeiro/status/${id}`);
                const data = await response.json();
                Swal.close();

                if (data.status === 'completed') {
                    document.getElementById('lyricsInput').value = data.lyrics;
                    renderResults(data.result);
                } else if (data.status === 'processing' || data.status === 'pending') {
                    Swal.fire('Ainda processando', 'Esta análise ainda não terminou. Volte em alguns segundos!', 'info');
                } else {
                    Swal.fire('Falhou', 'Infelizmente esta análise não pôde ser concluída.', 'error');
                }
            } catch (err) {
                Swal.fire('Erro', 'Não foi possível carregar esta análise.', 'error');
            }
        }

        function renderResults(sacadas) {
            const resultsSection = document.getElementById('resultsSection');
            const resultsList = document.getElementById('resultsList');
            
            // Filtros atuais
            const showClass = document.getElementById('filter-classificacao').checked;
            const showPorque = document.getElementById('filter-porque').checked;
            const showReacao = document.getElementById('filter-reacao').checked;

            if (!sacadas || sacadas.length === 0) {
                resultsList.innerHTML = `
                    <div class="empty-state animate__animated animate__fadeIn">
                        <i class="fas fa-ghost"></i>
                        <h4>Nenhuma sacada encontrada</h4>
                        <p>A letra parece ser direta ou genérica. Tente adicionar mais metáforas ou viradas na história.</p>
                    </div>
                `;
            } else {
                resultsList.innerHTML = ''; // Limpa para evitar duplicatas
                sacadas.forEach((item, index) => {
                    const impactClass = item.impacto.toLowerCase().replace(' ', '-');
                    const card = document.createElement('div');
                    card.className = `result-card animate__animated animate__fadeInUp`;
                    card.style.animationDelay = `${index * 0.1}s`;

                    card.innerHTML = `
                        <div class="sacada-text">"${item.sacada}"</div>
                        <div class="sacada-meta ${showClass ? '' : 'section-hidden'}">
                            <span class="badge-premium badge-cat">${item.classificacao}</span>
                            <span class="badge-premium badge-impact-${impactClass}">Impacto: ${item.impacto}</span>
                            <span class="badge-premium" style="background: rgba(124,58,237,0.1); color: var(--primary);">Memorização: ${item.memorizacao}/10</span>
                        </div>
                        <div class="sacada-explanation ${showPorque ? '' : 'section-hidden'}">
                            <strong>Por que funciona:</strong> ${item.porque}
                        </div>
                        <div class="sacada-reacao ${showReacao ? '' : 'section-hidden'}">
                            <i class="fas fa-heart me-1"></i> ${item.reacao}
                        </div>
                    `;
                    resultsList.appendChild(card);
                });
            }

            resultsSection.style.display = 'block';
            resultsSection.scrollIntoView({ behavior: 'smooth' });
        }

        function toggleCardSection(className, show) {
            const sections = document.querySelectorAll(`.${className}`);
            sections.forEach(sec => {
                if (show) {
                    sec.classList.remove('section-hidden');
                } else {
                    sec.classList.add('section-hidden');
                }
            });
        }

        // Search Logic for History
        document.getElementById('historySearch').addEventListener('input', function(e) {
            const term = e.target.value.toLowerCase().trim();
            const cards = document.querySelectorAll('#historyListModal .history-card');

            cards.forEach(card => {
                const lyrics = card.getAttribute('data-search') || '';
                if (lyrics.includes(term)) {
                    card.style.display = 'flex';
                } else {
                    card.style.display = 'none';
                }
            });
        });
    </script>
</body>
</html>
