@extends('layouts.app')

@php
use Illuminate\Support\Facades\Storage;
@endphp

@section('title', 'Editar Usuário - ' . $usuario->name)

@section('content')
<div class="container">
    <!-- Cabeçalho -->
    <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
            <h1 class="mb-0">
                <i class="fas fa-user-edit me-2"></i>Editar Usuário
            </h1>
            <p class="text-muted mb-0">Modifique as informações completas do usuário</p>
        </div>
        <div class="d-flex gap-2">
            <a href="{{ route('admin.usuarios.index') }}" class="btn btn-outline-secondary btn-sm">
                <i class="fas fa-arrow-left me-1"></i>Voltar à Lista
            </a>
        </div>
    </div>

    <!-- Status dos Dados -->
    <div class="row mb-4">
        <div class="col-12">
    <div class="card border-0 shadow-sm card-shadow-custom">
                <div class="card-body">
                    <h6 class="card-title mb-3">
                        <i class="fas fa-chart-pie me-2"></i>Status dos Dados
                    </h6>
                    <div class="row text-center">
                        <div class="col-md-4">
                            <div class="border-end">
                                <div class="d-flex align-items-center justify-content-center mb-2">
                                    <i class="fas fa-user fa-2x {{ $usuario->dadosPessoaisCompletos() ? 'text-success' : 'text-warning' }} me-2"></i>
                                    <span class="badge {{ $usuario->dadosPessoaisCompletos() ? 'bg-success' : 'bg-warning' }}">
                                        {{ $usuario->dadosPessoaisCompletos() ? 'Completo' : 'Incompleto' }}
                                    </span>
                                </div>
                                <small class="text-muted">Dados Pessoais</small>
                            </div>
                        </div>
                        <div class="col-md-4">
                            <div class="border-end">
                                <div class="d-flex align-items-center justify-content-center mb-2">
                                    <i class="fas fa-map-marker-alt fa-2x {{ $usuario->enderecoCompleto() ? 'text-success' : 'text-warning' }} me-2"></i>
                                    <span class="badge {{ $usuario->enderecoCompleto() ? 'bg-success' : 'bg-warning' }}">
                                        {{ $usuario->enderecoCompleto() ? 'Completo' : 'Incompleto' }}
                                    </span>
                                </div>
                                <small class="text-muted">Endereço</small>
                            </div>
                                </div>
                        <div class="col-md-4">
                            <div class="d-flex align-items-center justify-content-center mb-2">
                                <i class="fas fa-phone fa-2x {{ $usuario->contatoCompleto() ? 'text-success' : 'text-warning' }} me-2"></i>
                                <span class="badge {{ $usuario->contatoCompleto() ? 'bg-success' : 'bg-warning' }}">
                                    {{ $usuario->contatoCompleto() ? 'Completo' : 'Incompleto' }}
                                </span>
                            </div>
                            <small class="text-muted">Contato</small>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- Formulário Principal -->
    <div class="card border-0 shadow-sm card-shadow-custom">
        <div class="card-body p-4">
            <form id="userEditForm" method="POST" action="{{ route('admin.usuarios.update', $usuario) }}" enctype="multipart/form-data">
                @csrf
                @method('PUT')

                <!-- Fase 1: Dados Pessoais -->
                <div class="mb-5">
                    <h5 class="text-primary mb-4">
                        <i class="fas fa-user me-2"></i>Fase 1: Dados Pessoais
                    </h5>
                    <div class="row g-3">
                        <div class="col-md-6">
                            <label for="nome_completo" class="form-label">
                                Nome Completo *
                            </label>
                            <input type="text" 
                                   class="form-control @error('nome_completo') is-invalid @enderror" 
                                   id="nome_completo" 
                                   name="nome_completo" 
                                   value="{{ old('nome_completo', $usuario->nome_completo) }}" 
                                   required>
                            @error('nome_completo')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                        <div class="col-md-6">
                            <label for="nome_artistico" class="form-label">
                                Nome Artístico
                            </label>
                            <input type="text" 
                                   class="form-control @error('nome_artistico') is-invalid @enderror" 
                                   id="nome_artistico" 
                                   name="nome_artistico" 
                                   value="{{ old('nome_artistico', $usuario->nome_artistico) }}">
                            @error('nome_artistico')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                        <div class="col-md-4">
                            <label for="cpf" class="form-label">
                                CPF *
                            </label>
                            <input type="text" 
                                   class="form-control @error('cpf') is-invalid @enderror" 
                                   id="cpf" 
                                   name="cpf" 
                                   value="{{ old('cpf', $usuario->cpf) }}" 
                                   maxlength="14"
                                   required>
                            @error('cpf')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                        <div class="col-md-4">
                            <label for="rg" class="form-label">
                                RG *
                            </label>
                            <input type="text" 
                                   class="form-control @error('rg') is-invalid @enderror" 
                                   id="rg" 
                                   name="rg" 
                                   value="{{ old('rg', $usuario->rg) }}" 
                                   required>
                            @error('rg')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                        <div class="col-md-4">
                            <label for="org_expeditor" class="form-label">
                                Órgão Expedidor *
                            </label>
                            <input type="text" 
                                   class="form-control @error('org_expeditor') is-invalid @enderror" 
                                   id="org_expeditor" 
                                   name="org_expeditor" 
                                   value="{{ old('org_expeditor', $usuario->org_expeditor) }}" 
                                   required>
                            @error('org_expeditor')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                        <div class="col-md-6">
                            <label for="data_nascimento" class="form-label">
                                Data de Nascimento *
                            </label>
                            <input type="date" 
                                   class="form-control @error('data_nascimento') is-invalid @enderror" 
                                   id="data_nascimento" 
                                   name="data_nascimento" 
                                   value="{{ old('data_nascimento', $usuario->data_nascimento ? \Carbon\Carbon::parse($usuario->data_nascimento)->format('Y-m-d') : '') }}" 
                                   required>
                            @error('data_nascimento')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                        <div class="col-md-6">
                            <label for="nacionalidade" class="form-label">
                                Nacionalidade *
                            </label>
                            <div class="position-relative" id="nationality-selector-wrap">
                                <div class="input-group">
                                    <button type="button" class="btn btn-outline-secondary d-flex align-items-center gap-2" id="natSelectorBtn" style="border-top-left-radius: 12px; border-bottom-left-radius: 12px; background-color: #f8fafc; border-color: #dee2e6;">
                                        <img src="/images/flags/br.svg" id="natFlag" style="width: 24px; height: 16px; object-fit: cover; border-radius: 2px; border: 1px solid rgba(0,0,0,0.1);">
                                        <i class="fas fa-chevron-down text-muted" style="font-size: 10px;"></i>
                                    </button>
                                    <input type="text" 
                                           class="form-control @error('nacionalidade') is-invalid @enderror" 
                                           id="nacionalidade" 
                                           name="nacionalidade" 
                                           value="{{ old('nacionalidade', $usuario->nacionalidade ?: 'Brasileira') }}" 
                                           placeholder="Selecione ou digite sua nacionalidade"
                                           required
                                           style="border-top-right-radius: 12px; border-bottom-right-radius: 12px; font-weight: bold; border-left: none;">
                                </div>
                                @error('nacionalidade')
                                    <div class="invalid-feedback d-block">{{ $message }}</div>
                                @enderror
                                <div class="custom-validation-message text-danger mt-1" id="nacionalidade_error" style="display: none;"></div>
                                
                                <!-- Dropdown de Nacionalidades -->
                                <div class="dropdown-menu shadow-lg p-2 w-100" id="natDropdown" style="display: none; position: absolute; top: 100%; left: 0; right: 0; z-index: 1050; max-height: 280px; overflow-y: auto; border-radius: 12px; border: 1px solid #dee2e6;">
                                    <div class="p-1 mb-2 border-bottom">
                                        <input type="text" id="natSearch" class="form-control form-control-sm" placeholder="Buscar país/nacionalidade..." style="border-radius: 8px;">
                                    </div>
                                    <div id="natList" style="max-height: 200px; overflow-y: auto;">
                                        <!-- Populado via Javascript -->
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="col-md-12 mt-4">
                            <h6 class="text-primary mb-3"><i class="fas fa-lock me-2"></i>Controles Financeiros Internos</h6>
                            <div class="card bg-light border-0">
                                <div class="card-body">
                                    <label for="withdrawal_retention_days" class="form-label text-danger fw-bold">
                                        Período Adicional de Retenção de Saque (Dias)
                                    </label>
                                    <div class="input-group">
                                        <input type="number" 
                                               class="form-control @error('withdrawal_retention_days') is-invalid @enderror" 
                                               id="withdrawal_retention_days" 
                                               name="withdrawal_retention_days" 
                                               value="{{ old('withdrawal_retention_days', $usuario->withdrawal_retention_days) }}" 
                                               min="0">
                                        <span class="input-group-text">Dias</span>
                                    </div>
                                    <div class="form-text mt-2">
                                        Esse valor é acrescido à janela legal padrão de 7 dias. Regra de negócio. Ex: Se definir 10, o dinheiro será liberado em 17 dias totais.
                                    </div>
                                    @error('withdrawal_retention_days')
                                        <div class="invalid-feedback d-block">{{ $message }}</div>
                                    @enderror
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Fase 2: Endereço -->
                <div class="mb-5">
                    <h5 class="text-primary mb-4">
                        <i class="fas fa-map-marker-alt me-2"></i>Fase 2: Endereço
                    </h5>
                    <div class="row g-3">
                        <div class="col-md-3">
                            <label for="cep" class="form-label">
                                CEP *
                            </label>
                            <input type="text" 
                                   class="form-control @error('cep') is-invalid @enderror" 
                                   id="cep" 
                                   name="cep" 
                                   value="{{ old('cep', $usuario->cep) }}" 
                                   maxlength="9"
                                   required>
                            @error('cep')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                        <div class="col-md-6">
                            <label for="logradouro" class="form-label">
                                Logradouro *
                            </label>
                            <input type="text" 
                                   class="form-control @error('logradouro') is-invalid @enderror" 
                                   id="logradouro" 
                                   name="logradouro" 
                                   value="{{ old('logradouro', $usuario->logradouro) }}" 
                                   required>
                            @error('logradouro')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                        <div class="col-md-3">
                            <label for="numero" class="form-label">
                                Número *
                            </label>
                            <input type="text" 
                                   class="form-control @error('numero') is-invalid @enderror" 
                                   id="numero" 
                                   name="numero" 
                                   value="{{ old('numero', $usuario->numero) }}" 
                                   required>
                            @error('numero')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                            </div>
                            <div class="col-md-6">
                            <label for="complemento" class="form-label">
                                Complemento
                            </label>
                            <input type="text" 
                                   class="form-control @error('complemento') is-invalid @enderror" 
                                   id="complemento" 
                                   name="complemento" 
                                   value="{{ old('complemento', $usuario->complemento) }}">
                            @error('complemento')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                        <div class="col-md-3">
                            <label for="bairro" class="form-label">
                                Bairro *
                            </label>
                            <input type="text" 
                                   class="form-control @error('bairro') is-invalid @enderror" 
                                   id="bairro" 
                                   name="bairro" 
                                   value="{{ old('bairro', $usuario->bairro) }}" 
                                   required>
                            @error('bairro')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                        <div class="col-md-2">
                            <label for="cidade" class="form-label">
                                Cidade *
                            </label>
                            <input type="text" 
                                   class="form-control @error('cidade') is-invalid @enderror" 
                                   id="cidade" 
                                   name="cidade" 
                                   value="{{ old('cidade', $usuario->cidade) }}" 
                                   required>
                            @error('cidade')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                        <div class="col-md-1">
                            <label for="estado" class="form-label">
                                UF *
                            </label>
                            <input type="text" 
                                   class="form-control @error('estado') is-invalid @enderror" 
                                   id="estado" 
                                   name="estado" 
                                   value="{{ old('estado', $usuario->estado) }}" 
                                   maxlength="2"
                                   required>
                            @error('estado')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                    </div>
                </div>

                <!-- Fase 3: Contato -->
                <div class="mb-5">
                    <h5 class="text-primary mb-4">
                        <i class="fas fa-phone me-2"></i>Fase 3: Contato
                    </h5>
                    <div class="row g-3">
                        <div class="col-md-4">
                            <label for="phone" class="form-label">
                                Telefone *
                            </label>
                            <input type="text" 
                                   class="form-control @error('phone') is-invalid @enderror" 
                                   id="phone" 
                                   name="phone" 
                                   value="{{ old('phone', $usuario->phone) }}" 
                                   required>
                            @error('phone')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                        <div class="col-md-4">
                            <label for="email" class="form-label">
                                E-mail *
                            </label>
                            <input type="email" 
                                   class="form-control @error('email') is-invalid @enderror" 
                                   id="email" 
                                   name="email" 
                                   value="{{ old('email', $usuario->email) }}" 
                                   required>
                            @error('email')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                        <div class="col-md-4">
                            <label for="whatsapp" class="form-label">
                                WhatsApp *
                            </label>
                            <input type="text" 
                                   class="form-control @error('whatsapp') is-invalid @enderror" 
                                   id="whatsapp" 
                                   name="whatsapp" 
                                   value="{{ old('whatsapp', $usuario->whatsapp) }}" 
                                   required>
                            @error('whatsapp')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                        <div class="col-md-12">
                            <label for="redes_sociais" class="form-label">
                                Redes Sociais
                            </label>
                            <input type="text" 
                                   class="form-control @error('redes_sociais') is-invalid @enderror" 
                                   id="redes_sociais" 
                                   name="redes_sociais" 
                                   value="{{ old('redes_sociais', $usuario->redes_sociais) }}" 
                                   placeholder="@usuario">
                            @error('redes_sociais')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                    </div>
                </div>

                <!-- Papéis -->
                <div class="mb-5">
                    <h5 class="text-primary mb-4">
                        <i class="fas fa-user-tag me-2"></i>Papéis
                    </h5>
                    <div class="row g-3">
                        <div class="col-md-12">
                            <label for="role_ids" class="form-label">Papéis</label>
                            <select name="role_ids[]" id="role_ids" class="form-select" multiple>
                                @foreach(\App\Models\Role::active()->get() as $role)
                                    <option value="{{ $role->id }}" {{ old('role_ids') ? (in_array($role->id, old('role_ids')) ? 'selected' : '') : ($usuario->activeRoles->contains($role->id) ? 'selected' : '') }}>{{ $role->name }}</option>
                                        @endforeach
                                    </select>
                            <div class="form-text">Segure Ctrl (Cmd no Mac) para selecionar múltiplos papéis</div>
                            @error('role_ids')
                                <div class="text-danger small">{{ $message }}</div>
                            @enderror
                        </div>
                                </div>
                            </div>

                <!-- Foto de Perfil -->
                <div class="mb-5">
                    <h5 class="text-primary mb-4">
                        <i class="fas fa-camera me-2"></i>Foto de Perfil
                    </h5>
                    <div class="row g-3">
                            <div class="col-md-6">
                            <label for="profile_photo" class="form-label">
                                Nova Foto
                            </label>
                            <input type="file" 
                                   class="form-control @error('profile_photo') is-invalid @enderror" 
                                   id="profile_photo" 
                                   name="profile_photo" 
                                   accept="image/*">
                            @error('profile_photo')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                            <div class="form-text">
                                Formatos aceitos: JPEG, PNG, JPG, GIF, SVG. Tamanho máximo: 50MB.
                                </div>
                            </div>
                            <div class="col-md-6">
                            @if($usuario->profile_photo && Storage::disk('public')->exists($usuario->profile_photo))
                                <label class="form-label">Foto Atual</label>
                                <div class="d-flex align-items-center">
                                    <img src="{{ asset('storage/' . $usuario->profile_photo) }}" 
                                         alt="Foto do perfil" 
                                         class="rounded-circle me-3" 
                                         style="width: 60px; height: 60px; object-fit: cover;">
                                    <button type="button" 
                                            class="btn btn-outline-danger btn-sm" 
                                            onclick="removePhoto()">
                                        <i class="fas fa-trash me-1"></i>Remover Foto
                                    </button>
                                </div>
                            @endif
                        </div>
                    </div>
                </div>

                <!-- Senha -->
                <div class="mb-5">
                    <h5 class="text-primary mb-4">
                        <i class="fas fa-lock me-2"></i>Alterar Senha
                    </h5>
                    <div class="row g-3">
                        <div class="col-md-4">
                            <label for="password" class="form-label">
                                Nova Senha
                            </label>
                            <input type="password" 
                                   class="form-control @error('password') is-invalid @enderror" 
                                   id="password" 
                                   name="password">
                            @error('password')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>
                        <div class="col-md-4">
                            <label for="password_confirmation" class="form-label">
                                Confirmar Nova Senha
                            </label>
                            <input type="password" 
                                   class="form-control" 
                                   id="password_confirmation" 
                                   name="password_confirmation">
                        </div>
                        <div class="col-md-4">
                            <div class="form-text">
                                Deixe em branco para manter a senha atual.
                            </div>
                                </div>
                            </div>
                        </div>
                        
                <!-- Botões -->
                <div class="d-flex justify-content-end gap-2">
                    <a href="{{ route('admin.usuarios.index') }}" class="btn btn-outline-secondary">
                        <i class="fas fa-times me-1"></i>Cancelar
                    </a>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save me-1"></i>Salvar Alterações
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

