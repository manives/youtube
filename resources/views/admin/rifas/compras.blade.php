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
    
    /* Corrigir tamanho das setas de paginação */
    .pagination {
        justify-content: center;
        margin-top: 2rem;
        margin-bottom: 2rem;
        display: flex;
        flex-wrap: wrap;
        list-style: none;
        padding: 0;
    }
    
    .pagination .page-item {
        margin: 0 0.25rem;
    }
    
    .pagination .page-link {
        padding: 0.5rem 0.75rem;
        font-size: 1rem;
        line-height: 1.5;
        color: #007bff;
        text-decoration: none;
        background-color: #fff;
        border: 1px solid #dee2e6;
        border-radius: 0.25rem;
        display: inline-block;
        min-width: auto;
        max-width: none;
        width: auto;
        height: auto;
        position: relative;
    }
    
    .pagination .page-link:hover {
        color: #0056b3;
        background-color: #e9ecef;
        border-color: #dee2e6;
    }
    
    .pagination .page-item.active .page-link {
        z-index: 1;
        color: #fff;
        background-color: #007bff;
        border-color: #007bff;
    }
    
    .pagination .page-item.disabled .page-link {
        color: #6c757d;
        pointer-events: none;
        cursor: auto;
        background-color: #fff;
        border-color: #dee2e6;
    }
    
    /* Garantir que caracteres de seta (‹ ›) não fiquem gigantes */
    .pagination .page-link {
        font-size: 1rem !important;
        font-weight: normal !important;
    }
    
    /* Remover qualquer estilização de setas grandes ou ícones */
    .pagination .page-link::before,
    .pagination .page-link::after {
        display: none !important;
    }
    
    .pagination .page-link i,
    .pagination .page-link svg {
        display: none !important;
    }
