// Função para atualizar display do tamanho
function updateSizeDisplay(value) {
    const display = document.getElementById('size-display');
    if (display) {
        display.textContent = value + 'px';
    }
}

// Função para preview de imagem em tempo real
function previewImagem(input, tipo) {
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        
        reader.onload = function(e) {
            // Encontrar ou criar container de preview
            let previewContainer = document.getElementById(`preview-${tipo}`);
            if (!previewContainer) {
                previewContainer = document.createElement('div');
                previewContainer.id = `preview-${tipo}`;
                previewContainer.className = 'mt-2';
                
                // Inserir após o input
                input.parentNode.insertBefore(previewContainer, input.nextSibling);
            }
            
            // Criar preview da nova imagem
            previewContainer.innerHTML = `
                <div class="alert alert-info">
                    <i class="fas fa-eye me-2"></i>
                    <strong>Preview da nova imagem:</strong>
                </div>
                <img src="${e.target.result}" alt="Preview da nova imagem" class="img-thumbnail" style="max-width: 200px; max-height: 150px;">
                <div class="form-text text-success">
                    <i class="fas fa-check-circle me-1"></i>
                    Nova imagem selecionada com sucesso!
                </div>
            `;
            
            // Esconder imagem atual se existir
            const currentImage = document.querySelector(`.current-image`);
            if (currentImage) {
                currentImage.style.display = 'none';
            }
        };
        
        reader.readAsDataURL(input.files[0]);
    }
}

// Função simples para testar se o JavaScript está carregado
function testeSimples() {
    console.log('✅ JavaScript carregado com sucesso!');
    console.log('📋 Funções disponíveis:', Object.getOwnPropertyNames(window).filter(name => name.includes('testar')));
}

// Função para testar remoção via console
function testarRemocaoBackground(tipo = 'cabecalho') {
    console.log('🧪 === TESTE DE REMOÇÃO VIA CONSOLE ===');
    console.log('🎯 Tipo:', tipo);
    
    // Verificar se o formulário existe
    const form = document.getElementById('rifa-form');
    if (!form) {
        console.error('❌ Formulário não encontrado');
        return;
    }
    
    console.log('✅ Formulário encontrado:', form);
    
    // Verificar se o campo hidden existe
    const hiddenField = document.getElementById(`remover_imagem_${tipo}`);
    if (!hiddenField) {
        console.error('❌ Campo hidden não encontrado:', `remover_imagem_${tipo}`);
        return;
    }
    
    console.log('✅ Campo hidden encontrado:', hiddenField);
    console.log('🔍 Valor inicial:', hiddenField.value);
    
    // Definir valor do campo
    hiddenField.value = '1';
    console.log('✅ Campo hidden definido como:', hiddenField.value);
    
    // Verificar novamente após definir
    setTimeout(() => {
        console.log('🔍 Valor após timeout:', hiddenField.value);
        
        // Criar FormData
        const formData = new FormData(form);
        console.log('📋 FormData criado');
        
        // Verificar se o campo está no FormData
        const campoValue = formData.get(`remover_imagem_${tipo}`);
        console.log('🔍 Valor no FormData:', campoValue);
        
        // Verificar todos os campos de remoção
        console.log('📋 Todos os campos de remoção:');
        for (let [key, value] of formData.entries()) {
            if (key.includes('remover')) {
                console.log(`  ${key}: ${value}`);
            }
        }
        
        // Se o valor não for "1", forçar
        if (campoValue !== '1') {
            console.log('⚠️ Valor incorreto no FormData, forçando...');
            formData.set(`remover_imagem_${tipo}`, '1');
            console.log('✅ Valor forçado no FormData:', formData.get(`remover_imagem_${tipo}`));
        }
        
        // Enviar requisição
        console.log('📤 Enviando requisição...');
        
        fetch(form.action, {
            method: 'POST',
            body: formData,
            headers: {
                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
                'X-Requested-With': 'XMLHttpRequest'
            }
        })
        .then(response => {
            console.log('📥 Resposta recebida:', response.status);
            return response.json();
        })
        .then(data => {
            console.log('📊 Dados recebidos:', data);
            if (data.success) {
                console.log('✅ Sucesso! Imagem removida');
            } else {
                console.log('❌ Erro:', data.message);
            }
        })
        .catch(error => {
            console.error('❌ Erro na requisição:', error);
        });
    }, 100);
}

