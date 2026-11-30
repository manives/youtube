<div id="step6" class="form-section">
    <h2>Compositores</h2>
    <div class="alert alert-info">
        <i class="fas fa-info-circle me-2"></i>
        Adicione os compositores da obra. O primeiro compositor será considerado o principal.
    </div>

    <div id="compositores_existentes" class="mb-4">
        <!-- Os compositores serão adicionados aqui dinamicamente -->
    </div>

    <div class="form-group">
        <label for="percentual_cedido">Percentual Cedido *</label>
        <input type="number" class="form-control" id="percentual_cedido" name="percentual_cedido" min="1" max="100" required>
        <div class="invalid-feedback">Por favor, informe um percentual válido (1-100).</div>
    </div>

    <div class="form-group">
        <button type="button" class="btn btn-success" id="btn-adicionar-compositor">
            <i class="fas fa-plus me-2"></i>Adicionar Compositor
        </button>
    </div>

    <div class="form-navigation">
        <button type="button" class="btn btn-secondary prev">Anterior</button>
        <button type="button" class="btn btn-primary next">Próximo</button>
    </div>
</div>

<!-- Modal para adicionar compositor -->
<div class="modal fade" id="compositorModal" tabindex="-1" aria-labelledby="compositorModalLabel" aria-hidden="true">
    <div class="modal-dialog">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title" id="compositorModalLabel">Adicionar Compositor</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
                <div class="form-group">
                    <label for="compositor_nome">Nome do Compositor *</label>
                    <input type="text" class="form-control" id="compositor_nome" required>
                </div>
                <div class="form-group">
                    <label for="compositor_cpf">CPF do Compositor *</label>
                    <input type="text" class="form-control" id="compositor_cpf" required>
                </div>
                <div class="form-group">
                    <label for="compositor_email">E-mail do Compositor *</label>
                    <input type="email" class="form-control" id="compositor_email" required>
                </div>
                <div class="form-group">
                    <label for="compositor_percentual">Percentual (%) *</label>
                    <input type="number" class="form-control" id="compositor_percentual" min="1" max="100" required>
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
                <button type="button" class="btn btn-primary" id="btn-salvar-compositor">Adicionar</button>
            </div>
        </div>
    </div>
</div> 