import React from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { 
    Music, 
    Users, 
    Play, 
    Sparkles, 
    ArrowUpRight, 
    TrendingUp, 
    Disc, 
    SlidersHorizontal,
    Plus,
    Calendar,
    Radio
} from 'lucide-react';

export default function ProjectDashboard({ user, project, tracks = [], composers = [], stats = {} }) {
    return (
        <AuthenticatedLayout 
            user={user} 
            header={`Projeto: ${project.name}`}
        >
            <Head title={`Dashboard | ${project.name}`} />

            <div className="space-y-8">
                {/* Banner de Boas-vindas do Projeto */}
                <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-slate-800 p-8 shadow-xl">
                    <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
                    
                    <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="flex items-center gap-5">
                            {project.logo ? (
                                <img 
                                    src={`/storage/${project.logo}`} 
                                    alt={project.name} 
                                    className="w-16 h-16 rounded-2xl object-contain bg-white/5 p-2 border border-white/10 shadow-lg"
                                />
                            ) : (
                                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-black text-2xl shadow-xl shadow-indigo-500/20">
                                    {project.name.substring(0, 2).toUpperCase()}
                                </div>
                            )}

                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[10px] uppercase font-black px-2.5 py-0.5 rounded-full">
                                        Escritório do Projeto
                                    </span>
                                    <span className="text-xs text-slate-400 font-bold">/{project.slug}</span>
                                </div>
                                <h1 className="text-2xl sm:text-3xl font-black text-white mt-1">{project.name}</h1>
                                <p className="text-xs text-slate-400 max-w-xl mt-1">
                                    {project.description || 'Área de trabalho e acompanhamento das obras e parceiros deste projeto.'}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <a
                                href={`/${project.slug}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white text-xs font-black px-5 py-3 rounded-2xl transition-all border border-white/10 shadow-sm"
                            >
                                Ver Página Pública
                                <ArrowUpRight className="w-4 h-4" />
                            </a>
                        </div>
                    </div>
                </div>

                {/* Cards de Métricas */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 flex-shrink-0">
                            <Music className="w-6 h-6" />
                        </div>
                        <div>
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total de Obras</span>
                            <div className="text-2xl font-black text-slate-800">{stats.total_tracks || tracks.length || 0}</div>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-purple-50 flex items-center justify-center text-purple-600 flex-shrink-0">
                            <Users className="w-6 h-6" />
                        </div>
                        <div>
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Compositores</span>
                            <div className="text-2xl font-black text-slate-800">{stats.total_composers || composers.length || 0}</div>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600 flex-shrink-0">
                            <TrendingUp className="w-6 h-6" />
                        </div>
                        <div>
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total de Plays</span>
                            <div className="text-2xl font-black text-slate-800">{stats.total_plays || 0}</div>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-600 flex-shrink-0">
                            <Sparkles className="w-6 h-6" />
                        </div>
                        <div>
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Status</span>
                            <div className="text-xl font-black text-slate-800">
                                {project.active ? (
                                    <span className="text-emerald-600 text-base font-black">● Ativo</span>
                                ) : (
                                    <span className="text-slate-400 text-base font-black">● Inativo</span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Grid Duplo: Músicas do Projeto e Compositores Membros */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Lista de Músicas (2 colunas) */}
                    <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-100 p-6 sm:p-8 shadow-sm">
                        <div className="flex items-center justify-between mb-6">
                            <div>
                                <h3 className="text-base font-black text-slate-800 uppercase tracking-wider">Músicas do Projeto</h3>
                                <p className="text-xs text-slate-400 font-bold mt-0.5">Faixas associadas ao projeto atual</p>
                            </div>
                            <Link
                                href="/admin/musicas"
                                className="text-xs font-black uppercase text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
                            >
                                Gerenciar <ArrowUpRight className="w-3.5 h-3.5" />
                            </Link>
                        </div>

                        {tracks.length === 0 ? (
                            <div className="py-12 text-center bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                                <Music className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                                <p className="text-xs font-bold text-slate-600">Nenhuma música vinculada a este projeto.</p>
                                <p className="text-[11px] text-slate-400 mt-0.5">Vincule músicas pelo painel administrativo para listá-las aqui.</p>
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-50">
                                {tracks.map((track) => (
                                    <div key={track.id} className="py-3.5 flex items-center justify-between gap-4 group">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center flex-shrink-0 overflow-hidden border border-slate-200">
                                                {track.cover_image ? (
                                                    <img src={`/storage/${track.cover_image}`} alt="" className="w-full h-full object-cover" />
                                                ) : (
                                                    <Music className="w-5 h-5 text-indigo-500" />
                                                )}
                                            </div>
                                            <div className="truncate">
                                                <div className="font-bold text-xs text-slate-800 truncate group-hover:text-indigo-600 transition-colors">
                                                    {track.title}
                                                </div>
                                                <div className="text-[10px] text-slate-400 font-medium truncate mt-0.5">
                                                    {track.uploader?.name || 'Compositor'} • {track.duration || '—'}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-3 flex-shrink-0">
                                            <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-slate-50 text-slate-600 border border-slate-100">
                                                {track.category?.name || 'Geral'}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Compositores Membros (1 coluna) */}
                    <div className="bg-white rounded-3xl border border-slate-100 p-6 sm:p-8 shadow-sm">
                        <div className="flex items-center justify-between mb-6">
                            <div>
                                <h3 className="text-base font-black text-slate-800 uppercase tracking-wider">Compositores</h3>
                                <p className="text-xs text-slate-400 font-bold mt-0.5">Membros vinculados</p>
                            </div>
                            <Link
                                href="/admin/project-settings"
                                className="text-xs font-black uppercase text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
                            >
                                Ajustar <ArrowUpRight className="w-3.5 h-3.5" />
                            </Link>
                        </div>

                        {composers.length === 0 ? (
                            <div className="py-12 text-center bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                                <Users className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                                <p className="text-xs font-bold text-slate-600">Nenhum compositor vinculado.</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {composers.map((composer) => (
                                    <div key={composer.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-indigo-100 overflow-hidden flex items-center justify-center flex-shrink-0 border border-indigo-200 font-black text-indigo-700 text-xs">
                                            {composer.profile_photo ? (
                                                <img src={`/storage/${composer.profile_photo}`} alt="" className="w-full h-full object-cover" />
                                            ) : (
                                                composer.name?.substring(0, 2).toUpperCase()
                                            )}
                                        </div>
                                        <div className="truncate">
                                            <div className="font-bold text-xs text-slate-800 truncate">
                                                {composer.nome_artistico || composer.name}
                                            </div>
                                            <div className="text-[10px] text-slate-400 font-mono truncate">
                                                {composer.email}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
