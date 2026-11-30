// ─── IDENTITY UTILS ──────────────────────────────────────────────
window.capitalizeProperName = function(val, isStrict = true) {
    if (!val) return "";
    let cleanVal = val;
    if (isStrict) {
        cleanVal = cleanVal.replace(/[^a-zA-ZÀ-ÿ\s.]/g, '').replace(/\.+/g, '.').replace(/ +/g, ' ');
    }
    const prepos = ["da", "de", "do", "dos", "das", "e"];
    let words = (isStrict ? cleanVal.toLowerCase() : cleanVal).split(' ');
    words = words.map(word => {
        if (isStrict) {
            let hasDot = word.includes('.');
            let w = word.replace(/\./g, '');
            if (!w) return word === '.' ? '' : ''; 
            if (hasDot && w.length <= 2) return w.charAt(0).toUpperCase() + w.slice(1) + '.';
            else return prepos.includes(w) ? w : w.charAt(0).toUpperCase() + w.slice(1);
        } else {
            if (!word) return '';
            let l = word.toLowerCase();
            return prepos.includes(l) ? l : (word.charAt(0) ? word.charAt(0).toUpperCase() + word.slice(1) : '');
        }
    });
    return words.join(' ').replace(/^\s+/, '');
};

// ─── CORE UI & DEBUG UTILS ────────────────────────────────────────
window.centralizarScrollFases = function() {
    const stepsContainer = document.querySelector('.steps');
    if (stepsContainer) {
        const activeStep = stepsContainer.querySelector('.step.active');
        if (activeStep) {
            const containerWidth = stepsContainer.offsetWidth;
            const stepWidth = activeStep.offsetWidth;
            const stepLeft = activeStep.offsetLeft;
            const scrollLeft = stepLeft - (containerWidth / 2) + (stepWidth / 2);
            stepsContainer.scrollTo({ left: scrollLeft, behavior: 'smooth' });
        }
    }
};

window.debugMobile = function() {
    if (window.innerWidth <= 768) {
        console.log('📱 [MOBILE DEBUG] Info:', {
            w: window.innerWidth, h: window.innerHeight,
            ua: navigator.userAgent, platform: navigator.platform,
            isIPhone: /iPhone|iPod/.test(navigator.userAgent)
        });
    }
};

// ─── TEST DATA AUTO-FILL ─────────────────────────────────────────
window.preencherDadosTeste = function() {
    console.log('🚀 [TESTE] Iniciando preenchimento automático...');
    // This is a helper for development, mirrored from Blade if needed
    // But we'll implement a clean version that uses the bridge if available
    const user = window.liberacaoAssets?.auth?.user || {};
    
    // Simplificado para economia de espaço no bundle, mas funcional
    const preencher = (id, val) => {
        const el = document.getElementById(id) || document.querySelector(`[name="${id}"]`);
        if (el) {
            el.value = val;
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
        }
    };

    preencher('nome_completo', user.name || 'Manoel Benedito de Carvalho Neto');
    preencher('nome_artistico', user.nome_artistico || 'Manives Brown');
    preencher('cpf', user.cpf || '068.577.575-50');
    preencher('cep', '13081-130');
    preencher('titulo_musica', 'Não Quero Papo');
    
    Swal.fire('Teste', 'Dados básicos preenchidos!', 'info');
};

