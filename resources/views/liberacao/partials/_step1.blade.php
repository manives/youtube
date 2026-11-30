            <div class="form-section" id="step1">
                <div class="steps">
                    <div class="step active">1</div>
                    <div class="step">2</div>
                    <div class="step">3</div>
                    <div class="step">4</div>
                    <div class="step">5</div>
                    <div class="step">6</div>
                    <div class="step">7</div>
                    <div class="step">8</div>
                    <div class="step">9</div>
                    <div class="step">10</div>
                </div>
                <div class="steps-progress">
                    <div class="steps-progress-bar lf-w-0p"></div>
                </div>

                <!-- Legenda para campos obrigatórios -->
                <div class="text-center mb-3" id="legenda-campos-obrigatorios">
                    <small class="text-muted">
                        Os campos com <i class="fas fa-asterisk text-danger me-1 fs-10"></i> vermelho são obrigatórios
                    </small>
                </div>

                <div class="section-title d-flex justify-content-between align-items-center">
                    <h3 class="mb-0 fw-700 d-flex align-items-center">
                        <i class="fas fa-user section-icon"></i>
                        Seus Dados Pessoais (Cedente)
                    </h3>
                    <button type="button" id="btn-clear-fase1" class="btn-clear-form" onclick="limparDadosFase(1, true)" style="flex-shrink: 0;">
                        <i class="fas fa-eraser"></i> Limpar Dados
                    </button>
                </div>

                <!-- Fase 1, R2 - Row com 2 campos -->
                <div class="row mb-3">
                    <div class="col-md-6">
                        <div>Nome Completo <span class="required">*</span></div>
                        <input type="text" class="form-control" id="nome_completo" name="nome_completo" required>
                        <div class="invalid-feedback">Por favor, informe seu nome completo.</div>
                    </div>

                    <div class="col-md-6">
                        <div>Nome Artístico <span class="required">*</span></div>
                        <input type="text" class="form-control" id="nome_artistico" name="nome_artistico" required>
                        <div class="invalid-feedback">Por favor, informe seu nome artístico.</div>
                        <div id="suggestions-nome_artistico" class="mt-2 d-none gap-1 flex-wrap"></div>
                    </div>
                </div>

                <!-- Fase 1, R3 - Row com 3 campos -->
                <div class="row mb-3">
                    <div class="col-md-4">
                        <div>CPF <span class="required">*</span></div>
                        <input type="text" class="form-control" id="cpf" name="cpf" required>
                        <div class="invalid-feedback">Por favor, informe um CPF válido.</div>
                    </div>

                    <div class="col-md-4">
                        <div>Data de Nascimento <span class="required conditional-data-nascimento d-none">*</span></div>
                        <input type="date" class="form-control" id="data_nascimento" name="data_nascimento">
                        <div class="invalid-feedback">Por favor, informe sua data de nascimento.</div>
                    </div>

                    <div class="col-md-4">
                        <div>Nacionalidade</div>
                        <input type="text" class="form-control" id="nacionalidade" name="nacionalidade"
                               value="Brasileiro(a)" required>
                        <div class="invalid-feedback">Por favor, informe sua nacionalidade.</div>
                    </div>
                </div>

                <!-- Fase 1, R2 - Row com 2 campos (RG e Órgão Expedidor) -->
                <div class="row mb-3">
                    <div class="col-md-6">
                        <div>RG <span class="conditional-required text-danger d-none">*</span></div>
                        <input type="text" class="form-control" id="rg" name="rg">
                        <div class="invalid-feedback">Por favor, informe um RG válido.</div>
                    </div>

                    <div class="col-md-6">
                        <div>Órgão Expedidor <span class="conditional-required text-danger d-none">*</span></div>
                        <input type="text" class="form-control" id="org_expeditor" name="org_expeditor" placeholder="Ex: SSP/SP">
                        <div class="invalid-feedback">Por favor, informe o órgão expedidor.</div>
                    </div>
                </div>

                <div class="mt-5">
                    <div class="mb-3">
                        <p class="text-muted fs-09 fw-500">
                            <i class="fas fa-info-circle me-1"></i> Utilize uma das opções abaixo para preencher seus
                            dados ou continue manualmente
                        </p>
                    </div>
                    <div class="row mb-4">
                        <div class="col-md-6 mb-3 mb-md-0">
                            <button type="button" class="btn w-100 lf-btn-coral max-w-100" id="btn-importar-txt"
                                    data-bs-toggle="modal" data-bs-target="#modalImportarTxt">
                                <i class="fas fa-file-text me-2"></i>IMPORTAR CEDENTE -> TEXTO
                            </button>
                        </div>
                        <div class="col-md-6 mb-3 mb-md-0">
                            <button type="button" class="btn w-100 lf-btn-red max-w-100" id="btn-importar-meus-dados">
                                <i class="fas fa-upload me-2"></i>IMPORTAR CEDENTE -> ARQUIVO
                            </button>
                        </div>
                    </div>

                    @if(config('app.env') !== 'production')
                        <div class="row mb-4">
                            <div class="col-12 d-flex justify-content-center">
                                <button type="button" class="btn w-100 lf-btn-outline-indigo max-w-400" id="btn-preencher-teste">
                                    <i class="fas fa-vial me-2"></i> Preencher Dados De Teste
                                </button>
                            </div>
                        </div>
                    @endif
                    <div class="row mt-3">
                        <div class="col-12 d-flex justify-content-center">
                            <button type="button" class="btn lf-btn-next" id="btn-continue-step1">
                                Avançar <i class="fas fa-arrow-right ms-2"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Etapa 2: Seu Endereço -->