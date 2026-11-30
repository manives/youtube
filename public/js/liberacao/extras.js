// ─── AUTH STATE (Via Bridge) ───────────────────────────────────────
window.lfIsLoggedIn = window.liberacaoAssets?.auth?.isLoggedIn || false;
window.lfUserId = window.liberacaoAssets?.auth?.userId || null;
window.isClearingForm = false;
window._lfAuthBase = '/hitmaker'; 

// ─── CSRF ────────────────────────────────────────────────────────
function _lfCsrf() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || 
           document.querySelector('meta[name="token"]')?.getAttribute('content') || '';
}

// ─── UTILS ───────────────────────────────────────────────────────
window.formatarValorBRL = function(val) {
    if (typeof val !== 'number') val = parseFloat(val) || 0;
    return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};

// Consulta CEP (RESTAURADO)
window.lfLookupCep = async (cep) => {
    const v = cep.replace(/\D/g, '');
    if (v.length !== 8) return;
    try {
        const res = await fetch(`https://viacep.com.br/ws/${v}/json/`);
        const data = await res.json();
        if (!data.erro) {
            const set = (id, val) => { const el = document.getElementById(id); if (el) { el.value = val; el.dispatchEvent(new Event('input', { bubbles: true })); } };
            set('lfProfileStreet', data.logradouro);
            set('lfProfileBairro', data.bairro);
            set('lfProfileCity', data.localidade);
            set('lfProfileState', data.uf);
            document.getElementById('lfProfileNum')?.focus();
        }
    } catch (e) { console.error("Erro ao buscar CEP:", e); }
};

// Máscara de Telefone (RESTAURADO)
window.lfMaskPhone = (el) => {
    var v = el.value.replace(/\D/g,'');
    if (v.length <= 10) v = v.replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{4})(\d)/, '$1-$2');
    else                v = v.replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2');
    el.value = v;
};

// Máscara de CPF (RESTAURADO)
window.lfMaskCpf = (el) => {
    let v = el.value.replace(/\D/g, '');
    if (v.length > 11) v = v.slice(0, 11);
    v = v.replace(/(\d{3})(\d)/, '$1.$2')
         .replace(/(\d{3})(\d)/, '$1.$2')
         .replace(/(\d{3})(\d{1,2})/, '$1-$2');
    el.value = v;
};

// ─── COOKIE HELPERS ─────────────────────────────────────────────
window._cpSetCookie = function(name, value, days = 365) {
    let expires = "";
    if (days) {
        let date = new Date();
        date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
        expires = "; expires=" + date.toUTCString();
    }
    let host = window.location.hostname;
    let domain = "";
    if (host.includes('.')) {
        let parts = host.split('.');
        if (parts.length > 2) domain = "; domain=." + parts.slice(-2).join('.');
        else domain = "; domain=." + host;
    }
    document.cookie = name + "=" + (value || "") + expires + domain + "; path=/; SameSite=Lax";
};

window._cpGetCookie = function(name) {
    let nameEQ = name + "=";
    let ca = document.cookie.split(';');
    for (let i = 0; i < ca.length; i++) {
        let c = ca[i];
        while (c.charAt(0) == ' ') c = c.substring(1, c.length);
        if (c.indexOf(nameEQ) == 0) return c.substring(nameEQ.length, c.length);
    }
    return null;
};

// ─── IDENTITY UTILS ──────────────────────────────────────────────
window.capitalizeProperName = function(val, isStrict = true) {
    if (!val) return "";
    let cleanVal = val;
    if (isStrict) {
        cleanVal = cleanVal.replace(/[^a-zA-ZÀ-ÿ\s.]/g, '').replace(/\.+/g, '.').replace(/ +/g, ' ');
    }
    const prepos = ["da", "de", "do", "dos", "das", "e"];
    let words = (isStrict ? cleanVal.toLowerCase() : cleanVal).split(' ');
    words = words.map(word => {
        if (isStrict) {
            let hasDot = word.includes('.');
            let w = word.replace(/\./g, '');
            if (!w) return word === '.' ? '' : ''; 
            if (hasDot && w.length <= 2) return w.charAt(0).toUpperCase() + w.slice(1) + '.';
            else return prepos.includes(w) ? w : w.charAt(0).toUpperCase() + w.slice(1);
        } else {
            if (!word) return '';
            let l = word.toLowerCase();
            return prepos.includes(l) ? l : (word.charAt(0) ? word.charAt(0).toUpperCase() + word.slice(1) : '');
        }
    });
    return words.join(' ').replace(/^\s+/, '');
};

