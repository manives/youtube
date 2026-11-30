window.capitalizeProperName = function(val, isStrict = true) {
    if (!val) return "";
    let cleanVal = val;
    if (isStrict) {
        // Regex Padrão Ouro conforme solicitado para Nome Artístico
        cleanVal = cleanVal.replace(/[^a-zA-ZÀ-ÿ0-9 .'\-&]/g, '').replace(/ +/g, ' ');
    }
    const prepos = ["da", "de", "do", "dos", "das", "e"];
    let words = (isStrict ? cleanVal.toLowerCase() : cleanVal).split(' ');
    words = words.map(word => {
        if (isStrict) {
            let hasDot = word.includes('.');
            let w = word.replace(/\./g, '');
            if (!w) return word === '.' ? '' : ''; 
            if (hasDot && w.length <= 2) {
                return w.charAt(0).toUpperCase() + w.slice(1) + '.';
            } else {
                return prepos.includes(w) ? w : w.charAt(0).toUpperCase() + w.slice(1);
            }
        } else {
            if (!word) return '';
            let l = word.toLowerCase();
            return prepos.includes(l) ? l : (word.charAt(0) ? word.charAt(0).toUpperCase() + word.slice(1) : '');
        }
    });
    return words.join(' ').replace(/^\s+/, '');
};

// Validação visual durante a digitação para não quebrar acentos
window.validateArtNameTyping = function(el) {
    const val = el.value;
    const regex = /^[a-zA-ZÀ-ÿ0-9 .'\-&]*$/u;
    if (!regex.test(val)) {
        // Se houver caracteres inválidos, poderíamos alertar ou limpar, 
        // mas o capitalizeProperName já fará a limpeza se isStrict=true.
    }
};

// Auto-Initialize Proper Name Formatting for Pre-filled Database Fields
document.addEventListener('DOMContentLoaded', function() {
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

    // Timeout fallback for the checker script
    setTimeout(() => { clearInterval(checkProperName); }, 5000);

    /**
     * Limpa todos os campos do formulário com confirmação SweetAlert
     * @param {number} faseNum - O número da fase (id do container deve ser step{faseNum})
     * @param {boolean} limparTudo - Se verdadeiro, limpa todas as seções [default: false]
     */
    window.limparDadosFase = function(faseNum, limparTudo = false) {
        if (typeof Swal === 'undefined') {
            console.error('SweetAlert2 não está carregado.');
            return;
        }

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
                popup: 'pb-4',
                actions: 'pb-2',
                confirmButton: 'btn btn-danger px-4 py-2 rounded-pill',
                cancelButton: 'btn btn-secondary px-4 py-2 rounded-pill me-3'
            },
            buttonsStyling: false
        }).then((result) => {
            if (result.isConfirmed) {
                const containers = limparTudo ? document.querySelectorAll('#step1, #step2, #step3') : [document.getElementById('step' + faseNum)];
                
                if (!containers.length || (limparTudo === false && !containers[0])) {
                    console.error(`❌ [LIMPEZA] Container(s) não encontrado(s).`);
                    return;
                }

                console.log(`🧹 [LIMPEZA] Limpando dados... (${limparTudo ? 'Fases 1-3' : 'Fase ' + faseNum})`);
                
                // Ativar flag de limpeza para suprimir validação em tempo real
                window.isClearingForm = true;

                containers.forEach(stepContainer => {
                    const fields = stepContainer.querySelectorAll('input, select, textarea');
                    
                    fields.forEach(field => {
                        if (field.type === 'hidden') return;
                        
                        if (field.tagName === 'SELECT') {
                            field.selectedIndex = 0;
                        } else if (field.type === 'checkbox' || field.type === 'radio') {
                            field.checked = false;
                        } else {
                            field.value = '';
                        }

                        // Trigger events for masks/previews (validation will be suppressed by the flag)
                        field.dispatchEvent(new Event('input', { bubbles: true }));
                        field.dispatchEvent(new Event('change', { bubbles: true }));
                        if (typeof $ !== 'undefined') {
                            $(field).trigger('change').trigger('input');
                        }
                    });

                    // Limpar estados visuais de validação
                    const validationElements = stepContainer.querySelectorAll('.is-invalid, .is-valid');
                    validationElements.forEach(el => el.classList.remove('is-invalid', 'is-valid'));

                    // Forçar ocultação de todas as mensagens de erro
                    const feedbacks = stepContainer.querySelectorAll('.invalid-feedback');
                    feedbacks.forEach(el => {
                        el.style.display = 'none';
                        if (typeof $ !== 'undefined') $(el).hide();
                    });
                });

                // Desativar flag após conclusão
                setTimeout(() => {
                    window.isClearingForm = false;
                    console.log('✅ [LIMPEZA] Validação reabilitada.');
                }, 100);

                Swal.fire({
                    icon: 'success',
                    title: 'Fases 1, 2 e 3 Limpas!',
                    text: 'Os dados iniciais foram removidos. Demais fases permanecem intactas.',
                    timer: 2000,
                    showConfirmButton: false,
                    toast: true,
                    backdrop: false,
                    position: 'top-end',
                    iconColor: '#e53e3e'
                });
            }
        });
    };
});
