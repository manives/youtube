/**
 * Formata um nome próprio capitalizando a primeira letra de cada palavra,
 * exceto preposições comuns.
 * 
 * @param {string} val O nome a ser formatado
 * @param {boolean} isStrict Se verdadeiro, remove caracteres especiais e limpa espaços extras
 * @param {boolean} blockEmojis Se verdadeiro, impede a digitação de emojis
 * @returns {string} O nome formatado
 */
export const capitalizeProperName = (val, isStrict = false, blockEmojis = false) => {
    if (!val) return "";
    
    let processedVal = val;

    if (isStrict) {
        // Remove tudo exceto letras, números e espaços
        processedVal = processedVal.replace(/[^\p{L}\p{N}\s]/gu, '');
    }

    if (blockEmojis) {
        // Remove emojis e seus seletores de variação (incluindo ZWJ)
        processedVal = processedVal.replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F\u200D]/gu, '');
    }
    
    // Lista de preposições que devem permanecer em minúsculas
    const prepos = ["da", "de", "do", "dos", "das", "e"];
    
    // Dividimos por espaços, mantendo espaços extras se houver (serão limpos no join)
    let words = processedVal.split(' ');
    
    const formattedWords = words.map((word, index) => {
        if (!word) return '';
        
        const lowerWord = word.toLowerCase();
        
        // Se for a primeira palavra, sempre capitaliza. 
        // Se for preposição, mantém minúscula (exceto se for a primeira).
        if (index > 0 && prepos.includes(lowerWord)) {
            return lowerWord;
        }
        
        // Capitaliza a primeira letra e mantém o resto como o usuário digitou
        // para preservar siglas como MC, DJ, etc.
        return word.charAt(0).toUpperCase() + word.slice(1);
    });
    
    return formattedWords.join(' ').replace(/\s+/g, ' ');
};
