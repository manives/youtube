</div>{{-- /.form-container --}}

<div class="container-full pay-protected">
    <div>
        <i class="fa fa-lock" aria-hidden="true"></i>
        SITE HOMOLOGADO
        <img class="brand-pagbac" src="{{ config('app.url') . '/images/pagbank-logo-animado.gif' }}">
    </div>
    <div class="info1"><p>Este checkout utiliza tecnologia PagBank de processamento de transações</p></div>
    <img class="pay-gif" src="{{ config('app.url') . '/images/cartoes.gif' }}" alt="Banner divulgação PagBank">
</div>

<!-- Overlay de carregamento para geração de contrato -->
<div id="pageOverlay" class="lf-page-overlay">
    <div class="lf-overlay-content">
        <div class="spinner-border text-light mb-3 lf-spinner-3rem" role="status">
            <span class="visually-hidden">Carregando...</span>
        </div>
        <h4 class="mb-2">Gerando Contrato</h4>
        <p class="mb-0">Por favor, aguarde enquanto preparamos seu contrato...</p>
        <small class="text-light opacity-75">Este processo pode levar alguns segundos</small>
    </div>
</div>
