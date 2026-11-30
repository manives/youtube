            <div class="form-section" id="step2">
                <div class="steps">
                    <div class="step completed">1</div>
                    <div class="step active">2</div>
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
                    <div class="steps-progress-bar lf-w-12-5p"></div>
                </div>

                <!-- Legenda para campos obrigatórios -->
                <div class="text-center mb-3" id="legenda-campos-obrigatorios">
                    <small class="text-muted">
                    Os campos com <i class="fas fa-asterisk text-danger me-1 lf-fs-10"></i> vermelho são obrigatórios
                    </small>
                </div>

                <div class="section-title">
                    <i class="fas fa-home section-icon"></i>
                    Seu Endereço (Cedente)
                </div>

                <!-- Checkbox para desativar obrigatoriedade do endereço -->
                <div class="mb-4" id="checkbox-container-endereco">
                    <div class="form-check checkbox-container-endereco">
                        <input class="form-check-input" type="checkbox" id="desativar_obrigatoriedade_endereco">
                        <label class="form-check-label" for="desativar_obrigatoriedade_endereco">
                            Não tornar o endereço obrigatório?
                        </label>
                    </div>
                    <div id="aviso_endereco" class="alert alert-warning mt-2 d-none lf-fs-09">
                        <i class="fas fa-exclamation-triangle me-2"></i>
                        Desativar a obrigatoriedade dos campos com intuito de querer omitir sua residência pode tornar fraco juridicamente o contrato.
                    </div>
                </div>

                <!-- Fase 2, R3 - Row com 3 campos -->
                <div class="row mb-3">
                    <div class="col-md-4">
                        <div>CEP <span class="required">*</span></div>
                        <input type="text" class="form-control" id="cep" name="cep" required>
                        <div class="invalid-feedback">Por favor, informe um CEP válido.</div>
                    </div>

                    <div class="col-md-4">
                        <div>Bairro <span class="required">*</span></div>
                        <input type="text" class="form-control" id="bairro" name="bairro" required>
                        <div class="invalid-feedback">Por favor, informe seu bairro.</div>
                    </div>

                    <div class="col-md-4">
                        <div>Cidade <span class="required">*</span></div>
                        <input type="text" class="form-control" id="cidade" name="cidade" required>
                        <div class="invalid-feedback">Por favor, informe sua cidade.</div>
                    </div>
                </div>

                <!-- Fase 2, R2 - Row com 2 campos -->
                <div class="row mb-3">
                    <div class="col-md-6">
                        <div>Logradouro <span class="required">*</span></div>
                        <input type="text" class="form-control" id="logradouro" name="logradouro" required>
                        <div class="invalid-feedback">Por favor, informe seu logradouro.</div>
                    </div>

                    <div class="col-md-6">
                        <div>Estado (UF) <span class="required">*</span></div>
                        <select class="form-control" id="estado" name="estado" required>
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
                        <div class="invalid-feedback">Por favor, selecione seu estado.</div>
                    </div>
                </div>

                <!-- Fase 2, R2 - Segunda row com 2 campos -->
                <div class="row mb-3">
                    <div class="col-md-6">
                        <div>Número</div>
                        <input type="text" class="form-control" id="numero" name="numero">
                    </div>

                    <div class="col-md-6">
                        <div>Complemento</div>
                        <input type="text" class="form-control" id="complemento" name="complemento">
                    </div>
                </div>

                <div class="d-flex justify-content-between mt-4">
                    <button type="button" class="btn btn-secondary" id="btn-back-step2">
                        <i class="fas fa-arrow-left"></i> Anterior
                    </button>
                    <button type="button" class="btn btn-primary" id="btn-continue-step2">
                        Avançar <i class="fas fa-arrow-right"></i>
                    </button>
                </div>
            </div>

            <!-- Etapa 3: Seus Dados De Contatos -->