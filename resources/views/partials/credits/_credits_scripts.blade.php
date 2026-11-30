<script>
/**
 * SISTEMA INDEPENDENTE DE COMPRA DE CRÉDITOS
 * Versão: 2.0 (Web Audio API & Persistence Refactor)
 */
console.log("[Credits] Script version 2.0 loaded");

// Garantir carregamento da lib de QRCode
if (typeof QRCode === 'undefined') {
    var script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
    document.head.appendChild(script);
}

window.creditConfig = {
    userCpf: "{{ auth()->check() ? preg_replace('/\D/', '', optional(auth()->user())->cpf) : '' }}",
    openProfileModal: function() {
        // Tenta abrir o modal de perfil específico da plataforma
        if (typeof window.openHmProfileModal === 'function') {
            window.openHmProfileModal();
        } else if (typeof window.openLfProfileModal === 'function') {
            window.openLfProfileModal();
        } else {
            // Caso em página genérica (ex: Meus Contratos), exibe alerta e redireciona
            Swal.fire({
                title: 'CPF Necessário',
                text: 'Para gerar o pagamento via Pix, o banco exige seu CPF. Por favor, preencha-o no seu perfil.',
                icon: 'info',
                confirmButtonText: 'Ir para o Início',
                showCancelButton: true,
                cancelButtonText: 'Depois',
                confirmButtonColor: '#4f46e5',
            }).then((r) => { 
                if(r.isConfirmed) {
                    if (typeof window.navigate === 'function') {
                        window.navigate('/escritorio-virtual', 'musicas'); // Vai para a raiz do escritório
                    } else {
                        window.location.href='/escritorio-virtual';
                    }
                }
            });
        }
    },
    onSuccess: function() {
        // Tenta disparar os callbacks de atualização de crédito disponíveis
        if (typeof window.fetchUserCredits === 'function') {
            window.fetchUserCredits();
        } else if (typeof window.checkProfileCompletion === 'function') {
            window.checkProfileCompletion();
        } else {
            // Fallback: recarrega a página para atualizar saldo no header
             window.location.reload(); 
        }
    }
};

window.openBuyCreditsModal = async function() {
    var modal = document.getElementById('buyCreditsModal');
    if (modal) {
        modal.style.display = 'flex';
        resetCreditModal();
        await refreshCreditPackageList();
    }
};

window.refreshCreditPackageList = async function() {
    var container = document.getElementById('package-list-container');
    if (!container) return;

    // Garante que o usuário veja o estado de carregamento e não dados antigos
    container.innerHTML = `
        <div class="text-center py-5">
            <div class="spinner-border text-warning" role="status" style="width: 2.5rem; height: 2.5rem;"></div>
            <p class="mt-3 text-muted fw-bold">Consultando valores atualizados...</p>
        </div>
    `;

    try {
        // Cache-buster (?t=) garante que busquemos a informação mais recente do servidor
        var response = await fetch('/api/credits/packages?t=' + Date.now());
        var data = await response.json();
        
        console.log("[Credits] Packages response received:", data);

        var packages = [];
        // Lógica Robusta: Aceita tanto {success: true, packages: []} quanto o array direto []
        if (data && data.packages && Array.isArray(data.packages)) {
            packages = data.packages;
        } else if (Array.isArray(data)) {
            packages = data;
        } else if (data && typeof data === 'object' && data.success === true) {
             // Caso venha sucesso mas sem a chave packages explicitamente (raro, mas possível dependendo da versão do Laravel)
             packages = Object.values(data).filter(v => typeof v === 'object' && v.price);
        }

        if (packages.length > 0) {
            renderCreditPackages(packages);
        } else {
            container.innerHTML = '<div class="alert alert-warning text-center">Nenhum pacote disponível no momento.</div>';
        }
    } catch (e) {
        console.error("[Credits] Failed to refresh packages:", e);
        container.innerHTML = '<div class="alert alert-danger text-center">Erro ao conectar com o servidor. Verifique sua rede.</div>';
    }
};

function renderCreditPackages(packages) {
    var container = document.getElementById('package-list-container');
    if (!container) return;

    var html = '';
    packages.forEach(pkg => {
        // Fallback robusto para o nome e preço
        var packageName = pkg.name || `${pkg.credits} Créditos`;
        var packagePrice = pkg.price || 0;
        var priceFormatted = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(packagePrice);
        
        html += `
            <div class="credit-package-item" onclick="window.selectCreditPackage(${pkg.id})">
                <div class="credit-package-icon">
                    <i class="${pkg.icon || 'fas fa-coins'}"></i>
                </div>
                <div class="credit-package-info">
                    <h4>
                        ${packageName}
                        <span class="badge" style="background: #f59e0b; font-size: 10px; color: white; padding: 4px 8px; border-radius: 6px; margin-left: 8px;">
                            ${pkg.credits} Créditos
                        </span>
                    </h4>
                    <p>${pkg.description || ''}</p>
                </div>
                <div class="credit-package-price">${priceFormatted}</div>
            </div>
        `;
    });

    if (html === '') {
        html = '<div class="alert alert-warning text-center">Nenhum pacote disponível.</div>';
    }
    container.innerHTML = html;
}