window.isValidCpf = function(cpf) {
    if (!cpf) return false;
    cpf = cpf.replace(/\D/g, '');
    if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;
    let sum = 0, rev;
    for (let i = 0; i < 9; i++) sum += parseInt(cpf.charAt(i)) * (10 - i);
    rev = 11 - (sum % 11);
    if (rev === 10 || rev === 11) rev = 0;
    if (rev !== parseInt(cpf.charAt(9))) return false;
    sum = 0;
    for (let i = 0; i < 10; i++) sum += parseInt(cpf.charAt(i)) * (11 - i);
    rev = 11 - (sum % 11);
    if (rev === 10 || rev === 11) rev = 0;
    if (rev !== parseInt(cpf.charAt(10))) return false;
    return true;
};

window.isValidAge = function(birthDate) {
    if (!birthDate) return true;
    const birth = new Date(birthDate);
    const today = new Date();
    const age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) return age - 1 <= 110;
    return age <= 110;
};

// ─── INTERNATIONAL PHONE SELECTOR (DDI) ──────────────────────────
window.initLfPhone = function(id) {
    const wrap = document.getElementById('phone-wrap-' + id);
    if (!wrap) return;

    const btn = document.getElementById('countrySelector-' + id);
    const flag = document.getElementById('countryFlag-' + id);
    const code = document.getElementById('countryCode-' + id);
    const dd = document.getElementById('countryDropdown-' + id);
    const srch = document.getElementById('countrySearch-' + id);
    const list = document.getElementById('countryList-' + id);
    const input = document.getElementById(id);

    if (!input || !btn || !flag || !code || !dd || !srch || !list) return;

    let countriesArray = [];
    let countriesData = {};

    function loadData() {
        if (!window.countriesData) {
            const s = document.createElement('script');
            s.src = '/js/countries-data.js';
            s.onload = () => checkAllLoaded();
            document.head.appendChild(s);
        } else checkAllLoaded();

        if (!window.phoneMasks) {
            fetch('/js/phone-masks.json').then(r => r.json()).then(d => {
                window.phoneMasks = d;
                window.phoneMasksLoaded = true;
                checkAllLoaded();
            });
        } else {
            window.phoneMasksLoaded = true;
            checkAllLoaded();
        }
    }

    function checkAllLoaded() {
        if (window.countriesData && window.phoneMasksLoaded) {
            countriesArray = Array.isArray(window.countriesData) ? window.countriesData : Object.values(window.countriesData);
            countriesArray.forEach(c => countriesData[c.iso2] = c);
            
            btn.onclick = (e) => {
                e.preventDefault(); e.stopPropagation();
                renderList(srch.value);
                dd.style.display = dd.style.display === 'block' ? 'none' : 'block';
                if (dd.style.display === 'block') srch.focus();
            };
            document.addEventListener('click', (e) => {
                if (dd.style.display === 'block' && !dd.contains(e.target) && !btn.contains(e.target)) dd.style.display = 'none';
            });
            list.onclick = (e) => {
                const el = e.target.closest('.country-item');
                if (el) selectCountry(el.dataset.iso2);
            };
            srch.oninput = () => renderList(srch.value);

            const currentVal = input.value;
            if (currentVal.startsWith('+')) {
                const dial = currentVal.substring(1, 4);
                const found = countriesArray.find(c => dial.startsWith(c.dialCode));
                selectCountry(found ? found.iso2 : 'br');
            } else selectCountry('br');
        }
    }

    function renderList(f) {
        list.innerHTML = '';
        const filtered = countriesArray.filter(c => !f || c.name.toLowerCase().includes(f.toLowerCase()) || c.dialCode.includes(f));
        filtered.forEach(c => {
            const row = document.createElement('div');
            row.className = 'country-item';
            row.dataset.iso2 = c.iso2;
            row.innerHTML = `
                <span class="flag-loader-wrapper" style="position:relative; display:inline-block; width:24px; height:20px; flex-shrink:0;">
                    <img src="${c.flagSvg}" alt="${c.iso2}" width="24" style="border-radius:3px; height:auto; opacity:0; transition:opacity 0.3s; display:block;" 
                         onload="this.style.opacity=1; if(this.nextElementSibling) this.nextElementSibling.style.display='none';" 
                         onerror="this.style.opacity=1; if(this.nextElementSibling) this.nextElementSibling.style.display='none';">
                    <i class="fas fa-circle-notch fa-spin flag-list-loader" style="position:absolute; top:2px; left:4px; font-size:14px; color:#BA560D;"></i>
                </span>
                <span class="country-name">${c.name}</span> 
                <span class="country-dial">+${c.dialCode}</span>
            `;
            list.appendChild(row);
        });
    }

    function selectCountry(iso) {
        const c = countriesData[iso];
        if (!c) return;
        const loader = btn.querySelector('.fa-spinner, .fa-circle-notch, .fa-sync, .fa-spin');
        if (loader) loader.remove();
        input.setAttribute('data-selected-country', iso.toLowerCase());
        flag.src = c.flagSvg;
        code.textContent = `+${c.dialCode}`;
        dd.style.display = 'none';
        applyMask(c.iso2);
        input.focus();
    }

    function applyMask(iso) {
        const key = iso.toLowerCase();
        const raw = (window.phoneMasks && window.phoneMasks[key]) || (window.phoneMasks && window.phoneMasks['default']) || "";
        const imMask = raw.replace(/0/g, '9');
        input.setAttribute('placeholder', raw);
        
        if (window.Inputmask && raw) {
            if (input.inputmask) input.inputmask.remove();
            window.Inputmask({ mask: imMask }).mask(input);
        } else if (window.jQuery && window.jQuery.fn.inputmask && raw) {
            if (window.jQuery(input).inputmask) window.jQuery(input).inputmask('remove');
            window.jQuery(input).val('');
            window.jQuery(input).inputmask({ mask: imMask });
        }
        // Adiciona um gatilho manual para recriar a máscara com as dimensões corretas da UI visível
        input._lfApplyMask = () => {
            applyMask(input.getAttribute('data-selected-country') || 'br');
        };
    }

    loadData();
};

