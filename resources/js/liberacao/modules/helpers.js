/**
 * LiberaFácil Helper Functions
 */

export const Helpers = {
    /**
     * Preenche um campo do formulário, tentando várias alternativas de ID/Nome.
     */
    preencherCampo(id, valor) {
        let campo = document.getElementById(id);

        if (!campo) {
            const variacoes = [
                id,
                id.toLowerCase(),
                id.replace(/([A-Z])/g, '_$1').toLowerCase(),
                id.replace(/([A-Z])/g, '-$1').toLowerCase(),
            ];

            for (const variacao of variacoes) {
                campo = document.getElementById(variacao) || 
                        document.querySelector(`[name="${variacao}"]`);
                if (campo) break;
            }
        }

        if (campo) {
            if (campo.tagName === 'SELECT') {
                const opcao = Array.from(campo.options).find(opt => 
                    opt.text.includes(valor) || opt.value === valor
                );
                if (opcao) campo.value = opcao.value;
                else campo.value = valor;
            } else {
                campo.value = valor;
            }

            campo.dispatchEvent(new Event('input', { bubbles: true }));
            campo.dispatchEvent(new Event('change', { bubbles: true }));
            campo.dispatchEvent(new Event('blur', { bubbles: true }));
            
            return true;
        }
        return false;
    },

    /**
     * Aplica efeito visual de preenchimento (sucesso).
     */
    aplicarEfeitoVisual(elemento) {
        if (!elemento) return;
        elemento.classList.remove('is-invalid');
        elemento.classList.add('is-valid');
        elemento.style.backgroundColor = '#e8f5e8';
        elemento.style.border = '2px solid #28a745';

        setTimeout(() => {
            elemento.style.backgroundColor = '';
            elemento.style.border = '';
        }, 2000);
    }
};

export default Helpers;
