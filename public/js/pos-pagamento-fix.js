// Fix para funcionalidades da tela pós-pagamento
debug.log('🔧 Carregando fix para pós-pagamento...');

// Função para gerar nome do arquivo para dados do parceiro
function gerarNomeArquivoParceiro(dados) {
    debug.log('🔍 [DEBUG] Iniciando geração do nome do arquivo para parceiro...');
    debug.log('🔍 [DEBUG] Dados recebidos:', dados);

    const nomeArtisticoArtista = dados.fase5?.artista_nome_artistico || 'artista';
    const nomeMusica = dados.fase6?.titulo_musica || 'musica';
    const compositorPrincipal = dados.fase7?.compositores?.[0]?.nome || 'compositor';

    debug.log('🔍 [DEBUG] Campos extraídos:');
    debug.log('  - Nome artístico artista:', nomeArtisticoArtista);
    debug.log('  - Nome música:', nomeMusica);
    debug.log('  - Compositor principal:', compositorPrincipal);

    // Limpar caracteres especiais e espaços, manter underscores
    const limpar = (str) => str.replace(/[^a-zA-Z0-9_]/g, '_').replace(/_{2,}/g, '_');

    const artistaLimpo = limpar(nomeArtisticoArtista);
    const musicaLimpa = limpar(nomeMusica);
    const compositorLimpo = limpar(compositorPrincipal);

    debug.log('🔍 [DEBUG] Campos limpos:');
    debug.log('  - Artista limpo:', artistaLimpo);
    debug.log('  - Música limpa:', musicaLimpa);
    debug.log('  - Compositor limpo:', compositorLimpo);

    // Gerar timestamp para numeração única
    const timestamp = Date.now();

    const nomeArquivo = `Contrato_De_Liberação-${artistaLimpo}-${musicaLimpa}-${compositorLimpo}_${timestamp}.json`;
    debug.log('📁 [DEBUG] Nome do arquivo gerado:', nomeArquivo);
    debug.log('✅ [DEBUG] Retornando nome do arquivo para download');

    return nomeArquivo;
}

// Função para gerar nome do arquivo para meus dados
function gerarNomeArquivoMeusDados(dados) {
    const nomeArtistico = dados.fase1?.nome_artistico || 'compositor';

    // Limpar caracteres especiais e espaços
    const limpar = (str) => str.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();

    const nomeArquivo = `${limpar(nomeArtistico)}-meus_dados.json`;
    debug.log('📁 Nome do arquivo meus dados:', nomeArquivo);
    return nomeArquivo;
}