window.closeBuyCreditsModal = function() {
    var modal = document.getElementById('buyCreditsModal');
    if (modal) {
        var panel = modal.querySelector('.donation-modal');
        modal.classList.add('closing');
        if (panel) panel.classList.add('closing');

        setTimeout(() => {
            modal.style.display = 'none';
            modal.classList.remove('closing');
            if (panel) panel.classList.remove('closing');
            if (window.creditPollingInterval) clearInterval(window.creditPollingInterval);
        }, 500);
    }
};

function resetCreditModal() {
    var sel = document.getElementById('creditSelection');
    if (sel) sel.style.display = 'block';
    
    var load = document.getElementById('creditLoading');
    if (load) load.style.display = 'none';

    var pix = document.getElementById('creditPixSection');
    if (pix) pix.style.display = 'none';

    var succ = document.getElementById('creditSuccess');
    if (succ) succ.style.display = 'none';
    
    var btnSim = document.getElementById('btnSimulateCredit');
    if (btnSim) {
        btnSim.disabled = false;
        btnSim.innerHTML = '<i class="fas fa-bolt me-1"></i> Simular Pagamento (Sandbox)';
    }

    if (window.creditPollingInterval) clearInterval(window.creditPollingInterval);
}

window.selectCreditPackage = async function(packageId) {
    // 1. Validar CPF (Exigência do PagSeguro para PIX)
    if (!window.creditConfig.userCpf) {
        Swal.fire({
            title: 'CPF Necessário',
            text: 'Para gerar o pagamento via Pix, o banco exige seu CPF. Por favor, preencha-o no seu perfil.',
            icon: 'info',
            showCancelButton: true,
            confirmButtonText: 'Preencher Agora',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#4f46e5',
        }).then((result) => {
            if (result.isConfirmed) {
                window.closeBuyCreditsModal();
                window.creditConfig.openProfileModal();
            }
        });
        return;
    }

    // 2. Mostrar Loader
    document.getElementById('creditSelection').style.display = 'none';
    document.getElementById('creditLoading').style.display = 'block';

    try {
        console.log("[Credits] Sending buy request for package:", packageId);
        var response = await fetch('/credits/buy', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.content || ''
            },
            body: JSON.stringify({ package_id: packageId })
        });

        console.log("[Credits] Buy request status:", response.status);

        if (response.status === 419) throw new Error('419 Page Expired');
        
        var data;
        try {
            data = await response.json();
        } catch (jsonErr) {
            console.error("[Credits] Failed to parse JSON response:", jsonErr);
            throw new Error('Servidor retornou uma resposta inválida. Tente novamente.');
        }

        document.getElementById('creditLoading').style.display = 'none';

        if (data && data.success) {
            console.log("[Credits] Order created successfully:", data.id);
            var qrImg = document.getElementById('creditQrCodeLegacy');
            var pixKey = data.qr_code;
            
            generateLocalCreditQr(pixKey);

            var pixKeyEl = document.getElementById('creditPixKey');
            if (pixKeyEl) pixKeyEl.innerText = pixKey;

            var pixSect = document.getElementById('creditPixSection');
            if (pixSect) pixSect.style.display = 'block';

            // Sandbox Simulation UI (Apenas em ambiente de desenvolvimento)
            var isProduction = {{ app()->environment('production') ? 'true' : 'false' }};
            var isSandbox = {{ config('services.pagbank.sandbox') ? 'true' : 'false' }};
            var simArea = document.getElementById('creditSimulationArea');
            if (simArea && !isProduction && (isSandbox || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
                simArea.style.display = 'block';
            }

            // Iniciar Polling — backend retorna campo 'id', não 'order_id'
            window.currentOrderId = data.id;
            startCreditPolling(data.id);
        } else {
            console.error("[Credits] Server returned error:", data?.error);
            Swal.fire('Erro', (data && data.error) ? data.error : 'Não foi possível gerar o pagamento', 'error');
            document.getElementById('creditSelection').style.display = 'block';
        }
    } catch (e) {
        console.error("[Credits] Critical fetch error:", e);
        var errorMsg = 'Ocorreu um erro de conexão.';
        if (e.message && e.message.includes('419')) {
            errorMsg = 'Sessão expirada. Por favor, recarregue a página.';
        } else if (e.message) {
            errorMsg = e.message;
        }
        Swal.fire('Erro', errorMsg, 'error');
        document.getElementById('creditSelection').style.display = 'block';
        document.getElementById('creditLoading').style.display = 'none';
    }
};

