// Variáveis globais
let numerosSelecionados = [];
let valorPorNumero = 0;

console.log('=== ARQUIVO RIFA-SELECAO.JS CARREGADO ===');
console.log('Timestamp:', new Date().toISOString());

// Função global para seleção de números
function selecionarNumero(elemento) {
    const numero = elemento.dataset.numero;
    
    console.log('Selecionando número:', numero);
    console.log('Números atuais:', numerosSelecionados);

    if (elemento.classList.contains('numero-selecionado')) {
        // Desmarcar número
        elemento.classList.remove('numero-selecionado');
        numerosSelecionados = numerosSelecionados.filter(n => n !== numero);
        elemento.querySelector('.numero-btn-text').textContent = 'Clique para selecionar';
        
        console.log('Número desmarcado:', numero);
        console.log('Números após desmarcar:', numerosSelecionados);
        
        // Efeito visual de remoção
        elemento.style.transform = 'scale(0.95)';
        setTimeout(() => {
            elemento.style.transform = '';
        }, 150);
    } else {
        // Marcar número
        elemento.classList.add('numero-selecionado');
        numerosSelecionados.push(numero);
        elemento.querySelector('.numero-btn-text').innerHTML = '<i class="fas fa-check me-1"></i>Selecionado';
        
        console.log('Número marcado:', numero);
        console.log('Números após marcar:', numerosSelecionados);
        
        // Efeito de bola de bingo
        elemento.style.transform = 'scale(1.2) rotate(5deg)';
        setTimeout(() => {
            elemento.style.transform = '';
        }, 200);
        
        // Efeito de confetti simulado
        criarEfeitoConfetti(elemento);
    }

    atualizarInterface();
}

// Função global para criar efeito confetti
function criarEfeitoConfetti(elemento) {
    const rect = elemento.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    
    // Criar elementos de confetti mais sutis
    for (let i = 0; i < 4; i++) {
        const confetti = document.createElement('div');
        confetti.style.position = 'fixed';
        confetti.style.left = centerX + 'px';
        confetti.style.top = centerY + 'px';
        confetti.style.width = '4px';
        confetti.style.height = '4px';
        confetti.style.backgroundColor = '#28a745';
        confetti.style.borderRadius = '50%';
        confetti.style.pointerEvents = 'none';
        confetti.style.zIndex = '9999';
        confetti.style.opacity = '0.7';
        
        document.body.appendChild(confetti);
        
        // Animação do confetti mais sutil
        const angle = (i / 4) * 2 * Math.PI;
        const velocity = 30 + Math.random() * 20;
        const vx = Math.cos(angle) * velocity;
        const vy = Math.sin(angle) * velocity;
        
        confetti.animate([
            { 
                transform: 'translate(0, 0) scale(1)',
                opacity: 0.7
            },
            { 
                transform: `translate(${vx}px, ${vy}px) scale(0)`,
                opacity: 0
            }
        ], {
            duration: 800,
            easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)'
        }).onfinish = () => {
            confetti.remove();
        };
    }
}

// Função global para atualizar interface
function atualizarInterface() {
    const divNumerosSelecionados = document.getElementById('numerosSelecionados');
    const listaNumeros = document.getElementById('listaNumeros');
    const valorTotal = document.getElementById('valorTotal');
    const formularioCompra = document.getElementById('formularioCompra');

    if (numerosSelecionados.length > 0) {
        divNumerosSelecionados.style.display = 'block';
        formularioCompra.style.display = 'block';

        listaNumeros.innerHTML = numerosSelecionados.map(numero =>
            `<div class="numero-bola-selecionado"><span>${numero}</span></div>`
        ).join('');

        // Obter valor por número dinamicamente
        const valorElement = document.querySelector('[data-valor-numero]');
        const valorAtual = valorElement ? parseFloat(valorElement.dataset.valorNumero) : valorPorNumero;
        
        const total = numerosSelecionados.length * valorAtual;
        valorTotal.textContent = `R$ ${total.toFixed(2).replace('.', ',')}`;
        
        console.log('Atualizando interface:', {
            numerosSelecionados: numerosSelecionados.length,
            valorPorNumero: valorAtual,
            total: total
        });
    } else {
        divNumerosSelecionados.style.display = 'none';
        formularioCompra.style.display = 'none';
    }
}

