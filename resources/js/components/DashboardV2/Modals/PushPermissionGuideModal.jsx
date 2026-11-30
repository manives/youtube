import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import ModalHeader from '@/components/ModalHeader';

export default function PushPermissionGuideModal({ isOpen: controlledIsOpen, onClose: controlledOnClose }) {
    const [isOpenInternal, setIsOpenInternal] = useState(false);
    const [activeTab, setActiveTab] = useState('chrome'); // 'chrome' | 'safari' | 'macos'

    const isControlled = typeof controlledIsOpen !== 'undefined';
    const isOpen = isControlled ? controlledIsOpen : isOpenInternal;

    const onClose = () => {
        if (controlledOnClose) {
            controlledOnClose();
        }
        setIsOpenInternal(false);
        window.dispatchEvent(new CustomEvent('aptidaoUpdated'));
    };

    useEffect(() => {
        const handleOpen = () => setIsOpenInternal(true);
        window.addEventListener('openPushPermissionGuideModal', handleOpen);
        return () => window.removeEventListener('openPushPermissionGuideModal', handleOpen);
    }, []);

    if (!isOpen) return null;

    return createPortal(
        <div className="fixed inset-0 z-[1050] flex items-center justify-center p-4">
            {/* Backdrop */}
            <div 
                className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300"
                onClick={onClose}
                aria-hidden="true"
            />

            {/* Modal Body */}
            <div 
                className="relative bg-white w-full max-w-2xl rounded-[32px] shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-300 border border-slate-100"
                role="dialog"
                aria-modal="true"
            >
                <ModalHeader
                    title="Como Permitir Notificações no Navegador"
                    subtitle="Passo a passo rápido para desbloquear e ativar notificações no seu dispositivo."
                    icon="fas fa-bell"
                    iconBgColor="bg-indigo-50"
                    iconTextColor="text-indigo-600"
                    iconBorderColor="border-indigo-100/60"
                    onClose={onClose}
                />

                <div className="px-6 sm:px-8 pt-4 pb-2 border-b border-slate-100 bg-slate-50/50">
                    {/* Navigation Tabs */}
                    <div className="flex items-center gap-2 overflow-x-auto pb-2 custom-scrollbar">
                        <button
                            type="button"
                            onClick={() => setActiveTab('chrome')}
                            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all ${
                                activeTab === 'chrome'
                                    ? 'bg-slate-900 text-white shadow-md shadow-slate-300'
                                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/60'
                            }`}
                        >
                            <i className="fab fa-chrome text-amber-500 text-sm" />
                            <span>Chrome / Edge / Brave</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('safari')}
                            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all ${
                                activeTab === 'safari'
                                    ? 'bg-slate-900 text-white shadow-md shadow-slate-300'
                                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/60'
                            }`}
                        >
                            <i className="fab fa-safari text-blue-500 text-sm" />
                            <span>Safari (macOS / iOS)</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('macos')}
                            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all ${
                                activeTab === 'macos'
                                    ? 'bg-slate-900 text-white shadow-md shadow-slate-300'
                                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/60'
                            }`}
                        >
                            <i className="fab fa-apple text-slate-700 text-sm" />
                            <span>Ajustes do macOS</span>
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-6 space-y-6 custom-scrollbar">
                    {/* CHROME / EDGE / BRAVE */}
                    {activeTab === 'chrome' && (
                        <div className="space-y-4 animate-in fade-in duration-200">
                            <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold text-sm">
                                    🌐
                                </div>
                                <div>
                                    <h4 className="text-sm font-black text-slate-900">
                                        Google Chrome, Brave e Microsoft Edge
                                    </h4>
                                    <p className="text-xs text-slate-400 font-medium">
                                        Siga os passos abaixo na barra de endereços do seu navegador.
                                    </p>
                                </div>
                            </div>

                            <ol className="space-y-3 pt-2">
                                <li className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                                    <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-black flex-shrink-0 mt-0.5">
                                        1
                                    </span>
                                    <div className="text-xs text-slate-700 leading-relaxed font-medium">
                                        <strong className="block font-bold text-slate-900 mb-1">
                                            Localize a barra de endereços
                                        </strong>
                                        Olhe para a parte superior do navegador onde fica a URL do site.
                                    </div>
                                </li>

                                <li className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                                    <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-black flex-shrink-0 mt-0.5">
                                        2
                                    </span>
                                    <div className="text-xs text-slate-700 leading-relaxed font-medium">
                                        <strong className="block font-bold text-slate-900 mb-1">
                                            Clique no ícone de controles do site
                                        </strong>
                                        À esquerda do link, clique no ícone de controles <span className="font-mono bg-slate-200 px-1.5 py-0.5 rounded text-[11px] font-bold">🎛️</span> ou cadeado <span className="font-mono bg-slate-200 px-1.5 py-0.5 rounded text-[11px] font-bold">🔒</span>:
                                        <div className="mt-2 p-2.5 rounded-xl bg-slate-900 text-white font-mono text-[11px] flex items-center gap-2 border border-slate-800 shadow-inner">
                                            <span className="text-emerald-400">🔒 🎛️</span>
                                            <span className="text-slate-300 truncate">
                                                {typeof window !== 'undefined' ? window.location.origin : 'https://compositor.top'}
                                            </span>
                                        </div>
                                    </div>
                                </li>

                                <li className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                                    <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-black flex-shrink-0 mt-0.5">
                                        3
                                    </span>
                                    <div className="text-xs text-slate-700 leading-relaxed font-medium">
                                        <strong className="block font-bold text-slate-900 mb-1">
                                            Altere a permissão de Notificações
                                        </strong>
                                        Na linha <strong>Notificações</strong>, mude a opção de <span className="text-rose-600 font-bold">"Bloquear"</span> para <span className="text-emerald-600 font-bold">"Permitir"</span> (ou ative o interruptor).
                                    </div>
                                </li>

                                <li className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                                    <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-black flex-shrink-0 mt-0.5">
                                        4
                                    </span>
                                    <div className="text-xs text-slate-700 leading-relaxed font-medium">
                                        <strong className="block font-bold text-slate-900 mb-1">
                                            Recarregue a página
                                        </strong>
                                        Pressione <kbd className="px-2 py-1 bg-white border border-slate-300 rounded shadow-xs font-mono font-bold">Cmd + R</kbd> (Mac) ou <kbd className="px-2 py-1 bg-white border border-slate-300 rounded shadow-xs font-mono font-bold">F5</kbd> (Windows).
                                    </div>
                                </li>

                                <li className="flex items-start gap-3 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-100">
                                    <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-black flex-shrink-0 mt-0.5">
                                        5
                                    </span>
                                    <div className="text-xs text-emerald-950 leading-relaxed font-medium">
                                        <strong className="block font-bold text-emerald-900 mb-1">
                                            Clique em "Ativar Push"
                                        </strong>
                                        Abra a Carteira Digital ou a Central de Notificações e clique no botão verde de ativação.
                                    </div>
                                </li>
                            </ol>
                        </div>
                    )}

                    {/* SAFARI */}
                    {activeTab === 'safari' && (
                        <div className="space-y-4 animate-in fade-in duration-200">
                            <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm">
                                    🧭
                                </div>
                                <div>
                                    <h4 className="text-sm font-black text-slate-900">
                                        Safari (macOS)
                                    </h4>
                                    <p className="text-xs text-slate-400 font-medium">
                                        Ajuste as preferências de sites do navegador Safari.
                                    </p>
                                </div>
                            </div>

                            <ol className="space-y-3 pt-2">
                                <li className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                                    <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-black flex-shrink-0 mt-0.5">
                                        1
                                    </span>
                                    <div className="text-xs text-slate-700 leading-relaxed font-medium">
                                        <strong className="block font-bold text-slate-900 mb-1">
                                            Acesse as Configurações do Safari
                                        </strong>
                                        Na barra de menus superior do Mac, clique em:
                                        <div className="mt-1 font-bold text-slate-900">
                                            Safari → Ajustes... (ou Preferências...)
                                        </div>
                                    </div>
                                </li>

                                <li className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                                    <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-black flex-shrink-0 mt-0.5">
                                        2
                                    </span>
                                    <div className="text-xs text-slate-700 leading-relaxed font-medium">
                                        <strong className="block font-bold text-slate-900 mb-1">
                                            Aba Sites &gt; Notificações
                                        </strong>
                                        Na janela que abrir, clique na aba superior <strong>Sites</strong> e, no menu lateral esquerdo, selecione <strong>Notificações</strong>.
                                    </div>
                                </li>

                                <li className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                                    <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-black flex-shrink-0 mt-0.5">
                                        3
                                    </span>
                                    <div className="text-xs text-slate-700 leading-relaxed font-medium">
                                        <strong className="block font-bold text-slate-900 mb-1">
                                            Selecione "Permitir"
                                        </strong>
                                        Encontre o site na lista e altere o menu de seleção para <span className="text-emerald-600 font-bold">"Permitir"</span>.
                                    </div>
                                </li>

                                <li className="flex items-start gap-3 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-100">
                                    <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-black flex-shrink-0 mt-0.5">
                                        4
                                    </span>
                                    <div className="text-xs text-emerald-950 leading-relaxed font-medium">
                                        <strong className="block font-bold text-emerald-900 mb-1">
                                            Recarregue e Ative
                                        </strong>
                                        Recarregue a página com <kbd className="px-2 py-1 bg-white border border-slate-300 rounded shadow-xs font-mono font-bold">Cmd + R</kbd> e clique em <strong>Ativar Push</strong>.
                                    </div>
                                </li>
                            </ol>
                        </div>
                    )}

                    {/* MACOS SYSTEM SETTINGS */}
                    {activeTab === 'macos' && (
                        <div className="space-y-4 animate-in fade-in duration-200">
                            <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold text-sm">
                                    🍎
                                </div>
                                <div>
                                    <h4 className="text-sm font-black text-slate-900">
                                        Ajustes do Sistema macOS
                                    </h4>
                                    <p className="text-xs text-slate-400 font-medium">
                                        Garante que o Mac não está silenciando o navegador.
                                    </p>
                                </div>
                            </div>

                            <ol className="space-y-3 pt-2">
                                <li className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                                    <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-black flex-shrink-0 mt-0.5">
                                        1
                                    </span>
                                    <div className="text-xs text-slate-700 leading-relaxed font-medium">
                                        <strong className="block font-bold text-slate-900 mb-1">
                                            Abra os Ajustes do Mac
                                        </strong>
                                        Clique no menu da <strong>Maçã ()</strong> no canto superior esquerdo da tela e escolha <strong>Ajustes do Sistema...</strong>
                                    </div>
                                </li>

                                <li className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                                    <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-black flex-shrink-0 mt-0.5">
                                        2
                                    </span>
                                    <div className="text-xs text-slate-700 leading-relaxed font-medium">
                                        <strong className="block font-bold text-slate-900 mb-1">
                                            Notificações do Aplicativo
                                        </strong>
                                        Selecione <strong>Notificações</strong> no menu lateral esquerdo e clique no seu navegador (Google Chrome, Brave ou Safari).
                                    </div>
                                </li>

                                <li className="flex items-start gap-3 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-100">
                                    <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-black flex-shrink-0 mt-0.5">
                                        3
                                    </span>
                                    <div className="text-xs text-emerald-950 leading-relaxed font-medium">
                                        <strong className="block font-bold text-emerald-900 mb-1">
                                            Ative "Permitir Notificações"
                                        </strong>
                                        Verifique se a opção principal <strong>Permitir Notificações</strong> está ativada e escolha o estilo de alerta como <strong>Banners</strong> ou <strong>Alertas</strong>.
                                    </div>
                                </li>
                            </ol>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="px-6 sm:px-8 py-4 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400 font-medium hidden sm:inline">
                        Após permitir, basta recarregar a página e clicar em "Ativar Push".
                    </span>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full sm:w-auto py-2.5 px-6 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs uppercase tracking-wider transition-all"
                    >
                        Entendi, fechar
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}