// Função para fazer download de arquivo JSON
function downloadJSON(dados, nomeArquivo) {
    debug.log('⬇️ [DEBUG] Iniciando download com nome:', nomeArquivo);
    debug.log('⬇️ [DEBUG] Dados para download:', dados);

    const jsonString = JSON.stringify(dados, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = nomeArquivo;

    debug.log('⬇️ [DEBUG] Link criado:', {
        href: link.href,
        download: link.download
    });

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    debug.log('⬇️ Download iniciado com sucesso:', nomeArquivo);
}

// Função para obter dados das fases 4-8 (dados do parceiro) - ATUALIZADA
function getDadosFases4a8() {
    debug.log('📋 Coletando dados das fases 4-8...');

    // Fase 4 - Dados da Liberação
    const fase4 = {
        tipo_liberacao: $('#tipo_liberacao').val() || '',
        valor_onus: $('#valor_onus').val() || '',
        vigencia_liberacao: $('#vigencia_liberacao').val() || '',
        formato_disponibilidade: $('#formato_disponibilidade').val() || '',
        data_liberacao: $('#data_liberacao').val() || ''
    };

    // Fase 5 - Dados do Artista
    const fase5 = {
        artista_nome_artistico: $('#artista_nome_artistico').val() || '',
        artista_nome_completo: $('#artista_nome_completo').val() || '',
        artista_cpf: $('#artista_cpf').val() || '',
        artista_data_nascimento: $('#artista_data_nascimento').val() || '',
        artista_cep: $('#artista_cep').val() || '',
        artista_logradouro: $('#artista_logradouro').val() || '',
        artista_bairro: $('#artista_bairro').val() || '',
        artista_cidade: $('#artista_cidade').val() || '',
        artista_numero: $('#artista_numero').val() || '',
        artista_complemento: $('#artista_complemento').val() || '',
        artista_estado: $('#artista_estado').val() || '',
        artista_telefone: $('#artista_telefone').val() || '',
        artista_email: $('#artista_email').val() || ''
    };

    // Fase 6 - Dados da Música
    const fase6 = {
        titulo_musica: $('#titulo_musica').val() || '',
        letra_musica: $('#letra_musica').val() || ''
    };

    // Fase 7 - Compositores
    const compositores = [];
    const compositorPrincipal = $('#compositor_principal_nome').text().trim();
    const percentualPrincipal = $('#percentual_cedido').val() || '100';

    if (compositorPrincipal) {
        compositores.push({
            nome: compositorPrincipal,
            percentual: percentualPrincipal
        });
    }

    // Adicionar compositores adicionais
    $('#compositores_existentes .composer-item:not(#compositor-principal)').each(function() {
        const textoCompleto = $(this).find('p').text();
        if (textoCompleto.includes(' - ')) {
            const parts = textoCompleto.split(' - ');
            const nome = parts[0].trim();
            const percentualTexto = parts[1] || '';
            const percentual = percentualTexto.replace('%', '').trim();

            if (nome) {
                compositores.push({
                    nome: nome,
                    percentual: percentual
                });
            }
        }
    });

    const percentuaisIguais = $('#percentuais_iguais_sim:checked').length > 0 ? 'sim' : '';

    const fase7 = {
        compositores: compositores,
        percentuais_iguais: percentuaisIguais
    };

    // Fase 8 - Cláusulas
    const clausulas = [];
    $('#clausulas_existentes .composer-item').each(function() {
        const textoClausula = $(this).find('p').text().trim();
        if (textoClausula) {
            clausulas.push(textoClausula);
        }
    });

    const fase8 = {
        clausulas: clausulas
    };

    const dadosCompletos = {
        fase4,
        fase5,
        fase6,
        fase7,
        fase8
    };

    debug.log('✅ Dados coletados:', dadosCompletos);
    return dadosCompletos;
}

// Função para obter dados das fases 1-3 (dados pessoais)
function getDadosFases1a3() {
    debug.log('📋 Coletando dados das fases 1-3...');

    const fase1 = {
        nome_completo: $('#nome_completo').val() || '',
        nome_artistico: $('#nome_artistico').val() || '',
        cpf: $('#cpf').val() || '',
        data_nascimento: $('#data_nascimento').val() || '',
        nacionalidade: $('#nacionalidade').val() || ''
    };

    const fase2 = {
        cep: $('#cep').val() || '',
        logradouro: $('#logradouro').val() || '',
        numero: $('#numero').val() || '',
        complemento: $('#complemento').val() || '',
        bairro: $('#bairro').val() || '',
        cidade: $('#cidade').val() || '',
        estado: $('#estado').val() || ''
    };

    const fase3 = {
        email: $('#email').val() || '',
        telefone: $('#telefone').val() || '',
        whatsapp: $('#whatsapp').val() || '',
        redes_sociais: $('#redes_sociais').val() || ''
    };

    const dadosCompletos = {
        fase1,
        fase2,
        fase3,
        dataSalvamento: new Date().toISOString()
    };

    debug.log('✅ Dados pessoais coletados:', dadosCompletos);
    return dadosCompletos;
}

// Função para compartilhar dados do contrato (dados do parceiro - fases 4-8)
function compartilharDadosContrato() {
    debug.log('🔄 Iniciando compartilhamento de dados do parceiro...');

    const dados = getDadosFases4a8();
    const jsonString = JSON.stringify(dados, null, 2);
    const nomeArquivo = gerarNomeArquivoParceiro(dados);

    // Copiar para área de transferência usando API moderna
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(jsonString).then(() => {
            debug.log('✅ Dados copiados para área de transferência usando API moderna');
        }).catch(err => {
            debug.warn('⚠️ Erro ao copiar com API moderna, usando fallback:', err);
            copiarTextoFallback(jsonString);
        });
    } else {
        copiarTextoFallback(jsonString);
    }

    // CORREÇÃO: Usar alerta padronizado para dados do parceiro
    if (typeof window.mostrarAlertaSalvamento === 'function') {
        // Mostrar alerta padronizado primeiro
        window.mostrarAlertaSalvamento('dados-parceiro').then(() => {
            // Depois mostrar modal com detalhes do JSON
            Swal.fire({
                title: 'Exportar Dados do Parceiro',
                html: `
                    <div class="text-start">
                        <p><strong>Dados JSON para compartilhamento:</strong></p>
                        <div class="form-group">
                            <textarea id="json-export-parceiro" class="form-control mb-2" style="height: 300px; font-family: monospace; font-size: 12px;" readonly>${jsonString}</textarea>
                            <div class="d-grid gap-2">
                                <button id="btn-copy-parceiro" class="btn btn-primary">
                                    <i class="fas fa-copy me-2"></i>Copiar para Área de Transferência
                                </button>
                                <button id="btn-download-parceiro" class="btn btn-success">
                                    <i class="fas fa-download me-2"></i>Baixar Dados
                                </button>
                            </div>
                        </div>
                    </div>
                `,
                showConfirmButton: false,
                showCloseButton: true,
                width: '600px',
                didOpen: () => {
                    // Evento do botão copiar
                    document.getElementById('btn-copy-parceiro').addEventListener('click', function() {
                        const textarea = document.getElementById('json-export-parceiro');
                        textarea.select();

                        if (navigator.clipboard && window.isSecureContext) {
                            navigator.clipboard.writeText(textarea.value).then(() => {
                                mostrarFeedbackCopia('btn-copy-parceiro');
                            }).catch(() => {
                                document.execCommand('copy');
                                mostrarFeedbackCopia('btn-copy-parceiro');
                            });
                        } else {
                            document.execCommand('copy');
                            mostrarFeedbackCopia('btn-copy-parceiro');
                        }
                    });

                    // Evento do botão download
                    document.getElementById('btn-download-parceiro').addEventListener('click', function() {
                        downloadJSON(dados, nomeArquivo);
                        mostrarFeedbackDownload('btn-download-parceiro');
                    });
                }
            });
        });
    } else {
        // Fallback para o alerta antigo se a função padronizada não estiver disponível
        Swal.fire({
            title: 'Compartilhar Dados do Parceiro',
            html: `
                <div class="text-start">
                    <p><i class="fas fa-info-circle text-primary me-2"></i><strong>Dados copiados para área de transferência!</strong></p>
                    <p>Compartilhe este JSON com o parceiro para que ele possa importar os dados das <strong>Fases 4-8</strong> (Liberação, Artista, Música, Compositores e Cláusulas):</p>
                    <div class="form-group">
                        <textarea id="json-export-parceiro" class="form-control mb-2" style="height: 300px; font-family: monospace; font-size: 12px;" readonly>${jsonString}</textarea>
                        <div class="d-grid gap-2">
                            <button id="btn-copy-parceiro" class="btn btn-primary">
                                <i class="fas fa-copy me-2"></i>Copiar para Área de Transferência
                            </button>
                            <button id="btn-download-parceiro" class="btn btn-success">
                                <i class="fas fa-download me-2"></i>Baixar Dados
                            </button>
                        </div>
                    </div>
                    <div class="alert alert-info mt-3">
                        <small><i class="fas fa-lightbulb me-1"></i> <strong>Dica:</strong> O parceiro deve usar o botão "Parceiro" na Fase 4 para importar estes dados.</small>
                    </div>
                </div>
            `,
            icon: 'success',
            confirmButtonText: 'Fechar',
            width: '600px',
            didOpen: () => {
                // Evento do botão copiar
                document.getElementById('btn-copy-parceiro').addEventListener('click', function() {
                    const textarea = document.getElementById('json-export-parceiro');
                    textarea.select();

                    if (navigator.clipboard && window.isSecureContext) {
                        navigator.clipboard.writeText(textarea.value).then(() => {
                            mostrarFeedbackCopia('btn-copy-parceiro');
                        }).catch(() => {
                            document.execCommand('copy');
                            mostrarFeedbackCopia('btn-copy-parceiro');
                        });
                    } else {
                        document.execCommand('copy');
                        mostrarFeedbackCopia('btn-copy-parceiro');
                    }
                });

                // Evento do botão download
                document.getElementById('btn-download-parceiro').addEventListener('click', function() {
                    downloadJSON(dados, nomeArquivo);
                    mostrarFeedbackDownload('btn-download-parceiro');
                });
            }
        });
    }
}

