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
                    <i class="fas fa-check-circle me-3"></i>Baixa Manual de Pagamentos
                </h1>
                <p class="lead mb-0">Gerencie pagamentos pendentes de todas as rifas</p>
            </div>
            <div class="col-md-4 text-end">
                <div class="d-flex gap-2 justify-content-end">
                    <button class="btn btn-light" onclick="location.reload()" title="Atualizar dados do banco">
                        <i class="fas fa-sync-alt me-2"></i>Atualizar
                    </button>
                    <a href="{{ route('admin.rifas.index') }}" class="btn btn-light btn-lg">
                        <i class="fas fa-arrow-left me-2"></i>Voltar
                    </a>
                </div>
            </div>
        </div>
    </div>
</div>

<div class="container">

    @if($pagamentosPendentes->count() > 0)
        <div class="card">
            <div class="card-header bg-warning text-dark">
                <i class="fas fa-exclamation-triangle me-2"></i>
                <strong>{{ $pagamentosPendentes->total() }}</strong> pagamento(s) pendente(s) encontrado(s)
            </div>
            <div class="card-body">
                <div class="table-responsive">
                    <table class="table table-hover">
                        <thead>
                            <tr>
                                <th width="50">
                                    <input type="checkbox" id="selectAll" title="Selecionar todos">
                                </th>
                                <th>Rifa</th>
                                <th>Participante</th>
                                <th>Order ID</th>
                                <th>Valor</th>
                                <th>Números</th>
                                <th>Criado em</th>
                                <th>Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            @foreach($pagamentosPendentes as $pagamento)
                                <tr>
                                    <td>
                                        <input type="checkbox" class="payment-checkbox" value="{{ $pagamento->id }}" data-payment-id="{{ $pagamento->id }}">
                                    </td>
                                    <td>
                                        <strong>{{ $pagamento->rifa->titulo ?? 'N/A' }}</strong>
                                    </td>
                                    <td>
                                        <strong>{{ $pagamento->customer_name }}</strong><br>
                                        @php
                                            // Sempre usar o email do participante (fonte da verdade atualizada)
                                            // Fallback para customer_email apenas se não houver participante
                                            $emailExibir = $pagamento->participante && $pagamento->participante->email 
                                                ? $pagamento->participante->email 
                                                : $pagamento->customer_email;
                                        @endphp
                                        <small class="text-muted">{{ $emailExibir }}</small>
                                    </td>
                                    <td>
                                        <code class="small">{{ $pagamento->order_id }}</code>
                                    </td>
                                    <td>
                                        <strong class="text-success">R$ {{ number_format($pagamento->amount, 2, ',', '.') }}</strong>
                                    </td>
                                    <td>
                                        @php
                                            $numeros = is_array($pagamento->numeros_selecionados) 
                                                ? $pagamento->numeros_selecionados 
                                                : json_decode($pagamento->numeros_selecionados, true);
                                        @endphp
                                        @if(is_array($numeros) && count($numeros) > 0)
                                            @foreach($numeros as $numero)
                                                <span class="badge bg-primary me-1">{{ $numero }}</span>
                                            @endforeach
                                        @else
                                            <span class="text-muted">-</span>
                                        @endif
                                    </td>
                                    <td>
                                        {{ $pagamento->created_at->format('d/m/Y H:i') }}
                                    </td>
                                    <td>
                                        @php
                                            // Formatar created_at para datetime-local (YYYY-MM-DDTHH:mm)
                                            $createdAtFormatted = $pagamento->created_at->format('Y-m-d\TH:i');
                                        @endphp
                                        <button class="btn btn-sm btn-success" onclick="processarBaixaManual({{ $pagamento->id }}, '{{ $createdAtFormatted }}')" title="Dar baixa manual">
                                            <i class="fas fa-check me-1"></i>Dar Baixa
                                        </button>
                                    </td>
                                </tr>
                            @endforeach
                        </tbody>
                    </table>
                </div>

                <div class="mt-3">
                    {{ $pagamentosPendentes->links() }}
                </div>

                <!-- Ações em lote -->
                <div class="mt-4 p-3 bg-light rounded">
                    <h5><i class="fas fa-tasks me-2"></i>Ações em Lote</h5>
                    <div class="mb-2">
                        <small class="text-muted">Selecione os pagamentos acima e defina a data de pagamento para dar baixa em lote.</small>
                    </div>
                    <div class="row">
                        <div class="col-md-3">
                            <label for="dataPagamentoLote" class="form-label">Data/Hora do Pagamento</label>
                            <input type="datetime-local" class="form-control" id="dataPagamentoLote" value="{{ now()->format('Y-m-d\TH:i') }}">
                        </div>
                        <div class="col-md-3">
                            <label for="motivoBaixaManualLote" class="form-label">Motivo da Baixa Manual *</label>
                            <select class="form-select" id="motivoBaixaManualLote" required>
                                <option value="">Selecione o motivo...</option>
                                <option value="Pagamento via TED recebido, mas não identificado automaticamente pelo sistema.">Pagamento via TED identificado manualmente</option>
                                <option value="Pagamento via transferência bancária confirmado, mas não sincronizado automaticamente.">Transferência bancária não sincronizada</option>
                                <option value="Pagamento em dinheiro recebido presencialmente.">Pagamento em dinheiro</option>
                                <option value="Pagamento via PIX identificado manualmente - QR Code expirado ou não escaneado corretamente.">PIX identificado manualmente</option>
                                <option value="Problema técnico na integração com gateway de pagamento - pagamento confirmado externamente.">Falha técnica na integração</option>
                                <option value="Pagamento confirmado na plataforma do PagBank, mas webhook não foi recebido.">Webhook não recebido</option>
                                <option value="Pagamento realizado por terceiro em nome do participante.">Pagamento por terceiro</option>
                                <option value="Pagamento parcial recebido e confirmado manualmente.">Pagamento parcial confirmado</option>
                                <option value="Correção de status - pagamento já estava confirmado, mas marcado incorretamente como pendente.">Correção de status</option>
                                <option value="Outro motivo (especificar nas observações).">Outro motivo</option>
                            </select>
                        </div>
                        <div class="col-md-3">
                            <label for="observacoesLote" class="form-label">Observações (opcional)</label>
                            <input type="text" class="form-control" id="observacoesLote" placeholder="Pode complementar as informações">
                        </div>
                        <div class="col-md-3">
                            <label class="form-label">&nbsp;</label>
                            <div class="d-flex gap-2 flex-column">
                                <button class="btn btn-primary" onclick="processarBaixaEmLote()">
                                    <i class="fas fa-check-double me-1"></i>Dar Baixa em Lote
                                </button>
                                <label class="form-check-label d-flex align-items-center">
                                    <input type="checkbox" class="form-check-input me-2" id="enviarEmailLote" checked>
                                    <small>Enviar email</small>
                                </label>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    @else
        <div class="card">
            <div class="card-body text-center py-5">
                <i class="fas fa-check-circle fa-3x text-success mb-3"></i>
                <h4>Nenhum pagamento pendente!</h4>
                <p class="text-muted">Todos os pagamentos estão atualizados.</p>
            </div>
        </div>
    @endif
