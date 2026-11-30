            <div class="form-section" id="step9">
                <div class="steps">
                    <div class="step completed">1</div>
                    <div class="step completed">2</div>
                    <div class="step completed">3</div>
                    <div class="step completed">4</div>
                    <div class="step completed">5</div>
                    <div class="step completed">6</div>
                    <div class="step completed">7</div>
                    <div class="step completed">8</div>
                    <div class="step active">9</div>
                    <div class="step">10</div>
                </div>
                <div class="steps-progress">
                    <div class="steps-progress-bar lf-w-90p" style="width: 90%"></div>
                </div>

                <!-- Legenda para campos obrigatórios -->
                <div class="text-center mb-3" id="legenda-campos-obrigatorios">
                    <small class="text-muted">
                        Os campos com <i class="fas fa-asterisk text-danger me-1 lf-fs-10"></i> vermelho são obrigatórios
                    </small>
                </div>

                <div class="section-title">
                    <i class="fas fa-users section-icon"></i>
                    Composição
                </div>

                <p>Informe os compositores da música e seus respectivos percentuais de participação.</p>

                <!-- Campo oculto para armazenar o percentual do compositor principal -->
                <input type="hidden" id="percentual_cedido" name="percentual_cedido" value="">

                <div class="mb-4 d-flex justify-content-between align-items-start flex-wrap gap-2">
                    <div>
                        <label class="form-label">Manter Percentuais Iguais?</label>
                        <div class="form-check">
                            <input class="form-check-input" type="radio" name="percentuais_iguais"
                                   id="percentuais_iguais_sim" value="sim">
                            <label class="form-check-label" for="percentuais_iguais_sim">
                                Sim
                            </label>
                        </div>
                        <div class="form-check">
                            <input class="form-check-input" type="radio" name="percentuais_iguais"
                                   id="percentuais_iguais_nao" value="nao" checked>
                            <label class="form-check-label" for="percentuais_iguais_nao">
                                Não
                            </label>
                        </div>
                    </div>

                    <!-- Alerta de excesso de percentual -->
                    <div id="alerta-excesso-percentual" class="d-none animate__fadeIn lf-alert-copyright-wrapper">
                        <i class="far fa-copyright text-danger me-2"></i>
                        <span class="lf-alert-copyright-label">Direito autoral excedido em:</span>
                        <span id="valor-excedido-badge" class="lf-alert-copyright-badge">20%</span>
                    </div>
                </div>

                <!-- Compositores existentes -->
                <div id="compositores_existentes">
                    <div class="composer-item" id="compositor-principal">
                        <div class="flex-grow-1">
                            <strong>Compositor Principal</strong>
                            <div class="d-flex justify-content-between align-items-center mt-2 me-2 gap-3">
                                <span class="lf-fs-16 text-muted"><span id="compositor_principal_nome"></span></span>
                                <div class="d-flex align-items-center flex-shrink-0">
                                    <span class="percentage-badge">0.00%</span>
                                </div>
                            </div>
                        </div>
                        <!-- Sem botão de remover para o compositor principal -->
                    </div>
                </div>

                <!-- Adicionar novo compositor -->
                <div class="row mt-3">
                    <div class="col-md-6">
                        <div class="d-flex justify-content-between align-items-end">
                            <div>Nome Artístico</div>
                            <small class="text-primary mb-1 lf-cursor-pointer lf-fs-11" id="btn-convidar-amigo">
                                <i class="fas fa-user-plus"></i> Convidar Amigo (+2 créditos)
                            </small>
                        </div>
                        <select class="form-select w-100" id="novo_compositor_nome" data-placeholder="Digite para buscar ou adicione um novo compositor...">
                        </select>
                    </div>
                    <div class="col-md-6" id="percentual-container" >
                        <div>Percentual (%)</div>
                        <input type="number" class="form-control" id="novo_compositor_percentual" min="0" max="100"
                               step="0.01" placeholder="Ex: 25.00">

                        <!-- Loader para recálculo de percentuais -->
                        <div id="percentuais-loader"
                             class="text-center mt-2 p-2" style="display: none;">
                            <!-- Conteúdo será inserido dinamicamente pelo JavaScript -->
                        </div>
                    </div>
                </div>

                <div class="d-flex justify-content-end mt-2">
                    <button class="btn btn-outline-primary" type="button" id="btn-add-compositor">
                        <i class="fas fa-plus"></i> Adicionar Compositor
                    </button>
                </div>

                <!-- Aviso informativo -->
                <div class="info-alert mt-4">
                    <i class="fas fa-info-circle"></i>
                    <div>Clique no percentual de qualquer compositor para editar diretamente.</div>
                </div>

                <div class="d-flex justify-content-between mt-4">
                    <button type="button" class="btn btn-secondary" id="btn-back-step9">
                        <i class="fas fa-arrow-left"></i> Anterior
                    </button>
                    <button type="button" class="btn btn-primary" id="btn-continue-step9">
                        Avançar <i class="fas fa-arrow-right"></i>
                    </button>
                </div>
            </div>

