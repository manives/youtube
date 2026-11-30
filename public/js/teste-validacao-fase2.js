// Script de teste para validação da fase 2
// Para verificar se o checkbox "Desativar obrigatoriedade" funciona

$(document).ready(function() {
    if (window.debug) {
        debug.log('🧪 TESTE: Script de validação fase 2 carregado');
    }
    
    // Aguardar um pouco para garantir que tudo carregou
    setTimeout(() => {
        testarValidacaoFase2();
    }, 2000);
});

function testarValidacaoFase2() {
    if (window.debug) {
        debug.log('🧪 TESTE: Iniciando teste da fase 2...');
    }
    
    // Verificar se o checkbox existe
    const checkbox = document.getElementById('desativar_obrigatoriedade_endereco');
    if (window.debug) {
        debug.log('🧪 TESTE: Checkbox encontrado:', checkbox ? 'SIM' : 'NÃO');
    }
    
    if (checkbox) {
        if (window.debug) {
            debug.log('🧪 TESTE: Estado do checkbox:', checkbox.checked ? 'MARCADO' : 'DESMARCADO');
        }
        
        // Adicionar evento de teste
        checkbox.addEventListener('change', function() {
            if (window.debug) {
                debug.log('🧪 TESTE: Checkbox alterado para:', this.checked ? 'MARCADO' : 'DESMARCADO');
            }
            
            if (this.checked) {
                // Limpar validações imediatamente
                const camposEndereco = ['cep', 'bairro', 'cidade', 'logradouro', 'estado'];
                camposEndereco.forEach(campo => {
                    const element = document.getElementById(campo);
                    if (element) {
                        element.classList.remove('is-invalid');
                        if (window.debug) {
                            debug.log(`🧪 TESTE: Removida validação do campo ${campo}`);
                        }
                    }
                });
                
                // Remover todas as classes de erro
                document.querySelectorAll('.is-invalid').forEach(elem => {
                    elem.classList.remove('is-invalid');
                });
                
                if (window.debug) {
                    debug.log('🧪 TESTE: Todas as validações foram limpas');
                }
            }
        });
        
        // Se o checkbox já está marcado, limpar validações agora
        if (checkbox.checked) {
            if (window.debug) {
                debug.log('🧪 TESTE: Checkbox já está marcado, limpando validações...');
            }
            const camposEndereco = ['cep', 'bairro', 'cidade', 'logradouro', 'estado'];
            camposEndereco.forEach(campo => {
                const element = document.getElementById(campo);
                if (element) {
                    element.classList.remove('is-invalid');
                    if (window.debug) {
                        debug.log(`🧪 TESTE: Campo ${campo} limpo`);
                    }
                }
            });
            
            // Remover todas as classes de erro
            document.querySelectorAll('.is-invalid').forEach(elem => {
                elem.classList.remove('is-invalid');
            });
        }
    }
    
    // Verificar se a função validateStep existe
    if (window.debug) {
        debug.log('🧪 TESTE: Função validateStep existe:', typeof window.validateStep === 'function' ? 'SIM' : 'NÃO');
    }
    
    // Testar validação diretamente
    if (typeof window.validateStep === 'function') {
        if (window.debug) {
            debug.log('🧪 TESTE: Testando validateStep(2)...');
        }
        try {
            const resultado = window.validateStep(2);
            if (window.debug) {
                debug.log('🧪 TESTE: Resultado da validação:', resultado ? 'PASSOU' : 'FALHOU');
            }
        } catch (error) {
            if (window.debug) {
                debug.log('🧪 TESTE: Erro na validação:', error.message);
            }
        }
    }
}

// Função para forçar limpeza de validações (pode ser chamada no console)
window.forcarLimpezaValidacoes = function() {
    if (window.debug) {
        debug.log('🧪 TESTE: Forçando limpeza de todas as validações...');
    }
    
    // Remover todas as classes is-invalid
    document.querySelectorAll('.is-invalid').forEach(elem => {
        elem.classList.remove('is-invalid');
        if (window.debug) {
            debug.log('🧪 TESTE: Removida classe is-invalid de:', elem.id || elem.tagName);
        }
    });
    
    // Ocultar todas as mensagens de erro
    document.querySelectorAll('.invalid-feedback').forEach(elem => {
        elem.style.display = 'none';
    });
    
    if (window.debug) {
        debug.log('✅ TESTE: Limpeza forçada concluída');
    }
};

debug.log('✅ TESTE: Script de teste da fase 2 inicializado'); 