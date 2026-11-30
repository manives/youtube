<!-- Modal de Pagamento PIX -->
<div class="modal fade" id="pixModal" tabindex="-1" aria-labelledby="pixModalLabel" aria-hidden="true">
    <div class="modal-dialog">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title" id="pixModalLabel">Pagamento via PIX</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body text-center">
                <div class="qr-code-container mb-3">
                    <img id="qr-code-image" src="" alt="QR Code PIX" class="img-fluid">
                </div>
                <div class="pix-code-container mb-3">
                    <label class="form-label">Código PIX:</label>
                    <div class="input-group">
                        <input type="text" id="pix-code" class="form-control" readonly>
                        <button class="btn btn-outline-secondary" type="button" id="btn-copiar-pix">
                            <i class="fas fa-copy"></i> Copiar
                        </button>
                    </div>
                </div>
                <div class="alert alert-info">
                    <i class="fas fa-info-circle me-2"></i>
                    Após realizar o pagamento, aguarde alguns instantes para a confirmação automática.
                </div>
                <div id="pix-status" class="alert alert-warning">
                    <i class="fas fa-clock me-2"></i>
                    Aguardando pagamento...
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Fechar</button>
            </div>
        </div>
    </div>
</div>

<!-- Modal de Pagamento Cartão -->
<div class="modal fade" id="cartaoModal" tabindex="-1" aria-labelledby="cartaoModalLabel" aria-hidden="true">
    <div class="modal-dialog">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title" id="cartaoModalLabel">Pagamento com Cartão de Crédito</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
                <form id="form-cartao">
                    <div class="form-group mb-3">
                        <label for="numero_cartao">Número do Cartão *</label>
                        <input type="text" class="form-control" id="numero_cartao" required>
                    </div>
                    <div class="form-group mb-3">
                        <label for="nome_cartao">Nome no Cartão *</label>
                        <input type="text" class="form-control" id="nome_cartao" required>
                    </div>
                    <div class="row">
                        <div class="col-md-6">
                            <div class="form-group mb-3">
                                <label for="validade_cartao">Validade *</label>
                                <input type="text" class="form-control" id="validade_cartao" placeholder="MM/AA" required>
                            </div>
                        </div>
                        <div class="col-md-6">
                            <div class="form-group mb-3">
                                <label for="cvv_cartao">CVV *</label>
                                <input type="text" class="form-control" id="cvv_cartao" maxlength="4" required>
                            </div>
                        </div>
                    </div>
                    <div class="form-group mb-3">
                        <label for="parcelas">Parcelas *</label>
                        <select class="form-control" id="parcelas" required>
                            <option value="1">1x sem juros</option>
                            <option value="2">2x sem juros</option>
                            <option value="3">3x sem juros</option>
                        </select>
                    </div>
                </form>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
                <button type="button" class="btn btn-primary modal-cartao-btn-pagar" id="btn-confirmar-pagamento">
                    <i class="fas fa-lock me-2"></i>Pagar Agora
                </button>
            </div>
        </div>
    </div>
</div> 