@extends('layouts.app') 

@section('content')
<style>
    /* Remover espaçamento entre navbar e conteúdo */
    main.flex-grow-1 {
        padding-top: 0 !important;
        margin-top: 0 !important;
    }
    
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
    .form-card {
            background: white;
            border-radius: 15px;
            padding: 2rem;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            margin-bottom: 2rem;
        }
        .form-control, .form-select {
            border-radius: 10px;
            border: 2px solid #e9ecef;
            padding: 12px 15px;
            transition: all 0.3s ease;
        }
        .form-control:focus, .form-select:focus {
            border-color: #667eea;
            box-shadow: 0 0 0 0.2rem rgba(102, 126, 234, 0.25);
        }
        .form-label {
            font-weight: 600;
            color: #333;
            margin-bottom: 0.5rem;
        }
        .btn-primary {
            background: linear-gradient(135deg, #244ca5 0%, #387ceb 100%);
            border: none;
            padding: 12px 30px;
            font-weight: bold;
            border-radius: 25px;
            transition: all 0.3s ease;
        }
        .btn-primary:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 8px rgba(102, 126, 234, 0.3);
        }
        .btn-secondary {
            background: linear-gradient(135deg, #6c757d 0%, #495057 100%);
            border: none;
            padding: 10px 25px;
            font-weight: bold;
            border-radius: 20px;
        }
        .alert {
            border-radius: 10px;
            border: none;
        }
        .info-box {
            background: #f8f9fa;
            border-radius: 10px;
            padding: 1rem;
            margin-bottom: 1.5rem;
            border-left: 4px solid #007bff;
        }
        .current-image {
            max-width: 200px;
            border-radius: 10px;
            margin-top: 10px;
        }
        
        .svg-option {
            text-align: center;
            cursor: pointer;
            transition: all 0.3s ease;
        }
        
        .svg-option:hover {
            transform: translateY(-2px);
        }
        
        .svg-option img {
            transition: all 0.3s ease;
        }
        
        .svg-option:hover img {
            border-color: #007bff !important;
            box-shadow: 0 4px 8px rgba(0,123,255,0.3);
        }
        
        .svg-option input[type="radio"]:checked + label {
            color: #007bff;
            font-weight: bold;
        }
        
        .svg-option:has(input[type="radio"]:checked) img {
            border-color: #007bff !important;
            box-shadow: 0 4px 8px rgba(0,123,255,0.3);
        }
        
        /* Botão fixo na parte inferior - acima do rodapé */
        .fixed-submit-btn {
            position: fixed;
            bottom: 120px; /* Acima do rodapé (altura do footer ~100px + margem 20px) */
            right: 20px;
            z-index: 999; /* Abaixo do rodapé que tem z-index 1000 */
            box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
            transition: all 0.3s ease;
        }
        
        .fixed-submit-btn:hover {
            box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
            transform: translateY(-2px);
        }
        
        /* Ajustar padding do container para evitar sobreposição */
        body {
            padding-bottom: 180px; /* Espaço para botão fixo + rodapé */
        }
        
        /* Garantir que o rodapé seja fixo e sempre visível */
        footer.status-bar {
            position: fixed;
            bottom: 0;
            left: 0;
            right: 0;
            z-index: 1000;
            width: 100%;
        }
        
        /* Ajustar conteúdo principal para não ficar coberto pelo rodapé */
        main.flex-grow-1 {
            padding-bottom: 120px !important; /* Espaço para o rodapé fixo */
        }
        
        @media (max-width: 768px) {
            .fixed-submit-btn {
                bottom: 140px; /* Mais espaço no mobile devido ao footer maior */
            }
            
            body {
                padding-bottom: 200px;
            }
            
            main.flex-grow-1 {
                padding-bottom: 140px !important;
            }
        }
    </style>
</head>
<body class="bg-light">
    <div class="admin-header">
        <div class="container">
            <div class="row align-items-center">
                <div class="col-md-8">
                    <h1 class="mb-2">
                        <i class="fas fa-plus me-3"></i>Criar Nova Rifa
                    </h1>
                    <p class="lead mb-0">Configure uma nova rifa para sua plataforma</p>
                </div>
                <div class="col-md-4 text-end">
                    <a href="{{ route('admin.rifas.index') }}" class="btn btn-light btn-lg">
                        <i class="fas fa-arrow-left me-2"></i>Voltar
                    </a>
                </div>
            </div>
        </div>
    </div>

    <div class="container">
        @if (isset($errors) && $errors->any())
            <div class="alert alert-danger">
                <i class="fas fa-exclamation-triangle me-2"></i>
                <strong>Erro:</strong>
                <ul class="mb-0 mt-2">
                    @foreach ($errors->all() as $error)
                        <li>{{ $error }}</li>
                    @endforeach
                </ul>
            </div>
        @endif

        <form method="POST" action="{{ route('admin.rifas.store') }}" enctype="multipart/form-data" id="rifa-form">
            @csrf
            
            <!-- Mensagem Importante -->
            <div class="alert alert-warning mb-4">
                <i class="fas fa-info-circle me-2"></i>
                <strong>Importante:</strong> As alterações serão aplicadas imediatamente. 
                Certifique-se de que todas as informações estão corretas antes de salvar.
            </div>

            <!-- Botão Gerar Dados de Teste -->
            <div class="alert alert-info mb-4">
                <div class="d-flex justify-content-between align-items-center">
                    <div>
                        <i class="fas fa-flask me-2"></i>
                        <strong>Dados de Teste:</strong> Preencha todos os campos com dados de exemplo para agilizar o cadastro.
                    </div>
                    <button type="button" class="btn btn-primary btn-sm" id="btn-gerar-dados-teste">
                        <i class="fas fa-magic me-2"></i>Gerar Dados de Teste
                    </button>
                </div>
            </div>

            
            <div class="form-card">
                <h4 class="mb-4" data-bs-toggle="collapse" data-bs-target="#basicInfo" aria-expanded="true" aria-controls="basicInfo" style="cursor: pointer;">
                    <i class="fas fa-info-circle me-2"></i>Informações Básicas
                    <i class="fas fa-chevron-down float-end"></i>
                </h4>
                
                <div class="collapse show" id="basicInfo">

                    <div class="row">
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label for="slug" class="form-label">Slug da Rifa *</label>
                            <input type="text" 
                                   class="form-control" 
                                   id="slug" 
                                   name="slug" 
                                   value="{{ old('slug') }}"
                                   placeholder="ex: ayudandobelinha"
                                   required>
                            <div class="form-text">URL da rifa: /rifas/<strong id="slug-preview">ajudandobelinha</strong></div>
                        </div>
                    </div>
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label for="titulo" class="form-label">Título da Rifa *</label>
                            <input type="text" 
                                   class="form-control" 
                                   id="titulo" 
                                   name="titulo" 
                                   value="{{ old('titulo') }}"
                                   placeholder="Rifa Solidária - Ajudando Belinha"
                                   required>
                        </div>
                    </div>
                </div>

                <div class="mb-3">
                    <label for="descricao" class="form-label">Descrição</label>
                    <textarea class="form-control" 
                              id="descricao" 
                              name="descricao" 
                              rows="3"
                              placeholder="Descreva o propósito da rifa...">{{ old('descricao') }}</textarea>
                </div>

                <div class="row">
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label for="premio" class="form-label">Prêmio *</label>
                            <input type="text" 
                                   class="form-control" 
                                   id="premio" 
                                   name="premio" 
                                   value="{{ old('premio') }}"
                                   placeholder="iPhone 15 Pro Max 256GB"
                                   required>
                        </div>
                    </div>
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label for="valor_numero" class="form-label">Valor por Número (R$) *</label>
                            <input type="number" 
                                   class="form-control" 
                                   id="valor_numero" 
                                   name="valor_numero" 
                                   value="{{ old('valor_numero', 10) }}"
                                   step="0.01"
                                   min="0.01"
                                   required>
                        </div>
                    </div>
                </div>

                <div class="row">
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label for="tipo_range" class="form-label">Tipo de Range *</label>
                            <select class="form-select" 
                                    id="tipo_range" 
                                    name="tipo_range" 
                                    required>
                                <option value="00-99" {{ old('tipo_range', '000-999') == '00-99' ? 'selected' : '' }}>00-99 (100 números)</option>
                                <option value="000-999" {{ old('tipo_range', '000-999') == '000-999' ? 'selected' : '' }}>000-999 (1000 números)</option>
                                <option value="0000-9999" {{ old('tipo_range', '000-999') == '0000-9999' ? 'selected' : '' }}>0000-9999 (10000 números)</option>
                            </select>
                            <div class="form-text">Escolha o formato dos números da rifa</div>
                        </div>
                    </div>
                </div>

                <div class="row">
                    <div class="col-md-12">
                        <div class="mb-3">
                            <label for="imagem_cabecalho" class="form-label">Imagem de Cabeçalho (Background)</label>
                            <input type="file"
                                   class="form-control"
                                   id="imagem_cabecalho"
                                   name="imagem_cabecalho"
                                   accept="image/*">
                            <div class="form-text">
                                <i class="fas fa-info-circle me-1"></i>
                                Imagem que aparecerá como background no cabeçalho da rifa. Se não for definida, será usada a imagem padrão: <strong>images/back-default-cabecalho-rifa.jpg</strong>
                            </div>
                        </div>
                        
                        <!-- Posicionamento do Background do Cabeçalho -->
                        <div class="mb-3">
                            <label for="imagem_cabecalho_position" class="form-label">Posição do Background do Cabeçalho</label>
                            <select class="form-select" id="imagem_cabecalho_position" name="imagem_cabecalho_position">
                                <option value="center" {{ old('imagem_cabecalho_position', 'center') == 'center' ? 'selected' : '' }}>Centro</option>
                                <option value="top left" {{ old('imagem_cabecalho_position', 'center') == 'top left' ? 'selected' : '' }}>Superior Esquerdo</option>
                                <option value="top center" {{ old('imagem_cabecalho_position', 'center') == 'top center' ? 'selected' : '' }}>Superior Centro</option>
                                <option value="top right" {{ old('imagem_cabecalho_position', 'center') == 'top right' ? 'selected' : '' }}>Superior Direito</option>
                                <option value="center left" {{ old('imagem_cabecalho_position', 'center') == 'center left' ? 'selected' : '' }}>Centro Esquerdo</option>
                                <option value="center center" {{ old('imagem_cabecalho_position', 'center') == 'center center' ? 'selected' : '' }}>Centro Centro</option>
                                <option value="center right" {{ old('imagem_cabecalho_position', 'center') == 'center right' ? 'selected' : '' }}>Centro Direito</option>
                                <option value="bottom left" {{ old('imagem_cabecalho_position', 'center') == 'bottom left' ? 'selected' : '' }}>Inferior Esquerdo</option>
                                <option value="bottom center" {{ old('imagem_cabecalho_position', 'center') == 'bottom center' ? 'selected' : '' }}>Inferior Centro</option>
                                <option value="bottom right" {{ old('imagem_cabecalho_position', 'center') == 'bottom right' ? 'selected' : '' }}>Inferior Direito</option>
                                <option value="left" {{ old('imagem_cabecalho_position', 'center') == 'left' ? 'selected' : '' }}>Esquerda</option>
                                <option value="right" {{ old('imagem_cabecalho_position', 'center') == 'right' ? 'selected' : '' }}>Direita</option>
                                <option value="top" {{ old('imagem_cabecalho_position', 'center') == 'top' ? 'selected' : '' }}>Topo</option>
                                <option value="bottom" {{ old('imagem_cabecalho_position', 'center') == 'bottom' ? 'selected' : '' }}>Rodapé</option>
                            </select>
                            <div class="form-text">
                                <i class="fas fa-arrows-alt me-1"></i>
                                Define a posição da imagem de fundo do cabeçalho
                            </div>
                        </div>
                    </div>
                </div>

            </div>
        </div>

        <div class="form-card">
            <h4 class="mb-4" data-bs-toggle="collapse" data-bs-target="#sbtInfo" aria-expanded="false" aria-controls="sbtInfo" style="cursor: pointer;">
                <i class="fas fa-paint-brush me-2"></i>Background SBT
                <i class="fas fa-chevron-down float-end"></i>
            </h4>
            
            <div class="collapse" id="sbtInfo">
                <!-- Controles SBT Background -->
                <div class="row">
                    <div class="col-12">
                        <div class="mb-3">
                            <div class="form-check form-switch">
                                <input class="form-check-input" 
                                       type="checkbox" 
                                       id="sbt_background_enabled" 
                                       name="sbt_background_enabled" 
                                       value="1"
                                       {{ old('sbt_background_enabled') ? 'checked' : '' }}>
                                <label class="form-check-label" for="sbt_background_enabled">
                                    <strong>Ativar Background SBT</strong>
                                </label>
                            </div>
                            <div class="form-text">
                                <i class="fas fa-info-circle me-1"></i>
                                Quando ativado, aplica o background SVG SBT (images/backrifa.svg) na página da rifa
                            </div>
                        </div>
                    </div>
                </div>

                <div class="row d-none" id="sbt-controls">
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label for="sbt_background_color" class="form-label">Cor de Fundo da Página</label>
                            <input type="color" 
                                   class="form-control form-control-color" 
                                   id="sbt_background_color" 
                                   name="sbt_background_color" 
                                   value="{{ old('sbt_background_color', '#f8f9fa') }}"
                                   title="Escolha a cor de fundo">
                            <div class="form-text">
                                <i class="fas fa-palette me-1"></i>
                                Cor de fundo que será aplicada na página da rifa
                            </div>
                        </div>
                        
                        <div class="mb-3">
                            <label for="sbt_background_size" class="form-label">Tamanho do Background</label>
                            <input type="range"
                                   class="form-range"
                                   id="sbt_background_size"
                                   name="sbt_background_size"
                                   min="200"
                                   max="1000"
                                   value="{{ old('sbt_background_size', '600') }}"
                                   oninput="updateSizeDisplay(this.value)">
                            <div class="d-flex justify-content-between">
                                <small class="text-muted">200px</small>
                                <small class="text-muted" id="size-display">600px</small>
                                <small class="text-muted">1000px</small>
                            </div>
                            <div class="form-text">
                                <i class="fas fa-expand-arrows-alt me-1"></i>
                                Controla o tamanho do background SBT (200px - 1000px)
                            </div>
                        </div>
                    </div>
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label for="sbt_svg_file" class="form-label">Arquivo SVG</label>
                            <div class="row g-2">
                                @php
                                    $svgFiles = [
                                        'backrifa-ECE8DC.svg' => '#ECE8DC',
                                        'backrifa-000000.svg' => '#000000', 
                                        'backrifa-C4D2C7.svg' => '#C4D2C7',
                                        'backrifa-C6C6C6.svg' => '#C6C6C6',
                                        'backrifa-ECDCDC.svg' => '#ECDCDC',
                                        'backrifa-DBD5B3.svg' => '#DBD5B3'
                                    ];
                                @endphp
                                @foreach($svgFiles as $file => $color)
                                <div class="col-6">
                                    <div class="svg-option" data-file="{{ $file }}">
                                        <img src="{{ asset("images/{$file}") }}" alt="{{ $file }}" class="img-fluid rounded" style="width: 60px; height: 60px; object-fit: contain; border: 3px solid {{ $color }};">
                                        <div class="form-check mt-1 d-flex justify-content-center align-items-center">
                                            <input class="form-check-input me-2" type="radio" name="sbt_svg_file" value="{{ $file }}" id="svg_{{ $loop->index }}" {{ old('sbt_svg_file', 'backrifa-C6C6C6.svg') == $file ? 'checked' : '' }}>
                                            <label class="form-check-label small d-flex align-items-center" for="svg_{{ $loop->index }}">
                                                <span style="display: inline-block; width: 12px; height: 12px; background-color: {{ $color }}; border: 1px solid #ccc; margin-right: 5px; border-radius: 2px;"></span>
                                                {{ $color }}
                                            </label>
                                        </div>
                                    </div>
                                </div>
                                @endforeach
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="row d-none" id="sbt-controls-row2">
                    <div class="col-md-3">
                        <div class="mb-3">
                            <label for="sbt_background_repeat" class="form-label">Repetição</label>
                            <select class="form-select" 
                                    id="sbt_background_repeat" 
                                    name="sbt_background_repeat">
                                <option value="no-repeat" {{ old('sbt_background_repeat', 'no-repeat') == 'no-repeat' ? 'selected' : '' }}>Não repetir</option>
                                <option value="repeat" {{ old('sbt_background_repeat', 'no-repeat') == 'repeat' ? 'selected' : '' }}>Repetir</option>
                                <option value="repeat-x" {{ old('sbt_background_repeat') == 'repeat-x' ? 'selected' : '' }}>Horizontal</option>
                                <option value="repeat-y" {{ old('sbt_background_repeat') == 'repeat-y' ? 'selected' : '' }}>Vertical</option>
                                <option value="space" {{ old('sbt_background_repeat') == 'space' ? 'selected' : '' }}>Espaçar</option>
                                <option value="round" {{ old('sbt_background_repeat') == 'round' ? 'selected' : '' }}>Arredondar</option>
                            </select>
                        </div>
                    </div>
                    <div class="col-md-3">
                        <div class="mb-3">
                            <label for="sbt_background_position" class="form-label">Posição</label>
                            <select class="form-select" 
                                    id="sbt_background_position" 
                                    name="sbt_background_position">
                                <option value="0 0" {{ old('sbt_background_position', '0 0') == '0 0' ? 'selected' : '' }}>Canto superior esquerdo (0 0)</option>
                                <option value="center" {{ old('sbt_background_position') == 'center' ? 'selected' : '' }}>Centro</option>
                                <option value="top" {{ old('sbt_background_position') == 'top' ? 'selected' : '' }}>Topo</option>
                                <option value="bottom" {{ old('sbt_background_position') == 'bottom' ? 'selected' : '' }}>Inferior</option>
                                <option value="left" {{ old('sbt_background_position') == 'left' ? 'selected' : '' }}>Esquerda</option>
                                <option value="right" {{ old('sbt_background_position') == 'right' ? 'selected' : '' }}>Direita</option>
                                <option value="top-left" {{ old('sbt_background_position') == 'top-left' ? 'selected' : '' }}>Sup. Esq.</option>
                                <option value="top-right" {{ old('sbt_background_position') == 'top-right' ? 'selected' : '' }}>Sup. Dir.</option>
                                <option value="bottom-left" {{ old('sbt_background_position') == 'bottom-left' ? 'selected' : '' }}>Inf. Esq.</option>
                                <option value="bottom-right" {{ old('sbt_background_position') == 'bottom-right' ? 'selected' : '' }}>Inf. Dir.</option>
                            </select>
                        </div>
                    </div>
                    <div class="col-md-3">
                        <div class="mb-3">
                            <label for="sbt_background_attachment" class="form-label">Anexo</label>
                            <select class="form-select" 
                                    id="sbt_background_attachment" 
                                    name="sbt_background_attachment">
                                <option value="fixed" {{ old('sbt_background_attachment', 'fixed') == 'fixed' ? 'selected' : '' }}>Fixo</option>
                                <option value="scroll" {{ old('sbt_background_attachment') == 'scroll' ? 'selected' : '' }}>Rola</option>
                                <option value="local" {{ old('sbt_background_attachment') == 'local' ? 'selected' : '' }}>Local</option>
                            </select>
                        </div>
                    </div>
                    <div class="col-md-3">
                        <div class="mb-3">
                            <label for="sbt_background_custom_css" class="form-label">CSS Personalizado</label>
                            <textarea class="form-control"
                                     id="sbt_background_custom_css"
                                     name="sbt_background_custom_css"
                                     rows="2"
                                     placeholder="/* CSS aplicado diretamente no SVG inline:
opacity: 0.4;
transform: scale(1.1);
filter: drop-shadow(2px 2px 4px rgba(0,0,0,0.3)); */">{{ old('sbt_background_custom_css') }}</textarea>
                        </div>
                    </div>
                </div>
            </div>
        </div>

            <!-- Galerias -->
        <div class="form-card">
                <h4 class="mb-4" data-bs-toggle="collapse" data-bs-target="#galleryInfo" aria-expanded="false" aria-controls="galleryInfo" style="cursor: pointer;">
                    <i class="fas fa-images me-2"></i>Galeria do Produto
                <i class="fas fa-chevron-down float-end"></i>
            </h4>
            
                <div class="collapse" id="galleryInfo">
                        <div class="mb-3">
                    <label for="galeria_produto" class="form-label">Adicionar Imagens/Vídeos do Produto</label>
                    <input type="file"
                           class="form-control"
                           id="galeria_produto"
                           name="galeria_produto[]"
                           accept="image/*,video/*"
                               multiple
                               onchange="validarTamanhoArquivos(this, 'galeria_produto')">
                        <div class="form-text">Selecione múltiplas imagens ou vídeos do produto (JPG, PNG, WEBP, MP4, MOV) - Máx: 2MB por arquivo</div>
                        <div id="mensagem_erro_galeria_produto" class="text-danger mt-2" style="display: none;"></div>
                        </div>
                    </div>
                </div>

            <div class="form-card">
                <h4 class="mb-4" data-bs-toggle="collapse" data-bs-target="#problemGalleryInfo" aria-expanded="false" aria-controls="problemGalleryInfo" style="cursor: pointer;">
                    <i class="fas fa-heart me-2"></i>Galeria do Problema
                    <i class="fas fa-chevron-down float-end"></i>
                </h4>
                
                <div class="collapse" id="problemGalleryInfo">
                        <div class="mb-3">
                    <label for="galeria_problema" class="form-label">Adicionar Imagens/Vídeos do Problema</label>
                    <input type="file"
                           class="form-control"
                           id="galeria_problema"
                           name="galeria_problema[]"
                           accept="image/*,video/*"
                               multiple
                               onchange="validarTamanhoArquivos(this, 'galeria_problema')">
                        <div class="form-text">Mostre o problema que será solucionado com o dinheiro arrecadado (JPG, PNG, WEBP, MP4, MOV) - Máx: 2MB por arquivo</div>
                        <div id="mensagem_erro_galeria_problema" class="text-danger mt-2" style="display: none;"></div>
                </div>
            </div>
        </div>

        <div class="form-card">
            <h4 class="mb-4" data-bs-toggle="collapse" data-bs-target="#datesInfo" aria-expanded="false" aria-controls="datesInfo" style="cursor: pointer;">
                <i class="fas fa-calendar me-2"></i>Datas e Períodos
                <i class="fas fa-chevron-down float-end"></i>
            </h4>
                
                <div class="collapse" id="datesInfo">

                    <div class="row">
                    <div class="col-md-4">
                        <div class="mb-3">
                            <label for="data_inicio" class="form-label">Data de Início</label>
                            <input type="datetime-local" 
                                   class="form-control" 
                                   id="data_inicio" 
                                   name="data_inicio" 
                                   value="{{ old('data_inicio') }}">
                        </div>
                    </div>
                    <div class="col-md-4">
                        <div class="mb-3">
                            <label for="data_fim" class="form-label">Data de Fim</label>
                            <input type="datetime-local" 
                                   class="form-control" 
                                   id="data_fim" 
                                   name="data_fim" 
                                   value="{{ old('data_fim') }}">
                        </div>
                    </div>
                    <div class="col-md-4">
                        <div class="mb-3">
                            <label for="data_sorteio" class="form-label">Data do Sorteio</label>
                            <input type="datetime-local" 
                                   class="form-control" 
                                   id="data_sorteio" 
                                   name="data_sorteio" 
                                   value="{{ old('data_sorteio') }}">
                        </div>
                    </div>
                </div>

                <div class="mb-3">
                    <label for="concurso_loteria" class="form-label">Concurso da Loteria Federal</label>
                    <input type="text" 
                           class="form-control" 
                           id="concurso_loteria" 
                           name="concurso_loteria" 
                           value="{{ old('concurso_loteria') }}"
                           placeholder="Deixe vazio para usar o último concurso">
                    <div class="form-text">Especifique o concurso ou deixe vazio para usar o último</div>
                </div>
            </div>
        </div>

            <div class="form-card">
                <h4 class="mb-4" data-bs-toggle="collapse" data-bs-target="#rulesInfo" aria-expanded="false" aria-controls="rulesInfo" style="cursor: pointer;">
                    <i class="fas fa-gavel me-2"></i>Regras e Condições
                    <i class="fas fa-chevron-down float-end"></i>
                </h4>
                
                <div class="collapse" id="rulesInfo">
                
                <div class="mb-3">
                    <label for="regras" class="form-label">Regras e Condições</label>
                    <textarea class="form-control" 
                              id="regras" 
                              name="regras" 
                              rows="8"
                              placeholder="1. Cada número custa R$ 10,00
2. O sorteio será realizado através da Loteria Federal
3. O ganhador será aquele que possuir o número sorteado
4. O resultado será divulgado em nosso site e redes sociais
5. O prêmio será entregue em até 30 dias após a confirmação do ganhador
6. Em caso de dúvidas, entre em contato conosco">{{ old('regras') }}</textarea>
                </div>
            </div>
        </div>

            <!-- Configurações Gerais -->
            <div class="form-card">
                <h4 class="mb-4" data-bs-toggle="collapse" data-bs-target="#generalInfo" aria-expanded="false" aria-controls="generalInfo" style="cursor: pointer;">
                    <i class="fas fa-cog me-2"></i>Configurações Gerais
                    <i class="fas fa-chevron-down float-end"></i>
                </h4>
                
                <div class="collapse" id="generalInfo">
                    <!-- Rodapé -->
                    <div class="mb-3">
                        <label for="rodape_conteudo" class="form-label">Conteúdo do Rodapé (HTML permitido)</label>
                        <textarea class="form-control"
                                  id="rodape_conteudo"
                                  name="rodape_conteudo"
                                  rows="4">{{ old('rodape_conteudo') }}</textarea>
                        <div class="form-text">HTML permitido. Use tags como &lt;p&gt;, &lt;br&gt;, &lt;b&gt;, etc.</div>
                    </div>
                    
                    <div class="row">
                        <div class="col-md-6">
                            <div class="mb-3">
                                <label for="rodape_background_color" class="form-label">Cor de Fundo do Rodapé</label>
                                <input type="color"
                                       class="form-control form-control-color"
                                       id="rodape_background_color"
                                       name="rodape_background_color"
                                       value="{{ old('rodape_background_color', '#f8f9fa') }}">
                            </div>
                        </div>
                        <div class="col-md-6">
                            <div class="mb-3">
                                <label for="rodape_alinhamento" class="form-label">Alinhamento do Rodapé</label>
                                <select class="form-select"
                                        id="rodape_alinhamento"
                                        name="rodape_alinhamento">
                                    <option value="left" {{ old('rodape_alinhamento', 'left') == 'left' ? 'selected' : '' }}>Esquerda</option>
                                    <option value="center" {{ old('rodape_alinhamento', 'left') == 'center' ? 'selected' : '' }}>Centro</option>
                                    <option value="right" {{ old('rodape_alinhamento', 'left') == 'right' ? 'selected' : '' }}>Direita</option>
                                </select>
                            </div>
                        </div>
                    </div>
                    
                    <!-- Contato WhatsApp -->
                    <div class="mb-3">
                        <label for="numero_whatsapp" class="form-label">Número WhatsApp para Contato</label>
                        <input type="text"
                               class="form-control"
                               id="numero_whatsapp"
                               name="numero_whatsapp"
                               value="{{ old('numero_whatsapp') }}"
                               placeholder="Ex: 71999999999">
                        <div class="form-text">Apenas números. Ex: 71999999999</div>
                    </div>
                    
                    <!-- Email de Contato -->
                    <div class="mb-3">
                        <label for="email_contato" class="form-label">Email para Contato</label>
                        <input type="email"
                               class="form-control"
                               id="email_contato"
                               name="email_contato"
                               value="{{ old('email_contato') }}"
                               placeholder="contato@exemplo.com">
                    </div>
                    
                    <!-- Cor do Background dos Títulos dos Modais -->
                    <div class="mb-3">
                        <label for="modal_title_bg_color" class="form-label">Cor de Fundo dos Títulos dos Modais</label>
                        <input type="color"
                               class="form-control form-control-color"
                               id="modal_title_bg_color"
                               name="modal_title_bg_color"
                               value="{{ old('modal_title_bg_color', '#667eea') }}">
                    </div>
                    
                    <!-- Mensagem de Agradecimentos -->
                    <div class="mb-3">
                        <label for="mensagem_agradecimentos" class="form-label">Mensagem de Agradecimentos (HTML permitido)</label>
                        <textarea class="form-control"
                                  id="mensagem_agradecimentos"
                                  name="mensagem_agradecimentos"
                                  rows="6">{{ old('mensagem_agradecimentos') }}</textarea>
                        <div class="form-text">Será exibida em um modal ao clicar no botão de agradecimentos</div>
                    </div>
                    
                    <!-- Títulos Personalizáveis -->
                    <div class="mb-3">
                        <h6 class="mb-3">Títulos Personalizáveis</h6>
                        
                        <div class="mb-3">
                            <label for="title_galeria_produto" class="form-label">Título da Galeria do Produto</label>
                            <input type="text"
                                   class="form-control"
                                   id="title_galeria_produto"
                                   name="title_galeria_produto"
                                   value="{{ old('title_galeria_produto', 'Galeria do Produto') }}">
                            <div class="form-text">Deixe em branco para usar o padrão: "Galeria do Produto"</div>
                        </div>
                        
                        <div class="mb-3">
                            <label for="title_galeria_problema" class="form-label">Título da Galeria do Problema</label>
                            <input type="text"
                                   class="form-control"
                                   id="title_galeria_problema"
                                   name="title_galeria_problema"
                                   value="{{ old('title_galeria_problema', 'O que será solucionado') }}">
                            <div class="form-text">Deixe em branco para usar o padrão: "O que será solucionado"</div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Configurações de Sorteio -->
            <div class="form-card" style="border: 3px solid #ff9800;">
                <h4 class="mb-4" data-bs-toggle="collapse" data-bs-target="#sorteioInfo" aria-expanded="false" aria-controls="sorteioInfo" style="cursor: pointer;">
                    <i class="fas fa-trophy me-2"></i>Configurações do Sorteio
                    <i class="fas fa-chevron-down float-end"></i>
                </h4>
                
                <div class="collapse" id="sorteioInfo">
                    <div class="alert alert-info">
                <i class="fas fa-info-circle me-2"></i>
                        <strong>Informação:</strong> Preencha os dados do sorteio após a realização do sorteio da Loteria Federal.
            </div>

                    <div class="row">
                        <div class="col-md-6">
                            <div class="mb-3">
                                <label for="link_sorteio" class="form-label">Link do Sorteio (Opcional)</label>
                                <input type="url"
                                       class="form-control"
                                       id="link_sorteio"
                                       name="link_sorteio"
                                       value="{{ old('link_sorteio') }}"
                                       placeholder="https://www.caixa.gov.br/loterias">
                                <div class="form-text">Link para página oficial do sorteio da Loteria Federal</div>
                            </div>
                        </div>
                        
                        <div class="col-md-6">
                            <div class="mb-3">
                                <label for="numero_sorteado" class="form-label">Número Sorteado pela Loteria</label>
                                <input type="text"
                                       class="form-control"
                                       id="numero_sorteado"
                                       name="numero_sorteado"
                                       value="{{ old('numero_sorteado') }}"
                                       placeholder="12345"
                                       maxlength="20">
                                <div class="form-text">Insira o número completo sorteado (ex: 12345)</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- Botão de Submit (oculto no formulário original) -->
            <div class="d-flex justify-content-end mt-4" style="visibility: hidden; height: 70px;">
                <button type="submit" class="btn btn-primary" id="submit-rifa-btn">
                    <i class="fas fa-save me-2"></i>Criar Rifa
                </button>
            </div>
        </form>
    </div>
    
    <!-- Botão Fixo Flutuante -->
    <button type="submit" form="rifa-form" class="btn btn-primary fixed-submit-btn" id="fixed-submit-rifa-btn">
        <i class="fas fa-plus me-2"></i>Criar Rifa
    </button>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js?v={{ time() }}"></script>
    
    <script>
        // Atualizar preview do slug
        document.getElementById('slug').addEventListener('input', function() {
            document.getElementById('slug-preview').textContent = this.value || 'ajudandobelinha';
        });


        // Controle dos campos SBT
        document.getElementById('sbt_background_enabled').addEventListener('change', function() {
            const sbtControls = document.getElementById('sbt-controls');
            const sbtControlsRow2 = document.getElementById('sbt-controls-row2');
            if (this.checked) {
                sbtControls.classList.remove('d-none');
                sbtControlsRow2.classList.remove('d-none');
            } else {
                sbtControls.classList.add('d-none');
                sbtControlsRow2.classList.add('d-none');
            }
        });

        // Função para atualizar display do tamanho
        function updateSizeDisplay(value) {
            document.getElementById('size-display').textContent = value + 'px';
        }

        // Inicializar estado dos controles SBT
        document.addEventListener('DOMContentLoaded', function() {
            const sbtEnabled = document.getElementById('sbt_background_enabled');
            const sbtControls = document.getElementById('sbt-controls');
            const sbtControlsRow2 = document.getElementById('sbt-controls-row2');
            
            if (sbtEnabled.checked) {
                sbtControls.classList.remove('d-none');
                sbtControlsRow2.classList.remove('d-none');
            }
            
            // Inicializar display do slider
            const slider = document.getElementById('sbt_background_size');
            if (slider) {
                updateSizeDisplay(slider.value);
            }
        });
        
        // Controle dos collapse toggles
        document.querySelectorAll('[data-bs-toggle="collapse"]').forEach(function(element) {
            element.addEventListener('click', function() {
                const target = document.querySelector(this.getAttribute('data-bs-target'));
                const icon = this.querySelector('.fa-chevron-down');
                
                if (target.classList.contains('show')) {
                    icon.classList.remove('fa-chevron-down');
                    icon.classList.add('fa-chevron-right');
                } else {
                    icon.classList.remove('fa-chevron-right');
                    icon.classList.add('fa-chevron-down');
                }
            });
        });
        
        // Função para validar tamanho dos arquivos
        function validarTamanhoArquivos(input, campoId) {
            const maxSize = 2 * 1024 * 1024; // 2MB em bytes
            const files = input.files;
            const mensagemErro = document.getElementById('mensagem_erro_' + campoId);
            let arquivosInvalidos = [];
            
            // Limpar mensagem anterior
            mensagemErro.style.display = 'none';
            
            // Validar cada arquivo
            for (let i = 0; i < files.length; i++) {
                if (files[i].size > maxSize) {
                    arquivosInvalidos.push(files[i].name + ' (' + (files[i].size / 1024 / 1024).toFixed(2) + ' MB)');
                }
            }
            
            // Se houver arquivos inválidos, mostrar erro e limpar input
            if (arquivosInvalidos.length > 0) {
                mensagemErro.innerHTML = '<i class="fas fa-exclamation-triangle"></i> Arquivos muito grandes:<br>' + 
                                        arquivosInvalidos.join('<br>') + 
                                        '<br><small>Tamanho máximo permitido: 2MB</small>';
                mensagemErro.style.display = 'block';
                input.value = ''; // Limpar seleção
                
                Swal.fire({
                    icon: 'warning',
                    title: 'Arquivos muito grandes',
                    html: 'Os seguintes arquivos excedem o limite de 2MB:<br><br>' + 
                          arquivosInvalidos.map(a => '• ' + a).join('<br>') +
                          '<br><br><small>Por favor, comprima ou reduza o tamanho dos arquivos antes de enviar.</small>',
                    confirmButtonColor: '#ff9800',
                    confirmButtonText: 'Entendi'
                });
            }
        }
        
        // Botão Gerar Dados de Teste
        document.getElementById('btn-gerar-dados-teste').addEventListener('click', function() {
            // Slug e título
            document.getElementById('slug').value = 'rifa-teste-' + Math.random().toString(36).substr(2, 9);
            document.getElementById('slug').dispatchEvent(new Event('input'));
            document.getElementById('titulo').value = 'Rifa Solidária - Teste';
            document.getElementById('descricao').value = 'Esta é uma rifa de teste criada para demonstrar o funcionamento do sistema.';
            
            // Prêmio e valor
            document.getElementById('premio').value = 'iPhone 15 Pro Max 256GB';
            document.getElementById('valor_numero').value = '50';
            
            // Regras
            document.getElementById('regras').value = '👉🏼 Cada número custa R$ 50,00;\n👉🏼 O sorteio será realizado através da Loteria Federal;\n👉🏼 O ganhador será aquele que possuir o número sorteado;\n👉🏼 O resultado será divulgado em nosso site;\n👉🏼 O prêmio será entregue em até 10 dias após a confirmação;\n👉🏼 O custo do envio será de inteira responsabilidade do ganhador;';
            
            // Configurações gerais
            document.getElementById('rodape_conteudo').value = '© Todos os direitos reservados.';
            document.getElementById('numero_whatsapp').value = '71999999999';
            document.getElementById('email_contato').value = 'contato@teste.com';
            
            // Datas (opcionais)
            const now = new Date();
            const tomorrow = new Date(now);
            tomorrow.setDate(tomorrow.getDate() + 1);
            const nextWeek = new Date(now);
            nextWeek.setDate(nextWeek.getDate() + 7);
            const nextMonth = new Date(now);
            nextMonth.setDate(nextMonth.getDate() + 30);
            
            function formatDateTime(date) {
                return date.toISOString().slice(0, 16);
            }
            
            document.getElementById('data_inicio').value = formatDateTime(tomorrow);
            document.getElementById('data_fim').value = formatDateTime(nextWeek);
            document.getElementById('data_sorteio').value = formatDateTime(nextMonth);
            
            Swal.fire({
                icon: 'success',
                title: 'Dados de teste gerados!',
                text: 'Todos os campos foram preenchidos com dados de exemplo.',
                confirmButtonColor: '#667eea'
            });
        });
        
        // Submissão AJAX
        document.getElementById('rifa-form').addEventListener('submit', function(e) {
            e.preventDefault();
            
            const form = this;
            const formData = new FormData(form);
            const submitBtn = document.getElementById('fixed-submit-rifa-btn');
            
            // Desabilitar botão
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Salvando...';
            
            fetch(form.action, {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').content,
                    'Accept': 'application/json'
                },
                body: formData
            })
            .then(response => {
                // Verificar se a resposta é JSON
                const contentType = response.headers.get("content-type");
                if (contentType && contentType.includes("application/json")) {
                    return response.json().then(data => ({ status: response.status, data }));
                } else {
                    // Se não for JSON, pode ser erro de validação em HTML
                    return response.text().then(text => ({ 
                        status: response.status, 
                        data: { errors: [], message: 'Erro ao processar: ' + response.status },
                        text 
                    }));
                }
            })
            .then(result => {
                console.log('Response:', result);
                
                if (result.status === 200 || result.data.success || result.data.message) {
                    Swal.fire({
                        icon: 'success',
                        title: 'Sucesso!',
                        text: 'Rifa criada com sucesso!',
                        confirmButtonColor: '#667eea'
                    }).then(() => {
                        window.location.href = result.data.redirect || '{{ route("admin.rifas.index") }}';
                    });
                } else if (result.data.errors) {
                    let errorMessage = 'Erro ao criar rifa:\n';
                    Object.keys(result.data.errors).forEach(key => {
                        errorMessage += key + ': ' + result.data.errors[key][0] + '\n';
                    });
                    Swal.fire({
                        icon: 'error',
                        title: 'Erro de Validação!',
                        text: errorMessage,
                        confirmButtonColor: '#667eea'
                    });
                } else if (result.data.message) {
                    Swal.fire({
                        icon: 'error',
                        title: 'Erro!',
                        text: result.data.message,
                        confirmButtonColor: '#667eea'
                    });
                }
            })
            .catch(error => {
                console.error('Error:', error);
                Swal.fire({
                    icon: 'error',
                    title: 'Erro!',
                    text: 'Erro ao criar rifa. Tente novamente.',
                    confirmButtonColor: '#667eea'
                });
            })
            .finally(() => {
                submitBtn.disabled = false;
                submitBtn.innerHTML = '<i class="fas fa-plus me-2"></i>Criar Rifa';
            });
        });
    </script>
@endsection
