<div class="modal fade" id="contratoModal" tabindex="-1" aria-labelledby="contratoModalLabel" aria-hidden="true"
     data-bs-backdrop="static" data-bs-keyboard="false">
    <div class="modal-dialog modal-xl modal-dialog-centered modal-fullscreen-lg-down">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title" id="contratoModalLabel">Contrato de Licenciamento</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Fechar"></button>
            </div>
            <div class="modal-body">
                <div id="contratoPreview" class="bg-white p-4">
                    <div class="text-center">
                        <div class="spinner-border text-primary" role="status">
                            <span class="visually-hidden">Carregando...</span>
                        </div>
                        <p class="mt-2">Carregando contrato...</p>
                    </div>
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-danger px-4" data-bs-dismiss="modal" id="fecharContratoBtn">
                    <i class="fas fa-times me-2"></i>Fechar
                </button>
                <button type="button" class="btn btn-success px-4" id="enviarEmailContrato">
                    <i class="fas fa-envelope me-2"></i>Enviar por E-mail
                </button>
                <a href="#" class="btn btn-primary px-4" id="downloadContrato" download target="_blank">
                    <i class="fas fa-download me-2"></i>Baixar Contrato
                </a>
            </div>
        </div>
    </div>
</div>



<!-- Modal de Validação de Código de Assinatura -->
<div class="modal fade" id="modalValidacaoCodigo" tabindex="-1" aria-labelledby="modalValidacaoCodigoLabel"
     aria-hidden="true" data-bs-backdrop="static" data-bs-keyboard="false">
    <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content lf-modal-content">
            <div class="modal-header bg-gradient-purple lf-modal-header">
                <h5 class="modal-title" id="modalValidacaoCodigoLabel"><i class="fas fa-key me-2"></i>Validação da
                    Assinatura Digital</h5>
            </div>
            <div class="modal-body text-center lf-modal-body">
                <p class="lead">Para sua segurança, enviamos um código de 6 dígitos para o seu e-mail: <strong
                        id="email-para-validacao"></strong>.</p>
                <p>Por favor, verifique sua caixa de entrada (e a pasta de spam) e insira o código abaixo para concluir
                    o processo.</p>

                <form id="form-validacao-codigo">
                    <div class="mb-3">
                        <input type="text" class="form-control form-control-lg text-center lf-input-signature-code" id="codigo_validacao"
                               name="codigo_validacao" placeholder="------" maxlength="6" required>
                        <div class="invalid-feedback" id="codigo-invalido-feedback"></div>
                    </div>
                    <input type="hidden" id="order_id_validacao" name="order_id">
                    <button type="submit" class="btn btn-primary w-100 btn-lg" id="btn-verificar-codigo">
                        <span class="spinner-border spinner-border-sm lf-spinner-sm" role="status" aria-hidden="true"></span>
                        Verificar Código
                    </button>
                </form>

            </div>
        </div>
    </div>
</div>

