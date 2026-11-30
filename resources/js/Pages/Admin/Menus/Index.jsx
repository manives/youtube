import React, { useState, useRef, useEffect } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ModalHeader from '@/components/ModalHeader';
import {
    Plus, 
    MoreVertical, 
    Edit2, 
    Trash2,
    List,
    Folder,
    Link as LinkIcon
} from 'lucide-react';
import Swal from 'sweetalert2';

export default function MenusIndex({ menus, roles, availableRoutes = [], auth }) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingMenu, setEditingMenu] = useState(null);
    const [activeDropdownId, setActiveDropdownId] = useState(null);
    const dropdownBtnRefs = useRef({});
    
    // Dropdown fields
    const [routeSearch, setRouteSearch] = useState('');
    const [isRouteDropdownOpen, setIsRouteDropdownOpen] = useState(false);
    const routeDropdownRef = useRef(null);

    // Icon Dropdown fields
    const [iconSearch, setIconSearch] = useState('');
    const [isIconDropdownOpen, setIsIconDropdownOpen] = useState(false);
    const [visibleIconCount, setVisibleIconCount] = useState(100);
    const iconDropdownRef = useRef(null);

    const [allIcons, setAllIcons] = useState([]);

    useEffect(() => {
        const loadAndFilterIcons = (rawList) => {
            const container = document.createElement('div');
            container.style.position = 'absolute';
            container.style.visibility = 'hidden';
            container.style.pointerEvents = 'none';
            document.body.appendChild(container);

            const validIcons = [];
            
            for (let i = 0; i < rawList.length; i++) {
                const cleanClass = rawList[i].replace('fa-classic ', '');
                
                const iElem = document.createElement('i');
                iElem.className = cleanClass;
                container.appendChild(iElem);
                
                const content = window.getComputedStyle(iElem, '::before').content;
                if (content && content !== 'none' && content !== '""' && content !== '') {
                    validIcons.push(cleanClass);
                }
                
                container.removeChild(iElem);
            }
            
            document.body.removeChild(container);
            setAllIcons(validIcons);
        };

        if (window.FontAwesomeIcons) {
            const fullList = [
                ...(window.FontAwesomeIcons.solid || []),
                ...(window.FontAwesomeIcons.regular || []),
                ...(window.FontAwesomeIcons.brands || [])
            ];
            // To prevent blocking the UI, we wrap it in a setTimeout
            setTimeout(() => loadAndFilterIcons(fullList), 0);
        } else {
            const script = document.createElement('script');
            script.src = '/js/fontawesome-icons.js';
            script.onload = () => {
                if (window.FontAwesomeIcons) {
                    const fullList = [
                        ...(window.FontAwesomeIcons.solid || []),
                        ...(window.FontAwesomeIcons.regular || []),
                        ...(window.FontAwesomeIcons.brands || [])
                    ];
                    setTimeout(() => loadAndFilterIcons(fullList), 0);
                }
            };
            document.body.appendChild(script);
        }
    }, []);

    const { data, setData, post, put, delete: destroy, reset, errors, clearErrors } = useForm({
        label: '',
        icon: '',
        img_icon: '',
        img_full_logo: '',
        url: '',
        order: 0,
        parent_id: '',
        is_active: true,
        type: 'link', // 'group' ou 'link'
        roles: [],
        use_as_page_title: false,
        page_subtitle: '',
    });

    useEffect(() => {
        if (!activeDropdownId) return;
        const handleClickOutside = (e) => {
            const btn = dropdownBtnRefs.current[activeDropdownId];
            if (btn && !btn.contains(e.target)) {
                setActiveDropdownId(null);
            }
        };
        document.addEventListener('click', handleClickOutside);
        return () => document.removeEventListener('click', handleClickOutside);
    }, [activeDropdownId]);

    useEffect(() => {
        const handleRouteDropdownOutside = (e) => {
            if (routeDropdownRef.current && !routeDropdownRef.current.contains(e.target)) {
                setIsRouteDropdownOpen(false);
            }
            if (iconDropdownRef.current && !iconDropdownRef.current.contains(e.target)) {
                setIsIconDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleRouteDropdownOutside);
        return () => document.removeEventListener('mousedown', handleRouteDropdownOutside);
    }, []);

    const filteredRoutes = availableRoutes.filter(r => 
        r.toLowerCase().includes(routeSearch.toLowerCase())
    );

    const normalizedSearch = iconSearch.toLowerCase().replace(/^(fas|far|fab|fa-solid|fa-regular|fa-brands|fa-)\s+/, '').replace(/^fa-/, '').replace(/-/g, ' ').trim();

    const filteredIcons = allIcons.filter(i => 
        i.toLowerCase().includes(iconSearch.toLowerCase()) || 
        i.replace('fa-classic ', '').replace('fa-solid ', '').replace('fa-regular ', '').replace('fa-brands ', '').replace('fa-', '').replace(/-/g, ' ').includes(normalizedSearch)
    );

    const paginatedIcons = filteredIcons.slice(0, visibleIconCount);

    const handleIconScroll = (e) => {
        const { scrollTop, clientHeight, scrollHeight } = e.target;
        if (scrollHeight - scrollTop <= clientHeight + 50) {
            setVisibleIconCount(prev => prev + 100);
        }
    };

    const [iconType, setIconType] = useState('fontawesome');

    const openCreateModal = () => {
        clearErrors();
        reset();
        setIconType('fontawesome');
        setEditingMenu(null);
        setIsModalOpen(true);
    };

    const handleEdit = (menu) => {
        setActiveDropdownId(null);
        clearErrors();
        setEditingMenu(menu);
        setIconType(menu.img_icon ? 'image' : 'fontawesome');
        setData({
            label: menu.label,
            icon: menu.icon || '',
            img_icon: menu.img_icon || '',
            img_full_logo: menu.img_full_logo || '',
            url: menu.url || '',
            order: menu.order,
            parent_id: menu.parent_id || '',
            is_active: menu.is_active,
            type: menu.type || 'link',
            roles: menu.roles || [],
            use_as_page_title: menu.use_as_page_title || false,
            page_subtitle: menu.page_subtitle || '',
        });
        setIsModalOpen(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (editingMenu) {
            put(route('admin.menus.update', editingMenu.id), {
                onSuccess: () => { 
                    setIsModalOpen(false);
                    Swal.fire('Sucesso', 'Menu atualizado com sucesso!', 'success');
                },
            });
        } else {
            post(route('admin.menus.store'), {
                onSuccess: () => { 
                    setIsModalOpen(false);
                    Swal.fire('Sucesso', 'Menu criado com sucesso!', 'success');
                },
            });
        }
    };

    const handleDelete = (menu) => {
        setActiveDropdownId(null);
        Swal.fire({
            title: 'Remover Menu',
            text: `Deseja realmente remover o menu "${menu.label}"?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sim, excluir',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#d33',
            reverseButtons: true
        }).then((result) => {
            if (result.isConfirmed) {
                destroy(route('admin.menus.destroy', menu.id), {
                    onSuccess: () => Swal.fire('Removido!', 'O menu foi excluído.', 'success')
                });
            }
        });
    };

    const toggleRole = (roleSlug) => {
        const currentRoles = data.roles || [];
        if (currentRoles.includes(roleSlug)) {
            setData('roles', currentRoles.filter(r => r !== roleSlug));
        } else {
            setData('roles', [...currentRoles, roleSlug]);
        }
    };

    // Apenas agrupadores podem ser pais
    const parentOptions = menus.filter(m => m.type === 'group' && (!editingMenu || m.id !== editingMenu.id));

    const getRoleName = (roleSlug) => {
        const role = roles.find(r => r.slug === roleSlug);
        return role ? (role.name || role.slug) : roleSlug;
    };

    const renderMenuRow = (menu, isChild = false) => (
        <tr key={menu.id} className={`border-b border-slate-50 hover:bg-slate-50/50 transition-colors group ${isChild ? 'bg-slate-50/30' : ''}`}>
            <td className={`py-4 px-6 ${isChild ? 'pl-14' : ''}`}>
                <div className="flex items-center gap-2">
                    {isChild && <div className="w-4 border-b-2 border-l-2 border-slate-300 h-4 rounded-bl -mt-4 mr-1"></div>}
                    {menu.type === 'group' ? (
                        <Folder className="w-5 h-5 text-indigo-500" />
                    ) : (
                        <LinkIcon className="w-5 h-5 text-slate-400" />
                    )}
                    <span className={`text-sm font-bold ${menu.type === 'group' ? 'text-indigo-900' : 'text-slate-800'}`}>
                        {menu.label}
                    </span>
                    <span className={`ml-2 text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${menu.type === 'group' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500'}`}>
                        {menu.type === 'group' ? 'Agrupador' : 'Link'}
                    </span>
                    {menu.type === 'group' && (
                        <span 
                            className="inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200/80 shadow-xs"
                            title={`${menu.children?.length || 0} ${menu.children?.length === 1 ? 'item de menu associado' : 'itens de menu associados'}`}
                        >
                            <List className="w-3 h-3 text-slate-400" />
                            <span>{menu.children?.length || 0} {menu.children?.length === 1 ? 'item' : 'itens'}</span>
                        </span>
                    )}
                </div>
            </td>
            <td className="py-4 px-6">
                <span className="text-sm text-slate-500 font-medium">{menu.url || '-'}</span>
            </td>
            <td className="py-4 px-6">
                <div className="flex items-center gap-2 text-slate-500">
                    {menu.img_icon ? (
                        <div className="flex items-center gap-2">
                            <img src={menu.img_icon} alt={menu.label} className={`${menu.url?.includes('top-rimas') ? 'h-[18px]' : 'h-6'} w-auto max-w-[36px] object-contain`} title={menu.img_icon} />
                            {menu.img_full_logo && (
                                <img src={menu.img_full_logo} alt={menu.label} className={`${menu.url?.includes('top-rimas') ? 'h-[18px]' : 'h-6'} w-auto max-w-[90px] object-contain`} title={menu.img_full_logo} />
                            )}
                        </div>
                    ) : menu.icon ? (
                        <i className={`${menu.icon} text-lg`}></i>
                    ) : '-'}
                </div>
            </td>
            <td className="py-4 px-6">
                <div className="flex flex-wrap gap-1">
                    {menu.roles && menu.roles.length > 0 ? menu.roles.map(r => (
                        <span key={r} title={getRoleName(r)} className="inline-flex px-2.5 py-1 bg-indigo-50 text-indigo-600 rounded-lg text-[10px] font-bold uppercase tracking-wider cursor-help">
                            {r}
                        </span>
                    )) : <span className="text-xs text-slate-400 italic">Sem perfis</span>}
                </div>
            </td>
            <td className="py-4 px-6 text-right">
                <div className="relative inline-block text-left" ref={el => dropdownBtnRefs.current[menu.id] = el}>
                    <button 
                        onClick={(e) => {
                            e.stopPropagation();
                            setActiveDropdownId(activeDropdownId === menu.id ? null : menu.id);
                        }}
                        className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
                    >
                        <MoreVertical className="w-5 h-5" />
                    </button>

                    {activeDropdownId === menu.id && (
                        <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-slate-100 z-50 py-2">
                            <button 
                                onClick={() => handleEdit(menu)}
                                className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2 font-medium"
                            >
                                <Edit2 className="w-4 h-4 text-slate-400" />
                                Editar Menu
                            </button>
                            
                            <button 
                                onClick={() => handleDelete(menu)}
                                className="w-full text-left px-4 py-2 text-sm text-rose-600 hover:bg-rose-50 flex items-center gap-2 font-medium"
                            >
                                <Trash2 className="w-4 h-4 text-rose-400" />
                                Excluir Menu
                            </button>
                        </div>
                    )}
                </div>
            </td>
        </tr>
    );

    return (
        <AuthenticatedLayout 
            user={auth.user} 
            header="Gerenciamento de Menus"
            headerActions={
                <button 
                    onClick={openCreateModal}
                    className="bg-[#4f3af6] hover:bg-[#3d2db8] text-white font-bold py-2.5 px-6 rounded-xl flex items-center justify-center gap-2 shadow-[0_4px_12px_rgba(79,58,246,0.25)] hover:shadow-[0_6px_16px_rgba(79,58,246,0.35)] active:scale-95 transition-all"
                >
                    <Plus className="w-5 h-5" />
                    Novo Menu
                </button>
            }
        >
            <Head title="Menus" />

            <div className="text-slate-700 font-sans">
                <div className="space-y-6">

                    {/* Data Table */}
                    <div className="bg-white rounded-[24px] border border-slate-100 shadow-sm overflow-visible relative">
                        <div className="overflow-x-auto pb-32">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-slate-50/50 border-b border-slate-100">
                                        <th className="py-4 px-6 text-xs font-black text-slate-400 uppercase tracking-widest">Menu</th>
                                        <th className="py-4 px-6 text-xs font-black text-slate-400 uppercase tracking-widest">Link (URL)</th>
                                        <th className="py-4 px-6 text-xs font-black text-slate-400 uppercase tracking-widest">Ícone</th>
                                        <th className="py-4 px-6 text-xs font-black text-slate-400 uppercase tracking-widest">Perfis (Roles)</th>
                                        <th className="py-4 px-6 text-xs font-black text-slate-400 uppercase tracking-widest text-right">Ações</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {menus.length === 0 ? (
                                        <tr>
                                            <td colSpan="5" className="py-12 text-center text-slate-500">
                                                <List className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                                                <p className="font-medium">Nenhum menu configurado.</p>
                                            </td>
                                        </tr>
                                    ) : (
                                        menus.map(menu => (
                                            <React.Fragment key={menu.id}>
                                                {renderMenuRow(menu, false)}
                                                {menu.children && menu.children.length > 0 && menu.children.map(child => renderMenuRow(child, true))}
                                            </React.Fragment>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal Novo/Editar Menu */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
                    <div className="relative bg-white rounded-[32px] overflow-hidden shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col transform transition-all">
                        <ModalHeader
                            title={editingMenu ? 'Editar Menu' : 'Novo Menu'}
                            subtitle="Configure seu link ou agrupador expansível."
                            icon={List}
                            onClose={() => setIsModalOpen(false)}
                        />
                        
                        <div className="px-8 py-6 overflow-y-auto">
                            <form onSubmit={handleSubmit} className="space-y-6">
                                
                                {/* Tipo de Menu */}
                                <div className="flex gap-4">
                                    <label className={`flex-1 flex items-center justify-center gap-2 p-4 rounded-2xl border-2 cursor-pointer transition-all ${data.type === 'link' ? 'border-indigo-600 bg-indigo-50/50 text-indigo-700 font-bold' : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}>
                                        <input type="radio" name="type" value="link" checked={data.type === 'link'} onChange={() => setData('type', 'link')} className="hidden" />
                                        <LinkIcon className="w-5 h-5" />
                                        Link Simples
                                    </label>
                                    <label className={`flex-1 flex items-center justify-center gap-2 p-4 rounded-2xl border-2 cursor-pointer transition-all ${data.type === 'group' ? 'border-indigo-600 bg-indigo-50/50 text-indigo-700 font-bold' : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}>
                                        <input type="radio" name="type" value="group" checked={data.type === 'group'} onChange={() => {
                                            setData(data => ({...data, type: 'group', parent_id: '', url: ''}));
                                        }} className="hidden" />
                                        <Folder className="w-5 h-5" />
                                        Agrupador de Seção
                                    </label>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className={data.type === 'link' ? 'col-span-1' : 'col-span-2'}>
                                        <label className="block text-sm font-bold text-slate-700 mb-2">Label do Menu</label>
                                        <input 
                                            type="text" 
                                            value={data.label}
                                            onChange={e => setData('label', e.target.value)}
                                            className="w-full border border-slate-200 rounded-2xl px-5 py-3 text-sm font-medium focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all placeholder-slate-300 bg-slate-50 focus:bg-white"
                                            placeholder={data.type === 'group' ? 'Ex: WORKSPACE' : 'Ex: Minhas Músicas'}
                                            required
                                        />
                                        {errors.label && <span className="text-rose-500 text-xs font-bold mt-1 block">{errors.label}</span>}
                                    </div>

                                    {data.type === 'link' && (
                                        <div>
                                            <label className="block text-sm font-bold text-slate-700 mb-2">Agrupador Pai (Opcional)</label>
                                            <select 
                                                value={data.parent_id}
                                                onChange={e => setData('parent_id', e.target.value)}
                                                className="w-full border border-slate-200 rounded-2xl px-5 py-3 text-sm font-medium focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-slate-50 focus:bg-white"
                                            >
                                                <option value="">Nenhum (Raiz)</option>
                                                {parentOptions.map(m => (
                                                    <option key={m.id} value={m.id}>{m.label}</option>
                                                ))}
                                            </select>
                                        </div>
                                    )}

                                    {data.type === 'link' && (
                                        <div className="flex flex-col gap-4 col-span-1 md:col-span-2">
                                            <div>
                                                <label className="block text-sm font-bold text-slate-700 mb-2">Tipo de Ícone</label>
                                                <div className="flex gap-4">
                                                    <label className="flex items-center gap-2 cursor-pointer">
                                                        <input 
                                                            type="radio" 
                                                            name="iconType" 
                                                            value="fontawesome" 
                                                            checked={iconType === 'fontawesome'} 
                                                            onChange={() => setIconType('fontawesome')}
                                                            className="text-indigo-600 focus:ring-indigo-500"
                                                        />
                                                        <span className="text-sm font-medium text-slate-600">FontAwesome</span>
                                                    </label>
                                                    <label className="flex items-center gap-2 cursor-pointer">
                                                        <input 
                                                            type="radio" 
                                                            name="iconType" 
                                                            value="image" 
                                                            checked={iconType === 'image'} 
                                                            onChange={() => {
                                                                setIconType('image');
                                                                setData('icon', ''); // clear fontawesome icon if switching to image
                                                            }}
                                                            className="text-indigo-600 focus:ring-indigo-500"
                                                        />
                                                        <span className="text-sm font-medium text-slate-600">Imagem / SVG</span>
                                                    </label>
                                                </div>
                                            </div>

                                            {iconType === 'fontawesome' ? (
                                                <div className="relative" ref={iconDropdownRef}>
                                                    <label className="block text-sm font-bold text-slate-700 mb-2">Ícone (FontAwesome)</label>
                                                    <div className="relative flex items-center">
                                                        <div className="absolute left-4 text-slate-400">
                                                            <i className={data.icon || 'fas fa-icons'} />
                                                        </div>
                                                        <input 
                                                            type="text" 
                                                            value={isIconDropdownOpen ? iconSearch : data.icon}
                                                            onChange={e => {
                                                                setIconSearch(e.target.value);
                                                                setData('icon', e.target.value);
                                                                setVisibleIconCount(100);
                                                                setIsIconDropdownOpen(true);
                                                            }}
                                                            onFocus={() => {
                                                                setIconSearch(data.icon || '');
                                                                setIsIconDropdownOpen(true);
                                                            }}
                                                            className="w-full border border-slate-200 rounded-2xl pl-11 pr-5 py-3 text-sm font-medium focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all placeholder-slate-300 bg-slate-50 focus:bg-white"
                                                            placeholder="Pesquise ou digite o ícone. Ex: fas fa-music"
                                                            autoComplete="off"
                                                        />
                                                        {isIconDropdownOpen && (
                                                            <div 
                                                                className="absolute z-50 w-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-xl max-h-64 overflow-y-auto top-full"
                                                                onScroll={handleIconScroll}
                                                            >
                                                                {paginatedIcons.length > 0 ? (
                                                                    <div className="grid grid-cols-5 sm:grid-cols-8 gap-2 p-3">
                                                                        {paginatedIcons.map((icon, idx) => (
                                                                            <div 
                                                                                key={idx}
                                                                                onClick={() => {
                                                                                    setData('icon', icon);
                                                                                    setIconSearch(icon);
                                                                                    setIsIconDropdownOpen(false);
                                                                                }}
                                                                                className={`flex flex-col items-center justify-center p-3 rounded-xl transition-all cursor-pointer ${data.icon === icon ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-50 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600'}`}
                                                                                title={icon}
                                                                            >
                                                                                <i className={`${icon} text-lg`} />
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                ) : (
                                                                    <div className="px-5 py-4 text-sm text-slate-500 text-center font-medium">Nenhum ícone encontrado. Você pode digitar a classe manualmente.</div>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    <div>
                                                        <label className="block text-sm font-bold text-slate-700 mb-2">Caminho Ícone / SVG</label>
                                                        <input 
                                                            type="text" 
                                                            value={data.img_icon || ''}
                                                            onChange={e => setData('img_icon', e.target.value)}
                                                            className="w-full border border-slate-200 rounded-2xl px-5 py-3 text-sm font-medium focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all placeholder-slate-300 bg-slate-50 focus:bg-white"
                                                            placeholder="Ex: /images/icon.svg"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-sm font-bold text-slate-700 mb-2">Caminho Logo Completa (Opcional)</label>
                                                        <input 
                                                            type="text" 
                                                            value={data.img_full_logo || ''}
                                                            onChange={e => setData('img_full_logo', e.target.value)}
                                                            className="w-full border border-slate-200 rounded-2xl px-5 py-3 text-sm font-medium focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all placeholder-slate-300 bg-slate-50 focus:bg-white"
                                                            placeholder="Ex: /images/logo.svg"
                                                        />
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {data.type === 'link' && (
                                        <div className="relative col-span-1 md:col-span-2" ref={routeDropdownRef}>
                                            <label className="block text-sm font-bold text-slate-700 mb-2">URL (Caminho Relativo)</label>
                                            <div className="relative">
                                                <input 
                                                    type="text" 
                                                    value={isRouteDropdownOpen ? routeSearch : data.url}
                                                    onChange={e => {
                                                        setRouteSearch(e.target.value);
                                                        setIsRouteDropdownOpen(true);
                                                    }}
                                                    onFocus={() => {
                                                        setRouteSearch(data.url || '');
                                                        setIsRouteDropdownOpen(true);
                                                    }}
                                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3 text-sm font-medium focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all placeholder-slate-300 bg-slate-50 focus:bg-white"
                                                    placeholder="Pesquise ou digite a rota. Ex: /escritorio-virtual"
                                                    autoComplete="off"
                                                />
                                                {isRouteDropdownOpen && (
                                                    <div className="absolute z-50 w-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-xl max-h-60 overflow-y-auto">
                                                        {filteredRoutes.length > 0 ? (
                                                            filteredRoutes.map((route, idx) => (
                                                                <div 
                                                                    key={idx}
                                                                    onClick={() => {
                                                                        setData('url', route);
                                                                        setRouteSearch(route);
                                                                        setIsRouteDropdownOpen(false);
                                                                    }}
                                                                    className={`px-5 py-3 text-sm transition-colors cursor-pointer border-b border-slate-50 last:border-0 ${data.url === route ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-700 hover:bg-slate-50 font-medium'}`}
                                                                >
                                                                    {route}
                                                                </div>
                                                            ))
                                                        ) : (
                                                            <div className="px-5 py-4 text-sm text-slate-500 text-center font-medium">Nenhuma rota encontrada</div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                    
                                    <div className="col-span-2 bg-slate-50 border border-slate-200 rounded-2xl p-5 mt-2">
                                        <label className="flex items-center gap-3 cursor-pointer">
                                            <div className="relative flex items-center">
                                                <input 
                                                    type="checkbox" 
                                                    checked={data.use_as_page_title}
                                                    onChange={e => setData('use_as_page_title', e.target.checked)}
                                                    className="w-5 h-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600 transition-all cursor-pointer"
                                                />
                                            </div>
                                            <span className="text-sm font-bold text-slate-700">Deseja utilizar menu como título da página?</span>
                                        </label>
                                        
                                        {data.use_as_page_title && (
                                            <div className="mt-4 pt-4 border-t border-slate-200 animate-in fade-in slide-in-from-top-2 duration-300">
                                                <label className="block text-sm font-bold text-slate-700 mb-2">Subtítulo da Página (Opcional)</label>
                                                <input 
                                                    type="text" 
                                                    value={data.page_subtitle || ''}
                                                    onChange={e => setData('page_subtitle', e.target.value)}
                                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3 text-sm font-medium focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all placeholder-slate-300 bg-white"
                                                    placeholder="Ex: MATRIZ DE CONFORMIDADE CONTRATUAL"
                                                />
                                            </div>
                                        )}
                                    </div>

                                    <div className="col-span-2">
                                        <div className="flex items-center justify-between mb-3">
                                            <label className="block text-sm font-bold text-slate-700">Perfis com Acesso</label>
                                            <div className="flex items-center gap-2">
                                                <button 
                                                    type="button" 
                                                    onClick={() => setData('roles', roles.map(r => r.slug))}
                                                    className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors bg-indigo-50 px-2 py-1 rounded"
                                                >
                                                    Selecionar Todos
                                                </button>
                                                <button 
                                                    type="button" 
                                                    onClick={() => setData('roles', roles.filter(r => !(data.roles || []).includes(r.slug)).map(r => r.slug))}
                                                    className="text-xs font-bold text-slate-500 hover:text-slate-700 transition-colors bg-slate-100 px-2 py-1 rounded"
                                                >
                                                    Inverter Seleção
                                                </button>
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                            {roles.map(role => (
                                                <label 
                                                    key={role.slug} 
                                                    className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                                                        data.roles.includes(role.slug) 
                                                        ? 'bg-indigo-50/50 border-indigo-200 shadow-sm' 
                                                        : 'bg-white border-slate-200 hover:border-slate-300'
                                                    }`}
                                                >
                                                    <input 
                                                        type="checkbox" 
                                                        checked={data.roles.includes(role.slug)}
                                                        onChange={() => toggleRole(role.slug)}
                                                        className="w-5 h-5 flex-shrink-0 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500/20"
                                                    />
                                                    <div>
                                                        <div className="text-sm font-bold text-slate-800">{role.name}</div>
                                                        <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">{role.slug}</div>
                                                    </div>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                                
                                <div className="flex items-center justify-end gap-3 pt-6 border-t border-slate-100 mt-6">
                                    <button 
                                        type="button" 
                                        onClick={() => setIsModalOpen(false)}
                                        className="px-6 py-3 rounded-2xl font-bold text-slate-600 hover:bg-slate-100 transition-colors"
                                    >
                                        Cancelar
                                    </button>
                                    <button 
                                        type="submit" 
                                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-8 rounded-2xl shadow-lg shadow-indigo-600/20 active:scale-95 transition-all"
                                    >
                                        {editingMenu ? 'Salvar Alterações' : 'Criar Menu'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