// Função para testar com rota de debug
function testarRemocaoDebug(tipo = 'cabecalho') {
    console.log('🧪 === TESTE COM ROTA DEBUG ===');
    console.log('🎯 Tipo:', tipo);
    
    const form = document.getElementById('rifa-form');
    if (!form) {
        console.error('❌ Formulário não encontrado');
        return;
    }
    
    // Definir campo hidden
    const hiddenField = document.getElementById(`remover_imagem_${tipo}`);
    if (hiddenField) {
        hiddenField.value = '1';
        console.log('✅ Campo hidden definido:', hiddenField.value);
    }
    
    // Criar FormData
    const formData = new FormData(form);
    
    // Enviar para rota de debug
    fetch('/rifas/test-debug', {
        method: 'POST',
        body: formData,
        headers: {
            'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
            'X-Requested-With': 'XMLHttpRequest'
        }
    })
    .then(response => response.json())
    .then(data => {
        console.log('📊 Dados recebidos na rota debug:', data);
        console.log('🔍 Campo específico:', data.data[`remover_imagem_${tipo}`]);
    })
    .catch(error => {
        console.error('❌ Erro:', error);
    });
}

// Função para verificar caminhos dos arquivos
function verificarCaminhos() {
    console.log('🔍 === VERIFICAÇÃO DE CAMINHOS ===');
    
    // Verificar imagens atuais na página
    const imagemPremio = document.querySelector('img[alt*="prêmio"]');
    const imagemCabecalho = document.querySelector('img[alt*="cabeçalho"]');
    
    if (imagemPremio) {
        console.log('🖼️ Imagem do prêmio encontrada:', imagemPremio.src);
    } else {
        console.log('❌ Imagem do prêmio não encontrada');
    }
    
    if (imagemCabecalho) {
        console.log('🖼️ Imagem do cabeçalho encontrada:', imagemCabecalho.src);
    } else {
        console.log('❌ Imagem do cabeçalho não encontrada');
    }
    
    // Verificar se as imagens existem fazendo uma requisição
    if (imagemCabecalho) {
        fetch(imagemCabecalho.src, { method: 'HEAD' })
            .then(response => {
                console.log('📡 Status da imagem do cabeçalho:', response.status);
                if (response.status === 404) {
                    console.log('❌ Imagem do cabeçalho não existe no servidor');
                } else {
                    console.log('✅ Imagem do cabeçalho existe no servidor');
                }
            })
            .catch(error => {
                console.error('❌ Erro ao verificar imagem do cabeçalho:', error);
            });
    }
}

// Função para mostrar caminhos absolutos via backend
function mostrarCaminhosAbsolutos() {
    console.log('🗂️ === CAMINHOS ABSOLUTOS ===');
    
    // Pegar o ID da rifa da URL
    const urlParts = window.location.pathname.split('/');
    const rifaId = urlParts[urlParts.length - 1];
    
    console.log('🆔 ID da Rifa:', rifaId);
    
    // Fazer requisição para obter os caminhos
    fetch(`/rifas/caminhos-absolutos/${rifaId}`, {
        method: 'GET',
        headers: {
            'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
            'X-Requested-With': 'XMLHttpRequest'
        }
    })
    .then(response => response.json())
    .then(data => {
        console.log('📁 Caminhos absolutos:', data);
        
        if (data.imagem_premio) {
            console.log('🖼️ Imagem do Prêmio:');
            console.log('  📂 Caminho relativo:', data.imagem_premio);
            console.log('  📂 Caminho absoluto storage:', data.caminho_absoluto_premio);
            console.log('  📂 Caminho absoluto public:', data.caminho_absoluto_premio_public);
            console.log('  ✅ Arquivo existe storage:', data.existe_storage_premio);
            console.log('  ✅ Arquivo existe public:', data.existe_public_premio);
        } else {
            console.log('❌ Nenhuma imagem do prêmio definida');
        }
        
        if (data.imagem_cabecalho) {
            console.log('🖼️ Imagem do Cabeçalho:');
            console.log('  📂 Caminho relativo:', data.imagem_cabecalho);
            console.log('  📂 Caminho absoluto storage:', data.caminho_absoluto_cabecalho);
            console.log('  📂 Caminho absoluto public:', data.caminho_absoluto_cabecalho_public);
            console.log('  ✅ Arquivo existe storage:', data.existe_storage_cabecalho);
            console.log('  ✅ Arquivo existe public:', data.existe_public_cabecalho);
        } else {
            console.log('❌ Nenhuma imagem de cabeçalho definida');
        }
    })
    .catch(error => {
        console.error('❌ Erro ao obter caminhos:', error);
    });
}