<!-- Modal para acompanhamento do pagamento PagBank -->
<div class="modal fade" id="pagamentoModal" tabindex="-1" aria-labelledby="pagamentoModalLabel" aria-hidden="true"
     data-bs-backdrop="static" data-bs-keyboard="false">
    <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content lf-modal-content">
            <div class="modal-header bg-gradient-purple lf-modal-header lf-no-border">
                <h5 class="modal-title text-white" id="pagamentoModalLabel">
                    <i class="fas fa-credit-card me-2"></i>
                    Processamento do Pagamento
                </h5>
            </div>
            <div class="modal-body text-center">
                <div id="pagamento-processando">
                    <div class="spinner-border text-primary mb-3" role="status">
                        <span class="visually-hidden">Processando pagamento...</span>
                    </div>
                    <h5 class="mb-3">Processando seu pagamento</h5>
                    <div class="progress mb-3">
                        <div class="progress-bar progress-bar-striped progress-bar-animated lf-w-25" id="pagamento-progresso"
                             role="progressbar" aria-valuenow="25" aria-valuemin="0"
                             aria-valuemax="100"></div>
                    </div>
                    <p id="pagamento-status" class="mb-3">Conectando ao PagBank...</p>
                    <p id="pagamento-mensagem" class="text-muted small">Aguarde enquanto processamos sua transação. Não
                        feche esta janela.</p>
                </div>

                <div id="pagamento-qrcode" style="display: none;">
                    <h5 class="mb-3">Escaneie o QR Code para pagar</h5>
                    <div id="qrcode-container" class="d-flex justify-content-center mb-3">
                        <img id="qrcode-image" src="" class="img-fluid lf-qr-code-img" alt="QR Code PIX">
                    </div>
                    <p class="mb-2">Ou copie o código PIX abaixo:</p>
                    <div class="input-group mb-3">
                        <input type="text" id="qrcode-text" class="form-control" readonly>
                        <button class="btn btn-outline-primary" type="button" id="btn-copy-qrcode">Copiar</button>
                    </div>
                    <div class="alert alert-info">
                        <i class="fas fa-info-circle me-2"></i>
                        <span>O pagamento será confirmado automaticamente após a transferência.</span>
                    </div>
                    <div class="d-flex justify-content-between mt-3">
                        <button type="button" class="btn btn-outline-danger" id="btn-cancelar-pix"
                                data-action="cancelar-pix" data-type="cancel-button"
                                onclick="$('#btn-pagar-pix').html('<i class=&quot;fas fa-qrcode me-2&quot;></i>Pagar with PIX');">
                            <i class="fas fa-times-circle me-2 lf-fs-20"></i>Cancelar PIX
                        </button>
                        <div class="d-flex align-items-center">
                            <span class="spinner-border spinner-border-sm text-primary" id="verificando-pix"></span>
                            <span class="ms-2 text-muted small">Verificando pagamento...</span>
                        </div>
                    </div>
                </div>

                <div id="pagamento-cartao-form" style="display: none;">
                    <h5 class="mb-4">Dados do Cartão</h5>

                    <div class="lf-card-preview mb-4">
                        <div class="position-absolute top-0 start-0 p-4">
                            <div class="lf-card-chip"></div>
                        </div>
                        <div class="container-icon-cc">
                            <img id="card-brand-logo" src="{{ config('app.url') . '/images/icons-pay/credit-card-generic.svg' }}"
                                 alt="Bandeira do cartão">
                            <div id="card-brand-placeholder" class="d-none"></div>
                        </div>
                        <div class="lf-card-number">
                            <div id="cartao-numero-display">
                                •••• •••• •••• ••••
                            </div>
                        </div>
                        <div class="lf-card-footer">
                            <div class="text-start">
                                <div class="lf-card-label">Nome no Cartão</div>
                                <div id="card-name-display" class="lf-card-value text-uppercase">NOME DO TITULAR</div>
                            </div>
                            <div class="text-end">
                                <div class="lf-card-label">Validade</div>
                                <div id="card-expiry-display" class="lf-card-value">MM/AA</div>
                            </div>
                        </div>
                    </div>

                    @if(config('app.env') !== 'production')
                        <div class="row mb-4">
                            <div class="col-md-6">
                                <label for="teste-aprovados" class="form-label">Cartões para aprovação</label>
                                <select id="teste-aprovados" class="form-select">
                                    <option value="">Selecione um cartão de teste</option>
                                    <option value="4539620659922097|visa|123|12/30">Visa - 4539620659922097</option>
                                    <option value="5240082975622454|mastercard|123|12/30">Mastercard - 5240082975622454
                                    </option>
                                    <option value="345817690311361|amex|123|12/30">Amex - 345817690311361</option>
                                    <option value="4514161122113757|elo|123|12/30">Elo - 4514161122113757</option>
                                    <option value="6062828598919021|hiper|123|12/30">Hipercard - 6062828598919021
                                    </option>
                                </select>
                            </div>
                            <div class="col-md-6">
                                <label for="teste-reprovados" class="form-label">Cartões para reprovação</label>
                                <select id="teste-reprovados" class="form-select">
                                    <option value="">Selecione um cartão de teste</option>
                                    <option value="4929291898380766|visa|123|12/30">Visa - 4929291898380766</option>
                                    <option value="5530062640663264|mastercard|123|12/30">Mastercard - 5530062640663264
                                    </option>
                                    <option value="372938001199778|amex|123|12/30">Amex - 372938001199778</option>
                                    <option value="4389350446134811|elo|123|12/30">Elo - 4389350446134811</option>
                                    <option value="6062822916014409|hiper|123|12/30">Hipercard - 6062822916014409
                                    </option>
                                </select>
                            </div>
                        </div>
                    @endif

                    <form id="form-cartao" class="text-start">
                        <input type="hidden" id="coupon_id_aplicado" value="">
                        <div class="mb-3">
                            <label for="cartao-numero" class="form-label">Número do Cartão</label>
                            <input type="text" id="cartao-numero" class="form-control" placeholder="0000 0000 0000 0000"
                                   maxlength="19">
                            <div class="invalid-feedback lf-invalid-feedback-hidden">Insira um número de cartão válido</div>
                        </div>
                        <div class="row mb-3">
                            <div class="col-md-6">
                                <label for="cartao-validade" class="form-label">Validade (MM/AA)</label>
                                <input type="text" id="cartao-validade" class="form-control" placeholder="MM/AA"
                                       maxlength="5">
                                <div class="invalid-feedback lf-invalid-feedback-hidden">Validade inválida</div>
                            </div>
                            <div class="col-md-6">
                                <label for="cartao-cvv" class="form-label">CVV</label>
                                <input type="text" id="cartao-cvv" class="form-control" placeholder="123" maxlength="4">
                                <div class="invalid-feedback lf-invalid-feedback-hidden">CVV inválido</div>
                            </div>
                        </div>
                        <div class="mb-4">
                            <label for="cartao-nome" class="form-label">Nome no Cartão</label>
                            <input type="text" id="cartao-nome" class="form-control"
                                   placeholder="Nome como está no cartão">
                            <div class="invalid-feedback lf-invalid-feedback-hidden">Insira o nome como está no cartão</div>
                        </div>
                        <div class="d-flex gap-3">
                            <button type="button" class="btn btn-outline-danger btn-lg d-flex align-items-center lf-btn-pill"
                                    id="btn-cancelar-cartao" data-bs-dismiss="modal"
                                    onclick="$('#btn-pagar-cartao').html('<i class=&quot;fas fa-credit-card me-2&quot;></i>Pagar com Cartão');">
                                <i class="fas fa-times-circle me-2"></i>Cancelar
                            </button>
                            <button type="submit"
                                    class="btn btn-primary btn-lg flex-grow-1 d-flex align-items-center justify-content-center lf-btn-pill">
                                <i class="fas fa-credit-card me-2"></i>
                                <span>Pagar R$ 15,00</span>
                            </button>
                        </div>
                    </form>
                </div>

                <div id="pagamento-sucesso" style="display: none;">
                    <div class="text-success mb-3">
                        <i class="fas fa-check-circle fs-1"></i>
                    </div>
                    <h4 class="mb-3">Pagamento Aprovado!</h4>
                    <p>Sua transação foi processada com sucesso.</p>
                    <p class="text-muted small">Agora você pode gerar seu contrato de licenciamento. Você poderá imprimir
                        baixar ou enviar para seu e-mail.</p>
                    <button type="button" class="btn btn-success mt-3 lf-btn-pill" id="btn-continuar-sucesso"
                            data-bs-dismiss="modal">Continuar
                    </button>
                </div>

                <div id="pagamento-erro" style="display: none;">
                    <div class="text-danger mb-3">
                        <i class="fas fa-times-circle fs-1"></i>
                    </div>
                    <h4 class="mb-3">Erro no Pagamento</h4>
                    <p id="erro-mensagem">Ocorreu um erro ao processar seu pagamento.</p>
                    <p class="text-muted small" id="erro-detalhe">Por favor, tente novamente ou escolha outra forma de
                        pagamento.</p>
                    <div class="d-flex justify-content-center mt-3 gap-2">
                        <button type="button" class="btn btn-secondary" id="btn-fechar-erro" data-bs-dismiss="modal">
                            Fechar
                        </button>
                        <button type="button" class="btn btn-primary" id="btn-tentar-novamente">Tentar Novamente
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>