async function _lfFetch(url, body) {
    const token = _lfCsrf();
    const opts = typeof body === 'object' && body?.method === 'GET'
        ? { method: 'GET', headers: { 'Accept': 'application/json', 'X-CSRF-TOKEN': token } }
        : { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-CSRF-TOKEN': token }, body: JSON.stringify(body) };
    
    try {
        const res = await fetch(url, opts);
        if (res.status === 419) {
            sessionStorage.removeItem('lfSkipSplash');
            location.reload();
            return { ok: false, data: { message: 'Sessão expirada. Recarregando...' } };
        }
        const data = await res.json();
        return { ok: res.ok, data: data };
    } catch (e) {
        console.error('Fetch error:', e);
        return { ok: false, data: { message: 'Erro de conexão com o servidor.' } };
    }
}

// ─── SPLASH SCREEN ───────────────────────────────────────────────
window.showLfSplash = function() {
    if (sessionStorage.getItem('lfSkipSplash') === 'true') {
        sessionStorage.removeItem('lfSkipSplash');
        var s = document.getElementById('lf-splash-screen');
        if (s) { s.style.display = 'none'; }
        return;
    }
    var splash = document.getElementById('lf-splash-screen');
    var bar = document.getElementById('lf-splash-progress-bar');
    if (!splash) return;
    splash.style.display = 'flex';
    splash.style.opacity = '1';
    var minDuration = 2200, start = Date.now();
    var timer = setInterval(function() {
        var elapsed = Date.now() - start;
        var pct = Math.min(100, (elapsed / minDuration) * 100);
        if (bar) bar.style.width = pct + '%';
        if (elapsed >= minDuration) {
            clearInterval(timer);
            splash.style.opacity = '0';
            setTimeout(function() { splash.style.display = 'none'; }, 600);
        }
    }, 60);
};

// ─── GUEST AUTH GATING ───────────────────────────────────────────
document.addEventListener('DOMContentLoaded', function() {
    window.showLfSplash();
    if (window.lfIsLoggedIn) return;
    var formContainer = document.querySelector('.form-container');
    if (!formContainer) return;
    formContainer.querySelectorAll('input, select, textarea, button').forEach(el => {
        if (el.closest('#lfAuthOverlay') || el.closest('.lf-security-overlay') || el.closest('#lfProfileModal')) return;
        el.disabled = true; el.setAttribute('data-lf-gated', '1');
    });
    var overlay = document.createElement('div');
    overlay.id = 'lfGuestOverlay';
    overlay.className = 'lf-guest-overlay';
    formContainer.classList.add('lf-pos-relative');
    formContainer.appendChild(overlay);
    overlay.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); window.openLfModal('login'); });

    // Listener de captura APENAS no formContainer para não afetar modais de login
    formContainer.addEventListener('click', e => {
        if (window.lfIsLoggedIn) return;
        if (e.target.closest('#lfAuthOverlay') || e.target.closest('.lf-security-overlay') || e.target.closest('#lfProfileModal')) return;
        
        // Se clicar em qualquer elemento interativo dentro do form bloqueado
        if (e.target.closest('button, a[href]:not([href="#"]):not([href^="#"]), input, select, textarea, [onclick]')) {
            e.preventDefault();
            e.stopImmediatePropagation();
            window.openLfModal('login');
        }
    }, true);
});