// Função para salvar seus dados (dados pessoais - fases 1-3)
function salvarMeusDados() {
    debug.log('💾 Salvando dados pessoais (Fases 1-3)...');

    const dados = getDadosFases1a3();
    const nomeArquivo = gerarNomeArquivoMeusDados(dados);

    // Gerar JSON string
    const jsonString = JSON.stringify(dados, null, 2);

    // Salvar no localStorage
    try {
        localStorage.setItem('dadosPessoaisSalvos', jsonString);
        localStorage.setItem('dadosPessoaisSalvosTimestamp', Date.now().toString());
        debug.log('✅ Dados salvos no localStorage');
    } catch (e) {
        debug.error('❌ Erro ao salvar no localStorage:', e);
    }

    // Copiar para área de transferência
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(jsonString).then(() => {
            debug.log('✅ Dados copiados para área de transferência');
        }).catch(err => {
            debug.error('❌ Erro ao copiar:', err);
            copiarTextoFallback(jsonString);
        });
    } else {
        copiarTextoFallback(jsonString);
    }

    // NOVA CORREÇÃO: Usar alerta padronizado para salvamento de dados pessoais
    if (typeof window.mostrarAlertaSalvamento === 'function') {
        // Mostrar alerta padronizado primeiro
        window.mostrarAlertaSalvamento('dados-pessoais').then(() => {
            // Depois mostrar modal com detalhes do JSON
            Swal.fire({
                title: 'Exportar Dados Salvos',
                html: `
                    <div class="text-start">
                        <p><strong>Dados JSON para exportação:</strong></p>
                        <div class="form-group">
                            <textarea id="json-export-pessoais" class="form-control mb-2" style="height: 250px; font-family: monospace; font-size: 12px;" readonly>${jsonString}</textarea>
                            <div class="d-grid gap-2">
                                <button id="btn-copy-pessoais" class="btn btn-primary">
                                    <i class="fas fa-copy me-2"></i>Copiar para Área de Transferência
                                </button>
                                <button id="btn-download-pessoais" class="btn btn-success">
                                    <i class="fas fa-download me-2"></i>Baixar Dados
                                </button>
                            </div>
                        </div>
                    </div>
                `,
                showConfirmButton: false,
                showCloseButton: true,
                width: '600px',
                didOpen: () => {
                    // Evento do botão copiar
                    document.getElementById('btn-copy-pessoais').addEventListener('click', function() {
                        const textarea = document.getElementById('json-export-pessoais');
                        textarea.select();

                        if (navigator.clipboard && window.isSecureContext) {
                            navigator.clipboard.writeText(textarea.value).then(() => {
                                mostrarFeedbackCopia('btn-copy-pessoais');
                            }).catch(() => {
                                document.execCommand('copy');
                                mostrarFeedbackCopia('btn-copy-pessoais');
                            });
                        } else {
                            document.execCommand('copy');
                            mostrarFeedbackCopia('btn-copy-pessoais');
                        }
                    });

                    // Evento do botão download
                    document.getElementById('btn-download-pessoais').addEventListener('click', function() {
                        downloadJSON(dados, nomeArquivo);
                        mostrarFeedbackDownload('btn-download-pessoais');
                    });
                }
            });
        });
    } else {
        // Fallback para o alerta antigo se a função padronizada não estiver disponível
        Swal.fire({
            title: 'Salvar Meus Dados',
            html: `
                <div class="text-start">
                    <p><i class="fas fa-check-circle text-success me-2"></i><strong>Dados salvos e copiados!</strong></p>
                    <p>Seus dados pessoais foram salvos no navegador e copiados para área de transferência. Use este JSON para importar suas informações em um novo contrato:</p>
                    <div class="form-group">
                        <textarea id="json-export-pessoais" class="form-control mb-2" style="height: 250px; font-family: monospace; font-size: 12px;" readonly>${jsonString}</textarea>
                        <div class="d-grid gap-2">
                            <button id="btn-copy-pessoais" class="btn btn-primary">
                                <i class="fas fa-copy me-2"></i>Copiar para Área de Transferência
                            </button>
                            <button id="btn-download-pessoais" class="btn btn-success">
                                <i class="fas fa-download me-2"></i>Baixar Dados
                            </button>
                        </div>
                    </div>
                    <div class="alert alert-success mt-3">
                        <small><i class="fas fa-info-circle me-1"></i> <strong>Dados das Fases 1-3:</strong> Dados Pessoais, Endereço e Contato foram salvos.</small>
                    </div>
                    <div class="alert alert-info mt-2">
                        <small><i class="fas fa-lightbulb me-1"></i> <strong>Dica:</strong> Use o botão "Meus Dados" na Fase 1 para importar estes dados em um novo contrato.</small>
                    </div>
                </div>
            `,
            icon: 'success',
            confirmButtonText: 'Fechar',
            width: '600px',
            didOpen: () => {
                // Evento do botão copiar
                document.getElementById('btn-copy-pessoais').addEventListener('click', function() {
                    const textarea = document.getElementById('json-export-pessoais');
                    textarea.select();

                    if (navigator.clipboard && window.isSecureContext) {
                        navigator.clipboard.writeText(textarea.value).then(() => {
                            mostrarFeedbackCopia('btn-copy-pessoais');
                        }).catch(() => {
                            document.execCommand('copy');
                            mostrarFeedbackCopia('btn-copy-pessoais');
                        });
                    } else {
                        document.execCommand('copy');
                        mostrarFeedbackCopia('btn-copy-pessoais');
                    }
                });

                // Evento do botão download
                document.getElementById('btn-download-pessoais').addEventListener('click', function() {
                    downloadJSON(dados, nomeArquivo);
                    mostrarFeedbackDownload('btn-download-pessoais');
                });
            }
        });
    }
}

