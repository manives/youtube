            <div class="form-section" id="step6">
                <div class="steps">
                    <div class="step completed">1</div>
                    <div class="step completed">2</div>
                    <div class="step completed">3</div>
                    <div class="step completed">4</div>
                    <div class="step completed">5</div>
                    <div class="step active">6</div>
                    <div class="step">7</div>
                    <div class="step">8</div>
                    <div class="step">9</div>
                    <div class="step">10</div>
                </div>
                <div class="steps-progress">
                    <div class="steps-progress-bar lf-w-60p" style="width: 60%"></div>
                </div>

                <div class="section-title">
                    <i class="fas fa-user-check section-icon"></i>
                    Responsável pelo Licenciamento da Obra
                </div>

                <!-- Pergunta inicial sobre responsável -->
                <div class="alert alert-info text-center mb-4" id="pergunta-responsavel">
                    <h5><i class="fas fa-question-circle me-2"></i>O artista é o responsável pela obra?</h5>
                    <div class="mt-3">
                        <button type="button" class="btn lf-btn-choice-premium lf-btn-choice-sim me-3" id="btn-artista-responsavel">
                            <i class="fas fa-check me-2"></i>Sim, o artista é o responsável
                        </button>
                        <button type="button" class="btn lf-btn-choice-premium lf-btn-choice-nao" id="btn-outra-pessoa-responsavel">
                            <i class="fas fa-user-plus me-2"></i>Não, é outra pessoa
                        </button>
                    </div>
                </div>

                <!-- Formulário do responsável (inicialmente oculto) -->
                <div id="form-responsavel" style="display: none;">
                
                <!-- Busca de Perfil de Responsável -->
                <div class="row mb-4">
                    <div class="col-md-12">
                        <div class="card border-0 shadow-sm bg-light">
                            <div class="card-body p-3">
                                <label for="buscar_responsavel_registrado" class="form-label small fw-bold text-success mb-2">
                                    <i class="fas fa-search me-1"></i> BUSCAR PERFIL DE RESPONSÁVEL SALVO
                                </label>
                                <select id="buscar_responsavel_registrado" class="form-control select2-buscavel" 
                                        data-placeholder="Digite o nome do responsável para carregar dados..."
                                        data-ajax-url="{{ route('liberacao.perfil.buscar', ['tipo' => 'responsavel']) }}">
                                    <option value=""></option>
                                </select>
                                <div class="form-text mt-2 small">
                                    <i class="fas fa-info-circle me-1"></i> Busque pessoas que já foram responsáveis em seus contratos anteriores.
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Legenda para campos obrigatórios -->
                <div class="text-center mb-3" id="legenda-campos-obrigatorios">
                    <small class="text-muted">
                    Os campos com <i class="fas fa-asterisk text-danger me-1 lf-fs-10"></i> vermelho são obrigatórios
                    </small>
                </div>

                <!-- Fase 6, R2 - Primeira row com 1 campo -->
                <div class="row mb-3">
                    <div class="col-md-12">
                        <div>Nome Completo <span class="required">*</span></div>
                        <input type="text" class="form-control" id="responsavel_nome_completo" name="responsavel_nome_completo"
                               required disabled>
                        <div class="invalid-feedback">Por favor, informe o nome completo.</div>
                    </div>
                </div>

                <!-- Fase 6, R2 - Segunda row com 2 campos -->
                <div class="row mb-3">
                    <div class="col-md-6">
                        <div>CPF <span class="required">*</span></div>
                        <input type="text" class="form-control" id="responsavel_cpf" name="responsavel_cpf" required disabled>
                        <div class="invalid-feedback">Por favor, informe o CPF.</div>
                    </div>
                    <div class="col-md-6">
                        <div>Data de Nascimento</div>
                        <input type="date" class="form-control" id="responsavel_data_nascimento"
                               name="responsavel_data_nascimento" disabled>
                        <div class="invalid-feedback">Por favor, informe uma data válida.</div>
                    </div>
                </div>

                <!-- Dados Residenciais do Responsável -->
                <div class="mt-4 mb-3">
                    <div class="d-flex align-items-center">
                        <i class="fas fa-map-marker-alt text-primary me-2"></i>
                        <strong>Dados Residenciais</strong>
                    </div>
                </div>

                <!-- Fase 6, R3 - Terceira row com 3 campos -->
                <div class="row mb-3">

                    <div class="col-md-4">
                        <div>CEP <span class="required">*</span></div>
                        <input type="text" class="form-control" id="responsavel_cep" name="responsavel_cep" required disabled>
                        <div class="invalid-feedback">Por favor, informe o CEP.</div>
                    </div>

                    <div class="col-md-8">
                        <div>Logradouro <span class="required">*</span></div>
                        <input type="text" class="form-control" id="responsavel_logradouro" name="responsavel_logradouro"
                               required disabled>
                        <div class="invalid-feedback">Por favor, informe o logradouro.</div>
                    </div>
                </div>

                <!-- Fase 6, R3 - Quarta row com 3 campos -->
                <div class="row mb-3">

                    <div class="col-md-4">
                        <div>Bairro <span class="required">*</span></div>
                        <input type="text" class="form-control" id="responsavel_bairro" name="responsavel_bairro" required disabled>
                        <div class="invalid-feedback">Por favor, informe o bairro.</div>
                    </div>

                    <div class="col-md-4">
                        <div>Cidade <span class="required">*</span></div>
                        <input type="text" class="form-control" id="responsavel_cidade" name="responsavel_cidade" required disabled>
                        <div class="invalid-feedback">Por favor, informe a cidade.</div>
                    </div>

                    <div class="col-md-4">
                        <div>Estado (UF) <span class="required">*</span></div>
                        <select class="form-control" id="responsavel_estado" name="responsavel_estado" required disabled>
                            <option value="">Selecione</option>
                            <option value="AC">Acre</option>
                            <option value="AL">Alagoas</option>
                            <option value="AP">Amapá</option>
                            <option value="AM">Amazonas</option>
                            <option value="BA">Bahia</option>
                            <option value="CE">Ceará</option>
                            <option value="DF">Distrito Federal</option>
                            <option value="ES">Espírito Santo</option>
                            <option value="GO">Goiás</option>
                            <option value="MA">Maranhão</option>
                            <option value="MT">Mato Grosso</option>
                            <option value="MS">Mato Grosso do Sul</option>
                            <option value="MG">Minas Gerais</option>
                            <option value="PA">Pará</option>
                            <option value="PB">Paraíba</option>
                            <option value="PR">Paraná</option>
                            <option value="PE">Pernambuco</option>
                            <option value="PI">Piauí</option>
                            <option value="RJ">Rio de Janeiro</option>
                            <option value="RN">Rio Grande do Norte</option>
                            <option value="RS">Rio Grande do Sul</option>
                            <option value="RO">Rondônia</option>
                            <option value="RR">Roraima</option>
                            <option value="SC">Santa Catarina</option>
                            <option value="SP">São Paulo</option>
                            <option value="SE">Sergipe</option>
                            <option value="TO">Tocantins</option>
                        </select>
                        <div class="invalid-feedback">Por favor, selecione o estado.</div>
                    </div>

                </div>

                <div class="row mb-3">

                    <div class="col-md-6">
                        <div>Número</div>
                        <input type="text" class="form-control" id="responsavel_numero" name="responsavel_numero" disabled>
                    </div>

                    <div class="col-md-6">
                        <div>Complemento</div>
                        <input type="text" class="form-control" id="responsavel_complemento" name="responsavel_complemento" disabled>
                    </div>

                </div>

                <!-- Dados de Contato do Responsável -->
                <div class="mt-4 mb-3">
                    <div class="d-flex align-items-center">
                        <i class="fas fa-phone text-primary me-2"></i>
                        <strong>Dados de Contato</strong>
                    </div>
                </div>

                <div class="row mb-3">

                    <div class="col-md-6">
                        <div>Telefone <span class="required">*</span></div>
                        <div class="phone-group form-control" id="phone-wrap-responsavel_telefone">
                            <div class="position-relative flex-shrink-0">
                                <button type="button" id="countrySelector-responsavel_telefone" class="btn btn-light d-flex align-items-center gap-2" disabled>
                                    <img id="countryFlag-responsavel_telefone" src="{{ config('app.url') . '/images/flags/br.svg' }}" alt="br" width="24" class="lf-rounded-3 h-auto">
                                    <span id="countryCode-responsavel_telefone">+55</span>
                                    <span>▼</span>
                                </button>
                                <div id="countryDropdown-responsavel_telefone" class="lf-country-dropdown-alt" style="display: none;">
                                    <input type="text" id="countrySearch-responsavel_telefone" placeholder="Buscar país..." class="lf-country-search-input">
                                    <div id="countryList-responsavel_telefone" class="lf-country-list-scroll"></div>
                                </div>
                            </div>
                            <input type="tel" id="responsavel_telefone" name="responsavel_telefone" required disabled>
                        </div>
                        <div class="invalid-feedback">Por favor, informe o telefone.</div>
                    </div>

                    <div class="col-md-6">
                        <div>E-mail</div>
                        <input type="email" class="form-control" id="responsavel_email" name="responsavel_email" disabled>
                        <div class="invalid-feedback">Por favor, informe um e-mail válido.</div>
                    </div>
                </div>

                </div>

                <!-- Botão de importar em linha separada para mobile -->
                <div class="text-center mb-3 d-block d-md-none">
                    <button type="button" class="btn w-100" id="btn-importar-txt-responsavel" disabled
                            class="btn lf-btn-whatsapp-pill lf-is-disabled">
                        <i class="fas fa-file-text me-2"></i>IMPORTAR -> DADOS DO RESPONSÁVEL
                    </button>
                </div>

                <!-- Navegação normal para desktop -->
                <div class="d-flex justify-content-between mt-4 lf-nav-buttons-container" id="nav-buttons-step6">
                    <button type="button" class="btn btn-secondary" id="btn-back-step6">
                        <i class="fas fa-arrow-left"></i> Anterior
                    </button>
                    <!-- Botão de importar para desktop -->
                    <button type="button" class="btn d-none d-md-block" id="btn-importar-txt-responsavel-desktop" disabled
                            class="btn lf-btn-whatsapp-pill lf-is-disabled lf-mw-100">
                        <i class="fas fa-file-text me-2"></i>IMPORTAR -> DADOS DO RESPONSÁVEL
                    </button>
                    <button type="button" class="btn btn-primary lf-is-disabled" id="btn-continue-step6" disabled>
                        Avançar <i class="fas fa-arrow-right"></i>
                    </button>
                </div>
            </div>

            <!-- Etapa 7: Título e Letra da Música -->