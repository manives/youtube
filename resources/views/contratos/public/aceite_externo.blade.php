@extends('layouts.public_aceite')

@section('title', 'Aceite Formal de Inclusão em Contrato — ' . $tituloObra . ' | compositor.top')

@section('styles')
<style>
    /* ─── CARD PRINCIPAL DO DOCUMENTO ─── */
    .contract-paper-card {
        background-color: #ffffff;
        border: 1px solid #e2e8f0;
        box-shadow: 0 10px 35px -5px rgba(0, 0, 0, 0.06);
        border-radius: 24px;
        padding: 32px;
    }

    /* ─── VIEWPORT DE LEITURA DO CONTRATO ─── */
    .contract-viewport {
        max-height: 540px;
        overflow-y: scroll;
        border: 2px solid #e2e8f0;
        border-radius: 16px;
        padding: 32px 36px;
        background-color: #ffffff;
        background-image: radial-gradient(#e2e8f0 0.75px, transparent 0.75px);
        background-size: 24px 24px;
        box-shadow: inset 0 2px 8px rgba(0, 0, 0, 0.03);
        position: relative;
    }

    .contract-viewport::-webkit-scrollbar {
        width: 10px;
    }
    .contract-viewport::-webkit-scrollbar-track {
        background: #f1f5f9;
        border-radius: 8px;
    }
    .contract-viewport::-webkit-scrollbar-thumb {
        background: #94a3b8;
        border-radius: 8px;
        border: 2px solid #f1f5f9;
    }
    .contract-viewport::-webkit-scrollbar-thumb:hover {
        background: #64748b;
    }

    /* ─── ESTILIZAÇÃO DO CONTRATO REAL (HTML) ─── */
    .container-contrato-real {
        font-family: Arial, sans-serif;
        color: #1e293b;
        line-height: 1.65;
        font-size: 13.5px;
    }
    .container-contrato-real h1 {
        font-size: 1.15rem;
        font-weight: 800;
        text-align: center;
        text-transform: uppercase;
        color: #0f172a;
        margin-bottom: 24px;
        letter-spacing: 0.02em;
        line-height: 1.4;
    }
    .container-contrato-real .secao-titulo,
    .container-contrato-real .info-geral-title {
        font-size: 0.85rem;
        font-weight: 800;
        text-transform: uppercase;
        color: #0f172a;
        margin-top: 24px;
        margin-bottom: 8px;
        letter-spacing: 0.04em;
        border-bottom: 1px solid #e2e8f0;
        padding-bottom: 4px;
    }
    .container-contrato-real p {
        margin: 8px 0;
        text-align: justify;
        font-size: 13.5px;
        line-height: 1.65;
    }
    .container-contrato-real .clausula-item,
    .container-contrato-real .clausula-adicional {
        margin: 8px 0;
        padding-left: 15px;
        text-align: justify;
    }
    .container-contrato-real .campo-destaque,
    .container-contrato-real .artista-destaque,
    .container-contrato-real .destaque,
    .container-contrato-real strong {
        font-weight: 700;
        color: #0f172a;
    }
    .container-contrato-real .letra-obra {
        margin-top: 25px;
        padding: 20px;
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
    }
    .container-contrato-real .letra-obra-titulo {
        font-size: 0.88rem;
        font-weight: 800;
        text-transform: uppercase;
        margin-bottom: 10px;
        color: #0f172a;
    }

    /* ─── BARRA DE PROGRESSO E INSTRUÇÃO ─── */
    .scroll-hint-bar {
        background-color: #f8fafc;
        border: 1.5px dashed #cbd5e1;
        border-radius: 14px;
        padding: 12px 18px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 18px;
        font-size: 13px;
        font-weight: 600;
        color: #64748b;
        transition: all 0.3s ease;
    }

    .badge-papel-tag {
        background: #eff6ff;
        color: #2563eb;
        border: 1px solid #bfdbfe;
        font-size: 11px;
        font-weight: 800;
        padding: 4px 10px;
        border-radius: 6px;
        text-transform: uppercase;
        letter-spacing: 0.05em;
    }

    /* ─── CAIXA DE DECLARAÇÃO FORMAL ─── */
    .declaration-box {
        background-color: #f8fafc;
        border: 1.5px solid #e2e8f0;
        border-radius: 16px;
        padding: 18px 22px;
        margin-bottom: 24px;
        transition: all 0.3s ease;
    }

    /* ─── BOTÕES DE AÇÃO ─── */
    .btn-aceitar-action {
        border: none;
        padding: 16px 36px;
        border-radius: 14px;
        font-weight: 800;
        font-size: 15px;
        letter-spacing: 0.02em;
        transition: all 0.25s ease;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
    }

    .btn-aceitar-action.btn-ready {
        background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        color: #ffffff;
        box-shadow: 0 6px 20px rgba(16, 185, 129, 0.4);
        cursor: pointer;
        animation: pulse-ready 2.5s infinite;
    }
    .btn-aceitar-action.btn-ready:hover {
        transform: translateY(-2px);
        box-shadow: 0 10px 25px rgba(16, 185, 129, 0.5);
        color: #ffffff;
    }

    @keyframes pulse-ready {
        0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.6); }
        70% { box-shadow: 0 0 0 12px rgba(16, 185, 129, 0); }
        100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
    }

    .btn-aceitar-action.btn-disabled,
    .btn-aceitar-action:disabled {
        background: #cbd5e1;
        color: #64748b;
        box-shadow: none;
        cursor: not-allowed;
        opacity: 0.85;
    }

    .btn-recusar-action {
        background: #ffffff;
        color: #e11d48;
        border: 2px solid #fecdd3;
        padding: 15px 28px;
        border-radius: 14px;
        font-weight: 800;
        font-size: 14.5px;
        letter-spacing: 0.02em;
        transition: all 0.2s ease;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
    }
    .btn-recusar-action:hover {
        background: #fff1f2;
        border-color: #e11d48;
        color: #be123c;
    }

    /* ─── MODAL DE RECUSA ─── */
    .modal-backdrop-custom {
        display: none;
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(9, 13, 22, 0.75);
        backdrop-filter: blur(5px);
        z-index: 1050;
        align-items: center;
        justify-content: center;
        padding: 20px;
    }
    .modal-content-custom {
        background: #ffffff;
        border-radius: 24px;
        max-width: 520px;
        width: 100%;
        padding: 32px;
        box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.35);
        border: 1px solid #e2e8f0;
    }
