<!DOCTYPE html>
<html lang="pt-BR">
{{--
    ================================================================
    liberacao_nova.blade.php  —  ORQUESTRADOR
    Refatorado de arquivo único (21.392 linhas) em partials menores.
    Backup original: liberacao_nova.blade.php.backup_refactor
    ================================================================
--}}

@include('liberacao.partials._head')

<body class="{{ !auth()->check() ? 'lf-guest-mode' : '' }}">

    {{-- CONFIGURAÇÕES GLOBAIS (LF_CONFIG) --}}
    <script>
        window.LF_CONFIG = {
            debug_enabled: @json(!app()->isProduction()),
            app_url: "{{ config('app.url') }}",
            user: {
                name: @json(auth()->user()->name ?? null),
                email: @json(auth()->user()->email ?? null),
                cpf: @json(auth()->user()->cpf ?? null),
            },
            pagbank: {
                token: "{{ env('PAGBANK_TOKEN', '') }}",
                environment: "{{ env('PAGBANK_ENVIRONMENT', 'sandbox') }}",
                url: "{{ env('PAGBANK_SANDBOX_URL', 'https://sandbox.api.pagseguro.com') }}"
            },
            payment_config: @json($paymentConfig ?? []),
            credits_config: @json($creditsConfig ?? []),
            routes: {
                payment_process_free: "{{ route('payment.process.free') }}",
                escritorio_virtual: "{{ route('escritorio-virtual') }}",
                heartbeat: "{{ route('hitmaker.auth.heartbeat') }}"
            },
            amounts: {
                base: {{ (int)($base_amount ?? 4) }},
                signature: {{ (int)($signature_amount ?? 1) }}
            },
            assets: {
                phone_masks_url: "{{ asset('js/phone-masks.json') }}"
            }
        };

        // Bridge para compatibilidade com scripts legados
        window.valorOriginalTaxa = window.LF_CONFIG.amounts.base; // Compatibilidade com cupom.blade.php
        window.phoneMasksUrl = window.LF_CONFIG.assets.phone_masks_url;
        window.liberacaoAssets = {
            baseAmount: window.LF_CONFIG.amounts.base,
            signatureAmount: window.LF_CONFIG.amounts.signature,
            userCredits: window.LF_CONFIG.credits_config?.user_credits || 0,
            paymentFreeRoute: window.LF_CONFIG.routes.payment_process_free,
            auth: {
                isLoggedIn: {!! json_encode(auth()->check()) !!},
                userStatus: {!! json_encode(auth()->check() ? auth()->user()->dados_completos : false) !!},
                user: {!! json_encode(auth()->check() ? auth()->user()->only([
                    'name', 'nome_artistico', 'cpf', 'rg', 'org_expeditor', 'data_nascimento', 
                    'nacionalidade', 'cep', 'logradouro', 'numero', 'complemento', 
                    'bairro', 'cidade', 'estado', 'email', 'phone', 'whatsapp', 'redes_sociais'
                ]) : null) !!}
            }
        };
    </script>

    {{-- ASSETS --}}
    <link rel="stylesheet" href="{{ asset('css/liberacao.css') }}?v={{ now()->timestamp }}">
    <script type="module" src="{{ asset('js/liberacao/main.js') }}?v={{ now()->timestamp }}"></script>

    {{-- BODY TOP: splash screen, navbar, page-header, overlay --}}
    @include('liberacao.partials._body_top')

    {{-- SCRIPTS EXTRAS: Inicialização de modais e plugins básicos --}}
    <script src="{{ asset('js/liberacao/extras.js') }}?v={{ now()->timestamp }}"></script>

    {{-- SCRIPTS CONFIG: Variáveis legadas e abertura do container --}}
    <script src="{{ asset('js/liberacao/core.js') }}?v={{ now()->timestamp }}"></script>
    
    <div class="form-container">

        {{-- CARD PRINCIPAL --}}
        <div class="card">
            <div class="card-header titulo-criacao-contrato">
                <i class="fas fa-file-contract"></i>
                <span>Instrumento Contratual de Licenciamento de Fonograma</span>
            </div>

            {{-- Conteúdo que muda conforme a etapa --}}
            <div id="formContent">

                {{-- STEPS DO FORMULÁRIO (11 etapas) --}}
                @include('liberacao.partials._step1')
                @include('liberacao.partials._step2')
                @include('liberacao.partials._step3')
                @include('liberacao.partials._step4')
                @include('liberacao.partials._step5')
                @include('liberacao.partials._step6')
                @include('liberacao.partials._step7')
                @include('liberacao.partials._step8')
                @include('liberacao.partials._step9')
                @include('liberacao.partials._step10')
                @include('liberacao.partials._step11')

            </div>{{-- /#formContent --}}
        </div>{{-- /.card --}}

    {{-- FECHAMENTO DO FORM-CONTAINER --}}
    @include('liberacao.partials._card_close')

    {{-- LIBS EXTERNAS E VERIFICAÇÃO --}}
    @include('liberacao.partials._scripts_libs')

    {{-- SCRIPTS MODULARIZADOS --}}
    <script src="{{ asset('js/liberacao/ui.js') }}?v={{ now()->timestamp }}"></script>
    <script src="{{ asset('js/liberacao/pagamento-B.js') }}?v={{ now()->timestamp }}"></script>
    <script src="{{ asset('js/liberacao/pix.js') }}?v={{ now()->timestamp }}"></script>
    <script src="{{ asset('js/liberacao/data-utils.js') }}?v={{ now()->timestamp }}"></script>
    <script src="{{ asset('js/liberacao/validacao.js') }}?v={{ now()->timestamp }}"></script>
    <script src="{{ asset('js/liberacao/assinatura.js') }}?v={{ now()->timestamp }}"></script>
    <script src="{{ asset('js/liberacao/referral.js') }}?v={{ now()->timestamp }}"></script>
    <script src="{{ asset('js/liberacao/profiles.js') }}?v={{ now()->timestamp }}"></script>

    {{-- PARTIALS DE SCRIPTS --}}
    @include('liberacao.partials.scripts.pagamento')
    @include('liberacao.partials.scripts.cupom')
    
    {{-- SCRIPTS LEGADOS (AINDA EXTERNOS) --}}
    <script src="{{ asset('js/pagbank-encryption.js') }}?v={{ now()->timestamp }}"></script>
    <script src="{{ asset('js/payment-helper.js') }}?v={{ now()->timestamp }}"></script>
    <script src="{{ asset('js/payment-ready.js') }}?v={{ now()->timestamp }}"></script>

    <script src="{{ asset('js/liberacao-cartao.js') }}?v={{ filemtime(public_path('js/liberacao-cartao.js')) }}"></script>
    <script src="{{ asset('js/liberacao-contrato.js') }}?v={{ filemtime(public_path('js/liberacao-contrato.js')) }}"></script>
    <script src="{{ asset('js/liberacao-contrato-B.js') }}?v={{ filemtime(public_path('js/liberacao-contrato-B.js')) }}"></script>
    <script src="{{ asset('js/liberacao-contrato-C.js') }}?v={{ filemtime(public_path('js/liberacao-contrato-C.js')) }}"></script>
    <script src="{{ asset('js/liberacao-dados-B.js') }}?v={{ filemtime(public_path('js/liberacao-dados-B.js')) }}"></script>
    <script src="{{ asset('js/liberacao-clausulas.js') }}?v={{ filemtime(public_path('js/liberacao-clausulas.js')) }}"></script>
    <script src="{{ asset('js/liberacao-sms.js') }}?v={{ filemtime(public_path('js/liberacao-sms.js')) }}"></script>
    <script src="{{ asset('js/liberacao-finalizacao-B.js') }}?v={{ filemtime(public_path('js/liberacao-finalizacao-B.js')) }}"></script>
    <script src="{{ asset('js/alertas-padronizados.js') }}?v={{ now()->timestamp }}" defer></script>
    <script src="{{ asset('js/parser-dados-inteligente.js') }}?v={{ now()->timestamp }}"></script>
    <script src="{{ asset('js/importar-cessionario.js') }}?v={{ now()->timestamp }}"></script>
    <script src="{{ asset('js/assinatura-digital-fix.js') }}?v={{ now()->timestamp }}"></script>
    {{-- COMPONENTE UNIFICADO DE CRÉDITOS --}}
    @include('partials.credits.index')

    {{-- MODAIS (Movidos para o final para evitar stacking context bugs) --}}
    @include('liberacao.partials._modals_auth')
    @include('liberacao.partials._modais')
    
    {{-- FIX DEFINITIVO: Script de Override que ignora colisões de Vite/Build --}}
    <script src="{{ asset('js/importar-compositores-force-fix.js') }}?v={{ now()->timestamp }}"></script>
    
    @include('liberacao.partials._js_extras')

</body>
</html>
