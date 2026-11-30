import React, {
    useState,
    useEffect,
    useRef,
    useCallback,
    useMemo,
} from "react";
import { createPortal } from "react-dom";
import { usePage } from "@inertiajs/react";
import Swal from "sweetalert2";
import QRCode from "qrcode";
import axios from "axios";
import PaymentMethodsAnimation from "./PaymentMethodsAnimation";

// ─── PIX QR Code Component (client-side generation + PagBank PNG fallback) ───
const PixQrCode = ({ value, imageUrl = null, size = 192 }) => {
    const [dataUrl, setDataUrl] = useState(null);
    const canvasRef = useRef(null);

    useEffect(() => {
        if (!value) return;

        // Generate Data URL for Safari compatibility (never gets dropped by WebKit compositor)
        QRCode.toDataURL(value, {
            width: size,
            margin: 1,
            color: { dark: "#000000", light: "#FFFFFF" },
        })
            .then((url) => setDataUrl(url))
            .catch((err) => console.error("QR Code DataURL error:", err));

        if (canvasRef.current) {
            QRCode.toCanvas(canvasRef.current, value, {
                width: size,
                margin: 1,
                color: { dark: "#000000", light: "#FFFFFF" },
            }).catch((err) => console.error("QR Code canvas error:", err));
        }
    }, [value, size]);

    if (imageUrl) {
        return (
            <img
                src={imageUrl}
                alt="QR Code PIX"
                width={size}
                height={size}
                className="rounded-xl w-48 h-48 object-contain"
                style={{
                    WebkitTransform: "translateZ(0)",
                    transform: "translateZ(0)",
                }}
            />
        );
    }

    if (dataUrl) {
        return (
            <img
                src={dataUrl}
                alt="QR Code PIX"
                width={size}
                height={size}
                className="rounded-xl w-48 h-48 object-contain"
                style={{
                    WebkitTransform: "translateZ(0)",
                    transform: "translateZ(0)",
                }}
            />
        );
    }

    return (
        <canvas
            ref={canvasRef}
            width={size}
            height={size}
            className="rounded-xl"
            style={{
                width: `${size}px`,
                height: `${size}px`,
                display: "block",
                WebkitTransform: "translateZ(0)",
                transform: "translateZ(0)",
            }}
        />
    );
};

// ─── Card Brand Detection (identical to Show.jsx) ────────────────────────────
function getCardBrand(number) {
    const n = (number || "").replace(/\D/g, "");
    if (/^4/.test(n)) return "visa";
    if (/^5[1-5]/.test(n) || /^2[2-7]/.test(n)) return "mastercard";
    if (/^3[47]/.test(n)) return "amex";
    if (/^6(?:011|5)/.test(n)) return "discover";
    if (/^3(?:0[0-5]|[68])/.test(n)) return "diners";
    if (/^(?:2131|1800|35)/.test(n)) return "jcb";
    if (/^(?:50|6[0-9])/.test(n)) return "elo";
    return null;
}

// ─── Card Mockup (identical to Show.jsx) ─────────────────────────────────────
function CardMockup({ data }) {
    const brand = getCardBrand(data.number);
    const raw = (data.number || "").replace(/\D/g, "").padEnd(16, "•");
    const displayNumber = raw.replace(/(.{4})/g, "$1 ").trim();

    return (
        <div
            className="relative w-full max-w-[360px] mx-auto h-[210px] sm:h-[220px] rounded-[18px] overflow-hidden shadow-2xl shadow-slate-950/50 select-none mb-6 group/card"
            style={{
                background:
                    "linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)",
            }}
        >
            {/* Mesh Gradient / Aura Effect */}
            <div className="absolute top-[-20%] left-[-10%] w-[70%] h-[70%] rounded-full bg-indigo-500/20 blur-[80px] animate-pulse" />
            <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] rounded-full bg-teal-500/10 blur-[60px]" />

            {/* Holographic Sheen */}
            <div className="absolute inset-0 opacity-20 pointer-events-none bg-gradient-to-tr from-transparent via-white/10 to-transparent translate-x-[-100%] group-hover/card:translate-x-[100%] transition-transform duration-1000 ease-in-out" />

            <div className="absolute inset-0 bg-gradient-to-br from-white/5 via-transparent to-transparent pointer-events-none border border-white/10 rounded-[18px]" />

            {/* Chip */}
            <div className="absolute top-8 sm:top-10 left-8 w-11 h-9 rounded-md bg-gradient-to-br from-yellow-200 via-yellow-400 to-yellow-500 shadow-lg flex items-center justify-center">
                <div className="w-7 h-6 border border-yellow-700/30 rounded-sm grid grid-cols-2 gap-px p-0.5">
                    {[...Array(4)].map((_, i) => (
                        <div
                            key={i}
                            className="bg-yellow-700/20 rounded-[1px]"
                        />
                    ))}
                </div>
            </div>

            {/* Contactless Icon */}
            <div className="absolute top-9 sm:top-11 left-22 opacity-30">
                <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-5 h-5 text-white rotate-90"
                >
                    <path
                        d="M7 6C7.8 8.5 7.8 11.5 7 14M10 4C11.5 7.5 11.5 12.5 10 16M13 2C15.5 6.5 15.5 13.5 13 18"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                    />
                </svg>
            </div>

            {/* Brand Logo Container */}
            <div className="absolute top-8 sm:top-10 right-8">
                <div className="w-14 h-9 rounded-[12px] bg-[#596278] flex items-center justify-center overflow-hidden shadow-inner shadow-black/10 p-[5px]">
                    {brand ? (
                        <img
                            src={`/images/icons-pay/${brand === "diners" ? "diners-club" : brand}.svg`}
                            className="w-full h-full object-contain drop-shadow-md"
                            style={{ filter: "brightness(0) invert(1)" }}
                            alt={brand}
                        />
                    ) : (
                        <i className="fas fa-credit-card text-white/20 text-lg" />
                    )}
                </div>
            </div>

            {/* Card Number */}
            <div className="absolute bottom-16 sm:bottom-20 left-8 right-8 text-white font-mono text-lg tracking-[0.15em] font-medium drop-shadow-md whitespace-nowrap overflow-hidden">
                {displayNumber}
            </div>

            {/* Footer */}
            <div className="absolute bottom-6 sm:bottom-8 left-8 right-8 flex justify-between items-end">
                <div className="space-y-0.5">
                    <p className="text-white/40 text-[7px] font-black uppercase tracking-[0.2em]">
                        Nome do Titular
                    </p>
                    <p className="text-white text-[12px] font-bold uppercase tracking-widest truncate max-w-[180px]">
                        {data.name || "- - - - - - - - - - - - - - - - - - - -"}
                    </p>
                </div>
                <div className="text-right space-y-0.5">
                    <p className="text-white/40 text-[7px] font-black uppercase tracking-[0.2em]">
                        Validade
                    </p>
                    <p className="text-white text-[12px] font-bold tracking-widest">
                        {data.expiry || "MM/AA"}
                    </p>
                </div>
            </div>
        </div>
    );
}

// ─── Checkout Component ───────────────────────────────────────────────────────
/**
 * Visual baseado fielmente no checkout de audições homologado.
 */

const termsCache = {};
const termsPromises = {};

