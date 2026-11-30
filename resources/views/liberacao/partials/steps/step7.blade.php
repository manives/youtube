<div id="step7" class="form-section">
    <h2>Cláusulas</h2>
    <div class="alert alert-info">
        <i class="fas fa-info-circle me-2"></i>
        Adicione cláusulas específicas ao contrato, se necessário.
    </div>

    <div id="clausulas_existentes" class="mb-4">
        <!-- As cláusulas serão adicionadas aqui dinamicamente -->
    </div>

    <div class="form-group">
        <button type="button" class="btn btn-success" id="btn-adicionar-clausula">
            <i class="fas fa-plus me-2"></i>Adicionar Cláusula
        </button>
    </div>

    <div class="form-navigation">
        <button type="button" class="btn btn-secondary prev">Anterior</button>
        <button type="button" class="btn btn-primary next">Próximo</button>
    </div>
</div>

<!-- Modal para adicionar cláusula -->
<div class="modal fade" id="clausulaModal" tabindex="-1" aria-labelledby="clausulaModalLabel" aria-hidden="true">
    <div class="modal-dialog">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title" id="clausulaModalLabel">Adicionar Cláusula</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
                <div class="form-group">
                    <label for="clausula_texto">Texto da Cláusula *</label>
                    <textarea class="form-control" id="clausula_texto" rows="5" required></textarea>
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
                <button type="button" class="btn btn-primary" id="btn-salvar-clausula">Adicionar</button>
            </div>
        </div>
    </div>
</div> 