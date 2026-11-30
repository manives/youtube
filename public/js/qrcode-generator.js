/**
 * QR Code Generator para Compositor Top
 * Gera QR codes quando a imagem não está disponível na API do PagBank
 */

// Função para criar um QR code diretamente no navegador
function generateQRCode(qrCodeText, elementId) {
    // Verificar se já incluímos a biblioteca qrcode.js
    if (typeof QRCode === 'undefined') {
        // Adicionar a biblioteca QRCode.js
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/qrcode.js@1.0.0/qrcode.min.js';
        script.onload = function() {
            // Após carregar a biblioteca, criar o QR code
            createQRCodeElement(qrCodeText, elementId);
        };
        document.head.appendChild(script);
    } else {
        // A biblioteca já está carregada, criar o QR code
        createQRCodeElement(qrCodeText, elementId);
    } 
}

// Função para criar o elemento QR code
function createQRCodeElement(qrCodeText, elementId) {
    const container = document.getElementById(elementId);
    if (!container) {
        if (window.debug) {
            debug.error('Elemento para QR code não encontrado:', elementId);
        }
        return;
    }
    
    // Limpar o container
    container.innerHTML = '';
    
    try {
        // Criar o QR code
        new QRCode(container, {
            text: qrCodeText,
            width: 256,
            height: 256,
            colorDark: '#000000',
            colorLight: '#ffffff',
            correctLevel: QRCode.CorrectLevel.H
        });
        
        if (window.debug) {
            debug.log('QR code gerado com sucesso a partir do texto');
        }
    } catch (error) {
        if (window.debug) {
            debug.error('Erro ao gerar QR code:', error);
        }
        container.innerHTML = '<p class="text-danger">Erro ao gerar QR code. Por favor, use o código PIX para pagamento.</p>';
    }
}

// Função para gerenciar o QR code do PIX (imagem ou gerado)
function handlePixQRCode(data, containerId) {
    const container = document.getElementById(containerId);
    if (!container) {
        if (window.debug) {
            debug.error('Container para QR code não encontrado:', containerId);
        }
        return;
    }
    
    // Limpar mensagens anteriores
    container.innerHTML = '';
    
    // Verificar se temos um QR code válido
    if (!data.qr_code) {
        container.innerHTML = '<p class="text-danger">Código PIX não disponível. Tente novamente.</p>';
        return;
    }
    
    // Se temos a imagem do QR code
    if (data.qr_code_image) {
        const img = document.createElement('img');
        img.src = data.qr_code_image;
        img.alt = 'QR Code para pagamento PIX';
        img.className = 'img-fluid';
        container.appendChild(img);
    } else {
        // Se não temos a imagem, gerar o QR code a partir do texto
        const qrContainer = document.createElement('div');
        qrContainer.id = 'dynamic-qrcode';
        container.appendChild(qrContainer);
        
        // Adicionar mensagem informativa
        const message = document.createElement('p');
        message.className = 'text-info mt-2';
        message.textContent = 'QR code gerado localmente. Use para pagamento ou copie o código PIX abaixo.';
        container.appendChild(message);
        
        // Gerar o QR code
        generateQRCode(data.qr_code, 'dynamic-qrcode');
    }
    
    // Adicionar o código PIX como texto copiável
    const codeContainer = document.createElement('div');
    codeContainer.className = 'pix-code-container mt-3';
    
    const codeLabel = document.createElement('label');
    codeLabel.textContent = 'Código PIX (clique para copiar):';
    codeLabel.className = 'form-label';
    
    const codeInput = document.createElement('input');
    codeInput.type = 'text';
    codeInput.className = 'form-control';
    codeInput.value = data.qr_code;
    codeInput.readOnly = true;
    codeInput.onclick = function() {
        this.select();
        document.execCommand('copy');
        
        // Feedback visual da cópia
        const originalValue = this.value;
        this.value = '✓ Copiado!';
        setTimeout(() => {
            this.value = originalValue;
        }, 1500);
    };
    
    codeContainer.appendChild(codeLabel);
    codeContainer.appendChild(codeInput);
    container.appendChild(codeContainer);
    
    // Adicionar data de expiração
    if (data.expiration_date) {
        const expirationDate = new Date(data.expiration_date);
        const expirationInfo = document.createElement('p');
        expirationInfo.className = 'text-muted mt-2';
        expirationInfo.textContent = `Válido até: ${expirationDate.toLocaleString()}`;
        container.appendChild(expirationInfo);
    }
}

// Exportar funções para uso global
window.qrcodeGenerator = {
    generate: generateQRCode,
    handlePixQRCode: handlePixQRCode
};

debug.log('QR Code Generator carregado'); 