<style>
    /* Bordas para indicação de percentuais */
    .composer-item {
        border: 2px solid #a5c0ff24;
        border-radius: 8px;
        padding: 20px 25px;
        margin-bottom: 20px;
        transition: border-color 0.3s ease, box-shadow 0.3s ease;
    }
    
    .composer-item:hover {
        box-shadow: 0 5px 15px rgb(127 134 211 / 29%);
        border: 1px solid #0000ff21;
    }
    
    .composer-item.borda-vermelha,
    #compositor-principal.borda-vermelha {
        border: 2px solid #dc3545 !important;
        box-shadow: 0 0 5px rgba(220, 53, 69, 0.3) !important;
    }
    
    .composer-item.borda-verde-pisca,
    #compositor-principal.borda-verde-pisca {
        animation: piscar-verde 0.5s ease-in-out 4;
        border: 2px solid #28a745 !important;
    }
    
    @keyframes piscar-verde {
        0%, 100% { border-color: #28a745; box-shadow: 0 0 5px rgba(40, 167, 69, 0.3); }
        50% { border-color: #20c997; box-shadow: 0 0 15px rgba(40, 167, 69, 0.6); }
    }
    
    .btn.bloqueado {
        opacity: 0.6;
        cursor: not-allowed;
    }
    
    .percentage-badge {
        background-color: #eef2ff !important;
        color: #4352af !important;
        padding: 6px 14px !important;
        border-radius: 30px !important;
        font-weight: 700 !important;
        box-shadow: none !important;
    }

    /* Ajuste para o Select2 do Nome Artístico para igualar aos outros campos */
    .col-md-6 .select2-container--bootstrap-5 .select2-selection {
        min-height: 58px !important;
        border-radius: 12px !important;
        background-color: #f8fafc !important;
        border: 2px solid #f1f5f9 !important;
        display: flex;
        align-items: center;
    }
    
    .col-md-6 .select2-container--bootstrap-5 .select2-selection--single .select2-selection__rendered {
        padding-left: 20px !important;
        font-family: 'Outfit', sans-serif !important;
        font-weight: 600 !important;
        color: #334155 !important;
    }

    /* Esconder botões, campos de adição, alertas e indicação se os dados forem importados */
    body.dados-importados-ativos .remove-btn,
    body.dados-importados-ativos #step9 .remove-btn,
    body.dados-importados-ativos .delete-composer-btn,
    body.dados-importados-ativos #step9 #btn-add-compositor,
    body.dados-importados-ativos #step9 #btn-convidar-amigo,
    body.dados-importados-ativos #step9 #alerta-excesso-percentual,
    body.dados-importados-ativos #step9 .info-alert,
    body.dados-importados-ativos #step9 .row.mt-3 {
        display: none !important;
    }

    /* Visual dos compositores desabilitados em tons de cinza */
    body.dados-importados-ativos .composer-item {
        filter: grayscale(1) !important;
        opacity: 0.6 !important;
        pointer-events: none !important;
        background-color: #f8f9fa !important;
        border-color: #e2e8f0 !important;
    }

    /* Garantir que o compositor principal também fique cinza */
    body.dados-importados-ativos #compositor-principal {
        filter: grayscale(1) !important;
        opacity: 0.6 !important;
    }
</style>