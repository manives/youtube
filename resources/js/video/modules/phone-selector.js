/**
 * PHONE SELECTOR MODULE
 * Handles international phone selection, country flags, and input masking.
 */

export function initPhone(id, options = {}) {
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

    // Loader removido do campo principal conforme solicitação (ficará apenas nos itens da lista)

    let countriesArray = [];
    let countriesData = {};

    // Load necessary data
    loadPhoneSystem(id);

    function loadPhoneSystem(phoneId) {
        // Load countriesData
        if (!window.countriesData) {
            if (!document.querySelector('script[src="/js/countries-data.js"]')) {
                const script = document.createElement('script');
                script.src = '/js/countries-data.js';
                script.onload = () => onDataLoaded();
                script.onerror = () => {
                    window.countriesData = [];
                    onDataLoaded();
                };
                document.head.appendChild(script);
            }
        } else {
            onDataLoaded();
        }

        // Load phoneMasks
        if (!window.phoneMasksLoaded) {
            fetch('/js/phone-masks.json')
                .then(r => r.ok ? r.json() : Promise.reject())
                .then(data => {
                    window.phoneMasks = data;
                    window.phoneMasksLoaded = true;
                    onDataLoaded();
                })
                .catch(err => {
                    console.warn("Using default phone masks due to load error:", err);
                    window.phoneMasks = window.phoneMasks || {};
                    window.phoneMasksLoaded = true;
                    onDataLoaded();
                });
        } else {
            onDataLoaded();
        }
    }

    function onDataLoaded() {
        if (window.countriesData && window.phoneMasksLoaded) {
            const rawData = window.countriesData || [];
            countriesArray = Array.isArray(rawData) ? rawData : Object.values(rawData);
            countriesData = {};
            countriesArray.forEach(c => {
                if (c && c.iso2) countriesData[c.iso2] = c;
            });

            setupEvents();
            
            // Try current value or fallback to Brazil
            const val = input.value || '';
            if (val.startsWith('+')) {
                const dial = val.substring(1, 4);
                const found = countriesArray.find(c => dial.startsWith(c.dialCode));
                select(found ? found.iso2 : 'br');
            } else {
                select('br');
            }
        }
    }

    function toInputmaskFormat(maskStr) {
        return (maskStr || '').replace(/0/g, '9');
    }

    function applyMask(inputEl, iso) {
        const key = (iso || '').toLowerCase();
        const masks = window.phoneMasks || {};
        const raw = masks[key] || masks['default'] || '';
        inputEl.setAttribute('placeholder', raw);
        const imMask = toInputmaskFormat(raw);
        if (!imMask) return;

        if (window.Inputmask) {
            try {
                window.Inputmask.remove(inputEl);
                new window.Inputmask(imMask, {
                    showMaskOnHover: false,
                    showMaskOnFocus: true,
                    clearIncomplete: false,
                    clearMaskOnLostFocus: false,
                    insertMode: true,
                    autoUnmask: false,
                    jitMasking: true,
                    greedy: false,
                    rightAlign: false
                }).mask(inputEl);
            } catch (e) {
                console.error("Inputmask error:", e);
            }
        }
    }

    function populate(listEl, filter) {
        listEl.innerHTML = '';
        let filtered = countriesArray.filter(c =>
            !filter ||
            c.name.toLowerCase().includes(filter.toLowerCase()) ||
            c.dialCode.includes(filter) ||
            c.iso2.toLowerCase().includes(filter.toLowerCase())
        );
        filtered.forEach(c => {
            const row = document.createElement('div');
            row.style.cssText = 'padding:12px 16px; cursor:pointer; display:flex; align-items:center; gap:12px; border-bottom:1px solid rgba(0,0,0,0.1); transition:background 0.2s; color:inherit;';
            row.onmouseover = () => row.style.background = 'rgba(0,0,0,0.05)';
            row.onmouseout = () => row.style.background = '';
            row.dataset.iso2 = c.iso2;
            row.innerHTML = `
                <span class="flag-loader-wrapper" style="position:relative; display:inline-block; width:24px; height:20px; flex-shrink:0;">
                    <img src="${c.flagSvg}" alt="${c.iso2}" width="24" style="border-radius:3px; height:auto; opacity:0; transition:opacity 0.3s; display:block;" 
                         onload="this.style.opacity=1; if(this.nextElementSibling) this.nextElementSibling.style.display='none';" 
                         onerror="this.style.opacity=1; if(this.nextElementSibling) this.nextElementSibling.style.display='none';">
                    <i class="fas fa-circle-notch fa-spin flag-list-loader" style="position:absolute; top:2px; left:4px; font-size:14px; color:#BA560D;"></i>
                </span>
                <span style="flex:1; font-weight:500;">${c.name}</span>
                <span style="color:var(--muted); font-weight:600;">+${c.dialCode}</span>
            `;
            listEl.appendChild(row);
        });
    }

    function select(iso) {
        flag.style.display = 'inline-block';

        const c = countriesData[iso];
        if (!c) return;
        
        const isoLower = iso.toLowerCase();
        const loader = btn.querySelector('.fa-spinner, .fa-circle-notch, .fa-sync, .fa-spin');
        if (loader) loader.remove();
        input.setAttribute('data-selected-country', isoLower);
        
        flag.src = c.flagSvg;
        flag.alt = iso;
        code.textContent = `+${c.dialCode}`;
        dd.style.display = 'none';

        applyMask(input, iso);

        // Trigger custom event for external listeners (like preview refresh)
        input.dispatchEvent(new CustomEvent('countryChange', { detail: { country: c } }));
    }

    function setupEvents() {
        btn.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            populate(list, srch.value);
            const isOpen = dd.style.display === 'block';
            dd.style.display = isOpen ? 'none' : 'block';
            if (dd.style.display === 'block') srch.focus();
        };

        document.addEventListener('click', (e) => {
            if (dd.style.display === 'block' && !dd.contains(e.target) && !btn.contains(e.target))
                dd.style.display = 'none';
        });

        list.onclick = (e) => {
            const el = e.target.closest('[data-iso2]');
            if (!el) return;
            select(el.dataset.iso2);
        };

        srch.oninput = () => populate(list, srch.value);
    }
}