// Função global para verificar se usuário está logado
function isUsuarioLogado() {
    return localStorage.getItem('usuarioLogado') === 'true';
}

// Função global para atualizar interface do usuário logado
function atualizarInterfaceUsuarioLogado() {
    const usuario = JSON.parse(localStorage.getItem('dadosUsuario') || '{}');
    const historicoCompras = document.getElementById('historicoCompras');
    const listaCompras = document.getElementById('listaCompras');
    
    if (usuario.compras && usuario.compras.length > 0) {
        // Mostrar card de histórico
        historicoCompras.style.display = 'block';
        
        // Gerar HTML do histórico
        let htmlCompras = '';
        usuario.compras.forEach(compra => {
            const dataFormatada = new Date(compra.data).toLocaleDateString('pt-BR');
            const numerosFormatados = compra.numeros.join(', ');
            
            htmlCompras += `
                <div class="compra-item mb-3 p-3 border rounded" style="background-color: #f8f9fa;">
                    <div class="d-flex justify-content-between align-items-start mb-2">
                        <h6 class="mb-0 text-primary">
                            <i class="fas fa-receipt me-1"></i>${compra.id}
                        </h6>
                        <span class="badge bg-success">${compra.status}</span>
                    </div>
                    <div class="row">
                        <div class="col-6">
                            <small class="text-muted">Data:</small><br>
                            <strong>${dataFormatada}</strong>
                        </div>
                        <div class="col-6">
                            <small class="text-muted">Valor:</small><br>
                            <strong>R$ ${compra.valor.toFixed(2).replace('.', ',')}</strong>
                        </div>
                    </div>
                    <div class="mt-2">
                        <small class="text-muted">Números:</small><br>
                        <div class="d-flex flex-wrap gap-1">
                            ${compra.numeros.map(numero => 
                                `<span class="badge bg-primary">${numero}</span>`
                            ).join('')}
                        </div>
                    </div>
                </div>
            `;
        });
        
        listaCompras.innerHTML = htmlCompras;
        
        console.log('Histórico de compras atualizado:', usuario.compras);
    } else {
        // Esconder card se não há compras
        historicoCompras.style.display = 'none';
    }
}

// Função global para processar compra
function processarCompra() {
    console.log('=== INÍCIO PROCESSAR COMPRA ===');
    console.log('Números selecionados:', numerosSelecionados);
    console.log('Quantidade:', numerosSelecionados.length);
    
    // Verificar se há números selecionados
    if (numerosSelecionados.length === 0) {
        Swal.fire({
            icon: 'warning',
            title: 'Atenção',
            text: 'Selecione pelo menos um número para comprar.',
            confirmButtonColor: '#007bff'
        });
        return;
    }
    
    // Preencher campos ocultos com dados do usuário logado
    const usuario = JSON.parse(localStorage.getItem('dadosUsuario') || '{}');
    
    document.getElementById('nomeInput').value = usuario.nome || '';
    document.getElementById('emailInput').value = usuario.email || '';
    document.getElementById('telefoneInput').value = usuario.telefone || '';
    document.getElementById('cpfInput').value = usuario.cpf || '';
    
    // Adicionar inputs dos números selecionados ao formulário
    adicionarNumerosAoFormulario();
    
    // Verificar se os inputs foram criados antes de submeter
    const inputsNumeros = document.querySelectorAll('input[name^="numeros["]');
    if (inputsNumeros.length === 0) {
        Swal.fire({
            icon: 'error',
            title: 'Erro',
            text: 'Não foi possível criar os inputs dos números. Tente novamente.',
            confirmButtonColor: '#dc3545'
        });
        return;
    }
    
    // Definir action do formulário dinamicamente
    const formulario = document.getElementById('formularioCompra');
    const slug = window.location.pathname.split('/')[2]; // Extrair slug da URL atual
    formulario.action = `/rifas/${slug}/comprar`;
    
    console.log('Formulário pronto para submissão');
    console.log('Action definida:', formulario.action);
    console.log('=== FIM PROCESSAR COMPRA ===');
    
    // Submeter formulário
    formulario.submit();
}