</style>
    <div class="admin-header">
        <div class="container">
            <div class="row align-items-center">
                <div class="col-md-8">
                    <h1 class="mb-2">
                        <i class="fas fa-shopping-cart me-3"></i>Compras - {{ $rifa->titulo }}
                    </h1>
                    <p class="lead mb-0">Lista de todas as compras realizadas</p>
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
        <div class="card">
            <div class="card-body">
                @if($compras->count() > 0)
                    <div class="table-responsive">
                        <table class="table table-hover">
                            <thead>
                                <tr>
                                    <th>Order ID</th>
                                    <th>Charge ID</th>
                                    <th>Participante</th>
                                    <th>Valor</th>
                                    <th>Status</th>
                                    <th>Números</th>
                                    <th>Pago em</th>
                                    <th>Ações</th>
                                </tr>
                            </thead>
                            <tbody>
                                @foreach($compras as $compra)
                                    <tr>
                                        <td><code>{{ $compra->order_id }}</code></td>
                                        <td>
                                            @if($compra->charge_id)
                                                <code class="text-success">{{ $compra->charge_id }}</code>
                                            @else
                                                <span class="text-muted">-</span>
                                            @endif
                                        </td>
                                        <td>
                                            <strong>{{ $compra->customer_name }}</strong><br>
                                            @php
                                                // Sempre usar o email do participante (fonte da verdade atualizada)
                                                $emailExibir = $compra->participante && $compra->participante->email 
                                                    ? $compra->participante->email 
                                                    : $compra->customer_email;
                                            @endphp
                                            <small class="text-muted">{{ $emailExibir }}</small>
                                        </td>
                                        <td>R$ {{ number_format($compra->amount, 2, ',', '.') }}</td>
                                        <td>
                                            @if($compra->status === 'PAID')
                                                <span class="badge bg-success">{{ $compra->status }}</span>
                                                @if($compra->manual_clearance)
                                                    <br><small class="text-info" title="Baixa manual realizada por {{ $compra->clearedBy->name ?? 'Administrador' }}">
                                                        <i class="fas fa-user-check"></i> Baixa Manual
                                                    </small>
                                                @endif
                                            @elseif($compra->status === 'CANCELLED')
                                                <span class="badge bg-secondary">{{ $compra->status }}</span>
                                            @else
                                                <span class="badge bg-warning">{{ $compra->status }}</span>
                                            @endif
                                        </td>
                                        <td>
                                            @php
                                                $numeros = is_array($compra->numeros_selecionados) 
                                                    ? $compra->numeros_selecionados 
                                                    : json_decode($compra->numeros_selecionados, true);
                                            @endphp
                                            @if(is_array($numeros) && count($numeros) > 0)
                                                @foreach($numeros as $numero)
                                                    <span class="badge bg-primary me-1">{{ $numero }}</span>
                                                @endforeach
                                            @else
                                                <span class="text-muted">-</span>
                                            @endif
                                        </td>
                                        <td>{{ $compra->paid_at ? $compra->paid_at->format('d/m/Y H:i') : ($compra->created_at->format('d/m/Y H:i')) }}</td>
                                        <td>
                                            <div class="btn-group" role="group">
                                                @if($compra->order_id)
                                                    <button class="btn btn-outline-info btn-sm" onclick="consultarApiPagamento({{ $rifa->id }}, {{ $compra->id }}, '{{ $compra->order_id }}')" title="Consultar detalhes na API">
                                                        <i class="fas fa-search me-1"></i>API
                                                    </button>
                                                @endif
                                                @if($compra->status === 'PAID')
                                                    <button class="btn btn-outline-danger btn-sm" onclick="cancelarPagamento({{ $rifa->id }}, {{ $compra->id }})">
                                                        <i class="fas fa-times me-1"></i>Cancelar
                                                    </button>
                                                @elseif($compra->order_id)
                                                    {{-- Pagamento PENDING com order_id - mostrar botão Cancelar --}}
                                                    <button class="btn btn-outline-danger btn-sm" onclick="cancelarPagamento({{ $rifa->id }}, {{ $compra->id }})">
                                                        <i class="fas fa-times me-1"></i>Cancelar
                                                    </button>
                                                @endif
                                            </div>
                                            @if(!$compra->order_id && $compra->status !== 'PAID')
                                                <span class="text-muted">-</span>
                                            @endif
                                        </td>
                                    </tr>
                                @endforeach
                            </tbody>
                        </table>
                    </div>

                    <div class="mt-3 d-flex justify-content-center">
                        {{ $compras->links('pagination::bootstrap-4') }}
                    </div>
                @else
                    <div class="text-center py-5">
                        <i class="fas fa-shopping-cart fa-3x text-muted mb-3"></i>
                        <p class="text-muted">Nenhuma compra encontrada.</p>
                    </div>
                @endif
            </div>
        </div>
    </div>

    <script>
    function consultarApiPagamento(rifaId, paymentId, orderId) {
        Swal.fire({
            title: 'Consultando API do PagBank...',
            html: 'Aguarde, buscando informações do pagamento...',
            allowOutsideClick: false,
            allowEscapeKey: false,
            didOpen: () => {
                Swal.showLoading();
            }
        });

        fetch(`/admin/rifas/${rifaId}/pagamentos/${paymentId}/consultar-api`, {
            method: 'GET',
            headers: {
                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
                'Accept': 'application/json'
            }
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                // Formatar JSON com indentação
                const jsonFormatado = JSON.stringify(data.response, null, 2);
                
                // Criar um container com scroll e formatação melhor
                const htmlContent = `
                    <div style="text-align: left; max-height: 70vh; overflow-y: auto;">
                        <div style="background: #f8f9fa; border: 1px solid #dee2e6; border-radius: 5px; padding: 15px; font-family: 'Courier New', monospace; font-size: 13px; line-height: 1.5;">
                            <pre style="margin: 0; white-space: pre-wrap; word-wrap: break-word; color: #212529;">${escapeHtml(jsonFormatado)}</pre>
                        </div>
                        <div class="mt-2 text-muted" style="font-size: 11px;">
                            <i class="fas fa-info-circle"></i> Order ID: <code>${data.order_id || 'N/A'}</code>
                        </div>
                    </div>
                `;
                
                Swal.fire({
                    title: 'Resposta Completa da API PagBank',
                    html: htmlContent,
                    width: '95%',
                    customClass: {
                        htmlContainer: 'text-start'
                    },
                    showConfirmButton: true,
                    confirmButtonText: 'Fechar',
                    confirmButtonColor: '#3085d6',
                    showCloseButton: true,
                    padding: '2em'
                });
            } else {
                Swal.fire({
                    icon: 'error',
                    title: 'Erro na consulta',
                    text: data.message || 'Não foi possível consultar a API',
                    confirmButtonText: 'Fechar'
                });
            }
        })
        .catch(error => {
            console.error('Erro:', error);
            Swal.fire({
                icon: 'error',
                title: 'Erro',
                text: 'Erro ao consultar a API do PagBank',
                confirmButtonText: 'Fechar'
            });
        });
    }

    function escapeHtml(text) {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return text.replace(/[&<>"']/g, m => map[m]);
    }

    function cancelarPagamento(rifaId, paymentId) {
        // Modal customizado com textarea e checkbox
        Swal.fire({
            title: 'Cancelar pagamento',
            html: `
                <div class="text-start">
                    <label class="form-label">Motivo/observações (visível só internamente)</label>
                    <textarea id="swal-reason" class="form-control" rows="5" placeholder="Descreva o motivo e dados para devolução..."></textarea>
                    <div class="form-check mt-3">
                        <input class="form-check-input" type="checkbox" value="1" id="swal-notify-unpaid">
                        <label class="form-check-label" for="swal-notify-unpaid">
                            Enviar e-mail informando que o pagamento não foi identificado e os números foram liberados
                        </label>
                    </div>
                </div>
            `,
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonText: 'Confirmar cancelamento',
            cancelButtonText: 'Fechar',
            preConfirm: () => {
                const reason = document.getElementById('swal-reason').value;
                if (!reason || reason.trim().length < 3) {
                    Swal.showValidationMessage('Informe o motivo (mín. 3 caracteres)');
                    return false;
                }
                return {
                    reason: reason,
                    notify_unpaid: document.getElementById('swal-notify-unpaid').checked ? 1 : 0
                };
            }
        }).then((result) => {
            if (!result.isConfirmed) return;
            
            // Mostrar loading após confirmar
            Swal.fire({
                title: 'Processando cancelamento...',
                html: 'Por favor, aguarde enquanto processamos o cancelamento...',
                allowOutsideClick: false,
                allowEscapeKey: false,
                showConfirmButton: false,
                didOpen: () => {
                    Swal.showLoading();
                }
            });
            
            fetch(`/admin/rifas/${rifaId}/pagamentos/${paymentId}/cancelar`, {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
                    'Accept': 'application/json',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(result.value)
            }).then(r => r.json()).then(data => {
                if (data.success) {
                    Swal.fire('Cancelado', 'Pagamento cancelado com sucesso.', 'success').then(() => location.reload());
                } else {
                    Swal.fire('Erro', data.message || 'Não foi possível cancelar.', 'error');
                }
            }).catch(() => Swal.fire('Erro', 'Falha na requisição.', 'error'));
        });
    }
    </script>

@endsection
