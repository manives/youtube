import React, { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Download, Printer } from 'lucide-react';
import axios from 'axios';
import Swal from 'sweetalert2';
import ModalHeader from '@/components/ModalHeader';

const ContractPreviewModal = ({ 
    isOpen, 
    onClose, 
    contractId = null,
    version = null,
    useSavedPdf = false,
    contentHtml = '', 
    title = '', 
    customLogoPath = '', 
    customWatermarkPath = '',
    customLogoFile = null,
    customWatermarkFile = null,
    customWatermarkOrientation = 'diagonal',
    customWatermarkOpacity = 8,
    removeCustomLogo = false,
    removeCustomWatermark = false,
}) => {
    const [isLoading, setIsLoading] = useState(false);
    const [pdfUrl, setPdfUrl] = useState(null);
    const activeBlobUrlRef = useRef(null);

    const revokeCurrentBlobUrl = () => {
        if (activeBlobUrlRef.current) {
            URL.revokeObjectURL(activeBlobUrlRef.current);
            activeBlobUrlRef.current = null;
        }
    };

    useEffect(() => {
        if (!isOpen) {
            revokeCurrentBlobUrl();
            setPdfUrl(null);
            setIsLoading(false);
            return;
        }

        let cancelled = false;
        const controller = new AbortController();

        const fetchPdfPreview = async () => {
            setIsLoading(true);
            revokeCurrentBlobUrl();
            setPdfUrl(null);

            try {
                let response;

                if (useSavedPdf && contractId) {
                    response = await axios.get(route('editora.contracts.preview-pdf', contractId), {
                        responseType: 'blob',
                        signal: controller.signal,
                    });
                } else {
                    const formData = new FormData();
                    if (contractId) {
                        formData.append('id', String(contractId));
                    }
                    formData.append('content_html', contentHtml || '');
                    formData.append('title', title || 'Pré-visualização do Contrato');
                    if (version) {
                        formData.append('version', String(version));
                    }
                    if (customLogoPath) {
                        formData.append('custom_logo_path', customLogoPath);
                    }
                    if (customWatermarkPath) {
                        formData.append('custom_watermark_path', customWatermarkPath);
                    }
                    if (customLogoFile instanceof Blob) {
                        formData.append('custom_logo', customLogoFile);
                    }
                    if (customWatermarkFile instanceof Blob) {
                        formData.append('custom_watermark', customWatermarkFile);
                    }
                    formData.append('custom_watermark_orientation', customWatermarkOrientation || 'diagonal');
                    formData.append('custom_watermark_opacity', String(Number(customWatermarkOpacity) || 8));
                    formData.append('remove_custom_logo', removeCustomLogo ? '1' : '0');
                    formData.append('remove_custom_watermark', removeCustomWatermark ? '1' : '0');

                    response = await axios.post(route('editora.contracts.preview-pdf.dynamic'), formData, {
                        responseType: 'blob',
                        signal: controller.signal,
                    });
                }

                if (cancelled) return;

                const blob = new Blob([response.data], { type: 'application/pdf' });
                const objectUrl = URL.createObjectURL(blob);
                activeBlobUrlRef.current = objectUrl;
                setPdfUrl(objectUrl);
            } catch (error) {
                if (cancelled || axios.isCancel(error) || error?.name === 'CanceledError') {
                    return;
                }
                console.error('Erro ao gerar PDF de pré-visualização do contrato:', error);
                Swal.fire({
                    icon: 'error',
                    title: 'Erro ao gerar PDF',
                    text: 'Não foi possível gerar o documento em PDF para pré-visualização.',
                    confirmButtonColor: '#4f3af6',
                });
                onClose();
            } finally {
                if (!cancelled) {
                    setIsLoading(false);
                }
            }
        };

        fetchPdfPreview();

        return () => {
            cancelled = true;
            controller.abort();
            revokeCurrentBlobUrl();
        };
    }, [
        isOpen,
        contractId,
        version,
        useSavedPdf,
        contentHtml,
        title,
        customLogoPath,
        customWatermarkPath,
        customLogoFile,
        customWatermarkFile,
        customWatermarkOrientation,
        customWatermarkOpacity,
        removeCustomLogo,
        removeCustomWatermark,
    ]);

    useEffect(() => {
        if (!isOpen) return;

        const originalOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = originalOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, onClose]);

    if (!isOpen || typeof document === 'undefined') return null;

    const safeFilename = (
        (title || 'contrato_editora')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]+/g, '_')
            .replace(/^_+|_+$/g, '') || 'contrato_editora'
    ) + (version ? `_v${version}` : '') + '.pdf';

    return createPortal(
        <div
            className="fixed inset-0 z-[20000] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200"
            onClick={onClose}
        >
            <div
                className="bg-white rounded-[32px] shadow-2xl max-w-5xl w-full h-[92vh] flex flex-col border border-slate-100 animate-in fade-in zoom-in-95 duration-200 overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                <ModalHeader
                    title={title || 'Pré-visualização do Contrato'}
                    subtitle={(
                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                            <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 text-[9px] font-black uppercase tracking-wider rounded-md border border-indigo-100/50">
                                Documento em PDF
                            </span>
                            <span className="w-1 h-1 bg-slate-200 rounded-full"></span>
                            <span className="text-xs font-medium text-slate-400">
                                {version ? `Versão v${version} • ` : ''}Visualização oficial e download seguro
                            </span>
                        </div>
                    )}
                    icon="fas fa-file-pdf"
                    onClose={onClose}
                >
                    {pdfUrl && (
                        <div className="flex items-center gap-2 ml-auto mr-3">
                            <a
                                href={pdfUrl}
                                download={safeFilename}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-all shadow-sm cursor-pointer"
                                title="Baixar arquivo PDF automaticamente"
                            >
                                <Download className="w-3.5 h-3.5" /> Baixar PDF
                            </a>
                            <a
                                href={pdfUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-all cursor-pointer"
                                title="Abrir PDF em nova aba para visualização e impressão"
                            >
                                <Printer className="w-3.5 h-3.5" /> Imprimir
                            </a>
                        </div>
                    )}
                </ModalHeader>

                <div className="flex-1 bg-slate-100 p-2 sm:p-4 overflow-hidden relative">
                    {isLoading && (
                        <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs flex flex-col items-center justify-center gap-3 z-50 transition-all duration-300">
                            <div className="relative w-12 h-12 flex items-center justify-center">
                                <div className="absolute inset-0 rounded-full border-4 border-slate-200/30"></div>
                                <div className="absolute inset-0 rounded-full border-4 border-indigo-500 border-t-transparent animate-spin"></div>
                            </div>
                            <p className="text-xs font-black text-white uppercase tracking-widest animate-pulse">
                                Gerando PDF do Contrato...
                            </p>
                        </div>
                    )}
                    {pdfUrl && (
                        <iframe
                            id="contract-preview-pdf-iframe"
                            src={pdfUrl}
                            className="w-full h-full rounded-2xl bg-white border border-slate-200 shadow-inner"
                            title={title || 'Pré-visualização do Contrato em PDF'}
                        />
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
};

export default ContractPreviewModal;
