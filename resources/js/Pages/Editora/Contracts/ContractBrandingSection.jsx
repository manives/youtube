import React, { useRef, useState, useEffect } from 'react';
import { 
    Image, 
    Upload, 
    Trash2, 
    CheckCircle2, 
    Sparkles, 
    FileImage, 
    HelpCircle,
    Eye,
    Shield,
    RotateCw,
    MoveHorizontal,
    SlidersHorizontal,
    Compass
} from 'lucide-react';
import Swal from 'sweetalert2';

const ContractBrandingSection = ({
    logoUrl,
    watermarkUrl,
    watermarkOrientation = 'diagonal',
    watermarkOpacity = 8,
    onLogoChange,
    onWatermarkChange,
    onWatermarkOrientationChange,
    onWatermarkOpacityChange,
    onRemoveLogo,
    onRemoveWatermark,
}) => {
    const logoInputRef = useRef(null);
    const watermarkInputRef = useRef(null);

    const [logoPreview, setLogoPreview] = useState(logoUrl || null);
    const [watermarkPreview, setWatermarkPreview] = useState(watermarkUrl || null);

    useEffect(() => {
        setLogoPreview(logoUrl || null);
    }, [logoUrl]);

    useEffect(() => {
        setWatermarkPreview(watermarkUrl || null);
    }, [watermarkUrl]);

    const handleLogoSelect = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            Swal.fire({
                icon: 'error',
                title: 'Arquivo muito grande',
                text: 'A imagem da logo deve ter no máximo 5MB.',
                confirmButtonColor: '#4f3af6'
            });
            return;
        }

        const previewUrl = URL.createObjectURL(file);
        setLogoPreview(previewUrl);
        onLogoChange(file);
    };

    const handleWatermarkSelect = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            Swal.fire({
                icon: 'error',
                title: 'Arquivo muito grande',
                text: 'A imagem da marca d\'água deve ter no máximo 5MB.',
                confirmButtonColor: '#4f3af6'
            });
            return;
        }

        const previewUrl = URL.createObjectURL(file);
        setWatermarkPreview(previewUrl);
        onWatermarkChange(file);
    };

    const handleClearLogo = () => {
        setLogoPreview(null);
        if (logoInputRef.current) logoInputRef.current.value = '';
        onRemoveLogo();
    };

    const handleClearWatermark = () => {
        setWatermarkPreview(null);
        if (watermarkInputRef.current) watermarkInputRef.current.value = '';
        onRemoveWatermark();
    };

    return (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 mb-8">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-sm shadow-purple-600/30">
                        <Image className="w-5 h-5" />
                    </div>
                    <div>
                        <h3 className="font-bold text-slate-800 text-base">Identidade Visual do Contrato (Branding)</h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Personalize a logo e a marca d'água exclusivas da sua editora. O contrato é gerado em fundo branco profissional.
                        </p>
                    </div>
                </div>

                <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100 font-medium">
                    <Shield className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Fundo branco exclusivo da Editora</span>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Upload Logo da Editora */}
                <div className="rounded-xl border border-slate-200/90 bg-slate-50/50 p-4 flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                                <FileImage className="w-4 h-4 text-indigo-600" />
                                Logo da Editora (Cabeçalho)
                            </label>
                            {logoPreview && (
                                <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                    Ativa
                                </span>
                            )}
                        </div>
                        <p className="text-[11px] text-slate-500 mb-3 leading-relaxed">
                            Exibida no cabeçalho superior da folha do contrato sobre fundo branco. Recomendado: formato horizontal com fundo transparente (PNG ou SVG).
                        </p>

                        {/* Preview Area */}
                        <div className="w-full h-28 rounded-lg border border-dashed border-slate-300 bg-white flex items-center justify-center p-3 relative overflow-hidden group">
                            {logoPreview ? (
                                <img 
                                    src={logoPreview} 
                                    alt="Logo da Editora" 
                                    className="max-h-full max-w-full object-contain"
                                />
                            ) : (
                                <div className="text-center text-slate-400">
                                    <FileImage className="w-8 h-8 mx-auto mb-1 stroke-1 text-slate-300" />
                                    <span className="text-xs">Sem logo (cabeçalho limpo)</span>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="mt-3 pt-3 border-t border-slate-200/70 flex items-center justify-between gap-2">
                        <input 
                            ref={logoInputRef}
                            type="file" 
                            accept="image/png,image/jpeg,image/svg+xml,image/webp"
                            onChange={handleLogoSelect}
                            className="hidden"
                        />
                        <button
                            type="button"
                            onClick={() => logoInputRef.current?.click()}
                            className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm"
                        >
                            <Upload className="w-3.5 h-3.5" />
                            {logoPreview ? 'Trocar Logo' : 'Enviar Logo'}
                        </button>

                        {logoPreview && (
                            <button
                                type="button"
                                onClick={handleClearLogo}
                                className="px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded-lg font-semibold transition-colors flex items-center gap-1"
                                title="Remover logo do contrato"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                                Remover
                            </button>
                        )}
                    </div>
                </div>

                {/* Upload Marca d'água */}
                <div className="rounded-xl border border-slate-200/90 bg-slate-50/50 p-4 flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                                <Sparkles className="w-4 h-4 text-purple-600" />
                                Marca d'Água Central
                            </label>
                            {watermarkPreview && (
                                <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                    Ativa
                                </span>
                            )}
                        </div>
                        <p className="text-[11px] text-slate-500 mb-3 leading-relaxed">
                            Exibida no centro de cada folha do contrato sobre o fundo branco.
                        </p>

                        {/* Preview Area */}
                        <div className="w-full h-28 rounded-lg border border-dashed border-slate-300 bg-white flex items-center justify-center p-3 relative overflow-hidden group">
                            {watermarkPreview ? (
                                <img 
                                    src={watermarkPreview} 
                                    alt="Marca d'Água da Editora" 
                                    style={{
                                        opacity: Math.max(0.12, Math.min(1, (watermarkOpacity || 8) / 100 * 2.2)),
                                        transform: watermarkOrientation === 'diagonal' ? 'rotate(-30deg)' : 'rotate(0deg)',
                                        transition: 'transform 0.25s ease, opacity 0.25s ease'
                                    }}
                                    className="max-h-full max-w-full object-contain grayscale"
                                />
                            ) : (
                                <div className="text-center text-slate-400">
                                    <Sparkles className="w-8 h-8 mx-auto mb-1 stroke-1 text-slate-300" />
                                    <span className="text-xs">Sem marca d'água (opcional)</span>
                                </div>
                            )}
                        </div>

                        {/* Controles de Orientação e Opacidade quando há marca d'água */}
                        {watermarkPreview && (
                            <div className="mt-3 pt-3 border-t border-slate-200/80 space-y-3">
                                {/* Orientação / Inclinação */}
                                <div>
                                    <div className="flex items-center justify-between mb-1.5">
                                        <span className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
                                            <Compass className="w-3.5 h-3.5 text-purple-600" />
                                            Inclinação
                                        </span>
                                        <span className="text-[10px] text-slate-400 font-medium">
                                            {watermarkOrientation === 'diagonal' ? 'Diagonal (Padrão)' : 'Horizontal'}
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-lg">
                                        <button
                                            type="button"
                                            onClick={() => onWatermarkOrientationChange && onWatermarkOrientationChange('diagonal')}
                                            className={`py-1.5 px-2 rounded-md text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                                                watermarkOrientation === 'diagonal'
                                                ? 'bg-white text-purple-700 shadow-sm'
                                                : 'text-slate-500 hover:text-slate-700'
                                            }`}
                                        >
                                            <RotateCw className="w-3.5 h-3.5 -rotate-45" />
                                            Diagonal
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => onWatermarkOrientationChange && onWatermarkOrientationChange('horizontal')}
                                            className={`py-1.5 px-2 rounded-md text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                                                watermarkOrientation === 'horizontal'
                                                ? 'bg-white text-purple-700 shadow-sm'
                                                : 'text-slate-500 hover:text-slate-700'
                                            }`}
                                        >
                                            <MoveHorizontal className="w-3.5 h-3.5" />
                                            Horizontal
                                        </button>
                                    </div>
                                </div>

                                {/* Opacidade */}
                                <div>
                                    <div className="flex items-center justify-between mb-1.5">
                                        <span className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
                                            <SlidersHorizontal className="w-3.5 h-3.5 text-purple-600" />
                                            Opacidade
                                        </span>
                                        <span className="text-[11px] font-extrabold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                                            {watermarkOpacity}%
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="text-[10px] text-slate-400 font-semibold">3%</span>
                                        <input
                                            type="range"
                                            min="3"
                                            max="40"
                                            step="1"
                                            value={watermarkOpacity}
                                            onChange={(e) => onWatermarkOpacityChange && onWatermarkOpacityChange(parseInt(e.target.value))}
                                            className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-purple-600"
                                        />
                                        <span className="text-[10px] text-slate-400 font-semibold">40%</span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="mt-3 pt-3 border-t border-slate-200/70 flex items-center justify-between gap-2">
                        <input 
                            ref={watermarkInputRef}
                            type="file" 
                            accept="image/png,image/jpeg,image/svg+xml,image/webp"
                            onChange={handleWatermarkSelect}
                            className="hidden"
                        />
                        <button
                            type="button"
                            onClick={() => watermarkInputRef.current?.click()}
                            className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm"
                        >
                            <Upload className="w-3.5 h-3.5" />
                            {watermarkPreview ? 'Trocar Marca d\'Água' : 'Enviar Marca d\'Água'}
                        </button>

                        {watermarkPreview && (
                            <button
                                type="button"
                                onClick={handleClearWatermark}
                                className="px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded-lg font-semibold transition-colors flex items-center gap-1"
                                title="Remover marca d'água"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                                Remover
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Aviso sobre aspecto visual no editor vs documento final */}
            <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-500 flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-slate-400 flex-shrink-0" />
                <span>
                    <strong>Padrão visual da Editora:</strong> O contrato é gerado em fundo branco puro, sem ilustrações ou ondas de topo e rodapé. A inclinação e a opacidade configuradas acima são aplicadas na pré-visualização e no documento final.
                </span>
            </div>
        </div>
    );
};

export default ContractBrandingSection;