#natDropdown .country-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 12px;
    cursor: pointer;
    border-radius: 8px;
    transition: background-color 0.2s;
}
#natDropdown .country-item:hover {
    background-color: #f1f5f9;
}
#natDropdown .country-item img {
    width: 24px;
    height: 16px;
    object-fit: cover;
    border-radius: 2px;
    border: 1px solid rgba(0,0,0,0.1);
}
#natDropdown .country-item span {
    font-size: 14px;
    font-weight: 600;
}
</style>

<script>
document.addEventListener('DOMContentLoaded', function() {
    // ─── SELETOR DE NACIONALIDADES COM BANDEIRAS E BUSCA DE PAÍSES ───
    const natSelectorBtn = document.getElementById('natSelectorBtn');
    const natDropdown = document.getElementById('natDropdown');
    const natSearch = document.getElementById('natSearch');
    const natList = document.getElementById('natList');
    const natFlag = document.getElementById('natFlag');
    const natInput = document.getElementById('nacionalidade');

    const nationalityMapping = {
        br: "Brasileiro(a)",
        pt: "Português(a)",
        ao: "Angolano(a)",
        mz: "Moçambicano(a)",
        cv: "Cabo-verdiano(a)",
        gw: "Guineense",
        st: "Santomense",
        tl: "Timorense",
        ar: "Argentino(a)",
        us: "Norte-americano(a)",
        uy: "Uruguaio(a)",
        py: "Paraguaio(a)",
        cl: "Chileno(a)",
        co: "Colombiano(a)",
        pe: "Peruano(a)",
        ve: "Venezuelano(a)",
        bo: "Boliviano(a)",
        ec: "Equadoriano(a)",
        mx: "Mexicano(a)",
        es: "Espanhol(a)",
        fr: "Francês(a)",
        it: "Italiano(a)",
        de: "Alemão(ã)",
        gb: "Britânico(a)",
        ca: "Canadense",
        jp: "Japonês(a)",
        cn: "Chinês(a)"
    };

    function getNationalityText(country) {
        return nationalityMapping[country.iso2.toLowerCase()] || country.name;
    }

    function detectCountryFromText(text) {
        if (!window.countriesData || !text || typeof text !== 'string') {
            return null;
        }
        const cleanText = text.toLowerCase().trim();
        if (cleanText.includes('brasil') || cleanText.includes('brazil') || cleanText.includes('brasileir')) {
            return window.countriesData.find(c => c.iso2 === 'br');
        }
        if (cleanText.includes('portug') || cleanText.includes('portual')) {
            return window.countriesData.find(c => c.iso2 === 'pt');
        }
        if (cleanText.includes('angola') || cleanText.includes('angolan')) {
            return window.countriesData.find(c => c.iso2 === 'ao');
        }
        if (cleanText.includes('moçamb') || cleanText.includes('mocamb')) {
            return window.countriesData.find(c => c.iso2 === 'mz');
        }
        if (cleanText.includes('cabo') || cleanText.includes('verd')) {
            return window.countriesData.find(c => c.iso2 === 'cv');
        }
        if (cleanText.includes('guine') || cleanText.includes('bissau')) {
            return window.countriesData.find(c => c.iso2 === 'gw');
        }
        if (cleanText.includes('argentin')) {
            return window.countriesData.find(c => c.iso2 === 'ar');
        }
        if (cleanText.includes('estad') || cleanText.includes('unid') || cleanText.includes('american') || cleanText.includes('usa') || cleanText.includes('norte-american')) {
            return window.countriesData.find(c => c.iso2 === 'us');
        }
        return window.countriesData.find(c => 
            cleanText.includes(c.name.toLowerCase()) || 
            c.name.toLowerCase().includes(cleanText)
        ) || window.countriesData.find(c => c.iso2 === 'br');
    }

    function updateFlagFromInput() {
        if (!window.countriesData || !natInput || !natFlag) return;
        const matched = detectCountryFromText(natInput.value);
        if (matched) {
            natFlag.src = `/images/flags/${matched.iso2}.svg`;
        }
    }

    function initNationalityDropdown() {
        if (!natInput || !natList) return;
        const countries = window.countriesData || [];
        
        const renderList = (filter = "") => {
            natList.innerHTML = "";
            const filtered = countries.filter(c => {
                const text = getNationalityText(c);
                return c.name.toLowerCase().includes(filter.toLowerCase()) ||
                       c.iso2.toLowerCase().includes(filter.toLowerCase()) ||
                       text.toLowerCase().includes(filter.toLowerCase());
            });

            if (filtered.length === 0) {
                natList.innerHTML = `<div class="p-2 text-muted text-center small">Nenhum país encontrado</div>`;
                return;
            }

            filtered.forEach(c => {
                const item = document.createElement('div');
                item.className = 'country-item';
                const text = getNationalityText(c);
                item.innerHTML = `<img src="/images/flags/${c.iso2}.svg" alt="${c.name}"> <span>${c.name} (${text})</span>`;
                item.onclick = () => {
                    natInput.value = text;
                    if (natFlag) natFlag.src = `/images/flags/${c.iso2}.svg`;
                    if (natDropdown) natDropdown.style.display = 'none';
                    if (natSearch) natSearch.value = '';
                    natInput.dispatchEvent(new Event('input', { bubbles: true }));
                };
                natList.appendChild(item);
            });
        };

        if (natSelectorBtn) {
            natSelectorBtn.onclick = (e) => {
                e.stopPropagation();
                const isVisible = natDropdown.style.display === 'block';
                natDropdown.style.display = isVisible ? 'none' : 'block';
                if (!isVisible && natSearch) natSearch.focus();
            };
        }

        if (natInput) {
            natInput.onclick = (e) => {
                e.stopPropagation();
                natDropdown.style.display = 'block';
                if (natSearch) natSearch.focus();
            };
            natInput.addEventListener('input', updateFlagFromInput);
        }

        if (natSearch) {
            natSearch.onclick = (e) => e.stopPropagation();
            natSearch.oninput = (e) => renderList(e.target.value);
        }
        
        document.addEventListener('click', () => {
            if (natDropdown) natDropdown.style.display = 'none';
        });

        renderList();
        updateFlagFromInput();
    }

    if (typeof window.countriesData === 'undefined') {
        const s = document.createElement('script');
        s.src = '/js/countries-data.js';
        s.onload = () => {
            initNationalityDropdown();
        };
        document.head.appendChild(s);
    } else {
        initNationalityDropdown();
    }

    // Máscara para CPF
    const cpfInput = document.getElementById('cpf');
    if (cpfInput) {
        cpfInput.addEventListener('input', function(e) {
            let value = e.target.value.replace(/\D/g, '');
            value = value.replace(/(\d{3})(\d)/, '$1.$2');
            value = value.replace(/(\d{3})(\d)/, '$1.$2');
            value = value.replace(/(\d{3})(\d{1,2})$/, '$1-$2');
            e.target.value = value;
        });
    }

    // Máscara para CEP
    const cepInput = document.getElementById('cep');
    if (cepInput) {
        cepInput.addEventListener('input', function(e) {
            let value = e.target.value.replace(/\D/g, '');
            value = value.replace(/(\d{5})(\d)/, '$1-$2');
            e.target.value = value;
        });
    }

    // Máscara para telefone
    const phoneInputs = ['phone', 'whatsapp'];
    phoneInputs.forEach(function(id) {
        const input = document.getElementById(id);
        if (input) {
            input.addEventListener('input', function(e) {
                let value = e.target.value.replace(/\D/g, '');
                value = value.replace(/(\d{2})(\d)/, '($1) $2');
                value = value.replace(/(\d{4})(\d)/, '$1-$2');
                value = value.replace(/(\d{4})-(\d)(\d{4})/, '$1$2-$3');
                e.target.value = value;
            });
        }
    });
});

