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
                        <i class="fas fa-users me-3"></i>Participantes - {{ $rifa->titulo }}
                    </h1>
                    <p class="lead mb-0">Lista de todos os participantes da rifa</p>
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
                @if($participantes->count() > 0)
                    <div class="table-responsive">
                        <table class="table table-hover">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Nome</th>
                                    <th>E-mail</th>
                                    <th>Telefone</th>
                                    <th>Números Comprados</th>
                                    <th>Último Acesso</th>
                                </tr>
                            </thead>
                            <tbody>
                                @foreach($participantes as $participante)
                                    <tr>
                                        <td>{{ $participante->id }}</td>
                                        <td>{{ $participante->nome }}</td>
                                        <td>{{ $participante->email }}</td>
                                        <td>{{ $participante->telefone }}</td>
                                        <td>
                                            @if($participante->numeros->count() > 0)
                                                @foreach($participante->numeros as $numero)
                                                    <span class="badge bg-primary me-1">{{ $numero->numero }}</span>
                                                @endforeach
                                            @else
                                                <span class="text-muted">Nenhum número comprado</span>
                                            @endif
                                        </td>
                                        <td>{{ $participante->ultimo_acesso ? $participante->ultimo_acesso->format('d/m/Y H:i') : '-' }}</td>
                                    </tr>
                                @endforeach
                            </tbody>
                        </table>
                    </div>

                    <div class="mt-3 d-flex justify-content-center">
                        {{ $participantes->links('pagination::bootstrap-4') }}
                    </div>
                @else
                    <div class="text-center py-5">
                        <i class="fas fa-users fa-3x text-muted mb-3"></i>
                        <p class="text-muted">Nenhum participante encontrado.</p>
                    </div>
                @endif
            </div>
        </div>
    </div>

@endsection
