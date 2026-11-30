<div id="step1" class="form-section">
    <div class="text-center mb-4">
        <h2 class="h3 mb-3">INSTRUMENTO CONTRATUAL DE LICENCIAMENTO DE FONOGRAMA</h2>
        <div class="steps">
            <div class="step active">1</div>
            <div class="step">2</div>
            <div class="step">3</div>
            <div class="step">4</div>
            <div class="step">5</div>
            <div class="step">6</div>
            <div class="step">7</div>
            <div class="step">8</div>
            <div class="step">9</div>
        </div>
        <div class="steps-progress">
            <div class="steps-progress-bar lf-w-0p"></div>
        </div>
    </div>

    <div class="section-content">
        <div class="d-flex justify-content-between align-items-center mb-4">
            <h3 class="h4 mb-0">Seus Dados Pessoais (Cedente)</h3>
            <button type="button" class="btn-clear-form" onclick="limparDadosFase(1, true)">
                <i class="fas fa-eraser"></i> Limpar Dados
            </button>
        </div>

        <div class="form-group">
            <label for="nome_completo" class="form-label">Nome Completo *</label>
            <input type="text" class="form-control" id="nome_completo" name="nome_completo" required>
            <div class="invalid-feedback">Por favor, preencha o nome completo.</div>
        </div>

        <div class="form-group">
            <label for="nome_artistico" class="form-label">Nome Artístico</label>
            <input type="text" class="form-control" id="nome_artistico" name="nome_artistico">
        </div>

        <div class="form-group">
            <label for="cpf" class="form-label">CPF *</label>
            <input type="text" class="form-control" id="cpf" name="cpf" required>
            <div class="invalid-feedback">Por favor, preencha o CPF.</div>
        </div>

        <div class="form-group">
            <label for="email" class="form-label">E-mail *</label>
            <input type="email" class="form-control" id="email" name="email" required>
            <div class="invalid-feedback">Por favor, preencha um e-mail válido.</div>
        </div>

        <div class="form-group">
            <label for="telefone" class="form-label">Telefone *</label>
            <input type="text" class="form-control" id="telefone" name="telefone" required>
            <div class="invalid-feedback">Por favor, preencha o telefone.</div>
        </div>

        <div class="form-group">
            <label for="data_nascimento" class="form-label">Data de Nascimento</label>
            <input type="date" class="form-control" id="data_nascimento" name="data_nascimento">
            <div class="invalid-feedback">Você deve ter pelo menos 18 anos.</div>
        </div>

        <div class="alert alert-info mt-4">
            <i class="fas fa-info-circle me-2"></i>
            Utilize uma das opções abaixo para preencher seus dados ou continue manualmente
        </div>

        <div class="import-buttons">
            <button type="button" class="import-button parceiro">
                <i class="fas fa-cloud-download-alt"></i>
                Importar Dados do Parceiro
            </button>
            <button type="button" class="import-button meus-dados">
                <i class="fas fa-user"></i>
                Importar Meus Dados
            </button>
        </div>

        <div class="text-center mt-4">
            <a href="#" class="test-data-button">
                <i class="fas fa-vial"></i>
                Preencher Dados de Teste
            </a>
        </div>

        <div class="form-navigation">
            <div></div>
            <button type="button" class="btn btn-primary next">Próximo</button>
        </div>
    </div>
</div> 