</style>
@endsection

@section('content')
<div class="container pb-4">
    <div class="row justify-content-center">
        <div class="col-xl-9 col-lg-10">

            <!-- Cabeçalho Informativo -->
            <div class="text-center mb-4">
                <div class="d-inline-flex align-items-center gap-2 px-3 py-1 bg-white rounded-pill shadow-sm mb-3 border">
                    <span class="text-success"><i class="fas fa-shield-alt"></i></span>
                    <span class="small fw-bold text-secondary text-uppercase" style="letter-spacing: 0.08em; font-size: 0.74rem;">Token Seguro • Validação Jurídica LGPD</span>
                </div>
                <h1 class="h3 fw-800 text-dark mb-2" style="margin-top: 20px !important;">Confirmação de Inclusão em Contrato</h1>
                <p class="text-secondary small max-w-600 mx-auto mb-0">
                    Você foi indicado(a) para participar do licenciamento musical oficial abaixo. Por favor, leia a minuta na íntegra e ateste seu aceite formal.
                </p>
            </div>

            <!-- Card de Resumo do Licenciamento -->
            <div class="card border-0 rounded-4 shadow-sm mb-4 p-4" style="background: #ffffff;">
                <div class="row g-3 align-items-center">
                    <div class="col-md-7">
                        <span class="badge-papel-tag mb-2 d-inline-block">{{ $papelLabel }}</span>
                        <h2 class="h5 fw-bold text-dark mb-1">🎵 {{ $tituloObra }}</h2>
                        <div class="text-muted small">
                            <span>Solicitado por: <strong>{{ $licenciante ? ($licenciante->name ?: $licenciante->nome_completo) : 'Titular do Licenciamento' }}</strong></span>
                            <span class="mx-2">&bull;</span>
                            @if($totalContratos > 1)
                                <span>Licenciamento #{{ $contratoNumero }} de {{ $totalContratos }} (Contrato {{ $contratoNumero }} de {{ $totalContratos }})</span>
                            @else
                                <span>Licenciamento #{{ $payment->id }}</span>
                            @endif
                        </div>
                    </div>
                    <div class="col-md-5 text-md-end pt-2 pt-md-0 border-top border-md-0">
                        <div class="small text-muted mb-1">Participante Notificado:</div>
                        @php
                            $perfilObj = $aceite->perfil;
                            $docLimpo = preg_replace('/\D/', '', $aceite->documento ?? ($perfilObj?->cnpj ?? $perfilObj?->cpf ?? ''));
                            $docFormatado = $aceite->documento;
                            if (strlen($docLimpo) === 14) {
                                $docFormatado = preg_replace('/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/', '$1.$2.$3/$4-$5', $docLimpo);
                            } elseif (strlen($docLimpo) === 11) {
                                $docFormatado = preg_replace('/(\d{3})(\d{3})(\d{3})(\d{2})/', '$1.$2.$3-$4', $docLimpo);
                            }
                            $isPjNotif = ($perfilObj?->tipo_pessoa === 'PJ') || (strlen($docLimpo) > 11);
                        @endphp
                        @if($isPjNotif && !empty($perfilObj?->razao_social) && !empty($perfilObj?->nome_fantasia) && mb_strtolower(trim($perfilObj->razao_social)) !== mb_strtolower(trim($perfilObj->nome_fantasia)))
                            <div class="fw-bold text-dark fs-6">{{ $perfilObj->razao_social }}</div>
                            <div class="small text-primary fw-semibold">{{ $perfilObj->nome_fantasia }}</div>
                        @else
                            <div class="fw-bold text-dark fs-6">{{ $aceite->nome }}</div>
                        @endif
                        <div class="text-secondary small font-monospace">{{ $docFormatado ?: 'Documento em qualificação' }}</div>
                    </div>
                </div>
            </div>

            @if($totalContratos > 1)
            <!-- Banner de Alerta Informativo de Licenciamento Múltiplo -->
            <div class="alert border-0 rounded-4 p-3 p-md-4 mb-4 shadow-sm" style="background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%); border-left: 5px solid #f59e0b !important;">
                <div class="d-flex align-items-start gap-3">
                    <div class="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style="width: 38px; height: 38px; background: rgba(245, 158, 11, 0.25); color: #b45309;">
                        <i class="fas fa-layer-group fs-5"></i>
                    </div>
                    <div class="flex-grow-1">
                        <h6 class="fw-bold mb-1" style="color: #92400e; font-size: 0.95rem;">
                            Aviso de Licenciamento Múltiplo (Contrato {{ $contratoNumero }} de {{ $totalContratos }}):
                        </h6>
                        <p class="mb-0 small" style="color: #78350f; line-height: 1.55;">
                            Este instrumento refere-se a uma etapa de um total de <strong>{{ $totalContratos }} contratos</strong> vinculados à liberação desta obra. Ao prosseguir e registrar seu aceite formal, você declara ciência da existência dos demais instrumentos necessários para a conclusão integral do licenciamento.
                        </p>

                        @if($totalContratos > 1)
                        <div class="d-flex flex-wrap align-items-center gap-2 mt-3 pt-2 border-top" style="border-color: rgba(245, 158, 11, 0.3) !important;">
                            <span class="small fw-bold" style="color: #92400e; font-size: 0.78rem;">Visualizar minuta deste licenciamento:</span>
                            @for($i = 1; $i <= $totalContratos; $i++)
                                <a href="{{ route('licenciamento.aceite.visualizar', ['token' => $aceite->token, 'contrato' => $i]) }}"
                                   class="btn btn-sm {{ $i === $contratoNumero ? 'btn-warning fw-bold text-dark shadow-sm' : 'btn-outline-warning text-dark bg-white' }}"
                                   style="border-radius: 8px; font-size: 0.78rem; padding: 3px 10px;">
                                    <i class="fas fa-file-contract me-1"></i> Contrato {{ $i }} de {{ $totalContratos }}
                                </a>
                            @endfor
                        </div>
                        @endif
                    </div>
                </div>
            </div>
            @endif

            <!-- Card Principal com o Documento Completo -->
            <div class="contract-paper-card">
                
                <!-- Barra de Instrução de Rolagem -->
                <div id="scrollHint" class="scroll-hint-bar">
                    <div class="d-flex align-items-center gap-2">
                        <i class="fas fa-arrow-down text-primary fs-6" id="scrollIcon"></i>
                        <span id="scrollText">Role o documento até o final para atestar a leitura e habilitar o botão de aceite.</span>
                    </div>
                    <span id="scrollBadge" class="badge bg-secondary rounded-pill px-3 py-2">0% lido</span>
                </div>

                <!-- Viewport com o Contrato Completo Oficial -->
                <div id="contractViewport" class="contract-viewport mb-4">
                    {!! $contratoHtml !!}
                </div>

                <!-- Formulário de Ação -->
                <form id="formAceite" method="POST" action="{{ route('licenciamento.aceite.aceitar', $aceite->token) }}">
                    @csrf
                    <input type="hidden" name="contrato_numero" value="{{ $contratoNumero }}">
                    <input type="hidden" name="total_contratos" value="{{ $totalContratos }}">

                    <!-- Caixa de Declaração de Leitura -->
                    <div class="declaration-box" id="declarationBox">
                        <div class="form-check d-flex align-items-start gap-3">
                            <input class="form-check-input mt-1" type="checkbox" id="checkConcordo" disabled style="width: 22px; height: 22px; cursor: pointer; flex-shrink: 0;">
                            <label class="form-check-label fw-bold small text-dark" for="checkConcordo" style="cursor: pointer; line-height: 1.5;">
                                @if($totalContratos > 1)
                                    Declaro sob as penas da lei que efetuei a leitura completa do presente Instrumento de Autorização, <strong>estou ciente de que este documento corresponde a {{ $contratoNumero }} de {{ $totalContratos }} contratos integrantes deste processo de licenciamento</strong> e concordo formalmente com a inclusão dos meus dados cadastrais e participação jurídica neste instrumento.
                                @else
                                    Declaro sob as penas da lei que efetuei a leitura completa do presente Instrumento de Autorização e concordo formalmente com a inclusão dos meus dados cadastrais e participação jurídica neste contrato de licenciamento musical.
                                @endif
                            </label>
                        </div>
                    </div>

                    <!-- Botões de Ação -->
                    <div class="d-flex flex-column flex-sm-row align-items-center justify-content-between gap-3 pt-2">
                        <button type="button" class="btn-recusar-action w-100 w-sm-auto order-2 order-sm-1" onclick="abrirModalRecusa()">
                            <i class="fas fa-times-circle"></i> Recusar Inclusão
                        </button>
                        
                        <button type="submit" id="btnSubmitAceitar" class="btn-aceitar-action btn-disabled w-100 w-sm-auto order-1 order-sm-2" disabled>
                            <i class="fas fa-check-circle"></i> Concordar e Dar Aceite Formal
                        </button>
                    </div>
                </form>

            </div>
        </div>
    </div>
