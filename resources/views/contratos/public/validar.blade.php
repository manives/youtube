@extends('layouts.public_contrato')

@section('content')
<div class="container py-5">
    <div class="row justify-content-center">
        <div class="col-md-6 col-lg-5">
            <div class="card border-0 shadow-lg rounded-4 overflow-hidden">
                <div class="card-header bg-primary py-4 text-center border-0">
                    <h4 class="text-white mb-0 fw-bold">Acesso ao Contrato</h4>
                    <p class="text-white-50 mb-0 mt-2 small">Validação de Segurança</p>
                </div>
                
                <div class="card-body p-4 p-md-5">
                    @if(isset($bloqueado) && $bloqueado)
                        <div class="alert alert-danger border-0 rounded-3 d-flex align-items-center mb-4">
                            <i class="fas fa-lock me-3 fs-4"></i>
                            <div>
                                <span class="fw-bold">Acesso bloqueado.</span><br>
                                <small>Muitas tentativas incorretas. Tente novamente em <span class="fw-bold">{{ $tempo }}</span>.</small>
                            </div>
                        </div>
                        <div class="text-center mt-4">
                            <a href="javascript:location.reload()" class="btn btn-outline-secondary rounded-pill px-4">
                                <i class="fas fa-sync-alt me-2"></i>Atualizar
                            </a>
                        </div>
                    @else
                        <div class="text-center mb-4">
                            <p class="text-muted">
                                Por favor, informe <strong>código fornecido pelo compositor</strong> para você poder visualizar o documento.
                            </p>
                        </div>

                        <form action="{{ route('public_contratos.processar', $contrato->acesso_token) }}" method="POST">
                            @csrf
                            
                            @if(session('error'))
                                <div class="alert alert-warning border-0 rounded-3 small mb-4">
                                    {{ session('error') }}
                                </div>
                            @endif

                            <div class="mb-4">
                                <label for="cpf_digitos" class="form-label text-secondary small fw-bold text-uppercase">Código de Segurança</label>
                                <input type="password" 
                                       name="cpf_digitos" 
                                       id="cpf_digitos" 
                                       class="form-control form-control-lg text-center fw-bold fs-4 rounded-3 border-2" 
                                       placeholder="Código" 
                                       maxlength="11" 
                                       inputmode="numeric"
                                       required 
                                       autofocus>
                                <div class="form-text text-center mt-2 small">Insira apenas os números.</div>
                            </div>

                            <div class="d-grid gap-2">
                                <button type="submit" class="btn btn-primary btn-lg rounded-pill fw-bold py-3 shadow-sm transition-all hover-lift">
                                    <i class="fas fa-shield-alt me-2"></i>Validar e Acessar
                                </button>
                            </div>
                        </form>

                        <hr class="my-4 opacity-10">

                        <div class="text-center">
                            <button type="button" class="btn btn-link text-decoration-none text-muted small" data-bs-toggle="collapse" data-bs-target="#helpInfo">
                                Não sabe o código?
                            </button>
                            <div class="collapse mt-2" id="helpInfo">
                                <p class="small text-muted p-3 bg-light rounded-3">
                                    Por motivos de segurança e LGPD, o acesso é restrito ao responsável indicado no contrato. 
                                    Caso não tenha essa informação, entre em contato com quem gerou o link ou com nosso suporte.
                                </p>
                            </div>
                        </div>
                    @endif
                </div>
                
                <div class="card-footer bg-light border-0 py-3 text-center">
                    <small class="text-muted text-uppercase fw-bold letter-spacing-1" style="font-size: 0.7rem;">
                        compositor.top &bull; Proteção de Dados
                    </small>
                </div>
            </div>
        </div>
    </div>
</div>

<style>
    .letter-spacing-1 { letter-spacing: 1px; }
    .hover-lift:hover { transform: translateY(0) scale(1.02) !important; }
    .transition-all { transition: all 0.2s ease-in-out; }
    .border-2 { border-width: 2px !important; }
    input#cpf_digitos:focus {
        border-color: #6e68ca;
        box-shadow: 0 0 0 0.25rem rgba(110, 104, 202, 0.1);
    }
</style>
@endsection
