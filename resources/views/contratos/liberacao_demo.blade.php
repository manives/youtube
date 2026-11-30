<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Contrato de Licenciamento - DEMO</title>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            font-family: Arial, sans-serif;
            line-height: 140%;
        @if(!str_contains(request()->getHost(), 'liberafacil'))
            background-image: url('{{ public_path("images/textura-papel.png") }}');
            background-repeat: repeat;
        @endif
        }
        
        @page {
            header: page-header;
            footer: page-footer;
        }

        h1 {
            text-align: center;
            font-size: 22px;
            margin-bottom: 20px;
            font-weight: bold;
            text-transform: uppercase;
        }

        .composer-name, .destaque, .artista-destaque, .campo-destaque { font-weight: bold; }

        .secao-titulo {
            font-size: 18px;
            font-weight: bold;
            margin-top: 30px;
            margin-bottom: 10px;
            text-transform: uppercase;
        }

        p { margin: 6px 0; text-align: justify; font-size: 13px; }

        .artista-info, .responsavel-info {
            font-size: 13px;
            margin-top: 8px;
            margin-bottom: 8px;
            line-height: 140%;
        }

        .demo-box {
            border: 2px solid #4285f4;
            border-radius: 12px;
            padding: 22px;
            margin: 20px auto;
            background-color: white;
            text-align: center;
        }

        .demo-title {
            font-size: 18px;
            color: #4285f4;
            margin-bottom: 12px;
            font-weight: bold;
        }

        .demo-content { text-align: left; line-height: 120%; }
        .demo-content p { margin-bottom: 6px; font-size: 14px; }
        .demo-list { text-align: left; margin: 6px 0; padding-left: 28px; }
        .demo-list li { margin-bottom: 3px; font-size: 14px; }
    </style>
