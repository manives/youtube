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
                    
                    <div class="col-md-4">
                        <div class="mb-3">
                            <label for="is_hybrid" class="form-label">
                                <i class="fas fa-layer-group me-1"></i>Tipo de Categoria
                            </label>
                            <div class="form-check">
                                <input type="checkbox" class="form-check-input" id="is_hybrid" name="is_hybrid" value="1" 
                                       {{ old('is_hybrid', $musicCategory->is_hybrid ?? false) ? 'checked' : '' }}>
                                <label class="form-check-label" for="is_hybrid">
                                    Gênero Híbrido (fusão de outros gêneros)
                                </label>
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- Campos específicos para híbridos -->
                <div id="hybrid-fields" style="display: none;">
                    <div class="row g-3">
                        <div class="col-md-6">
                            <div class="mb-3">
                                <label for="hybrid_base_categories" class="form-label">
                                    <i class="fas fa-layer-group me-1"></i>Gêneros Base
                                </label>
                                <select class="form-select @error('hybrid_base_categories') is-invalid @enderror" 
                                        id="hybrid_base_categories" name="hybrid_base_categories[]" multiple>
                                    @foreach($mainGenres as $mainGenre)
                                        <option value="{{ $mainGenre->name }}" 
                                                {{ in_array($mainGenre->name, old('hybrid_base_categories', $musicCategory->getHybridBaseCategories() ?? [])) ? 'selected' : '' }}>
                                            {{ $mainGenre->name }}
                                        </option>
                                    @endforeach
                                </select>
                                <div class="form-text">
                                    Selecione os gêneros que compõem este híbrido (múltipla seleção)
                                </div>
                                @error('hybrid_base_categories')
                                    <div class="invalid-feedback">{{ $message }}</div>
                                @enderror
                            </div>
                        </div>
                        
                        <div class="col-md-3">
                            <div class="mb-3">
                                <label for="hybrid_origin" class="form-label">
                                    <i class="fas fa-map-marker-alt me-1"></i>Origem
                                </label>
                                <select class="form-select @error('hybrid_origin') is-invalid @enderror" 
                                        id="hybrid_origin" name="hybrid_origin">
                                    <option value="">Selecione...</option>
                                    <option value="Fusão" {{ old('hybrid_origin', $musicCategory->hybrid_origin ?? '') == 'Fusão' ? 'selected' : '' }}>Fusão</option>
                                    <option value="Experimental" {{ old('hybrid_origin', $musicCategory->hybrid_origin ?? '') == 'Experimental' ? 'selected' : '' }}>Experimental</option>
                                    <option value="Regional" {{ old('hybrid_origin', $musicCategory->hybrid_origin ?? '') == 'Regional' ? 'selected' : '' }}>Regional</option>
                                    <option value="Retro" {{ old('hybrid_origin', $musicCategory->hybrid_origin ?? '') == 'Retro' ? 'selected' : '' }}>Retro</option>
                                </select>
                                @error('hybrid_origin')
                                    <div class="invalid-feedback">{{ $message }}</div>
                                @enderror
                            </div>
                        </div>
                        
                        <div class="col-md-3">
                            <div class="mb-3">
                                <label for="decade_origin" class="form-label">
                                    <i class="fas fa-calendar me-1"></i>Década de Origem
                                </label>
                                <select class="form-select @error('decade_origin') is-invalid @enderror" 
                                        id="decade_origin" name="decade_origin">
                                    <option value="">Selecione...</option>
                                    <option value="1900s" {{ old('decade_origin', $musicCategory->decade_origin ?? '') == '1900s' ? 'selected' : '' }}>1900s</option>
                                    <option value="1920s" {{ old('decade_origin', $musicCategory->decade_origin ?? '') == '1920s' ? 'selected' : '' }}>1920s</option>
                                    <option value="1950s" {{ old('decade_origin', $musicCategory->decade_origin ?? '') == '1950s' ? 'selected' : '' }}>1950s</option>
                                    <option value="1960s" {{ old('decade_origin', $musicCategory->decade_origin ?? '') == '1960s' ? 'selected' : '' }}>1960s</option>
                                    <option value="1970s" {{ old('decade_origin', $musicCategory->decade_origin ?? '') == '1970s' ? 'selected' : '' }}>1970s</option>
                                    <option value="1980s" {{ old('decade_origin', $musicCategory->decade_origin ?? '') == '1980s' ? 'selected' : '' }}>1980s</option>
                                    <option value="1990s" {{ old('decade_origin', $musicCategory->decade_origin ?? '') == '1990s' ? 'selected' : '' }}>1990s</option>
                                    <option value="2000s" {{ old('decade_origin', $musicCategory->decade_origin ?? '') == '2000s' ? 'selected' : '' }}>2000s</option>
                                    <option value="2010s" {{ old('decade_origin', $musicCategory->decade_origin ?? '') == '2010s' ? 'selected' : '' }}>2010s</option>
                                    <option value="2020s" {{ old('decade_origin', $musicCategory->decade_origin ?? '') == '2020s' ? 'selected' : '' }}>2020s</option>
                                </select>
                                @error('decade_origin')
                                    <div class="invalid-feedback">{{ $message }}</div>
                                @enderror
                            </div>
                        </div>
                    </div>
                </div>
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

// Controle dos campos de híbrido
document.getElementById('is_hybrid').addEventListener('change', function() {
    const hybridFields = document.getElementById('hybrid-fields');
    if (this.checked) {
        hybridFields.style.display = 'block';
    } else {
        hybridFields.style.display = 'none';
    }
});

// Mostrar campos de híbrido se já estiver marcado
document.addEventListener('DOMContentLoaded', function() {
    const hybridCheckbox = document.getElementById('is_hybrid');
    const hybridFields = document.getElementById('hybrid-fields');
    
    if (hybridCheckbox.checked) {
        hybridFields.style.display = 'block';
    }
});
</script>
@endsection
