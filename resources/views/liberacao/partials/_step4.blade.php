            <div class="form-section" id="step4">
                <div class="steps">
                    <div class="step completed">1</div>
                    <div class="step completed">2</div>
                    <div class="step completed">3</div>
                    <div class="step active">4</div>
                    <div class="step">5</div>
                    <div class="step">6</div>
                    <div class="step">7</div>
                    <div class="step">8</div>
                    <div class="step">9</div>
                    <div class="step">10</div>
                </div>
                <div class="steps-progress">
                    <div class="steps-progress-bar lf-w-40p"></div>
                </div>

                <!-- Legenda para campos obrigatórios -->
                <div class="text-center mb-3" id="legenda-campos-obrigatorios">
                    <small class="text-muted">
                    Os campos com <i class="fas fa-asterisk text-danger me-1 lf-fs-10"></i> vermelho são obrigatórios
                    </small>
                </div>

                <div class="section-title">
                    <i class="fas fa-file-contract section-icon"></i>
                    Informações do Licenciamento
                </div>

                <!-- Fase 4, R2 - Row com 2 campos -->
                <div class="row mb-3">
                    <div class="col-md-6">
                        <div>Tipo de Licenciamento <span class="required">*</span></div>
                        <select class="form-control" id="tipo_liberacao" name="tipoLiberacao" required>
                            <option value="Simples sem ônus" selected>Simples Sem Ônus</option>
                            <option value="Simples com ônus">Simples com ônus</option>
                            <option value="Exclusiva sem ônus">Exclusiva sem ônus</option>
                            <option value="Exclusiva com ônus">Exclusiva com ônus</option>
                        </select>
                        <div class="invalid-feedback">Por favor, informe o tipo de licenciamento.</div>
                    </div>

                    <div class="col-md-6">
                        <div>Valor do Ônus (R$) <span class="required">*</span></div>
                        <input type="text" class="form-control" id="valor_onus" name="valor_onus">
                        <div class="invalid-feedback">Por favor, informe o valor do ônus.</div>
                    </div>
                </div>

                <!-- Seção do Favorecido - Aparece apenas paro licenciamentos com ônus -->
                <div id="secao-favorecido" class="mt-4" style="display: none;">
                    <h6 class="mb-3">
                        <i class="fas fa-user-check text-primary me-2"></i>
                        Dados do Favorecido
                    </h6>

                    <!-- Row 1: Nome do Favorecido e Chave PIX -->
                    <div class="row mb-3">
                        <div class="col-md-6">
                            <div>Nome do Favorecido <span class="required">*</span></div>
                            <input type="text" class="form-control" id="favorecido_nome" name="favorecido_nome">
                            <div class="invalid-feedback">Por favor, informe o nome do favorecido.</div>
                        </div>
                        <div class="col-md-6">
                            <div>Chave PIX <span class="required">*</span></div>
                            <input type="text" class="form-control" id="favorecido_chave_pix" name="favorecido_chave_pix">
                            <div class="invalid-feedback">Por favor, informe a chave PIX do favorecido.</div>
                        </div>
                    </div>

                    <!-- Row 2: Número de Parcelas e Data da Primeira Parcela -->
                    <div class="row mb-3">
                        <div class="col-md-6">
                            <div>Número de Parcelas <span class="required">*</span></div>
                            <select class="form-control" id="favorecido_num_parcelas" name="favorecido_num_parcelas">
                                <option value="">Selecione...</option>
                                <option value="1">1 parcela (À vista)</option>
                                <option value="2">2 parcelas</option>
                                <option value="3">3 parcelas</option>
                                <option value="4">4 parcelas</option>
                                <option value="5">5 parcelas</option>
                                <option value="6">6 parcelas</option>
                                <option value="7">7 parcelas</option>
                                <option value="8">8 parcelas</option>
                                <option value="9">9 parcelas</option>
                                <option value="10">10 parcelas</option>
                                <option value="11">11 parcelas</option>
                                <option value="12">12 parcelas</option>
                            </select>
                            <div class="invalid-feedback">Por favor, informe o número de parcelas.</div>
                        </div>
                        <div class="col-md-6">
                            <div>Data da Primeira Parcela <span class="required">*</span></div>
                            <input type="date" class="form-control" id="favorecido_data_primeira" name="favorecido_data_primeira">
                            <div class="invalid-feedback">Por favor, informe a data da primeira parcela.</div>
                        </div>
                    </div>

                    <!-- Grid de Parcelas -->
                    <div id="grid-parcelas" class="mt-4" style="display: none;">
                        <h6 class="mb-3">
                            <i class="fas fa-table text-success me-2"></i>
                            Cronograma de Parcelas
                        </h6>
                        <div class="table-responsive">
                            <table class="table table-striped table-hover">
                                <thead class="table-primary">
                                    <tr>
                                        <th class="lf-w-20p">Parcela</th>
                                        <th class="lf-w-40p">Data de Vencimento</th>
                                        <th class="lf-w-40p">Valor (R$)</th>
                                    </tr>
                                </thead>
                                <tbody id="tbody-parcelas">
                                    <!-- Linhas das parcelas serão geradas dinamicamente -->
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                <!-- Fase 4, R3 - Row com 3 campos -->
                <div class="row mb-3">
                    <div class="col-md-4">
                        <div>Vigência em (meses) <span class="required">*</span></div>
                        <input type="number" class="form-control" id="vigencia_liberacao" name="vigencia_liberacao"
                               value="12" required>
                        <div class="invalid-feedback">Por favor, informe a vigência do licenciamento.</div>
                    </div>

                    <div class="col-md-4">
                        <div>Disponibilidade <span class="required">*</span></div>
                        <select class="form-control" id="formato_disponibilidade" name="formatoDisponibilidade"
                                required>
                            <option value="Todos (físicos e digitais)" selected>Todos (físicos e digitais)</option>
                            <option value="Apenas físicos">Apenas físicos</option>
                            <option value="Apenas digitais">Apenas digitais</option>
                        </select>
                        <div class="invalid-feedback">Por favor, informe o formato de disponibilidade.</div>
                    </div>

                    <div class="col-md-4">
                        <div>Data do Licenciamento <span class="required">*</span></div>
                        <input type="date" class="form-control" id="data_liberacao" name="data_liberacao" required>
                        <div class="invalid-feedback">Por favor, informe a data do licenciamento.</div>
                    </div>
                </div>


                <div class="d-flex justify-content-between mt-4">
                    <button type="button" class="btn btn-secondary" id="btn-back-step4">
                        <i class="fas fa-arrow-left"></i> Anterior
                    </button>
                    <button type="button" class="btn lf-btn-import" id="btn-importar-dados">
                        <i class="fas fa-file-import me-2"></i>IMPORTAR -> DADOS DO LICENCIAMENTO
                    </button>
                    <button type="button" class="btn btn-primary" id="btn-continue-step4">
                        Avançar <i class="fas fa-arrow-right"></i>
                    </button>
                </div>
            </div>

            <!-- Etapa 5: Dados do Artista -->