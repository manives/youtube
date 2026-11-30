import React, { useState, useRef, useEffect } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ModalHeader from '@/components/ModalHeader';
import {
    Wallet, Search, Grid, List, Upload, CheckCircle2,
    ArrowDownToLine, AlertTriangle, Clock, ShieldCheck,
    ChevronDown, XCircle, Paperclip, BadgeCheck, User,
    RefreshCw, Building2, FileText
} from 'lucide-react';
import Swal from 'sweetalert2';
import axios from 'axios';

/* ────────────────────────────────────────────────────────────────────── */
/* Helpers                                                                 */
/* ────────────────────────────────────────────────────────────────────── */

const fmt = (val) =>
    'R$ ' + parseFloat(val).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fmtDate = (d) =>
    new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const kycConfig = {
    HIGH_CONFIDENCE: { label: 'Alto', color: 'text-emerald-700 bg-emerald-50 border-emerald-200', dot: 'bg-emerald-500' },
    MEDIUM_CONFIDENCE: { label: 'Médio', color: 'text-amber-700 bg-amber-50 border-amber-200', dot: 'bg-amber-500' },
    LOW_CONFIDENCE: { label: 'Baixo', color: 'text-rose-700 bg-rose-50 border-rose-200', dot: 'bg-rose-500' },
};

const KycBadge = ({ score, classification }) => {
    const cfg = kycConfig[classification] ?? kycConfig.LOW_CONFIDENCE;
    return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${cfg.color}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
            KYC {cfg.label} · {score} pts
        </span>
    );
};

const Avatar = ({ photoUrl, name, size = 'md' }) => {
    const dim = size === 'sm' ? 'w-8 h-8 text-xs' : size === 'lg' ? 'w-14 h-14 text-xl' : 'w-10 h-10 text-sm';
    if (photoUrl) {
        return <img src={photoUrl} alt={name} className={`${dim} rounded-full object-cover ring-2 ring-white shadow-sm`} />;
    }
    const initials = (name || '?').split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
    const colors = ['from-indigo-500 to-violet-600', 'from-rose-500 to-pink-600', 'from-emerald-500 to-teal-600', 'from-amber-500 to-orange-600', 'from-blue-500 to-cyan-600'];
    const gradient = colors[(name || '').charCodeAt(0) % colors.length];
    return (
        <div className={`${dim} rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center font-bold text-white ring-2 ring-white shadow-sm flex-shrink-0`}>
            {initials}
        </div>
    );
};

/* ────────────────────────────────────────────────────────────────────── */
/* Upload Proof Button (with file picker)                                 */
/* ────────────────────────────────────────────────────────────────────── */
const UploadProofButton = ({ txnId, proofUrl, onUploaded }) => {
    const fileRef = useRef(null);
    const [uploading, setUploading] = useState(false);

    const handleFile = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setUploading(true);
        const form = new FormData();
        form.append('proof', file);
        try {
            const res = await axios.post(`/admin/financeiro/saques/${txnId}/upload-proof`, form, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            if (res.data.success) {
                onUploaded(txnId, res.data.proof_url);
            }
        } catch {
            Swal.fire('Erro', 'Falha ao anexar o comprovante.', 'error');
        } finally {
            setUploading(false);
            e.target.value = '';
        }
    };

    return (
        <>
            <input type="file" accept=".jpg,.jpeg,.png,.pdf" ref={fileRef} className="hidden" onChange={handleFile} />
            <button
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className={`group/btn relative w-8 h-8 flex items-center justify-center rounded-lg text-xs font-bold transition-all active:scale-95 disabled:opacity-50 shadow-sm
                    ${proofUrl
                        ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border border-emerald-100'
                        : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100 border border-indigo-100'}`}
            >
                {uploading ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                ) : proofUrl ? (
                    <RefreshCw className="w-4 h-4" />
                ) : (
                    <Paperclip className="w-4 h-4" />
                )}

                <div className="absolute bottom-full mb-2 right-0 px-3 py-1.5 bg-slate-800 text-white text-[10px] font-bold rounded-lg opacity-0 group-hover/btn:opacity-100 translate-y-1 group-hover/btn:translate-y-0 transition-all pointer-events-none whitespace-nowrap uppercase tracking-widest shadow-xl z-50">
                    {uploading ? 'Enviando...' : proofUrl ? 'Trocar comprovante' : 'Anexar comprovante'}
                    <div className="absolute top-full right-3 -mt-1 w-2 h-2 bg-slate-800 rotate-45"></div>
                </div>
            </button>
        </>
    );
};