// Função auxiliar para mostrar feedback visual do botão de cópia
function mostrarFeedbackCopia(btnId) {
    const btn = document.getElementById(btnId);
    if (btn) {
        const originalText = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-check me-2"></i>Copiado!';
        btn.classList.remove('btn-primary');
        btn.classList.add('btn-success');

        setTimeout(() => {
            btn.innerHTML = originalText;
            btn.classList.remove('btn-success');
            btn.classList.add('btn-primary');
        }, 1500);
    }
}

// Função auxiliar para mostrar feedback visual do botão de download
function mostrarFeedbackDownload(btnId) {
    const btn = document.getElementById(btnId);
    if (btn) {
        const originalText = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-check me-2"></i>Baixado!';
        btn.classList.remove('btn-success');
        btn.classList.add('btn-dark');

        setTimeout(() => {
            btn.innerHTML = originalText;
            btn.classList.remove('btn-dark');
            btn.classList.add('btn-success');
        }, 1500);
    }
}

// Função fallback para copiar texto (método antigo)
function copiarTextoFallback(texto) {
    const textarea = document.createElement('textarea');
    textarea.value = texto;
    document.body.appendChild(textarea);
    textarea.select();

    try {
        document.execCommand('copy');
        debug.log('✅ Dados copiados usando método fallback');
    } catch (err) {
        debug.error('❌ Erro ao copiar texto:', err);
    }

    document.body.removeChild(textarea);
}

