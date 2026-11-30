import React, { useState } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ModalHeader from '@/components/ModalHeader';
import Swal from 'sweetalert2';

const PRESET_ICONS = [
    { class: 'fas fa-coins', label: 'Moedas' },
    { class: 'fas fa-crown', label: 'Coroa' },
    { class: 'fas fa-gem', label: 'Gema' },
    { class: 'fas fa-clapperboard', label: 'Claquete' },
    { class: 'fas fa-film', label: 'Filme' },
    { class: 'fas fa-video', label: 'Vídeo' },
    { class: 'fas fa-star', label: 'Estrela' },
    { class: 'fas fa-bolt', label: 'Raio' },
    { class: 'fas fa-fire', label: 'Fogo' },
    { class: 'fas fa-award', label: 'Medalha' },
    { class: 'fas fa-rocket', label: 'Foguete' },
    { class: 'fas fa-wallet', label: 'Carteira' },
];

export default function CreditPackagesIndex({ auth, packages = [], filters = {}, kpis = {} }) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingPackage, setEditingPackage] = useState(null);
    const [search, setSearch] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'all');

    const { data, setData, post, put, processing, errors, reset } = useForm({
        name: '',
        credits: 10,
        price: 10.00,
        description: '',
        icon: 'fas fa-coins',
        order: 1,
        active: true,
    });

    const openCreateModal = () => {
        setEditingPackage(null);
        reset();
        const maxOrder = packages.length > 0 ? Math.max(...packages.map(p => p.order || 0)) : 0;
        setData({
            name: '',
            credits: 50,
            price: 30.00,
            description: 'Recursos desbloqueados\nGerações de alta qualidade\nSuporte prioritário',
            icon: 'fas fa-coins',
            order: maxOrder + 1,
            active: true,
        });
        setIsModalOpen(true);
    };

    const openEditModal = (pkg) => {
        setEditingPackage(pkg);
        setData({
            name: pkg.name || '',
            credits: pkg.credits || 0,
            price: parseFloat(pkg.price) || 0,
            description: pkg.description || '',
            icon: pkg.icon || 'fas fa-coins',
            order: pkg.order || 0,
            active: Boolean(pkg.active),
        });
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingPackage(null);
        reset();
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (editingPackage) {
            put(route('admin.credit-packages.update', editingPackage.id), {
                onSuccess: () => {
                    closeModal();
                    Swal.fire({
                        title: 'Sucesso!',
                        text: 'Pacote de créditos atualizado com sucesso.',
                        icon: 'success',
                        timer: 2000,
                        showConfirmButton: false,
                    });
                },
            });
        } else {
            post(route('admin.credit-packages.store'), {
                onSuccess: () => {
                    closeModal();
                    Swal.fire({
                        title: 'Sucesso!',
                        text: 'Pacote de créditos cadastrado com sucesso.',
                        icon: 'success',
                        timer: 2000,
                        showConfirmButton: false,
                    });
                },
            });
        }
    };

    const handleToggle = (pkg) => {
        router.post(route('admin.credit-packages.toggle', pkg.id), {}, {
            preserveScroll: true,
            onSuccess: () => {
                Swal.fire({
                    title: pkg.active ? 'Desativado!' : 'Ativado!',
                    text: `O pacote foi ${pkg.active ? 'desativado' : 'ativado'} com sucesso.`,
                    icon: 'success',
                    timer: 1500,
                    showConfirmButton: false,
                });
            },
        });
    };

    const handleDelete = (pkg) => {
        Swal.fire({
            title: 'Excluir Pacote?',
            text: `Tem certeza que deseja excluir o pacote "${pkg.name}"?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, excluir',
            cancelButtonText: 'Cancelar',
        }).then((result) => {
            if (result.isConfirmed) {
                router.delete(route('admin.credit-packages.destroy', pkg.id), {
                    preserveScroll: true,
                    onSuccess: () => {
                        Swal.fire({
                            title: 'Excluído!',
                            text: 'O pacote foi removido com sucesso.',
                            icon: 'success',
                            timer: 1500,
                            showConfirmButton: false,
                        });
                    },
                });
            }
        });
    };

    // Filtros em memória
    const filteredPackages = packages.filter((pkg) => {
        const matchesSearch = !search || 
            pkg.name.toLowerCase().includes(search.toLowerCase()) ||
            (pkg.description && pkg.description.toLowerCase().includes(search.toLowerCase())) ||
            pkg.credits.toString().includes(search) ||
            pkg.price.toString().includes(search);

        const matchesStatus = 
            statusFilter === 'all' ? true :
            statusFilter === 'active' ? pkg.active :
            !pkg.active;

        return matchesSearch && matchesStatus;
    });

    const unitPrice = data.credits > 0 ? (Number(data.price || 0) / Number(data.credits)).toFixed(2) : '0.00';

    return (
        <AuthenticatedLayout
            user={auth.user}
            header="Gestão de Pacotes"
            headerSubtitle="Cadastre e gerencie os pacotes de créditos e valores para recarga."
            headerActions={
                <button
                    onClick={openCreateModal}
                    className="px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-indigo-600/20 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                    <i className="fas fa-plus text-xs"></i>
                    <span>Novo Pacote</span>
                </button>
            }
        >
            <Head title="Gestão de Pacotes de Crédito" />

            <div className="space-y-6 animate-fadeIn">
                {/* KPIS */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-xs flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center text-xl shrink-0">
                            <i className="fas fa-cubes"></i>
                        </div>
                        <div>
                            <span className="block text-[10px] font-black uppercase tracking-widest text-slate-400">Total de Pacotes</span>
                            <span className="text-2xl font-black text-slate-800">{kpis.total || 0}</span>
                        </div>
                    </div>

                    <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-xs flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl shrink-0">
                            <i className="fas fa-check-circle"></i>
                        </div>
                        <div>
                            <span className="block text-[10px] font-black uppercase tracking-widest text-slate-400">Pacotes Ativos</span>
                            <span className="text-2xl font-black text-emerald-600">{kpis.active || 0}</span>
                        </div>
                    </div>

                    <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-xs flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center text-xl shrink-0">
                            <i className="fas fa-tag"></i>
                        </div>
                        <div>
                            <span className="block text-[10px] font-black uppercase tracking-widest text-slate-400">Menor Valor</span>
                            <span className="text-2xl font-black text-amber-500 font-mono">
                                R$ {Number(kpis.min_price || 0).toFixed(2)}
                            </span>
                        </div>
                    </div>

                    <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-xs flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center text-xl shrink-0">
                            <i className="fas fa-crown"></i>
                        </div>
                        <div>
                            <span className="block text-[10px] font-black uppercase tracking-widest text-slate-400">Maior Pacote</span>
                            <span className="text-2xl font-black text-purple-600">{kpis.max_credits || 0} cr</span>
                        </div>
                    </div>
                </div>

                {/* FILTROS */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-xs">
                    <div className="relative flex-1 max-w-md">
                        <i className="fas fa-search absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Buscar por nome, créditos ou preço..."
                            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200/70 rounded-xl text-xs font-bold text-slate-800 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                    </div>

                    <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200/70 shrink-0">
                        <button
                            type="button"
                            onClick={() => setStatusFilter('all')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                                statusFilter === 'all'
                                    ? 'bg-white text-slate-800 shadow-xs'
                                    : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            Todos ({packages.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setStatusFilter('active')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                                statusFilter === 'active'
                                    ? 'bg-emerald-500 text-white shadow-xs'
                                    : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            Ativos ({packages.filter(p => p.active).length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setStatusFilter('inactive')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                                statusFilter === 'inactive'
                                    ? 'bg-slate-700 text-white shadow-xs'
                                    : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            Inativos ({packages.filter(p => !p.active).length})
                        </button>
                    </div>
                </div>

                {/* GRID DE PACOTES */}
                {filteredPackages.length === 0 ? (
                    <div className="bg-white rounded-3xl border border-slate-100 p-12 text-center text-slate-400 space-y-3">
                        <i className="fas fa-coins text-4xl text-slate-300"></i>
                        <h3 className="text-base font-black text-slate-700">Nenhum pacote encontrado</h3>
                        <p className="text-xs text-slate-400 max-w-sm mx-auto">
                            {search || statusFilter !== 'all' 
                                ? 'Tente alterar os termos da busca ou os filtros aplicados.' 
                                : 'Comece cadastrando o primeiro pacote de créditos para os usuários.'}
                        </p>
                        <button
                            onClick={openCreateModal}
                            className="mt-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-black inline-flex items-center gap-2 cursor-pointer"
                        >
                            <i className="fas fa-plus"></i> Novo Pacote
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredPackages.map((pkg) => {
                            const perCredit = pkg.credits > 0 ? (parseFloat(pkg.price) / pkg.credits).toFixed(2) : '0.00';
                            const lines = (pkg.description ? pkg.description.split('\n') : []).filter(Boolean);

                            return (
                                <div
                                    key={pkg.id}
                                    className={`relative bg-white border-2 rounded-[36px] p-6 sm:p-7 transition-all flex flex-col justify-between group shadow-sm hover:shadow-xl ${
                                        pkg.active 
                                            ? 'border-slate-100 hover:border-indigo-300' 
                                            : 'border-slate-200 bg-slate-50/60 opacity-75'
                                    }`}
                                >
                                    {/* Top badges */}
                                    <div className="flex items-center justify-between gap-2 mb-4">
                                        <span className="px-2.5 py-1 rounded-xl text-[10px] font-black font-mono tracking-wider bg-slate-100 text-slate-500 border border-slate-200/60">
                                            #{pkg.order} Ordem
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => handleToggle(pkg)}
                                            className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                                                pkg.active 
                                                    ? 'bg-emerald-50 text-emerald-600 border border-emerald-200/60 hover:bg-emerald-100' 
                                                    : 'bg-slate-200 text-slate-600 border border-slate-300 hover:bg-slate-300'
                                            }`}
                                            title="Clique para alternar o status"
                                        >
                                            <i className={`fas ${pkg.active ? 'fa-check' : 'fa-ban'} mr-1`}></i>
                                            {pkg.active ? 'Ativo' : 'Inativo'}
                                        </button>
                                    </div>

                                    {/* Center info */}
                                    <div className="text-center my-2 space-y-3">
                                        <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-500 border border-amber-100 flex items-center justify-center text-3xl mx-auto shadow-xs group-hover:scale-110 transition-transform">
                                            <i className={pkg.icon || 'fas fa-coins'}></i>
                                        </div>

                                        <div>
                                            <h3 className="text-lg font-black text-slate-800">{pkg.name}</h3>
                                            <span className="inline-block px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-50 text-amber-600 border border-amber-100 mt-1">
                                                {pkg.credits} Créditos
                                            </span>
                                        </div>

                                        <div className="text-3xl font-black text-slate-900 font-mono">
                                            <span className="text-sm mr-1 text-slate-400 font-sans">R$</span>
                                            {Number(pkg.price).toFixed(2)}
                                        </div>

                                        <span className="text-[10px] font-bold text-slate-400 font-mono block">
                                            ~ R$ {perCredit} / crédito
                                        </span>

                                        {/* Description lines */}
                                        <div className="pt-2 border-t border-slate-100 text-left min-h-[70px]">
                                            <ul className="space-y-1.5">
                                                {lines.map((line, i) => (
                                                    <li key={i} className="flex items-center gap-2 text-[11px] font-bold text-slate-600 leading-tight">
                                                        <i className="fas fa-check-circle text-emerald-500 text-[11px] shrink-0"></i>
                                                        <span className="truncate">{line}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>

                                    {/* Action Buttons */}
                                    <div className="pt-4 border-t border-slate-100 flex items-center gap-2 mt-4">
                                        <button
                                            type="button"
                                            onClick={() => openEditModal(pkg)}
                                            className="flex-1 py-2.5 rounded-xl bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 text-xs font-black uppercase tracking-wider border border-slate-200 hover:border-indigo-200 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                                        >
                                            <i className="fas fa-pen text-[10px]"></i>
                                            <span>Editar</span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => handleDelete(pkg)}
                                            className="w-10 h-10 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-500 hover:text-white border border-rose-100 transition-all flex items-center justify-center text-xs shrink-0 cursor-pointer"
                                            title="Excluir Pacote"
                                        >
                                            <i className="fas fa-trash-alt"></i>
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* MODAL DE CRIAÇÃO / EDIÇÃO */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={closeModal}></div>
                    <div className="relative bg-white w-full max-w-3xl max-h-[92vh] overflow-hidden rounded-[32px] shadow-2xl animate-in fade-in zoom-in-95 duration-200 flex flex-col">
                        <ModalHeader
                            title={editingPackage ? 'Editar Pacote de Créditos' : 'Novo Pacote de Créditos'}
                            subtitle="Configure a quantidade de créditos, valor em Reais e benefícios inclusos."
                            icon="fas fa-coins"
                            iconBgColor="bg-amber-50"
                            iconTextColor="text-amber-500"
                            iconBorderColor="border-amber-100/60"
                            onClose={closeModal}
                        />

                        <form onSubmit={handleSubmit} className="p-6 sm:p-8 overflow-y-auto flex-1 custom-scrollbar space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                                {/* FORM COLUMNS */}
                                <div className="md:col-span-7 space-y-4">
                                    {/* Nome do Pacote */}
                                    <div>
                                        <label className="block text-[11px] font-black uppercase tracking-wider text-slate-700 mb-1">
                                            Nome do Pacote <span className="text-rose-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            value={data.name}
                                            onChange={(e) => setData('name', e.target.value)}
                                            placeholder="Ex: 100 Créditos"
                                            required
                                            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500"
                                        />
                                        {errors.name && <p className="text-rose-500 text-[10px] mt-1 font-bold">{errors.name}</p>}
                                    </div>

                                    {/* Créditos e Preço */}
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-700 mb-1">
                                                Qtd. Créditos <span className="text-rose-500">*</span>
                                            </label>
                                            <input
                                                type="number"
                                                min="1"
                                                value={data.credits}
                                                onChange={(e) => setData('credits', parseInt(e.target.value) || 0)}
                                                required
                                                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500"
                                            />
                                            {errors.credits && <p className="text-rose-500 text-[10px] mt-1 font-bold">{errors.credits}</p>}
                                        </div>

                                        <div>
                                            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-700 mb-1">
                                                Preço (R$) <span className="text-rose-500">*</span>
                                            </label>
                                            <input
                                                type="number"
                                                step="0.01"
                                                min="0.01"
                                                value={data.price}
                                                onChange={(e) => setData('price', parseFloat(e.target.value) || 0)}
                                                required
                                                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500"
                                            />
                                            {errors.price && <p className="text-rose-500 text-[10px] mt-1 font-bold">{errors.price}</p>}
                                        </div>
                                    </div>

                                    {/* Ordem & Ativo */}
                                    <div className="grid grid-cols-2 gap-3 items-center">
                                        <div>
                                            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-700 mb-1">
                                                Ordem de Exibição
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                value={data.order}
                                                onChange={(e) => setData('order', parseInt(e.target.value) || 0)}
                                                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500"
                                            />
                                        </div>

                                        <div className="pt-4">
                                            <label className="flex items-center gap-3 cursor-pointer select-none">
                                                <input
                                                    type="checkbox"
                                                    checked={data.active}
                                                    onChange={(e) => setData('active', e.target.checked)}
                                                    className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500 border-slate-300"
                                                />
                                                <span className="text-xs font-black text-slate-700">Pacote Ativo</span>
                                            </label>
                                        </div>
                                    </div>

                                    {/* Ícone */}
                                    <div>
                                        <label className="block text-[11px] font-black uppercase tracking-wider text-slate-700 mb-1.5">
                                            Ícone do Pacote
                                        </label>
                                        <div className="flex flex-wrap gap-2 mb-2">
                                            {PRESET_ICONS.map((ico) => (
                                                <button
                                                    key={ico.class}
                                                    type="button"
                                                    onClick={() => setData('icon', ico.class)}
                                                    className={`w-9 h-9 rounded-xl border flex items-center justify-center text-sm transition-all cursor-pointer ${
                                                        data.icon === ico.class
                                                            ? 'bg-amber-500 text-white border-amber-500 shadow-sm scale-105'
                                                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-amber-400 hover:text-amber-500'
                                                    }`}
                                                    title={ico.label}
                                                >
                                                    <i className={ico.class}></i>
                                                </button>
                                            ))}
                                        </div>
                                        <input
                                            type="text"
                                            value={data.icon}
                                            onChange={(e) => setData('icon', e.target.value)}
                                            placeholder="Ex: fas fa-coins"
                                            className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500"
                                        />
                                    </div>

                                    {/* Descrição / Benefícios */}
                                    <div>
                                        <label className="block text-[11px] font-black uppercase tracking-wider text-slate-700 mb-1">
                                            Benefícios / Descrição (1 por linha)
                                        </label>
                                        <textarea
                                            rows={3}
                                            value={data.description}
                                            onChange={(e) => setData('description', e.target.value)}
                                            placeholder="Ex: Todos os recursos desbloqueados&#10;Gerar 3 vídeos em alta qualidade"
                                            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                                        ></textarea>
                                        <p className="text-[10px] text-slate-400 mt-0.5">Cada linha quebrada será renderizada com um ícone de confirmação no card.</p>
                                    </div>
                                </div>

                                {/* PREVIEW COLUMN */}
                                <div className="md:col-span-5 flex flex-col items-center justify-center p-4 bg-slate-50 rounded-3xl border border-slate-200/80">
                                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4">
                                        Pré-visualização no Modal
                                    </span>

                                    <div className="bg-white border-2 border-emerald-500 rounded-[32px] p-6 text-center w-full max-w-[260px] shadow-lg shadow-emerald-500/10 flex flex-col items-center relative">
                                        <div className="mb-3">
                                            <i className={`${data.icon || 'fas fa-coins'} text-3xl text-emerald-500`}></i>
                                        </div>

                                        <h4 className="text-slate-800 font-black text-lg mb-1">{data.name || 'Nome do Pacote'}</h4>
                                        <span className="text-[10px] font-black uppercase tracking-wider text-amber-500 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-100 mb-2">
                                            {data.credits || 0} Créditos
                                        </span>

                                        <div className="text-3xl font-black text-amber-500 mb-4 font-mono">
                                            <span className="text-sm mr-1 text-slate-400 font-sans">R$</span>
                                            {Number(data.price || 0).toFixed(0)}
                                        </div>

                                        <div className="w-full space-y-2 mb-4 text-left">
                                            {(data.description ? data.description.split('\n') : []).filter(Boolean).map((line, i) => (
                                                <div key={i} className="flex items-center gap-1.5 text-[10px] font-bold text-slate-600">
                                                    <i className="fas fa-check-circle text-emerald-500 text-[10px] shrink-0"></i>
                                                    <span className="truncate">{line}</span>
                                                </div>
                                            ))}
                                        </div>

                                        <div className="w-full py-2.5 rounded-full bg-emerald-500 text-white font-black text-[10px] uppercase tracking-widest text-center shadow-xs">
                                            Comprar Agora
                                        </div>

                                        <span className="text-[9px] font-bold text-slate-400 font-mono mt-2">
                                            ~ R$ {unitPrice} / crédito
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* FOOTER ACTIONS */}
                            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-slate-600 hover:bg-slate-100 transition-all cursor-pointer"
                                >
                                    Cancelar
                                </button>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider shadow-md shadow-indigo-600/20 active:scale-95 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                                >
                                    {processing ? (
                                        <>
                                            <i className="fas fa-spinner fa-spin text-xs"></i>
                                            <span>Salvando...</span>
                                        </>
                                    ) : (
                                        <>
                                            <i className="fas fa-save text-xs"></i>
                                            <span>{editingPackage ? 'Atualizar Pacote' : 'Salvar Pacote'}</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
