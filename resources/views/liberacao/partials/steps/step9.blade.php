<div id="step9" class="form-section">
    <h2>Revisão</h2>
    <div class="alert alert-info">
        <i class="fas fa-info-circle me-2"></i>
        Revise todas as informações antes de prosseguir para o pagamento.
    </div>

    <div class="card mb-4">
        <div class="card-header">
            <h5 class="mb-0">Dados do Compositor</h5>
        </div>
        <div class="card-body">
            <div id="review_compositor"></div>
        </div>
    </div>

    <div class="card mb-4">
        <div class="card-header">
            <h5 class="mb-0">Dados do Artista</h5>
        </div>
        <div class="card-body">
            <div id="review_artista"></div>
        </div>
    </div>

    <div class="card mb-4">
        <div class="card-header">
            <h5 class="mb-0">Dados da Obra</h5>
        </div>
        <div class="card-body">
            <div id="review_obra"></div>
        </div>
    </div>

    <div class="card mb-4">
        <div class="card-header">
            <h5 class="mb-0">Compositores</h5>
        </div>
        <div class="card-body">
            <div id="review_compositores"></div>
        </div>
    </div>

    <div class="card mb-4">
        <div class="card-header">
            <h5 class="mb-0">Cláusulas Adicionais</h5>
        </div>
        <div class="card-body">
            <div id="review_clausulas"></div>
        </div>
    </div>

    <div class="card mb-4">
        <div class="card-header">
            <h5 class="mb-0">Documentos Anexados</h5>
        </div>
        <div class="card-body">
            <div id="review_documentos"></div>
        </div>
    </div>

    <div class="form-group">
        <div class="form-check">
            <input class="form-check-input" type="checkbox" id="confirma_revisao" required>
            <label class="form-check-label" for="confirma_revisao">
                Confirmo que revisei todas as informações e que estão corretas.
            </label>
            <div class="invalid-feedback">
                Você precisa confirmar a revisão das informações antes de prosseguir.
            </div>
        </div>
    </div>

    <div class="form-navigation">
        <button type="button" class="btn btn-secondary prev">Anterior</button>
        <button type="button" class="btn btn-primary next" id="btn-confirmar-revisao">Prosseguir para Pagamento</button>
    </div>
</div> 