<!-- Componente Independente: Modal de Comprar Créditos -->
<div class="donation-modal-overlay" id="buyCreditsModal">
    <div class="donation-modal">
        <div class="donation-modal-header">
            <div class="donation-modal-title">
                <img src="{{ asset('images/logocompositortop.svg') }}" alt="Compositor.top" class="platform-logo-modal">
                <span>Comprar Créditos</span>
            </div>
            <button type="button" class="hm-close-btn" onclick="window.closeBuyCreditsModal()">
                &times;
            </button>
        </div>
        <div class="donation-modal-body text-center">
            
            <!-- ETAPA 1: Seleção de Pacote -->
            <div id="creditSelection">
                <p class="text-muted mb-4">Escolha um pacote de créditos para gerar seus vídeos sem limitações e com suporte prioritário.</p>
                <div class="credit-package-list text-start" id="package-list-container">
                    <!-- O conteúdo será injetado dinamicamente via JS -->
                    <div class="text-center py-5">
                        <div class="spinner-border text-warning" role="status" style="width: 2.5rem; height: 2.5rem;"></div>
                        <p class="mt-3 text-muted fw-bold">Consultando valores atualizados...</p>
                    </div>
                </div>
            </div>

            <!-- ETAPA 2: Carregando -->
            <div id="creditLoading" style="display:none; padding: 40px 0;">
                <div class="spinner-border text-warning" role="status" style="width: 3rem; height: 3rem; border-width: 0.25em;"></div>
                <h5 class="mt-4 fw-bold">Gerando seu Pix...</h5>
                <p class="text-muted">Aguarde um instante enquanto conectamos ao banco.</p>
            </div>

            <!-- ETAPA 3: QR Code e Pagamento -->
            <div id="creditPixSection" style="display:none;">
                <p class="fw-bold mb-3">Pague agora e receba seus créditos na hora!</p>
                <div class="qr-code-container" id="creditQrCodeContainer">
                    <img id="creditQrCodeLegacy" src="" alt="QR Code PIX" style="display:none;">
                    <div id="creditQrCodeDynamic"></div>
                </div>
                
                @if(!app()->environment('production'))
                <!-- Sandbox Simulation -->
                <div id="creditSimulationArea" style="display:none; margin: 15px 0;">
                    <button type="button" id="btnSimulateCredit" onclick="window.simulateCreditPayment()" 
                        class="btn btn-warning w-100 fw-bold py-2 rounded-3 shadow-sm">
                        <i class="fas fa-bolt me-2"></i> Simular Pagamento (Sandbox)
                    </button>
                </div>
                @endif

                <div class="pix-copy-section mt-3">
                    <p class="small text-muted mb-2 text-start px-2">Ou copie o código abaixo:</p>
                    <div class="pix-key-box" style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 15px; border-radius: 12px; text-align: left;">
                        <span id="creditPixKey" style="font-size: 11px; word-break: break-all; max-height: 40px; overflow-y: auto; display: block; color: #475569; font-family: 'Courier New', monospace; letter-spacing: 0.5px;"></span>
                        <button type="button" onclick="window.copyCreditPix(this)" class="btn btn-primary btn-copy-pix w-100 mt-3 fw-bold py-2 rounded-3" style="background: #4f46e5; border: none;">
                            <i class="fas fa-copy me-2"></i> Copiar Código Pix
                        </button>
                    </div>
                </div>

                <div class="mt-4 p-3 rounded-3" style="background: #f0f9ff; border: 1px solid #e0f2fe;">
                    <small class="text-primary fw-bold">
                        <i class="fas fa-sync fa-spin me-2"></i> 🔄 Validando seu pagamento em tempo real...
                    </small>
                </div>
            </div>

            <!-- ETAPA 4: Sucesso -->
            <div id="creditSuccess" style="display:none; padding: 20px 0;">
                <div class="check-mark-success">
                    <i class="fas fa-check"></i>
                </div>
                <h3 class="fw-bold mt-2" style="font-family: 'Outfit'; color: #0f172a;">Pagamento Realizado!</h3>
                <p class="text-muted px-4">Seus créditos já estão disponíveis na sua conta. Aproveite todos os recursos do sistema.</p>
                <div class="mt-4">
                    <button type="button" class="btn btn-success w-100 py-3 rounded-pill fw-bold" 
                        style="font-size: 16px; background: #16a34a; border: none; box-shadow: 0 10px 15px -3px rgba(22, 163, 74, 0.3);"
                        onclick="window.closeBuyCreditsModal()">
                        Continuar
                    </button>
                </div>
            </div>
        </div>
        
        <div class="donation-modal-footer">
            <div class="pay-protected-mini">
                <i class="fa fa-lock"></i>
                SITE SEGURO
                <img src="{{ asset('images/pagbank-logo-animado.gif') }}" class="pagbank-gif-mini">
            </div>
            <div class="pay-tech-info">
                Este checkout utiliza tecnologia PagBank
            </div>
        </div>
    </div>
</div>
