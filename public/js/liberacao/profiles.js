/**
 * profiles.js - Gerenciamento de Perfis Salvos (Artista e Responsável)
 * Permite a busca via Select2 e o preenchimento automático dos dados do banco.
 */

$(document).ready(function() {
    initSelect2Profiles();
});

function initSelect2Profiles() {
    $('.select2-buscavel').each(function() {
        const $el = $(this);
        const ajaxUrl = $el.data('ajax-url');
        const placeholder = $el.data('placeholder') || 'Buscar...';

        if (typeof $.fn.select2 === 'undefined') {
            console.error('Select2 não carregado.');
            return;
        }

        $el.select2({
            theme: 'bootstrap-5',
            placeholder: placeholder,
            allowClear: true,
            minimumInputLength: 2,
            width: '100%',
            ajax: {
                url: ajaxUrl,
                dataType: 'json',
                delay: 250,
                data: function(params) {
                    return { q: params.term };
                },
                processResults: function(data) {
                    return { results: data.results };
                },
                cache: true
            },
            templateResult: formatProfileResult,
            templateSelection: formatProfileSelection,
            escapeMarkup: function(m) { return m; }
        }).on('select2:select', function(e) {
            const data = e.params.data;
            let payload = data && data.payload;
            if (typeof payload === 'string') {
                try {
                    payload = JSON.parse(payload);
                } catch (_) {
                    payload = null;
                }
            }

            if (data && payload && typeof payload === 'object') {
                const tipo = ($el.attr('id') || '').includes('artista') ? 'artista' : 'responsavel';
                
                // Armazenar o ID globalmente para uso no salvamento (pix.js)
                const resolvedPerfilId = data.perfil_id !== undefined
                    ? data.perfil_id
                    : (/^\d+$/.test(String(data.id ?? '')) ? Number(data.id) : null);
                if (tipo === 'artista') window.lastSelectedArtistaId = resolvedPerfilId;
                if (tipo === 'responsavel') window.lastSelectedResponsavelId = resolvedPerfilId;
                
                preencherCamposDaFase(tipo, payload, data);
            }
        }).on('select2:clear', function() {
            const tipo = ($el.attr('id') || '').includes('artista') ? 'artista' : 'responsavel';
            if (tipo === 'artista') window.lastSelectedArtistaId = null;
            if (tipo === 'responsavel') window.lastSelectedResponsavelId = null;
        });
    });
}

function escapeProfileHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Formata o resultado na lista do Select2 com iniciais/avatar
 */
function formatProfileResult(item) {
    if (item.loading) return item.text;

    const nome = String(item.text || 'Sem Nome').trim();
    const iniciais = nome
        .split(/\s+/)
        .filter(Boolean)
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .substring(0, 2) || '?';
    
    // Cores aleatórias baseadas no nome
    const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f59e0b', '#10b981', '#06b6d4'];
    const colorIndex = nome.length % colors.length;
    const bgColor = colors[colorIndex];

    return `
        <div class="d-flex align-items-center py-2">
            <div class="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold me-3 shadow-sm" 
                 style="width: 40px; height: 40px; background-color: ${bgColor}; font-size: 14px;">
                ${escapeProfileHtml(iniciais)}
            </div>
            <div>
                <div class="fw-bold text-dark">${escapeProfileHtml(nome)}</div>
                <div class="small text-muted"><i class="fas fa-history me-1"></i> Perfil Registrado</div>
            </div>
        </div>
    `;
}

function formatProfileSelection(item) {
    return escapeProfileHtml(item.text || item.placeholder || '');
}

function firstNonEmptyProfileValue(...values) {
    for (const v of values) {
        if (v !== null && v !== undefined && String(v).trim() !== '') {
            return String(v).trim();
        }
    }
    return '';
}

function formatProfileCpf(raw) {
    if (!raw) return '';
    const digits = String(raw).replace(/\D/g, '');
    if (digits.length === 11) {
        return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
    }
    return String(raw).trim();
}

function formatProfileCep(raw) {
    if (!raw) return '';
    const digits = String(raw).replace(/\D/g, '');
    if (digits.length === 8) {
        return digits.replace(/(\d{5})(\d{3})/, '$1-$2');
    }
    return String(raw).trim();
}

function formatProfileDate(raw) {
    if (!raw) return '';
    const str = String(raw).trim();
    const isoMatch = str.match(/^(\d{4}-\d{2}-\d{2})/);
    if (isoMatch) return isoMatch[1];
    const brMatch = str.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (brMatch) return `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`;
    return '';
}

function formatProfileUf(raw) {
    if (!raw) return '';
    return String(raw).trim().toUpperCase();
}

