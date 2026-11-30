@extends('layouts.app')

@section('title', 'Editar Perfil - ' . $user->name)

@section('content')
<div class="container py-5">
    <!-- Cabeçalho Premium -->
    <div class="row mb-5" data-aos="fade-down">
        <div class="col-12 text-center">
            <h1 class="display-5 fw-bold mb-2" style="background: var(--gradient-primary); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">
                Gerenciar Perfil
            </h1>
            <p class="text-muted lead">Atualize suas informações e mantenha sua conta segura</p>
            <div class="d-flex justify-content-center mt-3">
                <!-- Desktop: Fechar Janela -->
                <button onclick="window.close();" class="btn btn-link text-decoration-none text-muted d-none d-lg-inline-block">
                    <i class="fas fa-times me-2"></i>Fechar Janela
                </button>
                <!-- Mobile: Voltar -->
                <button onclick="if(window.history.length > 1) { window.history.back(); } else { window.location.href='/'; }" class="btn btn-link text-decoration-none text-muted d-lg-none">
                    <i class="fas fa-arrow-left me-2"></i>Voltar
                </button>
            </div>
        </div>
    </div>

    <div class="row justify-content-center">
        <div class="col-lg-10">
            <div class="card card-premium" data-aos="fade-up">
                <div class="card-body p-lg-5">
                    @if(session('success'))
                        <div class="alert alert-success border-0 shadow-sm mb-4" style="border-radius: 12px; background: #ecfdf5; color: #065f46;">
                            <i class="fas fa-check-circle me-2"></i>{{ session('success') }}
                        </div>
                    @endif

                    <form action="{{ route('profile.update') }}" method="POST" enctype="multipart/form-data" id="profileForm">
                        @csrf
                        @method('PUT')

                        <div class="row g-5">
                            <!-- Coluna da Foto -->
                            <div class="col-md-4 text-center border-md-end">
                                <div class="profile-photo-wrapper mb-4">
                                    <div class="profile-photo-preview" id="photoPreview">
                                        @php
                                            $photoUrl = $user->profile_photo && \Storage::disk('public')->exists($user->profile_photo) 
                                                ? asset('storage/' . $user->profile_photo) . '?v=' . time()
                                                : null;
                                        @endphp
                                        
                                        @if($photoUrl)
                                            <img src="{{ $photoUrl }}" alt="Avatar" id="currentAvatar">
                                        @else
                                            <i class="fas fa-user-circle fa-6x text-light"></i>
                                        @endif
                                    </div>
                                    <label for="profile_photo" class="photo-edit-button" title="Alterar Foto">
                                        <i class="fas fa-camera"></i>
                                    </label>
                                    <input type="file" id="profile_photo" name="profile_photo" class="d-none" accept="image/*">
                                </div>

                                <h4 class="fw-bold mb-1">{{ $user->name }}</h4>
                                <p class="text-muted small mb-4">{{ $user->email }}</p>

                                @if($user->profile_photo)
                                    <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-3" onclick="removePhoto()">
                                        <i class="fas fa-trash-alt me-1"></i>Remover Foto
                                    </button>
                                @endif

                                <div class="mt-4 p-3 bg-light rounded-4 text-start small text-muted">
                                    <h6 class="fw-bold mb-2 small text-uppercase">Créditos de Uso</h6>
                                    <div class="d-flex justify-content-between align-items-center">
                                        <span>Saldo atual:</span>
                                        <span class="badge bg-primary rounded-pill">{{ session('credits_available', 0) }}</span>
                                    </div>
                                </div>
                            </div>

                            <!-- Coluna do Formulário -->
                            <div class="col-md-8">
                                <!-- Seção: Dados Básicos -->
                                <div class="section-title">
                                    <i class="fas fa-id-card"></i>Dados Pessoais
                                </div>
                                <div class="row g-3 mb-5">
                                    <div class="col-md-12">
                                        <label for="name" class="form-label">Nome Completo</label>
                                        <input type="text" class="form-control" id="name" name="name" value="{{ old('name', $user->name) }}" required placeholder="Seu nome completo">
                                    </div>
                                    <div class="col-md-7">
                                        <label for="email" class="form-label">E-mail Principal</label>
                                        <input type="email" class="form-control" id="email" name="email" value="{{ old('email', $user->email) }}" required placeholder="exemplo@email.com">
                                    </div>
                                    <div class="col-md-5">
                                        <label class="form-label">Telefone</label>
                                        <input type="text" class="form-control" value="{{ $user->phone }}" readonly disabled style="cursor: not-allowed; opacity: 0.7;">
                                    </div>
                                </div>

                                <!-- Seção: Segurança -->
                                <div class="section-title">
                                    <i class="fas fa-shield-alt"></i>Segurança da Conta
                                </div>
                                <div class="row g-3 mb-5">
                                    <div class="col-md-6">
                                        <label for="password" class="form-label">Nova Senha</label>
                                        <input type="password" class="form-control" id="password" name="password" placeholder="Mínimo 4 caracteres">
                                    </div>
                                    <div class="col-md-6">
                                        <label for="password_confirmation" class="form-label">Confirmar Nova Senha</label>
                                        <input type="password" class="form-control" id="password_confirmation" name="password_confirmation" placeholder="Repita a senha">
                                    </div>
                                    <div class="col-12 mt-2">
                                        <div class="alert alert-info border-0 text-dark small py-2 rounded-3" style="background: rgba(99, 102, 241, 0.05);">
                                            <i class="fas fa-info-circle me-2 text-primary"></i>Deixe os campos de senha em branco se não desejar alterá-la.
                                        </div>
                                    </div>
                                </div>

                                <div class="d-flex justify-content-end">
                                    <button type="submit" class="btn btn-save text-uppercase px-5">
                                        <i class="fas fa-check-circle me-2"></i>Salvar Perfil
                                    </button>
                                </div>
                            </div>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    </div>
