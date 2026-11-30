<div id="step8" class="form-section">
    <h2>Anexos</h2>
    <div class="alert alert-info">
        <i class="fas fa-info-circle me-2"></i>
        Faça upload dos documentos necessários para o contrato.
    </div>

    <div class="form-group mb-4">
        <label for="rg_frente">RG - Frente *</label>
        <input type="file" class="form-control" id="rg_frente" name="rg_frente" accept="image/*,.pdf" required>
        <div class="invalid-feedback">Por favor, faça upload da frente do RG.</div>
    </div>

    <div class="form-group mb-4">
        <label for="rg_verso">RG - Verso *</label>
        <input type="file" class="form-control" id="rg_verso" name="rg_verso" accept="image/*,.pdf" required>
        <div class="invalid-feedback">Por favor, faça upload do verso do RG.</div>
    </div>

    <div class="form-group mb-4">
        <label for="comprovante_residencia">Comprovante de Residência *</label>
        <input type="file" class="form-control" id="comprovante_residencia" name="comprovante_residencia" accept="image/*,.pdf" required>
        <div class="invalid-feedback">Por favor, faça upload do comprovante de residência.</div>
    </div>

    <div class="form-group mb-4">
        <label for="outros_documentos">Outros Documentos</label>
        <input type="file" class="form-control" id="outros_documentos" name="outros_documentos[]" accept="image/*,.pdf" multiple>
        <small class="form-text text-muted">Você pode selecionar múltiplos arquivos.</small>
    </div>

    <div id="documentos_enviados" class="mb-4">
        <!-- Lista de documentos enviados será exibida aqui -->
    </div>

    <div class="form-navigation">
        <button type="button" class="btn btn-secondary prev">Anterior</button>
        <button type="button" class="btn btn-primary next">Próximo</button>
    </div>
</div> 