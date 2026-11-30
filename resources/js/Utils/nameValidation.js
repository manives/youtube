/**
 * Validação rigorosa e amigável de Nome Completo para cadastros de Pessoa Física.
 * Garante que o usuário informe nome e sobrenome compatíveis com documentos oficiais (RG/CNH).
 *
 * @param {string} rawName
 * @returns {{ valid: boolean, message?: string }}
 */
export function validateFullName(rawName) {
    if (!rawName || typeof rawName !== 'string') {
        return { 
            valid: false, 
            message: 'Por favor, informe seu nome completo conforme consta no seu documento de identidade.' 
        };
    }

    const trimmed = rawName.trim();

    if (trimmed.length < 5) {
        return { 
            valid: false, 
            message: 'O nome completo deve conter no mínimo 5 caracteres.' 
        };
    }

    if (trimmed.length > 120) {
        return { 
            valid: false, 
            message: 'O nome completo deve conter no máximo 120 caracteres.' 
        };
    }

    // Não pode conter números
    if (/\d/.test(trimmed)) {
        return { 
            valid: false, 
            message: 'O nome completo não pode conter números.' 
        };
    }

    // Apenas letras (incluindo acentos Unicode), espaços, apóstrofes e hífens
    if (!/^[\p{L}\s'-]+$/u.test(trimmed)) {
        return { 
            valid: false, 
            message: 'O nome contém caracteres especiais ou símbolos não permitidos.' 
        };
    }

    // Divide em palavras
    const words = trimmed.split(/\s+/).filter(Boolean);

    if (words.length < 2) {
        return { 
            valid: false, 
            message: 'Informe seu nome completo (nome e pelo menos um sobrenome).' 
        };
    }

    // O primeiro nome precisa ter pelo menos 2 caracteres
    if (words[0].length < 2) {
        return { 
            valid: false, 
            message: 'O primeiro nome deve conter pelo menos 2 letras.' 
        };
    }

    // Preposições comuns em português
    const prepos = ['de', 'da', 'do', 'dos', 'das', 'e'];

    // Filtra palavras que não sejam apenas preposições
    const nonPreposWords = words.filter(w => !prepos.includes(w.toLowerCase()));

    if (nonPreposWords.length < 2) {
        return { 
            valid: false, 
            message: 'Informe também o seu sobrenome (além de eventuais preposições).' 
        };
    }

    // Verifica se os sobrenomes têm pelo menos 2 caracteres (evita abreviações como "Silva J.")
    const hasAbbreviation = nonPreposWords.slice(1).some(w => w.replace(/['-]/g, '').length < 2);
    if (hasAbbreviation) {
        return { 
            valid: false, 
            message: 'Por favor, informe o sobrenome completo sem abreviações.' 
        };
    }

    // Evita sequências com menos de 3 letras distintas no nome todo (ex: "aaaaa bbbbb")
    const lettersOnly = trimmed.toLowerCase().replace(/[\s'-]/g, '');
    const uniqueLetters = new Set(lettersOnly);
    if (uniqueLetters.size < 3) {
        return { 
            valid: false, 
            message: 'Por favor, informe um nome completo válido e legítimo.' 
        };
    }

    // Evita caracteres triplicados seguidos (ex: "Jooãooo", "Siiilva")
    if (/(.)\1{2,}/i.test(trimmed)) {
        return { 
            valid: false, 
            message: 'O nome informado possui letras repetidas consecutivas em excesso.' 
        };
    }

    return { valid: true };
}
