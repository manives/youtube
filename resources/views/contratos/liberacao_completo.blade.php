<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Contrato de Licenciamento de Fonograma - DEMONSTRAÇÃO</title>
    <!-- Removido código de depuração para economizar memória -->
    <style>
        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }
        html, body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            margin: 0 !important;
            padding: 0 !important;
            @if(empty($is_liberafacil) && !request()->has('legacy'))
            background-image: url('{{ public_path('images/textura-papel.png') }}');
            background-repeat: repeat;
            background-position: top left;
            background-attachment: fixed;
            @endif
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
        }
        @page {
            header: html_page-header;
            footer: html_page-footer;
            @if(empty($is_liberafacil) && !request()->has('legacy'))
            background-image: url('{{ public_path('images/textura-papel.png') }}');
            background-image-resize: 0;
            @endif
        }
        
        .container { position: relative; max-width: 800px; margin: 0 auto; padding: 0 50px 20px 50px; }
        h1 {
            text-align: center;
            font-size: 24px;
            margin-bottom: 15px;
            font-weight: bold;
            text-transform: uppercase;
            margin-top: 10px;
        }
        .composer-name {
            font-weight: bold;
            text-transform: uppercase;
        }

        /* Controle para exibição na página - removido page-break-after */
        .first-page-content {
            page-break-inside: avoid;
        }

        @media screen {
            /* Manteve as outras regras de screen, se houver, ou apenas vazia. Mas a watermark agora sempre aparece! */
        }

        @media print {
            /* CORREÇÃO: Removida classe page-break que causava quebras desnecessárias */
            .no-break-before {
                page-break-before: avoid !important;
            }
            .no-break-inside {
                page-break-inside: avoid !important;
            }
            .letra-pagina {
                page-break-before: auto !important;
                break-before: auto !important;
            }
            body {
                padding: 0;
                margin: 0;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
            }
            .container { position: relative; max-width: 800px; margin: 0 auto; padding: 0 50px 20px 50px; }

            /* Otimizações para evitar quebras de página */
            p, div {
                orphans: 3;
                widows: 3;
            }
        }

        /* =============================================
           TÉCNICA THEAD/TFOOT para Puppeteer
        ============================================= */
        .page-layout {
            width: 100%;
            border-collapse: collapse;
        }
        .page-layout thead { display: table-header-group; }
        .page-layout tfoot { display: table-footer-group; }
        .fixed-footer {
            position: fixed;
            bottom: -3px;
            left: -2px; /* Ampliado para cobrir a linha branca */
            width: calc(100% + 4px); /* Ampliado para cobrir a linha branca */
            z-index: -1; /* Fica atrás do texto, agindo como background */
            pointer-events: none;
            line-height: 0;
            font-size: 0;
        }
        .fixed-footer svg {
            width: 100%;
            height: auto;
            display: block;
        }
        .header-td {
            @if(empty($is_liberafacil))
            padding-bottom: 40px; /* Respiro extra abaixo do cabeçalho em todas as páginas */
            @endif
        }
        .header-td svg {
            width: 100%;
            height: auto;
            display: block;
        }
        .content-td {
            padding: @if(!empty($is_liberafacil)) 20px 40px @else 0 40px @endif;
            vertical-align: top;
            position: relative;
        }

        /* Centraliza o bloco de assinatura digital quando está sozinho na página */
        .content-td:has(.signature-section:only-child),
        .content-td:has(.container:only-child > .signature-section:only-child) {
            vertical-align: middle;
        }
        .signature-section {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 0;
        }

        /* WATERMARK LAYER — 100% fixed div: watermark (center) + rodapé (bottom) */
        /* Usa left/right/bottom negativos para evitar subpixel gap no rodapé */
        .watermark-layer {
            position: fixed;
            top: -10px;
            left: -10px;
            right: -10px;
            bottom: -10px;
            z-index: 1000;
            pointer-events: none;
            @if(empty($is_liberafacil))
            background-image:
                url('{{ public_path('images/timbragem.svg') }}'),
                url('{{ public_path('images/rodape.svg') }}');
            background-repeat: no-repeat, no-repeat;
            background-position: center center, bottom center;
            background-size: auto, calc(100% + 20px) auto;
            @endif
        }

        .letra-box {
            line-height: 1.6; /* Aumentando o espaçamento entre linhas */
            font-size: 14px;
            width: 100%;
            text-align: left;
            margin-bottom: 20px;
            margin-top: 0;
            page-break-before: auto; /* Permitir quebra natural */
            column-count: 2;
            column-gap: 40px;
        }

        .assinatura-container {
            margin-top: 40px; /* Reduzindo espaço antes da assinatura */
            margin-bottom: 30px; /* Reduzindo espaço após assinatura */
            text-align: center;
            position: relative;
            clear: both;
            page-break-inside: avoid; /* Garantir que a assinatura não seja quebrada */
        }

        .assinatura-linha {
            width: 70%;
            margin: 5px auto 5px auto;
            border-bottom: 1px solid #000;
        }

        .timestamp {
            font-size: 14px;
            margin-bottom: 60px; /* Reduzindo */
            text-align: center;
        }

        .secao-titulo {
            font-size: 18px;
            font-weight: bold;
            margin-top: 40px;
            margin-bottom: 10px;
            text-transform: uppercase;
            page-break-after: avoid; /* Evitar quebra de página após título */
        }

        .info-geral-title {
            font-size: 18px;
            font-weight: bold;
            text-transform: uppercase;
            margin-top: 30px;
            margin-bottom: 10px; /* Reduzindo */
            page-break-after: avoid; /* Evitar quebra de página após título */
        }

        .destaque {
            font-weight: bold;
        }

        p {
            margin: 8px 0; /* Aumentando ligeiramente a margem */
            text-align: justify;
            font-size: 14px;
            line-height: 1.6; /* Aumentando o espaçamento entre linhas dos parágrafos */
            orphans: 3; /* Mínimo de 3 linhas no fim da página */
            widows: 3; /* Mínimo de 3 linhas no início da página */
        }

        .artista-info {
            font-size: 14px;
            margin-top: 8px;
            margin-bottom: 8px;
            line-height: 1.6; /* Aumentando o espaçamento entre linhas */
            page-break-inside: avoid; /* Evitar quebra no meio das informações do artista */
        }

        .artista-destaque {
            font-weight: bold;
        }

        .clausula-item {
            margin: 8px 0; /* Reduzindo */
            padding-left: 25px;
            padding-right: 10px;
            position: relative;
            text-align: justify;
            orphans: 3; /* Mínimo de 3 linhas no fim da página */
            widows: 3; /* Mínimo de 3 linhas no início da página */
        }

        .campo-destaque {
            font-weight: bold;
        }

        .clausula-adicional {
            margin: 8px 0; /* Reduzindo */
            padding-left: 25px;
            padding-right: 10px;
            text-align: justify;
            page-break-inside: avoid; /* Evitar quebra no meio de cláusulas adicionais */
        }

        .info-item {
            margin-bottom: 6px; /* Reduzindo */
            page-break-inside: avoid; /* Evitar quebra no meio de itens de informação */
        }

        .assinatura-nome {
            text-align: center;
            margin-bottom: 2px;
            margin-top: 2px;
            font-weight: bold;
        }

        .assinatura-endereco {
            font-size: 11px;
            margin-top: 2px;
            text-align: center;
            color: #666;
            line-height: 1.2;
        }

        .letra-obra-titulo {
            font-size: 18px;
            font-weight: bold;
            margin-top: 0px;
            margin-bottom: 0px;
            text-transform: uppercase;
            page-break-after: avoid; /* Evitar quebra após o título da letra */
        }

        /* Espaçamento maior entre parágrafos apenas na Página 2 (cláusulas e condições) */
        .pagina2 p {
            margin: 10px 0; /* +2px em relação ao padrão de 8px */
        }

        .pagina-final {
            margin-bottom: 30px; /* Reduzindo */
            clear: both;
            page-break-before: auto;
        }

        .letra-tabela {
            width: 100%;
            margin-bottom: 15px; /* Reduzindo */
            font-size: 14px;
        }

        .letra-paragrafo {
            margin: 0 0 5px 0; /* Reduzindo */
            text-align: left;
        }

        .letra-titulo {
            font-weight: bold;
            margin-top: 10px; /* Reduzindo */
            margin-bottom: 4px; /* Reduzindo */
            page-break-after: avoid; /* Evitar quebra após o título da letra */
        }

        .data-assinatura {
            text-align: center;
            margin-top: 8px; /* Reduzindo */
            margin-bottom: 8px; /* Reduzindo */
            page-break-inside: avoid;
        }

        .data-contrato {
            margin-bottom: 15px; /* Reduzindo */
        }

        /* Estilo específico para área de informações gerais do produto */
        .info-gerais-area {
            line-height: 1.4; /* Aumentando o espaçamento entre linhas na área de informações gerais */
            page-break-inside: avoid; /* CORREÇÃO: Evitar quebra no meio das informações gerais */
        }

        .info-gerais-area .info-item {
            margin-bottom: 3px;
        }

        .info-gerais-area p {
            margin: 3px 0;
        }

        /* Estilos para manter o fluxo de texto e evitar quebras desnecessárias */
        .texto-continuo {
            page-break-inside: auto;
            break-inside: auto;
        }

        /* Ajuste para evitar espaços em branco */
        .compact-section { margin-top: 10px; margin-bottom: 10px; }
        .no-bottom-space { margin-bottom: 0 !important; padding-bottom: 0 !important; }
        .no-top-space { margin-top: 0 !important; padding-top: 0 !important; }

        /* Prevenção de páginas em branco no meio do documento */
        .letra-obra {
            page-break-before: auto !important;
            page-break-after: auto !important;
            page-break-inside: auto !important;
        }
    </style>