<!-- Overlay de carregamento -->
<div id="pageOverlay" class="d-none lf-overlay">
    <div class="lf-overlay-content">
        <div class="spinner-border text-light lf-spinner-lg" role="status"></div>
        <p class="mt-2 h5">Gerando contrato...</p>
    </div>
</div>

<!-- Modal para Importar Dados do Parceiro -->
<div class="modal fade" id="importarDadosModal" tabindex="-1" aria-labelledby="importarDadosModalLabel"
     aria-hidden="true" data-bs-backdrop="static" data-bs-keyboard="false">
    <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content lf-rounded-12">
            <div class="modal-header">
                <h5 class="modal-title" id="importarDadosModalLabel">
                    <i class="fas fa-file-import me-2 text-primary"></i>Importar Dados do Parceiro
                </h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Fechar"></button>
            </div>
            <div class="modal-body">
                <div class="alert alert-info">
                    <i class="fas fa-info-circle me-2"></i>
                    <span>Cole o código JSON fornecido pelo seu parceiro para preencher os dados da obra (Fases 4-8: Licenciamento, Artista, Música, Compositores e Cláusulas).</span>
                </div>
                <textarea id="jsonDados" class="form-control textarea-json-data lf-resize-v" rows="8"
                          placeholder="Cole o JSON aqui..." readonly></textarea>
                <div class="mt-3">
                    <input type="file" class="form-control d-none" id="jsonFileParceiro" accept=".json">
                    <div class="d-grid">
                        <button type="button" class="btn btn-outline-secondary" id="btnCarregarArquivoParceiro">
                            <i class="fas fa-file-upload me-2"></i>Carregar Dados
                        </button>
                    </div>
                </div>
            </div>
            <div class="modal-footer d-flex justify-content-between">
                <button type="button" class="btn btn-secondary flex-fill me-2" id="btnColarTransferencia">
                    <i class="fas fa-clipboard me-2"></i>Colar Dados
                </button>
                <button type="button" class="btn btn-primary flex-fill" id="btnImportarJson" disabled>
                    <i class="fas fa-file-import me-2"></i>Importar
                </button>
            </div>
        </div>
    </div>
