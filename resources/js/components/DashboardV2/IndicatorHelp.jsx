import React from 'react';
import Swal from 'sweetalert2';

export default function IndicatorHelp({ title, description, formula }) {
    const showHelp = (e) => {
        e.stopPropagation();
        Swal.fire({
            title: `<span class="text-indigo-600 font-black">${title}</span>`,
            html: `
                <div class="text-left space-y-4 mt-4">
                    <p class="text-slate-600 font-medium text-sm leading-relaxed">${description}</p>
                    ${formula ? `
                        <div class="bg-indigo-50 p-4 rounded-xl border border-indigo-100 mt-4">
                            <p class="text-[10px] text-indigo-400 font-bold uppercase tracking-widest mb-1">Cálculo / Fórmula</p>
                            <code class="text-indigo-700 font-bold text-sm block break-words">${formula}</code>
                        </div>
                    ` : ''}
                </div>
            `,
            iconHtml: '<div class="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-500 text-2xl"><i class="fas fa-book-open"></i></div>',
            customClass: {
                icon: 'border-none w-auto h-auto m-0 mx-auto mb-4',
                confirmButton: 'bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3 rounded-xl font-bold transition-all shadow-md mt-4 w-full',
                popup: 'rounded-[30px] p-8',
                title: 'text-2xl',
                htmlContainer: 'm-0'
            },
            confirmButtonText: 'Entendi',
            buttonsStyling: false
        });
    };

    return (
        <button 
            onClick={showHelp}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-50 border border-slate-200 text-slate-400 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all hover:bg-indigo-100 hover:border-indigo-200 hover:text-indigo-600 z-50 shadow-sm"
            title="O que é este indicador?"
        >
            <i className="fas fa-question text-sm"></i>
        </button>
    );
}
