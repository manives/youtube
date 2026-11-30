<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Teste intl-tel-input - Debug</title>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/intl-tel-input@25.12.2/build/css/intlTelInput.css">
    <script src="https://cdnjs.cloudflare.com/ajax/libs/jquery/3.6.0/jquery.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/jquery.inputmask/5.0.8/jquery.inputmask.min.js"></script>
    <script src="/js/countries-data.js"></script>
    <style>
        body { font-family: system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif; margin: 24px; }
        .container { max-width: 620px; margin: 0 auto; }
        label { display: block; font-weight: 600; margin-bottom: 6px; }
        input[type="tel"] { width: 100%; padding: 10px 12px; font-size: 16px; border: 1px solid #ccc; border-radius: 4px; }
        button { margin-top: 12px; padding: 10px 16px; font-size: 15px; cursor: pointer; }
        .info { margin-top: 16px; padding: 12px; background: #f7f7f8; border: 1px solid #e5e7eb; border-radius: 6px; display: none; }
        .valid { color: #15803d; font-weight: 600; }
        .invalid { color: #b91c1c; font-weight: 600; }
        .debug { margin-top: 20px; padding: 12px; background: #fef3c7; border: 1px solid #fbbf24; border-radius: 6px; font-size: 13px; max-height: 400px; overflow-y: auto; }
        .debug strong { display: block; margin-top: 8px; }
        #countryDropdown { scrollbar-width: thin; }
        #countryDropdown::-webkit-scrollbar { width: 6px; }
        #countryDropdown::-webkit-scrollbar-track { background: #f1f1f1; }
        #countryDropdown::-webkit-scrollbar-thumb { background: #888; border-radius: 3px; }
        #countryDropdown::-webkit-scrollbar-thumb:hover { background: #555; }

        /* Grupo unificado (parece um único componente) */
        .phone-group { display: flex; align-items: stretch; gap: 0; position: relative; }
        .phone-select { height: 42px; padding: 0 12px; border: 1px solid #ccc; border-right: none; border-radius: 6px 0 0 6px; background: white; cursor: pointer; display: flex; align-items: center; gap: 8px; }
        .phone-input { flex: 1; height: 42px; border: 1px solid #ccc; border-left: none; border-radius: 0 6px 6px 0; }
        .phone-group:focus-within .phone-select, .phone-group:focus-within .phone-input { border-color: #2563eb; box-shadow: 0 0 0 2px rgba(37,99,235,0.15); outline: none; }
        .phone-select:hover { background: #fafafa; }
        /* Dropdown alinhado ao seletor */
        .phone-group .dropdown-wrap { position: absolute; top: 100%; left: 0; width: 320px; max-width: 100%; z-index: 1000; }
    </style>
</head>
<body>
<div class="container">
    <h1>Teste intl-tel-input - Debug</h1>
    <p>Exemplo mínimo usando CDN. Digite um número e envie para ver o E.164.</p>

    <form id="formTeste">
        <label for="telefone">Telefone</label>
        <div class="phone-group">
            <div style="position: relative; flex-shrink: 0;">
                <button type="button" id="countrySelector" class="phone-select">
                    <img id="countryFlag" src="/images/flags/br.svg" alt="br" width="30" style="display:block; border-radius: 3px; height: auto;">
                    <span id="countryCode">+55</span>
                    <span style="margin-left: 4px;">▼</span>
                </button>
                <div id="countryDropdown" class="dropdown-wrap" style="max-height: 300px; overflow-y: auto; background: white; border: 1px solid #ccc; border-radius: 6px; box-shadow: 0 4px 10px rgba(0,0,0,0.12); display: none; margin-top: 4px;">
                    <input type="text" id="countrySearch" placeholder="Buscar país..." style="width: 100%; padding: 8px; border: none; border-bottom: 1px solid #ccc; outline: none;">
                    <div id="countryList" style="max-height: 250px; overflow-y: auto;"></div>
                </div>
            </div>
            <input id="telefone" type="tel" inputmode="numeric" pattern="[0-9\\s()+-]*" autocomplete="tel" class="phone-input" placeholder="(00) 00000-0000" />
        </div>
        <button id="btnEnviar" type="submit" style="margin-top: 12px;">Enviar</button>
    </form>

    <div id="info" class="info"></div>
    <div id="debug" class="debug"></div>
</div>

<script>
  const debugDiv = document.getElementById('debug');
  let phoneMasks = {};
  let currentMask = null;
  let selectedCountry = 'br';
  // Normalizar: se for array, indexar por iso2
  let countriesArray = Array.isArray(window.countriesData) ? window.countriesData : Object.values(window.countriesData || {});
  let countriesData = {};
  let countryIndexByIso2 = {};
  countriesArray.forEach((c, i) => {
    countriesData[c.iso2] = c;
    countryIndexByIso2[c.iso2] = i + 1; // índice 1-based conforme posição no arquivo
  });
  
  function logDebug(msg) {
    const time = new Date().toLocaleTimeString();
    debugDiv.innerHTML += `<strong>${time}:</strong> ${msg}<br>`;
    console.log('[DEBUG]', msg);
  }

  // Carregar máscaras do JSON
  fetch('/js/phone-masks.json')
    .then(response => response.json())
    .then(data => {
      phoneMasks = data;
      logDebug('✅ Máscaras de telefone carregadas');
      logDebug(`✅ Dados de ${Object.keys(countriesData).length} países carregados`);
      
      // Inicializar após carregar máscaras
      initPhoneInput();
    })
    .catch(error => {
      logDebug('❌ Erro ao carregar máscaras: ' + error.message);
      initPhoneInput();
    });

  function initPhoneInput() {
    // Prosseguir mesmo sem intl-tel-input (não é necessário para o dropdown custom)
    if (typeof window.intlTelInput === 'undefined') {
      logDebug('⚠️ intlTelInput não carregado — seguindo apenas com dropdown custom e Inputmask');
    } else {
      logDebug('✅ intlTelInput está disponível (opcional neste teste)');
    }
    
    const input = document.querySelector('#telefone');
    const countrySelector = document.getElementById('countrySelector');
    const countryDropdown = document.getElementById('countryDropdown');
    const countrySearch = document.getElementById('countrySearch');
    const countryList = document.getElementById('countryList');
    const countryCode = document.getElementById('countryCode');
  
    // Verificar se jQuery e Inputmask estão disponíveis
    if (typeof jQuery !== 'undefined' && jQuery.fn.inputmask) {
      logDebug('✅ jQuery e Inputmask disponíveis');
    } else {
      logDebug('❌ jQuery ou Inputmask não disponível');
      return;
    }
    
    // Sem sprite: usamos imagens locais (flagSvg)

    // Converter máscara do nosso JSON para o formato do Inputmask
    function toInputmaskFormat(maskStr) {
      if (!maskStr || typeof maskStr !== 'string') return '';
      // Tornar os dígitos opcionais por padrão para não travar digitação
      // 0 -> 9 (opcional). Mantém literais (espaço, -, (), etc.)
      return maskStr.replace(/0/g, '9');
    }

    function applyInputMaskFromIso(iso2) {
      const rawMask = phoneMasks[iso2.toLowerCase()] || phoneMasks['default'];
      const imMask = toInputmaskFormat(rawMask);
      // Atualiza placeholder sempre
      input.setAttribute('placeholder', rawMask || '');
      // Se inputmask estiver disponível, aplica
      if (typeof jQuery !== 'undefined' && jQuery.fn.inputmask && imMask) {
        try {
          // Remove máscara anterior, se houver
          try { jQuery(input).inputmask('remove'); } catch (_) {}
          jQuery(input).val('');
          jQuery(input).inputmask(imMask, {
            showMaskOnHover: false,
            showMaskOnFocus: true,
            clearIncomplete: false,
            clearMaskOnLostFocus: false,
            insertMode: true,
            autoUnmask: false,
            jitMasking: true,
            greedy: false,
            rightAlign: false
          });
        } catch (e) {
          console.warn('Falha ao aplicar Inputmask:', e);
        }
      }
    }
    
    // Abrir/fechar dropdown do seletor de país
    countrySelector.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const isOpen = countryDropdown.style.display === 'block';
      if (isOpen) {
        countryDropdown.style.display = 'none';
        return;
      }
      // Garante lista atualizada antes de abrir
      populateCountryList(countrySearch.value || '');
      countryDropdown.style.display = 'block';
      setTimeout(() => countrySearch.focus(), 0);
    });

    // Fechar ao clicar fora
    document.addEventListener('click', (e) => {
      if (!countryDropdown.contains(e.target) && !countrySelector.contains(e.target)) {
        countryDropdown.style.display = 'none';
      }
    });

    // Populate country list
    function populateCountryList(filter = '') {
      countryList.innerHTML = '';
      const filterLower = filter.toLowerCase();
      // Render a partir do array original para garantir o total (e respeitar índices globais)
      countriesArray
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
        .forEach((country, i) => {
          const iso2 = country.iso2;
          if (!filter || country.name.toLowerCase().includes(filterLower) || iso2.includes(filterLower)) {
            const item = document.createElement('div');
            item.style.cssText = 'padding: 8px 12px; cursor: pointer; display: flex; align-items: center; gap: 8px;';
            item.style.borderBottom = '1px solid #eee';
            item.innerHTML = `
              <img src="${country.flagSvg}" alt="${iso2}" width="30" style="display:block; border-radius: 3px; height: auto;">
              <span style=\"flex: 1;\">${country.name}</span>
              <span style=\"color: #666;\">+${country.dialCode}</span>
            `;
            item.dataset.iso2 = iso2;
            item.addEventListener('mouseenter', () => { item.style.backgroundColor = '#f5f5f5'; });
            item.addEventListener('mouseleave', () => { item.style.backgroundColor = 'white'; });
            countryList.appendChild(item);
          }
        });
    }
    // Delegação: captura cliques nos itens renderizados
    countryList.addEventListener('click', function(e) {
      const el = e.target.closest('[data-iso2]');
      if (!el) return;
      const iso = el.dataset.iso2;
      selectCountry(iso);
      countryDropdown.style.display = 'none';
    });

    // Busca dinâmica: digitar já filtra, mantém dropdown aberto
    countrySearch.addEventListener('input', function(e) {
      e.stopPropagation();
      populateCountryList(this.value);
      if (countryDropdown.style.display !== 'block') {
        countryDropdown.style.display = 'block';
      }
    });
    // Evitar submit ao pressionar Enter no campo de busca
    countrySearch.addEventListener('keydown', function(e) {
      e.stopPropagation();
      if (e.key === 'Enter') {
        e.preventDefault();
      }
    });
    // Ao focar o campo, garanta a abertura e a lista atualizada
    countrySearch.addEventListener('focus', function() {
      populateCountryList(this.value);
      countryDropdown.style.display = 'block';
    });
    
    // Selecionar país
    function selectCountry(iso2) {
      selectedCountry = iso2;
      const country = countriesData[iso2];
      
      // Atualizar botão seletor
      const flagImg = countrySelector.querySelector('#countryFlag');
      if (flagImg) {
        flagImg.src = country.flagSvg;
        flagImg.alt = iso2;
      }
      countryCode.textContent = `+${country.dialCode}`;
      
      // Fechar dropdown
      countryDropdown.style.display = 'none';
      
      // Atualizar placeholder + aplicar Inputmask convertido
      applyInputMaskFromIso(iso2);
      
      logDebug(`País selecionado: ${country.name} (${iso2})`);
    }
    
    // Inicializar
    populateCountryList();
    selectCountry('br'); // Brasil como padrão
      
      // Não bloquear eventos - deixar Inputmask fazer isso
      // input.addEventListener('beforeinput', e => {
      //   if (e.inputType === 'insertText' && e.data && !/[0-9()\s\-]/.test(e.data)) {
      //     e.preventDefault();
      //     logDebug(`Bloqueado caractere inválido: "${e.data}"`);
      //   }
      // });
      
    // Monitorar mudanças no input
    input.addEventListener('input', function() {
      const valor = this.value;
      const apenasDigitos = valor.replace(/\D/g, '');
      const country = countriesData[selectedCountry];
      const numeroE164 = country ? `+${country.dialCode}${apenasDigitos}` : '';
      
      logDebug(`Input: "${valor}" | Dígitos: ${apenasDigitos} | E.164: ${numeroE164 || '(vazio)'}`);
    });

    document.getElementById('formTeste').addEventListener('submit', function(e) {
      e.preventDefault();
      const info = document.getElementById('info');
      try {
        const valor = input.value;
        const apenasDigitos = valor.replace(/\D/g, '');
        const country = countriesData[selectedCountry];
        const numeroE164 = country ? `+${country.dialCode}${apenasDigitos}` : '';
        
        info.style.display = '';
        info.innerHTML = `
          <div><strong>Formato E.164:</strong> ${numeroE164 || '(vazio)'}</div>
          <div><strong>Valor formatado:</strong> ${valor || '(vazio)'}</div>
          <div><strong>País:</strong> ${country ? country.name : 'N/A'} (${selectedCountry.toUpperCase()})</div>
          <div><strong>Código do país:</strong> +${country ? country.dialCode : 'N/A'}</div>
        `;
        
        logDebug(`Submit - E.164: ${numeroE164}, Formatado: ${valor}, País: ${selectedCountry}`);
      } catch (error) {
        logDebug(`Erro no submit: ${error.message}`);
        info.style.display = '';
        info.innerHTML = `<span class="invalid">Erro: ${error.message}</span>`;
      }
    });
  }
</script>
</body>
</html>


