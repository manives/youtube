<script>
    $(document).ready(function() {
        // Inicializar progresso
        updateProgress(1);

        // Validar CPF
        function validarCPF(cpf) {
            cpf = cpf.replace(/[^\d]/g, '');
            
            if (cpf.length !== 11) return false;
            
            // Verificar dígitos repetidos
            if (/^(\d)\1+$/.test(cpf)) return false;
            
            // Validar dígitos verificadores
            let soma = 0;
            for (let i = 0; i < 9; i++) {
                soma += parseInt(cpf.charAt(i)) * (10 - i);
            }
            let resto = 11 - (soma % 11);
            let dv1 = resto > 9 ? 0 : resto;
            
            soma = 0;
            for (let i = 0; i < 10; i++) {
                soma += parseInt(cpf.charAt(i)) * (11 - i);
            }
            resto = 11 - (soma % 11);
            let dv2 = resto > 9 ? 0 : resto;
            
            return dv1 === parseInt(cpf.charAt(9)) && dv2 === parseInt(cpf.charAt(10));
        }

        // Validar e-mail
        function validarEmail(email) {
            const re = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
            return re.test(email);
        }

        // Validar data de nascimento
        function validarDataNascimento(data) {
            const hoje = new Date();
            const dataNascimento = new Date(data);
            const idade = hoje.getFullYear() - dataNascimento.getFullYear();
            
            return idade >= 18 && idade <= 120;
        }

        // Validar CEP
        function validarCEP(cep) {
            cep = cep.replace(/[^\d]/g, '');
            return cep.length === 8;
        }

        // Validar campos obrigatórios do step atual
        function validarStep(step) {
            const $step = $(`#step${step}`);
            let valido = true;

            // Validar campos obrigatórios
            $step.find('input[required], select[required], textarea[required]').each(function() {
                if (!$(this).val()) {
                    $(this).addClass('is-invalid');
                    valido = false;
                } else {
                    $(this).removeClass('is-invalid');
                }
            });

            // Validações específicas por step
            switch(step) {
                case 1: // Dados do Compositor
                    if (!validarCPF($('#cpf').val())) {
                        $('#cpf').addClass('is-invalid');
                        valido = false;
                    }
                    if (!validarEmail($('#email').val())) {
                        $('#email').addClass('is-invalid');
                        valido = false;
                    }
                    if ($('#data_nascimento').val() && !validarDataNascimento($('#data_nascimento').val())) {
                        $('#data_nascimento').addClass('is-invalid');
                        valido = false;
                    }
                    break;

                case 2: // Endereço do Compositor
                    if (!validarCEP($('#cep').val())) {
                        $('#cep').addClass('is-invalid');
                        valido = false;
                    }
                    break;

                case 3: // Dados do Artista
                    if (!validarCPF($('#artista_cpf').val())) {
                        $('#artista_cpf').addClass('is-invalid');
                        valido = false;
                    }
                    if (!validarEmail($('#artista_email').val())) {
                        $('#artista_email').addClass('is-invalid');
                        valido = false;
                    }
                    if ($('#artista_data_nascimento').val() && !validarDataNascimento($('#artista_data_nascimento').val())) {
                        $('#artista_data_nascimento').addClass('is-invalid');
                        valido = false;
                    }
                    break;

                case 4: // Endereço do Artista
                    if (!validarCEP($('#artista_cep').val())) {
                        $('#artista_cep').addClass('is-invalid');
                        valido = false;
                    }
                    break;

                case 5: // Dados da Obra
                    if ($('#tipo_liberacao').val() === 'com_onus' && !$('#valor_onus').val()) {
                        $('#valor_onus').addClass('is-invalid');
                        valido = false;
                    }
                    break;

                case 6: // Compositores
                    const totalPercentual = calcularTotalPercentual();
                    if (totalPercentual > 100) {
                        Swal.fire({
                            icon: 'error',
                            title: 'Erro na divisão',
                            text: 'O total dos percentuais não pode exceder 100%.'
                        });
                        valido = false;
                    }
                    break;

                case 8: // Anexos
                    const arquivosValidos = validarArquivos();
                    if (!arquivosValidos) {
                        valido = false;
                    }
                    break;

                case 9: // Revisão
                    if (!$('#confirma_revisao').is(':checked')) {
                        $('#confirma_revisao').addClass('is-invalid');
                        valido = false;
                    }
                    break;
            }

            return valido;
        }

        // Calcular total de percentuais dos compositores
        function calcularTotalPercentual() {
            let total = 0;
            $('#compositores_existentes .compositor-item').each(function() {
                total += parseFloat($(this).data('percentual') || 0);
            });
            return total;
        }

        // Validar arquivos anexados
        function validarArquivos() {
            let valido = true;
            const arquivosPermitidos = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'];
            const tamanhoMaximo = 5 * 1024 * 1024; // 5MB

            $('input[type="file"]').each(function() {
                if (this.files.length > 0) {
                    Array.from(this.files).forEach(file => {
                        if (!arquivosPermitidos.includes(file.type)) {
                            $(this).addClass('is-invalid');
                            Swal.fire({
                                icon: 'error',
                                title: 'Arquivo inválido',
                                text: `O arquivo ${file.name} não é do tipo permitido.`
                            });
                            valido = false;
                        }
                        if (file.size > tamanhoMaximo) {
                            $(this).addClass('is-invalid');
                            Swal.fire({
                                icon: 'error',
                                title: 'Arquivo muito grande',
                                text: `O arquivo ${file.name} excede o tamanho máximo de 5MB.`
                            });
                            valido = false;
                        }
                    });
                }
            });

            return valido;
        }

        // Eventos de validação em tempo real
        $('input, select, textarea').on('input change', function() {
            if ($(this).val()) {
                $(this).removeClass('is-invalid');
            }
        });

        // Validar ao mudar de step
        $('.next').on('click', function() {
            const currentStep = $(this).closest('.form-section').attr('id').replace('step', '');
            if (validarStep(currentStep)) {
                // Lógica para avançar ao próximo step
                const nextStep = parseInt(currentStep) + 1;
                $(this).closest('.form-section').hide();
                $(`#step${nextStep}`).show();
                updateProgress(nextStep);
            }
        });

        // Voltar ao step anterior
        $('.prev').on('click', function() {
            const currentStep = $(this).closest('.form-section').attr('id').replace('step', '');
            const prevStep = parseInt(currentStep) - 1;
            $(this).closest('.form-section').hide();
            $(`#step${prevStep}`).show();
            updateProgress(prevStep);
        });

        // Validar antes de prosseguir para pagamento
        $('#btn-confirmar-revisao').on('click', function() {
            if (validarStep(9)) {
                $('#step9').hide();
                $('#step10').show();
                updateProgress(10);
            }
        });

        // Função para atualizar a barra de progresso
        function updateProgress(step) {
            const totalSteps = 10;
            const progress = ((step - 1) / (totalSteps - 1)) * 100;
            $('.steps-progress-bar').css('width', progress + '%');

            // Atualizar estado dos círculos de etapa
            $('.step').removeClass('active completed');
            for (let i = 1; i <= totalSteps; i++) {
                if (i < step) {
                    $(`.step:nth-child(${i})`).addClass('completed');
                } else if (i === step) {
                    $(`.step:nth-child(${i})`).addClass('active');
                }
            }
        }
    });
</script> 