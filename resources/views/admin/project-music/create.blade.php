@extends('layouts.app')

@section('title', (isset($track) ? 'Editar' : 'Nova') . ' Música - ' . $project->name)

@section('content')
<div class="container">
    <!-- Cabeçalho -->
    <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
            <h1 class="mb-2">
                <i class="fas fa-music me-2"></i>{{ isset($track) ? 'Editar' : 'Nova' }} Música
            </h1>
            <div class="project-name-badge">
                <i class="fas fa-users me-2"></i>
                <span class="project-name">{{ $project->name }}</span>
            </div>
        </div>
        <div class="d-flex gap-2">
            <a href="{{ route('admin.projects.music.index', $project->id) }}" class="btn btn-outline-secondary btn-sm">
                <i class="fas fa-arrow-left me-1"></i>Voltar
            </a>
        </div>
    </div>

    <!-- Formulário -->
    <div class="card border-0 shadow-sm card-shadow-custom">
        <div class="card-body">
            @if(session('success'))
                <div class="alert alert-success alert-dismissible fade show" role="alert">
                    <i class="fas fa-check-circle me-2"></i>{{ session('success') }}
                    <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
                </div>
            @endif

            @if($errors->any())
                <div class="alert alert-danger alert-dismissible fade show" role="alert">
                    <i class="fas fa-exclamation-triangle me-2"></i>
                    <strong>Erro!</strong> Corrija os seguintes problemas:
                    <ul class="mb-0 mt-2">
                        @foreach($errors->all() as $error)
                            <li>{{ $error }}</li>
                        @endforeach
                    </ul>
                    <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
                </div>
            @endif

            <form action="{{ isset($track) ? route('admin.project-music.update', [$project->id, $track->id]) : route('admin.project-music.store', $project->id) }}" 
                  method="POST" 
                  enctype="multipart/form-data">
                @csrf
                @if(isset($track))
                    @method('PUT')
                @endif

                <div class="row">
                    <!-- Informações Básicas -->
                    <div class="col-md-6">
                        <div class="row">
                            <div class="col-md-12 mb-3">
                                <label for="title" class="form-label">
                                    <i class="fas fa-music me-2"></i>Título da Música *
                                </label>
                                <input type="text" 
                                       class="form-control" 
                                       id="title" 
                                       name="title" 
                                       value="{{ old('title', isset($track) ? $track->title : '') }}" 
                                       required>
                            </div>
                        </div>

                        <!-- Seleção de Parceiros -->
                        <div class="mb-3">
                            <label for="partners" class="form-label">
                                <i class="fas fa-users me-2"></i>Parceiros do Projeto *
                            </label>
                            
                            <!-- Campo de busca -->
                            <div class="mb-3">
                                <input type="text" 
                                       class="form-control" 
                                       id="partner-search" 
                                       placeholder="Buscar parceiro por nome ou email...">
                            </div>
                            
                            <div class="partners-selection">
                                @if($projectPartners->count() > 0)
                                    <div class="row" id="partners-list">
                                        @foreach($projectPartners as $partner)
                                            <div class="col-md-6 col-lg-4 mb-2 partner-item" 
                                                 data-name="{{ strtolower($partner->name) }}" 
                                                 data-email="{{ strtolower($partner->email) }}">
                                                <div class="partner-card-wrapper">
                                                    <input type="checkbox" 
                                                           name="partners[]" 
                                                           value="{{ $partner->id }}" 
                                                           id="partner_{{ $partner->id }}"
                                                           class="partner-checkbox-input"
                                                           {{ old('partners') ? (in_array($partner->id, old('partners')) ? 'checked' : '') : (isset($track) && $track->partners && in_array($partner->id, $track->partners) ? 'checked' : '') }}>
                                                    <label for="partner_{{ $partner->id }}" class="partner-card">
                                                        @if($partner->profile_photo && \Storage::disk('public')->exists($partner->profile_photo))
                                                            <img src="{{ asset('storage/' . $partner->profile_photo) }}" 
                                                                 alt="{{ $partner->name }}" 
                                                                 class="partner-photo">
                                                        @else
                                                            <div class="partner-photo-placeholder">
                                                                <i class="fas fa-user"></i>
                                                            </div>
                                                        @endif
                                                        <div class="partner-info">
                                                            <strong>{{ $partner->name }}</strong>
                                                            <small class="text-muted d-block">{{ $partner->email }}</small>
                                                        </div>
                                                    </label>
                                                </div>
                                            </div>
                                        @endforeach
                                    </div>
                                @else
                                    <div class="alert alert-warning">
                                        <i class="fas fa-exclamation-triangle me-2"></i>
                                        Nenhum parceiro cadastrado neste projeto. 
                                        <a href="{{ route('admin.project-settings.index') }}" class="alert-link">
                                            Adicione parceiros ao projeto
                                        </a>
                                    </div>
                                @endif
                            </div>
                            <div class="form-text">
                                <i class="fas fa-info-circle me-1"></i>
                                Selecione os parceiros que participaram desta música
                            </div>
                        </div>

                        <!-- Upload de Arquivo -->
                        <div class="mb-3">
                            <label for="audio_file" class="form-label">
                                <i class="fas fa-file-audio me-2"></i>Arquivo de Áudio @if(!isset($track)) * @endif
                            </label>
                            <input class="form-control" 
                                   type="file" 
                                   id="audio_file" 
                                   name="audio_file" 
                                   accept="audio/*"
                                   @if(!isset($track)) required @endif>
                            <div class="form-text">
                                <i class="fas fa-info-circle me-1"></i>
                                Formatos aceitos: MP3, WAV, OGG, M4A. Tamanho máximo: 50MB.
                                @if(isset($track) && $track->file_name)
                                    <br><strong>Arquivo atual:</strong> {{ $track->file_name }}
                                @endif
                            </div>
                        </div>

                        <!-- Upload de Capa -->
                        <div class="mb-3">
                            <label for="cover_image" class="form-label">
                                <i class="fas fa-image me-2"></i>Capa da Música
                            </label>
                            <input class="form-control" 
                                   type="file" 
                                   id="cover_image" 
                                   name="cover_image" 
                                   accept="image/*">
                            <div class="form-text">
                                <i class="fas fa-info-circle me-1"></i>
                                Formatos aceitos: JPG, PNG, GIF. Tamanho máximo: 5MB.
                                @if(isset($track) && $track->cover_image)
                                    <br><strong>Capa atual:</strong> {{ $track->cover_image }}
                                    <br><img src="{{ asset('storage/' . $track->cover_image) }}" 
                                           alt="Capa atual" 
                                           class="mt-2" 
                                           style="max-width: 150px; max-height: 150px; border-radius: 8px;">
                                @endif
                            </div>
                        </div>

                        <!-- Configurações -->
                        <div class="card bg-light p-3">
                            <h6 class="mb-3"><i class="fas fa-cog me-2"></i>Configurações</h6>
                            <div class="form-check form-switch mb-2">
                                <input class="form-check-input" 
                                       type="checkbox" 
                                       id="is_active" 
                                       name="is_active" 
                                       value="1"
                                       {{ old('is_active', isset($track) ? $track->is_active : true) ? 'checked' : '' }}>
                                <label class="form-check-label" for="is_active">
                                    <i class="fas fa-eye me-1"></i>Música ativa
                                </label>
                                <div class="form-text">Músicas inativas não aparecem na galeria</div>
                            </div>
                            <div class="form-check form-switch mb-2">
                                <input class="form-check-input" 
                                       type="checkbox" 
                                       id="is_featured" 
                                       name="is_featured" 
                                       value="1"
                                       {{ old('is_featured', isset($track) ? $track->is_featured : false) ? 'checked' : '' }}>
                                <label class="form-check-label" for="is_featured">
                                    <i class="fas fa-star me-1"></i>Música em destaque
                                </label>
                                <div class="form-text">Músicas em destaque aparecem primeiro</div>
                            </div>
                        </div>

                        @if(isset($track))
                            <div class="card mt-3">
                                <div class="card-header">
                                    <h6 class="mb-0">
                                        <i class="fas fa-info-circle me-2"></i>Informações
                                    </h6>
                                </div>
                                <div class="card-body">
                                    <small class="text-muted">
                                        <strong>Criado:</strong> {{ $track->created_at->format('d/m/Y H:i') }}<br>
                                        <strong>Por:</strong> {{ $track->uploader->name }}<br>
                                        @if($track->file_size)
                                            <strong>Tamanho:</strong> {{ number_format($track->file_size / 1024 / 1024, 2) }} MB<br>
                                        @endif
                                        @if($track->play_count)
                                            <strong>Reproduções:</strong> {{ $track->play_count }}
                                        @endif
                                    </small>
                                </div>
                            </div>
                        @endif
                    </div>

                    <!-- Campos da Direita -->
                    <div class="col-md-6">
                        <div class="row">
                            <div class="col-md-6 mb-3">
                                <label for="category_id" class="form-label">
                                    <i class="fas fa-tags me-2"></i>Gênero Musical *
                                </label>
                                <select class="form-select" id="category_id" name="category_id" required>
                                    <option value="">Selecione um gênero</option>
                                    @foreach($categories as $mainGenre)
                                        <optgroup label="{{ $mainGenre->name }}">
                                            @if($mainGenre->activeChildren->count() > 0)
                                                @foreach($mainGenre->activeChildren as $subGenre)
                                                    <option value="{{ $subGenre->id }}" 
                                                            {{ old('category_id', isset($track) ? $track->category_id : '') == $subGenre->id ? 'selected' : '' }}>
                                                        {{ $subGenre->name }}
                                                    </option>
                                                    @if($subGenre->activeChildren->count() > 0)
                                                        @foreach($subGenre->activeChildren as $subSubGenre)
                                                            <option value="{{ $subSubGenre->id }}" 
                                                                    {{ old('category_id', isset($track) ? $track->category_id : '') == $subSubGenre->id ? 'selected' : '' }}>
                                                                &nbsp;&nbsp;{{ $subSubGenre->name }}
                                                            </option>
                                                        @endforeach
                                                    @endif
                                                @endforeach
                                            @else
                                                <option value="{{ $mainGenre->id }}" 
                                                        {{ old('category_id', isset($track) ? $track->category_id : '') == $mainGenre->id ? 'selected' : '' }}>
                                                    {{ $mainGenre->name }}
                                                </option>
                                            @endif
                                        </optgroup>
                                    @endforeach
                                </select>
                            </div>

                            <div class="col-md-6 mb-3">
                                <label for="duration" class="form-label">
                                    <i class="fas fa-clock me-2"></i>Duração
                                </label>
                                <input type="text" 
                                       class="form-control" 
                                       id="duration" 
                                       name="duration" 
                                       value="{{ old('duration', isset($track) ? $track->duration : '') }}"
                                       placeholder="Será detectada automaticamente"
                                       readonly>
                                <div class="form-text">
                                    <i class="fas fa-info-circle me-1"></i>
                                    A duração será detectada automaticamente quando o arquivo for carregado
                                </div>
                            </div>
                        </div>

                        <div class="mb-3 d-flex flex-column" style="height: calc(100vh - 500px); min-height: 300px;">
                            <label for="description" class="form-label">
                                <i class="fas fa-align-left me-2"></i>Letra da Música
                            </label>
                            <textarea class="form-control flex-grow-1 lyrics-notebook" 
                                      id="description" 
                                      name="description" 
                                      placeholder="Letra da música...">{{ old('description', isset($track) ? $track->description : '') }}</textarea>
                        </div>
                    </div>
                </div>

                <!-- Botões -->
                <div class="row mt-4">
                    <div class="col-12">
                        <div class="d-flex justify-content-end gap-2">
                            <a href="{{ route('admin.projects.music.index', $project->id) }}" class="btn btn-secondary">
                                <i class="fas fa-times me-2"></i>Cancelar
                            </a>
                            <button type="submit" class="btn btn-primary">
                                <i class="fas fa-save me-2"></i>{{ isset($track) ? 'Atualizar' : 'Salvar' }} Música
                            </button>
                        </div>
                    </div>
                </div>
            </form>
        </div>
    </div>
