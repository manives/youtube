<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>{{ $rifa->titulo }} - Sistema de Rifas</title>
    <meta name="description" content="{{ $rifa->descricao }}">
    <link rel="icon" type="image/x-icon" href="{{ asset('images/favicon.ico') }}">
    <meta name="cache-buster" content="{{ time() }}">
    <meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate">
    <meta http-equiv="Pragma" content="no-cache">
    <meta http-equiv="Expires" content="0">
    <meta name="app-env" content="{{ config('app.env') }}">
    
    <!-- Console Manager: desabilita logs em produção -->
    <script src="{{ asset('js/console-manager.js') }}?v={{ time() }}"></script>
    
    <script>
        // Prevenir cache de CSS/JS sem causar reloads infinitos
        const timestamp = '{{ time() }}';
        const rifaId = '{{ $rifa->id }}';

        // Limpar cache antigo apenas uma vez por sessão
        if (!sessionStorage.getItem('cache_cleared_' + rifaId)) {
            sessionStorage.setItem('cache_cleared_' + rifaId, timestamp);

            // Forçar reload apenas se houver parâmetros de cache na URL
            if (window.location.search.includes('cache=') || window.location.search.includes('v=')) {
                const url = new URL(window.location);
                url.search = '';
                window.history.replaceState({}, '', url);
            }
        }
    </script>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css?v={{ time() }}" rel="stylesheet">
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css?v={{ time() }}" rel="stylesheet">
    <style>
        /* Reset de animações para evitar problemas de estado */
        * {
            animation-fill-mode: forwards;
        }

        /* Garantir que elementos sejam resetados corretamente */
        .numero-card {
            animation: none;
            position: relative;
            z-index: 1 !important;
        }

        .numero-card.numero-selecionado {
            animation: bounceIn 0.6s ease-out forwards;
        }

        .numero-disponivel {
            background-color: #dc3545; /* Vermelho para disponível */
            color: white;
            border: 2px solid #dc3545;
            transition: all 0.3s ease;
        }
        .numero-disponivel:hover {
            background-color: #c82333; /* Vermelho mais escuro no hover */
            transform: scale(1.05);
        }
        .numero-reservado {
            background-color: #ffc107; /* Amarelo para reservado */
            color: #212529;
            border: 2px solid #ffc107;
        }
        .numero-vendido {
            background-color: #28a745; /* Verde para vendido/pago */
            color: white;
            border: 2px solid #28a745;
        }
        .numero-selecionado {
            background-color: #007bff;
            color: white;
            border: 2px solid #007bff;
            transform: scale(1.1);
        }

        /* Corações de Status dos Números */
        .numero-status-heart {
            position: absolute;
            top: -7px;
            right: -2px;
            font-size: 22px;
            opacity: 1;
        }

        .numero-status-heart.status-disponivel {
            color: #dc3545; /* Vermelho para disponível */
        }

        .numero-status-heart.status-reservado {
            color: #ffc107; /* Amarelo para reservado */
        }

        .numero-status-heart.status-vendido {
            color: #28a745; /* Verde para vendido/pago */
        }

        .numero-status-heart.status-pago {
            color: #17a2b8; /* Azul para pago */
        }

        .numero-status-heart.status-expirado {
            color: #6c757d; /* Cinza para expirado */
        }

        /* Estilo para números selecionados no checkout */
        @php
            // Calcular número de dígitos baseado no total_numeros da rifa
            $totalDigitos = strlen((string)($rifa->total_numeros - 1));
            
            // Definir largura baseada no número de dígitos
            $larguraBola = match($totalDigitos) {
                2 => '47.96px',
                3 => '64.96px',
                4 => '77.96px',
                default => '47.96px' // padrão para 2 dígitos
            };
        @endphp
        
        .numero-bola-selecionado {
            display: inline-flex;
            width: {{ $larguraBola }};
            height: 47.96px;
            background: radial-gradient(67.67% 67.67% at 19.55% 19.17%, #F3FFE9 0%, #F3FFE9 30.86%, #E3FFCA 79.11%, #F1FFE4 100%);
            border: 1.63761px solid #97C15C;
            box-shadow: 2.45642px 2.45642px 3.27523px 1.63761px rgba(36, 146, 36, 0.12);
            border-radius: 23.9805px;
            align-items: center;
            justify-content: center;
            margin: 3px;
            transition: all 0.3s ease;
        }

        .numero-bola-selecionado span {
            width: 26px;
            height: 24px;
            font-style: normal;
            font-weight: 800;
            font-size: 19.8482px;
            line-height: 24px;
            color: #587723;
            text-align: center;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .numero-bola-selecionado:hover {
            transform: scale(1.05);
            box-shadow: 3px 3px 4px 2px rgba(36, 146, 36, 0.18);
        }

        .numero-bola-selecionado {
            position: relative;
        }

        .btn-remover-numero {
            position: absolute;
            top: -8px;
            right: -8px;
            width: 20px;
            height: 20px;
            background: #dc3545;
            color: white;
            border: none;
            border-radius: 50%;
            font-size: 12px;
            cursor: pointer;
            display: none;
            align-items: center;
            justify-content: center;
            transition: all 0.2s;
        }

        .numero-bola-selecionado:hover .btn-remover-numero {
            display: flex;
        }

        .btn-remover-numero:hover {
            background: #c82333;
            transform: scale(1.1);
        }

        /* Estilo do totalizador do checkout */
        .total-cart-icon {
            position: relative;
            top: 12px;
            width: 63.36px;
            height: 57.82px;
        }

        .totalizador-container {
            display: flex;
            flex-direction: column;
            align-items: flex-end;
        }

        .total-label {
            width: 152px;
            height: 25px;
            font-style: normal;
            font-weight: 600;
            font-size: 21.0047px;
            line-height: 25px;
            color: #147917;
            text-align: right;
        }

        .total-value {
            width: auto;
            height: 58px;
            font-style: normal;
            font-weight: 600;
            font-size: 48px;
            line-height: 58px;
            color: #147917;
            text-align: left;
        }

        /* Estilo do botão de compra */
        .btn-comprar {
            background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
            border: none;
            color: white;
            font-weight: bold;
            font-size: 1.1rem;
            padding: 15px 30px;
            border-radius: 10px;
            box-shadow: 0 4px 15px rgba(40, 167, 69, 0.3);
            transition: all 0.3s ease;
        }

        .btn-comprar:hover {
            background: linear-gradient(135deg, #218838 0%, #1ea085 100%);
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(40, 167, 69, 0.4);
            color: white;
        }

        .btn-comprar:active {
            transform: translateY(0);
            box-shadow: 0 2px 10px rgba(40, 167, 69, 0.3);
        }

        /* Estilos para o formulário de compra */
        #formularioCompra {
            display: block;
            margin-top: 23px;
            border-top: 1px dotted #22c082;
            padding-top: 30px;
        }

        /* Pay Protected sempre visível - aplicar em TODOS os elementos possíveis */
        .pay-protected,
        #formularioCompra .pay-protected,
        .container-full.pay-protected,
        div.pay-protected,
        .formulario-compra .pay-protected,
        .stats-card .pay-protected {
            visibility: visible !important;
            display: block !important;
            opacity: 1 !important;
            pointer-events: auto !important;
            padding-bottom: 0 !important;
            margin-top: 30px !important;
            margin-bottom: 20px !important;
        }

        /* Pay Protected sempre visível no mobile */
        @media (max-width: 767px) {
            .pay-protected,
            #formularioCompra .pay-protected,
            .container-full.pay-protected,
            div.pay-protected,
            .formulario-compra .pay-protected,
            .stats-card .pay-protected {
                visibility: visible !important;
                display: block !important;
                opacity: 1 !important;
                pointer-events: auto !important;
                padding-bottom: 0 !important;
            }

            /* Margem superior no card do total do carrinho */
            #numerosSelecionados {
                margin-top: 40px !important;
            }

            #numerosSelecionados .row > div:nth-child(2),
            #totalCartContainer {
                margin-top: 60px !important;
            }

            /* Rodapé no mobile - sem espaços extras e posicionado no fim */
        }
        
        /* Garantir visibilidade do pay-protected em TODAS as situações, inclusive com estilos inline */
        .pay-protected,
        .pay-protected[style],
        .container-full.pay-protected,
        div.pay-protected {
            display: block !important;
            visibility: visible !important;
            opacity: 1 !important;
        }
        
        /* Aplicar novamente em mobile para garantir */
        @media (max-width: 767px) {
            .rodape-personalizado {
                margin-bottom: 0 !important;
                padding-bottom: 20px !important;
                margin-top: 0 !important;
            }

            /* Layout Desktop: sidebar à esquerda, conteúdo à direita */
            @media (min-width: 992px) {
                .row {
                    display: flex;
                    flex-direction: row;
                    flex-wrap: wrap;
                }

                .row > .col-lg-4 {
                    flex: 0 0 33.333333%;
                    max-width: 33.333333%;
                    order: 0;
                }

                .row > .col-lg-8 {
                    flex: 0 0 66.666667%;
                    max-width: 66.666667%;
                    order: 0;
                }

                /* Remover order no desktop para ordem HTML natural */
                #cardProgresso,
                #cardGaleriaProduto,
                #cardOQueSeraSolucionado,
                #cardAreaParticipante,
                #cardNumeros {
                    order: 0 !important;
                }
            }

            /* Layout Mobile: single column - Números primeiro, depois sidebar */
            @media (max-width: 991px) {
                .content-wrapper {
                    display: flex;
                    flex-direction: column;
                }

                .content-wrapper > .row,
                .content-wrapper > #rowRegras {
                    display: flex;
                    flex-direction: column;
                }

                .row > .col-lg-4,
                .row > .col-lg-8 {
                    flex: 0 0 100%;
                    max-width: 100%;
                    width: 100%;
                }

                /* Ordem no mobile: col-lg-8 primeiro, depois col-lg-4 */
                .row > .col-lg-8 {
                    order: 1;
                }

                .row > .col-lg-4 {
                    order: 2;
                }
            }
        }

        /* Rodapé sem margem inferior global */
        .rodape-personalizado {
            margin-bottom: 0 !important;
            padding: 20px !important;
            margin-top: 30px !important;
            position: relative !important;
            z-index: 1 !important;
            background-color: {{ $rifa->rodape_background_color ?? '#f8f9fa' }} !important;
        }
        
        /* Garantir que modais não cubram o rodapé */
        .modal {
            z-index: 1050 !important;
        }
        
        .modal-backdrop {
            z-index: 1040 !important;
        }
        
        /* Modal Login - deve aparecer acima de todos os elementos da página */
        #modalLogin {
            z-index: 1060 !important;
        }
        
        #modalLogin .modal-backdrop {
            z-index: 1059 !important;
        }
        
        /* Modal Cadastro - deve aparecer acima de todos os elementos da página */
        #modalCadastro {
            z-index: 1060 !important;
        }
        
        #modalCadastro .modal-backdrop {
            z-index: 1059 !important;
        }
        
        /* Garantir que cada backdrop tenha z-index um nível abaixo do modal correspondente */
        body.modal-open .modal-backdrop {
            /* O z-index específico de cada backdrop será aplicado pela regra do modal correspondente */
        }
        
        /* Garantir que quando o modal de login estiver aberto, os cards de números fiquem atrás */
        body.modal-open .numero-card {
            z-index: 1 !important;
        }
        
        /* Garantir que o rodapé apareça acima do backdrop e seja sempre visível */
        .rodape-personalizado {
            position: relative !important;
            z-index: 1051 !important;
            display: block !important;
            visibility: visible !important;
            opacity: 1 !important;
        }
        
        /* Modal Cronômetro Regressivo - Rifa Finalizada */
        #modalCronometroSorteio {
            z-index: 10070 !important;
        }
        
        #modalCronometroSorteio .modal-backdrop {
            z-index: 10069 !important;
            background: rgba(0, 0, 0, 0.7) !important;
        }
        
        .modal-cronometro-content {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%);
            border-radius: 20px;
            padding: 0;
            overflow: hidden;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
            animation: pulseGlow 2s ease-in-out infinite;
        }
        
        @keyframes pulseGlow {
            0%, 100% {
                box-shadow: 0 20px 60px rgba(102, 126, 234, 0.4);
            }
            50% {
                box-shadow: 0 20px 80px rgba(102, 126, 234, 0.7);
            }
        }
        
        .cronometro-header {
            background: rgba(255, 255, 255, 0.15);
            backdrop-filter: blur(10px);
            padding: 2rem;
            text-align: center;
            border-bottom: 2px solid rgba(255, 255, 255, 0.2);
            position: relative;
            overflow: hidden;
        }
        
        .cronometro-hearts-background {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            z-index: 0;
        }
        
        .cronometro-heart {
            position: absolute;
            color: rgba(255, 255, 255, 0.3);
            font-size: 1.5rem;
            animation: heartPulse 2s ease-in-out infinite;
        }
        
        .cronometro-heart.small {
            font-size: 1rem;
            animation-duration: 1.5s;
        }
        
        .cronometro-heart.medium {
            font-size: 1.5rem;
            animation-duration: 2s;
        }
        
        .cronometro-heart.large {
            font-size: 2rem;
            animation-duration: 2.5s;
        }
        
        .cronometro-heart.xlarge {
            font-size: 2.5rem;
            animation-duration: 3s;
        }
        
        @keyframes heartPulse {
            0%, 100% {
                transform: scale(0.8);
                opacity: 0.2;
            }
            50% {
                transform: scale(1.2);
                opacity: 0.5;
            }
        }
        
        .cronometro-header h2 {
            color: white;
            font-weight: bold;
            font-size: 2rem;
            margin: 0;
            text-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
            animation: bounceIn 0.8s ease-out;
            position: relative;
            z-index: 1;
        }
        
        .cronometro-header p {
            color: rgba(255, 255, 255, 0.9);
            font-size: 1.1rem;
            margin-top: 0.5rem;
            text-shadow: 0 1px 5px rgba(0, 0, 0, 0.2);
            position: relative;
            z-index: 1;
        }
        
        .cronometro-body {
            padding: 3rem 2rem;
            text-align: center;
        }
        
        .countdown-container {
            display: flex;
            justify-content: center;
            gap: 1.5rem;
            flex-wrap: wrap;
            margin: 2rem 0;
        }
        
        .countdown-item {
            background: rgba(255, 255, 255, 0.2);
            backdrop-filter: blur(10px);
            border-radius: 15px;
            padding: 1.5rem;
            min-width: 100px;
            border: 2px solid rgba(255, 255, 255, 0.3);
            box-shadow: 0 8px 20px rgba(0, 0, 0, 0.2);
            transition: transform 0.3s ease;
            animation: float 3s ease-in-out infinite;
        }
        
        .countdown-item:nth-child(1) { animation-delay: 0s; }
        .countdown-item:nth-child(2) { animation-delay: 0.2s; }
        .countdown-item:nth-child(3) { animation-delay: 0.4s; }
        .countdown-item:nth-child(4) { animation-delay: 0.6s; }
        
        @keyframes float {
            0%, 100% {
                transform: translateY(0px);
            }
            50% {
                transform: translateY(-10px);
            }
        }
        
        .countdown-item:hover {
            transform: translateY(-5px) scale(1.05);
            background: rgba(255, 255, 255, 0.3);
        }
        
        .countdown-number {
            font-size: 3rem;
            font-weight: bold;
            color: white;
            text-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
            line-height: 1;
            margin-bottom: 0.5rem;
            animation: numberPulse 1s ease-in-out infinite;
        }
        
        @keyframes numberPulse {
            0%, 100% {
                transform: scale(1);
            }
            50% {
                transform: scale(1.1);
            }
        }
        
        .countdown-label {
            font-size: 0.9rem;
            color: rgba(255, 255, 255, 0.9);
            text-transform: uppercase;
            letter-spacing: 1px;
            font-weight: 600;
            text-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
        }
        
        .cronometro-message {
            color: white;
            font-size: 1.2rem;
            margin-top: 2rem;
            text-shadow: 0 2px 5px rgba(0, 0, 0, 0.3);
            font-weight: 500;
        }
        
        .cronometro-motivacional {
            background: rgba(255, 255, 255, 0.15);
            backdrop-filter: blur(10px);
            border-radius: 15px;
            padding: 1.5rem;
            margin-top: 1.5rem;
            border: 2px solid rgba(255, 255, 255, 0.3);
            color: white;
            text-shadow: 0 2px 5px rgba(0, 0, 0, 0.3);
            animation: fadeInUp 0.8s ease-out;
        }
        
        @keyframes fadeInUp {
            from {
                opacity: 0;
                transform: translateY(20px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }
        
        @keyframes heartbeat {
            0%, 100% {
                transform: scale(1);
            }
            25% {
                transform: scale(1.2);
            }
            50% {
                transform: scale(1);
            }
            75% {
                transform: scale(1.15);
            }
        }
        
        .cronometro-icon {
            font-size: 3.5rem;
            color: white;
            margin-bottom: 1rem;
            filter: drop-shadow(0 4px 15px rgba(255, 255, 255, 0.4));
            animation: gentlePulse 2s ease-in-out infinite;
        }
        
        @keyframes gentlePulse {
            0%, 100% {
                transform: scale(1);
                opacity: 1;
            }
            50% {
                transform: scale(1.05);
                opacity: 0.9;
            }
        }
        
        .cronometro-icon-wrapper {
            position: relative;
            display: inline-block;
            z-index: 1;
        }
        
        .cronometro-icon-wrapper::before {
            content: '';
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 120%;
            height: 120%;
            border-radius: 50%;
            background: radial-gradient(circle, rgba(255, 255, 255, 0.3) 0%, transparent 70%);
            animation: ripple 2s ease-out infinite;
        }
        
        @keyframes ripple {
            0% {
                transform: translate(-50%, -50%) scale(0.8);
                opacity: 0.8;
            }
            100% {
                transform: translate(-50%, -50%) scale(1.3);
                opacity: 0;
            }
        }
        
        .btn-fechar-cronometro {
            background: rgba(255, 255, 255, 0.2);
            border: 2px solid rgba(255, 255, 255, 0.3);
            color: white;
            padding: 0.75rem 2rem;
            border-radius: 25px;
            font-weight: bold;
            transition: all 0.3s ease;
            margin-top: 1.5rem;
        }
        
        .btn-fechar-cronometro:hover {
            background: rgba(255, 255, 255, 0.3);
            transform: scale(1.05);
            color: white;
        }

        /* Garantir que o rodapé não seja afetado pelo backdrop do modal */
        body.modal-open .rodape-personalizado {
            position: relative !important;
            z-index: 1051 !important;
            display: block !important;
            visibility: visible !important;
            opacity: 1 !important;
        }

        /* Estilos para botões flutuantes */
        .floating-btn {
            text-decoration: none !important;
        }

        .floating-btn:hover,
        .floating-btn:focus,
        .floating-btn:active {
            text-decoration: none !important;
            outline: none !important;
            border: none !important;
        }

        /* Menu Flutuante de Navegação */
        .floating-nav-menu {
            position: fixed;
            right: 20px;
            bottom: 245px;
            z-index: 1001;
        }

        .floating-nav-btn {
            width: 60px;
            height: 60px;
            border-radius: 50%;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
            cursor: pointer;
            transition: all 0.3s ease;
            color: white;
            font-size: 20px;
        }

        .floating-nav-btn:hover {
            transform: scale(1.1);
            box-shadow: 0 6px 20px rgba(102, 126, 234, 0.6);
        }

        .floating-nav-btn.active {
            transform: rotate(45deg);
        }

        .floating-nav-items {
            position: absolute;
            bottom: 80px;
            right: 0;
            display: none;
            flex-direction: column;
            gap: 10px;
            opacity: 0;
            transform: translateY(20px);
            transition: all 0.3s ease;
        }

        .floating-nav-items.active {
            display: flex;
            opacity: 1;
            transform: translateY(0);
        }

        .floating-nav-item {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 12px 18px;
            background: white;
            border-radius: 30px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            color: #333;
            text-decoration: none;
            transition: all 0.3s ease;
            white-space: nowrap;
        }

        .floating-nav-item:hover {
            transform: translateX(5px);
            box-shadow: 0 6px 20px rgba(0, 0, 0, 0.2);
            text-decoration: none;
            color: #667eea;
        }

        .floating-nav-item i {
            font-size: 18px;
            width: 20px;
            text-align: center;
        }

        .floating-nav-item span {
            font-size: 14px;
            font-weight: 500;
        }

        /* Ocultar menu flutuante no desktop */
        @media (min-width: 992px) {
            .floating-nav-menu {
                display: none !important;
                visibility: hidden !important;
                opacity: 0 !important;
                pointer-events: none !important;
            }
        }

        /* Mostrar menu apenas no mobile */
        @media (max-width: 991px) {
            .floating-nav-menu {
                display: block !important;
                visibility: visible !important;
            }
        }

        .progress-bar {
            transition: width 0.3s ease;
        }
        .premio-card {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            background-size: cover;
            background-position: center;
            background-repeat: no-repeat;
            color: white;
            border-radius: 15px;
            padding: 2rem;
            margin-bottom: 2rem;
            box-shadow: 0 8px 25px rgba(102, 126, 234, 0.3);
            position: relative;
            overflow: hidden;
            min-height: 200px;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
        }

        .premio-card::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0, 0, 0, 0.3);
            z-index: 1;
        }

        .premio-card > * {
            position: relative;
            z-index: 2;
        }

        /* Background gerenciável para o cabeçalho */
        .premio-card {
            background-size: cover;
            background-position: center;
            background-repeat: no-repeat;
        }

        /* Fallback para quando não há imagem */
        .premio-card:not([style*="background-image"]) {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        }

        /* Background de trevo quando não há imagem personalizada */

        /* Responsividade para mobile */
        @media (max-width: 768px) {
            .premio-card {
                background-attachment: scroll;
                min-height: 150px;
                padding: 1.5rem;
            }

            .premio-card h1 {
                font-size: 2rem;
            }

            .premio-card h2 {
                font-size: 1.25rem;
            }

            .premio-card p {
                font-size: 0.9rem;
            }

            /* Layout mobile - números no topo */
            .formulario-compra {
                margin-top: 0;
            }

            .formulario-compra h4 {
                font-size: 1.5rem;
                margin-bottom: 1rem;
            }

            /* Grid de números mais compacto no mobile */
            .numero-grid {
                gap: 8px;
            }

            .numero-card {
                min-height: 50px;
                font-size: 0.9rem;
            }

            /* Botões de filtro mais compactos */
            .filtros-numeros .btn {
                padding: 0.5rem 0.75rem;
                font-size: 0.85rem;
            }

            /* Carrinho mais compacto */
            .carrinho-compra {
                position: fixed;
                bottom: 0;
                left: 0;
                right: 0;
                z-index: 1000;
                border-radius: 0;
                box-shadow: 0 -4px 20px rgba(0,0,0,0.15);
            }

            .carrinho-compra .card-body {
                padding: 1rem;
            }

            /* Adicionar padding-bottom ao body para não sobrepor o carrinho - removido pois causava problema no rodapé */
            /* body {
                padding-bottom: 120px;
            } */
        }
        .stats-card {
            background: white;
            border-radius: 10px;
            padding: 1.5rem;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            margin-bottom: 1rem;
        }

        .stats-card .card-title {
            margin-bottom: 15px !important;
        }

        /* Padronizar margem inferior dos títulos principais */
        .formulario-compra h4 {
            margin-bottom: 15px !important;
        }

        .premio-card h1 {
            margin-bottom: 15px !important;
        }

        .premio-card h2 {
            margin-bottom: 15px !important;
        }
        .numero-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
            gap: 1rem;
            max-height: 500px;
            overflow-y: auto;
            padding: 1rem;
            border: 1px solid #dee2e6;
            border-radius: 10px;
            background-color: #f8f9fa;
        }

        .numero-card {
            background: white;
            border-radius: 15px;
            padding: 1.5rem 1rem;
            text-align: center;
            border: 1px solid #e0e0e0;
            transition: all 0.3s ease;
            cursor: pointer;
            position: relative;
            min-height: 180px;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
        }

        .numero-card:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
            border-color: #28a745;
        }

        .numero-card.numero-selecionado {
            border-color: #28a745;
            background: linear-gradient(135deg, #f8fff8 0%, #e8f5e8 100%);
            box-shadow: 0 4px 12px rgba(40, 167, 69, 0.2);
        }


        .numero-btn-text {
            font-size: 0.9rem;
            color: #666;
            font-weight: 500;
        }

        .numero-card.numero-selecionado .numero-btn-text {
            color: #28a745;
            font-weight: bold;
        }

        /* Efeito de bola de bingo para números selecionados */
        .numero-card.numero-selecionado {
            background:
                radial-gradient(circle at 20% 20%, rgba(255, 255, 255, 0.9), transparent 50%),
                radial-gradient(circle at 80% 80%, rgba(40, 167, 69, 0.1), transparent 50%),
                linear-gradient(135deg, #f8fff8 0%, #e8f5e8 100%);
            border: 3px solid #28a745;
            box-shadow:
                0 8px 20px rgba(40, 167, 69, 0.3),
                inset 0 2px 4px rgba(255, 255, 255, 0.8),
                inset 0 -2px 4px rgba(40, 167, 69, 0.2);
            transform: translateY(-4px) scale(1.05);
            position: relative;
            overflow: hidden;
        }

        .numero-card.numero-selecionado::before {
            content: '';
            position: absolute;
            top: -50%;
            left: -50%;
            width: 200%;
            height: 200%;
            background:
                radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.3), transparent 40%),
                radial-gradient(circle at 70% 70%, rgba(40, 167, 69, 0.1), transparent 40%);
            animation: rotateGlow 4s linear infinite;
            z-index: 0;
        }

        .numero-card.numero-selecionado .numero-display,
        .numero-card.numero-selecionado .foto-placeholder,
        .numero-card.numero-selecionado .numero-btn-text {
            position: relative;
            z-index: 1;
        }

        .numero-card.numero-selecionado .numero-display {
            background: radial-gradient(circle at 30% 30%, #ffffff, #d4edda);
            border: 2px solid #28a745;
            box-shadow:
                0 4px 8px rgba(40, 167, 69, 0.2),
                inset 0 1px 2px rgba(255, 255, 255, 0.9);
        }

        .numero-card.numero-selecionado .foto-placeholder {
            background: radial-gradient(circle at 30% 30%, #ffffff, #1d8d24);
            border: 2px solid #28a745;
            box-shadow:
                0 4px 8px rgba(40, 167, 69, 0.2),
                inset 0 1px 2px rgba(255, 255, 255, 0.8);
        }

        /* Animações */
        @keyframes bounceIn {
            0% {
                transform: scale(0.3) translateY(-20px);
                opacity: 0;
            }
            50% {
                transform: scale(1.1) translateY(-8px);
                opacity: 0.8;
            }
            100% {
                transform: translateY(-4px) scale(1.05);
                opacity: 1;
            }
        }

        /* Garantir que animações sejam aplicadas corretamente */
        .numero-card.numero-selecionado {
            animation-name: bounceIn;
            animation-duration: 0.6s;
            animation-timing-function: ease-out;
            animation-fill-mode: forwards;
        }

        @keyframes rotateGlow {
            0% {
                transform: rotate(0deg);
            }
            100% {
                transform: rotate(360deg);
            }
        }

        /* Efeito de hover melhorado para números selecionados */
        .numero-card.numero-selecionado:hover {
            transform: translateY(-6px) scale(1.08);
            box-shadow:
                0 12px 25px rgba(40, 167, 69, 0.4),
                inset 0 2px 4px rgba(255, 255, 255, 0.8),
                inset 0 -2px 4px rgba(40, 167, 69, 0.2);
        }

        /* Estilo para números na lista (bolas de sorteio) */
        .numero-bola {
            display: inline-block;
            width: 40px;
            height: 40px;
            background: radial-gradient(circle at 30% 30%, #ffffff, #e3ffd1);
            border: 2px solid #8BC34A;
            border-radius: 50%;
            text-align: center;
            line-height: 36px;
            font-weight: bold;
            font-size: 14px;
            color: #609016;
            box-shadow:
                0 4px 8px rgba(33, 150, 243, 0.3),
                inset 0 1px 2px rgba(255, 255, 255, 0.8),
                inset 0 -1px 2px rgba(33, 243, 162, 0.2);
            margin: 2px;
            position: relative;
            overflow: hidden;
        }

        .numero-bola::before {
            content: '';
            position: absolute;
            top: -50%;
            left: -50%;
            width: 200%;
            height: 200%;
            background: radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.4), transparent 40%);
            animation: rotateGlow 3s linear infinite;
        }

        .numero-bola span {
            position: relative;
            z-index: 1;
        }

        .alert-info {
            background: linear-gradient(135deg, #45cd78 0%, #218c49 100%);
        }

        /* Sistema de Status com Corações */
        .status-display {
            display: flex;
            align-items: center;
            justify-content: center;
            margin-bottom: 1rem;
            padding: 0.5rem;
            background: rgba(255, 255, 255, 0.1);
            border-radius: 10px;
            backdrop-filter: blur(10px);
        }

        .status-heart {
            font-size: 1.5rem;
            margin-right: 8px;
            vertical-align: middle;
            filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3));
        }

        .status-text {
            font-weight: bold;
            font-size: 1rem;
            color: white;
            text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
        }

        /* Cores dos status */
        .status-heart.rascunho {
            color: #6c757d; /* Cinza */
        }

        .status-heart.ativa {
            color: #28a745; /* Verde */
        }

        .status-heart.pausada {
            color: #ffc107; /* Amarelo */
        }

        .status-heart.finalizada {
            color: #fd7e14; /* Laranja */
        }

        .status-heart.sorteada {
            color: #007bff; /* Azul */
        }

        .numero-disponivel:hover {
            background-color: #eff7e3;
        }

        .numero-display {
            font-size: 1.5rem;
            font-weight: bold;
            color: #4b975b;
            border-bottom: 1px solid #e0e0e0;
            padding-bottom: 0px;
            background: #f1fbf1;
            border-radius: 50px;
            width: auto;
            padding-left: 17px;
            padding-right: 17px;
            margin: 0 auto;
            margin-bottom: 20px;
            position: relative;
        }

        .foto-placeholder {
            width: 80px;
            height: 80px;
            border-radius: 50%;
            border: 2px dotted #ffffff;
            margin: 0 auto 1rem;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #d1d1d1;
        }

        .foto-placeholder i {
            font-size: 2.5rem;
            color: #ffffff;
        }

        .foto-placeholder img {
            width: 100%;
            height: 100%;
            border-radius: 50%;
            object-fit: cover;
        }

        .numero-card.numero-vendido .foto-placeholder {
            background: #adc883;
            border: 2px solid #4b975b;
        }

        .numero-card.numero-vendido .numero-display {
            background: #e8f5e8;
            color: #2d5a3d;
        }

        .numero-card.numero-vendido .numero-btn-text {
            color: #2d5a3d;
            font-weight: bold;
            font-size: 0.8rem;
        }

        /* Indicador de presente no canto inferior direito */
        .presente-indicator {
            position: absolute;
            bottom: 1px;
            right: 1px;
            z-index: 10;
            pointer-events: none;
            width: 32px;
            height: 32px;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        
        .presente-indicator img {
            width: 20px;
            height: 20px;
            object-fit: contain;
        }
        
        /* Garantir que o card tenha position relative */
        .numero-card.numero-vendido {
            position: relative;
            cursor: default;
        }
        
        .numero-card.numero-vendido:hover {
            transform: none;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            border-color: #e0e0e0;
        }
        
        /* Esconder números doados pelo usuário na aba vendidos */
        .numero-card.numero-doado-pelo-usuario {
            /* Mantém o card visível em outras abas, mas será escondido via JavaScript quando filtrar por vendidos */
        }

        /* Estilos para números reservados */
        .numero-reservado {
            background: linear-gradient(135deg, #fff3cd 0%, #ffeaa7 100%);
            border: 2px solid #ffc107;
            cursor: default;
        }
        
        .numero-card.numero-reservado {
            cursor: default;
        }
        
        .numero-card.numero-reservado:hover {
            transform: none;
        }

        .numero-reservado:hover {
            transform: none;
            box-shadow: 0 4px 8px rgba(255, 193, 7, 0.3);
        }

        .numero-reservado .numero-display {
            color: #856404;
        }

        .numero-reservado .numero-btn-text {
            color: #856404;
            font-weight: bold;
        }

        /* Estilos para números recebidos como presente */
        .numero-presenteado-item {
            cursor: pointer;
            transition: all 0.3s ease;
        }

        .numero-presenteado-item:hover {
            transform: translateY(-3px) scale(1.05);
            box-shadow: 0 4px 12px rgba(255, 107, 107, 0.4) !important;
            border-color: #fff !important;
        }

        .numero-presenteado-item:active {
            transform: translateY(-1px) scale(1.02);
        }

        /* Estilos para filtros */
        .filtros-numeros {
            text-align: center;
            margin: 20px 0;
        }

        .filtros-numeros .btn-group {
            display: flex;
            gap: 8px;
            justify-content: center;
            flex-wrap: wrap;
        }

        .filtros-numeros .btn-group .btn {
            border-radius: 8px !important;
            font-size: 0.9rem;
            padding: 10px 20px;
            font-weight: 500;
            border: 2px solid;
            transition: all 0.3s ease;
            min-width: 120px;
        }

        /* Sobrescrever regras do Bootstrap que removem border-radius */
        .filtros-numeros .btn-group .btn:not(:last-child) {
            border-top-right-radius: 8px !important;
            border-bottom-right-radius: 8px !important;
        }

        .filtros-numeros .btn-group .btn:not(:first-child) {
            border-top-left-radius: 8px !important;
            border-bottom-left-radius: 8px !important;
        }

        .filtros-numeros .btn.filtro-ativo {
            color: white;
            border-color: transparent;
            box-shadow: 0 4px 8px rgba(0,0,0,0.2);
        }

        /* Ícones herdam cor do botão quando ativo */
        .filtros-numeros .btn.filtro-ativo i {
            color: inherit !important;
        }

        /* Estilos específicos para cada filtro ativo */
        .filtros-numeros .btn[data-filtro="todos"].filtro-ativo {
            background-color: #007bff; /* Azul para Ver Tudo */
        }

        .filtros-numeros .btn[data-filtro="disponiveis"].filtro-ativo {
            background-color: #dc3545; /* Vermelho para Disponíveis */
        }

        .filtros-numeros .btn[data-filtro="reservados"].filtro-ativo {
            background-color: #ffc107; /* Amarelo para Reservados */
            color: #212529; /* Texto escuro para contraste */
        }

        .filtros-numeros .btn[data-filtro="vendidos"].filtro-ativo {
            background-color: #28a745; /* Verde para Vendidos */
        }

        .filtros-numeros .btn:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        }

        .filtros-numeros .btn:not(.filtro-ativo):hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }
        .formulario-compra {
            background: white;
            border-radius: 15px;
            padding: 2rem;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        }
        .btn-comprar {
            background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
            color: white;
            border: none;
            padding: 12px 30px;
            font-weight: bold;
            border-radius: 25px;
            transition: all 0.3s ease;
        }
        .btn-comprar:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 8px rgba(40, 167, 69, 0.3);
        }
        .btn-login {
            background: linear-gradient(135deg, #007bff 0%, #6610f2 100%);
            color: white;
            border: none;
            padding: 10px 25px;
            font-weight: bold;
            border-radius: 20px;
        }
        .btn-login:hover {
            color: #d0ddff;
            transform: translateY(-1px);
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }
        .btn-login:active {
            color: #d0ddff;
            transform: translateY(0px);
            box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
        }
        .alert-info {
            background: linear-gradient(135deg, #17a2b8 0%, #138496 100%);
            color: white;
            border: none;
            border-radius: 10px;
        }
        .invalid-feedback {
            display: block;
            width: 100%;
            margin-top: 0.25rem;
            font-size: 0.875rem;
            color: #dc3545;
            background: transparent;
            border: none;
            border-radius: 0;
            padding: 5px 0;
            margin-top: 5px;
            box-shadow: none;
        }
        .is-invalid {
            border-color: #dc3545;
            box-shadow: 0 0 0 0.2rem rgba(220, 53, 69, 0.25);
        }

        /* Remover validação HTML nativa */
        input:invalid {
            box-shadow: none;
        }

        input:invalid:focus {
            box-shadow: 0 0 0 0.2rem rgba(0, 123, 255, 0.25);
        }
        .alert-danger {
            background: linear-gradient(135deg, #dc3545 0%, #c82333 100%);
            color: white;
            border: none;
            border-radius: 10px;
        }
        .alert-danger ul {
            margin-bottom: 0;
        }

        /* Cor de fundo da página - sempre aplicada */
        body {
            background-color: {{ $rifa->sbt_background_color ?? '#f8f9fa' }} !important;
            position: relative !important;
            min-height: 100vh !important;
        }

        /* Garantir que a cor de fundo seja aplicada em todos os elementos */
        html {
            background-color: {{ $rifa->sbt_background_color ?? '#f8f9fa' }} !important;
        }

        .container, .container-fluid {
            background-color: transparent !important;
        }

        /* Sobrescrever classes Bootstrap que podem interferir */
        .bg-light {
            background-color: {{ $rifa->sbt_background_color ?? '#f8f9fa' }} !important;
        }

        /* Background SVG SBT - apenas quando habilitado */
        @if($rifa->sbt_background_enabled && $rifa->sbt_svg_file)
        body {
            background-image: url('{{ asset("images/{$rifa->sbt_svg_file}") }}') !important;
            background-size: {{ $rifa->sbt_background_size ?? '600' }}px {{ $rifa->sbt_background_size ?? '600' }}px !important;
            background-repeat: {{ $rifa->sbt_background_repeat ?? 'repeat' }} !important;
            background-position: {{ $rifa->sbt_background_position ?? '0 0' }} !important;
            background-attachment: {{ $rifa->sbt_background_attachment ?? 'fixed' }} !important;
            background-origin: border-box !important;
            background-clip: border-box !important;
        }
        @endif

        /* CSS customizado para o background SVG */
        @if($rifa->sbt_background_custom_css)
        body {
            {{ $rifa->sbt_background_custom_css }}
        }
        @endif

        /* Modal PIX Styles */
        #modalPagamentoPix {
            z-index: 9999 !important;
        }

        #modalPagamentoPix .modal-backdrop {
            z-index: 9999 !important;
        }

        /* Modal de CPF deve aparecer acima do modal de pagamento PIX */
        #modalCPF {
            z-index: 10060 !important;
        }

        #modalCPF .modal-backdrop {
            z-index: 10059 !important;
        }

        /* Modal Presentear Número deve aparecer acima do modal Meus Números */
        #modalPresentearNumero {
            z-index: 10050 !important;
        }

        #modalPresentearNumero .modal-backdrop {
            z-index: 10049 !important;
        }

        /* Modal Meus Números */
        #modalMeusNumeros {
            z-index: 10000 !important;
        }

        #modalMeusNumeros .modal-backdrop {
            z-index: 9999 !important;
        }

        /* Botão de simulação PIX */
        #pix-simulacao {
            z-index: 99999 !important;
            position: relative !important;
        }

        #btn-simular-pix {
            z-index: 99999 !important;
            position: relative !important;
        }

        /* SweetAlert z-index para aparecer acima do modal PIX */
        .swal2-popup {
            z-index: 999999 !important;
        }

        .swal2-container {
            z-index: 999999 !important;
        }

        .swal2-backdrop {
            z-index: 999998 !important;
        }

        /* Cronômetro PIX */
        .cronometro-item {
            margin-bottom: 1rem;
        }

        .cronometro-circle {
            width: 60px;
            height: 60px;
            border-radius: 50%;
            background: linear-gradient(135deg, #5e73e8 0%, #8f53fb 100%);
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 0.5rem;
            color: white;
            font-weight: bold;
            font-size: 1.2rem;
            position: relative;
            overflow: hidden;
        }

        .cronometro-circle::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            border-radius: 50%;
            border: 3px solid transparent;
            border-top-color: rgba(255, 255, 255, 0.3);
            animation: spin 1s linear infinite;
        }

        @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }

        /* QR Code Container */
        #qrcode-container {
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 200px;
            background: #f8f9fa;
            border-radius: 10px;
            border: 2px dashed #dee2e6;
        }

        #qrcode-container img {
            max-width: 200px;
            max-height: 200px;
            border-radius: 10px;
        }

        /* Progress Bar Animation */
        .progress-bar-animated {
            animation: progress-bar-stripes 1s linear infinite;
        }

        @keyframes progress-bar-stripes {
            0% { background-position: 1rem 0; }
            100% { background-position: 0 0; }
        }
    </style>

    <!-- Debug: Valores do background -->
    <!-- Cor de fundo: {{ $rifa->sbt_background_color ?? 'não definida' }} -->
    <!-- SBT habilitado: {{ $rifa->sbt_background_enabled ? 'sim' : 'não' }} -->
    <!-- Arquivo SVG: {{ $rifa->sbt_svg_file ?? 'não definido' }} -->
    <!-- Tamanho do background: {{ $rifa->sbt_background_size ?? 'não definido' }}px -->
</head>
<body>

    <div class="container">
        <!-- Header -->
        <div class="row">
            <div class="col-12">
                <div class="premio-card text-center"
                     style="background-image: url('{{ $rifa->imagem_cabecalho ? asset('storage/' . $rifa->imagem_cabecalho) : asset('images/back-default-cabecalho-rifa.jpg') }}'); background-position: {{ $rifa->imagem_cabecalho_position ?? 'center' }};">

                    <h1 class="display-4">
                        <i class="fas fa-gift me-3"></i>{{ $rifa->titulo }}
                    </h1>
                    <h2 class="h3">{{ $rifa->premio }}</h2>
                    <p class="lead">{{ $rifa->descricao }}</p>
                </div>
            </div>
        </div>

        <div class="content-wrapper">
        <div class="row">
            <!-- Estatísticas -->
            <div class="col-lg-4">
                @php
                    $imagensProduto = $rifa->galeriaProduto->filter(function($item) {
                        return $item->isImagem();
                    });
                    $totalImagensProduto = $imagensProduto->count();

                    $imagensProblema = $rifa->galeriaProblema->filter(function($item) {
                        return $item->isImagem();
                    });
                    $totalImagensProblema = $imagensProblema->count();
                @endphp

                <!-- Galeria do Produto -->
                @if($rifa->galeriaProduto->count() > 0)
                <div class="stats-card mb-3" id="cardGaleriaProduto">
                    <h5 class="card-title" style="margin-bottom: 15px;">
                        <i class="fas fa-images me-2"></i>{{ $rifa->title_galeria_produto ?? 'Galeria do Produto' }}
                    </h5>

                    <div class="d-flex align-items-center" style="gap: -10px;">
                        @foreach($imagensProduto->take(4) as $item)
                            <img src="{{ $item->url }}"
                                 class="rounded-circle border border-2 border-white galeria-thumb-circle"
                                 style="width: 45px; height: 45px; object-fit: cover; cursor: pointer; {{ $loop->index > 0 ? 'margin-left: -15px;' : '' }} z-index: {{ 5 - $loop->index }}; position: relative;"
                                 alt="Produto"
                                 onclick="abrirLightbox({{ $loop->index }}, 'produto')"
                                 data-gallery="produto">
                        @endforeach

                        @if($totalImagensProduto > 4)
                            <div class="rounded-circle border border-2 border-white bg-light d-flex align-items-center justify-content-center"
                                 style="width: 45px; height: 45px; cursor: pointer; margin-left: -15px; z-index: 1; position: relative;"
                                 onclick="abrirLightbox(4, 'produto')">
                                <strong class="text-muted">+{{ $totalImagensProduto - 4 }}</strong>
                        </div>
                        @endif
                    </div>
                        </div>
                @endif

                <!-- Galeria do Problema -->
                @if($rifa->galeriaProblema->count() > 0)
                <div class="stats-card mb-3" id="cardOQueSeraSolucionado">
                    <h5 class="card-title" style="margin-bottom: 15px;">
                        <i class="fas fa-heart me-2"></i>{{ $rifa->title_galeria_problema ?? 'O que será solucionado' }}
                    </h5>

                    <div class="d-flex align-items-center" style="gap: -10px;">
                        @foreach($imagensProblema->take(4) as $item)
                            <img src="{{ $item->url }}"
                                 class="rounded-circle border border-2 border-white galeria-thumb-circle"
                                 style="width: 45px; height: 45px; object-fit: cover; cursor: pointer; {{ $loop->index > 0 ? 'margin-left: -15px;' : '' }} z-index: {{ 5 - $loop->index }}; position: relative;"
                                 alt="Problema"
                                 onclick="abrirLightbox({{ $loop->index }}, 'problema')"
                                 data-gallery="problema">
                        @endforeach

                        @if($totalImagensProblema > 4)
                            <div class="rounded-circle border border-2 border-white bg-light d-flex align-items-center justify-content-center"
                                 style="width: 45px; height: 45px; cursor: pointer; margin-left: -15px; z-index: 1; position: relative;"
                                 onclick="abrirLightbox(4, 'problema')">
                                <strong class="text-muted">+{{ $totalImagensProblema - 4 }}</strong>
                        </div>
                        @endif
                    </div>
                </div>
                @endif

                @php
                    $temDatas = false;
                    $datas = [];

                    // Verificar data_inicio de forma rigorosa
                    if (!is_null($rifa->data_inicio) && !empty($rifa->data_inicio) && $rifa->data_inicio != '0000-00-00 00:00:00' && $rifa->data_inicio != '') {
                        try {
                            $dataInicio = \Carbon\Carbon::parse($rifa->data_inicio);
                            if ($dataInicio->isValid() && $dataInicio->year > 2000) {
                                $temDatas = true;
                                $datas['inicio'] = $dataInicio;
                            }
                        } catch (\Exception $e) {
                            // Ignorar erros de parsing
                        }
                    }

                    // Verificar data_fim de forma rigorosa
                    if (!is_null($rifa->data_fim) && !empty($rifa->data_fim) && $rifa->data_fim != '0000-00-00 00:00:00' && $rifa->data_fim != '') {
                        try {
                            $dataFim = \Carbon\Carbon::parse($rifa->data_fim);
                            if ($dataFim->isValid() && $dataFim->year > 2000) {
                                $temDatas = true;
                                $datas['fim'] = $dataFim;
                            }
                        } catch (\Exception $e) {
                            // Ignorar erros de parsing
                        }
                    }

                    // Verificar data_sorteio de forma rigorosa
                    if (!is_null($rifa->data_sorteio) && !empty($rifa->data_sorteio) && $rifa->data_sorteio != '0000-00-00 00:00:00' && $rifa->data_sorteio != '') {
                        try {
                            $dataSorteio = \Carbon\Carbon::parse($rifa->data_sorteio);
                            if ($dataSorteio->isValid() && $dataSorteio->year > 2000) {
                                $temDatas = true;
                                $datas['sorteio'] = $dataSorteio;
                            }
                        } catch (\Exception $e) {
                            // Ignorar erros de parsing
                        }
                    }
                @endphp

                @if($temDatas)
                <div class="stats-card">
                    <h5 class="card-title">
                        <i class="fas fa-calendar me-2"></i>Datas Importantes
                    </h5>
                    <ul class="list-unstyled">
                        @if(isset($datas['inicio']))
                            <li><strong>Início:</strong> {{ $datas['inicio']->format('d/m/Y') }}</li>
                        @endif
                        @if(isset($datas['fim']))
                            <li><strong>Fim:</strong> {{ $datas['fim']->format('d/m/Y') }}</li>
                        @endif
                        @if(isset($datas['sorteio']))
                            <li><strong>Sorteio:</strong> {{ $datas['sorteio']->format('d/m/Y') }}</li>
                        @endif
                    </ul>
                </div>
                @endif

                <!-- Login -->
                <div class="stats-card" id="cardAreaParticipante">
                    <h5 class="card-title">
                        <i class="fas fa-user me-2"></i>Área do Participante
                    </h5>
                    <p class="small text-muted">Já comprou números? Faça login para acompanhar seus números da sorte.</p>
                    <button type="button" class="btn btn-login w-100" onclick="abrirModalLogin()">
                        <i class="fas fa-sign-in-alt me-2"></i>Fazer Login
                    </button>
                </div>

                <!-- Status do Usuário Logado -->
                <div class="stats-card" id="statusUsuarioLogado" style="display: none;">
                    <h5 class="card-title">
                        <i class="fas fa-user-check me-2"></i>Usuário Logado
                    </h5>

                    <!-- Foto do Usuário -->
                    <div class="text-center mb-3">
                        <div class="position-relative d-inline-block">
                            <img id="fotoUsuarioLogado" src="/images/default-avatar.svg" alt="Foto do usuário"
                                 class="rounded-circle"
                                 style="width: 100px; height: 100px; border: 4px solid #dadada !important; object-fit: cover; cursor: pointer;"
                                 onclick="alterarFotoUsuario()"
                                 title="Clique para alterar a foto">
                            <div class="position-absolute bottom-0 end-0">
                                <button type="button" class="btn btn-primary btn-sm rounded-circle p-1"
                                        onclick="alterarFotoUsuario()"
                                        style="width: 24px; height: 24px; font-size: 10px;"
                                        title="Alterar foto">
                                    <i class="fas fa-camera"></i>
                                </button>
                            </div>
                        </div>
                        <div class="mt-2">
                            <small class="text-muted">Clique na foto para alterar</small>
                </div>
            </div>

                    <div class="mb-3">
                        <div class="d-flex align-items-center mb-2">
                            <i class="fas fa-user-circle text-success me-2"></i>
                            <span id="nomeUsuarioLogado" class="fw-bold"></span>
                        </div>
                        <div class="d-flex align-items-center mb-2">
                            <i class="fas fa-envelope text-primary me-2"></i>
                            <span id="emailUsuarioLogado" class="text-muted small"></span>
                        </div>
                        <div class="d-flex align-items-center mb-2">
                            <i class="fas fa-phone text-info me-2"></i>
                            <span id="telefoneUsuarioLogado" class="text-muted small"></span>
                        </div>
                    </div>

                    <!-- Opção de Ver Compras -->
                    <div class="mb-3">
                        <button type="button" class="btn btn-outline-info btn-sm w-100" onclick="abrirModalMeusNumeros()">
                            <i class="fas fa-history me-2"></i>Meus Números
                        </button>
                    </div>

                    <!-- Opção de Cadastrar Endereço -->
                    <div class="mb-3">
                        <button type="button" class="btn btn-outline-primary btn-sm w-100" onclick="abrirModalEndereco()">
                            <i class="fas fa-map-marker-alt me-2"></i>Cadastrar Endereço de Entrega
                        </button>
                            </div>

                    <!-- Botão de Logout -->
                    <div class="mb-3">
                        <button type="button" class="btn btn-outline-danger btn-sm w-100" onclick="fazerLogout()">
                            <i class="fas fa-sign-out-alt me-2"></i>Sair
                        </button>
                            </div>
                            </div>

                <!-- Input oculto para upload de foto -->
                <input type="file" id="inputFotoUsuario" accept="image/*" style="display: none;" onchange="processarFotoUsuario(event)">
                            </div>

            <!-- Card O Sortudo (quando sorteio realizado) -->
            @if($rifa->sorteio_realizado && $rifa->num_ganhador)
            <div class="col-12 col-lg-8">
                <div class="formulario-compra" style="background: linear-gradient(135deg, #ffd700 0%, #ffed4e 100%); border: 3px solid #ffa500;">
                    <h4 style="color: #333; margin-bottom: 20px;">
                        <i class="fas fa-trophy me-2"></i>O Sortudo!
                    </h4>

                    <div class="text-center">
                        @php
                            $ganhador = $rifa->participantes()
                                ->whereHas('numeros', function($query) use ($rifa) {
                                    $query->where('numero', $rifa->num_ganhador);
                                })->first();
                        @endphp

                        @if($ganhador)
                        <div class="mb-4">
                            <img src="{{ $ganhador->foto ? asset('storage/' . $ganhador->foto) : 'https://ui-avatars.com/api/?name=' . urlencode($ganhador->nome) . '&size=200&background=667eea&color=fff' }}"
                                 alt="Foto do Ganhador"
                                 class="img-fluid rounded-circle mb-3"
                                 style="width: 150px; height: 150px; object-fit: cover; border: 5px solid #fff; box-shadow: 0 4px 15px rgba(0,0,0,0.2);">
                        </div>

                        <h2 style="color: #333; font-weight: bold; margin-bottom: 15px;">
                            {{ $ganhador->nome }}
                        </h2>

                        <div class="alert alert-success" style="border-radius: 15px; border: none;">
                            <h3 style="margin-bottom: 15px;">🎉 Número da Sorte: {{ $rifa->num_ganhador }} 🎉</h3>
                            <p class="mb-2"><strong>Email:</strong> {{ $ganhador->email }}</p>
                            <p class="mb-2"><strong>Telefone:</strong> {{ $ganhador->telefone }}</p>
                            @if($rifa->link_sorteio)
                            <p class="mb-0">
                                <strong>Confira o sorteio oficial:</strong><br>
                                <a href="{{ $rifa->link_sorteio }}" target="_blank" class="btn btn-primary mt-2">
                                    <i class="fas fa-external-link-alt me-2"></i>Ver Sorteio Oficial
                                </a>
                            </p>
                        @endif
                    </div>

                        <div class="text-center mt-4" style="padding: 20px; background: rgba(255,255,255,0.8); border-radius: 15px;">
                            <i class="fas fa-heart" style="color: #e74c3c; font-size: 2rem; margin-bottom: 10px;"></i>
                            <p style="font-size: 1.1rem; color: #333; margin: 0;">
                                <strong>Parabéns ao nosso ganhador!</strong><br>
                                <small style="color: #666;">Uma pessoa real, com compra confirmada!</small>
                            </p>
                            </div>
                        @else
                        <div class="alert alert-warning">
                            <i class="fas fa-info-circle me-2"></i>
                            O número <strong>{{ $rifa->num_ganhador }}</strong> foi sorteado, mas ainda não temos um comprador para esse número.
                            </div>
                        @endif
                            </div>
                            </div>
            </div>
            @else
            <!-- Seleção de Números -->
            <div class="col-12 col-lg-8">
                <!-- Card de Progresso -->
                <div class="stats-card mb-3" id="cardProgresso">
                    <div class="d-flex justify-content-between align-items-center mb-2">
                        <small class="text-muted"><i class="fas fa-chart-pie me-1"></i>Progresso: <strong>{{ number_format($percentualVendido, 1) }}%</strong></small>
                        <div class="d-flex gap-3">
                            <small class="text-success"><strong>{{ $numerosVendidosCount }}</strong> Vendidos</small>
                            <small class="text-primary"><strong>{{ $totalNumeros - $numerosVendidosCount }}</strong> Disponíveis</small>
                        </div>
                    </div>
                    <div class="progress" style="height: 8px;">
                        <div class="progress-bar bg-success" role="progressbar" style="width: {{ $percentualVendido }}%"></div>
                    </div>
                </div>

                <div class="formulario-compra" id="cardNumeros" style="margin-bottom: 40px;">
                    <h4>
                        <i class="fas fa-ticket-alt me-2"></i>Escolha seus números
                    </h4>

                    <!-- Filtros de Visualização -->
                    <div class="filtros-numeros mb-3">
                        <div class="btn-group" role="group" aria-label="Filtros de números">
                            <button type="button" class="btn btn-outline-primary btn-sm filtro-ativo" data-filtro="todos">
                                <i class="fas fa-eye me-1"></i>Ver Tudo
                            </button>
                            <button type="button" class="btn btn-outline-danger btn-sm" data-filtro="disponiveis">
                                <i class="fas fa-heart me-1"></i>Disponíveis
                            </button>
                            <button type="button" class="btn btn-outline-warning btn-sm" data-filtro="reservados">
                                <i class="fas fa-clock me-1"></i>Reservados
                            </button>
                            <button type="button" class="btn btn-outline-success btn-sm" data-filtro="vendidos">
                                <i class="fas fa-check me-1"></i>Vendidos
                            </button>
                        </div>
                    </div>

                    <!-- Grid de Números -->
                    <div class="numero-grid" id="numeroGrid">
                        @foreach($todosNumeros as $numero)
                            @if($numero->status === 'disponivel')
                            <div class="numero-card numero-disponivel"
                                 data-numero="{{ $numero->numero }}"
                                     data-status="disponivel"
                                 onclick="selecionarNumero(this)">
                                <div class="numero-display">
                                    {{ $numero->numero }}
                                    <i class="fas fa-heart numero-status-heart status-disponivel"></i>
                                </div>
                                <div class="foto-placeholder">
                                    <i class="fas fa-user"></i>
                                </div>
                                <div class="numero-btn-text">Clique para selecionar</div>
                            </div>
                            @elseif($numero->status === 'reservado')
                                <div class="numero-card numero-reservado"
                                     data-numero="{{ $numero->numero }}"
                                     data-status="reservado">
                                <div class="numero-display">
                                        {{ $numero->numero }}
                                        <i class="fas fa-heart numero-status-heart status-reservado"></i>
                                    </div>
                                    <div class="foto-placeholder">
                                        <i class="fas fa-user"></i>
                                    </div>
                                    <div class="numero-btn-text">Reservado</div>
                                </div>
                            @elseif($numero->status === 'vendido')
                                @php
                                    $ehDoadoPeloParticipante = isset($numerosDoadosPeloParticipante) && in_array($numero->numero, $numerosDoadosPeloParticipante);
                                    $ehRecebidoComoPresente = isset($numerosRecebidosComoPresente) && in_array($numero->numero, $numerosRecebidosComoPresente);
                                    $infoPresenteado = isset($mapaPresenteados[$numero->numero]) ? $mapaPresenteados[$numero->numero] : null;
                                    $ehDoado = $infoPresenteado !== null;
                                    
                                    // Se foi doado, usar informações do DOADOR (quem fez a doação), senão usar do participante
                                    $fotoExibir = null;
                                    $nomeExibir = 'Vendido';
                                    
                                    if ($ehDoado && $infoPresenteado) {
                                        // Quando é um presente, usar informações do PRESENTEADO (quem recebeu) para exibir nos cards
                                        // O campo 'nome' e 'foto' do mapa já contém as informações do presenteado
                                        
                                        if (isset($infoPresenteado['nome']) && !empty($infoPresenteado['nome'])) {
                                            $nomeExibir = $infoPresenteado['nome'];
                                        } elseif (isset($infoPresenteado['presenteado_nome']) && !empty($infoPresenteado['presenteado_nome'])) {
                                            $nomeExibir = $infoPresenteado['presenteado_nome'];
                                        }
                                        
                                        if (isset($infoPresenteado['foto']) && !empty($infoPresenteado['foto'])) {
                                            $fotoExibir = $infoPresenteado['foto'];
                                        } elseif (isset($infoPresenteado['presenteado_foto']) && !empty($infoPresenteado['presenteado_foto'])) {
                                            $fotoExibir = $infoPresenteado['presenteado_foto'];
                                        } elseif ($numero->participante && $numero->participante->foto) {
                                            // Fallback: usar foto do participante do RifaNumero (que é o recebedor)
                                            $fotoExibir = asset('storage/' . $numero->participante->foto);
                                        }
                                        
                                        // Se ainda não temos nome, usar do participante do RifaNumero (que é o recebedor)
                                        if (empty($nomeExibir) && $numero->participante && $numero->participante->nome) {
                                            $nomeExibir = $numero->participante->nome;
                                        }
                                    } elseif ($numero->participante && $numero->participante->nome) {
                                        // Se não é presente, usar informações do participante que comprou diretamente
                                        $nomeExibir = $numero->participante->nome;
                                        if ($numero->participante->foto) {
                                            $fotoExibir = asset('storage/' . $numero->participante->foto);
                                        }
                                    }
                                @endphp
                                <div class="numero-card numero-vendido {{ $ehDoadoPeloParticipante ? 'numero-doado-pelo-usuario' : '' }}"
                                     data-numero="{{ $numero->numero }}"
                                     data-status="vendido"
                                     data-eh-doado="{{ $ehDoadoPeloParticipante ? 'true' : 'false' }}"
                                     data-eh-presente-recebido="{{ $ehRecebidoComoPresente ? 'true' : 'false' }}">
                                    <div class="numero-display">
                                        {{ $numero->numero }}
                                    <i class="fas fa-heart numero-status-heart status-vendido"></i>
                                </div>
                                <div class="foto-placeholder">
                                        @if($fotoExibir)
                                            <img src="{{ $fotoExibir }}" alt="Foto do participante">
                                    @else
                                        <i class="fas fa-user"></i>
                                    @endif
                                </div>
                                <div class="numero-btn-text">
                                        {{ $nomeExibir }}
                                </div>
                                @if($ehDoado)
                                    <div class="presente-indicator">
                                        <img src="{{ asset('images/iconpresenteidentificador.svg') }}" alt="Presente">
                                    </div>
                                @endif
                            </div>
                            @endif
                        @endforeach
                    </div>

                    @if(isset($errors) && $errors->has('numeros'))
                        <div class="alert alert-danger mt-3">
                            <i class="fas fa-exclamation-triangle me-2"></i>{{ $errors->first('numeros') }}
                        </div>
                    @endif

                    <!-- Números Selecionados -->
                    <div class="mt-5" id="numerosSelecionados" style="display: none;">
                        <div class="row">
                            <div class="col-md-6">
                                <div class="d-flex align-items-center mb-3">
                                    <img src="{{ asset('images/my-number.svg') }}" alt="Meus Números" class="me-2" style="width: 24px; height: 24px;">
                                    <h6 class="mb-0">Meus números da sorte:</h6>
                                </div>
                                <div id="listaNumeros" class="mb-3 d-flex flex-wrap"></div>
                                <!-- Botões de controle do carrinho -->
                                <div class="d-flex gap-2" id="botoesControleCarrinho" style="display: none !important;">
                                    <button type="button" class="btn btn-sm btn-danger" onclick="limparCarrinho()">
                                        <i class="fas fa-trash me-1"></i>Limpar Carrinho
                                    </button>
                                </div>
                            </div>
                            <div class="col-md-6" id="totalCartContainer" style="margin-top: 0;">
                                <div class="d-flex align-items-center justify-content-end mb-3">
                                    <img src="{{ asset('images/total-cart.svg') }}" alt="Total" class="me-3 total-cart-icon">
                                    <div class="totalizador-container">
                                        <div class="total-label">Total Solidário:</div>
                                        <div class="total-value" id="valorTotal">R$ 0,00</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Botão de Comprar -->
                    <div class="d-grid mt-3">
                        <div class="btn btn-comprar" id="btnComprarFinal" style="cursor: pointer; opacity: 0.5; pointer-events: none;" disabled>
                            <img src="{{ asset('images/total-cart.svg') }}" alt="Carrinho" class="me-2" style="width: 20px; height: 20px; filter: brightness(0) invert(1);">
                            Comprar Números
                        </div>
                    </div>

                    <!-- Mensagem informativa sobre suporte -->
                    @if($rifa->numero_whatsapp)
                    <div class="mt-3 mb-3" style="text-align: center; padding: 12px; background: #fff9e3; border-bottom: 1px solid #e0e0e0; border-radius: 8px;">
                        <p style="margin: 0; font-size: 13px; color: #856404; line-height: 1.5;">
                            Após efetuar o pagamento <i class="fas fa-qrcode" style="margin-left: 4px; color: #856404;"></i>, se os seus números não aparecerem na área de vendidos 
                            <a href="https://wa.me/{{ $rifa->numero_whatsapp }}" 
                               target="_blank" 
                               style="color: white; font-weight: 600; text-decoration: none; cursor: pointer; background: orange; padding: 4px 8px; border-radius: 32px; margin-left: 3px; margin-right: 3px; display: inline-block;">
                                clique aqui
                            </a> 
                            e fale com o suporte.
                        </p>
                    </div>
                    @endif

                    <!-- Formulário de Dados (oculto - dados serão coletados via modal) -->
                    <form id="formularioCompra" method="POST" style="display: none;" onsubmit="return false;">
                        @csrf
                        <input type="hidden" name="nome" id="nomeInput">
                        <input type="hidden" name="email" id="emailInput">
                        <input type="hidden" name="telefone" id="telefoneInput">
                        <input type="hidden" name="telefone_ddi" id="telefoneDdiInput">
                        <input type="hidden" name="cpf" id="cpfInput">
                    </form>

                    <!-- Seção Pay Protected - SEMPRE VISÍVEL -->
                    <div class="container-full pay-protected" style="text-align: center; padding: 20px; line-height: 4px; display: block !important; visibility: visible !important; opacity: 1 !important;">
                        <div style="color: #2e8b2b; font-size: 20px;">
                            <i class="fa fa-lock" aria-hidden="true"></i>
                            SITE HOMOLOGADO
                            <img class="brand-pagbac" src="{{ asset('images/pagbank-logo-animado.gif') }}" style="border-radius: 15px; width: 114px; background: white; padding-right: 11px;">
                        </div>
                        <div class="info1" style="width: 100%;"><p style="color: #75a175; margin-top: 16px; font-size: 12px; width: 100%; margin: 0 auto; line-height: 20px; margin-bottom: -11px;">Este checkout utiliza tecnologia PagBank de processamento de transações</p></div>
                        <img class="pay-gif" src="{{ asset('images/cartoes.gif') }}" alt="Banner divulgação PagBank" style="border-radius: 125px; margin-top: 20px; border: 1px #aed7ac solid; max-width: 100%; width: 400px;">
                    </div>
                </div>
            </div>
                                @endif
                            </div>

        <!-- Regras -->
        @if($rifa->regras)
        <div class="row mt-4" id="rowRegras">
            <div class="col-12">
                <div class="stats-card" id="cardRegras">
                    <h5 class="card-title">
                        <i class="fas fa-gavel me-2"></i>Regras da Rifa
                    </h5>
                    <div class="regras">
                        {!! nl2br(e($rifa->regras_processadas)) !!}
                    </div>
                </div>
            </div>
        </div>
        @endif
        </div>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js?v={{ time() }}"></script>
    <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11?v={{ time() }}"></script>

    <!-- Configuração global do SweetAlert para z-index -->
    <script>
        // Configurar z-index global do SweetAlert para aparecer acima do modal PIX
        Swal.mixin({
            customClass: {
                popup: 'swal2-popup-high-zindex'
            }
        });

        // Adicionar CSS para z-index alto do SweetAlert
        const style = document.createElement('style');
        style.textContent = `
            .swal2-popup-high-zindex {
                z-index: 999999 !important;
            }
            .swal2-container {
                z-index: 999999 !important;
            }
            .swal2-backdrop {
                z-index: 999998 !important;
            }
        `;
        document.head.appendChild(style);
    </script>

    <!-- Cropper.js para crop de imagem -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.5.13/cropper.min.css">
    <script src="https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.5.13/cropper.min.js"></script>
    <!-- <script src="{{ asset('js/rifa-selecao.js') }}?v={{ time() }}"></script> -->
    <script>
        // Variáveis globais - DEVE SER DECLARADO ANTES DE QUALQUER FUNÇÃO
        let numerosSelecionados = [];

        // Declarar funções que serão definidas mais tarde para evitar erro
        let atualizarInterfaceVisual = function() {};
        let salvarNumerosSelecionados = async function() {};
        let atualizarInterface = function() {};
        
        // Função para abrir modal de login (definida cedo para evitar erro de referência)
        window.abrirModalLogin = function() {
            console.log('Abrindo modal de login');
            const modalLogin = document.getElementById('modalLogin');
            if (modalLogin) {
                const modal = new bootstrap.Modal(modalLogin);
                modal.show();
            } else {
                console.error('Modal de login não encontrado');
            }
        };

        // Função para atualizar interface diretamente (sem dependências)
        window.atualizarInterfaceDireta = function() {
            console.log('=== ATUALIZAR INTERFACE DIRETA ===');
            const divNumerosSelecionados = document.getElementById('numerosSelecionados');
            const listaNumeros = document.getElementById('listaNumeros');
            const valorTotal = document.getElementById('valorTotal');
            const btnComprar = document.getElementById('btnComprarFinal');

            console.log('Div carrinho:', divNumerosSelecionados);
            console.log('Lista números:', listaNumeros);
            console.log('Valor total:', valorTotal);
            console.log('Botão comprar:', btnComprar);

            if (!numerosSelecionados || numerosSelecionados.length === 0) {
                console.log('Nenhum número selecionado, escondendo carrinho');
            if (divNumerosSelecionados) divNumerosSelecionados.style.display = 'none';
                if (btnComprar) {
                    btnComprar.style.opacity = '0.5';
                    btnComprar.style.pointerEvents = 'none';
                    btnComprar.setAttribute('disabled', 'true');
                }
                return;
            }

            console.log('Mostrando carrinho com', numerosSelecionados.length, 'números');

            if (listaNumeros) {
                listaNumeros.innerHTML = numerosSelecionados.map(numero =>
                    `<div class="numero-bola-selecionado">
                        <span>${numero}</span>
                        <button class="btn-remover-numero" onclick="removerNumero('${numero}')">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>`
                ).join('');
                console.log('Lista de números atualizada');
            }

            if (valorTotal) {
                const valorElement = document.querySelector('[data-valor-numero]');
                const valorPorNumero = valorElement ? parseFloat(valorElement.getAttribute('data-valor-numero')) : 30;
                const total = numerosSelecionados.length * valorPorNumero;
                valorTotal.textContent = `R$ ${total.toFixed(2).replace('.', ',')}`;
                console.log('Valor total atualizado:', total, 'Valor por número:', valorPorNumero);
            }

            if (divNumerosSelecionados) {
                divNumerosSelecionados.style.display = 'block';
                console.log('Carrinho exibido');
            }

            if (btnComprar) {
                btnComprar.style.opacity = '1';
                btnComprar.style.pointerEvents = 'auto';
                btnComprar.removeAttribute('disabled');
                btnComprar.style.cursor = 'pointer';
                console.log('Botão comprar habilitado');
            }

            // Mostrar botão de limpar carrinho
            const botoesControleCarrinho = document.getElementById('botoesControleCarrinho');
            if (botoesControleCarrinho) {
                botoesControleCarrinho.style.display = 'flex';
                console.log('Botão limpar carrinho exibido');
            }
        };

        // Definir função global IMEDIATAMENTE para evitar erro
        window.selecionarNumero = function(elemento) {
            console.log('=== SELECIONAR NUMERO ===');
            const numero = elemento.dataset.numero;
            console.log('Número clicado:', numero);

            // Verificar se o número está vendido ou reservado - não permitir seleção
            if (elemento.classList.contains('numero-vendido') || elemento.classList.contains('numero-reservado')) {
                console.log('Número vendido ou reservado, ação não permitida');
                return;
            }

            // Verificar se numerosSelecionados está definido
            if (typeof numerosSelecionados === 'undefined') {
                console.error('numerosSelecionados não está definido ainda!');
                return;
            }

            if (elemento.classList.contains('numero-selecionado')) {
                // Desmarcar número
                elemento.classList.remove('numero-selecionado');
                numerosSelecionados = numerosSelecionados.filter(n => n !== numero);
                elemento.querySelector('.numero-btn-text').textContent = 'Clique para selecionar';
                console.log('Número desmarcado:', numero);

                // Remover foto/avatar do número
                if (typeof removerFotoDoNumero !== 'undefined') {
                    removerFotoDoNumero(elemento);
                }
            } else {
                // Marcar número
                elemento.classList.add('numero-selecionado');
                numerosSelecionados.push(numero);
                elemento.querySelector('.numero-btn-text').innerHTML = '<i class="fas fa-check me-1"></i>Selecionado';
                console.log('Número marcado:', numero);

                // Aplicar foto/avatar no número
                if (typeof aplicarFotoNoNumero !== 'undefined') {
                    aplicarFotoNoNumero(elemento);
                }
            }

            console.log('Números selecionados:', numerosSelecionados);
            console.log('Chamando salvarNumerosSelecionados...');

            // Salvar SEMPRE no backend PHP (mesmo sem login)
            try {
                console.log('Salvando números no backend PHP...');
                const chaveStorage = `rifa_{{$rifa->id}}_numeros_selecionados`;
                localStorage.setItem(chaveStorage, JSON.stringify(numerosSelecionados));
                console.log('✅ localStorage salvo:', numerosSelecionados);

                // Salvar também na sessão PHP
                const csrfToken = document.querySelector('meta[name="csrf-token"]');
                if (csrfToken) {
                    fetch(`/rifas/{{ $rifa->slug }}/salvar-numeros`, {
                        method: 'POST',
                        credentials: 'same-origin',
                        headers: {
                            'Content-Type': 'application/json',
                            'X-CSRF-TOKEN': csrfToken.getAttribute('content'),
                            'Accept': 'application/json'
                        },
                        body: JSON.stringify({
                            numeros: numerosSelecionados
                        })
                    }).then(response => response.json())
                    .then(data => {
                        if (data.success) {
                            console.log('✅ Números salvos na sessão PHP:', data.numeros);
                        } else {
                            console.error('Erro ao salvar na sessão PHP:', data.message);
                        }
                    }).catch(error => {
                        console.error('Erro ao salvar na sessão PHP:', error);
                    });
                }
            } catch (error) {
                console.error('Erro ao salvar números:', error);
            }

            console.log('Chamando atualizarInterface...');
            console.log('Números selecionados no momento:', numerosSelecionados);
            console.log('Quantidade:', numerosSelecionados.length);

            // Atualizar interface IMEDIATAMENTE sem aguardar
            atualizarInterfaceDireta();
        };

        // Cache busting - versão {{ time() }}
        // Versão: {{ time() }}
        // Timestamp: {{ new Date()->toISOString() }}
        // URL atual: {{ url()->current() }}
        // User Agent: {{ request()->userAgent() }}

        // LIMPEZA AGRESSIVA: Limpar TODOS os dados do localStorage
        const allKeys = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key) {
                allKeys.push(key);
            }
        }

        // Remover todas as chaves
        allKeys.forEach(key => {
            localStorage.removeItem(key);
        });

        // Limpeza adicional para chaves específicas que podem estar causando problema
        const problematicKeys = [
            'usuarioLogado', 'dadosUsuario', 'pagamentoRealizado',
            'currentOrderId', 'artistaEResponsavel', 'cookiesAccepted',
            'iconsViewPreference', 'pularConsultaCepPosImportacao'
        ];

        problematicKeys.forEach(key => {
            if (localStorage.getItem(key)) {
                localStorage.removeItem(key);
            }
        });

        // LIMPEZA COMPLETA DO SESSIONSTORAGE
        sessionStorage.clear();

        // FORÇAR LIMPEZA DE CACHE DO NAVEGADOR
        if ('caches' in window) {
            caches.keys().then(function(names) {
                names.forEach(function(name) {
                    caches.delete(name);
                });
            });
        }

        // PROTEÇÃO RADICAL: Interceptar qualquer tentativa de navegação
        // COMENTADO: Estava bloqueando o JavaScript
        /* const originalLocation = window.location;
        let navigationBlocked = true; // ATIVADO POR PADRÃO

        // Interceptar mudanças de URL
        const originalPushState = history.pushState;
        const originalReplaceState = history.replaceState;

        history.pushState = function(...args) {
            console.log('=== TENTATIVA DE NAVEGAÇÃO BLOQUEADA ===');
            console.log('pushState chamado:', args);
            if (navigationBlocked) {
                console.log('Navegação bloqueada pelo sistema de proteção');
                return;
            }
            return originalPushState.apply(this, args);
        };

        history.replaceState = function(...args) {
            console.log('=== TENTATIVA DE NAVEGAÇÃO BLOQUEADA ===');
            console.log('replaceState chamado:', args);
            if (navigationBlocked) {
                console.log('Navegação bloqueada pelo sistema de proteção');
                return;
            }
            return originalReplaceState.apply(this, args);
        };

        // Interceptar cliques em links
        document.addEventListener('click', function(e) {
            if (e.target.tagName === 'A' || e.target.closest('a')) {
                console.log('=== CLIQUE EM LINK INTERCEPTADO ===');
                e.preventDefault();
                e.stopPropagation();
                console.log('Clique em link bloqueado');
                return false;
            }
        }, true); */

        // Interceptar submissão de formulários
        document.addEventListener('submit', function(e) {
            console.log('=== SUBMISSÃO DE FORMULÁRIO INTERCEPTADA ===');
            console.log('Formulário:', e.target);

            // Permitir submissão do formulário de login
            if (e.target.id === 'formLogin') {
                console.log('Formulário de login - processando login');
                e.preventDefault(); // Prevenir submissão normal
                e.stopPropagation();

                // Processar login manualmente
                const emailOuTelefone = document.getElementById('loginEmail').value.trim();
                const senha = document.getElementById('loginSenha').value;
                const btnEntrar = document.querySelector('#formLogin button[type="submit"]');

                console.log('Email/Telefone:', emailOuTelefone);
                console.log('Senha:', senha ? '***' : 'vazia');
                console.log('Botão entrar:', btnEntrar);

                // Validação básica
                if (!emailOuTelefone || !senha) {
                    console.log('Campos não preenchidos');
                    Swal.fire({
                        icon: 'warning',
                        title: 'Atenção',
                        text: 'Preencha todos os campos',
                        confirmButtonColor: '#007bff'
                    });
                    return false;
                }

                console.log('Iniciando processo de login...');

                // Adicionar loading ao botão
                const textoOriginal = btnEntrar.innerHTML;
                btnEntrar.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Entrando...';
                btnEntrar.disabled = true;

                // Processar login (função já tem seu próprio setTimeout)
                console.log('Chamando processarLogin...');
                processarLogin(emailOuTelefone, senha, btnEntrar, textoOriginal);
                console.log('processarLogin chamado');

                return false;
            }

            // Permitir submissão do formulário de endereço
            if (e.target.id === 'formEndereco') {
                console.log('Formulário de endereço - permitindo submissão');
                // Não prevenir - deixar o evento de submit do formEndereco funcionar
                return true;
            }

            // Permitir submissão do formulário de cadastro
            if (e.target.id === 'formCadastro') {
                console.log('Formulário de cadastro - processando validação customizada');
                e.preventDefault(); // Prevenir submissão normal
                e.stopPropagation();

                // Processar validação customizada
                const formCadastro = document.getElementById('formCadastro');
                if (formCadastro) {
                    // Limpar mensagens de erro anteriores
                    limparMensagensErroCadastro();

                    // Validar campos
                    const isValid = validarFormularioCadastro();

                    if (isValid) {
                        // Fazer cadastro real no backend
                        processarCadastroReal();
                    }
                }

                return false;
            }

            // Permitir submissão do formulário de recuperação de senha
            if (e.target.id === 'formRecuperarSenha') {
                console.log('Formulário de recuperação de senha - processando');
                e.preventDefault(); // Prevenir submissão normal
                e.stopPropagation();

                // Processar recuperação de senha
                const email = document.getElementById('recuperarEmail').value.trim();

                if (!email) {
                    Swal.fire({
                        icon: 'warning',
                        title: 'E-mail obrigatório',
                        text: 'Por favor, digite seu e-mail.',
                        confirmButtonColor: '#ffc107'
                    });
                    return false;
                }

                // Fazer chamada real para o backend
                enviarRecuperacaoSenha(email);

                return false;
            }

            // Bloquear outros formulários
            e.preventDefault();
            e.stopPropagation();
            console.log('Submissão de formulário bloqueada');
            return false;
        }, true);


        // CORREÇÃO DO BACKDROP DO MODAL
        document.addEventListener('hidden.bs.modal', function(e) {
            console.log('=== MODAL FECHADO ===');
            console.log('Modal:', e.target);

            // Verificar se ainda há outros modais abertos
            const modaisAbertos = document.querySelectorAll('.modal.show');
            
            // Se não há mais modais abertos, remover todos os backdrops
            if (modaisAbertos.length === 0) {
                const backdrops = document.querySelectorAll('.modal-backdrop');
                backdrops.forEach(backdrop => backdrop.remove());
                console.log('Todos os backdrops removidos - nenhum modal aberto');
            } else {
                // Se ainda há modais abertos, remover apenas o backdrop do modal que foi fechado
                // O Bootstrap gerencia isso automaticamente, mas vamos garantir
                console.log('Ainda há modais abertos:', modaisAbertos.length);
            }

            // Limpar classes do body apenas se não há mais modais abertos
            if (modaisAbertos.length === 0) {
            document.body.classList.remove('modal-open');
            document.body.style.overflow = '';
            document.body.style.paddingRight = '';
            }

            console.log('Modal completamente limpo');
        });

        // Função para salvar números selecionados
        window.salvarNumerosSelecionados = async function() {
            console.log('=== SALVAR NÚMEROS SELECIONADOS ===');
            console.log('Números a serem salvos:', numerosSelecionados);

            // Primeiro, salvar SEMPRE no localStorage
            const chaveStorage = `rifa_{{$rifa->id}}_numeros_selecionados`;
            localStorage.setItem(chaveStorage, JSON.stringify(numerosSelecionados));
            console.log('✅ Números salvos no localStorage:', numerosSelecionados);

            // Verificar se usuário está logado
            const loginInfo = await verificarLoginSessao();

            if (loginInfo.logado) {
                console.log('Usuário está logado, salvando na sessão PHP também');

                try {
                    // Obter CSRF token
                    const csrfToken = document.querySelector('meta[name="csrf-token"]');
                    if (!csrfToken) {
                        throw new Error('CSRF token não encontrado');
                    }

                    // Fazer chamada AJAX para salvar na sessão PHP
                    const response = await fetch(`/rifas/{{ $rifa->slug }}/salvar-numeros`, {
                        method: 'POST',
                        credentials: 'same-origin',
                        headers: {
                            'Content-Type': 'application/json',
                            'X-CSRF-TOKEN': csrfToken.getAttribute('content'),
                            'Accept': 'application/json'
                        },
                        body: JSON.stringify({
                            numeros: numerosSelecionados
                        })
                    });

                    const data = await response.json();

                    if (data.success) {
                        console.log('✅ Números salvos na sessão PHP:', data.numeros);
                        console.log('Total calculado:', data.total);
                    } else {
                        console.error('Erro ao salvar números na sessão PHP:', data.message);
                    }

                } catch (error) {
                    console.error('Erro ao salvar números na sessão PHP:', error);
                }
            } else {
                console.log('Usuário não está logado, carrinho salvo APENAS no localStorage');
            }
        };

        // Função para limpar sessão PHP
        window.limparSessaoNumeros = async function() {
            console.log('=== LIMPAR SESSÃO NÚMEROS ===');

            try {
                // Fazer chamada AJAX para limpar da sessão PHP
                const response = await fetch(`/rifas/{{ $rifa->slug }}/limpar-numeros`, {
                    method: 'DELETE',
                    credentials: 'same-origin',
                    headers: {
                        'Accept': 'application/json'
                    }
                });

                console.log('Resposta recebida:', response.status);

                const data = await response.json();
                console.log('Dados recebidos:', data);

                if (data.success) {
                    console.log('✅ Sessão PHP limpa com sucesso');
                    return true;
                } else {
                    console.warn('Erro ao limpar sessão PHP:', data.message);
                    return false;
                }

            } catch (error) {
                console.error('Erro ao limpar sessão PHP:', error);
                return false;
            }
        };

        // Função para liberar números no backend (voltar para disponível)
        window.liberarNumerosBackend = async function(numeros) {
            console.log('=== LIBERAR NÚMEROS NO BACKEND ===');
            console.log('Números para liberar:', numeros);

            if (!numeros || numeros.length === 0) {
                console.log('Nenhum número para liberar');
                return;
            }

            try {
                // Obter CSRF token
                const csrfToken = document.querySelector('meta[name="csrf-token"]');
                if (!csrfToken) {
                    console.error('CSRF token não encontrado');
                    return;
                }

                // Fazer chamada AJAX para liberar números
                const response = await fetch(`/rifas/{{ $rifa->slug }}/liberar-numeros`, {
                    method: 'POST',
                    credentials: 'same-origin',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRF-TOKEN': csrfToken.getAttribute('content'),
                        'Accept': 'application/json'
                    },
                    body: JSON.stringify({
                        numeros: numeros
                    })
                });

                const data = await response.json();

                if (data.success) {
                    console.log('Números liberados no backend:', data.liberados);
            } else {
                    console.warn('Erro ao liberar números:', data.message);
                }

            } catch (error) {
                console.error('Erro ao liberar números no backend:', error);
            }
        };

        // Função para carregar números selecionados
        window.carregarNumerosSelecionados = async function() {
            console.log('=== CARREGAR NÚMEROS SELECIONADOS ===');

            // PRIMEIRO: Limpar TODAS as seleções visuais antes de qualquer verificação
            document.querySelectorAll('.numero-selecionado').forEach(elemento => {
                elemento.classList.remove('numero-selecionado');
                const btnText = elemento.querySelector('.numero-btn-text');
                if (btnText) {
                    btnText.textContent = 'Clique para selecionar';
                }
                removerFotoDoNumero(elemento);
            });
            console.log('✅ Todas as seleções visuais limpas');

            // AGORA: Carregar da sessão PHP (funciona para usuários logados E não-logados)
            try {
                console.log('Carregando números da sessão PHP...');

                // Fazer chamada AJAX para carregar da sessão PHP
                const response = await fetch(`/rifas/{{ $rifa->slug }}/carregar-numeros`, {
                    method: 'GET',
                    credentials: 'same-origin',
                    headers: {
                        'Accept': 'application/json'
                    }
                });

                const data = await response.json();

                console.log('=== RESPOSTA DO BACKEND ===');
                console.log('Success:', data.success);
                console.log('Números:', data.numeros);
                console.log('É array:', Array.isArray(data.numeros));
                console.log('Length:', data.numeros ? data.numeros.length : 'null');

                // Verificar se há números na sessão
                if (data.success && data.numeros && Array.isArray(data.numeros) && data.numeros.length > 0) {
                    console.log('⚠️ Sessão PHP contém números!');
                    console.log('Números na sessão:', data.numeros);
                    console.log('Total carregado:', data.total);

                    // IMPORTANTE: Atualizar array global com os números da sessão
                    numerosSelecionados = data.numeros;
                    console.log('Array numerosSelecionados atualizado:', numerosSelecionados);

                    console.log('⚠️ VERIFICANDO SE DEVEM SER RESTAURADOS...');

                    // Verificar se TODOS os números estão ainda disponíveis no backend
                    let todosDisponiveis = true;
                    data.numeros.forEach(numero => {
                        const elemento = document.querySelector(`[data-numero="${numero}"]`);
                        if (elemento) {
                            const status = elemento.dataset.status || 'disponivel';
                            console.log(`Número ${numero}: status = ${status}`);
                            if (status !== 'disponivel') {
                                todosDisponiveis = false;
                            }
                        }
                    });

                    if (!todosDisponiveis) {
                        console.log('⚠️ ALGUNS NÚMEROS NÃO ESTÃO MAIS DISPONÍVEIS! LIMPANDO SESSÃO!');
                        await limparSessaoNumeros();
                        numerosSelecionados = [];
                        atualizarInterface();
                        return;
                    }

                    console.log('✅ TODOS OS NÚMEROS DISPONÍVEIS, RESTAURANDO CARRINHO');

                    // Restaurar seleção visual (verificando status no backend)
                    data.numeros.forEach(numero => {
                        console.log(`Restaurando número: ${numero}`);
                        const elemento = document.querySelector(`[data-numero="${numero}"]`);
                        if (elemento && !elemento.classList.contains('numero-vendido')) {
                            // Verificar se o número está disponível no backend
                            const status = elemento.dataset.status || 'disponivel';

                            // Só restaurar se o número estiver disponível no backend
                            if (status === 'disponivel') {
                                elemento.classList.add('numero-selecionado');
                                elemento.querySelector('.numero-btn-text').innerHTML = '<i class="fas fa-check me-1"></i>Selecionado';

                                // Aplicar foto/avatar no número
                                aplicarFotoNoNumero(elemento);
                                console.log(`Número ${numero} restaurado visualmente`);
            } else {
                                // Número não está mais disponível, remover da lista
                                console.log(`Número ${numero} não está mais disponível (status: ${status}), removendo da lista`);
                                numerosSelecionados = numerosSelecionados.filter(n => n !== numero);
                            }
                        } else {
                            console.log(`Elemento não encontrado ou número comprado: ${numero}`);
                            // Número foi vendido, remover da lista
                            numerosSelecionados = numerosSelecionados.filter(n => n !== numero);
                        }
                    });

                    // Atualizar apenas o carrinho (sem habilitar botão para evitar redirecionamento)
                    atualizarCarrinhoApenas();

                    console.log('Números selecionados restaurados da sessão PHP:', numerosSelecionados);
                } else {
                    console.log('Sessão PHP vazia ou array sem números');
                    console.log('Dados recebidos:', data);

                    // Limpar array global
                    numerosSelecionados = [];

                    // Garantir que nenhum número está visualmente selecionado
                    const numerosSelecionadosVisuais = document.querySelectorAll('.numero-selecionado');
                    if (numerosSelecionadosVisuais.length > 0) {
                        console.log('Removendo seleção visual de números órfãos');
                        numerosSelecionadosVisuais.forEach(elemento => {
                            elemento.classList.remove('numero-selecionado');
                            const btnText = elemento.querySelector('.numero-btn-text');
                            if (btnText) {
                                btnText.textContent = 'Clique para selecionar';
                            }
                            removerFotoDoNumero(elemento);
                        });
                    }

                    // Atualizar interface para refletir carrinho vazio
                    atualizarInterface();
                }

            } catch (error) {
                console.error('Erro ao carregar números selecionados:', error);
            }
        };

        // Função para remover um número específico do carrinho
        window.removerNumero = async function(numero) {
            console.log('=== REMOVER NUMERO ===');
            console.log('Removendo número:', numero);

            // Notificar backend para liberar o número
            await liberarNumerosBackend([numero]);

            // Remover da lista
            numerosSelecionados = numerosSelecionados.filter(n => n !== numero);

            // Salvar no localStorage e notificar backend
            salvarNumerosSelecionados();

            // Atualizar interface
            atualizarInterface();

            // Remover seleção visual do número na grade e restaurar status original
            const numeroElemento = document.querySelector(`.numero-card[data-numero="${numero}"]`);
            if (numeroElemento) {
                // Verificar o status original do número ANTES de alterar
                const status = numeroElemento.dataset.status || 'disponivel';

                console.log(`Removendo número ${numero} com status ${status}`);

                // Se o número está reservado ou vendido no backend, NÃO alterar o visual
                if (status === 'reservado' || status === 'vendido') {
                    console.log(`Número ${numero} está ${status} no backend - apenas remover da seleção, não alterar visual`);
                    return;
                }

                // Apenas para números disponíveis (que foram selecionados localmente):
                // Remover classe de selecionado
                numeroElemento.classList.remove('numero-selecionado');

                // Restaurar texto do botão
                const btnText = numeroElemento.querySelector('.numero-btn-text');
                if (btnText) {
                    btnText.textContent = 'Clique para selecionar';
                }

                // Remover foto/avatar
                removerFotoDoNumero(numeroElemento);

                // Garantir que o card mantenha apenas a classe de status do backend
                // Remover todas as classes de status para evitar conflito
                numeroElemento.className = numeroElemento.className
                    .replace(/numero-selecionado/g, '')
                    .trim();

                // Adicionar de volta apenas as classes necessárias
                numeroElemento.classList.add('numero-card');
                if (status === 'disponivel') {
                    numeroElemento.classList.add('numero-disponivel');
                }

                console.log(`Visual do número ${numero} restaurado`);
            }

            console.log('Número removido:', numero);
            console.log('Números restantes:', numerosSelecionados);
        };

        // Função para limpar todo o carrinho
        window.limparCarrinho = function() {
            console.log('=== LIMPAR CARRINHO ===');

            // Confirmar antes de limpar usando SweetAlert
            Swal.fire({
                title: 'Tem certeza?',
                text: 'Deseja remover todos os números selecionados do carrinho?',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#dc3545',
                cancelButtonColor: '#6c757d',
                confirmButtonText: 'Sim, limpar tudo',
                cancelButtonText: 'Cancelar',
                reverseButtons: true
            }).then(async (result) => {
                if (result.isConfirmed) {
                    console.log('=== CONFIRMADO PARA LIMPAR CARRINHO ===');

                    // Notificar backend para liberar todos os números
                    if (numerosSelecionados.length > 0) {
                        await liberarNumerosBackend([...numerosSelecionados]);
                    }

                    // Limpar array global
                    numerosSelecionados = [];

                    // Limpar localStorage
                    const chaveStorage = `rifa_{{$rifa->id}}_numeros_selecionados`;
                    localStorage.removeItem(chaveStorage);

                    // Limpar sessão PHP
                    try {
                        console.log('Chamando limparSessaoNumeros...');
                        await limparSessaoNumeros();
                        console.log('✅ Sessão PHP limpa com sucesso');
                    } catch (error) {
                        console.error('Erro ao limpar sessão PHP:', error);
                    }

                    // Limpar todas as seleções visuais na grade e restaurar status original
                    const numerosSelecionadosVisuais = document.querySelectorAll('.numero-selecionado');
                    numerosSelecionadosVisuais.forEach(elemento => {
                        // Verificar o status original do número ANTES de alterar
                        const status = elemento.dataset.status || 'disponivel';

                        // Só processar se o número NÃO estiver reservado ou vendido no backend
                        // Números reservados no backend (pagamento em andamento) não devem ser alterados
                        if (status === 'reservado' || status === 'vendido') {
                            console.log(`Número ${elemento.dataset.numero} está ${status} no backend - não alterar visual`);
                            return; // Pular este número
                        }

                        // Apenas para números disponíveis (que foram selecionados localmente):
                        console.log(`Limpando visual do número ${elemento.dataset.numero} (status: ${status})`);

                        // Remover classe de selecionado
                        elemento.classList.remove('numero-selecionado');

                        // Restaurar texto do botão
                        const btnText = elemento.querySelector('.numero-btn-text');
                        if (btnText) {
                            btnText.textContent = 'Clique para selecionar';
                        }

                        // Remover foto/avatar
                        removerFotoDoNumero(elemento);

                        // Garantir que o card mantenha apenas a classe de status do backend
                        // Remover todas as classes de status para evitar conflito
                        elemento.className = elemento.className
                            .replace(/numero-selecionado/g, '')
                            .trim();

                        // Adicionar de volta apenas as classes necessárias
                        elemento.classList.add('numero-card');
                        if (status === 'disponivel') {
                            elemento.classList.add('numero-disponivel');
                        }

                        console.log(`Visual do número ${elemento.dataset.numero} restaurado`);
                    });

                    // ATUALIZAR INTERFACE VISUALMENTE
                    console.log('Atualizando interface visual...');

                    // Esconder carrinho
                    const divNumerosSelecionados = document.getElementById('numerosSelecionados');
                    const formularioCompra = document.getElementById('formularioCompra');
                    const btnComprar = document.getElementById('btnComprarFinal');

                    if (divNumerosSelecionados) {
                        divNumerosSelecionados.style.display = 'none';
                        console.log('Div carrinho escondido');
                    }

                    if (formularioCompra) {
                        formularioCompra.style.display = 'none';
                        console.log('Formulário compra escondido');
                    }

                    if (btnComprar) {
                        btnComprar.style.opacity = '0.5';
                        btnComprar.style.pointerEvents = 'none';
                        btnComprar.setAttribute('disabled', 'true');
                        btnComprar.style.cursor = 'not-allowed';
                        console.log('Botão comprar desabilitado');
                    }

                    // Limpar botão de limpar carrinho
                    const botoesControle = document.getElementById('botoesControleCarrinho');
                    if (botoesControle) {
                        botoesControle.style.display = 'none';
                        console.log('Botões de controle escondidos');
                    }

                    console.log('✅ Carrinho limpo com sucesso');

                    // Mostrar mensagem de sucesso
                    Swal.fire({
                        icon: 'success',
                        title: 'Carrinho limpo!',
                        text: 'Todos os números foram removidos do carrinho.',
                        timer: 2000,
                        showConfirmButton: false
                    });
                } else {
                    console.log('Cancelado pelo usuário');
                }
            });
        };

        // Função para limpar fotos/avatars de todos os números selecionados
        window.limparFotosDosNumerosSelecionados = function() {
            console.log('=== LIMPANDO FOTOS DOS NÚMEROS SELECIONADOS ===');

            // Encontrar todos os números selecionados
            const numerosSelecionados = document.querySelectorAll('.numero-selecionado');
            console.log('Números selecionados encontrados:', numerosSelecionados.length);

            numerosSelecionados.forEach(elemento => {
                const numero = elemento.dataset.numero;
                console.log('Limpando foto do número:', numero);

                // Remover foto/avatar do número
                removerFotoDoNumero(elemento);
            });

            console.log('Todas as fotos dos números selecionados foram limpas');
        };

        // Função para aplicar foto/avatar em um número específico
        window.aplicarFotoNoNumero = function(elemento) {
            console.log('Aplicando foto/avatar no número:', elemento.dataset.numero);

            const fotoPlaceholder = elemento.querySelector('.foto-placeholder');
            if (!fotoPlaceholder) {
                console.log('Foto placeholder não encontrado');
                return;
            }

            // Verificar se o número foi doado pelo usuário (não deve atualizar)
            const ehDoado = elemento.dataset.ehDoado === 'true' || elemento.getAttribute('data-eh-doado') === 'true';
            // Verificar se o número foi recebido como presente (não deve atualizar - deve manter foto do doador)
            const ehPresenteRecebido = elemento.dataset.ehPresenteRecebido === 'true' || elemento.getAttribute('data-eh-presente-recebido') === 'true';
            
            // Verificar também se tem o ícone de presente (indicador visual)
            const temIndicadorPresente = elemento.querySelector('.presente-indicator') !== null;
            
            console.log(`Verificando número ${elemento.dataset.numero} em aplicarFotoNoNumero:`, {
                ehDoado: ehDoado,
                ehPresenteRecebido: ehPresenteRecebido,
                temIndicadorPresente: temIndicadorPresente
            });
            
            // Se o número foi doado ou recebido como presente, NÃO aplicar a foto do usuário logado
            // A foto já deve estar correta (do presenteado ou do doador)
            if (ehDoado || ehPresenteRecebido || temIndicadorPresente) {
                console.log(`Número ${elemento.dataset.numero} foi doado ou recebido como presente - não aplicando foto do usuário logado`);
                return; // Não fazer nada - manter a foto que já está no card
            }

            // Verificar se usuário está logado
            const statusUsuarioLogado = document.getElementById('statusUsuarioLogado');
            const isLogado = statusUsuarioLogado && statusUsuarioLogado.style.display !== 'none';

            if (isLogado) {
                // Usuário logado - usar foto do servidor ou localStorage
                const fotoSalva = localStorage.getItem('fotoUsuario');
                const nomeUsuario = document.getElementById('nomeUsuarioLogado');
                const nome = nomeUsuario ? nomeUsuario.textContent : 'Usuário';

                if (fotoSalva && (fotoSalva.startsWith('http') || fotoSalva.startsWith('/'))) {
                    // Aplicar foto real
                    fotoPlaceholder.innerHTML = '';
                    const img = document.createElement('img');
                    img.src = fotoSalva + '?t=' + Date.now(); // Cache busting
                    img.style.cssText = 'width: 100%; height: 100%; border-radius: 50%; object-fit: cover;';
                    img.alt = 'Foto do usuário';

                    // Adicionar evento de erro
                    img.onerror = function() {
                        console.log('❌ Erro ao carregar foto para número:', elemento.dataset.numero);
                        fotoPlaceholder.innerHTML = '<i class="fas fa-user"></i>';
                    };

                    // Adicionar evento de sucesso
                    img.onload = function() {
                        console.log('✅ Foto carregada com sucesso para número:', elemento.dataset.numero);
                    };

                    fotoPlaceholder.appendChild(img);
                    console.log('Foto aplicada no número:', elemento.dataset.numero);
                } else {
                    // Aplicar avatar com iniciais
                    aplicarAvatarNoNumero(elemento, nome);
                }
            } else {
                // Usuário não logado - SEMPRE mostrar apenas o ícone padrão
                fotoPlaceholder.innerHTML = '<i class="fas fa-user"></i>';
                console.log('Usuário não logado - aplicado ícone padrão no número:', elemento.dataset.numero);
            }
        };

        // Função para aplicar avatar com iniciais em um número específico
        window.aplicarAvatarNoNumero = function(elemento, nome) {
            const fotoPlaceholder = elemento.querySelector('.foto-placeholder');
            if (!fotoPlaceholder) return;

            const iniciais = gerarIniciais(nome);
            const cor = gerarCorAleatoria();

            fotoPlaceholder.innerHTML = '';
            const avatar = document.createElement('div');
            avatar.style.cssText = `
                width: 100%;
                height: 100%;
                border-radius: 50%;
                background-color: ${cor};
                display: flex;
                align-items: center;
                justify-content: center;
                color: white;
                font-weight: bold;
                font-size: 12px;
            `;
            avatar.textContent = iniciais;
            fotoPlaceholder.appendChild(avatar);

            console.log(`Avatar aplicado no número ${elemento.dataset.numero}: ${iniciais} (${cor})`);
        };

        // Função para remover foto/avatar de um número específico
        window.removerFotoDoNumero = function(elemento) {
            console.log('Removendo foto/avatar do número:', elemento.dataset.numero);

            const fotoPlaceholder = elemento.querySelector('.foto-placeholder');
            if (!fotoPlaceholder) {
                console.log('Foto placeholder não encontrado');
                return;
            }

            // Restaurar ícone padrão
            fotoPlaceholder.innerHTML = '<i class="fas fa-user"></i>';
            console.log('Foto removida do número:', elemento.dataset.numero);
        };

        // Função para atualizar apenas o carrinho (com habilitação segura do botão)
        window.atualizarCarrinhoApenas = function() {
            console.log('=== ATUALIZAR CARRINHO APENAS ===');
            console.log('Números selecionados:', numerosSelecionados);

            const divNumerosSelecionados = document.getElementById('numerosSelecionados');
            const listaNumeros = document.getElementById('listaNumeros');
            const valorTotal = document.getElementById('valorTotal');
            const formularioCompra = document.getElementById('formularioCompra');
            const btnComprar = document.getElementById('btnComprarFinal');

            if (numerosSelecionados.length > 0) {
                // Mostrar carrinho
                divNumerosSelecionados.style.display = 'block';
                formularioCompra.style.display = 'block';

                // Atualizar lista de números
                listaNumeros.innerHTML = numerosSelecionados.map(numero =>
                    `<div class="numero-bola-selecionado">
                        <span>${numero}</span>
                        <button class="btn-remover-numero" onclick="removerNumero('${numero}')" title="Remover número ${numero}">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>`
                ).join('');

                // Mostrar botão de limpar carrinho
                document.getElementById('botoesControleCarrinho').style.display = 'flex';

                // Atualizar total
                const valorElement = document.querySelector('[data-valor-numero]');
                const valorPorNumero = valorElement ? parseFloat(valorElement.getAttribute('data-valor-numero')) : 30;
                const total = numerosSelecionados.length * valorPorNumero;
                valorTotal.textContent = `R$ ${total.toFixed(2).replace('.', ',')}`;

                console.log('Carrinho atualizado - números:', numerosSelecionados.length, 'total:', total);

                // Habilitar botão imediatamente (sem delay)
                btnComprar.style.opacity = '1';
                btnComprar.style.pointerEvents = 'auto';
                btnComprar.removeAttribute('disabled');
                btnComprar.style.cursor = 'pointer';
                console.log('Botão habilitado imediatamente');

            } else {
                // Esconder carrinho e desabilitar botão
                divNumerosSelecionados.style.display = 'none';
                formularioCompra.style.display = 'none';

                btnComprar.style.opacity = '0.5';
                btnComprar.style.pointerEvents = 'none';
                btnComprar.setAttribute('disabled', 'true');
                btnComprar.style.cursor = 'not-allowed';

                console.log('Carrinho escondido e botão desabilitado - nenhum número selecionado');
            }
        };

        // Função para atualizar interface visual (sem salvar)
        window.atualizarInterfaceVisual = function() {
            console.log('=== ATUALIZAR INTERFACE VISUAL ===');
            const divNumerosSelecionados = document.getElementById('numerosSelecionados');
            const listaNumeros = document.getElementById('listaNumeros');
            const valorTotal = document.getElementById('valorTotal');
            const formularioCompra = document.getElementById('formularioCompra');
            const btnComprar = document.getElementById('btnComprarFinal');

            if (numerosSelecionados.length > 0) {
                // Habilitar botão de comprar
                btnComprar.style.opacity = '1';
                btnComprar.style.pointerEvents = 'auto';
                btnComprar.removeAttribute('disabled');
                btnComprar.style.cursor = 'pointer';

                divNumerosSelecionados.style.display = 'block';
                formularioCompra.style.display = 'block';

                listaNumeros.innerHTML = numerosSelecionados.map(numero =>
                    `<div class="numero-bola-selecionado">
                        <span>${numero}</span>
                        <button class="btn-remover-numero" onclick="removerNumero('${numero}')" title="Remover número ${numero}">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>`
                ).join('');

                // Mostrar botão de limpar carrinho
                document.getElementById('botoesControleCarrinho').style.display = 'flex';

                const valorElement = document.querySelector('[data-valor-numero]');
                const valorPorNumero = valorElement ? parseFloat(valorElement.getAttribute('data-valor-numero')) : 30;
                const total = numerosSelecionados.length * valorPorNumero;
                valorTotal.textContent = `R$ ${total.toFixed(2).replace('.', ',')}`;

                console.log('Interface visual atualizada - números:', numerosSelecionados.length, 'total:', total);
                console.log('Botão de comprar HABILITADO');
            } else {
                // Desabilitar botão de comprar
                btnComprar.style.opacity = '0.5';
                btnComprar.style.pointerEvents = 'none';
                btnComprar.setAttribute('disabled', 'true');
                btnComprar.style.cursor = 'not-allowed';

                divNumerosSelecionados.style.display = 'none';
                formularioCompra.style.display = 'none';

                // Esconder botão de limpar carrinho
                document.getElementById('botoesControleCarrinho').style.display = 'none';

                console.log('Botão de comprar DESABILITADO');
            }
        };

        // Função para atualizar interface (com persistência)
        window.atualizarInterface = function() {
            console.log('=== ATUALIZAR INTERFACE ===');

            // Atualizar interface visual
            atualizarInterfaceVisual();

            // Salvar números selecionados na sessão PHP
            salvarNumerosSelecionados();
        };

        // Função global para lidar com o clique
        window.handleComprarClick = async function(e) {
            console.log('=== HANDLE COMPRAR CLICK ===');
            console.log('Evento recebido:', e);
            console.log('Tipo do evento:', e.type);
            console.log('Target:', e.target);
            console.log('isTrusted:', e.isTrusted);

            e.preventDefault();
            e.stopPropagation();

            // Proteção adicional: só permitir cliques manuais (isTrusted: true)
            if (!e.isTrusted) {
                console.log('Clique não confiável bloqueado - possível redirecionamento automático');
                return false;
            }

            console.log('Números selecionados:', numerosSelecionados);

            // Verificar se botão está habilitado
            const btnComprar = document.getElementById('btnComprarFinal');
            if (btnComprar.hasAttribute('disabled') || numerosSelecionados.length === 0) {
                console.log('Botão desabilitado ou nenhum número selecionado - ação bloqueada');
                return false;
            }

            // Verificar se usuário está logado via sessão PHP
            console.log('=== VERIFICAÇÃO DE LOGIN VIA SESSÃO PHP ===');

            // PRIMEIRA VERIFICAÇÃO: Check se statusUsuarioLogado está visível (usuário já logado na página)
            const statusUsuarioLogado = document.getElementById('statusUsuarioLogado');
            const isLogadoNaPagina = statusUsuarioLogado && statusUsuarioLogado.style.display !== 'none';

            if (isLogadoNaPagina) {
                console.log('✅ Usuário está logado na página - abrindo modal de pagamento PIX');
                await abrirModalPagamentoPix();
                return false;
            }

            // SEGUNDA VERIFICAÇÃO: Se não está visível, verificar via AJAX
            const loginInfo = await verificarLoginSessao();
            console.log('Login info recebido:', loginInfo);

            if (!loginInfo.logado) {
                console.log('Usuário não está logado - abrindo modal de login');
                abrirModalLogin();
                return false;
            }

            console.log('Usuário está logado - abrindo modal de pagamento PIX');
            await abrirModalPagamentoPix();
            return false;
        };

        // Função para fechar modal de presentear sem fechar o backdrop do modal Meus Números
        window.fecharModalPresentear = function() {
            const modal = bootstrap.Modal.getInstance(document.getElementById('modalPresentearNumero'));
            if (modal) {
                // Remover apenas o backdrop do modal Presentear Número
                const backdrops = document.querySelectorAll('.modal-backdrop');
                if (backdrops.length > 1) {
                    // Se há múltiplos backdrops, remover apenas o último (do modal Presentear)
                    const ultimoBackdrop = backdrops[backdrops.length - 1];
                    if (ultimoBackdrop.style.zIndex === '10049' || ultimoBackdrop.style.zIndex === '') {
                        ultimoBackdrop.remove();
                    }
                } else if (backdrops.length === 1) {
                    // Se há apenas um backdrop, verificar se é do modal Presentear
                    const backdrop = backdrops[0];
                    if (backdrop.style.zIndex === '10049') {
                        backdrop.remove();
                    }
                }
                modal.hide();
            }
            // Desmarcar todos os checkboxes quando fechar o modal
            document.querySelectorAll('.numero-presentear-checkbox').forEach(cb => {
                cb.checked = false;
            });
            atualizarBotaoPresentear();
        };

        // Função para remover foto do presenteado
        window.removerFotoPresenteado = function() {
            document.getElementById('fotoPresenteado').value = '';
            document.getElementById('previewFotoPresenteado').style.display = 'none';
            document.getElementById('btnRemoverFotoPresenteado').style.display = 'none';
            window.fotoPresenteadoSelecionada = null;
            window.usarFotoExistente = false;
        };

        // Carrinho de doação (armazenado em memória)
        window.carrinhoDoacao = window.carrinhoDoacao || [];
        
        // Função para adicionar número ao carrinho de doação
        window.adicionarAoCarrinhoDoacao = function(numero, compraId) {
            // Verificar se o número já foi doado
            const numeroItem = document.querySelector(`.numero-item-compra[data-numero="${numero}"][data-compra-id="${compraId}"]`);
            if (numeroItem && numeroItem.classList.contains('numero-doado')) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Número já doado',
                    text: `O número ${numero} já foi doado e não pode ser doado novamente.`,
                    confirmButtonColor: '#ffc107'
                });
                return;
            }
            
            // Verificar se já está no carrinho
            const jaExiste = window.carrinhoDoacao.some(item => item.numero === numero && item.compraId === compraId);
            
            if (jaExiste) {
                Swal.fire({
                    icon: 'info',
                    title: 'Número já no carrinho',
                    text: `O número ${numero} já está no carrinho de doação.`,
                    confirmButtonColor: '#03A9F4'
                });
                return;
            }
            
            // Adicionar ao carrinho
            window.carrinhoDoacao.push({ numero: numero, compraId: compraId });
            
            // Atualizar estado visual do número no comprovante
            if (numeroItem) {
                numeroItem.classList.add('disabled-numero');
                numeroItem.style.opacity = '0.5';
                numeroItem.style.pointerEvents = 'none';
                numeroItem.style.cursor = 'not-allowed';
                const botaoPresente = numeroItem.querySelector('button');
                if (botaoPresente) {
                    botaoPresente.disabled = true;
                    botaoPresente.style.opacity = '0.5';
                    botaoPresente.style.pointerEvents = 'none';
                }
            }
            
            // Atualizar carrinho visual
            atualizarCarrinhoDoacao();
            
            // Mostrar mensagem de sucesso
            Swal.fire({
                icon: 'success',
                title: 'Adicionado ao carrinho!',
                html: `<div style="text-align: center;">
                    <div style="font-size: 48px; margin-bottom: 10px;">🎁</div>
                    <p style="margin: 0;">Número <strong>${numero}</strong> adicionado ao carrinho de doação!</p>
                </div>`,
                timer: 2000,
                showConfirmButton: false,
                confirmButtonColor: '#ff6b9d',
                customClass: {
                    popup: 'rounded-4'
                }
            });
        };
        
        // Função para remover número do carrinho
        window.removerDoCarrinhoDoacao = function(numero, compraId) {
            window.carrinhoDoacao = window.carrinhoDoacao.filter(item => !(item.numero === numero && item.compraId === compraId));
            
            // Atualizar estado visual do número no comprovante
            const numeroItem = document.querySelector(`.numero-item-compra[data-numero="${numero}"][data-compra-id="${compraId}"]`);
            if (numeroItem) {
                numeroItem.classList.remove('disabled-numero');
                numeroItem.style.opacity = '1';
                numeroItem.style.pointerEvents = 'auto';
                numeroItem.style.cursor = 'pointer';
                const botaoPresente = numeroItem.querySelector('button');
                if (botaoPresente) {
                    botaoPresente.disabled = false;
                    botaoPresente.style.opacity = '1';
                    botaoPresente.style.pointerEvents = 'auto';
                }
            }
            
            atualizarCarrinhoDoacao();
        };
        
        // Função para limpar carrinho
        window.limparCarrinhoDoacao = function() {
            // Restaurar estado visual de todos os números no comprovante
            document.querySelectorAll('.numero-item-compra').forEach(numeroItem => {
                numeroItem.classList.remove('disabled-numero');
                numeroItem.style.opacity = '1';
                numeroItem.style.pointerEvents = 'auto';
                numeroItem.style.cursor = 'pointer';
                const botaoPresente = numeroItem.querySelector('button');
                if (botaoPresente) {
                    botaoPresente.disabled = false;
                    botaoPresente.style.opacity = '1';
                    botaoPresente.style.pointerEvents = 'auto';
                }
            });
            
            window.carrinhoDoacao = [];
            atualizarCarrinhoDoacao();
        };
        
        // Função para atualizar visual do carrinho
        function atualizarCarrinhoDoacao() {
            const carrinhoDiv = document.getElementById('carrinhoDoacao');
            const itensDiv = document.getElementById('itensCarrinhoDoacao');
            
            if (!carrinhoDiv || !itensDiv) return;
            
            if (window.carrinhoDoacao.length === 0) {
                carrinhoDiv.style.display = 'none';
                const mensagemVazio = document.getElementById('mensagemCarrinhoVazio');
                if (mensagemVazio) {
                    mensagemVazio.style.display = 'none';
                }
                return;
            }
            
            carrinhoDiv.style.display = 'block';
            
            const mensagemVazio = document.getElementById('mensagemCarrinhoVazio');
            if (mensagemVazio) {
                mensagemVazio.style.display = 'none';
            }
            
            // Gerar HTML dos itens usando o ícone de presente SVG - disposição em duas linhas
            let htmlItens = '<div class="d-flex flex-wrap justify-content-start align-items-start" style="gap: 15px;">';
            window.carrinhoDoacao.forEach((item, index) => {
                htmlItens += `
                    <div style="position: relative; display: inline-block;">
                        <img src="{{ asset('images/iconpresente.svg') }}" alt="Presente" style="width: 90px; height: 90px; display: block;">
                        <div style="position: absolute; top: 0; left: 0; right: 0; bottom: 0; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 2.1rem; padding-top: 35px; color: white; text-align: center;">
                            ${item.numero.padStart(2, '0')}
                        </div>
                        <button type="button" 
                                onclick="removerDoCarrinhoDoacao('${item.numero}', '${item.compraId}')"
                                title="Remover número ${item.numero}"
                                style="position: absolute; bottom: 3px; right: 3px; width: 20px; height: 20px; border-radius: 50%; background: #dc3545; border: none; color: white; display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 12px; font-weight: bold; box-shadow: 0 2px 4px rgba(0,0,0,0.2); transition: all 0.2s ease; line-height: 1; z-index: 10;"
                                onmouseover="this.style.transform='scale(1.15)'; this.style.boxShadow='0 3px 6px rgba(0,0,0,0.3)';"
                                onmouseout="this.style.transform='scale(1)'; this.style.boxShadow='0 2px 4px rgba(0,0,0,0.2)';">
                            ×
                        </button>
                    </div>
                `;
            });
            htmlItens += '</div>';
            itensDiv.innerHTML = htmlItens;
        }
        
        // Função para finalizar doação
        window.finalizarDoacao = async function() {
            if (window.carrinhoDoacao.length === 0) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Carrinho vazio',
                    text: 'Adicione números ao carrinho antes de finalizar a doação.',
                    confirmButtonColor: '#ffc107'
                });
                return;
            }
            
            // Definir números selecionados
            window.numerosSelecionadosPresentear = window.carrinhoDoacao;
            
            // Exibir números selecionados
            const numerosStr = window.carrinhoDoacao.map(n => n.numero).join(', ');
            document.getElementById('numerosPresentear').textContent = numerosStr;
            
            // Limpar campos
            document.getElementById('presenteado_nome_modal').value = '';
            document.getElementById('presenteado_email_modal').value = '';
            document.getElementById('presenteado_telefone_modal').value = '';
            document.getElementById('selecionarPresenteado').value = '';
            removerFotoPresenteado();
            window.usarFotoExistente = false;
            
            // Carregar presenteados anteriores
            await window.carregarPresenteados();
            
            // Abrir modal de presentear com backdrop que aparece sobre o modal Meus Números
            const modalPresentear = document.getElementById('modalPresentearNumero');
            
            // Garantir z-index alto antes de abrir
            modalPresentear.style.zIndex = '10050';
            
            // Verificar se já existe uma instância do modal
            let modal = bootstrap.Modal.getInstance(modalPresentear);
            if (!modal) {
                modal = new bootstrap.Modal(modalPresentear, {
                    backdrop: true, // Mudado de 'static' para true para mostrar backdrop
                    keyboard: false
                });
            }
            
            modal.show();
            
            // Focar no campo de nome após o modal ser exibido
            modalPresentear.addEventListener('shown.bs.modal', function() {
                setTimeout(() => {
                    // Aguardar inicialização do telefone primeiro
                    if (window.phoneMasksLoaded && window.countriesData && window.initPhone) {
                        window.initPhone('presenteado_telefone_modal');
                    }
                    
                    // Focar no campo de nome DEPOIS da inicialização do telefone
                    setTimeout(() => {
                        const camposNovoPresenteado = document.getElementById('camposNovoPresenteado');
                        const nomeField = document.getElementById('presenteado_nome_modal');
                        const telefoneField = document.getElementById('presenteado_telefone_modal');
                        
                        if (camposNovoPresenteado && nomeField && camposNovoPresenteado.style.display !== 'none') {
                            // Se o telefone tiver foco, remover e focar no nome
                            if (document.activeElement === telefoneField || document.activeElement === telefoneField?.closest('.phone-group')) {
                                telefoneField.blur();
                            }
                            nomeField.focus();
                        }
                    }, 150);
                }, 100);
            }, { once: true });
            
            // O ajuste de z-index do backdrop será feito automaticamente pela função ajustarZIndexBackdrop
            // que é chamada no evento 'shown.bs.modal' para todos os modais
        };

        // Função para atualizar botão de presentear selecionados
        window.atualizarBotaoPresentear = function() {
            // Função removida - não é mais necessária
        };

        // Função para presentear múltiplos números selecionados
        window.presentearNumerosSelecionados = async function() {
            // Redirecionar para finalizarDoacao
            await finalizarDoacao();
        };

        // Função para presentear número
        window.presentearNumero = async function(numero, compraId) {
            // Adicionar ao carrinho e finalizar
            adicionarAoCarrinhoDoacao(numero, compraId);
            setTimeout(() => {
                finalizarDoacao();
            }, 500);
        };

        // Função para carregar presenteados anteriores (tornada global para ser acessível)
        window.carregarPresenteados = async function() {
            try {
                console.log('=== CARREGAR PRESENTEADOS ===');
                const csrfToken = document.querySelector('meta[name="csrf-token"]');
                // Adicionar timestamp para evitar cache
                const timestamp = new Date().getTime();
                const response = await fetch(`/rifas/{{ $rifa->slug }}/buscar-presenteados?t=${timestamp}`, {
                    method: 'GET',
                    headers: {
                        'Accept': 'application/json',
                        'X-CSRF-TOKEN': csrfToken ? csrfToken.getAttribute('content') : '',
                        'Cache-Control': 'no-cache',
                        'Pragma': 'no-cache'
                    },
                    cache: 'no-store'
                });
                
                const data = await response.json();
                console.log('Resposta da API:', data);
                
                const selectPresenteado = document.getElementById('selecionarPresenteado');
                
                if (!selectPresenteado) {
                    console.error('Campo selecionarPresenteado não encontrado');
                    return;
                }
                
                if (data.success && data.presenteados && data.presenteados.length > 0) {
                    console.log('Presenteados encontrados:', data.presenteados.length);
                    
                    // Limpar opções existentes (exceto "Novo presenteado...")
                    selectPresenteado.innerHTML = '<option value="">Novo presenteado...</option>';
                    
                    // Adicionar presenteados
                    data.presenteados.forEach((presenteado, index) => {
                        const option = document.createElement('option');
                        option.value = JSON.stringify(presenteado);
                        // Melhorar a exibição: mostrar nome e email de forma mais clara
                        const nomeExibicao = presenteado.nome || 'Sem nome';
                        const emailExibicao = presenteado.email || 'Sem email';
                        option.textContent = `${nomeExibicao} - ${emailExibicao}`;
                        option.setAttribute('data-nome', nomeExibicao);
                        option.setAttribute('data-email', emailExibicao);
                        selectPresenteado.appendChild(option);
                        console.log(`Presenteado ${index + 1} adicionado:`, nomeExibicao, emailExibicao);
                    });
                    
                    console.log('Total de opções no select:', selectPresenteado.options.length);
                } else {
                    console.log('Nenhum presenteado encontrado ou resposta inválida');
                    selectPresenteado.innerHTML = '<option value="">Novo presenteado...</option>';
                }
            } catch (error) {
                console.error('Erro ao carregar presenteados:', error);
                const selectPresenteado = document.getElementById('selecionarPresenteado');
                if (selectPresenteado) {
                    selectPresenteado.innerHTML = '<option value="">Novo presenteado...</option>';
                }
            }
        }

        // Máscara de telefone no modal de presenteado
        document.addEventListener('DOMContentLoaded', function() {
            // Listener para seleção de presenteado
            const selectPresenteado = document.getElementById('selecionarPresenteado');
            if (selectPresenteado) {
                selectPresenteado.addEventListener('change', function(e) {
                    const value = e.target.value;
                    
                    if (value) {
                        try {
                            const presenteado = JSON.parse(value);
                            
                            // Esconder campos editáveis e mostrar seção compacta
                            document.getElementById('camposNovoPresenteado').style.display = 'none';
                            document.getElementById('presenteadoSelecionadoInfo').style.display = 'block';
                            
                            // Preencher seção compacta com dados do presenteado
                            document.getElementById('nomePresenteadoSelecionado').textContent = presenteado.nome || 'Sem nome';
                            document.getElementById('emailPresenteadoSelecionado').textContent = presenteado.email || 'Sem email';
                            
                            // Formatar telefone para exibição
                            // IMPORTANTE: Usar o telefone do presenteado, não do doador
                            console.log('Telefone do presenteado recebido:', presenteado.telefone);
                            console.log('DDI do presenteado recebido:', presenteado.telefone_ddi);
                            
                            let telefoneFormatado = presenteado.telefone || 'Sem telefone';
                            if (telefoneFormatado !== 'Sem telefone' && telefoneFormatado) {
                                // Se o telefone já está formatado (contém parênteses e hífen), usar diretamente
                                if (telefoneFormatado.includes('(') && telefoneFormatado.includes(')')) {
                                    // Telefone já formatado, apenas adicionar DDI se disponível
                                    if (presenteado.telefone_ddi) {
                                        telefoneFormatado = `${presenteado.telefone_ddi} ${telefoneFormatado}`;
                                    }
                                } else {
                                    // Telefone não formatado, formatar agora
                                    // Remover todos os caracteres não numéricos
                                    const apenasDigitos = telefoneFormatado.replace(/\D/g, '');
                                    
                                    // Se houver DDI armazenado, usar ele; senão tentar extrair do telefone
                                    let ddi = presenteado.telefone_ddi || null;
                                    let digitos = apenasDigitos;
                                    
                                    // Se não houver DDI armazenado, tentar extrair do telefone
                                    if (!ddi && digitos.startsWith('55') && digitos.length >= 12) {
                                        ddi = '+55';
                                        digitos = digitos.substring(2); // Remover código do país
                                    }
                                    
                                    // Formatar telefone brasileiro: (XX) XXXXX-XXXX ou (XX) XXXX-XXXX
                                    if (digitos.length >= 10) {
                                        if (digitos.length === 11) {
                                            // Celular: (XX) XXXXX-XXXX
                                            telefoneFormatado = `(${digitos.substring(0, 2)}) ${digitos.substring(2, 7)}-${digitos.substring(7)}`;
                                        } else if (digitos.length === 10) {
                                            // Fixo: (XX) XXXX-XXXX
                                            telefoneFormatado = `(${digitos.substring(0, 2)}) ${digitos.substring(2, 6)}-${digitos.substring(6)}`;
                                        }
                                        
                                        // Adicionar DDI se disponível
                                        if (ddi) {
                                            telefoneFormatado = `${ddi} ${telefoneFormatado}`;
                                        }
                                    }
                                }
                            }
                            
                            console.log('Telefone formatado para exibição:', telefoneFormatado);
                            document.getElementById('telefonePresenteadoSelecionado').textContent = telefoneFormatado;
                            
                            // Carregar foto se existir
                            const fotoContainer = document.getElementById('fotoPresenteadoSelecionado');
                            const imgFoto = document.getElementById('imgFotoPresenteadoSelecionado');
                            if (presenteado.foto) {
                                imgFoto.src = presenteado.foto;
                                imgFoto.style.display = 'block';
                                fotoContainer.querySelector('i').style.display = 'none';
                            } else {
                                imgFoto.style.display = 'none';
                                fotoContainer.querySelector('i').style.display = 'block';
                            }
                            
                            // Preencher campos ocultos com dados do presenteado (para envio do formulário)
                            document.getElementById('presenteado_nome_modal').value = presenteado.nome || '';
                            document.getElementById('presenteado_email_modal').value = presenteado.email || '';
                            
                            // Preencher telefone e aplicar máscara se necessário
                            const telefoneInput = document.getElementById('presenteado_telefone_modal');
                            const countryCodeEl = document.getElementById('countryCode-presenteado_telefone_modal');
                            const countryFlagEl = document.getElementById('countryFlag-presenteado_telefone_modal');
                            
                            if (telefoneInput && presenteado.telefone) {
                                // Garantir que estamos usando o telefone do presenteado
                                let telefoneSemDDI = presenteado.telefone;
                                
                                // Remover formatação para obter apenas os dígitos
                                const telefoneLimpo = telefoneSemDDI.replace(/\D/g, '');
                                
                                // Se houver DDI armazenado, remover do telefone
                                if (presenteado.telefone_ddi) {
                                    const ddiSemSinal = presenteado.telefone_ddi.replace(/[+\s]/g, '');
                                    if (telefoneLimpo.startsWith(ddiSemSinal)) {
                                        telefoneSemDDI = telefoneLimpo.substring(ddiSemSinal.length);
                                    } else {
                                        telefoneSemDDI = telefoneLimpo;
                                    }
                                } else {
                                    // Se não houver DDI, remover apenas se começar com 55 (código do Brasil)
                                    if (telefoneLimpo.startsWith('55') && telefoneLimpo.length >= 12) {
                                        telefoneSemDDI = telefoneLimpo.substring(2);
                                    } else {
                                        telefoneSemDDI = telefoneLimpo;
                                    }
                                }
                                
                                telefoneInput.value = telefoneSemDDI;
                                
                                // Se houver DDI, atualizar o seletor de país
                                if (presenteado.telefone_ddi && countryCodeEl && window.initPhone) {
                                    const ddiSemSinal = presenteado.telefone_ddi.replace('+', '');
                                    // Usar initPhone para atualizar o país corretamente
                                    setTimeout(() => {
                                        if (window.countriesData) {
                                            const country = Object.values(window.countriesData).find(c => c.dialCode === ddiSemSinal);
                                            if (country) {
                                                countryCodeEl.textContent = `+${country.dialCode}`;
                                                if (countryFlagEl) {
                                                    countryFlagEl.src = country.flagSvg;
                                                    countryFlagEl.alt = country.iso2;
                                                }
                                                // Aplicar máscara do país
                                                telefoneInput.setAttribute('data-selected-country', country.iso2.toLowerCase());
                                            }
                                        }
                                    }, 100);
                                }
                            } else if (telefoneInput) {
                                telefoneInput.value = '';
                            }
                            
                            // Limpar erros e validações dos campos
                            limparErroCampo('presenteado_nome_modal');
                            limparErroCampo('presenteado_email_modal');
                            limparErroCampo('presenteado_telefone_modal');
                            
                            // Remover classes de validação (checkmarks verdes)
                            document.getElementById('presenteado_nome_modal').classList.remove('is-valid');
                            document.getElementById('presenteado_email_modal').classList.remove('is-valid');
                            document.getElementById('presenteado_telefone_modal').classList.remove('is-valid');
                            
                            // Se usar foto existente, não enviar nova foto a menos que o usuário escolha outra
                            window.fotoPresenteadoSelecionada = null;
                            window.usarFotoExistente = presenteado.foto ? true : false;
                        } catch (error) {
                            console.error('Erro ao parsear presenteado:', error);
                        }
                    } else {
                        // Mostrar campos editáveis e esconder seção compacta
                        document.getElementById('camposNovoPresenteado').style.display = 'block';
                        document.getElementById('presenteadoSelecionadoInfo').style.display = 'none';
                        
                        // Limpar campos se selecionar "Novo presenteado..."
                        document.getElementById('presenteado_nome_modal').value = '';
                        document.getElementById('presenteado_email_modal').value = '';
                        const telefoneInput = document.getElementById('presenteado_telefone_modal');
                        if (telefoneInput) {
                            telefoneInput.value = '';
                        }
                        
                        // Limpar erros e validações
                        limparErroCampo('presenteado_nome_modal');
                        limparErroCampo('presenteado_email_modal');
                        limparErroCampo('presenteado_telefone_modal');
                        
                        // Remover classes de validação (checkmarks verdes)
                        document.getElementById('presenteado_nome_modal').classList.remove('is-valid');
                        document.getElementById('presenteado_email_modal').classList.remove('is-valid');
                        document.getElementById('presenteado_telefone_modal').classList.remove('is-valid');
                        
                        // Limpar foto
                        removerFotoPresenteado();
                        window.usarFotoExistente = false;
                        
                        // Focar no campo de nome quando "Novo presenteado..." for selecionado
                        setTimeout(() => {
                            const nomeField = document.getElementById('presenteado_nome_modal');
                            const telefoneField = document.getElementById('presenteado_telefone_modal');
                            
                            if (nomeField) {
                                // Se o telefone tiver foco, remover primeiro
                                if (telefoneField && (document.activeElement === telefoneField || document.activeElement === telefoneField.closest('.phone-group'))) {
                                    telefoneField.blur();
                                }
                                nomeField.focus();
                            }
                        }, 100);
                    }
                });
            }
            
            const telefonePresenteadoModal = document.getElementById('presenteado_telefone_modal');
            if (telefonePresenteadoModal) {
                // Campo será inicializado automaticamente pelo script de telefone internacional
            }
            
            // Preview de foto do presenteado
            const fotoPresenteado = document.getElementById('fotoPresenteado');
            if (fotoPresenteado) {
                fotoPresenteado.addEventListener('change', function(e) {
                    const file = e.target.files[0];
                    if (file) {
                        if (file.size > 20 * 1024 * 1024) {
                            Swal.fire({
                                icon: 'error',
                                title: 'Arquivo muito grande',
                                text: 'A foto deve ter no máximo 20MB.',
                                confirmButtonColor: '#dc3545'
                            });
                            removerFotoPresenteado();
                            return;
                        }
                        
                        const reader = new FileReader();
                        reader.onload = function(e) {
                            document.getElementById('imgFotoPresenteado').src = e.target.result;
                            document.getElementById('previewFotoPresenteado').style.display = 'block';
                            document.getElementById('btnRemoverFotoPresenteado').style.display = 'inline-block';
                            window.fotoPresenteadoSelecionada = file;
                            window.usarFotoExistente = false; // Usuário escolheu nova foto
                        };
                        reader.readAsDataURL(file);
                    }
                });
            }
            
            // Função para validar telefone internacional (global)
            window.validarTelefoneInternacional = function(valor, obrigatorio = true, campoInput = null) {
                const valorTrim = (valor || '').trim();
                
                // Se campo não é obrigatório e está vazio, considerar válido
                if (!obrigatorio && valorTrim === '') {
                    return { valido: true, mensagem: '' };
                }
                
                // Se campo está vazio e é obrigatório, inválido
                if (valorTrim === '') {
                    return { valido: false, mensagem: 'O telefone é obrigatório.' };
                }
                
                // Remover todos os caracteres não numéricos para contar apenas os dígitos
                const apenasDigitos = valorTrim.replace(/\D/g, '');
                
                // Se temos acesso ao campo de input, validar baseado no placeholder/máscara
                if (campoInput) {
                    const placeholder = campoInput.getAttribute('placeholder') || '';
                    
                    // Contar quantos dígitos (0 ou 9) existem no placeholder
                    // O placeholder pode ter formato como "(00) 00000-0000" onde 0 representa dígitos
                    const digitosEsperados = (placeholder.match(/[09]/g) || []).length;
                    
                    // Se encontramos dígitos esperados no placeholder, validar baseado nisso
                    if (digitosEsperados > 0) {
                        if (apenasDigitos.length < digitosEsperados) {
                            return { 
                                valido: false, 
                                mensagem: `O telefone está incompleto. Preencha todos os dígitos (${digitosEsperados} dígitos esperados).` 
                            };
                        }
                        // Se tem exatamente os dígitos esperados, válido
                        if (apenasDigitos.length === digitosEsperados) {
                            return { valido: true, mensagem: '' };
                        }
                        // Se tem mais dígitos que o esperado, pode ser válido (DDI incluído)
                        if (apenasDigitos.length > digitosEsperados) {
                            // Verificar se os últimos dígitos correspondem ao esperado
                            const ultimosDigitos = apenasDigitos.slice(-digitosEsperados);
                            if (ultimosDigitos.length === digitosEsperados) {
                                return { valido: true, mensagem: '' };
                            }
                        }
                    }
                }
                
                // Validação fallback: telefone deve ter pelo menos 8 dígitos (número mínimo para ser um telefone válido)
                if (apenasDigitos.length < 8) {
                    return { valido: false, mensagem: 'O telefone está incompleto. Por favor, digite um telefone válido.' };
                }
                
                // Validação adicional: telefone não deve ter mais de 15 dígitos (incluindo DDI)
                if (apenasDigitos.length > 15) {
                    return { valido: false, mensagem: 'O telefone informado é muito longo. Verifique os dígitos.' };
                }
                
                return { valido: true, mensagem: '' };
            };
            
            // Função para validar telefone internacional (wrapper local)
            function validarTelefoneInternacional(valor, obrigatorio = true, campoInput = null) {
                return window.validarTelefoneInternacional(valor, obrigatorio, campoInput);
            }
            
            // Função para mostrar erro abaixo do campo
            function mostrarErroCampo(campoId, mensagem) {
                const campo = document.getElementById(campoId);
                const erroDiv = document.getElementById(campoId + '_error');
                
                if (campo) {
                    campo.classList.add('is-invalid');
                    campo.classList.remove('is-valid');
                }
                
                if (erroDiv) {
                    erroDiv.textContent = mensagem;
                    erroDiv.style.display = 'block';
                }
            }
            
            // Função para limpar erro do campo
            function limparErroCampo(campoId) {
                const campo = document.getElementById(campoId);
                const erroDiv = document.getElementById(campoId + '_error');
                
                if (campo) {
                    campo.classList.remove('is-invalid');
                    // Não adicionar is-valid automaticamente - apenas quando validado explicitamente
                }
                
                if (erroDiv) {
                    erroDiv.textContent = '';
                    erroDiv.style.display = 'none';
                }
            }
            
            // Validação em tempo real para campos do presenteado (apenas quando "Novo presenteado..." está selecionado)
            const nomePresenteado = document.getElementById('presenteado_nome_modal');
            const emailPresenteado = document.getElementById('presenteado_email_modal');
            const telefonePresenteado = document.getElementById('presenteado_telefone_modal');
            
            // Função auxiliar para verificar se os campos devem ser validados
            function deveValidarCampos() {
                const selectPresenteado = document.getElementById('selecionarPresenteado');
                return !selectPresenteado || !selectPresenteado.value; // Validar apenas se "Novo presenteado..." estiver selecionado
            }
            
            if (nomePresenteado) {
                nomePresenteado.addEventListener('blur', function() {
                    if (!deveValidarCampos()) return; // Não validar se um presenteado foi selecionado
                    
                    if (this.value.trim() === '') {
                        mostrarErroCampo('presenteado_nome_modal', 'O nome do presenteado é obrigatório.');
                        this.classList.remove('is-valid');
                    } else {
                        limparErroCampo('presenteado_nome_modal');
                        this.classList.add('is-valid');
                    }
                });
            }
            
            if (emailPresenteado) {
                emailPresenteado.addEventListener('blur', function() {
                    if (!deveValidarCampos()) return; // Não validar se um presenteado foi selecionado
                    
                    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                    if (this.value.trim() === '') {
                        mostrarErroCampo('presenteado_email_modal', 'O e-mail do presenteado é obrigatório.');
                        this.classList.remove('is-valid');
                    } else if (!emailRegex.test(this.value.trim())) {
                        mostrarErroCampo('presenteado_email_modal', 'Por favor, digite um e-mail válido.');
                        this.classList.remove('is-valid');
                    } else {
                        limparErroCampo('presenteado_email_modal');
                        this.classList.add('is-valid');
                    }
                });
            }
            
            if (telefonePresenteado) {
                telefonePresenteado.addEventListener('blur', function() {
                    if (!deveValidarCampos()) return; // Não validar se um presenteado foi selecionado
                    
                    const validacao = validarTelefoneInternacional(this.value, true, this);
                    if (!validacao.valido) {
                        mostrarErroCampo('presenteado_telefone_modal', validacao.mensagem);
                        this.classList.remove('is-valid');
                    } else {
                        limparErroCampo('presenteado_telefone_modal');
                        this.classList.add('is-valid');
                    }
                });
            }
            
            // Botão confirmar presente
            const btnConfirmarPresente = document.getElementById('btnConfirmarPresente');
            if (btnConfirmarPresente) {
                btnConfirmarPresente.addEventListener('click', async function() {
                    const nome = document.getElementById('presenteado_nome_modal').value.trim();
                    const email = document.getElementById('presenteado_email_modal').value.trim();
                    const telefone = document.getElementById('presenteado_telefone_modal').value.trim();
                    const numerosSelecionados = window.numerosSelecionadosPresentear || [];
                    
                    // Limpar erros anteriores
                    limparErroCampo('presenteado_nome_modal');
                    limparErroCampo('presenteado_email_modal');
                    limparErroCampo('presenteado_telefone_modal');
                    
                    let temErro = false;
                    
                    if (numerosSelecionados.length === 0) {
                        Swal.fire({
                            icon: 'error',
                            title: 'Erro',
                            text: 'Nenhum número selecionado para presentear.',
                            confirmButtonColor: '#dc3545'
                        });
                        return;
                    }
                    
                    // Validação
                    if (!nome) {
                        mostrarErroCampo('presenteado_nome_modal', 'O nome do presenteado é obrigatório.');
                        temErro = true;
                    }
                    
                    if (!email) {
                        mostrarErroCampo('presenteado_email_modal', 'O e-mail do presenteado é obrigatório.');
                        temErro = true;
                    } else {
                        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                        if (!emailRegex.test(email)) {
                            mostrarErroCampo('presenteado_email_modal', 'Por favor, digite um e-mail válido.');
                            temErro = true;
                        }
                    }
                    
                    if (!telefone) {
                        mostrarErroCampo('presenteado_telefone_modal', 'O telefone do presenteado é obrigatório.');
                        temErro = true;
                    } else {
                        const telefoneInput = document.getElementById('presenteado_telefone_modal');
                        const validacao = validarTelefoneInternacional(telefone, true, telefoneInput);
                        if (!validacao.valido) {
                            mostrarErroCampo('presenteado_telefone_modal', validacao.mensagem);
                            temErro = true;
                        }
                    }
                    
                    if (temErro) {
                        // Scroll para o primeiro erro
                        const primeiroErro = document.querySelector('.is-invalid');
                        if (primeiroErro) {
                            primeiroErro.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            primeiroErro.focus();
                        }
                        return;
                    }
                    
                    const participanteLogado = window.loginInfoSessao?.participante;
                    if (participanteLogado) {
                        const emailParticipante = (participanteLogado.email || '').trim().toLowerCase();
                        const telefoneParticipante = (participanteLogado.telefone || '').replace(/\D/g, '');
                        const telefonePresenteado = telefone.replace(/\D/g, '');

                        if ((emailParticipante && emailParticipante === email.toLowerCase()) ||
                            (telefoneParticipante && telefoneParticipante === telefonePresenteado)) {
                            Swal.fire({
                                icon: 'warning',
                                title: 'Dados inválidos',
                                text: 'Você não pode presentear um número para você mesmo. Informe os dados do destinatário do presente.',
                                confirmButtonColor: '#dc3545'
                            });
                            return;
                        }
                    }

                    // Confirmar ação
                    const numerosStr = numerosSelecionados.map(n => n.numero).join(', ');
                    const confirmacao = await Swal.fire({
                        icon: 'question',
                        title: 'Confirmar presente',
                        html: `Deseja realmente presentear ${numerosSelecionados.length > 1 ? 'os números' : 'o número'} <strong>${numerosStr}</strong> para:<br><br>
                               <strong>${nome}</strong><br>
                               ${email}<br>
                               ${telefone}`,
                        showCancelButton: true,
                        confirmButtonText: `Sim, presentear ${numerosSelecionados.length > 1 ? 'os números' : 'o número'}`,
                        cancelButtonText: 'Cancelar',
                        confirmButtonColor: '#dc3545',
                        cancelButtonColor: '#6c757d'
                    });
                    
                    if (!confirmacao.isConfirmed) {
                        return;
                    }
                    
                    // Desabilitar botão durante processamento
                    btnConfirmarPresente.disabled = true;
                    btnConfirmarPresente.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Processando...';
                    
                    try {
                        // Obter CSRF token
                        const csrfToken = document.querySelector('meta[name="csrf-token"]');
                        if (!csrfToken) {
                            throw new Error('CSRF token não encontrado');
                        }
                        
                        // Preparar FormData para enviar foto se houver
                        const formData = new FormData();
                        formData.append('numeros', JSON.stringify(numerosSelecionados.map(n => n.numero)));
                        formData.append('compra_ids', JSON.stringify(numerosSelecionados.map(n => n.compraId)));
                        formData.append('presenteado_nome', nome);
                        formData.append('presenteado_email', email);
                        formData.append('presenteado_telefone', telefone);
                        
                        // Adicionar DDI do telefone
                        const countryCodeEl = document.getElementById('countryCode-presenteado_telefone_modal');
                        if (countryCodeEl) {
                            const ddi = countryCodeEl.textContent.trim();
                            if (ddi) {
                                formData.append('presenteado_telefone_ddi', ddi);
                            }
                        }
                        
                        formData.append('_token', csrfToken.getAttribute('content'));
                        
                        // Enviar foto apenas se o usuário selecionou uma nova foto
                        if (window.fotoPresenteadoSelecionada) {
                            formData.append('foto_presenteado', window.fotoPresenteadoSelecionada);
                            formData.append('atualizar_foto', 'true');
                        } else if (window.usarFotoExistente === true) {
                            // Usar foto existente do presenteado selecionado
                            formData.append('atualizar_foto', 'usar_existente');
                        } else {
                            // Não usar foto
                            formData.append('atualizar_foto', 'false');
                        }
                        
                        // Fazer requisição para presentear
                        const response = await fetch(`/rifas/{{ $rifa->slug }}/presentear-numero`, {
                            method: 'POST',
                            headers: {
                                'Accept': 'application/json',
                                'X-CSRF-TOKEN': csrfToken.getAttribute('content')
                            },
                            body: formData
                        });
                        
                        const data = await response.json();
                        
                        if (data.success) {
                            Swal.fire({
                                icon: 'success',
                                title: 'Número(s) presenteado(s)!',
                                text: `${data.total_presenteado} número(s) ${data.total_presenteado > 1 ? 'foram presenteados' : 'foi presenteado'} com sucesso para ${nome}.`,
                                confirmButtonColor: '#28a745'
                            }).then(() => {
                                // Limpar carrinho
                                limparCarrinhoDoacao();
                                
                                // Fechar modal de presentear
                                fecharModalPresentear();
                                
                                // Recarregar modal Meus Números
                                abrirModalMeusNumeros();
                            });
                        } else {
                            throw new Error(data.message || 'Erro ao presentear número(s)');
                        }
                    } catch (error) {
                        console.error('Erro ao presentear número:', error);
                        Swal.fire({
                            icon: 'error',
                            title: 'Erro ao presentear',
                            text: error.message || 'Ocorreu um erro ao presentear o(s) número(s). Tente novamente.',
                            confirmButtonColor: '#dc3545'
                        });
                    } finally {
                        // Reabilitar botão
                        btnConfirmarPresente.disabled = false;
                        btnConfirmarPresente.innerHTML = '<i class="fas fa-gift me-2"></i>Confirmar Presente';
                    }
                });
            }
        });


        // Função para processar compra
        window.processarCompra = async function() {
            console.log('=== PROCESSAR COMPRA ===');
            console.log('Números selecionados:', numerosSelecionados);

            // Verificar se há números selecionados
            if (!numerosSelecionados || numerosSelecionados.length === 0) {
                console.log('Nenhum número selecionado - cancelando compra');
                Swal.fire({
                    icon: 'warning',
                    title: 'Nenhum número selecionado',
                    text: 'Selecione pelo menos um número antes de comprar.',
                    confirmButtonColor: '#ffc107'
                });
                return false;
            }

            // Obter dados do usuário logado via sessão PHP
            console.log('=== OBTENDO DADOS DO USUÁRIO VIA SESSÃO PHP ===');
            const loginInfo = await verificarLoginSessao();
            console.log('Login info para compra:', loginInfo);

            if (!loginInfo.logado || !loginInfo.participante) {
                console.log('Usuário não está logado ou dados não encontrados');
                Swal.fire({
                    icon: 'error',
                    title: 'Erro de autenticação',
                    text: 'Você precisa estar logado para realizar a compra.',
                    confirmButtonColor: '#dc3545'
                });
                return false;
            }

            const usuario = loginInfo.participante;
            console.log('Dados do usuário obtidos:', usuario);

            // Preencher campos ocultos com dados do usuário logado
            document.getElementById('nomeInput').value = usuario.nome || '';
            document.getElementById('emailInput').value = usuario.email || '';
            document.getElementById('telefoneInput').value = usuario.telefone || '';
            document.getElementById('telefoneDdiInput').value = usuario.telefone_ddi || '';
            document.getElementById('cpfInput').value = usuario.cpf || '';

            // Adicionar inputs dos números selecionados ao formulário
            adicionarNumerosAoFormulario();

            // Definir action do formulário dinamicamente
            const formulario = document.getElementById('formularioCompra');
            const slug = window.location.pathname.split('/')[2];
            formulario.action = `/rifas/${slug}/comprar`;

            console.log('Formulário pronto para submissão');
            console.log('Action definida:', formulario.action);
            console.log('Números que serão enviados:', numerosSelecionados);

            // Submeter formulário
            formulario.submit();
        };

        // Função para adicionar números ao formulário
        window.adicionarNumerosAoFormulario = function() {
            const numerosArray = numerosSelecionados.map(numero => numero.toString());

            console.log('=== ADICIONAR NUMEROS ===');
            console.log('Números selecionados:', numerosSelecionados);
            console.log('Array convertido:', numerosArray);

            // Limpar inputs de números existentes
            const inputsExistentes = document.querySelectorAll('input[name^="numeros["]');
            console.log('Inputs existentes antes:', inputsExistentes.length);
            inputsExistentes.forEach(input => input.remove());

            // Adicionar inputs individuais para cada número
            numerosArray.forEach((numero, index) => {
                const input = document.createElement('input');
                input.type = 'hidden';
                input.name = `numeros[${index}]`;
                input.value = numero;
                document.getElementById('formularioCompra').appendChild(input);
                console.log(`Criado input: numeros[${index}] = ${numero}`);
            });

            // Debug: verificar se os inputs foram criados
            const inputsCriados = document.querySelectorAll('input[name^="numeros["]');
            console.log('Inputs criados:', inputsCriados.length);
        }

        // Função para validar e-mail ou telefone
        window.validarEmailOuTelefone = function(valor) {
            // Verificar se é e-mail
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (emailRegex.test(valor)) {
                return { tipo: 'email', valido: true };
            }

            // Remover todos os caracteres não numéricos para verificar telefone
            const numerosApenas = valor.replace(/\D/g, '');

            // Verificar se é telefone (após remover tudo que não é número, deve ter 10 ou 11 dígitos)
            if (numerosApenas.length >= 10 && numerosApenas.length <= 11) {
                return { tipo: 'telefone', valido: true };
            }

            // Se não é nem email nem telefone válido, retornar inválido
            return { tipo: 'invalido', valido: false };
        };

        // Função para alternar visibilidade da senha
        window.togglePasswordVisibility = function() {
            const senhaInput = document.getElementById('loginSenha');
            const senhaIcon = document.getElementById('senhaIcon');

            if (senhaInput.type === 'password') {
                senhaInput.type = 'text';
                senhaIcon.classList.remove('fa-eye');
                senhaIcon.classList.add('fa-eye-slash');
            } else {
                senhaInput.type = 'password';
                senhaIcon.classList.remove('fa-eye-slash');
                senhaIcon.classList.add('fa-eye');
            }
        };

        // Função para alternar visibilidade da senha do cadastro
        window.toggleCadastroSenhaVisibility = function() {
            const senhaInput = document.getElementById('cadastroSenha');
            const senhaIcon = document.getElementById('cadastroSenhaIcon');

            if (senhaInput.type === 'password') {
                senhaInput.type = 'text';
                senhaIcon.classList.remove('fa-eye');
                senhaIcon.classList.add('fa-eye-slash');
            } else {
                senhaInput.type = 'password';
                senhaIcon.classList.remove('fa-eye-slash');
                senhaIcon.classList.add('fa-eye');
            }
        };

        // Função para alternar visibilidade da confirmação de senha do cadastro
        window.toggleCadastroSenhaConfirmVisibility = function() {
            const senhaInput = document.getElementById('cadastroSenhaConfirm');
            const senhaIcon = document.getElementById('cadastroSenhaConfirmIcon');

            if (senhaInput.type === 'password') {
                senhaInput.type = 'text';
                senhaIcon.classList.remove('fa-eye');
                senhaIcon.classList.add('fa-eye-slash');
            } else {
                senhaInput.type = 'password';
                senhaIcon.classList.remove('fa-eye-slash');
                senhaIcon.classList.add('fa-eye');
            }
        };

        // Função para verificar se usuário está logado via sessão Laravel
        window.verificarLoginSessao = function() {
            console.log('=== VERIFICAR LOGIN SESSÃO ===');
            console.log('Função verificarLoginSessao chamada, criando Promise...');

            return new Promise((resolve) => {
                console.log('✅ Promise criada');

                // Buscar dados do participante via AJAX usando a sessão Laravel
                const csrfToken = document.querySelector('meta[name="csrf-token"]');
                const token = csrfToken ? csrfToken.getAttribute('content') : '';
                console.log('Fazendo requisição para:', '/rifas/{{ $rifa->slug }}/verificar-login');

                console.log('🚀 Iniciando requisição fetch para verificar login...');

                fetch('/rifas/{{ $rifa->slug }}/verificar-login', {
                    method: 'GET',
                    credentials: 'include', // IMPORTANTE: incluir cookies na requisição
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest',
                        'X-CSRF-TOKEN': token,
                        'Accept': 'application/json'
                    }
                })
                .then(async response => {
                    console.log('✅ Resposta recebida do servidor');
                    console.log('Response status:', response.status);
                    console.log('Response ok:', response.ok);
                    console.log('Response headers:', response.headers);

                    if (!response.ok) {
                        const errorText = await response.text();
                        console.error('❌ Resposta não OK:', response.status, errorText);
                        throw new Error(`HTTP error! status: ${response.status}`);
                    }

                    const text = await response.text();
                    console.log('Response text:', text);

                    try {
                        return JSON.parse(text);
                    } catch (e) {
                        console.error('❌ Erro ao parsear JSON:', e);
                        console.error('Texto recebido:', text);
                        throw new Error('Resposta não é JSON válido');
                    }
                })
                .then(data => {
                    console.log('Dados recebidos da verificação:', data);

                    if (data.logado) {
                        console.log('✅ Usuário está logado na sessão');
                        console.log('Participante:', data.participante);
                        console.log('Compras:', data.compras);
                        window.loginInfoSessao = data;
                    } else {
                        console.log('❌ Usuário NÃO está logado na sessão');
                        window.loginInfoSessao = data;
                    }

                    resolve(data);
                })
                .catch(error => {
                    console.error('❌ Erro ao verificar login:', error);
                    console.error('❌ Stack trace:', error.stack);
                    resolve({ logado: false });
                });

                console.log('Requisição fetch criada, aguardando resposta...');
            });
        };

        // Função para fazer login real via AJAX
        window.fazerLoginReal = function(emailOuTelefone, senha) {
            return new Promise((resolve) => {
                const csrfToken = document.querySelector('meta[name="csrf-token"]');
                const token = csrfToken ? csrfToken.getAttribute('content') : '';

                console.log('CSRF Token encontrado:', token);
                console.log('CSRF Token length:', token.length);

                const formData = new FormData();
                formData.append('email', emailOuTelefone);
                formData.append('senha', senha);
                formData.append('_token', token);

                fetch('/rifas/{{ $rifa->slug }}/login', {
                    method: 'POST',
                    body: formData,
                    credentials: 'same-origin',
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest',
                        'Accept': 'application/json'
                    }
                })
                .then(response => response.json())
                .then(data => {
                    console.log('Resposta do login:', data);
                    if (data.errors) {
                        console.log('Erros de validação:', data.errors);
                    }
                    resolve(data);
                })
                .catch(error => {
                    console.error('Erro no login:', error);
                    resolve({ success: false, message: 'Erro na comunicação' });
                });
            });
        };

        // Função para processar login
        window.processarLogin = async function(emailOuTelefone, senha, btnEntrar, textoOriginal) {
            console.log('=== PROCESSAR LOGIN ===');
            console.log('Email/Telefone:', emailOuTelefone);
            console.log('Senha:', senha);
            console.log('btnEntrar:', btnEntrar);
            console.log('textoOriginal:', textoOriginal);

            const validacao = validarEmailOuTelefone(emailOuTelefone);
            console.log('Validação:', validacao);

            if (!validacao.valido) {
                // Restaurar botão em caso de erro
                if (btnEntrar && textoOriginal) {
                    btnEntrar.innerHTML = textoOriginal;
                    btnEntrar.disabled = false;
                }

                Swal.fire({
                    icon: 'error',
                    title: 'Formato inválido',
                    text: 'Digite um e-mail válido ou um telefone com 10-11 dígitos.',
                    confirmButtonColor: '#dc3545'
                });
                return false;
            }

            console.log('Validação passou, fazendo login real...');

            try {
                // Fazer login real via AJAX
                const resultado = await fazerLoginReal(emailOuTelefone, senha);
                console.log('Resultado do login:', resultado);

                if (resultado.success) {
                    console.log('Login realizado com sucesso!');
                    console.log('Dados do resultado:', resultado);

                    // Fechar modal corretamente
                    const modalElement = document.getElementById('modalLogin');
                    const modal = bootstrap.Modal.getInstance(modalElement);

                    if (modal) {
                        console.log('Fechando modal...');
                        modal.hide();

                        // Remover backdrop manualmente se necessário
                        setTimeout(() => {
                            const backdrop = document.querySelector('.modal-backdrop');
                            if (backdrop) {
                                backdrop.remove();
                                console.log('Backdrop removido manualmente');
                            }

                            // Remover classe modal-open do body
                            document.body.classList.remove('modal-open');
                            document.body.style.overflow = '';
                            document.body.style.paddingRight = '';

                            console.log('Modal fechado completamente');
                        }, 300);
                    } else {
                        console.error('Instância do modal não encontrada');
                    }

                    // Mostrar sucesso com SweetAlert
                    Swal.fire({
                        icon: 'success',
                        title: 'Login realizado com sucesso!',
                        text: `Bem-vindo! Login realizado com ${validacao.tipo}.`,
                        confirmButtonColor: '#28a745',
                        timer: 2000,
                        showConfirmButton: true
                    }).then(async () => {
                        console.log('SweetAlert fechado, migrando carrinho...');

                        // ATUALIZAR INTERFACE COM DADOS DO RESULTADO
                        console.log('Atualizando interface com dados do login...');

                        try {
                            // Usar dados do resultado diretamente
                            if (resultado.participante) {
                                console.log('✅ Dados do participante no resultado:', resultado.participante);

                                // Preencher dados do usuário
                                const nomeUsuarioLogado = document.getElementById('nomeUsuarioLogado');
                                const emailUsuarioLogado = document.getElementById('emailUsuarioLogado');
                                const telefoneUsuarioLogado = document.getElementById('telefoneUsuarioLogado');
                                const fotoUsuarioLogado = document.getElementById('fotoUsuarioLogado');

                                if (nomeUsuarioLogado) nomeUsuarioLogado.textContent = resultado.participante.nome || 'Usuário';
                                if (emailUsuarioLogado) emailUsuarioLogado.textContent = resultado.participante.email || '';
                                if (telefoneUsuarioLogado) telefoneUsuarioLogado.textContent = resultado.participante.telefone || '';

                                if (fotoUsuarioLogado && resultado.participante.foto_url) {
                                    fotoUsuarioLogado.src = resultado.participante.foto_url;
                                    localStorage.setItem('fotoUsuario', resultado.participante.foto_url);
                                    console.log('Foto do usuário carregada:', resultado.participante.foto_url);

                                    // Aplicar foto nos números selecionados usando a função existente
                                    setTimeout(() => {
                                        console.log('Aplicando foto nos números selecionados...');

                                        // Encontrar todos os números selecionados
                                        const numerosSelecionados = document.querySelectorAll('.numero-selecionado');
                                        console.log('Números selecionados encontrados:', numerosSelecionados.length);

                                        numerosSelecionados.forEach(elemento => {
                                            // Usar a função aplicarFotoNoNumero para manter consistência
                                            aplicarFotoNoNumero(elemento);
                                            console.log('Foto aplicada no número:', elemento.dataset.numero);
                                        });

                                        console.log('✅ Fotos aplicadas em todos os números selecionados!');
                                    }, 300);
                                }

                                console.log('✅ Dados do usuário preenchidos com sucesso!');
                            }
                        } catch (error) {
                            console.error('Erro ao preencher dados do usuário:', error);
                        }

                        // Migrar números do localStorage para sessão PHP
                        const chaveStorage = `rifa_{{$rifa->id}}_numeros_selecionados`;
                        const numerosLocalStorage = localStorage.getItem(chaveStorage);

                        if (numerosLocalStorage) {
                            try {
                                const numeros = JSON.parse(numerosLocalStorage);

                                if (numeros && numeros.length > 0) {
                                    console.log('✅ Encontrados números no localStorage:', numeros);
                                    console.log('Migrando para sessão PHP...');

                                    // Salvar na sessão PHP
                                    const csrfToken = document.querySelector('meta[name="csrf-token"]');
                                    if (csrfToken) {
                                        const response = await fetch(`/rifas/{{ $rifa->slug }}/salvar-numeros`, {
                                            method: 'POST',
                                            credentials: 'same-origin',
                                            headers: {
                                                'Content-Type': 'application/json',
                                                'X-CSRF-TOKEN': csrfToken.getAttribute('content'),
                                                'Accept': 'application/json'
                                            },
                                            body: JSON.stringify({
                                                numeros: numeros
                                            })
                                        });

                                        const data = await response.json();

                                        if (data.success) {
                                            console.log('✅ Carrinho migrado para sessão PHP!');

                                            // Limpar localStorage
                                            localStorage.removeItem(chaveStorage);
                                            console.log('✅ LocalStorage limpo');

                                            // Atualizar array global
                                            numerosSelecionados = numeros;
                                        }
                                    }
                                }
                            } catch (error) {
                                console.error('Erro ao migrar carrinho:', error);
                            }
                        }

                        // Esconder card "Área do Participante"
                        const cardAreaParticipante = document.getElementById('cardAreaParticipante');
                        if (cardAreaParticipante) {
                            cardAreaParticipante.style.display = 'none';
                            console.log('Card Área do Participante ocultado');
                        }

                        // Mostrar status do usuário logado
                        const statusUsuarioLogado = document.getElementById('statusUsuarioLogado');
                        if (statusUsuarioLogado) {
                            statusUsuarioLogado.style.display = 'block';
                            console.log('Status do usuário logado exibido');
                        }

                        // NÃO prosseguir automaticamente com compra após login
                        // O usuário deve escolher quando comprar os números
                        console.log('Login concluído. Usuário pode agora comprar números quando desejar.');
                    });

                } else {
                    // Restaurar botão em caso de erro
                    if (btnEntrar && textoOriginal) {
                        btnEntrar.innerHTML = textoOriginal;
                        btnEntrar.disabled = false;
                    }

                    Swal.fire({
                        icon: 'error',
                        title: 'Erro no login',
                        text: resultado.message || 'Credenciais inválidas. Tente novamente.',
                        confirmButtonColor: '#dc3545'
                    });
                }

            } catch (error) {
                console.error('Erro no login:', error);

                // Restaurar botão em caso de erro
                if (btnEntrar && textoOriginal) {
                    btnEntrar.innerHTML = textoOriginal;
                    btnEntrar.disabled = false;
                }

                Swal.fire({
                    icon: 'error',
                    title: 'Erro no login',
                    text: 'Ocorreu um erro ao realizar o login. Tente novamente.',
                    confirmButtonColor: '#dc3545'
                });
            }
        };

        // Função para atualizar interface do usuário logado
        window.atualizarInterfaceUsuarioLogado = async function() {
            console.log('=== ATUALIZAR INTERFACE USUÁRIO LOGADO ===');

            let loginInfo;
            try {
                // Verificar se usuário está logado via sessão
                loginInfo = await verificarLoginSessao();
                window.loginInfoSessao = loginInfo;
                console.log('Login info recebido:', loginInfo);
            } catch (error) {
                console.error('Erro ao verificar login:', error);
                return;
            }

            if (!loginInfo.logado) {
                console.log('Usuário não está logado - saindo da função');
                return;
            }

            console.log('Usuário está logado - atualizando interface...');

            const historicoCompras = document.getElementById('historicoCompras');
            const listaCompras = document.getElementById('listaCompras');
            const statusUsuarioLogado = document.getElementById('statusUsuarioLogado');
            const cardAreaParticipante = document.getElementById('cardAreaParticipante');
            const btnLogin = document.querySelector('.btn-login');

            console.log('Elementos encontrados:', {
                historicoCompras: !!historicoCompras,
                listaCompras: !!listaCompras,
                statusUsuarioLogado: !!statusUsuarioLogado,
                cardAreaParticipante: !!cardAreaParticipante,
                btnLogin: !!btnLogin
            });

            // Mostrar status do usuário logado
            if (statusUsuarioLogado) {
                statusUsuarioLogado.style.display = 'block';
                console.log('Status do usuário logado exibido');

                // Preencher dados do usuário da sessão
                const nomeElement = document.getElementById('nomeUsuarioLogado');
                const emailElement = document.getElementById('emailUsuarioLogado');
                const telefoneElement = document.getElementById('telefoneUsuarioLogado');

                if (nomeElement) nomeElement.textContent = loginInfo.participante.nome || 'Usuário';
                if (emailElement) emailElement.textContent = loginInfo.participante.email || '';
                if (telefoneElement) telefoneElement.textContent = loginInfo.participante.telefone || '';

                console.log('Dados do usuário preenchidos:', {
                    nome: loginInfo.participante.nome,
                    email: loginInfo.participante.email,
                    telefone: loginInfo.participante.telefone
                });

                // Carregar foto do servidor ou localStorage
                setTimeout(() => {
                    const fotoUsuario = document.getElementById('fotoUsuarioLogado');

                    // Usar foto_url diretamente do backend
                    const fotoUrl = loginInfo.participante.foto_url;

                    if (fotoUrl) {
                        console.log('Foto encontrada:', fotoUrl);

                        if (fotoUsuario) {
                            fotoUsuario.src = fotoUrl;
                            localStorage.setItem('fotoUsuario', fotoUrl);
                            console.log('Foto do usuário carregada:', fotoUrl);
                        }

                        // Aplicar foto nos números selecionados
                        setTimeout(() => {
                            aplicarFotoNosNumeros(fotoUrl);
                        }, 200);
                    } else {
                        console.log('Nenhuma foto encontrada, usando avatar padrão');
                        // Se não há foto no servidor, tentar carregar do localStorage
                        carregarFotoUsuario();

                        // Aplicar foto ou avatar nos números selecionados
                        setTimeout(() => {
                            const fotoSalva = localStorage.getItem('fotoUsuario');
                            if (fotoSalva && (fotoSalva.startsWith('http') || fotoSalva.startsWith('/'))) {
                                aplicarFotoNosNumeros(fotoSalva);
                            } else {
                                aplicarAvatarNosNumeros();
                            }
                        }, 200);
                    }
                }, 100);
            }

            // Esconder card "Área do Participante" quando usuário está logado
            if (cardAreaParticipante) {
                cardAreaParticipante.style.display = 'none';
                console.log('Card Área do Participante ocultado');
            }

            // Esconder botão de login quando usuário está logado (backup)
            if (btnLogin) {
                btnLogin.style.display = 'none';
                console.log('Botão de login ocultado');
            }

            if (loginInfo.compras && loginInfo.compras.length > 0) {
                // Mostrar card de histórico
                if (historicoCompras) {
                    historicoCompras.style.display = 'block';
                }

                // Gerar HTML do histórico
                let htmlCompras = '';
                loginInfo.compras.forEach(compra => {
                    const dataFormatada = new Date(compra.data).toLocaleDateString('pt-BR');

                    htmlCompras += `
                        <div class="compra-item mb-3 p-3 border rounded" style="background-color: #f8f9fa;">
                            <div class="d-flex justify-content-between align-items-start mb-2">
                                <h6 class="mb-0 text-primary">
                                    <i class="fas fa-receipt me-1"></i>${compra.id}
                                </h6>
                                <span class="badge bg-success">${compra.status}</span>
                            </div>
                            <div class="row">
                                <div class="col-6">
                                    <small class="text-muted">Data:</small><br>
                                    <strong>${dataFormatada}</strong>
                                </div>
                                <div class="col-6">
                                    <small class="text-muted">Valor:</small><br>
                                    <strong>R$ ${compra.valor.toFixed(2).replace('.', ',')}</strong>
                                </div>
                            </div>
                            <div class="mt-2">
                                <small class="text-muted">Números:</small><br>
                                <div class="d-flex flex-wrap gap-1">
                                    ${compra.numeros.map(numero =>
                                        `<span class="badge bg-primary">${numero}</span>`
                                    ).join('')}
                                </div>
                            </div>
                        </div>
                    `;
                });

                if (listaCompras) {
                    listaCompras.innerHTML = htmlCompras;
                    console.log('Histórico de compras atualizado:', loginInfo.compras);
                }
            } else {
                // Esconder card se não há compras
                if (historicoCompras) {
                    historicoCompras.style.display = 'none';
                }
            }

            // Aplicar foto/avatar nos números já selecionados após login
            setTimeout(() => {
                console.log('=== APLICANDO FOTO NOS NÚMEROS JÁ SELECIONADOS ===');

                // Encontrar todos os números selecionados
                const numerosSelecionados = document.querySelectorAll('.numero-selecionado');
                console.log('Números já selecionados encontrados:', numerosSelecionados.length);

                numerosSelecionados.forEach(elemento => {
                    const numero = elemento.dataset.numero;
                    console.log('Aplicando foto no número já selecionado:', numero);

                    // Aplicar foto/avatar no número
                    aplicarFotoNoNumero(elemento);
                });

                console.log('Fotos aplicadas em todos os números já selecionados');
            }, 300);
        }

        // Função para salvar endereço via AJAX (PHP Session)
        window.salvarEnderecoReal = async function() {
            console.log('=== SALVAR ENDEREÇO REAL ===');

            try {
                // Obter dados do formulário
                const dadosEndereco = {
                    cep: document.getElementById('enderecoCep').value,
                    logradouro: document.getElementById('enderecoLogradouro').value,
                    numero: document.getElementById('enderecoNumero').value,
                    complemento: document.getElementById('enderecoComplemento').value,
                    bairro: document.getElementById('enderecoBairro').value,
                    cidade: document.getElementById('enderecoCidade').value,
                    uf: document.getElementById('enderecoUf').value,
                    referencia: document.getElementById('enderecoReferencia').value
                };

                console.log('Dados do endereço:', dadosEndereco);

                // Obter CSRF token
                const csrfToken = document.querySelector('meta[name="csrf-token"]');
                if (!csrfToken) {
                    throw new Error('CSRF token não encontrado');
                }

                // Fazer chamada AJAX para salvar na sessão PHP
                const response = await fetch(`/rifas/{{ $rifa->slug }}/salvar-endereco`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRF-TOKEN': csrfToken.getAttribute('content'),
                        'Accept': 'application/json'
                    },
                    body: JSON.stringify(dadosEndereco)
                });

                const data = await response.json();

                if (data.success) {
                    console.log('Endereço salvo com sucesso na sessão PHP:', data.endereco);

                // Fechar modal
                    const modalEndereco = bootstrap.Modal.getInstance(document.getElementById('modalEndereco'));
                    if (modalEndereco) {
                        modalEndereco.hide();
                    }

                // Mostrar sucesso
                    Swal.fire({
                        icon: 'success',
                        title: 'Endereço salvo!',
                        text: 'Seu endereço de entrega foi cadastrado com sucesso.',
                        confirmButtonColor: '#28a745',
                        timer: 2000
                    });

            } else {
                    console.error('Erro ao salvar endereço:', data.message);
                    Swal.fire({
                        icon: 'error',
                        title: 'Erro ao salvar endereço',
                        text: data.message || 'Erro ao salvar endereço',
                        confirmButtonColor: '#dc3545'
                    });
                }

            } catch (error) {
                console.error('Erro ao salvar endereço:', error);
                Swal.fire({
                    icon: 'error',
                    title: 'Erro de conexão',
                    text: 'Não foi possível salvar o endereço. Tente novamente.',
                    confirmButtonColor: '#dc3545'
                });
            }
        };

        // Função para carregar endereço via AJAX (PHP Session)
        window.carregarEnderecoReal = async function() {
            console.log('=== CARREGAR ENDEREÇO REAL ===');

            try {
                // Fazer chamada AJAX para carregar da sessão PHP
                const response = await fetch(`/rifas/{{ $rifa->slug }}/carregar-endereco`, {
                    method: 'GET',
                    credentials: 'same-origin',
                    headers: {
                        'Accept': 'application/json'
                    }
                });

                const data = await response.json();

                if (data.success && data.tem_endereco) {
                    console.log('Endereço carregado da sessão PHP:', data.endereco);

                    // Preencher campos do formulário
                    document.getElementById('enderecoCep').value = data.endereco.cep || '';
                    document.getElementById('enderecoLogradouro').value = data.endereco.logradouro || '';
                    document.getElementById('enderecoNumero').value = data.endereco.numero || '';
                    document.getElementById('enderecoComplemento').value = data.endereco.complemento || '';
                    document.getElementById('enderecoBairro').value = data.endereco.bairro || '';
                    document.getElementById('enderecoCidade').value = data.endereco.cidade || '';
                    document.getElementById('enderecoUf').value = data.endereco.uf || '';
                    document.getElementById('enderecoReferencia').value = data.endereco.referencia || '';

                    console.log('Endereço restaurado nos campos do formulário');

                } else {
                    console.log('Nenhum endereço encontrado na sessão PHP');
                }

            } catch (error) {
                console.error('Erro ao carregar endereço:', error);
            }
        };

        // Função para abrir modal de endereço
        window.abrirModalEndereco = async function() {
            console.log('Abrindo modal de endereço');

            // Carregar endereço da sessão PHP
            await carregarEnderecoReal();

            const modalEndereco = new bootstrap.Modal(document.getElementById('modalEndereco'));
            modalEndereco.show();
        };

        // Função para abrir modal de meus números
        window.abrirModalMeusNumeros = async function() {
            console.log('=== ABRIR MODAL MEUS NÚMEROS ===');
            console.log('Cookies disponíveis:', document.cookie);
            console.log('LocalStorage:', localStorage);
            console.log('SessionStorage:', sessionStorage);

            const modalListaCompras = document.getElementById('modalListaCompras');

            try {
                console.log('Tentando chamar verificarLoginSessao...');

                // Carregar dados do usuário logado
                const loginInfo = await verificarLoginSessao();
                console.log('Login info recebido:', loginInfo);
            console.log('loginInfo.logado:', loginInfo.logado);
            console.log('loginInfo.compras:', loginInfo.compras);
            console.log('loginInfo.compras?.length:', loginInfo.compras?.length);
            console.log('loginInfo.numeros_recebidos:', loginInfo.numeros_recebidos);

            if (!loginInfo.logado || ((!loginInfo.compras || loginInfo.compras.length === 0) && (!loginInfo.numeros_recebidos || loginInfo.numeros_recebidos.length === 0))) {
                console.log('✅ Mostrando mensagem: nenhuma compra');
                modalListaCompras.innerHTML = `
                    <p class="text-muted text-center">
                        <i class="fas fa-shopping-cart fa-3x mb-3 d-block"></i>
                        Você ainda não realizou nenhuma compra.
                    </p>
                `;
            } else {
                console.log('✅ Mostrando cards de compras');
                let htmlCompras = '<div class="row">';
                
                // Atualizar carrinho visual quando modal abrir
                atualizarCarrinhoDoacao();
                
                // Seção de Números Recebidos como Presente
                if (loginInfo.numeros_recebidos && loginInfo.numeros_recebidos.length > 0) {
                    // Debug: log dos dados recebidos
                    console.log('Números recebidos como presente:', loginInfo.numeros_recebidos);
                    loginInfo.numeros_recebidos.forEach((nr, idx) => {
                        console.log(`Número ${idx}:`, {
                            numero: nr.numero,
                            presenteado_nome: nr.presenteado_nome,
                            doador_nome: nr.doador_nome,
                            doador_foto: nr.doador_foto
                        });
                    });
                    
                    htmlCompras += `
                        <div class="col-12 mb-4">
                            <div class="alert alert-info" role="alert">
                                <h6 class="alert-heading">
                                    <i class="fas fa-gift me-2"></i>Números Recebidos como Presente
                                </h6>
                                <p class="mb-0 small">Estes números foram presentes recebidos de outros participantes.</p>
                            </div>
                            <div class="d-flex flex-wrap gap-2" id="numerosPresenteadosContainer">
                                ${loginInfo.numeros_recebidos.map(presenteado => {
                                    // Garantir que estamos usando doador_nome e não presenteado_nome
                                    const doadorNome = presenteado.doador_nome || 'Desconhecido';
                                    const doadorFoto = presenteado.doador_foto || '';
                                    
                                    console.log('Processando presenteado:', {
                                        numero: presenteado.numero,
                                        presenteado_nome: presenteado.presenteado_nome,
                                        doador_nome: doadorNome,
                                        doador_foto: doadorFoto
                                    });
                                    
                                    return `
                                    <div class="numero-presenteado-item d-flex align-items-center gap-2" 
                                         style="background: linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%); padding: 8px 15px; border-radius: 10px; border: 2px solid #fff; box-shadow: 0 2px 8px rgba(0,0,0,0.1); cursor: pointer; transition: all 0.3s ease;"
                                         data-numero="${presenteado.numero}"
                                         data-doador-nome="${doadorNome.replace(/"/g, '&quot;')}"
                                         data-doador-foto="${doadorFoto.replace(/"/g, '&quot;')}">
                                        ${presenteado.presenteado_foto ? `
                                            <img src="${presenteado.presenteado_foto}" alt="Foto" style="width: 30px; height: 30px; border-radius: 50%; border: 2px solid white; object-fit: cover;">
                                        ` : `
                                            <div style="width: 30px; height: 30px; border-radius: 50%; background: white; display: flex; align-items: center; justify-content: center;">
                                                <i class="fas fa-user" style="color: #ee5a6f; font-size: 14px;"></i>
                                            </div>
                                        `}
                                        <span class="badge bg-light text-dark" style="font-size: 1rem; padding: 5px 10px;">
                                            ${presenteado.numero}
                                        </span>
                                        <small class="text-white" style="font-size: 0.85rem;">
                                            <i class="fas fa-gift"></i> Presente
                                        </small>
                                    </div>
                                    `;
                                }).join('')}
                            </div>
                        </div>
                    `;
                }
                
                // Seção de Compras (Números Comprados)
                if (loginInfo.compras && loginInfo.compras.length > 0) {
                    htmlCompras += `
                        <div class="col-12 mb-3">
                            <div class="d-flex justify-content-between align-items-center mb-3">
                                <h6 class="text-muted mb-0">
                                    <i class="fas fa-shopping-cart me-2"></i>Números Comprados
                                </h6>
                            </div>
                        </div>
                    `;
                    
                    loginInfo.compras.forEach((compra, index) => {
                        console.log(`Processando compra ${index}:`, compra);
                    const dataFormatada = new Date(compra.data).toLocaleDateString('pt-BR');
                        const numerosArray = Array.isArray(compra.numeros) ? compra.numeros : [compra.numeros];

                    htmlCompras += `
                        <div class="col-12 col-md-6 mb-3">
                            <div class="card" style="border: none; box-shadow: none;">
                                <div class="card-body" style="background: #f3fbff; border: 4px dotted #03A9F4; border-radius: 12px;">
                                    <div class="d-flex justify-content-between align-items-start mb-2">
                                        <h6 class="mb-0 text-primary">
                                            <i class="fas fa-receipt me-1"></i>Compra #${compra.id}
                                        </h6>
                                        <span class="badge bg-success">${compra.status}</span>
                                    </div>
                                    <div class="row">
                                        <div class="col-6">
                                            <small class="text-muted">Data:</small><br>
                                            <strong>${dataFormatada}</strong>
                                        </div>
                                        <div class="col-6">
                                            <small class="text-muted">Valor:</small><br>
                                                <strong>R$ ${parseFloat(compra.valor).toFixed(2).replace('.', ',')}</strong>
                                        </div>
                                    </div>
                                        <div class="mt-3">
                                            <small class="text-muted d-block mb-2">Números:</small>
                                            <div class="d-flex flex-wrap gap-2">
                                                ${numerosArray.map(numero => {
                                                    const numeroStr = String(numero);
                                                    const numeroNoCarrinho = window.carrinhoDoacao && window.carrinhoDoacao.some(item => item.numero === numeroStr && item.compraId === compra.id);
                                                    const numeroJaDoado = compra.numeros_doados && compra.numeros_doados.includes(numeroStr);
                                                    const isDisabled = numeroNoCarrinho || numeroJaDoado;
                                                    
                                                    return `
                                                    <div class="numero-item-compra ${numeroJaDoado ? 'numero-doado' : ''}" 
                                                         data-numero="${numeroStr}" 
                                                         data-compra-id="${compra.id}"
                                                         onclick="if (!this.classList.contains('disabled-numero') && !this.classList.contains('numero-doado')) adicionarAoCarrinhoDoacao('${numeroStr}', '${compra.id}')"
                                                         style="background: ${numeroJaDoado ? 'linear-gradient(135deg, #e8f5e9 0%, #c8e6c9 100%)' : 'white'}; padding: 6px 12px; border-radius: 8px; border: ${numeroJaDoado ? '2px solid #4caf50' : '1px solid #03A9F4'}; margin-bottom: 4px; cursor: ${isDisabled ? 'not-allowed' : 'pointer'}; transition: all 0.2s ease; display: flex; align-items: center; gap: 8px; ${isDisabled ? 'opacity: 0.7; pointer-events: none;' : ''}"
                                                         onmouseover="if (!this.classList.contains('disabled-numero') && !this.classList.contains('numero-doado')) { this.style.transform='scale(1.05)'; this.style.boxShadow='0 2px 8px rgba(3, 169, 244, 0.3)'; }"
                                                         onmouseout="if (!this.classList.contains('disabled-numero') && !this.classList.contains('numero-doado')) { this.style.transform='scale(1)'; this.style.boxShadow='none'; }">
                                                        <span class="badge ${numeroJaDoado ? 'bg-success' : 'bg-primary'}" style="font-size: 0.9rem; padding: 5px 8px;">${numeroStr}</span>
                                                        ${numeroJaDoado ? `
                                                            <span class="badge bg-success" style="font-size: 0.75rem; padding: 3px 8px;">
                                                                <i class="fas fa-gift me-1"></i>Doado
                                                            </span>
                                                        ` : `
                                                            <button type="button" class="btn btn-sm btn-danger" 
                                                                    style="width: 28px; height: 28px; min-width: 28px; padding: 0; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; pointer-events: auto;"
                                                                    onclick="event.stopPropagation(); adicionarAoCarrinhoDoacao('${numeroStr}', '${compra.id}')"
                                                                    title="Adicionar número ${numeroStr} ao carrinho de doação"
                                                                    ${numeroNoCarrinho ? 'disabled style="opacity: 0.5; pointer-events: none;"' : ''}>
                                                                <i class="fas fa-gift" style="font-size: 12px; color: white;"></i>
                                                            </button>
                                                        `}
                                                    </div>
                                                `;
                                                }).join('')}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    `;
                });
                }

                htmlCompras += '</div>';
                console.log('HTML gerado (primeiros 1000 caracteres):', htmlCompras.substring(0, 1000));
                modalListaCompras.innerHTML = htmlCompras;
                
                // Adicionar event listeners para números presenteados após inserir HTML
                setTimeout(() => {
                    const numerosPresenteados = document.querySelectorAll('.numero-presenteado-item');
                    numerosPresenteados.forEach(item => {
                        item.addEventListener('click', function() {
                            const numero = this.dataset.numero;
                            const doadorNome = this.dataset.doadorNome || 'Desconhecido';
                            const doadorFoto = this.dataset.doadorFoto || '';
                            mostrarInfoDoador(numero, doadorNome, doadorFoto);
                        });
                    });
                }, 100);
            }

            } catch (error) {
                console.error('❌ Erro ao abrir modal meus números:', error);
                console.error('❌ Stack trace:', error.stack);
                modalListaCompras.innerHTML = `
                    <p class="text-danger text-center">
                        <i class="fas fa-exclamation-triangle fa-3x mb-3 d-block"></i>
                        Erro ao carregar compras. Tente novamente.
                    </p>
                `;
            }

            const modal = new bootstrap.Modal(document.getElementById('modalMeusNumeros'));
            modal.show();
        };

        // Função para abrir modal de agradecimentos
        window.abrirModalAgradecimentos = function() {
            const modal = new bootstrap.Modal(document.getElementById('modalAgradecimentos'));
            modal.show();
        };

        // Função para abrir lightbox da galeria
        window.abrirLightbox = function(index, tipo = 'produto') {
            const modalId = tipo === 'problema' ? 'lightboxGaleriaProblema' : 'lightboxGaleria';
            const carouselId = tipo === 'problema' ? 'carouselGaleriaProblema' : 'carouselGaleria';
            const carouselInnerId = tipo === 'problema' ? 'carouselInnerProblema' : 'carouselInner';
            const counterId = tipo === 'problema' ? 'lightboxCounterProblema' : 'lightboxCounter';

            const lightboxModal = new bootstrap.Modal(document.getElementById(modalId));

            // Contar TOTAL de imagens do carousel (não apenas as visíveis nos thumbnails)
            const carouselInner = document.getElementById(carouselInnerId);
            const totalImagens = carouselInner ? carouselInner.querySelectorAll('.carousel-item').length : 0;

            console.log(`Lightbox ${tipo}: Total de imagens no carousel = ${totalImagens}`);

            // Atualizar contador
            const counter = document.getElementById(counterId);
            if (counter) {
                counter.textContent = `${index + 1} de ${totalImagens}`;
            }

            // Abrir modal
            lightboxModal.show();

            // Aguardar modal abrir completamente antes de inicializar carousel
            document.getElementById(modalId).addEventListener('shown.bs.modal', function() {
                // Configurar carousel para ir direto ao slide correto
                const carouselElement = document.getElementById(carouselId);
                const carousel = bootstrap.Carousel.getOrCreateInstance(carouselElement);
                carousel.to(index);

                // Atualizar contador quando o slide mudar
                carouselElement.addEventListener('slid.bs.carousel', function(event) {
                    const currentIndex = event.to;
                    if (counter) {
                        counter.textContent = `${currentIndex + 1} de ${totalImagens}`;
                    }
                }, { once: true });
            }, { once: true });
        };

        // Função para abrir modal de pagamento PIX
        window.abrirModalPagamentoPix = async function() {
            console.log('=== ABRIR MODAL PAGAMENTO PIX ===');

            // Proteção contra chamadas duplicadas
            if (window.processandoPagamentoPix) {
                console.log('Pagamento PIX já está sendo processado, ignorando chamada duplicada');
                return;
            }
            window.processandoPagamentoPix = true;

            try {
                // Verificar se há endereço cadastrado
                const enderecoResponse = await fetch(`/rifas/{{ $rifa->slug }}/carregar-endereco`, {
                    method: 'GET',
                    credentials: 'same-origin',
                    headers: {
                        'Accept': 'application/json'
                    }
                });

                const enderecoData = await enderecoResponse.json();

                if (!enderecoData.success || !enderecoData.tem_endereco) {
                    console.log('Endereço não cadastrado, abrindo modal de endereço primeiro');
                    Swal.fire({
                        icon: 'warning',
                        title: 'Endereço necessário',
                        text: 'Você precisa cadastrar um endereço de entrega antes de finalizar a compra.',
                        confirmButtonText: 'Cadastrar Endereço',
                        confirmButtonColor: '#17a2b8'
                    }).then((result) => {
                        if (result.isConfirmed) {
                            abrirModalEndereco();
                        }
                    });
                return;
            }

                console.log('Endereço encontrado, abrindo modal PIX');

                // Mostrar modal PIX
                const modalPix = new bootstrap.Modal(document.getElementById('modalPagamentoPix'));
                modalPix.show();

                // Configurar visualização inicial
                document.getElementById('pix-processando').style.display = 'block';
                document.getElementById('pix-qrcode').style.display = 'none';
                document.getElementById('pix-sucesso').style.display = 'none';
                document.getElementById('pix-erro').style.display = 'none';

                // Atualizar progresso
                document.getElementById('pix-progresso').style.width = '25%';
                document.getElementById('pix-status').textContent = 'Conectando ao PagBank...';

                // Processar pagamento PIX
                await processarPagamentoPixRifa();

            } catch (error) {
                console.error('Erro ao abrir modal PIX:', error);
                Swal.fire({
                    icon: 'error',
                    title: 'Erro',
                    text: 'Erro ao abrir modal de pagamento. Tente novamente.',
                    confirmButtonColor: '#dc3545'
                });
            } finally {
                // Limpar flag de processamento
                window.processandoPagamentoPix = false;
            }
        };

        // Função para processar pagamento PIX da rifa
        window.processarPagamentoPixRifa = async function() {
            console.log('=== PROCESSAR PAGAMENTO PIX RIFA ===');
            console.log('Números selecionados (original):', numerosSelecionados);

            // Garantir que numerosSelecionados é um array
            if (!Array.isArray(numerosSelecionados)) {
                console.error('ERROR: numerosSelecionados não é um array! Valor:', numerosSelecionados);
                document.getElementById('pix-processando').style.display = 'none';
                document.getElementById('pix-erro').style.display = 'block';
                document.getElementById('pix-erro-mensagem').textContent = 'Erro: Nenhum número selecionado.';
                return;
            }

            // Verificar se há números
            if (numerosSelecionados.length === 0) {
                console.error('ERROR: Nenhum número selecionado!');
                document.getElementById('pix-processando').style.display = 'none';
                document.getElementById('pix-erro').style.display = 'block';
                document.getElementById('pix-erro-mensagem').textContent = 'Selecione pelo menos um número para comprar.';
                return;
            }

            // Verificar se o usuário tem CPF definido
            const loginInfo = await verificarLoginSessao();
            if (loginInfo.logado && loginInfo.participante) {
                const cpf = loginInfo.participante.cpf;
                if (!cpf || cpf.trim() === '') {
                    // Abrir modal para solicitar CPF
                    abrirModalCPF();
                    return;
                }
            }

            try {
                // Atualizar progresso
                document.getElementById('pix-progresso').style.width = '50%';
                document.getElementById('pix-status').textContent = 'Gerando QR Code PIX...';

                // Preparar dados para envio
                const dadosPagamento = {
                    numeros_selecionados: numerosSelecionados
                    // Endereço será buscado do banco de dados no backend
                };

                console.log('=== DADOS DO PAGAMENTO ===');
                console.log('Numeros selecionados:', numerosSelecionados);
                console.log('Tipo:', typeof numerosSelecionados);
                console.log('É array:', Array.isArray(numerosSelecionados));
            console.log('Quantidade:', numerosSelecionados.length);
                console.log('Dados completos:', dadosPagamento);

                // Obter CSRF token
                const csrfToken = document.querySelector('meta[name="csrf-token"]');
                if (!csrfToken) {
                    throw new Error('CSRF token não encontrado');
                }

                // Fazer requisição para processar pagamento PIX
                const response = await fetch(`/rifas/{{ $rifa->slug }}/processar-pagamento-pix`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRF-TOKEN': csrfToken.getAttribute('content'),
                        'Accept': 'application/json'
                    },
                    body: JSON.stringify(dadosPagamento)
                });

                const data = await response.json();

                if (data.success) {
                    console.log('Pagamento PIX criado com sucesso:', data);

                    // Atualizar progresso
                    document.getElementById('pix-progresso').style.width = '100%';
                    document.getElementById('pix-status').textContent = 'QR Code gerado com sucesso!';

                    // Esconder processando e mostrar QR Code
                    setTimeout(() => {
                        document.getElementById('pix-processando').style.display = 'none';
                        document.getElementById('pix-qrcode').style.display = 'block';

                        // Configurar QR Code
                        if (data.qr_code_image) {
                            const qrContainer = document.getElementById('qrcode-container');
                            qrContainer.innerHTML = `<img src="${data.qr_code_image}" alt="QR Code PIX" class="img-fluid">`;
                        }

                        // Configurar código PIX
                        if (data.qr_code) {
                            document.getElementById('pix-code').value = data.qr_code;
                        }

                        // Configurar cronômetro
                        iniciarCronometroPix(data.expiration_date);

                        // Iniciar verificação de pagamento com delay para evitar status UNKNOWN
                        setTimeout(() => {
                            iniciarVerificacaoPagamento(data.order_id);
                        }, 5000); // 5 segundos de delay

                        // Mostrar botão de simulação em ambiente de desenvolvimento
                        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
                            document.getElementById('pix-simulacao').style.display = 'block';
                            configurarBotaoSimulacao(data.order_id);
                        }

                    }, 1000);

                } else {
                    console.error('Erro ao criar pagamento PIX:', data.message);

                    // Verificar se é erro de CPF requerido
                    if (data.error_code === 'CPF_REQUIRED' || data.requires_cpf) {
                        // Fechar modal de pagamento e abrir modal de CPF
                        const modalPix = bootstrap.Modal.getInstance(document.getElementById('modalPix'));
                        if (modalPix) {
                            modalPix.hide();
                        }
                        abrirModalCPF();
                        return;
                    }

                    // Mostrar erro
                    document.getElementById('pix-processando').style.display = 'none';
                    document.getElementById('pix-erro').style.display = 'block';
                    document.getElementById('pix-erro-mensagem').textContent = data.message || 'Erro ao processar pagamento';
                }

            } catch (error) {
                console.error('Erro ao processar pagamento PIX:', error);

                // Mostrar erro
                document.getElementById('pix-processando').style.display = 'none';
                document.getElementById('pix-erro').style.display = 'block';
                document.getElementById('pix-erro-mensagem').textContent = 'Erro de conexão. Tente novamente.';
            }
        };

        // Função para iniciar cronômetro PIX
        window.iniciarCronometroPix = function(expirationDate) {
            console.log('=== INICIAR CRONÔMETRO PIX ===');
            console.log('Data de expiração:', expirationDate);

            const expiration = new Date(expirationDate);
            const now = new Date();
            const timeLeft = expiration.getTime() - now.getTime();

            if (timeLeft <= 0) {
                console.log('Tempo expirado');
                return;
            }

            let remainingTime = timeLeft;

            // Atualizar cronômetro a cada 100ms
            window.cronometroPix = setInterval(() => {
                remainingTime -= 100;

                if (remainingTime <= 0) {
                    clearInterval(window.cronometroPix);
                    console.log('Cronômetro PIX expirado');

                    // Mostrar mensagem de expiração
                    document.getElementById('pix-status-pagamento').innerHTML =
                        '<i class="fas fa-exclamation-triangle me-2"></i>PIX expirado!';
                    document.getElementById('pix-status-pagamento').className = 'alert alert-danger';

                    return;
                }

                // Calcular tempo restante
                const minutos = Math.floor(remainingTime / 60000);
                const segundos = Math.floor((remainingTime % 60000) / 1000);
                const centesimos = Math.floor((remainingTime % 1000) / 10);

                // Atualizar display
                document.getElementById('minutos-pix').textContent = minutos.toString().padStart(2, '0');
                document.getElementById('segundos-pix').textContent = segundos.toString().padStart(2, '0');
                document.getElementById('milesimos-pix').textContent = centesimos.toString().padStart(2, '0');

            }, 100);
        };

        // Função para iniciar verificação de pagamento
        window.iniciarVerificacaoPagamento = function(orderId) {
            console.log('=== INICIAR VERIFICAÇÃO PAGAMENTO ===');
            console.log('Order ID:', orderId);

            // Verificar pagamento a cada 5 segundos
            window.verificacaoPix = setInterval(async () => {
                try {
                    const response = await fetch(`/rifas/{{ $rifa->slug }}/verificar-pagamento/${orderId}`, {
                        method: 'GET',
                        headers: {
                            'Accept': 'application/json'
                        }
                    });

                    const data = await response.json();

                    if (data.success && data.status === 'PAID') {
                        console.log('Pagamento confirmado!');

                        // Parar verificações
                        clearInterval(window.verificacaoPix);
                        clearInterval(window.cronometroPix);

                        // Mostrar sucesso
                        document.getElementById('pix-qrcode').style.display = 'none';
                        document.getElementById('pix-sucesso').style.display = 'block';

                        // Fechar modal após 3 segundos
                        setTimeout(() => {
                            const modalPix = bootstrap.Modal.getInstance(document.getElementById('modalPagamentoPix'));
                            if (modalPix) {
                                modalPix.hide();
                            }

                            // Recarregar página para atualizar interface
                            location.reload();
                        }, 3000);
                    }

                } catch (error) {
                    console.error('Erro ao verificar pagamento:', error);
                }
            }, 5000);
        };

        // Função para copiar código PIX
        window.copiarCodigoPix = function() {
            const pixCode = document.getElementById('pix-code');
            pixCode.select();
            pixCode.setSelectionRange(0, 99999); // Para mobile

            try {
                document.execCommand('copy');
                Swal.fire({
                    icon: 'success',
                    title: 'Código copiado!',
                    text: 'Código PIX copiado para a área de transferência.',
                    timer: 2000,
                    showConfirmButton: false
                });
            } catch (err) {
                console.error('Erro ao copiar:', err);
            }
        };

        // Função para configurar botão de simulação
        window.configurarBotaoSimulacao = function(orderId) {
            console.log('=== CONFIGURAR BOTÃO SIMULAÇÃO ===');
            console.log('Order ID:', orderId);

            const btnSimular = document.getElementById('btn-simular-pix');
            if (btnSimular) {
                btnSimular.onclick = function() {
                    simularPagamentoPix(orderId);
                };
            }
        };

        // Função para simular pagamento PIX
        window.simularPagamentoPix = async function(orderId) {
            console.log('=== SIMULAR PAGAMENTO PIX ===');
            console.log('Order ID:', orderId);

            try {
                // Confirmar simulação
                const result = await Swal.fire({
                    title: 'Simular Pagamento PIX?',
                    text: 'Esta ação irá simular o pagamento e confirmar a compra dos números.',
                    icon: 'question',
                    showCancelButton: true,
                    confirmButtonColor: '#28a745',
                    cancelButtonColor: '#6c757d',
                    confirmButtonText: 'Sim, simular!',
                    cancelButtonText: 'Cancelar',
                    customClass: {
                        popup: 'swal2-popup-high-zindex'
                    }
                });

                if (!result.isConfirmed) {
                    return;
                }

                // Mostrar loading
                Swal.fire({
                    title: 'Simulando pagamento...',
                    text: 'Aguarde um momento.',
                    allowOutsideClick: false,
                    customClass: {
                        popup: 'swal2-popup-high-zindex'
                    },
                    didOpen: () => {
                        Swal.showLoading();
                    }
                });

                // Chamar rota de simulação
                const response = await fetch(`/dev/simular-pagamento-pix-rifa/${orderId}`, {
                    method: 'GET',
                    headers: {
                        'Accept': 'application/json'
                    }
                });

                const data = await response.json();

                if (data.success) {
                    console.log('Pagamento simulado com sucesso:', data);

                    // Parar verificações
                    if (window.verificacaoPix) {
                        clearInterval(window.verificacaoPix);
                    }
                    if (window.cronometroPix) {
                        clearInterval(window.cronometroPix);
                    }

                    // Mostrar sucesso
                    document.getElementById('pix-qrcode').style.display = 'none';
                    document.getElementById('pix-simulacao').style.display = 'none';
                    document.getElementById('pix-sucesso').style.display = 'block';

                    // Mostrar mensagem de sucesso
                    Swal.fire({
                        icon: 'success',
                        title: 'Pagamento Simulado!',
                        text: 'Pagamento PIX simulado com sucesso. Seus números foram adquiridos!',
                        confirmButtonColor: '#28a745',
                        customClass: {
                            popup: 'swal2-popup-high-zindex'
                        }
                    });

                    // Fechar modal após 3 segundos
                    setTimeout(() => {
                        const modalPix = bootstrap.Modal.getInstance(document.getElementById('modalPagamentoPix'));
                        if (modalPix) {
                            modalPix.hide();
                        }

                        // Recarregar página para atualizar interface
                        location.reload();
                    }, 3000);

                } else {
                    console.error('Erro ao simular pagamento:', data.message);
                    Swal.fire({
                        icon: 'error',
                        title: 'Erro na simulação',
                        text: data.message || 'Erro ao simular pagamento PIX.',
                        confirmButtonColor: '#dc3545',
                        customClass: {
                            popup: 'swal2-popup-high-zindex'
                        }
                    });
                }

            } catch (error) {
                console.error('Erro ao simular pagamento PIX:', error);
                Swal.fire({
                    icon: 'error',
                    title: 'Erro',
                    text: 'Erro ao simular pagamento PIX. Tente novamente.',
                    confirmButtonColor: '#dc3545',
                    customClass: {
                        popup: 'swal2-popup-high-zindex'
                    }
                });
            }
        };

        // Função para abrir modal de CPF
        window.abrirModalCPF = function() {
            console.log('Abrindo modal de CPF');
            
            // Fechar modal de pagamento PIX se estiver aberto
            const modalPix = bootstrap.Modal.getInstance(document.getElementById('modalPagamentoPix'));
            if (modalPix) {
                modalPix.hide();
            }
            
            // Aguardar um pouco para garantir que o modal PIX foi fechado
            setTimeout(() => {
                const modalCPF = new bootstrap.Modal(document.getElementById('modalCPF'), {
                    backdrop: 'static',
                    keyboard: false
                });
                
                // Garantir z-index alto
                const modalCPFElement = document.getElementById('modalCPF');
                if (modalCPFElement) {
                    modalCPFElement.style.zIndex = '10060';
                }
                
                modalCPF.show();
                
                // Limpar campo e erros
                const cpfInput = document.getElementById('cpfModal');
                if (cpfInput) {
                    cpfInput.value = '';
                    cpfInput.classList.remove('is-invalid');
                    cpfInput.focus();
                }
            }, 300);
        };

        // Função para validar CPF
        window.validarCPF = function(cpf) {
            cpf = cpf.replace(/\D/g, '');
            
            if (cpf.length !== 11) {
                return false;
            }
            
            // Verificar se todos os dígitos são iguais
            if (/^(\d)\1{10}$/.test(cpf)) {
                return false;
            }
            
            // Validar dígitos verificadores
            let soma = 0;
            for (let i = 0; i < 9; i++) {
                soma += parseInt(cpf.charAt(i)) * (10 - i);
            }
            let resto = 11 - (soma % 11);
            if (resto === 10 || resto === 11) resto = 0;
            if (resto !== parseInt(cpf.charAt(9))) {
                return false;
            }
            
            soma = 0;
            for (let i = 0; i < 10; i++) {
                soma += parseInt(cpf.charAt(i)) * (11 - i);
            }
            resto = 11 - (soma % 11);
            if (resto === 10 || resto === 11) resto = 0;
            if (resto !== parseInt(cpf.charAt(10))) {
                return false;
            }
            
            return true;
        };

        // Função para aplicar máscara de CPF
        window.aplicarMascaraCPF = function(input) {
            let value = input.value.replace(/\D/g, '');
            if (value.length <= 11) {
                value = value.replace(/(\d{3})(\d)/, '$1.$2');
                value = value.replace(/(\d{3})(\d)/, '$1.$2');
                value = value.replace(/(\d{3})(\d{1,2})$/, '$1-$2');
                input.value = value;
            }
        };

        // Função para salvar CPF
        window.salvarCPF = async function() {
            const cpfInput = document.getElementById('cpfModal');
            const cpfValue = cpfInput.value.replace(/\D/g, '');
            
            // Limpar erros anteriores
            cpfInput.classList.remove('is-invalid');
            const errorDiv = document.getElementById('cpfModalError');
            
            // Validar CPF
            if (!cpfValue || cpfValue.length !== 11) {
                cpfInput.classList.add('is-invalid');
                errorDiv.textContent = 'Por favor, informe um CPF válido com 11 dígitos.';
                cpfInput.focus();
                return;
            }
            
            if (!validarCPF(cpfValue)) {
                cpfInput.classList.add('is-invalid');
                errorDiv.textContent = 'CPF inválido. Por favor, verifique os dígitos informados.';
                cpfInput.focus();
                return;
            }
            
            // Desabilitar botão durante processamento
            const btnSalvar = document.getElementById('btnSalvarCPF');
            btnSalvar.disabled = true;
            btnSalvar.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Salvando...';
            
            try {
                const csrfToken = document.querySelector('meta[name="csrf-token"]');
                const response = await fetch(`/rifas/{{ $rifa->slug }}/atualizar-cpf`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRF-TOKEN': csrfToken.getAttribute('content'),
                        'Accept': 'application/json'
                    },
                    body: JSON.stringify({
                        cpf: cpfValue
                    })
                });
                
                const data = await response.json();
                
                if (data.success) {
                    // Fechar modal
                    const modalCPF = bootstrap.Modal.getInstance(document.getElementById('modalCPF'));
                    if (modalCPF) {
                        modalCPF.hide();
                    }
                    
                    // Atualizar dados do participante na sessão
                    if (window.loginInfoSessao && window.loginInfoSessao.participante) {
                        window.loginInfoSessao.participante.cpf = cpfValue;
                    }
                    
                    // Mostrar mensagem de sucesso e reabrir modal de pagamento
                    Swal.fire({
                        icon: 'success',
                        title: 'CPF salvo!',
                        text: 'Seu CPF foi atualizado com sucesso. Você pode prosseguir com o pagamento.',
                        confirmButtonColor: '#28a745'
                    }).then(() => {
                        // Reabrir modal de pagamento PIX e processar
                        if (window.abrirModalPagamentoPix) {
                            window.abrirModalPagamentoPix();
                            // Aguardar um pouco para o modal abrir completamente
                            setTimeout(() => {
                                if (window.processarPagamentoPixRifa) {
                                    window.processarPagamentoPixRifa();
                                }
                            }, 500);
                        } else if (window.processarPagamentoPixRifa) {
                            window.processarPagamentoPixRifa();
                        }
                    });
                } else {
                    throw new Error(data.message || 'Erro ao salvar CPF');
                }
            } catch (error) {
                console.error('Erro ao salvar CPF:', error);
                Swal.fire({
                    icon: 'error',
                    title: 'Erro',
                    text: error.message || 'Erro ao salvar CPF. Tente novamente.',
                    confirmButtonColor: '#dc3545'
                });
            } finally {
                // Reabilitar botão
                btnSalvar.disabled = false;
                btnSalvar.innerHTML = '<i class="fas fa-save me-2"></i>Salvar CPF';
            }
        };

        // Função para abrir modal de cadastro
        window.abrirModalCadastro = function() {
            console.log('Abrindo modal de cadastro');

            // Fechar modal de login primeiro
            const modalLogin = bootstrap.Modal.getInstance(document.getElementById('modalLogin'));
            if (modalLogin) {
                modalLogin.hide();
            }

            // Aguardar um pouco e abrir modal de cadastro
            setTimeout(() => {
                // Aguardar um pouco mais para garantir que o modal anterior foi completamente fechado
                setTimeout(() => {
                    // Abrir modal de cadastro com backdrop
                    const modalCadastro = new bootstrap.Modal(document.getElementById('modalCadastro'), {
                        backdrop: true,
                        keyboard: true,
                        focus: true
                    });
                    modalCadastro.show();

                    console.log('Modal de cadastro aberto com backdrop');
                }, 100);
            }, 300);
        };

        // Função para mostrar informações do doador
        window.mostrarInfoDoador = function(numero, doadorNome, doadorFoto) {
            // Garantir que o número tenha 2 dígitos
            const numeroFormatado = String(numero).padStart(2, '0');
            
            // Debug
            console.log('mostrarInfoDoador chamado:', {
                numero: numero,
                doadorNome: doadorNome,
                doadorFoto: doadorFoto
            });
            
            let htmlContent = `
                <div style="text-align: center; padding: 20px;">
                    <h5 style="margin-bottom: 20px; color: #333;">
                        <i class="fas fa-gift" style="color: #ff6b6b; margin-right: 8px;"></i>
                        Número ${numeroFormatado}
                    </h5>
                    <p style="color: #666; margin-bottom: 20px;">Este número foi um presente de:</p>
            `;
            
            if (doadorFoto && doadorFoto !== '') {
                htmlContent += `
                    <div style="margin-bottom: 15px;">
                        <img src="${doadorFoto}" 
                             alt="Foto do doador" 
                             style="width: 100px; height: 100px; border-radius: 50%; border: 3px solid #ff6b6b; object-fit: cover; box-shadow: 0 4px 8px rgba(0,0,0,0.2);">
                    </div>
                `;
            } else {
                htmlContent += `
                    <div style="margin-bottom: 15px;">
                        <div style="width: 100px; height: 100px; border-radius: 50%; background: linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%); border: 3px solid #ff6b6b; display: flex; align-items: center; justify-content: center; margin: 0 auto; box-shadow: 0 4px 8px rgba(0,0,0,0.2);">
                            <i class="fas fa-user" style="font-size: 40px; color: white;"></i>
                        </div>
                    </div>
                `;
            }
            
            htmlContent += `
                    <h4 style="color: #333; margin-bottom: 10px; font-weight: 600;">${doadorNome || 'Desconhecido'}</h4>
                    <p style="color: #999; font-size: 0.9rem; margin: 0;">
                        <i class="fas fa-heart" style="color: #ff6b6b; margin-right: 5px;"></i>
                        Obrigado pelo presente!
                    </p>
                </div>
            `;
            
            Swal.fire({
                title: 'Informações do Presente',
                html: htmlContent,
                icon: 'info',
                confirmButtonText: 'Fechar',
                confirmButtonColor: '#ff6b6b',
                customClass: {
                    popup: 'swal2-popup-high-zindex'
                },
                width: '400px'
            });
        };

        // Função para abrir modal de recuperar senha
        window.abrirModalRecuperarSenha = function() {
            console.log('Abrindo modal de recuperar senha');

            // Fechar modal de login primeiro
            const modalLogin = bootstrap.Modal.getInstance(document.getElementById('modalLogin'));
            if (modalLogin) {
                modalLogin.hide();
            }

            // Aguardar um pouco e abrir modal de recuperar senha
            setTimeout(() => {
                // Aguardar um pouco mais para garantir que o modal anterior foi completamente fechado
                setTimeout(() => {
                    // Abrir modal de recuperar senha com backdrop
                    const modalRecuperarSenha = new bootstrap.Modal(document.getElementById('modalRecuperarSenha'), {
                        backdrop: true,
                        keyboard: true,
                        focus: true
                    });
                    modalRecuperarSenha.show();

                    console.log('Modal de recuperar senha aberto com backdrop');
                }, 100);
            }, 300);
        };

        // Função para abrir modal de login a partir do modal de cadastro
        window.abrirModalLoginDoCadastro = function() {
            console.log('Abrindo modal de login a partir do cadastro');

            // Fechar modal de cadastro primeiro
            const modalCadastro = bootstrap.Modal.getInstance(document.getElementById('modalCadastro'));
            if (modalCadastro) {
                modalCadastro.hide();
            }

            // Aguardar um pouco e abrir modal de login
            setTimeout(() => {
                // Aguardar um pouco mais para garantir que o modal anterior foi completamente fechado
                setTimeout(() => {
                    // Abrir modal de login com backdrop
                    const modalLogin = new bootstrap.Modal(document.getElementById('modalLogin'), {
                        backdrop: true,
                        keyboard: true,
                        focus: true
                    });
                    modalLogin.show();

                    console.log('Modal de login aberto com backdrop');
                }, 100);
            }, 300);
        };

        // Variável para armazenar a foto do cadastro
        let fotoCadastroBlob = null;

        // Função para alterar foto do cadastro
        window.alterarFotoCadastro = function() {
            document.getElementById('cadastroFoto').click();
        };

        // Função para processar foto do cadastro
        window.processarFotoCadastro = function(input) {
            const file = input.files[0];
            if (!file) return;

            // Validar tipo de arquivo
            if (!file.type.startsWith('image/')) {
                Swal.fire({
                    icon: 'error',
                    title: 'Arquivo inválido',
                    text: 'Por favor, selecione apenas arquivos de imagem.',
                    confirmButtonColor: '#dc3545'
                });
                return;
            }

            // Validar tamanho (20MB)
            if (file.size > 20 * 1024 * 1024) {
                Swal.fire({
                    icon: 'error',
                    title: 'Arquivo muito grande',
                    text: 'O arquivo deve ter no máximo 20MB.',
                    confirmButtonColor: '#dc3545'
                });
                return;
            }

            // Criar URL para preview
            const reader = new FileReader();
            reader.onload = function(e) {
                // Mostrar preview
                const preview = document.getElementById('previewCadastroFoto');
                const placeholder = document.getElementById('placeholderCadastroFoto');

                preview.src = e.target.result;
                preview.style.display = 'block';
                placeholder.style.display = 'none';

                // Mostrar modal de crop
                mostrarModalCropCadastro(e.target.result);
            };
            reader.readAsDataURL(file);
        };

        // Função para mostrar modal de crop do cadastro
        window.mostrarModalCropCadastro = function(imageSrc) {
            // Criar modal dinamicamente
            const modalHtml = `
                <div class="modal fade" id="modalCropCadastro" tabindex="-1" aria-hidden="true">
                    <div class="modal-dialog modal-lg modal-dialog-centered">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title">Ajustar Foto</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>
                            <div class="modal-body">
                                <div class="row">
                                    <div class="col-md-8">
                                        <img id="imagemCropCadastro" src="${imageSrc}" style="max-width: 100%; max-height: 400px;">
                                    </div>
                                    <div class="col-md-4">
                                        <div class="text-center">
                                            <h6>Preview</h6>
                                            <div id="previewCropCadastro" style="width: 150px; height: 150px; border-radius: 50%; overflow: hidden; margin: 0 auto; border: 3px solid #007bff;"></div>
                                        </div>
                                    </div>
                                </div>
                                <div id="progressContainerCadastro" style="display: none; margin-top: 20px;">
                                    <div class="progress">
                                        <div id="progressBarCadastro" class="progress-bar" role="progressbar" style="width: 0%"></div>
                                    </div>
                                    <div id="progressTextCadastro" class="text-center mt-2"></div>
                                    <div id="progressStatusCadastro" class="text-center"></div>
                                </div>
                            </div>
                            <div class="modal-footer">
                                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
                                <button type="button" class="btn btn-primary" onclick="aplicarCropCadastro()">Aplicar</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            // Remover modal anterior se existir
            const existingModal = document.getElementById('modalCropCadastro');
            if (existingModal) {
                existingModal.remove();
            }

            // Adicionar modal ao DOM
            document.body.insertAdjacentHTML('beforeend', modalHtml);

            // Mostrar modal
            const modal = new bootstrap.Modal(document.getElementById('modalCropCadastro'));
            modal.show();

            // Inicializar cropper após modal ser exibido
            setTimeout(() => {
                inicializarCropperCadastro();
            }, 300);
        };

        // Função para inicializar cropper do cadastro
        window.inicializarCropperCadastro = function() {
            const image = document.getElementById('imagemCropCadastro');
            const preview = document.getElementById('previewCropCadastro');

            if (window.cropperCadastro) {
                window.cropperCadastro.destroy();
            }

            window.cropperCadastro = new Cropper(image, {
                aspectRatio: 1,
                viewMode: 1,
                dragMode: 'move',
                autoCropArea: 0.8,
                restore: false,
                guides: false,
                center: false,
                highlight: false,
                cropBoxMovable: true,
                cropBoxResizable: true,
                toggleDragModeOnDblclick: false,
                preview: preview
            });
        };

        // Função para aplicar crop do cadastro
        window.aplicarCropCadastro = function() {
            if (!window.cropperCadastro) return;

            // Mostrar progresso
            document.getElementById('progressContainerCadastro').style.display = 'block';
            document.getElementById('progressStatusCadastro').textContent = 'Processando imagem...';

            // Obter canvas do crop
            const canvas = window.cropperCadastro.getCroppedCanvas({
                width: 200,
                height: 200,
                imageSmoothingEnabled: true,
                imageSmoothingQuality: 'high'
            });

            // Converter para blob
            canvas.toBlob(function(blob) {
                fotoCadastroBlob = blob;

                // Atualizar preview
                const preview = document.getElementById('previewCadastroFoto');
                const placeholder = document.getElementById('placeholderCadastroFoto');

                preview.src = URL.createObjectURL(blob);
                preview.style.display = 'block';
                placeholder.style.display = 'none';

            // Fechar modal
                const modal = bootstrap.Modal.getInstance(document.getElementById('modalCropCadastro'));
            modal.hide();

                // Limpar progresso
                document.getElementById('progressContainerCadastro').style.display = 'none';

                console.log('Foto do cadastro processada:', blob);

            }, 'image/png', 0.9);
        };

        // Função para gerar CPF válido com dígitos verificadores
        function gerarCPFValido() {
            // Gerar 9 primeiros dígitos aleatórios
            let cpf = '';
            for (let i = 0; i < 9; i++) {
                cpf += Math.floor(Math.random() * 10);
            }
            
            // Calcular primeiro dígito verificador
            let soma = 0;
            for (let i = 0; i < 9; i++) {
                soma += parseInt(cpf[i]) * (10 - i);
            }
            let resto = soma % 11;
            let digito1 = resto < 2 ? 0 : 11 - resto;
            cpf += digito1;
            
            // Calcular segundo dígito verificador
            soma = 0;
            for (let i = 0; i < 10; i++) {
                soma += parseInt(cpf[i]) * (11 - i);
            }
            resto = soma % 11;
            let digito2 = resto < 2 ? 0 : 11 - resto;
            cpf += digito2;
            
            // Formatar CPF: 000.000.000-00
            return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
        }
        
        // Função para validar senha no frontend e retornar a primeira mensagem de erro
        function validarSenha(senha) {
            // Verificar requisitos em ordem de prioridade
            if (senha.length < 6) {
                return {
                    valida: false,
                    mensagem: 'A senha deve ter no mínimo 6 caracteres.'
                };
            }
            
            if (senha.length > 15) {
                return {
                    valida: false,
                    mensagem: 'A senha deve ter no máximo 15 caracteres.'
                };
            }
            
            if (!/[A-Z]/.test(senha)) {
                return {
                    valida: false,
                    mensagem: 'A senha deve conter pelo menos 1 letra maiúscula.'
                };
            }
            
            if (!/[a-z]/.test(senha)) {
                return {
                    valida: false,
                    mensagem: 'A senha deve conter pelo menos 1 letra minúscula.'
                };
            }
            
            if (!/[!@#$%^&*()_+\-=\[\]{};\':"\\|,.<>\/?]/.test(senha)) {
                return {
                    valida: false,
                    mensagem: 'A senha deve conter pelo menos 1 caractere especial.'
                };
            }
            
            return {
                valida: true,
                mensagem: ''
            };
        }
        
        // Função para gerar dados fake e preencher formulário
        window.gerarDadosFake = function() {
            // Nomes fake
            const nomes = [
                'João Silva Santos',
                'Maria Oliveira Costa',
                'Pedro Souza Lima',
                'Ana Paula Ferreira',
                'Carlos Eduardo Alves',
                'Juliana Rodrigues',
                'Fernando Martins',
                'Patricia Gomes',
                'Ricardo Barbosa',
                'Camila Ribeiro'
            ];
            
            // Gerar dados aleatórios
            const nome = nomes[Math.floor(Math.random() * nomes.length)];
            const numeroAleatorio = Math.floor(Math.random() * 10000);
            const email = `teste${numeroAleatorio}@exemplo.com`;
            const telefoneDDD = String(Math.floor(Math.random() * 90) + 10).padStart(2, '0');
            const telefoneNumero = String(Math.floor(Math.random() * 90000000) + 10000000);
            const telefoneFormatado = `(${telefoneDDD}) ${telefoneNumero.substring(0, 5)}-${telefoneNumero.substring(5)}`;
            const cpf = gerarCPFValido();
            // Gerar senha válida: Teste123! (atende todos os requisitos)
            const senha = 'Teste123!';
            
            // Preencher campos
            document.getElementById('cadastroNome').value = nome;
            document.getElementById('cadastroEmail').value = email;
            document.getElementById('cadastroCpf').value = cpf;
            document.getElementById('cadastroSenha').value = senha;
            document.getElementById('cadastroSenhaConfirm').value = senha;
            
            // Preencher telefone (remover máscara para o campo)
            const telefoneSemMascara = telefoneFormatado.replace(/\D/g, '');
            const telefoneInput = document.getElementById('cadastroTelefone');
            if (telefoneInput) {
                telefoneInput.value = telefoneSemMascara.substring(2); // Remove DDI 55
            }
            
            // Marcar checkbox de aceite
            const aceiteCheckbox = document.getElementById('aceiteRegulamento');
            if (aceiteCheckbox) {
                aceiteCheckbox.checked = true;
            }
            
            // Limpar erros anteriores
            document.querySelectorAll('.is-invalid').forEach(el => {
                el.classList.remove('is-invalid');
            });
            document.querySelectorAll('.invalid-feedback').forEach(el => {
                el.style.display = 'none';
            });
            
            // Adicionar classe válida aos campos preenchidos
            document.getElementById('cadastroNome').classList.add('is-valid');
            document.getElementById('cadastroEmail').classList.add('is-valid');
            document.getElementById('cadastroCpf').classList.add('is-valid');
            
            // Validar senha
            const validacaoSenha = validarSenha(senha);
            if (validacaoSenha.valida) {
                document.getElementById('cadastroSenha').classList.add('is-valid');
                document.getElementById('cadastroSenha').classList.remove('is-invalid');
                const errorDiv = document.getElementById('senha-error');
                if (errorDiv) {
                    errorDiv.style.display = 'none';
                    errorDiv.textContent = '';
                }
            } else {
                document.getElementById('cadastroSenha').classList.remove('is-valid');
                document.getElementById('cadastroSenha').classList.add('is-invalid');
                const errorDiv = document.getElementById('senha-error');
                if (errorDiv) {
                    errorDiv.textContent = validacaoSenha.mensagem;
                    errorDiv.style.display = 'block';
                }
            }
            document.getElementById('cadastroSenhaConfirm').classList.add('is-valid');
            
            // Se o campo de telefone tiver o initPhone, pode precisar atualizar
            if (window.initPhone && typeof window.initPhone === 'function') {
                setTimeout(() => {
                    if (telefoneInput) {
                        // Disparar evento de input para aplicar máscara
                        telefoneInput.dispatchEvent(new Event('input', { bubbles: true }));
                    }
                }, 100);
            }
            
            console.log('Dados fake gerados:', { nome, email, telefone: telefoneFormatado, cpf });
            
            // Mostrar mensagem de sucesso
            Swal.fire({
                icon: 'success',
                title: 'Dados gerados!',
                text: 'Os campos foram preenchidos com dados de teste.',
                timer: 2000,
                showConfirmButton: false
            });
        };

        // Função para processar cadastro real
        window.processarCadastroReal = async function() {
            try {
                console.log('Processando cadastro real...');

                // Mostrar loading
                Swal.fire({
                    title: 'Cadastrando...',
                    text: 'Processando seu cadastro',
                    allowOutsideClick: false,
                    showConfirmButton: false,
                    willOpen: () => {
                        Swal.showLoading();
                    }
                });

                // Validar telefone antes de processar
                const telefoneInputCadastro = document.getElementById('cadastroTelefone');
                const telefoneCadastro = telefoneInputCadastro ? telefoneInputCadastro.value : '';
                const validacaoTelefoneCadastro = window.validarTelefoneInternacional(telefoneCadastro, true, telefoneInputCadastro);
                
                if (!validacaoTelefoneCadastro.valido) {
                    Swal.fire({
                        icon: 'error',
                        title: 'Telefone inválido',
                        text: validacaoTelefoneCadastro.mensagem,
                        confirmButtonColor: '#dc3545'
                    });
                    
                    // Marcar campo como inválido
                    if (telefoneInputCadastro) {
                        telefoneInputCadastro.classList.add('is-invalid');
                        telefoneInputCadastro.classList.remove('is-valid');
                        const errorDiv = document.getElementById('telefone-error');
                        if (errorDiv) {
                            errorDiv.textContent = validacaoTelefoneCadastro.mensagem;
                            errorDiv.style.display = 'block';
                        }
                        telefoneInputCadastro.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        telefoneInputCadastro.focus();
                    }
                    return;
                }

                // Obter dados do formulário
                const dadosCadastro = {
                    nome: document.getElementById('cadastroNome').value.trim(),
                    email: document.getElementById('cadastroEmail').value.trim(),
                    telefone: telefoneCadastro.replace(/\D/g, ''), // Remove máscara
                    cpf: document.getElementById('cadastroCpf').value.replace(/\D/g, ''), // Remove máscara
                    senha: document.getElementById('cadastroSenha').value,
                    senha_confirm: document.getElementById('cadastroSenhaConfirm').value
                };

                console.log('Dados do cadastro:', {
                    nome: dadosCadastro.nome,
                    email: dadosCadastro.email,
                    telefone: dadosCadastro.telefone,
                    cpf: dadosCadastro.cpf,
                    senha: '***'
                });

                // Obter CSRF token
                const csrfToken = document.querySelector('meta[name="csrf-token"]');
                if (!csrfToken) {
                    throw new Error('CSRF token não encontrado');
                }

                // Preparar FormData para incluir foto
                const formData = new FormData();
                formData.append('nome', dadosCadastro.nome);
                formData.append('email', dadosCadastro.email);
                formData.append('telefone', dadosCadastro.telefone);
                
                // Adicionar DDI do telefone
                const countryCodeCadastro = document.getElementById('countryCode-cadastroTelefone');
                if (countryCodeCadastro) {
                    const ddi = countryCodeCadastro.textContent.trim();
                    if (ddi) {
                        formData.append('telefone_ddi', ddi);
                    }
                }
                
                formData.append('cpf', dadosCadastro.cpf);
                formData.append('senha', dadosCadastro.senha);
                formData.append('senha_confirm', dadosCadastro.senha_confirm);

                // Adicionar checkbox de aceite dos termos
                const aceiteRegulamento = document.getElementById('aceiteRegulamento');
                console.log('Checkbox aceiteRegulamento encontrado:', aceiteRegulamento);
                console.log('Checkbox marcado?', aceiteRegulamento ? aceiteRegulamento.checked : 'elemento não encontrado');
                if (aceiteRegulamento && aceiteRegulamento.checked) {
                    formData.append('aceiteRegulamento', '1');
                    console.log('aceiteRegulamento adicionado ao FormData');
                } else {
                    console.log('aceiteRegulamento NÃO adicionado ao FormData - checkbox não marcado ou não encontrado');
                }

                // Adicionar foto se existir
                if (fotoCadastroBlob) {
                    formData.append('foto', fotoCadastroBlob, 'foto.png');
                }

                // Fazer chamada para o backend
                const response = await fetch(`/rifas/{{ $rifa->slug }}/cadastrar`, {
                    method: 'POST',
                    headers: {
                        'X-CSRF-TOKEN': csrfToken.getAttribute('content'),
                        'Accept': 'application/json'
                    },
                    body: formData
                });

                const data = await response.json();

                if (data.success) {
                    // Sucesso
                    Swal.fire({
                        icon: 'success',
                        title: 'Cadastro realizado!',
                        text: data.message,
                        confirmButtonColor: '#28a745',
                        timer: 2000
                    }).then(() => {
                // Fechar modal
                    const modalCadastro = bootstrap.Modal.getInstance(document.getElementById('modalCadastro'));
                    if (modalCadastro) {
                        modalCadastro.hide();
                    }

                    // Limpar formulário
                    document.getElementById('formCadastro').reset();

                    console.log('Participante cadastrado:', data.participante);
                        
                        // Recarregar a página para verificar a sessão e atualizar a interface
                        console.log('Recarregando página para verificar sessão...');
                        window.location.reload();
                    });

            } else {
                    // Coletar mensagens de erro específicas
                    let mensagensErro = [];
                    if (data.errors) {
                        console.log('Erros de validação:', data.errors);
                        
                        // Mapear erros para campos e exibir abaixo dos campos
                        const errorMap = {
                            'nome': { campo: 'cadastroNome', erro: 'nome-error' },
                            'email': { campo: 'cadastroEmail', erro: 'email-error' },
                            'telefone': { campo: 'cadastroTelefone', erro: 'telefone-error' },
                            'cpf': { campo: 'cadastroCpf', erro: 'cpf-error' },
                            'senha': { campo: 'cadastroSenha', erro: 'senha-error' },
                            'senha_confirm': { campo: 'cadastroSenhaConfirm', erro: 'senha-confirm-error' }
                        };
                        
                        // Exibir erros abaixo dos campos
                        Object.keys(data.errors).forEach(campo => {
                            const mapeamento = errorMap[campo];
                            if (mapeamento) {
                                const campoElement = document.getElementById(mapeamento.campo);
                                const errorDiv = document.getElementById(mapeamento.erro);
                                
                                if (campoElement) {
                                    campoElement.classList.add('is-invalid');
                                    campoElement.classList.remove('is-valid');
                                }
                                
                                if (errorDiv) {
                                    const mensagemErro = Array.isArray(data.errors[campo]) 
                                        ? data.errors[campo][0] 
                                        : data.errors[campo];
                                    errorDiv.textContent = mensagemErro;
                                    errorDiv.style.display = 'block';
                                }
                            }
                            
                            // Adicionar à lista de mensagens para o alerta
                            if (Array.isArray(data.errors[campo])) {
                                mensagensErro.push(...data.errors[campo]);
                            } else {
                                mensagensErro.push(data.errors[campo]);
                            }
                        });
                    }
                    
                    // Criar mensagem detalhada para o alerta
                    let mensagemAlerta = data.message || 'Erro ao realizar cadastro';
                    if (mensagensErro.length > 0) {
                        mensagemAlerta += '\n\n' + mensagensErro.join('\n');
                    }
                    
                    // Erro
                    Swal.fire({
                        icon: 'error',
                        title: 'Erro no cadastro',
                        html: mensagemAlerta.replace(/\n/g, '<br>'),
                        confirmButtonColor: '#dc3545'
                    });
                }

            } catch (error) {
                console.error('Erro ao processar cadastro:', error);
                Swal.fire({
                    icon: 'error',
                    title: 'Erro de conexão',
                    text: 'Não foi possível realizar o cadastro. Tente novamente.',
                    confirmButtonColor: '#dc3545'
                });
            }
        };

        // Função para enviar recuperação de senha
        window.enviarRecuperacaoSenha = async function(email) {
            try {
                console.log('Enviando recuperação de senha para:', email);

                // Mostrar loading
                Swal.fire({
                    title: 'Enviando...',
                    text: 'Processando solicitação de recuperação de senha',
                    allowOutsideClick: false,
                    showConfirmButton: false,
                    willOpen: () => {
                        Swal.showLoading();
                    }
                });

                // Obter CSRF token
                const csrfToken = document.querySelector('meta[name="csrf-token"]');
                if (!csrfToken) {
                    throw new Error('CSRF token não encontrado');
                }

                // Fazer chamada para o backend
                const response = await fetch(`/rifas/{{ $rifa->slug }}/recuperar-senha`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRF-TOKEN': csrfToken.getAttribute('content'),
                        'Accept': 'application/json'
                    },
                    body: JSON.stringify({
                        email: email
                    })
                });

                const data = await response.json();

                if (data.success) {
                    // Sucesso
                    Swal.fire({
                        icon: 'success',
                        title: 'Link enviado!',
                        text: data.message,
                        confirmButtonColor: '#28a745',
                        timer: 5000
                    });

                    // Fechar modal
                    const modalRecuperarSenha = bootstrap.Modal.getInstance(document.getElementById('modalRecuperarSenha'));
                    if (modalRecuperarSenha) {
                        modalRecuperarSenha.hide();
                    }

                    // Log do token para debug (remover em produção)
                    if (data.debug_token) {
                        console.log('Token de recuperação gerado:', data.debug_token);
                    }

                } else {
                    // Erro
                    Swal.fire({
                        icon: 'error',
                        title: 'Erro',
                        text: data.message || 'Erro ao enviar recuperação de senha',
                        confirmButtonColor: '#dc3545'
                    });
                }

            } catch (error) {
                console.error('Erro ao enviar recuperação de senha:', error);
                Swal.fire({
                    icon: 'error',
                    title: 'Erro de conexão',
                    text: 'Não foi possível enviar a solicitação. Tente novamente.',
                    confirmButtonColor: '#dc3545'
                });
            }
        };

        // Função para buscar CEP
        window.buscarCep = function() {
            const cep = document.getElementById('enderecoCep').value.replace(/\D/g, '');

            if (cep.length !== 8) {
                Swal.fire({
                    icon: 'warning',
                    title: 'CEP inválido',
                    text: 'Digite um CEP válido com 8 dígitos.',
                    confirmButtonColor: '#ffc107'
                });
                return;
            }

            // Mostrar loading
            Swal.fire({
                icon: 'info',
                title: 'Buscando CEP...',
                text: 'Aguarde enquanto buscamos o endereço.',
                allowOutsideClick: false,
                showConfirmButton: false,
                didOpen: () => {
                    Swal.showLoading();
                }
            });

            // Buscar CEP na API ViaCEP
            fetch(`https://viacep.com.br/ws/${cep}/json/`)
                .then(response => {
                    if (!response.ok) {
                        throw new Error('Erro na consulta do CEP');
                    }
                    return response.json();
                })
                .then(data => {
                    Swal.close();

                    if (data.erro) {
                        Swal.fire({
                            icon: 'error',
                            title: 'CEP não encontrado',
                            text: 'O CEP informado não foi encontrado. Verifique e tente novamente.',
                            confirmButtonColor: '#dc3545'
                        });
                return;
            }

                    // Preencher campos automaticamente
                    document.getElementById('enderecoLogradouro').value = data.logradouro || '';
                    document.getElementById('enderecoBairro').value = data.bairro || '';
                    document.getElementById('enderecoCidade').value = data.localidade || '';
                    document.getElementById('enderecoUf').value = data.uf || '';

                    // Limpar validações dos campos preenchidos
                    limparMensagensErro();

                    // Focar no campo número
                    document.getElementById('enderecoNumero').focus();

                    Swal.fire({
                        icon: 'success',
                        title: 'CEP encontrado!',
                        text: `Endereço: ${data.logradouro}, ${data.bairro} - ${data.localidade}/${data.uf}`,
                        confirmButtonColor: '#28a745',
                        timer: 3000
                    });
                })
                .catch(error => {
                    console.error('Erro ao buscar CEP:', error);
                    Swal.close();

                    Swal.fire({
                        icon: 'error',
                        title: 'Erro na consulta',
                        text: 'Não foi possível consultar o CEP. Verifique sua conexão e tente novamente.',
                        confirmButtonColor: '#dc3545'
                    });
                });
        };

        // Função para alterar foto do usuário
        window.alterarFotoUsuario = function() {
            console.log('Abrindo seletor de foto...');
            const inputFoto = document.getElementById('inputFotoUsuario');
            if (inputFoto) {
                inputFoto.click();
            }
        };

        // Função para processar foto selecionada
        window.processarFotoUsuario = function(event) {
            const file = event.target.files[0];

            if (!file) {
                console.log('Nenhum arquivo selecionado');
                return;
            }

            // Validar tipo de arquivo
            if (!file.type.startsWith('image/')) {
                Swal.fire({
                    icon: 'error',
                    title: 'Arquivo inválido',
                    text: 'Por favor, selecione apenas arquivos de imagem.',
                    confirmButtonColor: '#dc3545'
                });
                return;
            }

            // Validar tamanho do arquivo (máximo 20MB)
            if (file.size > 20 * 1024 * 1024) {
                Swal.fire({
                    icon: 'error',
                    title: 'Arquivo muito grande',
                    text: 'A imagem deve ter no máximo 20MB.',
                    confirmButtonColor: '#dc3545'
                });
                return;
            }

            // Mostrar modal de crop com barra de progresso
            mostrarModalCrop(file);
        };

        // Função para mostrar modal de crop
        window.mostrarModalCrop = function(file) {
            const reader = new FileReader();
            reader.onload = function(e) {
                // Criar HTML do modal de crop
                const modalHtml = `
                    <div class="modal fade" id="modalCrop" tabindex="-1" aria-hidden="true">
                        <div class="modal-dialog modal-lg">
                            <div class="modal-content">
                                <div class="modal-header">
                                    <h5 class="modal-title">
                                        <i class="fas fa-crop me-2"></i>Cortar Imagem
                                    </h5>
                                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                                </div>
                                <div class="modal-body">
                                    <div class="row">
                                        <div class="col-md-8">
                                            <div class="cropper-container" style="max-height: 400px;">
                                                <img id="imagemCrop" src="${e.target.result}" style="max-width: 100%;">
                                            </div>
                                        </div>
                                        <div class="col-md-4">
                                            <div class="preview-container">
                                                <h6>Preview:</h6>
                                                <div class="preview" style="width: 80px; height: 80px; border-radius: 50%; overflow: hidden; border: 2px solid #007bff; margin: 0 auto;"></div>
                                            </div>
                                        </div>
                                    </div>

                                    <!-- Barra de progresso -->
                                    <div class="mt-3" id="progressContainer" style="display: none;">
                                        <label class="form-label">Enviando foto...</label>
                                        <div class="progress" style="height: 25px;">
                                            <div class="progress-bar progress-bar-striped progress-bar-animated bg-primary"
                                                 role="progressbar" style="width: 0%" id="progressBar">
                                                <span id="progressText">0%</span>
                                            </div>
                                        </div>
                                        <small class="text-muted" id="progressStatus">Preparando upload...</small>
                                    </div>
                                </div>
                                <div class="modal-footer">
                                    <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
                                        <i class="fas fa-times me-2"></i>Cancelar
                                    </button>
                                    <button type="button" class="btn btn-primary" onclick="aplicarCrop()">
                                        <i class="fas fa-check me-2"></i>Aplicar Corte
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                `;

                // Remover modal anterior se existir
                const modalAnterior = document.getElementById('modalCrop');
                if (modalAnterior) {
                    modalAnterior.remove();
                }

                // Adicionar modal ao body
                document.body.insertAdjacentHTML('beforeend', modalHtml);

                // Mostrar modal
                const modal = new bootstrap.Modal(document.getElementById('modalCrop'));
                modal.show();

                // Inicializar cropper após modal ser exibido
                setTimeout(() => {
                    inicializarCropper();
                }, 300);
            };

            reader.readAsDataURL(file);
        };

        // Função para inicializar o cropper
        window.inicializarCropper = function() {
            const image = document.getElementById('imagemCrop');
            const preview = document.querySelector('.preview');

            if (image && window.Cropper) {
                const cropper = new Cropper(image, {
                    aspectRatio: 1, // Quadrado para foto de perfil
                    viewMode: 1,
                    dragMode: 'move',
                    autoCropArea: 0.8,
                    restore: false,
                    guides: true,
                    center: true,
                    highlight: false,
                    cropBoxMovable: true,
                    cropBoxResizable: true,
                    toggleDragModeOnDblclick: false,
                    preview: preview,
                    ready: function() {
                        console.log('Cropper inicializado');
                    }
                });

                // Salvar instância do cropper globalmente
                window.cropperInstance = cropper;
            }
        };

        // Função para aplicar o crop
        window.aplicarCrop = function() {
            if (!window.cropperInstance) {
                console.error('Cropper não inicializado');
                return;
            }

            // Mostrar barra de progresso
            const progressContainer = document.getElementById('progressContainer');
            const progressBar = document.getElementById('progressBar');
            const progressText = document.getElementById('progressText');

            progressContainer.style.display = 'block';

            // Obter imagem cortada
            const canvas = window.cropperInstance.getCroppedCanvas({
                width: 200,
                height: 200,
                imageSmoothingEnabled: true,
                imageSmoothingQuality: 'high'
            });

            if (canvas) {
                // Converter canvas para blob
                canvas.toBlob(function(blob) {
                    if (blob) {
                        // Fazer upload real para o servidor
                        fazerUploadReal(blob, progressBar, progressText);
                    }
                }, 'image/jpeg', 0.9);
            }
        };

        // Função para fazer upload real
        window.fazerUploadReal = function(blob, progressBar, progressText) {
            console.log('Iniciando upload real...');

            const formData = new FormData();
            formData.append('foto', blob, 'foto.jpg');
            formData.append('_token', document.querySelector('meta[name="csrf-token"]').getAttribute('content'));

            const xhr = new XMLHttpRequest();

            // Configurar eventos de progresso
            xhr.upload.addEventListener('progress', function(e) {
                if (e.lengthComputable) {
                    const percentComplete = Math.round((e.loaded / e.total) * 100);
                    progressBar.style.width = percentComplete + '%';
                    progressText.textContent = percentComplete + '%';

                    const progressStatus = document.getElementById('progressStatus');
                    if (progressStatus) {
                        progressStatus.textContent = `Enviando... ${percentComplete}%`;
                    }

                    console.log('Progresso do upload:', percentComplete + '%');
                }
            });

            // Evento de início do upload
            xhr.upload.addEventListener('loadstart', function() {
                console.log('Upload iniciado');
                const progressStatus = document.getElementById('progressStatus');
                if (progressStatus) {
                    progressStatus.textContent = 'Iniciando upload...';
                }
            });

            // Evento de fim do upload
            xhr.upload.addEventListener('loadend', function() {
                console.log('Upload finalizado');
                const progressStatus = document.getElementById('progressStatus');
                if (progressStatus) {
                    progressStatus.textContent = 'Processando no servidor...';
                }
            });

            // Configurar resposta
            xhr.addEventListener('load', function() {
                if (xhr.status === 200) {
                    const response = JSON.parse(xhr.responseText);

                    if (response.success) {
                        // Atualizar foto do usuário
                        const fotoUsuario = document.getElementById('fotoUsuarioLogado');
                        if (fotoUsuario) {
                            fotoUsuario.src = response.foto_url;
                        }

                        // Salvar URL no localStorage
                        localStorage.setItem('fotoUsuario', response.foto_url);
                        console.log('✅ Foto enviada para o servidor:', response.foto_url);

            // Fechar modal
                        const modal = bootstrap.Modal.getInstance(document.getElementById('modalCrop'));
                        if (modal) {
                modal.hide();
                        }

            // Mostrar sucesso
                        Swal.fire({
                            icon: 'success',
                            title: 'Foto atualizada!',
                            text: 'Sua foto foi enviada e processada com sucesso.',
                            confirmButtonColor: '#28a745',
                            timer: 2000
                        });

                        // Aplicar foto aos números selecionados
                        console.log('=== ATUALIZANDO CARDS APÓS UPLOAD ===');
                        console.log('Nova foto URL:', response.foto_url);
                        console.log('Números selecionados:', numerosSelecionados);

                        // Aguardar um pouco para garantir que a foto foi carregada
                        setTimeout(() => {
                            aplicarFotoNosNumeros(response.foto_url);

                            // Atualizar TODOS os números comprados pelo usuário
                            atualizarFotosNumerosComprados(response.foto_url);

                            // Também atualizar a foto do usuário logado
                            const fotoUsuario = document.getElementById('fotoUsuarioLogado');
                            if (fotoUsuario) {
                                fotoUsuario.src = response.foto_url + '?t=' + Date.now(); // Cache busting
                                console.log('Foto do usuário atualizada:', fotoUsuario.src);
                            }
                        }, 500);

            } else {
                        Swal.fire({
                            icon: 'error',
                            title: 'Erro no upload',
                            text: response.message || 'Erro ao enviar foto',
                            confirmButtonColor: '#dc3545'
                        });
                    }
                } else {
                    Swal.fire({
                        icon: 'error',
                        title: 'Erro no servidor',
                        text: 'Erro ao comunicar com o servidor',
                        confirmButtonColor: '#dc3545'
                    });
                }
            });

            // Configurar erro
            xhr.addEventListener('error', function() {
                Swal.fire({
                    icon: 'error',
                    title: 'Erro de conexão',
                    text: 'Não foi possível conectar ao servidor',
                    confirmButtonColor: '#dc3545'
                });
            });

            // Enviar requisição
            xhr.open('POST', '/rifas/{{ $rifa->slug }}/upload-foto');
            xhr.send(formData);
        };

        // Função para aplicar foto nos números selecionados
        window.aplicarFotoNosNumeros = function(fotoUrl) {
            console.log('=== APLICAR FOTO NOS NÚMEROS ===');
            console.log('Foto URL:', fotoUrl);
            console.log('Números selecionados:', numerosSelecionados);

            if (!fotoUrl) {
                console.log('❌ URL da foto não fornecida');
                return;
            }

            if (!numerosSelecionados || numerosSelecionados.length === 0) {
                console.log('❌ Nenhum número selecionado');
                return;
            }

            numerosSelecionados.forEach(numero => {
                console.log(`Processando número: ${numero}`);
                const elementoNumero = document.querySelector(`[data-numero="${numero}"]`);

                if (elementoNumero) {
                    console.log(`Elemento encontrado para número ${numero}:`, elementoNumero);
                    
                    // Verificar se o número foi doado pelo usuário (não deve atualizar)
                    const ehDoado = elementoNumero.dataset.ehDoado === 'true' || elementoNumero.getAttribute('data-eh-doado') === 'true';
                    // Verificar se o número foi recebido como presente (não deve atualizar - deve manter foto do doador)
                    const ehPresenteRecebido = elementoNumero.dataset.ehPresenteRecebido === 'true' || elementoNumero.getAttribute('data-eh-presente-recebido') === 'true';
                    
                    // Verificar também se tem o ícone de presente (indicador visual)
                    const temIndicadorPresente = elementoNumero.querySelector('.presente-indicator') !== null;
                    
                    console.log(`Verificando número ${numero} em aplicarFotoNosNumeros:`, {
                        ehDoado: ehDoado,
                        ehPresenteRecebido: ehPresenteRecebido,
                        temIndicadorPresente: temIndicadorPresente
                    });
                    
                    // Apenas atualizar números que o usuário COMPROU diretamente (não doados e não recebidos como presente)
                    if (ehDoado || ehPresenteRecebido || temIndicadorPresente) {
                        console.log(`Número ${numero} foi doado ou recebido como presente - não atualizando foto`);
                        return; // Pular este número
                    }

                    // Encontrar o foto-placeholder dentro do número
                    const fotoPlaceholder = elementoNumero.querySelector('.foto-placeholder');
                    if (fotoPlaceholder) {
                        console.log(`Foto placeholder encontrado para número ${numero}:`, fotoPlaceholder);

                        // Limpar conteúdo anterior
                        fotoPlaceholder.innerHTML = '';

                        // Criar elemento de imagem
                        const img = document.createElement('img');
                        img.src = fotoUrl + '?t=' + Date.now(); // Cache busting
                        img.style.cssText = 'width: 100%; height: 100%; border-radius: 50%; object-fit: cover;';
                        img.alt = 'Foto do usuário';

                        // Adicionar evento de erro
                        img.onerror = function() {
                            console.log(`❌ Erro ao carregar foto para número ${numero}`);
                            fotoPlaceholder.innerHTML = '<i class="fas fa-user"></i>';
                        };

                        // Adicionar evento de sucesso
                        img.onload = function() {
                            console.log(`✅ Foto carregada com sucesso para número ${numero}`);
                        };

                        // Substituir o placeholder pela foto
                        fotoPlaceholder.appendChild(img);

                        console.log(`✅ Foto aplicada no número ${numero}`);
                    } else {
                        console.log(`❌ Foto placeholder não encontrado para número ${numero}`);
                    }
                } else {
                    console.log(`❌ Elemento não encontrado para número ${numero}`);
                }
            });

            console.log('=== FIM APLICAR FOTO NOS NÚMEROS ===');
        };

        // Função para atualizar fotos de todos os números comprados pelo usuário
        window.atualizarFotosNumerosComprados = function(fotoUrl) {
            console.log('=== ATUALIZAR FOTOS NÚMEROS COMPRADOS ===');
            console.log('Foto URL:', fotoUrl);

            if (!fotoUrl) {
                console.log('❌ URL da foto não fornecida');
                return;
            }

            // Buscar todos os cards de números que estão vendidos
            // IMPORTANTE: Apenas atualizar números que o usuário COMPROU diretamente
            // NÃO atualizar números que foram DOADOS (presenteados) ou RECEBIDOS como presente
            const numerosComprados = document.querySelectorAll('.numero-vendido');

            console.log(`Encontrados ${numerosComprados.length} números vendidos`);

            numerosComprados.forEach(card => {
                const numero = card.dataset.numero;
                
                // Verificar se o número foi doado pelo usuário (não deve atualizar)
                const ehDoado = card.dataset.ehDoado === 'true' || card.getAttribute('data-eh-doado') === 'true';
                // Verificar se o número foi recebido como presente (não deve atualizar - deve manter foto do doador)
                const ehPresenteRecebido = card.dataset.ehPresenteRecebido === 'true' || card.getAttribute('data-eh-presente-recebido') === 'true';
                
                // Verificar também se tem o ícone de presente (indicador visual)
                const temIndicadorPresente = card.querySelector('.presente-indicator') !== null;
                
                console.log(`Verificando número ${numero}:`, {
                    ehDoado: ehDoado,
                    ehPresenteRecebido: ehPresenteRecebido,
                    temIndicadorPresente: temIndicadorPresente,
                    dataEhDoado: card.dataset.ehDoado,
                    dataEhPresenteRecebido: card.dataset.ehPresenteRecebido
                });
                
                // Apenas atualizar números que o usuário COMPROU diretamente (não doados e não recebidos como presente)
                if (ehDoado || ehPresenteRecebido || temIndicadorPresente) {
                    console.log(`Número ${numero} foi doado ou recebido como presente - não atualizando foto`);
                    return; // Pular este número
                }
                
                const fotoPlaceholder = card.querySelector('.foto-placeholder');
                if (fotoPlaceholder) {
                    // Verificar se existe uma imagem dentro
                    const img = fotoPlaceholder.querySelector('img');
                    if (img) {
                        // Atualizar src da imagem existente
                        img.src = fotoUrl + '?t=' + Date.now(); // Cache busting
                        console.log('Foto atualizada para card:', card.dataset.numero);
                    } else {
                        // Se não tem imagem, criar uma nova
                        fotoPlaceholder.innerHTML = '';
                        const novaImg = document.createElement('img');
                        novaImg.src = fotoUrl + '?t=' + Date.now();
                        novaImg.alt = 'Foto do participante';
                        novaImg.style.cssText = 'width: 100%; height: 100%; border-radius: 50%; object-fit: cover;';
                        fotoPlaceholder.appendChild(novaImg);
                        console.log('Nova foto criada para card:', card.dataset.numero);
                    }
                }
            });

            console.log('=== FIM ATUALIZAR FOTOS NÚMEROS COMPRADOS ===');
        };

        // Função para gerar cor aleatória
        window.gerarCorAleatoria = function() {
            const cores = [
                '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
                '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9',
                '#F8C471', '#82E0AA', '#F1948A', '#85C1E9', '#D7BDE2'
            ];
            return cores[Math.floor(Math.random() * cores.length)];
        };

        // Função para gerar iniciais do nome
        window.gerarIniciais = function(nome) {
            return nome.split(' ')
                     .map(palavra => palavra.charAt(0).toUpperCase())
                     .join('')
                     .substring(0, 3);
        };

        // Função para aplicar avatar com iniciais nos números
        window.aplicarAvatarNosNumeros = function() {
            console.log('Aplicando avatar com iniciais nos números selecionados');

            // Obter nome do usuário logado
            const nomeUsuario = document.getElementById('nomeUsuarioLogado');
            const nome = nomeUsuario ? nomeUsuario.textContent : 'Usuário';

            const iniciais = gerarIniciais(nome);
            const cor = gerarCorAleatoria();

            console.log('Iniciais:', iniciais, 'Cor:', cor);

            numerosSelecionados.forEach(numero => {
                const elementoNumero = document.querySelector(`[data-numero="${numero}"]`);
                if (elementoNumero) {
                    const fotoPlaceholder = elementoNumero.querySelector('.foto-placeholder');
                    if (fotoPlaceholder) {
                        // Criar avatar com iniciais
                        const avatar = document.createElement('div');
                        avatar.style.cssText = `
                            width: 100%;
                            height: 100%;
                            border-radius: 50%;
                            background-color: ${cor};
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            color: white;
                            font-weight: bold;
                            font-size: 12px;
                        `;
                        avatar.textContent = iniciais;

                        // Substituir o placeholder pelo avatar
                        fotoPlaceholder.innerHTML = '';
                        fotoPlaceholder.appendChild(avatar);

                        console.log(`Avatar aplicado no número ${numero}: ${iniciais} (${cor})`);
                    }
                }
            });

            // Salvar cor no localStorage para persistir
            localStorage.setItem('corUsuario', cor);
            localStorage.setItem('iniciaisUsuario', iniciais);
        };

        // Função para carregar foto salva do localStorage
        window.carregarFotoUsuario = function() {
            console.log('=== CARREGAR FOTO USUÁRIO ===');
            const fotoSalva = localStorage.getItem('fotoUsuario');
            const fotoUsuario = document.getElementById('fotoUsuarioLogado');

            console.log('Foto salva no localStorage:', fotoSalva ? 'Encontrada' : 'Não encontrada');
            console.log('Elemento fotoUsuario:', fotoUsuario ? 'Encontrado' : 'Não encontrado');

            if (fotoSalva && fotoUsuario) {
                fotoUsuario.src = fotoSalva;
                console.log('✅ Foto carregada do localStorage com sucesso');
            } else {
                console.log('❌ Não foi possível carregar a foto');
                if (!fotoSalva) {
                    console.log('Motivo: Nenhuma foto salva no localStorage');
                }
                if (!fotoUsuario) {
                    console.log('Motivo: Elemento fotoUsuario não encontrado');
                }
            }
        };

        // Função para limpar carrinho completamente (logout)
        window.limparCarrinhoCompleto = async function() {
            console.log('=== LIMPAR CARRINHO COMPLETO (LOGOUT) ===');

            try {
                // Limpar números selecionados da sessão PHP
                const response = await fetch(`/rifas/{{ $rifa->slug }}/limpar-numeros`, {
                    method: 'DELETE',
                    headers: {
                        'Accept': 'application/json'
                    }
                });

                const data = await response.json();

                if (data.success) {
                    console.log('Números selecionados limpos da sessão PHP');
                } else {
                    console.error('Erro ao limpar números da sessão:', data.message);
                }

            } catch (error) {
                console.error('Erro ao limpar números da sessão:', error);
            }

            // Limpar interface visual
            limparCarrinhoVisual();

            console.log('Carrinho completamente limpo');
        };

        // Função para limpar carrinho visualmente
        window.limparCarrinhoVisual = function() {
            console.log('=== LIMPAR CARRINHO VISUAL ===');

            // Limpar array global
            numerosSelecionados = [];

            // Remover seleção visual de todos os números
            document.querySelectorAll('.numero-selecionado').forEach(elemento => {
                elemento.classList.remove('numero-selecionado');
                elemento.querySelector('.numero-btn-text').innerHTML = '<i class="fas fa-plus me-1"></i>Selecionar';

                // Restaurar ícone padrão
                const fotoPlaceholder = elemento.querySelector('.foto-placeholder');
                if (fotoPlaceholder) {
                    fotoPlaceholder.innerHTML = '<i class="fas fa-user"></i>';
                }
            });

            // Esconder carrinho
            const divNumerosSelecionados = document.getElementById('numerosSelecionados');
            const formularioCompra = document.getElementById('formularioCompra');
            const btnComprar = document.getElementById('btnComprarFinal');

            if (divNumerosSelecionados) {
                divNumerosSelecionados.style.display = 'none';
            }

            if (formularioCompra) {
                formularioCompra.style.display = 'none';
            }

            if (btnComprar) {
                btnComprar.style.opacity = '0.5';
                btnComprar.style.pointerEvents = 'none';
                btnComprar.setAttribute('disabled', 'true');
                btnComprar.style.cursor = 'not-allowed';
            }

            console.log('Carrinho visual limpo');
        };

        // Função para fazer logout
        window.fazerLogout = function() {
            Swal.fire({
                title: 'Confirmar Logout',
                text: 'Tem certeza que deseja sair?',
                icon: 'question',
                showCancelButton: true,
                confirmButtonColor: '#dc3545',
                cancelButtonColor: '#6c757d',
                confirmButtonText: 'Sim, sair',
                cancelButtonText: 'Cancelar'
            }).then(async (result) => {
                if (result.isConfirmed) {
                    console.log('=== INICIANDO LOGOUT ===');

                    try {
                        // Primeiro, limpar sessão PHP
                        const response = await fetch(`/rifas/{{ $rifa->slug }}/logout`, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'Accept': 'application/json'
                            }
                        });

                        const data = await response.json();

                        if (data.success) {
                            console.log('Sessão PHP limpa com sucesso');
                        } else {
                            console.warn('Erro ao limpar sessão PHP:', data.message);
                        }
                    } catch (error) {
                        console.error('Erro ao fazer logout no backend:', error);
                    }

                    // Limpar dados do localStorage
                    localStorage.removeItem('usuarioLogado');
                    localStorage.removeItem('dadosUsuario');
                    localStorage.removeItem('fotoUsuario');
                    console.log('LocalStorage limpo');

                    // Esconder área do usuário logado
                    const statusUsuarioLogado = document.getElementById('statusUsuarioLogado');
                    if (statusUsuarioLogado) {
                        statusUsuarioLogado.style.display = 'none';
                    }

                    // Esconder histórico de compras
                    const historicoCompras = document.getElementById('historicoCompras');
                    if (historicoCompras) {
                        historicoCompras.style.display = 'none';
                    }

                    // Mostrar card "Área do Participante" novamente
                    const cardAreaParticipante = document.getElementById('cardAreaParticipante');
                    if (cardAreaParticipante) {
                        cardAreaParticipante.style.display = 'block';
                        console.log('Card Área do Participante exibido novamente');
                    }

                    // Mostrar botão de login novamente (backup)
                    const btnLogin = document.querySelector('.btn-login');
                    if (btnLogin) {
                        btnLogin.style.display = 'block';
                    }

                    // Limpar fotos/avatars dos números selecionados
                    limparFotosDosNumerosSelecionados();

                    // Limpar carrinho completamente (números selecionados)
                    await limparCarrinhoCompleto();

                    // Limpar localStorage
                    const chaveStorage = `rifa_{{$rifa->id}}_numeros_selecionados`;
                    localStorage.removeItem(chaveStorage);
                    console.log('✅ LocalStorage limpo no logout');

                    // Definir filtro padrão como "Ver Tudo" após logout
                    definirFiltroPadrao();

                    Swal.fire({
                        icon: 'success',
                        title: 'Logout realizado!',
                        text: 'Você foi desconectado com sucesso.',
                        confirmButtonColor: '#28a745',
                        timer: 1500,
                        showConfirmButton: false
                    }).then(() => {
                        // Recarregar a página para garantir que a sessão seja verificada novamente
                        console.log('Recarregando página após logout...');
                        window.location.reload();
                    });

                    console.log('Logout realizado');
                }
            });
        };

        // Função para configurar filtros de números
        window.configurarFiltrosNumeros = function() {
            const filtros = document.querySelectorAll('.filtros-numeros .btn');

            filtros.forEach(filtro => {
                filtro.addEventListener('click', function() {
                    const tipoFiltro = this.getAttribute('data-filtro');

                    // Remover classe ativa de todos os filtros
                    filtros.forEach(f => f.classList.remove('filtro-ativo'));

                    // Adicionar classe ativa ao filtro clicado
                    this.classList.add('filtro-ativo');

                    // Filtrar números
                    filtrarNumeros(tipoFiltro);
                });
            });
        };

        // Função para filtrar números
        window.filtrarNumeros = function(tipoFiltro) {
            const numeros = document.querySelectorAll('.numero-card');

            numeros.forEach(numero => {
                const status = numero.getAttribute('data-status');
                const ehDoadoPeloUsuario = numero.getAttribute('data-eh-doado') === 'true';

                switch(tipoFiltro) {
                    case 'todos':
                        numero.style.display = 'block';
                        break;
                    case 'disponiveis':
                        numero.style.display = status === 'disponivel' ? 'block' : 'none';
                        break;
                    case 'reservados':
                        numero.style.display = status === 'reservado' ? 'block' : 'none';
                        break;
                    case 'vendidos':
                        // Mostrar todos os números vendidos, EXCETO os que foram doados pelo usuário logado
                        if (status === 'vendido') {
                            // Se o número foi doado pelo usuário logado, esconder
                            if (ehDoadoPeloUsuario) {
                                numero.style.display = 'none';
                            } else {
                                // Caso contrário, mostrar (incluindo números doados para outros)
                                numero.style.display = 'block';
                            }
                        } else {
                            numero.style.display = 'none';
                        }
                        break;
                }
            });

            console.log(`Filtro aplicado: ${tipoFiltro}`);
        };

        // Função para definir filtro padrão como "Ver Tudo"
        window.definirFiltroPadrao = function() {
            const filtros = document.querySelectorAll('.filtros-numeros .btn');

            // Remover classe ativa de todos os filtros
            filtros.forEach(f => f.classList.remove('filtro-ativo'));

            // Encontrar e ativar o filtro "Ver Tudo"
            const filtroVerTudo = document.querySelector('.filtros-numeros .btn[data-filtro="todos"]');
            if (filtroVerTudo) {
                filtroVerTudo.classList.add('filtro-ativo');
                filtrarNumeros('todos');
                console.log('Filtro padrão definido: Ver Tudo');
            }
        };

        // Definir valor por número para o JavaScript externo
        document.addEventListener('DOMContentLoaded', function() {
            console.log('=== DOM CONTENT LOADED INLINE ===');

            const valorElement = document.createElement('div');
            valorElement.setAttribute('data-valor-numero', '{{ $rifa->valor_numero }}');
            valorElement.style.display = 'none';
            document.body.appendChild(valorElement);

            @if(isset($participante) && $participante)
                // Se há participante logado, preencher dados imediatamente
                console.log('=== PARTICIPANTE LOGADO NO BACKEND ===');
                console.log('Participante:', @json($participante));

                const nomeUsuario = document.getElementById('nomeUsuarioLogado');
                const emailUsuario = document.getElementById('emailUsuarioLogado');
                const telefoneUsuario = document.getElementById('telefoneUsuarioLogado');
                const fotoUsuario = document.getElementById('fotoUsuarioLogado');

                if (nomeUsuario) nomeUsuario.textContent = '{{ $participante->nome }}';
                if (emailUsuario) emailUsuario.textContent = '{{ $participante->email }}';
                if (telefoneUsuario) telefoneUsuario.textContent = '{{ $participante->telefone }}';

                @if($participante->foto)
                const fotoUrl = '/storage/{{ $participante->foto }}';
                if (fotoUsuario) {
                    fotoUsuario.src = fotoUrl;
                    localStorage.setItem('fotoUsuario', fotoUrl);
                    console.log('Foto do participante carregada:', fotoUrl);
                }
                @endif

                // Mostrar status do usuário logado
                const statusUsuarioLogado = document.getElementById('statusUsuarioLogado');
                if (statusUsuarioLogado) {
                    statusUsuarioLogado.style.display = 'block';
                    console.log('Status do usuário logado exibido');
                }

                // Esconder card "Área do Participante"
                const cardAreaParticipante = document.getElementById('cardAreaParticipante');
                if (cardAreaParticipante) {
                    cardAreaParticipante.style.display = 'none';
                    console.log('Card Área do Participante ocultado');
                }

                // Aplicar foto nos números selecionados após restaurá-los
                setTimeout(() => {
                    const numerosSelecionados = document.querySelectorAll('.numero-selecionado');
                    console.log('Aplicando foto em', numerosSelecionados.length, 'números selecionados');

                    numerosSelecionados.forEach(elemento => {
                        @if($participante->foto)
                        const fotoPlaceholder = elemento.querySelector('.foto-placeholder');
                        if (fotoPlaceholder) {
                            const fotoUrl = '/storage/{{ $participante->foto }}';
                            fotoPlaceholder.innerHTML = '';
                            const img = document.createElement('img');
                            img.src = fotoUrl;
                            img.style.cssText = 'width: 100%; height: 100%; border-radius: 50%; object-fit: cover;';
                            img.alt = 'Foto do usuário';
                            fotoPlaceholder.appendChild(img);
                            console.log('Foto aplicada no número:', elemento.dataset.numero);
                        }
                        @else
                        // Usar avatar com iniciais
                        const fotoPlaceholder = elemento.querySelector('.foto-placeholder');
                        if (fotoPlaceholder) {
                            const iniciais = '{{ substr($participante->nome, 0, 1) }}';
                            fotoPlaceholder.innerHTML = `<div style="width: 100%; height: 100%; border-radius: 50%; background: #007bff; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold;">${iniciais}</div>`;
                            console.log('Avatar aplicado no número:', elemento.dataset.numero);
                        }
                        @endif
                    });
                }, 1000);
            @endif

            // Configurar filtros de números
            configurarFiltrosNumeros();

            // Configurar botão de comprar
            const btnTeste = document.getElementById('btnComprarFinal');
            if (btnTeste) {
                // Remover onclick inline e usar apenas addEventListener
                btnTeste.removeAttribute('onclick');
                btnTeste.addEventListener('click', function(e) {
                    console.log('=== CLIQUE DETECTADO VIA ADDEVENTLISTENER ===');
                    console.log('Evento:', e);
                    console.log('isTrusted:', e.isTrusted);
                    handleComprarClick(e);
                });
                console.log('Botão comprar configurado com addEventListener');
            }


            // TESTE ADICIONAL: Verificar se o event listener está funcionando
            setTimeout(() => {
                const btn = document.getElementById('btnComprarFinal');
                if (btn) {
                    console.log('=== TESTE EVENT LISTENER ===');
                    console.log('Botão encontrado:', btn);

                    // Adicionar múltiplos event listeners para garantir
                    btn.addEventListener('mousedown', function(e) {
                        console.log('=== MOUSEDOWN DETECTADO ===');
                    });

                    btn.addEventListener('mouseup', function(e) {
                        console.log('=== MOUSEUP DETECTADO ===');
                    });

                    console.log('Múltiplos event listeners adicionados');
                }
            }, 500);

            // Prevenir submissão acidental do formulário
            const formulario = document.getElementById('formularioCompra');
            if (formulario) {
                formulario.addEventListener('submit', function(e) {
                    console.log('=== FORMULÁRIO TENTOU SER SUBMETIDO ===');
            e.preventDefault();
                    e.stopPropagation();
                    console.log('Submissão do formulário bloqueada');
                    return false;
                });
                console.log('Formulário protegido contra submissão acidental');
            }

            // Configurar formulário de login
            const formLogin = document.getElementById('formLogin');
            if (formLogin) {
                console.log('Formulário de login encontrado - processamento será feito pelo sistema de proteção');
            } else {
                console.error('Formulário de login não encontrado!');
            }

            // Validação em tempo real dos campos de login
            const loginEmail = document.getElementById('loginEmail');
            const loginSenha = document.getElementById('loginSenha');
            const btnEntrar = document.getElementById('btnEntrar');

            function validarCamposLogin() {
                const emailValido = loginEmail.value.trim().length > 0;
                const senhaValida = loginSenha.value.length > 0;

                if (emailValido && senhaValida) {
                    btnEntrar.disabled = false;
                    btnEntrar.style.opacity = '1';
                    console.log('Campos válidos - botão habilitado');
            } else {
                    btnEntrar.disabled = true;
                    btnEntrar.style.opacity = '0.5';
                    console.log('Campos inválidos - botão desabilitado');
                }
            }

            // Adicionar event listeners para validação em tempo real
            if (loginEmail && loginSenha && btnEntrar) {
                loginEmail.addEventListener('input', validarCamposLogin);
                loginSenha.addEventListener('input', validarCamposLogin);

                // Validação inicial
                validarCamposLogin();

                console.log('Validação em tempo real configurada');
            }

            // Máscara dinâmica para telefone/email no modal de login
            if (loginEmail) {
                let isPhone = false;

                function checkIfPhone(value) {
                    if (value.includes('@')) {
                        return false;
                    }
                    if (/[a-zA-Z]/.test(value)) {
                        return false;
                    }
                    const digitsOnly = value.replace(/\D/g, '');
                    if (digitsOnly.length >= 2) {
                        return true;
                    }
                    if (digitsOnly.length >= 1 && !/[a-zA-Z]/.test(value)) {
                        return true;
                    }
                    return false;
                }

                function applyPhoneMask(value) {
                    let digitsOnly = value.replace(/\D/g, '');
                    if (digitsOnly.length <= 2) {
                        return digitsOnly;
                    } else if (digitsOnly.length <= 7) {
                        return '(' + digitsOnly.slice(0, 2) + ') ' + digitsOnly.slice(2);
                    } else if (digitsOnly.length <= 10) {
                        return '(' + digitsOnly.slice(0, 2) + ') ' + digitsOnly.slice(2, 6) + '-' + digitsOnly.slice(6);
                    } else {
                        return '(' + digitsOnly.slice(0, 2) + ') ' + digitsOnly.slice(2, 7) + '-' + digitsOnly.slice(7, 11);
                    }
                }

                loginEmail.addEventListener('input', function(e) {
                    const value = e.target.value;
                    isPhone = checkIfPhone(value);

                    if (isPhone) {
                        e.target.value = applyPhoneMask(value);
                        e.target.setAttribute('maxlength', '15');
                    } else {
                        e.target.removeAttribute('maxlength');
                    }
                });

                loginEmail.addEventListener('blur', function(e) {
                    if (isPhone) {
                        const digitsOnly = e.target.value.replace(/\D/g, '');
                        if (digitsOnly.length >= 10) {
                            e.target.value = applyPhoneMask(digitsOnly);
                        }
                    }
                });

                console.log('Máscara dinâmica configurada para modal de login');
            }

            // Garantir que o botão "Entrar" não permaneça com spinner após fechar/abrir o modal
            const modalLoginEl = document.getElementById('modalLogin');
            if (modalLoginEl) {
                modalLoginEl.addEventListener('hidden.bs.modal', function() {
                    const btn = document.getElementById('btnEntrar');
                    if (btn) {
                        btn.innerHTML = '<i class="fas fa-sign-in-alt me-2"></i>Entrar';
                        btn.disabled = true; // volta ao estado inicial até validar campos novamente
                        btn.style.opacity = '0.5';
                    }
                    const form = document.getElementById('formLogin');
                    if (form) {
                        form.reset();
                    }
                });
                modalLoginEl.addEventListener('shown.bs.modal', function() {
                    const btn = document.getElementById('btnEntrar');
                    if (btn) {
                        btn.innerHTML = '<i class="fas fa-sign-in-alt me-2"></i>Entrar';
                    }
                    // Revalidar para habilitar o botão se os campos estiverem preenchidos
                    if (typeof validarCamposLogin === 'function') {
                        validarCamposLogin();
                    }
                });
            }

            // Verificar se usuário já está logado via sessão
            verificarLoginSessao().then(loginInfo => {
                if (loginInfo.logado) {
                    console.log('Usuário já está logado via sessão');

                    // Atualizar interface do usuário
                    setTimeout(() => {
                        atualizarInterfaceUsuarioLogado().then(() => {
                            console.log('✅ Interface do usuário atualizada');
                        }).catch(error => {
                            console.error('Erro ao atualizar interface:', error);
                        });
                    }, 100);
                } else {
                    console.log('Usuário não está logado');
                }

                // Carregar números selecionados do localStorage
                setTimeout(() => {
                    console.log('=== INICIANDO CARREGAMENTO DE NÚMEROS ===');
                    console.log('Array atual antes de carregar:', numerosSelecionados);
                    carregarNumerosSelecionados();
                }, 500);
            });

            // Verificar se há foto salva no localStorage (independente do login)
            setTimeout(() => {
                const fotoSalva = localStorage.getItem('fotoUsuario');
                const fotoUsuario = document.getElementById('fotoUsuarioLogado');

                if (fotoSalva && fotoUsuario) {
                    console.log('Carregando foto do localStorage na inicialização...');
                    fotoUsuario.src = fotoSalva;
                }
            }, 500);

            // Event listener para quando modal de pagamento PIX é fechado
            const modalPagamentoPix = document.getElementById('modalPagamentoPix');
            if (modalPagamentoPix) {
                modalPagamentoPix.addEventListener('hidden.bs.modal', function() {
                    console.log('=== MODAL DE PAGAMENTO PIX FECHADO ===');
                    console.log('Liberando números reservados...');

                    // Se números estão reservados, liberar
                    if (numerosSelecionados.length > 0) {
                        // Coletar números reservados
                        const numerosReservados = [];
                        const numerosCards = document.querySelectorAll('.numero-card');

                        numerosCards.forEach(card => {
                            const status = card.getAttribute('data-status');
                            if (status === 'reservado') {
                                const numero = card.getAttribute('data-numero');
                                if (numero) {
                                    numerosReservados.push(numero);
                                }
                            }
                        });

                        // Enviar para backend liberar números
                        if (numerosReservados.length > 0) {
                            fetch(`/rifas/{{ $rifa->slug }}/liberar-numeros`, {
                                method: 'POST',
                                credentials: 'include',
                                headers: {
                                    'Content-Type': 'application/json',
                                    'Accept': 'application/json'
                                },
                                body: JSON.stringify({
                                    numeros: numerosReservados
                                })
                            })
                            .then(response => response.json())
                            .then(data => {
                                console.log('Resposta do backend:', data);

                                // Atualizar visualmente todos os números
                                numerosCards.forEach(card => {
                                    const numero = card.getAttribute('data-numero');
                                    if (numerosReservados.includes(numero)) {
                                        // Mudar visualmente para disponível
                                        card.setAttribute('data-status', 'disponivel');
                                        card.classList.remove('numero-reservado');
                                        card.classList.add('numero-disponivel');

                                        // Remover foto e resetar texto
                                        const fotoPlaceholder = card.querySelector('.foto-placeholder');
                                        if (fotoPlaceholder) {
                                            fotoPlaceholder.innerHTML = '<i class="fas fa-user"></i>';
                                        }

                                        const numeroBtnText = card.querySelector('.numero-btn-text');
                                        if (numeroBtnText) {
                                            numeroBtnText.textContent = 'Clique para selecionar';
                                        }

                                        // Mudar ícone
                                        const heartIcon = card.querySelector('.numero-status-heart');
                                        if (heartIcon) {
                                            heartIcon.classList.remove('status-reservado');
                                            heartIcon.classList.add('status-disponivel');
                                        }
                                    }
                                });

                                console.log('Números reservados liberados no backend');
                            })
                            .catch(error => {
                                console.error('Erro ao liberar números:', error);
                            });
                        }
                    }
                });
            }

            // Liberar números reservados quando página for fechada
            window.addEventListener('beforeunload', function() {
                console.log('=== PÁGINA SENDO FECHADA ===');
                console.log('Liberando números reservados...');

                // Coletar números reservados
                const numerosReservados = [];
                const numerosCards = document.querySelectorAll('.numero-card');

                numerosCards.forEach(card => {
                    const status = card.getAttribute('data-status');
                    if (status === 'reservado') {
                        const numero = card.getAttribute('data-numero');
                        if (numero) {
                            numerosReservados.push(numero);
                        }
                    }
                });

                // Enviar para backend liberar números (synchrounous para garantir execução)
                if (numerosReservados.length > 0) {
                    // Usar sendBeacon para garantir envio mesmo após fechar a página
                    const formData = new FormData();
                    numerosReservados.forEach((numero, index) => {
                        formData.append(`numeros[${index}]`, numero);
                    });

                    navigator.sendBeacon(`/rifas/{{ $rifa->slug }}/liberar-numeros`, formData);

                    console.log('Números reservados enviados paro licenciamento via sendBeacon:', numerosReservados);
                }
            });

            // Configurar formulário de endereço
            const formEndereco = document.getElementById('formEndereco');
            if (formEndereco) {
                formEndereco.addEventListener('submit', function(e) {
                    e.preventDefault();

                    // Limpar mensagens de erro anteriores
                    limparMensagensErro();

                    // Validar campos
                    const isValid = validarFormularioEndereco();

                    if (isValid) {
                        // Salvar endereço via AJAX
                        salvarEnderecoReal();
                    }
                });

                // Função para validar formulário de endereço
                window.validarFormularioEndereco = function() {
                    let isValid = true;

                    // Validar CEP
                    const cep = document.getElementById('enderecoCep').value.replace(/\D/g, '');
                    if (!cep || cep.length !== 8) {
                        mostrarErro('enderecoCep', 'CEP deve ter 8 dígitos');
                        isValid = false;
                    }

                    // Validar Logradouro
                    const logradouro = document.getElementById('enderecoLogradouro').value.trim();
                    if (!logradouro) {
                        mostrarErro('enderecoLogradouro', 'Logradouro é obrigatório');
                        isValid = false;
                    }

                    // Validar Número
                    const numero = document.getElementById('enderecoNumero').value.trim();
                    if (!numero) {
                        mostrarErro('enderecoNumero', 'Número é obrigatório');
                        isValid = false;
                    }

                    // Validar Bairro
                    const bairro = document.getElementById('enderecoBairro').value.trim();
                    if (!bairro) {
                        mostrarErro('enderecoBairro', 'Bairro é obrigatório');
                        isValid = false;
                    }

                    // Validar Cidade
                    const cidade = document.getElementById('enderecoCidade').value.trim();
                    if (!cidade) {
                        mostrarErro('enderecoCidade', 'Cidade é obrigatória');
                        isValid = false;
                    }

                    // Validar UF
                    const uf = document.getElementById('enderecoUf').value;
                    if (!uf) {
                        mostrarErro('enderecoUf', 'UF é obrigatório');
                        isValid = false;
                    }

                    return isValid;
                };

                // Configurar botão de copiar PIX
                const btnCopiarPix = document.getElementById('btn-copiar-pix');
                if (btnCopiarPix) {
                    btnCopiarPix.addEventListener('click', copiarCodigoPix);
                }

                // Configurar botão de fechar modal PIX
                const btnFecharPix = document.getElementById('btn-fechar-pix');
                if (btnFecharPix) {
                    btnFecharPix.addEventListener('click', function() {
                        // Limpar intervalos
                        if (window.cronometroPix) {
                            clearInterval(window.cronometroPix);
                        }
                        if (window.verificacaoPix) {
                            clearInterval(window.verificacaoPix);
                        }
                    });
                }

                // Função para mostrar erro em um campo específico
                window.mostrarErro = function(campoId, mensagem) {
                    const campo = document.getElementById(campoId);
                    const erroElement = document.getElementById(campoId.replace('endereco', '').toLowerCase() + '-error');

                    if (campo && erroElement) {
                        campo.classList.add('is-invalid');
                        erroElement.textContent = mensagem;
                        erroElement.style.display = 'block';
                    }
                };

                // Função para limpar todas as mensagens de erro
                window.limparMensagensErro = function() {
                    const campos = ['enderecoCep', 'enderecoLogradouro', 'enderecoNumero', 'enderecoComplemento', 'enderecoBairro', 'enderecoCidade', 'enderecoUf', 'enderecoReferencia'];

                    campos.forEach(campoId => {
                        const campo = document.getElementById(campoId);
                        const erroElement = document.getElementById(campoId.replace('endereco', '').toLowerCase() + '-error');

                        if (campo && erroElement) {
                            campo.classList.remove('is-invalid');
                            erroElement.textContent = '';
                            erroElement.style.display = 'none';
                        }
                    });
                };

                // Adicionar eventos para limpar erros quando o usuário digitar
                const camposEndereco = ['enderecoCep', 'enderecoLogradouro', 'enderecoNumero', 'enderecoComplemento', 'enderecoBairro', 'enderecoCidade', 'enderecoUf', 'enderecoReferencia'];
                camposEndereco.forEach(campoId => {
                    const campo = document.getElementById(campoId);
                    if (campo) {
                        campo.addEventListener('input', function() {
                            const erroElement = document.getElementById(campoId.replace('endereco', '').toLowerCase() + '-error');
                            if (erroElement) {
                                campo.classList.remove('is-invalid');
                                erroElement.style.display = 'none';
                            }
                        });
                    }
                });

                // Máscara para CEP e busca automática
                const cepInput = document.getElementById('enderecoCep');
                if (cepInput) {
                    cepInput.addEventListener('input', function(e) {
            let value = e.target.value.replace(/\D/g, '');

                        // Aplicar máscara
                        if (value.length > 5) {
                            value = value.replace(/^(\d{5})(\d)/, '$1-$2');
                        }
                        e.target.value = value;

                        // Buscar CEP automaticamente quando completar 8 dígitos
                        if (value.replace(/\D/g, '').length === 8) {
                            console.log('CEP completo detectado no input, buscando automaticamente...');
                            buscarCep();
                        }
                    });

                    // Remover busca automática no blur (não é mais necessária)
                    // O evento 'input' já cuida da busca quando o CEP está completo
                }

                console.log('Formulário de endereço configurado');
            }

            // Configurar formulário de cadastro
            const formCadastro = document.getElementById('formCadastro');
            if (formCadastro) {
                // O evento de submit já está sendo tratado no sistema de interceptação global
                // Não precisamos adicionar outro listener aqui

                // Função para validar formulário de cadastro
                window.validarFormularioCadastro = function() {
                    console.log('=== INICIANDO VALIDAÇÃO DO CADASTRO ===');
                    let isValid = true;

                    // Validar Nome
                    const nome = document.getElementById('cadastroNome').value.trim();
                    console.log('Nome:', nome);
                    if (!nome) {
                        console.log('Erro: Nome obrigatório');
                        mostrarErroCadastro('cadastroNome', 'Nome completo é obrigatório');
                        isValid = false;
                    }

                    // Validar Email
                    const email = document.getElementById('cadastroEmail').value.trim();
                    console.log('Email:', email);
                    if (!email) {
                        console.log('Erro: Email obrigatório');
                        mostrarErroCadastro('cadastroEmail', 'E-mail é obrigatório');
                        isValid = false;
                    } else if (!isValidEmail(email)) {
                        console.log('Erro: Email inválido');
                        mostrarErroCadastro('cadastroEmail', 'E-mail inválido');
                        isValid = false;
                    }

                    // Validar Telefone
                    const telefone = document.getElementById('cadastroTelefone').value.trim();
                    console.log('Telefone:', telefone);
                    if (!telefone) {
                        console.log('Erro: Telefone obrigatório');
                        mostrarErroCadastro('cadastroTelefone', 'Telefone é obrigatório');
                        isValid = false;
                    } else if (!validarTelefoneInternacional(telefone, true)) {
                        const apenasDigitos = telefone.replace(/\D/g, '');
                        if (apenasDigitos.length < 8) {
                            mostrarErroCadastro('cadastroTelefone', 'O telefone está incompleto. Por favor, digite um telefone válido.');
                        } else {
                            mostrarErroCadastro('cadastroTelefone', 'Telefone é obrigatório');
                        }
                        isValid = false;
                    }

                    // Validar CPF
                    const cpf = document.getElementById('cadastroCpf').value.trim();
                    console.log('CPF:', cpf);
                    if (!cpf) {
                        console.log('Erro: CPF obrigatório');
                        mostrarErroCadastro('cadastroCpf', 'CPF é obrigatório');
                        isValid = false;
                    }

                    // Validar Senha
                    const senha = document.getElementById('cadastroSenha').value;
                    console.log('Senha:', senha);
                    if (!senha) {
                        console.log('Erro: Senha obrigatória');
                        mostrarErroCadastro('cadastroSenha', 'Senha é obrigatória');
                        isValid = false;
                    } else if (senha.length < 6) {
                        console.log('Erro: Senha muito curta');
                        mostrarErroCadastro('cadastroSenha', 'Senha deve ter pelo menos 6 caracteres');
                        isValid = false;
                    }

                    // Validar Confirmação de Senha
                    const senhaConfirm = document.getElementById('cadastroSenhaConfirm').value;
                    console.log('Senha Confirm:', senhaConfirm);
                    if (!senhaConfirm) {
                        console.log('Erro: Confirmação obrigatória');
                        mostrarErroCadastro('cadastroSenhaConfirm', 'Confirmação de senha é obrigatória');
                        isValid = false;
                    } else if (senha !== senhaConfirm) {
                        console.log('Erro: Senhas não coincidem');
                        mostrarErroCadastro('cadastroSenhaConfirm', 'Senhas não coincidem');
                        isValid = false;
                    }

                    // Validar Aceite
                    const aceite = document.getElementById('aceiteRegulamento').checked;
                    console.log('Aceite:', aceite);
                    if (!aceite) {
                        console.log('Erro: Aceite obrigatório');
                        mostrarErroCadastro('aceiteRegulamento', 'Você deve aceitar os termos');
                        isValid = false;
                    }

                    console.log('Validação final:', isValid);
                    console.log('=== FIM DA VALIDAÇÃO DO CADASTRO ===');
                    return isValid;
                };

                // Função para mostrar erro em um campo específico do cadastro
                window.mostrarErroCadastro = function(campoId, mensagem) {
                    console.log('=== MOSTRAR ERRO CADASTRO ===');
                    console.log('Campo ID:', campoId);
                    console.log('Mensagem:', mensagem);

                    const campo = document.getElementById(campoId);
                    let erroElement;

                    // Mapear IDs dos campos para IDs dos elementos de erro
                    const errorMap = {
                        'cadastroNome': 'nome-error',
                        'cadastroEmail': 'email-error',
                        'cadastroTelefone': 'telefone-error',
                        'cadastroCpf': 'cpf-error',
                        'cadastroSenha': 'senha-error',
                        'cadastroSenhaConfirm': 'senha-confirm-error',
                        'aceiteRegulamento': 'aceite-error'
                    };

                    erroElement = document.getElementById(errorMap[campoId]);

                    console.log('Campo encontrado:', campo);
                    console.log('Elemento de erro encontrado:', erroElement);
                    console.log('ID do elemento de erro:', errorMap[campoId]);

                    if (campo && erroElement) {
                        campo.classList.add('is-invalid');
                        erroElement.textContent = mensagem;
                        erroElement.style.display = 'block';
                        console.log('Erro aplicado com sucesso!');
            } else {
                        console.log('ERRO: Campo ou elemento de erro não encontrado!');
                    }
                    console.log('=== FIM MOSTRAR ERRO CADASTRO ===');
                };

                // Função para limpar todas as mensagens de erro do cadastro
                window.limparMensagensErroCadastro = function() {
                    const campos = ['cadastroNome', 'cadastroEmail', 'cadastroTelefone', 'cadastroCpf', 'cadastroSenha', 'cadastroSenhaConfirm', 'aceiteRegulamento'];

                    campos.forEach(campoId => {
                        const campo = document.getElementById(campoId);
                        const errorMap = {
                            'cadastroNome': 'nome-error',
                            'cadastroEmail': 'email-error',
                            'cadastroTelefone': 'telefone-error',
                            'cadastroCpf': 'cpf-error',
                            'cadastroSenha': 'senha-error',
                            'cadastroSenhaConfirm': 'senha-confirm-error',
                            'aceiteRegulamento': 'aceite-error'
                        };

                        const erroElement = document.getElementById(errorMap[campoId]);

                        if (campo && erroElement) {
                            campo.classList.remove('is-invalid');
                            erroElement.textContent = '';
                            erroElement.style.display = 'none';
                        }
                    });
                };

                // Função para validar email
                window.isValidEmail = function(email) {
                    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                    return emailRegex.test(email);
                };

                // Adicionar eventos para limpar erros quando o usuário digitar
                const camposCadastro = ['cadastroNome', 'cadastroEmail', 'cadastroTelefone', 'cadastroCpf', 'cadastroSenha', 'cadastroSenhaConfirm'];
                camposCadastro.forEach(campoId => {
                    const campo = document.getElementById(campoId);
                    if (campo) {
                        campo.addEventListener('input', function() {
                            const errorMap = {
                                'cadastroNome': 'nome-error',
                                'cadastroEmail': 'email-error',
                                'cadastroTelefone': 'telefone-error',
                                'cadastroCpf': 'cpf-error',
                                'cadastroSenha': 'senha-error',
                                'cadastroSenhaConfirm': 'senha-confirm-error'
                            };

                            const erroElement = document.getElementById(errorMap[campoId]);
                            if (erroElement) {
                                campo.classList.remove('is-invalid');
                                erroElement.style.display = 'none';
                            }
                        });
                        
                        // Validação em tempo real para telefone
                        if (campoId === 'cadastroTelefone') {
                            campo.addEventListener('blur', function() {
                                if (!validarTelefoneInternacional(this.value, true)) {
                                    const apenasDigitos = this.value.replace(/\D/g, '');
                                    if (apenasDigitos.length < 8) {
                                        mostrarErroCadastro('cadastroTelefone', 'O telefone está incompleto. Por favor, digite um telefone válido.');
                                    } else {
                                        mostrarErroCadastro('cadastroTelefone', 'Telefone é obrigatório');
                                    }
                                } else {
                                    campo.classList.remove('is-invalid');
                                    campo.classList.add('is-valid');
                                    const erroElement = document.getElementById('telefone-error');
                                    if (erroElement) {
                                        erroElement.style.display = 'none';
                                    }
                                }
                            });
                        }
                    }
                });

                // Evento para checkbox de aceite
                const aceiteCheckbox = document.getElementById('aceiteRegulamento');
                if (aceiteCheckbox) {
                    aceiteCheckbox.addEventListener('change', function() {
                        const erroElement = document.getElementById('aceite-error');
                        if (erroElement) {
                            aceiteCheckbox.classList.remove('is-invalid');
                            erroElement.style.display = 'none';
                        }
                    });
                }

                // Configurar máscaras para CPF e telefone
                const cpfInput = document.getElementById('cadastroCpf');
                if (cpfInput) {
                    cpfInput.addEventListener('input', function(e) {
            let value = e.target.value.replace(/\D/g, '');

                        // Aplicar máscara do CPF: 000.000.000-00
                        if (value.length > 3) {
                            value = value.replace(/^(\d{3})(\d)/, '$1.$2');
                        }
                        if (value.length > 7) {
                            value = value.replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3');
                        }
                        if (value.length > 11) {
                            value = value.replace(/^(\d{3})\.(\d{3})\.(\d{3})(\d)/, '$1.$2.$3-$4');
                        }

            e.target.value = value;
        });
                }

                // Campo de telefone será inicializado automaticamente pelo script de telefone internacional

                console.log('Formulário de cadastro configurado');
            }

            // Teste adicional imediato
            setTimeout(function() {
                console.log('=== TESTE TIMEOUT ===');
                const btn = document.getElementById('btnComprarFinal');
                console.log('Botão encontrado no timeout:', btn);
                if (btn) {
                    console.log('Adicionando listener no timeout');
                    btn.onclick = handleComprarClick;
                }
            }, 1000);
        });
    </script>

    <!-- Modal de Login -->
    <div class="modal fade" id="modalLogin" tabindex="-1" aria-labelledby="modalLoginLabel" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content">
                <div class="modal-header bg-primary text-white">
                    <h5 class="modal-title" id="modalLoginLabel">
                        <i class="fas fa-sign-in-alt me-2"></i>Fazer Login
                    </h5>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body">
                    <form id="formLogin">
                        @csrf
                        <div class="mb-3">
                            <label for="loginEmail" class="form-label">E-mail ou Telefone</label>
                            <input type="text" class="form-control" id="loginEmail" placeholder="Digite seu e-mail ou telefone" required>
                        </div>
                        <div class="mb-3">
                            <label for="loginSenha" class="form-label">Senha</label>
                            <div class="input-group">
                            <input type="password" class="form-control" id="loginSenha" required>
                                <button class="btn btn-outline-secondary" type="button" id="toggleSenha" onclick="togglePasswordVisibility()">
                                    <i class="fas fa-eye" id="senhaIcon"></i>
                                </button>
                            </div>
                        </div>
                        <div class="mb-3 form-check">
                            <input type="checkbox" class="form-check-input" id="lembrarLogin">
                            <label class="form-check-label" for="lembrarLogin">
                                Lembrar de mim
                            </label>
                        </div>
                        <div class="d-grid gap-2">
                            <button type="submit" class="btn btn-primary" id="btnEntrar" disabled>
                                <i class="fas fa-sign-in-alt me-2"></i>Entrar
                            </button>
                        </div>
                    </form>
                    <hr>
                    <div class="text-center">
                        <p class="mb-2">Não tem uma conta?</p>
                        <button type="button" class="btn btn-outline-primary btn-sm" onclick="abrirModalCadastro()">
                            <i class="fas fa-user-plus me-1"></i>Cadastrar-se
                        </button>
                    </div>
                    <div class="text-center mt-2">
                        <button type="button" class="btn btn-link btn-sm" onclick="abrirModalRecuperarSenha()">
                            <i class="fas fa-key me-1"></i>Esqueci minha senha
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- Modal de Cadastro -->
    <div class="modal fade" id="modalCadastro" tabindex="-1" aria-labelledby="modalCadastroLabel" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered modal-lg">
            <div class="modal-content">
                <div class="modal-header bg-success text-white">
                    <h5 class="modal-title" id="modalCadastroLabel">
                        <i class="fas fa-user-plus me-2"></i>Cadastrar-se
                    </h5>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body">
                    <form id="formCadastro" enctype="multipart/form-data">
                        <div class="row">
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label for="cadastroNome" class="form-label">Nome Completo *</label>
                                    <input type="text" class="form-control" id="cadastroNome">
                                    <div class="invalid-feedback" id="nome-error"></div>
                                </div>
                            </div>
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label for="cadastroEmail" class="form-label">E-mail *</label>
                                    <input type="text" class="form-control" id="cadastroEmail">
                                    <div class="invalid-feedback" id="email-error"></div>
                                </div>
                            </div>
                        </div>
                        <div class="row">
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label for="cadastroTelefone" class="form-label">Telefone *</label>
                                    <div class="phone-group form-control" id="phone-wrap-cadastroTelefone" style="display: flex; align-items: center; gap: 8px; padding: 0.375rem 0.75rem;">
                                        <div style="position: relative; flex-shrink: 0;">
                                            <button type="button" id="countrySelector-cadastroTelefone" class="btn btn-light" style="display:flex; align-items:center; gap:8px; border: none; padding: 4px 8px;">
                                                <img id="countryFlag-cadastroTelefone" src="{{ asset('images/flags/br.svg') }}" alt="br" width="24" style="border-radius:3px; height:auto;">
                                                <span id="countryCode-cadastroTelefone">+55</span>
                                                <span>▼</span>
                                            </button>
                                            <div id="countryDropdown-cadastroTelefone" style="position:absolute; top:100%; left:0; width: 320px; max-width: 90vw; max-height: 300px; overflow-y: auto; background:#fff; border:1px solid #ced4da; border-radius:.5rem; box-shadow:0 4px 10px rgba(0,0,0,.1); display:none; z-index: 9999;">
                                                <input type="text" id="countrySearch-cadastroTelefone" placeholder="Buscar país..." style="width:100%; padding:8px; border:none; border-bottom:1px solid #eee; outline:none;">
                                                <div id="countryList-cadastroTelefone" style="max-height:250px; overflow-y:auto;"></div>
                                            </div>
                                        </div>
                                        <input type="tel" id="cadastroTelefone" name="telefone" class="form-control" style="flex: 1; border: none; outline: none; padding: 0;">
                                    </div>
                                    <div class="invalid-feedback" id="telefone-error"></div>
                                </div>
                            </div>
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label for="cadastroCpf" class="form-label">CPF *</label>
                                    <input type="text" class="form-control" id="cadastroCpf" maxlength="14">
                                    <div class="invalid-feedback" id="cpf-error"></div>
                                </div>
                            </div>
                        </div>
                        <div class="row">
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label for="cadastroSenha" class="form-label">Senha *</label>
                                    <div class="input-group">
                                        <input type="password" class="form-control" id="cadastroSenha" maxlength="15">
                                        <button class="btn btn-outline-secondary" type="button" id="toggleCadastroSenha" onclick="toggleCadastroSenhaVisibility()">
                                            <i class="fas fa-eye" id="cadastroSenhaIcon"></i>
                                        </button>
                                    </div>
                                    <div class="invalid-feedback" id="senha-error"></div>
                                </div>
                            </div>
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label for="cadastroSenhaConfirm" class="form-label">Confirmação de Senha *</label>
                                    <div class="input-group">
                                        <input type="password" class="form-control" id="cadastroSenhaConfirm" maxlength="15">
                                        <button class="btn btn-outline-secondary" type="button" id="toggleCadastroSenhaConfirm" onclick="toggleCadastroSenhaConfirmVisibility()">
                                            <i class="fas fa-eye" id="cadastroSenhaConfirmIcon"></i>
                                        </button>
                                    </div>
                                    <div class="invalid-feedback" id="senha-confirm-error"></div>
                                </div>
                            </div>
                        </div>
                        <div class="mb-3">
                            <label for="cadastroFoto" class="form-label">Foto</label>
                            <div class="d-flex align-items-center" id="divCampoFotoCadastro" style="border: 1px solid #ddd; border-radius: 10px; padding: 20px; background: #fafafa;">
                                <div class="me-3">
                                    <img id="previewCadastroFoto" src="" alt="Preview" style="width: 60px; height: 60px; border-radius: 50%; object-fit: cover; border: 2px solid #ddd; display: none;">
                                    <div id="placeholderCadastroFoto" style="width: 60px; height: 60px; border-radius: 50%; background: #f8f9fa; border: 2px solid #ddd; display: flex; align-items: center; justify-content: center;">
                                        <i class="fas fa-camera text-muted"></i>
                                    </div>
                                </div>
                                <div class="flex-grow-1">
                                    <button type="button" class="btn btn-outline-secondary btn-sm" onclick="alterarFotoCadastro()">
                                        <i class="fas fa-camera me-1"></i>Escolher Foto
                                    </button>
                                    <input type="file" class="form-control d-none" id="cadastroFoto" accept="image/*" onchange="processarFotoCadastro(this)">
                                    <div class="form-text">Formatos aceitos: JPG, PNG, GIF (máximo 20MB)</div>
                                </div>
                            </div>
                        </div>
                        <div class="mb-3 form-check">
                            <input type="checkbox" class="form-check-input" id="aceiteRegulamento">
                            <label class="form-check-label" for="aceiteRegulamento">
                                <i class="fas fa-info-circle text-primary me-2"></i>Aceito o <a href="{{ route('rifas.termos-uso') }}" target="_blank" style="text-decoration: none;">regulamento</a> e <a href="{{ route('rifas.politica-privacidade') }}" target="_blank" style="text-decoration: none;">política de privacidade</a>
                            </label>
                            <div class="invalid-feedback" id="aceite-error"></div>
                        </div>
                        <div class="d-grid gap-2">
                            <button type="button" class="btn btn-outline-info btn-sm mb-2" onclick="gerarDadosFake()" title="Preencher formulário com dados de teste">
                                <i class="fas fa-magic me-2"></i>Gerar Dados de Teste
                            </button>
                            <button type="submit" class="btn btn-success">
                                <i class="fas fa-user-plus me-2"></i>Cadastrar
                            </button>
                        </div>
                    </form>
                    <hr>
                    <div class="text-center">
                        <p class="mb-2">Já tem uma conta?</p>
                        <button type="button" class="btn btn-outline-primary btn-sm" onclick="abrirModalLoginDoCadastro()">
                            <i class="fas fa-sign-in-alt me-1"></i>Fazer Login
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- Modal de Recuperar Senha -->
    <div class="modal fade" id="modalRecuperarSenha" tabindex="-1" aria-labelledby="modalRecuperarSenhaLabel" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content">
                <div class="modal-header bg-warning text-dark">
                    <h5 class="modal-title" id="modalRecuperarSenhaLabel">
                        <i class="fas fa-key me-2"></i>Recuperar Senha
                    </h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body">
                    <form id="formRecuperarSenha">
                        <div class="mb-3">
                            <label for="recuperarEmail" class="form-label">E-mail</label>
                            <input type="email" class="form-control" id="recuperarEmail" required>
                            <div class="form-text">Enviaremos um link para redefinir sua senha</div>
                        </div>
                        <div class="d-grid gap-2">
                            <button type="submit" class="btn btn-warning">
                                <i class="fas fa-paper-plane me-2"></i>Enviar Link
                            </button>
                        </div>
                    </form>
                    <hr>
                    <div class="text-center">
                        <button type="button" class="btn btn-link btn-sm" onclick="abrirModalLogin()">
                            <i class="fas fa-arrow-left me-1"></i>Voltar ao Login
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- Modal de Endereço -->
    <div class="modal fade" id="modalEndereco" tabindex="-1" aria-labelledby="modalEnderecoLabel" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered modal-lg">
            <div class="modal-content">
                <div class="modal-header bg-info text-white">
                    <h5 class="modal-title" id="modalEnderecoLabel">
                        <i class="fas fa-map-marker-alt me-2"></i>Cadastrar Endereço de Entrega
                    </h5>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body">
                    <form id="formEndereco">
                        <div class="row">
                            <div class="col-md-4">
                                <div class="mb-3">
                                    <label for="enderecoCep" class="form-label">CEP</label>
                                    <input type="text" class="form-control" id="enderecoCep" placeholder="00000-000" maxlength="9">
                                    <div class="invalid-feedback" id="cep-error"></div>
                                </div>
                            </div>
                            <div class="col-md-8">
                                <div class="mb-3">
                                    <label for="enderecoLogradouro" class="form-label">Logradouro</label>
                                    <input type="text" class="form-control" id="enderecoLogradouro" placeholder="Rua, Avenida, etc.">
                                    <div class="invalid-feedback" id="logradouro-error"></div>
                                </div>
                            </div>
                        </div>

                        <div class="row">
                            <div class="col-md-3">
                                <div class="mb-3">
                                    <label for="enderecoNumero" class="form-label">Número</label>
                                    <input type="text" class="form-control" id="enderecoNumero" placeholder="123">
                                    <div class="invalid-feedback" id="numero-error"></div>
                                </div>
                            </div>
                            <div class="col-md-4">
                                <div class="mb-3">
                                    <label for="enderecoComplemento" class="form-label">Complemento</label>
                                    <input type="text" class="form-control" id="enderecoComplemento" placeholder="Apto, Casa, etc.">
                                    <div class="invalid-feedback" id="complemento-error"></div>
                                </div>
                            </div>
                            <div class="col-md-5">
                                <div class="mb-3">
                                    <label for="enderecoBairro" class="form-label">Bairro</label>
                                    <input type="text" class="form-control" id="enderecoBairro">
                                    <div class="invalid-feedback" id="bairro-error"></div>
                                </div>
                            </div>
                        </div>

                        <div class="row">
                            <div class="col-md-8">
                                <div class="mb-3">
                                    <label for="enderecoCidade" class="form-label">Cidade</label>
                                    <input type="text" class="form-control" id="enderecoCidade">
                                    <div class="invalid-feedback" id="cidade-error"></div>
                                </div>
                            </div>
                            <div class="col-md-4">
                                <div class="mb-3">
                                    <label for="enderecoUf" class="form-label">UF</label>
                                    <select class="form-select" id="enderecoUf">
                                        <option value="">Selecione</option>
                                        <option value="AC">AC</option>
                                        <option value="AL">AL</option>
                                        <option value="AP">AP</option>
                                        <option value="AM">AM</option>
                                        <option value="BA">BA</option>
                                        <option value="CE">CE</option>
                                        <option value="DF">DF</option>
                                        <option value="ES">ES</option>
                                        <option value="GO">GO</option>
                                        <option value="MA">MA</option>
                                        <option value="MT">MT</option>
                                        <option value="MS">MS</option>
                                        <option value="MG">MG</option>
                                        <option value="PA">PA</option>
                                        <option value="PB">PB</option>
                                        <option value="PR">PR</option>
                                        <option value="PE">PE</option>
                                        <option value="PI">PI</option>
                                        <option value="RJ">RJ</option>
                                        <option value="RN">RN</option>
                                        <option value="RS">RS</option>
                                        <option value="RO">RO</option>
                                        <option value="RR">RR</option>
                                        <option value="SC">SC</option>
                                        <option value="SP">SP</option>
                                        <option value="SE">SE</option>
                                        <option value="TO">TO</option>
                                    </select>
                                    <div class="invalid-feedback" id="uf-error"></div>
                                </div>
                            </div>
                        </div>

                        <div class="mb-3">
                            <label for="enderecoReferencia" class="form-label">Ponto de Referência</label>
                            <textarea class="form-control" id="enderecoReferencia" rows="2" placeholder="Próximo ao shopping, em frente à escola, etc."></textarea>
                            <div class="invalid-feedback" id="referencia-error"></div>
                        </div>

                        <div class="d-grid gap-2">
                            <button type="submit" class="btn btn-info">
                                <i class="fas fa-save me-2"></i>Salvar Endereço
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    </div>

    <!-- Modal de Pagamento PIX -->
    <div class="modal fade" id="modalPagamentoPix" tabindex="-1" aria-labelledby="modalPagamentoPixLabel" aria-hidden="true"
         data-bs-backdrop="static" data-bs-keyboard="false" style="z-index: 9999;">
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content">
                <div class="modal-header" style="background: linear-gradient(135deg, #5e73e8 0%, #8f53fb 100%); border-bottom: none;">
                    <h5 class="modal-title text-white" id="modalPagamentoPixLabel" style="font-size: 1.5rem; font-weight: 700;">
                        <i class="fas fa-qrcode me-2"></i>
                        Pagamento via PIX
                    </h5>
                </div>
                <div class="modal-body text-center">
                    <!-- Processando -->
                    <div id="pix-processando">
                        <div class="spinner-border text-primary mb-3" role="status">
                            <span class="visually-hidden">Processando pagamento...</span>
                        </div>
                        <h5 class="mb-3">Processando seu pagamento</h5>
                        <div class="progress mb-3">
                            <div class="progress-bar progress-bar-striped progress-bar-animated" id="pix-progresso"
                                 role="progressbar" style="width: 25%" aria-valuenow="25" aria-valuemin="0"
                                 aria-valuemax="100"></div>
                        </div>
                        <p id="pix-status" class="mb-3">Conectando ao PagBank...</p>
                        <p id="pix-mensagem" class="text-muted small">Aguarde enquanto processamos sua transação. Não feche esta janela.</p>
                    </div>

                    <!-- QR Code -->
                    <div id="pix-qrcode" style="display: none;">
                        <div class="mb-3">
                            <h5 class="text-success mb-3">
                                <i class="fas fa-check-circle me-2"></i>
                                QR Code PIX Gerado!
                            </h5>
                            <div id="qrcode-container" class="mb-3">
                                <!-- QR Code será inserido aqui -->
                            </div>
                            <p class="text-muted">Escaneie o QR Code com seu aplicativo de pagamento</p>
                        </div>

                        <!-- Código PIX -->
                        <div class="mb-3">
                            <label class="form-label">Código PIX:</label>
                            <div class="input-group">
                                <input type="text" id="pix-code" class="form-control" readonly>
                                <button class="btn btn-outline-secondary" type="button" id="btn-copiar-pix">
                                    <i class="fas fa-copy"></i> Copiar
                                </button>
                            </div>
                        </div>

                        <!-- Cronômetro -->
                        <div id="pix-cronometro" class="mb-3">
                            <div class="row text-center">
                                <div class="col-4">
                                    <div class="cronometro-item">
                                        <div class="cronometro-circle" id="minutos-circle">
                                            <span id="minutos-pix">15</span>
                                        </div>
                                        <small class="text-muted">Minutos</small>
                                    </div>
                                </div>
                                <div class="col-4">
                                    <div class="cronometro-item">
                                        <div class="cronometro-circle" id="segundos-circle">
                                            <span id="segundos-pix">00</span>
                                        </div>
                                        <small class="text-muted">Segundos</small>
                                    </div>
                                </div>
                                <div class="col-4">
                                    <div class="cronometro-item">
                                        <div class="cronometro-circle" id="milesimos-circle">
                                            <span id="milesimos-pix">00</span>
                                        </div>
                                        <small class="text-muted">Centésimos</small>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Status do pagamento -->
                        <div id="pix-status-pagamento" class="alert alert-warning">
                            <i class="fas fa-clock me-2"></i>
                            Aguardando pagamento...
                        </div>

                        @if(!app()->environment('production'))
                        <!-- Botão de simulação (apenas em desenvolvimento) -->
                        <div id="pix-simulacao" class="text-center mt-3" style="display: none; z-index: 99999 !important; position: relative !important;">
                            <button type="button" class="btn btn-outline-success btn-sm" id="btn-simular-pix" style="z-index: 99999 !important; position: relative !important;">
                                <i class="fas fa-play me-2"></i>
                                Simular Pagamento PIX
                            </button>
                            <small class="d-block text-muted mt-2" style="z-index: 99999 !important; position: relative !important;">
                                <i class="fas fa-info-circle me-1"></i>
                                Apenas para testes em desenvolvimento
                            </small>
                        </div>
                        @endif
                    </div>

                    <!-- Sucesso -->
                    <div id="pix-sucesso" style="display: none;">
                        <div class="text-center">
                            <i class="fas fa-check-circle text-success" style="font-size: 4rem;"></i>
                            <h4 class="text-success mt-3">Pagamento Confirmado!</h4>
                            <p class="text-muted">Seus números foram adquiridos com sucesso.</p>
                        </div>
                    </div>

                    <!-- Erro -->
                    <div id="pix-erro" style="display: none;">
                        <div class="text-center">
                            <i class="fas fa-exclamation-triangle text-danger" style="font-size: 4rem;"></i>
                            <h4 class="text-danger mt-3">Erro no Pagamento</h4>
                            <p class="text-muted" id="pix-erro-mensagem">Ocorreu um erro ao processar o pagamento.</p>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" data-bs-dismiss="modal" id="btn-fechar-pix">Fechar</button>
                </div>
            </div>
        </div>
    </div>

    <!-- Modal Presentear Número -->
    <div class="modal fade" id="modalPresentearNumero" tabindex="-1" aria-labelledby="modalPresentearNumeroLabel" aria-hidden="true" data-bs-backdrop="true" data-bs-keyboard="false" style="z-index: 10050;">
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content">
                <div class="modal-header bg-danger text-white">
                    <h5 class="modal-title" id="modalPresentearNumeroLabel">
                        <i class="fas fa-gift me-2"></i>Presentear Número
                    </h5>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close" onclick="fecharModalPresentear()"></button>
                </div>
                <div class="modal-body">
                    <div class="alert alert-info mb-3" style="font-size: 0.9rem;">
                        <i class="fas fa-info-circle me-2"></i>
                        <strong>Informação:</strong> Os dados do presenteado são obrigatórios e serão usados para contato em caso de premiação.
                    </div>
                    
                    <div class="mb-3 text-center">
                        <span class="badge bg-primary" style="font-size: 1.2rem; padding: 10px 20px;">
                            Número(s): <span id="numerosPresentear"></span>
                        </span>
                    </div>
                    
                    <!-- Seleção de Presenteado -->
                    <div class="mb-3">
                        <label for="selecionarPresenteado" class="form-label">
                            Escolher Presenteado <span class="text-muted">(opcional)</span>
                        </label>
                        <select class="form-select" id="selecionarPresenteado" style="border-radius: 8px;">
                            <option value="">Novo presenteado...</option>
                        </select>
                        <small class="text-muted d-block mt-1">
                            Selecione um presenteado que já recebeu números seus, ou preencha os dados abaixo para um novo presenteado.
                        </small>
                    </div>
                    
                    <!-- Seção compacta para presenteado selecionado (somente leitura) -->
                    <div id="presenteadoSelecionadoInfo" class="mb-3" style="display: none;">
                        <div class="card" style="background: #f8f9fa; border: 1px solid #dee2e6; border-radius: 8px; padding: 12px;">
                            <div class="d-flex align-items-center gap-3">
                                <div id="fotoPresenteadoSelecionado" style="width: 50px; height: 50px; border-radius: 50%; overflow: hidden; background: #ddd; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                                    <img id="imgFotoPresenteadoSelecionado" src="" alt="Foto" style="width: 100%; height: 100%; object-fit: cover; display: none;">
                                    <i class="fas fa-user" style="color: #6c757d; font-size: 24px;"></i>
                                </div>
                                <div style="flex: 1; min-width: 0;">
                                    <div style="font-weight: 600; color: #212529; margin-bottom: 4px; font-size: 0.95rem;" id="nomePresenteadoSelecionado"></div>
                                    <div style="font-size: 0.85rem; color: #6c757d; margin-bottom: 2px;" id="emailPresenteadoSelecionado"></div>
                                    <div style="font-size: 0.85rem; color: #6c757d;" id="telefonePresenteadoSelecionado"></div>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <!-- Campos editáveis (apenas quando "Novo presenteado..." está selecionado) -->
                    <div id="camposNovoPresenteado">
                        <!-- Campo de Foto -->
                        <div class="mb-3">
                            <label class="form-label">
                                Foto do Presenteado <span class="text-muted">(opcional)</span>
                            </label>
                            <div class="text-center mb-2">
                                <div id="previewFotoPresenteado" style="display: none; margin-bottom: 10px;">
                                    <img id="imgFotoPresenteado" src="" alt="Preview" style="width: 150px; height: 150px; object-fit: cover; border-radius: 50%; border: 3px solid #dc3545;">
                                </div>
                                <input type="file" 
                                       class="form-control" 
                                       id="fotoPresenteado" 
                                       name="foto_presenteado"
                                       accept="image/*"
                                       style="display: none;">
                                <button type="button" class="btn btn-outline-secondary" onclick="document.getElementById('fotoPresenteado').click()">
                                    <i class="fas fa-camera me-2"></i>Escolher Foto
                                </button>
                                <button type="button" class="btn btn-outline-danger" id="btnRemoverFotoPresenteado" style="display: none; margin-left: 10px;" onclick="removerFotoPresenteado()">
                                    <i class="fas fa-trash me-2"></i>Remover
                                </button>
                            </div>
                        </div>
                        
                        <div class="mb-3">
                            <label for="presenteado_nome_modal" class="form-label">
                                Nome do Presenteado <span class="text-danger">*</span>
                            </label>
                            <input type="text" 
                                   class="form-control" 
                                   id="presenteado_nome_modal" 
                                   placeholder="Nome completo do presenteado"
                                   style="border-radius: 8px;">
                            <div class="invalid-feedback" id="presenteado_nome_error"></div>
                        </div>
                        
                        <div class="mb-3">
                            <label for="presenteado_email_modal" class="form-label">
                                E-mail do Presenteado <span class="text-danger">*</span>
                            </label>
                            <input type="email" 
                                   class="form-control" 
                                   id="presenteado_email_modal"
                                   placeholder="email@exemplo.com"
                                   style="border-radius: 8px;">
                            <div class="invalid-feedback" id="presenteado_email_error"></div>
                        </div>
                        
                        <div class="mb-2">
                            <label for="presenteado_telefone_modal" class="form-label">
                                Telefone do Presenteado <span class="text-danger">*</span>
                            </label>
                            <div class="phone-group form-control" id="phone-wrap-presenteado_telefone_modal" style="display: flex; align-items: center; gap: 8px; padding: 0.375rem 0.75rem;">
                                <div style="position: relative; flex-shrink: 0;">
                                    <button type="button" id="countrySelector-presenteado_telefone_modal" class="btn btn-light" style="display:flex; align-items:center; gap:8px; border: none; padding: 4px 8px;">
                                        <img id="countryFlag-presenteado_telefone_modal" src="{{ asset('images/flags/br.svg') }}" alt="br" width="24" style="border-radius:3px; height:auto;">
                                        <span id="countryCode-presenteado_telefone_modal">+55</span>
                                        <span>▼</span>
                                    </button>
                                    <div id="countryDropdown-presenteado_telefone_modal" style="position:absolute; top:100%; left:0; width: 320px; max-width: 90vw; max-height: 300px; overflow-y: auto; background:#fff; border:1px solid #ced4da; border-radius:.5rem; box-shadow:0 4px 10px rgba(0,0,0,.1); display:none; z-index: 9999;">
                                        <input type="text" id="countrySearch-presenteado_telefone_modal" placeholder="Buscar país..." style="width:100%; padding:8px; border:none; border-bottom:1px solid #eee; outline:none;">
                                        <div id="countryList-presenteado_telefone_modal" style="max-height:250px; overflow-y:auto;"></div>
                                    </div>
                                </div>
                                <input type="tel" id="presenteado_telefone_modal" name="presenteado_telefone" class="form-control" style="flex: 1; border: none; outline: none; padding: 0;">
                            </div>
                            <div class="invalid-feedback" id="presenteado_telefone_error"></div>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" onclick="fecharModalPresentear()">Cancelar</button>
                    <button type="button" class="btn btn-danger" id="btnConfirmarPresente">
                        <i class="fas fa-gift me-2"></i>Confirmar Presente
                    </button>
                </div>
            </div>
        </div>
    </div>

    <!-- Modal Meus Números -->
    <div class="modal fade" id="modalMeusNumeros" tabindex="-1" aria-labelledby="modalMeusNumerosLabel" aria-hidden="true" style="z-index: 10000;">
        <div class="modal-dialog modal-dialog-centered modal-lg">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title" id="modalMeusNumerosLabel">
                        <i class="fas fa-history me-2"></i>Meus Números
                    </h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body">
                    <!-- Carrinho de Doação -->
                    <div id="carrinhoDoacao" class="mb-4" style="display: none;">
                        <div class="card shadow-lg" style="border: 1px solid #e0e0e0; border-radius: 12px; overflow: hidden; background: white; position: relative;">
                            <!-- Background decorativo posicionado à direita -->
                            <div style="position: absolute; top: 0; right: 0; width: 350px; height: 100%; background-image: url('{{ asset('images/backdoacao.png') }}'); background-size: contain; background-position: right center; background-repeat: no-repeat; opacity: 0.3; z-index: 0; pointer-events: none;"></div>
                            
                            <!-- Header do Carrinho -->
                            <div style="background: white; padding: 20px 25px; position: relative; z-index: 1; border-bottom: 1px solid #e0e0e0;">
                                <div class="d-flex justify-content-between align-items-center">
                                    <div class="d-flex align-items-center">
                                        <div style="position: relative; margin-right: 15px;">
                                            <img src="{{ asset('images/iconbartopdoacao.svg') }}" alt="Carrinho de Doação" style="width: 50px; height: 50px;">
                                        </div>
                                        <div>
                                            <h5 class="mb-0" style="font-weight: 700; font-size: 1.4rem; color: #2c3e50; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                                                Carrinho de Doação
                                            </h5>
                                        </div>
                                    </div>
                                    <button type="button" class="btn btn-sm" onclick="limparCarrinhoDoacao()" style="background: #dc3545; border: none; color: white; font-weight: 600; border-radius: 6px; padding: 8px 16px; transition: all 0.3s ease; font-size: 0.8rem;" onmouseover="this.style.background='#c82333';" onmouseout="this.style.background='#dc3545';">
                                        <i class="fas fa-trash me-1"></i>Limpar
                                    </button>
                                </div>
                            </div>
                            
                            <!-- Corpo do Carrinho -->
                            <div style="padding: 30px 25px; position: relative; z-index: 1; min-height: 200px;">
                                <div id="itensCarrinhoDoacao" class="mb-4">
                                    <!-- Itens do carrinho serão inseridos aqui -->
                                </div>
                                
                                <!-- Mensagem quando vazio -->
                                <div id="mensagemCarrinhoVazio" class="text-center py-4" style="display: none;">
                                    <div style="font-size: 64px; margin-bottom: 10px; opacity: 0.3;">🎁</div>
                                    <p class="text-muted mb-0" style="font-size: 0.95rem;">Nenhum número selecionado ainda</p>
                                </div>
                                
                                <div class="d-flex justify-content-end mt-4">
                                    <button type="button" class="btn btn-lg" onclick="finalizarDoacao()" style="background: #dc3545; border: none; color: white; font-weight: 700; padding: 12px 30px; border-radius: 8px; transition: all 0.3s ease; font-size: 0.8rem;" onmouseover="this.style.background='#c82333';" onmouseout="this.style.background='#dc3545';">
                                        <i class="fas fa-gift me-2"></i>Finalizar Doação
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <style>
                        @keyframes pulse {
                            0%, 100% { transform: scale(1); }
                            50% { transform: scale(1.05); }
                        }
                    </style>
                    
                    <div id="modalListaCompras">
                        <p class="text-muted text-center">Carregando suas compras...</p>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Fechar</button>
                </div>
            </div>
        </div>
    </div>

    <!-- Lightbox Galeria Produto -->
    @if($rifa->galeriaProduto->count() > 0)
    <div class="modal fade" id="lightboxGaleria" tabindex="-1" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered modal-fullscreen-md-down">
            <div class="modal-content" style="background: {{ $rifa->modal_title_bg_color ?? '#667eea' }};">
                <div class="modal-header border-0 text-white">
                    <h5 class="modal-title"><i class="fas fa-images me-2"></i>{{ $rifa->title_galeria_produto ?? 'Galeria do Produto' }}</h5>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body position-relative p-0">
                    <div id="carouselGaleria" class="carousel slide" data-bs-interval="false" data-touch="true">
                        <div class="carousel-inner" id="carouselInner">
                            @foreach($rifa->galeriaProduto as $item)
                                @if($item->isImagem())
                                <div class="carousel-item {{ $loop->first ? 'active' : '' }}">
                                    <img src="{{ $item->url }}" class="d-block w-100" style="max-height: 90vh; object-fit: contain;" alt="Produto {{ $loop->index + 1 }}">
                                </div>
                                @endif
                            @endforeach
                        </div>
                        <button class="carousel-control-prev" type="button" data-bs-target="#carouselGaleria" data-bs-slide="prev">
                            <span class="carousel-control-prev-icon" aria-hidden="true"></span>
                            <span class="visually-hidden">Previous</span>
                        </button>
                        <button class="carousel-control-next" type="button" data-bs-target="#carouselGaleria" data-bs-slide="next">
                            <span class="carousel-control-next-icon" aria-hidden="true"></span>
                            <span class="visually-hidden">Next</span>
                        </button>
                    </div>
                </div>
                <div class="modal-footer border-0 text-white">
                    <span id="lightboxCounter" class="me-auto"></span>
                    <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Fechar</button>
                </div>
            </div>
        </div>
    </div>
    @endif

    <!-- Lightbox Galeria Problema -->
    @if($rifa->galeriaProblema->count() > 0)
    <div class="modal fade" id="lightboxGaleriaProblema" tabindex="-1" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered modal-fullscreen-md-down">
            <div class="modal-content" style="background: {{ $rifa->modal_title_bg_color ?? '#667eea' }};">
                <div class="modal-header border-0 text-white">
                    <h5 class="modal-title"><i class="fas fa-heart me-2"></i>{{ $rifa->title_galeria_problema ?? 'O que será solucionado' }}</h5>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body position-relative p-0">
                    <div id="carouselGaleriaProblema" class="carousel slide" data-bs-interval="false" data-touch="true">
                        <div class="carousel-inner" id="carouselInnerProblema">
                            @foreach($rifa->galeriaProblema as $item)
                                @if($item->isImagem())
                                <div class="carousel-item {{ $loop->first ? 'active' : '' }}">
                                    <img src="{{ $item->url }}" class="d-block w-100" style="max-height: 90vh; object-fit: contain;" alt="Problema {{ $loop->index + 1 }}">
                                </div>
                                @endif
                            @endforeach
                        </div>
                        <button class="carousel-control-prev" type="button" data-bs-target="#carouselGaleriaProblema" data-bs-slide="prev">
                            <span class="carousel-control-prev-icon" aria-hidden="true"></span>
                            <span class="visually-hidden">Previous</span>
                        </button>
                        <button class="carousel-control-next" type="button" data-bs-target="#carouselGaleriaProblema" data-bs-slide="next">
                            <span class="carousel-control-next-icon" aria-hidden="true"></span>
                            <span class="visually-hidden">Next</span>
                        </button>
                    </div>
                </div>
                <div class="modal-footer border-0 text-white">
                    <span id="lightboxCounterProblema" class="me-auto"></span>
                    <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Fechar</button>
                </div>
            </div>
        </div>
    </div>
    @endif

    <!-- Rodapé Personalizado -->
    @if($rifa->rodape_conteudo)
    <div class="rodape-personalizado" style="background-color: {{ $rifa->rodape_background_color ?? '#f8f9fa' }}; text-align: {{ $rifa->rodape_alinhamento ?? 'left' }};">
        {!! $rifa->rodape_conteudo_processado !!}
    </div>
    @endif

    <!-- Menu Flutuante de Navegação (Mobile apenas) -->
    <div class="floating-nav-menu d-lg-none" id="floatingNavMenu">
        <div class="floating-nav-btn" id="floatingNavBtn" onclick="toggleFloatingNav()">
            <i class="fas fa-th"></i>
        </div>
        <div class="floating-nav-items" id="floatingNavItems">
            <a href="#cardProgresso" class="floating-nav-item" onclick="scrollToCard('cardProgresso')">
                <i class="fas fa-chart-pie"></i>
                <span>Progresso</span>
            </a>
            @if($rifa->galeriaProduto->count() > 0)
            <a href="#cardGaleriaProduto" class="floating-nav-item" onclick="scrollToCard('cardGaleriaProduto')">
                <i class="fas fa-images"></i>
                <span>Produto</span>
            </a>
            @endif
            <a href="#cardNumeros" class="floating-nav-item" onclick="scrollToCard('cardNumeros')">
                <i class="fas fa-ticket-alt"></i>
                <span>Números</span>
            </a>
            @if($rifa->galeriaProblema->count() > 0)
            <a href="#cardOQueSeraSolucionado" class="floating-nav-item" onclick="scrollToCard('cardOQueSeraSolucionado')">
                <i class="fas fa-heart"></i>
                <span>Motivo</span>
            </a>
            @endif
            <a href="#cardAreaParticipante" class="floating-nav-item" onclick="scrollToCard('cardAreaParticipante')">
                <i class="fas fa-user"></i>
                <span>Participante</span>
            </a>
        </div>
    </div>

    <!-- Botões Flutuantes de Contato -->
    @if($rifa->numero_whatsapp || $rifa->email_contato || $rifa->mensagem_agradecimentos)
    <div class="floating-buttons" style="position: fixed; right: 20px; bottom: 20px; z-index: 1000; display: flex; flex-direction: column; gap: 15px;">

        <!-- Botão WhatsApp -->
        @if($rifa->numero_whatsapp)
        <a href="https://wa.me/{{ $rifa->numero_whatsapp }}"
           target="_blank"
           class="floating-btn whatsapp"
           title="Contato WhatsApp"
           style="width: 60px; height: 60px; border-radius: 50%; background: #25D366; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(37, 211, 102, 0.4); transition: all 0.3s ease; border: none; text-decoration: none;">
            <i class="fab fa-whatsapp" style="color: white; font-size: 30px;"></i>
        </a>
        @endif

        <!-- Botão Email -->
        @if($rifa->email_contato)
        <a href="mailto:{{ $rifa->email_contato }}"
           class="floating-btn email"
           title="Enviar Email"
           style="width: 60px; height: 60px; border-radius: 50%; background: #007bff; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(0, 123, 255, 0.4); transition: all 0.3s ease; border: none; text-decoration: none;">
            <i class="fas fa-envelope" style="color: white; font-size: 30px;"></i>
        </a>
        @endif

        <!-- Botão Agradecimentos -->
        @php
            // Em ambiente local, mostrar botão mesmo se mensagem estiver vazia (para testes)
            $mostrarBotaoAgradecimentos = $rifa->mensagem_agradecimentos || (app()->environment('local') && config('app.debug', false));
        @endphp
        @if($mostrarBotaoAgradecimentos)
        <button type="button"
                class="floating-btn thanks"
                onclick="abrirModalAgradecimentos()"
                title="Agradecimentos"
                style="width: 60px; height: 60px; border-radius: 50%; background: #ff9800; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(255, 152, 0, 0.4); transition: all 0.3s ease; border: none; cursor: pointer;">
            <i class="fas fa-heart" style="color: white; font-size: 30px;"></i>
        </button>
        @endif

    </div>
    @endif

    <!-- Modal de CPF -->
    <div class="modal fade" id="modalCPF" tabindex="-1" aria-labelledby="modalCPFLabel" aria-hidden="true" data-bs-backdrop="static" data-bs-keyboard="false" style="z-index: 10060;">
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content" style="border: none; border-radius: 15px;">
                <div class="modal-header" style="background: linear-gradient(135deg, #dc3545 0%, #ee5a6f 100%); color: white; border-radius: 15px 15px 0 0;">
                    <h5 class="modal-title" id="modalCPFLabel">
                        <i class="fas fa-id-card me-2"></i>CPF Obrigatório
                    </h5>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body">
                    <p class="mb-3">
                        Para realizar o pagamento via PIX, é necessário informar seu CPF. Por favor, preencha o campo abaixo:
                    </p>
                    <form id="formCPF">
                        <div class="mb-3">
                            <label for="cpfModal" class="form-label">CPF <span class="text-danger">*</span></label>
                            <input type="text" 
                                   class="form-control" 
                                   id="cpfModal" 
                                   name="cpf" 
                                   required
                                   maxlength="14">
                            <div class="invalid-feedback" id="cpfModalError">
                                Por favor, informe um CPF válido.
                            </div>
                        </div>
                    </form>
                </div>
                <div class="modal-footer border-0">
                    <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
                    <button type="button" class="btn btn-danger" id="btnSalvarCPF">
                        <i class="fas fa-save me-2"></i>Salvar CPF
                    </button>
                </div>
            </div>
        </div>
    </div>

    <!-- Modal de Agradecimentos -->
    @php
        // Em ambiente local, mostrar modal mesmo se mensagem estiver vazia (para testes)
        $mostrarModalAgradecimentos = $rifa->mensagem_agradecimentos || (app()->environment('local') && config('app.debug', false));
        $conteudoAgradecimentos = $rifa->mensagem_agradecimentos ?: '<p class="text-center text-muted">Mensagem de agradecimentos será exibida aqui.</p>';
    @endphp
    @if($mostrarModalAgradecimentos)
    <div class="modal fade" id="modalAgradecimentos" tabindex="-1" aria-labelledby="modalAgradecimentosLabel" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered modal-lg">
            <div class="modal-content" style="border: none; border-radius: 15px;">
                <div class="modal-header" style="background: {{ $rifa->modal_title_bg_color ?? '#667eea' }}; color: white; border-radius: 15px 15px 0 0;">
                    <h5 class="modal-title" id="modalAgradecimentosLabel">
                        <i class="fas fa-heart me-2"></i>Agradecimentos
                    </h5>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body">
                    {!! $conteudoAgradecimentos !!}
                </div>
                <div class="modal-footer border-0">
                    <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Fechar</button>
                </div>
            </div>
        </div>
    </div>
    @endif


        // Função para toggle do menu flutuante
        function toggleFloatingNav() {
            const btn = document.getElementById('floatingNavBtn');
            const items = document.getElementById('floatingNavItems');
            
            btn.classList.toggle('active');
            items.classList.toggle('active');
        }

        // Função para rolar até um card
        function scrollToCard(cardId) {
            const card = document.getElementById(cardId);
            if (card) {
                card.scrollIntoView({ behavior: 'smooth', block: 'start' });
                // Fechar menu após navegação
                setTimeout(() => {
                    document.getElementById('floatingNavBtn').classList.remove('active');
                    document.getElementById('floatingNavItems').classList.remove('active');
                }, 500);
            }
        }

        // Fechar menu ao clicar fora
        document.addEventListener('click', function(event) {
            const menu = document.getElementById('floatingNavMenu');
            const btn = document.getElementById('floatingNavBtn');
            
            if (menu && !menu.contains(event.target)) {
                btn.classList.remove('active');
                document.getElementById('floatingNavItems').classList.remove('active');
            }
        });

        // Event listeners para modal de CPF
        document.addEventListener('DOMContentLoaded', function() {
            const cpfInput = document.getElementById('cpfModal');
            const btnSalvarCPF = document.getElementById('btnSalvarCPF');
            
            if (cpfInput) {
                // Aplicar máscara ao digitar
                cpfInput.addEventListener('input', function() {
                    aplicarMascaraCPF(this);
                });
                
                // Permitir Enter para salvar
                cpfInput.addEventListener('keypress', function(e) {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        if (btnSalvarCPF) {
                            btnSalvarCPF.click();
                        }
                    }
                });
            }
            
            if (btnSalvarCPF) {
                btnSalvarCPF.addEventListener('click', function() {
                    salvarCPF();
                });
            }
        });

    </script>
    
    <!-- Scripts para formato internacional de telefone -->
    <script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>
    <script src="{{ asset('js/countries-data.js') }}?v={{ time() }}"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/jquery.inputmask/5.0.8/jquery.inputmask.min.js"></script>
    
    <script>
        // Aguardar jQuery estar pronto
        (function($) {
            // Alinhamento vertical do DDI e Loader inicial
            ['presenteado_telefone_modal', 'cadastroTelefone'].forEach(id => {
                const btn = document.getElementById('countrySelector-'+id);
                const flag = document.getElementById('countryFlag-'+id);
                if (btn) {
                    btn.style.display = 'flex';
                    btn.style.alignItems = 'center';
                    btn.style.justifyContent = 'center';
                    if (!btn.style.gap) btn.style.gap = '8px';
                }
                if (flag) {
                    let loader = flag.parentNode.querySelector('.ddi-init-loader');
                    if (!loader) {
                        loader = document.createElement('i');
                        loader.className = 'fas fa-circle-notch fa-spin ddi-init-loader';
                        loader.style.fontSize = '16px';
                        loader.style.color = '#BA560D';
                        flag.parentNode.insertBefore(loader, loader.nextSibling || flag);
                        flag.style.display = 'none';
                    }
                }
            });

            // Carregar máscaras de telefone
            let phoneMasksUrl = '{{ asset('js/phone-masks.json') }}';
            fetch(phoneMasksUrl)
                .then(response => response.json())
                .then(data => {
                    window.phoneMasks = data;
                    window.phoneMasksLoaded = true;
                    
                    // Inicializar campos de telefone após carregar máscaras
                    if (window.countriesData && window.initPhone) {
                        setTimeout(() => {
                            window.initPhone('presenteado_telefone_modal');
                            window.initPhone('cadastroTelefone');
                        }, 100);
                    }
                })
                .catch(error => {
                    console.error('Erro ao carregar máscaras de telefone:', error);
                });
            
            // Função initPhone (copiada do contrato de licenciamento)
            function initPhone(id){
                console.log('Inicializando campo de telefone:', id);
                const wrap = document.getElementById('phone-wrap-'+id);
                if(!wrap) {
                    console.warn('Elemento phone-wrap-'+id+' não encontrado');
                    return;
                }
                const btn = document.getElementById('countrySelector-'+id);
                const flag = document.getElementById('countryFlag-'+id);
                const code = document.getElementById('countryCode-'+id);
                const dd  = document.getElementById('countryDropdown-'+id);
                const srch= document.getElementById('countrySearch-'+id);
                const list= document.getElementById('countryList-'+id);
                const input= document.getElementById(id);
                if(!input) {
                    console.warn('Input '+id+' não encontrado');
                    return;
                }
                if(!btn || !flag || !code || !dd || !srch || !list) {
                    console.warn('Elementos do seletor de país não encontrados para', id);
                    return;
                }
                
                let countriesArray = Array.isArray(window.countriesData) ? window.countriesData : Object.values(window.countriesData||{});
                if (!countriesArray || countriesArray.length === 0) {
                    console.warn('Dados de países não carregados');
                    return;
                }
                let countriesData = {};
                countriesArray.forEach(c=>countriesData[c.iso2]=c);
                
                function toInputmaskFormat(maskStr){ return (maskStr||'').replace(/0/g,'9'); }
                
                function applyMask(inputEl, iso){
                    const key = (iso||'').toLowerCase();
                    const raw = window.phoneMasks && window.phoneMasks[key] ? window.phoneMasks[key] : (window.phoneMasks && window.phoneMasks['default'] ? window.phoneMasks['default'] : '');
                    inputEl.setAttribute('placeholder', raw);
                    if (window.jQuery && $.fn.inputmask && raw){
                        try { $(inputEl).inputmask('remove'); } catch(_){ }
                        $(inputEl).val('');
                        $(inputEl).inputmask(toInputmaskFormat(raw), {
                            showMaskOnHover:false, showMaskOnFocus:true, clearIncomplete:false,
                            clearMaskOnLostFocus:false, insertMode:true, autoUnmask:false,
                            jitMasking:true, greedy:false, rightAlign:false
                        });
                    }
                }
                
                function populate(listEl, filter){
                    listEl.innerHTML='';
                    let filtered = countriesArray.filter(c => 
                        !filter || 
                        c.name.toLowerCase().includes(filter.toLowerCase()) ||
                        c.dialCode.includes(filter) ||
                        c.iso2.toLowerCase().includes(filter.toLowerCase())
                    );
                    filtered.forEach(c => {
                        const row = document.createElement('div');
                        row.style.cssText = 'padding:10px 15px; cursor:pointer; display:flex; align-items:center; gap:10px; border-bottom:1px solid #eee;';
                        row.style.cssText += 'transition:background 0.2s;';
                        row.onmouseover = () => row.style.background = '#f8f9fa';
                        row.onmouseout = () => row.style.background = '';
                        row.dataset.iso2 = c.iso2;
                        row.innerHTML = `
                            <img src="${c.flagSvg}" alt="${c.iso2}" width="24" style="border-radius:3px;">
                            <span style="flex:1;">${c.name}</span>
                            <span style="color: #666;">+${c.dialCode}</span>
                        `;
                        listEl.appendChild(row);
                    });
                }
                
                let current='br';
                function select(iso){
                    const c=countriesData[iso]; if(!c) return;
                    current=iso;
                    const isoLower = iso.toLowerCase();
                    input.setAttribute('data-selected-country', isoLower);
                    
                    const loader = flag.parentNode.querySelector('.ddi-init-loader');
                    if (loader) loader.style.display = 'none';
                    flag.style.display = 'inline-block';
                    
                    flag.src=c.flagSvg; flag.alt=iso; code.textContent = `+${c.dialCode}`;
                    dd.style.display='none';
                    try { if ($.fn.inputmask) { $(input).inputmask('remove'); } } catch(_){ }
                    input.value = '';
                    applyMask(input, iso);
                    setTimeout(()=>{ try{ input.focus(); input.selectionStart = input.selectionEnd = input.value.length; }catch(_){ } }, 0);
                }
                btn.addEventListener('click', (e)=>{ 
                    e.preventDefault(); 
                    e.stopPropagation(); 
                    populate(list, srch.value); 
                    dd.style.display = dd.style.display==='block'?'none':'block'; 
                    srch.focus(); 
                });
                document.addEventListener('click', (e)=>{ 
                    if(dd.style.display==='block' && !dd.contains(e.target) && !btn.contains(e.target)) 
                        dd.style.display='none'; 
                });
                list.addEventListener('click', (e)=>{ 
                    const el=e.target.closest('[data-iso2]'); 
                    if(!el) return; 
                    select(el.dataset.iso2); 
                });
                srch.addEventListener('input', ()=>populate(list, srch.value));
                select('br');
                console.log('Campo de telefone inicializado:', id);
            }
            
            // Tornar initPhone global
            window.initPhone = initPhone;
            
            // Função para ajustar dinamicamente o z-index do backdrop
            window.ajustarZIndexBackdrop = function(modalElement) {
                if (!modalElement) return;
                
                // Obter o z-index do modal (pode estar no estilo inline ou no CSS)
                const modalStyle = window.getComputedStyle(modalElement);
                let modalZIndex = parseInt(modalStyle.zIndex) || parseInt(modalElement.style.zIndex) || 1050;
                
                // Se o z-index não foi encontrado, tentar obter do CSS
                if (!modalZIndex || modalZIndex === 0 || isNaN(modalZIndex)) {
                    // Tentar obter do atributo style inline
                    const inlineZIndex = modalElement.style.zIndex;
                    if (inlineZIndex) {
                        modalZIndex = parseInt(inlineZIndex);
                    } else {
                        // Usar z-index padrão do Bootstrap
                        modalZIndex = 1050;
                    }
                }
                
                // Calcular z-index do backdrop (modal - 1)
                const backdropZIndex = modalZIndex - 1;
                
                // Aguardar um pouco para garantir que o backdrop foi criado pelo Bootstrap
                setTimeout(() => {
                    // Encontrar o backdrop correspondente a este modal
                    const backdrops = document.querySelectorAll('.modal-backdrop');
                    if (backdrops.length > 0) {
                        // Pegar o último backdrop (o mais recente, que corresponde ao modal atual)
                        const backdrop = backdrops[backdrops.length - 1];
                        if (backdrop) {
                            // Aplicar z-index com !important usando setProperty
                            backdrop.style.setProperty('z-index', backdropZIndex, 'important');
                            console.log('Z-index do backdrop ajustado:', {
                                modal: modalElement.id,
                                modalZIndex: modalZIndex,
                                backdropZIndex: backdropZIndex
                            });
                        }
                    }
                }, 100);
            };
            
            // Aguardar carregamento completo
            $(document).ready(function() {
                // Aguardar um pouco para garantir que tudo está carregado
                setTimeout(function() {
                    if (window.phoneMasksLoaded && window.countriesData) {
                        initPhone('presenteado_telefone_modal');
                        initPhone('cadastroTelefone');
                    } else {
                        console.warn('Dados não carregados ainda. Tentando novamente...');
                        // Tentar novamente após 1 segundo
                        setTimeout(function() {
                            if (window.phoneMasksLoaded && window.countriesData) {
                                initPhone('presenteado_telefone_modal');
                                initPhone('cadastroTelefone');
                            }
                        }, 1000);
                    }
                }, 500);
                
                // Aplicar ajuste de z-index para todos os modais quando abrirem
                $('.modal').on('shown.bs.modal', function() {
                    window.ajustarZIndexBackdrop(this);
                });
                
                // Inicializar quando modais abrirem
                $('#modalPresentearNumero').on('shown.bs.modal', function() {
                    // Carregar presenteados sempre que o modal for aberto
                    if (typeof window.carregarPresenteados === 'function') {
                        window.carregarPresenteados();
                    }
                    
                    setTimeout(function() {
                        if (window.phoneMasksLoaded && window.countriesData && window.initPhone) {
                            window.initPhone('presenteado_telefone_modal');
                        }
                        
                        // Focar no campo de nome DEPOIS da inicialização do telefone (se os campos editáveis estiverem visíveis)
                        // Usar um delay maior para garantir que qualquer foco do initPhone seja sobrescrito
                        setTimeout(() => {
                            const camposNovoPresenteado = document.getElementById('camposNovoPresenteado');
                            const nomeField = document.getElementById('presenteado_nome_modal');
                            const telefoneField = document.getElementById('presenteado_telefone_modal');
                            
                            if (camposNovoPresenteado && nomeField && camposNovoPresenteado.style.display !== 'none') {
                                // Se o telefone tiver foco, remover e focar no nome
                                if (document.activeElement === telefoneField || document.activeElement === telefoneField?.closest('.phone-group')) {
                                    telefoneField.blur();
                                }
                                nomeField.focus();
                            }
                        }, 150);
                        
                        // O ajuste de z-index do backdrop será feito automaticamente pela função ajustarZIndexBackdrop
                        // que é chamada no evento 'shown.bs.modal' para todos os modais
                    }, 100);
                });
                
                $('#modalCadastro').on('shown.bs.modal', function() {
                    setTimeout(function() {
                        if (window.phoneMasksLoaded && window.countriesData && window.initPhone) {
                            window.initPhone('cadastroTelefone');
                        }
                        
                        // Definir foco no campo Nome Completo após inicializar o telefone
                        setTimeout(function() {
                            const nomeField = document.getElementById('cadastroNome');
                            if (nomeField) {
                                nomeField.focus();
                                // Se o campo de telefone tiver foco, remover o foco dele
                                const telefoneField = document.getElementById('cadastroTelefone');
                                if (telefoneField && document.activeElement === telefoneField) {
                                    telefoneField.blur();
                                }
                            }
                        }, 150);
                    }, 100);
                });
                
                // Validação em tempo real do campo de telefone no cadastro
                const cadastroTelefoneInput = document.getElementById('cadastroTelefone');
                if (cadastroTelefoneInput) {
                    cadastroTelefoneInput.addEventListener('blur', function() {
                        const validacao = window.validarTelefoneInternacional(this.value, true, this);
                        const errorDiv = document.getElementById('telefone-error');
                        
                        this.classList.remove('is-invalid', 'is-valid');
                        if (errorDiv) {
                            errorDiv.style.display = 'none';
                            errorDiv.textContent = '';
                        }
                        
                        if (this.value.trim().length > 0) {
                            if (validacao.valido) {
                                this.classList.add('is-valid');
                            } else {
                                this.classList.add('is-invalid');
                                if (errorDiv) {
                                    errorDiv.textContent = validacao.mensagem;
                                    errorDiv.style.display = 'block';
                                }
                            }
                        }
                    });
                }
                
                // Validação em tempo real do campo de senha
                const cadastroSenhaInput = document.getElementById('cadastroSenha');
                if (cadastroSenhaInput) {
                    cadastroSenhaInput.addEventListener('input', function() {
                        const senha = this.value;
                        const validacao = validarSenha(senha);
                        const errorDiv = document.getElementById('senha-error');
                        
                        // Limpar estados anteriores
                        this.classList.remove('is-invalid', 'is-valid');
                        if (errorDiv) {
                            errorDiv.style.display = 'none';
                            errorDiv.textContent = '';
                        }
                        
                        // Validar e mostrar feedback
                        if (senha.length > 0) {
                            if (validacao.valida) {
                                this.classList.add('is-valid');
                            } else {
                                this.classList.add('is-invalid');
                                if (errorDiv) {
                                    errorDiv.textContent = validacao.mensagem;
                                    errorDiv.style.display = 'block';
                                }
                            }
                        }
                    });
                    
                    cadastroSenhaInput.addEventListener('blur', function() {
                        const senha = this.value;
                        const validacao = validarSenha(senha);
                        const errorDiv = document.getElementById('senha-error');
                        
                        if (senha.length > 0) {
                            if (validacao.valida) {
                                this.classList.add('is-valid');
                                this.classList.remove('is-invalid');
                                if (errorDiv) {
                                    errorDiv.style.display = 'none';
                                    errorDiv.textContent = '';
                                }
                            } else {
                                this.classList.add('is-invalid');
                                this.classList.remove('is-valid');
                                if (errorDiv) {
                                    errorDiv.textContent = validacao.mensagem;
                                    errorDiv.style.display = 'block';
                                }
                            }
                        }
                    });
                }
                
                // Validação em tempo real do campo de confirmação de senha
                const cadastroSenhaConfirmInput = document.getElementById('cadastroSenhaConfirm');
                if (cadastroSenhaConfirmInput) {
                    cadastroSenhaConfirmInput.addEventListener('input', function() {
                        const senha = document.getElementById('cadastroSenha').value;
                        const senhaConfirm = this.value;
                        
                        this.classList.remove('is-invalid', 'is-valid');
                        const errorDiv = document.getElementById('senha-confirm-error');
                        if (errorDiv) {
                            errorDiv.style.display = 'none';
                            errorDiv.textContent = '';
                        }
                        
                        if (senhaConfirm.length > 0) {
                            if (senhaConfirm === senha) {
                                this.classList.add('is-valid');
                            } else {
                                this.classList.add('is-invalid');
                                if (errorDiv) {
                                    errorDiv.textContent = 'As senhas não coincidem.';
                                    errorDiv.style.display = 'block';
                                }
                            }
                        }
                    });
                }
            });
        })(jQuery);
    </script>
    
    <script>
        // Modal Ganhador - Número Sorteado
        // Exibir quando a rifa estiver sorteada (mesmo sem ganhador)
        @if($rifa->status === 'sorteada' && ($rifa->resultado ?? $resultado ?? null))
            @php
                $resultadoModal = $rifa->resultado ?? $resultado ?? null;
                $resultado = $resultadoModal;
                
                // Verificar se há ganhador
                $temGanhador = $ganhador !== null;
                
                $fotoGanhador = null;
                $nomeGanhador = 'Número não vendido';
                $iniciaisGanhador = '?';
                $temFoto = false;
                
                if ($temGanhador) {
                    $nomeGanhador = $ganhador->participante->nome ?? $ganhador->nome ?? 'Ganhador';
                    
                    // Gerar iniciais do nome
                    $nomes = explode(' ', $nomeGanhador);
                    if (count($nomes) >= 2) {
                        $iniciaisGanhador = strtoupper(substr($nomes[0], 0, 1) . substr($nomes[count($nomes) - 1], 0, 1));
                    } else {
                        $iniciaisGanhador = strtoupper(substr($nomeGanhador, 0, 2));
                    }
                    
                    if ($ganhador->participante && $ganhador->participante->foto) {
                        $fotoGanhador = asset('storage/' . $ganhador->participante->foto);
                        $temFoto = true;
                    } elseif ($ganhador->foto) {
                        $fotoGanhador = asset('storage/' . $ganhador->foto);
                        $temFoto = true;
                    }
                } else {
                    // Se não houver ganhador, usar iniciais "NV" (Não Vendido)
                    $iniciaisGanhador = 'NV';
                }
                
                // Obter números sorteados da Loteria Federal
                $dadosLoteria = $resultado->dados_loteria ?? [];
                $numerosSorteados = $dadosLoteria['numeros_sorteados'] ?? [];
                $concursoLoteria = $resultado->concurso_loteria ?? $rifa->concurso_loteria ?? 'N/A';
                
                // Formatar número sorteado
                $numeroFormatado = str_pad($resultado->numero_sorteado, strlen((string)($rifa->total_numeros - 1)), '0', STR_PAD_LEFT);
                
                // Link para conferir resultado na Loteria Federal
                $linkLoteriaFederal = $resultado->link_sorteio ?? 'https://loterias.caixa.gov.br/Paginas/Federal.aspx';
                if ($concursoLoteria && $concursoLoteria !== 'N/A') {
                    $linkLoteriaFederal = 'https://loterias.caixa.gov.br/Paginas/Federal.aspx?concurso=' . $concursoLoteria;
                }
                
                // Determinar tipo de rifa (dezena, centena, milhar)
                $tipoRange = $rifa->tipo_range ?? '000-999';
                $tipoRifa = 'centena';
                $tipoRifaLabel = 'Centena';
                if ($tipoRange === '00-99') {
                    $tipoRifa = 'dezena';
                    $tipoRifaLabel = 'Dezena';
                } elseif ($tipoRange === '0000-9999') {
                    $tipoRifa = 'milhar';
                    $tipoRifaLabel = 'Milhar';
                }
                
                // Formatar números sorteados para exibição (manter formato original de 6 dígitos)
                $numerosFormatados = $numerosSorteados; // Manter formato original da API
            @endphp
            
            // Modal HTML
            document.addEventListener('DOMContentLoaded', function() {
                // Criar backdrop primeiro para bloquear navegação
                const backdrop = document.createElement('div');
                backdrop.className = 'modal-backdrop fade';
                backdrop.id = 'ganhador-backdrop';
                backdrop.style.cssText = 'z-index: 10070 !important; background: rgba(0, 0, 0, 0.8) !important;';
                document.body.appendChild(backdrop);
                
                // Adicionar classe modal-open ao body para bloquear scroll
                document.body.classList.add('modal-open');
                document.body.style.overflow = 'hidden';
                
                // Forçar backdrop a aparecer imediatamente
                setTimeout(function() {
                    backdrop.classList.add('show');
                }, 10);
                
                // Função para criar confetes em loop contínuo
                let intervaloConfetes = null;
                
                function criarConfetes() {
                    const cores = ['#FFD700', '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', '#F7DC6F', '#BB8FCE', '#FF1493', '#00CED1', '#FF6347', '#32CD32'];
                    
                    // Criar mais confetes para efeito mais intenso
                    for (let i = 0; i < 200; i++) {
                        const confete = document.createElement('div');
                        confete.style.position = 'fixed';
                        confete.style.width = Math.random() * 12 + 6 + 'px';
                        confete.style.height = Math.random() * 12 + 6 + 'px';
                        confete.style.backgroundColor = cores[Math.floor(Math.random() * cores.length)];
                        confete.style.left = Math.random() * 100 + '%';
                        confete.style.top = '-20px';
                        confete.style.opacity = Math.random() * 0.7 + 0.3;
                        confete.style.zIndex = '10071';
                        confete.style.pointerEvents = 'none';
                        confete.style.borderRadius = Math.random() > 0.5 ? '50%' : '0%';
                        confete.style.transform = 'rotate(' + Math.random() * 360 + 'deg)';
                        
                        document.body.appendChild(confete);
                        
                        // Animação de queda com variação
                        const duracao = Math.random() * 4 + 3; // 3 a 7 segundos
                        const distanciaX = (Math.random() - 0.5) * 300; // Mais dispersão horizontal
                        const distanciaY = window.innerHeight + 200;
                        const rotacao = Math.random() * 1080 + 360; // Mais rotação
                        
                        confete.animate([
                            { transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
                            { transform: `translate(${distanciaX}px, ${distanciaY}px) rotate(${rotacao}deg)`, opacity: 0 }
                        ], {
                            duration: duracao * 1000,
                            easing: 'cubic-bezier(0.5, 0, 0.5, 1)'
                        }).onfinish = () => {
                            confete.remove();
                        };
                    }
                }
                
                // Iniciar confetes imediatamente
                criarConfetes();
                
                // Continuar criando confetes a cada 1.5 segundos para efeito contínuo
                intervaloConfetes = setInterval(criarConfetes, 1500);
                
                // Limpar intervalo quando a página for fechada
                window.addEventListener('beforeunload', function() {
                    if (intervaloConfetes) {
                        clearInterval(intervaloConfetes);
                    }
                });
                
                const modalHTML = `{!! addslashes(view('rifas.partials.modal-ganhador', [
                    'rifa' => $rifa,
                    'resultado' => $resultado,
                    'ganhador' => $ganhador ?? null,
                    'temGanhador' => $temGanhador,
                    'fotoGanhador' => $fotoGanhador ?? null,
                    'nomeGanhador' => $nomeGanhador,
                    'iniciaisGanhador' => $iniciaisGanhador,
                    'temFoto' => $temFoto,
                    'numeroFormatado' => $numeroFormatado,
                    'linkLoteriaFederal' => $linkLoteriaFederal,
                    'concursoLoteria' => $concursoLoteria,
                    'tipoRifaLabel' => $tipoRifaLabel,
                    'numerosFormatados' => $numerosFormatados ?? []
                ])->render()) !!}`;
                
                // Adicionar modal ao body
                document.body.insertAdjacentHTML('beforeend', modalHTML);
                
                // Abrir modal automaticamente após backdrop estar visível
                setTimeout(function() {
                    const modalElement = document.getElementById('modalGanhador');
                    const modal = new bootstrap.Modal(modalElement, {
                        backdrop: 'static',
                        keyboard: false
                    });
                    modal.show();
                    
                    // Garantir que o backdrop do modal use o mesmo backdrop criado
                    setTimeout(function() {
                        const modalBackdrop = document.querySelector('.modal-backdrop:not(#ganhador-backdrop)');
                        if (modalBackdrop) {
                            modalBackdrop.remove();
                        }
                        // Ajustar z-index do backdrop criado manualmente
                        const ganhadorBackdrop = document.getElementById('ganhador-backdrop');
                        if (ganhadorBackdrop) {
                            ganhadorBackdrop.style.zIndex = '10070';
                        }
                    }, 100);
                }, 300);
            });
        @endif
    </script>
    
    <style>
            .ganhador-content {
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                border: none;
                border-radius: 20px;
                overflow: hidden;
                box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
            }
            
            .ganhador-header {
                background: rgba(255, 255, 255, 0.15);
                backdrop-filter: blur(10px);
                padding: 2rem;
                text-align: center;
                border-bottom: 2px solid rgba(255, 255, 255, 0.2);
            }
            
            .ganhador-icon-wrapper {
                position: relative;
                display: inline-block;
                margin-bottom: 1rem;
            }
            
            .ganhador-icon {
                font-size: 4rem;
                color: #FFD700;
                filter: drop-shadow(0 4px 15px rgba(255, 215, 0, 0.6));
                animation: bounceTrophy 1s ease-in-out infinite;
            }
            
            @keyframes bounceTrophy {
                0%, 100% {
                    transform: translateY(0) rotate(0deg);
                }
                50% {
                    transform: translateY(-10px) rotate(5deg);
                }
            }
            
            .ganhador-header h2 {
                color: white;
                font-weight: bold;
                font-size: 2.5rem;
                margin: 0;
                text-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
                animation: fadeInDown 0.8s ease-out;
            }
            
            .ganhador-subtitle {
                color: rgba(255, 255, 255, 0.9);
                font-size: 1.2rem;
                margin-top: 0.5rem;
                text-shadow: 0 1px 5px rgba(0, 0, 0, 0.2);
            }
            
            .ganhador-body {
                padding: 3rem 2rem;
                text-align: center;
            }
            
            .ganhador-foto-wrapper {
                position: relative;
                display: inline-block;
                margin-bottom: 1.5rem;
            }
            
            .ganhador-foto {
                width: 200px;
                height: 200px;
                border-radius: 50%;
                border: 6px solid white;
                object-fit: cover;
                box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
                animation: pulseFoto 2s ease-in-out infinite;
            }
            
            .ganhador-iniciais {
                width: 200px;
                height: 200px;
                border-radius: 50%;
                border: 6px solid white;
                background: linear-gradient(135deg, #FFD700 0%, #FFA500 100%);
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 4rem;
                font-weight: bold;
                color: #003366;
                box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
                animation: pulseFoto 2s ease-in-out infinite;
                text-shadow: 0 2px 5px rgba(0, 0, 0, 0.2);
            }
            
            @keyframes pulseFoto {
                0%, 100% {
                    transform: scale(1);
                    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
                }
                50% {
                    transform: scale(1.05);
                    box-shadow: 0 15px 40px rgba(255, 215, 0, 0.5);
                }
            }
            
            .ganhador-badge {
                position: absolute;
                top: -10px;
                right: -10px;
                width: 60px;
                height: 60px;
                background: #FFD700;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                box-shadow: 0 5px 15px rgba(255, 215, 0, 0.6);
                animation: rotateBadge 3s linear infinite;
            }
            
            .ganhador-badge i {
                font-size: 2rem;
                color: #764ba2;
            }
            
            @keyframes rotateBadge {
                0% {
                    transform: rotate(0deg);
                }
                100% {
                    transform: rotate(360deg);
                }
            }
            
            .ganhador-nome {
                color: white;
                font-size: 2rem;
                font-weight: bold;
                margin-bottom: 1rem;
                text-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
            }
            
            .ganhador-numero-destaque {
                margin: 2rem 0;
            }
            
            .numero-sorteado-badge-wrapper {
                background: linear-gradient(135deg, #FFD700 0%, #FFA500 100%);
                border: 4px solid white;
                border-radius: 20px;
                padding: 2rem;
                display: inline-block;
                box-shadow: 0 10px 40px rgba(255, 215, 0, 0.6);
                animation: pulseBadge 2s ease-in-out infinite;
            }
            
            @keyframes pulseBadge {
                0%, 100% {
                    transform: scale(1);
                    box-shadow: 0 10px 40px rgba(255, 215, 0, 0.6);
                }
                50% {
                    transform: scale(1.05);
                    box-shadow: 0 15px 50px rgba(255, 215, 0, 0.8);
                }
            }
            
            .numero-sorteado-badge-label {
                color: #003366;
                font-size: 1rem;
                font-weight: 600;
                display: block;
                margin-bottom: 0.75rem;
                text-transform: uppercase;
                letter-spacing: 1px;
            }
            
            .numero-sorteado-badge-valor {
                color: #003366;
                font-size: 4rem;
                font-weight: bold;
                display: block;
                text-shadow: 0 2px 5px rgba(255, 255, 255, 0.5);
                line-height: 1;
            }
            
            .ganhador-link-loteria {
                margin: 2rem 0;
            }
            
            .btn-link-loteria {
                display: inline-flex;
                align-items: center;
                background: rgba(255, 255, 255, 0.95);
                color: #003366;
                padding: 1rem 2rem;
                border-radius: 50px;
                text-decoration: none;
                font-weight: 600;
                font-size: 1.1rem;
                box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
                transition: all 0.3s ease;
            }
            
            .btn-link-loteria:hover {
                background: white;
                transform: translateY(-2px);
                box-shadow: 0 6px 20px rgba(0, 0, 0, 0.3);
                color: #003366;
            }
            
            .btn-link-loteria i {
                font-size: 1.2rem;
            }
            
            .ganhador-premio {
                color: white;
                font-size: 1.3rem;
                margin-bottom: 1rem;
                text-shadow: 0 1px 5px rgba(0, 0, 0, 0.2);
            }
            
            .ganhador-mensagem {
                color: rgba(255, 255, 255, 0.95);
                font-size: 1.1rem;
                background: rgba(255, 255, 255, 0.15);
                backdrop-filter: blur(10px);
                padding: 1rem 1.5rem;
                border-radius: 10px;
                margin-top: 1.5rem;
                text-shadow: 0 1px 5px rgba(0, 0, 0, 0.2);
            }
            
            @keyframes fadeInDown {
                from {
                    opacity: 0;
                    transform: translateY(-20px);
                }
                to {
                    opacity: 1;
                    transform: translateY(0);
                }
            }
            
            .ganhador-caixa-badge {
                background: rgba(255, 255, 255, 0.95);
                padding: 1rem 1.5rem;
                border-radius: 10px;
                margin-bottom: 2rem;
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 1rem;
                box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
            }
            
            .caixa-logo {
                height: 40px;
                max-width: 150px;
                object-fit: contain;
            }
            
            .caixa-texto {
                color: #003366;
                font-weight: 600;
                font-size: 0.95rem;
            }
            
            .ganhador-numeros-sorteados {
                background: rgba(255, 255, 255, 0.2);
                backdrop-filter: blur(10px);
                padding: 1.5rem;
                border-radius: 15px;
                margin-bottom: 2rem;
                border: 2px solid rgba(255, 255, 255, 0.3);
            }
            
            .numeros-sorteados-header {
                color: white;
                font-size: 1rem;
                font-weight: 600;
                margin-bottom: 1rem;
                text-align: center;
                text-shadow: 0 1px 5px rgba(0, 0, 0, 0.2);
            }
            
            .numeros-sorteados-badge {
                display: flex;
                justify-content: center;
                align-items: center;
                gap: 0.5rem;
                flex-wrap: wrap;
                margin-bottom: 0.75rem;
            }
            
            .numero-sorteado-item {
                background: rgba(255, 255, 255, 0.9);
                color: #667eea;
                font-size: 1.2rem;
                font-weight: bold;
                padding: 0.75rem 1rem;
                border-radius: 10px;
                min-width: 50px;
                text-align: center;
                box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
                transition: all 0.3s ease;
            }
            
            .numero-sorteado-item.numero-destaque-rifa {
                background: linear-gradient(135deg, #FFD700 0%, #FFA500 100%);
                color: #003366;
                font-size: 1.5rem;
                padding: 1rem 1.25rem;
                box-shadow: 0 4px 15px rgba(255, 215, 0, 0.6);
                animation: pulseDestaque 2s ease-in-out infinite;
                border: 3px solid white;
                position: relative;
            }
            
            .badge-numero-rifa {
                position: absolute;
                top: -8px;
                right: -8px;
                background: #28a745;
                color: white;
                width: 30px;
                height: 30px;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 1rem;
                font-weight: bold;
                border: 2px solid white;
                box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
            }
            
            .numero-sorteado-item.numero-destaque {
                background: linear-gradient(135deg, #FFD700 0%, #FFA500 100%);
                color: #003366;
                font-size: 1.5rem;
                padding: 1rem 1.25rem;
                box-shadow: 0 4px 15px rgba(255, 215, 0, 0.6);
                animation: pulseDestaque 2s ease-in-out infinite;
                border: 3px solid white;
            }
            
            @keyframes pulseDestaque {
                0%, 100% {
                    transform: scale(1);
                    box-shadow: 0 4px 15px rgba(255, 215, 0, 0.6);
                }
                50% {
                    transform: scale(1.05);
                    box-shadow: 0 6px 20px rgba(255, 215, 0, 0.8);
                }
            }
            
            .numero-sorteado-item:hover {
                transform: translateY(-3px);
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
            }
            
            .numeros-sorteados-info {
                text-align: center;
                color: rgba(255, 255, 255, 0.9);
                font-size: 0.85rem;
                text-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
            }
    </style>
    
    <script>
        @if($rifa->status === 'finalizada' && $rifa->data_sorteio && \Carbon\Carbon::parse($rifa->data_sorteio)->isFuture())
            @php
                $dataSorteio = \Carbon\Carbon::parse($rifa->data_sorteio);
                $dataSorteioISO = $dataSorteio->toIso8601String();
            @endphp
            
            // Modal HTML
            document.addEventListener('DOMContentLoaded', function() {
                // Criar backdrop primeiro para bloquear navegação
                const backdrop = document.createElement('div');
                backdrop.className = 'modal-backdrop fade';
                backdrop.id = 'cronometro-backdrop';
                backdrop.style.cssText = 'z-index: 10069 !important; background: rgba(0, 0, 0, 0.7) !important;';
                document.body.appendChild(backdrop);
                
                // Adicionar classe modal-open ao body para bloquear scroll
                document.body.classList.add('modal-open');
                document.body.style.overflow = 'hidden';
                
                // Forçar backdrop a aparecer imediatamente
                setTimeout(function() {
                    backdrop.classList.add('show');
                }, 10);
                
                const modalHTML = `
                    <div class="modal fade" id="modalCronometroSorteio" tabindex="-1" aria-labelledby="modalCronometroSorteioLabel" aria-hidden="true" data-bs-backdrop="static" data-bs-keyboard="false">
                        <div class="modal-dialog modal-dialog-centered modal-lg">
                            <div class="modal-content modal-cronometro-content">
                                <div class="cronometro-header">
                                    <div class="cronometro-hearts-background">
                                        <i class="fas fa-heart cronometro-heart small" style="top: 10%; left: 15%; animation-delay: 0s;"></i>
                                        <i class="fas fa-heart cronometro-heart medium" style="top: 20%; left: 80%; animation-delay: 0.3s;"></i>
                                        <i class="fas fa-heart cronometro-heart large" style="top: 50%; left: 10%; animation-delay: 0.6s;"></i>
                                        <i class="fas fa-heart cronometro-heart small" style="top: 60%; left: 70%; animation-delay: 0.9s;"></i>
                                        <i class="fas fa-heart cronometro-heart xlarge" style="top: 30%; left: 50%; animation-delay: 1.2s;"></i>
                                        <i class="fas fa-heart cronometro-heart medium" style="top: 70%; left: 25%; animation-delay: 1.5s;"></i>
                                        <i class="fas fa-heart cronometro-heart small" style="top: 15%; left: 60%; animation-delay: 1.8s;"></i>
                                        <i class="fas fa-heart cronometro-heart large" style="top: 80%; left: 85%; animation-delay: 2.1s;"></i>
                                        <i class="fas fa-heart cronometro-heart medium" style="top: 40%; left: 90%; animation-delay: 2.4s;"></i>
                                        <i class="fas fa-heart cronometro-heart small" style="top: 5%; left: 40%; animation-delay: 2.7s;"></i>
                                        <i class="fas fa-heart cronometro-heart large" style="top: 90%; left: 55%; animation-delay: 3s;"></i>
                                        <i class="fas fa-heart cronometro-heart medium" style="top: 25%; left: 5%; animation-delay: 3.3s;"></i>
                                    </div>
                                    <div class="cronometro-icon-wrapper">
                                        <i class="fas fa-hourglass-half cronometro-icon"></i>
                                    </div>
                                    <h2 id="modalCronometroSorteioLabel">Rifa Finalizada!</h2>
                                    <p>Aguardando o grande sorteio</p>
                                </div>
                                <div class="cronometro-body">
                                    <div class="countdown-container">
                                        <div class="countdown-item">
                                            <div class="countdown-number" id="countdown-days">00</div>
                                            <div class="countdown-label">Dias</div>
                                        </div>
                                        <div class="countdown-item">
                                            <div class="countdown-number" id="countdown-hours">00</div>
                                            <div class="countdown-label">Horas</div>
                                        </div>
                                        <div class="countdown-item">
                                            <div class="countdown-number" id="countdown-minutes">00</div>
                                            <div class="countdown-label">Minutos</div>
                                        </div>
                                        <div class="countdown-item">
                                            <div class="countdown-number" id="countdown-seconds">00</div>
                                            <div class="countdown-label">Segundos</div>
                                        </div>
                                    </div>
                                    <div class="cronometro-message">
                                        <i class="fas fa-clock me-2"></i>
                                        <span id="cronometro-message-text">O sorteio acontecerá em breve!</span>
                                    </div>
                                    <div class="cronometro-motivacional">
                                        <i class="fas fa-heart text-danger me-2" style="animation: heartbeat 1.5s ease-in-out infinite;"></i>
                                        <span style="font-size: 1.1rem; font-weight: 600;">Estamos torcendo por você! Boa sorte! 🍀</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
                
                // Adicionar modal ao body
                document.body.insertAdjacentHTML('beforeend', modalHTML);
                
                // Inicializar cronômetro
                const dataSorteio = new Date('{{ $dataSorteioISO }}');
                
                function atualizarCronometro() {
                    const agora = new Date();
                    const diferenca = dataSorteio - agora;
                    
                    if (diferenca <= 0) {
                        // Sorteio já aconteceu
                        document.getElementById('countdown-days').textContent = '00';
                        document.getElementById('countdown-hours').textContent = '00';
                        document.getElementById('countdown-minutes').textContent = '00';
                        document.getElementById('countdown-seconds').textContent = '00';
                        document.getElementById('cronometro-message-text').textContent = 'O sorteio já foi realizado!';
                        return;
                    }
                    
                    const dias = Math.floor(diferenca / (1000 * 60 * 60 * 24));
                    const horas = Math.floor((diferenca % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                    const minutos = Math.floor((diferenca % (1000 * 60 * 60)) / (1000 * 60));
                    const segundos = Math.floor((diferenca % (1000 * 60)) / 1000);
                    
                    document.getElementById('countdown-days').textContent = String(dias).padStart(2, '0');
                    document.getElementById('countdown-hours').textContent = String(horas).padStart(2, '0');
                    document.getElementById('countdown-minutes').textContent = String(minutos).padStart(2, '0');
                    document.getElementById('countdown-seconds').textContent = String(segundos).padStart(2, '0');
                    
                    // Atualizar mensagem baseada no tempo restante
                    let mensagem = 'O sorteio acontecerá em breve!';
                    if (dias > 0) {
                        mensagem = 'Faltam ' + dias + ' dia' + (dias > 1 ? 's' : '') + ' para o sorteio!';
                    } else if (horas > 0) {
                        mensagem = 'Faltam ' + horas + ' hora' + (horas > 1 ? 's' : '') + ' para o sorteio!';
                    } else if (minutos > 0) {
                        mensagem = 'Faltam ' + minutos + ' minuto' + (minutos > 1 ? 's' : '') + ' para o sorteio!';
                    } else {
                        mensagem = 'O sorteio está prestes a acontecer!';
                    }
                    document.getElementById('cronometro-message-text').textContent = mensagem;
                }
                
                // Atualizar a cada segundo
                atualizarCronometro();
                setInterval(atualizarCronometro, 1000);
                
                // Abrir modal automaticamente após backdrop estar visível
                setTimeout(function() {
                    const modalElement = document.getElementById('modalCronometroSorteio');
                    const modal = new bootstrap.Modal(modalElement, {
                        backdrop: 'static',
                        keyboard: false
                    });
                    modal.show();
                    
                    // Garantir que o backdrop do modal use o mesmo backdrop criado
                    setTimeout(function() {
                        const modalBackdrop = document.querySelector('.modal-backdrop:not(#cronometro-backdrop)');
                        if (modalBackdrop) {
                            modalBackdrop.remove();
                        }
                        // Ajustar z-index do backdrop criado manualmente
                        const cronometroBackdrop = document.getElementById('cronometro-backdrop');
                        if (cronometroBackdrop) {
                            cronometroBackdrop.style.zIndex = '10069';
                        }
                    }, 100);
                }, 300);
            });
        @endif
    </script>
</body>
</html>
