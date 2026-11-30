import React, { useState, useCallback, useRef } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import Swal from 'sweetalert2';
import {
    Sparkles,
    RotateCcw,
    AlertCircle,
    Info,
    ShieldCheck,
    Cpu,
    CheckCircle2,
    FileAudio
} from 'lucide-react';

import AudioUploader from '@/components/DetectorClipping/AudioUploader';
import WaveformCanvas from '@/components/DetectorClipping/WaveformCanvas';
import AudioPlayerControls from '@/components/DetectorClipping/AudioPlayerControls';
import MetricsGrid from '@/components/DetectorClipping/MetricsGrid';
import DeclipperControls from '@/components/DetectorClipping/DeclipperControls';
import ExportPanel from '@/components/DetectorClipping/ExportPanel';
import ClippingDetailsModal from '@/components/DetectorClipping/ClippingDetailsModal';

import { decodeAudioToPcm, getAudioContext } from '@/Audio/clipping/audioDecoder';
import { analyzeAudioAsync, declipAudioAsync, terminateWorker } from '@/Audio/clipping/clippingWorkerBridge';
import { useAudioPlayer } from '@/Audio/clipping/useAudioPlayer';
import { checkToolCredits } from '@/Utils/toolCredits';

export default function DetectorClipping({ auth, userMusics = [], toolInfo = {} }) {
    // Máquina de Estados da Aplicação:
    // 'idle' | 'loading' | 'analyzing' | 'ready' | 'declipping' | 'repaired' | 'error'
    const [appState, setAppState] = useState('idle');
    const [errorMessage, setErrorMessage] = useState(null);

    // Mensagens de progresso
    const [progressPercent, setProgressPercent] = useState(0);
    const [progressMessage, setProgressMessage] = useState('');

    // Dados do Arquivo de Áudio
    const [audioMeta, setAudioMeta] = useState({
        fileName: '',
        fileSize: 0,
        sampleRate: 44100,
        channelsCount: 2,
        duration: 0,
    });

    // PCM Data
    const originalChannelsRef = useRef(null);
    const repairedChannelsRef = useRef(null);
    const [hasRepaired, setHasRepaired] = useState(false);

    // Métricas e Picos
    const [metrics, setMetrics] = useState(null);
    const [repairedMetrics, setRepairedMetrics] = useState(null);
    const [originalPeaks, setOriginalPeaks] = useState(null);
    const [repairedPeaks, setRepairedPeaks] = useState(null);

    // Configurações do De-Clipper
    const [thresholdDbfs, setThresholdDbfs] = useState(-0.1);
    const [contextWindow, setContextWindow] = useState(4);
    const [headroomCompensationDb, setHeadroomCompensationDb] = useState(-0.5);
    const [experimentalOptions, setExperimentalOptions] = useState({
        voiceCleanup: false,
        trimSilence: false,
        declick: false,
    });

    // Seleção de Região na Waveform
    const [selectionRange, setSelectionRange] = useState(null);

    // Modal de Detalhes
    const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

    // Player de Áudio Integrado
    const player = useAudioPlayer();

    // Sincronizar selectionRange com o player
    const handleSelectionChange = useCallback((range) => {
        setSelectionRange(range);
        player.selectionRangeRef.current = range;
    }, [player]);

    // Processamento do Arquivo de Áudio
    const handleProcessAudio = async (fileOrUrl) => {
        const hasCred = await checkToolCredits({
            toolSlug: 'detector-clipping',
            toolName: 'Detector de Clipping',
            user: auth?.user,
        });
        if (!hasCred) return;

        try {
            setAppState('loading');
            setErrorMessage(null);
            setProgressPercent(10);
            setProgressMessage('Carregando e decodificando áudio localmente...');

            // 1. Decodificar PCM
            const decoded = await decodeAudioToPcm(fileOrUrl, (p) => {
                setProgressPercent(p.percent);
                setProgressMessage(p.message);
            });

            originalChannelsRef.current = decoded.channels;
            repairedChannelsRef.current = null;
            setHasRepaired(false);
            setRepairedMetrics(null);
            setRepairedPeaks(null);

            setAudioMeta({
                fileName: decoded.fileName,
                fileSize: decoded.fileSize,
                sampleRate: decoded.sampleRate,
                channelsCount: decoded.numberOfChannels,
                duration: decoded.duration,
            });

            player.setAudioBuffers(decoded.audioBuffer, null);

            // 2. Análise via Web Worker
            setAppState('analyzing');
            setProgressPercent(30);
            setProgressMessage('Iniciando análise espectral e detecção de clipping...');

            const analysisResult = await analyzeAudioAsync(
                decoded.channels,
                decoded.sampleRate,
                decoded.duration,
                { thresholdDbfs },
                (p) => {
                    setProgressPercent(p.percent);
                    setProgressMessage(p.message);
                }
            );

            setMetrics(analysisResult);
            setOriginalPeaks(analysisResult.waveformPeaks);
            setAppState('ready');

            if (analysisResult.clippedSequences > 0) {
                Swal.fire({
                    icon: 'warning',
                    title: `${analysisResult.clippedSequences} Sequências de Clipping`,
                    text: `Detectados ${analysisResult.clippedSamples.toLocaleString()} samples clipados com True Peak em ${analysisResult.truePeakDbtp.toFixed(1)} dBTP.`,
                    background: '#ffffff',
                    color: '#0f172a',
                    confirmButtonColor: '#9333ea',
                    confirmButtonText: 'Examinar Onda',
                    timer: 4000,
                });
            } else {
                Swal.fire({
                    icon: 'success',
                    title: 'Áudio Sem Clipping Digital!',
                    text: 'Nenhum sample ultrapassou o limiar de -0.1 dBFS. A dinâmica original está preservada.',
                    background: '#ffffff',
                    color: '#0f172a',
                    confirmButtonColor: '#10b981',
                    confirmButtonText: 'OK',
                    timer: 3000,
                });
            }

        } catch (err) {
            console.error('Erro na análise de áudio:', err);
            setAppState('error');
            setErrorMessage(err.message || 'Falha ao processar o arquivo de áudio.');
            Swal.fire({
                icon: 'error',
                title: 'Erro no Processamento',
                text: err.message || 'Não foi possível decodificar ou analisar o áudio.',
                background: '#ffffff',
                color: '#0f172a',
                confirmButtonColor: '#ef4444',
            });
        }
    };

    // Executar De-Clipping
    const handleDeclip = async () => {
        if (!originalChannelsRef.current || !metrics) return;

        try {
            setAppState('declipping');
            setProgressPercent(10);
            setProgressMessage('Iniciando reconstrução harmônica e splines...');

            const result = await declipAudioAsync(
                originalChannelsRef.current,
                audioMeta.sampleRate,
                metrics.clippingEvents,
                {
                    contextWindow,
                    headroomCompensationDb,
                },
                experimentalOptions,
                (p) => {
                    setProgressPercent(p.percent);
                    setProgressMessage(p.message);
                }
            );

            repairedChannelsRef.current = result.repairedChannels;
            setRepairedMetrics(result.newMetrics);
            setRepairedPeaks(result.waveformPeaks);
            setHasRepaired(true);

            // Criar AudioBuffer para o áudio corrigido no player
            const ctx = getAudioContext();
            const repBuffer = ctx.createBuffer(
                result.repairedChannels.length,
                result.repairedChannels[0].length,
                audioMeta.sampleRate
            );

            for (let ch = 0; ch < result.repairedChannels.length; ch++) {
                repBuffer.copyToChannel(result.repairedChannels[ch], ch);
            }

            player.setRepairedAudioBuffer(repBuffer);
            player.switchSource('repaired');

            setAppState('repaired');

            Swal.fire({
                icon: 'success',
                title: 'Áudio Reconstruído com Sucesso!',
                text: `${result.repairedCount} regiões danificadas foram reparadas. Use os botões A/B para comparar o áudio original com o corrigido.`,
                background: '#ffffff',
                color: '#0f172a',
                confirmButtonColor: '#10b981',
                confirmButtonText: 'Ouvir Resultado',
            });

        } catch (err) {
            console.error('Erro no De-clipping:', err);
            setAppState('ready');
            Swal.fire({
                icon: 'error',
                title: 'Falha na Reconstrução',
                text: err.message || 'Ocorreu um erro durante o de-clipping.',
                background: '#ffffff',
                color: '#0f172a',
                confirmButtonColor: '#ef4444',
            });
        }
    };

    // Resetar para novo arquivo
    const handleReset = () => {
        terminateWorker();
        player.clear();
        originalChannelsRef.current = null;
        repairedChannelsRef.current = null;
        setMetrics(null);
        setRepairedMetrics(null);
        setOriginalPeaks(null);
        setRepairedPeaks(null);
        setHasRepaired(false);
        setSelectionRange(null);
        setAppState('idle');
        setErrorMessage(null);
    };

    // Determinar picos e métricas a serem exibidos de acordo com a fonte ativa
    const currentDisplayPeaks = player.activeSource === 'repaired' && repairedPeaks ? repairedPeaks : originalPeaks;
    const currentDisplayMetrics = player.activeSource === 'repaired' && repairedMetrics ? repairedMetrics : metrics;
    const isShowingRepaired = player.activeSource === 'repaired';

    return (
        <AuthenticatedLayout
            user={auth?.user}
            header="Detector de Clipping"
            headerSubtitle="DETECÇÃO E RECONSTRUÇÃO DE CLIPPING DIGITAL"
            headerActions={
                <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-bold bg-purple-50 text-purple-700 border border-purple-200/80 shadow-2xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-pulse"></span>
                        DSP Local
                    </span>
                    {appState !== 'idle' && (
                        <button
                            type="button"
                            onClick={handleReset}
                            className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold border border-slate-200 transition-all flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
                        >
                            <RotateCcw className="w-3.5 h-3.5 text-indigo-600" />
                            <span>Novo Arquivo</span>
                        </button>
                    )}
                </div>
            }
        >
            <Head title="Detector de Clipping e De-Clipper - Compositor.top" />

            {/* Conteúdo Principal */}
            <div className="w-full space-y-6">

                {/* ESTADO 1: Nenhum arquivo / Upload */}
                {appState === 'idle' && (
                    <div className="w-full max-w-4xl mx-auto space-y-8">
                        <AudioUploader
                            onFileSelected={handleProcessAudio}
                            onTrackSelected={(track) => handleProcessAudio(track.audio_url)}
                            userMusics={userMusics}
                        />

                        {/* Informações Técnicas e Segurança (Light Mode) */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-start gap-3.5">
                                    <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex-shrink-0 mt-0.5">
                                        <ShieldCheck className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h4 className="text-xs font-bold text-slate-900 mb-1">100% Local & Privado</h4>
                                        <p className="text-[11px] text-slate-500 leading-relaxed">
                                            Seu áudio nunca sai do seu computador. Todo o processamento ocorre via Web Audio API.
                                        </p>
                                    </div>
                                </div>

                                <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-start gap-3.5">
                                    <div className="p-2 rounded-xl bg-purple-50 text-purple-600 border border-purple-100 flex-shrink-0 mt-0.5">
                                        <Cpu className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h4 className="text-xs font-bold text-slate-900 mb-1">Processamento Web Worker</h4>
                                        <p className="text-[11px] text-slate-500 leading-relaxed">
                                            Algoritmos de reconstrução executados em thread separada com zero congelamento da tela.
                                        </p>
                                    </div>
                                </div>

                                <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-start gap-3.5">
                                    <div className="p-2 rounded-xl bg-pink-50 text-pink-600 border border-pink-100 flex-shrink-0 mt-0.5">
                                        <Sparkles className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h4 className="text-xs font-bold text-slate-900 mb-1">Reconstrução Spline</h4>
                                        <p className="text-[11px] text-slate-500 leading-relaxed">
                                            Interpolação cúbica com transição contínua que restaura cristas analógicas sem clipping digital.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ESTADO 2 e 3: Carregando e Analisando */}
                    {(appState === 'loading' || appState === 'analyzing') && (
                        <div className="w-full max-w-2xl mx-auto pt-8">
                            <AudioUploader
                                isLoading={true}
                                loadingMessage={progressMessage}
                                loadingPercent={progressPercent}
                                onCancel={handleReset}
                            />
                        </div>
                    )}

                    {/* ESTADO 7: Erro */}
                    {appState === 'error' && (
                        <div className="w-full max-w-2xl mx-auto p-6 rounded-2xl bg-red-50 border border-red-200 text-center space-y-4 shadow-sm">
                            <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
                            <h3 className="text-lg font-bold text-slate-900">Falha na Operação</h3>
                            <p className="text-xs text-red-700">{errorMessage}</p>
                            <button
                                type="button"
                                onClick={handleReset}
                                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer"
                            >
                                Tentar Novamente
                            </button>
                        </div>
                    )}

                    {/* ESTADO 4, 5 e 6: Análise Concluída, Corrigindo ou Áudio Corrigido */}
                    {(appState === 'ready' || appState === 'declipping' || appState === 'repaired') && (
                        <div className="space-y-6 animate-fadeIn">
                            {/* Barra de Informações do Arquivo */}
                            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-white border border-slate-200/90 text-xs shadow-xs">
                                <div className="flex items-center gap-3">
                                    <div className="p-2.5 rounded-xl bg-purple-50 text-purple-600 border border-purple-100">
                                        <FileAudio className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-slate-900 text-sm truncate max-w-xs md:max-w-md">
                                            {audioMeta.fileName}
                                        </h3>
                                        <div className="flex items-center gap-3 text-slate-500 text-[11px] font-mono mt-0.5">
                                            <span>{audioMeta.sampleRate.toLocaleString()} Hz</span>
                                            <span>•</span>
                                            <span>{audioMeta.channelsCount === 1 ? 'Mono' : 'Estéreo'}</span>
                                            <span>•</span>
                                            <span>{Math.round(audioMeta.duration)}s</span>
                                        </div>
                                    </div>
                                </div>

                                {hasRepaired && (
                                    <div className="flex items-center gap-2">
                                        <span className="px-3.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold text-xs border border-emerald-200 flex items-center gap-1.5 shadow-xs">
                                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                            Áudio Corrigido Disponível
                                        </span>
                                    </div>
                                )}
                            </div>

                            {/* Grid de Métricas Reais */}
                            <MetricsGrid metrics={currentDisplayMetrics} />

                            {/* Waveform Interativa em Canvas */}
                            <WaveformCanvas
                                audioBuffer={player.getActiveBuffer ? player.getActiveBuffer() : null}
                                waveformPeaks={currentDisplayPeaks}
                                clippingEvents={isShowingRepaired ? [] : (metrics?.clippingEvents || [])}
                                currentTime={player.currentTime}
                                duration={audioMeta.duration}
                                sampleRate={audioMeta.sampleRate}
                                onSeek={player.seek}
                                selectionRange={selectionRange}
                                onSelectionChange={handleSelectionChange}
                                thresholdDbfs={thresholdDbfs}
                                isRepaired={isShowingRepaired}
                            />

                            {/* Player de Áudio Integrado com A/B */}
                            <AudioPlayerControls
                                isPlaying={player.isPlaying}
                                currentTime={player.currentTime}
                                duration={audioMeta.duration}
                                onPlayPause={player.togglePlayPause}
                                onSeek={player.seek}
                                volume={player.volume}
                                onVolumeChange={player.setVolume}
                                isMuted={player.isMuted}
                                onToggleMute={player.toggleMute}
                                activeSource={player.activeSource}
                                onSwitchSource={player.switchSource}
                                hasRepairedAudio={hasRepaired}
                                selectionRange={selectionRange}
                                isLoopingSelection={player.isLoopingSelection}
                                onToggleLoopSelection={player.toggleLoopSelection}
                            />

                            {/* Controles de De-Clipping e Reconstrução */}
                            <DeclipperControls
                                onDeclip={handleDeclip}
                                isProcessing={appState === 'declipping'}
                                progress={progressPercent}
                                progressMessage={progressMessage}
                                onCancel={handleReset}
                                contextWindow={contextWindow}
                                setContextWindow={setContextWindow}
                                headroomCompensationDb={headroomCompensationDb}
                                setHeadroomCompensationDb={setHeadroomCompensationDb}
                                experimentalOptions={experimentalOptions}
                                setExperimentalOptions={setExperimentalOptions}
                                clippedSequencesCount={metrics?.clippedSequences || 0}
                            />

                            {/* Painel de Exportação e Relatório */}
                            <ExportPanel
                                fileName={audioMeta.fileName}
                                duration={audioMeta.duration}
                                sampleRate={audioMeta.sampleRate}
                                channels={audioMeta.channelsCount}
                                metrics={metrics}
                                clippingEvents={metrics?.clippingEvents || []}
                                repairedChannels={repairedChannelsRef.current}
                                onOpenDetails={() => setIsDetailsModalOpen(true)}
                            />
                        </div>
                    )}
                </div>

                {/* Modal com Tabela Completa de Ocorrências */}
                <ClippingDetailsModal
                    isOpen={isDetailsModalOpen}
                    onClose={() => setIsDetailsModalOpen(false)}
                    clippingEvents={metrics?.clippingEvents || []}
                    onSelectEvent={(evt) => {
                        player.seek(evt.startTime);
                    }}
                />
        </AuthenticatedLayout>
    );
}
