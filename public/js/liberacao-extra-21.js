  (function(){
    const inputs = ['telefone','whatsapp','artista_telefone','responsavel_telefone'];
    
    // Alinhamento vertical do DDI
    inputs.forEach(id => {
      const btn = document.getElementById('countrySelector-'+id);
      const flag = document.getElementById('countryFlag-'+id);
      if (btn) {
        btn.style.display = 'flex';
        btn.style.alignItems = 'center';
        btn.style.justifyContent = 'center';
        if (!btn.style.gap) btn.style.gap = '8px';
      }
      if (flag) {
        flag.style.display = 'inline-block';
      }
    });

    // Tornar phoneMasks global para uso na validação
    window.phoneMasks = window.phoneMasks || {};
    let phoneMasks = window.phoneMasks;
    let countriesArray = Array.isArray(window.countriesData) ? window.countriesData : Object.values(window.countriesData||{});
    let countriesData = {};
    countriesArray.forEach(c=>countriesData[c.iso2]=c);

    function toInputmaskFormat(maskStr){ return (maskStr||'').replace(/0/g,'9'); }

    function applyMask(inputEl, iso){
      const key = (iso||'').toLowerCase();
      const raw = phoneMasks[key] || phoneMasks['default'] || '';
      inputEl.setAttribute('placeholder', raw);
      if (window.Inputmask && raw){
        try { window.Inputmask.remove(inputEl); } catch(_){ }
        const im = new window.Inputmask(toInputmaskFormat(raw), {
          showMaskOnHover:false, showMaskOnFocus:true, clearIncomplete:false,
          clearMaskOnLostFocus:false, insertMode:true, autoUnmask:false,
          jitMasking:true, greedy:false, rightAlign:false
        });
        im.mask(inputEl);
        return;
      }
      if (window.jQuery && jQuery.fn.inputmask && raw){
        try { jQuery(inputEl).inputmask('remove'); } catch(_){ }
        jQuery(inputEl).val('');
        jQuery(inputEl).inputmask(toInputmaskFormat(raw), {
          showMaskOnHover:false, showMaskOnFocus:true, clearIncomplete:false,
          clearMaskOnLostFocus:false, insertMode:true, autoUnmask:false,
          jitMasking:true, greedy:false, rightAlign:false
        });
      }
    }

    function populate(listEl, filter){
      listEl.innerHTML='';
      const q=(filter||'').toLowerCase();
      countriesArray.slice().sort((a,b)=>a.name.localeCompare(b.name,'pt-BR')).forEach(c=>{
        if(!q || c.name.toLowerCase().includes(q) || c.iso2.includes(q)){
          const row=document.createElement('div');
          row.dataset.iso2=c.iso2; row.style.cssText='padding:8px 12px;cursor:pointer;display:flex;gap:8px;align-items:center;border-bottom:1px solid #eee;';
          row.innerHTML = `<span class="flag-loader-wrapper" style="position:relative;display:inline-block;width:24px;height:24px;"><img src="${c.flagSvg}" class="country-flag-img" width="24" style="border-radius:3px;height:auto;opacity:0;transition:opacity 0.3s;" onload="this.style.opacity=1; this.nextElementSibling.style.display='none';" onerror="this.style.opacity=1; this.nextElementSibling.style.display='none';"><i class="fas fa-circle-notch fa-spin flag-list-loader" style="position:absolute;top:0;left:0;font-size:14px;color:#BA560D;"></i></span> <span style=\"flex:1;\">${c.name}</span> <span style=\"color:#666;\">+${c.dialCode}</span>`;
          row.addEventListener('mouseenter',()=>row.style.background='#f5f5f5');
          row.addEventListener('mouseleave',()=>row.style.background='white');
          listEl.appendChild(row);
        }
      });
    }

    function initPhone(id){
      const wrap = document.getElementById('phone-wrap-'+id);
      if(!wrap) return;
      const btn = document.getElementById('countrySelector-'+id);
      const flag = document.getElementById('countryFlag-'+id);
      const code = document.getElementById('countryCode-'+id);
      const dd  = document.getElementById('countryDropdown-'+id);
      const srch= document.getElementById('countrySearch-'+id);
      const list= document.getElementById('countryList-'+id);
      const input= document.getElementById(id);
      let current='br';
      function select(iso){
        const c=countriesData[iso]; if(!c) return;
        current=iso;
        const isoLower = iso.toLowerCase();
        const loader = btn.querySelector('.fa-spinner, .fa-circle-notch, .fa-sync, .fa-spin');
        if (loader) loader.remove();
        // Armazenar o país selecionado no input para uso na validação
        input.setAttribute('data-selected-country', isoLower);
        
        flag.src=c.flagSvg; flag.alt=iso; code.textContent = `+${c.dialCode}`;
        dd.style.display='none';
        // limpar campo ao trocar DDI, reaplicar máscara e focar
        try { if (window.Inputmask) { window.Inputmask.remove(input); } } catch(_){ }
        input.value = '';
        applyMask(input, iso);
        setTimeout(()=>{ try{ input.focus(); input.selectionStart = input.selectionEnd = input.value.length; }catch(_){ } }, 0);
      }
      btn && btn.addEventListener('click', (e)=>{ e.preventDefault(); e.stopPropagation(); populate(list, srch.value); dd.style.display = dd.style.display==='block'?'none':'block'; srch.focus(); });
      document.addEventListener('click', (e)=>{ if(dd.style.display==='block' && !dd.contains(e.target) && !btn.contains(e.target)) dd.style.display='none'; });
      list && list.addEventListener('click', (e)=>{ const el=e.target.closest('[data-iso2]'); if(!el) return; select(el.dataset.iso2); });
      srch && srch.addEventListener('input', ()=>populate(list, srch.value));
      select('br');
    }

    // Usar window.phoneMasks se já estiver carregado, senão carregar
    if (window.phoneMasksLoaded && window.phoneMasks && Object.keys(window.phoneMasks).length > 0) {
      phoneMasks = window.phoneMasks;
      inputs.forEach(initPhone);
      console.log('[Phone Component] Usando phoneMasks já carregado globalmente');
    } else {
      fetch(phoneMasksUrl || '/js/phone-masks.json').then(r=>r.json()).then(m=>{ 
        phoneMasks=m||{}; 
        window.phoneMasks = phoneMasks; // Garantir que está disponível globalmente
        window.phoneMasksLoaded = true;
        inputs.forEach(initPhone);
        console.log('[Phone Component] phoneMasks carregado localmente');
      });
    }
  })();