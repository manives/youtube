function formatUserResult(user) {
    if (user.loading) return user.text;

    const photoUrl = user.photo || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(user.name) + '&background=6c5ce7&color=fff';
    const artisticName = user.nome_artistico ? `<small class="text-muted d-block">${user.nome_artistico}</small>` : '';

    const $container = $(
        `<div class="select2-result-user d-flex align-items-center py-1">
            <div class="position-relative me-3" class="lf-user-thumb-40">
                <img src="${photoUrl}" class="rounded-circle" style="width: 40px; height: 40px; object-fit: cover; border: 2px solid #6c5ce7; opacity: 0; transition: opacity 0.3s;" onload="this.classList.add('lf-opacity-1'); this.nextElementSibling.classList.add('lf-display-none');" onerror="this.classList.add('lf-opacity-1'); this.nextElementSibling.classList.add('lf-display-none');">
                <div class="user-img-loader position-absolute top-50 start-50 translate-middle" class="lf-user-img-loader"></div>
            </div>
            <div>
                <div class="fw-bold">${user.name}</div>
                ${artisticName}
            </div>
        </div>`
    );

    return $container;
}

function formatUserSelection(user) {
    return user.nome_artistico || user.name || user.text;
}

function initSelect2Referral() {
    const $select = $('#novo_compositor_nome');
    if ($select.length && typeof $.fn.select2 !== 'undefined') {
        debug.log('🎨 [Select2] Inicializando seletor de compositores...');
        
        $select.select2({
            theme: 'bootstrap-5',
            placeholder: $select.data('placeholder') || 'Digite para buscar ou adicionar...',
            minimumInputLength: 2,
            allowClear: true,
            width: '100%',
            tags: true,
            createTag: function(params) {
                const term = $.trim(params.term);
                if (term === '') return null;
                // Retornar objeto de tag padrão do Select2 para ser processado pelo pagamento-B.js
                return { 
                    id: term, 
                    text: term, 
                    isNew: true 
                };
            },
            language: {
                inputTooShort: () => "Digite pelo menos 2 caracteres...",
                noResults: () => "Digite o nome e pressione Enter para adicionar um novo compositor",
                searching: () => "Buscando..."
            },
            ajax: {
                url: window.LF_CONFIG?.routes?.userSearch || "/api/users/search",
                dataType: 'json',
                delay: 300,
                data: params => ({ q: params.term }),
                processResults: data => ({ results: data }),
                cache: true
            },
            templateResult: user => {
                if (user.isNew) return $('<span><i class="fas fa-plus-circle me-1"></i> Adicionar: <strong>' + user.text + '</strong></span>');
                if (user.loading) return user.text;
                
                const photoUrl = user.photo || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(user.name || user.text) + '&background=6c5ce7&color=fff';
                const artisticName = user.nome_artistico ? `<small class="text-muted d-block">${user.nome_artistico}</small>` : '';
                
                return $(`
                    <div class="d-flex align-items-center py-1">
                        <img src="${photoUrl}" class="rounded-circle me-3" style="width: 35px; height: 35px; object-fit: cover; border: 1px solid #dee2e6;">
                        <div>
                            <div class="fw-bold">${user.name || user.text}</div>
                            ${artisticName}
                        </div>
                    </div>
                `);
            },
            templateSelection: user => {
                return user.nome_artistico || user.name || user.text;
            },
            escapeMarkup: m => m
        }).on('select2:select', function(e) {
            const data = e.params.data;
            debug.log('📌 [Select2] Selecionado:', data);
            
            // Se for um novo compositor (tag), facilitar o preenchimento
            if (data.isNew) {
                $(this).data('is-new', true);
            }
        });

        // ✅ FLAG DE PRONTIDÃO PARA O IMPORTADOR
        window.select2CompositorPronto = true;
        debug.log('🚀 [Select2] Sistema pronto para receber injeção de dados.');
    } else {
        debug.log('⚠️ [Select2] Campo ou Biblioteca não encontrados na inicialização automatizada.');
    }
}