</div>

<style>
/* Efeito de pauta de caderno para o campo de letra */
.lyrics-notebook {
    background-image: 
        linear-gradient(to bottom, transparent 0%, transparent 15px, #e3d1ae 15px, #e3d1ae 16px, transparent 16px),
        linear-gradient(to bottom, transparent 0%, transparent 43px, #e3d1ae 43px, #e3d1ae 44px, transparent 44px),
        linear-gradient(to bottom, transparent 0%, transparent 71px, #e3d1ae 71px, #e3d1ae 72px, transparent 72px),
        linear-gradient(to bottom, transparent 0%, transparent 99px, #e3d1ae 99px, #e3d1ae 100px, transparent 100px),
        linear-gradient(to bottom, transparent 0%, transparent 127px, #e3d1ae 127px, #e3d1ae 128px, transparent 128px),
        linear-gradient(to bottom, transparent 0%, transparent 155px, #e3d1ae 155px, #e3d1ae 156px, transparent 156px),
        linear-gradient(to bottom, transparent 0%, transparent 183px, #e3d1ae 183px, #e3d1ae 184px, transparent 184px),
        linear-gradient(to bottom, transparent 0%, transparent 211px, #e3d1ae 211px, #e3d1ae 212px, transparent 212px),
        linear-gradient(to bottom, transparent 0%, transparent 239px, #e3d1ae 239px, #e3d1ae 240px, transparent 240px),
        linear-gradient(to bottom, transparent 0%, transparent 267px, #e3d1ae 267px, #e3d1ae 268px, transparent 268px);
    background-size: 100% 28px;
    background-repeat: repeat-y;
    line-height: 28px;
    padding-top: 16px;
    background-color: #fffdfb;
    font-family: 'Courier New', monospace;
    font-size: 16px;
}

.lyrics-notebook:focus {
    background-image: 
        linear-gradient(to bottom, transparent 0%, transparent 15px, #d4c19a 15px, #d4c19a 16px, transparent 16px),
        linear-gradient(to bottom, transparent 0%, transparent 43px, #d4c19a 43px, #d4c19a 44px, transparent 44px),
        linear-gradient(to bottom, transparent 0%, transparent 71px, #d4c19a 71px, #d4c19a 72px, transparent 72px),
        linear-gradient(to bottom, transparent 0%, transparent 99px, #d4c19a 99px, #d4c19a 100px, transparent 100px),
        linear-gradient(to bottom, transparent 0%, transparent 127px, #d4c19a 127px, #d4c19a 128px, transparent 128px),
        linear-gradient(to bottom, transparent 0%, transparent 155px, #d4c19a 155px, #d4c19a 156px, transparent 156px),
        linear-gradient(to bottom, transparent 0%, transparent 183px, #d4c19a 183px, #d4c19a 184px, transparent 184px),
        linear-gradient(to bottom, transparent 0%, transparent 211px, #d4c19a 211px, #d4c19a 212px, transparent 212px),
        linear-gradient(to bottom, transparent 0%, transparent 239px, #d4c19a 239px, #d4c19a 240px, transparent 240px),
        linear-gradient(to bottom, transparent 0%, transparent 267px, #d4c19a 267px, #d4c19a 268px, transparent 268px);
}

/* Estilo do nome do projeto */
.project-name-badge {
    display: inline-flex;
    align-items: center;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    padding: 0.75rem 1.5rem;
    border-radius: 25px;
    font-weight: 600;
    font-size: 1.1rem;
    box-shadow: 0 4px 15px rgba(102, 126, 234, 0.3);
    border: 2px solid rgba(255, 255, 255, 0.2);
    transition: all 0.3s ease;
    margin-top: 0.5rem;
}

.project-name-badge:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
}

.project-name-badge i {
    font-size: 1.2rem;
    opacity: 0.9;
}

.project-name {
    font-weight: 700;
    letter-spacing: 0.5px;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
}

/* Estilo dos parceiros */
.partners-selection {
    background-color: #f8f9fa;
    border: 1px solid #dee2e6;
    border-radius: 0.375rem;
    padding: 1rem;
}

.partner-card-wrapper {
    position: relative;
    width: 100%;
}

.partner-checkbox-input {
    position: absolute;
    top: 0.5rem;
    left: 0.5rem;
    z-index: 10;
    width: 13.36px;
    height: 13.36px;
    margin: 0;
    cursor: pointer;
}

.partner-card {
    display: flex;
    align-items: center;
    padding: 0.75rem;
    background-color: white;
    border: 1px solid #dee2e6;
    border-radius: 0.375rem;
    transition: all 0.2s ease;
    cursor: pointer;
    width: 100%;
    margin: 0;
    min-height: 80px;
    position: relative;
}

.partner-card:hover {
    border-color: #0d6efd;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.partner-checkbox-input:checked + .partner-card {
    border-color: #0d6efd;
    background-color: #e7f3ff;
    box-shadow: 0 2px 4px rgba(13, 110, 253, 0.2);
}

.partner-photo {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    object-fit: cover;
    margin-right: 0.75rem;
    border: 2px solid #dee2e6;
    flex-shrink: 0;
}

.partner-photo-placeholder {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background-color: #6c757d;
    color: white;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-right: 0.75rem;
    border: 2px solid #dee2e6;
    flex-shrink: 0;
}

.partner-info {
    flex: 1;
    min-width: 0;
}

.partner-info strong {
    display: block;
    font-size: 0.9rem;
    margin-bottom: 0.25rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.partner-info small {
    font-size: 0.75rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.form-check-input {
    margin-top: 0.25rem;
}

.form-check-label {
    cursor: pointer;
    margin-bottom: 0;
}
</style>

<script>
document.addEventListener('DOMContentLoaded', function() {
    // Busca de parceiros
    const partnerSearch = document.getElementById('partner-search');
    const partnerItems = document.querySelectorAll('.partner-item');
    
    if (partnerSearch) {
        partnerSearch.addEventListener('input', function(e) {
            const searchTerm = e.target.value.toLowerCase();
            
            partnerItems.forEach(function(item) {
                const name = item.getAttribute('data-name');
                const email = item.getAttribute('data-email');
                
                if (name.includes(searchTerm) || email.includes(searchTerm)) {
                    item.style.display = 'block';
                } else {
                    item.style.display = 'none';
                }
            });
        });
    }
    
    // Detecção de duração do arquivo de áudio (Version 2.0 - Web Audio API)
    document.getElementById('audio_file').addEventListener('change', function(e) {
        console.log("[MusicValidator-Admin] Version 2.0 loaded");
        const file = e.target.files[0];
        const durationField = document.getElementById('duration');
        
        if (file) {
            // Verificar tamanho do arquivo (50MB = 50 * 1024 * 1024 bytes)
            const maxSize = 50 * 1024 * 1024;
            if (file.size > maxSize) {
                Swal.fire({
                    icon: 'error',
                    title: 'Arquivo muito grande',
                    html: `Tamanho máximo permitido: <strong>50MB</strong><br>Tamanho do arquivo: <strong>${(file.size / 1024 / 1024).toFixed(2)}MB</strong>`,
                    confirmButtonText: 'OK'
                });
                e.target.value = '';
                durationField.value = '';
                return;
            }
            
            // Verificar formato do arquivo
            const allowedTypes = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4'];
            if (!allowedTypes.includes(file.type)) {
                Swal.fire({
                    icon: 'error',
                    title: 'Formato não suportado',
                    text: 'Use MP3, WAV, OGG ou M4A.',
                    confirmButtonText: 'OK'
                });
                e.target.value = '';
                durationField.value = '';
                return;
            }
            
            // Detectar duração usando Web Audio API (Alta Precisão)
            detectAudioDuration(file, durationField);

            // Mostrar informações do arquivo
            const fileInfo = document.createElement('div');
            fileInfo.className = 'alert alert-info mt-2';
            fileInfo.innerHTML = `
                <i class="fas fa-file-audio me-2"></i>
                <strong>Arquivo selecionado:</strong> ${file.name}<br>
                <strong>Tamanho:</strong> ${(file.size / 1024 / 1024).toFixed(2)} MB<br>
                <strong>Tipo:</strong> ${file.type}
            `;
            
            // Remover informações anteriores
            const existingInfo = document.querySelector('.alert-info');
            if (existingInfo) {
                existingInfo.remove();
            }
            
            e.target.parentNode.appendChild(fileInfo);
        } else {
            durationField.value = '';
            durationField.classList.remove('text-success', 'text-danger');
            durationField.classList.add('text-muted');
            
            // Remover informações do arquivo
            const existingInfo = document.querySelector('.alert-info');
            if (existingInfo) {
                existingInfo.remove();
            }
        }
    });
    
    async function detectAudioDuration(file, durationField) {
        try {
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const arrayBuffer = await file.arrayBuffer();
            const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
            
            const duration = audioBuffer.duration;
            const minutes = Math.floor(duration / 60);
            const seconds = Math.floor(duration % 60);
            const formattedDuration = minutes + ':' + (seconds < 10 ? '0' : '') + seconds;
            
            durationField.value = formattedDuration;
            durationField.classList.remove('text-muted');
            durationField.classList.add('text-success');
            
            audioCtx.close();
        } catch (e) {
            console.error('[MusicValidator] Erro ao detectar duração:', e);
            durationField.value = 'Erro ao detectar';
            durationField.classList.remove('text-muted');
            durationField.classList.add('text-danger');
        }
    }
});
</script>
@endsection