window.copyCreditPix = function(btnElement) {
    var pixKeyEl = document.getElementById('creditPixKey');
    if (!pixKeyEl) return;
    var key = pixKeyEl.innerText;
    var btn = btnElement || document.querySelector('.btn-copy-pix');
    if (!btn) return; // Prevent TypeError if button not found yet
    
    var originalHtml = btn.innerHTML;
    
    var showSuccess = () => {
        // Alerta visual no botão
        btn.innerHTML = '<i class="fas fa-check me-2"></i> Copiado!';
        btn.classList.add('btn-success');
        btn.classList.remove('btn-primary');
        btn.style.setProperty('border', '3px solid #05d805', 'important');
        
        // Toast
        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Código Copiado!',
            showConfirmButton: false,
            timer: 2000
        });

        setTimeout(() => {
            btn.innerHTML = originalHtml;
            btn.classList.remove('btn-success');
            btn.classList.add('btn-primary');
            btn.style.removeProperty('border');
        }, 2000);
    };

    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(key).then(showSuccess);
    } else {
        // Fallback para contextos não-seguros (HTTP)
        var textArea = document.createElement("textarea");
        textArea.value = key;
        textArea.style.position = "fixed";
        textArea.style.left = "-999999px";
        textArea.style.top = "-999999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        
        try {
            document.execCommand('copy');
            showSuccess();
        } catch (err) {
            console.error('Erro ao copiar (fallback):', err);
        }
        
        document.body.removeChild(textArea);
    }
};

function startCreditPolling(orderId) {
    if (window.creditPollingInterval) clearInterval(window.creditPollingInterval);
    
    console.log(`[Credits] Starting payment polling for order: ${orderId}`);
    window.creditPollingInterval = setInterval(async () => {
        try {
            console.log(`[Credits] Checking status for order: ${orderId}...`);
            var r = await fetch(`/credits/status/${orderId}`);
            var data = await r.json();
            
            if (data.success && data.status === 'PAID') {
                console.log(`[Credits] Payment confirmed!`);
                clearInterval(window.creditPollingInterval);
                showCreditSuccess();
            }
        } catch (e) {
            console.warn("[Credits] Polling error:", e);
        }
    }, 4000); // Slightly longer interval (4s)
}

function showCreditSuccess() {
    var pixSect = document.getElementById('creditPixSection');
    if (pixSect) pixSect.style.display = 'none';

    var succSect = document.getElementById('creditSuccess');
    if (succSect) succSect.style.display = 'block';
    
    // Trigger callback
    window.creditConfig.onSuccess();
}

// --- Universal UI State Management ---
window.fetchUserCredits = async function() {
    // Bloqueia polling inútil se o usuário sequer estiver logado no sistema
    if (!{{ auth()->check() ? 'true' : 'false' }}) return null;

    try {
        var response = await fetch('/credits/balance');
        
        // Se a sessão expirou e o laravel tentou retornar a página de login HTML, evitamos o crash de json parse
        var contentType = response.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
            console.warn("[Credits] Fetch balance aborted: Server returned non-JSON response (possibly expired session).");
            return null;
        }

        var data = await response.json();
        
        if (data.success) {
            var credits = data.credits;
            
            // 1. Update Global Variables
            window.hmUserCredits = credits;
            window.userCredits = credits; // Sync for LiberaFácil generator
            window.hmUserPlan = credits > 0 ? 'paid' : 'free';
            
            // 2. Update Known Selectors (only those containing the numeric value)
            var selectors = [
                '#hmUserCreditsDropdown',     // Hitmaker Dropdown (inner span)
                '.hm-credits-pill .credits-count', // Hitmaker Header
                '.user-balance-value',         // Universal class added to <b> tags
                '#userCreditsTop'             // Generic Top Bar ID
            ];
            
            selectors.forEach(sel => {
                document.querySelectorAll(sel).forEach(el => {
                    if (el.tagName === 'SPAN' || el.tagName === 'DIV' || el.tagName === 'B') {
                        el.innerText = credits;
                    }
                });
            });

            // 3. Update Text-based elements (contains "CRÉDITOS")
            // This is a safety for cases where IDs might be missing
            document.querySelectorAll('span, b, strong').forEach(el => {
                if (el.innerText && el.innerText.includes('CRÉDITOS')) {
                    var parent = el.closest('div, a, li');
                    if (parent && parent.innerText.includes(credits.toString())) {
                         // Likely already updated by a more specific selector
                         return;
                    }
                    // If it contains the word but looks like a balance display, we might need manual regex here
                    // but for now the ID-based approach is safer.
                }
            });

            if (window.GateKeeper && typeof window.GateKeeper.refresh === 'function') {
                window.GateKeeper.refresh();
            }

            // 5. Especifico para LiberaFácil - Atualizar Resumo do Checkout
            if (typeof window.atualizarResumoLiberacao === 'function') {
                window.atualizarResumoLiberacao();
                console.log('[Credits] Checkout UI Updated via LiberaFácil handler');
            }
            
            console.log(`[Credits] UI Updated: ${credits} credits`);
            return credits;
        }
    } catch (e) {
        console.error("[Credits] Failed to fetch updated balance:", e);
    }
};

