import React, { useState, useMemo, useEffect } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm, Link } from '@inertiajs/react';
import { Save, Plus, Trash2, Settings, Settings2, ChevronDown, ChevronRight, Folder, Search, X, ChevronsUpDown, ChevronsDownUp } from 'lucide-react';

export default function SettingsIndex({ auth, settings, availableGroups = [] }) {
    const { data, setData, put, processing, errors } = useForm({
        settings: settings.length > 0 ? settings : [{ id: null, system: 'Geral', key: '', value: '', description: '' }]
    });

    const [collapsedGroups, setCollapsedGroups] = useState({});
    const [searchQuery, setSearchQuery] = useState('');

    // Close all groups by default
    useEffect(() => {
        const initialCollapsed = {};
        data.settings.forEach(setting => {
            const groupSlug = (setting.system || 'Geral').toLowerCase();
            initialCollapsed[groupSlug] = true;
        });
        setCollapsedGroups(initialCollapsed);
    }, []);

    const addSetting = () => {
        setData('settings', [...data.settings, { id: null, system: 'Geral', key: '', value: '', description: '' }]);
    };

    const removeSetting = (index) => {
        const newSettings = [...data.settings];
        newSettings.splice(index, 1);
        setData('settings', newSettings);
    };

    const handleSettingChange = (index, field, value) => {
        const newSettings = [...data.settings];
        newSettings[index][field] = value;
        setData('settings', newSettings);
    };

    const submit = (e) => {
        e.preventDefault();
        put(route('admin.settings.update'), {
            preserveScroll: true,
        });
    };

    const toggleGroup = (groupSlug) => {
        setCollapsedGroups(prev => ({ ...prev, [groupSlug]: !prev[groupSlug] }));
    };

    const getGroupName = (slug) => {
        if (!slug) return 'Geral';
        const group = availableGroups.find(g => g.slug === slug || g.slug === slug.toLowerCase());
        return group ? group.name : (slug === 'Geral' || slug === 'geral' ? 'Geral' : slug);
    };

    // Group settings by system slug & filter by search
    const groupedSettings = useMemo(() => {
        const groups = {};
        const query = searchQuery.trim().toLowerCase();

        data.settings.forEach((setting, index) => {
            const rawSystem = setting.system || 'geral';
            const groupSlug = rawSystem.toLowerCase();
            const groupName = getGroupName(groupSlug).toLowerCase();
            const keyStr = (setting.key || '').toLowerCase();
            const descStr = (setting.description || '').toLowerCase();
            const valStr = (setting.value || '').toLowerCase();

            // Check if matches search
            if (query) {
                const matches = keyStr.includes(query) || 
                                descStr.includes(query) || 
                                valStr.includes(query) || 
                                groupName.includes(query) || 
                                groupSlug.includes(query);
                if (!matches) return;
            }
            
            if (!groups[groupSlug]) {
                groups[groupSlug] = [];
            }
            groups[groupSlug].push({ ...setting, originalIndex: index });
        });
        
        // Sort groups alphabetically by name, but keep 'Geral' first if it exists
        const sortedGroups = {};
        const keys = Object.keys(groups).sort((a, b) => {
            if (a === 'geral') return -1;
            if (b === 'geral') return 1;
            return getGroupName(a).localeCompare(getGroupName(b));
        });
        
        keys.forEach(key => {
            sortedGroups[key] = groups[key];
        });
        
        return sortedGroups;
    }, [data.settings, availableGroups, searchQuery]);

    const totalFilteredCount = useMemo(() => {
        return Object.values(groupedSettings).reduce((acc, items) => acc + items.length, 0);
    }, [groupedSettings]);

    const expandAll = () => {
        const allOpen = {};
        Object.keys(groupedSettings).forEach(slug => {
            allOpen[slug] = false;
        });
        setCollapsedGroups(allOpen);
    };

    const collapseAll = () => {
        const allClosed = {};
        Object.keys(groupedSettings).forEach(slug => {
            allClosed[slug] = true;
        });
        setCollapsedGroups(allClosed);
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={false}
        >
            <Head title="Parâmetros Globais" />

            <div className="space-y-6">
                {/* Cabeçalho Unificado e Fixo (Sticky) de Parâmetros Globais */}
                <div 
                    className="sticky top-[64px] sm:top-[75px] z-20 pt-3 pb-5 -mt-4 mb-6 space-y-4 -mx-4 px-4 sm:-mx-10 sm:px-10"
                    style={{
                        backgroundColor: 'rgb(248 250 252)',
                        borderBottomLeftRadius: '30px',
                        borderBottomRightRadius: '30px',
                        border: 'none',
                        outline: 'none',
                        boxShadow: 'none'
                    }}
                >
                    {/* Linha 1: Título, Subtítulo e Botões de Ação */}
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div className="min-w-0">
                            <h1 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight flex items-center gap-3 mb-1">
                                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0 shadow-sm">
                                    <Settings className="w-5 h-5 text-indigo-600" />
                                </div>
                                <span className="truncate">Parâmetros Globais</span>
                            </h1>
                            <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px] pl-0 sm:pl-12">
                                Gerencie parâmetros globais da plataforma organizados por áreas.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-end shrink-0">
                            <Link
                                href={route('admin.setting-groups.index')}
                                className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-white border border-slate-200 rounded-2xl font-bold text-xs text-slate-700 hover:bg-slate-50 shadow-sm transition-all active:scale-95"
                            >
                                <Folder className="w-4 h-4 text-indigo-500" />
                                Gerenciar Grupos
                            </Link>
                            <button
                                type="button"
                                onClick={addSetting}
                                className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 border border-transparent rounded-2xl font-bold text-xs text-slate-700 shadow-sm transition-all active:scale-95 cursor-pointer"
                            >
                                <Plus className="w-4 h-4" />
                                Nova Variável
                            </button>
                            <button
                                type="button"
                                onClick={submit}
                                disabled={processing}
                                className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg shadow-indigo-600/20 active:scale-95 transition-all disabled:opacity-50 cursor-pointer whitespace-nowrap"
                            >
                                <Save className="w-4 h-4" />
                                {processing ? 'Salvando...' : 'Salvar Alterações'}
                            </button>
                        </div>
                    </div>

                    {/* Linha 2: Barra de Pesquisa e Ações Rápidas (Expandir/Recolher) */}
                    <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
                        <div className="relative w-full sm:max-w-md">
                            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                                <Search className="w-4 h-4" />
                            </div>
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    if (e.target.value.trim()) {
                                        // Se está pesquisando, auto-expande os grupos
                                        const allOpen = {};
                                        Object.keys(groupedSettings).forEach(slug => {
                                            allOpen[slug] = false;
                                        });
                                        setCollapsedGroups(allOpen);
                                    }
                                }}
                                placeholder="Buscar parâmetro por chave ou descrição..."
                                className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery('')}
                                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                                    title="Limpar busca"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                        </div>

                        <div className="flex items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-end">
                            <span className="text-xs font-bold text-slate-400">
                                {totalFilteredCount} {totalFilteredCount === 1 ? 'parâmetro' : 'parâmetros'}
                            </span>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={expandAll}
                                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95 shadow-sm"
                                    title="Expandir todos os grupos"
                                >
                                    <ChevronsUpDown className="w-3.5 h-3.5 text-indigo-500" />
                                    Expandir Todos
                                </button>
                                <button
                                    type="button"
                                    onClick={collapseAll}
                                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95 shadow-sm"
                                    title="Recolher todos os grupos"
                                >
                                    <ChevronsDownUp className="w-3.5 h-3.5 text-slate-500" />
                                    Recolher Todos
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <form onSubmit={submit}>
                    <div className="space-y-6 mb-8">
                        {Object.entries(groupedSettings).map(([groupSlug, items]) => {
                            const isCollapsed = searchQuery.trim() ? false : Boolean(collapsedGroups[groupSlug]);
                            const groupName = getGroupName(groupSlug);

                            return (
                                <div key={groupSlug} className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-sm">
                                            {/* Group Header */}
                                            <div
                                                onClick={() => toggleGroup(groupSlug)}
                                                className={`w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-slate-100 transition-all border-b border-slate-200 cursor-pointer select-none active:bg-slate-200/40 ${isCollapsed ? 'rounded-2xl border-transparent' : 'rounded-t-2xl'}`}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center">
                                                        <Folder className="w-4 h-4" />
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <h4 className="font-bold text-slate-800 text-left">
                                                            {groupName} <span className="text-slate-400 font-medium text-sm ml-2">({items.length} {items.length === 1 ? 'parâmetro' : 'parâmetros'})</span>
                                                        </h4>
                                                    </div>
                                                </div>
                                                <div className="text-slate-400">
                                                    {isCollapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                                                </div>
                                            </div>
                                            
                                            {/* Group Items */}
                                            {!isCollapsed && (
                                                <div className="p-4 space-y-4 bg-slate-50/50">
                                                    {items.map((setting) => (
                                                        <div key={setting.originalIndex} className="flex flex-col gap-4 p-5 rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 hover:shadow-md transition-all">
                                                            
                                                            {/* Linha 1: Área / Grupo, Chave (Key), Valor (Value) e Ação de Remoção */}
                                                            <div className="flex flex-col md:flex-row items-stretch md:items-end gap-4">
                                                                <div className="w-full md:w-1/4">
                                                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Área / Grupo</label>
                                                                    <select
                                                                        value={(setting.system || 'geral').toLowerCase()}
                                                                        onChange={(e) => handleSettingChange(setting.originalIndex, 'system', e.target.value)}
                                                                        className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white cursor-pointer"
                                                                    >
                                                                        {availableGroups.map(group => (
                                                                            <option key={group.slug} value={group.slug}>{group.name}</option>
                                                                        ))}
                                                                        {!availableGroups.find(g => g.slug === (setting.system || 'geral').toLowerCase()) && setting.system && (
                                                                            <option value={(setting.system || 'geral').toLowerCase()}>{setting.system} (Pendente)</option>
                                                                        )}
                                                                    </select>
                                                                </div>
                                                                
                                                                <div className="w-full md:flex-1">
                                                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Chave (Key)</label>
                                                                    <input
                                                                        type="text"
                                                                        value={setting.key}
                                                                        onChange={(e) => handleSettingChange(setting.originalIndex, 'key', e.target.value)}
                                                                        className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white font-mono"
                                                                        placeholder="ex: TAXA_SAQUE"
                                                                        required
                                                                    />
                                                                </div>
                                                                
                                                                <div className="w-full md:w-1/3">
                                                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Valor (Value)</label>
                                                                    <input
                                                                        type="text"
                                                                        value={setting.value || ''}
                                                                        onChange={(e) => handleSettingChange(setting.originalIndex, 'value', e.target.value)}
                                                                        className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                                        placeholder="ex: 5.00"
                                                                    />
                                                                </div>
                                                                
                                                                <div className="self-end md:self-auto flex items-center">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => removeSetting(setting.originalIndex)}
                                                                        className="p-3 text-rose-400 hover:text-white hover:bg-rose-500 rounded-2xl transition-all border border-slate-200 hover:border-rose-500"
                                                                        title="Remover parâmetro"
                                                                    >
                                                                        <Trash2 className="w-5 h-5" />
                                                                    </button>
                                                                </div>
                                                            </div>
                                                            
                                                            {/* Linha 2: Descrição (Textarea) */}
                                                            <div className="w-full">
                                                                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Descrição</label>
                                                                <textarea
                                                                    rows={2}
                                                                    value={setting.description || ''}
                                                                    onChange={(e) => handleSettingChange(setting.originalIndex, 'description', e.target.value)}
                                                                    className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-sm font-medium text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white resize-y"
                                                                    placeholder="Opcional: explique detalhadamente a finalidade deste parâmetro..."
                                                                />
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}

                                {Object.keys(groupedSettings).length === 0 && data.settings.length > 0 && (
                                    <div className="text-center py-16 bg-white rounded-3xl border border-slate-100 shadow-sm p-8 space-y-3">
                                        <div className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center mx-auto">
                                            <Search className="w-6 h-6" />
                                        </div>
                                        <h4 className="text-base font-bold text-slate-800">Nenhum parâmetro encontrado</h4>
                                        <p className="text-xs text-slate-400 max-w-md mx-auto">
                                            Não encontramos nenhum parâmetro com o termo <span className="font-mono text-slate-700 font-bold">"{searchQuery}"</span> na chave ou descrição.
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() => setSearchQuery('')}
                                            className="mt-2 px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-xl text-xs font-bold transition-all cursor-pointer"
                                        >
                                            Limpar busca
                                        </button>
                                    </div>
                                )}
                                
                                {data.settings.length === 0 && (
                                    <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-300">
                                        <Settings2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                                        <p className="text-slate-500 font-medium">Nenhum parâmetro cadastrado.</p>
                                        <button
                                            type="button"
                                            onClick={addSetting}
                                            className="mt-4 inline-flex items-center gap-2 text-indigo-600 font-bold hover:text-indigo-800"
                                        >
                                            <Plus className="w-4 h-4" />
                                            Criar o primeiro
                                        </button>
                                    </div>
                                )}
                            </div>

                            {data.settings.length > 5 && (
                                <div className="flex flex-col sm:flex-row items-center justify-between pt-6 border-t border-slate-100 gap-4">
                                    <button
                                        type="button"
                                        onClick={addSetting}
                                        className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 border border-transparent rounded-xl font-bold text-sm text-slate-700 hover:bg-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2 transition ease-in-out duration-150"
                                    >
                                        <Plus className="w-4 h-4" />
                                        Nova Variável
                                    </button>
    
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="inline-flex items-center gap-2 px-6 py-2.5 bg-indigo-600 border border-transparent rounded-xl font-bold text-sm text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition ease-in-out duration-150 disabled:opacity-50"
                                    >
                                        <Save className="w-4 h-4" />
                                        {processing ? 'Salvando...' : 'Salvar Alterações'}
                                    </button>
                                </div>
                            )}
                        </form>
            </div>
        </AuthenticatedLayout>
    );
}
