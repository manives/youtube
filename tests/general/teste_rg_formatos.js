// Teste de diferentes formatos de RG
console.log('🧪 Testando novos formatos de RG...');

const formatos = [
    'RG: 6064793',
    'RG: 12.345.678-9', 
    'RG: 1234567',
    'RG: MG-12.345.678',
    'RG: 12345678X',
    'rg: 987654321',
    'RG: AB-123456',
    'RG: 1.234.567'
];

// Regex atualizada
const regex = /\b(?:RG|rg)\s*:?\s*([A-Za-z0-9\.\-\s]+?)(?:\n|$)/i;

console.log('📝 Testando formatos:');
formatos.forEach(formato => {
    const match = formato.match(regex);
    if (match) {
        let rg = match[1].trim();
        rg = rg.replace(/\s+/g, ' ').trim();
        console.log(`✅ ${formato} → "${rg}" (${rg.length} chars)`);
    } else {
        console.log(`❌ ${formato} → Não detectado`);
    }
});

// Teste com texto multi-linha (como na imagem)
const textoCompleto = `Nome:José André araujo e Souza
Pseudônimo: Zé André  
RG: 6064793
Org. Exp:SSP/CO
Telefone: (62)983211205
E-mail: joseacraujoandre@hotmail.com`;

console.log('\n📄 Teste com texto completo:');
const match = textoCompleto.match(regex);
if (match) {
    let rg = match[1].trim();
    rg = rg.replace(/\s+/g, ' ').trim();
    console.log(`✅ RG encontrado: "${rg}"`);
} else {
    console.log('❌ RG não encontrado no texto completo');
} 