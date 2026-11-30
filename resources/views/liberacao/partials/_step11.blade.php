<div class="lf-success-container" id="step11" style="display: none; background: linear-gradient(135deg, rgb(41 80 136 / 27%) 0%, rgb(114 166 84 / 89%) 100%) !important; padding: 2.5rem; border-radius: 0 0 22px 22px;">
    <div class="container text-center py-4">
        <div class="mb-4 position-relative d-inline-block">
            <!-- Ícone Pulsante com Degradê Oficial -->
            <div class="pulsing-icon-container" style="background: transparent; box-shadow: none !important; width: 100px; height: 100px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto;">
                <img src="{{ config('app.url') . '/images/icon-contrato-liberacao.svg' }}" alt="Sucesso" style="width: 102px;">
            </div>
            <div class="pulsing-ring" style="border-color: #72a654;"></div>
        </div>

        <h2 class="fw-900 mb-2 text-white" style="font-family: 'Outfit', sans-serif;">CONTRATO GERADO!</h2>
        <p class="text-white-50 fs-5 mb-5 mx-auto" style="max-width: 500px;">
            Seu contrato foi gerado com segurança e já está disponível.
        </p>

        <!-- SEÇÃO DE COMPARTILHAMENTO COM O ARTISTA -->
        <div class="sharing-section mb-5 p-4 rounded-4" style="display: none; background: rgba(255, 255, 255, 0.1); border: 1px solid rgba(255, 255, 255, 0.2); backdrop-filter: blur(10px);">
            <p class="text-white mb-3 text-start" style="font-size: 14.5px; line-height: 1.6;">
                <i class="fas fa-shield-alt text-success me-2"></i>
                Para aumentar a segurança e o artista sentir confiança em você parceiro(a), compartilhe o link de visualização do contrato e informe que ele poderá visualizar utilizando como senha os <strong>três últimos dígitos do CPF dele</strong>. Evite se possível compartilhar documentos abertos pela internet.
            </p>
            <div id="single-share-wrapper">
                <div class="input-group">
                    <input type="text" id="contract-share-url" class="form-control bg-dark text-white border-0 rounded-start-4 fs-12 py-3" style="height: 55px; opacity: 0.9; color: #ffffff !important; text-decoration: none !important; box-shadow: none !important;" readonly>
                    <button id="btn-copy-share-url" class="btn btn-success fw-700 px-4 rounded-end-4 btn-static-hover" type="button">
                        <i class="fas fa-copy me-2"></i> COPIAR LINK
                    </button>
                </div>
            </div>
            <div id="contracts-multi-container" class="mt-3 text-start" style="display: none;">
                <div class="small fw-700 text-white-50 uppercase tracking-wider mb-2">Contratos Gerados para os Parceiros / Compositores:</div>
                <div id="contracts-multi-list" class="d-flex flex-column gap-2"></div>
            </div>
            <div id="copy-feedback" class="small text-success mt-2 fw-600 text-start" style="display: none;">
                <i class="fas fa-check-circle me-1"></i> Link copiado com sucesso!
            </div>
        </div>

        <!-- Grade de Ações Unificada (3 linhas x 2 colunas) -->
        <div class="row g-3 justify-content-center mb-5">
            <!-- Linha 1: Licenciamento e Cedente -->
            <div class="col-md-6">
                <button id="btn-salvar-dados-liberacao" class="btn btn-warning w-100 fw-700 py-3 rounded-4 shadow-sm text-dark h-100 fs-12 border-0">
                    <i class="fas fa-save me-2"></i> SALVAR LICENCIAMENTO
                </button>
            </div>
            <div class="col-md-6">
                <button id="btn-salvar-dados-cedente" class="btn btn-primary w-100 fw-700 py-3 rounded-4 shadow-sm text-white h-100 fs-12 border-0" style="background-color: #6366f1;">
                    <i class="fas fa-user-shield me-2"></i> SALVAR CEDENTE
                </button>
            </div>

            <!-- Linha 2: Artista e Responsável -->
            <div class="col-md-6">
                <button id="btn-salvar-dados-artista" class="btn btn-info w-100 fw-700 py-3 rounded-4 shadow-sm text-white h-100 fs-12 border-0" style="background-color: #0ea5e9;">
                    <i class="fas fa-music me-2"></i> SALVAR ARTISTA
                </button>
            </div>
            <div class="col-md-6">
                <button id="btn-salvar-dados-responsavel" class="btn btn-success w-100 fw-700 py-3 rounded-4 shadow-sm text-white h-100 fs-12 border-0" style="background-color: #10b981;">
                    <i class="fas fa-id-card me-2"></i> SALVAR RESPONSÁVEL
                </button>
            </div>

            <!-- Linha 3: Ações Finais -->
            <div class="col-md-6">
                <button id="btn-gerar-contrato-pos-pagamento" class="btn w-100 fw-700 py-3 rounded-4 shadow-sm text-white h-100 fs-12 border-0" style="background: linear-gradient(90deg, #295088 0%, #72a654 100%);">
                    <i class="fas fa-file-pdf me-2"></i> VISUALIZAR CONTRATO
                </button>
            </div>
            <div class="col-md-6">
                <button id="btn-novo-contrato-central" onclick="doLfNewContract()" class="btn btn-outline-light w-100 fw-700 py-3 rounded-4 h-100 fs-12">
                    <i class="fas fa-file-signature me-2"></i> NOVO CONTRATO
                </button>
            </div>
        </div>
    </div>
</div>

<style>
.pulsing-icon-container {
    animation: pulse-soft 2s infinite ease-in-out;
}

@keyframes pulse-soft {
    0% { transform: scale(1); box-shadow: 0 10px 25px rgba(41, 80, 136, 0.3); }
    50% { transform: scale(1.05); box-shadow: 0 15px 35px rgba(114, 166, 84, 0.4); }
    100% { transform: scale(1); box-shadow: 0 10px 25px rgba(41, 80, 136, 0.3); }
}

#btn-copy-share-url {
    height: 54px;
    position: relative;
    top: 3px;
}

.btn-static-hover:hover {
    transform: translateY(0) scale(1.02) !important;
    filter: brightness(1.1);
    transition: all 0.2s ease-in-out;
}

.fs-12 { font-size: 13.5px !important; }
</style>