// ─── INITIALIZATION ──────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    window.debugMobile();
    window.centralizarScrollFases();

    const btnTeste = document.getElementById('btn-preencher-teste');
    if (btnTeste) btnTeste.addEventListener('click', window.preencherDadosTeste);

    // MutationObserver for step changes
    const observer = new MutationObserver(muts => {
        muts.forEach(m => {
            if (m.type === 'attributes' && m.attributeName === 'class' && m.target.classList.contains('active')) {
                setTimeout(window.centralizarScrollFases, 100);
            }
        });
    });
    document.querySelectorAll('.step').forEach(s => observer.observe(s, { attributes: true }));
    
    // Auto-Initialize Proper Name Formatting for Pre-filled Database Fields
    let checkProperName = setInterval(function() {
        if (typeof window.capitalizeProperName === 'function') {
            const targetIds = ['lfProfileName', 'lfProfileArtName', 'hmRegName', 'lfRegName', 'lfTopBarName'];
            targetIds.forEach(id => {
                const el = document.getElementById(id);
                if (el) {
                    let isStrict = !id.toLowerCase().includes('artname') && id !== 'lfTopBarName';
                    if (el.value !== undefined && el.value !== '') {
                        el.value = window.capitalizeProperName(el.value, isStrict);
                    } else if (el.innerText !== undefined && el.innerText !== '') {
                        el.innerText = window.capitalizeProperName(el.innerText, isStrict);
                    }
                }
            });
            clearInterval(checkProperName);
        }
    }, 150);
    setTimeout(() => { clearInterval(checkProperName); }, 5000);

    // Guest Protection Logic
    if (!window.lfIsLoggedIn) {
        const keys = ['pagamentoRealizado', 'currentOrderId'];
        keys.forEach(k => { sessionStorage.removeItem(k); localStorage.removeItem(k); });
    }

    // Free payment (Credits) handler
    const btnGratis = document.getElementById('btn-pagar-gratis');
    if (btnGratis) {
        btnGratis.onclick = function() {
            window.processarPagamentoGratis();
        };
    }
});

// ─── FREE PAYMENT SYSTEM ──────────────────────────────────────────
window.processarPagamentoGratis = function() {
    debug.log('Iniciando processamento de pagamento grátis');
    if (window.paymentConfig?.free_enabled === false) return Swal.fire('Aviso', 'Pagamentos gratuitos indisponíveis.', 'warning');

    const cupomInfo = JSON.parse(sessionStorage.getItem('cupomInfo') || '{}');
    const cpf = (document.getElementById('cpf')?.value || '').replace(/\D/g, '');
    
    const dados = {
        valor_original: window.valorOriginalTaxa || 15,
        valor_final: 0,
        coupon_id: cupomInfo.id || null,
        tipo_pagamento: 'gratis',
        reference_id: 'FREE' + Math.random().toString(36).substr(2, 9).toUpperCase(),
        customer_name: document.getElementById('nome_completo')?.value,
        customer_email: document.getElementById('email')?.value,
        customer_cpf: cpf,
        has_digital_signature: document.getElementById('assinatura-digital')?.checked || false
    };

    const modalEl = document.getElementById('pagamentoModal');
    if (modalEl) {
        const modal = new bootstrap.Modal(modalEl);
        modal.show();
        const statusEl = document.getElementById('pagamento-status');
        if (statusEl) statusEl.textContent = 'Processando...';
        const progEl = document.getElementById('pagamento-progresso');
        if (progEl) progEl.style.width = '50%';
    }

    $.ajax({
        url: window.liberacaoAssets?.routes?.processFreePayment || '/payment/process/free',
        method: 'POST',
        data: dados,
        headers: { 'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').content },
        success: r => {
            window.currentOrderId = r.order_id;
            window.pagamentoRealizado = true;
            sessionStorage.setItem('pagamentoRealizado', 'true');
            if (typeof window.atualizarBotoesAposPagemento === 'function') window.atualizarBotoesAposPagemento('gratis');
            $('#pagamento-processando').hide();
            $('#pagamento-sucesso').show();
        },
        error: x => Swal.fire('Erro', x.responseJSON?.message || 'Erro no processamento.', 'error')
    });
};

