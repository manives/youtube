/**
 * Carregador de Cidades Brasileiras do SESAB
 * Utiliza diretamente o arquivo JSON do banco de dados
 * compositor.top - 2025
 */

class CidadesBrasileirasSESAB {
    constructor() {
        this.cidades = [];
        this.cidadesCarregadas = false;
        this.carregandoCidades = false;
    }

    /**
     * Carrega as cidades do arquivo JSON do SESAB
     */
    async carregarCidades() {
        if (this.cidadesCarregadas || this.carregandoCidades) {
            return this.cidades;
        }

        this.carregandoCidades = true;
        if (window.debug) {
        if (window.debug) {
            debug.log('🔄 [SESAB] Carregando cidades brasileiras...');
        }
        try {
            // Tentar carregar do arquivo JSON do SESAB via rota Laravel
            const response = await fetch('/database/backup/COUNTIES_202506260309.json', {
                method: 'GET',
                headers: {
                    'Accept': 'application/json',
                });
            
            if (!response.ok) {
                if (window.debug) {
        if (window.debug) {
            debug.warn('⚠️ [SESAB] Arquivo não encontrado, usando lista de fallback');
        }
                }
                this.cidades = this.obterCidadesFallback();
                this.cidadesCarregadas = true;
                return this.cidades;
            }

            const dados = await response.json();
            
            if (dados.COUNTIES && Array.isArray(dados.COUNTIES)) {
                // Extrair e normalizar nomes das cidades
                const cidadesSet = new Set();
                
                dados.COUNTIES.forEach(county => {
                    if (county.NOME && typeof county.NOME === 'string') {
                        const nomeCidade = county.NOME
                            .toLowerCase()
                            .trim()
                            .replace(/'/g, "'")
                            .replace(/\s+/g, " ");
                        
                        if (nomeCidade.length > 0) {
                            cidadesSet.add(nomeCidade);
                        }
                    });

                this.cidades = Array.from(cidadesSet).sort();
                this.cidadesCarregadas = true;
                
                if (window.debug) {
        if (window.debug) {
            debug.log(`✅ [SESAB] ${this.cidades.lengthcidades brasileiras carregadas`);
        }
                }
                return this.cidades;
            }
            
        } catch (error) {
            if (window.debug) {
        if (window.debug) {
            debug.error('❌ [SESAB] Erro ao carregar cidades:', error);
        }
            }
            this.cidades = this.obterCidadesFallback();
        }

        this.cidadesCarregadas = true;
        this.carregandoCidades = false;
        return this.cidades;
    }

    /**
     * Lista de fallback com cidades principais
     */
    obterCidadesFallback() {
        return [
            // Capitais e principais cidades
            'são paulo', 'rio de janeiro', 'brasília', 'salvador', 'fortaleza', 'belo horizonte',
            'manaus', 'curitiba', 'recife', 'goiânia', 'belém', 'porto alegre', 'guarulhos',
            
            // Bahia - principais
            'feira de santana', 'vitória da conquista', 'camaçari', 'juazeiro', 'ilhéus',
            'itabuna', 'lauro de freitas', 'jequié', 'alagoinhas', 'paulo afonso',
            'simões filho', 'santo antônio de jesus', 'barreiras', 'porto seguro',
            'eunápolis', 'teixeira de freitas', 'valença', 'candeias', 'guanambi',
            'jacobina', 'senhor do bonfim', 'cruz das almas', 'santo amaro',
            'conceição do coité', 'serrinha', 'ribeira do pombal', 'euclides da cunha',
            'bom jesus da lapa', 'brumado', 'livramento de nossa senhora', 'irecê',
            'itaberaba', 'monte santo', 'tucano', 'casa nova', 'catu', 'entre rios',
            'esplanada', 'mata de são joão', 'castro alves', 'conceição da feira',
            'santo estêvão', 'amélia rodrigues', 'terra nova', 'governador mangabeira',
            'cachoeira', 'maragogipe', 'nazaré', 'sapeaçu', 'são felipe', 'muritiba',
            'coração de maria', 'teodoro sampaio', 'irará', 'pé de serra', 'riachão do jacuípe',
            'seabra', 'mucugê', 'lençóis', 'andaraí', 'palmeiras', 'ibicoara',
            'rio de contas', 'piatã', 'abaíra', 'barra da estiva', 'boninal',
            'itaetê', 'marcionílio souza', 'nova redenção', 'wagner'
        ];
    }

    /**
     * Verifica se uma string é uma cidade brasileira
     */
    async isCidadeBrasileira(nomeCidade) {
        if (!nomeCidade || typeof nomeCidade !== 'string') return false;
        
        await this.carregarCidades();
        
        const cidadeLimpa = nomeCidade.toLowerCase().trim()
            .replace(/'/g, "'")
            .replace(/\s+/g, " ");
        
        return this.cidades.includes(cidadeLimpa);
    }

    /**
     * Busca cidades similares ao termo
     */
    async buscarCidadesSimilares(termo, limite = 10) {
        if (!termo || termo.length < 2) return [];
        
        await this.carregarCidades();
        
        const termoLimpo = termo.toLowerCase().trim();
        const resultados = [];
        
        // Busca exata
        const exata = this.cidades.filter(cidade => cidade === termoLimpo);
        resultados.push(...exata);
        
        // Busca que começa com o termo
        if (resultados.length < limite) {
            const comecaCom = this.cidades.filter(cidade => 
                cidade.startsWith(termoLimpo) && !resultados.includes(cidade)
            );
            resultados.push(...comecaCom.slice(0, limite - resultados.length));
        }
        
        // Busca que contém o termo
        if (resultados.length < limite) {
            const contem = this.cidades.filter(cidade => 
                cidade.includes(termoLimpo) && !resultados.includes(cidade)
            );
            resultados.push(...contem.slice(0, limite - resultados.length));
        }
        
        return resultados.slice(0, limite);
    }

    /**
     * Retorna lista de cidades
     */
    async obterCidades() {
        await this.carregarCidades();
        return this.cidades;
    }

    /**
     * Estatísticas das cidades carregadas
     */
    async obterEstatisticas() {
        await this.carregarCidades();
        
        const porLetra = {};
        this.cidades.forEach(cidade => {
            const letra = cidade.charAt(0).toUpperCase();
            porLetra[letra] = (porLetra[letra] || 0) + 1;);

        return {
            total: this.cidades.length,
            porLetra: porLetra,
            exemplos: this.cidades.slice(0, 20)
        };
    }
}

// Instância global
window.cidadesSESAB = new CidadesBrasileirasSESAB();

// Compatibilidade com versões anteriores
window.carregarCidadesBrasil = async () => {
    const cidades = await window.cidadesSESAB.obterCidades();
    window.todasCidadesBrasil = cidades;
    window.isCidadeBrasileira = (nome) => window.cidadesSESAB.isCidadeBrasileira(nome);
    window.obterSugestoesCidades = (termo, limite) => window.cidadesSESAB.buscarCidadesSimilares(termo, limite);
    return cidades;
};

// Auto-inicialização
document.addEventListener('DOMContentLoaded', async () => {
            if (window.debug) {
        if (window.debug) {
            debug.log('🌍 [SESAB] Inicializando carregador de cidades...');
        }
        await window.carregarCidadesBrasil();
    
    // Exibir estatísticas no console (apenas em desenvolvimento)
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        const stats = await window.cidadesSESAB.obterEstatisticas();
        if (window.debug) {
        if (window.debug) {
            debug.log('📊 [SESAB] Estatísticas das cidades:', stats);
        }
        }
    });

        if (window.debug) {
        if (window.debug) {
            debug.log('🏙️ [SESAB] Carregador de cidades brasileiras inicializado');
        }
        } 