</div>
</div>

    /* Estilos Premium vindo da Home */
    :root {
        --primary: #6366f1;
        --secondary: #a855f7;
        --dark: #1e293b;
        --gradient-primary: linear-gradient(135deg, #6366f1 0%, #a855f7 100%);
        --gradient-surface: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
    }

    .card-premium {
        background: rgba(255, 255, 255, 0.9);
        backdrop-filter: blur(10px);
        border: 1px solid rgba(255, 255, 255, 0.4);
        border-radius: 24px;
        box-shadow: 0 20px 40px rgba(0,0,0,0.05);
        overflow: hidden;
        transition: transform 0.3s ease;
    }

    .profile-photo-wrapper {
        position: relative;
        width: 160px;
        height: 160px;
        margin: 0 auto;
    }

    .profile-photo-preview {
        width: 100%;
        height: 100%;
        border-radius: 50%;
        object-fit: cover;
        border: 4px solid #fff;
        box-shadow: 0 8px 25px rgba(0,0,0,0.1);
        background: #f1f5f9;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
    }

    .profile-photo-preview img {
        width: 100%;
        height: 100%;
        object-fit: cover;
    }

    .photo-edit-button {
        position: absolute;
        bottom: 5px;
        right: 5px;
        width: 42px;
        height: 42px;
        border-radius: 50%;
        background: var(--gradient-primary);
        color: white;
        display: flex;
        align-items: center;
        justify-content: center;
        border: 3px solid #fff;
        cursor: pointer;
        box-shadow: 0 4px 10px rgba(99, 102, 241, 0.3);
        transition: all 0.3s ease;
    }

    .photo-edit-button:hover {
        transform: scale(1.1);
    }

    .form-label {
        font-weight: 600;
        color: var(--dark);
        margin-bottom: 8px;
        font-size: 0.95rem;
    }

    .form-control {
        padding: 12px 18px;
        border-radius: 12px;
        border: 2px solid #f1f5f9;
        transition: all 0.3s ease;
        background: #f8fafc;
    }

    .form-control:focus {
        border-color: var(--primary);
        background: #fff;
        box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.1);
    }

    .btn-save {
        background: var(--gradient-primary);
        color: white;
        border: none;
        padding: 14px 40px;
        border-radius: 50px;
        font-weight: 700;
        letter-spacing: 0.5px;
        box-shadow: 0 10px 20px rgba(99, 102, 241, 0.3);
        transition: all 0.3s ease;
    }

    .btn-save:hover {
        transform: translateY(-2px);
        box-shadow: 0 15px 25px rgba(99, 102, 241, 0.4);
    }

    .section-title {
        font-size: 1.1rem;
        font-weight: 700;
        margin-bottom: 20px;
        padding-bottom: 10px;
        border-bottom: 2px solid #f1f5f9;
        display: flex;
        align-items: center;
    }

    .section-title i {
        margin-right: 10px;
        color: var(--primary);
    }
</style>

    // Preview da foto do perfil (Ajustado para o novo layout)
    document.getElementById('profile_photo').addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            // Verificar tamanho
            if (file.size > 10 * 1024 * 1024) {
                Swal.fire({ icon: 'error', title: 'Arquivo muito grande', text: 'Máximo 10MB' });
                return;
            }

            const reader = new FileReader();
            reader.onload = function(e) {
                const preview = document.getElementById('photoPreview');
                preview.innerHTML = `<img src="${e.target.result}" alt="Preview">`;
            };
            reader.readAsDataURL(file);
        }
    });

    // Remover foto do perfil
    function removePhoto() {
        Swal.fire({
            title: 'Confirmar remoção',
            text: 'Tem certeza que deseja remover a foto do perfil?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sim, remover',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b'
        }).then((result) => {
            if (result.isConfirmed) {
                const form = document.createElement('form');
                form.method = 'POST';
                form.action = '{{ route("profile.remove-photo") }}';
                
                const csrfToken = document.createElement('input');
                csrfToken.type = 'hidden';
                csrfToken.name = '_token';
                csrfToken.value = '{{ csrf_token() }}';

                const method = document.createElement('input');
                method.type = 'hidden';
                method.name = '_method';
                method.value = 'DELETE';
                
                form.appendChild(csrfToken);
                form.appendChild(method);
                document.body.appendChild(form);
                form.submit();
            }
        });
    }
</script>
@endsection
