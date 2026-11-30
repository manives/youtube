export const BANKS_LIST = [
    // Principais Bancos Brasileiros
    { code: '001', name: 'Banco do Brasil S.A.', shortName: 'Banco do Brasil', color: '#fcf800', textColor: '#003399' },
    { code: '237', name: 'Banco Bradesco S.A.', shortName: 'Bradesco', color: '#cc092f', textColor: '#ffffff' },
    { code: '341', name: 'Banco Itaú Unibanco S.A.', shortName: 'Itaú Unibanco', color: '#ec7000', textColor: '#ffffff' },
    { code: '104', name: 'Caixa Econômica Federal', shortName: 'Caixa Econômica', color: '#0066b3', textColor: '#ffffff' },
    { code: '033', name: 'Banco Santander (Brasil) S.A.', shortName: 'Santander', color: '#ec0000', textColor: '#ffffff' },
    { code: '260', name: 'Nu Pagamentos S.A. (Nubank)', shortName: 'Nubank', color: '#820ad1', textColor: '#ffffff' },
    { code: '077', name: 'Banco Inter S.A.', shortName: 'Banco Inter', color: '#ff7a00', textColor: '#ffffff' },
    { code: '208', name: 'Banco BTG Pactual S.A.', shortName: 'BTG Pactual', color: '#001e62', textColor: '#ffffff' },
    { code: '336', name: 'Banco C6 S.A. (C6 Bank)', shortName: 'C6 Bank', color: '#242424', textColor: '#ffffff' },
    { code: '212', name: 'Banco Original S.A.', shortName: 'Banco Original', color: '#2fb044', textColor: '#ffffff' },
    { code: '422', name: 'Banco Safra S.A.', shortName: 'Banco Safra', color: '#13284c', textColor: '#d4af37' },
    { code: '290', name: 'PagBank (PagSeguro Internet S.A.)', shortName: 'PagBank', color: '#00c853', textColor: '#ffffff' },
    { code: '323', name: 'Mercado Pago IP Ltda', shortName: 'Mercado Pago', color: '#00a9e0', textColor: '#ffffff' },
    { code: '536', name: 'Neon Pagamentos S.A.', shortName: 'Neon', color: '#00e5ff', textColor: '#003366' },
    { code: '380', name: 'PicPay Serviços S.A.', shortName: 'PicPay', color: '#21c25e', textColor: '#ffffff' },
    { code: '748', name: 'Banco Cooperativo Sicredi S.A.', shortName: 'Sicredi', color: '#006a38', textColor: '#ffffff' },
    { code: '756', name: 'Banco Cooperativo Sicoob S.A.', shortName: 'Sicoob', color: '#003641', textColor: '#ffffff' },
    { code: '318', name: 'Banco BMG S.A.', shortName: 'Banco BMG', color: '#ff5c00', textColor: '#ffffff' },
    { code: '628', name: 'Banco Pan S.A.', shortName: 'Banco Pan', color: '#0084ff', textColor: '#ffffff' },
    { code: '102', name: 'XP Investimentos CCTVM S.A.', shortName: 'XP Investimentos', color: '#000000', textColor: '#ffffff' },
    { code: '218', name: 'Banco BS2 S.A.', shortName: 'Banco BS2', color: '#0052ff', textColor: '#ffffff' },
    { code: '197', name: 'Stone Pagamentos / Barigui S.A.', shortName: 'Stone', color: '#00a859', textColor: '#ffffff' },
    { code: '655', name: 'Banco Votorantim S.A. (bv)', shortName: 'Banco BV', color: '#002b66', textColor: '#ffffff' },
    { code: '745', name: 'Banco Citibank S.A.', shortName: 'Citibank', color: '#003b70', textColor: '#ffffff' },

    // Bancos Internacionais / Exterior
    { code: 'WISE', name: 'Wise (TransferWise Inc.) - Exterior', shortName: 'Wise (Exterior)', color: '#2e008b', textColor: '#9fe870' },
    { code: 'REVOLUT', name: 'Revolut Ltd - Exterior', shortName: 'Revolut (Exterior)', color: '#0075ff', textColor: '#ffffff' },
    { code: 'JPM', name: 'JPMorgan Chase Bank - USA', shortName: 'JPMorgan Chase (EUA)', color: '#003366', textColor: '#ffffff' },
    { code: 'BOFA', name: 'Bank of America N.A. - USA', shortName: 'Bank of America (EUA)', color: '#dc143c', textColor: '#ffffff' },
    { code: 'WELLS', name: 'Wells Fargo Bank N.A. - USA', shortName: 'Wells Fargo (EUA)', color: '#cd1409', textColor: '#ffffff' },
    { code: 'N26', name: 'N26 Bank GmbH - Europa', shortName: 'N26 (Europa)', color: '#36a18b', textColor: '#ffffff' },
    { code: 'HSBC_INT', name: 'HSBC Bank plc - Internacional', shortName: 'HSBC (Internacional)', color: '#db0011', textColor: '#ffffff' },
    { code: 'OUTRO_EXT', name: 'Outro Banco Internacional / Exterior', shortName: 'Outro Banco Exterior', color: '#4f46e5', textColor: '#ffffff' },

    // Opção Outro
    { code: 'OUTRO', name: 'Outra Instituição Bancária', shortName: 'Outro Banco', color: '#64748b', textColor: '#ffffff' }
];

export const getBankByValue = (value) => {
    if (!value) return null;
    const cleanVal = String(value).trim().toLowerCase();
    
    // Procura por correspondência exata ou parcial de código ou nome
    return BANKS_LIST.find(b => 
        b.code.toLowerCase() === cleanVal ||
        b.name.toLowerCase() === cleanVal ||
        b.shortName.toLowerCase() === cleanVal ||
        cleanVal.includes(b.shortName.toLowerCase()) ||
        cleanVal.includes(b.code.toLowerCase())
    ) || null;
};