</head>
<body>

    @if(!str_contains(request()->getHost(), 'liberafacil'))
    <htmlpageheader name="page-header">
        <div style="text-align: center;">
            <img src="{{ public_path('images/cabecalho.svg') }}" style="width: 100%; margin: 0; padding: 0;">
        </div>
    </htmlpageheader>

    <htmlpagefooter name="page-footer">
        <div style="text-align: center; line-height: 0px; margin-bottom: -5px;">
            <img src="{{ public_path('images/rodape.svg') }}" style="width: 100%; margin: 0; padding: 0;">
        </div>
    </htmlpagefooter>

    <sethtmlpageheader name="page-header" value="on" show-this-page="1" />
    <sethtmlpagefooter name="page-footer" value="on" />
    
    <watermarkimage src="{{ public_path('images/timbragem.svg') }}" alpha="1" size="D" position="P" />
    @endif

    <div class="container" style="position: relative; max-width: 800px; margin: 0 auto; padding: 0 50px 20px 50px;">
        <h1 style="margin-top: 10px;">INSTRUMENTO DE AUTORIZAÇÃO PARA INCLUSÃO<br>EM FONOGRAMA DE OBRA LÍTERO-MUSICAL</h1>

    @php
        $rawCedenteDoc = preg_replace('/\D/', '', $cedente['cpf'] ?? ($cedente['cnpj'] ?? ''));
        $isCedenteCnpj = strlen($rawCedenteDoc) === 14 || !empty($cedente['is_pj']) || !empty($used_editora_contract);
        $cedenteDocFormatado = $isCedenteCnpj && strlen($rawCedenteDoc) === 14
            ? preg_replace('/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/', '$1.$2.$3/$4-$5', $rawCedenteDoc)
            : (strlen($rawCedenteDoc) === 11 ? preg_replace('/(\d{3})(\d{3})(\d{3})(\d{2})/', '$1.$2.$3-$4', $rawCedenteDoc) : ($cedente['cpf'] ?? ''));
        $cedenteDocLabel = $isCedenteCnpj ? 'CNPJ nº' : 'CPF nº';
        $cedenteTitulo = $isCedenteCnpj ? 'IDENTIFICAÇÃO DO CEDENTE (EDITORA):' : 'IDENTIFICAÇÃO DO CEDENTE (COMPOSITOR):';
    @endphp

    <div class="contrato-principal">
        <p class="secao-titulo">{{ $cedenteTitulo }}</p>

        <p>
            <span class="composer-name">{{ ucwords(strtolower($cedente['nome']), " \t\r\n\f\v-") }}</span>@if(!empty($cedente['artistico']) && $cedente['artistico'] !== $cedente['nome']), pseudônimo artístico <span class="campo-destaque">{{ $cedente['artistico'] }}</span>@endif, {{ $isCedenteCnpj ? 'pessoa jurídica de direito privado' : 'brasileiro(a)' }},
            @if(!empty($cedente['rg']))RG nº <span class="campo-destaque">{{ $cedente['rg'] }}</span>@if(!empty($cedente['org_expeditor'])), Órgão Expedidor: <span class="campo-destaque">{{ $cedente['org_expeditor'] }}</span>@endif, @endif @if(!empty($cedente['cpf']) || !empty($cedente['cnpj'])){{ $cedenteDocLabel }} <span class="campo-destaque">{{ $cedenteDocFormatado }}</span>, @endif @if(!empty($cedente['data_nascimento']))nascido(a) em <span class="campo-destaque">{{ date('d/m/Y', strtotime($cedente['data_nascimento'])) }}</span>, @endif
            @php
                $telefoneTexto = '';
                if (!empty($cedente['telefone']) && !empty($cedente['whatsapp']) && $cedente['telefone'] == $cedente['whatsapp']) {
                    $telefoneTexto = ', telefone(whatsapp): <span class="campo-destaque">' . $cedente['telefone'] . '</span>';
                } elseif (!empty($cedente['telefone'])) {
                    $telefoneTexto = ', telefone: <span class="campo-destaque">' . $cedente['telefone'] . '</span>';
                }
                if (!empty($cedente['whatsapp']) && $cedente['telefone'] != $cedente['whatsapp']) {
                    $telefoneTexto .= ', whatsapp: <span class="campo-destaque">' . $cedente['whatsapp'] . '</span>';
                }
                $emailTexto  = !empty($cedente['email'])         ? ', e-mail: <span class="campo-destaque">'       . $cedente['email']        . '</span>' : '';
                $redesTexto  = !empty($cedente['redes_sociais']) ? ', redes sociais: <span class="campo-destaque">' . $cedente['redes_sociais'] . '</span>' : '';
            @endphp
            residente e domiciliado(a) em <span class="campo-destaque">{{ $cedente['endereco'] ?? ($cedente['logradouro'] . ', ' . $cedente['numero'] . ', ' . $cedente['bairro']) }}</span>, CEP: <span class="campo-destaque">{{ $cedente['cep'] }}</span>{!! $emailTexto !!}{!! $telefoneTexto !!}{!! $redesTexto !!}.
        </p>

        <p class="secao-titulo">ARTISTA QUE IRÁ GRAVAR A OBRA:</p>

        <p class="artista-info">
            <span class="artista-destaque">{{ strtoupper($artista['nome'] ?? '') }}</span>, pseudônimo artístico <span class="artista-destaque">{{ $artista['artistico'] ?? '' }}</span>, brasileiro(a), inscrito(a) no CPF nº <span class="artista-destaque">{{ $artista['cpf'] ?? '' }}</span>@if(!empty($artista['nascimento'])), nascido(a) em <span class="artista-destaque">{{ $artista['nascimento'] }}</span>@endif,
            residente e domiciliado(a) na <span class="artista-destaque">
            @if(!empty($artista['logradouro'])){{ $artista['logradouro'] }}{{ !empty($artista['numero']) ? ', ' . $artista['numero'] : '' }}{{ !empty($artista['complemento']) ? ', ' . $artista['complemento'] : '' }}{{ !empty($artista['bairro']) ? ', ' . $artista['bairro'] : '' }}@else{{ $artista['endereco'] ?? 'Endereço não informado' }}@endif</span>, {{ $artista['cidade'] ?? 'Salvador' }}/{{ $artista['uf'] ?? $artista['estado'] ?? 'BA' }}, CEP: <span class="artista-destaque">{{ $artista['cep'] ?? '' }}</span>@if(!empty($artista['email'])), e-mail: <span class="artista-destaque">{{ $artista['email'] }}</span>@endif, telefone: <span class="artista-destaque">{{ $artista['telefone'] ?? '' }}</span>@if(isset($artistaEResponsavel) && $artistaEResponsavel), doravante designado <span class="artista-destaque">RESPONSÁVEL</span>@endif.
        </p>

        @if(isset($artistaEResponsavel) && !$artistaEResponsavel && isset($responsavel))
        <p class="secao-titulo">RESPONSÁVEL PELO LICENCIAMENTO DA OBRA:</p>

        @php
            $responsavelDoc = preg_replace('/[^0-9]/', '', $responsavel['cpf'] ?? '');
            $isResponsavelPJ = strlen($responsavelDoc) > 11;
        @endphp

        @if($isResponsavelPJ)
        <p class="responsavel-info">
            <span class="artista-destaque">{{ mb_strtoupper($responsavel['nome_completo'] ?? $responsavel['razao_social'] ?? '', 'UTF-8') }}</span>, pessoa jurídica de direito privado, inscrita no CNPJ sob o nº <span class="artista-destaque">{{ $responsavel['cpf'] ?? '' }}</span>, com sede na <span class="artista-destaque">
            @if(!empty($responsavel['logradouro'])){{ $responsavel['logradouro'] }}{{ !empty($responsavel['numero']) ? ', ' . $responsavel['numero'] : '' }}{{ !empty($responsavel['complemento']) ? ', ' . $responsavel['complemento'] : '' }}{{ !empty($responsavel['bairro']) ? ', ' . $responsavel['bairro'] : '' }}@else{{ $responsavel['endereco'] ?? 'Endereço não informado' }}@endif</span>, {{ $responsavel['cidade'] ?? 'Salvador' }}/{{ $responsavel['estado'] ?? $responsavel['uf'] ?? 'BA' }}, CEP: <span class="artista-destaque">{{ $responsavel['cep'] ?? '' }}</span>@if(!empty($responsavel['email'])), e-mail: <span class="artista-destaque">{{ $responsavel['email'] }}</span>@endif, telefone: <span class="artista-destaque">{{ $responsavel['telefone'] ?? '' }}</span>, doravante designado <span class="artista-destaque">RESPONSÁVEL</span>.
        </p>
        @else
        <p class="responsavel-info">
            <span class="artista-destaque">{{ mb_strtoupper($responsavel['nome_completo'] ?? '', 'UTF-8') }}</span>, brasileiro(a), inscrito(a) no CPF nº <span class="artista-destaque">{{ $responsavel['cpf'] ?? '' }}</span>@if(!empty($responsavel['data_nascimento'])), nascido(a) em <span class="artista-destaque">{{ $responsavel['data_nascimento'] }}</span>@endif,
            residente e domiciliado(a) na <span class="artista-destaque">
            @if(!empty($responsavel['logradouro'])){{ $responsavel['logradouro'] }}{{ !empty($responsavel['numero']) ? ', ' . $responsavel['numero'] : '' }}{{ !empty($responsavel['complemento']) ? ', ' . $responsavel['complemento'] : '' }}{{ !empty($responsavel['bairro']) ? ', ' . $responsavel['bairro'] : '' }}@else{{ $responsavel['endereco'] ?? 'Endereço não informado' }}@endif</span>, {{ $responsavel['cidade'] ?? 'Salvador' }}/{{ $responsavel['estado'] ?? $responsavel['uf'] ?? 'BA' }}, CEP: <span class="artista-destaque">{{ $responsavel['cep'] ?? '' }}</span>@if(!empty($responsavel['email'])), e-mail: <span class="artista-destaque">{{ $responsavel['email'] }}</span>@endif, telefone: <span class="artista-destaque">{{ $responsavel['telefone'] ?? '' }}</span>, doravante designado <span class="artista-destaque">RESPONSÁVEL</span>.
        </p>
        @endif
        @endif

        <p style="margin-top: 15px;">
            @php
                $valorOnusDisplay = '';
                if (strpos($obra['tipoLiberacao'], 'com ônus') !== false) {
                    if (!empty($obra['valorOnus']) && $obra['valorOnus'] != '0,00') {
                        $valorOnusDisplay = ' - R$ ' . $obra['valorOnus'];
                    } elseif (!empty($obra['valor']) && $obra['valor'] != '0,00') {
                        $valorOnusDisplay = ' - R$ ' . $obra['valor'];
                    }
                }
            @endphp
            Fica autorizado a, <span class="artista-destaque">{{ $artista['artistaCompleto'] ?? $artista['nome'] }}</span>, fazer a gravação da obra musical <span class="artista-destaque">{{ $obra['tituloMusica'] ?? $obra['titulo'] }}</span>, Licenciamento <span class="artista-destaque">{{ $obra['tipoLiberacao'] }}{{ $valorOnusDisplay }}</span>, para a exploração comercial fonográfica no Brasil e/ou exterior.
            A presente autorização refere-se a <span class="artista-destaque">{{ $obra['percentualCedido'] ?? $obra['percentual'] ?? $cedente['percentual_cedente_principal'] ?? '100' }}%</span> do(s) direito(s) do cedente <span class="artista-destaque">{{ $cedente['artistico'] }}</span>, nos termos que segue:
        </p>
    </div>

    <div class="demo-box">
        <div class="demo-title">VERSÃO DE DEMONSTRAÇÃO</div>
        <div class="demo-content">
            <p>Este é um <strong>documento de demonstração</strong> gerado pelo sistema Compositor Top. O contrato na íntegra será disponibilizado após a confirmação do pagamento.</p>
            <p>A versão completa do documento incluirá:</p>
            <ul class="demo-list">
                <li>Todas as cláusulas e condições do contrato de licenciamento</li>
                <li>Letra completa da obra musical</li>
                <li>Campos para assinaturas</li>
                <li>Possibilidade de download e impressão</li>
                <li>Envio automático para o e-mail cadastrado</li>
            </ul>
            <p>Para obter a versão completa, finalize o processo de geração do contrato realizando o pagamento da taxa de processamento.</p>
        </div>
    </div>

    </div>
</body>
</html>