window.simulateCreditPayment = async function() {
    if (!window.currentOrderId) {
        Swal.fire('Erro', 'Nenhum pedido ativo para simulação.', 'error');
        return;
    }

    var btn = document.getElementById('btnSimulateCredit');
    var originalText = btn.innerHTML;
    btn.disabled = true;
    btn.innerText = 'Simulando...';
    
    try {
        var response = await fetch(`/credits/simulate/${window.currentOrderId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.content || ''
            }
        });
        
        var data = await response.json();
        
        if (data.success) {
            Swal.fire({
                title: 'Pagamento Simulado',
                text: 'O pagamento foi processado com sucesso no servidor!',
                icon: 'success',
                timer: 2000
            });
            // O poller cuidará do resto assim que detectar o status PAID
        } else {
            throw new Error(data.error || 'Falha na simulação');
        }
    } catch (e) {
        console.error("Simulation error:", e);
        Swal.fire('Erro', e.message, 'error');
        btn.disabled = false;
        btn.innerHTML = originalText;
    }
};

function generateLocalCreditQr(text, retry = 0) {
    var container = document.getElementById('creditQrCodeDynamic');
    
    if (typeof QRCode === 'undefined') {
        if (retry < 5) {
            console.warn("QRCode lib still loading, retrying in 500ms...");
            container.innerHTML = '<p class="text-muted small">Carregando gerador...</p>';
            setTimeout(() => generateLocalCreditQr(text, retry + 1), 500);
            return;
        }
        container.innerHTML = '<p class="text-danger small">Erro ao carregar gerador de QR Code</p>';
        return;
    }

    container.innerHTML = '';
    new QRCode(container, {
        text: text,
        width: 220,
        height: 220,
        colorDark: "#000000",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.M
    });
}
window.generateLocalCreditQr = generateLocalCreditQr;

// Suporte para fechar no ESC
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') window.closeBuyCreditsModal();
});

// --- Sincronização Inteligente entre Abas ---
if (typeof window.lastCreditSyncTime === 'undefined') {
    window.lastCreditSyncTime = Date.now();
}
if (typeof window.SYNC_THROTTLE_MS === 'undefined') {
    window.SYNC_THROTTLE_MS = 3000; // Mínimo de 3 segundos entre atualizações automáticas
}

async function autoSyncCredits() {
    var now = Date.now();
    if (now - window.lastCreditSyncTime < window.SYNC_THROTTLE_MS) return;
    
    window.lastCreditSyncTime = now;

    // Se estiver na página de extrato, recarrega a página inteira para ver novas transações
    // (Apenas se o modal de compra não estiver aberto no momento)
    var modal = null;
    try {
        modal = document.getElementById('buyCreditsModal');
    } catch (e) {
        console.error('[CREDITS-SYNC] Error getting buyCreditsModal element:', e);
    }
    
    var isModalOpen = modal && modal.style.display !== 'none' && modal.style.display !== '';
    
    if (document.body.classList.contains('extrato-page') && !isModalOpen) {
        console.log('[Credits] Extrato page detected, reloading to sync transactions...');
        window.location.reload();
        return;
    }
    
    if (typeof window.fetchUserCredits === 'function') {
        try {
            await window.fetchUserCredits();
        } catch (e) {
            console.error('[CREDITS-SYNC] Error calling fetchUserCredits:', e);
        }
    }
}

// 1. Atualizar ao focar na aba
try {
    window.addEventListener('focus', autoSyncCredits);
} catch (e) {
    console.error('[CREDITS-SYNC] Error attaching load/focus listener:', e);
}

// 2. Atualizar ao mudar visibilidade (ex: trocar de aba)
try {
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
            autoSyncCredits();
        }
    });
} catch (e) {
    console.error('[CREDITS-SYNC] Error attaching visibilitychange listener:', e);
}
</script>
