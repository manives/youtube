import React, { useState, useEffect } from 'react';
import { Head, useForm, router, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import axios from 'axios';
import Swal from 'sweetalert2';

export default function Broadcast({ auth, roles = [], stats = {}, history = {} }) {
    const [previewAudience, setPreviewAudience] = useState({
        user_count: stats.total_users || 0,
        push_devices_count: stats.total_push_devices || 0,
    });
    const [loadingPreview, setLoadingPreview] = useState(false);

    const { data, setData, post, processing, reset, errors } = useForm({
        title: '',
        message: '',
        target_roles: ['all'],
        category: 'Novidades',
        priority: 'medium',
        action_url: '/escritorio-virtual/notificacoes',
        send_web_push: true,
        send_platform_inbox: true,
    });

    // Atualiza estimativa de alcance em tempo real quando os perfis mudam
    useEffect(() => {
        const fetchPreview = async () => {
            setLoadingPreview(true);
            try {
                const res = await axios.post('/admin/notificacoes/broadcast/preview', {
                    target_roles: data.target_roles,
                });
                if (res.data?.success) {
                    setPreviewAudience({
                        user_count: res.data.user_count,
                        push_devices_count: res.data.push_devices_count,
                    });
                }
            } catch (err) {
                console.error('Erro ao buscar estimativa de público:', err);
            } finally {
                setLoadingPreview(false);
            }
        };

        const timer = setTimeout(fetchPreview, 300);
        return () => clearTimeout(timer);
    }, [data.target_roles]);

    const handleToggleRole = (slug) => {
        if (slug === 'all') {
            setData('target_roles', ['all']);
            return;
        }

        let current = data.target_roles.filter(r => r !== 'all');
        if (current.includes(slug)) {
            current = current.filter(r => r !== slug);
        } else {
            current.push(slug);
        }

        if (current.length === 0) {
            setData('target_roles', ['all']);
        } else {
            setData('target_roles', current);
        }
    };

    const handleSelectPreset = (presetSlug) => {
        if (presetSlug === 'all') {
            setData('target_roles', ['all']);
        } else {
            setData('target_roles', [presetSlug]);
        }
    };


    const handleSubmit = (e) => {
        e.preventDefault();

        Swal.fire({
            title: 'Confirmar Transmissão em Massa? 📢',
            html: `
                <div class="text-left text-xs space-y-2 mt-2">
                    <p><strong>Título:</strong> ${data.title || 'Sem título'}</p>
                    <p><strong>Destinatários Estimados:</strong> <span class="text-indigo-600 font-bold">${previewAudience.user_count} usuários</span></p>
                    <p><strong>Web Push Ativos:</strong> <span class="text-emerald-600 font-bold">${previewAudience.push_devices_count} aparelhos</span></p>
                    <p><strong>Categoria:</strong> ${data.category} (${data.priority})</p>
                </div>
            `,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: '🚀 Sim, Disparar Agora',
            cancelButtonText: 'Cancelar',
            customClass: {
                popup: 'rounded-[32px] p-6 border border-slate-100 shadow-2xl',
                confirmButton: 'bg-slate-900 text-white px-6 py-3 rounded-xl font-bold text-xs shadow-md hover:bg-slate-800 transition-all',
                cancelButton: 'bg-slate-100 text-slate-700 px-6 py-3 rounded-xl font-bold text-xs hover:bg-slate-200 transition-all ml-2',
            },
            buttonsStyling: false,
        }).then((result) => {
            if (result.isConfirmed) {
                post('/admin/notificacoes/broadcast', {
                    onSuccess: () => {
                        reset('title', 'message');
                        Swal.fire({
                            title: 'Transmissão Concluída! 🎉',
                            text: 'As notificações foram enfileiradas e enviadas para todos os destinatários.',
                            icon: 'success',
                            confirmButtonText: 'Excelente',
                            customClass: {
                                popup: 'rounded-[32px] p-6 border border-slate-100 shadow-xl',
                                confirmButton: 'bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold text-xs shadow-md hover:bg-emerald-700 transition-all',
                            },
                            buttonsStyling: false,
                        });
                    },
                });
            }
        });
    };

    const CATEGORIES = [
        { label: 'Novidades', value: 'Novidades', icon: 'fas fa-bullhorn', color: 'bg-rose-50 text-rose-600 border-rose-200' },
        { label: 'Oportunidades', value: 'Oportunidades', icon: 'fas fa-sparkles', color: 'bg-amber-50 text-amber-600 border-amber-200' },
        { label: 'Sistema', value: 'Sistema', icon: 'fas fa-cog', color: 'bg-blue-50 text-blue-600 border-blue-200' },
        { label: 'Financeiro', value: 'Financeiro', icon: 'fas fa-wallet', color: 'bg-emerald-50 text-emerald-600 border-emerald-200' },
        { label: 'Contratos', value: 'Contratos', icon: 'fas fa-file-signature', color: 'bg-indigo-50 text-indigo-600 border-indigo-200' },
        { label: 'Segurança', value: 'Segurança', icon: 'fas fa-shield-alt', color: 'bg-purple-50 text-purple-600 border-purple-200' },
    ];

    const PRIORITIES = [
        { label: 'Baixa', value: 'low', badge: 'bg-slate-100 text-slate-600' },
        { label: 'Normal', value: 'medium', badge: 'bg-blue-100 text-blue-700' },
        { label: 'Alta', value: 'high', badge: 'bg-amber-100 text-amber-700' },
        { label: 'Crítica', value: 'critical', badge: 'bg-rose-100 text-rose-700' },
    ];

    const isAllSelected = data.target_roles.includes('all');

    return (
        <AuthenticatedLayout
            user={auth.user}
            header="Broadcast Notificações"
            headerSubtitle="Envie comunicados instantâneos na Caixa de Entrada e Alertas Web Push no navegador."
            headerActions={
                <Link
                    href="/escritorio-virtual/notificacoes"
                    className="px-4 py-2.5 rounded-2xl bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs border border-slate-200 shadow-sm transition-all flex items-center gap-2"
                >
                    <i className="fas fa-arrow-left text-slate-400" />
                    <span>Ver Central de Notificações</span>
                </Link>
            }
        >
            <Head title="Broadcast & Notificações em Massa — Painel Administrativo" />

            <div className="space-y-6">
                {/* Audience Overview Stats Bar */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-5 rounded-[28px] bg-white border border-slate-100 shadow-sm flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-xl flex-shrink-0">
                            <i className="fas fa-users" />
                        </div>
                        <div>
                            <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                                Total de Usuários Cadastrados
                            </span>
                            <span className="text-2xl font-black text-slate-900">
                                {stats.total_users || 0}
                            </span>
                        </div>
                    </div>

                    <div className="p-5 rounded-[28px] bg-white border border-slate-100 shadow-sm flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl flex-shrink-0">
                            <i className="fas fa-bell" />
                        </div>
                        <div>
                            <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                                Dispositivos com Web Push Ativo
                            </span>
                            <span className="text-2xl font-black text-emerald-600">
                                {stats.total_push_devices || 0}
                            </span>
                        </div>
                    </div>

                    <div className="p-5 rounded-[28px] bg-gradient-to-br from-slate-900 to-indigo-950 text-white shadow-sm flex items-center gap-4 border border-slate-800">
                        <div className="w-12 h-12 rounded-2xl bg-white/10 text-emerald-400 flex items-center justify-center text-xl flex-shrink-0">
                            <i className={`fas ${loadingPreview ? 'fa-circle-notch fa-spin' : 'fa-satellite-dish'}`} />
                        </div>
                        <div>
                            <span className="text-[10px] font-black uppercase text-slate-300 tracking-wider block">
                                Alcance da Seleção Atual
                            </span>
                            <div className="flex items-baseline gap-2">
                                <span className="text-2xl font-black text-white">
                                    {previewAudience.user_count}
                                </span>
                                <span className="text-xs text-emerald-300 font-bold">
                                    ({previewAudience.push_devices_count} pushs)
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    {/* Left 7 Cols: Form & Configuration */}
                    <div className="lg:col-span-7 space-y-6">
                        <form onSubmit={handleSubmit} className="bg-white rounded-[32px] p-6 sm:p-8 border border-slate-100 shadow-sm space-y-6">
                            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                                <i className="fas fa-pen-to-square text-indigo-500" />
                                Compor Mensagem de Broadcast
                            </h3>

                            {/* 1. Seleção de Perfis / Destinatários */}
                            <div className="space-y-3">
                                <label className="text-xs font-black text-slate-700 uppercase tracking-wider block">
                                    1. Selecionar Público-Alvo / Perfis
                                </label>

                                {/* Presets Rápidos */}
                                <div className="flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        onClick={() => handleSelectPreset('all')}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
                                            isAllSelected
                                                ? 'bg-slate-900 text-white shadow-sm'
                                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                        }`}
                                    >
                                        🌐 Todos os Usuários
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleSelectPreset('compositor')}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
                                            data.target_roles.length === 1 && data.target_roles.includes('compositor')
                                                ? 'bg-indigo-600 text-white shadow-sm'
                                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                        }`}
                                    >
                                        🎵 Apenas Compositores
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleSelectPreset('cantor')}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
                                            data.target_roles.length === 1 && data.target_roles.includes('cantor')
                                                ? 'bg-indigo-600 text-white shadow-sm'
                                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                        }`}
                                    >
                                        🎤 Apenas Cantores
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleSelectPreset('produtor-musical')}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
                                            data.target_roles.length === 1 && data.target_roles.includes('produtor-musical')
                                                ? 'bg-indigo-600 text-white shadow-sm'
                                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                        }`}
                                    >
                                        🎧 Produtores
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleSelectPreset('empresario')}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
                                            data.target_roles.length === 1 && data.target_roles.includes('empresario')
                                                ? 'bg-indigo-600 text-white shadow-sm'
                                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                        }`}
                                    >
                                        💼 Empresários
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleSelectPreset('promoter')}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
                                            data.target_roles.length === 1 && data.target_roles.includes('promoter')
                                                ? 'bg-indigo-600 text-white shadow-sm'
                                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                        }`}
                                    >
                                        📢 Promoters
                                    </button>
                                </div>


                                {/* Grid de Checkboxes de Perfis */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 bg-slate-50/70 rounded-2xl border border-slate-100 max-h-48 overflow-y-auto custom-scrollbar">
                                    {roles.map((role) => {
                                        const checked = isAllSelected || data.target_roles.includes(role.slug);
                                        return (
                                            <label
                                                key={role.id}
                                                className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition-all ${
                                                    checked
                                                        ? 'bg-white border-indigo-200 shadow-xs'
                                                        : 'bg-transparent border-transparent hover:bg-white/60 text-slate-500'
                                                }`}
                                            >
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        onChange={() => handleToggleRole(role.slug)}
                                                        className="rounded text-indigo-600 focus:ring-indigo-500"
                                                    />
                                                    <span className="text-xs font-bold text-slate-800 truncate">
                                                        {role.name}
                                                    </span>
                                                </div>

                                                <div className="flex items-center gap-1.5 flex-shrink-0">
                                                    <span className="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">
                                                        {role.users_count} users
                                                    </span>
                                                    {role.push_devices_count > 0 && (
                                                        <span className="px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                                                            {role.push_devices_count} push
                                                        </span>
                                                    )}
                                                </div>
                                            </label>
                                        );
                                    })}
                                </div>
                                {errors.target_roles && (
                                    <p className="text-xs text-rose-500 font-bold">{errors.target_roles}</p>
                                )}
                            </div>

                            {/* 2. Categoria e Prioridade */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-black text-slate-700 uppercase tracking-wider block mb-2">
                                        2. Categoria da Mensagem
                                    </label>
                                    <div className="grid grid-cols-2 gap-2">
                                        {CATEGORIES.map((cat) => (
                                            <button
                                                key={cat.value}
                                                type="button"
                                                onClick={() => setData('category', cat.value)}
                                                className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 transition-all ${
                                                    data.category === cat.value
                                                        ? `${cat.color} font-black shadow-xs`
                                                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                                }`}
                                            >
                                                <i className={cat.icon} />
                                                <span>{cat.label}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="text-xs font-black text-slate-700 uppercase tracking-wider block mb-2">
                                        3. Prioridade / Gravidade
                                    </label>
                                    <div className="grid grid-cols-2 gap-2">
                                        {PRIORITIES.map((pri) => (
                                            <button
                                                key={pri.value}
                                                type="button"
                                                onClick={() => setData('priority', pri.value)}
                                                className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                                                    data.priority === pri.value
                                                        ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                                                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                                }`}
                                            >
                                                <span>{pri.label}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* 3. Título e URL de Ação */}
                            <div className="space-y-4">
                                <div>
                                    <label className="text-xs font-black text-slate-700 uppercase tracking-wider block mb-1.5">
                                        4. Título do Comunicado
                                    </label>
                                    <input
                                        type="text"
                                        value={data.title}
                                        onChange={(e) => setData('title', e.target.value)}
                                        placeholder="Ex: 🚀 Nova funcionalidade de Vitrine Musical liberada!"
                                        maxLength={150}
                                        className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                                    />
                                    {errors.title && <p className="text-xs text-rose-500 font-bold mt-1">{errors.title}</p>}
                                </div>

                                <div>
                                    <label className="text-xs font-black text-slate-700 uppercase tracking-wider block mb-1.5">
                                        5. URL de Destino ao Clicar (Opcional)
                                    </label>
                                    <input
                                        type="text"
                                        value={data.action_url}
                                        onChange={(e) => setData('action_url', e.target.value)}
                                        placeholder="/escritorio-virtual/musicas ou https://compositor.top/..."
                                        className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                                    />
                                </div>

                                <div>
                                    <div className="flex items-center justify-between mb-1.5">
                                        <label className="text-xs font-black text-slate-700 uppercase tracking-wider block">
                                            6. Conteúdo da Mensagem
                                        </label>
                                        <span className="text-[10px] text-slate-400 font-bold">
                                            {data.message.length} / 2000 caracteres
                                        </span>
                                    </div>
                                    <textarea
                                        value={data.message}
                                        onChange={(e) => setData('message', e.target.value)}
                                        placeholder="Digite a mensagem completa do comunicado que será entregue aos usuários..."
                                        rows={4}
                                        maxLength={2000}
                                        className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all custom-scrollbar"
                                    />
                                    {errors.message && <p className="text-xs text-rose-500 font-bold mt-1">{errors.message}</p>}
                                </div>
                            </div>

                            {/* 4. Canais de Disparo */}
                            <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-100 space-y-3">
                                <label className="text-xs font-black text-slate-700 uppercase tracking-wider block">
                                    7. Canais de Entrega
                                </label>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <label className="flex items-center gap-3 p-3 rounded-xl bg-white border border-slate-200/80 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={data.send_platform_inbox}
                                            onChange={(e) => setData('send_platform_inbox', e.target.checked)}
                                            className="rounded text-indigo-600 focus:ring-indigo-500"
                                        />
                                        <div>
                                            <span className="text-xs font-black text-slate-800 block">
                                                🔔 Sino & Caixa de Entrada
                                            </span>
                                            <span className="text-[10px] text-slate-400 font-medium">
                                                Salva no histórico interno da plataforma
                                            </span>
                                        </div>
                                    </label>

                                    <label className="flex items-center gap-3 p-3 rounded-xl bg-white border border-slate-200/80 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={data.send_web_push}
                                            onChange={(e) => setData('send_web_push', e.target.checked)}
                                            className="rounded text-emerald-600 focus:ring-emerald-500"
                                        />
                                        <div>
                                            <span className="text-xs font-black text-slate-800 block">
                                                📱 Web Push no Navegador
                                            </span>
                                            <span className="text-[10px] text-slate-400 font-medium">
                                                Alerta nativo no computador / celular
                                            </span>
                                        </div>
                                    </label>
                                </div>
                            </div>

                            {/* Botão de Disparo */}
                            <button
                                type="submit"
                                disabled={processing || !data.title || !data.message}
                                className="w-full py-4 px-6 rounded-2xl bg-slate-900 hover:bg-indigo-600 text-white font-black text-sm uppercase tracking-wider shadow-xl shadow-slate-300 hover:shadow-indigo-500/30 transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <i className={`fas ${processing ? 'fa-circle-notch fa-spin' : 'fa-paper-plane'}`} />
                                <span>{processing ? 'Disparando Transmissão...' : `Disparar para ${previewAudience.user_count} Usuários`}</span>
                            </button>
                        </form>
                    </div>

                    {/* Right 5 Cols: Live Previews & Recent History */}
                    <div className="lg:col-span-5 space-y-6">
                        {/* Live Previews */}
                        <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm space-y-5">
                            <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                                <i className="fas fa-eye text-emerald-500" />
                                Pré-visualização ao Vivo
                            </h3>

                            {/* 1. Preview: Web Push Banner */}
                            <div className="space-y-2">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                                    Alerta Web Push (Desktop / Mobile)
                                </span>
                                <div className="p-4 rounded-2xl bg-slate-900 text-white shadow-xl border border-slate-800 flex items-start gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-black border border-white/20 flex items-center justify-center flex-shrink-0 text-emerald-400">
                                        <i className="fas fa-music text-base" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-[9px] font-black uppercase text-emerald-400 tracking-wider">
                                                compositor.top
                                            </span>
                                            <span className="text-[9px] text-slate-400">agora</span>
                                        </div>
                                        <h5 className="text-xs font-black text-white truncate mt-0.5">
                                            {data.title || 'Título da Notificação Push'}
                                        </h5>
                                        <p className="text-[11px] text-slate-300 line-clamp-2 mt-0.5 leading-snug">
                                            {data.message || 'O texto do comunicado aparecerá neste formato nativo na tela do usuário.'}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* 2. Preview: Platform Notification Item */}
                            <div className="space-y-2 pt-2">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                                    Card no Sino da Plataforma
                                </span>
                                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start gap-3">
                                    <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
                                        <i className="fas fa-bullhorn text-sm" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[9px] font-black uppercase">
                                                {data.category}
                                            </span>
                                            <span className="text-[10px] text-slate-400">Recente</span>
                                        </div>
                                        <h5 className="text-xs font-bold text-slate-900 mt-1 truncate">
                                            {data.title || 'Título do Comunicado'}
                                        </h5>
                                        <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5 leading-relaxed">
                                            {data.message || 'Descrição detalhada do aviso interno para os usuários.'}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Recent Broadcast History */}
                        <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm space-y-4">
                            <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                                <i className="fas fa-clock-rotate-left text-indigo-500" />
                                Transmissões Recentes
                            </h3>

                            {history.data && history.data.length > 0 ? (
                                <div className="space-y-3">
                                    {history.data.map((item) => (
                                        <div
                                            key={item.uuid}
                                            className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-100 hover:bg-slate-100/70 transition-all space-y-2"
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[9px] font-black uppercase">
                                                    {item.category}
                                                </span>
                                                <span className="text-[10px] text-slate-400 font-bold">
                                                    {item.created_at}
                                                </span>
                                            </div>

                                            <h5 className="text-xs font-black text-slate-800 truncate">
                                                {item.title}
                                            </h5>

                                            <div className="flex items-center justify-between text-[10px] text-slate-500 font-medium pt-1 border-t border-slate-200/60">
                                                <span>
                                                    Destinatários: <strong>{item.total_recipients}</strong>
                                                </span>
                                                <span className="text-emerald-600 font-bold">
                                                    Leitura: {item.read_rate}% ({item.total_read})
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="p-8 text-center border border-dashed border-slate-200 rounded-2xl">
                                    <i className="fas fa-tower-broadcast text-slate-300 text-xl mb-1.5" />
                                    <p className="text-xs font-bold text-slate-500">
                                        Nenhuma transmissão anterior
                                    </p>
                                    <p className="text-[11px] text-slate-400 mt-0.5">
                                        Os comunicados em massa disparados aparecerão listados aqui.
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
