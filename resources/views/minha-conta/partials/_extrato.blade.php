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

    .transaction-card {
        background: white;
        border-radius: 16px;
        box-shadow: var(--shadow);
        overflow: hidden;
        margin-bottom: 1rem;
        border-left: 5px solid transparent;
        transition: transform 0.2s;
    }
    .transaction-card:hover { transform: translateX(5px); }
    .type-debit { border-left-color: var(--danger); }
    .type-credit { border-left-color: var(--success); }

    .card-body { padding: 1.25rem; display: flex; align-items: center; justify-content: space-between; }
    
    .txn-info { display: flex; align-items: center; gap: 1rem; flex: 1; }
    .txn-icon {
        width: 48px; height: 48px;
        border-radius: 12px;
        display: flex; align-items: center; justify-content: center;
        font-size: 1.2rem;
        flex-shrink: 0;
    }
    .icon-debit { background: rgba(240,74,77,.1); color: var(--danger); }
    .icon-credit { background: rgba(92,186,125,.1); color: var(--success); }

    .txn-details h6 { margin: 0; font-weight: 700; color: #1a1f4b; font-family: 'Outfit', sans-serif !important; }
    .txn-details span { font-size: 0.8rem; color: #8890b5; }
    
    .txn-amount { font-family: 'Montserrat', sans-serif; font-weight: 800; font-size: 1.1rem; min-width: 100px; text-align: right; }
    .amt-debit { color: var(--danger); }
    .amt-credit { color: var(--success); }

    .badge-cat {
        font-size: 0.65rem;
        text-transform: uppercase;
        padding: 3px 8px;
        border-radius: 50px;
        font-weight: 700;
        margin-left: 8px;
    }
    .bg-storage_fee { background: #eee; color: #666; }
    .bg-video_generation { background: #e0f2fe; color: #0369a1; }
    .bg-contract_generation { background: #fdf2f8; color: #be185d; }
    .bg-sacadeiro { background: #f5f3ff; color: #7c3aed; }
    .bg-recharge { background: #f0fdf4; color: #15803d; }

    .empty-state {
        text-align: center;
        padding: 4rem 2rem;
        background: white;
        border-radius: 24px;
        box-shadow: var(--shadow);
        margin-top: 2rem;
    }

    .balance-card {
        background: white;
        padding: 1.5rem;
        border-radius: 16px;
        box-shadow: var(--shadow);
        margin-bottom: 30px;
        display: flex;
        align-items: center;
        justify-content: space-between;
    }
    .balance-info h4 { margin: 0; color: #8890b5; font-size: 0.9rem; font-weight: 600; }
    .balance-info h2 { margin: 0; color: var(--primary); font-family: 'Montserrat', sans-serif; font-weight: 800; }
    
    .filter-bar {
        background: rgba(255,255,255,0.6);
        backdrop-filter: blur(10px);
        padding: 1rem;
        border-radius: 12px;
        margin-bottom: 1rem;
        border: 1px solid white;
    }

    .filter-bar .form-control, .filter-bar .form-select {
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        font-size: 0.85rem;
        padding: 0.4rem 0.75rem;
    }

    .filter-bar .form-control:focus, .filter-bar .form-select:focus {
        border-color: var(--primary);
        box-shadow: 0 0 0 3px rgba(67,82,175,0.1);
    }
    
    .btn-filter-toggle {
        display: none;
        width: 100%;
        background: white;
        border: 1px solid #e2e8f0;
        padding: 10px;
        border-radius: 12px;
        font-size: 0.85rem;
        font-weight: 600;
        color: var(--primary);
        margin-bottom: 1rem;
        align-items: center;
        justify-content: center;
        gap: 8px;
        box-shadow: 0 2px 8px rgba(0,0,0,0.05);
    }

    @media (max-width: 768px) {
        .btn-filter-toggle { display: flex; }
        .filter-bar { padding: 0.75rem; }
    }

    .loader-overlay {
        position: fixed;
        top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(255, 255, 255, 0.8);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        z-index: 9999;
        display: none;
        align-items: center;
        justify-content: center;
        flex-direction: column;
        text-align: center;
        animation: fadeIn 0.3s ease;
    }
    .loader-card {
        background: white;
        padding: 3rem;
        border-radius: 32px;
        box-shadow: 0 25px 60px rgba(67,82,175,0.15);
        max-width: 90%;
    }
    .loader-spinner {
        width: 64px; height: 64px;
        border: 6px solid rgba(67,82,175,0.08);
        border-top-color: var(--primary);
        border-radius: 50%;
        animation: spin 1s cubic-bezier(0.68, -0.55, 0.27, 1.55) infinite;
        margin: 0 auto 1.5rem;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
</style>

<div class="balance-card">
    <div class="balance-info">
        <h4>Saldo Atual</h4>
        <h2>{{ $user->credits }} <span>Créditos</span> <i class="fas fa-circle-notch fa-spin ms-2" id="balanceLoader" style="display: none; font-size: 1.2rem; color: var(--primary); vertical-align: middle; transition: opacity 0.3s;"></i></h2>
    </div>
    <i class="fas fa-coins fa-3x text-primary opacity-25"></i>
</div>

<button class="btn-filter-toggle shadow-sm" type="button" data-bs-toggle="collapse" data-bs-target="#filtersCollapse" aria-expanded="false">
    <i class="fas fa-filter"></i> {{ request()->filled('start_date') || request()->filled('type') && request('type') !== 'all' ? 'Filtros Ativos' : 'Filtrar Lançamentos' }}
    <i class="fas fa-chevron-down ms-auto opacity-50"></i>
</button>

<div class="collapse d-md-block {{ request()->filled('start_date') || request()->filled('type') && request('type') !== 'all' ? 'show' : '' }}" id="filtersCollapse">
    <div class="filter-bar shadow-sm">
        <form action="{{ route('minha-conta.extrato') }}" method="GET" class="row g-2 align-items-end" onsubmit="return handleExtratoFilter(this, event)">
            <div class="col-6 col-md-2">
                <label class="form-label small fw-bold text-muted mb-1">De:</label>
                <input type="date" name="start_date" class="form-control" value="{{ request('start_date') }}">
            </div>
            <div class="col-6 col-md-2">
                <label class="form-label small fw-bold text-muted mb-1">Até:</label>
                <input type="date" name="end_date" class="form-control" value="{{ request('end_date') }}">
            </div>
            <div class="col-6 col-md-2">
                <label class="form-label small fw-bold text-muted mb-1">Tipo:</label>
                <select name="type" class="form-select">
                    <option value="all">Todos</option>
                    <option value="credit" {{ request('type') == 'credit' ? 'selected' : '' }}>Entradas</option>
                    <option value="debit" {{ request('type') == 'debit' ? 'selected' : '' }}>Saídas</option>
                </select>
            </div>
            <div class="col-6 col-md-2">
                <label class="form-label small fw-bold text-muted mb-1">Sistema:</label>
                <select name="system" class="form-select">
                    <option value="all">Todos</option>
                    <option value="hitmaker" {{ request('system') == 'hitmaker' ? 'selected' : '' }}>Hitmaker</option>
                    <option value="liberafacil" {{ request('system') == 'liberafacil' ? 'selected' : '' }}>LiberaFácil</option>
                    <option value="sacadeiro" {{ request('system') == 'sacadeiro' ? 'selected' : '' }}>Sacadeiro</option>
                </select>
            </div>
            <div class="col-8 col-md-2">
                <button type="submit" class="btn btn-primary w-100 rounded-pill fw-bold">
                    <i class="fas fa-search me-1"></i>Filtrar
                </button>
            </div>
            <div class="col-4 col-md-2 d-flex gap-2 justify-content-end">
                <a href="{{ route('minha-conta.extrato.pdf', request()->all()) }}" target="_blank" class="btn btn-outline-danger shadow-sm rounded-circle d-flex align-items-center justify-content-center" style="width: 38px; height: 38px;" title="Exportar PDF">
                    <i class="fas fa-file-pdf"></i>
                </a>
                <a href="{{ route('minha-conta.extrato.csv', request()->all()) }}" target="_blank" class="btn btn-outline-success shadow-sm rounded-circle d-flex align-items-center justify-content-center" style="width: 38px; height: 38px;" title="Exportar Excel">
                    <i class="fas fa-file-excel"></i>
                </a>
            </div>
        </form>
    </div>
</div>

<div class="mt-4">
    @if($transactions->count() > 0)
        <div class="txn-list">
            @foreach($transactions as $txn)
                <div class="transaction-card type-{{ $txn->type }}">
                    <div class="card-body">
                        <div class="txn-info">
                            <div class="txn-icon icon-{{ $txn->type }}">
                                <i class="fas {{ $txn->type === 'debit' ? 'fa-minus-circle' : 'fa-plus-circle' }}"></i>
                            </div>
                            <div class="txn-details">
                                <h6>
                                    {{ $txn->description }}
                                    @if($txn->category === 'recharge' && isset($rechargeAmounts[$txn->metadata['payment_id'] ?? null]))
                                        <span class="text-success fw-bold ms-1" style="font-size: 0.8rem;">
                                            (R$ {{ number_format($rechargeAmounts[$txn->metadata['payment_id']], 2, ',', '.') }})
                                        </span>
                                    @endif
                                    <span class="badge-cat bg-{{ $txn->category }}">
                                        @php
                                            $cats = [
                                                'storage_fee' => 'Manutenção',
                                                'video_generation' => 'Hitmaker',
                                                'contract_generation' => 'LiberaFácil',
                                                'sacadeiro' => 'Sacadeiro',
                                                'recharge' => 'Recarga'
                                            ];
                                            echo $cats[$txn->category] ?? $txn->category;
                                        @endphp
                                    </span>
                                </h6>
                                <span><i class="far fa-calendar-alt me-1"></i>{{ $txn->created_at->format('d/m/Y \à\s H:i') }}</span>
                            </div>
                        </div>
                        <div class="txn-amount amt-{{ $txn->type }}">
                            {{ $txn->type === 'debit' ? '-' : '+' }} {{ $txn->amount }}
                        </div>
                    </div>
                </div>
            @endforeach
        </div>

        <div class="d-flex justify-content-center mt-4" id="extratoPagination">
            {{ $transactions->links('pagination::bootstrap-5') }}
        </div>
    @else
        <div class="empty-state">
            <div class="txn-icon icon-credit mx-auto mb-3" style="width: 80px; height: 80px; font-size: 2rem;">
                <i class="fas fa-history"></i>
            </div>
            <h3>Nenhuma transação encontrada</h3>
            <p>O seu histórico de créditos aparecerá aqui conforme você gerar vídeos, contratos ou realizar recargas.</p>
        </div>
    @endif
</div>

<div id="exportLoader" class="loader-overlay">
    <div class="loader-card">
        <div class="loader-spinner"></div>
        <h4 class="fw-bold mb-2" style="color: var(--primary); font-family: 'Montserrat', sans-serif;">Preparando seu extrato...</h4>
        <p class="text-muted mb-0">Só um momento enquanto organizamos suas finanças com carinho.</p>
    </div>
</div>

<script>
    (function() {
        var balanceLoader = document.getElementById('balanceLoader');
        if (balanceLoader) {
            balanceLoader.style.display = 'inline-block';
            setTimeout(function() {
                balanceLoader.style.opacity = '0';
                setTimeout(function() {
                    balanceLoader.style.display = 'none';
                    balanceLoader.style.opacity = '1';
                }, 500);
            }, 1500);
        }

        var exportButtons = document.querySelectorAll('a[href*="export-"]');
        var loader = document.getElementById('exportLoader');
        exportButtons.forEach(function(btn) {
            btn.addEventListener('click', function() {
                loader.style.display = 'flex';
                setTimeout(function() {
                    loader.style.display = 'none';
                }, 4000);
            });
        });

        // Intercept pagination clicks for SPA
        var pagination = document.getElementById('extratoPagination');
        if (pagination) {
            pagination.querySelectorAll('a').forEach(function(link) {
                link.addEventListener('click', function(e) {
                    e.preventDefault();
                    if (typeof window.navigate === 'function') {
                        window.navigate(this.href, 'extrato');
                    } else {
                        window.location.href = this.href;
                    }
                });
            });
        }
    })();

    function handleExtratoFilter(form, event) {
        if (event) event.preventDefault();
        var url = new URL(form.action);
        var formData = new FormData(form);
        formData.forEach((value, key) => url.searchParams.set(key, value));
        if (typeof window.navigate === 'function') {
            window.navigate(url.toString(), 'extrato');
        } else {
            form.submit();
        }
        return false;
    }
</script>
