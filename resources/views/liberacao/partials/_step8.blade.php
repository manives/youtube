            <div class="form-section" id="step8">
                <div class="steps">
                    <div class="step completed">1</div>
                    <div class="step completed">2</div>
                    <div class="step completed">3</div>
                    <div class="step completed">4</div>
                    <div class="step completed">5</div>
                    <div class="step completed">6</div>
                    <div class="step completed">7</div>
                    <div class="step active">8</div>
                    <div class="step">9</div>
                    <div class="step">10</div>
                </div>
                <div class="steps-progress">
                    <div class="steps-progress-bar lf-w-80p" style="width: 80%"></div>
                </div>

                <!-- Legenda para campos obrigatórios -->
                <div class="text-center mb-3" id="legenda-campos-obrigatorios">
                    <small class="text-muted">
                        Os campos com <i class="fas fa-asterisk text-danger me-1" class="lf-fs-10"></i> vermelho são obrigatórios
                    </small>
                </div>

                <div class="section-title">
                    <i class="fas fa-gavel section-icon"></i>
                    Cláusulas Personalizadas
                </div>

                <p>Adicione cláusulas personalizadas ao contrato. Estas cláusulas serão adicionadas ao final das
                    cláusulas padrão.</p>

                <!-- Cláusulas existentes -->
                <div id="clausulas_existentes">
                    <!-- As cláusulas serão inseridas aqui dinamicamente -->
                </div>

                <!-- Adicionar nova cláusula -->
                <div class="input-group mt-3">
                    <textarea class="form-control" id="nova_clausula" rows="4"
                              placeholder="Digite o texto da cláusula personalizada aqui"></textarea>
                </div>

                <div class="d-flex justify-content-end mt-2">
                    <button class="btn btn-outline-primary" type="button" id="btn-add-clausula">
                        <i class="fas fa-plus"></i> Adicionar Cláusula
                    </button>
                </div>

                <!-- Aviso informativo -->
                <div class="info-alert mt-4">
                    <i class="fas fa-info-circle"></i>
                    <div>As cláusulas personalizadas serão incluídas no contrato gerado, após as cláusulas padrão.</div>
                </div>

                <div class="d-flex justify-content-between mt-4">
                    <button type="button" class="btn btn-secondary" id="btn-back-step8">
                        <i class="fas fa-arrow-left"></i> Anterior
                    </button>
                    <button type="button" class="btn btn-primary" id="btn-continue-step8">
                        Avançar <i class="fas fa-arrow-right"></i>
                    </button>
                </div>
            </div>

            <!-- Etapa 9: Compositores da Obra -->