function removePhoto() {
    Swal.fire({
        title: 'Confirmar remoção',
        text: 'Tem certeza que deseja remover a foto de perfil?',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Sim, remover',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#dc3545',
        cancelButtonColor: '#6c757d'
    }).then((result) => {
        if (result.isConfirmed) {
        fetch('{{ route("admin.usuarios.remove-photo", $usuario) }}', {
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
                    text: 'Erro ao remover foto: ' + data.message,
                    confirmButtonText: 'OK'
                });
        }
    })
    .catch(error => {
            console.error('Error:', error);
            Swal.fire({
                icon: 'error',
                title: 'Erro',
                text: 'Erro ao remover foto',
                confirmButtonText: 'OK'
            });
    });
        }
    });
}
</script>

<!-- Password Toggle Component -->
<script src="{{ asset('js/password-toggle.js') }}"></script>

<!-- Custom Form Validation -->
<script src="{{ asset('js/custom-validation.js') }}"></script>
<script>
document.addEventListener('DOMContentLoaded', function() {
    // Inicializar validação customizada para este formulário
    new CustomFormValidation('form', {
        requiredFields: [
            'nome_completo',
            'cpf',
            'rg',
            'org_expeditor',
            'data_nascimento',
            'nacionalidade',
            'cep',
            'logradouro',
            'numero',
            'bairro',
            'cidade',
            'estado',
            'telefone',
            'email'
        ],
        validationRules: CustomFormValidation.getValidationRules()
    });
});
</script>
@endsection