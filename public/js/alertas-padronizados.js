// Alertas Padronizados para compositor.top
// Centralização de mensagens de salvamento e notificações

// Função para alertas de salvamento de dados
window.mostrarAlertaSalvamento = function(tipo, detalhes = {}) {
    const alertas = {
        'dados-pessoais': {
            icon: 'success',
            title: '✅ Dados Pessoais Salvos',
            html: `
                <div class="text-start">
                    <p><i class="fas fa-check-circle text-success me-2"></i><strong>Dados salvos com sucesso!</strong></p>
                    <p>Suas informações pessoais foram salvas no navegador e estão disponíveis para reutilização.</p>
                    <div class="alert alert-info mt-3">
                        <small><i class="fas fa-info-circle me-1"></i> <strong>Incluído:</strong> Dados Pessoais, Endereço e Contato das Fases 1-3</small>
                    </div>
                    <div class="alert alert-success mt-2">
                        <small><i class="fas fa-lightbulb me-1"></i> <strong>Dica:</strong> Use o botão "Meus Dados" na Fase 1 para importar estes dados em um novo contrato</small>
                    </div>
                </div>
            `,
            confirmButtonText: 'Entendi',
            width: '500px'
        },
        
        'dados-parceiro': {
            icon: 'success',
            title: '✅ Dados do Parceiro Salvos',
            html: `
                <div class="text-start">
                    <p><i class="fas fa-check-circle text-success me-2"></i><strong>Dados do parceiro salvos com sucesso!</strong></p>
                    <p>As informações do parceiro foram salvas e estão disponíveis para compartilhamento.</p>
                    <div class="alert alert-info mt-3">
                        <small><i class="fas fa-info-circle me-1"></i> <strong>Incluído:</strong> Dados das Fases 4-8 (Liberação, Artista, Música, Compositores e Cláusulas)</small>
                    </div>
                    <div class="alert alert-success mt-2">
                        <small><i class="fas fa-share-alt me-1"></i> <strong>Dica:</strong> Compartilhe este JSON com o parceiro para que ele possa importar os dados</small>
                    </div>
                </div>
            `,
            confirmButtonText: 'Entendi',
            width: '500px'
        },
        
        'importacao-sucesso': {
            icon: 'success',
            title: '✅ Importação Concluída',
            html: `
                <div class="text-start">
                    <p><i class="fas fa-check-circle text-success me-2"></i><strong>Dados importados com sucesso!</strong></p>
                    <p><strong>${detalhes.campos || 0} campos</strong> foram preenchidos automaticamente.</p>
                    <div class="alert alert-info mt-3">
                        <small><i class="fas fa-info-circle me-1"></i> <strong>Próximo passo:</strong> Revise os dados preenchidos e complete as informações restantes</small>
                    </div>
                </div>
            `,
            confirmButtonText: 'Continuar',
            width: '450px'
        },
        
        'email-enviado': {
            icon: 'success',
            title: '✅ E-mail Enviado',
            html: `
                <div class="text-start">
                    <p><i class="fas fa-check-circle text-success me-2"></i><strong>Contrato enviado com sucesso!</strong></p>
                    <p>O contrato foi enviado para o e-mail <strong>${detalhes.email || 'informado'}</strong></p>
                    <div class="alert alert-warning mt-3">
                        <small><i class="fas fa-exclamation-triangle me-1"></i> <strong>Não recebeu o e-mail?</strong><br>
                        Verifique sua pasta de <strong>SPAM/Lixo Eletrônico</strong></small>
                    </div>
                </div>
            `,
            confirmButtonText: 'Entendi',
            width: '450px'
        },
        
        'assinatura-validada': {
            icon: 'success',
            title: '✅ Assinatura Digital Validada',
            html: `
                <div class="text-start">
                    <p><i class="fas fa-shield-check text-success me-2"></i><strong>Assinatura digital validada com sucesso!</strong></p>
                    <p>Seu contrato agora possui assinatura digital com validade jurídica.</p>
                    <div class="alert alert-info mt-3">
                        <small><i class="fas fa-info-circle me-1"></i> <strong>Próximo passo:</strong> Você pode gerar e baixar seu contrato assinado digitalmente</small>
                    </div>
                </div>
            `,
            confirmButtonText: 'Continuar para Contrato',
            allowOutsideClick: false,
            width: '450px'
        },
        
        'sistema-funcionando': {
            icon: 'success',
            title: '✅ Sistema Funcionando',
            html: `
                <div class="text-start">
                    <p><i class="fas fa-check-circle text-success me-2"></i><strong>Sistema validado com sucesso!</strong></p>
                    <p>Todos os componentes estão funcionando corretamente.</p>
                    <div class="alert alert-success mt-3">
                        <small><i class="fas fa-rocket me-1"></i> <strong>Status:</strong> Sistema pronto para uso completo</small>
                    </div>
                </div>
            `,
            confirmButtonText: 'Ótimo',
            width: '400px'
        }
    };
    
    const config = alertas[tipo];
    if (!config) {
        if (window.debug) {
            debug.error('Tipo de alerta não encontrado:', tipo);
        }
        return;
    }
    
    // Aplicar detalhes personalizados se fornecidos
    if (detalhes.title) config.title = detalhes.title;
    if (detalhes.confirmButtonText) config.confirmButtonText = detalhes.confirmButtonText;
    
    return Swal.fire(config);
};

