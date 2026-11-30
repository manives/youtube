@extends('layouts.app')

@section('title', 'Categorias Musicais')

@section('content')
<div class="container">
    <!-- Cabeçalho -->
    <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
            <h1 class="mb-0">Categorias Musicais</h1>
            <p class="text-muted mb-0">Gerencie gêneros e subgêneros musicais</p>
        </div>
        <div class="d-flex gap-2">
            <a href="{{ route('admin.music-categories.create') }}" class="btn btn-primary btn-sm">
                <i class="fas fa-plus me-1"></i>Adicionar Categoria
            </a>
            <a href="{{ route('admin.music-categories.create', ['parent_id' => 'main']) }}" class="btn btn-outline-primary btn-sm">
                <i class="fas fa-plus me-1"></i>Adicionar Subgênero
            </a>
        </div>
    </div>

    <!-- Card principal -->
    <div class="card border-0 shadow-sm card-shadow-custom">
        <div class="card-body p-3">
            @if(session('success'))
                <div class="alert alert-success alert-dismissible fade show" role="alert">
                    {{ session('success') }}
                    <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
                </div>
            @endif

            @if(session('error'))
                <div class="alert alert-danger alert-dismissible fade show" role="alert">
                    {{ session('error') }}
                    <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
                </div>
            @endif

            <!-- Lista de categorias hierárquicas -->
            <div class="row">
                @forelse($mainGenres as $mainGenre)
                    <div class="col-12 mb-4">
                        <!-- Gênero Principal -->
                        <div class="card border-0 shadow-sm mb-3">
                            <div class="card-header bg-primary text-white d-flex justify-content-between align-items-center">
                                <div class="d-flex align-items-center">
                                    <i class="{{ $mainGenre->icon }} me-2"></i>
                                    <h5 class="mb-0">{{ $mainGenre->name }}</h5>
                                    <span class="badge bg-light text-dark ms-2">{{ $mainGenre->activeChildren->count() }} subgêneros</span>
                                </div>
                                <div class="d-flex gap-1">
                                    <a href="{{ route('admin.music-categories.show', $mainGenre) }}" class="btn btn-sm btn-outline-light">
                                        <i class="fas fa-eye"></i>
                                    </a>
                                    <a href="{{ route('admin.music-categories.edit', $mainGenre) }}" class="btn btn-sm btn-outline-light">
                                        <i class="fas fa-edit"></i>
                                    </a>
                                    <button class="btn btn-sm btn-outline-light" onclick="toggleCategory({{ $mainGenre->id }})">
                                        <i class="fas fa-{{ $mainGenre->is_active ? 'eye-slash' : 'eye' }}"></i>
                                    </button>
                                    <form action="{{ route('admin.music-categories.destroy', $mainGenre) }}" method="POST" class="d-inline delete-category-form" data-category-name="{{ $mainGenre->name }}">
                                        @csrf
                                        @method('DELETE')
                                        <button type="button" class="btn btn-sm btn-outline-danger excluir-categoria-btn">
                                            <i class="fas fa-trash"></i>
                                        </button>
                                    </form>
                                </div>
                            </div>
                            <div class="card-body">
                                <p class="text-muted mb-2">{{ $mainGenre->description }}</p>
                                <div class="d-flex align-items-center">
                                    <span class="badge me-2" style="background-color: {{ $mainGenre->color }}; color: white;">
                                        {{ $mainGenre->name }}
                                    </span>
                                    <small class="text-muted">
                                        <i class="fas fa-music me-1"></i>{{ $mainGenre->tracks->count() }} músicas
                                    </small>
                                </div>
                            </div>
                        </div>

                        <!-- Subgêneros -->
                        @if($mainGenre->activeChildren->count() > 0)
                            <div class="row g-2 ms-3">
                                @foreach($mainGenre->activeChildren as $subgenre)
                                    <div class="col-md-6 col-lg-4">
                                        <div class="card border-0 shadow-sm h-100">
                                            <div class="card-body p-3">
                                                <div class="d-flex justify-content-between align-items-start mb-2">
                                                    <h6 class="card-title mb-0">
                                                        {{ $subgenre->name }}
                                                        @if($subgenre->isHybrid())
                                                            <span class="badge bg-warning text-dark ms-1" title="Gênero Híbrido">
                                                                <i class="fas fa-layer-group"></i>
                                                            </span>
                                                        @endif
                                                    </h6>
                                                    <div class="dropdown">
                                                        <button class="btn btn-sm btn-outline-secondary" type="button" data-bs-toggle="dropdown">
                                                            <i class="fas fa-ellipsis-v"></i>
                                                        </button>
                                                        <ul class="dropdown-menu">
                                                            <li><a class="dropdown-item" href="{{ route('admin.music-categories.show', $subgenre) }}">
                                                                <i class="fas fa-eye me-2"></i>Visualizar
                                                            </a></li>
                                                            <li><a class="dropdown-item" href="{{ route('admin.music-categories.edit', $subgenre) }}">
                                                                <i class="fas fa-edit me-2"></i>Editar
                                                            </a></li>
                                                            <li><hr class="dropdown-divider"></li>
                                                            <li>
                                                                <form action="{{ route('admin.music-categories.destroy', $subgenre) }}" method="POST" class="delete-category-form" data-category-name="{{ $subgenre->name }}">
                                                                    @csrf
                                                                    @method('DELETE')
                                                                    <button type="button" class="dropdown-item text-danger excluir-categoria-btn">
                                                                        <i class="fas fa-trash me-2"></i>Excluir
                                                                    </button>
                                                                </form>
                                                            </li>
                                                        </ul>
                                                    </div>
                                                </div>
                                                <p class="card-text small text-muted mb-2">{{ $subgenre->description }}</p>
                                                @if($subgenre->isHybrid())
                                                    <div class="mb-2">
                                                        <small class="text-muted">
                                                            <i class="fas fa-layer-group me-1"></i>
                                                            Fusão de: {{ implode(', ', $subgenre->getHybridBaseCategories()) }}
                                                        </small>
                                                    </div>
                                                @endif
                                                <div class="d-flex align-items-center">
                                                    <span class="badge me-2" style="background-color: {{ $subgenre->color }}; color: white;">
                                                        {{ $subgenre->name }}
                                                    </span>
                                                    <small class="text-muted">
                                                        <i class="fas fa-music me-1"></i>{{ $subgenre->tracks->count() }} músicas
                                                    </small>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                @endforeach
                            </div>
                        @endif
                    </div>
                @empty
                    <div class="col-12 text-center py-5">
                        <i class="fas fa-music fa-3x text-muted mb-3"></i>
                        <h4 class="text-muted">Nenhuma categoria musical encontrada</h4>
                        <p class="text-muted">Comece criando uma categoria musical principal.</p>
                        <a href="{{ route('admin.music-categories.create') }}" class="btn btn-primary">
                            <i class="fas fa-plus me-1"></i>Criar Primeira Categoria
                        </a>
                    </div>
                @endforelse
            </div>

            <!-- Seção de Híbridos -->
            @php
                $hybrids = \App\Models\MusicCategory::hybrids()->active()->get();
            @endphp
            
            @if($hybrids->count() > 0)
                <div class="mt-5">
                    <h3 class="mb-4">
                        <i class="fas fa-layer-group me-2"></i>Gêneros Híbridos
                        <span class="badge bg-warning text-dark ms-2">{{ $hybrids->count() }}</span>
                    </h3>
                    
                    <div class="row g-3">
                        @foreach($hybrids as $hybrid)
                            <div class="col-md-6 col-lg-4">
                                <div class="card border-0 shadow-sm h-100">
                                    <div class="card-header bg-warning text-dark d-flex justify-content-between align-items-center">
                                        <div class="d-flex align-items-center">
                                            <i class="{{ $hybrid->icon }} me-2"></i>
                                            <h6 class="mb-0">{{ $hybrid->name }}</h6>
                                        </div>
                                        <div class="d-flex gap-1">
                                            <a href="{{ route('admin.music-categories.show', $hybrid) }}" class="btn btn-sm btn-outline-dark">
                                                <i class="fas fa-eye"></i>
                                            </a>
                                            <a href="{{ route('admin.music-categories.edit', $hybrid) }}" class="btn btn-sm btn-outline-dark">
                                                <i class="fas fa-edit"></i>
                                            </a>
                                        </div>
                                    </div>
                                    <div class="card-body">
                                        <p class="text-muted mb-2">{{ $hybrid->description }}</p>
                                        <div class="mb-2">
                                            <small class="text-muted">
                                                <i class="fas fa-layer-group me-1"></i>
                                                Fusão de: {{ implode(', ', $hybrid->getHybridBaseCategories()) }}
                                            </small>
                                        </div>
                                        <div class="mb-2">
                                            <small class="text-muted">
                                                <i class="fas fa-map-marker-alt me-1"></i>
                                                Origem: {{ $hybrid->hybrid_origin }} ({{ $hybrid->decade_origin }})
                                            </small>
                                        </div>
                                        <div class="d-flex align-items-center">
                                            <span class="badge me-2" style="background-color: {{ $hybrid->color }}; color: white;">
                                                {{ $hybrid->name }}
                                            </span>
                                            <small class="text-muted">
                                                <i class="fas fa-music me-1"></i>{{ $hybrid->tracks->count() }} músicas
                                            </small>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        @endforeach
                    </div>
                </div>
            @endif
        </div>
    </div>
