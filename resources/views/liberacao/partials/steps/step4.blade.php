<div id="step4" class="form-section">
    <h2>Endereço do Artista</h2>
    <div class="form-group">
        <label for="artista_logradouro">Logradouro *</label>
        <input type="text" class="form-control" id="artista_logradouro" name="artista_logradouro" required>
        <div class="invalid-feedback">Por favor, preencha o logradouro do artista.</div>
    </div>

    <div class="form-group">
        <label for="artista_numero">Número *</label>
        <input type="text" class="form-control" id="artista_numero" name="artista_numero" required>
        <div class="invalid-feedback">Por favor, preencha o número.</div>
    </div>

    <div class="form-group">
        <label for="artista_bairro">Bairro *</label>
        <input type="text" class="form-control" id="artista_bairro" name="artista_bairro" required>
        <div class="invalid-feedback">Por favor, preencha o bairro.</div>
    </div>

    <div class="form-group">
        <label for="artista_cidade">Cidade *</label>
        <input type="text" class="form-control" id="artista_cidade" name="artista_cidade" required>
        <div class="invalid-feedback">Por favor, preencha a cidade.</div>
    </div>

    <div class="form-group">
        <label for="artista_estado">Estado *</label>
        <select class="form-control" id="artista_estado" name="artista_estado" required>
            <option value="">Selecione...</option>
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
        <div class="invalid-feedback">Por favor, selecione o estado.</div>
    </div>

    <div class="form-group">
        <label for="artista_cep">CEP *</label>
        <input type="text" class="form-control" id="artista_cep" name="artista_cep" required>
        <div class="invalid-feedback">Por favor, preencha o CEP.</div>
    </div>

    <div class="form-navigation">
        <button type="button" class="btn btn-secondary prev">Anterior</button>
        <button type="button" class="btn btn-primary next">Próximo</button>
    </div>
</div> 