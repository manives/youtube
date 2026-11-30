// Correção específica para os problemas do modal de importação
if (window.debug) {
        if (window.debug) {
            debug.log('🔧 Aplicando correção específica para modal de importação...');
        }
// Aguardar o DOM estar pronto
document.addEventListener('DOMContentLoaded', function() {
    
    // Interceptar e corrigir a função de preview se existir
    if (typeof previewDadosIdentificados === 'function') {
        const originalPreview = previewDadosIdentificados;
        
        window.previewDadosIdentificados = function(texto) {
            if (!texto.trim()) {
                document.getElementById('resultadoPreview').classList.add('d-none');
                return;
            }

            // Usar extração corrigida
            const dados = extrairDadosCorrigidos(texto);
            const preview = document.getElementById('dadosIdentificados');
            const container = document.getElementById('resultadoPreview');
            
            let html = '';
            let temDados = false;
            
            Object.keys(dados).forEach(key => {
                if (dados[key]) {
                    temDados = true;
                    const label = obterLabelCampo ? obterLabelCampo(key) : key;
                    html += `
                        <div class="mb-2">
                            <div class="d-flex align-items-center">
                                <i class="fas fa-check text-success me-2"></i>
                                <strong>${label}:</strong>
                                <span class="ms-2 text-muted">${dados[key]}</span>
                            </div>
                        </div>
                    `;
                });
            
            if (temDados) {
                preview.innerHTML = html;
                container.classList.remove('d-none');
            } else {
                container.classList.add('d-none');
            }
        };
        
        if (window.debug) {
        if (window.debug) {
            debug.log('✅ Função previewDadosIdentificados corrigida');
        }
        }
    // Interceptar a função de processamento principal
    if (typeof processarTextoImportacao === 'function') {
        const originalProcessar = processarTextoImportacao;
        
        window.processarTextoImportacao = function() {
            const texto = document.getElementById('textoImportacao').value.trim();
            if (!texto) {
                Swal.fire({icon: 'warning', title: 'Texto vazio', text: 'Cole o texto antes de processar.');
                return;
            }
            
            // Fechar modal de texto
            if (typeof bootstrap !== 'undefined') {
                const modal = bootstrap.Modal.getInstance(document.getElementById('modalImportarTxt'));
                if (modal) modal.hide();
            }
            
            // Mostrar loader
            if (typeof mostrarLoaderImportacao === 'function') {
                mostrarLoaderImportacao();
            }
            
            // Processar com correções
            setTimeout(() => {
                const dadosExtraidos = extrairDadosCorrigidos(texto);
                const camposPreenchidos = preencherCamposComDados ? preencherCamposComDados(dadosExtraidos) : 0;
                
                if (typeof mostrarResultadoImportacao === 'function') {
                    mostrarResultadoImportacao(dadosExtraidos, camposPreenchidos);
                }
                
                if (typeof Swal !== 'undefined') {
                    Swal.close();
                }
            }, 1000);
        };
        
        if (window.debug) {
        if (window.debug) {
            debug.log('✅ Função processarTextoImportacao corrigida');
        }
        });

// Função de extração corrigida
function extrairDadosCorrigidos(texto) {
    const dados = {};
    const linhas = texto.split(/[\n\r]+/).map(linha => linha.trim()).filter(linha => linha.length > 0);
    
    if (window.debug) {
        if (window.debug) {
            debug.log('🔍 Extraindo dados com correções aplicadas...');
        }
    linhas.forEach(linha => {
        const linhaLimpa = linha.toLowerCase();
        
        // Nome completo - primeira linha que não é vazia e parece nome
        if (!dados.nome_completo && linhaLimpa.includes('nome')) {
            let nome = linha.replace(/.*nome[:\s]*/gi, '').trim();
            if (nome.length > 3 && !nome.match(/\d/) && !nome.includes('@')) {
                dados.nome_completo = nome;
                if (window.debug) {
        if (window.debug) {
            debug.log('✅ Nome:', nome);
        }
                }
            }
        }
        
        // Pseudônimo
        if (!dados.nome_artistico && linhaLimpa.includes('pseudônimo')) {
            let pseudonimo = linha.replace(/.*pseudônimo[:\s]*/gi, '').trim();
            if (pseudonimo.length > 2 && !pseudonimo.match(/\d/)) {
                dados.nome_artistico = pseudonimo;
                if (window.debug) {
        if (window.debug) {
            debug.log('✅ Pseudônimo:', pseudonimo);
        }
                }
            }
        }
        
        // RG - incluindo "RG nº:"
        if (!dados.rg && linha.match(/rg\s*n[ºo°]?\s*:\s*\d+/i)) {
            const rgMatch = linha.match(/rg\s*n[ºo°]?\s*:\s*(\d+)/i);
            if (rgMatch) {
                dados.rg = rgMatch[1];
                if (window.debug) {
        if (window.debug) {
            debug.log('✅ RG:', rgMatch[1]);
        }
                }
            }
        }
        
        // Órgão Expeditor
        if (!dados.org_expeditor && linha.match(/org\.?\s*exp\.?\s*:\s*[A-Z]{2,6}\/[A-Z]{2}/i)) {
            const orgMatch = linha.match(/org\.?\s*exp\.?\s*:\s*([A-Z]{2,6}\/[A-Z]{2})/i);
            if (orgMatch) {
                dados.org_expeditor = orgMatch[1].toUpperCase();
                if (window.debug) {
        if (window.debug) {
            debug.log('✅ Org. Expeditor:', orgMatch[1]);
        }
                }
            }
        }
        
        // Email
        if (!dados.email && linha.includes('@') && linha.includes('.')) {
            const emailMatch = linha.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
            if (emailMatch) {
                dados.email = emailMatch[1];
                if (window.debug) {
        if (window.debug) {
            debug.log('✅ Email:', emailMatch[1]);
        }
                }
            }
        }
        
        // Telefone
        if (!dados.telefone && linha.match(/telefone.*\(\d{2}\)/i)) {
            const telMatch = linha.match(/(\(\d{2}\)\s*\d{4,5}[-.\s]?\d{4})/);
            if (telMatch) {
                dados.telefone = telMatch[1];
                if (window.debug) {
        if (window.debug) {
            debug.log('✅ Telefone:', telMatch[1]);
        }
                }
            }
        }
        
        // CPF
        if (!dados.cpf && linha.match(/cpf.*\d{3}/i)) {
            const cpfMatch = linha.match(/(\d{3}\.?\d{3}\.?\d{3}[-.]?\d{2})/);
            if (cpfMatch) {
                dados.cpf = cpfMatch[1];
                if (window.debug) {
        if (window.debug) {
            debug.log('✅ CPF:', cpfMatch[1]);
        }
                }
            }
        }
        
        // Nacionalidade
        if (!dados.nacionalidade && (linhaLimpa.includes('brasileiro') || linhaLimpa.includes('brasileira'))) {
            dados.nacionalidade = 'Brasileiro(a)';
            if (window.debug) {
        if (window.debug) {
            debug.log('✅ Nacionalidade: Brasileiro(a)');
        }
            }
        // NÃO detectar redes sociais de emails - só se explicitamente mencionado
        if (!dados.redes_sociais && linhaLimpa.includes('redes sociais:')) {
            let redesMatch = linha.match(/redes\s*sociais\s*:\s*(.+)/i);
            if (redesMatch && !redesMatch[1].includes('@') && !redesMatch[1].includes('.com')) {
                dados.redes_sociais = redesMatch[1].trim();
                if (window.debug) {
        if (window.debug) {
            debug.log('✅ Redes Sociais:', redesMatch[1]);
        }
                }
            }
        }
        
        // NÃO detectar bairro/cidade/número de linhas com múltiplos campos vazios
        // Estas são intencionalmente omitidas para evitar falsos positivos);
    
    if (window.debug) {
        if (window.debug) {
            debug.log('📊 Dados finais extraídos:', dados);
        }
    }
    return dados;
}

if (window.debug) {
        if (window.debug) {
            debug.log('🎯 Correção de importação carregada com sucesso!');
        }
} 