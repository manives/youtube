@extends('layouts.public_contrato')

@section('content')
<div class="bg-light min-h-100vh py-4 py-md-5">
    <div class="container pb-5">
        <div class="row justify-content-center">
            <div class="col-lg-10">
                <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-end mb-4 gap-3">
                    <div>
                        <div class="badge-documento-oficial mb-3 d-inline-flex align-items-center">
                            <div class="badge-icon-box">
                                <i class="fas fa-file-invoice"></i>
                            </div>
                            <span class="badge-text">DOCUMENTO OFICIAL</span>
                        </div>
                        <h1 class="h3 fw-800 mb-1 text-dark family-montserrat">Contrato de Licenciamento</h1>
                        
                        <div class="d-flex flex-column gap-1">
                            <p class="text-secondary mb-0">
                                <span class="fw-bold text-dark">{{ $nome_musica }}</span> 
                                <span class="mx-2 opacity-50">&bull;</span> 
                                Gerado em {{ $contrato->created_at->format('d/m/Y') }}
                            </p>
                            <p class="text-muted small mb-0">
                                <i class="fas fa-user-pen me-1 opacity-75"></i> Cedente: 
                                <span class="fw-600">{{ $cedente_artistico ?: 'Preencher Perfil' }}</span>
                                <span class="opacity-75"> — ({{ $cedente_nome_completo }})</span>
                            </p>
                        </div>
                    </div>
                    <div class="d-flex gap-2">
                        <a href="{{ route('public_contratos.download', $contrato->acesso_token) }}" class="btn btn-primary d-inline-flex align-items-center rounded-pill px-4 py-2 shadow-sm transition-all hover-lift fw-bold">
                            <i class="fas fa-download me-2"></i>Download PDF
                        </a>
                    </div>
                </div>

                <!-- PDF Viewer / Placeholder -->
                <div class="card border-0 shadow-lg rounded-4 overflow-hidden mb-5">
                    <div class="ratio ratio-16x9 d-none d-md-block" style="min-height: 800px;">
                        <iframe src="{{ route('public_contratos.stream', $contrato->acesso_token) }}" frameborder="0"></iframe>
                    </div>
                    <!-- Mobile View: Link Direto para PDF -->
                    <div class="d-md-none p-4 text-center">
                        <div class="py-5">
                            <i class="fas fa-file-pdf text-danger display-1 mb-4"></i>
                            <h4 class="fw-bold mb-3">Visualizar Documento</h4>
                            <p class="text-muted mb-4 px-3">Toque no botão abaixo para abrir o contrato em seu dispositivo mobile.</p>
                            <a href="{{ route('public_contratos.stream', $contrato->acesso_token) }}" target="_blank" class="btn btn-outline-danger btn-lg rounded-pill px-5 w-100 mb-3">
                                <i class="fas fa-external-link-alt me-2"></i>Abrir PDF
                            </a>
                        </div>
                    </div>
                </div>

                <!-- Growth Section: Conversão do Artista -->
                <div class="card border-0 bg-primary-gradient rounded-4 text-white shadow-lg p-0 mt-4 overflow-hidden position-relative" style="min-height: 280px;">
                    <div class="row align-items-center position-relative z-1 g-0">
                        <div class="col-md-7 p-4 p-md-5">
                            <h3 class="fw-bold mb-3 h2 family-montserrat">Selecione seu perfil e crie sua conta na compositor.top</h3>
                            <p class="lead opacity-90 mb-4 h6 fw-400">Escolha o seu perfil e gerencie todos os seus contratos de licenciamento em um só lugar. É rápido, seguro e pensado para cantores, produtores e compositores independentes.</p>
                            
                            <div class="d-flex flex-wrap gap-2 gap-sm-3">
                                <a href="{{ url('/login?role=cantor&tab=register') }}" class="btn btn-white btn-lg rounded-pill fw-bold text-primary shadow">
                                    <i class="fas fa-microphone me-2"></i>+ Cantor
                                </a>
                                <a href="{{ url('/login?role=produtor&tab=register') }}" class="btn btn-white btn-lg rounded-pill fw-bold text-primary shadow">
                                    <i class="fas fa-sliders-h me-2"></i>+ Produtor
                                </a>
                                <a href="{{ url('/login') }}" class="btn btn-outline-white btn-lg rounded-pill fw-bold">
                                    <i class="fas fa-sign-in-alt me-2"></i>Acessar Minha Conta
                                </a>
                            </div>
                        </div>
                        <div class="col-md-5 d-none d-md-flex align-items-end justify-content-center position-relative" style="min-height: 320px;">
                            <!-- Mascots Image -->
                            <img src="{{ asset('images/banners/personagens-convidando-cadastro.png') }}" alt="Mascotes LiberaFácil" class="img-fluid position-relative z-1" style="max-height: 360px; margin-bottom: -1px; margin-right: -40px; filter: drop-shadow(0 20px 30px rgba(0,0,0,0.2));">
                        </div>
                    </div>
                </div>

                <!-- Benefícios Adicionais -->
                <div class="row mt-5 text-center g-4">
                    <div class="col-md-4">
                        <div class="p-4 rounded-4 hover-lift h-100" style="background: rgba(13, 110, 253, 0.03);">
                            <div class="mb-3">
                                <span class="d-inline-flex align-items-center justify-content-center rounded-circle bg-primary bg-opacity-10" style="width: 60px; height: 60px;">
                                    <i class="fas fa-fingerprint text-primary fs-3"></i>
                                </span>
                            </div>
                            <h5 class="fw-bold text-dark family-montserrat">Descubra contratos em seu nome</h5>
                            <p class="text-muted small mb-0">Veja automaticamente licenciamentos vinculadas ao seu CPF e tenha controle total da sua obra.</p>
                        </div>
                    </div>
                    <div class="col-md-4">
                        <div class="p-4 rounded-4 hover-lift h-100" style="background: rgba(40, 167, 69, 0.03);">
                            <div class="mb-3">
                                <span class="d-inline-flex align-items-center justify-content-center rounded-circle bg-success bg-opacity-10" style="width: 60px; height: 60px;">
                                    <i class="fas fa-scale-balanced text-success fs-3"></i>
                                </span>
                            </div>
                            <h5 class="fw-bold text-dark family-montserrat">Segurança Jurídica</h5>
                            <p class="text-muted small mb-0">Contratos gerados conforme as normas e leis de direitos autorais em vigor atualmente.</p>
                        </div>
                    </div>
                    <div class="col-md-4">
                        <div class="p-4 rounded-4 hover-lift h-100" style="background: rgba(23, 162, 184, 0.03);">
                            <div class="mb-3">
                                <span class="d-inline-flex align-items-center justify-content-center rounded-circle bg-info bg-opacity-10" style="width: 60px; height: 60px;">
                                    <i class="fas fa-box-archive text-info fs-3"></i>
                                </span>
                            </div>
                            <h5 class="fw-bold text-dark family-montserrat">Histórico Centralizado</h5>
                            <p class="text-muted small mb-0">Todos os seus registros de licenciamento salvos na nuvem para consulta a qualquer momento.</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>