export default function Checkout({
    total = 0,
    productLabel = "Produto",
    productName = "Meu Pedido",
    ctaLabel = "Finalizar Pagamento",
    cardCtaLabel,
    releaseLabel = "Seu acesso será liberado instantaneamente",
    paymentData = null,
    pixLoading = false,
    paymentProcessing = false,
    onPaymentRequest,
    paymentView,
    setPaymentView,
    pricing = null,
    isPricingLoading = false,
    luckyDiscount = 0,
    onLuckyDiscountExpire,
    luckyExpiry = 0,
    termsAccepted = false,
    setTermsAccepted,
    showLicensingTerms = true,
    user = null,
    contextKey = "POLITICA_DE_LICENCIAMENTO_ESTRATEGICO",
    termsLabel = null,
}) {
    let isProduction = true;
    try {
        const pageProps = usePage()?.props || {};
        isProduction = pageProps.is_production ?? (import.meta.env.PROD && typeof window !== 'undefined' && !['localhost', '127.0.0.1'].includes(window.location.hostname));
    } catch (_) {
        isProduction = import.meta.env.PROD && typeof window !== 'undefined' && !['localhost', '127.0.0.1'].includes(window.location.hostname);
    }

    const [cardData, setCardData] = useState({
        number: "",
        name: "",
        expiry: "",
        cvv: "",
        installments: 1,
        cpf: "",
    });

    // Limpar dados do cartão e erros quando o checkout volta ao início (summary)
    useEffect(() => {
        if (paymentView === "summary") {
            setCardData({
                number: "",
                name: "",
                expiry: "",
                cvv: "",
                installments: 1,
                cpf: "",
            });
            setErrors({});
        }
    }, [paymentView]);
    const [errors, setErrors] = useState({});
    const [isExploding, setIsExploding] = useState(false);

    const [showTermsModal, setShowTermsModal] = useState(false);
    const [modalTermsAccepted, setModalTermsAccepted] = useState(false);
    const [termsTab, setTermsTab] = useState("summary"); // 'summary' | 'contract'

    // Inicializa com o cache global se existir
    const [termsData, setTermsData] = useState(
        () => termsCache[contextKey] || null,
    );
    const [termsLoading, setTermsLoading] = useState(false);

    // Prefetch silencioso dos termos assim que o checkout abre (ou reaproveita o cache)
    useEffect(() => {
        if (!showLicensingTerms || termsData) return;

        if (termsCache[contextKey]) {
            setTermsData(termsCache[contextKey]);
            return;
        }

        if (!termsPromises[contextKey]) {
            termsPromises[contextKey] = axios.get("/api/consent/version", {
                params: { context_key: contextKey },
            });
        }

        termsPromises[contextKey]
            .then((res) => {
                if (res.data.success) {
                    termsCache[contextKey] = res.data.data;
                    setTermsData(res.data.data);
                }
            })
            .catch(() => {
                delete termsPromises[contextKey]; // Permite tentar de novo em caso de falha
            });
    }, [contextKey, showLicensingTerms]);

    const handleSimulatePix = async () => {
        if (!paymentData?.order_id) return;

        try {
            const res = await axios.get(
                `/dev/simular-pagamento-pix/${paymentData.order_id}`,
            );
            if (res.data.success) {
                Swal.fire({
                    title: "Simulado com Sucesso!",
                    text: "O pagamento foi confirmado pelo servidor.",
                    icon: "success",
                    timer: 2000,
                    showConfirmButton: false,
                });
            }
        } catch (e) {
            Swal.fire({
                title: "Erro na Simulação",
                text: e.response?.data?.message || e.message,
                icon: "error",
            });
        }
    };

    const copyPixCode = async (code) => {
        if (!code) return;
        try {
            if (navigator?.clipboard?.writeText) {
                await navigator.clipboard.writeText(code);
            } else {
                throw new Error("Clipboard API unavailable");
            }
        } catch (_) {
            const textArea = document.createElement("textarea");
            textArea.value = code;
            textArea.style.position = "fixed";
            textArea.style.left = "-999999px";
            textArea.style.top = "-999999px";
            document.body.appendChild(textArea);
            textArea.focus();
            textArea.select();
            try {
                document.execCommand("copy");
            } catch (e) {
                console.error("Fallback copy failed:", e);
            }
            document.body.removeChild(textArea);
        }
        Swal.fire({
            title: "Copiado!",
            text: "Código PIX copiado com sucesso.",
            icon: "success",
            timer: 1500,
            showConfirmButton: false,
            customClass: { container: "!z-[99999]" },
        });
    };

    const handleOpenTermsModal = async (initialTab = "summary") => {
        setTermsTab(initialTab);
        setShowTermsModal(true);
        // Só faz fetch se o prefetch ainda não concluiu ou não está no cache
        if (!termsData && !termsCache[contextKey]) {
            setTermsLoading(true);
            try {
                if (!termsPromises[contextKey]) {
                    termsPromises[contextKey] = axios.get(
                        "/api/consent/version",
                        {
                            params: { context_key: contextKey },
                        },
                    );
                }
                const res = await termsPromises[contextKey];
                if (res.data.success) {
                    termsCache[contextKey] = res.data.data;
                    setTermsData(res.data.data);
                }
            } catch (err) {
                console.error("Erro ao carregar termos:", err);
            } finally {
                setTermsLoading(false);
            }
        }
    };

    const handleCloseTermsModal = () => {
        setShowTermsModal(false);
        if (finalTotal <= 0) {
            Swal.fire({
                title: "Atenção",
                text: "Checkouts zerados não são permitidos.",
                icon: "warning",
                confirmButtonColor: "#3B82F6",
                confirmButtonText: "Entendido",
            });
        }
    };

    const handleConfirmTerms = () => {
        if (!modalTermsAccepted) return;

        // Fecha o modal e atualiza o estado imediatamente para dar sensação de fluidez (optimistic update)
        setTermsAccepted(true);
        setShowTermsModal(false);

        if (finalTotal <= 0) {
            Swal.fire({
                title: "Atenção",
                text: "Checkouts zerados não são permitidos.",
                icon: "warning",
                confirmButtonColor: "#3B82F6",
                confirmButtonText: "Entendido",
            });
            return;
        }

        // Registra o aceite em background sem travar a thread da interface
        axios
            .post("/hitmaker/auth/consent", {
                version: termsData?.version || "v1.0",
                context_key: contextKey,
                title: termsData?.title || "Termos de Aceite",
                type: "termo",
            })
            .catch((err) => {
                console.error("Erro ao registrar aceite em background:", err);
                // Falha silenciosa permitida pois o consentimento visual já ocorreu no frontend
            });
    };

    const [timeLeft, setTimeLeft] = useState(() => {
        if (luckyExpiry > 0) return Math.max(0, luckyExpiry - Date.now());
        return 300000;
    });

    // Memoize do conteúdo do contrato para evitar travamentos de re-render (ex: ao clicar no checkbox de aceite)
    const renderedTermsContent = useMemo(() => {
        if (!termsData) {
            if (contextKey === "TERMO_DE_ACEITE_PARA_AUDICAO_INTEGRAL_DE_MUSICAS") {
                return termsTab === "summary" ? (
                    <div className="legal-content text-slate-600 text-sm space-y-4">
                        <p>Ao iniciar a audição integral das músicas selecionadas, o usuário declara estar ciente de que o conteúdo disponibilizado é protegido por direitos autorais e destinado exclusivamente para uso pessoal dentro da plataforma.</p>
                        <p>É proibido copiar, gravar, baixar, compartilhar, retransmitir ou utilizar as músicas de forma não autorizada. A plataforma poderá registrar informações técnicas da sessão para fins de segurança, auditoria e proteção jurídica.</p>
                        <p>Ao continuar, o usuário concorda com estes termos e responsabiliza-se pelo uso adequado do conteúdo disponibilizado.</p>
                    </div>
                ) : (
                    <div className="legal-content text-slate-600 text-sm space-y-4">
                        <p>Ao prosseguir com a audição integral das músicas selecionadas na plataforma, o usuário declara estar ciente e de acordo com os termos abaixo:</p>
                        <h3 className="font-bold text-slate-800 mt-4 text-base">1. OBJETO</h3>
                        <p>O presente Termo regula o acesso do usuário à funcionalidade de audição integral das obras musicais disponibilizadas na plataforma, mediante seleção prévia das músicas em carrinho, playlist, coleção ou mecanismo equivalente disponibilizado pelo sistema.</p>
                        <h3 className="font-bold text-slate-800 mt-4 text-base">2. LICENÇA DE USO</h3>
                        <p>A plataforma concede ao usuário uma licença pessoal, limitada, não exclusiva, intransferível e revogável para escuta privada das obras musicais disponibilizadas, exclusivamente dentro do ambiente da plataforma.</p>
                        <h3 className="font-bold text-slate-800 mt-4 text-base">3. RESTRIÇÕES DE USO</h3>
                        <p>O usuário compromete-se a não realizar download não autorizado, copiar, distribuir, compartilhar ou comercializar os conteúdos, nem violar direitos autorais ou conexos.</p>
                        <h3 className="font-bold text-slate-800 mt-4 text-base">4. DIREITOS AUTORAIS E PROPRIEDADE INTELECTUAL</h3>
                        <p>Todas as músicas, fonogramas, letras, capas e metadados permanecem protegidos pela legislação de direitos autorais e pertencem aos seus respectivos titulares.</p>
                        <h3 className="font-bold text-slate-800 mt-4 text-base">5. ACEITE</h3>
                        <p>Ao clicar em "Continuar" ou ação equivalente, o usuário declara que leu, compreendeu e concorda integralmente com os presentes termos de uso para audição integral.</p>
                    </div>
                );
            }
            return null;
        }

        const summaryContent = termsData?.summary || termsData?.description || termsData?.content_html;
        const fullContent = termsData?.content_html || termsData?.content || termsData?.description || termsData?.summary;

        return termsTab === "summary" ? (
            <div
                className="legal-content text-slate-600 text-sm space-y-3 leading-relaxed"
                dangerouslySetInnerHTML={{
                    __html: summaryContent,
                }}
            />
        ) : (
            <div
                className="legal-content text-slate-600 text-sm space-y-3 leading-relaxed"
                dangerouslySetInnerHTML={{ __html: fullContent }}
            />
        );
    }, [termsTab, termsData, contextKey]);

    // Scarcity Timer Logic
    useEffect(() => {
        // ✅ Só inicia se houver desconto E um tempo de expiração válido (futuro)
        if (luckyDiscount <= 0 || luckyExpiry <= 0) return;

        const interval = setInterval(() => {
            const remaining = luckyExpiry - Date.now();
            if (remaining <= 0) {
                setTimeLeft(0);
                clearInterval(interval);
                if (onLuckyDiscountExpire) onLuckyDiscountExpire();
                return;
            }
            setTimeLeft(remaining);
        }, 10);
        return () => clearInterval(interval);
    }, [luckyDiscount, luckyExpiry, onLuckyDiscountExpire]);

    const formatTime = (ms) => {
        const totalSeconds = Math.floor(ms / 1000);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        const centis = Math.floor((ms % 1000) / 10);
        return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${String(centis).padStart(2, "0")}`;
    };

    // ✅ Cálculo do Total Final: Prioriza o cálculo do servidor, fallback para manual com roleta
    const finalTotal = useMemo(() => {
        if (pricing && typeof pricing.total === 'number') return pricing.total;

        const isBonusActive =
            luckyDiscount > 0 && (luckyExpiry === 0 || timeLeft > 0);
        if (isBonusActive) {
            return Math.round(total * (1 - luckyDiscount / 100));
        }
        return total;
    }, [pricing, total, luckyDiscount, luckyExpiry, timeLeft]);

    // Rótulo do botão CTA do cartão — usa cardCtaLabel ou cai no ctaLabel
    const resolvedCardCtaLabel = cardCtaLabel || ctaLabel;

    const preencherCartaoTeste = () => {
        setCardData({
            number: "4111111111111111",
            name: "PAGBANK TESTE",
            expiry: "12/30",
            cvv: "123",
            installments: 1,
            cpf: "123.456.789-09",
        });
        setErrors({});
    };

    const validate = () => {
        const newErrors = {};
        if (!cardData.number || cardData.number.length < 16)
            newErrors.number = "Número incompleto";
        if (!cardData.name || cardData.name.length < 3)
            newErrors.name = "Nome obrigatório";
        if (!cardData.expiry || !cardData.expiry.includes("/"))
            newErrors.expiry = "Data inválida";
        if (!cardData.cvv || cardData.cvv.length < 3)
            newErrors.cvv = "CVV inválido";
        if (!cardData.cpf || cardData.cpf.replace(/\D/g, "").length < 11)
            newErrors.cpf = "CPF incompleto";

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleCardPayment = () => {
        if (validate()) {
            const selectedInstallment = installmentOptions.find(
                (opt) => opt.installments === cardData.installments,
            );
            const totalWithInterest = selectedInstallment
                ? selectedInstallment.total_amount
                : finalTotal;
            onPaymentRequest?.("card", {
                ...cardData,
                total_with_interest: totalWithInterest,
            });
        }
    };

    const updateCardData = (field, value) => {
        let finalValue = value;
        if (field === "name") {
            finalValue = value.toUpperCase();
        }
        setCardData((prev) => ({ ...prev, [field]: finalValue }));
        if (errors[field]) {
            setErrors((prev) => {
                const updated = { ...prev };
                delete updated[field];
                return updated;
            });
        }
    };

    const [installmentOptions, setInstallmentOptions] = useState([]);
    const [installmentsLoading, setInstallmentsLoading] = useState(false);

    // Busca parcelas reais com juros do PagBank
    useEffect(() => {
        if (finalTotal <= 0) return;
        let cancelled = false;
        setInstallmentsLoading(true);
        axios
            .get("/pagbank/installments", { params: { amount: finalTotal } })
            .then((res) => {
                if (!cancelled && res.data.success) {
                    setInstallmentOptions(res.data.installments);
                    // Check if current selected installment is valid
                    setCardData((prev) => {
                        const isValid = res.data.installments.some(
                            (opt) => opt.installments === prev.installments
                        );
                        if (!isValid) {
                            return { ...prev, installments: 1 };
                        }
                        return prev;
                    });
                }
            })
            .catch(() => {
                // Fallback: gera localmente sem juros se API falhar
                if (!cancelled) {
                    const max = Math.min(
                        12,
                        Math.max(1, Math.floor(finalTotal / 100 / 5)),
                    );
                    const localOptions = Array.from({ length: max }, (_, i) => ({
                        installments: i + 1,
                        installment_value: Math.ceil(finalTotal / (i + 1)),
                        total_amount: finalTotal,
                        interest_free: true,
                        label: `${i + 1}x de R$ ${(finalTotal / 100 / (i + 1)).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (sem juros)`,
                    }));
                    setInstallmentOptions(localOptions);
                    
                    setCardData((prev) => {
                        const isValid = localOptions.some(
                            (opt) => opt.installments === prev.installments
                        );
                        if (!isValid) {
                            return { ...prev, installments: 1 };
                        }
                        return prev;
                    });
                }
            })
            .finally(() => {
                if (!cancelled) setInstallmentsLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [finalTotal]);

    const isAditivo = productLabel.includes("Extensão") || productLabel.includes("Conversão");
    const itemsCount = pricing?.items?.length || 1;
    const hasDiscountOrSavings = (pricing?.savings > 0) || ((pricing?.subtotal || total) - finalTotal > 0);
    const shouldShowPrecoCheio = (!isAditivo && (itemsCount > 1 || hasDiscountOrSavings)) || (productLabel.includes("Exclusividade") && (pricing?.migration_credit > 0));

    return (
        <div
            id="checkout-inner-wrapper"
            className={`w-full max-w-[480px] mx-auto p-2 sm:p-[25px] bg-white flex flex-col gap-4 relative ${pricing?.rule_id === "LUCKY" ? "" : "border-t border-slate-100"}`}
        >
            {/* Animation Styles */}
            <style>{`
                @keyframes lucky-pulse {
                    0% { transform: scale(1); color: #55BAAE; }
                    50% { transform: scale(1.15); color: #FF5C00; filter: drop-shadow(0 0 15px rgba(255,92,0,0.4)); }
                    100% { transform: scale(1); color: #55BAAE; }
                }
                .animate-lucky-pulse {
                    animation: lucky-pulse 0.5s ease-in-out;
                    animation-iteration-count: 2;
                }
            `}</style>

            {/* ── TELA: Resumo ─────────────────────────────────────────── */}
            {paymentView === "summary" && (
                <div className="flex flex-col gap-4">
                    {/* Financeiro Breakdown */}
                    <div
                        className={`${pricing?.rule_id === "LUCKY" ? "" : "space-y-2 py-1"}`}
                    >
                        {isPricingLoading ? (
                            /* ── Skeleton Loading ── */
                            <div className="space-y-2 py-1 animate-pulse">
                                <style>{`
                                    @keyframes shimmer {
                                        0% { background-position: -400px 0; }
                                        100% { background-position: 400px 0; }
                                    }
                                    .sk { 
                                        background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
                                        background-size: 800px 100%;
                                        animation: shimmer 1.4s ease-in-out infinite;
                                        border-radius: 6px;
                                    }
                                `}</style>
                                {/* Preço cheio skeleton */}
                                <div className="flex justify-between items-center">
                                    <div className="sk h-4 w-24 rounded"></div>
                                    <div className="sk h-4 w-28 rounded"></div>
                                </div>
                                {/* Desconto skeleton */}
                                <div className="flex justify-between items-center">
                                    <div className="sk h-4 w-44 rounded"></div>
                                    <div className="sk h-4 w-24 rounded"></div>
                                </div>
                                {/* Divisor + Total skeleton */}
                                <div className="pt-3 mt-3 border-t border-slate-50">
                                    <div className="flex justify-between items-center">
                                        <div className="sk h-6 w-28 rounded"></div>
                                        <div className="flex flex-col items-end gap-2">
                                            <div className="sk h-10 w-40 rounded"></div>
                                            <div className="sk h-3 w-32 rounded"></div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <>
                                {pricing && pricing.rule_id !== "LUCKY" && shouldShowPrecoCheio && (
                                    <>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm font-medium text-slate-500">
                                                Preço cheio
                                            </span>
                                            <span className="text-sm font-bold text-slate-400 line-through">
                                                R${" "}
                                                {(total / 100).toLocaleString(
                                                    "pt-BR",
                                                    {
                                                        minimumFractionDigits: 2,
                                                        maximumFractionDigits: 2,
                                                    },
                                                )}
                                            </span>
                                        </div>

                                        {(() => {
                                            const luckyValue =
                                                pricing?.lucky_bonus?.value ||
                                                0;
                                            const migrationCredit =
                                                pricing?.migration_credit || 0;
                                            const totalSavings =
                                                pricing?.savings || 0;
                                            const progressiveSavings =
                                                totalSavings -
                                                luckyValue -
                                                migrationCredit;
                                            const luckyPercent =
                                                pricing?.lucky_bonus?.percent ||
                                                luckyDiscount;

                                            return (
                                                <>
                                                    {migrationCredit > 0 && (
                                                        <div className="flex justify-between items-center">
                                                            <span className="text-sm font-medium text-emerald-600">
                                                                Crédito (Licença
                                                                Simples)
                                                            </span>
                                                            <span className="text-sm font-bold text-emerald-600">
                                                                - R${" "}
                                                                {(
                                                                    migrationCredit /
                                                                    100
                                                                ).toLocaleString(
                                                                    "pt-BR",
                                                                    {
                                                                        minimumFractionDigits: 2,
                                                                        maximumFractionDigits: 2,
                                                                    },
                                                                )}
                                                            </span>
                                                        </div>
                                                    )}
                                                    {progressiveSavings > 0 && (
                                                        <div className="flex justify-between items-center gap-2">
                                                            <span className="text-sm font-medium text-slate-500 max-w-[75%] leading-tight">
                                                                {(() => {
                                                                    const ruleName = pricing?.rule_name || "Desconto progressivo (padrão)";
                                                                    const discountedItems = (pricing?.items || []).filter(item => (item.discount_percent > 0) || (item.applied_price < item.original_price));
                                                                    if (discountedItems.length > 0) {
                                                                        const titles = discountedItems.map(i => i.title || i.name).filter(Boolean);
                                                                        if (titles.length > 0) {
                                                                            return `${ruleName} (${titles.join(', ')})`;
                                                                        }
                                                                    }
                                                                    return ruleName;
                                                                })()}
                                                            </span>
                                                            <span className="text-sm font-bold text-red-500 shrink-0">
                                                                - R${" "}
                                                                {(
                                                                    progressiveSavings /
                                                                    100
                                                                ).toLocaleString(
                                                                    "pt-BR",
                                                                    {
                                                                        minimumFractionDigits: 2,
                                                                        maximumFractionDigits: 2,
                                                                    },
                                                                )}
                                                            </span>
                                                        </div>
                                                    )}
                                                    {luckyValue > 0 && (
                                                        <div className="flex justify-between items-center">
                                                            <span className="text-sm font-medium text-slate-500">
                                                                Bônus roleta (
                                                                {luckyPercent}%)
                                                            </span>
                                                            <span className="text-sm font-bold text-red-500">
                                                                - R${" "}
                                                                {(
                                                                    luckyValue /
                                                                    100
                                                                ).toLocaleString(
                                                                    "pt-BR",
                                                                    {
                                                                        minimumFractionDigits: 2,
                                                                        maximumFractionDigits: 2,
                                                                    },
                                                                )}
                                                            </span>
                                                        </div>
                                                    )}
                                                </>
                                            );
                                        })()}
                                    </>
                                )}

                                <div
                                    className={`${pricing?.rule_id === "LUCKY" ? "py-3" : "pt-3 mt-3 border-t border-slate-50"}`}
                                >
                                    <div className="flex justify-between items-center">
                                        <span className="text-lg font-black text-slate-800 tracking-tighter">
                                            Total à vista
                                        </span>
                                        <div className="flex flex-col items-end">
                                            <span className="text-4xl font-black text-[#1ed760] leading-none tracking-tighter">
                                                R${" "}
                                                {(
                                                    finalTotal / 100
                                                ).toLocaleString("pt-BR", {
                                                    minimumFractionDigits: 2,
                                                    maximumFractionDigits: 2,
                                                })}
                                            </span>
                                            {finalTotal > 0 && (
                                                <span className="text-[11px] font-bold text-slate-400 mt-2 uppercase tracking-tight">
                                                    {(() => {
                                                        const maxInst =
                                                            installmentOptions.length >
                                                            0
                                                                ? installmentOptions[
                                                                      installmentOptions.length -
                                                                          1
                                                                  ]
                                                                : {
                                                                      installments:
                                                                          Math.min(
                                                                              12,
                                                                              Math.max(
                                                                                  1,
                                                                                  Math.floor(
                                                                                      finalTotal /
                                                                                          100 /
                                                                                          5,
                                                                                  ),
                                                                              ),
                                                                          ),
                                                                      installment_value:
                                                                          Math.ceil(
                                                                              finalTotal /
                                                                                  Math.min(
                                                                                      12,
                                                                                      Math.max(
                                                                                          1,
                                                                                          Math.floor(
                                                                                              finalTotal /
                                                                                                  100 /
                                                                                                  5,
                                                                                          ),
                                                                                      ),
                                                                                  ),
                                                                          ),
                                                                  };

                                                        if (
                                                            maxInst.installments <=
                                                            1
                                                        )
                                                            return null;

                                                        const valStr = (
                                                            maxInst.installment_value /
                                                            100
                                                        ).toLocaleString("pt-BR", {
                                                            minimumFractionDigits: 2,
                                                            maximumFractionDigits: 2,
                                                        });
                                                        return (
                                                            <>
                                                                OU{" "}
                                                                {
                                                                    maxInst.installments
                                                                }
                                                                X DE{" "}
                                                                <span className="text-slate-700 font-black">
                                                                    R$ {valStr}
                                                                </span>
                                                            </>
                                                        );
                                                    })()}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    {/* Incentive Cards */}
                    <div className="space-y-2">
                        {/* Economia Real */}
                        {isPricingLoading ? (
                            <div className="bg-emerald-50/50 border border-emerald-100 rounded-[20px] px-4 py-2 flex items-center justify-between animate-pulse">
                                <div className="flex items-center gap-3">
                                    <div className="sk w-6 h-6 rounded-full flex-shrink-0"></div>
                                    <div className="sk h-3 w-24 rounded"></div>
                                </div>
                                <div className="sk h-5 w-28 rounded"></div>
                            </div>
                        ) : (
                            pricing &&
                            pricing.rule_id !== "LUCKY" &&
                            shouldShowPrecoCheio &&
                            (((pricing?.subtotal || total) - finalTotal) > 0) && (
                                <div className="bg-emerald-50/50 border border-emerald-100 rounded-[20px] px-4 py-2 flex items-center justify-between group hover:bg-emerald-50 transition-colors">
                                    <div className="flex items-center gap-3">
                                        <div className="flex-shrink-0 flex items-center justify-center">
                                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 20 20">
                                                <path stroke="#00a650" strokeWidth="1.2" d="M11.025 7.36c-.21-.472-.684-.762-1.514-.762-.87 0-1.516.485-1.516 1.195 0 .881.527 1.06 1.327 1.27l.151.04.1.028c.644.182 1.452.357 1.524 1.064.07.707-.496 1.336-1.644 1.333-.812-.001-1.498-.379-1.621-.975m1.685-5.58V6.65m0 5.029v1.677"/>
                                                <path stroke="#00a650" strokeLinecap="square" strokeLinejoin="round" strokeWidth="1.2" d="M11.446 3.287c.953 0 1.67.619 1.67.619 1.159-.84 2.32-1.151 2.912-1.089.454.877.273 2.255.126 2.834.832.664 1.355 1.905 1.512 2.443l.835.266c.516.088.687.464.708.642v1.738c0 .263-.315.496-.472.58l-1.732.578c-.53 1.228-1.995 2.192-2.662 2.521l-.645 2.771H11.76l-.536-1.69c-1.423.325-2.86.135-3.401 0l-.52 1.69H5.1l-.55-2.77c-2.345-1.03-3.085-3.728-3.08-5.169.006-1.78.657-3.03 1.063-3.62S4.202 3.286 7.52 3.286"/>
                                            </svg>
                                        </div>
                                        <span className="text-[11px] font-black text-emerald-600 tracking-tight">
                                            Você economiza
                                        </span>
                                    </div>
                                    <span className="text-lg font-black text-emerald-700">
                                        R${" "}
                                        {(() => {
                                            const basePrice =
                                                pricing?.subtotal || total;
                                            const economia =
                                                (basePrice - finalTotal) / 100;
                                            return Math.max(
                                                0,
                                                economia,
                                            ).toLocaleString("pt-BR", {
                                                minimumFractionDigits: 2,
                                                maximumFractionDigits: 2,
                                            });
                                        })()}
                                    </span>
                                </div>
                            )
                        )}

                        {/* Timer Card */}
                        {luckyDiscount > 0 &&
                            luckyExpiry > 0 &&
                            timeLeft > 0 && (
                                <div className="bg-red-50/50 border border-red-100 rounded-[20px] px-4 py-2 flex items-center justify-between animate-in slide-in-from-right duration-500">
                                    <div className="flex items-center gap-3">
                                        <div className="flex-shrink-0">
                                            <svg
                                                width="22"
                                                height="22"
                                                viewBox="0 0 16 16"
                                                fill="none"
                                                xmlns="http://www.w3.org/2000/svg"
                                                className={
                                                    timeLeft < 30000
                                                        ? "animate-pulse"
                                                        : ""
                                                }
                                            >
                                                <path
                                                    fill-rule="evenodd"
                                                    clip-rule="evenodd"
                                                    d="M8.76678 0.0604429C9.72117 0.206515 10.4041 0.427948 11.2519 0.866163C13.2553 1.90166 14.7654 3.88298 15.2158 6.0669C15.4076 6.99704 15.4407 7.71819 15.3319 8.59731C15.1707 9.89887 14.7061 11.1006 13.9511 12.1686C13.5743 12.7017 12.7253 13.5587 12.2164 13.9197C9.83036 15.6122 6.81596 15.8615 4.25829 14.5779C3.39904 14.1466 2.80477 13.7051 2.10477 12.9778C1.11902 11.9537 0.412364 10.595 0.1225 9.16655C-0.00811679 8.52309 -0.0396199 7.37384 0.0539318 6.66723C0.49502 3.33553 3.06017 0.675732 6.39607 0.0912163C7.01068 -0.0164685 8.16639 -0.0314675 8.76678 0.0604429Z"
                                                    fill="#FF6061"
                                                />
                                                <path
                                                    fill-rule="evenodd"
                                                    clip-rule="evenodd"
                                                    d="M8.12126 3.96674C8.34429 4.02879 8.61897 4.26864 8.71881 4.48848C8.79463 4.65543 8.8032 4.80935 8.80411 6.01932L8.80512 7.36456L10.062 8.61798C10.7532 9.30735 11.3627 9.95346 11.4162 10.0538C11.5371 10.2801 11.5493 10.7171 11.4403 10.9209C11.3462 11.0969 11.1476 11.2955 10.9716 11.3896C10.7811 11.4915 10.3316 11.4865 10.1272 11.3803C10.0395 11.3346 9.26503 10.5969 8.4062 9.74078L6.84473 8.18428V6.51721C6.84473 5.15816 6.85749 4.80866 6.91375 4.62539C7.0751 4.0996 7.58981 3.81889 8.12126 3.96674Z"
                                                    fill="white"
                                                />
                                            </svg>
                                        </div>
                                        <span className="text-[11px] font-black text-red-600 tracking-tight">
                                            O bônus expira em:
                                        </span>
                                    </div>
                                    <span
                                        className={`text-lg font-mono font-black tracking-tighter ${timeLeft < 30000 ? "text-red-600 animate-pulse" : "text-red-800"}`}
                                    >
                                        {formatTime(timeLeft)}
                                    </span>
                                </div>
                            )}
                    </div>

                    {/* Footer Info */}
                    <div className="space-y-4 pt-1">
                        {pricing?.rule_id !== "LUCKY" && (
                            <div className="bg-slate-50/50 border border-slate-100 rounded-2xl px-4 py-2.5 flex items-center gap-4 mb-[3px]">
                                <div className="w-8 flex justify-center flex-shrink-0">
                                    <svg
                                        width="24"
                                        height="29"
                                        viewBox="0 0 24 29"
                                        fill="none"
                                        xmlns="http://www.w3.org/2000/svg"
                                    >
                                        <path
                                            fill-rule="evenodd"
                                            clip-rule="evenodd"
                                            d="M12.9751 0.655108C13.9812 1.45765 15.5261 2.26062 17.1207 2.8097C18.4779 3.27722 21.7274 3.84236 23.0658 3.84365L23.9756 3.8445V8.77705C23.9756 12.4338 23.888 14.1365 23.6374 15.3596C22.4968 20.9237 18.8311 25.6918 13.9011 28.0241C12.2821 28.79 11.9204 28.8157 10.619 28.2579C6.46677 26.4781 2.81713 22.5153 1.21548 18.0479C0.244251 15.3387 0 13.4103 0 8.45402V3.90594L1.87652 3.76423C5.54072 3.48765 9.32094 2.2178 11.1315 0.655322C11.5436 0.299755 11.9398 0.00477028 12.0118 6.0793e-05C12.0839 -0.00486277 12.5174 0.289908 12.9751 0.655108Z"
                                            fill="url(#paint0_linear_851_59)"
                                        />
                                        <path
                                            fill-rule="evenodd"
                                            clip-rule="evenodd"
                                            d="M14.1249 12.1782C12.4207 13.8854 10.9713 15.2822 10.9036 15.2822C10.836 15.2822 10.0902 14.6079 9.24612 13.7837C7.70719 12.2807 7.02624 11.9772 6.46132 12.5421C5.84373 13.1597 6.18924 13.8259 8.17814 15.854C9.26346 16.9609 10.3813 17.924 10.6622 17.9946C11.1023 18.1051 11.673 17.6247 14.8033 14.5083C16.8001 12.5203 18.5309 10.7187 18.6493 10.5048C18.9425 9.97544 18.3464 9.07422 17.7029 9.07422C17.3708 9.07422 16.271 10.0283 14.1249 12.1782Z"
                                            fill="white"
                                        />
                                        <defs>
                                            <linearGradient
                                                id="paint0_linear_851_59"
                                                x1="11.9878"
                                                y1="14.852"
                                                x2="-5.82037"
                                                y2="14.9369"
                                                gradientUnits="userSpaceOnUse"
                                            >
                                                <stop stop-color="#25CA75" />
                                                <stop
                                                    offset="1"
                                                    stop-color="#12A559"
                                                />
                                            </linearGradient>
                                        </defs>
                                    </svg>
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-[13px] font-black text-slate-800 tracking-tight leading-tight">
                                        Uso imediato garantido.
                                    </span>
                                    <span className="text-[11px] font-medium text-slate-500 leading-tight">
                                        A plataforma cuida da regularização com
                                        os compositores.
                                    </span>
                                </div>
                            </div>
                        )}

                        {showLicensingTerms && (
                            <div className="flex items-start gap-4 pl-[17px]">
                                <div className="w-8 flex justify-center flex-shrink-0">
                                    <label className="relative flex items-center cursor-pointer group pt-2">
                                        <input
                                            type="checkbox"
                                            checked={termsAccepted}
                                            onChange={() => {
                                                if (!termsAccepted) {
                                                    handleOpenTermsModal(
                                                        "summary",
                                                    );
                                                } else {
                                                    setTermsAccepted(false);
                                                }
                                            }}
                                            className="peer h-[30px] w-[30px] cursor-pointer appearance-none rounded-md border-[3px] border-[#A6AEB9] transition-all checked:border-[#58D571] checked:bg-[#f0fff4]"
                                        />
                                        <div className="absolute -top-[8px] left-[10px] opacity-0 peer-checked:opacity-100 transition-all scale-100 peer-checked:scale-125 pointer-events-none mt-[8px]">
                                            <svg
                                                width="27"
                                                height="27"
                                                viewBox="0 0 27 27"
                                                fill="none"
                                                xmlns="http://www.w3.org/2000/svg"
                                            >
                                                <path
                                                    d="M7.35032 26.5644L0 15.5628L7.35032 18.7327L26.3707 0L7.35032 26.5644Z"
                                                    fill="#32B568"
                                                />
                                            </svg>
                                        </div>
                                    </label>
                                </div>
                                <p className="text-[13px] font-medium text-slate-500 leading-relaxed pt-2 flex-1">
                                    {typeof termsLabel === "function" ? (
                                        termsLabel(handleOpenTermsModal)
                                    ) : termsLabel ? (
                                        termsLabel
                                    ) : (
                                        <>
                                            Declaro que estou adquirindo
                                            licenças NÃO EXCLUSIVAS e concordo
                                            com os{" "}
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleOpenTermsModal(
                                                        "contract",
                                                    )
                                                }
                                                className="text-[#32B568] font-bold hover:underline"
                                            >
                                                termos do licenciamento
                                            </button>
                                        </>
                                    )}
                                </p>
                            </div>
                        )}

                        <button
                            disabled={
                                (showLicensingTerms && !termsAccepted) ||
                                isPricingLoading ||
                                finalTotal <= 0
                            }
                            onClick={() => {
                                if (finalTotal <= 0) return;
                                setPaymentView("options");
                            }}
                            className={`w-full min-h-[64px] text-white font-black uppercase tracking-[0.04em] text-[15px] sm:text-base flex items-center justify-center gap-3 transition-all relative overflow-hidden px-[28px] py-[20px] ${
                                (showLicensingTerms && !termsAccepted) ||
                                isPricingLoading ||
                                finalTotal <= 0
                                    ? "opacity-50 grayscale cursor-not-allowed"
                                    : "hover:scale-[1.01] active:scale-95"
                            }`}
                            style={{
                                background:
                                    "radial-gradient(33.18% 60.27% at 50% 86.3%, #61D68A 0%, #55BAAE 100%)",
                                border: "2px solid #FFFFFF",
                                boxShadow:
                                    (!showLicensingTerms || termsAccepted) &&
                                    !isPricingLoading
                                        ? "0px 14px 23.1px 1px rgba(85, 186, 174, 0.64)"
                                        : "none",
                                borderRadius: "44px",
                                padding: "20px 28px",
                            }}
                        >
                            <i className="fas fa-check-circle mr-1 text-xl sm:text-2xl opacity-95"></i>
                            {ctaLabel}
                        </button>
                    </div>
                </div>
            )}

            {/* ── TELA: Opções de pagamento ─────────────────────────────── */}
            {paymentView === "options" && (
                <div className="space-y-6 relative py-4">
                    {pixLoading && (
                        <div className="absolute inset-0 bg-white/85 backdrop-blur-xs z-20 rounded-[32px] flex flex-col items-center justify-center gap-3 animate-in fade-in duration-200">
                            <i className="fas fa-circle-notch animate-spin text-[#55BAAE] text-3xl" />
                            <span className="text-[12px] font-black uppercase tracking-wider text-slate-700">
                                Gerando QR Code PIX...
                            </span>
                            <span className="text-[10px] text-slate-400 font-medium">
                                Conectando ao PagBank com segurança...
                            </span>
                        </div>
                    )}
                    <div className="text-center space-y-1 mb-8">
                        <h4 className="text-[12px] font-black uppercase tracking-widest text-slate-800">
                            Escolha como pagar
                        </h4>
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                            {releaseLabel}
                        </p>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        {/* PIX */}
                        <button
                            onClick={() => onPaymentRequest?.("pix")}
                            disabled={pixLoading}
                            className={`flex flex-col items-center gap-4 p-8 rounded-[40px] bg-white border-2 transition-all group ${pixLoading ? "opacity-60 cursor-not-allowed border-slate-100" : "border-slate-100 hover:border-[#55BAAE] hover:shadow-2xl hover:shadow-[#55BAAE]/10 hover:-translate-y-1"}`}
                        >
                            <div
                                className={`w-16 h-16 rounded-3xl bg-[#55BAAE]/5 flex items-center justify-center transition-transform ${pixLoading ? "" : "group-hover:scale-110"}`}
                            >
                                {pixLoading ? (
                                    <i className="fas fa-circle-notch animate-spin text-[#55BAAE] text-2xl" />
                                ) : (
                                    <svg
                                        width="40"
                                        height="40"
                                        viewBox="0 0 291 290"
                                        fill="none"
                                        xmlns="http://www.w3.org/2000/svg"
                                        className="w-10 h-10 object-contain"
                                    >
                                        <path
                                            fillRule="evenodd"
                                            clipRule="evenodd"
                                            d="M159.128 1.92105C162.67 3.01505 167.555 5.33605 169.983 7.07805C176.048 11.4291 231.943 67.0501 231.299 68.0931C231.013 68.5541 228.651 68.9321 226.049 68.9321C219.875 68.9321 210.425 71.4311 205.398 74.3931C203.198 75.6891 189.955 88.041 175.97 101.841C151.221 126.262 150.435 126.932 146.517 126.932C142.601 126.932 141.825 126.273 117.979 102.682C104.497 89.3451 93.2054 78.1031 92.8844 77.7001C92.5644 77.2971 88.9494 75.3251 84.8504 73.3171C78.3664 70.1401 76.1975 69.601 68.1485 69.163C62.0905 68.833 58.8984 68.259 58.8984 67.5C58.8984 66.862 72.0615 53.2581 88.1485 37.2681C118.015 7.58105 121.407 4.82706 132.398 1.33606C138.694 -0.662938 151.68 -0.378946 159.128 1.92105ZM78.9664 82.7691C83.8344 84.6671 87.7265 88.0931 109.926 110.019C123.892 123.812 136.686 135.812 138.358 136.685C141.69 138.425 148.7 138.841 153.398 137.577C155.426 137.032 164.683 128.544 181.97 111.377C212.878 80.6861 211.966 81.2481 231.653 80.7601L244.907 80.4321L263.898 99.9321C284.851 121.448 288.022 126.112 289.888 138.159C291.389 147.856 290.099 155.316 285.086 165.932C283.099 170.14 278.031 175.955 263.519 190.682L244.55 209.932H232.761C213.35 209.932 214.215 210.459 183.398 179.872C169.098 165.678 156.131 153.586 154.583 152.999C150.553 151.471 142.43 151.683 138.263 153.424C136.047 154.35 125.301 164.247 109.942 179.507C96.3305 193.033 83.2145 205.293 80.7955 206.753C76.6805 209.237 75.4185 209.44 61.0935 209.919L45.7884 210.432L25.9705 190.432C1.92846 166.169 0.776455 164.268 0.112455 147.765C-0.659545 128.585 1.95346 123.771 26.8045 98.5931L45.3984 79.754L59.3984 80.176C70.6854 80.517 74.4774 81.0201 78.9664 82.7691ZM175.819 188.28C198.063 210.324 202.286 214.061 208.213 216.949C213.679 219.613 216.602 220.361 222.984 220.731C227.36 220.984 231.138 221.511 231.38 221.902C231.621 222.293 218.224 236.12 201.608 252.629C174.534 279.53 170.671 282.998 164.398 286.036C157.934 289.167 156.538 289.452 146.156 289.765C134.051 290.13 129.619 289.117 121.398 284.111C119.198 282.771 103.991 268.345 87.6044 252.053L57.8104 222.432L66.0535 221.732C75.3995 220.939 82.3555 218.921 88.8355 215.123C91.2855 213.687 103.439 202.351 115.844 189.931C128.249 177.512 139.696 166.356 141.283 165.141C147.532 160.356 147.867 160.581 175.819 188.28Z"
                                            fill="#55BAAE"
                                        />
                                    </svg>
                                )}
                            </div>
                            <span
                                className={`text-[10px] font-black uppercase tracking-widest transition-colors ${pixLoading ? "text-slate-300" : "text-slate-400 group-hover:text-[#55BAAE]"}`}
                            >
                                {pixLoading ? "Gerando..." : "PIX Instantâneo"}
                            </span>
                        </button>

                        {/* Cartão */}
                        <button
                            onClick={() => setPaymentView("card")}
                            className="flex flex-col items-center gap-4 p-8 rounded-[40px] bg-white border-2 border-slate-100 hover:border-[#55BAAE] hover:shadow-2xl hover:shadow-[#55BAAE]/10 hover:-translate-y-1 transition-all group"
                        >
                            <div className="w-16 h-16 rounded-3xl bg-[#55BAAE]/5 flex items-center justify-center group-hover:scale-110 transition-transform">
                                <i className="fas fa-credit-card text-3xl text-slate-400 group-hover:text-[#55BAAE]" />
                            </div>
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 group-hover:text-[#55BAAE]">
                                Cartão de Crédito
                            </span>
                        </button>
                    </div>
                    <button
                        onClick={() => setPaymentView("summary")}
                        className="w-full text-[10px] font-black uppercase text-slate-400 tracking-[0.3em] py-4 hover:text-slate-600 transition-colors"
                    >
                        Cancelar e Voltar
                    </button>
                </div>
            )}

            {/* ── TELA: PIX ────────────────────────────────────────────── */}
            {paymentView === "pix" && (() => {
                const qrCode = paymentData?.qr_code || paymentData?.data?.qr_code || paymentData?.copy_paste || '';
                const qrCodeImage = paymentData?.qr_code_image || paymentData?.data?.qr_code_image || '';
                const isLoading = pixLoading || (!qrCode && !qrCodeImage);

                if (isLoading) {
                    return (
                        <div className="flex flex-col items-center justify-center py-12 px-6 gap-4 text-center animate-in fade-in duration-300">
                            <div className="w-16 h-16 rounded-3xl bg-[#55BAAE]/10 flex items-center justify-center text-[#55BAAE]">
                                <i className="fas fa-circle-notch animate-spin text-3xl" />
                            </div>
                            <div className="space-y-1">
                                <h4 className="text-[13px] font-black uppercase text-slate-800 tracking-wider">
                                    Gerando QR Code PIX...
                                </h4>
                                <p className="text-[11px] font-medium text-slate-400 max-w-xs">
                                    Conectando ao PagBank de forma segura. Aguarde um instante.
                                </p>
                            </div>
                            <button
                                onClick={() => setPaymentView("options")}
                                className="text-[10px] font-black uppercase text-slate-400 tracking-widest mt-4 hover:text-slate-600 transition-colors"
                            >
                                Voltar às opções
                            </button>
                        </div>
                    );
                }

                return (
                    <div className="flex flex-col items-center gap-6 animate-in zoom-in duration-500">
                        <div
                            className="bg-white rounded-[32px] p-6 shadow-xl border border-slate-100 flex flex-col items-center justify-center relative group overflow-hidden animate-pulse-soft max-w-xs w-full"
                            style={{
                                WebkitMaskImage: "-webkit-radial-gradient(white, black)",
                                WebkitTransform: "translateZ(0)",
                                transform: "translateZ(0)",
                            }}
                        >
                            {/* Scanner Laser Overlay */}
                            <div className="absolute inset-x-6 top-6 bottom-12 pointer-events-none z-10">
                                <div className="animate-scan"></div>
                            </div>

                            <PixQrCode value={qrCode} imageUrl={qrCodeImage} size={192} />

                            <p className="mt-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] text-center leading-relaxed">
                                Escaneie com o app do seu banco
                            </p>
                        </div>

                        <div className="text-center space-y-2 w-full max-w-xs">
                            <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                                Ou copie o código PIX abaixo:
                            </p>
                            <div className="flex items-center gap-2 bg-slate-100 p-3 rounded-2xl w-full">
                                <input
                                    readOnly
                                    value={qrCode}
                                    className="bg-transparent border-none text-[8px] font-mono flex-1 outline-none truncate text-slate-800"
                                />
                                <button
                                    type="button"
                                    onClick={() => copyPixCode(qrCode)}
                                    className="text-green-600 p-1 hover:text-green-700 transition-colors"
                                    title="Copiar código PIX"
                                >
                                    <i className="fas fa-copy" />
                                </button>
                            </div>
                        </div>
                        <button
                            onClick={() => setPaymentView("options")}
                            className="text-[9px] font-black uppercase text-slate-400 tracking-widest py-2 hover:text-slate-600 transition-colors"
                        >
                            Mudar forma de pagamento
                        </button>

                        {!isProduction && (
                            <button
                                onClick={handleSimulatePix}
                                className="py-3 px-6 rounded-2xl bg-amber-50 border-2 border-amber-100 text-amber-700 text-[10px] font-black uppercase tracking-widest hover:bg-amber-100 transition-all shadow-sm flex items-center gap-2"
                            >
                                <i className="fas fa-vial" />
                                Simular Pagamento Pix
                            </button>
                        )}
                    </div>
                );
            })()}

            {/* ── TELA: Cartão de Crédito ───────────────────────────────── */}
            {paymentView === "card" && (
                <div className="space-y-4 animate-in slide-in-from-right duration-500 relative">
                    <CardMockup data={cardData} />

                    <div className="space-y-3">
                        {!isProduction && (
                            <div className="flex justify-end">
                                <button
                                    onClick={preencherCartaoTeste}
                                    className="text-[9px] font-black text-indigo-500 uppercase tracking-[0.2em] hover:text-indigo-700 transition-colors flex items-center gap-1.5"
                                >
                                    <i className="fas fa-vial" /> Preencher Cartão
                                    de Teste
                                </button>
                            </div>
                        )}

                        {/* Número do cartão */}
                        <div>
                            <div className="relative">
                                <input
                                    placeholder="NÚMERO DO CARTÃO"
                                    value={cardData.number}
                                    onChange={(e) =>
                                        updateCardData(
                                            "number",
                                            e.target.value
                                                .replace(/\D/g, "")
                                                .substring(0, 16),
                                        )
                                    }
                                    className={`w-full p-[15px] rounded-2xl bg-white border-2 text-[13px] font-black tracking-widest focus:ring-2 ring-[#55BAAE] outline-none shadow-sm transition-all text-slate-800 ${errors.number ? "border-red-500 ring-red-500/20" : "border-slate-100"}`}
                                />
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 transition-all w-8 h-8 flex items-center justify-center pointer-events-none">
                                    {getCardBrand(cardData.number) ? (
                                        <img
                                            src={`/images/icons-pay/${getCardBrand(cardData.number) === "diners" ? "diners-club" : getCardBrand(cardData.number)}.svg`}
                                            className="max-w-full max-h-full object-contain"
                                            alt="Bandeira"
                                        />
                                    ) : (
                                        <i className="fas fa-credit-card text-xl opacity-30 text-slate-800" />
                                    )}
                                </div>
                            </div>
                            {errors.number && (
                                <p className="text-[9px] text-red-500 font-bold mt-1.5 ml-2 uppercase tracking-widest animate-in slide-in-from-top-1 flex items-center gap-1">
                                    <i className="fas fa-exclamation-circle text-[8px]"></i>{" "}
                                    {errors.number}
                                </p>
                            )}
                        </div>

                        {/* Nome do Titular */}
                        <div>
                            <div className="relative">
                                <input
                                    placeholder="NOME NO CARTÃO"
                                    value={cardData.name}
                                    onChange={(e) =>
                                        updateCardData("name", e.target.value)
                                    }
                                    className={`w-full p-[15px] rounded-2xl bg-white border-2 text-[13px] font-black tracking-widest focus:ring-2 ring-[#55BAAE] outline-none shadow-sm transition-all text-slate-800 ${errors.name ? "border-red-500 ring-red-500/20" : "border-slate-100"}`}
                                />
                            </div>
                            {errors.name && (
                                <p className="text-[9px] text-red-500 font-bold mt-1.5 ml-2 uppercase tracking-widest animate-in slide-in-from-top-1 flex items-center gap-1">
                                    <i className="fas fa-exclamation-circle text-[8px]"></i>{" "}
                                    {errors.name}
                                </p>
                            )}
                        </div>

                        {/* CPF + Validade + CVV — mesma linha: 6 / 3 / 3 colunas */}
                        <div className="grid grid-cols-12 gap-3">
                            {/* CPF — 6 colunas */}
                            <div className="col-span-6">
                                <div className="relative">
                                    <input
                                        placeholder="CPF DO TITULAR"
                                        value={cardData.cpf}
                                        onChange={(e) => {
                                            const val = e.target.value.replace(
                                                /\D/g,
                                                "",
                                            );
                                            let masked = val;
                                            if (val.length > 9)
                                                masked = val.replace(
                                                    /(\d{3})(\d{3})(\d{3})(\d{2})/,
                                                    "$1.$2.$3-$4",
                                                );
                                            else if (val.length > 6)
                                                masked = val.replace(
                                                    /(\d{3})(\d{3})(\d{3})/,
                                                    "$1.$2.$3",
                                                );
                                            else if (val.length > 3)
                                                masked = val.replace(
                                                    /(\d{3})(\d{3})/,
                                                    "$1.$2",
                                                );
                                            updateCardData(
                                                "cpf",
                                                masked.substring(0, 14),
                                            );
                                        }}
                                        className={`w-full p-[15px] rounded-2xl bg-white border-2 text-[13px] font-black tracking-widest focus:ring-2 ring-[#55BAAE] outline-none shadow-sm transition-all text-slate-800 ${errors.cpf ? "border-red-500 ring-red-500/20" : "border-slate-100"}`}
                                    />
                                </div>
                                {errors.cpf && (
                                    <p className="text-[9px] text-red-500 font-bold mt-1.5 ml-2 uppercase tracking-widest animate-in slide-in-from-top-1 flex items-center gap-1">
                                        <i className="fas fa-exclamation-circle text-[8px]"></i>{" "}
                                        {errors.cpf}
                                    </p>
                                )}
                            </div>

                            {/* Validade — 3 colunas */}
                            <div className="col-span-3">
                                <div className="relative">
                                    <input
                                        placeholder="MM/AA"
                                        value={cardData.expiry}
                                        onChange={(e) =>
                                            updateCardData(
                                                "expiry",
                                                e.target.value
                                                    .replace(/\D/g, "")
                                                    .replace(
                                                        /(\d{2})(\d{2})/,
                                                        "$1/$2",
                                                    )
                                                    .substring(0, 5),
                                            )
                                        }
                                        className={`w-full p-[15px] rounded-2xl bg-white border-2 text-[13px] font-black tracking-widest focus:ring-2 ring-[#55BAAE] outline-none shadow-sm transition-all text-slate-800 ${errors.expiry ? "border-red-500 ring-red-500/20" : "border-slate-100"}`}
                                    />
                                </div>
                                {errors.expiry && (
                                    <p className="text-[9px] text-red-500 font-bold mt-1.5 ml-2 uppercase tracking-widest animate-in slide-in-from-top-1 flex items-center gap-1">
                                        <i className="fas fa-exclamation-circle text-[8px]"></i>{" "}
                                        {errors.expiry}
                                    </p>
                                )}
                            </div>

                            {/* CVV — 3 colunas */}
                            <div className="col-span-3">
                                <div className="relative">
                                    <input
                                        placeholder="CVV"
                                        value={cardData.cvv}
                                        onChange={(e) =>
                                            updateCardData(
                                                "cvv",
                                                e.target.value
                                                    .replace(/\D/g, "")
                                                    .substring(0, 4),
                                            )
                                        }
                                        className={`w-full p-[15px] rounded-2xl bg-white border-2 text-[13px] font-black tracking-widest focus:ring-2 ring-[#55BAAE] outline-none shadow-sm transition-all text-slate-800 ${errors.cvv ? "border-red-500 ring-red-500/20" : "border-slate-100"}`}
                                    />
                                </div>
                                {errors.cvv && (
                                    <p className="text-[9px] text-red-500 font-bold mt-1.5 ml-2 uppercase tracking-widest animate-in slide-in-from-top-1 flex items-center gap-1">
                                        <i className="fas fa-exclamation-circle text-[8px]"></i>{" "}
                                        {errors.cvv}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Parcelas */}
                        <div className="relative">
                            {installmentsLoading ? (
                                <div className="w-full p-4 rounded-2xl bg-white border-2 border-slate-100 flex items-center gap-3 h-[54px]">
                                    <i className="fas fa-circle-notch animate-spin text-[#55BAAE] text-sm" />
                                    <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">
                                        Calculando parcelas...
                                    </span>
                                </div>
                            ) : (
                                <select
                                    value={cardData.installments}
                                    onChange={(e) =>
                                        updateCardData(
                                            "installments",
                                            parseInt(e.target.value),
                                        )
                                    }
                                    className="w-full p-[15px] rounded-2xl bg-white border-2 border-slate-100 text-[13px] font-black tracking-widest focus:ring-2 ring-[#55BAAE] outline-none appearance-none shadow-sm transition-all text-slate-800"
                                >
                                    {installmentOptions.map((opt) => (
                                        <option
                                            key={opt.installments}
                                            value={opt.installments}
                                        >
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            )}
                            {!installmentsLoading && (
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none opacity-40">
                                    <i className="fas fa-chevron-down text-[10px]" />
                                </div>
                            )}
                        </div>
                    </div>

                    {/* CTA Cartão */}
                    <button
                        onClick={handleCardPayment}
                        disabled={paymentProcessing || finalTotal <= 0}
                        className={`w-full min-h-[64px] text-white font-black text-base sm:text-lg uppercase tracking-[0.04em] transition-all mt-4 flex items-center justify-center gap-2 relative overflow-hidden px-[28px] py-[20px] ${paymentProcessing || finalTotal <= 0 ? "opacity-60 cursor-not-allowed" : "hover:scale-[1.01] active:scale-95"}`}
                        style={{
                            background:
                                "radial-gradient(33.18% 60.27% at 50% 86.3%, #61D68A 0%, #55BAAE 100%)",
                            border: "2px solid #FFFFFF",
                            boxShadow: paymentProcessing
                                ? "none"
                                : "0px 14px 23.1px 1px rgba(85, 186, 174, 0.64)",
                            borderRadius: "44px",
                            padding: "20px 28px",
                        }}
                    >
                        {paymentProcessing ? (
                            <div className="flex items-center justify-center gap-3">
                                <i
                                    className="fas fa-circle-notch fa-spin text-white text-xl"
                                    style={{ transformOrigin: "center center" }}
                                />
                                <span>PROCESSANDO...</span>
                            </div>
                        ) : (
                            <>
                                <i className="fas fa-check-circle mr-2 text-xl sm:text-2xl opacity-95" />
                                {resolvedCardCtaLabel}
                            </>
                        )}
                    </button>
                    <button
                        onClick={() => setPaymentView("options")}
                        className="w-full text-[10px] font-black uppercase text-slate-400 tracking-[0.3em] hover:text-slate-600 transition-colors"
                    >
                        Voltar
                    </button>
                </div>
            )}

            {/* ── Rodapé PagBank (sempre visível) ──────────────────────── */}
            <div className="flex flex-col items-center gap-2 relative z-[70] border-t border-slate-50 mt-1 pb-8 sm:pb-4 pt-4">
                <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    <div className="flex items-center gap-1.5 text-[#2CC64B]">
                        <i className="fa fa-lock text-[8px]" /> PLATAFORMA
                        HOMOLOGADA
                    </div>
                    <div className="w-px h-3 bg-slate-200" />
                    <div className="flex items-center gap-2">
                        <img
                            className="h-5"
                            src="/images/pagbank-logo-animado.gif"
                            alt="PagBank"
                        />
                    </div>
                </div>
                <div className="text-[9px] font-bold text-[#C9D0DB] text-center uppercase tracking-[0.2em] px-4 sm:px-[100px] leading-relaxed">
                    Este checkout utiliza tecnologia PagBank de processamento de
                    transações
                </div>
                <div className="mt-1 w-full flex items-center justify-center">
                    <PaymentMethodsAnimation />
                </div>
            </div>

            {/* ── MODAL: Ciência Contratual ─────────────────────────────── */}
            {showTermsModal &&
                createPortal(
                    <div className="fixed inset-0 z-[3000] flex items-end sm:items-center justify-center p-0 sm:p-4">
                        <div 
                            className="absolute inset-0 bg-slate-950/60 backdrop-blur-md animate-in fade-in duration-300" 
                            onClick={handleCloseTermsModal}
                        ></div>
                        <div className="relative w-full max-w-2xl sm:max-h-[90vh] bg-white rounded-t-[40px] sm:rounded-[40px] overflow-hidden flex flex-col shadow-2xl animate-in zoom-in-95 duration-300 h-[85vh] sm:h-auto">
                            {/* Header */}
                            <div className="px-8 pt-8 pb-6 border-b border-slate-100 flex items-center justify-between shrink-0">
                                <div className="flex flex-col">
                                    <h2 className="text-xl sm:text-2xl font-black text-slate-800 uppercase tracking-tighter">
                                        Ciência Contratual
                                    </h2>
                                    <p className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">
                                        Leia atentamente antes de prosseguir
                                    </p>
                                </div>
                                <button
                                    onClick={handleCloseTermsModal}
                                    className="btn-close-modal btn-rotate-x"
                                    title="Fechar"
                                >
                                    <i className="fas fa-times"></i>
                                </button>
                            </div>

                            {/* Tabs */}
                            <div className="flex px-8 border-b border-slate-50 bg-slate-50/50 shrink-0">
                                <button
                                    onClick={() => setTermsTab("summary")}
                                    className={`px-6 py-4 text-[10px] sm:text-[11px] font-black uppercase tracking-widest transition-all relative ${termsTab === "summary" ? "text-emerald-600" : "text-slate-400 hover:text-slate-600"}`}
                                >
                                    Resumo das Condições
                                    {termsTab === "summary" && (
                                        <div className="absolute bottom-0 left-0 right-0 h-1 bg-emerald-500 rounded-t-full"></div>
                                    )}
                                </button>
                                <button
                                    onClick={() => setTermsTab("contract")}
                                    className={`px-6 py-4 text-[10px] sm:text-[11px] font-black uppercase tracking-widest transition-all relative ${termsTab === "contract" ? "text-emerald-600" : "text-slate-400 hover:text-slate-600"}`}
                                >
                                    Contrato Completo
                                    {termsTab === "contract" && (
                                        <div className="absolute bottom-0 left-0 right-0 h-1 bg-emerald-500 rounded-t-full"></div>
                                    )}
                                </button>
                            </div>

                            {/* Content */}
                            <div className="flex-1 overflow-y-auto p-8 no-scrollbar bg-white">
                                {termsLoading ? (
                                    <div className="flex flex-col items-center justify-center py-20 gap-4 h-full">
                                        <i className="fas fa-circle-notch animate-spin text-4xl text-emerald-500"></i>
                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                            Carregando termos...
                                        </span>
                                    </div>
                                ) : (
                                    <div className="animate-in fade-in duration-500">
                                        {renderedTermsContent}
                                    </div>
                                )}
                            </div>

                            {/* Footer */}
                            <div className="p-8 bg-slate-50 border-t border-slate-100 flex flex-col gap-6 shrink-0">
                                <div 
                                    onClick={() => setModalTermsAccepted(!modalTermsAccepted)}
                                    className="flex items-center gap-4 cursor-pointer group bg-white p-5 rounded-3xl border-2 border-emerald-100 shadow-sm hover:shadow-md transition-all"
                                >
                                    <div className="relative flex items-center shrink-0">
                                        <input
                                            type="checkbox"
                                            checked={modalTermsAccepted}
                                            readOnly
                                            className="peer h-6 w-6 cursor-pointer appearance-none rounded-lg border-2 border-emerald-200 transition-all checked:border-emerald-500 checked:bg-emerald-500"
                                        />
                                        <i className="fas fa-check absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-xs text-white opacity-0 peer-checked:opacity-100 transition-opacity pointer-events-none"></i>
                                    </div>
                                    <span className="text-[11px] sm:text-[13px] font-black text-slate-700 uppercase tracking-tight group-hover:text-emerald-700 transition-colors pointer-events-none">
                                        Li e estou de acordo
                                    </span>
                                </div>

                                <button
                                    onClick={handleConfirmTerms}
                                    disabled={!modalTermsAccepted}
                                    className={`w-full h-14 sm:h-16 rounded-[28px] text-white font-black text-[13px] sm:text-[15px] uppercase tracking-widest shadow-xl transition-all flex items-center justify-center gap-3 ${!modalTermsAccepted ? "bg-slate-300 cursor-not-allowed" : "bg-emerald-600 hover:bg-emerald-700 hover:scale-[1.02] active:scale-95 shadow-emerald-500/20"}`}
                                >
                                    <span>Continuar</span>
                                    <i className="fas fa-arrow-right text-xs"></i>
                                </button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    );
}
