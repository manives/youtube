import Swal from 'sweetalert2';
import axios from 'axios';

// Mapeamento canônico de slugs de ferramentas
const SLUG_ALIASES = {
    'topmidia': 'topmidia',
    'top-midia': 'topmidia',
    'topmídia': 'topmidia',
    'stems': 'separador-stems',
    'separador-stems': 'separador-stems',
    'cifra': 'gerador-cifra',
    'cifras': 'gerador-cifra',
    'gerador-cifra': 'gerador-cifra',
    'melodias': 'criador-melodias',
    'criador-melodias': 'criador-melodias',
    'clipping': 'detector-clipping',
    'detector-clipping': 'detector-clipping',
    'afinador': 'afinador-realista',
    'afinador-realista': 'afinador-realista',
    'metronomo': 'top-metronomo',
    'top-metronomo': 'top-metronomo',
    'top-rimas': 'top-rimas',
    'rimas': 'top-rimas',
    'gravador': 'gravador-audio',
    'gravador-audio': 'gravador-audio',
    'analisador': 'analisador-musical',
    'analisador-musical': 'analisador-musical',
    'liberafacil': 'liberafacil',
    'contratos': 'liberafacil',
    'licenciamentos': 'liberafacil',
    'sacadeiro': 'sacadeiro',
    'top-agendas': 'top-agendas',
    'topagendas': 'top-agendas',
    'artes-ia': 'artes-ia',
    'artes': 'artes-ia',
};

// Nomes amigáveis das ferramentas
const TOOL_NAMES = {
    'topmidia': 'TopMídia — Videoclipes & Visualizers',
    'separador-stems': 'Separador de Stems (IA)',
    'gerador-cifra': 'Gerador de Cifra & Harmonia',
    'criador-melodias': 'Criador de Melodias',
    'detector-clipping': 'Detector de Clipping',
    'afinador-realista': 'Afinador Realista',
    'top-metronomo': 'Top Metrônomo Profissional',
    'top-rimas': 'Top Rimas (Dicionário Fonético)',
    'gravador-audio': 'Gravador de Áudio em Alta Fidelidade',
    'analisador-musical': 'Analisador Musical IA',
    'liberafacil': 'LiberaFácil — Contratos e Licenciamentos',
    'sacadeiro': 'Sacadeiro — IA de Composição Lírica',
};

// Custos padrões em créditos caso não estejam definidos
const DEFAULT_ACTION_COSTS = {
    'topmidia': 1,
    'separador-stems': 1,
    'gerador-cifra': 2,
    'criador-melodias': 2,
    'detector-clipping': 2,
    'afinador-realista': 2,
    'top-metronomo': 2,
    'top-rimas': 2,
    'gravador-audio': 2,
    'analisador-musical': 2,
    'liberafacil': 2,
    'sacadeiro': 2,
};

// Cache local reativo
const creditsCache = new Map();

// Ouve atualizações de créditos emitidas pela aplicação
if (typeof window !== 'undefined') {
    window.addEventListener('toolCreditsUpdated', (e) => {
        if (e.detail?.slug && typeof e.detail?.credits === 'number') {
            const canonical = SLUG_ALIASES[e.detail.slug] || e.detail.slug;
            const existing = creditsCache.get(canonical) || {};
            creditsCache.set(canonical, {
                ...existing,
                credits: e.detail.credits
            });
        }
    });
}

/**
 * Normaliza o slug da ferramenta
 */
export function normalizeToolSlug(slug) {
    if (!slug) return 'topmidia';
    const lower = String(slug).toLowerCase().trim();
    return SLUG_ALIASES[lower] || lower;
}

/**
 * Abre diretamente a janela de recarga da ferramenta (checkout PIX)
 */
export function openToolRecharge(toolSlug, suggestedCredits = null) {
    const canonicalSlug = normalizeToolSlug(toolSlug);
    const cached = creditsCache.get(canonicalSlug);
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('openToolCreditsModal', {
            detail: {
                slug: canonicalSlug,
                mode: 'recharge',
                viewMode: 'recharge',
                suggestedCredits: (suggestedCredits !== null && suggestedCredits !== undefined && Number(suggestedCredits) > 0) ? Number(suggestedCredits) : null,
                feature: cached ? {
                    slug: canonicalSlug,
                    name: cached.name || TOOL_NAMES[canonicalSlug] || canonicalSlug,
                    price_per_credit: cached.pricePerCredit ?? 2.0,
                    formatted_price_per_credit: `R$ ${Number(cached.pricePerCredit ?? 2.0).toFixed(2).replace('.', ',')}`,
                    action_cost: cached.actionCost ?? DEFAULT_ACTION_COSTS[canonicalSlug] ?? 1,
                } : null
            }
        }));
    }
}

/**
 * Obtém os créditos atuais da ferramenta para o usuário
 */