function detectProfilePhoneCountryAndLocalDigits(rawPhone) {
    const countries = Array.isArray(window.countriesData)
        ? window.countriesData
        : (window.countriesData ? Object.values(window.countriesData) : []);

    const brCountry = countries.find(c => c.iso2 === 'br') || {
        iso2: 'br',
        dialCode: '55',
        flagSvg: '/images/flags/br.svg',
        mask: '(00) 00000-0000'
    };

    if (!rawPhone || !String(rawPhone).trim()) {
        return { country: brCountry, localDigits: '' };
    }

    const trimmed = String(rawPhone).trim();
    const sorted = [...countries].sort((a, b) => String(b.dialCode).length - String(a.dialCode).length);

    let country = brCountry;
    let localDigits = '';

    if (trimmed.startsWith('+')) {
        const withoutPlus = trimmed.slice(1).replace(/\D/g, '');
        const found = sorted.find(c => withoutPlus.startsWith(String(c.dialCode)));
        if (found) {
            country = found;
            localDigits = withoutPlus.slice(String(found.dialCode).length);
        } else {
            localDigits = withoutPlus;
        }
    } else {
        const digits = trimmed.replace(/\D/g, '');
        if (digits.startsWith('55') && digits.length >= 12) {
            country = brCountry;
            localDigits = digits.slice(2);
        } else if (digits.length === 10 || digits.length === 11) {
            country = brCountry;
            localDigits = digits;
        } else {
            const found = sorted.find(c => {
                if (c.iso2 === 'br') return digits.startsWith('55') && digits.length >= 12;
                return digits.startsWith(String(c.dialCode)) && digits.length > (String(c.dialCode).length + 6);
            });
            if (found) {
                country = found;
                localDigits = digits.slice(String(found.dialCode).length);
            } else {
                localDigits = digits;
            }
        }
    }

    if (country.iso2 === 'br' && localDigits.length > 11) {
        localDigits = localDigits.slice(0, 11);
    }

    return { country, localDigits };
}

function preencherCampoTelefonePerfil(fieldId, rawPhone) {
    const $input = $(`#${fieldId}`);
    if (!$input.length) return;

    const inputEl = $input[0];
    const { country, localDigits } = detectProfilePhoneCountryAndLocalDigits(rawPhone);

    const flagEl = document.getElementById(`countryFlag-${fieldId}`);
    const codeEl = document.getElementById(`countryCode-${fieldId}`);

    if (flagEl && country.flagSvg) {
        const currentSrc = flagEl.getAttribute('src') || '';
        if (!currentSrc.endsWith(`/${country.iso2}.svg`)) {
            const baseUrl = (window.LF_CONFIG && window.LF_CONFIG.app_url) ? window.LF_CONFIG.app_url.replace(/\/$/, '') : '';
            flagEl.src = country.flagSvg.startsWith('/') && baseUrl ? `${baseUrl}${country.flagSvg}` : country.flagSvg;
        }
        flagEl.alt = country.iso2;
    }
    if (codeEl && country.dialCode) {
        codeEl.textContent = `+${country.dialCode}`;
    }
    inputEl.setAttribute('data-selected-country', (country.iso2 || 'br').toLowerCase());

    if (window.Inputmask) {
        try {
            if (inputEl.inputmask) inputEl.inputmask.remove();
        } catch (_) {}

        const maskOption = country.iso2 === 'br'
            ? ['(99) 9999-9999', '(99) 99999-9999']
            : (country.mask || '99 99999-9999').replace(/0/g, '9');

        window.Inputmask({ mask: maskOption, showMaskOnHover: false }).mask(inputEl);
    }

    if (!localDigits) {
        $input.val('');
        $input.removeClass('is-valid is-invalid');
        const $phoneGroup = $input.closest('.phone-group');
        $phoneGroup.removeClass('is-valid is-invalid');
        $phoneGroup.next('.invalid-feedback').hide();
        $input.trigger('change');
        return;
    }

    let formatted = localDigits;
    if (country.iso2 === 'br') {
        if (localDigits.length === 11) {
            formatted = localDigits.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
        } else if (localDigits.length === 10) {
            formatted = localDigits.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
        }
    }

    $input.val(formatted);
    $input.trigger('input');
    $input.trigger('change');
    $input.trigger('blur');
}

