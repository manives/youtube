// Fix para modal backdrop que fica preso na tela
// Especialmente para o modal de assinatura digital

$(document).ready(function() {
    if (window.debug) {
        debug.log('Modal backdrop fix carregado');
    }
    
    // Sobrescrever função de validação de assinatura
    setTimeout(() => {
        interceptarValidacaoAssinatura();
    }, 2000);
    
    // Monitorar fechamento de modais
    monitorarFechamentoModais();
});

function interceptarValidacaoAssinatura() {
    // Interceptar o formulário de validação de assinatura
    const formAssinatura = document.getElementById('form-codigo-assinatura');
    if (formAssinatura) {
        // Remover eventos existentes e adicionar o nosso
        const novoForm = formAssinatura.cloneNode(true);
        formAssinatura.parentNode.replaceChild(novoForm, formAssinatura);
        
        novoForm.addEventListener('submit', function(e) {
            e.preventDefault();
            validarAssinaturaComBackdropFix();
        });
        
        if (window.debug) {
            debug.log('✅ Interceptação do formulário de assinatura configurada');
        }
    }
}

function validarAssinaturaComBackdropFix() {
    const codigo = document.getElementById('codigo_assinatura_input').value.trim();
    const orderId = document.getElementById('order_id_assinatura').value;
    const btnValidar = document.getElementById('btn-validar-assinatura');
    
    if (!codigo || codigo.length !== 6) {
        mostrarErroAssinatura('Por favor, insira um código de 6 dígitos.');
        return;
    }
    
    // Feedback visual
    btnValidar.disabled = true;
    btnValidar.querySelector('.spinner-border').style.display = 'inline-block';
    btnValidar.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Validando...';
    
    // Enviar requisição
    fetch('/validate-signature', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
        },
        body: JSON.stringify({
            validation_code: codigo,
            order_id: orderId
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            // Sucesso - mostrar SweetAlert e fechar modal corretamente
            Swal.fire({
                icon: 'success',
                title: '✅ Assinatura Digital Validada!',
                text: 'Seu contrato agora possui assinatura digital com validade jurídica.',
                confirmButtonText: 'Continuar para Contrato',
                allowOutsideClick: false
            }).then(() => {
                // CORREÇÃO: Fechar modal e remover backdrop corretamente
                fecharModalAssinaturaDigitalCompleto();
                
                // Salvar estado
                sessionStorage.setItem('assinaturaDigitalValidada', 'true');
                
                // Navegar para fase 10
                navegarParaFase10();
            });
        } else {
            mostrarErroAssinatura(data.message || 'Código inválido. Tente novamente.');
        }
    })
    .catch(error => {
        if (window.debug) {
            debug.error('Erro na validação:', error);
        }
        mostrarErroAssinatura('Erro ao validar código. Tente novamente.');
    })
    .finally(() => {
        // Restaurar botão
        btnValidar.disabled = false;
        btnValidar.querySelector('.spinner-border').style.display = 'none';
        btnValidar.innerHTML = '<i class="fas fa-key me-2"></i>Validar Assinatura Digital';
    });
}

function fecharModalAssinaturaDigitalCompleto() {
    if (window.debug) {
        debug.log('🔧 Iniciando fechamento completo do modal de assinatura digital');
    }
    
    const modalAssinatura = document.getElementById('modalAssinaturaDigital');
    
    // Método 1: Usar Bootstrap Modal
    try {
        const modalInstance = bootstrap.Modal.getInstance(modalAssinatura);
        if (modalInstance) {
            modalInstance.hide();
            if (window.debug) {
                debug.log('✅ Modal fechado via Bootstrap');
            }
        }
    } catch (error) {
        if (window.debug) {
            debug.log('⚠️ Erro ao fechar via Bootstrap:', error);
        }
    }
    
    // Método 2: Usar jQuery como fallback
    try {
        $(modalAssinatura).modal('hide');
        if (window.debug) {
            debug.log('✅ Modal fechado via jQuery');
        }
    } catch (error) {
        if (window.debug) {
            debug.log('⚠️ Erro ao fechar via jQuery:', error);
        }
    }
    
    // Método 3: Forçar remoção manual após delay
    setTimeout(() => {
        forcarRemocaoCompleta();
    }, 500);
}