// ─── MODAL CONTROLS ─────────────────────────────────────────────
window.openLfModal = function(section) {
    const overlay = document.getElementById('lfAuthOverlay');
    if (overlay) {
        document.body.appendChild(overlay);
        overlay.classList.add('active');
    }
    _lfShowSection(section || 'login');
};
window.closeLfModal = function() {
    const overlay = document.getElementById('lfAuthOverlay');
    if (overlay) overlay.classList.remove('active');
    _lfClearMsgs();
};
function _lfShowSection(name) {
    ['Login','Register','Recover'].forEach(s => {
        const el = document.getElementById('lfSection' + s);
        if (el) el.classList.toggle('active', s.toLowerCase() === name);
    });
    const backBtn = document.getElementById('lfBackBtn');
    if (backBtn) backBtn.classList.toggle('visible', name !== 'login');
    const closeBtn = document.querySelector('.lf-close-btn');
    if (closeBtn) closeBtn.classList.toggle('visible', name === 'login');
    const ecoMsg = document.getElementById('lfEcosystemMsg');
    if (ecoMsg) ecoMsg.style.display = (name === 'register') ? 'block' : 'none';
    _lfClearMsgs();
    
    setTimeout(() => {
        if (name === 'login') document.getElementById('lfLoginId')?.focus();
        else if (name === 'register') {
            document.getElementById('lfRegName')?.focus();
            const lfPhone = document.getElementById('lfRegPhone');
            if (lfPhone && typeof lfPhone._lfApplyMask === 'function') {
                lfPhone._lfApplyMask();
            }
        }
        else if (name === 'recover') document.getElementById('lfRecoverEmail')?.focus();
    }, 400);
}
window.lfGoLogin = () => _lfShowSection('login');
window.lfGoRegister = () => _lfShowSection('register');
window.lfGoRecover = () => _lfShowSection('recover');
window.lfUpdateRegBtn = () => {
    document.getElementById('lfRegisterBtn').disabled = !document.getElementById('lfRegTerms').checked;
};

// ─── AUTH ACTIONS ───────────────────────────────────────────────
window.doLfLogin = async function() {
    _lfClearMsgs();
    var btn = document.getElementById('lfLoginBtn'), id = document.getElementById('lfLoginId').value.trim(), pw = document.getElementById('lfLoginPw').value;
    if (!id || !pw) { _lfError('Preencha e-mail/telefone e senha.'); return; }
    btn.disabled = true; var orig = btn.innerHTML; btn.innerHTML = '<div class="lf-spinner"></div> Aguarde...';
    try {
        var r = await _lfFetch(window._lfAuthBase + '/auth/login', { login: id, password: pw });
        if (r.ok && r.data.success) {
            _lfSuccess(r.data.message); window.lfIsLoggedIn = true;
            localStorage.setItem('hm_auth_event', 'login_' + Date.now());
            sessionStorage.setItem('lfSkipSplash', 'true'); location.reload();
        } else _lfError(r.data.message || 'Credenciais inválidas.');
    } catch(e) { _lfError('Erro de conexão.'); }
    finally { btn.disabled = false; btn.innerHTML = orig; }
};

