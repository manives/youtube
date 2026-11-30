@extends('layouts.public_aceite')

@section('title', 'Status da Manifestação — compositor.top')

@section('styles')
<style>
    .card-status {
        background: #ffffff;
        border-radius: 28px;
        box-shadow: 0 15px 35px -5px rgba(0, 0, 0, 0.05);
        border: 1px solid #e2e8f0;
        padding: 48px;
    }
    .hash-box {
        background-color: #f8fafc;
        border: 1px dashed #cbd5e1;
        border-radius: 14px;
        padding: 16px;
        font-family: monospace;
        font-size: 13px;
        word-break: break-all;
        color: #334155;
    }
</style>
@endsection

@section('content')
<div class="container pb-5">
    <div class="row justify-content-center">
        <div class="col-lg-8">
            <div class="card-status text-center">

                @if($aceite->status === 'accepted' || $aceite->status === 'auto_accepted')
                    <!-- ACEITE CONFIRMADO -->
                    <div class="mb-4">
                        <div class="d-inline-flex align-items-center justify-content-center bg-success bg-opacity-10 text-success rounded-circle" style="width: 80px; height: 80px;">
                            <i class="fas fa-check-circle fs-1"></i>
                        </div>
                    </div>

                    <div class="d-inline-flex align-items-center gap-2 px-3 py-1 bg-success bg-opacity-10 text-success rounded-pill mb-3">
                        <i class="fas fa-lock small"></i>
                        <span class="small fw-bold text-uppercase" style="letter-spacing: 0.05em; font-size: 0.75rem;">Link de Acesso Invalidado • Ação Concluída</span>
                    </div>

                    <h1 class="h3 fw-800 text-dark mb-2">Aceite Formal Registrado!</h1>
                    <p class="text-secondary small max-w-500 mx-auto mb-4">
                        A sua concordância para inclusão como <strong>{{ $aceite->tipo === 'responsavel' ? 'Responsável pelo licenciamento' : 'Artista Intérprete' }}</strong> no contrato da obra <strong>"{{ $payment->licensedTracks->isNotEmpty() ? $payment->licensedTracks->first()->title : ($payment->music_title ?: 'Obra Musical') }}"</strong>{{ ($aceite->total_contratos ?? 1) > 1 ? ' (Contrato ' . ($aceite->contrato_numero ?? 1) . ' de ' . $aceite->total_contratos . ')' : '' }} foi formalizada com sucesso.
                    </p>

                    <!-- Trilha Jurídica -->
                    <div class="text-start bg-light rounded-4 p-4 mb-4 border">
                        <div class="d-flex align-items-center justify-content-between mb-3 border-bottom pb-2">
                            <span class="fw-bold small text-dark text-uppercase tracking-wider">
                                <i class="fas fa-fingerprint text-success me-1"></i> Trilha Jurídica do Aceite (Audit Trail)
                            </span>
                            <span class="badge bg-success-subtle text-success border border-success-subtle px-2 py-1">VÁLIDO</span>
                        </div>

                        <div class="row g-3 small">
                            <div class="col-sm-6">
                                <div class="text-muted small">Participante Identificado:</div>
                                <div class="fw-bold text-dark">{{ $aceite->nome }}</div>
                                <div class="text-secondary font-monospace">{{ $aceite->documento }}</div>
                            </div>
                            <div class="col-sm-6">
                                <div class="text-muted small">Data e Hora do Aceite:</div>
                                <div class="fw-bold text-dark">{{ $aceite->accepted_at ? $aceite->accepted_at->format('d/m/Y \à\s H:i:s') : now()->format('d/m/Y \à\s H:i:s') }}</div>
                                <div class="text-secondary">Horário Oficial de Brasília</div>
                            </div>
                            @if(($aceite->total_contratos ?? 1) > 1)
                            <div class="col-sm-6">
                                <div class="text-muted small">Escopo do Licenciamento Múltiplo:</div>
                                <div class="fw-bold text-dark text-warning-emphasis">
                                    <i class="fas fa-layer-group text-warning me-1"></i> Contrato {{ $aceite->contrato_numero ?? 1 }} de {{ $aceite->total_contratos }}
                                </div>
                                <div class="text-secondary">Instrumento integrante de conjunto de {{ $aceite->total_contratos }} contratos</div>
                            </div>
                            @endif
                            <div class="col-sm-6">
                                <div class="text-muted small">Endereço IP Registrado:</div>
                                <div class="fw-bold text-dark font-monospace">{{ $aceite->ip_address ?: 'Registrado via auditoria' }}</div>
                            </div>
                            <div class="col-sm-6">
                                <div class="text-muted small">Protocolo de Confirmação:</div>
                                <div class="fw-bold text-dark font-monospace">#AUT-{{ str_pad($aceite->id, 6, '0', STR_PAD_LEFT) }}</div>
                            </div>
                            <div class="col-12">
                                <div class="text-muted small mb-1">Hash Criptográfico de Integridade (SHA-256):</div>
                                <div class="hash-box">{{ $aceite->hash_aceite }}</div>
                            </div>
                        </div>
                    </div>

                    <div class="alert alert-info border-0 rounded-3 text-start small mb-0 d-flex gap-2 align-items-center">
                        <i class="fas fa-info-circle fs-5 text-primary"></i>
                        <div>
                            O licenciante já foi notificado sobre o seu aceite formal. Por razões de privacidade e integridade, este link de acesso foi permanentemente invalidado para novas manifestações.
                        </div>
                    </div>

                @else
                    <!-- RECUSA REGISTRADA -->
                    <div class="mb-4">
                        <div class="d-inline-flex align-items-center justify-content-center bg-danger bg-opacity-10 text-danger rounded-circle" style="width: 80px; height: 80px;">
                            <i class="fas fa-times-circle fs-1"></i>
                        </div>
                    </div>

                    <div class="d-inline-flex align-items-center gap-2 px-3 py-1 bg-danger bg-opacity-10 text-danger rounded-pill mb-3">
                        <i class="fas fa-lock small"></i>
                        <span class="small fw-bold text-uppercase" style="letter-spacing: 0.05em; font-size: 0.75rem;">Link de Acesso Invalidado • Ação Concluída</span>
                    </div>

                    <h1 class="h3 fw-800 text-dark mb-2">Inclusão Recusada</h1>
                    <p class="text-secondary small max-w-500 mx-auto mb-4">
                        Você optou por recusar a inclusão como <strong>{{ $aceite->tipo === 'responsavel' ? 'Responsável pelo licenciamento' : 'Artista Intérprete' }}</strong> no contrato da obra <strong>"{{ $payment->licensedTracks->isNotEmpty() ? $payment->licensedTracks->first()->title : ($payment->music_title ?: 'Obra Musical') }}"</strong>{{ ($aceite->total_contratos ?? 1) > 1 ? ' (Contrato ' . ($aceite->contrato_numero ?? 1) . ' de ' . $aceite->total_contratos . ')' : '' }}.
                    </p>

                    <!-- Detalhes da Recusa -->
                    <div class="text-start bg-light rounded-4 p-4 mb-4 border">
                        <div class="fw-bold small text-dark text-uppercase tracking-wider mb-2 border-bottom pb-2">
                            <i class="fas fa-comment-alt text-danger me-1"></i> Motivo da Recusa Registrado
                        </div>

                        <div class="p-3 bg-white rounded-3 border border-danger-subtle text-danger mb-3 font-italic" style="font-style: italic;">
                            "{{ $aceite->motivo_recusa ?: 'Motivo não especificado.' }}"
                        </div>

                        <div class="row g-2 small text-muted">
                            <div class="col-sm-6">
                                <div>Data e Hora do Registro: <strong>{{ $aceite->rejected_at ? $aceite->rejected_at->format('d/m/Y \à\s H:i:s') : now()->format('d/m/Y \à\s H:i:s') }}</strong></div>
                            </div>
                            <div class="col-sm-6">
                                <div>IP Registrado: <span class="font-monospace"><strong>{{ $aceite->ip_address ?: '127.0.0.1' }}</strong></span></div>
                            </div>
                        </div>
                    </div>

                    <div class="alert alert-secondary border-0 rounded-3 text-start small mb-0 d-flex gap-2 align-items-center">
                        <i class="fas fa-bell fs-5 text-secondary"></i>
                        <div>
                            O licenciante foi notificado sobre a sua recusa e o motivo informado. O link de visualização foi invalidado com sucesso.
                        </div>
                    </div>
                @endif

            </div>
        </div>
    </div>
</div>
@endsection
