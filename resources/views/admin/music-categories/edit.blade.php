@extends('layouts.app')

@section('title', $musicCategory ? 'Editar Categoria Musical' : 'Adicionar Categoria Musical')

@section('content')
<div class="container">
    <!-- Cabeçalho -->
    <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
            <h1 class="mb-0">{{ $musicCategory ? 'Editar Categoria Musical' : 'Adicionar Categoria Musical' }}</h1>
            <p class="text-muted mb-0">
                @if($parent)
                    Criando subgênero para: <strong>{{ $parent->name }}</strong>
                @else
                    {{ $musicCategory ? 'Edite as informações da categoria' : 'Crie uma nova categoria musical' }}
                @endif
            </p>
        </div>
        <div class="d-flex gap-2">
            <a href="{{ route('admin.music-categories.index') }}" class="btn btn-outline-secondary btn-sm">
                <i class="fas fa-arrow-left me-1"></i>Voltar
            </a>
        </div>
    </div>

    <!-- Card principal -->
    <div class="card border-0 shadow-sm card-shadow-custom">
        <div class="card-body p-3">
            <form action="{{ $musicCategory ? route('admin.music-categories.update', $musicCategory) : route('admin.music-categories.store') }}" method="POST">
                @csrf
                @if($musicCategory)
                    @method('PUT')
                @endif
                
                <div class="row g-3">
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label for="name" class="form-label">
                                <i class="fas fa-tag me-1"></i>Nome da Categoria
                            </label>
                            <input type="text" class="form-control @error('name') is-invalid @enderror" 
                                   id="name" name="name" value="{{ old('name', $musicCategory->name ?? '') }}" 
                                   placeholder="ex: POP, Rock, Sertanejo" required>
                            @error('name')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                    </div>
                    
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label for="icon" class="form-label">
                                <i class="fas fa-icons me-1"></i>Ícone
                            </label>
                            <input type="text" class="form-control @error('icon') is-invalid @enderror" 
                                   id="icon" name="icon" value="{{ old('icon', $musicCategory->icon ?? 'fas fa-music') }}" 
                                   placeholder="ex: fas fa-music, fas fa-guitar">
                            <div class="form-text">
                                Use classes do FontAwesome (ex: fas fa-music)
                            </div>
                            @error('icon')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                    </div>
                </div>
                
                <div class="mb-3">
                    <label for="description" class="form-label">
                        <i class="fas fa-align-left me-1"></i>Descrição
                    </label>
                    <textarea class="form-control @error('description') is-invalid @enderror" 
                              id="description" name="description" rows="3" 
                              placeholder="Descreva a categoria musical...">{{ old('description', $musicCategory->description ?? '') }}</textarea>
                    @error('description')
                        <div class="invalid-feedback">{{ $message }}</div>
                    @enderror
                </div>
                
                <div class="row g-3">
                    <div class="col-md-4">
                        <div class="mb-3">
                            <label for="color" class="form-label">
                                <i class="fas fa-palette me-1"></i>Cor
                            </label>
                            <input type="color" class="form-control form-control-color @error('color') is-invalid @enderror" 
                                   id="color" name="color" value="{{ old('color', $musicCategory->color ?? '#6366f1') }}">
                            @error('color')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                    </div>
                    
                    <div class="col-md-4">
                        <div class="mb-3">
                            <label for="sort_order" class="form-label">
                                <i class="fas fa-sort me-1"></i>Ordem de Exibição
                            </label>
                            <input type="number" class="form-control @error('sort_order') is-invalid @enderror" 
                                   id="sort_order" name="sort_order" value="{{ old('sort_order', $musicCategory->sort_order ?? 0) }}" 
                                   min="0" placeholder="0">
                            @error('sort_order')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                    </div>
                    
                    @if(!$parent && !$musicCategory)
                        <div class="col-md-4">
                            <div class="mb-3">
                                <label for="parent_id" class="form-label">
                                    <i class="fas fa-sitemap me-1"></i>Gênero Principal
                                </label>
                                <select class="form-select @error('parent_id') is-invalid @enderror" 
                                        id="parent_id" name="parent_id">
                                    <option value="">Criar como gênero principal</option>
                                    @foreach($mainGenres as $mainGenre)
                                        <option value="{{ $mainGenre->id }}" {{ old('parent_id') == $mainGenre->id ? 'selected' : '' }}>
                                            {{ $mainGenre->name }}
                                        </option>
                                    @endforeach
                                </select>
                                <div class="form-text">
                                    Deixe vazio para criar um gênero principal
                                </div>
                                @error('parent_id')
                                    <div class="invalid-feedback">{{ $message }}</div>
                                @enderror
                            </div>
                        </div>
                    @endif
                </div>
                
                @if($musicCategory)
                    <div class="mb-3 form-check">
                        <input type="checkbox" class="form-check-input" id="is_active" name="is_active" value="1" 
                               {{ old('is_active', $musicCategory->is_active) ? 'checked' : '' }}>
                        <label class="form-check-label" for="is_active">
                            Categoria ativa (disponível para uso)
                        </label>
                    </div>
                @endif
                
                <div class="d-flex justify-content-between">
                    <a href="{{ route('admin.music-categories.index') }}" class="btn btn-secondary">
                        <i class="fas fa-arrow-left me-1"></i>Voltar
                    </a>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save me-1"></i>{{ $musicCategory ? 'Atualizar' : 'Salvar' }} Categoria
                    </button>
                </div>
            </form>
        </div>
    </div>
</div>

<script>
// Preview do ícone em tempo real
document.getElementById('icon').addEventListener('input', function() {
    const iconValue = this.value;
    const preview = document.getElementById('iconPreview');
    
    if (!preview) {
        const previewDiv = document.createElement('div');
        previewDiv.id = 'iconPreview';
        previewDiv.className = 'mt-2';
        previewDiv.innerHTML = '<small class="text-muted">Preview: </small>';
        this.parentNode.appendChild(previewDiv);
    }
    
    const previewElement = document.getElementById('iconPreview');
    if (iconValue) {
        previewElement.innerHTML = `<small class="text-muted">Preview: </small><i class="${iconValue}"></i>`;
    } else {
        previewElement.innerHTML = '<small class="text-muted">Preview: </small>';
    }
});

// Atualizar preview da cor
document.getElementById('color').addEventListener('change', function() {
    const colorValue = this.value;
    const preview = document.getElementById('colorPreview');
    
    if (!preview) {
        const previewDiv = document.createElement('div');
        previewDiv.id = 'colorPreview';
        previewDiv.className = 'mt-2';
        previewDiv.innerHTML = '<small class="text-muted">Preview: </small>';
        this.parentNode.appendChild(previewDiv);
    }
    
    const previewElement = document.getElementById('colorPreview');
    previewElement.innerHTML = `<small class="text-muted">Preview: </small><span class="badge" style="background-color: ${colorValue}; color: white;">Cor da categoria</span>`;
});
</script>
@endsection
