<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Verificação de Audição - Compositor.top</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;800&family=JetBrains+Mono&display=swap" rel="stylesheet">
    <style>
        body { 
            background-color: #f1f5f9; 
            font-family: 'Outfit', sans-serif;
            background-image: radial-gradient(circle at 10% 20%, rgba(18, 174, 92, 0.05) 0%, transparent 20%),
                              radial-gradient(circle at 90% 80%, rgba(99, 102, 241, 0.05) 0%, transparent 20%);
            background-attachment: fixed;
        }
        .glass {
            background: rgba(255, 255, 255, 0.8);
            backdrop-filter: blur(12px);
            border: 1px solid rgba(255, 255, 255, 0.5);
        }
        @media print {
            .no-print { display: none !important; }
            body { padding: 0; background: white; }
            .shadow-2xl { shadow: none !important; }
        }
    </style>
</head>
<body class="min-h-screen flex items-center justify-center p-4 md:p-8">
    <div class="max-w-3xl w-full">
        <!-- Logo -->
        <div class="text-center mb-10">
            <img src="/images/logocompositortop.png" alt="Compositor.top" class="h-12 mx-auto mb-4 opacity-90">
            <h2 class="text-slate-500 text-[10px] font-black uppercase tracking-[0.3em]">Sistema de Validação de Licenciamentos</h2>
        </div>

        <div class="bg-white rounded-[40px] shadow-2xl shadow-slate-200/50 overflow-hidden border border-slate-100">
            <!-- Header -->
            <div class="bg-gradient-to-br from-[#12AE5C] to-[#0a6f3a] p-10 text-white relative overflow-hidden">
                <!-- Download Button -->
                <div class="absolute top-6 right-6 z-20 no-print">
                    <button onclick="window.print()" class="glass px-4 py-2 rounded-2xl flex items-center gap-2 text-xs font-black uppercase tracking-widest hover:bg-white/30 transition-all">
                        <i class="fas fa-download"></i>
                        Recibo de Audição
                    </button>
                </div>

                <div class="relative z-10 text-center">
                    <div class="inline-flex items-center justify-center w-24 h-24 bg-white/20 rounded-[35px] mb-6 backdrop-blur-md shadow-inner border border-white/30">
                        <i class="fas fa-headphones text-5xl"></i>
                    </div>
                    <h1 class="text-4xl font-black tracking-tighter mb-2">Audição Autêntica</h1>
                    <p class="text-white/90 font-medium">Esto licenciamento de audição foi emitida e verificada pelo Compositor.top</p>
                </div>
                <!-- Abstract BG patterns -->
                <div class="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-20 -mt-20 blur-3xl"></div>
                <div class="absolute bottom-0 left-0 w-64 h-64 bg-emerald-400/20 rounded-full -ml-20 -mb-20 blur-3xl"></div>
            </div>

            <div class="p-8 md:p-12 space-y-12">
                <!-- Status Badge -->
                <div class="flex justify-center">
                    <div class="bg-emerald-50 border border-emerald-100 px-6 py-2 rounded-full flex items-center gap-3">
                        <span class="relative flex h-3 w-3">
                            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span class="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                        </span>
                        <span class="text-emerald-600 font-black uppercase tracking-widest text-xs">Audição Ativa e Registrada</span>
                    </div>
                </div>

                <!-- Obras -->
                <div class="space-y-6">
                    <h3 class="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] text-center">Obras Liberadas para Audição</h3>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        @foreach($obras as $obra)
                            <div class="bg-slate-50 border border-slate-100 p-5 rounded-3xl flex items-center gap-4 group hover:bg-white hover:border-emerald-100 hover:shadow-lg hover:shadow-emerald-50 transition-all duration-300">
                                <div class="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                                    <i class="fas fa-headphones text-emerald-500"></i>
                                </div>
                                <div class="min-w-0">
                                    <div class="font-black text-slate-800 text-base leading-tight truncate">{{ $obra['titulo'] }}</div>
                                    <div class="text-xs text-slate-500 font-bold mt-1 uppercase tracking-wider">COMP: <span class="text-emerald-600">{{ $obra['compositor'] }}</span></div>
                                </div>
                            </div>
                        @endforeach
                    </div>
                </div>

                <!-- Info Grid -->
                <div class="grid grid-cols-2 md:grid-cols-3 gap-8 py-8 border-y border-slate-50">
                    <div>
                        <label class="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">ID DO DOCUMENTO</label>
                        <div class="text-lg font-bold text-slate-800 tracking-tight">{{ $payment->document_id }}</div>
                    </div>
                    <div>
                        <label class="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Usuário</label>
                        <div class="text-lg font-bold text-slate-800 tracking-tight">{{ $payment->receipt_customer_name }}</div>
                    </div>
                    <div class="col-span-2 md:col-span-1">
                        <label class="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Data Emissão</label>
                        <div class="text-lg font-bold text-slate-800 tracking-tight">{{ $dataOperacao }}</div>
                    </div>
                </div>

                <!-- Hash Section -->
                <div class="space-y-4">
                    <div class="flex items-center justify-between">
                        <label class="text-[10px] font-black text-slate-400 uppercase tracking-widest">Assinatura Criptográfica</label>
                        <i class="fas fa-fingerprint text-slate-300"></i>
                    </div>
                    <div class="bg-slate-50 rounded-2xl p-6 border border-slate-100 relative overflow-hidden group">
                        <div class="font-mono text-[10px] break-all text-slate-500 leading-relaxed relative z-10">
                            {{ $payment->verification_hash }}
                        </div>
                    </div>
                    <p class="text-[10px] text-slate-400 text-center font-medium leading-relaxed">
                        Este hash SHA-256 é gerado de forma única para esta transação, garantindo que o documento não foi alterado.<br>
                        A validade jurídica é assegurada pela plataforma Compositor.top.
                    </p>
                </div>
            </div>
            
            <!-- Footer -->
            <div class="bg-slate-50 p-8 text-center border-t border-slate-100">
                <p class="text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                    © {{ date('Y') }} Compositor.top • Tecnologia para o Mercado Musical
                </p>
            </div>
        </div>
        
        <!-- Back Button -->
        <div class="text-center mt-12 no-print">
            <a href="/" class="text-slate-500 hover:text-emerald-600 text-xs font-black uppercase tracking-widest transition-colors flex items-center justify-center gap-2">
                <i class="fas fa-arrow-left"></i>
                Voltar para a Plataforma
            </a>
        </div>
    </div>
</body>
</html>