window.doLfRegister = async function() {
    _lfClearMsgs();
    var btn = document.getElementById('lfRegisterBtn'), name = document.getElementById('lfRegName').value.trim(), phoneEl = document.getElementById('lfRegPhone'), email = document.getElementById('lfRegEmail').value.trim(), pw = document.getElementById('lfRegPw').value, pwC = document.getElementById('lfRegPwConfirm').value;
    var isComp = document.getElementById('lfRegIsCompositor') ? document.getElementById('lfRegIsCompositor').checked : false;
    var isSinger = document.getElementById('lfRegIsSinger') ? document.getElementById('lfRegIsSinger').checked : false;
    
    if (!name || !email || !pw) { _lfError('Todos os campos são obrigatórios.'); return; }
    if (pw !== pwC) { _lfError('Senhas não coincidem.'); return; }
    if (window.lfCheckPwStrength(pw) < 3) { _lfError('A senha é muito fraca. Use ao menos 8 caracteres com letras, números e símbolos.'); return; }
    if (!isComp && !isSinger) { _lfError('Você deve selecionar se é compositor, cantor ou ambos.'); return; }
    var phoneNum = phoneEl.value.trim().replace(/\D/g, '');
    let finalPhone = phoneNum;
    const iso = phoneEl.getAttribute('data-selected-country');
    if (iso && window.countriesData) {
        const data = Array.isArray(window.countriesData) ? window.countriesData : Object.values(window.countriesData);
        const c = data.find(x => x.iso2.toLowerCase() === iso.toLowerCase());
        if (c) finalPhone = '+' + c.dialCode + phoneNum;
    }
    btn.disabled = true; var orig = btn.innerHTML; btn.innerHTML = '<div class="lf-spinner"></div> Aguarde...';
    try {
        var r = await _lfFetch(window._lfAuthBase + '/auth/register', { name, email, phone: finalPhone, password: pw, password_confirmation: pwC, is_compositor: isComp, is_singer: isSinger });
        if (r.ok && r.data.success) {
            // Limpa os campos do cadastro para a próxima vez
            const regSect = document.getElementById('lfSectionRegister');
            if (regSect) {
                regSect.querySelectorAll('input:not([type="checkbox"])').forEach(el => el.value = '');
                regSect.querySelectorAll('input[type="checkbox"]').forEach(el => el.checked = false);
            }
            
            // Tira o foco de qualquer botão/input ativo do modal para evitar o warning "aria-hidden" do SweetAlert
            if (document.activeElement && typeof document.activeElement.blur === 'function') {
                document.activeElement.blur();
            }
            
            // Fecha o modal antes de exibir o alerta
            if (typeof window.closeLfModal === 'function') {
                window.closeLfModal();
            }
            
            Swal.fire({
                title: 'Parabéns!',
                text: 'Seu cadastro foi realizado com sucesso!',
                icon: 'success',
                confirmButtonColor: '#295088',
                confirmButtonText: 'Acessar'
            }).then(() => {
                // Ao clicar em Acessar, lança o loader premium enquanto a engine injeta o Hook de reload!
                Swal.fire({
                    title: 'Preparando seu primeiro acesso.',
                    text: 'Aguarde...',
                    allowOutsideClick: false,
                    showConfirmButton: false,
                    didOpen: () => {
                        Swal.showLoading();
                        
                        // O backend (HitmakerAuthController) já faz Auth::login($user, true) internamente.
                        window.lfIsLoggedIn = true;
                        localStorage.setItem('hm_auth_event', 'login_' + Date.now());
                        sessionStorage.setItem('lfSkipSplash', 'true'); 
                        
                        // Executa o reload na camada física sob a tela de Loading da Sweetalert
                        location.reload();
                    }
                });
            });
        } else _lfError(r.data.message || 'Erro ao registrar.');
    } catch(e) { _lfError('Erro de conexão.'); }
    finally { btn.disabled = false; btn.innerHTML = orig; }
};

window.doLfRecover = async function() {
    _lfClearMsgs();
    var btn = document.getElementById('lfRecoverBtn'), email = document.getElementById('lfRecoverEmail').value.trim();
    if (!email) { _lfError('Informe e-mail ou telefone.'); return; }
    btn.disabled = true; var orig = btn.innerHTML; btn.innerHTML = '<div class="lf-spinner"></div> Aguarde...';
    try {
        var r = await _lfFetch(window._lfAuthBase + '/auth/forgot-password', { email });
        if (r.ok && r.data.success) _lfSuccess(r.data.message);
        else _lfError(r.data.message || 'Erro ao recuperar.');
    } catch(e) { _lfError('Erro de conexão.'); }
    finally { btn.disabled = false; btn.innerHTML = orig; }
};

window.doLfLogout = async function() {
    const res = await Swal.fire({ title: 'Sair da Conta?', text: 'Deseja encerrar sessão?', icon: 'question', showCancelButton: true, confirmButtonColor: '#2563eb', cancelButtonColor: '#64748b', confirmButtonText: 'Sim', cancelButtonText: 'Não', reverseButtons: true });
    if (!res.isConfirmed) return;
    try {
        var r = await _lfFetch(window._lfAuthBase + '/auth/logout', {});
        if (r.ok && r.data.success) {
            const domain = '.' + location.hostname.split('.').slice(-2).join('.');
            ['laravel_session', 'XSRF-TOKEN'].forEach(c => { document.cookie = c + '=; Max-Age=-9999; path=/; domain=' + domain; });
            localStorage.setItem('hm_auth_event', 'logout_' + Date.now()); location.reload();
        } else Swal.fire('Erro', 'Não foi possível sair.', 'error');
    } catch(e) { Swal.fire('Erro', 'Conexão falhou.', 'error'); }
};

window.submitLogout = () => {
    Swal.fire({ title: 'Deseja Sair?', text: 'Encerrar sessão agora?', icon: 'warning', showCancelButton: true, confirmButtonColor: '#ef4444', cancelButtonColor: '#64748b', confirmButtonText: 'Sim', cancelButtonText: 'Completar' }).then(r => {
        if (r.isConfirmed) document.getElementById('logout-form-enforced').submit();
        else if (r.dismiss === Swal.DismissReason.cancel) window.startProfileFlow();
    });
};

