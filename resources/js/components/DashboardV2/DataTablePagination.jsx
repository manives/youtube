import React from 'react';
import { Link } from '@inertiajs/react';

export default function DataTablePagination({ pagination, onPageChange }) {
    if (!pagination || !pagination.links || pagination.links.length <= 3) return null; // Only prev, next and 1 page

    return (
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-semibold text-slate-500 rounded-b-3xl">
            <span>
                Mostrando {pagination.from || 0} a {pagination.to || 0} de {pagination.total || 0} registros
            </span>
            
            <div className="flex items-center gap-1.5">
                {pagination.links.map((link, idx) => {
                    const isPrevious = idx === 0;
                    const isNext = idx === pagination.links.length - 1;
                    
                    let label = link.label;
                    if (isPrevious) label = <i className="fas fa-chevron-left text-xs"></i>;
                    else if (isNext) label = <i className="fas fa-chevron-right text-xs"></i>;
                    else label = label.replace('&laquo;', '').replace('&raquo;', '');

                    if (link.url === null) {
                        return (
                            <button
                                key={idx}
                                disabled
                                className="w-8 h-8 rounded-xl flex items-center justify-center border bg-slate-50 text-slate-300 border-slate-100 cursor-not-allowed transition-all"
                            >
                                {label}
                            </button>
                        );
                    }

                    const activeClasses = link.active 
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/20' 
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600 transition-colors';

                    if (onPageChange) {
                        return (
                            <button
                                key={idx}
                                onClick={(e) => {
                                    e.preventDefault();
                                    onPageChange(link.url);
                                }}
                                disabled={link.active}
                                className={`w-8 h-8 rounded-xl flex items-center justify-center border font-bold transition-all ${activeClasses}`}
                                dangerouslySetInnerHTML={typeof label === 'string' ? { __html: label } : undefined}
                            >
                                {typeof label !== 'string' ? label : null}
                            </button>
                        );
                    }

                    return (
                        <Link
                            key={idx}
                            href={link.url}
                            className={`w-8 h-8 rounded-xl flex items-center justify-center border font-bold transition-all ${activeClasses}`}
                            dangerouslySetInnerHTML={typeof label === 'string' ? { __html: label } : undefined}
                        >
                            {typeof label !== 'string' ? label : null}
                        </Link>
                    );
                })}
            </div>
        </div>
    );
}
