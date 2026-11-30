@extends('layouts.app')

@section('content')
<style>
    /* Remover espaçamento entre navbar e conteúdo */
    main.flex-grow-1 {
        padding-top: 0 !important;
        margin-top: 0 !important;
    }
    
    /* Padrão de header para páginas de rifa */
    .admin-header {
        background: #2F6CD9;
        color: white;
        padding: 2rem 0;
        margin-bottom: 2rem;
        margin-top: -1.5rem;
        border-radius: 0;
        border-bottom: 1px solid rgba(255, 255, 255, 0.2);
    }
    
    .admin-header h1 {
        font-size: 2rem;
        font-weight: 600;
        margin-bottom: 0.5rem;
        color: white;
    }
    
    .admin-header .lead {
        font-size: 1rem;
        color: rgba(255, 255, 255, 0.95);
        margin-bottom: 0;
    }
    
    .admin-header .btn-light {
        background: white;
        color: #333;
        border: none;
        font-weight: 500;
        padding: 0.5rem 1.5rem;
    }
    
    .admin-header .btn-light:hover {
        background: #f8f9fa;
    }
</style>

<div class="admin-header">
    <div class="container">
        <div class="row align-items-center">
            <div class="col-md-8">
                <h1 class="mb-2">
                    <i class="fas fa-bookmark me-3"></i>Reservar Números - {{ $rifa->titulo }}
                </h1>
                <p class="lead mb-0">Reserve números para participantes específicos</p>
            </div>
            <div class="col-md-4 text-end">
                <a href="{{ route('admin.rifas.show', $rifa->id) }}" class="btn btn-light btn-lg">
                    <i class="fas fa-arrow-left me-2"></i>Voltar
                </a>
            </div>
        </div>
    </div>
</div>