</div>

<!-- Modal para Importar Meus Dados -->
<div class="modal fade" id="importarMeusDadosModal" tabindex="-1" aria-labelledby="importarMeusDadosModalLabel"
     aria-hidden="true" data-bs-backdrop="static" data-bs-keyboard="false">
    <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content lf-rounded-12">
            <div class="modal-header">
                <h5 class="modal-title" id="importarMeusDadosModalLabel">
                    <i class="fas fa-database me-2 text-primary"></i>Importar Meus Dados
                </h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Fechar"></button>
            </div>
            <div class="modal-body">
                <div class="alert alert-info">
                    <i class="fas fa-info-circle me-2"></i>
                    <span>Importe ou cole o conteúdo do arquivo salvo dos seus dados.</span>
                </div>
                <textarea id="jsonMeusDados" class="form-control textarea-json-data lf-resize-v" rows="8"
                          placeholder="Cole o JSON aqui..." readonly></textarea>
                <div class="mt-3">
                    <input type="file" class="form-control d-none" id="jsonFileMeusDados" accept=".json">
                    <div class="d-grid">
                        <button type="button" class="btn btn-outline-secondary" id="btnCarregarArquivoMeusDados">
                            <i class="fas fa-file-upload me-2"></i>Carregar Dados
                        </button>
                    </div>
                </div>
            </div>
            <div class="modal-footer d-flex justify-content-between">
                <button type="button" class="btn btn-secondary flex-fill me-2" id="btnColarTransferenciaMeusDados">
                    <i class="fas fa-clipboard me-2"></i>Colar Dados
                </button>
                <button type="button" class="btn btn-primary flex-fill" id="btnImportarMeusDados" disabled>
                    <i class="fas fa-file-import me-2"></i>Importar
                </button>
            </div>
        </div>
    </div>
</div>