// Função global para adicionar números ao formulário
function adicionarNumerosAoFormulario() {
    const numerosArray = numerosSelecionados.map(numero => numero.toString());
    
    console.log('=== DEBUG ADICIONAR NUMEROS ===');
    console.log('Números selecionados:', numerosSelecionados);
    console.log('Array convertido:', numerosArray);
    
    // Limpar inputs de números existentes
    const inputsExistentes = document.querySelectorAll('input[name^="numeros["]');
    console.log('Inputs existentes antes:', inputsExistentes.length);
    inputsExistentes.forEach(input => input.remove());
    
    // Adicionar inputs individuais para cada número
    numerosArray.forEach((numero, index) => {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = `numeros[${index}]`;
        input.value = numero;
        document.getElementById('formularioCompra').appendChild(input);
        console.log(`Criado input: numeros[${index}] = ${numero}`);
    });
    
    // Debug: verificar se os inputs foram criados
    const inputsCriados = document.querySelectorAll('input[name^="numeros["]');
    console.log('Inputs criados:', inputsCriados.length);
    console.log('Formulário completo:', document.getElementById('formularioCompra').innerHTML);
    console.log('=== FIM DEBUG ===');
}

// Funções globais do Cookie Banner LGPD
function showCookieBanner() {
    if (!localStorage.getItem('cookiesAccepted')) {
        document.getElementById('cookieBanner').style.display = 'block';
    }
}

function acceptCookies() {
    localStorage.setItem('cookiesAccepted', 'true');
    document.getElementById('cookieBanner').style.display = 'none';
}

function rejectCookies() {
    localStorage.setItem('cookiesAccepted', 'false');
    document.getElementById('cookieBanner').style.display = 'none';
}

// Funções globais dos modais
function abrirModalLogin() {
    console.log('Tentando abrir modal de login');
    const modalElement = document.getElementById('modalLogin');
    console.log('Elemento modal encontrado:', modalElement);
    
    if (modalElement) {
        const modal = new bootstrap.Modal(modalElement);
        console.log('Modal criado:', modal);
        modal.show();
        console.log('Modal.show() chamado');
    } else {
        console.error('Elemento modalLogin não encontrado');
    }
}

function abrirModalCadastro() {
    const modalLogin = bootstrap.Modal.getInstance(document.getElementById('modalLogin'));
    if (modalLogin) modalLogin.hide();
    
    const modalCadastro = new bootstrap.Modal(document.getElementById('modalCadastro'));
    modalCadastro.show();
}

function abrirModalRecuperarSenha() {
    const modalLogin = bootstrap.Modal.getInstance(document.getElementById('modalLogin'));
    if (modalLogin) modalLogin.hide();
    
    const modalRecuperar = new bootstrap.Modal(document.getElementById('modalRecuperarSenha'));
    modalRecuperar.show();
}

