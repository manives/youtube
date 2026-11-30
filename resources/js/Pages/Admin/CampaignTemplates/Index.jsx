import React, { useState } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ModalHeader from '@/components/ModalHeader';
import Swal from 'sweetalert2';

const LOGO_OPTIONS = [
    { id: 'images/logo-branca-verde-compositortop.svg', name: 'Branca & Verde (Oficial)', path: '/images/logo-branca-verde-compositortop.svg' },
    { id: 'images/logo-branca-1000.svg', name: 'Branca Puro SVG', path: '/images/logo-branca-1000.svg' },
    { id: 'images/logo-1500.png', name: 'Completa PNG (1500px)', path: '/images/logo-1500.png' },
    { id: 'none', name: 'Nenhuma Logo', path: null },
];

const POSITION_OPTIONS = [
    { id: 'top-left', name: 'Topo Esquerda' },
    { id: 'top-center', name: 'Topo Centro' },
    { id: 'top-right', name: 'Topo Direita' },
    { id: 'bottom-left', name: 'Rodapé Esquerda' },
    { id: 'bottom-center', name: 'Rodapé Centro' },
    { id: 'bottom-right', name: 'Rodapé Direita' },
    { id: 'none', name: 'Oculto' },
];

const QR_POSITION_OPTIONS = [
    { id: 'top-left', name: 'Topo Esquerda' },
    { id: 'top-center', name: 'Topo Centro' },
    { id: 'top-right', name: 'Topo Direita' },
    { id: 'bottom-left', name: 'Rodapé Esquerda' },
    { id: 'bottom-center', name: 'Rodapé Centro' },
    { id: 'bottom-right', name: 'Rodapé Direita' },
];

const QR_SIZE_OPTIONS = [
    { id: 'xsmall', name: 'Muito Pequeno (68px)' },
    { id: 'small', name: 'Pequeno' },
    { id: 'medium', name: 'Médio' },
    { id: 'large', name: 'Grande' },
];

const URL_POSITION_OPTIONS = [
    { id: 'below-qr', name: 'Abaixo do QR Code' },
    { id: 'top-left', name: 'Topo Esquerda' },
    { id: 'top-center', name: 'Topo Centro' },
    { id: 'top-right', name: 'Topo Direita' },
    { id: 'bottom-left', name: 'Rodapé Esquerda' },
    { id: 'bottom-center', name: 'Rodapé Centro' },
    { id: 'bottom-right', name: 'Rodapé Direita' },
    { id: 'none', name: 'Oculto' },
];

const SIZE_OPTIONS = [
    { id: 'small', name: 'Pequeno' },
    { id: 'medium', name: 'Médio' },
    { id: 'large', name: 'Grande' },
];

// Componente de Range Slider de altíssima performance para evitar travamentos durante o drag
const SmoothRangeSlider = React.memo(({ min, max, step = 1, value, onChange, className = '' }) => {
    const [localValue, setLocalValue] = React.useState(value ?? min);
    const animRef = React.useRef(null);

    React.useEffect(() => {
        setLocalValue(value ?? min);
    }, [value, min]);

    const handleInput = (e) => {
        const val = parseInt(e.target.value, 10);
        setLocalValue(val);

        if (animRef.current) {
            cancelAnimationFrame(animRef.current);
        }

        animRef.current = requestAnimationFrame(() => {
            onChange(val);
        });
    };

    return (
        <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={localValue ?? min}
            onInput={handleInput}
            onChange={handleInput}
            className={`w-full accent-indigo-600 cursor-pointer bg-slate-200 rounded-lg touch-none select-none ${className}`}
        />
    );
});