/* ────────────────────────────────────────────────────────────────────── */
/* Dar Baixa Button                                                        */
/* ────────────────────────────────────────────────────────────────────── */
const DarBaixaButton = ({ txnId, proofUrl, userName, userPhone, onSettled }) => {
    const [loading, setLoading] = useState(false);

    if (!proofUrl) return null;

    const handleClick = () => {
        Swal.fire({
            title: '⚠️ Confirmação Telefônica Mandatória',
            html: `
                <div class="text-left text-sm text-slate-700 space-y-3 bg-amber-50/90 border border-amber-200 p-4 rounded-2xl">
                    <div class="font-bold text-amber-900 flex items-center gap-2">
                        <span>📞 PROTOCOLO DE SEGURANÇA E ANTI-FRAUDE</span>
                    </div>
                    <p class="text-xs text-amber-900 leading-relaxed font-semibold">
                        Antes de efetuar a transferência ou dar baixa neste saque, <strong>é MANDATÓRIO realizar uma ligação telefônica para o usuário solicitando sua aprovação e confirmação verbal</strong>.
                    </p>
                    <div class="bg-white p-3 rounded-xl border border-amber-100 text-xs font-bold text-slate-800 space-y-1 shadow-sm">
                        <div><span class="text-slate-500 uppercase text-[10px] tracking-wider block">Titular:</span> ${userName || 'Compositor'}</div>
                        ${userPhone ? `<div><span class="text-slate-500 uppercase text-[10px] tracking-wider block">Telefone / WhatsApp:</span> <span class="font-mono text-indigo-650 text-sm font-black">${userPhone}</span></div>` : ''}
                    </div>
                </div>
                <p class="text-xs text-slate-500 mt-3 font-medium">Você já realizou o contato telefônico e o usuário confirmou a operação?</p>
            `,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#059669',
            cancelButtonColor: '#64748b',
            cancelButtonText: 'Cancelar / Ainda Não Liguei',
            confirmButtonText: '✅ Sim, Liguei e Confirmei a Baixa',
            reverseButtons: true,
            customClass: {
                popup: 'rounded-[28px]'
            }
        }).then(async (result) => {
            if (!result.isConfirmed) return;
            setLoading(true);
            try {
                const res = await axios.post(`/admin/financeiro/saques/${txnId}/dar-baixa`);
                if (res.data.success) {
                    onSettled(txnId);
                    const Toast = Swal.mixin({ toast: true, position: 'top-end', showConfirmButton: false, timer: 3000 });
                    Toast.fire({ icon: 'success', title: res.data.message });
                }
            } catch (err) {
                Swal.fire('Erro', err.response?.data?.message ?? 'Falha ao dar baixa.', 'error');
            } finally {
                setLoading(false);
            }
        });
    };

    return (
        <button
            onClick={handleClick}
            disabled={loading}
            className="flex flex-1 justify-center items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 active:scale-95 transition-all disabled:opacity-50 shadow-sm shadow-emerald-600/20"
        >
            {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <ArrowDownToLine className="w-3.5 h-3.5" />}
            {loading ? 'Processando...' : 'Dar Baixa'}
        </button>
    );
};

