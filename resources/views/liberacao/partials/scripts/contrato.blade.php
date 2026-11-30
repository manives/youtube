<script>
    // Função para formatar os dados do contrato
    function formatarDadosContrato() {
        const dadosContrato = {
            compositor: {
                nome: $('#nome_completo').val(),
                nomeArtistico: $('#nome_artistico').val(),
                cpf: $('#cpf').val(),
                email: $('#email').val(),
                telefone: $('#telefone').val(),
                dataNascimento: $('#data_nascimento').val(),
                endereco: {
                    logradouro: $('#logradouro').val(),
                    numero: $('#numero').val(),
                    bairro: $('#bairro').val(),
                    cidade: $('#cidade').val(),
                    estado: $('#estado').val(),
                    cep: $('#cep').val()
                }
            },
            artista: {
                nome: $('#artista_nome_completo').val(),
                nomeArtistico: $('#artista_nome_artistico').val(),
                cpf: $('#artista_cpf').val(),
                email: $('#artista_email').val(),
                telefone: $('#artista_telefone').val(),
                dataNascimento: $('#artista_data_nascimento').val(),
                endereco: {
                    logradouro: $('#artista_logradouro').val(),
                    numero: $('#artista_numero').val(),
                    bairro: $('#artista_bairro').val(),
                    cidade: $('#artista_cidade').val(),
                    estado: $('#artista_estado').val(),
                    cep: $('#artista_cep').val()
                }
            },
            obra: {
                titulo: $('#titulo_musica').val(),
                tipoLiberacao: $('#tipo_liberacao').val(),
                valorOnus: $('#valor_onus').val(),
                formatoDisponibilidade: $('#formato_disponibilidade').val(),
                vigenciaLiberacao: $('#vigencia_liberacao').val(),
                letra: $('#letra_musica').val()
            },
            compositores: getCompositores(),
            clausulas: getClausulas()
        };

        return dadosContrato;
    }

    // Função para obter a lista de compositores
    function getCompositores() {
        const compositores = [];
        $('#compositores_existentes .compositor-item').each(function() {
            const compositor = {
                nome: $(this).data('nome'),
                cpf: $(this).data('cpf'),
                email: $(this).data('email'),
                percentual: $(this).data('percentual')
            };
            compositores.push(compositor);
        });
        return compositores;
    }

    // Função para obter a lista de cláusulas
    function getClausulas() {
        const clausulas = [];
        $('#clausulas_existentes .clausula-item').each(function() {
            clausulas.push($(this).data('texto'));
        });
        return clausulas;
    }

    // Função para preencher a revisão do contrato
    function preencherRevisaoContrato() {
        const dados = formatarDadosContrato();
        
        // Dados do Compositor
        $('#review_compositor').html(`
            <p><strong>Nome:</strong> ${dados.compositor.nome}</p>
            <p><strong>Nome Artístico:</strong> ${dados.compositor.nomeArtistico || '-'}</p>
            <p><strong>CPF:</strong> ${dados.compositor.cpf}</p>
            <p><strong>E-mail:</strong> ${dados.compositor.email}</p>
            <p><strong>Telefone:</strong> ${dados.compositor.telefone}</p>
            <p><strong>Endereço:</strong> ${dados.compositor.endereco.logradouro}, ${dados.compositor.endereco.numero}</p>
            <p><strong>Bairro:</strong> ${dados.compositor.endereco.bairro}</p>
            <p><strong>Cidade/Estado:</strong> ${dados.compositor.endereco.cidade}/${dados.compositor.endereco.estado}</p>
            <p><strong>CEP:</strong> ${dados.compositor.endereco.cep}</p>
        `);

        // Dados do Artista
        $('#review_artista').html(`
            <p><strong>Nome:</strong> ${dados.artista.nome}</p>
            <p><strong>Nome Artístico:</strong> ${dados.artista.nomeArtistico || '-'}</p>
            <p><strong>CPF:</strong> ${dados.artista.cpf}</p>
            <p><strong>E-mail:</strong> ${dados.artista.email}</p>
            <p><strong>Telefone:</strong> ${dados.artista.telefone}</p>
            <p><strong>Endereço:</strong> ${dados.artista.endereco.logradouro}, ${dados.artista.endereco.numero}</p>
            <p><strong>Bairro:</strong> ${dados.artista.endereco.bairro}</p>
            <p><strong>Cidade/Estado:</strong> ${dados.artista.endereco.cidade}/${dados.artista.endereco.estado}</p>
            <p><strong>CEP:</strong> ${dados.artista.endereco.cep}</p>
        `);

        // Dados da Obra
        $('#review_obra').html(`
            <p><strong>Título:</strong> ${dados.obra.titulo}</p>
            <p><strong>Tipo de Licenciamento:</strong> ${dados.obra.tipoLiberacao === 'sem_onus' ? 'Sem Ônus' : 'Com Ônus'}</p>
            ${dados.obra.tipoLiberacao === 'com_onus' ? `<p><strong>Valor do Ônus:</strong> R$ ${dados.obra.valorOnus}</p>` : ''}
            <p><strong>Formato:</strong> ${dados.obra.formatoDisponibilidade}</p>
            <p><strong>Vigência:</strong> ${dados.obra.vigenciaLiberacao} meses</p>
            <p><strong>Letra da Música:</strong></p>
            <pre class="border p-2 bg-light">${dados.obra.letra}</pre>
        `);

        // Compositores Adicionais
        const compositoresHtml = dados.compositores.map(comp => `
            <div class="border-bottom pb-2 mb-2">
                <p><strong>Nome:</strong> ${comp.nome}</p>
                <p><strong>CPF:</strong> ${comp.cpf}</p>
                <p><strong>E-mail:</strong> ${comp.email}</p>
                <p><strong>Percentual:</strong> ${comp.percentual}%</p>
            </div>
        `).join('');
        $('#review_compositores').html(compositoresHtml || '<p>Nenhum compositor adicional.</p>');

        // Cláusulas Adicionais
        const clausulasHtml = dados.clausulas.map((clausula, index) => `
            <div class="border-bottom pb-2 mb-2">
                <p><strong>Cláusula ${index + 1}:</strong></p>
                <p>${clausula}</p>
            </div>
        `).join('');
        $('#review_clausulas').html(clausulasHtml || '<p>Nenhuma cláusula adicional.</p>');
    }

    // Evento para download do contrato
    $('#btn-download-contrato').on('click', function() {
        const dados = formatarDadosContrato();
        
        // Fazer requisição para gerar o contrato
        $.ajax({
            url: '/api/contratos/gerar',
            method: 'POST',
            data: dados,
            success: function(response) {
                // Criar link temporário para download
                const link = document.createElement('a');
                link.href = response.url;
                link.download = `contrato_${dados.obra.titulo.toLowerCase().replace(/\s+/g, '_')}.pdf`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
            },
            error: function(xhr) {
                Swal.fire({
                    icon: 'error',
                    title: 'Erro ao gerar contrato',
                    text: 'Por favor, tente novamente ou entre em contato com o suporte.'
                });
            }
        });
    });

    // Evento para novo licenciamento
    $('#btn-nova-liberacao').on('click', function() {
        window.location.reload();
    });
</script> 