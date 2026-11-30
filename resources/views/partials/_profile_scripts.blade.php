<script>
    /**
     * DASHBOARD PROFILE SCRIPTS
     * Encapsulated for use with the shared layout
     */

    // ─── INITIALIZATION ───
    window.openDashboardProfileModal = function() {
        var modal = document.getElementById('lfDashboardProfileModal');
        if (!modal) return;
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
        
        // Check if countries data is loaded
        if (typeof window.countriesData === 'undefined') {
            var s = document.createElement('script');
            s.src = '/js/countries-data.js';
            s.onload = () => {
                initDashInputMasks();
                initDashPhoneSelectors();
                initDashNationalitySelector();
                initDashTagInput();
            };
            document.head.appendChild(s);
        } else {
            initDashInputMasks();
            initDashPhoneSelectors();
            initDashNationalitySelector();
            initDashTagInput();
        }
    };

    function initDashInputMasks() {
        if (typeof Inputmask !== 'undefined') {
            var cpfEl = document.getElementById('lfDashCpf');
            var cepEl = document.getElementById('lfDashCep');
            if (cpfEl) Inputmask().mask(cpfEl);
            if (cepEl) Inputmask().mask(cepEl);
        }
    }

    window.closeDashboardProfileModal = function() {
        var modal = document.getElementById('lfDashboardProfileModal');
        var panel = modal.querySelector('.hm-modal-panel');
        
        modal.classList.add('closing');
        panel.classList.add('closing');
        
        setTimeout(() => {
            modal.style.display = 'none';
            modal.classList.remove('closing');
            panel.classList.remove('closing');
            document.body.style.overflow = '';
        }, 500);
    };

    window.switchProfileTab = function(tabName) {
        document.querySelectorAll('.profile-tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.profile-tab-content').forEach(c => c.classList.remove('active'));
        
        // Find which button was clicked using its text or internal logic
        // This is a more robust way than searching the whole DOM
        var clickedBtn = event ? event.currentTarget : null;
        if (clickedBtn) clickedBtn.classList.add('active');
        
        var content = document.getElementById('tab-' + tabName);
        if (content) content.classList.add('active');

        var saveBtn = document.getElementById('btnSaveProfile');
        if (saveBtn) saveBtn.style.display = (tabName === 'seguranca') ? 'none' : 'inline-block';
    };

    // ─── COUNTRY / PHONE SELECTORS ───
    function initDashPhoneSelectors() {
        var countries = window.countriesData || [];
        var whatsappWrap = document.getElementById('phone-wrap-lfDashWhatsapp');
        if (whatsappWrap && !whatsappWrap.dataset.initialized) {
            setupPhoneSelector('lfDashWhatsapp', countries);
            whatsappWrap.dataset.initialized = "true";
        }
    }

    function setupPhoneSelector(id, countries) {
        var dropdown = document.getElementById(`countryDropdown-${id}`);
        var list = document.getElementById(`countryList-${id}`);
        var search = document.getElementById(`countrySearch-${id}`);
        var btn = document.getElementById(`countrySelector-${id}`);
        var flag = document.getElementById(`countryFlag-${id}`);
        var codeDisp = document.getElementById(`countryCode-${id}`);
        var input = document.getElementById(id);

        if (!btn) return;

        btn.onclick = (e) => { e.stopPropagation(); dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block'; };
        search.onclick = (e) => e.stopPropagation();
        document.addEventListener('click', () => dropdown.style.display = 'none');

        var renderList = (filter = "") => {
            list.innerHTML = "";
            countries.filter(c => c.name.toLowerCase().includes(filter.toLowerCase()) || c.dialCode.includes(filter))
            .forEach(c => {
                var item = document.createElement('div');
                item.className = 'country-item';
                item.innerHTML = `<img src="/images/flags/${c.iso2}.svg" class="country-flag-sm"> <span>${c.name}</span> <span class="dial-code">${c.dialCode}</span>`;
                item.onclick = () => {
                    flag.src = `/images/flags/${c.iso2}.svg`;
                    codeDisp.innerText = `+${c.dialCode.replace('+', '')}`;
                    if (typeof Inputmask !== 'undefined') {
                        Inputmask({ 
                            mask: c.mask.replace(/0/g, '9'),
                            showMaskOnHover: false,
                            placeholder: "_"
                        }).mask(input);
                    }
                    input.placeholder = c.mask;
                    dropdown.style.display = 'none';
                };
                list.appendChild(item);
            });
        };

        search.oninput = (e) => renderList(e.target.value);
        renderList();

        // ─── INITIAL SELECTION ───
        var currentVal = input.value || "";
        var br = countries.find(c => c.iso2 === 'br');
        if (br) {
            flag.src = `/images/flags/br.svg`;
            codeDisp.innerText = `+${br.dialCode}`;
            if (typeof Inputmask !== 'undefined') {
                Inputmask({ mask: br.mask.replace(/0/g, '9'), showMaskOnHover: false, placeholder: "_" }).mask(input);
            }
        }
    }

    function initDashNationalitySelector() {
        var countries = window.countriesData || [];
        var dropdown = document.getElementById('natDropdown');
        var list = document.getElementById('natList');
        var search = document.getElementById('natSearch');
        var btn = document.getElementById('natSelectorBtn');
        var flagDisp = document.getElementById('natFlag');
        var nameDisp = document.getElementById('natName');
        var hiddenInput = document.getElementById('lfDashNat');

        if (!btn || dropdown.dataset.initialized) return;

        btn.onclick = (e) => { e.stopPropagation(); dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block'; };
        search.onclick = (e) => e.stopPropagation();
        document.addEventListener('click', () => dropdown.style.display = 'none');

        var renderList = (filter = "") => {
            list.innerHTML = "";
            countries.filter(c => c.name.toLowerCase().includes(filter.toLowerCase()))
            .forEach(c => {
                var item = document.createElement('div');
                item.className = 'country-item';
                item.innerHTML = `<img src="/images/flags/${c.iso2}.svg" class="country-flag-sm"> <span>${c.name}</span>`;
                item.onclick = () => {
                    flagDisp.src = `/images/flags/${c.iso2}.svg`;
                    nameDisp.innerText = c.name;
                    hiddenInput.value = c.name;
                    dropdown.style.display = 'none';
                };
                list.appendChild(item);
            });
        };

        search.oninput = (e) => renderList(e.target.value);
        renderList();
        dropdown.dataset.initialized = "true";
    }

    function initDashTagInput() {
        var container = document.getElementById('tagInputContainer');
        var inputField = document.getElementById('tagInputField');
        var hidden = document.getElementById('hiddenRedesSociais');
        if (!container || !inputField || !hidden) return;
        
        var currentTags = hidden.value ? hidden.value.split(',').filter(t => t.trim()) : [];
        
        var renderTags = () => {
            container.querySelectorAll('.tag-chip').forEach(c => c.remove());
            currentTags.forEach((tag, index) => {
                var chip = document.createElement('div');
                chip.className = 'tag-chip';
                chip.innerHTML = `${tag} <i class="fas fa-times" onclick="window.removeDashTag(${index})"></i>`;
                container.insertBefore(chip, inputField);
            });
            hidden.value = currentTags.join(',');
        };

        inputField.onkeydown = (e) => {
            if (e.key === 'Enter' || e.key === 'Tab') {
                e.preventDefault();
                var val = inputField.value.trim();
                if (val && !currentTags.includes(val)) {
                    currentTags.push(val);
                    inputField.value = '';
                    renderTags();
                }
            }
        };

        window.removeDashTag = (index) => {
            currentTags.splice(index, 1);
            renderTags();
        };

        renderTags();
    }

    // ─── SAVE LOGIC ───
    window.saveDashboardProfile = async function() {
        var form = document.getElementById('dashboardProfileForm');
        var btn = document.getElementById('btnSaveProfile');
        
        btn.disabled = true;
        var originalText = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Salvando...';

        var formData = new FormData(form);
        var data = Object.fromEntries(formData.entries());

        try {
            var response = await fetch('{{ route("dashboard.profile.update") }}', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json', 
                    'X-CSRF-TOKEN': '{{ csrf_token() }}', 
                    'Accept': 'application/json' 
                },
                body: JSON.stringify(data)
            });
            var res = await response.json();
            if (res.success) {
                Swal.fire({ icon: 'success', title: 'Perfil Atualizado!', timer: 2000, showConfirmButton: false, toast: true, position: 'top-end' });
                // Update names in layout if needed
                if (data.nome_artistico) {
                    document.querySelectorAll('.user-name').forEach(el => el.innerText = data.nome_artistico);
                }
            } else {
                Swal.fire({ icon: 'error', title: 'Erro', text: res.message || 'Falha ao salvar.' });
            }
        } catch (e) { 
            Swal.fire({ icon: 'error', text: 'Falha na conexão ao salvar.' }); 
        } finally { 
            btn.disabled = false; btn.innerHTML = originalText; 
        }
    };

    // ─── OTP FLOW ───
    var otpFlowState = 'idle';
    window.handleOtpSecurityFlow = async function() {
        if (otpFlowState === 'idle') await sendDashOtp();
        else if (otpFlowState === 'cooldown') {
            var code = document.getElementById('otpDashCode').value.replace(/\s/g, '');
            if (code.length === 6) await verifyDashOtp(code);
            else Swal.fire({ icon: 'warning', text: 'Informe o código de 6 dígitos.' });
        }
    };

    async function sendDashOtp() {
        var btn = document.getElementById('btnDashSendOtp');
        btn.disabled = true;
        try {
            var response = await fetch('{{ route("dashboard.profile.send-otp") }}', {
                method: 'POST',
                headers: { 'X-CSRF-TOKEN': '{{ csrf_token() }}', 'Accept': 'application/json' }
            });
            var data = await response.json();
            if (data.success) {
                Swal.fire({ icon: 'success', title: 'Código Enviado!', timer: 3000, toast: true, position: 'top-end' });
                otpFlowState = 'cooldown';
                btn.innerHTML = 'Validar Código';
                btn.disabled = false;
            } else {
                Swal.fire({ icon: 'error', text: data.message });
                btn.disabled = false;
            }
        } catch (e) { btn.disabled = false; }
    }

    async function verifyDashOtp(code) {
        var btn = document.getElementById('btnDashSendOtp');
        btn.disabled = true;
        try {
            var response = await fetch('{{ route("dashboard.profile.verify-otp") }}', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': '{{ csrf_token() }}', 'Accept': 'application/json' },
                body: JSON.stringify({ otp_code: code })
            });
            var data = await response.json();
            if (data.success) {
                otpFlowState = 'verified';
                btn.innerHTML = 'Liberado';
                btn.classList.replace('btn-primary', 'btn-success');
                document.getElementById('passwordFieldsWrapper').style.display = 'block';
                setTimeout(() => document.getElementById('passwordFieldsWrapper').style.opacity = '1', 50);
            } else {
                Swal.fire({ icon: 'error', text: data.message });
                btn.disabled = false;
            }
        } catch (e) { btn.disabled = false; }
    }

    // UTILITIES
    window.capitalizeProperName = function(name) {
        if (!name) return "";
        var words = name.toLowerCase().split(/\s+/);
        var shortWords = ["de", "da", "do", "das", "dos", "e"];
        return words.map((word, index) => {
            if (word.length === 0) return "";
            if (index > 0 && shortWords.includes(word)) return word;
            return word.charAt(0).toUpperCase() + word.slice(1);
        }).join(" ");
    };

    window.toggleDashPw = function(id, icon) {
        var input = document.getElementById(id);
        if (input.type === 'password') {
            input.type = 'text'; icon.classList.replace('fa-eye', 'fa-eye-slash');
        } else {
            input.type = 'password'; icon.classList.replace('fa-eye-slash', 'fa-eye');
        }
    };
    
    window.lookupAddress = async function(cep) {
        var cleanCep = cep.replace(/\D/g, '');
        if (cleanCep.length !== 8) return;
        try {
            var response = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
            var data = await response.json();
            if (!data.erro) {
                var form = document.getElementById('dashboardProfileForm');
                var fieldMap = { 'logradouro': data.logradouro, 'bairro': data.bairro, 'cidade': data.localidade, 'estado': data.uf };
                Object.keys(fieldMap).forEach(name => {
                    var el = form.querySelector(`[name="${name}"]`);
                    if (el) el.value = fieldMap[name];
                });
            }
        } catch (e) {}
    };

</script>