function _lfToast(msg, type) {
    var toast = document.getElementById('lfToaster');
    if (!toast) { toast = document.createElement('div'); toast.id = 'lfToaster'; document.getElementById('lfAuthRight').appendChild(toast); }
    toast.textContent = msg; toast.className = type;
    requestAnimationFrame(() => requestAnimationFrame(() => toast.classList.add('visible')));
    setTimeout(() => toast.classList.remove('visible'), 3500);
}
function _lfClearMsgs() { var t = document.getElementById('lfToaster'); if (t) t.classList.remove('visible'); }
function _lfError(m) { _lfToast(m, 'error'); }
function _lfSuccess(m) { _lfToast(m, 'success'); }

// ─── PROFILE FLOW (RESTAURADO) ──────────────────────────────────
window.switchProfileTab = (idx) => {
    document.querySelectorAll('.profile-tab-pill').forEach((el, i) => el.classList.toggle('active', i === idx));
    document.querySelectorAll('.profile-tab-pane').forEach((el, i) => el.classList.toggle('active', i === idx));
};
window.openLfProfileModal = () => {
    const modal = document.getElementById('lfProfileModal');
    if (modal) {
        modal.style.display = 'flex';
        modal.style.zIndex = '41000';
        window.switchProfileTab(0);
    }
};
window.closeLfProfileModal = () => {
    const modal = document.getElementById('lfProfileModal');
    if (modal) modal.style.display = 'none';
};

window.saveLfProfile = async function() {
    var btn      = document.getElementById('lfProfileSaveBtn');
    var name     = document.getElementById('lfProfileName').value.trim();
    var artName  = document.getElementById('lfProfileArtName').value.trim();
    var cpf      = document.getElementById('lfProfileCpf').value;
    var rg       = document.getElementById('lfProfileRg').value.trim();
    var org      = document.getElementById('lfProfileOrg').value.trim();
    var birth    = document.getElementById('lfProfileBirth').value;
    var nat      = document.getElementById('lfProfileNat').value.trim();
    var cep      = document.getElementById('lfProfileCep').value;
    var street   = document.getElementById('lfProfileStreet').value.trim();
    var num      = document.getElementById('lfProfileNum').value.trim();
    var comp     = document.getElementById('lfProfileComp').value.trim();
    var bairro   = document.getElementById('lfProfileBairro').value.trim();
    var city     = document.getElementById('lfProfileCity').value.trim();
    var state    = document.getElementById('lfProfileState').value;
    var phone    = document.getElementById('lfProfilePhone').value.trim();
    var social   = document.getElementById('lfProfileSocial').value.trim();
    var photoB64 = document.getElementById('lfProfilePreviewWrapper').dataset.base64 || null;

    if (!name || !cpf || !birth || !cep || !street || !num || !city || !state || !phone) {
        Swal.fire('Aviso', 'Por favor, preencha todos os campos obrigatórios para prosseguir.', 'warning');
        return;
    }

    btn.disabled = true;
    var orig = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Salvando...';

    try {
        var r = await _lfFetch(window._lfAuthBase + '/auth/profile', {
            name,
            nome_artistico: artName,
            cpf,
            rg,
            org_expeditor: org,
            data_nascimento: birth,
            nacionalidade: nat,
            cep,
            logradouro: street,
            numero: num,
            complemento: comp,
            bairro,
            cidade: city,
            estado: state,
            phone,
            redes_sociais: social,
            photo_base64: photoB64
        });

        if (r.ok && r.data.success) {
            syncUserProfileToForm(r.data.user);
            Swal.fire({
                title: 'Sucesso!',
                text: 'Perfil atualizado e sincronizado com o formulário.',
                icon: 'success',
                confirmButtonColor: '#2563eb'
            }).then(() => {
                window.closeLfProfileModal();
                if (!window.liberacaoAssets?.auth?.userStatus) {
                   location.reload(); 
                }
            });
        } else {
            Swal.fire('Erro', r.data.message || 'Erro ao atualizar perfil.', 'error');
        }
    } catch(e) { 
        console.error(e);
        Swal.fire('Erro', 'Conexão falhou.', 'error'); 
    } finally { 
        btn.disabled = false; 
        btn.innerHTML = orig; 
    }
};

