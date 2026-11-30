{{-- Este arquivo foi externalizado para public/css/liberacao/extras.css e public/js/liberacao/extras.js --}}
{{-- Para evitar truncamento de Blade (Unexpected end of input) --}}

<script>
(function() {
    /**
     * Shared Phone Selector Logic (Guaranteed Override)
     * This script fixes the persistent orange spinner issue.
     */
    function createRobustPhoneInit(fnName) {
        window[fnName] = function(id) {
            const btn = document.getElementById('countrySelector-' + id);
            const flag = document.getElementById('countryFlag-' + id);
            const code = document.getElementById('countryCode-' + id);
            const dd = document.getElementById('countryDropdown-' + id);
            const srch = document.getElementById('countrySearch-' + id);
            const list = document.getElementById('countryList-' + id);
            const input = document.getElementById(id);

            if (!input || !btn || !flag || !code || !dd || !srch || !list) return;

            // 1. Immediate Cleanup of any existing button spinners
            const removeLoader = () => {
                const loaders = btn.querySelectorAll('.fa-spinner, .fa-circle-notch, .fa-sync, .fa-spin, .ddi-init-loader');
                loaders.forEach(l => l.remove());
            };
            removeLoader();

            // 2. Override the select function
            function select(val) {
                const data = window.countriesData || [];
                let c = null;
                // Busca por índice (vinda do loop populate) ou por código ISO2 (vinda da inicialização)
                if (typeof val === 'number' || (!isNaN(val) && val.toString().length < 4)) {
                    c = data[val];
                } else {
                    c = data.find(x => x.iso2.toLowerCase() === val.toLowerCase());
                }
                if (!c) return;
                
                removeLoader(); 
                flag.src = c.flagSvg;
                flag.style.display = 'inline-block';
                code.textContent = `+${c.dialCode}`;
                dd.style.display = 'none';
                
                input.setAttribute('data-selected-country', c.iso2.toLowerCase());
                if (window.Inputmask) {
                    let maskStr = c.mask || '99 99999-9999';
                    // Converte '0' para '9' pois o Inputmask usa 9 como placeholder para dígitos
                    maskStr = maskStr.replace(/0/g, '9');
                    window.Inputmask({ mask: maskStr, showMaskOnHover: false }).mask(input);
                }
                input.dispatchEvent(new CustomEvent('change'));
                input.dispatchEvent(new CustomEvent('countryChange', { detail: { country: c } }));
            }

            // 3. Populate with per-item loaders
            function populate(filter = '') {
                list.innerHTML = '';
                const data = window.countriesData || {};
                Object.keys(data).forEach(iso => {
                    const c = data[iso];
                    if (filter && !c.name.toLowerCase().includes(filter.toLowerCase()) && !c.dialCode.includes(filter)) return;

                    const row = document.createElement('div');
                    row.className = 'lf-country-item';
                    row.style = 'display:flex;align-items:center;padding:8px 12px;cursor:pointer;gap:12px;border-bottom:1px solid rgba(0,0,0,0.05);transition:background 0.2s;';
                    row.onclick = () => select(iso);

                    row.innerHTML = `
                        <span class="flag-loader-wrapper" style="position:relative;display:inline-block;width:24px;height:24px;">
                            <img src="${c.flagSvg}" width="24" style="border-radius:3px;opacity:0;transition:opacity 0.3s;" 
                                 onload="this.style.opacity=1; if(this.nextElementSibling) this.nextElementSibling.style.display='none';" 
                                 onerror="this.style.opacity=1; if(this.nextElementSibling) this.nextElementSibling.style.display='none';">
                            <i class="fas fa-circle-notch fa-spin" style="position:absolute;top:4px;left:4px;font-size:14px;color:#BA560D;"></i>
                        </span>
                        <span class="country-name" style="flex:1;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:13.5px;color:#1f2937;" title="${c.name}">${c.name}</span>
                        <span class="country-code" style="color:#666;font-weight:600;font-size:12.5px;flex-shrink:0;">+${c.dialCode}</span>
                    `;
                    list.appendChild(row);
                });
            }

            // Init events
            btn.onclick = (e) => { e.stopPropagation(); dd.style.display = (dd.style.display === 'none') ? 'block' : 'none'; if(dd.style.display === 'block') srch.focus(); };
            srch.oninput = (e) => populate(e.target.value);
            document.addEventListener('click', (e) => { if (!btn.contains(e.target) && !dd.contains(e.target)) dd.style.display = 'none'; });

            // Initial load
            const initDefault = () => {
                populate();
                // Força a aplicação da máscara do Brasil por padrão se o campo estiver vazio
                if (!input.value || input.value === '') {
                    select('br');
                }
            };

            if (window.countriesData) initDefault();
            else {
                const s = document.createElement('script');
                s.src = '/js/countries-data.js';
                s.onload = () => initDefault();
                document.head.appendChild(s);
            }
        };
    }

    // Override both possible function names
    createRobustPhoneInit('initLfPhone');
    createRobustPhoneInit('initPhone');

    // 4. Global Cleanup Guard (Runs every 500ms for 5 seconds to kill persistent loaders)
    let cleanupTries = 0;
    const cleanupInterval = setInterval(() => {
        document.querySelectorAll('.fa-spinner, .fa-circle-notch, .fa-sync, .fa-spin').forEach(el => {
            if (el.closest('.lf-country-selector-btn') || el.closest('.country-selector')) {
                el.remove();
            }
        });
        cleanupTries++;
        if (cleanupTries > 10) clearInterval(cleanupInterval);
    }, 500);

})();
</script>
