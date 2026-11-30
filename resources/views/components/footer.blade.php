<!-- Barra de Status do Sistema -->
<footer class="status-bar py-2 mt-5" style="background: linear-gradient(135deg, #1a1a1a 0%, #1f3e8f 50%, #404040 100%); color: #ffffff;">
    <div class="container">
        <div class="row align-items-center">
            <!-- Status do Sistema -->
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
            
            <!-- Informações Técnicas -->
            <div class="col-md-4 text-md-end">
                <div class="tech-info">
                    <small style="color: #ffffff;">
                        Versão: 2025.08.23.1405 | Última atualização: 05/10/2025
                    </small>
                </div>
            </div>
        </div>
        
        <!-- Copyright -->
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
/* Estilos da Barra de Status */
.status-bar {
    background: linear-gradient(135deg, #1a1a1a 0%, #1f3e8f 50%, #404040 100%) !important;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    margin-top: auto;
    font-size: 0.85rem;
    color: #ffffff;
}

.status-info {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
}

.status-label {
    color: #ffffff;
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    margin-bottom: 0.25rem;
}

.status-value {
    font-weight: 600;
    margin-left: 0.25rem;
}

.status-value.online {
    color: #10b981;
}

.status-value.offline {
    color: #ef4444;
}

.tech-info {
    color: #ffffff;
}

/* Responsividade */
@media (max-width: 768px) {
    .status-bar {
        text-align: center;
    }
    
    .status-info {
        justify-content: center;
        margin-bottom: 0.5rem;
    }
    
    .status-label {
        margin-right: 1rem !important;
        margin-bottom: 0.5rem;
    }
    
    .tech-info {
        text-align: center !important;
        margin-top: 0.5rem;
    }
}

@media (max-width: 576px) {
    .status-label {
        display: block;
        margin-right: 0 !important;
        margin-bottom: 0.25rem;
    }
}

/* Animações */
@keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.7; }
}

.status-value.online {
    animation: pulse 2s infinite;
}

/* Dark mode support */
@media (prefers-color-scheme: dark) {
    .status-bar {
        background: linear-gradient(135deg, #0a0a0a 0%, #0f1f4f 50%, #2a2a2a 100%) !important;
    }
}
</style>