</div>

<!-- Modal para baixa individual -->
<div class="modal fade" id="modalBaixaIndividual" tabindex="-1">
    <div class="modal-dialog">
        <div class="modal-content">
            <div class="modal-header bg-success text-white">
                <h5 class="modal-title">
                    <i class="fas fa-check-circle me-2"></i>Dar Baixa Manual
                </h5>
                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
            </div>
            <form id="formBaixaIndividual">
                <div class="modal-body">
                    <input type="hidden" id="paymentIdBaixa" name="payment_id">
                    
                    <div class="mb-3">
                        <label for="dataPagamento" class="form-label">Data/Hora do Pagamento *</label>
                        <input type="datetime-local" class="form-control" id="dataPagamento" name="paid_at" required>
                        <small class="text-muted">Informe quando o pagamento foi efetuado (padrão: data de criação do pagamento)</small>
                    </div>

                    <div class="mb-3">
                        <label for="motivoBaixaManual" class="form-label">Motivo da Baixa Manual *</label>
                        <select class="form-select" id="motivoBaixaManual" required>
                            <option value="">Selecione o motivo...</option>
                            <option value="Pagamento via TED recebido, mas não identificado automaticamente pelo sistema.">Pagamento via TED identificado manualmente</option>
                            <option value="Pagamento via transferência bancária confirmado, mas não sincronizado automaticamente.">Transferência bancária não sincronizada</option>
                            <option value="Pagamento em dinheiro recebido presencialmente.">Pagamento em dinheiro</option>
                            <option value="Pagamento via PIX identificado manualmente - QR Code expirado ou não escaneado corretamente.">PIX identificado manualmente</option>
                            <option value="Problema técnico na integração com gateway de pagamento - pagamento confirmado externamente.">Falha técnica na integração</option>
                            <option value="Pagamento confirmado na plataforma do PagBank, mas webhook não foi recebido.">Webhook não recebido</option>
                            <option value="Pagamento realizado por terceiro em nome do participante.">Pagamento por terceiro</option>
                            <option value="Pagamento parcial recebido e confirmado manualmente.">Pagamento parcial confirmado</option>
                            <option value="Correção de status - pagamento já estava confirmado, mas marcado incorretamente como pendente.">Correção de status</option>
                            <option value="Outro motivo (especificar nas observações).">Outro motivo</option>
                        </select>
                        <small class="text-muted">Selecione o motivo principal da baixa manual</small>
                    </div>

                    <div class="mb-3">
                        <label for="observacoes" class="form-label">Observações (opcional)</label>
                        <textarea class="form-control" id="observacoes" name="observacoes" rows="3" placeholder="O motivo selecionado será preenchido automaticamente. Você pode adicionar mais detalhes aqui (ex: número do comprovante, dados bancários, etc.)"></textarea>
                        <small class="text-muted">Você pode complementar as informações após selecionar o motivo</small>
                    </div>

                    <div class="mb-3">
                        <div class="form-check">
                            <input class="form-check-input" type="checkbox" id="enviarEmail" name="enviar_email" checked>
                            <label class="form-check-label" for="enviarEmail">
                                Enviar email com comprovante para o participante
                            </label>
                        </div>
                    </div>

                    <div class="alert alert-info">
                        <i class="fas fa-info-circle me-2"></i>
                        Ao confirmar, o pagamento será marcado como <strong>PAID</strong> e os números serão automaticamente confirmados como vendidos.
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
                    <button type="submit" class="btn btn-success">
                        <i class="fas fa-check me-1"></i>Confirmar Baixa
                    </button>
                </div>
            </form>
        </div>
    </div>
