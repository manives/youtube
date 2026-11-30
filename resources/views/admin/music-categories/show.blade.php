@extends('layouts.app')

@section('title', 'Visualizar Categoria Musical')

@section('content')
<div class="container">
    <!-- Cabeçalho -->
    <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
            <h1 class="mb-0">{{ $musicCategory->name }}</h1>
            <p class="text-muted mb-0">
                @if($musicCategory->isMainGenre())
                    Gênero Principal
                @else
                    Subgênero de: <strong>{{ $musicCategory->parent->name }}</strong>
                @endif
            </p>
        </div>
        <div class="d-flex gap-2">
            <a href="{{ route('admin.music-categories.edit', $musicCategory) }}" class="btn btn-primary btn-sm">
                <i class="fas fa-edit me-1"></i>Editar
            </a>
            <a href="{{ route('admin.music-categories.index') }}" class="btn btn-outline-secondary btn-sm">
                <i class="fas fa-arrow-left me-1"></i>Voltar
            </a>
        </div>
    </div>

    <!-- Card principal -->
    <div class="card border-0 shadow-sm card-shadow-custom">
        <div class="card-body p-3">
            <div class="row">
                <div class="col-md-8">
                    <!-- Informações da categoria -->
                    <div class="mb-4">
                        <h5>Informações da Categoria</h5>
                        <div class="row g-3">
                            <div class="col-md-6">
                                <div class="info-item">
                                    <label class="form-label fw-bold">Nome:</label>
                                    <p class="mb-0">{{ $musicCategory->name }}</p>
                                </div>
                            </div>
                            <div class="col-md-6">
                                <div class="info-item">
                                    <label class="form-label fw-bold">Slug:</label>
                                    <p class="mb-0"><code>{{ $musicCategory->slug }}</code></p>
                                </div>
                            </div>
                            <div class="col-12">
                                <div class="info-item">
                                    <label class="form-label fw-bold">Descrição:</label>
                                    <p class="mb-0">{{ $musicCategory->description ?: 'Sem descrição' }}</p>
                                </div>
                            </div>
                            <div class="col-md-4">
                                <div class="info-item">
                                    <label class="form-label fw-bold">Ícone:</label>
                                    <p class="mb-0">
                                        <i class="{{ $musicCategory->icon }}"></i> {{ $musicCategory->icon }}
                                    </p>
                                </div>
                            </div>
                            <div class="col-md-4">
                                <div class="info-item">
                                    <label class="form-label fw-bold">Cor:</label>
                                    <p class="mb-0">
                                        <span class="badge" style="background-color: {{ $musicCategory->color }}; color: white;">
                                            {{ $musicCategory->color }}
                                        </span>
                                    </p>
                                </div>
                            </div>
                            <div class="col-md-4">
                                <div class="info-item">
                                    <label class="form-label fw-bold">Status:</label>
                                    <p class="mb-0">
                                        <span class="badge bg-{{ $musicCategory->is_active ? 'success' : 'secondary' }}">
                                            {{ $musicCategory->is_active ? 'Ativa' : 'Inativa' }}
                                        </span>
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Estatísticas -->
                    <div class="mb-4">
                        <h5>Estatísticas</h5>
                        <div class="row g-3">
                            <div class="col-md-4">
                                <div class="card border-0 bg-light">
                                    <div class="card-body text-center">
                                        <i class="fas fa-music fa-2x text-primary mb-2"></i>
                                        <h4 class="mb-0">{{ $musicCategory->tracks->count() }}</h4>
                                        <small class="text-muted">Músicas Associadas</small>
                                    </div>
                                </div>
                            </div>
                            @if($musicCategory->isMainGenre())
                                <div class="col-md-4">
                                    <div class="card border-0 bg-light">
                                        <div class="card-body text-center">
                                            <i class="fas fa-sitemap fa-2x text-success mb-2"></i>
                                            <h4 class="mb-0">{{ $musicCategory->activeChildren->count() }}</h4>
                                            <small class="text-muted">Subgêneros</small>
                                        </div>
                                    </div>
                                </div>
                            @endif
                            <div class="col-md-4">
                                <div class="card border-0 bg-light">
                                    <div class="card-body text-center">
                                        <i class="fas fa-sort-numeric-up fa-2x text-info mb-2"></i>
                                        <h4 class="mb-0">{{ $musicCategory->sort_order }}</h4>
                                        <small class="text-muted">Ordem de Exibição</small>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Músicas associadas -->
                    @if($musicCategory->tracks->count() > 0)
                        <div class="mb-4">
                            <h5>Músicas Associadas</h5>
                            <div class="table-responsive">
                                <table class="table table-sm">
                                    <thead>
                                        <tr>
                                            <th>Título</th>
                                            <th>Artista</th>
                                            <th>Projeto</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        @foreach($musicCategory->tracks as $track)
                                            <tr>
                                                <td>{{ $track->title }}</td>
                                                <td>{{ $track->artist ?: 'N/A' }}</td>
                                                <td>{{ $track->project->name }}</td>
                                                <td>
                                                    <span class="badge bg-{{ $track->is_active ? 'success' : 'secondary' }}">
                                                        {{ $track->is_active ? 'Ativa' : 'Inativa' }}
                                                    </span>
                                                </td>
                                            </tr>
                                        @endforeach
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    @endif
                </div>

                <div class="col-md-4">
                    <!-- Preview da categoria -->
                    <div class="card border-0 bg-light">
                        <div class="card-body text-center">
                            <h6 class="card-title">Preview da Categoria</h6>
                            <div class="card-icon mb-3" style="color: {{ $musicCategory->color }}">
                                <i class="{{ $musicCategory->icon }} fa-3x"></i>
                            </div>
                            <h5 class="card-title">{{ $musicCategory->name }}</h5>
                            <p class="card-text small text-muted">{{ $musicCategory->description ?: 'Sem descrição' }}</p>
                            <div class="d-flex justify-content-center">
                                <span class="badge" style="background-color: {{ $musicCategory->color }}; color: white;">
                                    {{ $musicCategory->name }}
                                </span>
                            </div>
                        </div>
                    </div>

                    <!-- Subgêneros (se for gênero principal) -->
                    @if($musicCategory->isMainGenre() && $musicCategory->activeChildren->count() > 0)
                        <div class="card border-0 bg-light mt-3">
                            <div class="card-body">
                                <h6 class="card-title">Subgêneros</h6>
                                @foreach($musicCategory->activeChildren as $child)
                                    <div class="d-flex justify-content-between align-items-center mb-2">
                                        <div>
                                            <strong>{{ $child->name }}</strong>
                                            <br>
                                            <small class="text-muted">{{ $child->tracks->count() }} músicas</small>
                                        </div>
                                        <a href="{{ route('admin.music-categories.show', $child) }}" class="btn btn-sm btn-outline-primary">
                                            <i class="fas fa-eye"></i>
                                        </a>
                                    </div>
                                @endforeach
                            </div>
                        </div>
                    @endif
                </div>
            </div>
        </div>
    </div>
</div>

<style>
.info-item {
    margin-bottom: 1rem;
}

.info-item .form-label {
    margin-bottom: 0.25rem;
    color: #6c757d;
}
</style>
@endsection

