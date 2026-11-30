// Correção para importar-dados.js - evitar detecções incorretas
if (window.debug) {
        if (window.debug) {
            debug.log('🔧 Carregando correções para importar-dados.js...');
        }
// Substitui a função problemática de redes sociais
function extrairInformacoesExtrasCorrigido(linhas, dados) {
    linhas.forEach(linha => {
        const linhaLimpa = linha.toLowerCase();
        
        // Nacionalidade
        if (!dados.nacionalidade && (linhaLimpa.includes('brasileiro') || linhaLimpa.includes('brasileira'))) {
            dados.nacionalidade = 'Brasileiro(a)';
        }
        
        // REDES SOCIAIS - CORRIGIDO: Só detectar se explicitamente mencionado, nunca emails
        if (!dados.redes_sociais) {
            // Só detectar se a linha menciona explicitamente redes sociais
            if (linhaLimpa.includes('redes sociais:') || linhaLimpa.includes('instagram:') || 
                linhaLimpa.includes('twitter:') || linhaLimpa.includes('social:')) {
                const instagramMatch = linha.match(/@[\w\.]+/);
                if (instagramMatch && !instagramMatch[0].includes('.com') && 
                    !instagramMatch[0].includes('.br') && !instagramMatch[0].includes('.net') && 
                    !instagramMatch[0].includes('.org') && !instagramMatch[0].includes('@hotmail') &&
                    !instagramMatch[0].includes('@gmail')) {
                    dados.redes_sociais = instagramMatch[0];
                }
            }
        });
}

// Substitui a função problemática de endereço
function extrairEnderecoMelhoradoCorrigido(linhas, dados) {
    linhas.forEach(linha => {
        const linhaLimpa = linha.toLowerCase();
        
        // Logradouro - apenas a linha que contém rua/av/alameda
        if (!dados.logradouro && 
            (linhaLimpa.includes('rua ') || linhaLimpa.includes('av ') || 
             linhaLimpa.includes('avenida ') || linhaLimpa.includes('alameda ') ||
             linhaLimpa.includes('travessa ') || linhaLimpa.includes('praça '))) {
            
            // Extrair apenas a parte do endereço, removendo outras informações
            let endereco = linha.replace(/^(endereço[:\s]*)/gi, '').trim();
            
            // Remover dados que já foram identificados da linha
            if (dados.cep) endereco = endereco.replace(new RegExp(dados.cep.replace('-', '[-.]?'), 'gi'), '');
            if (dados.cpf) endereco = endereco.replace(new RegExp(dados.cpf.replace(/[.\-]/g, '[.\\-]?'), 'gi'), '');
            
            // Extrair apenas até a primeira vírgula ou quebra
            endereco = endereco.split(/[,\n]/)[0].trim();
            
            if (endereco.length > 5 && endereco.length < 100) {
                dados.logradouro = endereco;
            }
        }

        // Bairro - CORRIGIDO: Muito mais restritivo
        if (!dados.bairro && linhaLimpa.match(/^bairro\s*:\s*.+$/)) {
            let bairro = linha.replace(/.*bairro[:\s]*/gi, '').trim();
            bairro = bairro.split(/[,\n-]/)[0].trim();
            
            // Verificar se é um bairro real, não uma linha com múltiplos campos
            if (bairro.length > 2 && bairro.length < 50 && !bairro.match(/\d/) && 
                !bairro.toLowerCase().includes('cidade') && !bairro.toLowerCase().includes('cep') &&
                !bairro.toLowerCase().includes('uf') && !bairro.includes(':') &&
                !bairro.toLowerCase().includes('estado')) {
                dados.bairro = bairro;
            }
        }

        // Cidade - CORRIGIDO: Muito mais restritivo
        if (!dados.cidade && linhaLimpa.match(/^cidade\s*:\s*.+$/)) {
            let cidade = linha.replace(/.*cidade[:\s]*/gi, '').trim();
            cidade = cidade.split(/[,\n/]/)[0].trim();
            
            // Verificar se é uma cidade real, não uma linha com múltiplos campos
            if (cidade.length > 2 && cidade.length < 50 && !cidade.match(/\d/) &&
                !cidade.toLowerCase().includes('uf') && !cidade.toLowerCase().includes('cep') &&
                !cidade.toLowerCase().includes('bairro') && !cidade.includes(':') &&
                cidade !== 'UF' && cidade !== 'Uf' && cidade !== 'UF:') {
                dados.cidade = cidade;
            }
        }

        // Estado - CORRIGIDO: Só aceitar formato específico 
        if (!dados.estado && (linhaLimpa.match(/^(?:estado|uf)\s*:\s*[A-Z]{2}\s*$/i))) {
            const estadoMatch = linha.match(/(?:estado|uf)[:\s]*([A-Z]{2})\s*$/i);
            if (estadoMatch) {
                dados.estado = estadoMatch[1].toUpperCase();
            }
        }

        // Número - CORRIGIDO: Não confundir com RG
        if (!dados.numero && linhaLimpa.match(/^(?:número|nº|n°)\s*:\s*\d{1,4}\s*$/i)) {
            const numeroMatch = linha.match(/(?:número|nº|n°)[:\s]*(\d{1,4})\s*$/gi);
            if (numeroMatch && !linha.toLowerCase().includes('rg')) {
                dados.numero = numeroMatch[0].replace(/[^\d]/g, '');
            }
        });
}

// Substitui a função principal de extração para usar as versões corrigidas
function extrairDadosAvancadoCorrigido(texto) {
    const dados = {};
    const linhas = texto.split(/[\n\r]+/).map(linha => linha.trim()).filter(linha => linha.length > 0);
    
    // Usar funções originais para dados básicos e nome
    if (typeof extrairDadosBasicos === 'function') {
        extrairDadosBasicos(linhas, dados);
    }
    
    if (typeof extrairNomeMelhorado === 'function') {
        extrairNomeMelhorado(linhas, dados);
    }
    
    // Usar função corrigida para endereço
    extrairEnderecoMelhoradoCorrigido(linhas, dados);
    
    // Usar função corrigida para informações extras
    extrairInformacoesExtrasCorrigido(linhas, dados);
    
            if (window.debug) {
        if (window.debug) {
            debug.log('✅ Dados extraídos com correções aplicadas:', dados);
        }
        }
    return dados;
}

// Sobrescrever a função original se existir
if (typeof window !== 'undefined') {
    window.extrairDadosAvancado = extrairDadosAvancadoCorrigido;
            if (window.debug) {
        if (window.debug) {
            debug.log('✅ Função extrairDadosAvancado substituída com versão corrigida');
        }
        }
if (window.debug) {
        if (window.debug) {
            debug.log('🎯 Correções aplicadas com sucesso!');
        }
} 