// Implementar event listeners quando DOM estiver pronto
document.addEventListener('DOMContentLoaded', function() {
    debug.log('🚀 Implementando event listeners para botões pós-pagamento...');

    // FORÇA: Sobrescrever funções imediatamente
    forcarSobrescritaFuncoes();

    // Botão de compartilhar informações (dados do parceiro)
    const btnCompartilhar = document.getElementById('btn-compartilhar-pos-pagamento');
    if (btnCompartilhar) {
        // Remover listeners existentes
        btnCompartilhar.removeEventListener('click', compartilharDadosContrato);

        // Adicionar novo listener
        btnCompartilhar.addEventListener('click', function(e) {
            e.preventDefault();
            debug.log('🔘 Botão compartilhar clicado');
            // Forçar sobrescrita novamente antes de executar
            forcarSobrescritaFuncoes();
            compartilharDadosContrato();
        });

        debug.log('✅ Event listener adicionado para btn-compartilhar-pos-pagamento');
    } else {
        debug.warn('⚠️ Botão btn-compartilhar-pos-pagamento não encontrado');
    }

    // Botão de salvar meus dados (dados pessoais)
    const btnSalvarDados = document.getElementById('btn-salvar-dados-pos-pagamento');
    if (btnSalvarDados) {
        // Remover listeners existentes
        btnSalvarDados.removeEventListener('click', salvarMeusDados);

        // Adicionar novo listener
        btnSalvarDados.addEventListener('click', function(e) {
            e.preventDefault();
            debug.log('🔘 Botão salvar dados clicado');
            // Forçar sobrescrita novamente antes de executar
            forcarSobrescritaFuncoes();
            salvarMeusDados();
        });

        debug.log('✅ Event listener adicionado para btn-salvar-dados-pos-pagamento');
    } else {
        debug.warn('⚠️ Botão btn-salvar-dados-pos-pagamento não encontrado');
    }

    debug.log('🔧 Fix pós-pagamento carregado com sucesso!');
});

