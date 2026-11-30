@extends('layouts.app')

@section('title', 'Visualizar Ícone - ' . $customIcon->display_name)

<style>
.icon-size-preview {
    display: flex;
    justify-content: center;
    align-items: center;
    height: 40px;
}

.icon-size-preview svg {
    max-width: 100%;
    max-height: 100%;
    display: block;
}

/* Forçar redimensionamento dos SVGs */
.icon-size-16 svg {
    width: 16px !important;
    height: 16px !important;
    max-width: 16px !important;
    max-height: 16px !important;
}

.icon-size-24 svg {
    width: 24px !important;
    height: 24px !important;
    max-width: 24px !important;
    max-height: 24px !important;
}

.icon-size-32 svg {
    width: 32px !important;
    height: 32px !important;
    max-width: 32px !important;
    max-height: 32px !important;
}

/* Garantir que os atributos width e height sejam sobrescritos */
.icon-size-preview svg[width],
.icon-size-preview svg[height] {
    width: inherit !important;
    height: inherit !important;
}
</style>

@section('content')
<div class="container">
    <!-- Cabeçalho -->
    <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
            <h1 class="mb-0">{{ $customIcon->display_name }}</h1>
            <p class="text-muted mb-0">Detalhes do ícone personalizado</p>
        </div>
        <div class="d-flex gap-2">
            <a href="{{ route('admin.custom-icons.edit', $customIcon) }}" class="btn btn-warning btn-sm">
                <i class="fas fa-edit me-1"></i>Editar
            </a>
            <a href="{{ route('admin.custom-icons.index') }}" class="btn btn-outline-secondary btn-sm">
                <i class="fas fa-arrow-left me-1"></i>Voltar
            </a>
        </div>
    </div>

    <!-- Card principal -->
    <div class="card border-0 shadow-sm card-shadow-custom">
        <div class="card-body p-3">
                    <div class="row g-3">
                        <div class="col-md-6">
                            <h6 class="text-muted mb-3">Informações do Ícone</h6>
                            <table class="table table-borderless table-sm table-admin-vertical">
                                <tr>
                                    <td class="small text-muted">Nome Único:</td>
                                    <td><code class="small">{{ $customIcon->name }}</code></td>
                                </tr>
                                <tr>
                                    <td class="small text-muted">Nome para Exibição:</td>
                                    <td class="small">{{ $customIcon->display_name }}</td>
                                </tr>
                                <tr>
                                    <td class="small text-muted">Categoria:</td>
                                    <td><span class="badge bg-primary small">{{ ucfirst($customIcon->category) }}</span></td>
                                </tr>
                                <tr>
                                    <td class="small text-muted">Status:</td>
                                    <td>
                                        @if($customIcon->is_active)
                                            <span class="badge bg-success small">Ativo</span>
                                        @else
                                            <span class="badge bg-secondary small">Inativo</span>
                                        @endif
                                    </td>
                                </tr>
                                <tr>
                                    <td class="small text-muted">Criado em:</td>
                                    <td class="small">{{ $customIcon->created_at->format('d/m/Y H:i') }}</td>
                                </tr>
                                <tr>
                                    <td class="small text-muted">Atualizado em:</td>
                                    <td class="small">{{ $customIcon->updated_at->format('d/m/Y H:i') }}</td>
                                </tr>
                            </table>
                            
                            @if($customIcon->description)
                                <h6 class="text-muted mb-2">Descrição</h6>
                                <p class="small">{{ $customIcon->description }}</p>
                            @endif
                            
                            @if($customIcon->tags && count($customIcon->tags) > 0)
                                <h6 class="text-muted mb-2">Tags</h6>
                                <div>
                                    @foreach($customIcon->tags as $tag)
                                        <span class="badge bg-secondary me-1 small">{{ $tag }}</span>
                                    @endforeach
                                </div>
                            @endif
                        </div>
                        
                        <div class="col-md-6">
                            <h6 class="text-muted mb-3">Preview do Ícone</h6>
                            <div class="text-center p-4 border rounded bg-light">
                                <div class="mb-3" style="font-size: 4rem;">
                                    {!! $customIcon->svg_content !!}
                                </div>
                                <p class="small text-muted mb-0">{{ $customIcon->display_name }}</p>
                            </div>
                            
                            <h6 class="text-muted mb-2 mt-4">Tamanhos</h6>
                            <div class="row g-2">
                                <div class="col-4 text-center">
                                    <div class="p-2 border rounded">
                                        <div class="icon-size-preview icon-size-16">
                                            {!! $customIcon->svg_content !!}
                                        </div>
                                        <small class="text-muted">16px</small>
                                    </div>
                                </div>
                                <div class="col-4 text-center">
                                    <div class="p-2 border rounded">
                                        <div class="icon-size-preview icon-size-24">
                                            {!! $customIcon->svg_content !!}
                                        </div>
                                        <small class="text-muted">24px</small>
                                    </div>
                                </div>
                                <div class="col-4 text-center">
                                    <div class="p-2 border rounded">
                                        <div class="icon-size-preview icon-size-32">
                                            {!! $customIcon->svg_content !!}
                                        </div>
                                        <small class="text-muted">32px</small>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="row mt-4">
                        <div class="col-12">
                            <h6 class="text-muted mb-2">Código SVG</h6>
                            <pre class="bg-light p-3 rounded small"><code>{{ $customIcon->svg_content }}</code></pre>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>
@endsection