export async function getToolCredits(toolSlug, pageProps = null) {
    const canonical = normalizeToolSlug(toolSlug);

    // 1. Tenta obter do cache em memória recente
    if (creditsCache.has(canonical)) {
        return creditsCache.get(canonical);
    }

    // 2. Tenta extrair das props do Inertia passadas ou globais
    const props = pageProps || (typeof window !== 'undefined' ? (window.__inertiaPageProps || window?.__inertia?.page?.props) : null);
    const authCredits = props?.auth?.tool_credits?.tools;
    if (Array.isArray(authCredits)) {
        const found = authCredits.find(t => t.slug === canonical);
        if (found) {
            const result = {
                slug: canonical,
                name: found.name || TOOL_NAMES[canonical] || canonical,
                credits: Number(found.credits ?? 0),
                actionCost: Number(found.action_cost ?? DEFAULT_ACTION_COSTS[canonical] ?? 1),
                pricePerCredit: Number(found.price_per_credit ?? 2.0),
            };
            creditsCache.set(canonical, result);
            return result;
        }
    }

    // 3. Fallback: Consulta rápida via endpoint leve
    try {
        const res = await axios.get(`/api/tool-credits/${canonical}`);
        if (res.data?.success && res.data?.data) {
            const data = res.data.data;
            const result = {
                slug: canonical,
                name: data.feature?.name || TOOL_NAMES[canonical] || canonical,
                credits: Number(data.credits ?? 0),
                actionCost: Number(data.feature?.action_cost ?? DEFAULT_ACTION_COSTS[canonical] ?? 1),
                pricePerCredit: Number(data.feature?.price_per_credit ?? 2.0),
            };
            creditsCache.set(canonical, result);
            return result;
        }
    } catch (err) {
        console.warn(`[toolCredits] Não foi possível obter créditos de ${canonical}:`, err);
    }

    // Default fallback seguro
    const fallback = {
        slug: canonical,
        name: TOOL_NAMES[canonical] || canonical,
        credits: 0,
        actionCost: DEFAULT_ACTION_COSTS[canonical] ?? 1,
        pricePerCredit: 2.0,
    };
    creditsCache.set(canonical, fallback);
    return fallback;
}

/**
 * Exibe o alerta padronizado de saldo insuficiente com os botões "Fechar" e "Efetuar Recarga"
 */
export async function showInsufficientCreditsAlert({
    toolSlug,
    requiredCredits,
    currentCredits = 0,
    toolName = null,
    customTitle = 'Saldo Insuficiente',
    customMessage = null,
}) {
    const canonical = normalizeToolSlug(toolSlug);
    const name = toolName || TOOL_NAMES[canonical] || 'a ferramenta';

    const messageHtml = customMessage || `
        <div class="text-center py-2 space-y-3 font-sans">
            <p class="text-slate-600 text-sm leading-relaxed">
                Saldo insuficiente de créditos para o uso de <strong class="text-slate-900">${name}</strong>.
            </p>
            <div class="inline-flex items-center gap-3 bg-slate-50 border border-slate-200/80 px-4 py-2.5 rounded-2xl text-xs sm:text-sm">
                <div>
                    <span class="text-slate-500 block text-[11px] font-semibold uppercase tracking-wider">Saldo Atual</span>
                    <span class="font-extrabold text-rose-600 text-base">${currentCredits} ${currentCredits === 1 ? 'crédito' : 'créditos'}</span>
                </div>
                <div class="h-6 w-px bg-slate-200"></div>
                <div>
                    <span class="text-slate-500 block text-[11px] font-semibold uppercase tracking-wider">Necessário</span>
                    <span class="font-extrabold text-indigo-600 text-base">${requiredCredits} ${Number(requiredCredits) === 1 ? 'crédito' : 'créditos'}</span>
                </div>
            </div>
            <p class="text-slate-500 text-xs">
                Efetue uma recarga rápida via PIX para liberar o uso instantaneamente.
            </p>
        </div>
    `;

    const result = await Swal.fire({
        icon: 'warning',
        title: `<span class="text-slate-900 font-extrabold text-xl">${customTitle}</span>`,
        html: messageHtml,
        showCancelButton: true,
        cancelButtonText: 'Fechar',
        confirmButtonText: '<i class="fas fa-bolt mr-2"></i> Efetuar Recarga',
        confirmButtonColor: '#4f46e5',
        cancelButtonColor: '#64748b',
        reverseButtons: true,
        focusConfirm: true,
        customClass: {
            popup: 'rounded-3xl shadow-2xl border border-slate-100 p-6',
            confirmButton: 'rounded-xl font-bold px-6 py-3 shadow-lg shadow-indigo-500/20 text-sm cursor-pointer',
            cancelButton: 'rounded-xl font-bold px-5 py-3 text-sm cursor-pointer hover:bg-slate-700',
        }
    });

    if (result.isConfirmed) {
        setTimeout(() => {
            openToolRecharge(canonical, requiredCredits);
        }, 50);
        return false;
    }

    return false;
}

/**
 * Validação prévia de saldo antes de realizar a requisição HTTP.
 * Se o saldo for insuficiente, exibe o alerta com "Fechar" e "Efetuar Recarga" e retorna false.
 * Se for admin ou possuir saldo suficiente, retorna true.
 */
export async function checkToolCredits({
    toolSlug,
    requiredCredits = null,
    toolName = null,
    user = null,
    pageProps = null,
    customMessage = null,
}) {
    const canonical = normalizeToolSlug(toolSlug);

    // Se for admin ou super-admin, não há bloqueio prévio
    const isAdmin = Boolean(
        user?.role === 'admin' ||
        user?.role === 'super-admin' ||
        user?.roles?.some(r => r.slug === 'admin' || r.slug === 'super-admin') ||
        pageProps?.auth?.activeRole === 'admin' ||
        pageProps?.auth?.user?.roles?.some(r => r.slug === 'admin' || r.slug === 'super-admin')
    );
    if (isAdmin) {
        return true;
    }

    const info = await getToolCredits(canonical, pageProps);
    const cost = (requiredCredits !== null && requiredCredits !== undefined) ? Number(requiredCredits) : info.actionCost;

    if (info.credits < cost) {
        await showInsufficientCreditsAlert({
            toolSlug: canonical,
            requiredCredits: cost,
            currentCredits: info.credits,
            toolName: toolName || info.name,
            customMessage,
        });
        return false;
    }

    return true;
}