function forcarRemocaoCompleta() {
    if (window.debug) {
        debug.log('🔧 Forçando remoção completa de modal e backdrop');
    }
    
    // Remover todos os backdrops
    document.querySelectorAll('.modal-backdrop').forEach((backdrop, index) => {
        if (window.debug) {
            debug.log(`Removendo backdrop ${index + 1}`);
        }
        backdrop.remove();
    });
    
    // Remover classe modal-open do body
    document.body.classList.remove('modal-open');
    
    // Restaurar estilos do body
    document.body.style.overflow = '';
    document.body.style.paddingRight = '';
    
    // Ocultar modal diretamente
    const modalAssinatura = document.getElementById('modalAssinaturaDigital');
    if (modalAssinatura) {
        modalAssinatura.style.display = 'none';
        modalAssinatura.classList.remove('show');
        modalAssinatura.setAttribute('aria-hidden', 'true');
        modalAssinatura.removeAttribute('aria-modal');
    }
    
    // Verificar se ainda há overlays
    const overlaysRestantes = document.querySelectorAll('.modal-backdrop, #pageOverlay, .overlay');
    if (overlaysRestantes.length > 0) {
        if (window.debug) {
            debug.log(`⚠️ Ainda restam ${overlaysRestantes.length} overlays, removendo...`);
        }
        overlaysRestantes.forEach(overlay => overlay.remove());
    }
    
    if (window.debug) {
        debug.log('✅ Remoção completa finalizada');
    }
}

function monitorarFechamentoModais() {
    // Monitorar eventos de fechamento de modal
    $(document).on('hidden.bs.modal', function(e) {
        if (window.debug) {
            debug.log('Modal fechado detectado:', e.target.id);
        }
        
        // Delay pequeno para garantir que o Bootstrap terminou
        setTimeout(() => {
            const backdropsRestantes = document.querySelectorAll('.modal-backdrop');
            if (backdropsRestantes.length > 0) {
                if (window.debug) {
                    debug.log(`⚠️ ${backdropsRestantes.length} backdrop(s) ficaram presos, removendo...`);
                }
                backdropsRestantes.forEach(backdrop => backdrop.remove());
                
                // Limpar classes do body
                document.body.classList.remove('modal-open');
                document.body.style.overflow = '';
                document.body.style.paddingRight = '';
            }
        }, 200);
    });
    
    // Monitorar clicks em botões de fechar
    $(document).on('click', '[data-bs-dismiss="modal"], .btn-close', function() {
        setTimeout(() => {
            limparBackdropsOrfaos();
        }, 300);
    });
}

function limparBackdropsOrfaos() {
    const modalsAbertos = document.querySelectorAll('.modal.show');
    const backdrops = document.querySelectorAll('.modal-backdrop');
    
    // Se não há modais abertos mas há backdrops, remover
    if (modalsAbertos.length === 0 && backdrops.length > 0) {
        if (window.debug) {
            debug.log('🧹 Limpando backdrops órfãos');
        }
        backdrops.forEach(backdrop => backdrop.remove());
        document.body.classList.remove('modal-open');
        document.body.style.overflow = '';
        document.body.style.paddingRight = '';
    }
}

function mostrarErroAssinatura(mensagem) {
    const codigoInput = document.getElementById('codigo_assinatura_input');
    const feedback = document.getElementById('codigo-assinatura-feedback');

    codigoInput.classList.add('is-invalid');
    feedback.textContent = mensagem;
    feedback.style.display = 'block';

    // Focus no campo
    codigoInput.focus();
    codigoInput.select();
}

// Função de limpeza global que pode ser chamada de qualquer lugar
window.limparTodosBackdrops = function() {
    if (window.debug) {
        debug.log('🧹 Limpeza global de backdrops acionada');
    }
    
    // Remover todos os backdrops
    document.querySelectorAll('.modal-backdrop, #pageOverlay, .overlay').forEach(element => {
        element.remove();
    });
    
    // Limpar classes do body
    document.body.classList.remove('modal-open');
    document.body.style.overflow = '';
    document.body.style.paddingRight = '';
    
    // Fechar todos os modais
    document.querySelectorAll('.modal.show').forEach(modal => {
        modal.style.display = 'none';
        modal.classList.remove('show');
        modal.setAttribute('aria-hidden', 'true');
        modal.removeAttribute('aria-modal');
    });
    
    if (window.debug) {
        debug.log('✅ Limpeza global concluída');
    }
};

// Atalho de teclado para limpeza de emergência (Ctrl+Shift+Esc)
document.addEventListener('keydown', function(e) {
    if (e.ctrlKey && e.shiftKey && e.key === 'Escape') {
        if (window.debug) {
            debug.log('🆘 Atalho de emergência acionado');
        }
        window.limparTodosBackdrops();
    }
});

debug.log('✅ Modal backdrop fix inicializado'); 