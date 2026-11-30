import React, { useState, useEffect } from 'react';
import { Head } from '@inertiajs/react';

const GROUPS = [
    [
        { name: 'Mastercard', file: 'mastercard.svg', badge: '12x' },
        { name: 'Visa', file: 'visa.svg', badge: '12x' },
        { name: 'Elo', file: 'elo.svg', badge: '12x' },
        { name: 'American Express', file: 'amex.svg', badge: '12x' },
        { name: 'Hipercard', file: 'hipercard.svg', badge: '12x' },
        { name: 'Hiper', file: 'hiper.svg', badge: '12x' }
    ],
    [
        { name: 'Bradesco', file: 'bradesco.svg' },
        { name: 'Itaú', file: 'itau.svg' },
        { name: 'Banco do Brasil', file: 'bancodobrasil.svg' },
        { name: 'Banrisul', file: 'banrisul.svg' },
        { name: 'Boleto', file: 'boleto.svg' }
    ],
    [
        { name: 'Mais!', file: 'mais.svg', badge: '10x' },
        { name: 'Avenida', file: 'fortbrasil.svg', badge: '12x' }, // Fortbrasil in screenshot
        { name: 'Aura', file: 'aura.svg', badge: '18x' },
        { name: 'Personal Card', file: 'personalcard.svg', badge: '3x' },
        { name: 'Banese Card', file: 'banesecard.svg', badge: '12x' },
        { name: 'Up Policard', file: 'up.svg', badge: '12x' }
    ],
    [
        { name: 'Diners', file: 'diners-club.svg', badge: '12x' },
        { name: 'Cabal', file: 'cabal.svg', badge: '12x' },
        { name: 'GrandCard', file: 'grandcard.svg', badge: '12x' },
        { name: 'BrasilCard', file: 'brasilcard.svg', badge: '12x' },
        { name: 'Sorocred', file: 'sococred.svg', badge: '12x' },
        { name: 'ValeCard', file: 'valecard.svg', badge: '4x' }
    ]
];

export default function PaymentMethodsAnimation() {
    const [currentGroup, setCurrentGroup] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentGroup(prev => (prev + 1) % GROUPS.length);
        }, 4000); // Mudar a cada 4 segundos

        return () => clearInterval(interval);
    }, []);

    return (
        <div className="flex items-center justify-between w-full max-w-full overflow-hidden bg-white px-1 sm:px-2 py-2 rounded-xl min-h-[48px] group cursor-pointer select-none">
            <Head>
                <link rel="preload" as="image" href="/images/icons-pay/pagbank.svg" />
            </Head>
            {/* Logo do PagBank fixa na esquerda */}
            <div className="flex-shrink-0 mr-1.5 sm:mr-3 border-r border-slate-100 pr-1.5 sm:pr-3 flex items-center">
                <img src="/images/icons-pay/pagbank.svg" alt="PagBank" className="h-5 sm:h-6 object-contain grayscale opacity-70 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-500" />
            </div>

            {/* Container da animação dos cartões */}
            <div className="relative h-11 sm:h-12 flex-1 min-w-0 overflow-hidden flex items-center">
                {GROUPS.map((group, idx) => (
                    <div 
                        key={idx}
                        className={`absolute inset-0 w-full h-full flex items-center justify-between gap-[5px] sm:gap-2 pl-2.5 pr-1.5 transition-all duration-1000 ease-in-out ${
                            idx === currentGroup 
                                ? 'opacity-100 translate-y-0' 
                                : idx < currentGroup 
                                    ? 'opacity-0 -translate-y-full' 
                                    : 'opacity-0 translate-y-full'
                        }`}
                    >
                        {group.map((method, methodIdx) => (
                            <div key={methodIdx} className="relative flex-1 min-w-0 max-w-[44px] sm:max-w-[50px] flex items-center justify-center">
                                {method.badge && (
                                    <div className="absolute -top-1.5 -left-1 z-10 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-[#7ec444] text-white text-[7px] font-bold flex items-center justify-center grayscale opacity-70 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-500 shadow-xs pointer-events-none">
                                        {method.badge}
                                    </div>
                                )}
                                <div className="w-full h-7 sm:h-8 bg-white border border-slate-100 rounded flex items-center justify-center overflow-hidden p-[2px] sm:p-[3px] grayscale opacity-70 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-500">
                                    <img 
                                        src={`/images/icons-pay/${method.file}`} 
                                        alt={method.name} 
                                        className="max-h-full max-w-full object-contain mix-blend-multiply"
                                        onError={(e) => {
                                            // Fallback se a imagem não existir
                                            e.target.style.display = 'none';
                                            e.target.nextSibling.style.display = 'block';
                                        }}
                                    />
                                    <span style={{ display: 'none' }} className="text-[7px] font-bold text-center leading-tight text-slate-500 uppercase px-0.5">{method.name}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                ))}
            </div>
        </div>
    );
}
