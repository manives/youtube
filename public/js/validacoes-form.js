/**
 * Validações do Formulário - compositor.top
 */

document.addEventListener('DOMContentLoaded', function() {
    if (window.debug) {
        debug.log('Inicializando validações do formulário...');
    }
    
    // Adicionar checkbox na Fase 2
    adicionarCheckboxFase2();
    
    // Tornar campos obrigatórios na Fase 5
    tornarObrigatoriosFase5();
    
    // Configurar eventos de CEP
    configurarEventosCep();
});

function adicionarCheckboxFase2() {
    const step2 = document.getElementById('step2');
    if (!step2) return;

    const sectionTitle = step2.querySelector('.section-title');
    if (!sectionTitle) return;

    // Verificar se checkbox já existe
    if (document.getElementById('desativar_obrigatoriedade_endereco')) return;

    const checkboxHTML = `
        <div class="mb-4">
            <div class="form-check">
                <input class="form-check-input" type="checkbox" id="desativar_obrigatoriedade_endereco">
                <label class="form-check-label" for="desativar_obrigatoriedade_endereco">
                    Desativar obrigatoriedade
                </label>
            </div>
            <div id="aviso_desativar_endereco" class="alert alert-warning mt-2" style="display: none; font-size: 0.9rem;">
                <i class="fas fa-exclamation-triangle me-2"></i>
                Desativar a obrigatoriedade dos campos com intuito de querer omitir sua residência pode tornar fraco juridicamente o contrato.
            </div>
        </div>
    `;

    sectionTitle.insertAdjacentHTML('afterend', checkboxHTML);

    // Configurar evento
    const checkbox = document.getElementById('desativar_obrigatoriedade_endereco');
    const aviso = document.getElementById('aviso_desativar_endereco');

    checkbox.addEventListener('change', function() {
        const camposEndereco = ['cep', 'bairro', 'cidade', 'logradouro', 'estado'];
        
        if (this.checked) {
            aviso.style.display = 'block';
            camposEndereco.forEach(campo => {
                const elem = document.getElementById(campo);
                if (elem) {
                    elem.removeAttribute('required');
                    const req = elem.parentElement.querySelector('.required');
                    if (req) req.style.display = 'none';
                }
            });
        } else {
            aviso.style.display = 'none';
            camposEndereco.forEach(campo => {
                const elem = document.getElementById(campo);
                if (elem) {
                    elem.setAttribute('required', 'required');
                    const req = elem.parentElement.querySelector('.required');
                    if (req) req.style.display = 'inline';
                }
            });
        }
    });
}

function tornarObrigatoriosFase5() {
    const camposObrigatorios = [
        'artista_cep',
        'artista_logradouro',
        'artista_bairro',
        'artista_cidade',
        'artista_estado',
        'artista_telefone'
    ];

    camposObrigatorios.forEach(campoId => {
        const campo = document.getElementById(campoId);
        if (campo) {
            campo.setAttribute('required', 'required');
            const label = campo.parentElement.querySelector('div');
            if (label && !label.querySelector('.required')) {
                label.innerHTML += ' <span class="required">*</span>';
            }
        }
    });
}

function configurarEventosCep() {
    const cepFields = ['cep', 'artista_cep'];
    
    cepFields.forEach(fieldId => {
        const campo = document.getElementById(fieldId);
        if (campo) {
            campo.addEventListener('blur', function() {
                if (window.debug) {
                    debug.log(`Blur disparado para ${fieldId}`);
                }
                // Aqui será chamada a função de consulta CEP se existir
            });
        }
    });
}

debug.log('✅ Validações básicas carregadas (sem override de validateStep)'); 