function buildPhaseFieldMap(tipo, payload, item) {
    const prefix = tipo === 'artista' ? 'artista' : 'responsavel';
    const nomeCompleto = firstNonEmptyProfileValue(
        payload[`${prefix}_nome_completo`],
        payload.nome,
        payload.razao_social,
        payload.nome_fantasia,
        item && item.nome
    );

    const map = {
        [`${prefix}_nome_completo`]: nomeCompleto,
        [`${prefix}_cpf`]: formatProfileCpf(firstNonEmptyProfileValue(payload[`${prefix}_cpf`], payload.cpf)),
        [`${prefix}_data_nascimento`]: formatProfileDate(firstNonEmptyProfileValue(payload[`${prefix}_data_nascimento`], payload.data_nascimento)),
        [`${prefix}_cep`]: formatProfileCep(firstNonEmptyProfileValue(payload[`${prefix}_cep`], payload.cep)),
        [`${prefix}_logradouro`]: firstNonEmptyProfileValue(payload[`${prefix}_logradouro`], payload.logradouro),
        [`${prefix}_numero`]: firstNonEmptyProfileValue(payload[`${prefix}_numero`], payload.numero),
        [`${prefix}_complemento`]: firstNonEmptyProfileValue(payload[`${prefix}_complemento`], payload.complemento),
        [`${prefix}_bairro`]: firstNonEmptyProfileValue(payload[`${prefix}_bairro`], payload.bairro),
        [`${prefix}_cidade`]: firstNonEmptyProfileValue(payload[`${prefix}_cidade`], payload.cidade),
        [`${prefix}_estado`]: formatProfileUf(firstNonEmptyProfileValue(payload[`${prefix}_estado`], payload.estado)),
        [`${prefix}_email`]: firstNonEmptyProfileValue(payload[`${prefix}_email`], payload.email, item && item.email)
    };

    if (prefix === 'artista') {
        map.artista_nome_artistico = firstNonEmptyProfileValue(
            payload.artista_nome_artistico,
            payload.nome_artistico,
            payload.tipo_pessoa === 'PJ' ? payload.nome_fantasia : ''
        );
    }

    return map;
}

/**
 * Preenche automaticamente os inputs da fase selecionada
 */
function preencherCamposDaFase(tipo, payload, item = null) {
    if (window.debug) debug.log(`🚀 [Autofill] Preenchendo campos de ${tipo}...`, payload);

    try {
        const prefix = tipo === 'artista' ? 'artista' : 'responsavel';
        const fieldMap = buildPhaseFieldMap(prefix, payload, item);

        const hasAddressData = Boolean(
            fieldMap[`${prefix}_logradouro`] &&
            fieldMap[`${prefix}_cidade`] &&
            fieldMap[`${prefix}_estado`]
        );

        const prevPularCep = window.pularConsultaCepPosImportacao;
        window.pularConsultaCepPosImportacao = true;

        try {
            Object.keys(fieldMap).forEach(fieldId => {
                const $input = $(`#${fieldId}`);
                if (!$input.length) return;

                const value = fieldMap[fieldId];
                $input.val(value);

                if (value !== '') {
                    // Disparar eventos para que máscaras, validações e sincronizações funcionem
                    $input.trigger('input');
                    $input.trigger('change');
                    $input.trigger('blur');
                } else {
                    $input.removeClass('is-valid is-invalid').css('border-color', '');
                    $input.next('.invalid-feedback').hide();
                    if (fieldId === 'artista_nome_artistico') {
                        $('#suggestions-artista_nome_artistico').empty().hide();
                    }
                    if (!$input.is('select')) {
                        $input.trigger('change');
                    }
                }
            });
        } finally {
            window.pularConsultaCepPosImportacao = prevPularCep;
        }

        // Preencher telefone separadamente para tratar DDI (+55 / internacional) e Inputmask
        const rawPhone = firstNonEmptyProfileValue(
            payload[`${prefix}_telefone`],
            payload.phone,
            payload.telefone
        );
        preencherCampoTelefonePerfil(`${prefix}_telefone`, rawPhone);

        // Feedback visual
        const nomeExibicao = fieldMap[`${prefix}_nome_completo`]
            || fieldMap[`${prefix}_nome_artistico`]
            || (item && item.nome)
            || 'perfil';

        if (typeof Swal !== 'undefined') {
            Swal.fire({
                icon: 'success',
                title: 'Perfil Carregado!',
                text: `Os dados de ${nomeExibicao} foram preenchidos.`,
                timer: 2000,
                showConfirmButton: false
            });
        }

        // Se o perfil tinha CEP mas não tinha endereço completo salvo, consultar ViaCEP
        const cepDigits = (fieldMap[`${prefix}_cep`] || '').replace(/\D/g, '');
        if (cepDigits.length === 8 && !hasAddressData) {
            $(`#${prefix}_cep`).trigger('blur');
        }

    } catch (e) {
        console.error('Erro no preenchimento automático:', e);
    }
}
