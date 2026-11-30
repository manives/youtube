            <div class="form-section" id="step5">
                <div class="steps">
                    <div class="step completed">1</div>
                    <div class="step completed">2</div>
                    <div class="step completed">3</div>
                    <div class="step completed">4</div>
                    <div class="step active">5</div>
                    <div class="step">6</div>
                    <div class="step">7</div>
                    <div class="step">8</div>
                    <div class="step">9</div>
                    <div class="step">10</div>
                </div>
                <div class="steps-progress">
                    <div class="steps-progress-bar lf-w-50p" style="width: 50%"></div>
                </div>

                <!-- Legenda para campos obrigatórios -->
                <div class="text-center mb-3" id="legenda-campos-obrigatorios">
                    <small class="text-muted">
                    Os campos com <i class="fas fa-asterisk text-danger me-1 fs-10"></i> vermelho são obrigatórios
                    </small>
                </div>

                <div class="section-title">
                    <i class="fas fa-music section-icon"></i>
                    Dados do Artista
                </div>

                <!-- Busca de Perfil de Artista -->
                <div class="row mb-4">
                    <div class="col-md-12">
                        <div class="card border-0 shadow-sm bg-light">
                            <div class="card-body p-3">
                                <label for="buscar_artista_registrado" class="form-label small fw-bold text-primary mb-2">
                                    <i class="fas fa-search me-1"></i> BUSCAR PERFIL DE ARTISTA SALVO
                                </label>
                                <select id="buscar_artista_registrado" class="form-control select2-buscavel" 
                                        data-placeholder="Digite o nome do artista para carregar dados..."
                                        data-ajax-url="{{ route('liberacao.perfil.buscar', ['tipo' => 'artista']) }}">
                                    <option value=""></option>
                                </select>
                                <div class="form-text mt-2 small">
                                    <i class="fas fa-info-circle me-1"></i> Digite para buscar artistas de contratos que você já gerou anteriormente.
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Fase 5, R2 - Primeira row com 2 campos -->
                <div class="row mb-3">
                    <div class="col-md-6">
                        <div>Nome Completo <span class="required">*</span></div>
                        <input type="text" class="form-control" id="artista_nome_completo" name="artista_nome_completo"
                               required>
                        <div class="invalid-feedback">Por favor, informe o nome completo.</div>
                    </div>
                    <div class="col-md-6">
                        <div>Nome Artístico <span class="required">*</span></div>
                        <input type="text" class="form-control" id="artista_nome_artistico"
                               name="artista_nome_artistico" required>
                        <div class="invalid-feedback">Por favor, informe o nome artístico.</div>
                        <div id="suggestions-artista_nome_artistico" class="mt-2 d-none gap-1 flex-wrap"></div>
                    </div>
                </div>

                <!-- Fase 5, R2 - Segunda row com 2 campos -->
                <div class="row mb-3">
                    <div class="col-md-6">
                        <div>CPF <span class="required">*</span></div>
                        <input type="text" class="form-control" id="artista_cpf" name="artista_cpf" required>
                        <div class="invalid-feedback">Por favor, informe o CPF.</div>
                    </div>
                    <div class="col-md-6">
                        <div>Data de Nascimento</div>
                        <input type="date" class="form-control" id="artista_data_nascimento"
                               name="artista_data_nascimento">
                        <div class="invalid-feedback">Por favor, informe uma data válida.</div>
                    </div>
                </div>

                <!-- Dados Residenciais do Artista -->
                <div class="mt-4 mb-3">
                    <div class="d-flex align-items-center">
                        <i class="fas fa-map-marker-alt text-primary me-2"></i>
                        <strong>Dados Residenciais</strong>
                    </div>
                </div>

                <!-- Fase 5, R3 - Terceira row com 3 campos -->
                <div class="row mb-3">

                    <div class="col-md-4">
                        <div>CEP <span class="required">*</span></div>
                        <input type="text" class="form-control" id="artista_cep" name="artista_cep" required>
                        <div class="invalid-feedback">Por favor, informe o CEP.</div>
                    </div>

                    <div class="col-md-8">
                        <div>Logradouro <span class="required">*</span></div>
                        <input type="text" class="form-control" id="artista_logradouro" name="artista_logradouro"
                               required>
                        <div class="invalid-feedback">Por favor, informe o logradouro.</div>
                    </div>
                </div>

                <!-- Fase 5, R3 - Quarta row com 3 campos -->
                <div class="row mb-3">

                    <div class="col-md-4">
                        <div>Bairro <span class="required">*</span></div>
                        <input type="text" class="form-control" id="artista_bairro" name="artista_bairro" required>
                        <div class="invalid-feedback">Por favor, informe o bairro.</div>
                    </div>

                    <div class="col-md-4">
                        <div>Cidade <span class="required">*</span></div>
                        <input type="text" class="form-control" id="artista_cidade" name="artista_cidade" required>
                        <div class="invalid-feedback">Por favor, informe a cidade.</div>
                    </div>

                    <div class="col-md-4">
                        <div>Estado (UF) <span class="required">*</span></div>
                        <select class="form-control" id="artista_estado" name="artista_estado" required>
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
                        <input type="text" class="form-control" id="artista_numero" name="artista_numero">
                    </div>

                    <div class="col-md-6">
                        <div>Complemento</div>
                        <input type="text" class="form-control" id="artista_complemento" name="artista_complemento">
                    </div>

                </div>

                <!-- Dados de Contato do Artista -->
                <div class="mt-4 mb-3">
                    <div class="d-flex align-items-center">
                        <i class="fas fa-phone text-primary me-2"></i>
                        <strong>Dados de Contato</strong>
                    </div>
                </div>

                <div class="row mb-3">

                    <div class="col-md-6">
                        <div>Telefone <span class="required">*</span></div>
                        <div class="phone-group form-control" id="phone-wrap-artista_telefone">
                            <div class="position-relative flex-shrink-0">
                                <button type="button" id="countrySelector-artista_telefone" class="btn btn-light lf-country-selector">
                                    <img id="countryFlag-artista_telefone" src="{{ config('app.url') . '/images/flags/br.svg' }}" alt="br" class="lf-country-flag">
                                    <span id="countryCode-artista_telefone">+55</span>
                                    <span>▼</span>
                                </button>
                                <div id="countryDropdown-artista_telefone" class="lf-country-dropdown" style="display: none;">
                                    <input type="text" id="countrySearch-artista_telefone" placeholder="Buscar país..." class="lf-country-search">
                                    <div id="countryList-artista_telefone" class="lf-country-list"></div>
                                </div>
                            </div>
                            <input type="tel" id="artista_telefone" name="artista_telefone" required>
                        </div>
                        <div class="invalid-feedback">Por favor, informe o telefone.</div>
                    </div>

                    <div class="col-md-6">
                        <div>E-mail</div>
                        <input type="email" class="form-control" id="artista_email" name="artista_email">
                        <div class="invalid-feedback">Por favor, informe um e-mail válido.</div>
                    </div>
                </div>

                <!-- Botão de importar em linha separada para mobile -->
                <div class="text-center mb-3 d-block d-md-none">
                    <button type="button" class="btn w-100 lf-btn-import" id="btn-importar-txt-cessionario">
                        <i class="fas fa-file-text me-2"></i>IMPORTAR -> DADOS DO CESSIONÁRIO
                    </button>
                </div>

                <!-- Navegação normal para desktop -->
                <div class="d-flex justify-content-between mt-4">
                    <button type="button" class="btn btn-secondary" id="btn-back-step5">
                        <i class="fas fa-arrow-left"></i> Anterior
                    </button>
                    <!-- Botão de importar para desktop -->
                    <button type="button" class="btn d-none d-md-block lf-btn-import max-w-100" id="btn-importar-txt-cessionario-desktop">
                        <i class="fas fa-file-text me-2"></i>IMPORTAR -> DADOS DO CESSIONÁRIO
                    </button>
                    <button type="button" class="btn btn-primary" id="btn-continue-step5">
                        Avançar <i class="fas fa-arrow-right"></i>
                    </button>
                </div>
            </div>

            <!-- Etapa 6: Responsável pela Licenciamento da Obra -->