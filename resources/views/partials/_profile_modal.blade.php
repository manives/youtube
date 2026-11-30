<!-- Modal de Perfil (Escritório Virtual) -->
<div id="lfDashboardProfileModal" class="hm-modal-overlay" style="z-index:40001;">
    <div class="hm-modal-panel" style="max-width: 750px; width:95%; height: 90vh;">
        <div class="p-4 border-bottom d-flex justify-content-between align-items-center bg-light">
            <div>
                <h3 class="mb-0 fw-bold" style="font-family:'Outfit'; color: #1e293b;">Editar Perfil</h3>
                <p class="text-muted small mb-0">Gerencie suas informações e segurança.</p>
            </div>
            <button type="button" class="hm-close-btn" onclick="window.closeDashboardProfileModal()">&times;</button>
        </div>
        
        <div class="p-0 flex-grow-1 overflow-auto">
            <div class="profile-modal-tabs" id="profileTabs">
                <button class="profile-tab-btn active" onclick="switchProfileTab('identidade')">
                    <i class="fas fa-id-card me-2"></i>Identidade
                </button>
                <button class="profile-tab-btn" onclick="switchProfileTab('endereco')">
                    <i class="fas fa-map-marker-alt me-2"></i>Endereço
                </button>
                <button class="profile-tab-btn" onclick="switchProfileTab('contato')">
                    <i class="fas fa-phone-alt me-2"></i>Contato
                </button>
                <button class="profile-tab-btn" onclick="switchProfileTab('seguranca')">
                    <i class="fas fa-shield-alt me-2"></i>Segurança
                </button>
            </div>

            <form id="dashboardProfileForm" class="p-4">
                @csrf
                <!-- Tab: Identidade -->
                <div id="tab-identidade" class="profile-tab-content active">
                    <div class="row g-3">
                        <div class="col-md-12">
                            <label class="form-label-custom">Nome Completo <span class="text-danger">*</span></label>
                            <input type="text" name="name" id="lfDashName" class="form-control-custom" value="{{ $user->name }}" placeholder="Seu nome completo" oninput="this.value = window.capitalizeProperName(this.value)">
                            <div class="lf-invalid-msg" id="err-lfDashName">Informe seu nome completo.</div>
                        </div>
                        <div class="col-md-12">
                            <label class="form-label-custom">Nome Artístico <span class="text-danger">*</span></label>
                            <input type="text" name="nome_artistico" id="lfDashArtName" class="form-control-custom" value="{{ $user->nome_artistico }}" placeholder="Nome artístico">
                            <div class="lf-invalid-msg" id="err-lfDashArtName">Informe seu nome artístico válido.</div>
                        </div>
                        <div class="col-md-6">
                            <label class="form-label-custom">CPF <span class="text-danger">*</span></label>
                            <input type="text" name="cpf" id="lfDashCpf" class="form-control-custom" value="{{ $user->cpf }}" placeholder="000.000.000-00" data-inputmask="'mask': '999.999.999-99'">
                            <div class="lf-invalid-msg" id="err-lfDashCpf">Informe um CPF válido.</div>
                        </div>
                        <div class="col-md-6">
                            <label class="form-label-custom">Data de Nascimento <span class="text-danger">*</span></label>
                            <input type="date" name="data_nascimento" id="lfDashDob" class="form-control-custom" value="{{ $user->data_nascimento }}">
                            <div class="lf-invalid-msg" id="err-lfDashDob">Informe sua data de nascimento.</div>
                        </div>
                        <div class="col-md-6">
                            <label class="form-label-custom">RG</label>
                            <input type="text" name="rg" class="form-control-custom" value="{{ $user->rg }}" placeholder="Número do RG">
                        </div>
                        <div class="col-md-6">
                            <label class="form-label-custom">Org. Expedidor</label>
                            <input type="text" name="org_expeditor" class="form-control-custom" value="{{ $user->org_expeditor }}" placeholder="Ex: SSP/BA">
                        </div>
                        <div class="col-md-12">
                            <label class="form-label-custom">Nacionalidade <span class="text-danger">*</span></label>
                            <div id="nationality-selector-wrap" class="country-selector-wrapper">
                                <div class="country-selector-btn" id="natSelectorBtn">
                                    <img src="{{ asset('images/flags/br.svg') }}" id="natFlag" class="country-flag-sm">
                                    <span id="natName">{{ $user->nacionalidade ?: 'Brasil' }}</span>
                                    <i class="fas fa-chevron-down ms-auto small opacity-50"></i>
                                </div>
                                <input type="hidden" name="nacionalidade" id="lfDashNat" value="{{ $user->nacionalidade ?: 'Brasil' }}">
                                
                                <div class="country-dropdown" id="natDropdown">
                                    <div class="p-2 border-bottom">
                                        <input type="text" id="natSearch" class="form-control form-control-sm" placeholder="Burcar país...">
                                    </div>
                                    <div class="country-list" id="natList">
                                        <!-- Populada via JS -->
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Tab: Endereço -->
                <div id="tab-endereco" class="profile-tab-content">
                    <div class="row g-3">
                        <div class="col-md-4">
                            <label class="form-label-custom">CEP <span class="text-danger">*</span></label>
                            <input type="text" name="cep" id="lfDashCep" class="form-control-custom" value="{{ $user->cep }}" onblur="lookupAddress(this.value)" placeholder="00000-000" data-inputmask="'mask': '99999-999'">
                            <div class="lf-invalid-msg" id="err-lfDashCep">Informe um CEP válido.</div>
                        </div>
                        <div class="col-md-8">
                            <label class="form-label-custom">Logradouro <span class="text-danger">*</span></label>
                            <input type="text" name="logradouro" id="lfDashLogradouro" class="form-control-custom" value="{{ $user->logradouro }}">
                            <div class="lf-invalid-msg" id="err-lfDashLogradouro">O logradouro é obrigatório.</div>
                        </div>
                        <div class="col-md-4">
                            <label class="form-label-custom">Número</label>
                            <input type="text" name="numero" id="lfDashNumero" class="form-control-custom" value="{{ $user->numero }}">
                            <div class="lf-invalid-msg" id="err-lfDashNumero">O número é obrigatório.</div>
                        </div>
                        <div class="col-md-8">
                            <label class="form-label-custom">Complemento</label>
                            <input type="text" name="complemento" class="form-control-custom" value="{{ $user->complemento }}">
                        </div>
                        <div class="col-md-12">
                            <label class="form-label-custom">Bairro</label>
                            <input type="text" name="bairro" class="form-control-custom" value="{{ $user->bairro }}">
                        </div>
                        <div class="col-md-8">
                            <label class="form-label-custom">Cidade <span class="text-danger">*</span></label>
                            <input type="text" name="cidade" id="lfDashCidade" class="form-control-custom" value="{{ $user->cidade }}">
                            <div class="lf-invalid-msg" id="err-lfDashCidade">A cidade é obrigatória.</div>
                        </div>
                        <div class="col-md-4">
                            <label class="form-label-custom">Estado (UF) <span class="text-danger">*</span></label>
                            <input type="text" name="estado" id="lfDashEstado" class="form-control-custom" value="{{ $user->estado }}" maxlength="2" placeholder="EX: BA">
                            <div class="lf-invalid-msg" id="err-lfDashEstado">A UF é obrigatória.</div>
                        </div>
                    </div>
                </div>

                <!-- Tab: Contato -->
                <div id="tab-contato" class="profile-tab-content">
                    <div class="row g-3">
                        <div class="col-md-6">
                            <div class="form-control-custom bg-light opacity-75 d-flex align-items-center">
                                <i class="fas fa-envelope me-2 text-muted"></i> {{ $user->email }}
                            </div>
                        </div>
                        <div class="col-md-6">
                            <div class="form-control-custom bg-light opacity-75 d-flex align-items-center">
                                <i class="fas fa-phone-alt me-2 text-muted"></i> {{ $user->phone }}
                            </div>
                        </div>
                        <div class="col-md-12">
                            <label class="form-label-custom">WhatsApp (Notificações)</label>
                            <div class="lf-phone-wrapper" id="phone-wrap-lfDashWhatsapp">
                                <div class="country-selector" id="countrySelector-lfDashWhatsapp">
                                    <img src="{{ asset('images/flags/br.svg') }}" id="countryFlag-lfDashWhatsapp" alt="Flag">
                                    <span id="countryCode-lfDashWhatsapp">+55</span>
                                    <i class="fas fa-caret-down ms-1"></i>
                                </div>
                                <input type="text" name="whatsapp" id="lfDashWhatsapp" class="form-control-custom ps-5" value="{{ $user->whatsapp }}" placeholder="(00) 00000-0000" style="padding-left: 120px !important;">
                                
                                <div class="country-dropdown" id="countryDropdown-lfDashWhatsapp">
                                    <div class="p-2 border-bottom">
                                        <input type="text" id="countrySearch-lfDashWhatsapp" class="form-control form-control-sm" placeholder="Buscar país...">
                                    </div>
                                    <div class="country-list" id="countryList-lfDashWhatsapp">
                                        <!-- Dynamically filled -->
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div class="col-md-12">
                            <label class="form-label-custom">Redes Sociais (Pressione Enter ou Tab para adicionar)</label>
                            <div id="tagInputContainer" class="tag-input-container">
                                <!-- Tags will appear here -->
                                <input type="text" id="tagInputField" class="tag-input-field" placeholder="Ex: instagram.com/seuuser">
                            </div>
                            <input type="hidden" name="redes_sociais" id="hiddenRedesSociais" value="{{ $user->redes_sociais }}">
                        </div>
                    </div>
                </div>

                <!-- Tab: Segurança -->
                <div id="tab-seguranca" class="profile-tab-content">
                    <div class="alert alert-warning border-0 shadow-sm mb-4" style="background: #fffbef; color: #92400e; border-radius: 28px !important;">
                        <div class="d-flex">
                            <i class="fas fa-shield-halved mt-1 me-3 fs-4"></i>
                            <div>
                                <strong class="d-block mb-1">Proteção por Código de Segurança</strong>
                                <p class="small mb-0">Para alterar sua senha, você deve validar o código enviado para o seu e-mail cadastrado ({{ $user->email }}).</p>
                            </div>
                        </div>
                    </div>

                    <div class="row g-3">
                        <div class="col-md-12">
                            <label class="form-label-custom">Código de Segurança</label>
                            <div class="otp-input-group">
                                <div class="position-relative flex-grow-1">
                                    <i class="fas fa-key position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                                    <input type="text" id="otpDashCode" class="form-control-custom ps-5" maxlength="6" placeholder="000 000" autocomplete="off">
                                </div>
                                <button type="button" id="btnDashSendOtp" class="btn btn-primary px-4 fw-bold rounded-pill" onclick="window.handleOtpSecurityFlow()">
                                    <i class="fas fa-paper-plane me-2"></i>Gerar Código
                                </button>
                            </div>
                            <div id="otpDashStatus" class="mt-2 text-center"></div>
                        </div>

                        <div id="passwordFieldsWrapper" style="display: none; opacity: 0; transition: opacity 0.5s ease;">
                            <div class="row g-3 mt-1">
                                <div class="col-md-6 position-relative">
                                    <label class="form-label-custom">Nova Senha</label>
                                    <div class="position-relative">
                                        <input type="password" id="newDashPassword" autocomplete="new-password" class="form-control-custom pe-5" placeholder="Mínimo 8 caracteres" oninput="window.checkDashPwStrength(this.value)" onfocus="window.showDashPwStrength()" onblur="window.hideDashPwStrength()">
                                        <i class="fas fa-eye position-absolute top-50 end-0 translate-middle-y me-3 cursor-pointer text-muted" onclick="window.toggleDashPw('newDashPassword', this)"></i>
                                    </div>
                                    
                                    <!-- Password Strength Indicator -->
                                    <div id="dashPwStrengthBox" class="pw-strength-box mt-2" style="display:none;">
                                        <div class="pw-labels d-flex justify-content-between mb-1">
                                            <span class="small fw-bold">Força da Senha:</span>
                                            <span id="dashPwStrengthLabel" class="small fw-bold">---</span>
                                        </div>
                                        <div class="pw-segments d-flex gap-1 mb-2">
                                            <div id="dashSeg1" class="pw-segment"></div>
                                            <div id="dashSeg2" class="pw-segment"></div>
                                            <div id="dashSeg3" class="pw-segment"></div>
                                            <div id="dashSeg4" class="pw-segment"></div>
                                        </div>
                                        <ul class="pw-criteria list-unstyled mb-0 px-2 py-1">
                                            <li id="dashCritLen" class="small"><i class="fas fa-circle-dot me-1"></i> Mínimo 8 caracteres</li>
                                            <li id="dashCritUpper" class="small"><i class="fas fa-circle-dot me-1"></i> Letra maiúscula</li>
                                            <li id="dashCritNum" class="small"><i class="fas fa-circle-dot me-1"></i> Número</li>
                                            <li id="dashCritSpec" class="small"><i class="fas fa-circle-dot me-1"></i> Caractere especial</li>
                                        </ul>
                                    </div>
                                </div>
                                <div class="col-md-6 position-relative">
                                    <label class="form-label-custom">Confirmar Nova Senha</label>
                                    <div class="position-relative">
                                        <input type="password" id="confirmDashPassword" autocomplete="new-password" class="form-control-custom pe-5" placeholder="Repita a senha">
                                        <i class="fas fa-eye position-absolute top-50 end-0 translate-middle-y me-3 cursor-pointer text-muted" onclick="window.toggleDashPw('confirmDashPassword', this)"></i>
                                    </div>
                                </div>
                                <div class="col-md-12 text-center mt-4">
                                    <button type="button" class="btn btn-warning fw-bold px-5 py-2 rounded-pill shadow-sm" onclick="window.saveDashboardPassword()">
                                        <i class="fas fa-save me-2"></i>Salvar Nova Senha
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </form>
        </div>

        <div class="profile-modal-footer">
            <div class="security-info-footer d-flex flex-column align-items-start">
                <span>
                    <i class="fas fa-lock me-1"></i> Dados protegidos por criptografia 
                </span>
                <span class="badge rounded-pill mt-1" style="background:#f1f5f9; color:#64748b;"><i class="fas fa-shield-halved me-1"></i> SSL</span>
            </div>
            <div class="d-flex align-items-center gap-3">
                <button type="button" class="btn btn-light rounded-pill px-4" onclick="window.closeDashboardProfileModal()">Cancelar</button>
                <button type="button" class="btn btn-primary px-5 fw-bold rounded-pill shadow-lg" id="btnSaveProfile" onclick="window.saveDashboardProfile()">
                    Salvar Informações
                </button>
            </div>
        </div>
    </div>
</div>

<style>
    .lf-invalid-msg { color: #ef4444; font-size: 0.75rem; font-weight: 600; margin-top: 4px; display: none; }
    .is-invalid { border-color: #ef4444 !important; }
    .tag-input-container {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        padding: 8px 12px;
        border: 1.5px solid #e2e8f0;
        border-radius: 12px;
        background: #fff;
        min-height: 48px;
        align-items: center;
    }
    .tag-chip {
        background: #f1f5f9;
        color: #475569;
        padding: 4px 12px;
        border-radius: 100px;
        font-size: 0.85rem;
        font-weight: 600;
        display: flex;
        align-items: center;
        gap: 8px;
    }
    .tag-chip i { cursor: pointer; color: #94a3b8; transition: color 0.2s; }
    .tag-chip i:hover { color: #ef4444; }
    .tag-input-field {
        border: none;
        outline: none;
        flex-grow: 1;
        min-width: 150px;
        font-size: 0.95rem;
    }
</style>