// ─── FORM CLEANUP ────────────────────────────────────────────────
window.limparDadosFase = function(faseNum, limparTudo = false) {
    if (typeof Swal === 'undefined') return;

    Swal.fire({
        title: 'Limpar campos selecionados?',
        text: 'Esta operação removerá os dados das etapas 1, 2 e 3. As demais fases não serão limpas mesmo que possuam alterações. Deseja continuar?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#e53e3e',
        cancelButtonColor: '#6c757d',
        confirmButtonText: '<i class="fas fa-trash-alt me-2"></i>Sim, limpar!',
        cancelButtonText: 'Cancelar',
        reverseButtons: true,
        customClass: {
            confirmButton: 'btn btn-danger px-4 py-2 rounded-pill',
            cancelButton: 'btn btn-secondary px-4 py-2 rounded-pill me-3'
        },
        buttonsStyling: false
    }).then((result) => {
        if (result.isConfirmed) {
            const containers = limparTudo ? document.querySelectorAll('#step1, #step2, #step3') : [document.getElementById('step' + faseNum)];
            window.isClearingForm = true;
            
            // Se for limpeza total, resetar flags de importação e classes do body
            if (limparTudo) {
                window.dadosForamImportados = false;
                document.body.classList.remove('dados-importados-ativos');
                console.log('🧹 [RESET] Estado de importação global para as fases iniciais resetado.');
            }

            containers.forEach(sc => {
                if (!sc) return;
                
                // Limpar todos os campos de entrada
                sc.querySelectorAll('input, select, textarea').forEach(f => {
                    if (f.type === 'hidden' && f.name !== 'percentual_cedido') return;
                    
                    // Remover travas de edição se existirem
                    f.readOnly = false;
                    f.disabled = false;
                    f.style.backgroundColor = '';
                    f.style.cursor = '';
                    
                    if (f.tagName === 'SELECT') {
                        f.selectedIndex = 0;
                        // Trigger para Select2 se existir
                        if (window.jQuery && window.jQuery(f).data('select2')) {
                            window.jQuery(f).val(null).trigger('change');
                        }
                    }
                    else if (f.type === 'checkbox' || f.type === 'radio') {
                        f.checked = false;
                    }
                    else {
                        f.value = '';
                    }

                    // Disparar eventos para atualizar UI/Validações
                    f.dispatchEvent(new Event('input', { bubbles: true }));
                    f.dispatchEvent(new Event('change', { bubbles: true }));
                    if (window.jQuery) window.jQuery(f).trigger('change').trigger('input');
                });

                // Limpar estados visuais de validação
                sc.querySelectorAll('.is-invalid, .is-valid').forEach(el => el.classList.remove('is-invalid', 'is-valid'));
                sc.querySelectorAll('.invalid-feedback, .valid-feedback').forEach(el => el.style.display = 'none');
                
                // Remover banners de importação se existirem
                sc.querySelectorAll('.dados-importados-banner, .lf-alert-imported').forEach(el => el.remove());
            });

            // Garantir que a etapa 10 (assinaturas) e outras travadas sejam liberadas se limpas (embora agora não sejam em 'limparTudo')
            // Mantendo para segurança caso faseNum seja 10
            if (typeof window.reabilitarCamposFases4a9 === 'function' && (!limparTudo || containers.length > 3)) {
                // window.reabilitarCamposFases4a9(); // Comentado pois o foco agora são fases 1-3
            }

            // Atualizar estado do botão de limpeza após o reset
            if (typeof window.updateClearButtonState === 'function') {
                window.updateClearButtonState();
            }

            setTimeout(() => { window.isClearingForm = false; }, 300);

            Swal.fire({ 
                icon: 'success', 
                title: 'Fases 1, 2 e 3 Resetadas!', 
                text: 'Os dados iniciais foram removidos. Demais fases permanecem intactas.',
                confirmButtonColor: '#0d6efd'
            });

        }
    });
};

// ===== CONTROLE DINÂMICO DO BOTÃO LIMPAR (FASE 1) =====
window.updateClearButtonState = function() {
    const btn = document.getElementById('btn-clear-fase1');
    if (!btn) return;

    const camposObrigatorios = [
        'nome_completo',
        'nome_artistico',
        'cpf',
        'rg',
        'data_nascimento',
        'cep'
    ];

    let algumPreenchido = false;
    camposObrigatorios.forEach(id => {
        const el = document.getElementById(id);
        if (el && el.value && el.value.trim() !== '') {
            algumPreenchido = true;
        }
    });

    // Se houver algum campo preenchido, habilita o botão
    btn.disabled = !algumPreenchido;
};

$(document).ready(function() {
    // Escutar mudanças nos campos da Fase 1 para atualizar o botão Limpar
    const stage1Inputs = '#nome_completo, #nome_artistico, #cpf, #rg, #org_expeditor, #data_nascimento, #nacionalidade, #cep, #logradouro, #bairro, #cidade, #estado';
    $(document).on('input change', stage1Inputs, function() {
        window.updateClearButtonState();
    });

    // Estado inicial
    window.updateClearButtonState();
    setTimeout(window.updateClearButtonState, 1000);
});