export default function CampaignTemplatesIndex({ auth, templates, filters = {} }) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingTemplate, setEditingTemplate] = useState(null);
    const [searchFilter, setSearchFilter] = useState(filters?.search || '');
    const [typeFilter, setTypeFilter] = useState(filters?.type || 'all');

    const [imagePreview, setImagePreview] = useState(null);
    const [imagePreviewNoChar, setImagePreviewNoChar] = useState(null);
    const [cardPreviewModes, setCardPreviewModes] = useState({});
    const [modalPreviewMode, setModalPreviewMode] = useState('with_char'); // with_char ou no_char

    const { data, setData, post, put, processing, errors, reset } = useForm({
        title: '',
        type: 'SONG',
        aspect_ratio: '1:1',
        prompt_with_character: '',
        prompt_without_character: '',
        image: null,
        image_url: '',
        image_without_character: null,
        image_url_without_character: '',
        logo_option: 'images/logo-branca-verde-compositortop.svg',
        logo_opacity: 100,
        logo_position: 'top-left',
        logo_size: 'medium',
        qr_position: 'bottom-center',
        qr_size: 'medium',
        url_position: 'below-qr',
        url_font_size: 'medium',
        url_bar_height: 35,
        url_bar_color: '#140f19',
        url_bar_opacity: 85,
        description: '',
        is_active: true,
    });

    const showToast = (icon, title) => {
        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: icon,
            title: title,
            showConfirmButton: false,
            timer: 2500,
            didOpen: () => {
                const container = Swal.getContainer();
                if (container) {
                    container.style.zIndex = '999999';
                }
            }
        });
    };

    const handleOpenCreateModal = () => {
        setEditingTemplate(null);
        setImagePreview(null);
        setImagePreviewNoChar(null);
        setModalPreviewMode('with_char');
        reset();
        setIsModalOpen(true);
    };

    const handleOpenEditModal = (template) => {
        setEditingTemplate(template);
        setImagePreview(template.image_url || null);
        setImagePreviewNoChar(template.image_url_without_character || null);
        setModalPreviewMode('with_char');
        setData({
            title: template.title || '',
            type: template.type || 'SONG',
            aspect_ratio: template.aspect_ratio || '1:1',
            prompt_with_character: template.prompt_with_character || '',
            prompt_without_character: template.prompt_without_character || '',
            image: null,
            image_url: template.image_url || '',
            image_without_character: null,
            image_url_without_character: template.image_url_without_character || '',
            logo_option: template.logo_option || 'images/logo-branca-verde-compositortop.svg',
            logo_opacity: template.logo_opacity ?? 100,
            logo_position: template.logo_position || 'top-left',
            logo_size: template.logo_size || 'medium',
            qr_position: template.qr_position || 'bottom-center',
            qr_size: template.qr_size || 'medium',
            url_position: template.url_position || 'below-qr',
            url_font_size: template.url_font_size || 'medium',
            url_bar_height: template.url_bar_height ?? 35,
            url_bar_color: template.url_bar_color || '#140f19',
            url_bar_opacity: template.url_bar_opacity ?? 85,
            description: template.description || '',
            is_active: Boolean(template.is_active),
        });
        setIsModalOpen(true);
    };

    const handleImageChangeWithChar = (e) => {
        const file = e.target.files[0];
        if (file) {
            setData('image', file);
            const reader = new FileReader();
            reader.onload = (event) => {
                setImagePreview(event.target.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleImageChangeNoChar = (e) => {
        const file = e.target.files[0];
        if (file) {
            setData('image_without_character', file);
            const reader = new FileReader();
            reader.onload = (event) => {
                setImagePreviewNoChar(event.target.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleReadClipboardForField = async (fieldKey) => {
        try {
            if (!navigator.clipboard || !navigator.clipboard.read) {
                showToast('info', 'Pressione Ctrl+V / Cmd+V para colar a imagem.');
                return;
            }

            const items = await navigator.clipboard.read();
            let found = false;

            for (const item of items) {
                for (const type of item.types) {
                    if (type.startsWith('image/')) {
                        const blob = await item.getType(type);
                        const file = new File([blob], `template_${fieldKey}_${Date.now()}.png`, { type });

                        if (fieldKey === 'with_character') {
                            setData('image', file);
                            const reader = new FileReader();
                            reader.onload = (e) => setImagePreview(e.target.result);
                            reader.readAsDataURL(blob);
                        } else {
                            setData('image_without_character', file);
                            const reader = new FileReader();
                            reader.onload = (e) => setImagePreviewNoChar(e.target.result);
                            reader.readAsDataURL(blob);
                        }
                        found = true;
                        break;
                    }
                }
                if (found) break;
            }

            if (found) {
                showToast('success', 'Imagem colada da área de transferência!');
            } else {
                showToast('info', 'Nenhuma imagem encontrada na área de transferência.');
            }
        } catch (err) {
            console.warn('Clipboard Error:', err);
            showToast('info', 'Pressione Ctrl+V / Cmd+V no formulário para colar.');
        }
    };

    const handlePasteGlobal = (event) => {
        const items = event.clipboardData ? event.clipboardData.items : null;
        if (!items) return;

        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            if (item.type.indexOf('image') !== -1) {
                const blob = item.getAsFile();
                if (!blob) continue;

                const file = new File([blob], `template_pasted_${Date.now()}.png`, { type: blob.type });

                if (!imagePreview) {
                    setData('image', file);
                    const reader = new FileReader();
                    reader.onload = (e) => setImagePreview(e.target.result);
                    reader.readAsDataURL(file);
                    showToast('success', 'Imagem colada para o modelo COM personagem!');
                } else {
                    setData('image_without_character', file);
                    const reader = new FileReader();
                    reader.onload = (e) => setImagePreviewNoChar(e.target.result);
                    reader.readAsDataURL(file);
                    showToast('success', 'Imagem colada para o modelo SEM personagem!');
                }
                break;
            }
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (editingTemplate) {
            router.post(route('admin.campaign-templates.update', editingTemplate.id), {
                _method: 'PUT',
                ...data,
            }, {
                onSuccess: () => {
                    setIsModalOpen(false);
                    reset();
                    setImagePreview(null);
                    setImagePreviewNoChar(null);
                    Swal.fire({
                        icon: 'success',
                        title: 'Template Atualizado!',
                        text: 'O template foi atualizado com sucesso.',
                        timer: 2000,
                        showConfirmButton: false,
                    });
                },
            });
        } else {
            post(route('admin.campaign-templates.store'), {
                onSuccess: () => {
                    setIsModalOpen(false);
                    reset();
                    setImagePreview(null);
                    setImagePreviewNoChar(null);
                    Swal.fire({
                        icon: 'success',
                        title: 'Template Criado!',
                        text: 'O novo template foi salvo com sucesso.',
                        timer: 2000,
                        showConfirmButton: false,
                    });
                },
            });
        }
    };

    const handleToggleStatus = (id) => {
        router.post(route('admin.campaign-templates.toggle', id), {}, {
            preserveScroll: true,
        });
    };

    const handleDelete = (id, title) => {
        Swal.fire({
            title: 'Excluir Template?',
            text: `Tem certeza que deseja remover o template "${title}"?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#EF4444',
            cancelButtonColor: '#6B7280',
            confirmButtonText: 'Sim, excluir',
            cancelButtonText: 'Cancelar',
            didOpen: () => {
                const c = Swal.getContainer();
                if (c) c.style.zIndex = '999999';
            }
        }).then((result) => {
            if (result.isConfirmed) {
                router.delete(route('admin.campaign-templates.destroy', id), {
                    preserveScroll: true,
                });
            }
        });
    };

    const handleFilterChange = (newSearch, newType) => {
        router.get(
            route('admin.campaign-templates.index'),
            { search: newSearch, type: newType },
            { preserveState: true, replace: true }
        );
    };

    const toggleCardPreviewMode = (id, mode) => {
        setCardPreviewModes(prev => ({ ...prev, [id]: mode }));
    };

    // Helper de posicionamento e proporção exata em % da logo no Live Preview (refletindo afastamento de 80px / 1024px = 7.8125%)
    const getLogoPosStylePct = (pos) => {
        const offset = '7.8125%';
        switch (pos) {
            case 'top-left': return { top: offset, left: offset };
            case 'top-center': return { top: offset, left: '50%', transform: 'translateX(-50%)' };
            case 'top-right': return { top: offset, right: offset };
            case 'bottom-left': return { bottom: offset, left: offset };
            case 'bottom-center': return { bottom: offset, left: '50%', transform: 'translateX(-50%)' };
            case 'bottom-right': return { bottom: offset, right: offset };
            default: return { top: offset, left: offset };
        }
    };

    const getLogoWidthPct = (size) => {
        switch (size) {
            case 'small': return '15%';
            case 'large': return '32%';
            case 'medium':
            default: return '22%';
        }
    };

    // Helper de posicionamento e proporção exata em % do QR Code no Live Preview (refletindo moldura 70px, afastamento 28px / 1024px)
    const getQrPosStylePct = (pos, hasUrlBar = true, urlBarHeight = 35) => {
        const qrMarginPct = (28 / 1024) * 100; // 2.734375%
        const urlBarHeightPct = hasUrlBar ? (((urlBarHeight || 35) / 1024) * 100) : 0; // ~3.418%
        const bottomOffsetPct = urlBarHeightPct + qrMarginPct; // ~6.1523%

        const marginStr = `${qrMarginPct}%`;
        const bottomStr = `${bottomOffsetPct}%`;

        switch (pos) {
            case 'top-left': return { top: marginStr, left: marginStr };
            case 'top-center': return { top: marginStr, left: '50%', transform: 'translateX(-50%)' };
            case 'top-right': return { top: marginStr, right: marginStr };
            case 'bottom-left': return { bottom: bottomStr, left: marginStr };
            case 'bottom-right': return { bottom: bottomStr, right: marginStr };
            case 'bottom-center':
            default: return { bottom: bottomStr, left: '50%', transform: 'translateX(-50%)' };
        }
    };

    const getQrCardWidthPct = (size) => {
        switch (size) {
            case 'xsmall': return '6.8359%'; // 70px / 1024px
            case 'small': return '8.789%';   // 90px / 1024px
            case 'large': return '15.625%';  // 160px / 1024px
            case 'medium':
            default: return '10.742%';       // 110px / 1024px
        }
    };

    // Helper de conversão Hex + Opacidade (0-100%) para string CSS RGBA
    const getRgbaColor = (hexColor, opacityPct) => {
        const hex = (hexColor || '#140f19').replace('#', '');
        let r = 20, g = 15, b = 25;
        if (hex.length === 3) {
            r = parseInt(hex[0] + hex[0], 16);
            g = parseInt(hex[1] + hex[1], 16);
            b = parseInt(hex[2] + hex[2], 16);
        } else if (hex.length === 6) {
            r = parseInt(hex.substring(0, 2), 16);
            g = parseInt(hex.substring(2, 4), 16);
            b = parseInt(hex.substring(4, 6), 16);
        }
        const alpha = (opacityPct ?? 85) / 100;
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    };

    // Imagem do preview ativo no modal
    const currentModalBgImage = modalPreviewMode === 'with_char' ? imagePreview : imagePreviewNoChar;
    const currentSelectedLogoPath = LOGO_OPTIONS.find(l => l.id === data.logo_option)?.path;

    return (
        <AuthenticatedLayout user={auth.user}>
            <Head title="Templates de Campanhas IA" />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                    <div>
                        <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2.5">
                            <i className="fas fa-layer-group text-indigo-600" />
                            Templates de Campanhas (IA)
                        </h1>
                        <p className="text-xs text-slate-500 mt-1">
                            Cadastre modelos com e sem personagem por tema com branding, posicionamento de logo, QR Code e prévia ao vivo.
                        </p>
                    </div>

                    <button
                        onClick={handleOpenCreateModal}
                        className="px-5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                        <i className="fas fa-plus" />
                        Novo Template
                    </button>
                </div>

                {/* Filtros */}
                <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="relative w-full sm:w-80">
                        <input
                            type="text"
                            placeholder="Buscar por título ou descrição..."
                            value={searchFilter}
                            onChange={(e) => {
                                setSearchFilter(e.target.value);
                                handleFilterChange(e.target.value, typeFilter);
                            }}
                            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-600"
                        />
                        <i className="fas fa-search absolute left-3 top-2.5 text-slate-400 text-xs" />
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto">
                        <span className="text-xs font-bold text-slate-500 whitespace-nowrap">Tipo:</span>
                        <select
                            value={typeFilter}
                            onChange={(e) => {
                                setTypeFilter(e.target.value);
                                handleFilterChange(searchFilter, e.target.value);
                            }}
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 font-semibold focus:bg-white focus:outline-none focus:border-indigo-600 cursor-pointer"
                        >
                            <option value="all">Todos os Tipos</option>
                            <option value="SONG">Música (SONG)</option>
                            <option value="PROFILE">Perfil (PROFILE)</option>
                        </select>
                    </div>
                </div>

                {/* Grid de Templates */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {templates.data.length === 0 ? (
                        <div className="col-span-full py-16 text-center bg-white rounded-3xl border border-slate-100 p-8">
                            <i className="fas fa-layer-group text-4xl text-slate-300 mb-3 block" />
                            <h3 className="text-base font-bold text-slate-800">Nenhum template encontrado</h3>
                            <p className="text-xs text-slate-500 mt-1">Crie um novo template para disponibilizar aos usuários na geração de artes.</p>
                        </div>
                    ) : (
                        templates.data.map((item) => {
                            const isNoCharMode = cardPreviewModes[item.id] === 'no_char';
                            const currentPreviewUrl = isNoCharMode 
                                ? (item.image_url_without_character || item.image_url) 
                                : item.image_url;

                            const itemLogoPath = LOGO_OPTIONS.find(l => l.id === item.logo_option)?.path;

                            return (
                                <div key={item.id} className="bg-white rounded-3xl border border-slate-100 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                                    <div>
                                        {/* Capa / Preview com Overlay de Logo e QR Code */}
                                        <div className="relative h-52 bg-slate-950 overflow-hidden group">
                                            {currentPreviewUrl ? (
                                                <img src={currentPreviewUrl} alt={item.title} className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-500" />
                                            ) : (
                                                <div className="w-full h-full flex flex-col items-center justify-center text-slate-600 bg-slate-950">
                                                    <i className="fas fa-image text-3xl mb-1" />
                                                    <span className="text-[10px]">Sem imagem de prévia</span>
                                                </div>
                                            )}

                                            {/* Logo overlay na capa do card */}
                                            {itemLogoPath && item.logo_position !== 'none' && item.logo_position !== 'hidden' && (
                                                <div 
                                                    className="absolute pointer-events-none z-10"
                                                    style={{ 
                                                        ...getLogoPosStylePct(item.logo_position || 'top-left'),
                                                        width: getLogoWidthPct(item.logo_size || 'medium'),
                                                        opacity: (item.logo_opacity ?? 100) / 100 
                                                    }}
                                                >
                                                    <img src={itemLogoPath} alt="Logo Plataforma" className="w-full h-auto drop-shadow-md object-contain" />
                                                </div>
                                            )}

                                            {/* QR Code overlay na capa do card */}
                                            <div 
                                                className="absolute bg-white shadow-md border border-slate-200 flex flex-col items-center justify-center pointer-events-none z-10 aspect-square"
                                                style={{
                                                    ...getQrPosStylePct(item.qr_position || 'bottom-center', item.url_position !== 'none', item.url_bar_height || 35),
                                                    width: getQrCardWidthPct(item.qr_size || 'xsmall'),
                                                    borderRadius: '4.28%',
                                                    padding: '0.8%',
                                                }}
                                            >
                                                <i className="fas fa-qrcode text-slate-900 text-[65%]" />
                                            </div>

                                            {/* Barra da URL no rodapé na capa do card */}
                                            {item.url_position !== 'none' && (
                                                <div 
                                                    className="absolute bottom-0 inset-x-0 flex items-center justify-center pointer-events-none z-10 px-1"
                                                    style={{
                                                        height: `${((item.url_bar_height || 35) / 1024) * 100}%`,
                                                        backgroundColor: getRgbaColor(item.url_bar_color, item.url_bar_opacity),
                                                    }}
                                                >
                                                    <span className="text-white text-[8px] sm:text-[9px] font-normal whitespace-nowrap font-['Istok_Web',sans-serif] truncate">
                                                        Acesse: http://compositortop.local:8000/...
                                                    </span>
                                                </div>
                                            )}

                                            <div className="absolute top-3 left-3 flex items-center gap-1.5 z-20">
                                                <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg border shadow-xs ${item.type === 'PROFILE' ? 'bg-purple-600 text-white border-purple-500' : 'bg-indigo-600 text-white border-indigo-500'}`}>
                                                    {item.type === 'PROFILE' ? 'Perfil' : 'Música'}
                                                </span>
                                                <span className="text-[10px] font-mono font-bold px-2 py-1 bg-slate-900/80 text-white backdrop-blur-sm rounded-lg border border-slate-700">
                                                    {item.aspect_ratio || '1:1'}
                                                </span>
                                            </div>

                                            <div className="absolute top-3 right-3 z-20">
                                                <button
                                                    onClick={() => handleToggleStatus(item.id)}
                                                    className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border shadow-xs cursor-pointer transition-all ${item.is_active ? 'bg-emerald-500 text-white border-emerald-400' : 'bg-amber-500 text-white border-amber-400'}`}
                                                >
                                                    {item.is_active ? '● Ativo' : '○ Inativo'}
                                                </button>
                                            </div>

                                            {/* Seletor de visualização Com / Sem Personagem */}
                                            <div className="absolute bottom-3 left-3 right-3 bg-slate-950/80 backdrop-blur-md rounded-xl p-1 flex items-center justify-between gap-1 border border-slate-800 text-[10px] font-bold z-20">
                                                <button
                                                    type="button"
                                                    onClick={() => toggleCardPreviewMode(item.id, 'with_char')}
                                                    className={`flex-1 py-1 px-2 rounded-lg transition-all ${!isNoCharMode ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'}`}
                                                >
                                                    <i className="fas fa-user mr-1 text-[9px]" />
                                                    Com Personagem
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => toggleCardPreviewMode(item.id, 'no_char')}
                                                    className={`flex-1 py-1 px-2 rounded-lg transition-all ${isNoCharMode ? 'bg-purple-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'}`}
                                                >
                                                    <i className="fas fa-shapes mr-1 text-[9px]" />
                                                    Sem Personagem
                                                </button>
                                            </div>
                                        </div>

                                        {/* Conteúdo */}
                                        <div className="p-5 space-y-3">
                                            <h3 className="text-base font-bold text-slate-900 leading-snug">{item.title}</h3>
                                            <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{item.description || 'Sem descrição cadastrada.'}</p>
                                        </div>
                                    </div>

                                    {/* Ações do Card */}
                                    <div className="p-4 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between gap-2">
                                        <button
                                            onClick={() => handleOpenEditModal(item)}
                                            className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-indigo-50 hover:border-indigo-300 text-indigo-900 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                                        >
                                            <i className="fas fa-pen-to-square text-indigo-600" />
                                            Editar Template
                                        </button>

                                        <button
                                            onClick={() => handleDelete(item.id, item.title)}
                                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                                            title="Excluir Template"
                                        >
                                            <i className="fas fa-trash-alt text-xs" />
                                        </button>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>

            {/* MODAL DE CADASTRO / EDIÇÃO DE TEMPLATE COM PREVIEW EM TEMPO REAL E BARRAS COLADAS NAS BORDAS */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[25000] flex items-center justify-center p-3 sm:p-5 bg-slate-900/70 backdrop-blur-md">
                    <div className="bg-white border border-slate-100 rounded-3xl max-w-6xl w-full shadow-2xl text-slate-900 relative max-h-[92vh] flex flex-col overflow-hidden">
                        
                        <ModalHeader
                            title={editingTemplate ? 'Editar Template de Campanha' : 'Novo Template de Campanha'}
                            subtitle="Configure modelos com/sem personagem, aplicação de logo da plataforma, opacidade e preview ao vivo."
                            icon="fas fa-layer-group"
                            onClose={() => setIsModalOpen(false)}
                        />

                        {/* CONTEÚDO DO FORMULÁRIO COM ROLAGEM INTERNA */}
                        <form onSubmit={handleSubmit} onPaste={handlePasteGlobal} className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-8">
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                                
                                {/* COLUNA 1 (7 cols): FORMULÁRIO DE CONFIGURAÇÕES */}
                                <div className="lg:col-span-7 space-y-6">
                                    
                                    {/* 1. Dados Básicos */}
                                    <div className="bg-slate-50/70 p-5 rounded-2xl border border-slate-200/80 space-y-4">
                                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-2 border-b border-slate-200 pb-2">
                                            <i className="fas fa-sliders text-indigo-600" />
                                            1. Informações Básicas & Resolução
                                        </h4>

                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                            <div>
                                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                                                    Título do Template *
                                                </label>
                                                <input
                                                    type="text"
                                                    required
                                                    placeholder="Ex: Palco Sertanejo Neon"
                                                    value={data.title}
                                                    onChange={(e) => setData('title', e.target.value)}
                                                    className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:border-indigo-600 focus:outline-none font-semibold"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                                                    Tipo de Template *
                                                </label>
                                                <select
                                                    value={data.type}
                                                    onChange={(e) => setData('type', e.target.value)}
                                                    className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 font-semibold focus:border-indigo-600 focus:outline-none"
                                                >
                                                    <option value="SONG">Música (SONG)</option>
                                                    <option value="PROFILE">Perfil / Vitrine (PROFILE)</option>
                                                </select>
                                            </div>

                                            <div>
                                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                                                    Resolução Padrão *
                                                </label>
                                                <select
                                                    value={data.aspect_ratio}
                                                    onChange={(e) => setData('aspect_ratio', e.target.value)}
                                                    className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 font-bold focus:border-indigo-600 focus:outline-none"
                                                >
                                                    <option value="1:1">1:1 (Quadrado / Feed)</option>
                                                    <option value="4:5">4:5 (Vertical Feed)</option>
                                                    <option value="9:16">9:16 (Stories / Reels)</option>
                                                    <option value="16:9">16:9 (Horizontal / Web)</option>
                                                </select>
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                                                Descrição Breve do Estilo Visual
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="Ex: Estética moderna de palco com refletores vibrantes..."
                                                value={data.description}
                                                onChange={(e) => setData('description', e.target.value)}
                                                className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                                            />
                                        </div>
                                    </div>

                                    {/* 2. Modelos Visuais (Com / Sem Personagem) */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        {/* COM PERSONAGEM */}
                                        <div className="p-4 rounded-2xl border border-indigo-200 bg-indigo-50/40 space-y-3">
                                            <div className="flex items-center gap-2 border-b border-indigo-100 pb-2">
                                                <div className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs font-bold">
                                                    <i className="fas fa-user" />
                                                </div>
                                                <h5 className="text-xs font-bold text-indigo-950">1. Modelo COM Personagem</h5>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                {imagePreview ? (
                                                    <div className="relative w-14 h-14 rounded-xl overflow-hidden border border-slate-200 bg-slate-900 flex-shrink-0">
                                                        <img src={imagePreview} alt="Com Personagem" className="w-full h-full object-cover" />
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setData('image', null);
                                                                setData('image_url', '');
                                                                setImagePreview(null);
                                                            }}
                                                            className="absolute top-0.5 right-0.5 bg-red-600 text-white rounded-full w-4 h-4 flex items-center justify-center text-[8px]"
                                                        >
                                                            <i className="fas fa-times" />
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <div className="w-14 h-14 rounded-xl border-2 border-dashed border-indigo-200 bg-white flex items-center justify-center text-indigo-400 flex-shrink-0">
                                                        <i className="fas fa-user-circle text-lg" />
                                                    </div>
                                                )}

                                                <div className="flex-1 space-y-1">
                                                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 text-white text-[11px] font-bold rounded-lg cursor-pointer hover:bg-indigo-700 transition-colors">
                                                        <i className="fas fa-upload text-[10px]" />
                                                        {imagePreview ? 'Trocar' : 'Upload Capa'}
                                                        <input type="file" accept="image/*" onChange={handleImageChangeWithChar} className="hidden" />
                                                    </label>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleReadClipboardForField('with_character')}
                                                        className="ml-1 inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-indigo-200 text-indigo-900 text-[11px] font-bold rounded-lg hover:bg-indigo-50 transition-colors"
                                                    >
                                                        <i className="fas fa-paste text-[10px] text-indigo-600" /> Colar
                                                    </button>
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Prompt COM Personagem *</label>
                                                <textarea
                                                    required
                                                    rows={3}
                                                    value={data.prompt_with_character}
                                                    onChange={(e) => setData('prompt_with_character', e.target.value)}
                                                    placeholder="Prompt utilizado quando inclui foto..."
                                                    className="w-full p-2.5 bg-white border border-indigo-200 rounded-xl text-xs font-mono text-slate-900 focus:border-indigo-600 focus:outline-none"
                                                />
                                            </div>
                                        </div>

                                        {/* SEM PERSONAGEM */}
                                        <div className="p-4 rounded-2xl border border-purple-200 bg-purple-50/40 space-y-3">
                                            <div className="flex items-center gap-2 border-b border-purple-100 pb-2">
                                                <div className="w-6 h-6 rounded-lg bg-purple-600 text-white flex items-center justify-center text-xs font-bold">
                                                    <i className="fas fa-shapes" />
                                                </div>
                                                <h5 className="text-xs font-bold text-purple-950">2. Modelo SEM Personagem</h5>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                {imagePreviewNoChar ? (
                                                    <div className="relative w-14 h-14 rounded-xl overflow-hidden border border-slate-200 bg-slate-900 flex-shrink-0">
                                                        <img src={imagePreviewNoChar} alt="Sem Personagem" className="w-full h-full object-cover" />
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setData('image_without_character', null);
                                                                setData('image_url_without_character', '');
                                                                setImagePreviewNoChar(null);
                                                            }}
                                                            className="absolute top-0.5 right-0.5 bg-red-600 text-white rounded-full w-4 h-4 flex items-center justify-center text-[8px]"
                                                        >
                                                            <i className="fas fa-times" />
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <div className="w-14 h-14 rounded-xl border-2 border-dashed border-purple-200 bg-white flex items-center justify-center text-purple-400 flex-shrink-0">
                                                        <i className="fas fa-image text-lg" />
                                                    </div>
                                                )}

                                                <div className="flex-1 space-y-1">
                                                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 text-white text-[11px] font-bold rounded-lg cursor-pointer hover:bg-purple-700 transition-colors">
                                                        <i className="fas fa-upload text-[10px]" />
                                                        {imagePreviewNoChar ? 'Trocar' : 'Upload Capa'}
                                                        <input type="file" accept="image/*" onChange={handleImageChangeNoChar} className="hidden" />
                                                    </label>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleReadClipboardForField('without_character')}
                                                        className="ml-1 inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-purple-200 text-purple-900 text-[11px] font-bold rounded-lg hover:bg-purple-50 transition-colors"
                                                    >
                                                        <i className="fas fa-paste text-[10px] text-purple-600" /> Colar
                                                    </button>
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Prompt SEM Personagem *</label>
                                                <textarea
                                                    required
                                                    rows={3}
                                                    value={data.prompt_without_character}
                                                    onChange={(e) => setData('prompt_without_character', e.target.value)}
                                                    placeholder="Prompt utilizado para composição abstrata..."
                                                    className="w-full p-2.5 bg-white border border-purple-200 rounded-xl text-xs font-mono text-slate-900 focus:border-purple-600 focus:outline-none"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* 3. APLICAÇÃO DA LOGO DA PLATAFORMA & MARCA (AFASTAMENTO 80PX) */}
                                    <div className="bg-slate-50/70 p-5 rounded-2xl border border-slate-200/80 space-y-4">
                                        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                                            <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-2">
                                                <i className="fas fa-copyright text-indigo-600" />
                                                3. Aplicação da Logo da Plataforma
                                            </h4>
                                            <span className="text-[10px] text-indigo-600 font-semibold bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                                                Afastamento: 80px da borda
                                            </span>
                                        </div>

                                        {/* Cards de Opções de Logo */}
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                                                Escolha a Variação da Logo da Marca
                                            </label>
                                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                                {LOGO_OPTIONS.map((logo) => {
                                                    const isSelected = data.logo_option === logo.id;
                                                    return (
                                                        <button
                                                            key={logo.id}
                                                            type="button"
                                                            onClick={() => setData('logo_option', logo.id)}
                                                            className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-between min-h-[70px] ${isSelected ? 'bg-indigo-50 border-indigo-600 text-indigo-950 font-bold shadow-xs' : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'}`}
                                                        >
                                                            {logo.path ? (
                                                                <div className="w-full h-8 flex items-center justify-center p-1 bg-slate-900/90 rounded-lg mb-1">
                                                                    <img src={logo.path} alt={logo.name} className="max-h-full max-w-full object-contain" />
                                                                </div>
                                                            ) : (
                                                                <div className="w-full h-8 flex items-center justify-center bg-slate-100 rounded-lg text-slate-400 text-xs mb-1 font-bold">
                                                                    Sem Logo
                                                                </div>
                                                            )}
                                                            <span className="text-[10px] leading-tight font-semibold truncate w-full">{logo.name}</span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        {/* Opacidade da Logo (Slider) */}
                                        <div className="space-y-1">
                                            <div className="flex items-center justify-between">
                                                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                                                    Opacidade da Logo: <span className="text-indigo-600">{data.logo_opacity}%</span>
                                                </label>
                                                <span className="text-[10px] text-slate-400 font-mono">0% (Invisível) a 100% (Sólido)</span>
                                            </div>
                                            <SmoothRangeSlider
                                                min={0}
                                                max={100}
                                                step={1}
                                                value={data.logo_opacity}
                                                onChange={(val) => setData('logo_opacity', val)}
                                                className="h-2"
                                            />
                                        </div>

                                        {/* Posição e Tamanho da Logo */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                                            <div>
                                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                                    Posição da Logo
                                                </label>
                                                <select
                                                    value={data.logo_position}
                                                    onChange={(e) => setData('logo_position', e.target.value)}
                                                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 font-semibold focus:border-indigo-600 focus:outline-none"
                                                >
                                                    {POSITION_OPTIONS.map((pos) => (
                                                        <option key={pos.id} value={pos.id}>{pos.name}</option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div>
                                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                                    Tamanho da Logo
                                                </label>
                                                <select
                                                    value={data.logo_size}
                                                    onChange={(e) => setData('logo_size', e.target.value)}
                                                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 font-semibold focus:border-indigo-600 focus:outline-none"
                                                >
                                                    {SIZE_OPTIONS.map((s) => (
                                                        <option key={s.id} value={s.id}>{s.name}</option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>
                                    </div>

                                    {/* 4. POSICIONAMENTO DO QR CODE E URL DA CAMPANHA */}
                                    <div className="bg-slate-50/70 p-5 rounded-2xl border border-slate-200/80 space-y-4">
                                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-2 border-b border-slate-200 pb-2">
                                            <i className="fas fa-qrcode text-indigo-600" />
                                            4. Posições do QR Code & URL da Campanha
                                        </h4>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            {/* QR CODE */}
                                            <div className="space-y-3 p-3.5 bg-white rounded-xl border border-slate-200">
                                                <div className="flex items-center justify-between">
                                                    <h6 className="text-[11px] font-bold text-indigo-950 flex items-center gap-1.5">
                                                        <i className="fas fa-qrcode text-indigo-600" /> Bloco do QR Code (1:1)
                                                    </h6>
                                                    <span className="text-[9px] text-slate-400 font-mono">Margem: 68px</span>
                                                </div>

                                                <div>
                                                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Posição do QR Code</label>
                                                    <select
                                                        value={data.qr_position}
                                                        onChange={(e) => setData('qr_position', e.target.value)}
                                                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:border-indigo-600 focus:outline-none"
                                                    >
                                                        {QR_POSITION_OPTIONS.map(p => (
                                                            <option key={p.id} value={p.id}>{p.name}</option>
                                                        ))}
                                                    </select>
                                                </div>

                                                <div>
                                                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Tamanho do QR Code</label>
                                                    <select
                                                        value={data.qr_size}
                                                        onChange={(e) => setData('qr_size', e.target.value)}
                                                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:border-indigo-600 focus:outline-none"
                                                    >
                                                        {QR_SIZE_OPTIONS.map(s => (
                                                            <option key={s.id} value={s.id}>{s.name}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>

                                            {/* URL DA CAMPANHA */}
                                            <div className="space-y-3 p-3.5 bg-white rounded-xl border border-slate-200">
                                                <div className="flex items-center justify-between">
                                                    <h6 className="text-[11px] font-bold text-indigo-950 flex items-center gap-1.5">
                                                        <i className="fas fa-link text-indigo-600" /> URL / Link da Campanha
                                                    </h6>
                                                    <span className="text-[9px] text-slate-400 font-mono">Margem: 36px</span>
                                                </div>

                                                <div>
                                                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Posição da URL</label>
                                                    <select
                                                        value={data.url_position}
                                                        onChange={(e) => setData('url_position', e.target.value)}
                                                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:border-indigo-600 focus:outline-none"
                                                    >
                                                        {URL_POSITION_OPTIONS.map(p => (
                                                            <option key={p.id} value={p.id}>{p.name}</option>
                                                        ))}
                                                    </select>
                                                </div>

                                                <div>
                                                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Tamanho da Fonte da URL</label>
                                                    <select
                                                        value={data.url_font_size}
                                                        onChange={(e) => setData('url_font_size', e.target.value)}
                                                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:border-indigo-600 focus:outline-none"
                                                    >
                                                        {SIZE_OPTIONS.map(s => (
                                                            <option key={s.id} value={s.id}>{s.name}</option>
                                                        ))}
                                                    </select>
                                                </div>

                                                {/* CONTROLES PERSONALIZADOS DA BARRA DA URL NO RODAPÉ */}
                                                <div className="pt-3 border-t border-slate-100 space-y-2.5">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-[10px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1">
                                                            <i className="fas fa-ruler-horizontal text-indigo-600" /> Barra no Rodapé (100%)
                                                        </span>
                                                        <span className="text-[9px] text-slate-400 font-mono">Altura & Cor</span>
                                                    </div>

                                                    <div className="space-y-2">
                                                        {/* Altura da Barra */}
                                                        <div>
                                                            <div className="flex items-center justify-between text-[10px] font-bold text-slate-600 uppercase mb-1">
                                                                <span>Altura da Barra</span>
                                                                <span className="text-indigo-600 font-mono">{data.url_bar_height || 35}px</span>
                                                            </div>
                                                            <SmoothRangeSlider
                                                                min={15}
                                                                max={80}
                                                                step={1}
                                                                value={data.url_bar_height || 35}
                                                                onChange={(val) => setData('url_bar_height', val)}
                                                                className="h-1.5"
                                                            />
                                                        </div>

                                                        {/* Color Picker com Suporte a Transparência / Opacidade */}
                                                        <div className="grid grid-cols-2 gap-2 pt-1">
                                                            <div>
                                                                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Cor do Fundo</label>
                                                                <div className="flex items-center gap-1.5 bg-slate-50 p-1 border border-slate-200 rounded-lg">
                                                                    <input
                                                                        type="color"
                                                                        value={data.url_bar_color || '#140f19'}
                                                                        onChange={(e) => setData('url_bar_color', e.target.value)}
                                                                        className="w-6 h-6 rounded border-0 p-0 cursor-pointer bg-transparent"
                                                                    />
                                                                    <input
                                                                        type="text"
                                                                        value={data.url_bar_color || '#140f19'}
                                                                        onChange={(e) => setData('url_bar_color', e.target.value)}
                                                                        className="w-full bg-transparent border-0 text-[11px] font-mono font-bold text-slate-800 focus:outline-none p-0"
                                                                    />
                                                                </div>
                                                            </div>

                                                            <div>
                                                                <div className="flex items-center justify-between text-[10px] font-bold text-slate-600 uppercase mb-1">
                                                                    <span>Opacidade</span>
                                                                    <span className="text-indigo-600 font-mono">{data.url_bar_opacity ?? 85}%</span>
                                                                </div>
                                                                <SmoothRangeSlider
                                                                    min={0}
                                                                    max={100}
                                                                    step={1}
                                                                    value={data.url_bar_opacity ?? 85}
                                                                    onChange={(val) => setData('url_bar_opacity', val)}
                                                                    className="h-1.5 mt-1.5"
                                                                />
                                                            </div>
                                                        </div>

                                                        {/* Presets Rápidos de Cores */}
                                                        <div className="flex items-center gap-1.5 pt-1">
                                                            <span className="text-[9px] text-slate-400 font-semibold">Presets:</span>
                                                            {['#140f19', '#000000', '#0f172a', '#1e1b4b', '#022c22', '#450a0a'].map(c => (
                                                                <button
                                                                    key={c}
                                                                    type="button"
                                                                    onClick={() => setData('url_bar_color', c)}
                                                                    className={`w-4 h-4 rounded-full border border-slate-300 transition-transform ${data.url_bar_color === c ? 'scale-125 ring-2 ring-indigo-500' : 'hover:scale-110'}`}
                                                                    style={{ backgroundColor: c }}
                                                                />
                                                            ))}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Checkbox Ativo */}
                                    <div className="flex items-center gap-2 pt-1">
                                        <input
                                            type="checkbox"
                                            id="is_active"
                                            checked={data.is_active}
                                            onChange={(e) => setData('is_active', e.target.checked)}
                                            className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                                        />
                                        <label htmlFor="is_active" className="text-xs font-bold text-slate-800 cursor-pointer">
                                            Template Ativo (Disponível para seleção nas campanhas)
                                        </label>
                                    </div>
                                </div>

                                {/* COLUNA 2 (5 cols): PREVIEW EM TEMPO REAL AO VIVO (CANVAS DINÂMICO FIDEDIGNO) */}
                                <div className="lg:col-span-5 sticky top-6 bg-slate-900 p-5 rounded-3xl text-white space-y-4 shadow-xl border border-slate-800">
                                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                                        <h4 className="text-xs font-black uppercase tracking-wider text-indigo-400 flex items-center gap-2">
                                            <i className="fas fa-eye" />
                                            Preview em Tempo Real
                                        </h4>

                                        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-[10px] font-bold">
                                            <button
                                                type="button"
                                                onClick={() => setModalPreviewMode('with_char')}
                                                className={`px-2.5 py-1 rounded-lg transition-all ${modalPreviewMode === 'with_char' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'}`}
                                            >
                                                Com Personagem
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setModalPreviewMode('no_char')}
                                                className={`px-2.5 py-1 rounded-lg transition-all ${modalPreviewMode === 'no_char' ? 'bg-purple-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'}`}
                                            >
                                                Sem Personagem
                                            </button>
                                        </div>
                                    </div>

                                    {/* CANVAS DO LIVE PREVIEW FIDEDIGNO */}
                                    <div className="w-full flex items-center justify-center bg-slate-950 p-2 rounded-2xl overflow-hidden border border-slate-800 shadow-inner min-h-[360px]">
                                        <div 
                                            className={`relative w-full max-w-[320px] rounded-2xl overflow-hidden shadow-2xl transition-all duration-300 border border-slate-700/80 bg-slate-900 ${
                                                data.aspect_ratio === '9:16' ? 'aspect-[9/16] max-h-[420px]' : 
                                                data.aspect_ratio === '4:5' ? 'aspect-[4/5] max-h-[400px]' : 
                                                data.aspect_ratio === '16:9' ? 'aspect-[16/9] max-h-[260px]' : 
                                                'aspect-square max-h-[340px]'
                                            }`}
                                        >
                                            {/* Imagem de Fundo (Upload ou Mock Visual) */}
                                            {currentModalBgImage ? (
                                                <img src={currentModalBgImage} alt="Preview Background" className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full bg-gradient-to-tr from-slate-950 via-indigo-950 to-purple-950 flex flex-col items-center justify-center p-6 text-center">
                                                    <i className="fas fa-wand-magic-sparkles text-3xl text-indigo-400/60 mb-2 animate-pulse" />
                                                    <span className="text-[11px] font-bold text-indigo-200">Simulação de Fundo IA</span>
                                                    <span className="text-[9px] text-slate-400 mt-1">
                                                        {modalPreviewMode === 'with_char' ? 'Modelo COM foto do artista' : 'Modelo SEM foto (Abstrato)'}
                                                    </span>
                                                </div>
                                            )}

                                            {/* 1. OVERLAY LOGO DA PLATAFORMA (PROPORCIONAL EM %) */}
                                            {currentSelectedLogoPath && data.logo_position !== 'none' && data.logo_position !== 'hidden' && (
                                                <div 
                                                    className="absolute pointer-events-none transition-all duration-300 z-10"
                                                    style={{ 
                                                        ...getLogoPosStylePct(data.logo_position),
                                                        width: getLogoWidthPct(data.logo_size),
                                                        opacity: (data.logo_opacity ?? 100) / 100 
                                                    }}
                                                >
                                                    <img src={currentSelectedLogoPath} alt="Logo Plataforma" className="w-full h-auto drop-shadow-lg object-contain" />
                                                </div>
                                            )}

                                            {/* 2. OVERLAY DO QR CODE (MOLDURA BRANCA 70PX / 3PX CANTO ARREDONDADO EM % FIDEDIGNO) */}
                                            <div 
                                                className="absolute bg-white shadow-2xl border border-slate-200 flex flex-col items-center justify-center pointer-events-none transition-all duration-300 z-10 aspect-square"
                                                style={{
                                                    ...getQrPosStylePct(data.qr_position, data.url_position !== 'none', data.url_bar_height || 35),
                                                    width: getQrCardWidthPct(data.qr_size),
                                                    borderRadius: '4.28%',
                                                    padding: '0.8%',
                                                }}
                                            >
                                                <i className="fas fa-qrcode text-slate-900 text-[65%]" />
                                            </div>

                                            {/* 3. BARRA INFERIOR DA URL DA CAMPANHA (100% LARGURA X ALTURA EM % FIDEDIGNO E FONTE ISTOK WEB) */}
                                            {data.url_position !== 'none' && (
                                                <div 
                                                    className="absolute bottom-0 inset-x-0 flex items-center justify-center pointer-events-none z-10 border-t border-white/10 px-1 transition-all duration-300"
                                                    style={{
                                                        height: `${((data.url_bar_height || 35) / 1024) * 100}%`,
                                                        backgroundColor: getRgbaColor(data.url_bar_color, data.url_bar_opacity),
                                                    }}
                                                >
                                                    <span 
                                                        className="text-white font-normal tracking-tight whitespace-nowrap font-['Istok_Web',sans-serif] leading-none"
                                                        style={{ fontSize: 'min(14px, max(7px, 1.595%))' }}
                                                    >
                                                        Acesse: http://compositortop.local:8000/p/nethone-carvalho-26
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Legenda dos Parâmetros no Preview */}
                                    <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-400 bg-slate-950 p-3 rounded-2xl border border-slate-800/80">
                                        <div>
                                            <span className="text-slate-500 block">Marca Selecionada:</span>
                                            <strong className="text-indigo-300 font-semibold truncate block">
                                                {LOGO_OPTIONS.find(l => l.id === data.logo_option)?.name || 'Opção selecionada'}
                                            </strong>
                                        </div>
                                        <div>
                                            <span className="text-slate-500 block">Opacidade Logo:</span>
                                            <strong className="text-indigo-300 font-semibold block">{data.logo_opacity}%</strong>
                                        </div>
                                        <div>
                                            <span className="text-slate-500 block">Posição QR Code:</span>
                                            <strong className="text-indigo-300 font-semibold block">{data.qr_position}</strong>
                                        </div>
                                        <div>
                                            <span className="text-slate-500 block">Posição URL:</span>
                                            <strong className="text-indigo-300 font-semibold block">{data.url_position}</strong>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </form>

                        {/* BARRA DE BOTÕES DE AÇÃO - COLADA NA BORDA INFERIOR DO MODAL */}
                        <div className="flex items-center justify-end gap-3 p-4 sm:p-6 border-t border-slate-100 bg-white z-30 flex-shrink-0 rounded-b-3xl">
                            <button
                                type="button"
                                onClick={() => setIsModalOpen(false)}
                                className="px-5 py-2.5 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-semibold transition-all cursor-pointer"
                            >
                                Cancelar
                            </button>
                            <button
                                type="submit"
                                onClick={handleSubmit}
                                disabled={processing}
                                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-extrabold shadow-md transition-all cursor-pointer flex items-center gap-2 disabled:opacity-50"
                            >
                                <i className="fas fa-save" />
                                {processing ? 'Salvando...' : 'Salvar Template'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
