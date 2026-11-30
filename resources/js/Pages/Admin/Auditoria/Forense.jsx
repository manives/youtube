import React, { useState } from 'react';
import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { ShieldCheck, Search, Database, Lock, Globe, FileText, User } from 'lucide-react';
import axios from 'axios';
import Swal from 'sweetalert2';

export default function Forense({ auth }) {
    const [logId, setLogId] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);

    const handleSearch = async (e) => {
        e.preventDefault();
        
        if (!logId.trim() || !logId.startsWith('LOG-')) {
            Swal.fire('Formato Inválido', 'O ID de Registro deve estar no formato LOG-YYYYMMDD-XXXXXXXX', 'warning');
            return;
        }

        setLoading(true);
        setResult(null);

        try {
            const response = await axios.post(route('admin.auditoria.forense.pesquisar'), { log_id: logId });
            
            if (response.data.success) {
                setResult(response.data);
            } else {
                Swal.fire('Não Encontrado', response.data.message || 'O registro não foi encontrado nos servidores.', 'error');
            }
        } catch (error) {
            console.error(error);
            Swal.fire('Erro Sistêmico', 'Houve uma falha ao contatar os servidores para a extração forense.', 'error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={<h2 className="font-semibold text-xl text-gray-800 leading-tight flex items-center gap-2"><ShieldCheck className="w-6 h-6 text-indigo-600"/> Perícia Forense de Documentos</h2>}
        >
            <Head title="Perícia de Documentos" />
                        

            <div className="py-12">
                <div className="max-w-7xl mx-auto sm:px-6 lg:px-8 space-y-6">
                    
                    {/* Header Intro */}
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-2xl p-8 border border-slate-200">
                        <div className="flex items-start gap-6">
                            <div className="bg-indigo-50 p-4 rounded-xl">
                                <Database className="w-10 h-10 text-indigo-600" />
                            </div>
                            <div>
                                <h3 className="text-2xl font-black text-slate-800 tracking-tight">Decodificador Forense</h3>
                                <p className="text-slate-500 mt-2 max-w-3xl leading-relaxed">
                                    Utilize esta ferramenta para realizar a extração bruta de metadados de rede e criptográficos a partir do <strong>ID de Registro</strong> gerado pelo Validador Público. A pesquisa acessa diretamente o banco de dados imutável da plataforma.
                                </p>
                            </div>
                        </div>

                        <form onSubmit={handleSearch} className="mt-8 relative max-w-2xl">
                            <div className="flex gap-4">
                                <div className="relative flex-1">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <Search className="w-5 h-5 text-slate-400" />
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="Cole o ID (ex: LOG-20260616-95D70D47)"
                                        value={logId}
                                        onChange={e => setLogId(e.target.value)}
                                        className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 font-mono text-sm shadow-sm transition-all text-slate-700"
                                        required
                                    />
                                </div>
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-8 rounded-xl shadow-lg shadow-indigo-600/30 transition-all flex items-center gap-2 disabled:opacity-70"
                                >
                                    {loading ? <i className="fas fa-spinner fa-spin"></i> : <Database className="w-5 h-5" />}
                                    Extrair Dados
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* Results Area */}
                    {result && result.document && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in-up">
                            
                            {/* Criptografia */}
                            <div className="bg-slate-900 rounded-2xl p-6 shadow-xl border border-slate-800 text-slate-300">
                                <h4 className="flex items-center gap-2 text-white font-bold text-lg mb-4 pb-4 border-b border-slate-700">
                                    <Lock className="w-5 h-5 text-amber-400" /> Assinaturas Criptográficas (Hashes)
                                </h4>
                                <div className="space-y-4 font-mono text-xs break-all">
                                    <div>
                                        <div className="text-slate-500 mb-1 uppercase tracking-wider font-bold">SHA-512 (Algoritmo Primário)</div>
                                        <div className="bg-slate-950 p-3 rounded-lg text-emerald-400 border border-slate-800 select-all">
                                            {result.document.hash512}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-slate-500 mb-1 uppercase tracking-wider font-bold">SHA-256</div>
                                        <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 select-all">
                                            {result.document.hash256}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-slate-500 mb-1 uppercase tracking-wider font-bold">MD5</div>
                                        <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 select-all">
                                            {result.document.hashmd5}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Metadados de Rede */}
                            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
                                <h4 className="flex items-center gap-2 text-slate-800 font-bold text-lg mb-4 pb-4 border-b border-slate-100">
                                    <Globe className="w-5 h-5 text-blue-500" /> Metadados de Rede e Log
                                </h4>
                                <div className="space-y-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                                            <div className="text-[10px] uppercase font-black text-slate-400 tracking-wider mb-1">IP de Registro (Acesso)</div>
                                            <div className="font-mono text-sm text-slate-700 font-bold">{result.document.ip_validate || 'Desconhecido'}</div>
                                        </div>
                                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                                            <div className="text-[10px] uppercase font-black text-slate-400 tracking-wider mb-1">IP de Pagamento</div>
                                            <div className="font-mono text-sm text-slate-700">{result.document.ip_paid || 'N/A'}</div>
                                        </div>
                                    </div>
                                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                                        <div className="text-[10px] uppercase font-black text-slate-400 tracking-wider mb-1">Carimbo de Tempo do Servidor (Registro DB)</div>
                                        <div className="font-mono text-sm text-slate-700">{result.document.created_at}</div>
                                    </div>
                                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                                        <div className="text-[10px] uppercase font-black text-slate-400 tracking-wider mb-1">Status de Assinatura</div>
                                        <div className={`font-bold text-sm ${result.document.signature_status === 'VALIDATED' ? 'text-emerald-600' : 'text-amber-600'}`}>
                                            {result.document.signature_status || 'PENDENTE'}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Detalhes do Contrato Associado */}
                            {result.related && result.related.contrato && (
                                <div className="md:col-span-2 bg-indigo-50/50 rounded-2xl p-6 shadow-sm border border-indigo-100">
                                    <h4 className="flex items-center gap-2 text-indigo-900 font-bold text-lg mb-4 pb-4 border-b border-indigo-100/50">
                                        <FileText className="w-5 h-5 text-indigo-500" /> Vínculo Contratual Encontrado
                                    </h4>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        <div>
                                            <div className="text-[10px] uppercase font-black text-indigo-400 tracking-wider mb-1">Signatário / Cedente</div>
                                            <div className="font-bold text-indigo-950">{result.related.contrato.cedente_nome}</div>
                                            <div className="text-sm text-indigo-700/70">{result.related.contrato.cedente_cpf}</div>
                                            <div className="text-sm text-indigo-700/70 break-all">{result.related.contrato.cedente_email}</div>
                                        </div>
                                        <div className="md:col-span-2">
                                            <div className="text-[10px] uppercase font-black text-indigo-400 tracking-wider mb-1">Objeto do Contrato</div>
                                            <div className="font-bold text-indigo-950">{result.related.contrato.obra_titulo}</div>
                                            <div className="text-sm text-indigo-700/70 mt-1">ID Contrato: #{result.related.contrato.id}</div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Dados do Usuário do Sistema (Pagador) */}
                            {result.related && result.related.user && (
                                <div className="md:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
                                    <h4 className="flex items-center gap-2 text-slate-800 font-bold text-lg mb-4 pb-4 border-b border-slate-100">
                                        <User className="w-5 h-5 text-slate-500" /> Usuário Logado (Responsável Técnico)
                                    </h4>
                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                        <div>
                                            <div className="text-[10px] uppercase font-black text-slate-400 tracking-wider mb-1">Nome</div>
                                            <div className="font-bold text-slate-800">{result.related.user.name}</div>
                                        </div>
                                        <div>
                                            <div className="text-[10px] uppercase font-black text-slate-400 tracking-wider mb-1">E-mail</div>
                                            <div className="text-sm text-slate-600">{result.related.user.email}</div>
                                        </div>
                                        <div>
                                            <div className="text-[10px] uppercase font-black text-slate-400 tracking-wider mb-1">CPF</div>
                                            <div className="text-sm text-slate-600">{result.related.user.cpf || 'Não informado'}</div>
                                        </div>
                                        <div>
                                            <div className="text-[10px] uppercase font-black text-slate-400 tracking-wider mb-1">ID do Pagamento</div>
                                            <div className="font-mono text-sm text-slate-600">#{result.related.payment?.id || 'N/A'}</div>
                                        </div>
                                    </div>
                                </div>
                            )}

                        </div>
                    )}

                </div>
            </div>
        </AuthenticatedLayout>
    );
}
