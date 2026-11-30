@extends('layouts.app')

@section('content')
<div class="container-fluid py-4" style="max-width: 1400px;">
    <!-- Cabeçalho Premium com Degradê -->
    <div class="card border-0 shadow-lg mb-4 overflow-hidden" style="border-radius: 16px; background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 50%, #1d4ed8 100%);">
        <div class="card-body p-4 position-relative">
            <div class="position-absolute end-0 top-0 p-3 opacity-10">
                <i class="fas fa-coins fa-6x text-white"></i>
            </div>
            <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 position-relative text-white">
                <div>
                    <h1 class="h3 fw-bold mb-1">Efetivação de Saldo (Licenciamentos)</h1>
                    <p class="mb-0 text-white-50">Libere os repasses financeiros de compositores que estão temporariamente em processamento.</p>
                </div>
                <div class="d-flex gap-2">
                    <span class="badge bg-light text-primary px-3 py-2 fs-6 fw-semibold" style="border-radius: 50px;">
                        <i class="fas fa-clock me-2"></i>{{ $transactions->total() }} Pendente(s)
                    </span>
                </div>
            </div>
        </div>
    </div>

    <!-- Filtros de Busca -->
    <div class="card border-0 shadow-sm mb-4" style="border-radius: 12px;">
        <div class="card-body p-3">
            <form action="{{ route('admin.financeiro.payouts.index') }}" method="GET" class="row g-3 align-items-center">
                <div class="col-md-9">
                    <div class="input-group">
                        <span class="input-group-text bg-light border-0 text-muted" id="search-addon" style="border-top-left-radius: 8px; border-bottom-left-radius: 8px;">
                            <i class="fas fa-search"></i>
                        </span>
                        <input type="text" name="q" value="{{ request('q') }}" class="form-control bg-light border-0 shadow-none" placeholder="Buscar por Compositor, E-mail ou ID da Transação..." aria-describedby="search-addon" style="border-top-right-radius: 8px; border-bottom-right-radius: 8px;">
                    </div>
                </div>
                <div class="col-md-3 d-flex gap-2">
                    <button type="submit" class="btn btn-primary w-100 fw-semibold" style="border-radius: 8px;">
                        Filtrar
                    </button>
                    @if(request('q'))
                        <a href="{{ route('admin.financeiro.payouts.index') }}" class="btn btn-outline-secondary px-3" style="border-radius: 8px;" title="Limpar Filtro">
                            <i class="fas fa-times"></i>
                        </a>
                    @endif
                </div>
            </form>
        </div>
    </div>

    <!-- Tabela de Lançamentos -->
    <div class="card border-0 shadow-sm" style="border-radius: 12px; overflow: hidden;">
        <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
                <thead class="table-light">
                    <tr class="text-uppercase text-muted small fw-bold">
                        <th class="ps-4 py-3" style="width: 100px;">Transação</th>
                        <th class="py-3">Compositor</th>
                        <th class="py-3">Licenciamento / Obras</th>
                        <th class="py-3 text-end" style="width: 180px;">Valor do Repasse</th>
                        <th class="py-3 text-center" style="width: 180px;">Data Criação</th>
                        <th class="pe-4 py-3 text-center" style="width: 180px;">Ações</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse($transactions as $txn)
                        <tr class="transition-row">
                            <td class="ps-4">
                                <span class="badge bg-secondary bg-opacity-10 text-secondary fw-mono px-2 py-1" style="border-radius: 4px;">
                                    #{{ $txn->id }}
                                </span>
                            </td>
                            <td>
                                <div class="d-flex align-items-center">
                                    <div class="bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-3" style="width: 40px; height: 40px;">
                                        <i class="fas fa-user text-primary"></i>
                                    </div>
                                    <div>
                                        <a href="{{ route('admin.usuarios.edit', $txn->wallet->user_id) }}" class="fw-bold text-decoration-none text-dark hover-primary d-block">
                                            {{ $txn->wallet->user->nome_artistico ?: $txn->wallet->user->name }}
                                        </a>
                                        <small class="text-muted">{{ $txn->wallet->user->email }}</small>
                                    </div>
                                </div>
                            </td>
                            <td>
                                <div class="d-flex flex-column">
                                    <span class="fw-semibold text-truncate" style="max-width: 350px;" title="{{ implode(', ', $txn->music_titles) }}">
                                        @if(!empty($txn->music_titles))
                                            {{ implode(', ', $txn->music_titles) }}
                                        @else
                                            <span class="text-muted font-italic">Nenhuma música listada</span>
                                        @endif
                                    </span>
                                    <small class="text-muted">
                                        Ref: <span class="fw-mono">{{ $txn->payment_ref ?: 'Lote avulso' }}</span>
                                    </small>
                                </div>
                            </td>
                            <td class="text-end fw-bold text-success fs-5">
                                R$ {{ number_format((float)$txn->amount, 2, ',', '.') }}
                            </td>
                            <td class="text-center text-muted small">
                                {{ $txn->created_at ? $txn->created_at->format('d/m/Y H:i') : '-' }}
                            </td>
                            <td class="pe-4 text-center">
                                <form action="{{ route('admin.financeiro.payouts.release', $txn->id) }}" method="POST" class="d-inline release-form">
                                    @csrf
                                    <button type="button" class="btn btn-sm btn-success px-3 fw-semibold btn-release-payout" style="border-radius: 50px;" data-composer="{{ $txn->wallet->user->nome_artistico ?: $txn->wallet->user->name }}" data-amount="R$ {{ number_format((float)$txn->amount, 2, ',', '.') }}">
                                        <i class="fas fa-check-circle me-1"></i>Efetivar Saldo
                                    </button>
                                </form>
                            </td>
                        </tr>
                    @empty
                        <tr>
                            <td colspan="6" class="text-center py-5 text-muted">
                                <div class="mb-3">
                                    <i class="fas fa-check-double fa-3x text-success bg-success bg-opacity-10 p-3 rounded-circle"></i>
                                </div>
                                <h5 class="fw-semibold">Nenhum repasse em processamento!</h5>
                                <p class="text-muted small">Todas as comissões e royalties já foram devidamente efetivadas para as carteiras.</p>
                            </td>
                        </tr>
                    @endforelse
                </tbody>
            </table>
        </div>
        @if($transactions->hasPages())
            <div class="card-footer bg-white border-0 py-3">
                <div class="d-flex justify-content-center">
                    {{ $transactions->links() }}
                </div>
            </div>
        @endif
    </div>
