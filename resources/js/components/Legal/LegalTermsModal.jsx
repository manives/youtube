import React, { useState, useEffect, useRef } from 'react';
import { 
    ShieldCheck, 
    CheckCircle2, 
    ArrowRight, 
    X, 
    Download, 
    FileText, 
    Lock,
    ExternalLink,
    LogOut
} from 'lucide-react';
import Swal from 'sweetalert2';

/**
 * Reusable Legal Terms & Document Modal
 * 
 * Supports:
 * - Full responsive UX: edge-to-edge fullscreen on mobile, elevated large modal on desktop
 * - Mandatory Consent Blocking mode (scroll-to-bottom requirement, multi-step progression, agreement submission)
 * - Free Document Viewing mode (close button, PDF download, print)
 * - Rich typography rendering with `.legal-content` and automatic scroll detection
 */
export default function LegalTermsModal({
    isOpen = true,
    onClose = null,
    isBlocking = false,
    documents = [],
    activeDocument = null,
    currentDocIndex = 0,
    onDocumentChange = null,
    onAccept = null,
    onDecline = null,
    isSubmitting = false,
    requireScroll = true,
    sidebarTitle = 'Atualização Importante',
    sidebarDescription = 'Para garantir a transparência e segurança de todos, atualizamos nossos documentos legais.',
    mobileHeaderTitle = 'Atualização de Termos',
    actionButtonText = 'Concordar e Continuar',
    declineButtonText = 'Declinar e Sair',
    badgeText = 'Revisão Necessária',
    allowDownloadPdf = false,
    pdfUrl = null,
}) {
    const scrollContainerRef = useRef(null);
    const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);

    // Normalize documents list
    const docList = Array.isArray(documents) && documents.length > 0 
        ? documents 
        : (activeDocument ? [activeDocument] : []);

    const currentIndex = Math.min(Math.max(0, currentDocIndex), Math.max(0, docList.length - 1));
    const currentDoc = docList[currentIndex] || activeDocument || {};

    const rawContent = currentDoc.content || currentDoc.content_html || currentDoc.html || '';
    const docTitle = currentDoc.title || 'Documento Legal';
    const docVersion = currentDoc.version ? `v${currentDoc.version}` : (currentDoc.version_number ? `v${currentDoc.version_number}` : 'v1.0');
    const totalDocs = docList.length;

    // Reset scroll and check if content already fits on change
    useEffect(() => {
        if (!isOpen) return;

        if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollTop = 0;
            const { scrollHeight, clientHeight } = scrollContainerRef.current;
            if (!requireScroll || scrollHeight <= clientHeight + 60) {
                setHasScrolledToBottom(true);
            } else {
                setHasScrolledToBottom(false);
            }
        }
    }, [currentIndex, currentDoc.id, currentDoc.version, rawContent, isOpen, requireScroll]);

    if (!isOpen || !currentDoc || Object.keys(currentDoc).length === 0) {
        return null;
    }

    const handleScroll = (e) => {
        if (hasScrolledToBottom) return;
        const { scrollTop, scrollHeight, clientHeight } = e.target;
        if (scrollHeight - scrollTop <= clientHeight + 60) {
            setHasScrolledToBottom(true);
        }
    };

    const handleAcceptClick = () => {
        if (requireScroll && isBlocking && !hasScrolledToBottom) {
            Swal.fire({
                title: 'Leia até o final',
                text: 'Por favor, role o documento até o fim para confirmar que você leu todo o conteúdo antes de aceitar.',
                icon: 'info',
                confirmButtonColor: '#4f46e5',
                confirmButtonText: 'Entendido'
            });
            return;
        }

        if (onAccept) {
            onAccept(currentDoc, currentIndex, totalDocs);
        }
    };

    const downloadCurrentPdf = () => {
        const targetUrl = pdfUrl || (currentDoc.slug ? `/documento/${currentDoc.slug}/pdf` : null);
        if (targetUrl) {
            window.open(targetUrl, '_blank');
        }
    };

    return (
        <div className="fixed inset-0 z-[9999] bg-slate-900/95 backdrop-blur-md flex flex-col sm:items-center sm:justify-center p-0 sm:p-4 md:p-8 animate-in fade-in duration-300">
            {/* Modal Card Container: Edge-to-edge on mobile, large centered modal on desktop */}
            <div className="bg-white w-full h-[100dvh] sm:h-[90vh] md:max-h-[90vh] md:h-auto sm:max-w-4xl rounded-none sm:rounded-3xl md:rounded-[40px] shadow-2xl border-0 sm:border border-white/20 flex flex-col md:flex-row overflow-hidden">
                
                {/* ── Lado Esquerdo (Desktop): Painel Lateral Institucional ── */}
                <div className="hidden md:flex md:w-[300px] lg:w-[320px] bg-indigo-600 p-8 flex-col justify-between text-white relative overflow-hidden shrink-0">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
                    
                    <div className="relative z-10">
                        <div className="w-16 h-16 bg-white/10 rounded-3xl flex items-center justify-center mb-8 border border-white/20 shadow-xl backdrop-blur-sm">
                            <ShieldCheck className="w-8 h-8 text-indigo-100" />
                        </div>
                        <h2 className="text-3xl font-black leading-tight mb-4">{sidebarTitle}</h2>
                        <p className="text-indigo-100/85 text-sm font-medium leading-relaxed">
                            {sidebarDescription}
                        </p>
                    </div>

                    <div className="relative z-10 space-y-6">
                        {totalDocs > 1 && (
                            <>
                                <div className="flex items-center gap-2">
                                    {docList.map((_, idx) => (
                                        <div 
                                            key={idx} 
                                            className={`h-1.5 rounded-full transition-all duration-500 ${
                                                idx === currentIndex ? 'w-8 bg-white' : 'w-2 bg-white/20'
                                            }`} 
                                        />
                                    ))}
                                </div>
                                <div className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-200/80">
                                    Documento {currentIndex + 1} de {totalDocs}
                                </div>
                            </>
                        )}
                        {totalDocs <= 1 && (
                            <div className="flex items-center gap-2 text-indigo-200/70 text-[11px] font-bold">
                                <Lock className="w-3.5 h-3.5" />
                                <span>Ambiente Seguro e Criptografado</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* ── Topo Compacto (Mobile): Barra Slim Nativa ── */}
                <div className="flex md:hidden bg-indigo-600 px-4 py-3 items-center justify-between text-white shrink-0 shadow-sm">
                    <div className="flex items-center gap-2.5 min-w-0 pr-2">
                        <div className="w-7 h-7 bg-white/15 rounded-lg flex items-center justify-center border border-white/20 shrink-0">
                            <ShieldCheck className="w-4 h-4 text-indigo-100" />
                        </div>
                        <span className="text-xs font-black tracking-wide truncate">
                            {mobileHeaderTitle}
                        </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        {totalDocs > 1 && (
                            <span className="text-[10px] font-bold bg-white/20 px-2 py-0.5 rounded-full">
                                {currentIndex + 1}/{totalDocs}
                            </span>
                        )}

                        {!isBlocking && onClose && (
                            <button
                                type="button"
                                onClick={onClose}
                                className="w-7 h-7 bg-white/15 hover:bg-white/25 rounded-full flex items-center justify-center text-white transition-colors"
                                aria-label="Fechar modal"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                </div>

                {/* ── Lado Direito / Painel Principal de Leitura ── */}
                <div className="flex-1 flex flex-col bg-white overflow-hidden min-h-0">
                    
                    {/* Header do Documento */}
                    <div className="px-4 py-3 sm:px-6 sm:py-3.5 md:p-8 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/60">
                        <div className="min-w-0 pr-3">
                            <div className="text-[9px] sm:text-[10px] font-black text-indigo-600 uppercase tracking-widest flex items-center gap-1.5 mb-0.5">
                                <CheckCircle2 className="w-3 h-3 shrink-0" />
                                <span>{badgeText}</span>
                            </div>
                            <h3 className="text-sm sm:text-base md:text-xl font-black text-slate-800 line-clamp-1 md:line-clamp-none">
                                {docTitle}
                            </h3>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                            <div className="bg-white px-2.5 py-1 sm:px-4 sm:py-1.5 rounded-lg sm:rounded-2xl border border-slate-200/80 shadow-xs">
                                <span className="text-[10px] sm:text-xs font-black text-slate-500 uppercase tracking-wider">
                                    {docVersion}
                                </span>
                            </div>

                            {(allowDownloadPdf || pdfUrl || currentDoc.slug) && (
                                <button
                                    type="button"
                                    onClick={downloadCurrentPdf}
                                    className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 rounded-xl text-xs font-bold transition-all border border-indigo-100"
                                    title="Baixar em PDF"
                                >
                                    <Download className="w-3.5 h-3.5" />
                                    <span>PDF</span>
                                </button>
                            )}

                            {!isBlocking && onClose && (
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="hidden md:flex w-9 h-9 rounded-xl bg-slate-100 text-slate-400 hover:bg-slate-200 hover:text-slate-700 items-center justify-center transition-colors"
                                    title="Fechar"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Área de Leitura com Scroll */}
                    <div 
                        ref={scrollContainerRef}
                        className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5 md:p-8 legal-content scrollbar-thin scrollbar-thumb-slate-200 [&>*:first-child]:!mt-0 [&>section:first-child>*:first-child]:!mt-0"
                        onScroll={handleScroll}
                    >
                        {rawContent ? (
                            <div 
                                className="text-slate-700 leading-relaxed text-xs sm:text-sm md:text-base prose prose-sm md:prose-base prose-indigo max-w-none" 
                                dangerouslySetInnerHTML={{ __html: rawContent }} 
                            />
                        ) : (
                            <div className="py-12 text-center text-slate-400 text-sm">
                                <FileText className="w-12 h-12 mx-auto mb-3 opacity-30 text-slate-400" />
                                <p className="font-bold">Conteúdo do documento não disponível no momento.</p>
                            </div>
                        )}
                        
                        <div className="py-6 flex items-center justify-center text-slate-400 italic text-xs mt-6 border-t border-slate-100">
                            Fim do documento
                        </div>
                    </div>

                    {/* Rodapé / Barra de Ação */}
                    <div className="p-3.5 sm:p-4 md:p-6 bg-slate-50 border-t border-slate-100 flex flex-col gap-2.5 sm:gap-3 shrink-0">
                        {/* Status de Leitura / Homologação acima dos botões */}
                        <div className="w-full flex items-center justify-between sm:justify-start gap-2">
                            {isBlocking && requireScroll ? (
                                !hasScrolledToBottom ? (
                                    <div className="text-[10px] sm:text-xs font-black text-amber-600 md:text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                                        <div className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                                        <span>Role até o fim para aceitar</span>
                                    </div>
                                ) : (
                                    <div className="text-[10px] sm:text-xs font-black text-emerald-600 uppercase tracking-wider flex items-center gap-1.5">
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        <span>Leitura Concluída</span>
                                    </div>
                                )
                            ) : (
                                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                                    <Lock className="w-3 h-3 text-slate-400" />
                                    <span>Termo homologado digitalmente</span>
                                </div>
                            )}
                        </div>

                        {/* Botões de Ação com largura livre e confortável */}
                        <div className="w-full flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5">
                            {onDecline && (
                                <button
                                    type="button"
                                    onClick={onDecline}
                                    disabled={isSubmitting}
                                    className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-3 md:px-6 md:py-3.5 rounded-xl md:rounded-2xl font-black uppercase tracking-wider text-xs text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-all border border-slate-200 hover:border-rose-200 cursor-pointer shadow-2xs active:scale-95 shrink-0"
                                >
                                    <LogOut className="w-4 h-4" />
                                    <span>{declineButtonText}</span>
                                </button>
                            )}

                            {isBlocking ? (
                                <button
                                    type="button"
                                    onClick={handleAcceptClick}
                                    disabled={isSubmitting || (requireScroll && !hasScrolledToBottom)}
                                    className={`w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3.5 md:px-8 md:py-3.5 rounded-xl md:rounded-2xl font-black uppercase tracking-wider text-xs transition-all duration-300 shadow-md active:scale-95 shrink-0 ${
                                        (!requireScroll || hasScrolledToBottom)
                                        ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-200' 
                                        : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none grayscale'
                                    }`}
                                >
                                    {isSubmitting ? (
                                        <span>Registrando...</span>
                                    ) : (
                                        <>
                                            <span>{actionButtonText}</span>
                                            <ArrowRight className="w-4 h-4" />
                                        </>
                                    )}
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="w-full sm:w-auto flex items-center justify-center px-6 py-3 md:px-8 md:py-3.5 bg-slate-200 text-slate-700 hover:bg-slate-300 rounded-xl md:rounded-2xl font-black uppercase tracking-wider text-xs transition-all active:scale-95"
                                >
                                    Fechar
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
