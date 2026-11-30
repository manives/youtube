<div id="step10" class="form-section">
    <h2>Pagamento</h2>
    <div class="alert alert-info">
        <i class="fas fa-info-circle me-2"></i>
        Escolha a forma de pagamento para prosseguir com o licenciamento.
    </div>

    <div class="row mb-4">
        <div class="col-md-6">
            <div class="card h-100">
                <div class="card-body text-center">
                    <i class="fas fa-qrcode fa-3x mb-3"></i>
                    <h5 class="card-title">PIX</h5>
                    <p class="card-text">Pagamento instantâneo via PIX</p>
                    <button type="button" class="btn btn-primary btn-lg w-100" id="btn-pagar-pix">
                        <i class="fas fa-qrcode me-2"></i>Pagar com PIX
                    </button>
                </div>
            </div>
        </div>
        <div class="col-md-6">
            <div class="card h-100">
                <div class="card-body text-center">
                    <i class="fas fa-credit-card fa-3x mb-3"></i>
                    <h5 class="card-title">Cartão de Crédito</h5>
                    <p class="card-text">Pagamento seguro via cartão de crédito</p>
                    <button type="button" class="btn btn-primary btn-lg w-100" id="btn-pagar-cartao">
                        <i class="fas fa-credit-card me-2"></i>Pagar com Cartão
                    </button>
                </div>
            </div>
        </div>
    </div>

    <div class="form-group mb-4">
        <label for="cupom">Cupom de Desconto</label>
        <div class="input-group">
            <input type="text" class="form-control" id="cupom" name="cupom" placeholder="Digite seu cupom">
            <button class="btn btn-outline-secondary" type="button" id="btn-aplicar-cupom">Aplicar</button>
        </div>
        <div id="cupom-feedback" class="form-text"></div>
    </div>

    <div class="card mb-4">
        <div class="card-header">
            <h5 class="mb-0">Resumo do Pagamento</h5>
        </div>
        <div class="card-body">
            <div class="d-flex justify-content-between mb-2">
                <span>Valor do serviço:</span>
                <span id="valor-servico"></span>
            </div>
            <div class="d-flex justify-content-between mb-2" id="desconto-container" class="d-none">
                <span>Desconto:</span>
                <span id="valor-desconto" class="text-success"></span>
            </div>
            <hr>
            <div class="d-flex justify-content-between">
                <strong>Total:</strong>
                <strong id="valor-total"></strong>
            </div>
        </div>
    </div>

    <div class="form-navigation">
        <button type="button" class="btn btn-secondary prev">Anterior</button>
    </div>
</div> 