</div>

<style>
    /* Transição elegante de hover */
    .transition-row {
        transition: background-color 0.2s ease;
    }
    .transition-row:hover {
        background-color: rgba(59, 130, 246, 0.03) !important;
    }
    .hover-primary:hover {
        color: #2563eb !important;
    }
    .fw-mono {
        font-family: SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
    }
</style>

<script>
document.addEventListener('DOMContentLoaded', function() {
    const releaseButtons = document.querySelectorAll('.btn-release-payout');
    
    releaseButtons.forEach(button => {
        button.addEventListener('click', function(e) {
            e.preventDefault();
            const form = this.closest('.release-form');
            const composer = this.getAttribute('data-composer');
            const amount = this.getAttribute('data-amount');
            
            Swal.fire({
                title: 'Confirmar Efetivação?',
                html: `Você está prestes a transferir o valor de <strong>${amount}</strong> do saldo em processamento para o saldo disponível do compositor <strong>${composer}</strong>.<br><br>Esta operação contábil no ledger é definitiva e imutável.`,
                icon: 'question',
                showCancelButton: true,
                confirmButtonText: 'Sim, Efetivar',
                cancelButtonText: 'Cancelar',
                confirmButtonColor: '#198754',
                cancelButtonColor: '#6c757d',
                allowOutsideClick: false
            }).then((result) => {
                if (result.isConfirmed) {
                    Swal.fire({
                        title: 'Processando...',
                        text: 'Gravando lançamentos contábeis nas carteiras...',
                        allowOutsideClick: false,
                        didOpen: () => {
                            Swal.showLoading();
                        }
                    });
                    form.submit();
                }
            });
        });
    });
});
</script>
@endsection