/* ────────────────────────────────────────────────────────────────────── */
/* Rejeitar / Cancelar Saque Button                                       */
/* ────────────────────────────────────────────────────────────────────── */
const RejeitarSaqueButton = ({ txnId, amount, userName, onRejected }) => {
    const handleClick = () => {
        Swal.fire({
            title: 'Recusar / Cancelar Saque?',
            html: `
                <div class="text-left text-sm text-slate-600 space-y-2 mb-2">
                    <p>O valor de <strong>${fmt(amount)}</strong> será <strong class="text-emerald-600">estornado integralmente</strong> para a carteira de <strong>${userName || 'Compositor'}</strong>.</p>
                    <p class="text-xs text-slate-500">O solicitante será notificado por <strong>e-mail</strong>, <strong>sino interno</strong> e <strong>Web Push</strong> com o motivo indicado:</p>
                </div>
            `,
            input: 'textarea',
            inputLabel: 'Motivo detalhado da recusa:',
            inputPlaceholder: 'Ex: Chave PIX informada não confere com o titular cadastrado. Favor atualizar seus dados bancários.',
            inputAttributes: {
                'aria-label': 'Motivo da recusa',
                rows: 3,
                maxlength: 1000
            },
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#e11d48',
            cancelButtonText: 'Cancelar',
            confirmButtonText: '❌ Confirmar Recusa e Estornar',
            reverseButtons: true,
            showLoaderOnConfirm: true,
            inputValidator: (value) => {
                if (!value || value.trim().length < 5) {
                    return 'Por favor, detalhe o motivo da recusa (mínimo de 5 caracteres).';
                }
            },
            preConfirm: async (reason) => {
                try {
                    const res = await axios.post(`/admin/financeiro/saques/${txnId}/rejeitar`, {
                        reason: reason.trim()
                    });
                    return res.data;
                } catch (err) {
                    Swal.showValidationMessage(
                        err.response?.data?.message ?? 'Falha ao recusar o saque. Tente novamente.'
                    );
                }
            },
            allowOutsideClick: () => !Swal.isLoading()
        }).then((result) => {
            if (result.isConfirmed && result.value?.success) {
                onRejected(txnId);
                Swal.fire({
                    icon: 'success',
                    title: 'Saque Recusado e Estornado!',
                    text: result.value.message,
                    confirmButtonColor: '#0f172a'
                });
            }
        });
    };

    return (
        <button
            onClick={handleClick}
            title="Recusar / Cancelar Saque"
            className="group/btn relative w-8 h-8 flex items-center justify-center rounded-lg text-xs font-bold bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 transition-all active:scale-95 disabled:opacity-50 shadow-sm"
        >
            <XCircle className="w-4 h-4" />
            <div className="absolute bottom-full mb-2 right-0 px-3 py-1.5 bg-slate-800 text-white text-[10px] font-bold rounded-lg opacity-0 group-hover/btn:opacity-100 translate-y-1 group-hover/btn:translate-y-0 transition-all pointer-events-none whitespace-nowrap uppercase tracking-widest shadow-xl z-50">
                Recusar saque
                <div className="absolute top-full right-3 -mt-1 w-2 h-2 bg-slate-800 rotate-45"></div>
            </div>
        </button>
    );
};

/* ────────────────────────────────────────────────────────────────────── */
/* Proof Modal Component                                                   */

/* ────────────────────────────────────────────────────────────────────── */
const ProofModal = ({ url, onClose }) => {
    if (!url) return null;
    const isPdf = url.toLowerCase().endsWith('.pdf');
    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 animate-in fade-in duration-200" onClick={onClose}>
            <div className="relative bg-white rounded-3xl overflow-hidden w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
                <ModalHeader
                    title="Comprovante de Transferência"
                    subtitle="Visualização de documento oficial de liquidação financeira."
                    icon={FileText}
                    onClose={onClose}
                />
                <div className="flex-1 overflow-auto bg-slate-100 flex items-center justify-center p-4">
                    {isPdf ? (
                        <iframe src={url} className="w-full h-[75vh] rounded-xl border border-slate-200 bg-white" title="PDF"></iframe>
                    ) : (
                        <img src={url} alt="Comprovante" className="max-w-full max-h-[75vh] rounded-xl shadow-sm object-contain" />
                    )}
                </div>
            </div>
        </div>
    );
};