</div>

<script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
<script>
// Selecionar todos
document.getElementById('selectAll')?.addEventListener('change', function() {
    const checkboxes = document.querySelectorAll('.payment-checkbox');
    checkboxes.forEach(cb => cb.checked = this.checked);
});

// Processar baixa individual
function processarBaixaManual(paymentId, createdAt) {
    document.getElementById('paymentIdBaixa').value = paymentId;
    // Preencher o campo de data com a data de criação do pagamento
    document.getElementById('dataPagamento').value = createdAt || new Date().toISOString().slice(0, 16);
    // Limpar campos ao abrir o modal
    document.getElementById('motivoBaixaManual').value = '';
    document.getElementById('observacoes').value = '';
    const modal = new bootstrap.Modal(document.getElementById('modalBaixaIndividual'));
    modal.show();
}

// Quando o motivo for selecionado, preencher o campo de observações
document.getElementById('motivoBaixaManual')?.addEventListener('change', function() {
    const observacoesField = document.getElementById('observacoes');
    const motivoSelecionado = this.value;
    
    if (motivoSelecionado && motivoSelecionado !== '') {
        // Se o campo de observações estiver vazio ou contiver apenas o texto anterior, substituir
        // Se já houver texto personalizado, adicionar o motivo no início
        if (!observacoesField.value || observacoesField.value.trim() === '') {
            observacoesField.value = motivoSelecionado;
        } else if (motivoSelecionado !== observacoesField.value) {
            // Se o texto atual não for exatamente o motivo selecionado, adicionar o motivo no início
            const textoAtual = observacoesField.value;
            if (!textoAtual.includes(motivoSelecionado.substring(0, 30))) {
                observacoesField.value = motivoSelecionado + '\n\n' + textoAtual;
            }
        }
    }
});