// Função global para validação em tempo real
function validarCampo(campo, tipo) {
    const valor = campo.value.trim();
    const feedback = campo.parentNode.querySelector('.invalid-feedback');

    // Remover classes de erro anteriores
    campo.classList.remove('is-invalid');
    if (feedback) {
        feedback.remove();
    }

    let mensagem = '';
    let valido = true;

    switch(tipo) {
        case 'nome':
            if (!valor) {
                mensagem = 'O nome completo é obrigatório.';
                valido = false;
            } else if (valor.length < 2) {
                mensagem = 'O nome deve ter pelo menos 2 caracteres.';
                valido = false;
            }
            break;

        case 'email':
            if (!valor) {
                mensagem = 'O e-mail é obrigatório.';
                valido = false;
            } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor)) {
                mensagem = 'Digite um e-mail válido.';
                valido = false;
            }
            break;

        case 'telefone':
            if (!valor) {
                mensagem = 'O telefone é obrigatório.';
                valido = false;
            } else if (valor.replace(/\D/g, '').length < 10) {
                mensagem = 'Digite um telefone válido.';
                valido = false;
            }
            break;

        case 'cpf':
            if (!valor) {
                mensagem = 'O CPF é obrigatório.';
                valido = false;
            } else if (valor.replace(/\D/g, '').length !== 11) {
                mensagem = 'Digite um CPF válido com 11 dígitos.';
                valido = false;
            }
            break;
    }

    if (!valido && mensagem) {
        campo.classList.add('is-invalid');
        const div = document.createElement('div');
        div.className = 'invalid-feedback';
        div.innerHTML = `<i class="fas fa-exclamation-triangle me-1"></i>${mensagem}`;
        campo.parentNode.appendChild(div);
    }

    return valido;
}

