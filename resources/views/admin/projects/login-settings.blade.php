@extends('layouts.app')

@section('title', 'Configurações de Login - ' . $project->name)

@section('content')
<div class="container">
    <!-- Cabeçalho -->
    <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
            <h1 class="mb-0">
                <i class="fas fa-sign-in-alt me-2"></i>Configurações de Login
            </h1>
            <p class="text-muted mb-0">Personalize a tela de login do projeto {{ $project->name }}</p>
        </div>
        <div class="d-flex gap-2">
            <a href="{{ route('projects.index') }}" class="btn btn-outline-secondary btn-sm">
                <i class="fas fa-arrow-left me-1"></i>Voltar aos Projetos
            </a>
        </div>
    </div>

    <!-- Formulário Principal -->
    <div class="card border-0 shadow-sm card-shadow-custom">
        <div class="card-body p-4">
            <form id="loginSettingsForm" method="POST" action="{{ route('admin.projects.login-settings.update', $project) }}" enctype="multipart/form-data">
                @csrf
                @method('PUT')

                <!-- Background -->
                <div class="mb-5">
                    <h5 class="text-primary mb-4">
                        <i class="fas fa-image me-2"></i>Background
                    </h5>
                    <div class="row g-3">
                        <div class="col-md-6">
                            <label for="login_background_image" class="form-label">
                                Imagem de Fundo
                            </label>
                            <input type="file" 
                                   class="form-control @error('login_background_image') is-invalid @enderror" 
                                   id="login_background_image" 
                                   name="login_background_image" 
                                   accept="image/*">
                            @error('login_background_image')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                            <div class="form-text">
                                Formatos aceitos: JPEG, PNG, JPG, GIF, SVG. Tamanho máximo: 100MB.
                            </div>
                        </div>
                        <div class="col-md-6">
                            <label for="login_background_video" class="form-label">
                                Vídeo de Fundo
                            </label>
                            <input type="file" 
                                   class="form-control @error('login_background_video') is-invalid @enderror" 
                                   id="login_background_video" 
                                   name="login_background_video" 
                                   accept="video/*">
                            @error('login_background_video')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                            <div class="form-text">
                                Formatos aceitos: MP4, WebM, OGG. Tamanho máximo: 500MB.
                            </div>
                        </div>
                    </div>

                    <!-- Preview das mídias atuais -->
                    <div class="row g-3 mt-3">
                        @if($project->login_background_image)
                        <div class="col-md-6">
                            <label class="form-label">Imagem Atual</label>
                            <div class="d-flex align-items-center">
                                <img src="{{ asset('storage/' . $project->login_background_image) }}" 
                                     alt="Imagem de fundo atual" 
                                     class="rounded me-3" 
                                     style="width: 100px; height: 60px; object-fit: cover;">
                                <button type="button" 
                                        class="btn btn-outline-danger btn-sm" 
                                        onclick="removeBackgroundImage()">
                                    <i class="fas fa-trash me-1"></i>Remover
                                </button>
                            </div>
                        </div>
                        @endif

                        @if($project->login_background_video)
                        <div class="col-md-6">
                            <label class="form-label">Vídeo Atual</label>
                            <div class="d-flex align-items-center">
                                <video class="rounded me-3" 
                                       style="width: 100px; height: 60px; object-fit: cover;" 
                                       muted>
                                    <source src="{{ asset('storage/' . $project->login_background_video) }}" type="video/mp4">
                                </video>
                                <button type="button" 
                                        class="btn btn-outline-danger btn-sm" 
                                        onclick="removeBackgroundVideo()">
                                    <i class="fas fa-trash me-1"></i>Remover
                                </button>
                            </div>
                        </div>
                        @endif
                    </div>
                </div>

                <!-- Posicionamento -->
                <div class="mb-5">
                    <h5 class="text-primary mb-4">
                        <i class="fas fa-align-center me-2"></i>Posicionamento
                    </h5>
                    <div class="row g-3">
                        <div class="col-md-12">
                            <label for="login_position" class="form-label">
                                Posição da Área de Login
                            </label>
                            <select name="login_position" id="login_position" class="form-select @error('login_position') is-invalid @enderror">
                                <option value="center" {{ old('login_position', $project->login_position) == 'center' ? 'selected' : '' }}>Centro</option>
                                <option value="left" {{ old('login_position', $project->login_position) == 'left' ? 'selected' : '' }}>Lado Esquerdo</option>
                                <option value="right" {{ old('login_position', $project->login_position) == 'right' ? 'selected' : '' }}>Lado Direito</option>
                            </select>
                            @error('login_position')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                    </div>
                </div>

                <!-- Overlay -->
                <div class="mb-5">
                    <h5 class="text-primary mb-4">
                        <i class="fas fa-layer-group me-2"></i>Overlay
                    </h5>
                    <div class="row g-3">
                        <div class="col-md-6">
                            <label for="login_overlay_color" class="form-label">
                                Cor do Overlay
                            </label>
                            <input type="color" 
                                   class="form-control form-control-color @error('login_overlay_color') is-invalid @enderror" 
                                   id="login_overlay_color" 
                                   name="login_overlay_color" 
                                   value="{{ old('login_overlay_color', $project->login_overlay_color ?? '#000000') }}">
                            @error('login_overlay_color')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                        <div class="col-md-6">
                            <label for="login_overlay_opacity" class="form-label">
                                Opacidade do Overlay
                            </label>
                            <input type="range" 
                                   class="form-range @error('login_overlay_opacity') is-invalid @enderror" 
                                   id="login_overlay_opacity" 
                                   name="login_overlay_opacity" 
                                   min="0" 
                                   max="1" 
                                   step="0.1" 
                                   value="{{ old('login_overlay_opacity', $project->login_overlay_opacity ?? 0.5) }}">
                            <div class="form-text">
                                <span id="opacityValue">{{ old('login_overlay_opacity', $project->login_overlay_opacity ?? 0.5) }}</span>
                            </div>
                            @error('login_overlay_opacity')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                    </div>
                </div>

                <!-- Cores do Card -->
                <div class="mb-5">
                    <h5 class="text-primary mb-4">
                        <i class="fas fa-palette me-2"></i>Cores do Card de Login
                    </h5>
                    <div class="row g-3">
                        <div class="col-md-6">
                            <label for="login_card_background" class="form-label">
                                Cor de Fundo do Card
                            </label>
                            <input type="color" 
                                   class="form-control form-control-color @error('login_card_background') is-invalid @enderror" 
                                   id="login_card_background" 
                                   name="login_card_background" 
                                   value="{{ old('login_card_background', $project->login_card_background ?? '#ffffff') }}">
                            @error('login_card_background')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                        <div class="col-md-6">
                            <label for="login_card_text_color" class="form-label">
                                Cor do Texto do Card
                            </label>
                            <input type="color" 
                                   class="form-control form-control-color @error('login_card_text_color') is-invalid @enderror" 
                                   id="login_card_text_color" 
                                   name="login_card_text_color" 
                                   value="{{ old('login_card_text_color', $project->login_card_text_color ?? '#333333') }}">
                            @error('login_card_text_color')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                    </div>
                </div>

                <!-- Cores do Botão -->
                <div class="mb-5">
                    <h5 class="text-primary mb-4">
                        <i class="fas fa-mouse-pointer me-2"></i>Cores do Botão
                    </h5>
                    <div class="row g-3">
                        <div class="col-md-6">
                            <label for="login_button_color" class="form-label">
                                Cor do Botão
                            </label>
                            <input type="color" 
                                   class="form-control form-control-color @error('login_button_color') is-invalid @enderror" 
                                   id="login_button_color" 
                                   name="login_button_color" 
                                   value="{{ old('login_button_color', $project->login_button_color ?? '#667eea') }}">
                            @error('login_button_color')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                        <div class="col-md-6">
                            <label for="login_button_text_color" class="form-label">
                                Cor do Texto do Botão
                            </label>
                            <input type="color" 
                                   class="form-control form-control-color @error('login_button_text_color') is-invalid @enderror" 
                                   id="login_button_text_color" 
                                   name="login_button_text_color" 
                                   value="{{ old('login_button_text_color', $project->login_button_text_color ?? '#ffffff') }}">
                            @error('login_button_text_color')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                    </div>
                </div>

                <!-- Botões -->
                <div class="d-flex justify-content-end gap-2">
                    <a href="{{ route('projects.index') }}" class="btn btn-outline-secondary">
                        <i class="fas fa-times me-1"></i>Cancelar
                    </a>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save me-1"></i>Salvar Configurações
                    </button>
                </div>
            </form>
        </div>
    </div>
