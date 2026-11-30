<!-- ===== AUTH OVERLAY (LiberaFácil) ===== -->
<div id="lfAuthOverlay">
  <div id="lfAuthPanel">

    <!-- LEFT -->
    <div id="lfAuthLeft">
      <div class="lf-left-bg"></div>
      <div class="lf-brand-box">
        <img src="{{ config('app.url') . '/images/logo-branca-liberafacil.svg' }}" class="lf-brand-logo" alt="LiberaFácil">
        <p class="lf-brand-sub">Contratos de Licenciamento Musical<br>Rápido, Seguro e 100% Digital</p>
      </div>
      <img src="{{ config('app.url') . '/images/login/liberafacil-chars.png' }}" alt="Personagens" class="lf-chars">
    </div>

    <!-- RIGHT -->
    <div id="lfAuthRight">
      <div class="lf-right-bg"></div>
      <a href="javascript:void(0)" class="lf-close-btn" onclick="window.closeLfModal()" title="Fechar">&times;</a>
      <button class="lf-back-btn" id="lfBackBtn" onclick="window.lfGoLogin()" title="Voltar">&#8592;</button>

      <!-- LOGIN -->
      <div class="lf-section active" id="lfSectionLogin">
        <div class="lf-avatar-area">
          <div class="lf-avatar-icon">
            <img src="/images/login/user-music.svg" alt="" class="lf-avatar-desktop">
            <img src="/images/login/icon-user.png" alt="" class="lf-avatar-mobile d-none">
          </div>
          <button class="lf-reg-pill" onclick="window.lfGoRegister()">
            <img src="/images/login/user.svg" class="lf-icon-svg" alt=""> Cadastre-se
          </button>
        </div>
        <form id="lfLoginForm" onsubmit="event.preventDefault(); window.doLfLogin();">
          <div class="lf-field">
            <img src="/images/login/icon-user-logiin.svg" class="lf-icon-svg" alt="">
            <input type="text" id="lfLoginId" placeholder="E-mail / Telefone" autocomplete="username">
          </div>
          <div class="lf-field position-relative">
            <img src="/images/login/icon-password.svg" class="lf-icon-svg" alt="">
            <input type="password" id="lfLoginPw" placeholder="Senha" autocomplete="current-password" class="pe-5">
            <i class="fas fa-eye lf-eye-icon" onclick="window.toggleLfPw('lfLoginPw', this)"></i>
          </div>
          <div class="lf-recover-row">
            <button type="button" class="lf-recover-btn" onclick="window.lfGoRecover()">
              <img src="/images/login/recover-password.svg" class="lf-icon-svg" alt=""> Recuperar Senha
            </button>
          </div>
          <button type="submit" class="lf-submit-btn border-0 w-100" id="lfLoginBtn">
            <img src="/images/login/icon-access.svg" alt=""> Acessar
          </button>
        </form>
      </div>

      <!-- REGISTER -->
      <div class="lf-section" id="lfSectionRegister">
        <form id="lfRegForm" onsubmit="event.preventDefault(); window.doLfRegister();">
          <div class="lf-field"><img src="/images/login/icon-user-logiin.svg" class="lf-icon-svg" alt=""><input type="text" id="lfRegName" oninput="this.value = window.capitalizeProperName(this.value)" placeholder="Nome completo" autocomplete="name"></div>
          <div id="phone-wrap-lfRegPhone" class="lf-phone-auth-container" style="z-index: 150;">
              <div class="lf-phone-auth-left">
                  <div class="lf-relative lf-flex-shrink-0 w-100 h-100">
                      <button type="button" id="countrySelector-lfRegPhone" class="lf-phone-auth-btn lf-country-selector-btn">
                          <img id="countryFlag-lfRegPhone" src="{{ asset('images/flags/br.svg') }}" alt="br">
                          <span id="countryCode-lfRegPhone">+55</span>
                          <i class="fas fa-chevron-down"></i>
                      </button>
                  </div>
              </div>
              <div class="lf-phone-auth-right">
                  <img src="/images/login/icon-tel.svg" class="lf-icon-svg" alt="">
                  <input type="tel" id="lfRegPhone" placeholder="Telefone" autocomplete="tel">
              </div>
              <div id="countryDropdown-lfRegPhone" class="lf-country-dropdown" style="display:none; position: absolute; left: 0; right: 0; top: calc(100% + 5px); width: 100%; max-height: 250px;">
                  <input type="text" id="countrySearch-lfRegPhone" placeholder="Buscar país..." class="lf-country-search">
                  <div id="countryList-lfRegPhone" class="lf-country-list"></div>
              </div>
          </div>
          <div class="lf-field"><img src="/images/login/icon-mail.svg" class="lf-icon-svg" alt=""><input type="email" id="lfRegEmail" placeholder="E-mail" autocomplete="email"></div>
          <div class="lf-field"><img src="/images/login/icon-mail.svg" class="lf-icon-svg" alt=""><input type="email" id="lfRegEmailConfirm" placeholder="Confirmar E-mail" autocomplete="email"></div>
          <div class="position-relative">
            <div class="lf-field position-relative lf-mb-0">
              <img src="/images/login/icon-password.svg" class="lf-icon-svg" alt="">
              <input type="password" id="lfRegPw" placeholder="Senha" autocomplete="new-password" class="pe-5" oninput="window.lfCheckPwStrength(this.value)" onfocus="window.lfShowStrength()" onblur="window.lfHideStrength()">
              <i class="fas fa-eye lf-eye-icon" onclick="window.toggleLfPw('lfRegPw', this)" style="z-index: 250;"></i>
            </div>
            <!-- Password Strength Floating Tooltip -->
            <div class="lf-pw-strength-box" id="lfPwStrengthBox" style="display:none; position:absolute; bottom:calc(100% + 8px); left:0; right:0; z-index:200; box-shadow:0 4px 20px rgba(0,0,0,0.15);">
                <div class="lf-pw-strength-label" id="lfPwStrengthLabel">Digite uma senha</div>
                <div class="lf-pw-strength-bar-wrap">
                    <div class="lf-pw-strength-seg" id="lfSeg1"></div>
                    <div class="lf-pw-strength-seg" id="lfSeg2"></div>
                    <div class="lf-pw-strength-seg" id="lfSeg3"></div>
                    <div class="lf-pw-strength-seg" id="lfSeg4"></div>
                </div>
                <div class="lf-pw-criteria">
                    <div class="lf-pw-crit" id="lfCritLen"><i class="fas fa-circle-dot"></i> Mín. 8 caracteres</div>
                    <div class="lf-pw-crit" id="lfCritUpper"><i class="fas fa-circle-dot"></i> Letra maiúscula</div>
                    <div class="lf-pw-crit" id="lfCritLower"><i class="fas fa-circle-dot"></i> Letra minúscula</div>
                    <div class="lf-pw-crit" id="lfCritNum"><i class="fas fa-circle-dot"></i> Número</div>
                    <div class="lf-pw-crit" id="lfCritSpec"><i class="fas fa-circle-dot"></i> Símbolo (!@#...)</div>
                    <div class="lf-pw-crit" id="lfCrit12"><i class="fas fa-circle-dot"></i> Mín. 12 (ideal)</div>
                </div>
            </div>
          </div>
          <div class="lf-field position-relative">
            <img src="/images/login/icon-password.svg" class="lf-icon-svg" alt="">
            <input type="password" id="lfRegPwConfirm" placeholder="Confirmar Senha" autocomplete="new-password" class="pe-5">
            <i class="fas fa-eye lf-eye-icon" onclick="window.toggleLfPw('lfRegPwConfirm', this)"></i>
          </div>
          
          <div class="mt-2">
            <label class="lf-check-label">
              <input type="checkbox" id="lfRegIsCompositor" checked>
              Você é um compositor?
            </label>
            <label class="lf-check-label">
              <input type="checkbox" id="lfRegIsSinger" checked>
              Você é um cantor profissional?
            </label>
          </div>

          <div class="mt-3">
            <label class="lf-check-label neutral">
              <input type="checkbox" id="lfRegTerms" onchange="window.lfUpdateRegBtn()">
              <span>Li e aceito os <a href="/termos-uso" target="_blank" class="lf-auth-link">Termos</a> e <a href="/politica-privacidade" target="_blank" class="lf-auth-link">Políticas</a></span>
            </label>
          </div>
          <button type="submit" class="lf-submit-btn border-0 w-100" id="lfRegisterBtn" disabled>
            Cadastrar-se
          </button>
        </form>
      </div>

      <!-- RECOVER -->
      <div class="lf-section" id="lfSectionRecover">
        <form id="lfRecoverForm" onsubmit="event.preventDefault(); window.doLfRecover();">
          <div class="lf-field"><img src="/images/login/icon-user-logiin.svg" class="lf-icon-svg" alt=""><input type="email" id="lfRecoverEmail" placeholder="E-mail / Telefone" autocomplete="email"></div>
          <p class="lf-recover-text">Informe seu e-mail ou telefone. Enviaremos um link para redefinir sua senha.</p>
          <button type="submit" class="lf-submit-btn border-0 w-100" id="lfRecoverBtn">
            <img src="/images/login/icon-access.svg" alt=""> Enviar Link
          </button>
        </form>
      </div>

    </div><!-- /lfAuthRight -->
  </div>
  <p id="lfEcosystemMsg" class="lf-ecosystem-msg d-none">
    Ao cadastrar-se, automaticamente você também poderá acessar o ecossistema<br>da plataforma <strong>compositor.top</strong>
  </p>
</div><!-- /lfAuthOverlay -->

<!-- ===== SECURITY ALERT MODAL (LOGOUT ENFORCED) ===== -->
<div id="lfProfileAlertModal" style="display:none; z-index:42000; position:fixed; inset:0; background:rgba(15, 23, 42, 0.98); align-items:center; justify-content:center; backdrop-filter:blur(20px); padding: 20px;">
  <div class="alert-card-clean animate__animated animate__zoomIn">
    
    <div class="alert-side-left">
        <img src="{{ config('app.url') . '/images/liberafacil_security.png' }}" alt="Segurança LiberaFácil">
    </div>

    <div class="alert-side-right">
        <div class="badge-security">
            <i class="fas fa-shield-check" style="margin-right:8px;"></i> CONFORMIDADE LGPD ATIVA
        </div>
        
        <h2 class="alert-title-main">Sua Identidade é Sua Segurança</h2>
        
        <p class="alert-text-main">
            Para gerar contratos com validade jurídica e proteger seus direitos autorais, precisamos que seu perfil esteja completo. 
            <br><br>
            Note na ilustração ao lado como seus dados sensíveis são <strong>criptografados em nossa base</strong>. Somente você tem acesso às informações reais.
        </p>

        <div style="display:flex; gap:15px; margin-top: 10px;">
            <button onclick="window.submitLogout()" style="flex:1; padding:20px; border-radius:50px; border:2px solid #fee2e2; background:transparent; font-weight:700; color:#ef4444; font-family:'Outfit'; cursor:pointer; transition:0.2s; display:flex; align-items:center; justify-content:center; gap:10px;">
                <i class="fas fa-sign-out-alt"></i> Sair
            </button>
            <button onclick="window.startProfileFlow()" style="flex:2.2; padding:20px; border-radius:50px; border:none; background:#2563eb; color:#fff; font-weight:800; font-family:'Outfit'; cursor:pointer; transition:0.3s; box-shadow:0 15px 35px rgba(37,99,235,0.3); display:flex; align-items:center; justify-content:center; gap:10px;">
                <i class="fas fa-user-check"></i> Completar Cadastro
            </button>
        </div>
    </div>
  </div>
</div>

<!-- Hidden Logout Form -->
<form id="logout-form-enforced" action="{{ Route::has('logout') ? route('logout') : '#' }}" method="POST" class="d-none">
    @csrf
</form>

<!-- ===== COMPLETE PROFILE MODAL (TABBED PILLS UI - RESTORED) ===== -->
<div id="lfProfileModal" style="display:none;z-index:41000;position:fixed;inset:0;background:rgba(15, 23, 42, 0.92);align-items:center;justify-content:center;backdrop-filter:blur(15px);padding: 20px;">
  <div class="modal-content animate__animated animate__zoomIn">
    <button onclick="window.closeLfProfileModal()" style="position:absolute;top:20px;right:25px;background:none;border:none;font-size:28px;color:#94a3b8;cursor:pointer;z-index:10;transition:0.2s;" onmouseover="this.style.color='#1e1b4b'" onmouseout="this.style.color='#94a3b8'">&times;</button>
    
    <div style="padding: 45px 45px 0; text-align: center;">
        <h2 style="font-family:'Outfit',sans-serif;font-weight:900;color:#1e1b4b;margin-bottom:8px;font-size:30px;">Meu Perfil Completo</h2>
        <p style="color: #64748b; margin-bottom: 30px; font-size: 15px; font-weight: 500;">Mantenha seus dados atualizados para gerar contratos válidos juridicamente.</p>

        <div style="display:flex;flex-direction:column;align-items:center;margin-bottom:30px;">
            <div id="lfProfilePreviewWrapper" style="width:115px;height:115px;border-radius:50%;overflow:hidden;border:4px solid #fff;background:#f1f5f9;display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;box-shadow: 0 12px 30px rgba(0,0,0,0.12);" onclick="document.getElementById('lfProfilePhotoInput').click()">
                @if(auth()->check() && optional(auth()->user())->profile_photo)
                    <img src="{{ asset('storage/'.auth()->user()->profile_photo) }}" style="width:100%;height:100%;object-fit:cover;">
                @else
                    <i class="fas fa-user-circle" style="font-size:85px;color:#cbd5e1;"></i>
                @endif
                <div style="position:absolute;bottom:0;width:100%;background:rgba(30,27,75,0.75);color:#fff;font-size:10px;padding:6px 0;text-align:center;font-weight:700;backdrop-filter:blur(4px);">Alterar</div>
            </div>
            <input type="file" id="lfProfilePhotoInput" style="display:none;" accept="image/*">
        </div>
    </div>

    <!-- Pills Navigation -->
    <div class="profile-tabs-wrapper">
        <div class="profile-tab-pill active" id="pill-tab-0" onclick="window.switchProfileTab(0)">
            <i class="fas fa-id-card"></i> Identidade
        </div>
        <div class="profile-tab-pill" id="pill-tab-1" onclick="window.switchProfileTab(1)">
            <i class="fas fa-map-marked-alt"></i> Endereço
        </div>
        <div class="profile-tab-pill" id="pill-tab-2" onclick="window.switchProfileTab(2)">
            <i class="fas fa-paper-plane"></i> Contato
        </div>
    </div>

    <div class="profile-content-body">
        <!-- TAB 1: IDENTIDADE -->
        <div class="profile-tab-pane active" id="pane-tab-0">
            <div class="profile-field-row">
                <div class="lf-profile-field profile-field-full">
                    <label>Nome Completo (Conforme Identidade)</label>
                    <input type="text" id="lfProfileName" value="{{ auth()->check() ? optional(auth()->user())->name : '' }}" placeholder="Seu nome completo">
                </div>
                <div class="lf-profile-field profile-field-full">
                    <label>Nome Artístico (Se houver)</label>
                    <input type="text" id="lfProfileArtName" value="{{ auth()->check() ? optional(auth()->user())->nome_artistico : '' }}" placeholder="Ex: Nétone Carvalho">
                </div>
                <div class="lf-profile-field">
                    <label>CPF</label>
                    <input type="text" id="lfProfileCpf" placeholder="000.000.000-00" maxlength="14" value="{{ auth()->check() ? optional(auth()->user())->cpf : '' }}" oninput="window.lfMaskCpf(this)">
                </div>
                <div class="lf-profile-field">
                    <label>RG</label>
                    <input type="text" id="lfProfileRg" value="{{ auth()->check() ? optional(auth()->user())->rg : '' }}" placeholder="Número do RG">
                </div>
                <div class="lf-profile-field">
                    <label>Órgão Expedidor / UF</label>
                    <input type="text" id="lfProfileOrg" value="{{ auth()->check() ? optional(auth()->user())->org_expeditor : '' }}" placeholder="Ex: SSP/BA">
                </div>
                <div class="lf-profile-field">
                    <label>Data de Nascimento</label>
                    <input type="date" id="lfProfileBirth" value="{{ auth()->check() ? (optional(auth()->user())->data_nascimento ? optional(auth()->user())->data_nascimento : '') : '' }}">
                </div>
                <div class="lf-profile-field profile-field-full">
                    <label>Nacionalidade</label>
                    <input type="text" id="lfProfileNat" value="{{ auth()->check() ? optional(auth()->user())->nacionalidade : 'Brasileiro(a)' }}">
                </div>
            </div>
            <div style="text-align: right; margin-top: 20px;">
                <button onclick="window.switchProfileTab(1)" class="btn btn-primary" style="border-radius:50px; padding:16px 40px; font-weight:800; font-family:'Outfit';">Próximo: Endereço <i class="fas fa-arrow-right ms-2"></i></button>
            </div>
        </div>

        <!-- TAB 2: ENDEREÇO -->
        <div class="profile-tab-pane" id="pane-tab-1">
            <div class="profile-field-row">
                <div class="lf-profile-field">
                    <label>CEP</label>
                    <input type="text" id="lfProfileCep" placeholder="00000-000" maxlength="9" value="{{ auth()->check() ? optional(auth()->user())->cep : '' }}" onblur="window.lfLookupCep(this.value)">
                </div>
                <div class="lf-profile-field">
                    <label>Logradouro</label>
                    <input type="text" id="lfProfileStreet" value="{{ auth()->check() ? optional(auth()->user())->logradouro : '' }}" placeholder="Rua, Avenida, etc.">
                </div>
                <div class="lf-profile-field">
                    <label>Número</label>
                    <input type="text" id="lfProfileNum" value="{{ auth()->check() ? optional(auth()->user())->numero : '' }}" placeholder="Ex: 123">
                </div>
                <div class="lf-profile-field">
                    <label>Complemento</label>
                    <input type="text" id="lfProfileComp" value="{{ auth()->check() ? optional(auth()->user())->complemento : '' }}" placeholder="Apto, Bloco, etc.">
                </div>
                <div class="lf-profile-field">
                    <label>Bairro</label>
                    <input type="text" id="lfProfileBairro" value="{{ auth()->check() ? optional(auth()->user())->bairro : '' }}">
                </div>
                <div class="lf-profile-field">
                    <label>Cidade</label>
                    <input type="text" id="lfProfileCity" value="{{ auth()->check() ? optional(auth()->user())->cidade : '' }}">
                </div>
                <div class="lf-profile-field profile-field-full">
                    <label>Estado</label>
                    <select id="lfProfileState">
                        <option value="">Selecione...</option>
                        @foreach(['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'] as $uf)
                            <option value="{{ $uf }}" {{ (auth()->check() && optional(auth()->user())->estado == $uf) ? 'selected' : '' }}>{{ $uf }}</option>
                        @endforeach
                    </select>
                </div>
            </div>
            <div style="display:flex; justify-content: space-between; margin-top: 20px;">
                <button onclick="window.switchProfileTab(0)" class="btn btn-outline-secondary" style="border-radius:50px; padding:16px 40px; font-weight:800; border-width:2px; font-family:'Outfit'; text-transform:uppercase;"><i class="fas fa-arrow-left me-2"></i> Voltar</button>
                <button onclick="window.switchProfileTab(2)" class="btn btn-primary" style="border-radius:50px; padding:16px 40px; font-weight:800; font-family:'Outfit';">Próximo: Contato <i class="fas fa-arrow-right ms-2"></i></button>
            </div>
        </div>

        <!-- TAB 3: CONTATO -->
        <div class="profile-tab-pane" id="pane-tab-2">
            <div class="profile-field-row">
                <div class="lf-profile-field profile-field-full">
                    <label>E-mail (Acesso)</label>
                    <input type="text" value="{{ auth()->check() ? optional(auth()->user())->email : '' }}" readonly style="background:#f8fafc; color:#94a3b8; border-color:#f1f5f9; cursor:not-allowed;">
                </div>
                <div class="lf-profile-field profile-field-full">
                    <label>Telefone / WhatsApp</label>
                    <input type="tel" id="lfProfilePhone" value="{{ auth()->check() ? optional(auth()->user())->phone : '' }}" placeholder="(00) 00000-0000" oninput="window.lfMaskPhone(this)">
                </div>
                <div class="lf-profile-field profile-field-full">
                    <label>Instagram / Rede Social (Opcional)</label>
                    <input type="text" id="lfProfileSocial" value="{{ auth()->check() ? optional(auth()->user())->redes_sociais : '' }}" placeholder="@seunome">
                </div>
            </div>
            
            <button id="lfProfileSaveBtn" onclick="window.saveLfProfile()" class="btn btn-success w-100 mt-4" style="border-radius:50px; padding:22px; font-weight:900; font-size:18px; box-shadow: 0 15px 35px rgba(16,185,129,0.3); font-family:'Outfit'; text-transform: uppercase; letter-spacing: 1.5px;">
                <i class="fas fa-check-circle me-2"></i> Salvar e Ativar Perfil
            </button>
            
            <div style="text-align: center; margin-top: 25px;">
                <button onclick="window.switchProfileTab(1)" style="background:none; border:none; color:#94a3b8; font-weight:700; cursor:pointer; font-family:'Outfit'; font-size: 14px; text-transform:uppercase;"><i class="fas fa-chevron-left me-2"></i> Voltar para Endereço</button>
            </div>
        </div>
    </div>
  </div>
</div>
      </div>
    </div>


<!-- ===== CROP MODAL ===== -->
<div id="lfCropModal" style="display:none;z-index:40000;position:fixed;inset:0;background:rgba(0,0,0,.9);align-items:center;justify-content:center;backdrop-filter:blur(10px);">
  <div style="max-width:600px;width:90%;padding:20px;background:#ffffff;border-radius:24px;">
    <h3 style="color:#295088;margin-bottom:15px;font-family:'Outfit';font-weight:900;">Recortar Foto</h3>
    <div style="max-height:400px;overflow:hidden;background:#000;border-radius:12px;"><img id="lfCropImage" style="max-width:100%;"></div>
    <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:20px;">
      <button onclick="window.closeLfCropModal()" style="padding:10px 20px;border-radius:20px;border:none;background:#eee;color:#666;font-family:'Outfit';font-weight:700;cursor:pointer;transition:transform 0.1s;" onmousedown="this.style.transform='scale(0.96)'" onmouseup="this.style.transform=''">Cancelar</button>
      <button onclick="window.applyLfCrop()" style="padding:10px 20px;border-radius:20px;border:none;background:#295088;color:#fff;font-family:'Outfit';font-weight:700;cursor:pointer;transition:transform 0.1s;" onmousedown="this.style.transform='scale(0.96)'" onmouseup="this.style.transform=''">Recortar e Usar</button>
    </div>
  </div>
</div>

<style>
/* Estilos específicos para unificar o DDI com o design do modal de login (lf-field) */
.lf-phone-auth-container {
    display: flex;
    align-items: stretch;
    border: 2px solid #a8c4f5;
    border-radius: 50px;
    background: #fff;
    position: relative;
    transition: border-color .2s, box-shadow .2s;
    margin-top: 10px;
    box-sizing: border-box;
}
.lf-phone-auth-container:focus-within {
    border-color: #295088;
    box-shadow: 0 0 0 3px rgba(41,80,136,.15);
}
.lf-phone-auth-left {
    background: #f0f7ff;
    border-right: 1.5px solid #a8c4f5;
    border-top-left-radius: 50px;
    border-bottom-left-radius: 50px;
    display: flex;
    align-items: center;
    padding: 0 14px 0 20px;
    transition: background .2s;
}
.lf-phone-auth-left:hover {
    background: #e3f0ff;
}
.lf-phone-auth-right {
    display: flex;
    align-items: center;
    flex-grow: 1;
    padding-left: 14px;
}
.lf-phone-auth-container .lf-icon-svg {
    position: static !important;
    transform: none !important;
    flex-shrink: 0;
    margin-right: 8px;
    width: 18px;
    height: 18px;
    opacity: 0.5; /* Opacidade sutil típica do celular em inputs */
}
.lf-phone-auth-container input {
    border: none !important;
    padding: 11px 14px 11px 5px !important;
    flex-grow: 1;
    min-width: 0;
    box-shadow: none !important;
    background: transparent !important;
    font-size: 13.5px;
    color: #1f2937;
    font-family: 'Outfit', sans-serif;
    outline: none;
}
.lf-phone-auth-btn {
    background: transparent !important;
    border: none !important;
    padding: 0 !important;
    display: flex !important;
    align-items: center !important;
    gap: 6px !important;
    box-shadow: none !important;
    cursor: pointer;
    height: 100%;
}
.lf-phone-auth-btn img {
    width: 22px;
    border-radius: 2px;
}
.lf-phone-auth-btn span {
    font-size: 13.5px;
    font-weight: 700;
    color: #295088;
}
.lf-phone-auth-btn i {
    font-size: 11px;
    opacity: 0.6;
    color: #295088;
    margin-left: 4px;
}

/* Estilos do Dropdown DDI em si */
.lf-country-dropdown {
    background: #fff;
    border: 1.5px solid #a8c4f5;
    border-radius: 12px;
    box-shadow: 0 10px 25px rgba(0,0,0,0.1);
    overflow-y: auto;
    overflow-x: hidden;
    padding: 0;
    z-index: 2000;
}
.lf-country-search {
    width: calc(100% - 20px);
    margin: 10px;
    border: 1.5px solid #a8c4f5;
    border-radius: 6px;
    padding: 8px 12px;
    font-size: 13px;
    outline: none;
    font-family: 'Outfit', sans-serif;
}
.lf-country-search:focus {
    border-color: #295088;
}
.lf-country-list {
    margin: 0;
    padding: 0;
}
.country-item {
    display: flex;
    align-items: center;
    padding: 10px 14px;
    cursor: pointer;
    border-bottom: 1px solid #f4f6f9;
    transition: background 0.2s;
    font-size: 13.5px;
    color: #4b5563;
    font-family: 'Outfit', sans-serif;
}
.country-item:hover {
    background: #f0f7ff;
}
.country-name {
    margin-left: 2px;
    font-weight: 500;
    color: #1f2937;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    flex: 1;
}
.country-dial {
    margin-left: auto;
    font-weight: 800;
    color: #d97706; /* Laranja da referência */
}

/* Limite para as bandeiras DENTRO do dropdown e itens do dropdown */
.lf-country-list img,
.lf-country-dropdown img {
    width: 24px !important;
    height: 18px !important;
    object-fit: cover !important;
    border-radius: 2px !important;
    margin-right: 8px !important;
    display: inline-block !important;
}
</style>
