            <div class="form-section" id="step3">
                <div class="steps">
                    <div class="step completed">1</div>
                    <div class="step completed">2</div>
                    <div class="step active">3</div>
                    <div class="step">4</div>
                    <div class="step">5</div>
                    <div class="step">6</div>
                    <div class="step">7</div>
                    <div class="step">8</div>
                    <div class="step">9</div>
                    <div class="step">10</div>
                </div>
                <div class="steps-progress">
                    <div class="steps-progress-bar lf-w-25p"></div>
                </div>

                <!-- Legenda para campos obrigatórios -->
                <div class="text-center mb-3" id="legenda-campos-obrigatorios">
                    <small class="text-muted">
                    Os campos com <i class="fas fa-asterisk text-danger me-1 lf-fs-10"></i> vermelho são obrigatórios
                    </small>
                </div>

                <div class="section-title">
                    <i class="fas fa-phone section-icon"></i>
                    Seus Dados De Contatos (Cedente)
                </div>

                <!-- Fase 3, R2 - Row com 2 campos -->
                <div class="row mb-3">
                    <div class="col-md-6">
                        <div>E-mail <span class="required">*</span></div>
                        <input type="email" class="form-control" id="email" name="email" required>
                        <div class="invalid-feedback">Por favor, informe um e-mail válido.</div>
                    </div>

                    <div class="col-md-6">
                        <div>Telefone <span class="required">*</span></div>
                        <div class="phone-group form-control" id="phone-wrap-telefone">
                            <div class="lf-relative lf-flex-shrink-0">
                                <button type="button" id="countrySelector-telefone" class="btn btn-light lf-country-selector-btn">
                                    <img id="countryFlag-telefone" src="{{ config('app.url') . '/images/flags/br.svg' }}" alt="br" width="24" class="lf-country-flag-icon">
                                    <span id="countryCode-telefone">+55</span>
                                    <span>▼</span>
                                </button>
                                <div id="countryDropdown-telefone" class="lf-country-dropdown"
                                     style="display:none;">
                                    <input type="text" id="countrySearch-telefone" placeholder="Buscar país..." class="lf-country-search">
                                    <div id="countryList-telefone" class="lf-country-list"></div>
                                </div>
                            </div>
                            <input type="tel" id="telefone" name="telefone" required>
                        </div>
                        <div class="invalid-feedback">Por favor, informe seu telefone.</div>
                    </div>
                </div>

                <!-- Fase 3, R2 - Segunda row com 2 campos -->
                <div class="row mb-3">
                    <div class="col-md-6">
                        <div>WhatsApp</div>
                        <div class="phone-group form-control" id="phone-wrap-whatsapp">
                            <div class="lf-relative lf-flex-shrink-0">
                                <button type="button" id="countrySelector-whatsapp" class="btn btn-light lf-country-selector-btn">
                                    <img id="countryFlag-whatsapp" src="{{ config('app.url') . '/images/flags/br.svg' }}" alt="br" width="24" class="lf-country-flag-icon">
                                    <span id="countryCode-whatsapp">+55</span>
                                    <span>▼</span>
                                </button>
                                <div id="countryDropdown-whatsapp" class="lf-country-dropdown"
                                     style="display:none;">
                                    <input type="text" id="countrySearch-whatsapp" placeholder="Buscar país..." class="lf-country-search">
                                    <div id="countryList-whatsapp" class="lf-country-list"></div>
                                </div>
                            </div>
                            <input type="tel" id="whatsapp" name="whatsapp">
                        </div>
                    </div>

                    <div class="col-md-6">
                        <div>Redes Sociais (Instagram, Facebook, etc)</div>
                        <input type="text" class="form-control" id="redes_sociais" name="redes_sociais">
                    </div>
                </div>

                <div class="d-flex justify-content-between mt-4">
                    <button type="button" class="btn btn-secondary" id="btn-back-step3">
                        <i class="fas fa-arrow-left"></i> Anterior
                    </button>
                    <!-- Botão 'Salvar Meus Dados' removido conforme solicitado -->
                    <button type="button" class="btn btn-primary" id="btn-continue-step3">
                        Avançar <i class="fas fa-arrow-right"></i>
                    </button>
                </div>
            </div>

            <!-- Etapa 4: Informações do Licenciamento -->