<!-- Modal para Importar Dados do Responsável via Texto -->
<div class="modal fade" id="modalImportarTxtResponsavel" tabindex="-1" aria-labelledby="modalImportarTxtResponsavelLabel" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content lf-modal-content">
            <div class="modal-header bg-gradient-green lf-modal-header">
                <h5 class="modal-title" id="modalImportarTxtResponsavelLabel">
                    <i class="fas fa-file-text me-2"></i>Importar Dados do Responsável via Texto
                </h5>
                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Fechar"></button>
            </div>
            <div class="modal-body">
                <div class="alert alert-success" role="alert">
                    <i class="fas fa-info-circle me-2"></i>
                    <strong>Como usar:</strong> Cole qualquer texto contendo os dados do responsável pelo licenciamento da obra e o sistema identificará automaticamente as informações para preencher a Fase 6 - Dados do Responsável.
                </div>
                <div class="mb-3">
                    <label for="textoImportacaoResponsavel" class="form-label"><strong>Cole o texto do responsável aqui:</strong></label>
                    <textarea class="form-control" id="textoImportacaoResponsavel" rows="8"
                              placeholder="Exemplo:
João Silva Santos
Nome Artístico: João Silva
CPF: 987.654.321-00
Email: joao@email.com
Telefone: (11) 88888-8888
Data Nascimento: 22/08/1990
CEP: 01234-567
Rua das Palmeiras, 456 - Casa 2
Bairro Jardins - São Paulo/SP

Cole qualquer texto com dados do responsável..."></textarea>
                </div>
                <div id="resultadoPreviewResponsavel" class="d-none">
                    <h6 class="text-success"><i class="fas fa-check-circle me-2"></i>Dados do Responsável</h6>
                    <h6 class="text-muted mt-2"><i class="fas fa-list me-2"></i>Campos Identificados:</h6>
                    <div id="dadosIdentificadosResponsavel" class="small text-muted"></div>
                </div>
            </div>
            <div class="modal-footer justify-content-between">
                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
                    <i class="fas fa-times me-2"></i>Cancelar
                </button>
                <button type="button" class="btn btn-success" id="btnProcessarTextoResponsavel">
                    <i class="fas fa-magic me-2"></i>Identificar e Preencher
                </button>
            </div>
        </div>
    </div>
</div>

