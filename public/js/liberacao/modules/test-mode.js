/**
 * LiberaFácil Test Mode Module
 * Provides automated data filling for testing and development.
 */

import Helpers from './helpers.js';

export const TestMode = {
    /**
     * Fills the form with predefined test data.
     */
    preencherDadosTeste() {
        const config = window.LF_CONFIG || {};
        console.log('🚀 [TESTE] Iniciando preenchimento automático dos dados de teste...');

        const dadosTeste = {
            fase1: {
                nome_completo: config.user?.name || "Manoel Benedito de Carvalho Neto",
                nome_artistico: "Manives Brown",
                cpf: config.user?.cpf || "068.577.575-50",
                data_nascimento: "1978-09-22",
                nacionalidade: "Brasileiro(a)"
            },
            fase2: {
                cep: "13081-130",
                logradouro: "Rua dos Apiacás",
                numero: "85",
                complemento: "",
                bairro: "Vila Costa e Silva",
                cidade: "Campinas",
                estado: "SP"
            },
            fase3: {
                email: config.user?.email || "manoel.informatica@gmail.com",
                telefone: "(19) 98261-3148",
                whatsapp: "(19) 98261-3148",
                redes_sociais: "@tonyneto_compositor"
            },
            fase4: {
                tipo_liberacao: "Simples com ônus",
                valor_onus: "R$ 400,00",
                vigencia_liberacao: "12",
                formato_disponibilidade: "Todos (físicos e digitais)",
                data_liberacao: "2025-08-20",
                favorecido_nome: config.user?.name || "Manoel Benedito de Carvalho Neto",
                favorecido_chave_pix: config.user?.cpf || "068.577.575-50",
                favorecido_num_parcelas: "1",
                favorecido_data_primeira: "2025-09-15"
            },
            fase5: {
                artista_nome_artistico: "Romário & Roberto",
                artista_nome_completo: "Romário Rodrigues Salomão",
                artista_cpf: "078.174.162-90",
                artista_cep: "07124-620",
                artista_logradouro: "Rua Patativa",
                artista_numero: "350",
                artista_bairro: "Jardim Valéria",
                artista_cidade: "Guarulhos",
                artista_estado: "SP",
                artista_telefone: "(11) 93459-5969",
                artista_email: config.user?.email || ""
            },
            fase6: {
                responsavel_nome_completo: "Romário Rodrigues Salomão"
                // ... other fields simplified for this chunk
            },
            fase7: {
                titulo_musica: "Não Quero Papo",
                letra_musica: "Eita Garçom...\nTraz aí aquela que desce queimando..."
            }
        };

        try {
            // Fill Phase 1
            Object.entries(dadosTeste.fase1).forEach(([id, val]) => Helpers.preencherCampo(id, val));
            // Fill Phase 2
            Object.entries(dadosTeste.fase2).forEach(([id, val]) => Helpers.preencherCampo(id, val));
            // Fill Phase 3
            Object.entries(dadosTeste.fase3).forEach(([id, val]) => Helpers.preencherCampo(id, val));
            
            // Fill Phase 4
            const f4 = dadosTeste.fase4;
            Helpers.preencherCampo('tipoLiberacao', f4.tipo_liberacao);
            Helpers.preencherCampo('valor_onus', f4.valor_onus);
            Helpers.preencherCampo('vigenciaLiberacao', f4.vigencia_liberacao);
            Helpers.preencherCampo('formatoDisponibilidade', f4.formato_disponibilidade);
            Helpers.preencherCampo('dataLiberacao', f4.data_liberacao);
            
            // Special handling for Favorecido section (Step 4)
            setTimeout(() => {
                const section = document.getElementById('secao-favorecido');
                if (section) section.style.display = 'block';
                Helpers.preencherCampo('favorecido_nome', f4.favorecido_nome);
                Helpers.preencherCampo('favorecido_chave_pix', f4.favorecido_chave_pix);
                Helpers.preencherCampo('favorecido_num_parcelas', f4.favorecido_num_parcelas);
                Helpers.preencherCampo('favorecido_data_primeira', f4.favorecido_data_primeira);
            }, 200);

            // Fill Phase 5
            Object.entries(dadosTeste.fase5).forEach(([id, val]) => Helpers.preencherCampo(id, val));
            
            // Fill Phase 7
            Object.entries(dadosTeste.fase7).forEach(([id, val]) => Helpers.preencherCampo(id, val));

            if (typeof Swal !== 'undefined') {
                Swal.fire({
                    icon: 'success',
                    title: 'Dados de Teste Preenchidos! 🎉',
                    confirmButtonText: 'Perfeito! 🚀',
                    confirmButtonColor: '#28a745'
                });
            }
        } catch (error) {
            console.error('❌ [TESTE] Erro ao preencher dados de teste:', error);
        }
    },

    init() {
        const btnPreencherTeste = document.getElementById('btn-preencher-teste');
        if (btnPreencherTeste) {
            btnPreencherTeste.addEventListener('click', () => this.preencherDadosTeste());
        }
    }
};

export default TestMode;