// Função para alertas de erro padronizados
window.mostrarAlertaErro = function(tipo, detalhes = {}) {
    const alertas = {
        'importacao-falha': {
            icon: 'warning',
            title: '⚠️ Nenhum Dado Identificado',
            html: `
                <div class="text-start">
                    <p><i class="fas fa-exclamation-triangle text-warning me-2"></i><strong>Não foi possível identificar dados no texto.</strong></p>
                    <div class="alert alert-info mt-3">
                        <small><i class="fas fa-lightbulb me-1"></i> <strong>Dicas para melhor resultado:</strong></small>
                        <ul class="mt-2 mb-0 small">
                            <li>Cole textos com: Nome, CPF, e-mail, telefone</li>
                            <li>Inclua endereço: CEP, rua, bairro, cidade/UF</li>
                            <li>Use quebras de linha para separar informações</li>
                        </ul>
                    </div>
                </div>
            `,
            confirmButtonText: 'Tentar Novamente',
            width: '500px'
        },
        
        'email-falha': {
            icon: 'error',
            title: '❌ Erro no Envio',
            html: `
                <div class="text-start">
                    <p><i class="fas fa-times-circle text-danger me-2"></i><strong>Não foi possível enviar o e-mail.</strong></p>
                    <p>${detalhes.message || 'Tente novamente mais tarde.'}</p>
                    <div class="alert alert-info mt-3">
                        <small><i class="fas fa-info-circle me-1"></i> <strong>Alternativa:</strong> Você pode baixar o contrato e enviar manualmente</small>
                    </div>
                </div>
            `,
            confirmButtonText: 'Entendi',
            width: '450px'
        },
        
        'validacao-falha': {
            icon: 'error',
            title: '❌ Dados Inválidos',
            html: `
                <div class="text-start">
                    <p><i class="fas fa-times-circle text-danger me-2"></i><strong>Alguns dados não estão corretos.</strong></p>
                    <p>${detalhes.message || 'Verifique os campos destacados e tente novamente.'}</p>
                    <div class="alert alert-info mt-3">
                        <small><i class="fas fa-info-circle me-1"></i> <strong>Dica:</strong> Campos obrigatórios estão marcados com asterisco (*)</small>
                    </div>
                </div>
            `,
            confirmButtonText: 'Corrigir',
            width: '450px'
        }
    };
    
    const config = alertas[tipo];
    if (!config) {
        if (window.debug) {
            debug.error('Tipo de alerta de erro não encontrado:', tipo);
        }
        return;
    }
    
    // Aplicar detalhes personalizados se fornecidos
    if (detalhes.title) config.title = detalhes.title;
    if (detalhes.confirmButtonText) config.confirmButtonText = detalhes.confirmButtonText;
    
    return Swal.fire(config);
};

// Função para alertas de confirmação padronizados
window.mostrarAlertaConfirmacao = function(tipo, detalhes = {}) {
    const alertas = {
        'limpar-dados': {
            icon: 'warning',
            title: '⚠️ Confirmar Limpeza',
            html: `
                <div class="text-start">
                    <p><i class="fas fa-exclamation-triangle text-warning me-2"></i><strong>Esta ação removerá todos os dados preenchidos.</strong></p>
                    <p>Tem certeza que deseja continuar?</p>
                    <div class="alert alert-info mt-3">
                        <small><i class="fas fa-info-circle me-1"></i> <strong>Dica:</strong> Você pode salvar seus dados antes de limpar</small>
                    </div>
                </div>
            `,
            showCancelButton: true,
            confirmButtonText: 'Sim, Limpar',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#dc3545',
            cancelButtonColor: '#6c757d',
            width: '450px'
        },
        
        'cancelar-pagamento': {
            icon: 'question',
            title: '❓ Cancelar Pagamento',
            html: `
                <div class="text-start">
                    <p><i class="fas fa-question-circle text-info me-2"></i><strong>Deseja cancelar o pagamento?</strong></p>
                    <p>Você poderá tentar novamente a qualquer momento.</p>
                </div>
            `,
            showCancelButton: true,
            confirmButtonText: 'Sim, Cancelar',
            cancelButtonText: 'Continuar Pagamento',
            confirmButtonColor: '#dc3545',
            cancelButtonColor: '#28a745',
            width: '400px'
        }
    };
    
    const config = alertas[tipo];
    if (!config) {
        if (window.debug) {
            debug.error('Tipo de alerta de confirmação não encontrado:', tipo);
        }
        return;
    }
    
    // Aplicar detalhes personalizados se fornecidos
    if (detalhes.title) config.title = detalhes.title;
    if (detalhes.confirmButtonText) config.confirmButtonText = detalhes.confirmButtonText;
    if (detalhes.cancelButtonText) config.cancelButtonText = detalhes.cancelButtonText;
    
    return Swal.fire(config);
};

debug.log('✅ Alertas padronizados carregados - compositor.top v2.0'); 