</head>
<body>

    @if(empty($is_liberafacil) && !request()->has('legacy'))
    <htmlpageheader name="page-header">
        <div style="text-align: center; margin: 0; padding: 0; width: 100%;">
            <img src="{{ public_path('images/cabecalho.svg') }}" style="width: 100%; margin: 0; padding: 0;">
        </div>
    </htmlpageheader>

    <htmlpagefooter name="page-footer">
        <div style="text-align: center; margin: 0; padding: 0; width: 100%;">
            <img src="{{ public_path('images/rodape.svg') }}" style="width: 100%; margin: 0; padding: 0;">
        </div>
    </htmlpagefooter>

    <sethtmlpageheader name="page-header" page="all" value="1" show-this-page="1" />
    <sethtmlpagefooter name="page-footer" page="all" value="1" show-this-page="1" />

    <watermarkimage src="{{ public_path('images/timbragem.svg') }}" alpha="1" size="D" position="P" />
    @endif

    <div class="container">
        <div class="contrato-cabecalho">
            <h1>INSTRUMENTO DE AUTORIZAÇÃO PARA INCLUSÃO<br>EM FONOGRAMA DE OBRA LÍTERO-MUSICAL</h1>
        </div>

    @php
        $rawCedenteDoc = preg_replace('/\D/', '', $cedente['cpf'] ?? ($cedente['cnpj'] ?? ''));
        $isCedenteCnpj = strlen($rawCedenteDoc) === 14 || !empty($cedente['is_pj']) || !empty($used_editora_contract);
        $cedenteDocFormatado = $isCedenteCnpj && strlen($rawCedenteDoc) === 14
            ? preg_replace('/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/', '$1.$2.$3/$4-$5', $rawCedenteDoc)
            : (strlen($rawCedenteDoc) === 11 ? preg_replace('/(\d{3})(\d{3})(\d{3})(\d{2})/', '$1.$2.$3-$4', $rawCedenteDoc) : ($cedente['cpf'] ?? ''));
        $cedenteDocLabel = $isCedenteCnpj ? 'CNPJ nº' : 'CPF nº';
        $cedenteTitulo = $isCedenteCnpj ? 'IDENTIFICAÇÃO DO CEDENTE (EDITORA):' : 'IDENTIFICAÇÃO DO CEDENTE (COMPOSITOR):';
    @endphp

    <p class="secao-titulo no-bottom-space">{{ $cedenteTitulo }}</p>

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
                $emailTexto = !empty($cedente['email']) ? ', e-mail: <span class="campo-destaque">' . $cedente['email'] . '</span>' : '';
                $redesTexto = !empty($cedente['redes_sociais']) ? ', redes sociais: <span class="campo-destaque">' . $cedente['redes_sociais'] . '</span>' : '';
            @endphp
            residente e domiciliado(a) em <span class="campo-destaque">{{ $cedente['endereco'] ?? trim((($cedente['logradouro'] ?? '') . ', ' . ($cedente['numero'] ?? '') . ', ' . ($cedente['bairro'] ?? '')), ', ') }}</span>, CEP: <span class="campo-destaque">{{ $cedente['cep'] ?? '' }}</span>{!! $emailTexto !!}{!! $telefoneTexto !!}{!! $redesTexto !!}.
        </p>

        <p class="secao-titulo no-bottom-space">ARTISTA QUE IRÁ GRAVAR A OBRA:</p>

        @php
            $hasDistinctPseudonimo = !empty($artista['artistico']) && mb_strtolower(trim((string)$artista['artistico'])) !== mb_strtolower(trim((string)($artista['nome'] ?? '')));
        @endphp
        <p class="artista-info">
            <span class="artista-destaque">{{ mb_strtoupper($artista['nome'] ?? '', 'UTF-8') }}</span>@if($hasDistinctPseudonimo), pseudônimo artístico <span class="artista-destaque">{{ $artista['artistico'] }}</span>@endif, brasileiro(a), inscrito(a) no CPF nº <span class="artista-destaque">{{ $artista['cpf'] ?? '' }}</span>@if(!empty($artista['nascimento'])), nascido(a) em <span class="artista-destaque">{{ $artista['nascimento'] }}</span>@endif,
            residente e domiciliado(a) na <span class="artista-destaque">
                @if(!empty($artista['logradouro'])){{ $artista['logradouro'] }}{{ !empty($artista['numero']) ? ', ' . $artista['numero'] : '' }}{{ !empty($artista['complemento']) ? ', ' . $artista['complemento'] : '' }}{{ !empty($artista['bairro']) ? ', ' . $artista['bairro'] : '' }}@else{{ $artista['endereco'] ?? 'Endereço não informado' }}@endif</span>, {{ $artista['cidade'] ?? 'Salvador' }}/{{ $artista['uf'] ?? $artista['estado'] ?? 'BA' }}, CEP: <span class="artista-destaque">{{ $artista['cep'] ?? '' }}</span>@if(!empty($artista['email'])), e-mail: <span class="artista-destaque">{{ $artista['email'] }}</span>@endif, telefone: <span class="artista-destaque">{{ $artista['telefone'] ?? '' }}</span>@if(isset($artistaEResponsavel) && $artistaEResponsavel), doravante designado <span class="artista-destaque">RESPONSÁVEL</span>@endif.
        </p>

        @if(isset($artistaEResponsavel) && !$artistaEResponsavel && isset($responsavel))
        <p class="secao-titulo no-bottom-space">RESPONSÁVEL PELO LICENCIAMENTO DA OBRA:</p>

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
                $tipoLiberacao = is_string($obra['tipoLiberacao'] ?? '') ? $obra['tipoLiberacao'] : '';
                $temOnus = strpos($tipoLiberacao, 'com ônus') !== false;
                $valorOnusDisplay = '';
                if ($temOnus) {
                    if (!empty($obra['valorOnus'] ?? '') && $obra['valorOnus'] != '0,00') {
                        $valorOnusDisplay = ' - R$ ' . $obra['valorOnus'];
                    } elseif (!empty($obra['valor'] ?? '') && $obra['valor'] != '0,00') {
                        $valorOnusDisplay = ' - R$ ' . $obra['valor'];
                    }
                }
            @endphp
            Fica autorizado a, <span class="artista-destaque">{{ $artista['artistaCompleto'] ?? $artista['nome'] }}</span>, fazer a gravação da obra musical <span class="artista-destaque">{{ $obra['tituloMusica'] ?? $obra['titulo'] }}</span>, Licenciamento <span class="artista-destaque">{{ $obra['tipoLiberacao'] }}{{ $valorOnusDisplay }}</span>, para a exploração comercial fonográfica no Brasil e/ou exterior.
            @php
                // Debug para verificar os valores recebidos
                \Log::info('Valores de percentual no template:', [
                    'percentualCedido' => $obra['percentualCedido'] ?? 'não definido',
                    'percentual_cedente_principal' => $cedente['percentual_cedente_principal'] ?? 'não definido',
                    'percentual' => $obra['percentual'] ?? 'não definido',
                ]);
            @endphp
            A presente autorização refere-se a <span class="artista-destaque">{{ $obra['percentualCedido'] ?? $obra['percentual'] ?? $cedente['percentual_cedente_principal'] ?? '100' }}%</span> do(s) direito(s) do cedente <span class="artista-destaque">{{ $cedente['artistico'] }}</span>, nos termos que segue:
        </p>

        <p class="secao-titulo no-bottom-space">OBRA MUSICAL AUTORIZADA:</p>

        <p><strong>Título:</strong> {{ $obra['tituloMusica'] ?? $obra['titulo'] }}</p>

        @php
            $lista = [];
            $normalize = function($str) {
                if (!$str) return '';
                $clean = @iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $str);
                return strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $clean ?: $str));
            };

            $cedenteId = $cedente['id'] ?? ($composer_id ?? ($meta['composer_id'] ?? null));
            $cedenteCpf = preg_replace('/\D/', '', $cedente['cpf'] ?? '');
            $normCedNome = $normalize($cedente['nome'] ?? '');
            $normCedArt = $normalize($cedente['artistico'] ?? '');

            $cedenteJaIncluso = false;
            $seenKeys = [];

            if (!empty($compositores) && is_array($compositores)) {
                foreach ($compositores as $comp) {
                    if (!is_array($comp)) continue;
                    $cId = $comp['id'] ?? null;
                    $cUser = $cId ? \App\Models\User::find($cId) : null;
                    $cCpf = preg_replace('/\D/', '', $comp['cpf'] ?? '');
                    $cNomeNorm = $normalize($comp['nome'] ?? ($cUser?->name ?? ''));
                    $cArtNorm = $normalize($cUser?->nome_artistico ?: ($comp['artistico'] ?? ''));

                    if ($cedenteId && $cId && (int)$cedenteId === (int)$cId) {
                        $cedenteJaIncluso = true;
                        break;
                    }
                    if ($cedenteCpf && $cCpf && $cedenteCpf === $cCpf) {
                        $cedenteJaIncluso = true;
                        break;
                    }
                    if ($normCedNome && ($cNomeNorm === $normCedNome || $cArtNorm === $normCedNome)) {
                        $cedenteJaIncluso = true;
                        break;
                    }
                    if ($normCedArt && ($cNomeNorm === $normCedArt || $cArtNorm === $normCedArt)) {
                        $cedenteJaIncluso = true;
                        break;
                    }
                }

                if (!$cedenteJaIncluso) {
                    $nomePrincipal = !empty(trim($cedente['artistico'] ?? '')) ? trim($cedente['artistico']) : trim($cedente['nome'] ?? '');
                    $percPrincipal = $cedente['percentual_cedente_principal'] ?? $obra['percentualCedido'] ?? $obra['percentual'] ?? '100';
                    if (!empty($nomePrincipal)) {
                        $lista[] = $nomePrincipal . ' (' . number_format((float)$percPrincipal, 2) . '%)';
                        $key = $normCedArt ?: $normCedNome;
                        if ($key) $seenKeys[$key] = true;
                        if ($cedenteId) $seenKeys['id_' . $cedenteId] = true;
                        if ($cedenteCpf) $seenKeys['cpf_' . $cedenteCpf] = true;
                    }
                }

                foreach ($compositores as $compositor) {
                    if (!is_array($compositor)) continue;
                    $cId = $compositor['id'] ?? null;
                    $cUser = $cId ? \App\Models\User::find($cId) : null;
                    $artName = $cUser?->nome_artistico ?: ($compositor['artistico'] ?? '');
                    $nome = !empty(trim($artName)) ? trim($artName) : trim($cUser?->name ?: ($compositor['nome'] ?? ''));

                    if ($nome === '') continue;

                    $cCpf = preg_replace('/\D/', '', $compositor['cpf'] ?? '');
                    $cNomeNorm = $normalize($compositor['nome'] ?? ($cUser?->name ?? ''));
                    $cArtNorm = $normalize($artName);

                    if ($cId && isset($seenKeys['id_' . $cId])) continue;
                    if ($cCpf && isset($seenKeys['cpf_' . $cCpf])) continue;
                    if ($cNomeNorm && isset($seenKeys['c_' . $cNomeNorm])) continue;
                    if ($cArtNorm && isset($seenKeys['c_' . $cArtNorm])) continue;

                    if ($cId) $seenKeys['id_' . $cId] = true;
                    if ($cCpf) $seenKeys['cpf_' . $cCpf] = true;
                    if ($cNomeNorm) $seenKeys['c_' . $cNomeNorm] = true;
                    if ($cArtNorm) $seenKeys['c_' . $cArtNorm] = true;

                    $perc = $compositor['percentual'] ?? 0;
                    $lista[] = $nome . ' (' . number_format((float)$perc, 2) . '%)';
                }
            } else {
                $nomePrincipal = !empty(trim($cedente['artistico'] ?? '')) ? trim($cedente['artistico']) : trim($cedente['nome'] ?? '');
                $percPrincipal = $cedente['percentual_cedente_principal'] ?? $obra['percentualCedido'] ?? $obra['percentual'] ?? '100';
                if (!empty($nomePrincipal)) {
                    $lista[] = $nomePrincipal . ' (' . number_format((float)$percPrincipal, 2) . '%)';
                }
            }

            $saidaCompositores = implode(', ', $lista);
        @endphp

        <p><strong>Compositores:</strong> {{ $saidaCompositores }}</p>
        
        @if(isset($obra['is_instrumental']) && $obra['is_instrumental'])
            <p><strong>Tipo:</strong> Música Instrumental</p>
        @endif

        @if(isset($obra['external_releases_count']) && $obra['external_releases_count'] > 0)
            <p><strong>Licenciamentos anteriores (fora desta plataforma):</strong> {{ $obra['external_releases_count'] }}</p>
        @endif



        <p style="margin-top: 15px;">
            Esta autorização refere-se à gravação, reprodução, publicação, transmissão / emissão / retransmissão e exploração ao público e estará sujeita ao cumprimento das condições descritas neste documento.
        </p>

        <p class="secao-titulo no-bottom-space">CLÁUSULAS E CONDIÇÕES:</p>

        <div class="pagina2">

        <div class="clausula-item">
            <p>
                <strong>1.</strong> Obriga-se o <strong>RESPONSÁVEL</strong> a respeitar os <strong>direitos morais</strong> do(s) <strong>COMPOSITOR(es)</strong>, especialmente o de paternidade, mencionando nas capas de <strong>CDs e/ou DVDs</strong> e descrições do material distribuído na internet com o pseudônimo artístico tal como indicado acima, sem abreviações. Caso a divulgação seja feita pelas <strong>redes sociais</strong>, deve mencionar o perfil do(s) <strong>COMPOSITOR(es)</strong>, como previsto na legislação de direitos autorais. Caso a divulgação seja feita em programas de <strong>TV</strong>, deve zelar para que o(s) <strong>COMPOSITOR(es)</strong> sejam(m) mencionado(s) nos créditos.
            </p>
        </div>

        <div class="clausula-item texto-continuo">
            <p>
                <strong>2.</strong> Esta <strong>autorização é restrita</strong> a obra musical acima mencionada. <strong>Novas gravações necessitam de novas autorizações</strong>, mesmo que a obra esteja dentro do prazo de exclusividade de uso, na hipótese de autorização. No caso de reprodução pelo responsável ou acordo comercial para reprodução do fonograma para comercialização, trará impressa a seguinte condição de venda: "Reservado todos os direitos do produtor e autores. Proibida a reprodução, locação, empréstimo, execução pública, radiodifusão deste exemplar", ou ressalva equivalente.
            </p>
        </div>

        <div class="clausula-item texto-continuo">
            <p>
                <strong>3.</strong> Os contatos informados pelo <strong>RESPONSÁVEL</strong> são de extrema importância para que o(s) <strong>COMPOSITOR(es)</strong> solicite(m) os ajustes acima para correção, caso verificados.
            </p>
        </div>

        <div class="clausula-item texto-continuo">
            <p>
                <strong>4.</strong> É <strong>vedado</strong> ao <strong>PRODUTOR MUSICAL/ARRANJADOR</strong> efetuar alterações no título, na letra ou na melodia sem <strong>consentimento prévio</strong> do(s) <strong>COMPOSITOR(es)</strong>.
            </p>
        </div>

        <div class="clausula-item texto-continuo">
            <p>
                <strong>a.</strong> Alterações efetuadas por <strong>PRODUTOR MUSICAL/ARRANJADOR</strong>, mesmo que autorizadas, não resultarão em inclusão destes como compositores ou versionistas na obra musical.
            </p>
        </div>

        <div class="clausula-item texto-continuo">
            <p>
                <strong>5.</strong> Na hipótese de contestação por parte de terceiros quanto a autoria desta(s) música(s), o <strong>RESPONSÁVEL</strong> será comunicado de imediato pelo(s) <strong>COMPOSITOR(es)</strong>, eximindo o <strong>RESPONSÁVEL/ARTISTA</strong> de qualquer responsabilidade moral e/ou patrimonial.
            </p>
        </div>

        <div class="clausula-item texto-continuo">
            <p>
                <strong>6.</strong> O(s) <strong>COMPOSITOR(es)</strong> assegura(m) que não há autorização com exclusividade de uso vigente para outro artista, que impossibilite a emissão desta autorização; caso haja solicitação de licenciamento para outro artista o(s) <strong>COMPOSITOR(es)</strong> se compromete(m) a notificá-los previamente, assegurando nesse período sua exclusividade.
            </p>
        </div>

        <div class="clausula-item texto-continuo">
            <p>
                <strong>7.</strong> A autorização perderá validade automaticamente e sem necessidade de notificação ou aviso, numa das seguintes hipóteses: se nela introduzirem o <strong>PRODUTOR MUSICAL/ARRANJADOR/ARTISTA/RESPONSÁVEL</strong>, unilateralmente, qualquer acréscimos, supressões ou alterações não consentidas, por escrito, pelo(s) <strong>COMPOSITOR(es)</strong>; se o <strong>ARTISTA/RESPONSÁVEL</strong>, sem prévia anuência expressa do(s) <strong>COMPOSITOR(es)</strong>, permitir(em) a utilização da obra musical para fim distinto do qual foi especificamente autorizado.
            </p>
        </div>

        <div class="clausula-item texto-continuo">
            <p>
                <strong>8.</strong> A Caducidade da presente autorização, nos termos do item anterior, terá efeito imediato e sujeitará o <strong>RESPONSÁVEL</strong> e o <strong>ARTISTA</strong>, e todos demais envolvidos, às sanções civis e penais pelos seus atos posteriores.
            </p>
        </div>

        <div class="clausula-item texto-continuo">
            <p>
                <strong>9. CONDIÇÃO DE VIGÊNCIA, CANCELAMENTO E EXTINÇÃO DOS PODERES DE EXPLORAÇÃO:</strong> A presente autorização e todos os direitos de exploração comercial, reprodução, gravação e distribuição nela previstos estão estritamente condicionados à efetivação, confirmação e manutenção da correspondente operação financeira e quitação dos valores acordados perante a plataforma e o(s) <strong>COMPOSITOR(es)</strong>. Na hipótese de <strong>ESTORNO</strong>, cancelamento, chargeback, devolução, anulação, rescisão financeira ou inadimplemento definitivo da transação que originou esta autorização:
            </p>
            <div style="margin-left: 20px; margin-top: 5px;">
                <p><strong>a.</strong> Todos os direitos, poderes, faculdades e autorizações concedidos ao <strong>RESPONSÁVEL</strong>, ao <strong>ARTISTA</strong>, a produtoras, distribuidoras e a quaisquer terceiros serão considerados <strong>AUTOMATICA E INTEGRALMENTE EXTINTOS DE PLENO DIREITO</strong>, independentemente de notificação, interpelação judicial ou extrajudicial;</p>
                <p><strong>b.</strong> O <strong>RESPONSÁVEL</strong> e o <strong>ARTISTA</strong> obrigam-se a cessar imediatamente qualquer ato de gravação, prensagem, fixação em fonograma, sincronização, disponibilização ao público, execução pública, comercialização ou distribuição da obra musical em plataformas digitais ou físicas;</p>
                <p><strong>c.</strong> O uso, execução ou exploração da obra após a referida cessação caracterizará ato ilícito e <strong>VIOLAÇÃO DE DIREITOS AUTORAIS</strong>, sujeitando os infratores às sanções cíveis, perdas e danos e cominações penais previstas na Lei nº 9.610/1998 e no Código Penal Brasileiro;</p>
                <p><strong>d.</strong> Fica o(s) <strong>COMPOSITOR(es)</strong> e a plataforma expressamente autorizados a emitir comunicado formal às distribuidoras digitais (DSP), agregadoras, plataformas de streaming, associações de gestão coletiva e ao ECAD para a <strong>IMEDIATA RETIRADA (TAKEDOWN)</strong> ou bloqueio dos fonogramas e conteúdos eventualmente distribuídos em desconformidade com a presente condição.</p>
            </div>
        </div>

        {{-- ✅ CLÁUSULA DE JUROS POR ATRASO --}}
        @php
            $tipoLiberacao = is_string($obra['tipoLiberacao'] ?? '') ? $obra['tipoLiberacao'] : '';
            $temOnus = strpos($tipoLiberacao, 'com ônus') !== false;
        @endphp
        @if($temOnus)
        <div class="clausula-item texto-continuo">
            <p>
                <strong>10.</strong> <strong>JUROS POR ATRASO NO PAGAMENTO:</strong> No caso de licenciamento com ônus, conforme especificado neste contrato, o atraso no pagamento de qualquer parcela ou valor devido sujeitará o devedor ao pagamento de juros de mora de 1% (um por cento) ao mês, multa de 2% (dois por cento) sobre o valor em atraso, além de correção monetária pelo IPCA (Índice Nacional de Preços ao Consumidor Amplo), incidentes a partir da data do vencimento até a data do efetivo pagamento. O não pagamento de qualquer parcela por período superior a 30 (trinta) dias vencerá antecipadamente todas as demais, tornando-as imediatamente exigíveis.
            </p>
        </div>
        @endif

        @if(isset($clausulas) && is_array($clausulas) && count($clausulas) > 0)
            <div class="prevent-break">
            @foreach($clausulas as $index => $clausula)
            @php
                // ✅ AJUSTAR NUMERAÇÃO CONSIDERANDO CLÁUSULA DE JUROS E CLÁUSULA DE RESCISÃO
                $numeroClausula = $temOnus ? ($index + 11) : ($index + 10);
            @endphp
            @if(is_array($clausula) && isset($clausula['texto']))
                <div class="clausula-adicional texto-continuo">
                    <p>
                        <strong>{{ $numeroClausula }}.</strong>
                        {{ $clausula['texto'] }}
                    </p>
                </div>
            @elseif(is_string($clausula))
                <div class="clausula-adicional texto-continuo">
                    <p>
                        <strong>{{ $numeroClausula }}.</strong>
                        {{ $clausula }}
                    </p>
                </div>
            @endif
            @endforeach
            </div>
        @endif
        </div>{{-- /pagina2 --}}

        {{-- ✅ SEÇÃO DO FAVORECIDO DO LICENCIAMENTO --}}
        @if(!empty($favorecido))
        <div class="secao-favorecido" style="margin-top: 20px; margin-bottom: 20px;">
            <p class="secao-titulo no-bottom-space">FAVORECIDO DO LICENCIAMENTO:</p>

            <div style="margin-top: 10px;">
                <p>
                    <strong>Nome do Favorecido:</strong> {{ $favorecido['nome'] }}
                </p>

                <p>
                    <strong>Chave PIX ({{ $favorecido['tipo_chave_pix'] }}):</strong> {{ $favorecido['chave_pix'] }}
                </p>

                <p>
                    <strong>Valor Total:</strong> {{ $favorecido['valor_total_formatado'] ?? 'R$ ' . number_format(floatval($favorecido['valor_total'] ?? 0), 2, ',', '.') }}
                </p>

                <p>
                    <strong>Forma de Pagamento:</strong>
                    @if(!empty($favorecido['cronograma']) && is_array($favorecido['cronograma']) && count($favorecido['cronograma']) > 1)
                        {{-- ✅ MÚLTIPLAS PARCELAS --}}
                        @php
                            $primeiraParcela = $favorecido['cronograma'][0];
                            $demaisParcelas = array_slice($favorecido['cronograma'], 1);
                            $valorDemais = count($demaisParcelas) > 0 ? $demaisParcelas[0]['valor_formatado'] : '';
                            $datasVencimento = array_map(function($parcela) { return $parcela['data_vencimento']; }, $demaisParcelas);
                        @endphp
                        {{ count($favorecido['cronograma']) }}x sendo, a primeira no valor de {{ $primeiraParcela['valor_formatado'] }} e as demais no valor de {{ $valorDemais }}. Vigorando o parcelamento a partir da data: {{ $primeiraParcela['data_vencimento'] }} e as demais nos meses subsequentes nas datas {{ implode(', ', $datasVencimento) }}.
                    @elseif(!empty($favorecido['cronograma']) && is_array($favorecido['cronograma']) && count($favorecido['cronograma']) == 1)
                        {{-- ✅ PARCELA ÚNICA --}}
                        @php
                            $parcelaUnica = $favorecido['cronograma'][0];
                        @endphp
                        1x no valor de {{ $parcelaUnica['valor_formatado'] }} a compensar na data: {{ $parcelaUnica['data_vencimento'] }}.
                    @elseif(!empty($favorecido['num_parcelas']) && $favorecido['num_parcelas'] > 1)
                        {{-- ✅ FALLBACK PARA MÚLTIPLAS PARCELAS SEM CRONOGRAMA --}}
                        @php
                            $valorPorParcela = floatval($favorecido['valor_total']) / intval($favorecido['num_parcelas']);
                            $valorFormatado = 'R$ ' . number_format($valorPorParcela, 2, ',', '.');
                            $dataPrimeira = !empty($favorecido['data_primeira_parcela']) ? date('d/m/Y', strtotime($favorecido['data_primeira_parcela'])) : 'data a definir';
                        @endphp
                        {{ $favorecido['num_parcelas'] }}x sendo, todas no valor de {{ $valorFormatado }}. Vigorando o parcelamento a partir da data: {{ $dataPrimeira }}.
                    @else
                        {{-- ✅ FALLBACK PARA PARCELA ÚNICA --}}
                        1x no valor de {{ $favorecido['valor_total_formatado'] ?? 'R$ ' . number_format(floatval($favorecido['valor_total'] ?? 0), 2, ',', '.') }} a compensar na data: {{ !empty($favorecido['data_primeira_parcela']) ? date('d/m/Y', strtotime($favorecido['data_primeira_parcela'])) : 'data a definir' }}.
                    @endif
                </p>

                <p style="margin-top: 5px; font-style: italic; font-size: 14px;">
                    <em>*Sujeito à cláusula de juros por atraso constante neste contrato.</em>
                </p>
            </div>
        </div>
        @endif

        <br><br>
        <p class="info-geral-title no-bottom-space">INFORMAÇÕES GERAIS DO PRODUTO:</p>

        <div class="info-gerais-area prevent-break">
        <div class="info-item">
            <p>1. Obra Musical Denominada: <span class="destaque">{{ $obra['tituloMusica'] ?? $obra['titulo'] }}</span></p>
        </div>

        <div class="info-item">
            <p>2. Formato de Disponibilidade: <span class="destaque">{{ $obra['formatoDisponibilidade'] ?? $obra['formato'] ?? 'Digital' }}</span></p>
        </div>

        <div class="info-item">
            <p>3. Período de Gravação: <span class="destaque">(DENTRO DO INTERVALO DO LICENCIAMENTO)</span></p>
        </div>

        <div class="info-item">
            <p>4. Tipo de Licenciamento: <span class="destaque">{{ $obra['tipoLiberacao'] }}
                @php
                    $tipoLiberacao = is_string($obra['tipoLiberacao'] ?? '') ? $obra['tipoLiberacao'] : '';
                    $temOnus = strpos($tipoLiberacao, 'com ônus') !== false;
                @endphp
                @if($temOnus)
                    @if(!empty($obra['valorOnus'] ?? '') && $obra['valorOnus'] != '0,00')
                            - R$ {{ $obra['valorOnus'] }}
                    @elseif(!empty($obra['valor'] ?? '') && $obra['valor'] != '0,00')
                            - R$ {{ $obra['valor'] }}
                        @endif
                    @endif
                </span></p>
        </div>

        <div class="info-item">
            <p>5. Vigência do licenciamento: <span class="destaque">{{ $obra['vigenciaLiberacao'] ?? $obra['vigencia'] ?? '12' }} {{ intval(($obra['vigenciaLiberacao'] ?? $obra['vigencia'] ?? '12')) > 1 ? 'MESES' : 'MÊS' }} A CONTAR DA DATA DA ASSINATURA DESTE LICENCIAMENTO</span></p>
        </div>
    </div>

    <!-- CORREÇÃO: Removida quebra de página forçada que causava área branca -->

    <div class="pagina-final letra-pagina prevent-break" style="break-before: auto; page-break-before: auto;">

        <!-- Letra da Obra -->
        @if(empty($obra['is_instrumental']) && ((isset($obra['letra']) && trim($obra['letra']) !== '') || (isset($obra['letraMusica']) && trim($obra['letraMusica']) !== '')))
        <div class="letra-obra">
                <div class="letra-obra-titulo">LETRA DA OBRA</div>

                <p style="margin-top: 10px; margin-bottom: 20px; font-size: 16px;"><strong>Título: {{ $obra['tituloMusica'] ?? $obra['titulo'] }}</strong></p>

                <p style="margin: 0; padding: 0; line-height: 1.6em;">
                    @php
                        $letraRaw = $obra['letra'] ?? $obra['letraMusica'] ?? '';
                        // Remove tags HTML caso existam, e limpa qualquer caractere invisível ou quebra de linha do início e fim
                        $letraLimpa = strip_tags($letraRaw);
                        $letraLimpa = preg_replace('/^[\s\p{Z}\p{C}]+|[\s\p{Z}\p{C}]+$/u', '', $letraLimpa);
                    @endphp
                    {!! nl2br(e($letraLimpa)) !!}
                </p>
            </div>
            @endif

            @php
                $meses = [
                    1 => 'janeiro', 2 => 'fevereiro', 3 => 'março', 4 => 'abril',
                    5 => 'maio', 6 => 'junho', 7 => 'julho', 8 => 'agosto',
                    9 => 'setembro', 10 => 'outubro', 11 => 'novembro', 12 => 'dezembro'
                ];
                $dia = date('d');
                $mes = $meses[(int)date('m')];
                $ano = date('Y');
                $cidadeContrato = $cedente['cidade'] ?? 'Salvador';
                $ufContrato = $cedente['uf'] ?? 'BA';
            @endphp

            <div style="margin-top: 30px; text-align: center;">
                @if(isset($temAssinaturaDigital) && $temAssinaturaDigital)
                    @php
                        if (empty($assinaturaHtml)) {
                            $parserService = app(\App\Services\LegalParserService::class);
                            $parserData = [
                                'protocolo' => $dadosAssinatura['protocolo'] ?? ($dadosAssinatura['codigo_validacao'] ?? ('CTR-' . date('Y') . '-' . str_pad($contrato->id ?? 1, 6, '0', STR_PAD_LEFT))),
                                'hash_assinatura' => $dadosAssinatura['hash'] ?? ($dadosAssinatura['hash256'] ?? '...'),
                                'data_assinatura_formatada' => $dadosAssinatura['data_assinatura'] ?? date('d/m/Y H:i:s'),
                                'ip_address' => $dadosAssinatura['ip'] ?? '---',
                                'cedente_nome' => $cedente['nome'] ?? '',
                                'cedente_cpf' => $cedente['cpf'] ?? '',
                                'is_liberafacil' => (!empty($is_liberafacil) || str_contains(request()->getHost(), 'liberafacil')),
                            ];
                            $assinaturaHtml = $parserService->getSignatureTemplate($parserData, 'release', true);
                        }
                    @endphp
                    <div style="width: 100%; text-align: center; margin: 0; padding: 0;">
                        {!! $assinaturaHtml !!}
                    </div>
                @else
                    <div class="data-contrato" style="text-align: center;">
                        <p style="font-size: 14px; font-weight: bold; margin-top: 0; margin-bottom: 20px; text-align: center;">{{ $cidadeContrato }}/{{ $ufContrato }}, {{ $dia }} de {{ $mes }} de {{ $ano }}.</p>
                    </div>

                    <!-- Espaço para a assinatura física com caneta -->
                    <div class="data-assinatura" style="margin-top: -10px; page-break-inside: avoid;">
                        <div class="assinatura-linha" style="margin-top: 90px;"></div>
                        <p class="assinatura-nome" style="margin-top: 10px; margin-bottom: 15px; font-weight: bold;">{{ ucwords(strtolower($cedente['nome']), " \t\r\n\f\v-") }}</p>

                        <p class="assinatura-endereco" style="margin-top: 0px; color: #444; font-size: 12px;">
                        @php
                            $endereco = '';
                            if (isset($cedente['endereco']) && !empty($cedente['endereco'])) {
                                $endereco = $cedente['endereco'];
                            } elseif (isset($cedente['logradouro']) && isset($cedente['numero']) && isset($cedente['bairro'])) {
                                $endereco = $cedente['logradouro'] . ', ' . $cedente['numero'] . ', ' . $cedente['bairro'];
                            }

                            $cidade_uf = '';
                            if (isset($cedente['cidade']) && !empty($cedente['cidade'])) {
                                $cidade_uf = $cedente['cidade'];
                                if (isset($cedente['uf']) && !empty($cedente['uf'])) {
                                    $cidade_uf .= '/' . $cedente['uf'];
                                }
                            } else {
                                $cidade_uf = 'Salvador/BA';
                            }
                        @endphp
                        {{ $endereco }}, {{ $cidade_uf }}<br>
                            Telefone: {{ isset($cedente['telefone']) ? $cedente['telefone'] : '71 98588-8777' }} - E-mail: {{ $cedente['email'] }}
                        </p>
                    </div>
                @endif
            </div>
        </div>
    </div>
</body>
</html>