<!-- Modal de Assinatura Digital - Aparece após pagamento -->
<div class="modal fade" id="modalAssinaturaDigital" tabindex="-1" aria-labelledby="modalAssinaturaDigitalLabel"
     aria-hidden="true" data-bs-backdrop="static" data-bs-keyboard="false">
    <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content lf-modal-content">
            <div class="modal-header bg-gradient-purple lf-modal-header">
                <h5 class="modal-title" id="modalAssinaturaDigitalLabel">
                    <i class="fas fa-certificate me-2"></i>Assinatura Digital do Contrato
                </h5>
            </div>
            <div class="modal-body lf-modal-body">

                <!-- Explicação sobre assinatura digital -->
                <div class="row mb-4">
                    <div class="col-md-8">
                        <h6 class="fw-bold text-primary mb-3">🔐 Por que a assinatura digital é importante?</h6>
                        <ul class="list-unstyled">
                            <li class="mb-2"><i class="fas fa-check text-success me-2"></i><strong>Validade
                                    Jurídica:</strong> Mesmo valor legal que assinatura física
                            </li>
                            <li class="mb-2"><i class="fas fa-check text-success me-2"></i><strong>Segurança:</strong>
                                Proteção contra falsificação e alterações
                            </li>
                            <li class="mb-2"><i class="fas fa-check text-success me-2"></i><strong>Praticidade:</strong>
                                Assine de qualquer lugar, a qualquer momento
                            </li>
                            <li class="mb-2"><i class="fas fa-check text-success me-2"></i><strong>Integridade:</strong>
                                Garantia de que o documento não foi alterado
                            </li>
                        </ul>
                    </div>
                    <div class="col-md-4 text-center">
                        <div class="lf-icon-circle-lg mx-auto">
                            <i class="fas fa-shield-alt"></i>
                        </div>
                        <p class="small text-muted">Tecnologia certificada e segura</p>
                    </div>
                </div>

                <hr>

                <!-- Área de inserção do código -->
                <div class="text-center">
                    <h6 class="fw-bold mb-3">📧 Código de Validação</h6>
                    <p class="text-muted mb-3">
                        Enviamos um código de verificação para: <strong id="email-assinatura"></strong><br>
                        <small>Verifique sua caixa de entrada e pasta de spam</small>
                    </p>

                    <form id="form-codigo-assinatura">
                        <div class="row justify-content-center">
                            <div class="col-md-8">
                                <div class="mb-3">
                                    <!-- Campos separados para cada dígito -->
                                    <div class="d-flex justify-content-center gap-2" id="codigo-digitos-container">
                                        @php
                                            $isTestUser = auth()->check() && in_array(auth()->user()->email, ['manoel.informatica@gmail.com', 'nethonecarvalho@gmail.com']);
                                            $val1 = $isTestUser ? '1' : '';
                                            $val2 = $isTestUser ? '2' : '';
                                            $val3 = $isTestUser ? '3' : '';
                                            $val4 = $isTestUser ? '4' : '';
                                            $val5 = $isTestUser ? '5' : '';
                                            $val6 = $isTestUser ? '6' : '';
                                            $valFull = $isTestUser ? '123456' : '';
                                            $filledClass = $isTestUser ? 'filled' : '';
                                        @endphp
                                        <input type="text" class="codigo-digito {{ $filledClass }}" data-index="0" maxlength="1" pattern="[0-9]" required value="{{ $val1 }}">
                                        <input type="text" class="codigo-digito {{ $filledClass }}" data-index="1" maxlength="1" pattern="[0-9]" required value="{{ $val2 }}">
                                        <input type="text" class="codigo-digito {{ $filledClass }}" data-index="2" maxlength="1" pattern="[0-9]" required value="{{ $val3 }}">
                                        <input type="text" class="codigo-digito {{ $filledClass }}" data-index="3" maxlength="1" pattern="[0-9]" required value="{{ $val4 }}">
                                        <input type="text" class="codigo-digito {{ $filledClass }}" data-index="4" maxlength="1" pattern="[0-9]" required value="{{ $val5 }}">
                                        <input type="text" class="codigo-digito {{ $filledClass }}" data-index="5" maxlength="1" pattern="[0-9]" required value="{{ $val6 }}">
                                    </div>

                                    <!-- Campo oculto para armazenar o código completo -->
                                    <input type="hidden" id="codigo_assinatura_input" name="codigo_assinatura" value="{{ $valFull }}">

                                    <div class="invalid-feedback" id="codigo-assinatura-feedback"></div>
                                </div>
                            </div>
                        </div>

                        <input type="hidden" id="order_id_assinatura" name="order_id">

                        <button type="submit" class="btn btn-primary btn-lg px-5" id="btn-validar-assinatura">
                            <span class="spinner-border spinner-border-sm me-2 lf-spinner-sm" role="status" aria-hidden="true"></span>
                            <i class="fas fa-key me-2"></i>Validar Assinatura Digital
                        </button>
                    </form>
                </div>

                <!-- Informações adicionais -->
                <div class="mt-4 p-3 bg-info-soft border-start border-primary border-4 rounded">
                    <h6 class="fw-bold text-primary mb-2">💡 Dicas importantes:</h6>
                    <ul class="small mb-0">
                        <li>O código é válido por 60 minutos</li>
                        <li>Caso não receba o email, aguarde alguns minutos</li>
                        <li>A assinatura digital será anexada ao seu contrato automaticamente</li>
                    </ul>
                </div>

                <!-- Opções de recuperação discretas (inicialmente ocultas) -->
                <div class="mt-3 text-center d-none" id="opcoes-recuperacao">
                    <p class="small text-muted mb-2">Não encontrou o código no seu email?</p>

                    <!-- Opção de reenvio E-mail -->
                    <div class="mb-2">
                        <button type="button" class="btn btn-link btn-sm text-muted lf-text-none lf-fs-14" id="btn-reenvio-email">
                            <i class="fas fa-envelope me-1"></i><span id="texto-btn-email">Reenviar código por E-mail</span>
                        </button>
                    </div>

                    <!-- Opção de reenvio SMS - DESATIVADA TEMPORARIAMENTE -->
                    <div class="mb-2 d-none">
                        <button type="button" class="btn btn-link btn-sm text-muted lf-text-none lf-fs-14" id="btn-reenvio-sms" disabled>
                            <i class="fas fa-mobile-alt me-1"></i><span id="texto-btn-sms">Reenviar código via SMS (em breve)</span>
                        </button>
                    </div>

                    <!-- Opção de suporte WhatsApp -->
                    <div class="mb-2">
                        <button type="button" class="btn btn-link btn-sm text-muted lf-text-none lf-fs-14" id="btn-suporte-whatsapp">
                            <i class="fab fa-whatsapp me-1"></i>Obter suporte via WhatsApp
                        </button>
                    </div>

                    <small class="text-muted d-block mt-2 lf-fs-12">
                        Use estas opções apenas se necessário para evitar custos desnecessários
                    </small>
                </div>
            </div>
        </div>
    </div>