<div class="container">

    <!-- Estatísticas -->
    <div class="row mb-4">
        <div class="col-md-3">
            <div class="card text-center">
                <div class="card-body">
                    <h5 class="text-muted">Total</h5>
                    <h3>{{ $totalNumeros }}</h3>
                </div>
            </div>
        </div>
        <div class="col-md-3">
            <div class="card text-center">
                <div class="card-body">
                    <h5 class="text-success">Disponíveis</h5>
                    <h3>{{ $numerosDisponiveis }}</h3>
                </div>
            </div>
        </div>
        <div class="col-md-3">
            <div class="card text-center">
                <div class="card-body">
                    <h5 class="text-warning">Reservados</h5>
                    <h3>{{ $numerosReservados }}</h3>
                </div>
            </div>
        </div>
        <div class="col-md-3">
            <div class="card text-center">
                <div class="card-body">
                    <h5 class="text-danger">Vendidos</h5>
                    <h3>{{ $numerosVendidos }}</h3>
                </div>
            </div>
        </div>
    </div>

    <div class="card">
        <div class="card-header bg-primary text-white">
            <i class="fas fa-search me-2"></i>Buscar Participante por Telefone
        </div>
        <div class="card-body">
            <div class="row">
                <div class="col-md-6">
                    <label for="telefoneBusca" class="form-label">Número de Telefone *</label>
                    <div class="input-group">
                        <input type="text" class="form-control" id="telefoneBusca" placeholder="(71) 98755-6096" maxlength="15">
                        <button class="btn btn-primary" onclick="buscarParticipante()">
                            <i class="fas fa-search me-1"></i>Buscar
                        </button>
                    </div>
                    <small class="text-muted">Digite o telefone com DDD</small>
                </div>
            </div>

            <!-- Informações do Participante -->
            <div id="infoParticipante" class="mt-4" style="display: none;">
                <div class="alert alert-info">
                    <h5><i class="fas fa-user me-2"></i>Participante Encontrado</h5>
                    <div id="dadosParticipante"></div>
                    <div class="mt-2" id="numerosJaReservados">
                        <strong>Números já reservados:</strong> <span id="listaNumerosReservados"></span>
                    </div>
                </div>
            </div>

            <!-- Formulário para Novo Participante -->
            <div id="formNovoParticipante" class="mt-4" style="display: none;">
                <div class="alert alert-warning">
                    <h5><i class="fas fa-user-plus me-2"></i>Novo Participante</h5>
                        <p><strong>Participante não encontrado.</strong> Preencha apenas o nome (obrigatório) para criar um cadastro básico. Email e CPF são opcionais.</p>
                    <form id="formCriarParticipante">
                        <input type="hidden" id="telefoneNovo" name="telefone"> <!-- Telefone limpo (apenas números) -->
                        <div class="row">
                            <div class="col-md-6 mb-3">
                                <label for="nomeNovo" class="form-label">Nome Completo *</label>
                                <input type="text" class="form-control" id="nomeNovo" name="nome" required placeholder="Digite o nome completo">
                            </div>
                            <div class="col-md-6 mb-3">
                                <label for="telefoneExibicao" class="form-label">Telefone</label>
                                <input type="text" class="form-control" id="telefoneExibicao" readonly style="background-color: #f8f9fa;">
                                <small class="text-muted">Telefone já preenchido pela busca</small>
                            </div>
                        </div>
                        <div class="row">
                            <div class="col-md-6 mb-3">
                                <label for="emailNovo" class="form-label">Email (opcional)</label>
                                <input type="email" class="form-control" id="emailNovo" name="email" placeholder="email@exemplo.com">
                            </div>
                            <div class="col-md-6 mb-3">
                                <label for="cpfNovo" class="form-label">CPF (opcional)</label>
                                <input type="text" class="form-control" id="cpfNovo" name="cpf" maxlength="14" placeholder="000.000.000-00">
                            </div>
                        </div>
                    </form>
                </div>
            </div>

            <!-- Seleção de Números -->
            <div id="selecaoNumeros" class="mt-4" style="display: none;">
                <div class="card">
                    <div class="card-header">
                        <h5><i class="fas fa-list me-2"></i>Selecionar Números para Reservar</h5>
                    </div>
                    <div class="card-body">
                        <div class="row mb-3">
                            <div class="col-md-4">
                                <label for="tempoReserva" class="form-label">Tempo de Reserva</label>
                                <select class="form-select" id="tempoReserva">
                                    <option value="15">15 minutos</option>
                                    <option value="30">30 minutos</option>
                                    <option value="60" selected>1 hora</option>
                                    <option value="120">2 horas</option>
                                    <option value="240">4 horas</option>
                                    <option value="480">8 horas</option>
                                    <option value="1440">1 dia (24 horas)</option>
                                    <option value="2880">2 dias (48 horas)</option>
                                </select>
                            </div>
                            <div class="col-md-8">
                                <label class="form-label">Números Selecionados</label>
                                <div id="numerosSelecionadosLista" class="p-2 border rounded">
                                    <small class="text-muted">Nenhum número selecionado</small>
                                </div>
                            </div>
                        </div>

                        <div class="mb-3">
                            <label class="form-label">Selecionar Número Disponível</label>
                            <div class="row">
                                <div class="col-md-8">
                                    <select class="form-select" id="numeroBuscaSelect" onchange="selecionarNumeroDisponivel(this.value)">
                                        <option value="">Selecione um número disponível...</option>
                                        @foreach($listaNumerosDisponiveis as $numero)
                                            <option value="{{ $numero }}">{{ $numero }}</option>
                                        @endforeach
                                    </select>
                                    <small class="text-muted">Total de {{ count($listaNumerosDisponiveis) }} número(s) disponível(is)</small>
                                </div>
                                <div class="col-md-4">
                                    <label class="form-label">Ou digite manualmente</label>
                                    <div class="input-group">
                                        <input type="text" class="form-control" id="numeroBusca" placeholder="Ex: 001, 123" maxlength="10">
                                        <button class="btn btn-outline-primary" onclick="adicionarNumero()">
                                            <i class="fas fa-plus me-1"></i>Adicionar
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="mb-3">
                            <button class="btn btn-success" onclick="reservarNumeros()" id="btnReservar" disabled>
                                <i class="fas fa-bookmark me-1"></i>Reservar Números
                            </button>
                            <button class="btn btn-secondary" onclick="limparSelecao()">
                                <i class="fas fa-times me-1"></i>Limpar Seleção
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>

<script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
<script>
let participanteAtual = null;
let rifaParticipanteId = null;
let numerosSelecionados = [];
let numerosJaReservados = [];

