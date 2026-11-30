import React from 'react';
import { Link } from '@inertiajs/react';

export default function Pagination({ links }) {
    if (!links || links.length <= 3) return null; // Only prev, next and 1 page

    return (
        <div className="flex flex-wrap justify-center items-center gap-1 mt-8 mb-4">
            {links.map((link, index) => {
                const isPrevious = index === 0;
                const isNext = index === links.length - 1;
                
                let label = link.label;
                if (isPrevious) label = <i className="fas fa-chevron-left text-sm"></i>;
                if (isNext) label = <i className="fas fa-chevron-right text-sm"></i>;

                if (link.url === null) {
                    return (
                        <div
                            key={index}
                            className="px-4 py-2 text-slate-400 bg-white border border-slate-100 rounded-lg shadow-sm opacity-50 cursor-not-allowed font-medium"
                        >
                            {label}
                        </div>
                    );
                }

                return (
                    <Link
                        key={index}
                        href={link.url}
                        className={`px-4 py-2 rounded-lg font-bold border transition-colors shadow-sm ${
                            link.active
                                ? 'bg-indigo-600 text-white border-indigo-600 hover:bg-indigo-700'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-indigo-600'
                        }`}
                        dangerouslySetInnerHTML={typeof label === 'string' ? { __html: label } : undefined}
                    >
                        {typeof label !== 'string' ? label : null}
                    </Link>
                );
            })}
        </div>
    );
}