// Função auxiliar para notificações usando SweetAlert2
function showNotification(type, message, title) {
    const iconMap = {
        'success': 'success',
        'error': 'error',
        'warning': 'warning',
        'info': 'info'
    };
    
    Swal.fire({
        title: title,
        text: message,
        icon: iconMap[type] || 'info',
        timer: type === 'success' ? 3000 : 5000,
        showConfirmButton: false,
        toast: true,
        position: 'top-end'
    });
}

// Função para remover imagens
function removerImagem(tipo) {
    console.log('🎯 Função removerImagem chamada:', tipo);
    const tipoTexto = tipo === 'premio' ? 'prêmio' : 'cabeçalho';
    
    Swal.fire({
        title: 'Confirmar Remoção',
        text: `Tem certeza que deseja remover a imagem do ${tipoTexto}?`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Sim, remover!',
        cancelButtonText: 'Cancelar'
    }).then((result) => {
        console.log('🔍 Resultado da confirmação:', result);
        if (result.isConfirmed) {
            console.log('✅ Usuário confirmou a remoção');
            // Encontrar a imagem e elementos relacionados
            const imagem = document.querySelector(`img[alt*="${tipoTexto}"]`);
            const container = imagem ? imagem.closest('.mt-2') : null;
            console.log('🔍 Imagem encontrada:', imagem);
            console.log('🔍 Container encontrado:', container);
            
            if (container) {
                // Esconder a imagem e texto
                const imgElement = container.querySelector('.current-image');
                const textElement = container.querySelector('.form-text');
                
                if (imgElement) imgElement.style.display = 'none';
                if (textElement) textElement.style.display = 'none';
                
                // Transformar o botão
                const button = container.querySelector('button');
                if (button) {
                    button.innerHTML = '<i class="fas fa-check me-1"></i>Imagem Removida';
                    button.classList.remove('btn-danger');
                    button.classList.add('btn-success');
                    button.disabled = true;
                }
                
                // Usar campo hidden existente no formulário
                const hiddenField = document.getElementById(`remover_imagem_${tipo}`);
                
                if (hiddenField) {
                    hiddenField.value = '1';
                    console.log('✅ Campo hidden atualizado:', {
                        id: hiddenField.id,
                        name: hiddenField.name,
                        value: hiddenField.value
                    });
                } else {
                    console.error('❌ Campo hidden não encontrado:', `remover_imagem_${tipo}`);
                }
                
                showNotification('success', `Imagem do ${tipoTexto} marcada para remoção`, 'Sucesso!');
            }
        }
    });
}

