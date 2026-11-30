            <div class="form-section" id="step10">
                <div class="steps">
                    <div class="step completed">1</div>
                    <div class="step completed">2</div>
                    <div class="step completed">3</div>
                    <div class="step completed">4</div>
                    <div class="step completed">5</div>
                    <div class="step completed">6</div>
                    <div class="step completed">7</div>
                    <div class="step completed">8</div>
                    <div class="step completed">9</div>
                    <div class="step active">10</div>
                </div>
                <div class="steps-progress">
                    <div class="steps-progress-bar lf-w-100p" style="width: 100%"></div>
                </div>

                <div class="section-title">
                    <i class="fas fa-coins section-icon" style="color: #f59e0b;"></i>
                    Pagamento
                </div>

                <!-- Taxa de Processamento -->
                <div class="lf-info-banner-soft">
                    <i class="fas fa-info-circle text-indigo fs-24"></i>
                    <div class="fs-16">
                        Taxa de processamento: <strong id="taxa-processamento-original" class="text-dark">{{ (int)($base_amount ?? 4) }} crédito(s)</strong>
                    </div>
                </div>

                <!-- Estilos Robustos para Assinatura (Fase 10) -->
                <style>
                    .lf-signature-premium-box {
                        display: inline-flex !important;
                        flex-direction: row !important;
                        align-items: center !important;
                        border: 1px solid #D1D1D1 !important;
                        padding: 8px 18px !important;
                        border-radius: 12px !important;
                        background: #FDFCFC !important;
                        transition: all 0.2s ease !important;
                        cursor: pointer !important;
                        user-select: none !important;
                        margin-bottom: 0 !important;
                        gap: 12px !important;
                    }
                    /* ESTADO ATIVADO (VERDE) */
                    .lf-signature-premium-box.is-checked {
                        border-color: #22c55e !important;
                        background-color: #f0fdf4 !important;
                    }
                    .lf-signature-premium-box .cb-wrapper {
                        display: flex !important;
                        align-items: center !important;
                    }
                    .lf-signature-premium-box .cb-input {
                        width: 20px !important;
                        height: 20px !important;
                        margin: 0 !important;
                        cursor: pointer !important;
                        border-radius: 50% !important;
                        box-shadow: 0 2px 5px rgba(0,0,0,0.1) !important;
                    }
                    .lf-signature-premium-box .text-label {
                        font-family: 'Outfit', sans-serif !important;
                        font-size: 20px !important;
                        font-weight: 800 !important;
                        color: #6D6D6D !important;
                        margin: 0 !important;
                        transition: color 0.2s ease !important;
                    }
                    .lf-signature-premium-box.is-checked .text-label {
                        color: #22c55e !important;
                    }
                    .lf-signature-premium-box .icon-wrapper {
                        display: flex !important;
                        align-items: center !important;
                        color: #6D6D6D !important;
                        transition: color 0.2s ease !important;
                    }
                    .lf-signature-premium-box.is-checked .icon-wrapper {
                        color: #22c55e !important;
                    }
                    .lf-signature-premium-box .icon-wrapper svg {
                        width: 32px !important;
                        height: 31px !important;
                    }

                    /* ESTILO CUPOM PÍLULA */
                    .lf-coupon-pill-container {
                        display: flex !important;
                        align-items: center !important;
                        background: #FDFCFC !important;
                        border: 1px solid #D1D1D1 !important;
                        border-radius: 50px !important;
                        padding: 6px 6px 6px 20px !important;
                        height: 60px !important;
                        width: 100% !important;
                        transition: all 0.2s ease !important;
                    }
                    .lf-coupon-pill-container:focus-within {
                        border-color: #5bbb7d !important;
                        box-shadow: 0 0 0 3px rgba(91, 187, 125, 0.1) !important;
                    }
                    .lf-coupon-pill-container .lf-ticket-icon {
                        color: #6D6D6D !important;
                        font-size: 20px !important;
                        margin-right: 15px !important;
                    }
                    .lf-coupon-pill-container .lf-coupon-input {
                        border: none !important;
                        background: transparent !important;
                        flex-grow: 1 !important;
                        font-family: 'Outfit', sans-serif !important;
                        font-size: 18px !important;
                        font-weight: 600 !important;
                        color: #333 !important;
                        outline: none !important;
                        padding: 0 !important;
                    }
                    .lf-coupon-pill-container .lf-coupon-input::placeholder {
                        color: #ccc !important;
                        font-weight: 800 !important;
                        text-transform: uppercase !important;
                    }
                    .lf-coupon-pill-btn {
                        background: #5c67f2 !important;
                        color: white !important;
                        border-radius: 50px !important;
                        height: 100% !important;
                        padding: 0 35px !important;
                        font-weight: 700 !important;
                        font-family: 'Outfit', sans-serif !important;
                        border: none !important;
                        transition: all 0.2s ease !important;
                        display: flex !important;
                        align-items: center !important;
                        gap: 8px !important;
                        margin-bottom: 0 !important;
                    }
                    .lf-coupon-pill-btn:hover {
                        background: #4a54e1 !important;
                        transform: scale(1.02) !important;
                        color: white !important;
                    }

                    /* FEEDBACK DO CUPOM */
                    .lf-coupon-feedback {
                        display: none; /* Oculto por padrão */
                        background: #f0fdf4 !important; /* Verde bem suave */
                        border: 1px solid #22c55e !important;
                        color: #15803d !important;
                        padding: 12px 20px !important;
                        border-radius: 12px !important;
                        font-weight: 600 !important;
                        font-family: 'Outfit', sans-serif !important;
                        margin-top: -5px !important;
                        margin-bottom: 20px !important;
                        align-items: center !important;
                        gap: 10px !important;
                        font-size: 15px !important;
                    }
                    .lf-coupon-feedback.show {
                        display: flex !important;
                    }
                    .lf-coupon-feedback.error {
                        background: #fef2f2 !important;
                        border-color: #ef4444 !important;
                        color: #991b1b !important;
                    }
                </style>

                <div class="d-flex align-items-center justify-content-between mb-4">
                    <label class="lf-signature-premium-box" id="premium-signature-container">
                        <div class="cb-wrapper">
                            <input class="form-check-input cb-input" type="checkbox" id="assinatura-digital" name="assinatura_digital" 
                                   onchange="this.closest('.lf-signature-premium-box').classList.toggle('is-checked', this.checked)">
                        </div>
                        <div class="text-label">Assinatura Digital</div>
                        <div class="icon-wrapper">
                            <svg width="35" height="34" viewBox="0 0 35 34" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path fill-rule="evenodd" clip-rule="evenodd" d="M31.7679 0.263646C31.2594 0.402291 30.8093 0.674048 30.3767 1.10359C29.843 1.63361 29.7676 1.77501 29.2367 3.24073C29.0856 3.65823 28.9071 4.14623 28.8402 4.32516C28.7733 4.50409 28.6072 4.95548 28.4711 5.32825C28.335 5.70103 28.0382 6.50621 27.8115 7.11756C27.5847 7.72891 27.3532 8.3633 27.2968 8.52732C27.2405 8.69134 27.1064 9.05733 26.9989 9.34064C26.8913 9.62395 26.7682 9.96554 26.7252 10.0997C26.6822 10.2339 26.6109 10.4206 26.5667 10.5146C26.443 10.7778 26.4658 10.831 26.7436 10.9271C27.0055 11.0177 27.6278 11.2453 28.1647 11.4468C28.9454 11.7398 29.2221 11.8421 29.9512 12.1075C30.383 12.2646 30.8702 12.4396 31.034 12.4964C31.1978 12.5532 31.4129 12.637 31.5121 12.6827C31.6113 12.7284 31.7001 12.7577 31.7094 12.7476C31.7482 12.7061 32.0085 12.0501 32.0085 11.9937C32.0085 11.9601 32.0444 11.8556 32.0883 11.7617C32.1321 11.6677 32.2817 11.2736 32.4208 10.886C32.5598 10.4983 32.7279 10.0347 32.7944 9.85574C32.915 9.53101 33.2988 8.48345 33.579 7.714C33.6605 7.49033 33.7687 7.18534 33.8195 7.03623C33.8703 6.88712 33.9343 6.71632 33.9617 6.65668C33.9891 6.59703 34.059 6.41404 34.1172 6.25002C34.1754 6.086 34.2867 5.781 34.3646 5.57225C34.4425 5.3635 34.5437 5.0829 34.5895 4.9487C34.6353 4.81451 34.7364 4.54611 34.8143 4.35227C34.9419 4.03458 34.9559 3.93026 34.955 3.29495C34.9541 2.50549 34.9114 2.3072 34.6046 1.66831C34.1129 0.644335 33.4276 0.168867 32.465 0.183941C32.2288 0.187628 31.9151 0.223523 31.7679 0.263646ZM27.0386 1.04107C26.5077 1.29022 26.4333 1.42653 25.6742 3.53895C25.483 4.07086 25.1567 4.95949 25.027 5.30114C24.9704 5.45025 24.8604 5.74305 24.7825 5.9518C24.7046 6.16055 24.5941 6.45335 24.537 6.60246C24.4797 6.75157 24.3343 7.15416 24.2137 7.49711C24.0931 7.84006 23.9705 8.16946 23.9412 8.2291C23.9119 8.28874 23.8417 8.47174 23.7853 8.63576C23.7288 8.79978 23.618 9.10478 23.539 9.31353C23.1678 10.2942 22.9147 11.0632 22.9144 11.2113C22.9133 11.6685 23.1685 12.1314 23.5429 12.3512C24.1962 12.7346 25.0194 12.4762 25.3603 11.7805C25.4407 11.6166 25.616 11.1774 25.7498 10.8046C25.8837 10.4318 26.069 9.93165 26.1616 9.69308C26.2543 9.4545 26.3866 9.10071 26.4558 8.90687C26.863 7.7654 27.0354 7.29519 27.082 7.19889C27.1108 7.13925 27.2313 6.82205 27.3498 6.49401C27.4682 6.16597 27.7011 5.53158 27.8672 5.08426C28.0334 4.63693 28.2809 3.96594 28.4174 3.59317C28.5538 3.2204 28.7014 2.8178 28.7453 2.69851C28.7981 2.55521 28.8168 2.36109 28.8007 2.12642C28.7804 1.83206 28.7447 1.72649 28.5923 1.51052C28.2386 1.00946 27.5496 0.801252 27.0386 1.04107ZM7.24061 9.31028C6.91308 9.37908 6.57202 9.47321 6.48269 9.51935C6.39336 9.5655 6.18677 9.66792 6.0236 9.74692C5.05687 10.2151 3.8887 11.2344 3.258 12.1602C3.12596 12.354 3.00426 12.5248 2.98753 12.5397C2.8347 12.6761 2.23973 13.856 1.90754 14.6815C1.8115 14.92 1.71546 15.1518 1.69413 15.1966C1.64887 15.2912 1.31457 16.3526 1.15611 16.9045C1.05531 17.2557 0.88521 17.9717 0.615011 19.1818C0.555135 19.4502 0.479342 19.8387 0.446643 20.0451C0.413944 20.2515 0.37502 20.44 0.360132 20.4642C0.297332 20.566 0.177851 22.1723 0.177256 22.9231C0.176173 24.2499 0.26577 24.8371 0.618854 25.8171C1.08492 27.1107 1.91534 27.8961 3.18031 28.2397C3.80051 28.4082 4.45519 28.4159 5.10219 28.2624C5.93493 28.0649 6.60309 27.7328 7.91733 26.8633C8.37078 26.5633 8.65446 26.4062 8.66475 26.4494C8.67385 26.4877 8.64337 26.7191 8.59708 26.9636C8.37679 28.1267 8.617 29.0068 9.36155 29.7643C9.85886 30.2703 10.4933 30.4597 11.2494 30.3279C11.618 30.2636 12.3246 29.9594 12.678 29.7129L12.864 29.5831L13.0298 29.8317C13.2496 30.1611 13.7747 30.5034 14.2406 30.621C14.4401 30.6714 14.8813 30.7337 15.2211 30.7595C15.9074 30.8117 15.9876 30.849 16.5533 31.3792C16.9707 31.7705 17.4001 32.0896 17.6025 32.159C17.8523 32.2447 18.384 32.2386 18.6016 32.1475C18.8902 32.0268 19.1867 31.7277 19.3222 31.4209C19.5692 30.8613 19.4445 30.3157 18.9616 29.8429C18.6233 29.5119 17.8325 28.8358 17.564 28.6482C17.0387 28.2811 16.4262 28.0728 15.7046 28.0157L15.236 27.9787L15.1362 27.757C14.8638 27.1517 14.1696 26.7215 13.3581 26.655C12.8694 26.6149 12.4264 26.7254 11.8017 27.0434C11.5412 27.1761 11.3277 27.2671 11.3273 27.2456C11.3268 27.2242 11.3862 26.9504 11.4593 26.6373C11.5322 26.3241 11.6343 25.885 11.686 25.6613C11.8252 25.0601 11.8111 24.1983 11.6563 23.8449C11.5071 23.5042 11.3172 23.3015 10.9914 23.135C10.7726 23.0231 10.6602 23.0045 10.2064 23.0054C9.63099 23.0064 9.16899 23.1032 8.53818 23.355C7.85247 23.6287 7.67967 23.7281 6.26614 24.6623C5.93861 24.8787 5.44152 25.1737 5.16152 25.3179C4.6666 25.5726 4.6391 25.58 4.17687 25.5798C3.72282 25.5796 3.69369 25.5723 3.53063 25.4171C3.28496 25.1833 3.16586 24.9182 3.03733 24.3189C2.80232 23.2233 2.90004 21.7043 3.33817 19.6427C3.55819 18.6076 3.69743 18.002 3.77468 17.745C4.02962 16.8963 4.25689 16.192 4.29072 16.1454C4.31243 16.1156 4.36121 15.9936 4.3991 15.8743C4.51961 15.4955 5.04859 14.4242 5.30894 14.0319C5.6015 13.5911 5.61947 13.5693 6.05722 13.1228C6.52059 12.6502 6.6837 12.5274 7.24061 12.2325C7.68817 11.9955 7.75871 11.9745 8.10681 11.9747C8.42595 11.9749 8.52708 11.9993 8.74742 12.1296C9.47107 12.5572 10.1563 13.9357 10.308 15.2689C10.3842 15.9382 10.552 16.312 10.8932 16.5726C11.4256 16.9792 12.1166 16.9671 12.5982 16.5425C13.0979 16.102 13.177 15.7538 13.0089 14.7357C12.7035 12.8857 12.0959 11.5664 11.0466 10.4746C10.4236 9.82646 9.80413 9.48129 8.91963 9.28935C8.27599 9.14967 7.98738 9.15325 7.24061 9.31028ZM25.5742 13.0955C25.5358 13.1924 25.393 13.5767 25.2569 13.9495C25.1207 14.3222 24.9502 14.7858 24.878 14.9797C24.7142 15.4194 24.5083 15.9841 24.3443 16.4436C24.2752 16.6375 24.1547 16.9669 24.0766 17.1756C23.9985 17.3844 23.877 17.7138 23.8066 17.9076C23.7363 18.1015 23.6149 18.4309 23.5371 18.6396C23.4592 18.8484 23.3694 19.0924 23.3375 19.1818C23.3056 19.2713 23.1935 19.5763 23.0884 19.8596C22.8231 20.5749 22.6009 21.1887 22.48 21.5405C22.4235 21.7045 22.301 22.0339 22.2077 22.2725C22.1144 22.511 22.0051 22.8038 21.9648 22.9231C21.9246 23.0424 21.8153 23.3474 21.7219 23.6009C21.2149 24.9777 21.1368 25.2575 20.9634 26.3195C20.885 26.7998 20.7479 28.6168 20.7479 29.1763C20.7479 29.6377 20.8723 30.9009 20.9437 31.1648C20.9598 31.2244 21.01 31.3551 21.0552 31.4551C21.1488 31.6625 21.1424 31.701 20.9107 32.3305C20.7141 32.8644 20.7248 33.0748 20.9603 33.3107C21.157 33.5077 21.4384 33.5611 21.6641 33.4442C21.8548 33.3454 22.0037 33.1304 22.135 32.7643C22.3779 32.0869 22.3982 32.0506 22.5886 31.9516C23.022 31.7262 23.7265 31.0327 24.4344 30.1346C24.6695 29.8363 24.8835 29.5659 24.91 29.5335C25.0053 29.4172 25.6079 28.504 25.7077 28.3246C25.7638 28.2238 25.8343 28.1018 25.8644 28.0535C26.3038 27.3479 26.4379 27.0592 26.8376 25.9595C26.9676 25.6016 27.1511 25.1015 27.2454 24.848C27.5324 24.0761 27.8484 23.216 28.0025 22.7876C28.2749 22.0302 28.6421 21.0271 28.7867 20.6458C28.9388 20.2447 29.1243 19.7376 29.3323 19.1547C29.4015 18.9609 29.522 18.6315 29.6001 18.4227C29.6782 18.214 29.7997 17.8846 29.87 17.6907C29.9404 17.4969 30.0623 17.1675 30.1408 16.9588C30.2194 16.75 30.3292 16.445 30.3848 16.281C30.4405 16.117 30.584 15.7269 30.7038 15.4141C30.8236 15.1013 30.9043 14.8301 30.8831 14.8112C30.8619 14.7924 30.6983 14.7263 30.5197 14.6643C30.341 14.6023 30.0365 14.4929 29.843 14.4212C29.6494 14.3495 29.2475 14.2011 28.9497 14.0914C28.6519 13.9818 28.2865 13.8449 28.1376 13.7871C27.8911 13.6915 27.3877 13.508 26.1887 13.0771C25.9505 12.9914 25.7305 12.9209 25.6998 12.9203C25.6691 12.9197 25.6126 12.9986 25.5742 13.0955Z" fill="currentColor"/>
                            </svg>
                        </div>
                    </label>

                    <a href="#" data-bs-toggle="modal" data-bs-target="#modalPorqueAssinar" class="text-decoration-none d-flex align-items-center gap-2">
                        <div class="lf-help-circle">
                            <span class="text-success fw-bold">?</span>
                        </div>
                        <span class="text-success fs-16">Porque eu deveria assinar?</span>
                    </a>
                </div>

                <!-- Campo do Cupom conforme layout da imagem -->
                <h4 class="fs-16 fw-700 text-dark lf-mono-font mt-5 mb-2">Cupom de Desconto (Opcional)</h4>
                
                <form id="form-cupom" action="{{ route('cupom.validar') }}" method="POST">
                    @csrf
                    <div class="lf-coupon-pill-container mb-4">
                        <i class="fas fa-ticket-alt lf-ticket-icon"></i>
                        <input type="text" class="lf-coupon-input" id="codigo_cupom" name="codigo_cupom"
                               placeholder="Ex: CTXXXXXX-Y">
                        <button type="button" class="btn lf-coupon-pill-btn" id="btn-aplicar-cupom" disabled>
                            <i class="fas fa-tag me-2"></i>Aplicar
                        </button>
                    </div>
                </form>
                <div id="cupom-feedback" class="mb-3 lf-coupon-feedback"></div>
                <!-- Fim do Campo do Cupom -->

                <div class="payment-summary mt-4 lf-receipt-container">

                    <!-- Cabeçalho do licenciamento -->
                    <div class="lf-receipt-row">
                        <div>
                            <div class="lf-receipt-title">
                                COMPOSITOR TOP LTDA
                            </div>
                            <div class="lf-receipt-item"><strong>ENDEREÇO:</strong> <span
                                    id="resumo_endereco" class="lf-receipt-val">Rua José Alves, 40, Nova Brasília de Itapuã</span>
                            </div>
                            <div class="lf-receipt-item"><strong>CIDADE/UF:</strong> <span
                                    id="resumo_cidade_uf" class="lf-receipt-val">Salvador/BA</span></div>
                            <div class="lf-receipt-item"><strong>CNPJ:</strong> <span id="resumo_cnpj"
                                                                                                      class="lf-receipt-val">19.161.647.0001-23</span>
                            </div>
                        </div>
                        <div class="d-flex align-items-center">
                            <img src="{{ config('app.url') . '/images/icon-datetime.svg' }}" alt="Data" class="lf-receipt-icon-img">
                            <div class="text-start">
                                <div class="lf-receipt-footer-text" id="resumo_data">08/06/2025</div>
                                <div class="lf-receipt-footer-text" id="resumo_hora">05:27:52</div>
                            </div>
                        </div>
                    </div>

                    <div class="lf-receipt-divider-dashed"></div>

                    <div class="text-center mb-4">
                        <h5 class="text-dark fs-24 fw-700 text-uppercase mb-4 lf-mono-font">
                            RESUMO DO LICENCIAMENTO</h5>
                    </div>

                    <div class="lf-receipt-grid">
                        <div class="lf-receipt-label">ITEM DESC.</div>
                        <div class="lf-receipt-value">DETALHES/VALOR</div>

                        <div class="lf-receipt-item-label">001 COMPOSITOR:</div>
                        <div id="resumo_compositor_principal" class="lf-receipt-item-value">Não informado</div>

                        <div class="lf-receipt-item-label">002 TIPO DE LICENCIAMENTO:</div>
                        <div id="resumo_tipo_liberacao" class="lf-receipt-item-value">Não informado</div>

                        <div class="lf-grid-col-1 lf-p-0 fw-bold">003 VIGÊNCIA:</div>
                        <div id="resumo_vigencia" class="lf-grid-col-2 lf-p-0 lf-receipt-val">12 meses</div>

                        <div class="lf-grid-col-1 lf-p-0 fw-bold">004 FORMATO:</div>
                        <div id="resumo_formato_disponibilidade" class="lf-grid-col-2 lf-p-0 lf-receipt-val">Não informado</div>

                        <div class="lf-grid-col-1 lf-p-0 fw-bold">005 % POR COMPOSITOR:</div>
                        <div id="resumo_percentual" class="lf-grid-col-2 lf-p-0 lf-receipt-val">0.00%</div>

                        <div class="lf-grid-col-1 lf-p-0 fw-bold">006 % POR PARCEIROS:</div>
                        <div id="resumo_compositores_parceiros" class="lf-grid-col-2 lf-p-0 lf-receipt-val">Nenhum compositor parceiro</div>

                        <div class="lf-grid-col-span-all lf-border-dashed-bottom lf-m-y-8"></div>

                        <div class="lf-grid-col-1 lf-p-y-16 lf-p-t-16 lf-p-b-8 fw-bold">CUSTO DE GERAÇÃO:</div>
                        <div id="valor-subtotal" class="lf-grid-col-2 lf-p-y-16 fw-bold">--</div>

                        <div id="assinatura-digital-linha" class="lf-grid-col-1 lf-p-y-8 fw-bold">
                            ASSINATURA DIGITAL:
                        </div>
                        <div class="lf-grid-col-2 lf-p-y-8 fw-bold">
                            <span id="valor-assinatura-digital" class="lf-badge-danger-alt">--</span>
                        </div>

                        <div id="saldo-creditos-linha" class="lf-grid-col-1 lf-p-y-8 fw-bold">
                            SEU SALDO ATUAL:
                        </div>
                        <div class="lf-grid-col-2 lf-p-y-8 fw-bold">
                            <span id="valor-saldo-creditos" class="lf-badge-green-alt user-balance-value">{{ $creditsConfig['user_credits'] ?? 0 }} crédito(s)</span>
                        </div>

                        <div id="desconto-cupom-linha" class="lf-grid-col-1 lf-p-y-8 fw-bold">
                            DESCONTO CUPOM:
                        </div>
                        <div class="lf-grid-col-2 lf-p-y-8 fw-bold">
                            <span id="valor-desconto-cupom" class="lf-badge-cupom">--</span>
                        </div>

                        <div class="lf-grid-col-span-all lf-border-double-sep lf-m-y-8"></div>

                        <div class="lf-grid-col-1 lf-p-y-16 fw-bold lf-fs-16">TOTAL A DEDUZIR</div>
                        <div id="valor-total" class="lf-grid-col-2 lf-p-y-16 fw-bold lf-fs-16 text-danger">
                            --
                        </div>

                        <div id="saldo-projetado-linha" class="lf-grid-col-1 lf-p-y-8 fw-bold lf-text-blue-darker">
                            SEU NOVO SALDO SERÁ:
                        </div>
                        <div class="lf-grid-col-2 lf-p-y-8 fw-bold">
                            <span id="valor-saldo-projetado" class="lf-badge-saldo">--</span>
                        </div>
                    </div>
                </div>

                <input type="hidden" id="coupon_id_aplicado" value="">
                <input type="hidden" id="valor_desconto_final" value="0">

                <!-- Debug das configurações de pagamento -->
                @php
                    $debugConfig = $paymentConfig ?? [];
                    $creditsEnabled = ($creditsConfig['enabled'] ?? false);
                    $userCredits = ($creditsConfig['user_credits'] ?? 0);
                    $contractCost = ($creditsConfig['cost'] ?? 1);
                    $pixEnabled = ($paymentConfig['pix_enabled'] ?? true) === true;
                    $cardEnabled = ($paymentConfig['card_enabled'] ?? true) === true;
                @endphp

                @if($creditsEnabled && auth()->check())
                    <div class="credits-payment-container p-0 mb-4">
                        <div id="dynamic-credits-button-container">
                            @if($userCredits >= $contractCost)
                                <div>
                                    <button type="button" class="btn btn-success btn-lg w-100 py-3 rounded-pill shadow-lg border-0 lf-grad-success fw-600" id="btn-gerar-com-creditos">
                                        <i class="fas fa-magic me-2"></i> Confirmar e Gerar Contrato
                                    </button>
                                </div>
                            @else
                                <div>
                                    <button type="button" onclick="window.openBuyCreditsModal()" class="btn btn-success btn-lg w-100 py-3 rounded-pill shadow-lg border-0 fw-600" style="background-color: #74B882 !important;">
                                        <i class="fas fa-shopping-cart me-2"></i> Comprar Créditos para Liberar
                                    </button>
                                    <p class="mt-3 text-center small text-danger font-weight-bold">Você não possui créditos suficientes.</p>
                                </div>
                            @endif
                        </div>
                    </div>

                    {{-- Manter PIX/Cartão ocultos mas disponíveis via toggle se necessário (opcional) --}}
                    @if(config('payment.allow_switch_to_direct_payment', false))
                        <div class="text-center mt-3">
                            <button type="button" class="btn btn-link btn-sm text-muted" onclick="$('.payment-buttons-legacy').toggle()">
                                Outras formas de pagamento
                            </button>
                        </div>
                        <div class="payment-buttons-legacy payment-buttons mt-3 gap-2 d-none">
                            @if($pixEnabled)
                                <button type="button" class="btn btn-outline-success btn-sm" id="btn-pagar-pix-legacy">PIX</button>
                            @endif
                            @if($cardEnabled)
                                <button type="button" class="btn btn-outline-primary btn-sm" id="btn-pagar-cartao-legacy">Cartão</button>
                            @endif
                        </div>
                    @endif
                @elseif(!$pixEnabled && !$cardEnabled && !($paymentConfig['free_enabled'] ?? true))
                    <div class="alert alert-danger text-center">
                        <i class="fas fa-exclamation-triangle me-2"></i>
                        <strong>Erro de Configuração:</strong><br>
                        Nenhuma forma de pagamento está disponível no momento.<br>
                        Entre em contato com o suporte técnico.
                    </div>
                @elseif(!$pixEnabled && !$cardEnabled && ($paymentConfig['free_enabled'] ?? true))
                    <div class="alert alert-info text-center">
                        <i class="fas fa-gift me-2"></i>
                        <strong>Pagamento Gratuito Disponível:</strong><br>
                        No momento, apenas cupons de gratuidade estão sendo aceitos como forma de pagamento.<br>
                        <small class="text-muted">Utilize um cupom de desconto de 100% para prosseguir.</small>
                    </div>
                    <div class="payment-buttons mt-5 gap-3 d-flex justify-content-between">
                        @if($pixEnabled)
                            <button type="button"
                                    class="btn lf-btn-success flex-fill h-54 fs-18 fw-600 lf-shadow-sm"
                                    id="btn-pagar-pix">
                                <i class="fas fa-qrcode me-2 fs-20"></i>
                                Pagar com PIX
                            </button>
                        @endif

                        @if($cardEnabled)
                            <button type="button"
                                    class="btn lf-btn-indigo flex-fill h-54 fs-18 fw-600 lf-shadow-sm"
                                    id="btn-pagar-cartao">
                                <i class="fas fa-credit-card me-2 fs-20"></i>
                                Pagar com Cartão
                            </button>
                        @endif
                    </div>

                    @if($paymentConfig['free_enabled'] ?? true)
                        <div id="pagamento-gratis-container" class="mt-3 d-none">
                            <button id="btn-pagamento-gratis" class="btn lf-btn-success btn-lg w-100 h-54 fs-18 fw-600 lf-shadow-sm">
                                <i class="fas fa-check-circle me-2 fs-20"></i>
                                Finalizar Pagamento Grátis
                            </button>
                        </div>
                    @endif
                @endif

                <div class="d-flex justify-content-between mt-4">
                    <button type="button" class="btn btn-secondary" id="btn-back-step10">
                        <i class="fas fa-arrow-left"></i> Anterior
                    </button>
                    <div>
                        <button type="button" class="btn btn-success text-white" id="btn-gerar-contrato-demo"
                                onclick="gerarContratoInline(true); return false;">
                            <i class="fas fa-file-contract"></i> Gerar Contrato
                        </button>
                    </div>
                </div>
            </div>

            <!-- Etapa 11: Pós-Pagamento -->