// Usar jQuery como fallback se disponível
$(document).ready(function() {
    debug.log('📋 jQuery disponível, adicionando listeners adicionais...');

    // FORÇA: Sobrescrever funções novamente
    forcarSobrescritaFuncoes();

    // Reforçar os event listeners com jQuery
    $('#btn-compartilhar-pos-pagamento').off('click').on('click', function(e) {
        e.preventDefault();
        debug.log('🔘 [jQuery] Botão compartilhar clicado');
        forcarSobrescritaFuncoes();
        compartilharDadosContrato();
    });

    $('#btn-salvar-dados-pos-pagamento').off('click').on('click', function(e) {
        e.preventDefault();
        debug.log('🔘 [jQuery] Botão salvar dados clicado');
        forcarSobrescritaFuncoes();
        salvarMeusDados();
    });

    debug.log('✅ Event listeners jQuery adicionados');
});

// Exportar funções para uso global
window.compartilharDadosContrato = compartilharDadosContrato;
window.salvarMeusDados = salvarMeusDados;
window.getDadosFases4a8 = getDadosFases4a8;
window.getDadosFases1a3 = getDadosFases1a3;

// FORÇAR SOBRESCRITA - Garantir que nossas funções sejam sempre usadas
function forcarSobrescritaFuncoes() {
    debug.log('🔄 [FORÇA] Sobrescrevendo todas as funções de download...');

    // Sobrescrever qualquer função existente
    window.gerarNomeArquivoParceiro = gerarNomeArquivoParceiro;
    window.gerarNomeArquivoMeusDados = gerarNomeArquivoMeusDados;
    window.downloadJSON = downloadJSON;

    debug.log('✅ [FORÇA] Funções sobrescritas com sucesso');
}