</div>

<style>
.card-shadow-custom {
    box-shadow: 0 0.125rem 0.25rem rgba(0, 0, 0, 0.075) !important;
}

.text-primary {
    color: #0d6efd !important;
}
</style>

<script>
document.addEventListener('DOMContentLoaded', function() {
    // Atualizar valor da opacidade em tempo real
    const opacitySlider = document.getElementById('login_overlay_opacity');
    const opacityValue = document.getElementById('opacityValue');
    
    opacitySlider.addEventListener('input', function() {
        opacityValue.textContent = this.value;
    });
});

function removeBackgroundImage() {
    Swal.fire({
        title: 'Confirmar remoção',
        text: 'Tem certeza que deseja remover a imagem de fundo?',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Sim, remover',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#dc3545',
        cancelButtonColor: '#6c757d'
    }).then((result) => {
        if (result.isConfirmed) {
        fetch('{{ route("admin.projects.login-settings.remove-image", $project) }}', {
            method: 'POST',
            headers: {
                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
                'Content-Type': 'application/json',
            },
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                location.reload();
            } else {
                Swal.fire({
                    icon: 'error',
                    title: 'Erro',
                    text: 'Erro ao remover imagem: ' + data.message,
                    confirmButtonText: 'OK'
                });
            }
        })
        .catch(error => {
            console.error('Error:', error);
            Swal.fire({
                icon: 'error',
                title: 'Erro',
                text: 'Erro ao remover imagem',
                confirmButtonText: 'OK'
            });
        });
        }
    });
}

function removeBackgroundVideo() {
    Swal.fire({
        title: 'Confirmar remoção',
        text: 'Tem certeza que deseja remover o vídeo de fundo?',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Sim, remover',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#dc3545',
        cancelButtonColor: '#6c757d'
    }).then((result) => {
        if (result.isConfirmed) {
        fetch('{{ route("admin.projects.login-settings.remove-video", $project) }}', {
            method: 'POST',
            headers: {
                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
                'Content-Type': 'application/json',
            },
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                location.reload();
            } else {
                Swal.fire({
                    icon: 'error',
                    title: 'Erro',
                    text: 'Erro ao remover vídeo: ' + data.message,
                    confirmButtonText: 'OK'
                });
            }
        })
        .catch(error => {
            console.error('Error:', error);
            Swal.fire({
                icon: 'error',
                title: 'Erro',
                text: 'Erro ao remover vídeo',
                confirmButtonText: 'OK'
            });
        });
        }
    });
}
</script>
@endsection