// Inicialização quando o DOM estiver carregado
document.addEventListener('DOMContentLoaded', function() {
    console.log('=== DOM CONTENT LOADED ===');
    console.log('DOM carregado, inicializando JavaScript...');
    console.log('Elementos encontrados:');
    console.log('- btnComprarFinal:', document.getElementById('btnComprarFinal'));
    console.log('- formularioCompra:', document.getElementById('formularioCompra'));
    console.log('- modalLogin:', document.getElementById('modalLogin'));
    
    // Definir valor por número
    const valorElement = document.querySelector('[data-valor-numero]');
    if (valorElement) {
        valorPorNumero = parseFloat(valorElement.dataset.valorNumero);
    }
    
    // Verificar se elementos críticos existem
    const elementosCriticos = [
        'btnComprarFinal',
        'formularioCompra',
        'numeroGrid',
        'numerosSelecionados'
    ];
    
    const elementosFaltando = elementosCriticos.filter(id => !document.getElementById(id));
    if (elementosFaltando.length > 0) {
        console.error('Elementos críticos não encontrados:', elementosFaltando);
        return;
    }
    
    console.log('Todos os elementos críticos encontrados, prosseguindo...');
    
    // Resetar estado ao carregar a página
    const cardsSelecionados = document.querySelectorAll('.numero-card.numero-selecionado');
    cardsSelecionados.forEach(card => {
        card.classList.remove('numero-selecionado');
        const btnText = card.querySelector('.numero-btn-text');
        if (btnText) {
            btnText.textContent = 'Clique para selecionar';
        }
    });
    
    // Resetar interface
    const divNumerosSelecionados = document.getElementById('numerosSelecionados');
    const formularioCompra = document.getElementById('formularioCompra');
    if (divNumerosSelecionados) divNumerosSelecionados.style.display = 'none';
    if (formularioCompra) formularioCompra.style.display = 'none';

    // Fluxo de compra com autenticação
    const btnComprarFinal = document.getElementById('btnComprarFinal');
    if (btnComprarFinal) {
        console.log('Botão comprar encontrado, adicionando event listener');
        
        // Função para lidar com o clique
        function handleComprarClick(e) {
            console.log('=== EVENTO CLICK CAPTURADO ===');
            e.preventDefault();
            e.stopPropagation();
            
            console.log('Botão comprar clicado');
            console.log('Números selecionados:', numerosSelecionados);
            console.log('Usuário logado:', isUsuarioLogado());
            
            // Verificar se há números selecionados ANTES de qualquer coisa
            if (numerosSelecionados.length === 0) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Atenção',
                    text: 'Selecione pelo menos um número para comprar.',
                    confirmButtonColor: '#007bff'
                });
                return false;
            }
            
            // Verificar se usuário está logado
            if (!isUsuarioLogado()) {
                console.log('Usuário não logado, abrindo modal de login');
                abrirModalLogin();
                return false;
            }
            
            // Se logado, prosseguir com compra
            console.log('Prosseguindo com compra');
            processarCompra();
            return false;
        }
        
        // Adicionar múltiplos listeners para garantir captura
        btnComprarFinal.addEventListener('click', handleComprarClick, true); // capture phase
        btnComprarFinal.addEventListener('click', handleComprarClick, false); // bubble phase
        
        // Adicionar também um listener no formulário para prevenir submissão
        const formularioCompra = document.getElementById('formularioCompra');
        if (formularioCompra) {
            formularioCompra.addEventListener('submit', function(e) {
                console.log('=== FORMULÁRIO TENTANDO SUBMETER ===');
                e.preventDefault();
                e.stopPropagation();
                console.log('Submissão do formulário bloqueada');
                return false;
            });
        }
        
        // Fallback: adicionar onclick diretamente no elemento
        btnComprarFinal.onclick = function(e) {
            console.log('=== ONCLICK FALLBACK ===');
            return handleComprarClick(e);
        };
        
    } else {
        console.error('Botão btnComprarFinal não encontrado!');
    }

    // Máscara para telefone
    const telefoneElement = document.getElementById('telefone');
    if (telefoneElement) {
        telefoneElement.addEventListener('input', function(e) {
            let value = e.target.value.replace(/\D/g, '');
            if (value.length <= 11) {
                value = value.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
                if (value.length < 14) {
                    value = value.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
                }
            }
            e.target.value = value;
        });
    }

    // Máscara para CPF em tempo real
    const cpfElement = document.getElementById('cpf');
    if (cpfElement) {
        cpfElement.addEventListener('input', function(e) {
            let value = e.target.value.replace(/\D/g, '');

            // Aplicar máscara conforme o usuário digita
            if (value.length <= 3) {
                e.target.value = value;
            } else if (value.length <= 6) {
                e.target.value = value.replace(/(\d{3})(\d+)/, '$1.$2');
            } else if (value.length <= 9) {
                e.target.value = value.replace(/(\d{3})(\d{3})(\d+)/, '$1.$2.$3');
            } else {
                e.target.value = value.replace(/(\d{3})(\d{3})(\d{3})(\d+)/, '$1.$2.$3-$4');
            }
        });
    }

    // Adicionar validação em tempo real aos campos
    const nomeElement = document.getElementById('nome');
    if (nomeElement) {
        nomeElement.addEventListener('blur', function() {
            validarCampo(this, 'nome');
        });
    }

    const emailElement = document.getElementById('email');
    if (emailElement) {
        emailElement.addEventListener('blur', function() {
            validarCampo(this, 'email');
        });
    }

    const telefoneElementBlur = document.getElementById('telefone');
    if (telefoneElementBlur) {
        telefoneElementBlur.addEventListener('blur', function() {
            validarCampo(this, 'telefone');
        });
    }

    const cpfElementBlur = document.getElementById('cpf');
    if (cpfElementBlur) {
        cpfElementBlur.addEventListener('blur', function() {
            validarCampo(this, 'cpf');
        });
    }

    // Formulário de Login
    const formLogin = document.getElementById('formLogin');
    if (formLogin) {
        formLogin.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const email = document.getElementById('loginEmail').value;
            const senha = document.getElementById('loginSenha').value;
            const btnEntrar = document.querySelector('#formLogin button[type="submit"]');
            
            // Validação básica
            if (!email || !senha) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Atenção',
                    text: 'Preencha todos os campos',
                    confirmButtonColor: '#007bff'
                });
                return;
            }
            
            // Adicionar loading ao botão
            const textoOriginal = btnEntrar.innerHTML;
            btnEntrar.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Entrando...';
            btnEntrar.disabled = true;
            
            // Simular login (substituir por chamada real à API)
            setTimeout(() => {
                // Dados simulados do usuário
                const dadosUsuario = {
                    nome: 'Usuário Teste',
                    email: email,
                    telefone: '(11) 99999-9999',
                    cpf: '123.456.789-00',
                    compras: [
                        {
                            id: 'COMP001',
                            data: '2024-01-15',
                            numeros: ['123', '456', '789'],
                            valor: 15.00,
                            status: 'Pago'
                        },
                        {
                            id: 'COMP002',
                            data: '2024-01-20',
                            numeros: ['321', '654'],
                            valor: 10.00,
                            status: 'Pago'
                        }
                    ]
                };
                
                localStorage.setItem('usuarioLogado', 'true');
                localStorage.setItem('dadosUsuario', JSON.stringify(dadosUsuario));
                
                // Fechar modal
                const modal = bootstrap.Modal.getInstance(document.getElementById('modalLogin'));
                modal.hide();
                
                // Restaurar botão
                btnEntrar.innerHTML = textoOriginal;
                btnEntrar.disabled = false;
                
                // Mostrar sucesso com SweetAlert
                Swal.fire({
                    icon: 'success',
                    title: 'Login realizado com sucesso!',
                    text: 'Bem-vindo de volta!',
                    confirmButtonColor: '#28a745',
                    timer: 2000,
                    showConfirmButton: true
                }).then(() => {
                    // Atualizar interface do usuário logado
                    atualizarInterfaceUsuarioLogado();
                    
                    // Prosseguir com compra
                    processarCompra();
                });
                
            }, 1500); // Simular delay de login
        });
    }

    // Formulário de Cadastro
    const formCadastro = document.getElementById('formCadastro');
    if (formCadastro) {
        formCadastro.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const nome = document.getElementById('cadastroNome').value;
            const email = document.getElementById('cadastroEmail').value;
            const telefone = document.getElementById('cadastroTelefone').value;
            const cpf = document.getElementById('cadastroCpf').value;
            const senha = document.getElementById('cadastroSenha').value;
            const senhaConfirm = document.getElementById('cadastroSenhaConfirm').value;
            const aceiteRegulamento = document.getElementById('aceiteRegulamento').checked;
            const btnCadastrar = document.querySelector('#formCadastro button[type="submit"]');
            
            // Validações
            if (!nome || !email || !telefone || !cpf || !senha || !senhaConfirm) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Atenção',
                    text: 'Preencha todos os campos obrigatórios',
                    confirmButtonColor: '#007bff'
                });
                return;
            }
            
            if (senha !== senhaConfirm) {
                Swal.fire({
                    icon: 'error',
                    title: 'Erro',
                    text: 'As senhas não coincidem',
                    confirmButtonColor: '#dc3545'
                });
                return;
            }
            
            if (!aceiteRegulamento) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Atenção',
                    text: 'Você deve aceitar o regulamento',
                    confirmButtonColor: '#007bff'
                });
                return;
            }
            
            // Adicionar loading ao botão
            const textoOriginal = btnCadastrar.innerHTML;
            btnCadastrar.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Cadastrando...';
            btnCadastrar.disabled = true;
            
            // Simular cadastro
            setTimeout(() => {
                // Dados do usuário
                const dadosUsuario = {
                    nome: nome,
                    email: email,
                    telefone: telefone,
                    cpf: cpf,
                    compras: []
                };
                
                localStorage.setItem('usuarioLogado', 'true');
                localStorage.setItem('dadosUsuario', JSON.stringify(dadosUsuario));
                
                // Fechar modal
                const modal = bootstrap.Modal.getInstance(document.getElementById('modalCadastro'));
                modal.hide();
                
                // Restaurar botão
                btnCadastrar.innerHTML = textoOriginal;
                btnCadastrar.disabled = false;
                
                // Mostrar sucesso com SweetAlert
                Swal.fire({
                    icon: 'success',
                    title: 'Cadastro realizado com sucesso!',
                    text: 'Bem-vindo ao sistema!',
                    confirmButtonColor: '#28a745',
                    timer: 2000,
                    showConfirmButton: true
                }).then(() => {
                    // Atualizar interface do usuário logado
                    atualizarInterfaceUsuarioLogado();
                    
                    // Prosseguir com compra
                    processarCompra();
                });
                
            }, 1500);
        });
    }

    // Formulário de Recuperar Senha
    const formRecuperarSenha = document.getElementById('formRecuperarSenha');
    if (formRecuperarSenha) {
        formRecuperarSenha.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const email = document.getElementById('recuperarEmail').value;
            const btnRecuperar = document.querySelector('#formRecuperarSenha button[type="submit"]');
            
            if (!email) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Atenção',
                    text: 'Digite seu e-mail',
                    confirmButtonColor: '#007bff'
                });
                return;
            }
            
            // Adicionar loading ao botão
            const textoOriginal = btnRecuperar.innerHTML;
            btnRecuperar.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Enviando...';
            btnRecuperar.disabled = true;
            
            // Simular envio de email
            setTimeout(() => {
                // Restaurar botão
                btnRecuperar.innerHTML = textoOriginal;
                btnRecuperar.disabled = false;
                
                // Fechar modal
                const modal = bootstrap.Modal.getInstance(document.getElementById('modalRecuperarSenha'));
                modal.hide();
                
                // Mostrar sucesso com SweetAlert
                Swal.fire({
                    icon: 'success',
                    title: 'E-mail enviado!',
                    text: `Link de recuperação enviado para: ${email}`,
                    confirmButtonColor: '#28a745'
                });
                
            }, 1000);
        });
    }

    // Máscaras para os campos dos modais
    const cadastroTelefoneElement = document.getElementById('cadastroTelefone');
    if (cadastroTelefoneElement) {
        cadastroTelefoneElement.addEventListener('input', function(e) {
            let value = e.target.value.replace(/\D/g, '');
            if (value.length <= 11) {
                value = value.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
                if (value.length < 14) {
                    value = value.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
                }
            }
            e.target.value = value;
        });
    }

    const cadastroCpfElement = document.getElementById('cadastroCpf');
    if (cadastroCpfElement) {
        cadastroCpfElement.addEventListener('input', function(e) {
            let value = e.target.value.replace(/\D/g, '');
            if (value.length <= 3) {
                e.target.value = value;
            } else if (value.length <= 6) {
                e.target.value = value.replace(/(\d{3})(\d+)/, '$1.$2');
            } else if (value.length <= 9) {
                e.target.value = value.replace(/(\d{3})(\d{3})(\d+)/, '$1.$2.$3');
            } else {
                e.target.value = value.replace(/(\d{3})(\d{3})(\d{3})(\d+)/, '$1.$2.$3-$4');
            }
        });
    }

    // Remover validação HTML nativa de todos os campos
    document.querySelectorAll('input').forEach(input => {
        input.setAttribute('novalidate', 'true');
        input.removeAttribute('required');
    });

    // Mostrar banner quando a página carregar
    showCookieBanner();
    
    // Verificar se usuário já está logado e mostrar histórico
    if (isUsuarioLogado()) {
        atualizarInterfaceUsuarioLogado();
    }
    
    // Listener global para prevenir submissão acidental de formulários
    document.addEventListener('submit', function(e) {
        console.log('=== SUBMISSÃO DE FORMULÁRIO DETECTADA ===');
        console.log('Formulário:', e.target);
        console.log('Action:', e.target.action);
        
        // Se for o formulário de compra, bloquear
        if (e.target.id === 'formularioCompra') {
            console.log('Bloqueando submissão do formulário de compra');
            e.preventDefault();
            e.stopPropagation();
            return false;
        }
    }, true);
});