window.startProfileFlow = () => { 
    const alertModal = document.getElementById('lfProfileAlertModal');
    if (alertModal) alertModal.style.display = 'none'; 
    
    // 1. Abrir edição do perfil no escritório virtual (em nova aba)
    // Usamos o parâmetro openProfile=1 que já é tratado pelo dashboard.blade.php
    const dashboardUrl = (window.LF_CONFIG?.routes?.escritorio_virtual || '/escritorio-virtual') + '?openProfile=1';
    window.open(dashboardUrl, '_blank');

    // 2. Notificar o usuário que estamos aguardando
    Swal.fire({
        title: 'Aguardando Cadastro...',
        html: 'Abri uma nova aba para você completar seu perfil.<br><br><strong>Assim que você salvar os dados lá</strong>, esta página carregarará automaticamente.',
        icon: 'info',
        showConfirmButton: false,
        allowOutsideClick: false,
        footer: '<span style="color:#64748b; font-size:12px; font-weight:600;"><i class="fas fa-spinner fa-spin me-2"></i>Verificando status em tempo real...</span>'
    });

    // 3. Começar a perguntar de 2 em 2 segundos (Polling)
    if (window._lfProfilePolling) clearInterval(window._lfProfilePolling);
    
    window._lfProfilePolling = setInterval(async () => {
        try {
            const hbUrl = window.LF_CONFIG?.routes?.heartbeat || (window._lfAuthBase + '/auth/heartbeat');
            const res = await fetch(hbUrl);
            const data = await res.json();
            
            if (data.isLoggedIn && data.user && data.user.dados_completos) {
                // 4. Cadastro identificado como completo!
                clearInterval(window._lfProfilePolling);
                Swal.fire({
                    title: 'Perfil Identificado!',
                    text: 'Seu cadastro está completo. Atualizando a plataforma...',
                    icon: 'success',
                    timer: 2000,
                    showConfirmButton: false,
                    didClose: () => {
                        location.reload();
                    }
                });
            }
        } catch (e) {
            console.error("Erro ao verificar status do perfil:", e);
        }
    }, 2000);
};

window.syncUserProfileToForm = function(user) {
    if (!user) return;
    const setVal = (id, val) => { 
        const el = document.getElementById(id); 
        if (el) { 
            el.value = val || ''; 
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
            // Suporte para Select2 se existir
            if (window.jQuery && window.jQuery(el).data('select2')) {
                window.jQuery(el).trigger('change');
            }
        } 
    };
    
    // 1. Mapeamento para os campos do PERFIL (Modal de Perfil)
    setVal('lfProfileName', user.name);
    setVal('lfProfileArtName', user.nome_artistico);
    setVal('lfProfileCpf', user.cpf);
    setVal('lfProfileRg', user.rg);
    setVal('lfProfileOrg', user.org_expeditor);
    setVal('lfProfileBirth', user.data_nascimento);
    setVal('lfProfileNat', user.nacionalidade);
    setVal('lfProfileCep', user.cep);
    setVal('lfProfileStreet', user.logradouro);
    setVal('lfProfileNum', user.numero);
    setVal('lfProfileComp', user.complemento);
    setVal('lfProfileBairro', user.bairro);
    setVal('lfProfileCity', user.cidade);
    setVal('lfProfileState', user.estado);
    setVal('lfProfilePhone', user.phone);
    setVal('lfProfileSocial', user.redes_sociais);

    // 2. Mapeamento para os campos do WIZARD (Fases 1, 2 e 3)
    // Se o usuário clicar em "Limpar Dados", ele pode mudar para outro cedente.
    // Mas por padrão, iniciamos com os dados do usuário logado.
    setVal('nome_completo', user.name);
    setVal('nome_artistico', user.nome_artistico);
    setVal('cpf', user.cpf);
    setVal('rg', user.rg);
    setVal('org_expeditor', user.org_expeditor);
    setVal('data_nascimento', user.data_nascimento);
    setVal('nacionalidade', user.nacionalidade);
    
    setVal('cep', user.cep);
    setVal('logradouro', user.logradouro);
    setVal('numero', user.numero);
    setVal('complemento', user.complemento);
    setVal('bairro', user.bairro);
    setVal('cidade', user.cidade);
    setVal('estado', user.estado);
    
    setVal('email', user.email);
    setVal('phone', user.phone);
    setVal('whatsapp', user.whatsapp || user.phone);

    if (user.profile_photo) {
        const preview = document.getElementById('lfProfilePreviewWrapper');
        if (preview) {
            preview.innerHTML = `<img src="/storage/${user.profile_photo}" style="width:100%;height:100%;object-fit:cover;"><div style="position:absolute;bottom:0;width:100%;background:rgba(30,27,75,0.75);color:#fff;font-size:10px;padding:6px 0;text-align:center;font-weight:700;backdrop-filter:blur(4px);">Alterar</div>`;
        }
    }

    // Sincronizar estado do botão Limpar após preenchimento automático
    if (typeof window.updateClearButtonState === 'function') {
        window.updateClearButtonState();
    }
};

// ─── CROP LOGIC ──────────────────────────────────────────────────
let _lfCropper = null;
window.initProfileCrop = function() {
    const input = document.getElementById('lfProfilePhotoInput');
    if (!input) return;

    input.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(ev) {
            const cropImg = document.getElementById('lfCropImage');
            const cropModal = document.getElementById('lfCropModal');
            if (cropImg && cropModal) {
                cropImg.src = ev.target.result;
                cropModal.style.display = 'flex';
                if (_lfCropper) _lfCropper.destroy();
                setTimeout(() => {
                    _lfCropper = new Cropper(cropImg, { 
                        aspectRatio: 1, 
                        viewMode: 1, 
                        dragMode: 'move', 
                        autoCropArea: 1 
                    });
                }, 200);
            }
        };
        reader.readAsDataURL(file);
    });
};

