<style>
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&family=Montserrat:wght@400;500;600;700&display=swap');

/* Fix para garantir que o SweetAlert fique na frente deste modal */
.swal2-container {
    z-index: 99999 !important;
}

/* Modern Credit Selection Modal Styles */
.donation-modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(15, 23, 42, 0.85); /* Darker indigo background */
    backdrop-filter: blur(8px);
    display: none;
    align-items: center;
    justify-content: center;
    z-index: 2000; /* Lower than SweetAlert if possible, but we will force Swal higher */
    padding: 20px;
}

.donation-modal {
    font-family: 'Outfit', 'Montserrat', sans-serif !important;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    background: #ffffff;
    width: 100%;
    max-width: 500px;
    border-radius: 24px;
    box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
    overflow: hidden;
    position: relative;
    animation: modalSlideUp 0.4s cubic-bezier(0.165, 0.84, 0.44, 1);
}

/* Garante a fonte nos textos mas NÃO quebra os ícones */
.donation-modal h4, 
.donation-modal p, 
.donation-modal span, 
.donation-modal div, 
.donation-modal button:not(.donation-modal-close) {
    font-family: 'Outfit', 'Montserrat', sans-serif !important;
}

@keyframes modalSlideUp {
    from { opacity: 0; transform: translateY(30px) scale(0.98); }
    to { opacity: 1; transform: translateY(0) scale(1); }
}

@keyframes modalSlideDown {
    from { opacity: 1; transform: translate(0, 0) scale(1); }
    to { opacity: 0; transform: translate(50px, 50px) scale(0.9); }
}

@keyframes overlayFadeOut {
    from { opacity: 1; }
    to { opacity: 0; }
}

.donation-modal-overlay.closing {
    animation: overlayFadeOut 0.5s ease forwards;
    pointer-events: none;
}

.donation-modal.closing {
    animation: modalSlideDown 0.5s cubic-bezier(0.165, 0.84, 0.44, 1) forwards;
}

.donation-modal-header {
    background: #fff;
    padding: 24px 30px;
    border-bottom: 1px solid #f1f5f9;
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.donation-modal-title {
    font-size: 20px;
    font-weight: 800;
    color: #f59e0b; /* Vibrant Orange */
    font-family: 'Outfit';
    display: flex;
    align-items: center;
    gap: 12px;
}

.hm-close-btn {
    position: absolute;
    top: 25px;
    right: 25px;
    width: 40px; height: 40px;
    border: none;
    border-radius: 50% !important;
    background: rgba(255,255,255,0.9) !important;
    color: #886adf !important;
    font-size: 24px !important;
    font-weight: 900 !important;
    display: flex !important;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    z-index: 2001;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    text-decoration: none;
    box-shadow: 0 4px 15px rgba(0,0,0,0.1);
    line-height: 1;
}

.hm-close-btn:hover {
    background: #fff !important;
    color: #704ec3 !important;
    transform: scale(1.1) rotate(90deg) !important;
    box-shadow: 0 6px 20px rgba(136,106,223,0.25) !important;
}

.donation-modal-body {
    padding: 30px;
    max-height: 80vh;
    overflow-y: auto;
}

/* Credit Package List */
.credit-package-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-top: 20px;
}

.credit-package-item {
    display: flex;
    align-items: center;
    padding: 18px;
    background: #fff;
    border: 2px solid #f1f5f9;
    border-radius: 16px;
    cursor: pointer;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    gap: 15px;
}

.credit-package-item:hover {
    border-color: #f59e0b;
    background: #fffcf0;
    transform: translateX(8px);
}

.credit-package-icon {
    width: 50px;
    height: 50px;
    background: #fff8eb;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #f59e0b;
    font-size: 22px;
    flex-shrink: 0;
}

.credit-package-info {
    flex-grow: 1;
    min-width: 0; /* Permite que o flex child encolha se necessário */
}

.credit-package-info h4 {
    margin: 0;
    font-size: 16px;
    font-weight: 700;
    color: #1e293b;
    margin-bottom: 2px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.credit-package-info p {
    margin: 0;
    font-size: 13px;
    color: #64748b;
    line-height: 1.4;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.credit-package-price {
    font-size: 18px;
    font-weight: 800;
    color: #0f172a;
    white-space: nowrap;
    flex-shrink: 0; /* Impede que o preço seja espremido */
}

/* Success Elements */
.check-mark-success {
    width: 80px;
    height: 80px;
    background: #dcfce7;
    color: #16a34a;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 40px;
    margin: 0 auto 24px;
}

.qr-code-container {
    background: #fff;
    padding: 20px;
    border-radius: 20px;
    border: 1px solid #e2e8f0;
    display: inline-block;
    margin: 20px 0;
    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
}

.qr-code-container img, .qr-code-container canvas {
    max-width: 220px;
    height: auto;
    display: block;
}

/* Scrollbar styling for modal body */
.donation-modal-body::-webkit-scrollbar {
    width: 6px;
}
.donation-modal-body::-webkit-scrollbar-track {
    background: transparent;
}
.donation-modal-body::-webkit-scrollbar-thumb {
    background: #e2e8f0;
    border-radius: 10px;
}

/* Platform branding */
.platform-logo-modal {
    height: 32px;
    width: auto;
    object-fit: contain;
}

/* Modal Footer */
.donation-modal-footer {
    padding: 15px 30px;
    background: #f8fafc;
    border-top: 1px solid #f1f5f9;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
}

.pay-protected-mini {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 11px;
    font-weight: 800;
    color: #475569;
    letter-spacing: 0.5px;
}

.pagbank-gif-mini {
    height: 14px;
    width: auto;
}

.pay-tech-info {
    font-size: 10px;
    color: #94a3b8;
    text-transform: uppercase;
    font-weight: 600;
}
</style>