// Form de baixa individual
document.getElementById('formBaixaIndividual')?.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    // Validar se o motivo foi selecionado
    const motivoSelecionado = document.getElementById('motivoBaixaManual').value;
    if (!motivoSelecionado) {
        Swal.fire({
            icon: 'warning',
            title: 'Atenção',
            text: 'Por favor, selecione o motivo da baixa manual'
        });
        return;
    }
    
    const formData = new FormData(this);
    const paymentId = formData.get('payment_id');
    
    // Converter datetime-local para formato esperado
    const paidAt = formData.get('paid_at');
    formData.set('paid_at', paidAt.replace('T', ' '));
    
    // Se o campo observações estiver vazio, usar o motivo selecionado
    let observacoes = formData.get('observacoes') || motivoSelecionado;
    
    const data = {
        paid_at: formData.get('paid_at'),
        observacoes: observacoes,
        enviar_email: document.getElementById('enviarEmail').checked
    };

    try {
        const response = await fetch(`/admin/rifas/pagamentos/${paymentId}/baixa-manual`, {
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
            Swal.fire({
                icon: 'success',
                title: 'Sucesso!',
                text: result.message || 'Baixa processada com sucesso!'
            }).then(() => {
                location.reload();
            });
        } else {
            Swal.fire({
                icon: 'error',
                title: 'Erro!',
                text: result.message || 'Erro ao processar baixa'
            });
        }
    } catch (error) {
        Swal.fire({
            icon: 'error',
            title: 'Erro!',
            text: 'Erro ao processar requisição'
        });
    }
});

// Preencher observações em lote quando motivo for selecionado
document.getElementById('motivoBaixaManualLote')?.addEventListener('change', function() {
    const observacoesLoteField = document.getElementById('observacoesLote');
    const motivoSelecionado = this.value;
    
    if (motivoSelecionado && motivoSelecionado !== '') {
        if (!observacoesLoteField.value || observacoesLoteField.value.trim() === '') {
            observacoesLoteField.value = motivoSelecionado;
        } else if (!observacoesLoteField.value.includes(motivoSelecionado.substring(0, 30))) {
            observacoesLoteField.value = motivoSelecionado + ' ' + observacoesLoteField.value;
        }
    }
});

// Processar baixa em lote
async function processarBaixaEmLote() {
    const checkboxes = document.querySelectorAll('.payment-checkbox:checked');
    
    if (checkboxes.length === 0) {
        Swal.fire({
            icon: 'warning',
            title: 'Atenção',
            text: 'Selecione pelo menos um pagamento para dar baixa'
        });
        return;
    }

    const motivoSelecionado = document.getElementById('motivoBaixaManualLote').value;
    if (!motivoSelecionado) {
        Swal.fire({
            icon: 'warning',
            title: 'Atenção',
            text: 'Por favor, selecione o motivo da baixa manual'
        });
        return;
    }

    const dataPagamento = document.getElementById('dataPagamentoLote').value;
    if (!dataPagamento) {
        Swal.fire({
            icon: 'warning',
            title: 'Atenção',
            text: 'Informe a data/hora do pagamento'
        });
        return;
    }

    const resultado = await Swal.fire({
        title: 'Confirmar Baixa em Lote',
        html: `Tem certeza que deseja dar baixa em <strong>${checkboxes.length}</strong> pagamento(s)?`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Sim, confirmar',
        cancelButtonText: 'Cancelar'
    });

    if (!resultado.isConfirmed) return;

    Swal.fire({
        title: 'Processando...',
        html: 'Aguarde enquanto processamos os pagamentos',
        allowOutsideClick: false,
        didOpen: () => {
            Swal.showLoading();
        }
    });

    const paymentIds = Array.from(checkboxes).map(cb => cb.dataset.paymentId);
    const observacoesLote = document.getElementById('observacoesLote').value || motivoSelecionado;
    
    const data = {
        payment_ids: paymentIds,
        paid_at: dataPagamento.replace('T', ' '),
        observacoes: observacoesLote,
        enviar_email: document.getElementById('enviarEmailLote').checked
    };

    try {
        const response = await fetch('/admin/rifas/pagamentos/baixa-manual-lote', {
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
            Swal.fire({
                icon: 'success',
                title: 'Sucesso!',
                html: `${result.processed || paymentIds.length} pagamento(s) processado(s) com sucesso!`
            }).then(() => {
                location.reload();
            });
        } else {
            Swal.fire({
                icon: 'error',
                title: 'Erro!',
                text: result.message || 'Erro ao processar baixa em lote'
            });
        }
    } catch (error) {
        Swal.fire({
            icon: 'error',
            title: 'Erro!',
            text: 'Erro ao processar requisição'
        });
    }
}
</script>
@endsection

