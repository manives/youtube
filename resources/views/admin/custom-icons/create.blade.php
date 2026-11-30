@extends('layouts.app')

@section('title', 'Adicionar Ícone Personalizado')

@section('content')
<div class="container">
    <!-- Cabeçalho -->
    <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
            <h1 class="mb-0">Adicionar Ícone Personalizado</h1>
            <p class="text-muted mb-0">Crie um novo ícone SVG para sua biblioteca</p>
        </div>
        <div class="d-flex gap-2">
            <a href="{{ route('admin.custom-icons.index') }}" class="btn btn-outline-secondary btn-sm">
                <i class="fas fa-arrow-left me-1"></i>Voltar
            </a>
        </div>
    </div>

    <!-- Card principal -->
    <div class="card border-0 shadow-sm card-shadow-custom">
        <div class="card-body p-3">
                    <form action="{{ route('admin.custom-icons.store') }}" method="POST">
                        @csrf
                        
                        <div class="row g-3">
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label for="name" class="form-label small">
                                        <i class="fas fa-tag me-1"></i>Nome Único do Ícone
                                    </label>
                                    <input type="text" class="form-control form-control-sm @error('name') is-invalid @enderror" 
                                           id="name" name="name" value="{{ old('name') }}" 
                                           placeholder="ex: music-custom-guitar" required>
                                    <div class="form-text small">
                                        Use apenas letras minúsculas, números e hífens.
                                    </div>
                                    @error('name')
                                        <div class="invalid-feedback">{{ $message }}</div>
                                    @enderror
                                </div>
                            </div>
                            
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label for="display_name" class="form-label small">
                                        <i class="fas fa-eye me-1"></i>Nome para Exibição
                                    </label>
                                    <input type="text" class="form-control form-control-sm @error('display_name') is-invalid @enderror" 
                                           id="display_name" name="display_name" value="{{ old('display_name') }}" 
                                           placeholder="ex: Guitarra Personalizada" required>
                                    @error('display_name')
                                        <div class="invalid-feedback">{{ $message }}</div>
                                    @enderror
                                </div>
                            </div>
                        </div>
                        
                        <div class="row">
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label class="form-label">
                                        <i class="fas fa-folder me-1"></i>Categorias
                                    </label>
                                    <div class="border rounded p-3" style="max-height: 200px; overflow-y: auto;">
                                        <div class="form-check">
                                            <input class="form-check-input" type="checkbox" id="selectAll" onchange="toggleAllCategories()">
                                            <label class="form-check-label fw-bold" for="selectAll">
                                                Selecionar Todas
                                            </label>
                                        </div>
                                        <hr class="my-2">
                                        @foreach($iconCategories as $category)
                                            <div class="form-check">
                                                <input class="form-check-input category-checkbox" type="checkbox" 
                                                       id="category_{{ $category->id }}" 
                                                       name="categories[]" 
                                                       value="{{ $category->name }}"
                                                       {{ in_array($category->name, old('categories', [])) ? 'checked' : '' }}>
                                                <label class="form-check-label" for="category_{{ $category->id }}">
                                                    <span class="badge me-2" style="background-color: {{ $category->color }};">
                                                        {{ $category->name }}
                                                    </span>
                                                    <small class="text-muted">{{ $category->description }}</small>
                                                </label>
                                            </div>
                                        @endforeach
                                    </div>
                                    <div class="form-text">
                                        Selecione uma ou mais categorias para o ícone.
                                    </div>
                                    @error('categories')
                                        <div class="invalid-feedback d-block">{{ $message }}</div>
                                    @enderror
                                </div>
                            </div>
                            
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label for="tags" class="form-label">
                                        <i class="fas fa-tags me-1"></i>Tags (separadas por vírgula)
                                    </label>
                                    <input type="text" class="form-control @error('tags') is-invalid @enderror" 
                                           id="tags" name="tags" value="{{ old('tags') }}" 
                                           placeholder="ex: guitarra, instrumento, música">
                                    <div class="form-text">
                                        Use tags para facilitar a busca do ícone.
                                    </div>
                                    @error('tags')
                                        <div class="invalid-feedback">{{ $message }}</div>
                                    @enderror
                                </div>
                            </div>
                        </div>
                        
                        <div class="mb-3">
                            <label for="description" class="form-label">
                                <i class="fas fa-align-left me-1"></i>Descrição (opcional)
                            </label>
                            <textarea class="form-control @error('description') is-invalid @enderror" 
                                      id="description" name="description" rows="3" 
                                      placeholder="Descreva o ícone...">{{ old('description') }}</textarea>
                            @error('description')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                        
                        <div class="mb-4">
                            <label for="svg_content" class="form-label">
                                <i class="fas fa-code me-1"></i>Código SVG
                            </label>
                            <textarea class="form-control @error('svg_content') is-invalid @enderror" 
                                      id="svg_content" name="svg_content" rows="10" 
                                      placeholder="Cole aqui o código SVG completo..." required>{{ old('svg_content') }}</textarea>
                            <div class="form-text">
                                Cole o código SVG completo. O ícone será renderizado automaticamente.
                            </div>
                            @error('svg_content')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                        
                        <!-- Preview do ícone -->
                        <div class="mb-4">
                            <label class="form-label">
                                <i class="fas fa-eye me-1"></i>Preview do Ícone
                            </label>
                            <div class="border rounded p-3 text-center" style="min-height: 100px; background-color: #f8f9fa;">
                                <div id="svgPreview">
                                    <p class="text-muted">Digite o código SVG acima para ver o preview</p>
                                </div>
                            </div>
                        </div>
                        
                        <div class="mb-3 form-check">
                            <input type="checkbox" class="form-check-input" id="is_active" name="is_active" value="1" 
                                   {{ old('is_active', true) ? 'checked' : '' }}>
                            <label class="form-check-label" for="is_active">
                                Ícone ativo (disponível para uso)
                            </label>
                        </div>
                        
                        <div class="d-flex justify-content-between">
                            <a href="{{ route('admin.custom-icons.index') }}" class="btn btn-secondary">
                                <i class="fas fa-arrow-left me-1"></i>Voltar
                            </a>
                            <button type="submit" class="btn btn-primary">
                                <i class="fas fa-save me-1"></i>Salvar Ícone
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    </div>
</div>

