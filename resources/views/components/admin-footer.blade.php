<!-- Componente Footer Administrativo -->
<footer class="status-bar py-2 mt-5" style="background: linear-gradient(135deg, #1a1a1a 0%, #1f3e8f 50%, #404040 100%); color: #ffffff;">
    <div class="container">
        <div class="row align-items-center">
            <div class="col-md-8">
                <div class="status-info">
                    <span class="status-label me-4">
                        <i class="fas fa-server me-1"></i>Servidor: 
                        <span class="status-value online">Online</span>
                    </span>
                    <span class="status-label me-4">
                        <i class="fas fa-database me-1"></i>Banco de Dados: 
                        <span class="status-value online">Conectado</span>
                    </span>
                    <span class="status-label me-4">
                        <i class="fas fa-cloud me-1"></i>Armazenamento: 
                        <span class="status-value online">Disponível</span>
                    </span>
                    <span class="status-label">
                        <i class="fas fa-shield-alt me-1"></i>Segurança: 
                        <span class="status-value online">Ativa</span>
                    </span>
                </div>
            </div>
            <div class="col-md-4 text-md-end">
                <div class="tech-info">
                    <small style="color: #ffffff;">
                        Versão: 2025.08.23.1405 | Última atualização: 05/10/2025
                    </small>
                </div>
            </div>
        </div>
        <div class="row mt-2">
            <div class="col-12 text-center">
                <small style="color: #ffffff;">
                    © 2025 compositor.top. Todos os direitos reservados.
                </small>
            </div>
        </div>
    </div>
</footer>

<style>
.status-bar {
    background: linear-gradient(135deg, #1a1a1a 0%, #1f3e8f 50%, #404040 100%) !important;
    border-top: none !important;
    margin-top: 50px !important;
    position: relative;
    z-index: 1000;
}

.status-info {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 1rem;
}

.status-label {
    font-size: 0.875rem;
    font-weight: 500;
    color: #ffffff;
    display: flex;
    align-items: center;
}

.status-value {
    font-weight: 600;
    margin-left: 0.25rem;
}

.status-value.online {
    color: #28a745;
}

.status-value.offline {
    color: #dc3545;
}

.status-value.warning {
    color: #ffc107;
}

.tech-info {
    text-align: right;
}

.tech-info small {
    font-size: 0.75rem;
    opacity: 0.9;
}

/* Responsividade */
@media (max-width: 768px) {
    .status-info {
        flex-direction: column;
        align-items: flex-start;
        gap: 0.5rem;
    }
    
    .status-label {
        font-size: 0.8rem;
    }
    
    .tech-info {
        text-align: center;
        margin-top: 1rem;
    }
    
    .tech-info small {
        font-size: 0.7rem;
    }
}

@media (max-width: 576px) {
    .status-bar {
        padding: 0.75rem 0 !important;
    }
    
    .status-info {
        gap: 0.25rem;
    }
    
    .status-label {
        font-size: 0.75rem;
    }
    
    .status-label.me-4 {
        margin-right: 0 !important;
    }
}

/* Modo escuro */
@media (prefers-color-scheme: dark) {
    .status-bar {
        background: linear-gradient(135deg, #0a0a0a 0%, #0f1f4f 50%, #2a2a2a 100%) !important;
    }
}

/* Animações sutis */
.status-value.online {
    animation: pulse-green 2s infinite;
}

@keyframes pulse-green {
    0% { opacity: 1; }
    50% { opacity: 0.7; }
    100% { opacity: 1; }
}

/* Hover effects */
.status-label:hover {
    opacity: 0.8;
    transition: opacity 0.2s ease;
}

.tech-info:hover small {
    opacity: 1;
    transition: opacity 0.2s ease;
}
</style>
