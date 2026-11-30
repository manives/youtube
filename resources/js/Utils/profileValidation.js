import { validateMobilePhone } from './phoneValidation';

const MINIMUM_AGE = 18;

/**
 * Valida CPF brasileiro (11 dígitos + dígitos verificadores).
 */
export function isValidCpf(value) {
    const cpf = (value || '').replace(/\D/g, '');
    if (cpf.length !== 11) return false;
    if (/^(\d)\1{10}$/.test(cpf)) return false;

    let sum = 0;
    for (let i = 0; i < 9; i++) {
        sum += parseInt(cpf.charAt(i), 10) * (10 - i);
    }
    let remainder = sum % 11;
    const digit1 = remainder < 2 ? 0 : 11 - remainder;
    if (parseInt(cpf.charAt(9), 10) !== digit1) return false;

    sum = 0;
    for (let i = 0; i < 10; i++) {
        sum += parseInt(cpf.charAt(i), 10) * (11 - i);
    }
    remainder = sum % 11;
    const digit2 = remainder < 2 ? 0 : 11 - remainder;
    return parseInt(cpf.charAt(10), 10) === digit2;
}

/**
 * Verifica se a data de nascimento indica idade mínima (18 anos).
 */
export function isAtLeastMinimumAge(birthDate, minimumAge = MINIMUM_AGE) {
    if (!birthDate?.trim()) return false;

    const parsed = new Date(`${birthDate}T12:00:00`);
    if (Number.isNaN(parsed.getTime())) return false;

    const today = new Date();
    const limit = new Date(
        today.getFullYear() - minimumAge,
        today.getMonth(),
        today.getDate(),
    );

    return parsed <= limit;
}

/**
 * Valida CNPJ brasileiro (14 dígitos + dígitos verificadores).
 */
export function isValidCnpj(value) {
    const cnpj = (value || '').replace(/\D/g, '');
    if (cnpj.length !== 14) return false;
    if (/^(\d)\1{13}$/.test(cnpj)) return false;

    let length = cnpj.length - 2;
    let numbers = cnpj.substring(0, length);
    const digits = cnpj.substring(length);
    let sum = 0;
    let pos = length - 7;
    for (let i = length; i >= 1; i--) {
        sum += numbers.charAt(length - i) * pos--;
        if (pos < 2) pos = 9;
    }
    let result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
    if (result !== parseInt(digits.charAt(0), 10)) return false;

    length = length + 1;
    numbers = cnpj.substring(0, length);
    sum = 0;
    pos = length - 7;
    for (let i = length; i >= 1; i--) {
        sum += numbers.charAt(length - i) * pos--;
        if (pos < 2) pos = 9;
    }
    result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
    return result === parseInt(digits.charAt(1), 10);
}

const isUserPj = (d) => !!(d?.cnpj?.replace(/\D/g, '')) || d?.is_editora;

/**
 * Campos obrigatórios do perfil (alinhado ao ProfileController e User::getMissingFieldsAttribute).
 */
const PROFILE_FIELD_RULES = [
    { key: 'name', label: 'Nome Completo / Responsável', test: (d) => !!(d.name?.trim()) },
    {
        key: 'nome_artistico',
        label: 'Nome Artístico / Fantasia',
        test: (d) => {
            if (isUserPj(d)) {
                return true;
            }
            return !!(d.nome_artistico?.trim());
        }
    },
    {
        key: 'cpf',
        label: 'CPF / CNPJ',
        test: (d) => {
            if (isUserPj(d)) {
                return !d.cnpj || isValidCnpj(d.cnpj);
            }
            return isValidCpf(d.cpf);
        },
        invalidMessage: 'Documento inválido (verifique os dígitos)',
    },
    {
        key: 'data_nascimento',
        label: 'Data de Nascimento',
        test: (d) => {
            if (isUserPj(d)) return true;
            return isAtLeastMinimumAge(d.data_nascimento);
        },
        invalidMessage: `Idade mínima de ${MINIMUM_AGE} anos`,
    },
    { key: 'nacionalidade', label: 'Nacionalidade', test: (d) => !!(d.nacionalidade?.trim()) },
    { key: 'cep', label: 'CEP', test: (d) => (d.cep?.replace(/\D/g, '') || '').length === 8 },
    { key: 'logradouro', label: 'Endereço', test: (d) => !!(d.logradouro?.trim()) },
    { key: 'numero', label: 'Número', test: (d) => !!(d.numero?.trim()) },
    { key: 'bairro', label: 'Bairro', test: (d) => !!(d.bairro?.trim()) },
    { key: 'cidade', label: 'Cidade', test: (d) => !!(d.cidade?.trim()) },
    { key: 'estado', label: 'Estado/UF', test: (d) => (d.estado?.trim() || '').length === 2 },
    {
        key: 'whatsapp',
        label: 'WhatsApp',
        test: (d) => {
            const phone = d.whatsapp || d.phone;
            return validateMobilePhone(phone).valid;
        },
        invalidMessage: 'Número de WhatsApp/celular inválido (deve ser um celular válido com DDD)',
    },
];

export function getProfileFieldErrors(formData) {
    const errors = {};

    for (const rule of PROFILE_FIELD_RULES) {
        if (rule.test(formData)) continue;

        const raw = formData[rule.key];
        const hasValue = raw !== undefined && raw !== null && String(raw).trim() !== '';

        if (hasValue && rule.invalidMessage) {
            errors[rule.key] = rule.invalidMessage;
        } else {
            errors[rule.key] = `${rule.label} é obrigatório`;
        }
    }

    return errors;
}

export function getIncompleteProfileLabels(formData) {
    return Object.values(getProfileFieldErrors(formData));
}

export function isProfileFormComplete(formData) {
    return getIncompleteProfileLabels(formData).length === 0;
}

export function getFirstIncompleteProfileTab(formData) {
    const identityKeys = ['name', 'nome_artistico', 'cpf', 'data_nascimento', 'nacionalidade'];
    const addressKeys = ['cep', 'logradouro', 'numero', 'bairro', 'cidade', 'estado'];
    const contactKeys = ['whatsapp'];

    for (const rule of PROFILE_FIELD_RULES) {
        if (!rule.test(formData)) {
            if (identityKeys.includes(rule.key)) return 'identity';
            if (addressKeys.includes(rule.key)) return 'address';
            if (contactKeys.includes(rule.key)) return 'contact';
        }
    }
    return 'identity';
}
