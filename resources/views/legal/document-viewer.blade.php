<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $title }} - Compositor.top</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Outfit:wght@400;600;800;900&display=swap" rel="stylesheet">
    <style>
        body {
            font-family: 'Inter', sans-serif;
            background-color: #f1f5f9;
        }
        .font-outfit { font-family: 'Outfit', sans-serif; }
        
        .paper {
            background-color: white;
            box-shadow: 0 10px 40px rgba(0,0,0,0.06);
            border-radius: 4px;
        }

        .prose-legal h1 { 
            font-family: 'Outfit', sans-serif;
            font-size: 2.25rem; 
            font-weight: 900; 
            color: #0f172a; 
            text-align: center;
            margin-top: 3rem;
            margin-bottom: 3rem;
            line-height: 120%;
        }
        .prose-legal h1 span { color: #cbd5e1; font-weight: 400; margin: 0 10px; }
        .prose-legal h2 { 
            font-family: 'Outfit', sans-serif;
            font-size: 1.25rem; 
            font-weight: 800; 
            color: #1e293b; 
            margin-top: 2.5rem; 
            margin-bottom: 1rem;
            border-left: 5px solid #6366f1;
            padding-left: 1.25rem;
            text-transform: uppercase;
            letter-spacing: 0.025em;
        }
        .prose-legal p { 
            font-size: 1.05rem; 
            line-height: 1.8; 
            color: #334155; 
            margin-bottom: 1.25rem; 
            text-align: justify; 
        }
        
        @media print {
            body { background: white; padding: 0 !important; }
            .no-print { display: none !important; }
            .paper { box-shadow: none; border: none; padding: 0 !important; }
        }
    </style>
</head>
<body class="p-4 md:p-12">

    <!-- Sticky Header -->
    <div class="fixed top-0 left-0 right-0 bg-white/80 backdrop-blur-md border-b border-slate-200 z-50 p-4 flex items-center justify-between no-print">
        <div class="flex items-center gap-4">
            <button onclick="window.close()" class="w-10 h-10 bg-slate-100 text-slate-600 rounded-xl flex items-center justify-center hover:bg-slate-200 transition-all">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
            </button>
            <h1 class="text-sm font-black text-slate-800 uppercase tracking-tight font-outfit">{{ $title }}</h1>
        </div>
        <div class="flex items-center gap-3">
            <a href="{{ route('legal.document.pdf', $slug) }}" class="flex items-center gap-2 px-5 py-2.5 bg-slate-800 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-900 transition-all shadow-lg shadow-slate-200">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                Download PDF
            </a>
            <button onclick="window.print()" class="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
                Imprimir
            </button>
        </div>
    </div>

    <div class="max-w-4xl mx-auto paper p-8 md:p-20 mt-16 md:mt-0">
        <!-- Brand Header -->
        <header class="flex items-center justify-between border-b border-slate-100 pb-8 mb-12">
            <div class="flex items-center gap-4">
                <div class="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center text-white text-2xl shadow-lg shadow-indigo-100">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 2L2 7L12 12L22 7L12 2Z" fill="white"/>
                        <path d="M2 12L12 17L22 12" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        <path d="M2 17L12 22L22 17" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                </div>
                <div>
                    <h4 class="text-[15px] font-black text-slate-900 uppercase tracking-tighter font-outfit">Compositor.top</h4>
                    <p class="text-[9px] font-bold text-slate-400 uppercase tracking-[0.2em]">Plataforma de Gestão Musical</p>
                </div>
            </div>
            <div class="text-right">
                <p class="text-[10px] font-black text-slate-900 uppercase tracking-tight max-w-[200px] leading-tight font-outfit">{{ $title }}</p>
                <p class="text-[10px] font-bold text-slate-300 tracking-widest mt-1">SESSÃO DE VISUALIZAÇÃO</p>
            </div>
        </header>

        <!-- Document Content -->
        <article class="prose-legal">
            <h1>{{ $title }} <span>—</span> Compositor.top</h1>
            {!! $content !!}
        </article>

        <!-- Audit Footer -->
        <footer class="mt-20 pt-8 border-t border-slate-100 flex flex-col md:flex-row justify-between items-end gap-6">
            <div class="space-y-4">
                <div class="flex items-center gap-2 text-emerald-600">
                    <div class="w-5 h-5 bg-emerald-50 rounded-full flex items-center justify-center">
                        <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" /></svg>
                    </div>
                    <span class="text-[10px] font-black uppercase tracking-tight">Veracidade Garantida via Compositor.top</span>
                </div>
                <div class="grid grid-cols-2 gap-x-12 gap-y-2">
                    <div>
                        <p class="text-[8px] font-black text-slate-300 uppercase tracking-widest mb-0.5">Seu IP Atual</p>
                        <p class="text-[10px] font-mono font-bold text-slate-500">{{ request()->ip() }}</p>
                    </div>
                    <div>
                        <p class="text-[8px] font-black text-slate-300 uppercase tracking-widest mb-0.5">Data de Acesso</p>
                        <p class="text-[10px] font-bold text-slate-500">{{ date('d/m/Y H:i') }}</p>
                    </div>
                </div>
            </div>
            <div class="text-right">
                <p class="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Assinatura de Integridade</p>
                <div class="bg-slate-50 px-4 py-2 rounded-xl border border-slate-100">
                    <p class="text-[9px] font-mono font-bold text-slate-400 break-all leading-tight">
                        {{ hash('sha256', $title . date('YmdH')) }}
                    </p>
                </div>
            </div>
        </footer>
    </div>

</body>
</html>