</div>

<!-- Modal Porque Assinar -->
<div class="modal fade" id="modalPorqueAssinar" tabindex="-1" aria-labelledby="modalPorqueAssinarLabel"
     aria-hidden="true">
    <div class="modal-dialog modal-lg">
        <div class="modal-content lf-modal-content">
            <div class="modal-header">
                <h5 class="modal-title" id="modalPorqueAssinarLabel">Por que assinar digitalmente?</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Fechar"></button>
            </div>
            <div class="modal-body">
                <div class="row">
                    <div class="col-md-4">
                        <div class="benefit-card">
                            <div class="lf-icon-circle-container bg-info-soft">
                                <i class="fas fa-dollar-sign fs-4 text-primary"></i>
                            </div>
                            <h3>Economia</h3>
                            <p>Reduza custos com cartório e documentação. Invista esse valor no que realmente importa:
                                sua música.</p>
                        </div>
                    </div>
                    <div class="col-md-4">
                        <div class="benefit-card">
                            <div class="lf-icon-circle-container bg-info-soft">
                                <i class="fas fa-laptop fs-4 text-primary"></i>
                            </div>
                            <h3>Praticidade</h3>
                            <p>Libere suas músicas para os artistas de qualquer lugar, sem burocracias com papéis.</p>
                        </div>
                    </div>

                    <div class="col-md-4">
                        <div class="benefit-card">
                            <div class="lf-icon-circle-container bg-info-soft">
                                <i class="fas fa-handshake fs-4 text-primary"></i>
                            </div>
                            <h3>Parceria</h3>
                            <p>Mantenha uma relação profissional e transparente com os artistas que interpretam suas
                                músicas.</p>
                        </div>
                    </div>
                </div>

                <div class="row mt-4">
                    <div class="col-md-4">
                        <div class="benefit-card">
                            <div class="lf-icon-circle-container bg-info-soft">
                                <i class="fas fa-bolt fs-4 text-primary"></i>
                            </div>
                            <h3>Rapidez</h3>
                            <p>Libere suas músicas para os artistas em minutos. Não perca oportunidades esperando por
                                processos burocráticos.</p>
                        </div>
                    </div>
                    <div class="col-md-4">
                        <div class="benefit-card">
                            <div class="lf-icon-circle-container bg-info-soft">
                                <i class="fas fa-shield-alt fs-4 text-primary"></i>
                            </div>
                            <h3>Segurança Jurídica</h3>
                            <p>Proteja seus direitos autorais com validade jurídica garantida. Tenha a certeza de que
                                sua música está legalmente liberada para o artista.</p>
                        </div>
                    </div>
                    <div class="col-md-4">
                        <div class="benefit-card">
                            <div class="lf-icon-circle-container bg-info-soft">
                                <i class="fas fa-music fs-4 text-primary"></i>
                            </div>
                            <h3>Foco na Música</h3>
                            <p>Dedique seu tempo ao que você faz de melhor: criar músicas. Deixe a burocracia com a
                                gente.</p>
                        </div>
                    </div>


                </div>

                <div class="cta-section">
                    <h2 class="fw-bold mb-3">Libere sua música com segurança</h2>
                    <p class="mb-4">Garanta seus direitos autorais e permita que os artistas usem sua música
                        legalmente</p>
                    <button type="button" class="btn btn-light btn-lg px-5" data-bs-dismiss="modal">Voltar para o
                        contrato
                    </button>
                </div>
            </div>
        </div>
    </div>
</div>