window.closeLfCropModal = function() {
    const modal = document.getElementById('lfCropModal');
    if (modal) modal.style.display = 'none';
    const input = document.getElementById('lfProfilePhotoInput');
    if (input) input.value = '';
};

window.applyLfCrop = function() {
    if (!_lfCropper) return;
    const canvas = _lfCropper.getCroppedCanvas({ width: 400, height: 400 });
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    const previewWrapper = document.getElementById('lfProfilePreviewWrapper');
    if (previewWrapper) {
        previewWrapper.innerHTML = `
            <img src="${dataUrl}" style="width:100%;height:100%;object-fit:cover;">
            <div style="position:absolute;bottom:0;width:100%;background:rgba(30,27,75,0.75);color:#fff;font-size:9px;padding:4px 0;text-align:center;font-weight:700;backdrop-filter:blur(4px);">Alterar</div>
        `;
        previewWrapper.dataset.base64 = dataUrl;
    }
    window.closeLfCropModal();
};

// ─── INITIALIZATION ──────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    window.initProfileCrop();
    if (window.liberacaoAssets?.auth?.isLoggedIn) {
        syncUserProfileToForm(window.liberacaoAssets.auth.user);
        if (!window.liberacaoAssets.auth.userStatus) {
            setTimeout(() => { const m = document.getElementById('lfProfileAlertModal'); if (m) m.style.display = 'flex'; }, 1000);
        }
    }
    window.initLfPhone('lfRegPhone');
});

// ─── PASSWORD UTILS ──────────────────────────────────────────────
window.toggleLfPw = (id, el) => {
    var input = document.getElementById(id); if (!input) return;
    if (input.type === 'password') { input.type = 'text'; el.classList.replace('fa-eye', 'fa-eye-slash'); }
    else { input.type = 'password'; el.classList.replace('fa-eye-slash', 'fa-eye'); }
};
window.lfCheckPwStrength = (val) => {
    const box = document.getElementById('lfPwStrengthBox');
    const pw  = document.getElementById('lfRegPw');
    if (!box || !pw) return 0;

    if (document.activeElement === pw && val.length > 0) {
        box.style.display = 'block';
    } else if (val.length === 0) {
        box.style.display = 'none';
    }

    const checks = {
        len:   val.length >= 8,
        upper: /[A-Z]/.test(val),
        lower: /[a-z]/.test(val),
        num:   /[0-9]/.test(val),
        spec:  /[^A-Za-z0-9]/.test(val),
        len12: val.length >= 12,
    };

    function setOk(id, ok) {
        const el = document.getElementById(id);
        if (!el) return;
        el.classList.toggle('ok', ok);
        const icon = el.querySelector('i');
        if (icon) icon.className = ok ? 'fas fa-check-circle' : 'fas fa-circle-dot';
    }
    setOk('lfCritLen',   checks.len);
    setOk('lfCritUpper', checks.upper);
    setOk('lfCritLower', checks.lower);
    setOk('lfCritNum',   checks.num);
    setOk('lfCritSpec',  checks.spec);
    setOk('lfCrit12',    checks.len12);

    const score = [checks.len, checks.upper, checks.lower, checks.num, checks.spec].filter(Boolean).length;
    const level = Math.min(Math.max(score - 1, 0), 3); // 0-3
    const colors = ['#ef4444','#f97316','#eab308','#22c55e'];
    const labels = ['Muito fraca','Fraca','Moderada','Forte'];
    const color = colors[level];

    const label = document.getElementById('lfPwStrengthLabel');
    if (label) { label.textContent = labels[level]; label.style.color = color; }

    [1,2,3,4].forEach(i => {
        const seg = document.getElementById('lfSeg' + i);
        if (seg) seg.style.background = i <= (level + 1) ? color : '#c3d9f7';
    });

    return score;
};

let _lfStrengthTimeout = null;
window.lfShowStrength = () => {
    clearTimeout(_lfStrengthTimeout);
    const val = document.getElementById('lfRegPw')?.value || '';
    const box = document.getElementById('lfPwStrengthBox');
    if (box && val.length > 0) box.style.display = 'block';
};
window.lfHideStrength = () => {
    _lfStrengthTimeout = setTimeout(() => {
        const box = document.getElementById('lfPwStrengthBox');
        if (box) box.style.display = 'none';
    }, 200);
};
