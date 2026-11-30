import React, { useState } from 'react';
import { Head, usePage, Link, router } from '@inertiajs/react';
import { 
    Search, 
    Filter, 
    User, 
    Music, 
    CheckCircle,
    XCircle,
    PlayCircle,
    FileText,
    Calendar
} from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import DataTablePagination from '@/Components/DashboardV2/DataTablePagination';
import Swal from 'sweetalert2';

const CuratorshipIndex = ({ auth, tracks, filters }) => {
    const pageAuth = usePage().props.auth || auth;
    const activeRole = pageAuth?.activeRole || 'compositor';
    const isAdmin = ['admin', 'super-admin'].includes(activeRole)
        || ['admin', 'super-admin'].includes(pageAuth?.user?.role)
        || !!pageAuth?.user?.is_admin
        || (Array.isArray(pageAuth?.availableRoles) && pageAuth.availableRoles.some(r => ['admin', 'super-admin'].includes(r?.slug || r?.name)));

    const [searchTerm, setSearchTerm] = useState(filters?.search || '');
    const [expandedTrack, setExpandedTrack] = useState(null);

    const handleSearch = (e) => {
        e.preventDefault();
        router.get('/admin/curadoria', { search: searchTerm }, { preserveState: true });
    };

    const handleApprove = (trackId) => {
        Swal.fire({
            title: 'Aprovar Música?',
            text: "A música será publicada no catálogo e ficará disponível para todos.",
            icon: 'question',
            showCancelButton: true,
            showDenyButton: isAdmin,
            confirmButtonText: 'Sim, Aprovar',
            denyButtonText: 'Aprovar e ir para TopMídia',
            cancelButtonText: 'Cancelar',
            customClass: {
                confirmButton: 'bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-bold transition-colors cursor-pointer',
                denyButton: 'bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg font-bold ml-2 transition-colors cursor-pointer',
                cancelButton: 'bg-gray-100 hover:bg-gray-200 text-gray-800 px-4 py-2 rounded-lg font-bold ml-2 transition-colors cursor-pointer'
            },
            buttonsStyling: false
        }).then((result) => {
            if (result.isConfirmed) {
                router.post(`/admin/curadoria/${trackId}/approve`, {}, {
                    onSuccess: () => {
                        window.dispatchEvent(new CustomEvent('curatorshipUpdated'));
                    }
                });
            } else if (result.isDenied) {
                router.post(`/admin/curadoria/${trackId}/approve`, {}, {
                    onSuccess: () => {
                        window.dispatchEvent(new CustomEvent('curatorshipUpdated'));
                        router.visit('/escritorio-virtual/topmidia');
                    }
                });
            }
        });
    };

    const REJECTION_REASONS = [
        { value: '', label: '— Selecione um motivo ou escreva abaixo —' },
        { value: 'A qualidade da gravação da pré-guia está abaixo do padrão exigido pela plataforma (muito ruído, áudio abafado ou distorcido). Por favor, regrave com um microfone adequado e em ambiente silencioso.', label: '🎙️ Qualidade ruim da gravação (ruído / distorção)' },
        { value: 'O arquivo de áudio enviado está corrompido, incompleto ou em formato não suportado. Por favor, exporte novamente em MP3 (320kbps) ou WAV e reenvie.', label: '📁 Arquivo corrompido ou formato inválido' },
        { value: 'A pré-guia e a guia produzida apresentam letras diferentes ou incompatíveis entre si. Certifique-se de que ambas refletem a mesma música antes de reenviar.', label: '🎵 Pré-guia e guia produzida incompatíveis' },
        { value: 'O playback enviado contém voz ou elementos cantados. O playback deve ser estritamente instrumental, sem nenhuma voz ou melodia cantada.', label: '🎸 Playback com voz (deve ser apenas instrumental)' },
        { value: 'A letra cadastrada não corresponde ao que está sendo cantado no áudio. Verifique a transcrição e corrija a letra antes de reenviar.', label: '📝 Letra não corresponde ao áudio' },
        { value: 'A música apresenta conteúdo com letra de cunho ofensivo, preconceituoso ou que viola os termos de uso da plataforma. Revise o conteúdo e reenvie uma versão adequada.', label: '⚠️ Conteúdo impróprio ou viola os termos de uso' },
        { value: 'Detectamos uma similaridade muito alta com outra obra já cadastrada no catálogo. Se for uma versão, regravação ou arranjo, indique isso explicitamente no cadastro.', label: '🔍 Possível duplicidade ou plágio detectado' },
        { value: 'A marcação do refrão (chorus) está incorreta ou fora da faixa de tempo esperada. Ajuste o marcador para o trecho correto da música e reenvie.', label: '⏱️ Marcação de refrão incorreta' },
        { value: 'O volume do áudio está muito baixo ou muito alto, prejudicando a experiência de escuta. Normalize o volume antes de reenviar (nível recomendado: -14 LUFS).', label: '🔊 Volume fora do padrão (muito baixo ou muito alto)' },
        { value: 'A duração da música está abaixo do mínimo ou acima do máximo permitido pela plataforma. Verifique as regras de duração e envie uma versão dentro do intervalo aceito.', label: '⏳ Duração fora do intervalo permitido' },
        { value: 'Informações obrigatórias do cadastro estão incompletas (ex: compositores, percentuais de participação ou categoria musical). Preencha todos os campos antes de reenviar.', label: '📋 Cadastro incompleto (compositores / participação)' },
    ];

    const handleReject = (trackId) => {
        Swal.fire({
            title: 'Rejeitar Música',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Confirmar Rejeição',
            cancelButtonText: 'Cancelar',
            customClass: {
                confirmButton: 'bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-xl font-bold text-sm',
                cancelButton: 'bg-gray-100 text-gray-800 px-5 py-2.5 rounded-xl font-bold text-sm ml-2',
                popup: 'rounded-2xl',
                htmlContainer: 'text-left',
            },
            buttonsStyling: false,
            html: `
                <p class="text-sm text-gray-500 mb-4 text-center">Informe o motivo da rejeição para o compositor saber o que precisa ser corrigido:</p>

                <label class="block text-xs font-black text-gray-500 uppercase tracking-widest mb-1.5">Motivo Rápido</label>
                <select id="swal-rejection-select" class="w-full border border-gray-200 bg-gray-50 rounded-xl px-3 py-2.5 text-sm text-gray-700 font-medium focus:outline-none focus:ring-2 focus:ring-red-400 mb-4 appearance-none cursor-pointer">
                    ${REJECTION_REASONS.map(r => `<option value="${r.value}">${r.label}</option>`).join('')}
                </select>

                <label class="block text-xs font-black text-gray-500 uppercase tracking-widest mb-1.5">Mensagem para o Compositor</label>
                <textarea
                    id="swal-rejection-textarea"
                    rows="5"
                    placeholder="Ex: A gravação da pré-guia está com muito ruído..."
                    class="w-full border border-gray-200 bg-gray-50 rounded-xl px-3 py-2.5 text-sm text-gray-700 font-medium focus:outline-none focus:ring-2 focus:ring-red-400 resize-y"
                ></textarea>
            `,
            didOpen: () => {
                const select = document.getElementById('swal-rejection-select');
                const textarea = document.getElementById('swal-rejection-textarea');
                select.addEventListener('change', () => {
                    if (select.value) {
                        textarea.value = select.value;
                        textarea.focus();
                    }
                });
            },
            preConfirm: () => {
                const reason = document.getElementById('swal-rejection-textarea').value;
                if (!reason || reason.trim().length < 10) {
                    Swal.showValidationMessage('Por favor, informe um motivo válido (mínimo de 10 caracteres).');
                    return false;
                }
                return reason;
            }
        }).then((result) => {
            if (result.isConfirmed) {
                router.post(`/admin/curadoria/${trackId}/reject`, {
                    reason: result.value
                }, {
                    onSuccess: () => {
                        window.dispatchEvent(new CustomEvent('curatorshipUpdated'));
                    }
                });
            }
        });
    };

    const handleOpenDuplicateLyrics = (track) => {
        if (!track.metadata?.duplicate_track_lyrics) return;
        
        const formattedLyrics = track.metadata.duplicate_track_lyrics.replace(/ ([A-ZÁÉÍÓÚÂÊÎÔÛÃÕÇ])/g, '\n$1');

        Swal.fire({
            title: `Letra Original: ${track.metadata.duplicate_track_title || 'Desconhecida'}`,
            html: `<div style="text-align: left; white-space: pre-wrap; font-size: 14px; max-height: 50vh; overflow-y: auto; padding: 10px; background: #f8fafc; border-radius: 8px;">${formattedLyrics}</div>`,
            width: '600px',
            confirmButtonColor: '#6366f1',
            confirmButtonText: 'Fechar'
        });
    };

    const handleAudioPlay = (e) => {
        const audios = document.querySelectorAll('audio');
        audios.forEach(audio => {
            if (audio !== e.target) {
                audio.pause();
            }
        });
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header="Painel de Curadoria Musical"
            headerActions={
                <Link 
                    href={route('admin.curatorship.history')}
                    className="bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 px-4 py-2 rounded-lg font-bold transition-all shadow-sm flex items-center gap-2"
                >
                    <Calendar className="w-4 h-4" />
                    Ver Histórico
                </Link>
            }
        >
            <Head title="Curadoria Musical" />
            
            <div className="text-slate-700">

                {/* Filters Bar */}
                <form onSubmit={handleSearch} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 mb-6 flex flex-wrap gap-4 items-center">
                    <div className="relative flex-1 min-w-[300px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input 
                            type="text" 
                            placeholder="Buscar por título da música ou nome do compositor..."
                            className="w-full pl-10 pr-4 py-2 bg-gray-50 border-none rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm"
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="flex gap-2">
                        <button type="submit" className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold hover:bg-indigo-700 transition-colors">
                            Pesquisar
                        </button>
                    </div>
                </form>

                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 text-gray-500 uppercase text-xs font-semibold">
                            <tr>
                                <th className="px-6 py-4">Música / Tipo</th>
                                <th className="px-6 py-4">Compositor</th>
                                <th className="px-6 py-4">Data de Envio</th>
                                <th className="px-6 py-4">Ações</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {tracks.data.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="px-6 py-8 text-center text-gray-500">
                                        Nenhuma música pendente de análise no momento.
                                    </td>
                                </tr>
                            ) : tracks.data.map(track => (
                                <React.Fragment key={track.id}>
                                    <tr className={`hover:bg-gray-50 transition-colors ${expandedTrack === track.id ? 'bg-indigo-50/30' : ''}`}>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center">
                                                <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center mr-3 overflow-hidden">
                                                    {track.cover_image ? (
                                                        <img src={`/storage/${track.cover_image}`} className="w-full h-full object-cover" alt="Capa" />
                                                    ) : (
                                                        <Music className="w-5 h-5 text-gray-400" />
                                                    )}
                                                </div>
                                                <div>
                                                    <div className="font-bold text-gray-900 text-base">{track.title}</div>
                                                    <div className="flex gap-2 mt-1">
                                                        <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-[10px] font-bold uppercase tracking-wider">
                                                            {track.track_type?.replace('-', ' ')}
                                                        </span>
                                                        {track.metadata?.duplicity_detected ? (
                                                            <span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded text-[10px] font-bold uppercase tracking-wider">
                                                                Alerta Duplicidade
                                                            </span>
                                                        ) : track.status === 'revision_pending' ? (
                                                            <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-[10px] font-bold uppercase tracking-wider">
                                                                Ressubmetida
                                                            </span>
                                                        ) : null}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center">
                                                <User className="w-4 h-4 text-gray-400 mr-2" />
                                                <div className="font-medium text-gray-700">
                                                    {track.uploader?.nome_artistico || track.uploader?.name || 'N/A'}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center text-gray-500">
                                                <Calendar className="w-4 h-4 mr-2 text-gray-300" />
                                                {new Date(track.created_at).toLocaleString('pt-BR')}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                <button 
                                                    onClick={() => setExpandedTrack(expandedTrack === track.id ? null : track.id)}
                                                    className="px-3 py-1.5 bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium text-xs shadow-sm flex items-center gap-1"
                                                >
                                                    <PlayCircle className="w-4 h-4" />
                                                    Avaliar Arquivos
                                                </button>
                                                <button 
                                                    onClick={() => handleApprove(track.id)}
                                                    className="p-1.5 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors"
                                                    title="Aprovar Música"
                                                >
                                                    <CheckCircle className="w-5 h-5" />
                                                </button>
                                                <button 
                                                    onClick={() => handleReject(track.id)}
                                                    className="p-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
                                                    title="Rejeitar Música"
                                                >
                                                    <XCircle className="w-5 h-5" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>

                                    {/* Expanded Details Row */}
                                    {expandedTrack === track.id && (
                                        <tr className="bg-indigo-50/20 border-t-0 border-b border-indigo-100">
                                            <td colSpan="4" className="px-6 py-6">
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                                    {/* Áudios */}
                                                    <div className="space-y-4">
                                                        <h4 className="font-bold text-gray-900 flex items-center gap-2 border-b border-gray-200 pb-2">
                                                            <PlayCircle className="w-4 h-4 text-indigo-500" />
                                                            Arquivos de Áudio
                                                        </h4>
                                                        
                                                        {track.pre_guia_file && (
                                                            <div className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm">
                                                                <div className="text-xs font-bold text-gray-500 mb-2 uppercase tracking-wider">Pré-Guia (Voz + Instrumento)</div>
                                                                <audio controls className="w-full h-10" preload="none" onPlay={handleAudioPlay}>
                                                                    <source src={`/storage/${track.pre_guia_file}`} type="audio/mpeg" />
                                                                </audio>
                                                                {track.metadata?.original_names?.pre_guia_file && (
                                                                    <div className="mt-2 text-[10px] text-gray-400 font-medium truncate" title={track.metadata.original_names.pre_guia_file}>
                                                                        Arquivo: {track.metadata.original_names.pre_guia_file}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        )}

                                                        {track.playback_file && (
                                                            <div className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm">
                                                                <div className="text-xs font-bold text-gray-500 mb-2 uppercase tracking-wider">Playback (Apenas Instrumental)</div>
                                                                <audio controls className="w-full h-10" preload="none" onPlay={handleAudioPlay}>
                                                                    <source src={`/storage/${track.playback_file}`} type="audio/mpeg" />
                                                                </audio>
                                                                {track.metadata?.original_names?.playback_file && (
                                                                    <div className="mt-2 text-[10px] text-gray-400 font-medium truncate" title={track.metadata.original_names.playback_file}>
                                                                        Arquivo: {track.metadata.original_names.playback_file}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        )}

                                                        {track.audio_file && track.audio_file !== track.pre_guia_file && (
                                                            <div className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm">
                                                                <div className="text-xs font-bold text-gray-500 mb-2 uppercase tracking-wider">Guia Produzida</div>
                                                                <audio controls className="w-full h-10" preload="none" onPlay={handleAudioPlay}>
                                                                    <source src={`/storage/${track.audio_file}`} type="audio/mpeg" />
                                                                </audio>
                                                                {track.metadata?.original_names?.audio_file && (
                                                                    <div className="mt-2 text-[10px] text-gray-400 font-medium truncate" title={track.metadata.original_names.audio_file}>
                                                                        Arquivo: {track.metadata.original_names.audio_file}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Letra e Metadados */}
                                                    <div className="space-y-4">
                                                        <h4 className="font-bold text-gray-900 flex items-center gap-2 border-b border-gray-200 pb-2">
                                                            <FileText className="w-4 h-4 text-indigo-500" />
                                                            Detalhes & Letra
                                                        </h4>
                                                        
                                                        <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
                                                            <div className="text-xs font-bold text-gray-500 mb-4 uppercase tracking-wider border-b border-gray-100 pb-2">Informações da Obra</div>
                                                            
                                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm mb-4">
                                                                <div>
                                                                    <span className="font-semibold text-gray-700 block mb-1 text-xs uppercase tracking-wider">Gênero Principal</span>
                                                                    <span className="text-gray-600 bg-gray-50 px-2 py-1 rounded border border-gray-100">{track.category?.name || 'Não informado'}</span>
                                                                </div>
                                                                <div>
                                                                    <span className="font-semibold text-gray-700 block mb-1 text-xs uppercase tracking-wider">Compositores</span>
                                                                    <ul className="text-gray-600 list-disc list-inside bg-gray-50 px-3 py-2 rounded border border-gray-100 text-xs">
                                                                        {(() => {
                                                                            try {
                                                                                let comps = track.composers;
                                                                                if (typeof comps === 'string') comps = JSON.parse(comps);
                                                                                if (Array.isArray(comps) && comps.length > 0) {
                                                                                    return comps.map((c, i) => (
                                                                                        <li key={i}>{typeof c === 'string' ? c : `${c.name || 'Desconhecido'} ${c.share ? `(${c.share}%)` : ''}`}</li>
                                                                                    ));
                                                                                }
                                                                                return <li>{comps ? String(comps) : 'Não informado'}</li>;
                                                                            } catch (e) {
                                                                                return <li>{String(track.composers)}</li>;
                                                                            }
                                                                        })()}
                                                                    </ul>
                                                                </div>
                                                            </div>

                                                            {track.chorus_settings && (() => {
                                                                let chorus = track.chorus_settings;
                                                                try { if (typeof chorus === 'string') chorus = JSON.parse(chorus); } catch(e){}
                                                                const prodChorus = chorus?.prod || chorus?.audio;
                                                                if (chorus && (chorus.pre || prodChorus)) {
                                                                    const formatSec = (s) => `${Math.floor(s/60)}:${Math.floor(s%60).toString().padStart(2,'0')}`;
                                                                    return (
                                                                        <div className="mb-4">
                                                                            <span className="font-semibold text-gray-700 block mb-2 text-xs uppercase tracking-wider">Marcações de Refrão</span>
                                                                            <div className="flex flex-wrap gap-2">
                                                                                {chorus.pre && (
                                                                                    <div className="bg-indigo-50 px-3 py-1.5 rounded border border-indigo-100 text-xs text-indigo-700">
                                                                                        <span className="font-bold mr-1">Pré-Guia:</span> 
                                                                                        {formatSec(chorus.pre.start)} até {formatSec(chorus.pre.end)}
                                                                                    </div>
                                                                                )}
                                                                                {prodChorus && (
                                                                                    <div className="bg-purple-50 px-3 py-1.5 rounded border border-purple-100 text-xs text-purple-700">
                                                                                        <span className="font-bold mr-1">Guia Produzida/Playback:</span> 
                                                                                        {formatSec(prodChorus.start)} até {formatSec(prodChorus.end)}
                                                                                    </div>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                }
                                                                return null;
                                                            })()}

                                                            <div className="text-xs font-bold text-gray-500 mb-2 mt-4 uppercase tracking-wider border-b border-gray-100 pb-2">Letra da Música</div>
                                                            {track.is_instrumental ? (
                                                                <div className="text-sm text-gray-500 italic bg-gray-50 p-3 rounded border border-gray-100">Música Instrumental.</div>
                                                            ) : track.lyrics ? (
                                                                <div className="text-sm text-gray-700 whitespace-pre-wrap font-medium leading-relaxed max-h-60 overflow-y-auto pr-2 custom-scrollbar bg-gray-50 p-3 rounded border border-gray-100">
                                                                    {track.lyrics.replace(/ ([A-ZÁÉÍÓÚÂÊÎÔÛÃÕÇ])/g, '\n$1')}
                                                                </div>
                                                            ) : (
                                                                <div className="text-sm text-gray-500 italic bg-gray-50 p-3 rounded border border-gray-100">Sem letra cadastrada.</div>
                                                            )}
                                                        </div>

                                                        {track.metadata?.duplicity_detected && (
                                                            <div className="bg-yellow-50 p-3 rounded-lg border border-yellow-200 shadow-sm">
                                                                <div className="text-xs font-bold text-yellow-800 mb-1">⚠️ Alerta de Similaridade</div>
                                                                <div className="text-xs text-yellow-700">Esta música possui uma letra muito similar ({(track.metadata.max_similarity_percent || 0).toFixed(1)}%) a outra obra já publicada no catálogo. Verifique cuidadosamente se não é um plágio ou duplicidade.</div>
                                                                {track.metadata?.duplicate_track_title && (
                                                                    <div className="mt-2 text-xs text-yellow-800 bg-yellow-100 p-2 rounded flex justify-between items-center">
                                                                        <span>
                                                                            Música Original: <strong>{track.metadata.duplicate_track_title}</strong>
                                                                        </span>
                                                                        <button 
                                                                            onClick={() => handleOpenDuplicateLyrics(track)}
                                                                            className="text-indigo-600 font-bold hover:underline"
                                                                        >
                                                                            (Ver Letra)
                                                                        </button>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </React.Fragment>
                            ))}
                        </tbody>
                    </table>

                    {/* Pagination */}
                    <DataTablePagination pagination={tracks} />
                </div>
            </div>
        </AuthenticatedLayout>
    );
};

export default CuratorshipIndex;