</div>

<!-- Modal de Recusa com Motivo Obrigatório -->
<div id="modalRecusa" class="modal-backdrop-custom">
    <div class="modal-content-custom">
        <div class="d-flex align-items-center justify-content-between mb-3">
            <div class="d-flex align-items-center gap-2 text-danger">
                <i class="fas fa-exclamation-triangle fs-4"></i>
                <h3 class="h5 fw-bold text-dark mb-0">Recusar Inclusão no Contrato</h3>
            </div>
            <button type="button" class="btn-close" onclick="fecharModalRecusa()"></button>
        </div>

        <p class="text-secondary small mb-4">
            Ao confirmar a recusa, o sistema notificará o licenciante sobre a sua decisão e registrará formalmente o motivo informado na plataforma.
        </p>

        <form id="formRecusa" method="POST" action="{{ route('licenciamento.aceite.recusar', $aceite->token) }}">
            @csrf
            <input type="hidden" name="contrato_numero" value="{{ $contratoNumero }}">
            <input type="hidden" name="total_contratos" value="{{ $totalContratos }}">
            <div class="mb-3">
                <label for="motivo_recusa" class="form-label fw-bold small text-dark">
                    Por qual motivo você está recusando a inclusão neste contrato? <span class="text-danger">*</span>
                </label>
                <textarea 
                    name="motivo_recusa" 
                    id="motivo_recusa" 
                    rows="4" 
                    class="form-control rounded-3" 
                    placeholder="Ex: Não autorizei o uso dos meus dados, divergência de cláusulas ou dados cadastrais, etc."
                    required
                    minlength="3"
                    maxlength="1000"
                ></textarea>
                <div class="form-text small text-muted">Mínimo de 3 caracteres.</div>
            </div>

            <div class="d-flex justify-content-end gap-2 pt-2">
                <button type="button" class="btn btn-light rounded-pill px-4 fw-bold" onclick="fecharModalRecusa()">Cancelar</button>
                <button type="submit" class="btn btn-danger rounded-pill px-4 fw-bold">Confirmar Recusa</button>
            </div>
        </form>
    </div>
