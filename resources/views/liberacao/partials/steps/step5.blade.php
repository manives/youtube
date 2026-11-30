<div id="step5" class="form-section">
    <div class="text-center mb-4">
        <h2 class="h3 mb-3">Dados da Obra</h2>
    </div>

    <div class="section-content">
        <div class="form-group">
            <label for="tipo_liberacao" class="form-label">Tipo de Licenciamento *</label>
            <select class="form-control" id="tipo_liberacao" name="tipo_liberacao" required>
                <option value="">Selecione o tipo de licenciamento</option>
                <option value="sem_onus">Sem Ônus</option>
                <option value="com_onus">Com Ônus</option>
            </select>
            <div class="invalid-feedback">Por favor, selecione o tipo de licenciamento.</div>
        </div>

        <div class="form-group valor-onus-group" class="d-none">
            <label for="valor_onus" class="form-label">Valor do Ônus *</label>
            <div class="input-group">
                <input type="text" class="form-control" id="valor_onus" name="valor_onus" data-type="currency">
            </div>
            <div class="invalid-feedback">Por favor, informe o valor do ônus.</div>
        </div>

        <div class="form-group">
            <label for="titulo_obra" class="form-label">Título da Obra *</label>
            <input type="text" class="form-control" id="titulo_obra" name="titulo_obra" required>
            <div class="invalid-feedback">Por favor, informe o título da obra.</div>
        </div>

        <div class="form-group">
            <label for="genero" class="form-label">Gênero Musical *</label>
            <select class="form-control" id="genero" name="genero" required>
                <option value="">Selecione o gênero musical</option>
                <option value="axe">Axé</option>
                <option value="forro">Forró</option>
                <option value="pagode">Pagode</option>
                <option value="samba">Samba</option>
                <option value="sertanejo">Sertanejo</option>
                <option value="outro">Outro</option>
            </select>
            <div class="invalid-feedback">Por favor, selecione o gênero musical.</div>
        </div>

        <div class="form-group outro-genero-group" class="d-none">
            <label for="outro_genero" class="form-label">Especifique o Gênero *</label>
            <input type="text" class="form-control" id="outro_genero" name="outro_genero">
            <div class="invalid-feedback">Por favor, especifique o gênero musical.</div>
        </div>

        <div class="form-group">
            <label for="formato_disponibilidade">Formato de Disponibilidade *</label>
            <select class="form-control" id="formato_disponibilidade" name="formato_disponibilidade" required>
                <option value="">Selecione...</option>
                <option value="todos">Todos (físicos e digitais)</option>
                <option value="fisico">Apenas Físico</option>
                <option value="digital">Apenas Digital</option>
            </select>
            <div class="invalid-feedback">Por favor, selecione o formato de disponibilidade.</div>
        </div>

        <div class="form-group">
            <label for="vigencia_liberacao">Vigência do Licenciamento *</label>
            <select class="form-control" id="vigencia_liberacao" name="vigencia_liberacao" required>
                <option value="">Selecione...</option>
                <option value="6">6 meses</option>
                <option value="12">12 meses</option>
                <option value="24">24 meses</option>
                <option value="36">36 meses</option>
                <option value="48">48 meses</option>
                <option value="60">60 meses</option>
            </select>
            <div class="invalid-feedback">Por favor, selecione a vigência do licenciamento.</div>
        </div>

        <div class="form-group">
            <label for="letra_musica">Letra da Música *</label>
            <textarea class="form-control" id="letra_musica" name="letra_musica" rows="5" required></textarea>
            <div class="invalid-feedback">Por favor, preencha a letra da música.</div>
        </div>

        <div class="form-navigation">
            <button type="button" class="btn btn-secondary prev">Anterior</button>
            <button type="button" class="btn btn-primary next">Próximo</button>
        </div>
    </div>
</div>

<script>
$(document).ready(function() {
    // Mostrar/ocultar campo de valor do ônus
    $('#tipo_liberacao').change(function() {
        if ($(this).val() === 'com_onus') {
            $('.valor-onus-group').show();
            $('#valor_onus').prop('required', true);
        } else {
            $('.valor-onus-group').hide();
            $('#valor_onus').prop('required', false);
        }
    });

    // Mostrar/ocultar campo de outro gênero
    $('#genero').change(function() {
        if ($(this).val() === 'outro') {
            $('.outro-genero-group').show();
            $('#outro_genero').prop('required', true);
        } else {
            $('.outro-genero-group').hide();
            $('#outro_genero').prop('required', false);
        }
    });
});
</script> 