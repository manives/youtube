@extends('layouts.app')

@section('title', 'Configurações - ' . $project->name)

@section('content')
<div class="container-fluid">
    <div class="row">
        <div class="col-12">
            <div class="page-title-box">
                <div class="page-title-right">
                    <ol class="breadcrumb m-0">
                        <li class="breadcrumb-item"><a href="{{ route('admin.dashboard') }}">Dashboard</a></li>
                        <li class="breadcrumb-item"><a href="{{ route('admin.project-settings.index') }}">Configurações de Projetos</a></li>
                        <li class="breadcrumb-item active">{{ $project->name }}</li>
                    </ol>
                </div>
                <h4 class="page-title">
                    <i class="fas fa-cog me-2"></i>Configurações - {{ $project->name }}
                </h4>
            </div>
        </div>
    </div>

    <div class="row">
        <!-- Informações Gerais -->
        <div class="col-lg-4">
            <div class="card card-shadow-custom">
                <div class="card-header">
                    <h5 class="card-title mb-0">
                        <i class="fas fa-info-circle me-2"></i>Informações Gerais
                    </h5>
                </div>
                <div class="card-body">
                    <div class="text-center mb-3">
                        @if($project->logo)
                            <img src="{{ asset('storage/' . $project->logo) }}" 
                                 alt="{{ $project->name }}" 
                                 class="img-fluid rounded" 
                                 style="max-height: 150px;">
                        @else
                            <div class="bg-primary rounded d-flex align-items-center justify-content-center mx-auto" 
                                 style="width: 150px; height: 150px;">
                                <i class="fas fa-music fa-3x text-white"></i>
                            </div>
                        @endif
                    </div>
                    
                    <h6 class="mb-1">Nome do Projeto</h6>
                    <p class="text-muted mb-3">{{ $project->name }}</p>
                    
                    <h6 class="mb-1">Slug</h6>
                    <p class="text-muted mb-3"><code>{{ $project->slug }}</code></p>
                    
                    <h6 class="mb-1">Descrição</h6>
                    <p class="text-muted mb-3">{{ $project->description ?? 'Sem descrição' }}</p>
                    
                    <h6 class="mb-1">Status</h6>
                    <p class="mb-3">
                        @if($project->active)
                            <span class="badge bg-success">Ativo</span>
                        @else
                            <span class="badge bg-danger">Inativo</span>
                        @endif
                    </p>
                    
                    <h6 class="mb-1">Landing Personalizada</h6>
                    <p class="mb-3">
                        @if($project->custom_landing_enabled)
                            <span class="badge bg-primary">Habilitada</span>
                        @else
                            <span class="badge bg-secondary">Desabilitada</span>
                        @endif
                    </p>
                </div>
            </div>
        </div>

        <!-- Configurações Visuais -->
        <div class="col-lg-8">
            <div class="card card-shadow-custom">
                <div class="card-header">
                    <h5 class="card-title mb-0">
                        <i class="fas fa-palette me-2"></i>Configurações Visuais
                    </h5>
                </div>
                <div class="card-body">
                    <div class="row">
                        <div class="col-md-6">
                            <h6 class="mb-3">Biblioteca de Ícones</h6>
                            <div class="mb-3">
                                <label class="form-label">Biblioteca Atual</label>
                                <div class="d-flex align-items-center">
                                    <div class="badge bg-primary me-2">
                                        @switch($project->icon_library ?? 'fontawesome')
                                            @case('fontawesome')
                                                FontAwesome 7.0.0
                                                @break
                                            @case('lucide')
                                                Lucide Icons
                                                @break
                                            @case('tabler')
                                                Tabler Icons
                                                @break
                                            @default
                                                FontAwesome 7.0.0 (Padrão)
                                        @endswitch
                                    </div>
                                </div>
                                <small class="text-muted">
                                    @switch($project->icon_library ?? 'fontawesome')
                                        @case('fontawesome')
                                            Biblioteca tradicional com mais de 2000 ícones
                                            @break
                                        @case('lucide')
                                            Ícones minimalistas e modernos
                                            @break
                                        @case('tabler')
                                            Ícones consistentes e profissionais
                                            @break
                                        @default
                                            Biblioteca padrão do sistema
                                    @endswitch
                                </small>
                            </div>
                        </div>
                        <div class="col-md-6">
                            <h6 class="mb-3">Cores do Projeto</h6>
                            <div class="mb-3">
                                <label class="form-label">Cor Primária</label>
                                <div class="d-flex align-items-center">
                                    <div class="color-preview me-2" 
                                         style="width: 30px; height: 30px; background-color: {{ $project->primary_color ?? '#6366f1' }}; border-radius: 4px;"></div>
                                    <code>{{ $project->primary_color ?? '#6366f1' }}</code>
                                </div>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Cor Secundária</label>
                                <div class="d-flex align-items-center">
                                    <div class="color-preview me-2" 
                                         style="width: 30px; height: 30px; background-color: {{ $project->secondary_color ?? '#8b5cf6' }}; border-radius: 4px;"></div>
                                    <code>{{ $project->secondary_color ?? '#8b5cf6' }}</code>
                                </div>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Cor de Destaque</label>
                                <div class="d-flex align-items-center">
                                    <div class="color-preview me-2" 
                                         style="width: 30px; height: 30px; background-color: {{ $project->accent_color ?? '#f59e0b' }}; border-radius: 4px;"></div>
                                    <code>{{ $project->accent_color ?? '#f59e0b' }}</code>
                                </div>
                            </div>
                        </div>
                        <div class="col-md-6">
                            <h6 class="mb-3">Banner</h6>
                            @if($project->banner)
                                <img src="{{ asset('storage/' . $project->banner) }}" 
                                     alt="Banner" 
                                     class="img-fluid rounded mb-3">
                                
                                <!-- Configurações do Overlay -->
                                <div class="mt-3">
                                    <h6 class="mb-2">Configurações do Overlay</h6>
                                    <div class="mb-2">
                                        <label class="form-label small">Cor do Overlay</label>
                                        <div class="d-flex align-items-center">
                                            <div class="color-preview me-2" 
                                                 style="width: 20px; height: 20px; background-color: {{ $project->banner_overlay_color ?? '#6A3ABF' }}; border-radius: 3px;"></div>
                                            <code class="small">{{ $project->banner_overlay_color ?? '#6A3ABF' }}</code>
                                        </div>
                                    </div>
                                    <div class="mb-2">
                                        <label class="form-label small">Opacidade</label>
                                        <p class="text-muted small mb-0">{{ $project->banner_overlay_opacity ?? 70 }}%</p>
                                    </div>
                                </div>
                            @else
                                <div class="bg-light rounded p-4 text-center mb-3">
                                    <i class="fas fa-image fa-2x text-muted mb-2"></i>
                                    <p class="text-muted mb-0">Nenhum banner definido</p>
                                </div>
                            @endif
                        </div>
                    </div>
                </div>
            </div>

            <!-- Configurações do Menu -->
            <div class="card mt-3 card-shadow-custom">
                <div class="card-header">
                    <h5 class="card-title mb-0">
                        <i class="fas fa-bars me-2"></i>Configurações do Menu
                    </h5>
                </div>
                <div class="card-body">
                    <div class="row">
                        <div class="col-md-6">
                            <h6 class="mb-3">Estados do Menu</h6>
                            
                            <!-- Estado Hover -->
                            <div class="mb-3">
                                <label class="form-label">Estado Hover</label>
                                <div class="mb-1">
                                    <div class="small text-muted d-flex align-items-center mb-1">
                                        <span class="color-mini-preview me-1" 
                                              style="width: 12px; height: 12px; background-color: {{ $project->menu_hover_color ?? '#d7eece' }}; border-radius: 2px; border: 1px solid #ccc; display: inline-block;"></span>
                                        Fundo: <code>{{ $project->menu_hover_color ?? '#d7eece' }}</code>
                                    </div>
                                    <div class="small text-muted d-flex align-items-center">
                                        <span class="color-mini-preview me-1" 
                                              style="width: 12px; height: 12px; background-color: {{ $project->menu_hover_text_color ?? '#1f2937' }}; border-radius: 2px; border: 1px solid #ccc; display: inline-block;"></span>
                                        Texto: <code>{{ $project->menu_hover_text_color ?? '#1f2937' }}</code>
                                    </div>
                                </div>
                                <div class="small text-muted">Quando o mouse passa sobre o item</div>
                            </div>

                            <!-- Estado Active -->
                            <div class="mb-3">
                                <label class="form-label">Estado Ativo</label>
                                <div class="mb-1">
                                    <div class="small text-muted d-flex align-items-center mb-1">
                                        <span class="color-mini-preview me-1" 
                                              style="width: 12px; height: 12px; background-color: {{ $project->menu_active_color ?? '#d7eece' }}; border-radius: 2px; border: 1px solid #ccc; display: inline-block;"></span>
                                        Fundo: <code>{{ $project->menu_active_color ?? '#d7eece' }}</code>
                                    </div>
                                    <div class="small text-muted d-flex align-items-center">
                                        <span class="color-mini-preview me-1" 
                                              style="width: 12px; height: 12px; background-color: {{ $project->menu_active_text_color ?? '#1f2937' }}; border-radius: 2px; border: 1px solid #ccc; display: inline-block;"></span>
                                        Texto: <code>{{ $project->menu_active_text_color ?? '#1f2937' }}</code>
                                    </div>
                                </div>
                                <div class="small text-muted">Para a página atual</div>
                            </div>

                            <!-- Estado Focus -->
                            <div class="mb-3">
                                <label class="form-label">Estado Focus</label>
                                <div class="mb-1">
                                    <div class="small text-muted d-flex align-items-center mb-1">
                                        <span class="color-mini-preview me-1" 
                                              style="width: 12px; height: 12px; background-color: {{ $project->menu_focus_color ?? '#e8f5e8' }}; border-radius: 2px; border: 1px solid #ccc; display: inline-block;"></span>
                                        Fundo: <code>{{ $project->menu_focus_color ?? '#e8f5e8' }}</code>
                                    </div>
                                    <div class="small text-muted d-flex align-items-center mb-1">
                                        <span class="color-mini-preview me-1" 
                                              style="width: 12px; height: 12px; background-color: {{ $project->menu_focus_text_color ?? '#1f2937' }}; border-radius: 2px; border: 1px solid #ccc; display: inline-block;"></span>
                                        Texto: <code>{{ $project->menu_focus_text_color ?? '#1f2937' }}</code>
                                    </div>
                                    <div class="small text-muted d-flex align-items-center">
                                        <span class="color-mini-preview me-1" 
                                              style="width: 12px; height: 12px; background-color: {{ $project->menu_focus_outline_color ?? '#10b981' }}; border-radius: 2px; border: 1px solid #ccc; display: inline-block;"></span>
                                        Borda: <code>{{ $project->menu_focus_outline_color ?? '#10b981' }}</code>
                                    </div>
                                </div>
                                <div class="small text-muted">Para acessibilidade (navegação por teclado)</div>
                            </div>
                        </div>
                        
                        <div class="col-md-6">
                            <h6 class="mb-3">Estados Especiais</h6>
                            
                            <!-- Estado Visited -->
                            <div class="mb-3">
                                <label class="form-label">Estado Visitado</label>
                                <div class="mb-1">
                                    <div class="small text-muted d-flex align-items-center">
                                        <span class="color-mini-preview me-1" 
                                              style="width: 12px; height: 12px; background-color: {{ $project->menu_visited_color ?? '#6b7280' }}; border-radius: 2px; border: 1px solid #ccc; display: inline-block;"></span>
                                        Texto: <code>{{ $project->menu_visited_color ?? '#6b7280' }}</code>
                                    </div>
                                </div>
                                <div class="small text-muted">Para links já visitados</div>
                            </div>

                            <!-- Estado Disabled -->
                            <div class="mb-3">
                                <label class="form-label">Estado Desabilitado</label>
                                <div class="mb-1">
                                    <div class="small text-muted d-flex align-items-center mb-1">
                                        <span class="color-mini-preview me-1" 
                                              style="width: 12px; height: 12px; background-color: {{ $project->menu_disabled_color ?? '#f3f4f6' }}; border-radius: 2px; border: 1px solid #ccc; display: inline-block;"></span>
                                        Fundo: <code>{{ $project->menu_disabled_color ?? '#f3f4f6' }}</code>
                                    </div>
                                    <div class="small text-muted d-flex align-items-center">
                                        <span class="color-mini-preview me-1" 
                                              style="width: 12px; height: 12px; background-color: {{ $project->menu_disabled_text_color ?? '#9ca3af' }}; border-radius: 2px; border: 1px solid #ccc; display: inline-block;"></span>
                                        Texto: <code>{{ $project->menu_disabled_text_color ?? '#9ca3af' }}</code>
                                    </div>
                                </div>
                                <div class="small text-muted">Para itens desabilitados</div>
                            </div>
                            
                            <!-- Resumo de Todos os Campos -->
                            <div class="mt-4">
                                <h6 class="mb-3">Resumo Completo</h6>
                                <div class="p-3 bg-light rounded">
                                    <div class="row">
                                        <div class="col-6">
                                            <strong>Hover:</strong><br>
                                            <small class="d-flex align-items-center">
                                                <span class="color-mini-preview me-1" 
                                                      style="width: 10px; height: 10px; background-color: {{ $project->menu_hover_color ?? '#d7eece' }}; border-radius: 2px; border: 1px solid #ccc; display: inline-block;"></span>
                                                Fundo: <code>{{ $project->menu_hover_color ?? '#d7eece' }}</code>
                                            </small><br>
                                            <small class="d-flex align-items-center">
                                                <span class="color-mini-preview me-1" 
                                                      style="width: 10px; height: 10px; background-color: {{ $project->menu_hover_text_color ?? '#1f2937' }}; border-radius: 2px; border: 1px solid #ccc; display: inline-block;"></span>
                                                Texto: <code>{{ $project->menu_hover_text_color ?? '#1f2937' }}</code>
                                            </small>
                                        </div>
                                        <div class="col-6">
                                            <strong>Ativo:</strong><br>
                                            <small class="d-flex align-items-center">
                                                <span class="color-mini-preview me-1" 
                                                      style="width: 10px; height: 10px; background-color: {{ $project->menu_active_color ?? '#d7eece' }}; border-radius: 2px; border: 1px solid #ccc; display: inline-block;"></span>
                                                Fundo: <code>{{ $project->menu_active_color ?? '#d7eece' }}</code>
                                            </small><br>
                                            <small class="d-flex align-items-center">
                                                <span class="color-mini-preview me-1" 
                                                      style="width: 10px; height: 10px; background-color: {{ $project->menu_active_text_color ?? '#1f2937' }}; border-radius: 2px; border: 1px solid #ccc; display: inline-block;"></span>
                                                Texto: <code>{{ $project->menu_active_text_color ?? '#1f2937' }}</code>
                                            </small>
                                        </div>
                                    </div>
                                    <div class="row mt-2">
                                        <div class="col-6">
                                            <strong>Focus:</strong><br>
                                            <small class="d-flex align-items-center">
                                                <span class="color-mini-preview me-1" 
                                                      style="width: 10px; height: 10px; background-color: {{ $project->menu_focus_color ?? '#e8f5e8' }}; border-radius: 2px; border: 1px solid #ccc; display: inline-block;"></span>
                                                Fundo: <code>{{ $project->menu_focus_color ?? '#e8f5e8' }}</code>
                                            </small><br>
                                            <small class="d-flex align-items-center">
                                                <span class="color-mini-preview me-1" 
                                                      style="width: 10px; height: 10px; background-color: {{ $project->menu_focus_text_color ?? '#1f2937' }}; border-radius: 2px; border: 1px solid #ccc; display: inline-block;"></span>
                                                Texto: <code>{{ $project->menu_focus_text_color ?? '#1f2937' }}</code>
                                            </small><br>
                                            <small class="d-flex align-items-center">
                                                <span class="color-mini-preview me-1" 
                                                      style="width: 10px; height: 10px; background-color: {{ $project->menu_focus_outline_color ?? '#10b981' }}; border-radius: 2px; border: 1px solid #ccc; display: inline-block;"></span>
                                                Borda: <code>{{ $project->menu_focus_outline_color ?? '#10b981' }}</code>
                                            </small>
                                        </div>
                                        <div class="col-6">
                                            <strong>Especiais:</strong><br>
                                            <small class="d-flex align-items-center">
                                                <span class="color-mini-preview me-1" 
                                                      style="width: 10px; height: 10px; background-color: {{ $project->menu_visited_color ?? '#6b7280' }}; border-radius: 2px; border: 1px solid #ccc; display: inline-block;"></span>
                                                Visitado: <code>{{ $project->menu_visited_color ?? '#6b7280' }}</code>
                                            </small><br>
                                            <small class="d-flex align-items-center">
                                                <span class="color-mini-preview me-1" 
                                                      style="width: 10px; height: 10px; background-color: {{ $project->menu_disabled_color ?? '#f3f4f6' }}; border-radius: 2px; border: 1px solid #ccc; display: inline-block;"></span>
                                                Desabilitado: <code>{{ $project->menu_disabled_color ?? '#f3f4f6' }}</code>
                                            </small><br>
                                            <small class="d-flex align-items-center">
                                                <span class="color-mini-preview me-1" 
                                                      style="width: 10px; height: 10px; background-color: {{ $project->menu_disabled_text_color ?? '#9ca3af' }}; border-radius: 2px; border: 1px solid #ccc; display: inline-block;"></span>
                                                Desabilitado Texto: <code>{{ $project->menu_disabled_text_color ?? '#9ca3af' }}</code>
                                            </small>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <!-- Preview Visual -->
                            <div class="mt-4">
                                <h6 class="mb-3">Preview Visual</h6>
                                <div class="p-3 bg-light rounded">
                                    <div class="d-flex align-items-center mb-2">
                                        <span class="nav-link-preview me-2" 
                                              style="padding: 0.5rem 1rem; border-radius: 20px; background-color: {{ $project->menu_active_color ?? '#d7eece' }}; color: {{ $project->menu_active_text_color ?? '#1f2937' }}; font-weight: 600;">
                                            Início
                                        </span>
                                        <small class="text-muted">Ativo</small>
                                    </div>
                                    <div class="d-flex align-items-center mb-2">
                                        <span class="nav-link-preview me-2" 
                                              style="padding: 0.5rem 1rem; border-radius: 20px; background-color: transparent; color: #1f2937;">
                                            Sobre
                                        </span>
                                        <small class="text-muted">Normal</small>
                                    </div>
                                    <div class="d-flex align-items-center">
                                        <span class="nav-link-preview me-2" 
                                              style="padding: 0.5rem 1rem; border-radius: 20px; background-color: {{ $project->menu_hover_color ?? '#d7eece' }}; color: {{ $project->menu_hover_text_color ?? '#1f2937' }}; transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.15);">
                                            Músicas
                                        </span>
                                        <small class="text-muted">Hover</small>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Conteúdo da Landing Page -->
            <div class="card mt-3 card-shadow-custom">
                <div class="card-header">
                    <h5 class="card-title mb-0">
                        <i class="fas fa-file-alt me-2"></i>Conteúdo da Landing Page
                    </h5>
                </div>
                <div class="card-body">
                    <div class="row">
                        <div class="col-md-6">
                            <h6 class="mb-3">Seção Hero</h6>
                            <div class="mb-3">
                                <label class="form-label">Título</label>
                                <p class="text-muted">{{ $project->hero_title ?? 'Não definido' }}</p>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Subtítulo</label>
                                <p class="text-muted">{{ $project->hero_subtitle ?? 'Não definido' }}</p>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Descrição</label>
                                <p class="text-muted">{{ $project->hero_description ?? 'Não definida' }}</p>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Ícone da Seção Hero</label>
                                <div class="d-flex align-items-center">
                                    @if($project->hero_icon)
                                        <i class="{{ $project->hero_icon }} me-2 text-primary"></i>
                                        <code>{{ $project->hero_icon }}</code>
                                    @else
                                        <span class="text-muted">Não definido</span>
                                    @endif
                                </div>
                            </div>
                        </div>
                        <div class="col-md-6">
                            <h6 class="mb-3">Seção Sobre</h6>
                            <div class="mb-3">
                                <label class="form-label">Título</label>
                                <p class="text-muted">{{ $project->about_title ?? 'Não definido' }}</p>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Subtítulo</label>
                                <p class="text-muted">{{ $project->about_subtitle ?? 'Não definido' }}</p>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Descrição</label>
                                <p class="text-muted">{{ $project->about_description ?? 'Não definida' }}</p>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Ícone da Seção Sobre</label>
                                <div class="d-flex align-items-center">
                                    @if($project->about_icon)
                                        <i class="{{ $project->about_icon }} me-2 text-primary"></i>
                                        <code>{{ $project->about_icon }}</code>
                                    @else
                                        <span class="text-muted">Não definido</span>
                                    @endif
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Ícones das Seções -->
            <div class="card mt-3 card-shadow-custom">
                <div class="card-header">
                    <h5 class="card-title mb-0">
                        <i class="fas fa-icons me-2"></i>Ícones das Seções
                    </h5>
                </div>
                <div class="card-body">
                    <div class="row">
                        <div class="col-md-6">
                            <h6 class="mb-3">Seção Música</h6>
                            <div class="mb-3">
                                <label class="form-label">Ícone da Seção Música</label>
                                <div class="d-flex align-items-center">
                                    @if($project->music_icon)
                                        <i class="{{ $project->music_icon }} me-2 text-primary"></i>
                                        <code>{{ $project->music_icon }}</code>
                                    @else
                                        <span class="text-muted">Não definido</span>
                                    @endif
                                </div>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Ícone do Player de Música</label>
                                <div class="d-flex align-items-center">
                                    @if($project->music_player_icon)
                                        <i class="{{ $project->music_player_icon }} me-2 text-primary"></i>
                                        <code>{{ $project->music_player_icon }}</code>
                                    @else
                                        <span class="text-muted">Não definido</span>
                                    @endif
                                </div>
                            </div>
                        </div>
                        <div class="col-md-6">
                            <h6 class="mb-3">Seção Indicações</h6>
                            <div class="mb-3">
                                <label class="form-label">Ícone da Seção Indicações</label>
                                <div class="d-flex align-items-center">
                                    @if($project->referral_icon)
                                        <i class="{{ $project->referral_icon }} me-2 text-primary"></i>
                                        <code>{{ $project->referral_icon }}</code>
                                    @else
                                        <span class="text-muted">Não definido</span>
                                    @endif
                                </div>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Ícone do Card de Indicações</label>
                                <div class="d-flex align-items-center">
                                    @if($project->referral_card_icon)
                                        <i class="{{ $project->referral_card_icon }} me-2 text-primary"></i>
                                        <code>{{ $project->referral_card_icon }}</code>
                                    @else
                                        <span class="text-muted">Não definido</span>
                                    @endif
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Características e Músicas -->
            <div class="card mt-3 card-shadow-custom">
                <div class="card-header">
                    <h5 class="card-title mb-0">
                        <i class="fas fa-star me-2"></i>Características e Músicas
                    </h5>
                </div>
                <div class="card-body">
                    <div class="row">
                        <div class="col-md-6">
                            <h6 class="mb-3">Características do Projeto</h6>
                            @if($project->features && count($project->features) > 0)
                                @foreach($project->features as $feature)
                                    <div class="mb-3 p-3 bg-light rounded">
                                        <div class="d-flex align-items-center mb-2">
                                            @if(isset($feature['icon']))
                                                <i class="{{ $feature['icon'] }} me-2 text-primary"></i>
                                            @endif
                                            <strong>{{ $feature['title'] ?? 'Sem título' }}</strong>
                                        </div>
                                        <p class="text-muted mb-0 small">{{ $feature['description'] ?? 'Sem descrição' }}</p>
                                    </div>
                                @endforeach
                            @else
                                <p class="text-muted">Nenhuma característica definida</p>
                            @endif
                        </div>
                        <div class="col-md-6">
                            <h6 class="mb-3">Músicas do Projeto</h6>
                            @if($project->music_tracks && count($project->music_tracks) > 0)
                                @foreach($project->music_tracks as $track)
                                    <div class="mb-3 p-3 bg-light rounded">
                                        <div class="d-flex justify-content-between align-items-center mb-2">
                                            <strong>{{ $track['name'] ?? 'Sem nome' }}</strong>
                                            <span class="badge bg-secondary">{{ $track['duration'] ?? '0:00' }}</span>
                                        </div>
                                        <p class="text-muted mb-1 small">{{ $track['artist'] ?? 'Artista não definido' }}</p>
                                        @if(isset($track['url']))
                                            <a href="{{ $track['url'] }}" target="_blank" class="small">
                                                <i class="fas fa-external-link-alt me-1"></i>Ouvir
                                            </a>
                                        @endif
                                    </div>
                                @endforeach
                            @else
                                <p class="text-muted">Nenhuma música definida</p>
                            @endif
                        </div>
                    </div>
                </div>
            </div>

            <!-- Contatos e Links -->
            <div class="card mt-3 card-shadow-custom">
                <div class="card-header">
                    <h5 class="card-title mb-0">
                        <i class="fas fa-link me-2"></i>Contatos e Links
                    </h5>
                </div>
                <div class="card-body">
                    <div class="row">
                        <div class="col-md-4">
                            <h6 class="mb-3">WhatsApp</h6>
                            <p class="text-muted">{{ $project->whatsapp_number ?? 'Não definido' }}</p>
                        </div>
                        <div class="col-md-4">
                            <h6 class="mb-3">Instagram</h6>
                            <p class="text-muted">
                                @if($project->instagram_url)
                                    <a href="{{ $project->instagram_url }}" target="_blank">{{ $project->instagram_url }}</a>
                                @else
                                    Não definido
                                @endif
                            </p>
                        </div>
                        <div class="col-md-4">
                            <h6 class="mb-3">YouTube</h6>
                            <p class="text-muted">
                                @if($project->youtube_url)
                                    <a href="{{ $project->youtube_url }}" target="_blank">{{ $project->youtube_url }}</a>
                                @else
                                    Não definido
                                @endif
                            </p>
                        </div>
                    </div>
                    
                    <!-- Texto do Footer -->
                    @if($project->footer_text)
                        <div class="mt-4">
                            <h6 class="mb-3">Texto do Footer</h6>
                            <div class="p-3 bg-light rounded">
                                <p class="text-muted mb-0">{{ $project->footer_text }}</p>
                            </div>
                        </div>
                    @endif
                </div>
            </div>

            <!-- Configurações de Indicações -->
            <div class="card mt-3 card-shadow-custom">
                <div class="card-header">
                    <h5 class="card-title mb-0">
                        <i class="fas fa-gift me-2"></i>Configurações de Indicações
                    </h5>
                </div>
                <div class="card-body">
                    <div class="row">
                        <div class="col-md-6">
                            <h6 class="mb-3">Título da Seção</h6>
                            <p class="text-muted">{{ $project->referral_title ?? 'Não definido' }}</p>
                        </div>
                        <div class="col-md-6">
                            <h6 class="mb-3">Texto do Botão</h6>
                            <p class="text-muted">{{ $project->referral_button_text ?? 'Não definido' }}</p>
                        </div>
                    </div>
                    <div class="mt-3">
                        <h6 class="mb-3">Descrição</h6>
                        <div class="p-3 bg-light rounded">
                            <p class="text-muted mb-0">{{ $project->referral_description ?? 'Não definida' }}</p>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Configurações Gerais -->
            <div class="card mt-3 card-shadow-custom">
                <div class="card-header">
                    <h5 class="card-title mb-0">
                        <i class="fas fa-cogs me-2"></i>Configurações Gerais
                    </h5>
                </div>
                <div class="card-body">
                    <div class="row">
                        <div class="col-md-6">
                            <h6 class="mb-3">Landing Page Personalizada</h6>
                            <p class="mb-0">
                                @if($project->custom_landing_enabled)
                                    <span class="badge bg-success">Habilitada</span>
                                @else
                                    <span class="badge bg-secondary">Desabilitada</span>
                                @endif
                            </p>
                        </div>
                        <div class="col-md-6">
                            <h6 class="mb-3">Status do Projeto</h6>
                            <p class="mb-0">
                                @if($project->active)
                                    <span class="badge bg-success">Ativo</span>
                                @else
                                    <span class="badge bg-danger">Inativo</span>
                                @endif
                            </p>
                        </div>
                    </div>
                    
                    @if($project->landing_settings)
                        <div class="mt-4">
                            <h6 class="mb-3">Configurações Avançadas da Landing</h6>
                            <div class="p-3 bg-light rounded">
                                <pre class="mb-0 small">{{ json_encode($project->landing_settings, JSON_PRETTY_PRINT) }}</pre>
                            </div>
                        </div>
                    @endif
                </div>
            </div>
        </div>
    </div>

    <!-- Ações -->
    <div class="row mt-3">
        <div class="col-12">
            <div class="card card-shadow-custom">
                <div class="card-body">
                    <div class="d-flex justify-content-between align-items-center">
                        <div>
                            <h6 class="mb-0">Ações Disponíveis</h6>
                            <small class="text-muted">Gerencie as configurações do projeto</small>
                        </div>
                        <div class="btn-group">
                            <a href="{{ route('admin.project-settings.edit', $project) }}" 
                               class="btn btn-warning">
                                <i class="fas fa-edit me-2"></i>Editar Configurações
                            </a>
                            <a href="{{ route('admin.project-settings.preview', $project) }}" 
                               class="btn btn-info" 
                               target="_blank">
                                <i class="fas fa-external-link-alt me-2"></i>Preview
                            </a>
                            <a href="{{ route('admin.project-settings.index') }}" 
                               class="btn btn-secondary">
                                <i class="fas fa-arrow-left me-2"></i>Voltar
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>
@endsection