<script>
// Preview do SVG em tempo real
document.getElementById('svg_content').addEventListener('input', function() {
    const svgContent = this.value;
    const preview = document.getElementById('svgPreview');
    
    if (svgContent.trim()) {
        preview.innerHTML = svgContent;
    } else {
        preview.innerHTML = '<p class="text-muted">Digite o código SVG acima para ver o preview</p>';
    }
});

// Função para selecionar/deselecionar todas as categorias
function toggleAllCategories() {
    const selectAll = document.getElementById('selectAll');
    const checkboxes = document.querySelectorAll('.category-checkbox');
    
    checkboxes.forEach(checkbox => {
        checkbox.checked = selectAll.checked;
    });
}

// Função para atualizar o estado do "Selecionar Todas"
function updateSelectAllState() {
    const checkboxes = document.querySelectorAll('.category-checkbox');
    const selectAll = document.getElementById('selectAll');
    const checkedCount = document.querySelectorAll('.category-checkbox:checked').length;
    
    if (checkedCount === 0) {
        selectAll.indeterminate = false;
        selectAll.checked = false;
    } else if (checkedCount === checkboxes.length) {
        selectAll.indeterminate = false;
        selectAll.checked = true;
    } else {
        selectAll.indeterminate = true;
        selectAll.checked = false;
    }
}

// Adicionar event listeners aos checkboxes
document.addEventListener('DOMContentLoaded', function() {
    const checkboxes = document.querySelectorAll('.category-checkbox');
    
    checkboxes.forEach(checkbox => {
        checkbox.addEventListener('change', updateSelectAllState);
    });
    
    // Atualizar estado inicial
    updateSelectAllState();
});

// Validação do formulário
document.querySelector('form').addEventListener('submit', function(e) {
    const checkedCategories = document.querySelectorAll('.category-checkbox:checked');
    
    if (checkedCategories.length === 0) {
        e.preventDefault();
        Swal.fire({
            icon: 'warning',
            title: 'Categoria obrigatória',
            text: 'Por favor, selecione pelo menos uma categoria para o ícone.',
            confirmButtonText: 'OK'
        });
        return false;
    }
});

// Auto-gerar nome baseado no display_name
document.getElementById('display_name').addEventListener('input', function() {
    const displayName = this.value;
    const nameField = document.getElementById('name');
    
    if (!nameField.value) {
        const generatedName = displayName
            .toLowerCase()
            .replace(/[^a-z0-9\s]/g, '')
            .replace(/\s+/g, '-')
            .replace(/^-+|-+$/g, '');
        
        nameField.value = 'music-custom-' + generatedName;
    }
});

// Validação do SVG
document.querySelector('form').addEventListener('submit', function(e) {
    const svgContent = document.getElementById('svg_content').value;
    
    if (!svgContent.includes('<svg') || !svgContent.includes('</svg>')) {
        e.preventDefault();
        Swal.fire({
            icon: 'error',
            title: 'Código SVG inválido',
            html: 'Por favor, insira um código SVG válido que contenha as tags <code>&lt;svg&gt;</code> e <code>&lt;/svg&gt;</code>',
            confirmButtonText: 'OK'
        });
        return false;
    }
});
</script>
@endsection