<!-- Modal de Importação TXT -->
<div class="modal fade" id="modalImportarTxt" tabindex="-1" aria-labelledby="modalImportarTxtLabel" aria-hidden="true">
    <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content lf-modal-content">
            <div class="modal-header bg-gradient-orange lf-modal-header">
                <h5 class="modal-title" id="modalImportarTxtLabel">
                    <i class="fas fa-file-text me-2"></i>Importar Dados de Texto
                </h5>
                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"
                        aria-label="Fechar"></button>
            </div>
            <div class="modal-body">
                <div class="alert alert-info" role="alert">
                    <i class="fas fa-info-circle me-2"></i>
                    <strong>Como usar:</strong> Cole qualquer texto contendo dados pessoais (email, CPF, telefone,
                    endereço, etc.) e o sistema identificará automaticamente as informações e preencherá os campos
                    correspondentes.
                    <div class="mt-2 text-end">
                        <button type="button" id="btnCopiarEstrutura" class="btn btn-sm btn-outline-primary" onclick="window.copiarEstruturaDados()">
                            <i class="fas fa-copy me-1"></i> Copiar Estrutura de Dados
                        </button>
                    </div>
                </div>
                <div class="mb-3">
                    <label for="textoImportacao" class="form-label"><strong>Cole o texto aqui:</strong></label>
                    <textarea class="form-control" id="textoImportacao" rows="8"
                              placeholder="Exemplo:
Cole qualquer texto com dados pessoais.
Exemplo:
João da Silva Santos
Pseudônimo: J Silva
CPF: 123.456.789-01
Email: joao@email.com
Telefone: (11) 99999-9999
Data Nascimento: 15/03/1985
CEP: 41611-125
Rua das Flores, 123 - Apt 45
Bairro Centro - São Paulo/SP
Órg. Exp.: SSP/BA
Redes Sociais: @netonecarvalho
RG: 009988669798"></textarea>
                </div>
                <div id="resultadoPreview" class="d-none">
                    <h6 class="text-primary"><i class="fas fa-check-circle me-2"></i>Dados Identificados:</h6>
                    <div id="dadosIdentificados" class="small text-muted"></div>
                </div>
            </div>
            <div class="modal-footer justify-content-between">
                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
                    <i class="fas fa-times me-2"></i>Cancelar
                </button>
                <button type="button" class="btn btn-primary" id="btnProcessarTexto">
                    <i class="fas fa-magic me-2"></i>Identificar e Preencher
                </button>
            </div>
        </div>
    </div>
</div>

<script>
/**
 * Copia a estrutura de dados necessária para o clipboard
 */
window.copiarEstruturaDados = function() {
    const estrutura = `Nome Completo:
Nome Artístico:
Nacionalidade:
CPF:
RG:
Órgão Expedidor:
Data Nascimento:
Email:
Telefone:
WhatsApp:
CEP:
Logradouro:
Número:
Complemento:
Bairro:
Cidade:
UF:
Redes Sociais:`;

    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(estrutura).then(() => {
            window.mostrarFeedbackBotaoCopia();
            toastr.success('Estrutura copiada para a área de transferência!');
        }).catch(err => {
            window.fallbackCopiar(estrutura);
        });
    } else {
        window.fallbackCopiar(estrutura);
    }
}

window.mostrarFeedbackBotaoCopia = function() {
    const btn = document.getElementById('btnCopiarEstrutura');
    if (btn) {
        const originalHtml = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-check me-1"></i> Copiado!';
        btn.classList.remove('btn-outline-primary');
        btn.classList.add('btn-success');
        
        setTimeout(() => {
            btn.innerHTML = originalHtml;
            btn.classList.remove('btn-success');
            btn.classList.add('btn-outline-primary');
        }, 2000);
    }
}

window.fallbackCopiar = function(texto) {
    const textArea = document.createElement("textarea");
    textArea.value = texto;
    textArea.style.position = "fixed";
    textArea.style.left = "-9999px";
    textArea.style.top = "0";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    try {
        const successful = document.execCommand('copy');
        if (successful) {
            window.mostrarFeedbackBotaoCopia();
            toastr.success('Estrutura copiada!');
        } else {
            console.error('Falha ao copiar no fallback');
        }
    } catch (err) {
        console.error('Erro ao executar copy:', err);
    }
    document.body.removeChild(textArea);
}
</script>