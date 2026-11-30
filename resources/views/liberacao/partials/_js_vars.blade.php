<script>
        // Token do PagBank recuperado do arquivo .env
        const pagBankToken = "{{ env('PAGBANK_TOKEN', '') }}";
        const pagBankEnvironment = "{{ env('PAGBANK_ENVIRONMENT', 'sandbox') }}";
        const pagBankSandbox = pagBankEnvironment === 'sandbox';
        const pagBankSimulationMode = false; // Forçando modo de simulação desativado
        const pagBankUrl = pagBankSandbox ? "{{ env('PAGBANK_SANDBOX_URL', 'https://sandbox.api.pagseguro.com') }}" : "{{ env('PAGBANK_PRODUCTION_URL', 'https://api.pagseguro.com') }}";

        // URLs de assets
        const phoneMasksUrl = "{{ asset('js/phone-masks.json') }}";

        // Asset paths para módulos externalizados
        window.liberacaoAssets = {
            baseAmount: {{ (int)($base_amount ?? 4) }},
            signatureAmount: {{ (int)($signature_amount ?? 1) }},
            userCredits: {{ $creditsConfig['user_credits'] ?? 0 }},
            paymentFallback: parseFloat("{{ env('PAGBANK_PAYMENT_AMOUNT', '15.00') }}"),
            dev: {
                simularPix: "{{ url('/dev/simular-ultimo-pix') }}"
            },
            routes: {
                userSearch: "{{ route('api.users.search') }}",
                referralInvite: "{{ route('api.referrals.invite') }}",
                validarCupom: "{{ url('/validar-cupom') }}",
                contratoDownload: "{{ url('/contrato-download') }}",
                processFreePayment: "{{ route('payment.process.free') }}"
            },
            brandIcons: {
                visa: "{{ config('app.url') . '/images/icons-pay/visa.svg' }}",
                mastercard: "{{ config('app.url') . '/images/icons-pay/mastercard.svg' }}",
                amex: "{{ config('app.url') . '/images/icons-pay/amex.svg' }}",
                diners: "{{ config('app.url') . '/images/icons-pay/diners-club.svg' }}",
                elo: "{{ config('app.url') . '/images/icons-pay/elo.svg' }}",
                discover: "{{ config('app.url') . '/images/icons-pay/discover.svg' }}",
                hipercard: "{{ config('app.url') . '/images/icons-pay/hipercard.svg' }}"
            },
            auth: {
                isLoggedIn: {{ auth()->check() ? 'true' : 'false' }},
                userId: {{ auth()->check() ? auth()->id() : 'null' }},
                userStatus: {{ (auth()->check() && optional(auth()->user())->dados_completos) ? 'true' : 'false' }},
                user: {
                    name: "{{ optional(auth()->user())->name ?? '' }}",
                    nome_artistico: "{{ optional(auth()->user())->nome_artistico ?? '' }}",
                    cpf: "{{ optional(auth()->user())->cpf ?? '' }}",
                    rg: "{{ optional(auth()->user())->rg ?? '' }}",
                    org_expeditor: "{{ optional(auth()->user())->org_expeditor ?? '' }}",
                    data_nascimento: "{{ optional(auth()->user())->data_nascimento ?? '' }}",
                    nacionalidade: "{{ optional(auth()->user())->nacionalidade ?? '' }}",
                    cep: "{{ optional(auth()->user())->cep ?? '' }}",
                    logradouro: "{{ optional(auth()->user())->logradouro ?? '' }}",
                    numero: "{{ optional(auth()->user())->numero ?? '' }}",
                    complemento: "{{ optional(auth()->user())->complemento ?? '' }}",
                    bairro: "{{ optional(auth()->user())->bairro ?? '' }}",
                    cidade: "{{ optional(auth()->user())->cidade ?? '' }}",
                    estado: "{{ optional(auth()->user())->estado ?? '' }}",
                    email: "{{ optional(auth()->user())->email ?? '' }}",
                    phone: "{{ optional(auth()->user())->phone ?? '' }}",
                    whatsapp: "{{ optional(auth()->user())->whatsapp ?? '' }}",
                    redes_sociais: "{{ optional(auth()->user())->redes_sociais ?? '' }}"
                }
            }
        };


        // Configurações de formas de pagamento
        const paymentConfig = @json($paymentConfig ?? []);
        const creditsConfig = @json($creditsConfig ?? []);

        // Debug das configurações de pagamento
        if (window.debug) {
            debug.log('Payment Config recebido do Laravel:', paymentConfig);
            debug.log('Credits Config recebido do Laravel:', creditsConfig);
            debug.log('PIX enabled:', paymentConfig?.pix_enabled);
            debug.log('Credits enabled:', creditsConfig?.enabled);
        }

        // Inicializa o objeto debug com funções vazias para evitar ReferenceError em produção
        window.debug = {
            log: function() {},
            warn: function() {},
            error: function() {},
            info: function() {}
        };

        // Garantir que console logs reais estejam disponíveis em desenvolvimento
        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.hostname.includes('dev')) {
            window.debug = {
                log: console.log.bind(console),
                warn: console.warn.bind(console),
                error: console.error.bind(console),
                info: console.info.bind(console)
            };
            console.log('🔧 [DEV] Console logs habilitados para desenvolvimento');
        }

                // Função para centralizar scroll das fases
        function centralizarScrollFases() {
            const stepsContainer = document.querySelector('.steps');
            if (stepsContainer) {
                const activeStep = stepsContainer.querySelector('.step.active');
                if (activeStep) {
                    const containerWidth = stepsContainer.offsetWidth;
                    const stepWidth = activeStep.offsetWidth;
                    const stepLeft = activeStep.offsetLeft;
                    const scrollLeft = stepLeft - (containerWidth / 2) + (stepWidth / 2);

                    stepsContainer.scrollTo({
                        left: scrollLeft,
                        behavior: 'smooth'
                    });
                }
            }
        }

        // Função para debug específico do mobile
        function debugMobile() {
            if (window.innerWidth <= 768) {
                console.log('📱 [MOBILE DEBUG] Informações do dispositivo:');
                console.log('📱 [MOBILE DEBUG] Largura da tela:', window.innerWidth);
                console.log('📱 [MOBILE DEBUG] Altura da tela:', window.innerHeight);
                console.log('📱 [MOBILE DEBUG] User Agent:', navigator.userAgent);
                console.log('📱 [MOBILE DEBUG] Platform:', navigator.platform);

                // Verificar se é iPhone
                const isIPhone = /iPhone|iPod/.test(navigator.userAgent);
                console.log('📱 [MOBILE DEBUG] É iPhone:', isIPhone);

                // Verificar suporte a PDF
                const pdfSupport = document.createElement('embed');
                pdfSupport.type = 'application/pdf';
                console.log('📱 [MOBILE DEBUG] Suporte a PDF:', pdfSupport.type);

                // Verificar modal
                const modal = document.getElementById('contratoModal');
                if (modal) {
                    console.log('📱 [MOBILE DEBUG] Modal encontrado:', modal);
                    console.log('📱 [MOBILE DEBUG] Modal display:', window.getComputedStyle(modal).display);
                    console.log('📱 [MOBILE DEBUG] Modal z-index:', window.getComputedStyle(modal).zIndex);
                } else {
                    console.log('📱 [MOBILE DEBUG] Modal NÃO encontrado');
                }

                // Verificar se é DevTools
                const isDevTools = window.outerHeight - window.innerHeight > 200 || window.outerWidth - window.innerWidth > 200;
                console.log('📱 [MOBILE DEBUG] É DevTools:', isDevTools);

                if (isDevTools) {
                    console.log('📱 [MOBILE DEBUG] ATENÇÃO: Detectado DevTools - simulando mobile');
                    console.log('📱 [MOBILE DEBUG] Largura real:', window.outerWidth);
                    console.log('📱 [MOBILE DEBUG] Altura real:', window.outerHeight);
                }

                // Verificar botão de e-mail
                const btnEmail = document.getElementById('enviarEmailContrato');
                if (btnEmail) {
                    console.log('📱 [MOBILE DEBUG] Botão de e-mail encontrado:', btnEmail);
                    console.log('📱 [MOBILE DEBUG] Botão display:', window.getComputedStyle(btnEmail).display);
                    console.log('📱 [MOBILE DEBUG] Botão visível:', btnEmail.offsetParent !== null);
                } else {
                    console.log('📱 [MOBILE DEBUG] Botão de e-mail NÃO encontrado');
                }
            }
        }

        // Executar debug mobile quando carregar
        document.addEventListener('DOMContentLoaded', function() {
            debugMobile();

            // Adicionar listener para o botão de dados de teste
            const btnPreencherTeste = document.getElementById('btn-preencher-teste');
            if (btnPreencherTeste) {
                btnPreencherTeste.addEventListener('click', preencherDadosTeste);
            }
        });

        // Função para preencher dados de teste automaticamente
        // Dados atualizados em: 2025-08-26 (v2)
        // Compositor: Manoel Benedito de Carvalho Neto (Manives Brown)
        // Música: "Não Quero Papo"
        // Artista: Romário & Roberto
        function preencherDadosTeste() {
            console.log('🚀 [TESTE] Iniciando preenchimento automático dos dados de teste...');
            console.log('📋 [TESTE] Dados atualizados: Manoel Benedito de Carvalho Neto (Manives Brown) - "Não Quero Papo"');

            // Dados de teste fornecidos pelo usuário
            const dadosTeste = {
                fase1: {
                    nome_completo: "{{ auth()->user()->name ?? 'Manoel Benedito de Carvalho Neto' }}",
                    nome_artistico: "Manives Brown",
                    cpf: "{{ auth()->user()->cpf ?? '068.577.575-50' }}", // CPF do usuário logado para teste
                    data_nascimento: "1978-09-22",
                    nacionalidade: "Brasileiro(a)"
                },
                fase2: {
                    cep: "13081-130",
                    logradouro: "Rua dos Apiacás",
                    numero: "85",
                    complemento: "",
                    bairro: "Vila Costa e Silva",
                    cidade: "Campinas",
                    estado: "SP"
                },
                fase3: {
                    email: "{{ auth()->user()->email ?? 'manoel.informatica@gmail.com' }}",
                    telefone: "(19) 98261-3148",
                    whatsapp: "(19) 98261-3148",
                    redes_sociais: "@tonyneto_compositor"
                },
                fase4: {
                    tipo_liberacao: "Simples com ônus",
                    valor_onus: "R$ 400,00",
                    vigencia_liberacao: "12",
                    formato_disponibilidade: "Todos (físicos e digitais)",
                    data_liberacao: "2025-08-20",
                    favorecido_nome: "{{ auth()->user()->name ?? 'Manoel Benedito de Carvalho Neto' }}",
                    favorecido_chave_pix: "{{ auth()->user()->cpf ?? '068.577.575-50' }}", // CPF para PIX
                    favorecido_num_parcelas: "1",
                    favorecido_data_primeira: "2025-09-15",
                    favorecido_cronograma: [
                        {
                            parcela: 1,
                            data_vencimento: "14/09/2025",
                            valor: 400,
                            valor_formatado: "R$ 400,00"
                        }
                    ]
                },
                fase5: {
                    artista_nome_artistico: "Romário & Roberto",
                    artista_nome_completo: "{{ auth()->user()->name ?? 'Romário Rodrigues Salomão' }}",
                    artista_cpf: "{{ auth()->user()->cpf ?? '078.174.162-90' }}",
                    artista_data_nascimento: "",
                    artista_cep: "07124-620",
                    artista_logradouro: "Rua Patativa",
                    artista_numero: "350",
                    artista_complemento: "",
                    artista_bairro: "Jardim Valéria",
                    artista_cidade: "Guarulhos",
                    artista_estado: "SP",
                    artista_telefone: "(11) 93459-5969",
                    artista_email: "{{ auth()->user()->email ?? '' }}"
                },
                fase6: {
                    responsavel_nome_completo: "{{ auth()->user()->name ?? 'Romário Rodrigues Salomão' }}",
                    responsavel_cpf: "{{ auth()->user()->cpf ?? '160.453.958-59' }}",
                    responsavel_data_nascimento: "",
                    responsavel_cep: "07124-620",
                    responsavel_logradouro: "Rua Patativa",
                    responsavel_numero: "350",
                    responsavel_complemento: "",
                    responsavel_bairro: "Jardim Valéria",
                    responsavel_cidade: "Guarulhos",
                    responsavel_estado: "SP",
                    responsavel_telefone: "(11) 93459-5969",
                    responsavel_email: "{{ auth()->user()->email ?? '' }}"
                },
                fase7: {
                    titulo_musica: "Não Quero Papo",
                    letra_musica: "Eita Garçom...\nTraz aí aquela que desce queimando\nAquela que apaga lembrança na marra\nSe sobrar gelo no copo\nDeixa derreter pra disfarçar a lágrima\n\nEu vim só pra afogar o passado\nMas ele nada melhor do que eu\nO copo tá cheio de tentativas\nE o peito vazio do adeus\nEita Garçom...\n\nHoje eu não quero papo\nTe pergunto se tem mais aí\nHoje eu vim beber calado\nRemoendo o que ainda tá aqui\n\nHoje eu não quero papo\nEu bebo no cantinho sozim\nNão ligo se me gritam largado\nEu grito garçom bota mais uma pra mim\n\nGarçon"
                },
                fase8: {
                    clausulas: [
                        "Se o licenciamento for simples o RESPONSÁVEL/ARTISTA compromete-se a cantar o refrão da música, acompanhada de instrumento ou a capela e compartilhar no Instagram citando os nomes artísticos dos compositores e marcando os perfis dos mesmos em mensagem de agradecimento. O não cumprimento desta cláusula poderá resultar na cessação sumária dos direitos concedidos nesso licenciamento se assim os compositores desejarem."
                    ]
                },
                fase9: {
                    compositores: [
                        {
                            nome: "Néthone Carvalho",
                            percentual: "50.00"
                        },
                        {
                            nome: "Manives Brown",
                            percentual: "50.00"
                        }
                    ],
                    percentuais_iguais: "sim"
                }
            };

            try {
                // FASE 1: Dados do Compositor
                console.log('📝 [TESTE] Preenchendo Fase 1...');
                preencherCampo('nome', dadosTeste.fase1.nome_completo);
                preencherCampo('artistico', dadosTeste.fase1.nome_artistico);
                preencherCampo('cpf', dadosTeste.fase1.cpf);
                preencherCampo('data_nascimento', dadosTeste.fase1.data_nascimento);
                preencherCampo('nacionalidade', dadosTeste.fase1.nacionalidade);

                // FASE 2: Endereço
                console.log('📝 [TESTE] Preenchendo Fase 2...');
                preencherCampo('cep', dadosTeste.fase2.cep);
                preencherCampo('logradouro', dadosTeste.fase2.logradouro);
                preencherCampo('numero', dadosTeste.fase2.numero);
                preencherCampo('complemento', dadosTeste.fase2.complemento);
                preencherCampo('bairro', dadosTeste.fase2.bairro);
                preencherCampo('cidade', dadosTeste.fase2.cidade);
                preencherCampo('estado', dadosTeste.fase2.estado);

                // FASE 3: Contato
                console.log('📝 [TESTE] Preenchendo Fase 3...');
                preencherCampo('email', dadosTeste.fase3.email);
                preencherCampo('telefone', dadosTeste.fase3.telefone);
                preencherCampo('whatsapp', dadosTeste.fase3.whatsapp);
                preencherCampo('redes_sociais', dadosTeste.fase3.redes_sociais);

                // FASE 4: Licenciamento
                console.log('📝 [TESTE] Preenchendo Fase 4...');
                preencherCampo('tipoLiberacao', dadosTeste.fase4.tipo_liberacao);
                
                // Tratar valorOnus especialmente para maskMoney
                setTimeout(function() {
                    const valorOnusField = document.getElementById('valor_onus');
                    console.log('📝 [TESTE] Campo valor_onus existe:', !!valorOnusField);
                    console.log('📝 [TESTE] jQuery.fn.maskMoney existe:', typeof $ !== 'undefined' && typeof $.fn.maskMoney === 'function');
                    
                    if (valorOnusField && typeof $ !== 'undefined' && typeof $.fn.maskMoney === 'function') {
                        // Remover prefixo R$ e converter formato brasileiro para número
                        const valorNumerico = dadosTeste.fase4.valor_onus
                            .replace('R$ ', '')
                            .replace(/\./g, '')
                            .replace(',', '.');
                        
                        // Usar maskMoney para formatar corretamente
                        $(valorOnusField).val(valorNumerico);
                        $(valorOnusField).trigger('focus');
                        
                        // Verificar o valor após maskMoney
                        setTimeout(function() {
                            console.log('📝 [TESTE] Campo valor_onus após preenchimento:', $(valorOnusField).val());
                        }, 50);
                        
                        console.log(`📝 [TESTE] Campo valor_onus formatado: ${dadosTeste.fase4.valor_onus} -> ${valorNumerico}`);
                    } else {
                        // Fallback: preencher diretamente
                        valorOnusField.value = dadosTeste.fase4.valor_onus;
                        $(valorOnusField).trigger('input').trigger('change');
                        console.log('📝 [TESTE] maskMoney não disponível, preenchimento direto');
                    }
                }, 100);
                
                preencherCampo('vigenciaLiberacao', dadosTeste.fase4.vigencia_liberacao);
                preencherCampo('formatoDisponibilidade', dadosTeste.fase4.formato_disponibilidade);
                preencherCampo('dataLiberacao', dadosTeste.fase4.data_liberacao);
                
                // Preencher campos do favorecido com tratamento especial - usar múltiplos timeouts para garantir
                setTimeout(function() {
                    if (typeof $ !== 'undefined') {
                        console.log('📝 [TESTE] Preenchendo campos do favorecido...');
                        
                        // Forçar exibir a seção do favorecido primeiro
                        $('#secao-favorecido').show();
                        console.log('📝 [TESTE] secao-favorecido visível:', $('#secao-favorecido').is(':visible'));
                        
                        // Preencher cada campo individualmente
                        const favorecidoNomeInput = document.getElementById('favorecido_nome');
                        if (favorecidoNomeInput) {
                            favorecidoNomeInput.value = dadosTeste.fase4.favorecido_nome;
                            $(favorecidoNomeInput).trigger('input').trigger('change').trigger('blur');
                            console.log('📝 [TESTE] favorecido_nome preenchido:', favorecidoNomeInput.value);
                        }
                        
                        const favorecidoPixInput = document.getElementById('favorecido_chave_pix');
                        if (favorecidoPixInput) {
                            favorecidoPixInput.value = dadosTeste.fase4.favorecido_chave_pix;
                            $(favorecidoPixInput).trigger('input').trigger('change').trigger('blur');
                            console.log('📝 [TESTE] favouredPix preenchido:', favorecidoPixInput.value);
                        }
                        
                        const favorecidoParcelasInput = document.getElementById('favorecido_num_parcelas');
                        if (favorecidoParcelasInput) {
                            favorecidoParcelasInput.value = dadosTeste.fase4.favorecido_num_parcelas;
                            $(favorecidoParcelasInput).trigger('change').trigger('blur');
                            console.log('📝 [TESTE] favorecido_num_parcelas preenchido:', favorecidoParcelasInput.value);
                        }
                        
                        const favorecidoDataInput = document.getElementById('favorecido_data_primeira');
                        if (favorecidoDataInput) {
                            favorecidoDataInput.value = dadosTeste.fase4.favorecido_data_primeira;
                            $(favorecidoDataInput).trigger('input').trigger('change').trigger('blur');
                            console.log('📝 [TESTE] favorecido_data_primeira preenchido:', favorecidoDataInput.value);
                        }
                        
                        console.log('📝 [TESTE] Campos do favorecido preenchidos');
                    }
                }, 200);
                
                // Segundo timeout para confirmar preenchimento
                setTimeout(function() {
                    console.log('📝 [TESTE] Verificando campos do favorecido após timeout:');
                    console.log('   favorecido_nome:', $('#favorecido_nome').val());
                    console.log('   favorecido_chave_pix:', $('#favorecido_chave_pix').val());
                    console.log('   favorecido_num_parcelas:', $('#favorecido_num_parcelas').val());
                    console.log('   favorecido_data_primeira:', $('#favorecido_data_primeira').val());
                }, 500);
                
                // Preencher cronograma de parcelas
                if (dadosTeste.fase4.favorecido_cronograma) {
                    preencherCronograma(dadosTeste.fase4.favorecido_cronograma);
                }

                // FASE 5: Artista
                console.log('📝 [TESTE] Preenchendo Fase 5...');
                preencherCampo('artistaNome', dadosTeste.fase5.artista_nome_artistico);
                preencherCampo('artistaCompleto', dadosTeste.fase5.artista_nome_completo);
                preencherCampo('artistaCpf', dadosTeste.fase5.artista_cpf);
                preencherCampo('artistaNascimento', dadosTeste.fase5.artista_data_nascimento);
                preencherCampo('artistaCep', dadosTeste.fase5.artista_cep);
                preencherCampo('artistaLogradouro', dadosTeste.fase5.artista_logradouro);
                preencherCampo('artistaNumero', dadosTeste.fase5.artista_numero);
                preencherCampo('artistaComplemento', dadosTeste.fase5.artista_complemento);
                preencherCampo('artistaBairro', dadosTeste.fase5.artista_bairro);
                preencherCampo('artistaCidade', dadosTeste.fase5.artista_cidade);
                preencherCampo('artistaUf', dadosTeste.fase5.artista_estado);
                preencherCampo('artistaTelefone', dadosTeste.fase5.artista_telefone);
                preencherCampo('artistaEmail', dadosTeste.fase5.artista_email);

                // FASE 6: Responsável
                console.log('📝 [TESTE] Preenchendo Fase 6...');
                preencherCampo('responsavelNome', dadosTeste.fase6.responsavel_nome_completo);
                preencherCampo('responsavelCpf', dadosTeste.fase6.responsavel_cpf);
                preencherCampo('responsavelNascimento', dadosTeste.fase6.responsavel_data_nascimento);
                preencherCampo('responsavelCep', dadosTeste.fase6.responsavel_cep);
                preencherCampo('responsavelLogradouro', dadosTeste.fase6.responsavel_logradouro);
                preencherCampo('responsavelNumero', dadosTeste.fase6.responsavel_numero);
                preencherCampo('responsavelComplemento', dadosTeste.fase6.responsavel_complemento);
                preencherCampo('responsavelBairro', dadosTeste.fase6.responsavel_bairro);
                preencherCampo('responsavelCidade', dadosTeste.fase6.responsavel_cidade);
                preencherCampo('responsavelUf', dadosTeste.fase6.responsavel_estado);
                preencherCampo('responsavelTelefone', dadosTeste.fase6.responsavel_telefone);
                preencherCampo('responsavelEmail', dadosTeste.fase6.responsavel_email);

                // FASE 7: Música
                console.log('📝 [TESTE] Preenchendo Fase 7...');
                preencherCampo('tituloMusica', dadosTeste.fase7.titulo_musica);
                preencherCampo('letraMusica', dadosTeste.fase7.letra_musica);

                // FASE 8: Cláusulas
                console.log('📝 [TESTE] Preenchendo Fase 8...');
                if (dadosTeste.fase8.clausulas && dadosTeste.fase8.clausulas.length > 0) {
                    const clausula = dadosTeste.fase8.clausulas[0];
                    preencherCampo('clausula1', clausula);
                }

                // FASE 9: Compositores
                console.log('📝 [TESTE] Preenchendo Fase 9...');
                if (dadosTeste.fase9.compositores && dadosTeste.fase9.compositores.length > 0) {
                    // Limpar compositores existentes
                    const compositoresContainer = document.querySelector('.compositores-container');
                    if (compositoresContainer) {
                        compositoresContainer.innerHTML = '';
                    }

                    // Adicionar compositores
                    dadosTeste.fase9.compositores.forEach((compositor, index) => {
                        adicionarCompositor(compositor.nome, compositor.percentual);
                    });
                }

                // Configurar percentuais iguais
                if (dadosTeste.fase9.percentuais_iguais === 'sim') {
                    const checkboxPercentuais = document.getElementById('manterPercentuaisIguais');
                    if (checkboxPercentuais) {
                        checkboxPercentuais.checked = true;
                        checkboxPercentuais.dispatchEvent(new Event('change'));
                    }
                }

                console.log('✅ [TESTE] Todos os dados de teste foram preenchidos com sucesso!');
                console.log('📊 [TESTE] Resumo do preenchimento:');
                console.log('   - Fase 1: Dados do Compositor ✓');
                console.log('   - Fase 2: Endereço ✓');
                console.log('   - Fase 3: Contato ✓');
                console.log('   - Fase 4: Licenciamento ✓');
                console.log('   - Fase 5: Artista ✓');
                console.log('   - Fase 6: Responsável ✓');
                console.log('   - Fase 7: Música ✓');
                console.log('   - Fase 8: Cláusulas ✓');
                console.log('   - Fase 9: Compositores ✓');

                // Mostrar mensagem de sucesso
                Swal.fire({
                    icon: 'success',
                    title: 'Dados de Teste Preenchidos! 🎉',
                    html: `
                        <div class="text-start">
                            <p><strong>✅ Fase 1:</strong> Dados do Compositor</p>
                            <p><strong>✅ Fase 2:</strong> Endereço</p>
                            <p><strong>✅ Fase 3:</strong> Contato</p>
                            <p><strong>✅ Fase 4:</strong> Licenciamento</p>
                            <p><strong>✅ Fase 5:</strong> Artista</p>
                            <p><strong>✅ Fase 6:</strong> Responsável</p>
                            <p><strong>✅ Fase 7:</strong> Música</p>
                            <p><strong>✅ Fase 8:</strong> Cláusulas</p>
                            <p><strong>✅ Fase 9:</strong> Compositores</p>
                        </div>
                        <hr>
                        <p class="text-muted small">Todos os campos foram preenchidos automaticamente com os dados de teste.</p>
                    `,
                    confirmButtonText: 'Perfeito! 🚀',
                    confirmButtonColor: '#28a745'
                });

            } catch (error) {
                console.error('❌ [TESTE] Erro ao preencher dados de teste:', error);

                Swal.fire({
                    icon: 'error',
                    title: 'Erro ao Preencher Dados',
                    text: 'Ocorreu um erro ao preencher os dados de teste. Verifique o console para mais detalhes.',
                    confirmButtonText: 'OK'
                });
            }
        }

        // Função auxiliar para preencher campos
        function preencherCampo(id, valor) {
            let campo = document.getElementById(id);

            // Se não encontrar pelo ID principal, tentar variações
            if (!campo) {
                const variacoes = [
                    id,
                    id.toLowerCase(),
                    id.toUpperCase(),
                    id.replace(/([A-Z])/g, '_$1').toLowerCase(),
                    id.replace(/([A-Z])/g, '-$1').toLowerCase(),
                    id.replace(/([A-Z])/g, ' $1').toLowerCase().trim(),
                    id.replace(/([A-Z])/g, ' $1').toLowerCase().trim().replace(/\s+/g, '-'),
                    id.replace(/([A-Z])/g, ' $1').toLowerCase().trim().replace(/\s+/g, '_')
                ];

                for (const variacao of variacoes) {
                    campo = document.getElementById(variacao) ||
                           document.querySelector(`[name="${variacao}"]`) ||
                           document.querySelector(`[data-field="${variacao}"]`) ||
                           document.querySelector(`[placeholder*="${valor}"]`) ||
                           document.querySelector(`input[placeholder*="${valor}"]`) ||
                           document.querySelector(`textarea[placeholder*="${valor}"]`);
                    if (campo) break;
                }
            }

            if (campo) {
                if (campo.tagName === 'SELECT') {
                    const opcoes = Array.from(campo.options);
                    const opcao = opcoes.find(opt =>
                        opt.text.includes(valor) ||
                        opt.value === valor ||
                        opt.text.toLowerCase().includes(valor.toLowerCase()) ||
                        opt.value.toLowerCase().includes(valor.toLowerCase())
                    );
                    if (opcao) {
                        campo.value = opcao.value;
                        console.log(`📝 [TESTE] Select ${id} selecionado: ${opcao.text} (${opcao.value})`);
                    } else {
                        campo.value = valor;
                        console.log(`📝 [TESTE] Select ${id} preenchido com valor direto: ${valor}`);
                    }
                    $(campo).trigger('change');
                } else {
                    campo.value = valor;
                }

                // Disparar eventos para ativar validações e máscaras
                campo.dispatchEvent(new Event('input', { bubbles: true }));
                campo.dispatchEvent(new Event('change', { bubbles: true }));
                campo.dispatchEvent(new Event('blur', { bubbles: true }));

                // Para campos de data, tentar formatar se necessário
                if (campo.type === 'date' && valor && valor.includes('-')) {
                    campo.value = valor;
                    console.log(`📝 [TESTE] Campo de data ${id} formatado: ${valor}`);
                }

                console.log(`📝 [TESTE] Campo ${id} preenchido com: ${valor}`);

                // Verificar se o campo foi realmente preenchido
                if (campo.value === valor || campo.value.includes(valor) || valor.includes(campo.value)) {
                    console.log(`✅ [TESTE] Campo ${id} confirmado com sucesso`);
                } else {
                    console.warn(`⚠️ [TESTE] Campo ${id} pode não ter sido preenchido corretamente`);
                }
            } else {
                console.warn(`⚠️ [TESTE] Campo ${id} não encontrado (tentou: ${id})`);

                // Tentar encontrar por texto do label
                const labels = document.querySelectorAll('label');
                for (const label of labels) {
                    if (label.textContent.toLowerCase().includes(id.toLowerCase()) ||
                        label.textContent.toLowerCase().includes(valor.toLowerCase())) {
                        const forAttr = label.getAttribute('for');
                        if (forAttr) {
                            const campoLabel = document.getElementById(forAttr);
                            if (campoLabel) {
                                campoLabel.value = valor;
                                campoLabel.dispatchEvent(new Event('input', { bubbles: true }));
                                campoLabel.dispatchEvent(new Event('change', { bubbles: true }));
                                console.log(`📝 [TESTE] Campo ${id} encontrado via label: ${forAttr}`);
                                return;
                            }
                        }
                    }
                }
            }
        }

        // Função para adicionar compositor
        function adicionarCompositor(nome, percentual) {
            console.log(`📝 [TESTE] Adicionando compositor: ${nome} com ${percentual}%`);

            // Procurar pelo botão de adicionar compositor
            const btnAdicionarCompositor = document.querySelector('[data-action="adicionar-compositor"]') ||
                                         document.getElementById('btn-adicionar-compositor') ||
                                         document.querySelector('.btn-adicionar-compositor');

            if (btnAdicionarCompositor) {
                // Simular clique no botão para abrir o modal ou formulário
                btnAdicionarCompositor.click();

                // Aguardar um pouco para o modal abrir
                setTimeout(() => {
                    // Preencher campos do compositor
                    const nomeCompositor = document.getElementById('nome-compositor') ||
                                        document.querySelector('[name="nome_compositor"]') ||
                                        document.querySelector('[data-field="nome_compositor"]');

                    const percentualCompositor = document.getElementById('percentual-compositor') ||
                                               document.querySelector('[name="percentual_compositor"]') ||
                                               document.querySelector('[data-field="percentual_compositor"]');

                    if (nomeCompositor) {
                        nomeCompositor.value = nome;
                        nomeCompositor.dispatchEvent(new Event('input', { bubbles: true }));
                        nomeCompositor.dispatchEvent(new Event('change', { bubbles: true }));
                    }

                    if (percentualCompositor) {
                        percentualCompositor.value = percentual;
                        percentualCompositor.dispatchEvent(new Event('input', { bubbles: true }));
                        percentualCompositor.dispatchEvent(new Event('change', { bubbles: true }));
                    }

                    // Procurar pelo botão de salvar/comfirmar
                    const btnSalvar = document.querySelector('[data-action="salvar-compositor"]') ||
                                    document.getElementById('btn-salvar-compositor') ||
                                    document.querySelector('.btn-salvar-compositor') ||
                                    document.querySelector('.btn-confirmar-compositor');

                    if (btnSalvar) {
                        btnSalvar.click();
                        console.log(`✅ [TESTE] Compositor ${nome} adicionado com sucesso`);
                    } else {
                        console.warn(`⚠️ [TESTE] Botão de salvar compositor não encontrado`);
                    }
                }, 500);
            } else {
                console.warn(`⚠️ [TESTE] Botão de adicionar compositor não encontrado`);

                // Fallback: tentar adicionar diretamente na interface
                const compositoresContainer = document.querySelector('.compositores-container') ||
                                           document.querySelector('[data-compositores]') ||
                                           document.getElementById('compositores-container');

                if (compositoresContainer) {
                    const compositorElement = document.createElement('div');
                    compositorElement.className = 'compositor-item mb-2 p-2 border rounded';
                    compositorElement.innerHTML = `
                        <div class="row align-items-center">
                            <div class="col-md-6">
                                <strong>Nome:</strong> ${nome}
                            </div>
                            <div class="col-md-4">
                                <strong>Percentual:</strong> ${percentual}%
                            </div>
                            <div class="col-md-2">
                                <button type="button" class="btn btn-sm btn-danger" onclick="this.parentElement.parentElement.parentElement.remove()">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        </div>
                    `;
                    compositoresContainer.appendChild(compositorElement);
                    console.log(`✅ [TESTE] Compositor ${nome} adicionado via fallback`);
                }
            }
        }

        // Função para preencher cronograma de parcelas
        function preencherCronograma(cronograma) {
            if (!cronograma || !Array.isArray(cronograma)) return;

            console.log('📝 [TESTE] Preenchendo cronograma de parcelas...');

            // Procurar por diferentes tipos de container de cronograma
            const cronogramaContainer = document.querySelector('.cronograma-container') ||
                                       document.querySelector('[data-cronograma]') ||
                                       document.getElementById('cronograma-container') ||
                                       document.querySelector('.parcelas-container') ||
                                       document.querySelector('[data-parcelas]') ||
                                       document.querySelector('.cronograma-parcelas');

            if (cronogramaContainer) {
                cronogramaContainer.innerHTML = '';

                // Adicionar cada parcela
                cronograma.forEach((parcela, index) => {
                    const parcelaElement = document.createElement('div');
                    parcelaElement.className = 'parcela-item mb-3 p-3 border rounded bg-light';
                    parcelaElement.setAttribute('data-parcela', parcela.parcela);
                    parcelaElement.innerHTML = `
                        <div class="row align-items-center">
                            <div class="col-md-2">
                                <span class="badge bg-primary fs-6">Parcela ${parcela.parcela}</span>
                            </div>
                            <div class="col-md-4">
                                <div class="d-flex align-items-center">
                                    <i class="fas fa-calendar-alt text-success me-2"></i>
                                    <strong>Vencimento:</strong> ${parcela.data_vencimento}
                                </div>
                            </div>
                            <div class="col-md-4">
                                <div class="d-flex align-items-center">
                                    <i class="fas fa-dollar-sign text-success me-2"></i>
                                    <strong>Valor:</strong> ${parcela.valor_formatado}
                                </div>
                            </div>
                            <div class="col-md-2">
                                <button type="button" class="btn btn-sm btn-outline-danger"
                                        onclick="this.closest('.parcela-item').remove()"
                                        title="Remover parcela">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        </div>
                    `;
                    cronogramaContainer.appendChild(parcelaElement);
                });

                console.log(`✅ [TESTE] Cronograma preenchido com ${cronograma.length} parcelas`);

                // Disparar evento para notificar o sistema
                const event = new CustomEvent('cronogramaPreenchido', {
                    detail: { parcelas: cronograma.length }
                });
                document.dispatchEvent(event);

            } else {
                console.warn('⚠️ [TESTE] Container de cronograma não encontrado');

                // Fallback: tentar criar o container se não existir
                const step4 = document.getElementById('step4');
                if (step4) {
                    const novoContainer = document.createElement('div');
                    novoContainer.className = 'cronograma-container mt-3';
                    novoContainer.setAttribute('data-cronograma', 'true');

                    const titulo = document.createElement('h6');
                    titulo.className = 'text-primary mb-3';
                    titulo.innerHTML = '<i class="fas fa-calendar-check me-2"></i>Cronograma de Parcelas';
                    novoContainer.appendChild(titulo);

                    step4.appendChild(novoContainer);

                    // Recursivamente chamar a função para preencher
                    setTimeout(() => preencherCronograma(cronograma), 100);
                }
            }
        }

        // Centralizar scroll quando mudar de fase
        document.addEventListener('DOMContentLoaded', function() {
            centralizarScrollFases();

            // Observar mudanças nas classes dos steps
            const observer = new MutationObserver(function(mutations) {
                mutations.forEach(function(mutation) {
                    if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                        if (mutation.target.classList.contains('active')) {
                            setTimeout(centralizarScrollFases, 100);
                        }
                    }
                });
            });

            const steps = document.querySelectorAll('.step');
            steps.forEach(function(step) {
                observer.observe(step, { attributes: true });
            });
        });

        if (window.debug) {
            debug.log('PagBank Config:', {
                token: pagBankToken ? 'Configurado' : 'Não configurado',
                environment: pagBankEnvironment,
                sandbox: pagBankSandbox,
                simulationMode: pagBankSimulationMode,
                url: pagBankUrl
            });
        }

        // Garantir que sejam booleanos no JavaScript
        (function () {
            window.pagBankSandbox = pagBankSandbox;
            window.pagBankSimulationMode = false; // Forçando modo de simulação desativado
            window.pagBankUrl = pagBankUrl;
            window.pagBankEnvironment = pagBankEnvironment;

            if (window.debug) {
                debug.log('PagBank Config (after conversion):', {
                    sandbox: window.pagBankSandbox,
                    simulation: window.pagBankSimulationMode,
                    url: pagBankUrl,
                    token: pagBankToken ? 'Configurado' : 'Não configurado',
                    env: {
                        PAGBANK_ENVIRONMENT: pagBankEnvironment
                    }
                });
            }

            // Validar configurações de pagamento
            if (window.debug) {
                debug.log('Payment Config:', paymentConfig);
            }
            window.paymentConfig = paymentConfig;

            // Validar se pelo menos uma forma de pagamento está habilitada
            const pixEnabled = paymentConfig.pix_enabled !== false;
            const cardEnabled = paymentConfig.card_enabled !== false;
            const freeEnabled = paymentConfig.free_enabled !== false;

            if (!pixEnabled && !cardEnabled) {
                if (window.debug) {
                    debug.error('ATENÇÃO: Nenhuma forma de pagamento está habilitada!');
                }
            }

            // Aplicar seleção automática se apenas uma forma de pagamento estiver disponível
            if (paymentConfig.auto_select_single && ((pixEnabled && !cardEnabled) || (!pixEnabled && cardEnabled))) {
                if (window.debug) {
                    debug.log('Apenas uma forma de pagamento habilitada - aplicando seleção automática');
                }
            }
        })();
</script>
