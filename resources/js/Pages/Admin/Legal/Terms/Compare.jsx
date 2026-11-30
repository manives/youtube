import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { 
    ArrowLeft, 
    Split, 
    FileText, 
    ArrowRightCircle,
    Info
} from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

const TermsCompare = ({ auth, v1, v2 }) => {
    return (
        <AuthenticatedLayout
            user={auth.user}
            header="Comparador de Versões"
        >
            <Head title="Comparar Versões" />
            
            <div className="text-slate-700">

            <div className="flex justify-between items-center mb-8">
                <div className="flex items-center">
                    <Link 
                        href={route('admin.legal.terms.index')}
                        className="p-2 bg-white rounded-lg border border-gray-200 text-gray-500 hover:text-indigo-600 mr-4 shadow-sm transition-all"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </Link>
                    <div>
                        <p className="text-gray-600 flex items-center">
                            Comparando <span className="font-bold text-indigo-600 mx-1">v{v1.version}</span>
                            <ArrowRightCircle className="w-4 h-4 mx-1" />
                            <span className="font-bold text-green-600 mx-1">v{v2.version}</span>
                        </p>
                    </div>
                </div>
                
                <div className="bg-white px-4 py-2 rounded-lg border border-gray-100 flex items-center gap-2 text-sm text-gray-500 shadow-sm">
                    <Info className="w-4 h-4 text-indigo-500" />
                    <span>Visualização lado-a-lado para identificação de mudanças.</span>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-[calc(100vh-250px)]">
                {/* Left: Older Version */}
                <div className="flex flex-col h-full">
                    <div className="bg-indigo-600 text-white px-6 py-3 rounded-t-xl flex justify-between items-center">
                        <span className="font-bold">Versão v{v1.version} (Anterior)</span>
                        <span className="text-xs text-indigo-200">{new Date(v1.published_at).toLocaleDateString('pt-BR')}</span>
                    </div>
                    <div className="bg-white border-x border-b border-gray-100 p-8 overflow-y-auto flex-1 rounded-b-xl shadow-sm text-sm leading-relaxed text-gray-600">
                        <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: v1.terms_html }}></div>
                        <div className="mt-10 pt-10 border-t border-gray-100">
                            <h4 className="font-bold text-gray-900 mb-4 uppercase text-xs tracking-widest">Política de Privacidade</h4>
                            <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: v1.privacy_html }}></div>
                        </div>
                    </div>
                </div>

                {/* Right: Newer Version */}
                <div className="flex flex-col h-full">
                    <div className="bg-green-600 text-white px-6 py-3 rounded-t-xl flex justify-between items-center">
                        <span className="font-bold">Versão v{v2.version} (Atual)</span>
                        <span className="text-xs text-green-200">{new Date(v2.published_at).toLocaleDateString('pt-BR')}</span>
                    </div>
                    <div className="bg-white border-x border-b border-gray-100 p-8 overflow-y-auto flex-1 rounded-b-xl shadow-sm text-sm leading-relaxed text-gray-800">
                        <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: v2.terms_html }}></div>
                        <div className="mt-10 pt-10 border-t border-gray-100">
                            <h4 className="font-bold text-gray-900 mb-4 uppercase text-xs tracking-widest">Política de Privacidade</h4>
                            <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: v2.privacy_html }}></div>
                        </div>
                    </div>
                </div>
            </div>
            </div>
        </AuthenticatedLayout>
    );
};

export default TermsCompare;