/* ────────────────────────────────────────────────────────────────────── */
/* Main Component                                                          */
/* ────────────────────────────────────────────────────────────────────── */
export default function WithdrawalsManagement({ auth, transactions, filters }) {
    const [viewType, setViewType] = useState('list'); // 'list' | 'grid'
    const [search, setSearch] = useState(filters?.q ?? '');
    const [rows, setRows] = useState(transactions.data);
    const [meta, setMeta] = useState(transactions);
    const [viewingProof, setViewingProof] = useState(null);

    // Update local proof_url for a row without reloading
    const handleUploaded = (txnId, proofUrl) => {
        setRows(prev => prev.map(r => r.id === txnId ? { ...r, proof_url: proofUrl } : r));
    };

    // Remove row from list after dar baixa
    const handleSettled = (txnId) => {
        setRows(prev => prev.filter(r => r.id !== txnId));
    };

    // Remove row from list after rejeitar
    const handleRejected = (txnId) => {
        setRows(prev => prev.filter(r => r.id !== txnId));
    };


    // Debounced search
    useEffect(() => {
        const t = setTimeout(() => {
            router.get('/admin/financeiro/saques', { q: search }, {
                preserveState: true,
                replace: true,
                onSuccess: ({ props }) => {
                    setRows(props.transactions.data);
                    setMeta(props.transactions);
                }
            });
        }, 350);
        return () => clearTimeout(t);
    }, [search]);

    const pendingCount = rows.length;

    return (
        <AuthenticatedLayout user={auth.user} header="Gestão de Saques">
            <Head title="Gestão de Saques" />

            <div className="text-slate-700">
                {/* ── Header ── */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
                    <div>
                        <div className="flex items-center gap-3 mb-1">
                            {pendingCount > 0 && (
                                <span className="bg-amber-500 text-white text-[11px] font-black px-3 py-1.5 rounded-full shadow-sm animate-pulse uppercase tracking-wider">
                                    {pendingCount} pendente{pendingCount !== 1 ? 's' : ''}
                                </span>
                            )}
                        </div>
                        <p className="text-slate-500 font-medium text-sm">
                            Anexe comprovantes de transferência e dê baixa nos saques solicitados.
                        </p>
                    </div>

                    {/* Search + View Toggle */}
                    <div className="flex items-center gap-3">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                            <input
                                type="text"
                                placeholder="Buscar compositor..."
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                className="pl-12 pr-5 py-3.5 border border-slate-200 rounded-2xl text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white w-64"
                            />
                        </div>
                        <div className="bg-slate-100 p-1.5 rounded-xl flex items-center gap-1">
                            <button
                                onClick={() => setViewType('list')}
                                title="Modo lista"
                                className={`p-2 rounded-lg transition-all ${viewType === 'list' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                            >
                                <List className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => setViewType('grid')}
                                title="Modo grid"
                                className={`p-2 rounded-lg transition-all ${viewType === 'grid' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                            >
                                <Grid className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>

                {/* ── Security Alert Banner ── */}
                <div className="mb-6 bg-gradient-to-r from-amber-500/10 via-amber-50 to-orange-50 border border-amber-200/80 rounded-2xl p-4 sm:p-5 flex items-start gap-4 shadow-sm">
                    <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center flex-shrink-0 shadow-md shadow-amber-500/20">
                        <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-black text-amber-950 uppercase tracking-wide flex items-center gap-2">
                            <span>Protocolo Mandatório de Segurança & Prevenção a Fraudes</span>
                        </h4>
                        <p className="text-xs text-amber-900/90 font-semibold mt-1 leading-relaxed">
                            Antes de efetuar qualquer transferência ou dar baixa em uma solicitação de saque, <strong className="font-black text-amber-950 underline">é obrigatório realizar uma ligação telefônica para o compositor solicitando sua confirmação e aprovação verbal</strong>.
                        </p>
                    </div>
                </div>

                {/* ── Empty State ── */}
                {rows.length === 0 && (
                    <div className="bg-white rounded-3xl border border-slate-100 p-16 text-center shadow-sm">
                        <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                            <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                        </div>
                        <h3 className="text-lg font-bold text-slate-700">Nenhum saque pendente</h3>
                        <p className="text-slate-400 text-sm mt-1">Todos os saques foram processados. 🎉</p>
                    </div>
                )}

                {/* ── Proof Modal ── */}
                <ProofModal url={viewingProof} onClose={() => setViewingProof(null)} />

                {/* ════════════════════════ LIST VIEW ════════════════════════ */}
                {rows.length > 0 && viewType === 'list' && (
                    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-slate-100 bg-slate-50/60">
                                    <th className="px-6 py-3.5 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Compositor</th>
                                    <th className="px-4 py-3.5 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">KYC</th>
                                    <th className="px-4 py-3.5 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Banco / PIX</th>
                                    <th className="px-4 py-3.5 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Valor</th>
                                    <th className="px-4 py-3.5 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Solicitado em</th>
                                    <th className="px-6 py-3.5 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Ações</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {rows.map((txn) => {
                                    const settled = !!txn.proof_url;
                                    return (
                                        <tr
                                            key={txn.id}
                                            className={`transition-colors ${settled ? 'bg-emerald-50/60 hover:bg-emerald-50' : 'hover:bg-slate-50/50'}`}
                                        >
                                            {/* Compositor */}
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <Avatar photoUrl={txn.photo_url} name={txn.wallet?.user?.name} />
                                                    <div>
                                                        <div className="font-bold text-slate-800 text-sm leading-tight">
                                                            {txn.wallet?.user?.name ?? '—'}
                                                        </div>
                                                        <div className="text-xs text-slate-400 mt-0.5">
                                                            {txn.wallet?.user?.email ?? '—'}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* KYC */}
                                            <td className="px-4 py-4">
                                                <KycBadge score={txn.kyc_score} classification={txn.kyc_classification} />
                                            </td>

                                            {/* Banco / PIX */}
                                            <td className="px-4 py-4">
                                                <div className="font-semibold text-slate-700 text-xs">{txn.bank_name}</div>
                                                <div className="text-slate-400 text-xs mt-0.5 font-mono">{txn.bank_account}</div>
                                            </td>

                                            {/* Valor */}
                                            <td className="px-4 py-4">
                                                <span className="font-black text-slate-800">{fmt(txn.amount)}</span>
                                            </td>

                                            {/* Data */}
                                            <td className="px-4 py-4 text-slate-500 text-xs">{fmtDate(txn.created_at)}</td>

                                            {/* Ações */}
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    {txn.proof_url && (
                                                        <button
                                                            onClick={() => setViewingProof(txn.proof_url)}
                                                            className="group/btn relative w-8 h-8 rounded-lg flex items-center justify-center text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 transition-colors shadow-sm"
                                                        >
                                                            <FileText className="w-4 h-4" />
                                                            <div className="absolute bottom-full mb-2 right-0 px-3 py-1.5 bg-slate-800 text-white text-[10px] font-bold rounded-lg opacity-0 group-hover/btn:opacity-100 translate-y-1 group-hover/btn:translate-y-0 transition-all pointer-events-none whitespace-nowrap uppercase tracking-widest shadow-xl z-50">
                                                                Ver comprovante
                                                                <div className="absolute top-full right-3 -mt-1 w-2 h-2 bg-slate-800 rotate-45"></div>
                                                            </div>
                                                        </button>
                                                    )}
                                                    <UploadProofButton
                                                        txnId={txn.id}
                                                        proofUrl={txn.proof_url}
                                                        onUploaded={handleUploaded}
                                                    />
                                                    <DarBaixaButton
                                                        txnId={txn.id}
                                                        proofUrl={txn.proof_url}
                                                        userName={txn.wallet?.user?.name}
                                                        userPhone={txn.wallet?.user?.phone || txn.wallet?.user?.whatsapp}
                                                        onSettled={handleSettled}
                                                    />
                                                    <RejeitarSaqueButton
                                                        txnId={txn.id}
                                                        amount={txn.amount}
                                                        userName={txn.wallet?.user?.name}
                                                        onRejected={handleRejected}
                                                    />
                                                </div>
                                            </td>

                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>

                        {/* Pagination */}
                        {meta.last_page > 1 && (
                            <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                                <span>Página {meta.current_page} de {meta.last_page} · {meta.total} registros</span>
                                <div className="flex gap-2">
                                    {meta.prev_page_url && (
                                        <button onClick={() => router.get(meta.prev_page_url)} className="px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 font-semibold">← Anterior</button>
                                    )}
                                    {meta.next_page_url && (
                                        <button onClick={() => router.get(meta.next_page_url)} className="px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 font-semibold">Próxima →</button>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* ════════════════════════ GRID VIEW ════════════════════════ */}
                {rows.length > 0 && viewType === 'grid' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                        {rows.map((txn) => {
                            const settled = !!txn.proof_url;
                            return (
                                <div
                                    key={txn.id}
                                    className={`rounded-3xl border p-6 shadow-sm transition-all ${
                                        settled
                                            ? 'bg-emerald-50 border-emerald-200'
                                            : 'bg-white border-slate-100 hover:shadow-md hover:-translate-y-0.5'
                                    }`}
                                >
                                    {/* Card Header */}
                                    <div className="flex items-start gap-3 mb-4">
                                        <Avatar photoUrl={txn.photo_url} name={txn.wallet?.user?.name} size="lg" />
                                        <div className="flex-1 min-w-0">
                                            <div className="font-black text-slate-800 truncate">{txn.wallet?.user?.name ?? '—'}</div>
                                            <div className="text-xs text-slate-400 truncate">{txn.wallet?.user?.email ?? '—'}</div>
                                            <div className="mt-1.5">
                                                <KycBadge score={txn.kyc_score} classification={txn.kyc_classification} />
                                            </div>
                                        </div>
                                        {settled && (
                                            <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                                                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                            </div>
                                        )}
                                    </div>

                                    {/* Amount */}
                                    <div className={`rounded-2xl px-4 py-3 mb-4 ${settled ? 'bg-emerald-100' : 'bg-slate-50'}`}>
                                        <div className="text-xs text-slate-500 font-semibold mb-0.5">Valor solicitado</div>
                                        <div className="text-2xl font-black text-slate-800">{fmt(txn.amount)}</div>
                                    </div>

                                    {/* Bank */}
                                    <div className="mb-4 space-y-1.5">
                                        <div className="flex items-center gap-1.5 text-xs">
                                            <Building2 className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                                            <span className="text-slate-600 font-semibold">{txn.bank_name}</span>
                                        </div>
                                        <div className="text-xs text-slate-400 font-mono pl-5">{txn.bank_account}</div>
                                        <div className="text-xs text-slate-400 pl-5">{fmtDate(txn.created_at)}</div>
                                    </div>

                                    {/* Actions */}
                                    <div className="flex items-center gap-2">
                                        {txn.proof_url && (
                                            <button
                                                onClick={() => setViewingProof(txn.proof_url)}
                                                className="group/btn relative w-8 h-8 rounded-lg flex items-center justify-center text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 transition-colors shadow-sm"
                                            >
                                                <FileText className="w-4 h-4" />
                                                <div className="absolute bottom-full mb-2 right-0 px-3 py-1.5 bg-slate-800 text-white text-[10px] font-bold rounded-lg opacity-0 group-hover/btn:opacity-100 translate-y-1 group-hover/btn:translate-y-0 transition-all pointer-events-none whitespace-nowrap uppercase tracking-widest shadow-xl z-50">
                                                    Ver comprovante
                                                    <div className="absolute top-full right-3 -mt-1 w-2 h-2 bg-slate-800 rotate-45"></div>
                                                </div>
                                            </button>
                                        )}
                                        <UploadProofButton
                                            txnId={txn.id}
                                            proofUrl={txn.proof_url}
                                            onUploaded={handleUploaded}
                                        />
                                        <DarBaixaButton
                                            txnId={txn.id}
                                            proofUrl={txn.proof_url}
                                            userName={txn.wallet?.user?.name}
                                            userPhone={txn.wallet?.user?.phone || txn.wallet?.user?.whatsapp}
                                            onSettled={handleSettled}
                                        />
                                        <RejeitarSaqueButton
                                            txnId={txn.id}
                                            amount={txn.amount}
                                            userName={txn.wallet?.user?.name}
                                            onRejected={handleRejected}
                                        />
                                    </div>
                                </div>

                            );
                        })}
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