<style>
    /* ─── BADGE DOCUMENTO OFICIAL (REFERÊNCIA) ─── */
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
    .fw-400 { font-weight: 400; }
    .letter-spacing-1 { letter-spacing: 1px; }
    .bg-light-blue { background-color: #f8faff; }
    .bg-primary-gradient {
        background: linear-gradient(135deg, #4352AF 0%, #364395 100%);
    }
    .min-h-100vh { min-height: 100vh; }
    
    /* BOTÕES COM HOVER FORÇADO E SEM QUEBRA DE LINHA */
    .btn-white { 
        background: #ffffff !important; 
        color: #4352AF !important; 
        border: none !important; 
        white-space: nowrap !important;
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        display: inline-flex !important;
        align-items: center;
        justify-content: center;
    }
    .btn-white i { color: #4352AF !important; }
    
    .btn-white:hover { 
        background: #f0f2ff !important; 
        color: #364395 !important; 
        transform: translateY(-3px); 
        box-shadow: 0 10px 20px rgba(0,0,0,0.2) !important; 
    }
    .btn-white:hover i { color: #364395 !important; }

    .btn-outline-white { 
        background: transparent !important; 
        color: #ffffff !important; 
        border: 2px solid #ffffff !important; 
        white-space: nowrap !important;
        transition: all 0.3s ease;
        display: inline-flex !important;
        align-items: center;
        justify-content: center;
    }
    .btn-outline-white i { color: #ffffff !important; }

    .btn-outline-white:hover { 
        background: rgba(255,255,255,0.2) !important; 
        color: #ffffff !important; 
        border-color: #ffffff !important;
        transform: translateY(-3px); 
    }
    .btn-outline-white:active { 
        background: rgba(255,255,255,0.25); 
        transform: translateY(-1px); 
    }

    .hover-lift:hover { transform: translateY(-2px); }
    .z-1 { z-index: 1; }
    .transition-all { transition: all 0.2s ease-in-out; }
</style>
@endsection