// Configurar AJAX quando a página carregar
document.addEventListener('DOMContentLoaded', function() {
    console.log('=== DOM carregado - configurando AJAX ===');
    
    const form = document.getElementById('rifa-form');
    if (!form) {
        console.error('❌ Formulário não encontrado');
        return;
    }
    
    console.log('✅ Formulário encontrado:', form);
    console.log('✅ Action do formulário:', form.action);
    
    // Interceptar submit
    form.addEventListener('submit', function(e) {
        console.log('🚫 Submit interceptado! Prevenindo comportamento padrão...');
        e.preventDefault();
        e.stopPropagation();
        
        // Executar AJAX
        const formData = new FormData(form);
        const submitButton = document.getElementById('submit-rifa-btn');
        
        // Debug: verificar dados do FormData
        console.log('📤 Enviando dados via AJAX...');
        console.log('📋 Dados do FormData:');
        for (let [key, value] of formData.entries()) {
            console.log(`  ${key}: ${value}`);
        }
        
        // Verificar especificamente os campos de remoção
        console.log('🔍 Verificação específica de campos de remoção:');
        console.log('  remover_imagem_premio:', formData.get('remover_imagem_premio'));
        console.log('  remover_imagem_cabecalho:', formData.get('remover_imagem_cabecalho'));
        
        if (submitButton) {
            submitButton.disabled = true;
            submitButton.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Atualizando...';
        }
        
        fetch(form.action, {
            method: 'POST',
            body: formData,
            headers: {
                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
                'X-Requested-With': 'XMLHttpRequest'
            }
        })
        .then(response => {
            console.log('📥 Resposta recebida:', response.status);
            return response.json();
        })
        .then(data => {
            console.log('📊 Dados recebidos:', data);
            if (data.success) {
                showNotification('success', data.message, 'Sucesso!');
            } else {
                showNotification('error', data.message || 'Erro', 'Erro!');
            }
        })
        .catch(error => {
            console.error('❌ Erro:', error);
            showNotification('error', 'Erro ao atualizar', 'Erro!');
        })
        .finally(() => {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.innerHTML = '<i class="fas fa-save me-2"></i>Atualizar Rifa';
            }
        });
    });
    
    console.log('✅ Event listener de submit adicionado');
});

// Controle dos campos SBT
window.addEventListener('load', function() {
    console.log('Página carregada completamente');
    
    const sbtEnabled = document.getElementById('sbt_background_enabled');
    const sbtControls = document.getElementById('sbt-controls');
    const sbtControlsRow2 = document.getElementById('sbt-controls-row2');
    
    if (sbtEnabled && sbtControls && sbtControlsRow2) {
        function toggleControls() {
            if (sbtEnabled.checked) {
                sbtControls.classList.remove('d-none');
                sbtControls.classList.add('d-flex');
                sbtControlsRow2.classList.remove('d-none');
                sbtControlsRow2.classList.add('d-flex');
                console.log('Controles SBT exibidos');
            } else {
                sbtControls.classList.remove('d-flex');
                sbtControls.classList.add('d-none');
                sbtControlsRow2.classList.remove('d-flex');
                sbtControlsRow2.classList.add('d-none');
                console.log('Controles SBT ocultados');
            }
        }
        
        sbtEnabled.addEventListener('change', toggleControls);
        toggleControls();
        
        const slider = document.getElementById('sbt_background_size');
        if (slider) {
            updateSizeDisplay(slider.value);
        }
    }
});

// Função para remover itens da galeria
function removerGaleria(galeriaId) {
    Swal.fire({
        title: 'Confirmar Remoção',
        text: 'Tem certeza que deseja remover este item da galeria?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Sim, remover!',
        cancelButtonText: 'Cancelar'
    }).then((result) => {
        if (result.isConfirmed) {
            // Fazer requisição DELETE para remover a galeria
            fetch(`/admin/rifas/galerias/${galeriaId}`, {
                method: 'DELETE',
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                }
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    Swal.fire(
                        'Removido!',
                        'O item foi removido da galeria com sucesso.',
                        'success'
                    );
                    // Remover visualmente o item da página
                    const itemElement = document.querySelector(`[data-galeria-id="${galeriaId}"]`);
                    if (itemElement) {
                        itemElement.closest('.col-md-3')?.remove();
                    } else {
                        // Se não encontrar por data attribute, tentar remover via parent
                        location.reload();
                    }
                } else {
                    Swal.fire(
                        'Erro!',
                        data.message || 'Erro ao remover item da galeria.',
                        'error'
                    );
                }
            })
            .catch(error => {
                console.error('Erro ao remover galeria:', error);
                Swal.fire(
                    'Erro!',
                    'Ocorreu um erro ao remover o item. Tente novamente.',
                    'error'
                );
            });
        }
    });
}
