import React from 'react';
import { Activity, Zap, AlertTriangle, Layers, Maximize, Gauge } from 'lucide-react';
import { formatDb } from '../../Audio/clipping/audioMath';

export default function MetricsGrid({ metrics }) {
    if (!metrics) return null;

    const {
        truePeakDbtp,
        samplePeakDbfs,
        clippedSequences = 0,
        largestClippingSequence = 0,
        clippedSamples = 0,
        totalSamples = 0,
        dcOffset = null,
        hasInterSampleClipping = false,
        hasSampleClipping = false,
        sampleRate = 44100
    } = metrics;

    const largestDurationMs = ((largestClippingSequence / sampleRate) * 1000).toFixed(2);
    const clippedPercent = totalSamples > 0 ? ((clippedSamples / totalSamples) * 100).toFixed(4) : '0.0000';
    const dcOverallDbfs = dcOffset?.overallDbfs ?? -140;

    return (
        <div className="w-full grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {/* Card 1: TRUE PEAK */}
            <div className={`p-4 rounded-2xl border transition-all ${
                hasInterSampleClipping 
                    ? 'bg-red-50/80 border-red-200 shadow-sm' 
                    : (truePeakDbtp >= -0.01 ? 'bg-amber-50/80 border-amber-200 shadow-sm' : 'bg-white border-slate-200/90 shadow-xs')
            }`}>
                <div className="flex items-center justify-between text-slate-500 mb-2">
                    <span className="text-[10px] font-bold tracking-wider uppercase">True Peak</span>
                    <Activity className={`w-3.5 h-3.5 ${hasInterSampleClipping ? 'text-red-500' : 'text-purple-600'}`} />
                </div>
                <div className="text-lg md:text-xl font-bold font-mono text-slate-900 mb-1">
                    {formatDb(truePeakDbtp, 'dBTP')}
                </div>
                <div className="flex items-center gap-1.5 text-[10px]">
                    <span className={`w-1.5 h-1.5 rounded-full ${hasInterSampleClipping ? 'bg-red-500 animate-pulse' : 'bg-emerald-500'}`} />
                    <span className={hasInterSampleClipping ? 'text-red-700 font-semibold' : 'text-slate-500'}>
                        {hasInterSampleClipping ? 'Inter-Sample Peak' : 'Sem ISP'}
                    </span>
                </div>
            </div>

            {/* Card 2: PICO DE SAMPLE */}
            <div className={`p-4 rounded-2xl border transition-all ${
                hasSampleClipping 
                    ? 'bg-red-50/80 border-red-200 shadow-sm' 
                    : 'bg-white border-slate-200/90 shadow-xs'
            }`}>
                <div className="flex items-center justify-between text-slate-500 mb-2">
                    <span className="text-[10px] font-bold tracking-wider uppercase">Pico de Sample</span>
                    <Gauge className={`w-3.5 h-3.5 ${hasSampleClipping ? 'text-red-500' : 'text-purple-600'}`} />
                </div>
                <div className="text-lg md:text-xl font-bold font-mono text-slate-900 mb-1">
                    {formatDb(samplePeakDbfs, 'dBFS')}
                </div>
                <div className="flex items-center gap-1.5 text-[10px]">
                    <span className={`w-1.5 h-1.5 rounded-full ${hasSampleClipping ? 'bg-red-500' : 'bg-emerald-500'}`} />
                    <span className={hasSampleClipping ? 'text-red-700 font-semibold' : 'text-slate-500'}>
                        {hasSampleClipping ? 'Limite Digital' : 'Headroom OK'}
                    </span>
                </div>
            </div>

            {/* Card 3: SEQUÊNCIAS CLIPADAS */}
            <div className={`p-4 rounded-2xl border transition-all ${
                clippedSequences > 0 
                    ? 'bg-red-50/80 border-red-200 shadow-sm' 
                    : 'bg-white border-slate-200/90 shadow-xs'
            }`}>
                <div className="flex items-center justify-between text-slate-500 mb-2">
                    <span className="text-[10px] font-bold tracking-wider uppercase">Sequências Clipadas</span>
                    <Layers className={`w-3.5 h-3.5 ${clippedSequences > 0 ? 'text-red-500' : 'text-emerald-600'}`} />
                </div>
                <div className="text-lg md:text-xl font-bold font-mono text-slate-900 mb-1">
                    {clippedSequences.toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-500">
                    {clippedSequences === 0 ? 'Nenhuma detectada' : 'Regiões contíguas'}
                </div>
            </div>

            {/* Card 4: MAIOR SEQUÊNCIA */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                    <span className="text-[10px] font-bold tracking-wider uppercase">Maior Sequência</span>
                    <Maximize className="w-3.5 h-3.5 text-purple-600" />
                </div>
                <div className="text-lg md:text-xl font-bold font-mono text-slate-900 mb-1">
                    {largestClippingSequence} <span className="text-xs font-normal text-slate-500">smp</span>
                </div>
                <div className="text-[10px] text-slate-500">
                    Duração: {largestDurationMs} ms
                </div>
            </div>

            {/* Card 5: SAMPLES CLIPADOS */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                    <span className="text-[10px] font-bold tracking-wider uppercase">Samples Clipados</span>
                    <Zap className="w-3.5 h-3.5 text-amber-500" />
                </div>
                <div className="text-lg md:text-xl font-bold font-mono text-slate-900 mb-1 truncate">
                    {clippedSamples.toLocaleString()} <span className="text-xs font-normal text-slate-500">smp</span>
                </div>
                <div className="text-[10px] text-slate-500">
                    {clippedPercent}% do áudio
                </div>
            </div>

            {/* Card 6: DC OFFSET */}
            <div className={`p-4 rounded-2xl border transition-all ${
                dcOffset?.isAbnormal 
                    ? 'bg-amber-50/80 border-amber-200 shadow-sm' 
                    : 'bg-white border-slate-200/90 shadow-xs'
            }`}>
                <div className="flex items-center justify-between text-slate-500 mb-2">
                    <span className="text-[10px] font-bold tracking-wider uppercase">DC Offset</span>
                    <AlertTriangle className={`w-3.5 h-3.5 ${dcOffset?.isAbnormal ? 'text-amber-500' : 'text-purple-600'}`} />
                </div>
                <div className="text-lg md:text-xl font-bold font-mono text-slate-900 mb-1">
                    {formatDb(dcOverallDbfs, 'dBFS')}
                </div>
                <div className="text-[10px] text-slate-500 truncate">
                    {dcOffset?.isAbnormal ? 'Deslocamento detectado' : 'Perfeitamente centrado'}
                </div>
            </div>
        </div>
    );
}
