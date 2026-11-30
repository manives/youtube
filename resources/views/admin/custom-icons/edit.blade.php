@extends('layouts.app')

@section('title', 'Editar Ícone - ' . $customIcon->display_name)

@section('content')
<div class="container">
    <!-- Cabeçalho -->
    <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
            <h1 class="mb-0">Editar Ícone: {{ $customIcon->display_name }}</h1>
            <p class="text-muted mb-0">Modifique as informações do ícone</p>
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
                    <form action="{{ route('admin.custom-icons.update', $customIcon) }}" method="POST">
                        @csrf
                        @method('PUT')
                        
                        <div class="row">
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label for="name" class="form-label">
                                        <i class="fas fa-tag me-1"></i>Nome Único do Ícone
                                    </label>
                                    <input type="text" class="form-control @error('name') is-invalid @enderror" 
                                           id="name" name="name" value="{{ old('name', $customIcon->name) }}" 
                                           placeholder="ex: music-custom-guitar" required>
                                    <div class="form-text">
                                        Use apenas letras minúsculas, números e hífens. Será usado como ID do ícone.
                                    </div>
                                    @error('name')
                                        <div class="invalid-feedback">{{ $message }}</div>
                                    @enderror
                                </div>
                            </div>
                            
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label for="display_name" class="form-label">
                                        <i class="fas fa-eye me-1"></i>Nome para Exibição
                                    </label>
                                    <input type="text" class="form-control @error('display_name') is-invalid @enderror" 
                                           id="display_name" name="display_name" value="{{ old('display_name', $customIcon->display_name) }}" 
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
                                    <label for="category" class="form-label">
                                        <i class="fas fa-folder me-1"></i>Categoria
                                    </label>
                                    <select class="form-select @error('category') is-invalid @enderror" 
                                            id="category" name="category" required>
                                        <option value="">Selecione uma categoria</option>
                                        <option value="custom" {{ old('category', $customIcon->category) == 'custom' ? 'selected' : '' }}>Personalizado</option>
                                        <option value="music" {{ old('category', $customIcon->category) == 'music' ? 'selected' : '' }}>Música</option>
                                        <option value="interface" {{ old('category', $customIcon->category) == 'interface' ? 'selected' : '' }}>Interface</option>
                                        <option value="business" {{ old('category', $customIcon->category) == 'business' ? 'selected' : '' }}>Negócios</option>
                                        <option value="social" {{ old('category', $customIcon->category) == 'social' ? 'selected' : '' }}>Social</option>
                                        <option value="technology" {{ old('category', $customIcon->category) == 'technology' ? 'selected' : '' }}>Tecnologia</option>
                                        @foreach($categories as $category)
                                            @if(!in_array($category, ['custom', 'music', 'interface', 'business', 'social', 'technology']))
                                                <option value="{{ $category }}" {{ old('category', $customIcon->category) == $category ? 'selected' : '' }}>
                                                    {{ ucfirst($category) }}
                                                </option>
                                            @endif
                                        @endforeach
                                    </select>
                                    @error('category')
                                        <div class="invalid-feedback">{{ $message }}</div>
                                    @enderror
                                </div>
                            </div>
                            
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label for="tags" class="form-label">
                                        <i class="fas fa-tags me-1"></i>Tags (separadas por vírgula)
                                    </label>
                                    <input type="text" class="form-control @error('tags') is-invalid @enderror" 
                                           id="tags" name="tags" value="{{ old('tags', is_array($customIcon->tags) ? implode(', ', $customIcon->tags) : $customIcon->tags) }}" 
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
                                      placeholder="Descreva o ícone...">{{ old('description', $customIcon->description) }}</textarea>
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
                                      placeholder="Cole aqui o código SVG completo..." required>{{ old('svg_content', $customIcon->svg_content) }}</textarea>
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
                                    {!! $customIcon->svg_content !!}
                                </div>
                            </div>
                        </div>
                        
                        <div class="mb-3 form-check">
                            <input type="checkbox" class="form-check-input" id="is_active" name="is_active" value="1" 
                                   {{ old('is_active', $customIcon->is_active) ? 'checked' : '' }}>
                            <label class="form-check-label" for="is_active">
                                Ícone ativo (disponível para uso)
                            </label>
                        </div>
                        
                        <div class="d-flex justify-content-between">
                            <div>
                                <a href="{{ route('admin.custom-icons.show', $customIcon) }}" class="btn btn-info">
                                    <i class="fas fa-eye me-1"></i>Visualizar
                                </a>
                                <a href="{{ route('admin.custom-icons.index') }}" class="btn btn-secondary">
                                    <i class="fas fa-arrow-left me-1"></i>Voltar
                                </a>
                            </div>
                            <button type="submit" class="btn btn-primary">
                                <i class="fas fa-save me-1"></i>Atualizar Ícone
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
