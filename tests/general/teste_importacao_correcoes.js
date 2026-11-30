// Teste das correções de importação
const textoTeste = `Nome:José André araujo e Souza
Pseudônimo: Zé André  
RG: 6064793
Org. Exp:SSP/CO
Telefone: (62)983211205
E-mail: joseacraujoandre@hotmail.com`;

console.log('🧪 Testando correções de importação...');
console.log('📝 Texto de teste:', textoTeste);

// Simular função extrairDadosDoTexto
function testarExtracao(texto) {
    const dados = {};
    
    // Nome completo - CORRIGIDO
    let match = texto.match(/(?:nome(?:\s+completo)?)\s*:?\s*(.+?)(?:\n|$)/i);
    if (match) {
        dados.nome_completo = match[1].trim();
        console.log('✅ Nome completo:', match[1].trim());
    }
    
    // Pseudônimo - CORRIGIDO
    match = texto.match(/pseud[ôo]nimo\s*:?\s*(.+?)(?:\n|$)/i);
    if (match) {
        dados.nome_artistico = match[1].trim();
        console.log('✅ Pseudônimo:', match[1].trim());
    }

    // RG - CORRIGIDO
    match = texto.match(/\b(?:RG|rg)\s*:?\s*(\d{6,9})\b/i);
    if (match) {
        let rg = match[1];
        
        if (rg.length === 7) {
            rg = '0' + rg;
        }
        
        if (rg.length === 8) {
            dados.rg = rg.replace(/(\d{2})(\d{3})(\d{3})/, '$1.$2.$3');
            console.log('✅ RG (8 dígitos):', dados.rg);
        }
        else if (rg.length === 9) {
            dados.rg = rg.replace(/(\d{2})(\d{3})(\d{3})(\d{1})/, '$1.$2.$3-$4');
            console.log('✅ RG (9 dígitos):', dados.rg);
        }
    }

    // Órgão Expeditor - CORRIGIDO
    match = texto.match(/(?:órgão?\s*(?:expeditor|exp)|org\.?\s*exp\.?)\s*:?\s*([A-Z]{2,6}\/[A-Z]{2})/i);
    if (match) {
        dados.org_expeditor = match[1].toUpperCase();
        console.log('✅ Órgão Expeditor:', dados.org_expeditor);
    }
    
    // Email
    match = texto.match(/e-?mail\s*:?\s*([a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i);
    if (match) {
        dados.email = match[1];
        console.log('✅ Email encontrado:', match[1]);
    }
    
    // Telefone
    match = texto.match(/telefone\s*:?\s*([0-9\-\(\)\s]+)/i);
    if (match) {
        dados.telefone = match[1].trim();
        console.log('✅ Telefone:', match[1].trim());
    }
    
    return dados;
}

const resultado = testarExtracao(textoTeste);
console.log('📊 Resultado final:', resultado); 