</div>

<script>
function toggleCategory(categoryId) {
    fetch(`/admin/music-categories/${categoryId}/toggle`, {
        method: 'POST',
        headers: {
            'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
            'Content-Type': 'application/json',
        },
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showNotification(data.message, 'success');
            setTimeout(() => location.reload(), 1000);
        } else {
            showNotification('Erro ao alterar status da categoria', 'error');
        }
    })
    .catch(error => {
        console.error('Erro:', error);
        showNotification('Erro ao alterar status da categoria', 'error');
    });
}

function showNotification(message, type) {
    const alertClass = type === 'success' ? 'alert-success' : 'alert-danger';
    const alertHtml = `
        <div class="alert ${alertClass} alert-dismissible fade show" role="alert">
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    `;
    
    const container = document.querySelector('.container');
    container.insertAdjacentHTML('afterbegin', alertHtml);
    
    setTimeout(() => {
        const alert = container.querySelector('.alert');
        if (alert) {
            alert.remove();
        }
    }, 5000);
}

// Gerenciar exclusão de categorias com confirmação adequada
document.addEventListener('DOMContentLoaded', function() {
    // Event listener para todos os botões de excluir categoria
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('excluir-categoria-btn') || e.target.closest('.excluir-categoria-btn')) {
            e.preventDefault();
            e.stopPropagation();
            
            const btn = e.target.classList.contains('excluir-categoria-btn') ? e.target : e.target.closest('.excluir-categoria-btn');
            const form = btn.closest('.delete-category-form');
            const categoryName = form.getAttribute('data-category-name');
            
            Swal.fire({
                title: 'Confirmar exclusão',
                html: `Tem certeza que deseja excluir a categoria <strong>"${categoryName}"</strong>?<br><br><span class="text-danger"><strong>Esta ação não pode ser desfeita!</strong></span>`,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'Sim, excluir',
                cancelButtonText: 'Cancelar',
                confirmButtonColor: '#dc3545',
                cancelButtonColor: '#6c757d',
                allowOutsideClick: false,
                allowEscapeKey: false,
                focusCancel: true
            }).then((result) => {
                if (result.isConfirmed) {
                    btn.disabled = true;
                    if (btn.classList.contains('dropdown-item')) {
                        btn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Excluindo...';
                    } else {
                        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
                    }
                    form.submit();
                }
            });
        }
    });
});
</script>
@endsection
