/**
 * God Mode Fix: Bypasses all script collisions and Vite builds.
 * Detaches all existing listeners from #btnImportarJson and replaces them with a robust engine.
 */
(function() {
    function initForceFix() {
        console.log('🔥 [FORCE-FIX] Engine attempting to take control...');
        
        const originalBtn = document.getElementById('btnImportarJson');
        if (!originalBtn) {
            console.log('⏳ [FORCE-FIX] Button not found, retrying in 1s...');
            setTimeout(initForceFix, 1000);
            return;
        }

        // Clone element to purge all existing listeners (Vite, Legacy, etc.)
        const forceBtn = originalBtn.cloneNode(true);
        originalBtn.parentNode.replaceChild(forceBtn, originalBtn);
        
        console.log('🔥 [FORCE-FIX] Listeners purged. Attaching new robust engine.');

        forceBtn.addEventListener('click', function() {
            const jsonData = document.getElementById('jsonDados')?.value.trim();
            if (!jsonData) {
                if (window.Swal) Swal.fire({ icon: 'warning', title: 'Atenção!', text: 'Cole os dados JSON.' });
                return;
            }

            try {
                const dados = JSON.parse(jsonData);
                
                if (dados && dados.iv && dados.value) {
                    throw new Error("Encrypted payload detected");
                }
                
                processarDados(dados);

            } catch (e) {
                if (e.message === "Encrypted payload detected" || e.name === "SyntaxError") {
                    console.log('🛡️ [FORCE-FIX] Detectado possível conteúdo criptografado. Solicitando decriptação...');
                    
                    if (window.Swal) Swal.fire({ title: 'Processando arquivo seguro...', allowOutsideClick: false, didOpen: () => { Swal.showLoading() } });

                    $.ajax({
                        url: '/licenciamento/perfil/importar-criptografado',
                        type: 'POST',
                        data: {
                            _token: document.querySelector('meta[name="csrf-token"]')?.content,
                            content: jsonData
                        },
                        success: function(response) {
                            if (window.Swal) Swal.close();
                            if (response.success && response.payload) {
                                processarDados(response.payload);
                            } else {
                                if (window.Swal) Swal.fire({ icon: 'error', title: 'Erro na importação', text: response.message || 'Falha na decriptação.' });
                            }
                        },
                        error: function() {
                            if (window.Swal) Swal.close();
                            if (window.Swal) Swal.fire({ icon: 'error', title: 'Erro no JSON', text: 'Dados inválidos ou arquivo corrompido.' });
                        }
                    });
                } else {
                    console.error('🔥 [FORCE-FIX] JSON Error:', e);
                    if (window.Swal) Swal.fire({ icon: 'error', title: 'Erro no JSON', text: 'Dados inválidos.' });
                }
            }

            function processarDados(dados) {
                console.log('🔥 [FORCE-FIX] Data parsed:', dados);
                
                // Hide modal using bootstrap if available
                const modalEl = document.getElementById('importarDadosModal');
                if (window.bootstrap) {
                    const modal = bootstrap.Modal.getInstance(modalEl) || new bootstrap.Modal(modalEl);
                    if (modal) modal.hide();
                }

                // Forçar limpeza do backdrop e restauração da navegação
                if (window.LF_PURGE_MODAL_STATE) {
                    setTimeout(window.LF_PURGE_MODAL_STATE, 300);
                } else {
                    document.querySelectorAll('.modal-backdrop').forEach(el => el.remove());
                    document.body.classList.remove('modal-open');
                    document.body.style.pointerEvents = 'auto';
                }

                // Call the legacy prefill for basic fields (if exists)
                if (typeof window.preencherFormularioComJson === 'function') {
                    window.preencherFormularioComJson(dados);
                }

                // EXCLUSIVE ROBUST COMPOSER ENGINE
                const compositores = (dados.fase9?.compositores || dados.fase7?.compositores || []);
                if (compositores.length > 0) {
                    console.log('🎵 [FORCE-FIX] Starting sequencer for', compositores.length, 'composers.');
                    
                    const principalNome = document.getElementById('compositor_principal_nome')?.textContent.trim() || '';
                    const paraImportar = compositores.filter(c => 
                        c.nome.toLowerCase().trim() !== principalNome.toLowerCase().trim()
                    );

                    paraImportar.forEach((comp, idx) => {
                        setTimeout(() => {
                            injectComposerRobustly(comp, idx);
                        }, (idx + 1) * 2500); // 2.5s safe interval
                    });
                }

                if (window.Swal) {
                    Swal.fire({ 
                        icon: 'success', 
                        title: 'Importação Iniciada', 
                        text: 'Os compositores serão adicionados sequencialmente a cada 2.5 segundos.',
                        timer: 3000,
                        showConfirmButton: false
                    });
                }
            }
        });
    }

    function getComposerName(comp) {
        if (!comp) return '';
        // Tentar diversas chaves possíveis no JSON de exportação
        const nome = comp.nome || comp.nome_completo || comp.responsavel_nome_completo || comp.artista_nome_completo || '';
        return String(nome).trim();
    }

    function injectComposerRobustly(comp, idx) {
        const nome = getComposerName(comp);
        
        console.group(`🛠️ [FORCE-FIX] Injetando Compositor #${idx + 1}`);
        
        if (!nome) {
            console.warn('⚠️ Nome do compositor está vazio no JSON. Ignorando...');
            console.groupEnd();
            return;
        }

        const percentual = parseFloat(comp.percentual || 0);
        console.log(`👤 Nome: ${nome} | 📊 Percentual: ${percentual}%`);

        const inputNome = document.getElementById('novo_compositor_nome');
        const inputPerc = document.getElementById('novo_compositor_percentual');
        const btnAdd = document.getElementById('btn-add-compositor');

        if (!inputNome || !btnAdd) {
            console.error('❌ Campos do formulário não encontrados (Fase 9 não carregada?)');
            console.groupEnd();
            return;
        }

        // 1. Limpar e definir valor no Select nativo
        inputNome.value = '';
        let found = false;
        for(let i=0; i<inputNome.options.length; i++) {
            if(inputNome.options[i].value === nome) {
                inputNome.selectedIndex = i;
                found = true; break;
            }
        }
        if(!found) {
            const opt = document.createElement('option');
            opt.value = nome; opt.text = nome; opt.selected = true;
            inputNome.appendChild(opt);
            inputNome.value = nome;
        }

        // 2. Integração com Select2 (se existir)
        if (window.jQuery && window.jQuery.fn.select2) {
            console.log('🔄 Sincronizando Select2...');
            window.jQuery(inputNome).val(nome).trigger('change').trigger('change.select2');
        }

        // 3. Definir percentual
        if (inputPerc) {
            inputPerc.value = percentual;
            inputPerc.dispatchEvent(new Event('input', { bubbles: true }));
            inputPerc.dispatchEvent(new Event('change', { bubbles: true }));
        }

        // 4. Ponte de comunicação com o validador legado (pagamento-B.js)
        window.LF_IMPORT_OVERRIDE_NAME = nome;
        console.log(`🚀 Bridge ativada: LF_IMPORT_OVERRIDE_NAME = "${nome}"`);

        // 5. Clique final com estabilização
        setTimeout(() => {
            console.log(`🔘 Clicando em "Adicionar": ${nome}`);
            
            if (btnAdd.disabled) btnAdd.disabled = false;
            btnAdd.classList.remove('disabled');
            
            // Re-garantir que o nome está lá antes do clique
            window.LF_IMPORT_OVERRIDE_NAME = nome;
            
            btnAdd.click();

            // Limpeza da ponte após o processamento
            setTimeout(() => { 
                if (window.LF_IMPORT_OVERRIDE_NAME === nome) {
                    window.LF_IMPORT_OVERRIDE_NAME = null; 
                }
            }, 1000);
            
            inputNome.style.border = '2px solid #28a745';
            setTimeout(() => { inputNome.style.border = ''; }, 1000);
            console.groupEnd();
        }, 1200);
    }

    function initMeusDadosForceFix() {
        console.log('🔥 [FORCE-FIX] Patching Meus Dados button...');
        
        const originalBtn = document.getElementById('btnImportarMeusDados');
        if (!originalBtn) return;

        // Clonar para remover listeners mortos do Vite Build
        const forceBtn = originalBtn.cloneNode(true);
        originalBtn.parentNode.replaceChild(forceBtn, originalBtn);
        
        forceBtn.addEventListener('click', function() {
            const jsonData = document.getElementById('jsonMeusDados')?.value.trim();
            if (!jsonData) {
                if (window.Swal) Swal.fire({ icon: 'warning', title: 'Atenção!', text: 'Cole os dados JSON de seus dados pessoais.' });
                return;
            }

            try {
                const dados = JSON.parse(jsonData);
                
                if (dados && dados.iv && dados.value) {
                    throw new Error("Encrypted payload detected");
                }
                
                processarMeusDados(dados);

            } catch (e) {
                if (e.message === "Encrypted payload detected" || e.name === "SyntaxError") {
                    console.log('🛡️ [FORCE-FIX] Detectado possível conteúdo criptografado nos seus dados. Solicitando decriptação...');
                    
                    if (window.Swal) Swal.fire({ title: 'Processando seus dados seguros...', allowOutsideClick: false, didOpen: () => { Swal.showLoading() } });

                    $.ajax({
                        url: '/licenciamento/perfil/importar-criptografado',
                        type: 'POST',
                        data: {
                            _token: document.querySelector('meta[name="csrf-token"]')?.content,
                            content: jsonData
                        },
                        success: function(response) {
                            if (window.Swal) Swal.close();
                            if (response.success && response.payload) {
                                processarMeusDados(response.payload);
                            } else {
                                if (window.Swal) Swal.fire({ icon: 'error', title: 'Erro na importação', text: response.message || 'Falha na decriptação.' });
                            }
                        },
                        error: function() {
                            if (window.Swal) Swal.close();
                            if (window.Swal) Swal.fire({ icon: 'error', title: 'Erro no JSON', text: 'Dados inválidos ou corrompidos.' });
                        }
                    });
                } else {
                    console.error('🔥 [FORCE-FIX] Meus Dados JSON Error:', e);
                    if (window.Swal) Swal.fire({ icon: 'error', title: 'Erro no JSON', text: 'Dados inválidos ou corrompidos.' });
                }
            }

            function processarMeusDados(dados) {
                // Motor de preenchimento legado
                if (typeof window.preencherMeusDadosComJson === 'function') {
                    window.preencherMeusDadosComJson(dados);
                } else if (typeof window.preencherFormularioComJson === 'function') {
                    window.preencherFormularioComJson(dados);
                }

                // Hide modal
                const modalEl = document.getElementById('importarMeusDadosModal');
                if (window.bootstrap) {
                    const modal = bootstrap.Modal.getInstance(modalEl) || new bootstrap.Modal(modalEl);
                    if (modal) modal.hide();
                }

                // Purge backdrop
                if (window.LF_PURGE_MODAL_STATE) {
                    setTimeout(window.LF_PURGE_MODAL_STATE, 300);
                } else {
                    document.querySelectorAll('.modal-backdrop').forEach(el => el.remove());
                    document.body.classList.remove('modal-open');
                }

                if (window.Swal) {
                    Swal.fire({ 
                        icon: 'success', 
                        title: 'Seus dados importados!', 
                        text: 'Fases 1, 2 e 3 preenchidas com sucesso.',
                        timer: 2500,
                        showConfirmButton: false
                    });
                }
            }
        });
    }

    function setupForceValidation() {
        const validate = () => {
            const hasJsonDados = (document.getElementById('jsonDados')?.value || '').trim().length > 0;
            const hasJsonMeusDados = (document.getElementById('jsonMeusDados')?.value || '').trim().length > 0;
            
            const btnImportar = document.getElementById('btnImportarJson');
            const btnImportarMeus = document.getElementById('btnImportarMeusDados');
            
            if (btnImportar) btnImportar.disabled = !hasJsonDados;
            if (btnImportarMeus) btnImportarMeus.disabled = !hasJsonMeusDados;
        };

        const textareas = document.querySelectorAll('#jsonDados, #jsonMeusDados');
        textareas.forEach(ta => {
            ['input', 'keyup', 'change', 'paste'].forEach(evt => {
                ta.addEventListener(evt, validate);
            });
        });

        // Bridge para quando outros scripts mudam o valor via jQuery
        const originalVal = window.jQuery ? window.jQuery.fn.val : null;
        if (originalVal) {
            // Apenas monitorar se for um dos nossos campos
            window.LF_VALIDATE_IMPORT_INPUTS = validate;
        }

        // Executar uma vez no início
        validate();
    }

    // Run on boot
    const startFix = () => {
        initForceFix();
        initMeusDadosForceFix();
        setupForceValidation();
    };

    if (document.readyState === 'complete') startFix();
    else window.addEventListener('load', startFix);
})();
