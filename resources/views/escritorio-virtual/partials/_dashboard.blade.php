<style>
    .stat-card {
        background: #fff;
        padding: 1.5rem;
        border-radius: 24px;
        box-shadow: var(--card-shadow);
        transition: transform 0.2s;
        position: relative;
        overflow: hidden;
    }
    .stat-card.featured { background: var(--gradient); color: #fff; }
    .stat-icon {
        width: 45px; height: 45px; border-radius: 14px;
        background: #f1f5f9; display: flex; align-items: center;
        justify-content: center; color: var(--violet); margin-bottom: 1rem;
        position: relative; z-index: 2;
    }
    .stat-card.featured .stat-icon { background: rgba(255,255,255,0.2); color: #fff; }
    .stat-value {
        font-family: 'Outfit', sans-serif;
        font-weight: 800;
        font-size: 2.2rem;
        line-height: 1.1;
        color: #0f172a;
        margin-bottom: 4px;
        letter-spacing: -1px;
        position: relative; z-index: 2;
    }
    .stat-card.featured .stat-value { color: #fff; }
    .stat-label { font-size: 0.8rem; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; position: relative; z-index: 2; }
    .stat-card.featured .stat-label { color: rgba(255,255,255,0.8); }
    .stat-bg-icon {
        position: absolute;
        right: -20px;
        bottom: -20px;
        font-size: 7rem;
        opacity: 0.05;
        transform: rotate(-15deg);
        z-index: 1;
        transition: var(--transition);
    }
    .stat-card:hover .stat-bg-icon { transform: scale(1.1) rotate(-5deg); opacity: 0.08; }
    .stat-card.featured .stat-bg-icon { opacity: 0.15; color: #fff; }
    .stat-card.featured:hover .stat-bg-icon { opacity: 0.2; }
</style>

<div class="row g-4 mb-4">
    <div class="col-6 col-md-3">
        <div class="stat-card featured">
            <div class="stat-icon"><i class="fas fa-coins"></i></div>
            <div class="stat-value">{{ $saldoCreditos }}</div>
            <div class="stat-label">Meus Créditos</div>
            <i class="fas fa-coins stat-bg-icon"></i>
        </div>
    </div>
    <div class="col-6 col-md-3">
        <div class="stat-card">
            <div class="stat-icon"><i class="fas fa-file-signature"></i></div>
            <div class="stat-value">{{ $totalContratos }}</div>
            <div class="stat-label">Contratos</div>
            <i class="fas fa-file-signature stat-bg-icon"></i>
        </div>
    </div>
    <div class="col-6 col-md-3">
        <div class="stat-card">
            <div class="stat-icon"><i class="fas fa-video"></i></div>
            <div class="stat-value">{{ $totalVideos }}</div>
            <div class="stat-label">Vídeos</div>
            <i class="fas fa-video stat-bg-icon"></i>
        </div>
    </div>
    <div class="col-6 col-md-3">
        <div class="stat-card">
            <div class="stat-icon"><i class="fas fa-certificate"></i></div>
            <div class="stat-value">{{ $stats['obras_registradas'] }}</div>
            <div class="stat-label">Obras</div>
            <i class="fas fa-certificate stat-bg-icon"></i>
        </div>
    </div>
</div>

<div class="alert alert-white shadow-sm border-0 d-flex align-items-center gap-3 p-4" style="border-radius:28px; background: #fff;">
    <div class="fs-1 text-success"><i class="fas fa-shield-halved"></i></div>
    <div>
        <h6 class="fw-bold mb-1">Privacidade & Segurança</h6>
        <p class="mb-0 text-muted small">Todos os seus contratos e dados de rede social são protegidos por criptografia de ponta a ponta e estão em conformidade com a LGPD.</p>
    </div>
</div>