$(document).ready(function() {
    // Tentar inicializar imediatamente
    if (typeof $.fn.select2 !== 'undefined') {
        initSelect2Referral();
    } else {
        // Fallback: Aguardar carregamento se necessário
        let attempts = 0;
        const checkSelect2 = setInterval(() => {
            attempts++;
            if (typeof $.fn.select2 !== 'undefined') {
                initSelect2Referral();
                clearInterval(checkSelect2);
            } else if (attempts > 50) {
                clearInterval(checkSelect2);
                debug.error('❌ Select2 não pôde ser carregado após 5 segundos.');
            }
        }, 100);
    }

    $(document).on('click', '#btn-convidar-amigo', () => window.abrirModalIndicacao());

    window.abrirModalIndicacao = function() {
        const queryTyped = $('.select2-search__field').val() || '';
        Swal.fire({
            title: 'Indicar Compositor',
            html: `
                <div class="text-center mb-0">
                    <div class="card border-0 mb-4 bg-light">
                        <div class="card-body p-4 text-center">
                            <div class="mb-2">
                                <span class="badge bg-success bg-opacity-10 text-success rounded-pill px-3 py-2">
                                    <i class="fas fa-gift me-1"></i> BÔNUS DE INDICAÇÃO
                                </span>
                            </div>
                            <p class="mb-0 fw-bold">
                                Quando seu amigo se cadastrar e realizar a primeira compra, você ganha
                                <span class="text-success fs-5 d-block mt-1">2 CRÉDITOS GRÁTIS!</span>
                            </p>
                        </div>
                    </div>
                </div>
                <div class="text-start">
                    <div class="mb-3">
                        <label class="form-label small fw-bold text-muted">NOME DO AMIGO</label>
                        <input type="text" id="swal-referral-name" class="form-control" value="${queryTyped}" placeholder="Nome completo do compositor">
                    </div>
                    <div class="mb-3">
                        <label class="form-label small fw-bold text-muted">E-MAIL</label>
                        <input type="email" id="swal-referral-email" class="form-control" placeholder="email@exemplo.com">
                    </div>
                    <div class="mb-3">
                        <label class="form-label small fw-bold text-muted">WHATSAPP / TELEFONE</label>
                        <input type="text" id="swal-referral-phone" class="form-control phone-mask" placeholder="(00) 00000-0000">
                    </div>
                </div>
            `,
            showCancelButton: true,
            confirmButtonText: 'Enviar Indicação',
            cancelButtonText: 'Cancelar',
            customClass: {
                confirmButton: 'btn btn-primary px-4 py-2 rounded-pill',
                cancelButton: 'btn btn-link link-secondary text-decoration-none'
            },
            buttonsStyling: false,
            preConfirm: () => {
                const n = document.getElementById('swal-referral-name').value;
                const e = document.getElementById('swal-referral-email').value;
                const p = document.getElementById('swal-referral-phone').value;
                if (!n || !e) { Swal.showValidationMessage('Nome e E-mail são obrigatórios!'); return false; }
                return { name: n, email: e, phone: p };
            },
            didOpen: () => {
                $('.phone-mask').mask('(00) 00000-0000');
            }
        }).then(r => { 
            if (r.isConfirmed) enviarIndicacao(r.value); 
        });
    };

    function enviarIndicacao(data) {
        Swal.fire({ 
            title: 'Enviando...', 
            didOpen: () => Swal.showLoading(),
            allowOutsideClick: false
        });
        
        $.ajax({
            url: window.LF_CONFIG?.routes?.referralInvite || "/api/referrals/invite",
            type: "POST",
            data: { _token: $('meta[name="csrf-token"]').attr('content'), ...data },
            success: resp => {
                Swal.fire({ 
                    icon: 'success', 
                    title: 'Indicação enviada!', 
                    text: resp.message,
                    confirmButtonText: 'OK',
                    confirmButtonColor: '#6c5ce7'
                });
                // Se sucesso, já adiciona o nome no select e seleciona
                if (data.name) {
                    const newOption = new Option(data.name, data.name, true, true);
                    $('#novo_compositor_nome').append(newOption).trigger('change');
                }
            },
            error: xhr => {
                Swal.fire('Erro', xhr.responseJSON?.message || 'Erro ao enviar indicação.', 'error');
            }
        });
    }
});
