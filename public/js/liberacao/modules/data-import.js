/**
 * LiberaFácil Data Import Module
 * Handles JSON and Text imports into the multi-step form.
 */

import Helpers from './helpers.js';

export const DataImport = {
    /**
     * Initializes import listeners.
     */
    init() {
        this.setupEventListeners();
    },

    setupEventListeners() {
        // Import Partner Data Button
        const btnImportarDados = document.getElementById('btn-importar-dados');
        if (btnImportarDados) {
            btnImportarDados.addEventListener('click', () => {
                const modal = new bootstrap.Modal(document.getElementById('importarDadosModal'));
                modal.show();
            });
        }

        // Import My Data Button
        const btnImportarMeusDados = document.getElementById('btn-importar-meus-dados');
        if (btnImportarMeusDados) {
            btnImportarMeusDados.addEventListener('click', (e) => {
                e.preventDefault();
                const modalElement = document.getElementById('importarMeusDadosModal');
                if (modalElement) {
                    const modal = bootstrap.Modal.getOrCreateInstance(modalElement);
                    modal.show();
                }
            });
        }

        // Handle JSON Import Submit
        const btnImportarJson = document.getElementById('btnImportarJson');
        if (btnImportarJson) {
            btnImportarJson.addEventListener('click', () => this.handleJsonImport());
        }

        // Handle My Data JSON Import Submit
        const btnImportarMeusDadosJson = document.getElementById('btnImportarMeusDados');
        if (btnImportarMeusDadosJson) {
            btnImportarMeusDadosJson.addEventListener('click', () => this.handleMeusDadosImport());
        }

        // Attach Real-time validation for textareas
        const textareas = document.querySelectorAll('#jsonDados, #jsonMeusDados');
        textareas.forEach(ta => {
            ['input', 'keyup', 'change', 'paste'].forEach(evt => {
                ta.addEventListener(evt, () => {
                    if (window.LF_VALIDATE_IMPORT_INPUTS) window.LF_VALIDATE_IMPORT_INPUTS();
                });
            });
        });
    },

    async handleJsonImport() {
        const jsonData = document.getElementById('jsonDados')?.value.trim();
        if (!jsonData) {
            Swal.fire({ icon: 'warning', title: 'Dados não encontrados', text: 'Por favor, cole os dados JSON ou arquivo criptografado.' });
            return;
        }

        let dados;
        try {
            // Tentar parse direto (legado ou se não estiver criptografado)
            dados = JSON.parse(jsonData);
            this.processarImportacaoParceiro(dados);
        } catch (error) {
            // Se falhar o parse, tentar decriptar via backend
            console.log('🛡️ [IMPORT] Detectado possível conteúdo criptografado. Solicitando decriptação...');
            
            Swal.fire({title: 'Processando arquivo seguro...', allowOutsideClick: false}); Swal.showLoading();

            try {
                const response = await this.solicitarDecriptacao(jsonData);
                if (response.success && response.payload) {
                    this.processarImportacaoParceiro(response.payload);
                } else {
                    throw new Error(response.message || 'Falha na decriptação');
                }
            } catch (err) {
                console.error('❌ [IMPORT] Falha na decriptação:', err);
                Swal.fire({ 
                    icon: 'error', 
                    title: 'Erro na importação', 
                    text: 'O arquivo não é um backup válido do LiberaFácil ou está corrompido.' 
                });
            }
        }
    },

    processarImportacaoParceiro(dados) {
        this.preencherFormularioComJson(dados);
        
        // Hide modal
        const modalEl = document.getElementById('importarDadosModal');
        if (window.bootstrap) {
            const modal = bootstrap.Modal.getInstance(modalEl) || new bootstrap.Modal(modalEl);
            if (modal) modal.hide();
        }
        
        // Forçar limpeza do backdrop e restauração da navegação
        if (window.LF_PURGE_MODAL_STATE) {
            setTimeout(window.LF_PURGE_MODAL_STATE, 300);
        } else {
            setTimeout(() => {
                document.querySelectorAll('.modal-backdrop').forEach(el => el.remove());
                document.body.classList.remove('modal-open');
                document.body.style.pointerEvents = 'auto';
                document.body.style.overflow = 'auto';
            }, 400);
        }

        // Forçar validação da etapa atual para habilitar o botão avançar
        if (typeof window.checkCurrentStepValidity === 'function') {
            window.checkCurrentStepValidity();
        }

        Swal.fire({
            icon: 'success',
            title: 'Dados do parceiro importados!',
            text: 'Importação concluída com sucesso.',
            confirmButtonText: 'Continuar'
        });
    },

    async handleMeusDadosImport() {
        const jsonData = document.getElementById('jsonMeusDados')?.value.trim();
        if (!jsonData) {
            Swal.fire({ icon: 'warning', title: 'Dados não encontrados', text: 'Por favor, cole os seus dados JSON ou arquivo criptografado.' });
            return;
        }

        let dados;
        try {
            dados = JSON.parse(jsonData);
            this.processarImportacaoMeusDados(dados);
        } catch (error) {
            console.log('🛡️ [IMPORT] Detectado possível conteúdo criptografado. Solicitando decriptação...');
            Swal.fire({title: 'Processando seus dados seguros...', allowOutsideClick: false}); Swal.showLoading();

            try {
                const response = await this.solicitarDecriptacao(jsonData);
                if (response.success && response.payload) {
                    this.processarImportacaoMeusDados(response.payload);
                } else {
                    throw new Error(response.message || 'Falha na decriptação');
                }
            } catch (err) {
                console.error('❌ [IMPORT] Falha na decriptação dos seus dados:', err);
                Swal.fire({ 
                    icon: 'error', 
                    title: 'Erro na importação', 
                    text: 'O arquivo não é um backup de perfil válido do LiberaFácil.' 
                });
            }
        }
    },

    processarImportacaoMeusDados(dados) {
        // Usar o preenchedor específico de meus dados
        if (typeof window.preencherMeusDadosComJson === 'function') {
            window.preencherMeusDadosComJson(dados);
        } else {
            this.preencherFormularioComJson(dados);
        }
        
        // Hide modal
        const modalEl = document.getElementById('importarMeusDadosModal');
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
        }

        // Forçar validação da etapa atual para habilitar o botão avançar
        if (typeof window.checkCurrentStepValidity === 'function') {
            window.checkCurrentStepValidity();
        }

        Swal.fire({
            icon: 'success',
            title: 'Seus dados foram importados!',
            text: 'As Fases 1, 2 e 3 foram preenchidas corretamente.',
            confirmButtonText: 'Continuar'
        });
    },

    /**
     * ✅ UTILITÁRIO: Solicitar decriptação ao backend
     */
    async solicitarDecriptacao(content) {
        return new Promise((resolve, reject) => {
            $.ajax({
                url: '/licenciamento/perfil/importar-criptografado',
                type: 'POST',
                data: {
                    _token: document.querySelector('meta[name="csrf-token"]')?.content,
                    content: content
                },
                success: (response) => resolve(response),
                error: (xhr) => reject(xhr.responseJSON || { message: 'Erro na comunicação com o servidor' })
            });
        });
    },

    preencherFormularioComJson(dados) {
        console.log('📦 [IMPORT] Inciando processamento de JSON:', dados);

        // Verifica se é plano ou aninhado
        const isFlat = !Object.keys(dados).some(key => typeof dados[key] === 'object' && dados[key] !== null && !Array.isArray(dados[key]));

        if (isFlat) {
            // Processa como plano
            Object.keys(dados).forEach(campo => {
                const valor = dados[campo];
                if (valor !== null && valor !== undefined && valor !== '') {
                    this.preencherCampoMapeado(campo, valor);
                }
            });
        } else {
            // Processa aninhado (fases)
            Object.keys(dados).forEach(fase => {
                const dadosFase = dados[fase];
                if (typeof dadosFase === 'object' && dadosFase !== null && !Array.isArray(dadosFase)) {
                    Object.keys(dadosFase).forEach(campo => {
                        const valor = dadosFase[campo];
                        if (valor !== null && valor !== undefined && valor !== '') {
                            this.preencherCampoMapeado(campo, valor);
                        }
                    });
                }
            });
        }

        // Special cases (Step 9 Composers, Step 8 Clauses, etc.)
        this.processarCasosEspeciais(dados);
    },

    preencherCampoMapeado(campo, valor) {
        // Mapeamento de chaves do JSON (que vêm do banco/perfil) para os IDs dos inputs no formulário
        const mapaAlias = {
            'nome': 'nome_completo',
            'phone': 'telefone'
        };
        
        const idCampo = mapaAlias[campo] || campo;
        
        // Use Helpers.preencherCampo but with specific LiberaFácil logic
        const sucesso = Helpers.preencherCampo(idCampo, valor);
        if (sucesso) {
            const elemento = document.getElementById(idCampo);
            if (elemento) Helpers.aplicarEfeitoVisual(elemento);
        }
        return sucesso;
    },

    processarCasosEspeciais(dados) {
        console.log('📦 [IMPORT] Processando casos especiais...');

        // Step 9: Compositors (suporta objeto aninhado ou flat)
        const compositores = dados.fase9?.compositores || dados.fase7?.compositores || dados.compositores;
        if (compositores) {
            this.preencherCompositores(compositores);
        }

        // Step 8: Clauses (suporta objeto aninhado ou flat)
        const clausulas = dados.fase8?.clausulas || dados.clausulas;
        if (clausulas) {
            this.preencherClausulas(clausulas);
        }

        // Protection: Disable fields after import
        if (dados.fase4 || dados.fase5 || dados.fase6 || dados.tipo_liberacao) {
            setTimeout(() => this.desabilitarCamposFases4a9(), 1500);
        }
    },

    preencherCompositores(compositoresData) {
        console.log('🎵 [IMPORT] FASE 4 - DADOS EXTRAIDOS:', compositoresData);
        Swal.fire({
            title: 'Fase 4 - Compositores Extraídos', 
            html: '<pre style="text-align:left; font-size:12px">' + JSON.stringify(compositoresData, null, 2) + '</pre>'
        });
        
        let compositores = compositoresData;
        if (typeof compositoresData === 'string') {
            try { compositores = JSON.parse(compositoresData); } catch (e) {}
        }
        
        if (!compositores || !Array.isArray(compositores) || compositores.length === 0) return;

        // Limpar compositores existentes (adicionais)
        let principalNome = document.getElementById('compositor_principal_nome')?.textContent.trim();
        if (!principalNome || principalNome === 'Compositor Principal') {
            principalNome = document.getElementById('nome_artistico')?.value.trim();
        }
        
        // Filtrar apenas quem não é o principal
        const paraImportar = compositores.filter(c => 
            !c.nome || !principalNome || c.nome.toLowerCase().trim() !== principalNome.toLowerCase().trim()
        );

        console.log(`📋 [IMPORT] ${paraImportar.length} compositores adicionais identificados.`);

        paraImportar.forEach((compositor, index) => {
            setTimeout(() => {
                this.adicionarCompositorAdicional(compositor, index);
            }, (index + 1) * 2500); // 2.5s entre cada um para evitar condições de corrida
        });
    },

    adicionarCompositorAdicional(compositor, index) {
        const campoNome = document.getElementById('novo_compositor_nome');
        const campoPercentual = document.getElementById('novo_compositor_percentual');
        const btnAdd = document.getElementById('btn-add-compositor');

        if (!campoNome || !campoPercentual || !btnAdd) return;

        const nome = (compositor.nome || '').trim();
        console.log(`🛠️ [IMPORT] Processando compositor ${index + 1}: ${nome}`);

        // 1. Limpeza e Injeção Vanilla (Garantia Máxima)
        campoNome.value = '';
        
        let opFound = false;
        for (let i = 0; i < campoNome.options.length; i++) {
            if (campoNome.options[i].value === nome) {
                campoNome.selectedIndex = i;
                opFound = true;
                break;
            }
        }

        if (!opFound) {
            const opt = document.createElement('option');
            opt.value = nome;
            opt.text = nome;
            opt.selected = true;
            campoNome.appendChild(opt);
            campoNome.value = nome;
        }

        // 2. Sincronização Select2 (se houver jQuery disponível no escopo global)
        if (window.jQuery) {
            const $ = window.jQuery;
            $(campoNome).val(nome).trigger('change').trigger('change.select2');
        }

        // 3. Percentual
        campoPercentual.value = parseFloat(compositor.percentual);
        campoPercentual.dispatchEvent(new Event('input', { bubbles: true }));

        // 4. Clique Sequencial
        setTimeout(() => {
            console.log(`🛠️ [IMPORT] Clicando Adicionar para: ${nome}`);
            
            // 🚀 PONTE GLOBAL: Override para o validador legado (pagamento-B.js)
            window.LF_IMPORT_OVERRIDE_NAME = nome;
            window.LF_IMPORT_OVERRIDE_PERCENTUAL = compositor.percentual;
            
            if (btnAdd.disabled) btnAdd.disabled = false;
            $(btnAdd).trigger('click');

            // Limpeza da ponte
            setTimeout(() => { 
                window.LF_IMPORT_OVERRIDE_NAME = null; 
                window.LF_IMPORT_OVERRIDE_PERCENTUAL = null;
            }, 500);
            
            // Feedback visual
            Helpers.aplicarEfeitoVisual(campoNome);
        }, 1000);
    },

    preencherClausulas(clausulas) {
        console.log('📜 [IMPORT] Preenchendo cláusulas:', clausulas);
        // ... implementation of custom clauses ...
    },

    desabilitarCamposFases4a9() {
        console.log('🔒 [PROTECTION] Desabilitando campos importados...');
        const phases = ['#step4', '#step5', '#step6', '#step7', '#step8', '#step9'];
        phases.forEach(selector => {
            const container = document.querySelector(selector);
            if (container) {
                const inputs = container.querySelectorAll('input, select, textarea, button');
                inputs.forEach(el => {
                    el.disabled = true;
                    el.style.opacity = '0.7';
                });
                
                // Add "Imported" info banner
                this.adicionarBannerImportado(container);
            }
        });
    },

    adicionarBannerImportado(container) {
        if (container.querySelector('.dados-importados-banner')) return;
        const banner = document.createElement('div');
        banner.className = 'dados-importados-banner alert alert-info mb-3';
        banner.innerHTML = `
            <i class="fas fa-info-circle"></i>
            <strong>Dados Importados:</strong> Os campos desta fase foram preenchidos via importação e estão protegidos.
        `;
        container.insertBefore(banner, container.firstChild);
    }
};

export default DataImport;