</div>
@endsection

@section('scripts')
<script>
    document.addEventListener('DOMContentLoaded', function () {
        const viewport = document.getElementById('contractViewport');
        const scrollHint = document.getElementById('scrollHint');
        const scrollText = document.getElementById('scrollText');
        const scrollBadge = document.getElementById('scrollBadge');
        const scrollIcon = document.getElementById('scrollIcon');
        const checkConcordo = document.getElementById('checkConcordo');
        const btnSubmitAceitar = document.getElementById('btnSubmitAceitar');
        const declarationBox = document.getElementById('declarationBox');
        let hasReachedBottom = false;

        function ativarAceiteFormal() {
            if (hasReachedBottom) return;
            hasReachedBottom = true;

            // Ativa e marca o checkbox de concordância automaticamente
            checkConcordo.checked = true;
            checkConcordo.disabled = false;

            // Habilita o botão de aceite formal imediatamente
            btnSubmitAceitar.disabled = false;
            btnSubmitAceitar.classList.remove('btn-disabled');
            btnSubmitAceitar.classList.add('btn-ready');

            // Atualiza barra de progresso para verde com confirmação
            scrollBadge.textContent = '100% lido';
            scrollBadge.className = 'badge bg-success rounded-pill px-3 py-2';
            scrollIcon.className = 'fas fa-check-circle text-success fs-5';
            scrollText.innerHTML = '<strong>Leitura concluída com sucesso!</strong> Seu aceite formal está liberado. Clique no botão abaixo para confirmar.';
            
            scrollHint.style.backgroundColor = '#ecfdf5';
            scrollHint.style.borderColor = '#6ee7b7';
            scrollHint.style.color = '#065f46';

            if (declarationBox) {
                declarationBox.style.backgroundColor = '#f0fdf4';
                declarationBox.style.borderColor = '#86efac';
            }
        }

        function verificarRolagem() {
            if (hasReachedBottom) return;

            const scrollTop = viewport.scrollTop;
            const scrollHeight = viewport.scrollHeight;
            const clientHeight = viewport.clientHeight;
            const maxScroll = scrollHeight - clientHeight;
            
            let percentage = maxScroll > 0 ? Math.min(100, Math.round((scrollTop / maxScroll) * 100)) : 100;
            
            if (!hasReachedBottom) {
                scrollBadge.textContent = percentage + '% lido';
            }

            // Ativa quando atingir 85% ou estiver a menos de 80px do fim do documento
            if (percentage >= 85 || (scrollTop + clientHeight >= scrollHeight - 80)) {
                ativarAceiteFormal();
            }
        }

        // Listener de rolagem no container do contrato
        viewport.addEventListener('scroll', verificarRolagem);

        // Fallback: listener de rolagem na janela caso o usuário role até o fim da página
        window.addEventListener('scroll', function() {
            if (!hasReachedBottom && declarationBox) {
                const rect = declarationBox.getBoundingClientRect();
                if (rect.top <= window.innerHeight && viewport.scrollTop > 30) {
                    verificarRolagem();
                }
            }
        });

        // Alternância manual pelo checkbox
        checkConcordo.addEventListener('change', function () {
            btnSubmitAceitar.disabled = !this.checked;
            if (this.checked) {
                btnSubmitAceitar.classList.add('btn-ready');
                btnSubmitAceitar.classList.remove('btn-disabled');
            } else {
                btnSubmitAceitar.classList.remove('btn-ready');
                btnSubmitAceitar.classList.add('btn-disabled');
            }
        });

        // Verificação imediata caso o conteúdo já caiba no viewport
        setTimeout(function() {
            if (viewport.scrollHeight <= viewport.clientHeight + 60) {
                ativarAceiteFormal();
            }
        }, 350);
    });

    function abrirModalRecusa() {
        document.getElementById('modalRecusa').style.display = 'flex';
        document.getElementById('motivo_recusa').focus();
    }

    function fecharModalRecusa() {
        document.getElementById('modalRecusa').style.display = 'none';
    }

    window.addEventListener('click', function(e) {
        const modal = document.getElementById('modalRecusa');
        if (e.target === modal) {
            fecharModalRecusa();
        }
    });
</script>
@endsection