// Máscara de telefone
document.getElementById('telefoneBusca')?.addEventListener('input', function(e) {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length <= 11) {
        if (value.length <= 10) {
            value = value.replace(/^(\d{2})(\d{4})(\d{0,4}).*/, '($1) $2-$3');
        } else {
            value = value.replace(/^(\d{2})(\d{5})(\d{0,4}).*/, '($1) $2-$3');
        }
        e.target.value = value;
    }
});

// Buscar participante
async function buscarParticipante() {
    const telefone = document.getElementById('telefoneBusca').value.replace(/\D/g, '');
    
    if (telefone.length < 10) {
        Swal.fire({
            icon: 'warning',
            title: 'Atenção',
            text: 'Digite um telefone válido com DDD'
        });
        return;
    }

    Swal.fire({
        title: 'Buscando...',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
    });

    try {
        const response = await fetch(`/admin/rifas/{{ $rifa->id }}/buscar-participante`, {
            method: 'POST',
            headers: {
                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({ telefone })
        });

        const result = await response.json();
        Swal.close();

        if (result.success && result.participante) {
            participanteAtual = result.participante;
            rifaParticipanteId = result.rifa_participante_id;
            numerosJaReservados = result.numeros_reservados || [];

            // Exibir informações do participante
            document.getElementById('dadosParticipante').innerHTML = `
                <p><strong>Nome:</strong> ${participanteAtual.nome}</p>
                <p><strong>Email:</strong> ${participanteAtual.email || 'Não informado'}</p>
                <p><strong>Telefone:</strong> ${participanteAtual.telefone}</p>
                <p><strong>CPF:</strong> ${participanteAtual.cpf || 'Não informado'}</p>
            `;

            if (numerosJaReservados.length > 0) {
                document.getElementById('listaNumerosReservados').textContent = numerosJaReservados.join(', ');
                document.getElementById('numerosJaReservados').style.display = 'block';
            } else {
                document.getElementById('numerosJaReservados').style.display = 'none';
            }

            document.getElementById('infoParticipante').style.display = 'block';
            document.getElementById('formNovoParticipante').style.display = 'none';
            document.getElementById('selecaoNumeros').style.display = 'block';
            limparSelecao();
        } else {
            // Participante não encontrado - mostrar formulário de criação
            // Formatar telefone para exibição
            let telefoneFormatado = telefone;
            if (telefone.length === 11) {
                telefoneFormatado = `(${telefone.substring(0, 2)}) ${telefone.substring(2, 7)}-${telefone.substring(7)}`;
            } else if (telefone.length === 10) {
                telefoneFormatado = `(${telefone.substring(0, 2)}) ${telefone.substring(2, 6)}-${telefone.substring(6)}`;
            }
            
            // Preencher telefone (apenas números no hidden, formatado no campo de exibição)
            document.getElementById('telefoneNovo').value = telefone; // Apenas números
            document.getElementById('telefoneExibicao').value = telefoneFormatado; // Formatado para exibição
            
            // Limpar e mostrar formulário
            document.getElementById('nomeNovo').value = '';
            document.getElementById('emailNovo').value = '';
            document.getElementById('cpfNovo').value = '';
            document.getElementById('infoParticipante').style.display = 'none';
            document.getElementById('formNovoParticipante').style.display = 'block';
            document.getElementById('selecaoNumeros').style.display = 'block';
            limparSelecao();
            
            // Focar no campo de nome para facilitar preenchimento
            setTimeout(() => {
                document.getElementById('nomeNovo').focus();
            }, 100);
        }
    } catch (error) {
        Swal.fire({
            icon: 'error',
            title: 'Erro',
            text: 'Erro ao buscar participante'
        });
    }
}

// Selecionar número do dropdown
function selecionarNumeroDisponivel(numero) {
    if (numero && numero !== '') {
        adicionarNumeroValido(numero);
        // Limpar o select após adicionar
        document.getElementById('numeroBuscaSelect').value = '';
    }
}

// Adicionar número à seleção (função auxiliar)
function adicionarNumeroValido(numero) {
    if (!numero) return;
    
    // Verificar se já está selecionado
    if (numerosSelecionados.includes(numero)) {
        Swal.fire({
            icon: 'info',
            title: 'Número já selecionado',
            text: 'Este número já está na lista'
        });
        return;
    }

    // Verificar se já está reservado pelo participante atual
    if (rifaParticipanteId && numerosJaReservados.includes(numero)) {
        Swal.fire({
            icon: 'info',
            title: 'Número já reservado',
            text: 'Este número já está reservado para este participante'
        });
        return;
    }

    numerosSelecionados.push(numero);
    numerosSelecionados.sort();
    atualizarListaNumeros();
}

// Adicionar número à seleção
function adicionarNumero() {
    const numeroInput = document.getElementById('numeroBusca');
    const numeroRaw = numeroInput.value.trim();
    
    // Determinar padding baseado no tipo_range da rifa
    const tipoRange = '{{ $rifa->tipo_range ?? "000-999" }}';
    let totalDigitos = 3; // padrão
    if (tipoRange === '00-99') totalDigitos = 2;
    else if (tipoRange === '0000-9999') totalDigitos = 4;
    
    if (!numeroRaw || numeroRaw === '') {
        Swal.fire({
            icon: 'warning',
            title: 'Atenção',
            text: 'Digite um número válido'
        });
        return;
    }
    
    // Converter para número inteiro para validar
    const numeroInt = parseInt(numeroRaw);
    const numeroMaximo = {{ $rifa->total_numeros }} - 1;
    
    if (isNaN(numeroInt) || numeroInt < 0 || numeroInt > numeroMaximo) {
        Swal.fire({
            icon: 'warning',
            title: 'Atenção',
            text: `Número deve estar entre 0 e ${numeroMaximo}`
        });
        return;
    }
    
    const numero = numeroInt.toString().padStart(totalDigitos, '0');

    // Verificar se o número está na lista de disponíveis
    const numerosDisponiveis = @json($listaNumerosDisponiveis);
    if (!numerosDisponiveis.includes(numero)) {
        Swal.fire({
            icon: 'warning',
            title: 'Número indisponível',
            text: `O número ${numero} não está disponível para reserva. Selecione um número da lista.`
        });
        numeroInput.value = '';
        return;
    }

    // Usar função auxiliar para adicionar
    adicionarNumeroValido(numero);
    numeroInput.value = '';
    numeroInput.focus();
}

// Atualizar lista de números selecionados
function atualizarListaNumeros() {
    const lista = document.getElementById('numerosSelecionadosLista');
    const btnReservar = document.getElementById('btnReservar');

    if (numerosSelecionados.length === 0) {
        lista.innerHTML = '<small class="text-muted">Nenhum número selecionado</small>';
        btnReservar.disabled = true;
    } else {
        lista.innerHTML = numerosSelecionados.map(n => 
            `<span class="badge bg-primary me-1">${n} <button type="button" class="btn-close btn-close-white ms-1" onclick="removerNumero('${n}')" style="font-size: 0.6em;"></button></span>`
        ).join('');
        btnReservar.disabled = false;
    }
}

// Remover número da seleção
function removerNumero(numero) {
    numerosSelecionados = numerosSelecionados.filter(n => n !== numero);
    atualizarListaNumeros();
}

// Limpar seleção
function limparSelecao() {
    numerosSelecionados = [];
    atualizarListaNumeros();
    document.getElementById('numeroBusca').value = '';
}

// Reservar números
async function reservarNumeros() {
    if (numerosSelecionados.length === 0) {
        Swal.fire({
            icon: 'warning',
            title: 'Atenção',
            text: 'Selecione pelo menos um número'
        });
        return;
    }

    if (!participanteAtual && !rifaParticipanteId) {
        // Criar novo participante
        const nome = document.getElementById('nomeNovo').value;
        if (!nome) {
            Swal.fire({
                icon: 'warning',
                title: 'Atenção',
                text: 'Preencha o nome do participante'
            });
            return;
        }

        const resultado = await Swal.fire({
            title: 'Confirmar Reserva',
            html: `Deseja reservar <strong>${numerosSelecionados.length}</strong> número(s) para <strong>${nome}</strong>?`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Sim, reservar',
            cancelButtonText: 'Cancelar'
        });

        if (!resultado.isConfirmed) return;

        Swal.fire({
            title: 'Processando...',
            allowOutsideClick: false,
            didOpen: () => Swal.showLoading()
        });

        const minutosReserva = document.getElementById('tempoReserva').value;
        
        // Garantir que o telefone seja enviado apenas com números (sem formatação)
        let telefoneEnvio = document.getElementById('telefoneNovo').value;
        // Se o campo hidden estiver vazio ou com formatação, pegar do campo de busca
        if (!telefoneEnvio || telefoneEnvio.includes('(') || telefoneEnvio.includes('-')) {
            telefoneEnvio = document.getElementById('telefoneBusca').value.replace(/\D/g, '');
        }
        
        const data = {
            nome: nome.trim(),
            telefone: telefoneEnvio,
            email: document.getElementById('emailNovo').value?.trim() || null,
            cpf: document.getElementById('cpfNovo').value?.replace(/\D/g, '') || null,
            numeros: numerosSelecionados,
            minutos_reserva: parseInt(minutosReserva)
        };

        try {
            const response = await fetch(`/admin/rifas/{{ $rifa->id }}/criar-participante-reservar`, {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (result.success) {
                // Formatar mensagem de tempo de reserva
                let tempoFormatado = '';
                if (minutosReserva >= 1440) {
                    const dias = Math.floor(minutosReserva / 1440);
                    const horas = Math.floor((minutosReserva % 1440) / 60);
                    tempoFormatado = dias > 1 ? `${dias} dias` : dias === 1 ? (horas > 0 ? `1 dia e ${horas}h` : '1 dia') : '';
                } else if (minutosReserva >= 60) {
                    const horas = Math.floor(minutosReserva / 60);
                    tempoFormatado = horas > 1 ? `${horas} horas` : '1 hora';
                } else {
                    tempoFormatado = `${minutosReserva} minuto(s)`;
                }
                
                Swal.fire({
                    icon: 'success',
                    title: 'Sucesso!',
                    html: `${result.message}<br><br>Participante: ${result.participante.nome}<br>Tempo de reserva: ${tempoFormatado}<br>Reserva válida até: ${result.reserva_ate}`
                }).then(() => {
                    location.reload();
                });
            } else {
                Swal.fire({
                    icon: 'error',
                    title: 'Erro',
                    text: result.message
                });
            }
        } catch (error) {
            Swal.fire({
                icon: 'error',
                title: 'Erro',
                text: 'Erro ao processar requisição'
            });
        }
    } else {
        // Reservar para participante existente
        const resultado = await Swal.fire({
            title: 'Confirmar Reserva',
            html: `Deseja reservar <strong>${numerosSelecionados.length}</strong> número(s) para <strong>${participanteAtual.nome}</strong>?`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Sim, reservar',
            cancelButtonText: 'Cancelar'
        });

        if (!resultado.isConfirmed) return;

        Swal.fire({
            title: 'Processando...',
            allowOutsideClick: false,
            didOpen: () => Swal.showLoading()
        });

        const minutosReserva = document.getElementById('tempoReserva').value;
        const data = {
            rifa_participante_id: rifaParticipanteId,
            numeros: numerosSelecionados,
            minutos_reserva: parseInt(minutosReserva)
        };

        try {
            const response = await fetch(`/admin/rifas/{{ $rifa->id }}/reservar-numeros-participante`, {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (result.success) {
                // Formatar mensagem de tempo de reserva
                let tempoFormatado = '';
                if (minutosReserva >= 1440) {
                    const dias = Math.floor(minutosReserva / 1440);
                    const horas = Math.floor((minutosReserva % 1440) / 60);
                    tempoFormatado = dias > 1 ? `${dias} dias` : dias === 1 ? (horas > 0 ? `1 dia e ${horas}h` : '1 dia') : '';
                } else if (minutosReserva >= 60) {
                    const horas = Math.floor(minutosReserva / 60);
                    tempoFormatado = horas > 1 ? `${horas} horas` : '1 hora';
                } else {
                    tempoFormatado = `${minutosReserva} minuto(s)`;
                }
                
                Swal.fire({
                    icon: 'success',
                    title: 'Sucesso!',
                    html: `${result.message}<br><br>Tempo de reserva: ${tempoFormatado}<br>Reserva válida até: ${result.reserva_ate}`
                }).then(() => {
                    location.reload();
                });
            } else {
                Swal.fire({
                    icon: 'error',
                    title: 'Erro',
                    text: result.message
                });
            }
        } catch (error) {
            Swal.fire({
                icon: 'error',
                title: 'Erro',
                text: 'Erro ao processar requisição'
            });
        }
    }
}

// Permitir adicionar número pressionando Enter
document.getElementById('numeroBusca')?.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        e.preventDefault();
        adicionarNumero();
    }
});
</script>
@endsection

