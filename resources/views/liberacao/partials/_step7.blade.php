            <div class="form-section" id="step7">
                <div class="steps">
                    <div class="step completed">1</div>
                    <div class="step completed">2</div>
                    <div class="step completed">3</div>
                    <div class="step completed">4</div>
                    <div class="step completed">5</div>
                    <div class="step completed">6</div>
                    <div class="step active">7</div>
                    <div class="step">8</div>
                    <div class="step">9</div>
                    <div class="step">10</div>
                </div>
                <div class="steps-progress">
                    <div class="steps-progress-bar lf-w-70p"></div>
                </div>

                <!-- Legenda para campos obrigatórios -->
                <div class="text-center mb-3" id="legenda-campos-obrigatorios">
                    <small class="text-muted">
                    Os campos com <i class="fas fa-asterisk text-danger me-1 lf-fs-10"></i> vermelho são obrigatórios
                    </small>
                </div>

                <div class="section-title">
                    <i class="fas fa-music section-icon"></i>
                    Dados da Letra
                </div>

                <div class="row g-3">
                    <div class="col-12">
                        <div>Título da Música <span class="required">*</span></div>
                        <input type="text" class="form-control" id="titulo_musica" name="titulo_musica" required>
                        <div class="invalid-feedback">Por favor, informe o título da música.</div>
                    </div>

                    <div class="col-12">
                        <div class="form-check form-switch p-3 bg-light rounded-3 mb-3">
                            <input class="form-check-input ms-0 me-2" type="checkbox" name="is_instrumental" id="is_instrumental" value="1">
                            <label class="form-check-label fw-bold" for="is_instrumental">🎹 Música Instrumental?</label>
                        </div>
                    </div>

                    <div class="col-12" id="container_letra">
                        <div>Letra da Música <span class="required" id="letra_asterisk">*</span> <small class="text-muted" id="letra_optional_text" style="display: none;">(Opcional para instrumental)</small></div>
                        <textarea class="form-control" id="letra_musica" name="letra_musica" rows="10" required></textarea>
                        <div class="invalid-feedback">Por favor, informe a letra da música.</div>
                    </div>
                </div>

                <div class="d-flex justify-content-between mt-4">
                    <button type="button" class="btn btn-secondary" id="btn-back-step7">
                        <i class="fas fa-arrow-left"></i> Anterior
                    </button>
                    <button type="button" class="btn btn-primary" id="btn-continue-step7">
                        Avançar <i class="fas fa-arrow-right"></i>
                    </button>
                </div>
            </div>

            <!-- Etapa 8: Cláusulas Personalizadas -->