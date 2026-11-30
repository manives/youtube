<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Rifa;
use App\Models\RifaParticipante;
use App\Models\RifaCompra;
use App\Models\RifaResultado;
use App\Models\RifaGaleria;
use App\Models\RifaPayment;
use App\Models\RifaNumero;
use App\Services\LoteriaFederalService;
use App\Services\ParticipanteService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Carbon\Carbon;

class RifaController extends Controller
{
    protected $loteriaService;

    public function __construct(LoteriaFederalService $loteriaService)
    {
        $this->loteriaService = $loteriaService;
    }

    /**
     * Listar todas as rifas
     */
    public function index()
    {
        $rifas = Rifa::orderBy('created_at', 'desc')->paginate(15);
        
        // Carregar estatísticas para cada rifa
        $rifas->getCollection()->transform(function ($rifa) {
            $rifa->load(['numeros', 'participantes']);
            
            // Adicionar estatísticas calculadas
            $rifa->estatisticas = [
                'numeros_vendidos' => $rifa->numerosVendidos()->count(),
                'numeros_disponiveis' => $rifa->numerosDisponiveis()->count(),
                'numeros_reservados' => $rifa->numerosReservados()->count(),
                'total_participantes' => $rifa->participantes()->count(),
                'receita_total' => $rifa->receitaTotal(),
                'pagamentos_pagos' => \App\Models\RifaPayment::where('rifa_id', $rifa->id)->where('status', 'PAID')->count(),
                'pagamentos_pendentes' => \App\Models\RifaPayment::where('rifa_id', $rifa->id)->where('status', 'PENDING')->count(),
                'total_pagamentos' => \App\Models\RifaPayment::where('rifa_id', $rifa->id)->count(),
                'valor_potencial' => $rifa->total_numeros * $rifa->valor_numero,
                'percentual_vendido' => $rifa->percentualVendido(),
            ];
            
            return $rifa;
        });

        return view('admin.rifas.index', compact('rifas'));
    }

    /**
     * Exibir formulário de criação
     */
    public function create()
    {
        return view('admin.rifas.create');
    }

    /**
     * Salvar nova rifa
     */
    public function store(Request $request)
    {
        Log::info('=== INÍCIO CRIAÇÃO DE RIFA ===');
        Log::info('Dados recebidos:', $request->all());
        
        $request->validate([
            'slug' => 'required|string|unique:rifas,slug|max:50',
            'titulo' => 'required|string|max:255',
            'descricao' => 'nullable|string',
            'premio' => 'required|string|max:255',
            'valor_numero' => 'required|numeric|min:0.01',
            'tipo_range' => 'required|string|in:00-99,000-999,0000-9999',
            'data_inicio' => 'nullable|date',
            'data_fim' => 'nullable|date',
            'data_sorteio' => 'nullable|date',
            'concurso_loteria' => 'nullable|string|max:50',
            'link_sorteio' => 'nullable|url|max:255',
            'numero_sorteado' => 'nullable|string|max:20',
            'imagem_premio' => 'nullable|image|mimes:jpeg,png,jpg,gif,webp|max:2048',
            'imagem_cabecalho' => 'nullable|image|mimes:jpeg,png,jpg,gif,webp|max:2048',
            'imagem_cabecalho_position' => 'nullable|string|in:center,top,bottom,left,right,top left,top center,top right,center left,center center,center right,bottom left,bottom center,bottom right',
            'sbt_background_enabled' => 'nullable|boolean',
            'sbt_background_color' => 'nullable|string|regex:/^#[0-9A-Fa-f]{6}$/',
            'sbt_background_custom_css' => 'nullable|string',
            'sbt_svg_color' => 'nullable|string|regex:/^#[0-9A-Fa-f]{6}$/',
            'sbt_svg_file' => 'nullable|string|max:50',
            'sbt_background_size' => 'nullable|integer|min:200|max:1000',
            'sbt_background_repeat' => 'nullable|string|in:no-repeat,repeat,repeat-x,repeat-y,space,round',
            'sbt_background_position' => 'nullable|string|max:255',
            'sbt_background_attachment' => 'nullable|string|in:fixed,scroll,local',
            'regras' => 'nullable|string',
            'rodape_conteudo' => 'nullable|string',
            'rodape_background_color' => 'nullable|string|regex:/^#[0-9A-Fa-f]{6}$/',
            'rodape_alinhamento' => 'nullable|string|in:left,center,right',
            'numero_whatsapp' => 'nullable|string|max:20',
            'email_contato' => 'nullable|email|max:255',
            'modal_title_bg_color' => 'nullable|string|regex:/^#[0-9A-Fa-f]{6}$/',
            'mensagem_agradecimentos' => 'nullable|string',
            'galeria_produto' => 'nullable|array',
            'galeria_produto.*' => 'nullable|file|mimes:jpeg,png,jpg,gif,webp,mp4,mov,avi|max:10240',
            'galeria_problema' => 'nullable|array',
            'galeria_problema.*' => 'nullable|file|mimes:jpeg,png,jpg,gif,webp,mp4,mov,avi|max:10240'
        ]);

        DB::beginTransaction();

        try {
            // Upload da imagem do prêmio
            $imagemPremio = null;
            if ($request->hasFile('imagem_premio')) {
                $imagemPremio = $request->file('imagem_premio')->store('rifas/premios', 'public');
            }

            // Upload da imagem de cabeçalho
            $imagemCabecalho = null;
            if ($request->hasFile('imagem_cabecalho')) {
                $imagemCabecalho = $request->file('imagem_cabecalho')->store('rifas/cabecalhos', 'public');
            }

            // Calcular total_numeros baseado no tipo_range
            $totalNumeros = $this->calcularTotalNumeros($request->tipo_range);

            // Criar rifa
            $rifa = Rifa::create([
                'slug' => $request->slug,
                'titulo' => $request->titulo,
                'descricao' => $request->descricao,
                'premio' => $request->premio,
                'valor_numero' => $request->valor_numero,
                'total_numeros' => $totalNumeros,
                'tipo_range' => $request->tipo_range,
                'numeros_disponiveis' => $totalNumeros,
                'data_inicio' => $request->data_inicio,
                'data_fim' => $request->data_fim,
                'data_sorteio' => $request->data_sorteio,
                'concurso_loteria' => $request->concurso_loteria ?: '',
                'link_sorteio' => $request->link_sorteio ?: '',
                'numero_sorteado' => $request->numero_sorteado ?: '',
                'status' => 'rascunho',
                'imagem_premio' => $imagemPremio,
                'imagem_cabecalho' => $imagemCabecalho,
                'imagem_cabecalho_position' => $request->imagem_cabecalho_position,
            'sbt_background_enabled' => $request->has('sbt_background_enabled'),
            'sbt_background_color' => $request->sbt_background_color,
            'sbt_background_custom_css' => $request->sbt_background_custom_css,
            'sbt_svg_color' => $request->sbt_svg_color,
            'sbt_svg_file' => $request->sbt_svg_file,
            'sbt_background_size' => $request->sbt_background_size,
            'sbt_background_repeat' => $request->sbt_background_repeat,
            'sbt_background_position' => $request->sbt_background_position,
            'sbt_background_attachment' => $request->sbt_background_attachment,
                'regras' => $request->regras,
                'rodape_conteudo' => $request->rodape_conteudo,
                'rodape_background_color' => $request->rodape_background_color,
                'rodape_alinhamento' => $request->rodape_alinhamento,
                'numero_whatsapp' => $request->numero_whatsapp,
                'email_contato' => $request->email_contato,
                'modal_title_bg_color' => $request->modal_title_bg_color,
                'mensagem_agradecimentos' => $request->mensagem_agradecimentos
            ]);

            // Criar números da rifa
            $this->criarNumerosRifa($rifa);

            // Processar galeria do produto
            if ($request->hasFile('galeria_produto')) {
                foreach ($request->file('galeria_produto') as $file) {
                    $arquivo = $file->store('rifas/galerias/produto', 'public');
                    $tipoArquivo = str_starts_with($file->getMimeType(), 'image/') ? 'imagem' : 'video';

                    $rifa->galerias()->create([
                        'tipo' => 'produto',
                        'arquivo' => $arquivo,
                        'tipo_arquivo' => $tipoArquivo,
                        'ordem' => ($rifa->galerias()->where('tipo', 'produto')->max('ordem') ?? 0) + 1
                    ]);
                }
            }

            // Processar galeria do problema
            if ($request->hasFile('galeria_problema')) {
                foreach ($request->file('galeria_problema') as $file) {
                    $arquivo = $file->store('rifas/galerias/problema', 'public');
                    $tipoArquivo = str_starts_with($file->getMimeType(), 'image/') ? 'imagem' : 'video';

                    $rifa->galerias()->create([
                        'tipo' => 'problema',
                        'arquivo' => $arquivo,
                        'tipo_arquivo' => $tipoArquivo,
                        'ordem' => ($rifa->galerias()->where('tipo', 'problema')->max('ordem') ?? 0) + 1
                    ]);
                }
            }

            DB::commit();
            
            Log::info('Rifa criada com sucesso:', ['rifa_id' => $rifa->id, 'slug' => $rifa->slug]);

            if ($request->expectsJson()) {
                Log::info('Retornando JSON response');
                return response()->json([
                    'success' => true,
                    'message' => 'Rifa criada com sucesso!',
                    'redirect' => route('admin.rifas.index')
                ]);
            }

            Log::info('Retornando redirect');
            return redirect()->route('admin.rifas.index')
                           ->with('success', 'Rifa criada com sucesso!');

        } catch (\Exception $e) {
            DB::rollback();
            Log::error('Erro ao criar rifa: ' . $e->getMessage());

            if ($request->expectsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Erro ao criar rifa: ' . $e->getMessage()
                ], 422);
            }

            return back()->withErrors(['error' => 'Erro ao criar rifa. Tente novamente.'])
                        ->withInput();
        }
    }

    /**
     * Exibir detalhes da rifa
     */
    public function show(Rifa $rifa)
    {
        $rifa->refresh();
        $rifa->load(['numeros', 'participantes', 'compras', 'resultado' => function($query) {
            $query->with(['participante.participante']);
        }, 'galerias']);

        // Estatísticas
        $totalNumeros = $rifa->total_numeros;
        $numerosVendidos = $rifa->numerosVendidos()->count();
        $numerosReservados = $rifa->numerosReservados()->count();
        $numerosDisponiveis = $rifa->numerosDisponiveis()->count();
        $percentualVendido = $rifa->percentualVendido();
        // Receita total com base nos pagamentos aprovados (RifaPayment)
        $receitaTotal = \App\Models\RifaPayment::where('rifa_id', $rifa->id)
            ->where('status', 'PAID')
            ->sum('amount');
        $totalParticipantes = $rifa->participantes()->count();
        $totalCompras = \App\Models\RifaPayment::where('rifa_id', $rifa->id)
            ->where('status', 'PAID')
            ->count();

        return view('admin.rifas.show', compact(
            'rifa',
            'totalNumeros',
            'numerosVendidos',
            'numerosReservados',
            'numerosDisponiveis',
            'percentualVendido',
            'receitaTotal',
            'totalParticipantes',
            'totalCompras'
        ));
    }

    /**
     * Exibir formulário de edição
     */
    public function edit(Rifa $rifa)
    {
        $rifa->refresh();
        $rifa->load(['galerias']);
        return view('admin.rifas.edit', compact('rifa'));
    }

    /**
     * Atualizar rifa
     */
    public function update(Request $request, Rifa $rifa)
    {
        $request->validate([
            'slug' => 'required|string|max:50|unique:rifas,slug,' . $rifa->id,
            'titulo' => 'required|string|max:255',
            'descricao' => 'nullable|string',
            'premio' => 'required|string|max:255',
            'valor_numero' => 'required|numeric|min:0.01',
            'tipo_range' => 'required|string|in:00-99,000-999,0000-9999',
            'data_inicio' => 'nullable|date',
            'data_fim' => 'nullable|date',
            'data_sorteio' => 'nullable|date',
            'concurso_loteria' => 'nullable|string|max:50',
            'imagem_premio' => 'nullable|image|mimes:jpeg,png,jpg,gif,webp|max:2048',
            'imagem_cabecalho' => 'nullable|image|mimes:jpeg,png,jpg,gif,webp|max:2048',
            'imagem_cabecalho_position' => 'nullable|string|in:center,top,bottom,left,right,top left,top center,top right,center left,center center,center right,bottom left,bottom center,bottom right',
            'remover_imagem_premio' => 'nullable|string',
            'remover_imagem_cabecalho' => 'nullable|string',
            'galeria_produto' => 'nullable|array',
            'galeria_produto.*' => 'nullable|file|mimes:jpeg,png,jpg,gif,webp,mp4,mov,avi|max:10240',
            'galeria_problema' => 'nullable|array',
            'galeria_problema.*' => 'nullable|file|mimes:jpeg,png,jpg,gif,webp,mp4,mov,avi|max:10240',
            'sbt_background_enabled' => 'nullable|boolean',
            'sbt_background_color' => 'nullable|string|regex:/^#[0-9A-Fa-f]{6}$/',
            'sbt_background_custom_css' => 'nullable|string',
            'sbt_svg_color' => 'nullable|string|regex:/^#[0-9A-Fa-f]{6}$/',
            'sbt_svg_file' => 'nullable|string|max:50',
            'sbt_background_size' => 'nullable|integer|min:200|max:1000',
            'sbt_background_repeat' => 'nullable|string|in:no-repeat,repeat,repeat-x,repeat-y,space,round',
            'sbt_background_position' => 'nullable|string|max:255',
            'sbt_background_attachment' => 'nullable|string|in:fixed,scroll,local',
            'regras' => 'nullable|string',
            'rodape_conteudo' => 'nullable|string',
            'rodape_background_color' => 'nullable|string|max:7',
            'rodape_alinhamento' => 'nullable|string|in:left,center,right',
            'numero_whatsapp' => 'nullable|string|max:20',
            'email_contato' => 'nullable|email|max:255',
            'modal_title_bg_color' => 'nullable|string|max:7',
            'mensagem_agradecimentos' => 'nullable|string',
            'link_sorteio' => 'nullable|url|max:255',
            'numero_sorteado' => 'nullable|string|max:20',
            'title_galeria_produto' => 'nullable|string|max:255',
            'title_galeria_problema' => 'nullable|string|max:255',
            'title_premio' => 'nullable|string|max:255'
        ]);

        try {
            // Debug: verificar todos os dados recebidos
            Log::info('=== INÍCIO UPDATE RIFA ===');
            Log::info('Dados recebidos no update:', [
                'remover_imagem_premio' => $request->remover_imagem_premio,
                'remover_imagem_cabecalho' => $request->remover_imagem_cabecalho,
                'has_file_premio' => $request->hasFile('imagem_premio'),
                'has_file_cabecalho' => $request->hasFile('imagem_cabecalho'),
                'all_data' => $request->all()
            ]);

            // Debug: verificar todos os inputs brutos
            Log::info('Inputs brutos:', [
                'input_all' => $request->input(),
                'raw_content' => $request->getContent(),
                'method' => $request->method(),
                'is_ajax' => $request->ajax(),
                'content_type' => $request->header('Content-Type')
            ]);

            // Debug específico para campos de remoção
            Log::info('Verificação específica:', [
                'has_remover_premio' => $request->has('remover_imagem_premio'),
                'filled_remover_premio' => $request->filled('remover_imagem_premio'),
                'valor_remover_premio' => $request->remover_imagem_premio,
                'equals_1_premio' => $request->remover_imagem_premio == '1',
                'has_remover_cabecalho' => $request->has('remover_imagem_cabecalho'),
                'filled_remover_cabecalho' => $request->filled('remover_imagem_cabecalho'),
                'valor_remover_cabecalho' => $request->remover_imagem_cabecalho,
                'equals_1_cabecalho' => $request->remover_imagem_cabecalho == '1'
            ]);

            // Debug dos caminhos dos arquivos atuais
            Log::info('=== CAMINHOS DOS ARQUIVOS ATUAIS ===');
            Log::info('Imagem do prêmio:', [
                'valor_no_banco' => $rifa->imagem_premio,
                'caminho_storage' => $rifa->imagem_premio ? storage_path('app/public/' . $rifa->imagem_premio) : 'null',
                'caminho_public' => $rifa->imagem_premio ? public_path('storage/' . $rifa->imagem_premio) : 'null',
                'existe_storage' => $rifa->imagem_premio ? file_exists(storage_path('app/public/' . $rifa->imagem_premio)) : false,
                'existe_public' => $rifa->imagem_premio ? file_exists(public_path('storage/' . $rifa->imagem_premio)) : false
            ]);
            Log::info('Imagem do cabeçalho:', [
                'valor_no_banco' => $rifa->imagem_cabecalho,
                'caminho_storage' => $rifa->imagem_cabecalho ? storage_path('app/public/' . $rifa->imagem_cabecalho) : 'null',
                'caminho_public' => $rifa->imagem_cabecalho ? public_path('storage/' . $rifa->imagem_cabecalho) : 'null',
                'existe_storage' => $rifa->imagem_cabecalho ? file_exists(storage_path('app/public/' . $rifa->imagem_cabecalho)) : false,
                'existe_public' => $rifa->imagem_cabecalho ? file_exists(public_path('storage/' . $rifa->imagem_cabecalho)) : false
            ]);

            // Upload da nova imagem do prêmio
            if ($request->hasFile('imagem_premio')) {
                // Remover imagem anterior
                if ($rifa->imagem_premio) {
                    Storage::disk('public')->delete($rifa->imagem_premio);
                }

                $imagemPremio = $request->file('imagem_premio')->store('rifas/premios', 'public');
            } elseif ($request->filled('remover_imagem_premio') && $request->remover_imagem_premio == '1') {
                // Remover imagem atual se solicitado
                Log::info('=== REMOVENDO IMAGEM DO PRÊMIO ===');
                Log::info('Removendo imagem do prêmio', ['rifa_id' => $rifa->id, 'valor' => $request->remover_imagem_premio]);
                if ($rifa->imagem_premio) {
                    Log::info('Deletando arquivo do storage:', ['arquivo' => $rifa->imagem_premio]);

                    // Tentar com Storage primeiro
                    $deletedStorage = Storage::disk('public')->delete($rifa->imagem_premio);
                    Log::info('Resultado Storage::delete:', ['success' => $deletedStorage]);

                    // Tentar com PHP puro usando caminho absoluto
                    $caminhoAbsoluto = storage_path('app/public/' . $rifa->imagem_premio);
                    Log::info('Tentando deletar com PHP puro:', ['caminho' => $caminhoAbsoluto]);

                    if (file_exists($caminhoAbsoluto)) {
                        $deletedPhp = unlink($caminhoAbsoluto);
                        Log::info('Resultado unlink():', ['success' => $deletedPhp, 'arquivo_existia' => true]);
                    } else {
                        Log::info('Arquivo não encontrado:', ['caminho' => $caminhoAbsoluto]);

                        // Tentar caminho alternativo (public/storage)
                        $caminhoAlternativo = public_path('storage/' . $rifa->imagem_premio);
                        Log::info('Tentando caminho alternativo:', ['caminho' => $caminhoAlternativo]);

                        if (file_exists($caminhoAlternativo)) {
                            $deletedAlt = unlink($caminhoAlternativo);
                            Log::info('Resultado unlink() alternativo:', ['success' => $deletedAlt]);
                        } else {
                            Log::info('Arquivo não encontrado no caminho alternativo');
                        }
                    }
                }
                $imagemPremio = null;
                Log::info('Imagem do prêmio definida como null');
            } else {
                $imagemPremio = $rifa->imagem_premio;
            }

            // Upload da nova imagem de cabeçalho
            if ($request->hasFile('imagem_cabecalho')) {
                // Remover imagem anterior
                if ($rifa->imagem_cabecalho) {
                    Storage::disk('public')->delete($rifa->imagem_cabecalho);
                }

                $imagemCabecalho = $request->file('imagem_cabecalho')->store('rifas/cabecalhos', 'public');
            } elseif ($request->filled('remover_imagem_cabecalho') && $request->remover_imagem_cabecalho == '1') {
                // Remover imagem atual se solicitado
                Log::info('=== REMOVENDO IMAGEM DE CABEÇALHO ===');
                Log::info('Removendo imagem de cabeçalho', ['rifa_id' => $rifa->id, 'valor' => $request->remover_imagem_cabecalho]);
                if ($rifa->imagem_cabecalho) {
                    Log::info('Deletando arquivo do storage:', ['arquivo' => $rifa->imagem_cabecalho]);

                    // Tentar com Storage primeiro
                    $deletedStorage = Storage::disk('public')->delete($rifa->imagem_cabecalho);
                    Log::info('Resultado Storage::delete:', ['success' => $deletedStorage]);

                    // Tentar com PHP puro usando caminho absoluto
                    $caminhoAbsoluto = storage_path('app/public/' . $rifa->imagem_cabecalho);
                    Log::info('Tentando deletar com PHP puro:', ['caminho' => $caminhoAbsoluto]);

                    if (file_exists($caminhoAbsoluto)) {
                        $deletedPhp = unlink($caminhoAbsoluto);
                        Log::info('Resultado unlink():', ['success' => $deletedPhp, 'arquivo_existia' => true]);
                    } else {
                        Log::info('Arquivo não encontrado:', ['caminho' => $caminhoAbsoluto]);

                        // Tentar caminho alternativo (public/storage)
                        $caminhoAlternativo = public_path('storage/' . $rifa->imagem_cabecalho);
                        Log::info('Tentando caminho alternativo:', ['caminho' => $caminhoAlternativo]);

                        if (file_exists($caminhoAlternativo)) {
                            $deletedAlt = unlink($caminhoAlternativo);
                            Log::info('Resultado unlink() alternativo:', ['success' => $deletedAlt]);
                        } else {
                            Log::info('Arquivo não encontrado no caminho alternativo');
                        }
                    }
                }
                $imagemCabecalho = null;
                Log::info('Imagem de cabeçalho definida como null - será usado o background padrão');
            } else {
                $imagemCabecalho = $rifa->imagem_cabecalho;
            }

            // Verificar se o tipo_range foi alterado ANTES do update
            $tipoRangeAnterior = $rifa->tipo_range;
            $tipoRangeAlterado = $tipoRangeAnterior !== $request->tipo_range;

            // Calcular total_numeros baseado no tipo_range
            $totalNumeros = $this->calcularTotalNumeros($request->tipo_range);

            // Preparar dados de datas: se vier vazio, definir como null
            $dataInicio = $request->filled('data_inicio') && trim($request->data_inicio) !== '' ? $request->data_inicio : null;
            $dataFim = $request->filled('data_fim') && trim($request->data_fim) !== '' ? $request->data_fim : null;
            $dataSorteio = $request->filled('data_sorteio') && trim($request->data_sorteio) !== '' ? $request->data_sorteio : null;
            
            $rifa->update([
                'slug' => $request->slug,
                'titulo' => $request->titulo,
                'descricao' => $request->descricao,
                'premio' => $request->premio,
                'valor_numero' => $request->valor_numero,
                'total_numeros' => $totalNumeros,
                'numeros_disponiveis' => $totalNumeros,
                'tipo_range' => $request->tipo_range,
                'data_inicio' => $dataInicio,
                'data_fim' => $dataFim,
                'data_sorteio' => $dataSorteio,
                'concurso_loteria' => $request->concurso_loteria ?: $rifa->concurso_loteria,
                'link_sorteio' => $request->link_sorteio ?: $rifa->link_sorteio,
                'numero_sorteado' => $request->numero_sorteado ?: $rifa->numero_sorteado,
                'imagem_premio' => $imagemPremio,
                'imagem_cabecalho' => $imagemCabecalho,
                'imagem_cabecalho_position' => $request->imagem_cabecalho_position,
            'sbt_background_enabled' => $request->has('sbt_background_enabled'),
            'sbt_background_color' => $request->sbt_background_color,
            'sbt_background_custom_css' => $request->sbt_background_custom_css,
            'sbt_svg_color' => $request->sbt_svg_color,
            'sbt_svg_file' => $request->sbt_svg_file,
            'sbt_background_size' => $request->sbt_background_size,
            'sbt_background_repeat' => $request->sbt_background_repeat,
            'sbt_background_position' => $request->sbt_background_position,
            'sbt_background_attachment' => $request->sbt_background_attachment,
                'regras' => $request->regras,
                'rodape_conteudo' => $request->rodape_conteudo,
                'rodape_background_color' => $request->rodape_background_color,
                'rodape_alinhamento' => $request->rodape_alinhamento,
                'numero_whatsapp' => $request->numero_whatsapp,
                'email_contato' => $request->email_contato,
                'modal_title_bg_color' => $request->modal_title_bg_color,
                'mensagem_agradecimentos' => $request->mensagem_agradecimentos,
                'title_galeria_produto' => $request->title_galeria_produto,
                'title_galeria_problema' => $request->title_galeria_problema,
                'title_premio' => $request->title_premio
            ]);
            
            // Se número sorteado foi preenchido, processar o ganhador
            if ($request->filled('numero_sorteado')) {
                // Calcular número ganhador baseado no tipo da rifa
                $loteriaService = app(LoteriaFederalService::class);
                $numerosSorteados = explode('|', $request->numero_sorteado); // formato "48|94|26|23|05"
                $numGanhador = $loteriaService->extrairNumeroRifaPorTipo($numerosSorteados, $rifa->tipo_range);
                
                $rifa->update([
                    'num_ganhador' => $numGanhador,
                    'sorteio_realizado' => true,
                    'status' => 'sorteada'
                ]);
            }

            Log::info('Rifa atualizada:', [
                'rifa_id' => $rifa->id,
                'imagem_premio' => $imagemPremio,
                'imagem_cabecalho' => $imagemCabecalho
            ]);

            // Verificar se realmente foi atualizado
            $rifa->refresh();
            Log::info('Verificação pós-update:', [
                'imagem_premio_atual' => $rifa->imagem_premio,
                'imagem_cabecalho_atual' => $rifa->imagem_cabecalho
            ]);

            // Processar galeria do produto
            if ($request->hasFile('galeria_produto')) {
                foreach ($request->file('galeria_produto') as $file) {
                    $arquivo = $file->store('rifas/galerias/produto', 'public');
                    $tipoArquivo = str_starts_with($file->getMimeType(), 'image/') ? 'imagem' : 'video';

                    $rifa->galerias()->create([
                        'tipo' => 'produto',
                        'arquivo' => $arquivo,
                        'tipo_arquivo' => $tipoArquivo,
                        'ordem' => ($rifa->galerias()->where('tipo', 'produto')->max('ordem') ?? 0) + 1
                    ]);
                }
            }

            // Processar galeria do problema
            if ($request->hasFile('galeria_problema')) {
                foreach ($request->file('galeria_problema') as $file) {
                    $arquivo = $file->store('rifas/galerias/problema', 'public');
                    $tipoArquivo = str_starts_with($file->getMimeType(), 'image/') ? 'imagem' : 'video';

                    $rifa->galerias()->create([
                        'tipo' => 'problema',
                        'arquivo' => $arquivo,
                        'tipo_arquivo' => $tipoArquivo,
                        'ordem' => ($rifa->galerias()->where('tipo', 'problema')->max('ordem') ?? 0) + 1
                    ]);
                }
            }

            // Regenerar números se o tipo_range foi alterado
            if ($tipoRangeAlterado) {
                Log::info('Tipo de range alterado, regenerando números:', [
                    'anterior' => $tipoRangeAnterior,
                    'novo' => $request->tipo_range
                ]);
                
                // Deletar números existentes
                $rifa->numeros()->delete();
                
                // Regenerar números com o novo range
                $this->criarNumerosRifa($rifa);
                
                Log::info('Números regenerados com sucesso');
            }

            return response()->json([
                'success' => true,
                'message' => 'Rifa atualizada com sucesso!'
            ]);

        } catch (\Exception $e) {
            Log::error('Erro ao atualizar rifa: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => 'Erro ao atualizar rifa. Tente novamente.'
            ], 500);
        }

        
    }

    /**
     * Alterar status da rifa
     */
    public function alterarStatus(Request $request, Rifa $rifa)
    {
        $request->validate([
            'status' => 'required|in:rascunho,ativa,pausada,finalizada,sorteada'
        ]);

        $rifa->update(['status' => $request->status]);

        if ($request->ajax() || $request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => 'Status da rifa alterado com sucesso!'
            ]);
        }

        return back()->with('success', 'Status da rifa alterado com sucesso!');
    }

    /**
     * Realizar sorteio / Validar sorteio
     */
    public function realizarSorteio(Request $request, Rifa $rifa)
    {
        // Permitir validação para rifas finalizadas ou sorteadas (permite revalidação)
        if (!$rifa->podeSerSorteada() && !($rifa->status === 'finalizada' || $rifa->status === 'sorteada')) {
            $error = 'Esta rifa não pode ser sorteada no momento.';
            
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json(['success' => false, 'error' => $error], 400);
            }
            
            return back()->withErrors(['error' => $error]);
        }

        try {
            // Obter resultado da Loteria Federal da Caixa
            $concursoLoteria = $rifa->concurso_loteria;

            if ($concursoLoteria) {
                $resultadoLoteria = $this->loteriaService->obterConcursoFederal($concursoLoteria);
            } else {
                $resultadoLoteria = $this->loteriaService->obterUltimoConcursoFederal();
            }

            if (!$resultadoLoteria['success']) {
                $error = 'Erro ao obter resultado da Loteria Federal: ' . ($resultadoLoteria['error'] ?? 'Erro desconhecido');
                
                if ($request->ajax() || $request->wantsJson()) {
                    return response()->json(['success' => false, 'error' => $error], 400);
                }
                
                return back()->withErrors(['error' => $error]);
            }

            // Validar se a data do concurso corresponde à data de sorteio da rifa
            if ($rifa->data_sorteio && $resultadoLoteria['data']) {
                // A API da Caixa retorna a data no formato brasileiro (DD/MM/YYYY)
                // Precisamos fazer o parse correto usando createFromFormat
                try {
                    $dataConcurso = Carbon::createFromFormat('d/m/Y', $resultadoLoteria['data'])->format('Y-m-d');
                } catch (\Exception $e) {
                    // Se falhar, tentar parse padrão (pode ser que já venha em outro formato)
                    $dataConcurso = Carbon::parse($resultadoLoteria['data'])->format('Y-m-d');
                }
                $dataSorteioRifa = Carbon::parse($rifa->data_sorteio)->format('Y-m-d');
                
                if ($dataConcurso !== $dataSorteioRifa) {
                    Log::warning('Data do concurso não corresponde à data de sorteio da rifa', [
                        'rifa_id' => $rifa->id,
                        'data_concurso' => $dataConcurso,
                        'data_sorteio_rifa' => $dataSorteioRifa,
                        'concurso' => $resultadoLoteria['concurso']
                    ]);
                    
                    $error = "A data do concurso ({$dataConcurso}) não corresponde à data de sorteio informada na rifa ({$dataSorteioRifa}). Por favor, verifique a data de sorteio ou aguarde o concurso correto.";
                    
                    if ($request->ajax() || $request->wantsJson()) {
                        return response()->json(['success' => false, 'error' => $error], 400);
                    }
                    
                    return back()->withErrors(['error' => $error]);
                }
            }

            // Extrair número da rifa baseado no tipo_range (00-99, 000-999, 0000-9999)
            $tipoRange = $rifa->tipo_range ?? '000-999';
            $numeroSorteado = $this->loteriaService->extrairNumeroRifaFederal(
                $resultadoLoteria['numeros_sorteados'],
                $tipoRange
            );

            if (!$numeroSorteado) {
                $error = 'Não foi possível extrair número da rifa do resultado da loteria.';
                
                if ($request->ajax() || $request->wantsJson()) {
                    return response()->json(['success' => false, 'error' => $error], 400);
                }
                
                return back()->withErrors(['error' => $error]);
            }

            // Verificar se já existe resultado (para permitir revalidação)
            $resultado = $rifa->resultado;
            
            if ($resultado) {
                // Atualizar resultado existente
                $resultado->update([
                    'numero_sorteado' => $numeroSorteado,
                    'concurso_loteria' => $resultadoLoteria['concurso'],
                    'dados_loteria' => $resultadoLoteria,
                    'link_sorteio' => $resultadoLoteria['url_oficial'] ?? 'https://loterias.caixa.gov.br/Paginas/Federal.aspx',
                    'sorteado_em' => now()
                ]);
                
                // Gerar novo hash de verificação
                $resultado->hash_verificacao = $resultado->gerarHashVerificacao();
                $resultado->save();
            } else {
                // Criar novo resultado (usando o método do modelo que já trata o hash)
                $resultado = RifaResultado::criarResultado(
                    $rifa,
                    $numeroSorteado,
                    $resultadoLoteria['concurso'],
                    $resultadoLoteria,
                    $resultadoLoteria['url_oficial'] ?? 'https://loterias.caixa.gov.br/Paginas/Federal.aspx'
                );
            }
            
            // Buscar participante que possui o número sorteado (atualizar se necessário)
            $participante = $rifa->participantes()
                               ->whereHas('numeros', function($query) use ($numeroSorteado) {
                                   $query->where('numero', $numeroSorteado)
                                         ->where('status', 'vendido');
                               })
                               ->first();

            if ($participante) {
                $resultado->update(['participante_id' => $participante->id]);
            } else {
                // Se não encontrou participante, limpar o participante_id anterior
                $resultado->update(['participante_id' => null]);
            }

            // Atualizar status da rifa
            $rifa->update([
                'status' => 'sorteada',
                'numero_sorteado' => $numeroSorteado,
                'sorteio_realizado' => true,
                'concurso_loteria' => $resultadoLoteria['concurso'],
                'link_sorteio' => $resultadoLoteria['url_oficial'] ?? 'https://loterias.caixa.gov.br/Paginas/Federal.aspx'
            ]);

            Log::info('Sorteio realizado com sucesso', [
                'rifa_id' => $rifa->id,
                'numero_sorteado' => $numeroSorteado,
                'concurso' => $resultadoLoteria['concurso'],
                'participante_id' => $participante->id ?? null
            ]);

            $numeroFormatado = str_pad($numeroSorteado, strlen((string)($rifa->total_numeros - 1)), '0', STR_PAD_LEFT);
            $mensagem = 'Sorteio realizado com sucesso! Número sorteado: ' . $numeroFormatado;

            // Se for requisição AJAX, retornar JSON
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => true,
                    'message' => $mensagem,
                    'numero_sorteado' => $numeroFormatado,
                    'concurso' => $resultadoLoteria['concurso'],
                    'redirect' => route('admin.rifas.show', $rifa)
                ]);
            }

            return redirect()->route('admin.rifas.show', $rifa)
                           ->with('success', $mensagem);

        } catch (\Exception $e) {
            Log::error('Erro ao realizar sorteio: ' . $e->getMessage(), [
                'rifa_id' => $rifa->id,
                'trace' => $e->getTraceAsString(),
                'file' => $e->getFile(),
                'line' => $e->getLine()
            ]);

            // Retornar mensagem de erro mais específica
            $error = $e->getMessage();
            
            // Se a mensagem for muito técnica, usar uma mensagem genérica
            if (strlen($error) > 200 || strpos($error, 'SQLSTATE') !== false) {
                $error = 'Erro ao realizar sorteio. Verifique os logs para mais detalhes.';
            }
            
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => false, 
                    'error' => $error,
                    'debug' => config('app.debug') ? [
                        'message' => $e->getMessage(),
                        'file' => $e->getFile(),
                        'line' => $e->getLine()
                    ] : null
                ], 500);
            }

            return back()->withErrors(['error' => $error]);
        }
    }

    /**
     * Inserir resultado da API manualmente
     */
    public function inserirResultadoManual(Request $request, Rifa $rifa)
    {
        // Permitir validação para rifas finalizadas ou sorteadas (permite revalidação)
        if (!$rifa->podeSerSorteada() && !($rifa->status === 'finalizada' || $rifa->status === 'sorteada')) {
            $error = 'Esta rifa não pode ser sorteada no momento.';
            
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json(['success' => false, 'error' => $error], 400);
            }
            
            return back()->withErrors(['error' => $error]);
        }

        $request->validate([
            'json_resultado' => 'required|string',
        ]);

        try {
            // Decodificar o JSON
            $jsonResultado = json_decode($request->json_resultado, true);
            
            if (json_last_error() !== JSON_ERROR_NONE) {
                $error = 'JSON inválido: ' . json_last_error_msg();
                
                if ($request->ajax() || $request->wantsJson()) {
                    return response()->json(['success' => false, 'error' => $error], 400);
                }
                
                return back()->withErrors(['error' => $error]);
            }

            // Validar campos obrigatórios
            if (!isset($jsonResultado['numero']) || !isset($jsonResultado['listaDezenas'])) {
                $error = 'JSON inválido: campos obrigatórios ausentes (numero, listaDezenas)';
                
                if ($request->ajax() || $request->wantsJson()) {
                    return response()->json(['success' => false, 'error' => $error], 400);
                }
                
                return back()->withErrors(['error' => $error]);
            }

            // Converter para o formato esperado pelo sistema
            $resultadoLoteria = [
                'success' => true,
                'concurso' => $jsonResultado['numero'],
                'data' => $jsonResultado['dataApuracao'] ?? null,
                'numeros_sorteados' => $jsonResultado['listaDezenas'] ?? [],
                'premios' => $jsonResultado['listaRateioPremio'] ?? [],
                'url_oficial' => 'https://loterias.caixa.gov.br/Paginas/Federal.aspx',
                'tipo_loteria' => 'federal',
                'dados_completos' => $jsonResultado // Manter dados completos
            ];

            // Validar se o concurso corresponde ao cadastrado na rifa (se houver)
            if ($rifa->concurso_loteria && $rifa->concurso_loteria != $resultadoLoteria['concurso']) {
                $error = "O concurso informado ({$resultadoLoteria['concurso']}) não corresponde ao concurso cadastrado na rifa ({$rifa->concurso_loteria}).";
                
                if ($request->ajax() || $request->wantsJson()) {
                    return response()->json(['success' => false, 'error' => $error], 400);
                }
                
                return back()->withErrors(['error' => $error]);
            }

            // Validar se a data do concurso corresponde à data de sorteio da rifa
            if ($rifa->data_sorteio && $resultadoLoteria['data']) {
                try {
                    $dataConcurso = Carbon::createFromFormat('d/m/Y', $resultadoLoteria['data'])->format('Y-m-d');
                } catch (\Exception $e) {
                    $dataConcurso = Carbon::parse($resultadoLoteria['data'])->format('Y-m-d');
                }
                $dataSorteioRifa = Carbon::parse($rifa->data_sorteio)->format('Y-m-d');
                
                if ($dataConcurso !== $dataSorteioRifa) {
                    Log::warning('Data do concurso não corresponde à data de sorteio da rifa', [
                        'rifa_id' => $rifa->id,
                        'data_concurso' => $dataConcurso,
                        'data_sorteio_rifa' => $dataSorteioRifa,
                        'concurso' => $resultadoLoteria['concurso']
                    ]);
                }
            }

            // Extrair número da rifa baseado no tipo_range
            $tipoRange = $rifa->tipo_range ?? '000-999';
            $numeroSorteado = $this->loteriaService->extrairNumeroRifaFederal(
                $resultadoLoteria['numeros_sorteados'],
                $tipoRange
            );

            if (!$numeroSorteado) {
                $error = 'Não foi possível extrair número da rifa do resultado da loteria.';
                
                if ($request->ajax() || $request->wantsJson()) {
                    return response()->json(['success' => false, 'error' => $error], 400);
                }
                
                return back()->withErrors(['error' => $error]);
            }

            // Verificar se já existe resultado (para permitir revalidação)
            $resultado = $rifa->resultado;
            
            if ($resultado) {
                // Atualizar resultado existente
                $resultado->update([
                    'numero_sorteado' => $numeroSorteado,
                    'concurso_loteria' => $resultadoLoteria['concurso'],
                    'dados_loteria' => $resultadoLoteria,
                    'link_sorteio' => $resultadoLoteria['url_oficial'],
                    'sorteado_em' => now()
                ]);
                
                // Gerar novo hash de verificação
                $resultado->hash_verificacao = $resultado->gerarHashVerificacao();
                $resultado->save();
            } else {
                // Criar novo resultado
                $resultado = RifaResultado::criarResultado(
                    $rifa,
                    $numeroSorteado,
                    $resultadoLoteria['concurso'],
                    $resultadoLoteria,
                    $resultadoLoteria['url_oficial']
                );
            }
            
            // Buscar participante que possui o número sorteado
            $participante = $rifa->participantes()
                               ->whereHas('numeros', function($query) use ($numeroSorteado) {
                                   $query->where('numero', $numeroSorteado)
                                         ->where('status', 'vendido');
                               })
                               ->first();

            if ($participante) {
                $resultado->update(['participante_id' => $participante->id]);
            } else {
                $resultado->update(['participante_id' => null]);
            }

            // Atualizar status da rifa
            $rifa->update([
                'status' => 'sorteada',
                'numero_sorteado' => $numeroSorteado,
                'sorteio_realizado' => true,
                'concurso_loteria' => $resultadoLoteria['concurso'],
                'link_sorteio' => $resultadoLoteria['url_oficial']
            ]);

            Log::info('Resultado inserido manualmente com sucesso', [
                'rifa_id' => $rifa->id,
                'numero_sorteado' => $numeroSorteado,
                'concurso' => $resultadoLoteria['concurso'],
                'participante_id' => $participante->id ?? null
            ]);

            $numeroFormatado = str_pad($numeroSorteado, strlen((string)($rifa->total_numeros - 1)), '0', STR_PAD_LEFT);
            $mensagem = 'Resultado inserido com sucesso! Número sorteado: ' . $numeroFormatado;

            // Se for requisição AJAX, retornar JSON
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => true,
                    'message' => $mensagem,
                    'numero_sorteado' => $numeroFormatado,
                    'concurso' => $resultadoLoteria['concurso']
                ]);
            }
            
            return back()->with('success', $mensagem);
        } catch (\Exception $e) {
            Log::error('Erro ao inserir resultado manual', [
                'rifa_id' => $rifa->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            $error = 'Erro ao inserir resultado: ' . $e->getMessage();
            
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json(['success' => false, 'error' => $error], 500);
            }
            
            return back()->withErrors(['error' => $error]);
        }
    }

    /**
     * Registrar número sorteado manualmente (Loteria Federal externa)
     */
    public function registrarNumeroSorteado(Request $request, Rifa $rifa)
    {
        $request->validate([
            'numero_sorteado' => 'required|string|max:20',
            'concurso_loteria' => 'nullable|string|max:50',
            'link_sorteio' => 'nullable|url|max:255',
            'observacoes' => 'nullable|string|max:1000'
        ]);

        // Verificar se a rifa está finalizada
        if ($rifa->status !== 'finalizada') {
            return back()->withErrors(['error' => 'A rifa precisa estar finalizada para registrar o número sorteado.']);
        }

        // Verificar se já existe resultado
        if ($rifa->resultado) {
            return back()->withErrors(['error' => 'Esta rifa já possui um número sorteado registrado.']);
        }

        try {
            // Normalizar número (remover zeros à esquerda para comparação)
            $numeroSorteado = ltrim($request->numero_sorteado, '0');
            if (empty($numeroSorteado)) {
                $numeroSorteado = '0';
            }

            // Verificar se o número existe na rifa
            $numeroExiste = $rifa->numeros()->where('numero', $numeroSorteado)->exists();
            if (!$numeroExiste) {
                return back()->withErrors(['error' => 'O número informado não existe nesta rifa.']);
            }

            // Criar resultado manualmente
            $resultado = RifaResultado::create([
                'rifa_id' => $rifa->id,
                'numero_sorteado' => $numeroSorteado,
                'concurso_loteria' => $request->concurso_loteria ?? 'Manual',
                'dados_loteria' => [
                    'concurso' => $request->concurso_loteria ?? 'Manual',
                    'registrado_manual' => true,
                    'link_sorteio' => $request->link_sorteio
                ],
                'link_sorteio' => $request->link_sorteio,
                'observacoes' => $request->observacoes,
                'sorteado_em' => now()
            ]);

            // Buscar participante que possui o número sorteado
            $participante = $rifa->participantes()
                               ->whereHas('numeros', function($query) use ($numeroSorteado) {
                                   $query->where('numero', $numeroSorteado)
                                         ->where('status', 'vendido');
                               })
                               ->first();

            if ($participante) {
                $resultado->update(['participante_id' => $participante->id]);
            }

            // Gerar hash de verificação
            $resultado->hash_verificacao = $resultado->gerarHashVerificacao();
            $resultado->save();

            // Atualizar status da rifa e campos relacionados
            $rifa->update([
                'status' => 'sorteada',
                'numero_sorteado' => $numeroSorteado,
                'sorteio_realizado' => true,
                'concurso_loteria' => $request->concurso_loteria ?? $rifa->concurso_loteria,
                'link_sorteio' => $request->link_sorteio ?? $rifa->link_sorteio
            ]);

            Log::info('Número sorteado registrado manualmente', [
                'rifa_id' => $rifa->id,
                'numero_sorteado' => $numeroSorteado,
                'participante_id' => $participante->id ?? null
            ]);

            return redirect()->route('admin.rifas.show', $rifa)
                           ->with('success', 'Número sorteado registrado com sucesso! Número: ' . str_pad($numeroSorteado, strlen((string)($rifa->total_numeros - 1)), '0', STR_PAD_LEFT));

        } catch (\Exception $e) {
            Log::error('Erro ao registrar número sorteado: ' . $e->getMessage(), [
                'rifa_id' => $rifa->id,
                'numero_sorteado' => $request->numero_sorteado,
                'trace' => $e->getTraceAsString()
            ]);

            return back()->withErrors(['error' => 'Erro ao registrar número sorteado. Tente novamente.']);
        }
    }

    /**
     * Exibir participantes da rifa
     */
    public function participantes(Rifa $rifa)
    {
        $participantes = $rifa->participantes()
                             ->with(['numeros' => function($query) {
                                 $query->where('status', 'vendido');
                             }])
                             ->orderBy('created_at', 'desc')
                             ->paginate(20);

        return view('admin.rifas.participantes', compact('rifa', 'participantes'));
    }

    /**
     * Exibir compras da rifa
     */
    public function compras(Rifa $rifa)
    {
        // Exibir a lista de pagamentos efetivados para a rifa
        // Buscar com eager loading do participante para obter email em tempo real
        $compras = RifaPayment::with(['participante.participante', 'clearedBy'])
            ->where('rifa_id', $rifa->id)
            ->orderBy('created_at', 'desc')
            ->paginate(20);

        return view('admin.rifas.compras', compact('rifa', 'compras'));
    }

    /**
     * Consultar detalhes do pagamento na API do PagBank
     */
    public function consultarApiPagamento(Rifa $rifa, int $paymentId)
    {
        try {
            $payment = RifaPayment::findOrFail($paymentId);
            
            // Verificar se o pagamento pertence à rifa
            if ($payment->rifa_id !== $rifa->id) {
                return response()->json([
                    'success' => false,
                    'message' => 'Pagamento não pertence a esta rifa'
                ], 403);
            }
            
            if (!$payment->order_id) {
                return response()->json([
                    'success' => false,
                    'message' => 'Este pagamento não possui order_id para consulta'
                ], 404);
            }

            // Consultar API do PagBank
            $response = \Illuminate\Support\Facades\Http::withHeaders([
                'Authorization' => 'Bearer ' . config('pagbank.token'),
                'Content-Type' => 'application/json',
                'x-api-version' => '4.0'
            ])->get(config('pagbank.api_url') . '/orders/' . $payment->order_id);

            if ($response->successful()) {
                $responseData = $response->json();

                Log::info('Consulta API PagBank via admin', [
                    'payment_id' => $payment->id,
                    'order_id' => $payment->order_id,
                    'rifa_id' => $rifa->id
                ]);

                return response()->json([
                    'success' => true,
                    'response' => $responseData,
                    'order_id' => $payment->order_id
                ]);
            } else {
                Log::error('Erro ao consultar API PagBank', [
                    'payment_id' => $payment->id,
                    'order_id' => $payment->order_id,
                    'status' => $response->status(),
                    'body' => $response->body()
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'Erro ao consultar API do PagBank',
                    'status' => $response->status(),
                    'error' => $response->json() ?? $response->body()
                ], $response->status());
            }

        } catch (\Exception $e) {
            Log::error('Exceção ao consultar API PagBank', [
                'payment_id' => $payment->id,
                'order_id' => $payment->order_id ?? 'N/A',
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Erro interno ao consultar API',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Validar pagamento consultando API do PagBank e atualizar status se necessário
     */
    public function validarPagamento(Rifa $rifa, int $paymentId)
    {
        try {
            $payment = RifaPayment::where('rifa_id', $rifa->id)->findOrFail($paymentId);
            
            if (!$payment->order_id) {
                return response()->json([
                    'success' => false,
                    'message' => 'Este pagamento não possui order_id para validação'
                ], 400);
            }

            // Consultar API do PagBank
            $token = config('pagbank.token');
            $baseUrl = config('pagbank.api_url');
            
            $response = \Illuminate\Support\Facades\Http::withHeaders([
                'Authorization' => "Bearer {$token}",
                'Content-Type' => 'application/json',
                'Accept' => 'application/json',
                'x-api-version' => '4.0'
            ])->timeout(30)->get("{$baseUrl}/orders/{$payment->order_id}");

            if (!$response->successful()) {
                Log::error('Erro ao consultar API PagBank para validação', [
                    'payment_id' => $payment->id,
                    'order_id' => $payment->order_id,
                    'status' => $response->status(),
                    'body' => $response->body()
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'Erro ao consultar API do PagBank',
                    'status_code' => $response->status()
                ], $response->status());
            }

            $apiData = $response->json();
            
            // Extrair status da API
            $apiStatus = null;
            $chargeStatus = null;
            $chargeId = null;
            $paidAt = null;
            
            if (isset($apiData['charges']) && is_array($apiData['charges']) && count($apiData['charges']) > 0) {
                $charge = $apiData['charges'][0];
                $chargeStatus = $charge['status'] ?? null;
                
                // Extrair charge_id usando a mesma lógica do webhook
                // Buscar ID da transação (UUID que aparece no comprovante)
                $transactionUuid = null;
                foreach ($charge as $key => $value) {
                    if (is_string($value) && preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $value)) {
                        $keyLower = strtolower($key);
                        if (stripos($keyLower, 'transaction') !== false || 
                            stripos($keyLower, 'payment') !== false ||
                            (stripos($keyLower, 'id') !== false && stripos($keyLower, 'charge') === false)) {
                            $transactionUuid = $value;
                            break;
                        }
                    }
                    
                    // Buscar recursivamente em arrays
                    if (is_array($value)) {
                        $found = $this->buscarTransactionIdRecursivo($value);
                        if ($found) {
                            $transactionUuid = $found;
                            break;
                        }
                    }
                }
                
                // Se não encontrou UUID, usar charges[0].id como fallback
                $chargeId = $transactionUuid ?: ($charge['id'] ?? null);
                
                // Extrair paid_at se disponível
                if (isset($charge['paid_at']) && !empty($charge['paid_at'])) {
                    try {
                        $paidAt = \Carbon\Carbon::parse($charge['paid_at']);
                    } catch (\Exception $e) {
                        Log::warning('Não foi possível parsear paid_at da API', [
                            'paid_at' => $charge['paid_at'] ?? null,
                            'payment_id' => $payment->id
                        ]);
                    }
                }
            }
            
            $apiStatus = $apiData['status'] ?? null;
            $finalStatus = $chargeStatus ?? $apiStatus;
            
            // Verificar se o pagamento está confirmado na API
            $shouldBePaid = in_array($finalStatus, ['PAID', 'AUTHORIZED', 'COMPLETED', 'AVAILABLE']);
            
            $oldStatus = $payment->status;
            $updated = false;
            
            // Preparar dados de atualização
            $updateData = [
                'payment_data' => array_merge($payment->payment_data ?? [], $apiData)
            ];
            
            // Preencher campos ausentes mesmo que já esteja PAID
            $needUpdate = false;
            
            // Atualizar charge_id se estiver ausente e disponível na API
            if (!$payment->charge_id && $chargeId) {
                $updateData['charge_id'] = $chargeId;
                $needUpdate = true;
            }
            
            // Atualizar status se necessário
            if ($shouldBePaid && $payment->status !== 'PAID') {
                $updateData['status'] = 'PAID';
                $needUpdate = true;
                $updated = true;
            }
            
            // Atualizar paid_at se não estiver definido
            if (!$payment->paid_at && $paidAt) {
                $updateData['paid_at'] = $paidAt;
                $needUpdate = true;
            } elseif (!$payment->paid_at && !$paidAt && $shouldBePaid) {
                // Se não tiver paid_at na API mas estiver confirmado, usar now()
                $updateData['paid_at'] = now();
                $needUpdate = true;
            }
            
            // Atualizar se houver algo para atualizar
            if ($needUpdate) {
                $payment->update($updateData);
                
                // Se mudou para PAID, processar compra confirmada
                if ($updated) {
                    $this->processarCompraConfirmada($payment);
                }
                
                $fieldsUpdated = [];
                if ($updated) {
                    $fieldsUpdated[] = 'status';
                }
                if (isset($updateData['charge_id'])) {
                    $fieldsUpdated[] = 'charge_id';
                }
                if (isset($updateData['paid_at'])) {
                    $fieldsUpdated[] = 'paid_at';
                }
                
                Log::info('Pagamento validado e atualizado via admin', [
                    'payment_id' => $payment->id,
                    'order_id' => $payment->order_id,
                    'rifa_id' => $rifa->id,
                    'old_status' => $oldStatus,
                    'new_status' => $payment->status,
                    'api_status' => $finalStatus,
                    'fields_updated' => $fieldsUpdated,
                    'charge_id' => $chargeId
                ]);
                
                $message = $updated 
                    ? 'Pagamento validado e atualizado para PAID com sucesso!'
                    : 'Campos ausentes foram preenchidos com dados da API.';
                
                if (isset($updateData['charge_id'])) {
                    $message .= ' Charge ID preenchido.';
                }
                
                return response()->json([
                    'success' => true,
                    'updated' => $updated,
                    'fields_updated' => $fieldsUpdated,
                    'old_status' => $oldStatus,
                    'new_status' => $payment->status,
                    'api_status' => $finalStatus,
                    'charge_id' => $chargeId,
                    'message' => $message
                ]);
            } else {
                // Status não precisa ser atualizado
                $message = $shouldBePaid 
                    ? 'O pagamento já está com status PAID no banco de dados.'
                    : "O pagamento ainda não está confirmado na API. Status atual: {$finalStatus}";
                
                if ($chargeId && !$payment->charge_id) {
                    $message .= ' Mas o Charge ID foi encontrado na API e será atualizado.';
                    $payment->update(['charge_id' => $chargeId, 'payment_data' => array_merge($payment->payment_data ?? [], $apiData)]);
                }
                
                return response()->json([
                    'success' => true,
                    'updated' => false,
                    'current_status' => $payment->status,
                    'api_status' => $finalStatus,
                    'charge_id' => $chargeId,
                    'message' => $message
                ]);
            }
            
        } catch (\Exception $e) {
            Log::error('Exceção ao validar pagamento via admin', [
                'payment_id' => $paymentId ?? 'N/A',
                'rifa_id' => $rifa->id ?? 'N/A',
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Erro interno ao validar pagamento: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Buscar transaction ID recursivamente nos dados da API
     */
    private function buscarTransactionIdRecursivo($data, $maxDepth = 5, $currentDepth = 0)
    {
        if ($currentDepth >= $maxDepth) {
            return null;
        }
        
        if (!is_array($data)) {
            return null;
        }
        
        foreach ($data as $key => $value) {
            if (is_string($value) && preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $value)) {
                $keyLower = strtolower($key);
                if (stripos($keyLower, 'transaction') !== false || 
                    stripos($keyLower, 'payment') !== false ||
                    (stripos($keyLower, 'id') !== false && stripos($keyLower, 'charge') === false)) {
                    return $value;
                }
            }
            
            if (is_array($value)) {
                $found = $this->buscarTransactionIdRecursivo($value, $maxDepth, $currentDepth + 1);
                if ($found) {
                    return $found;
                }
            }
        }
        
        return null;
    }

    /**
     * Processar compra confirmada (similar ao webhook)
     */
    private function processarCompraConfirmada(RifaPayment $payment)
    {
        try {
            // Marcar números como vendidos
            $numeros = is_string($payment->numeros_selecionados) 
                ? json_decode($payment->numeros_selecionados, true) 
                : ($payment->numeros_selecionados ?? []);
            
            if (!empty($numeros)) {
                RifaNumero::where('rifa_id', $payment->rifa_id)
                    ->whereIn('numero', $numeros)
                    ->update([
                        'status' => 'vendido',
                        'participante_id' => $payment->participante_id,
                        'comprado_em' => now()
                    ]);
            }
            
            // Buscar dados da rifa e participante para enviar e-mail
            $rifa = Rifa::find($payment->rifa_id);
            $participante = $payment->participante;
            
            // Enviar e-mail de comprovante
            if ($rifa && $participante && $participante->email) {
                try {
                    Mail::to($participante->email)->send(new \App\Mail\RifaCompraConfirmadaMail(
                        $payment,
                        $rifa,
                        $participante
                    ));
                    
                    Log::info('E-mail de comprovante enviado via validação manual:', [
                        'payment_id' => $payment->id,
                        'participante_id' => $participante->id,
                        'email' => $participante->email,
                        'rifa_id' => $rifa->id
                    ]);
                } catch (\Exception $e) {
                    Log::error('Erro ao enviar e-mail de comprovante via validação manual: ' . $e->getMessage());
                }
            }
            
            Log::info('Compra confirmada processada via validação manual', [
                'payment_id' => $payment->id,
                'rifa_id' => $payment->rifa_id,
                'participante_id' => $payment->participante_id,
                'numeros_comprados' => $numeros,
                'valor_total' => $payment->amount
            ]);
            
        } catch (\Exception $e) {
            Log::error('Erro ao processar compra confirmada via validação manual: ' . $e->getMessage());
            // Não re-lançar a exceção para não quebrar o fluxo principal
        }
    }

    /**
     * Cancelar compra (somente na plataforma)
     */
    public function cancelarPagamento(\Illuminate\Http\Request $request, Rifa $rifa, int $paymentId)
    {
        $request->validate([
            'reason' => 'required|string|min:3',
            'notify_unpaid' => 'nullable|boolean'
        ]);

        $payment = \App\Models\RifaPayment::where('rifa_id', $rifa->id)->findOrFail($paymentId);

        // Permitir cancelar pagamentos PAID ou PENDING
        if (!in_array($payment->status, ['PAID', 'PENDING'])) {
            return response()->json(['success' => false, 'message' => 'Somente pagamentos pagos ou pendentes podem ser cancelados.'], 422);
        }

        // Reverter números para disponíveis
        $numeros = is_string($payment->numeros_selecionados) ? json_decode($payment->numeros_selecionados, true) : ($payment->numeros_selecionados ?? []);
        if (!empty($numeros)) {
            if ($payment->status === 'PAID') {
                // Para pagamentos PAID, sempre liberar os números
                \App\Models\RifaNumero::where('rifa_id', $rifa->id)
                    ->whereIn('numero', $numeros)
                    ->update([
                        'status' => 'disponivel',
                        'participante_id' => null,
                        'comprado_em' => null,
                    ]);
            } else {
                // Para pagamentos PENDING, só liberar se estiverem reservados ou vinculados a este pagamento
                \App\Models\RifaNumero::where('rifa_id', $rifa->id)
                    ->whereIn('numero', $numeros)
                    ->where(function($query) use ($payment) {
                        $query->where('status', 'reservado')
                              ->orWhere('participante_id', $payment->participante_id);
                    })
                    ->update([
                        'status' => 'disponivel',
                        'participante_id' => null,
                        'comprado_em' => null,
                    ]);
            }
        }

        // Marcar pagamento como cancelado na plataforma (sem acionar PagBank)
        $payment->update([
            'status' => 'CANCELLED',
            'cancellation_reason' => $request->reason,
            'cancelled_at' => now(),
        ]);

        // Enviar e-mail de pagamento não identificado (apenas se marcado)
        if ($request->boolean('notify_unpaid')) {
            try {
                $participante = \App\Models\RifaParticipante::find($payment->participante_id);
                if ($participante && !empty($participante->email)) {
                    $numeros = is_string($payment->numeros_selecionados)
                        ? json_decode($payment->numeros_selecionados, true)
                        : ($payment->numeros_selecionados ?? []);

                    \Mail::to($participante->email)->send(
                        new \App\Mail\RifaPagamentoNaoIdentificadoMail(
                            participanteNome: $participante->nome ?? 'Participante',
                            rifaTitulo: $rifa->titulo ?? 'Rifa',
                            numeros: is_array($numeros) ? $numeros : [],
                            orderId: $payment->order_id
                        )
                    );
                }
            } catch (\Exception $e) {
                \Log::error('Erro ao enviar e-mail de pagamento não identificado', [
                    'payment_id' => $payment->id,
                    'error' => $e->getMessage()
                ]);
            }
        }

        return response()->json(['success' => true]);
    }

    /**
     * Excluir rifa
     */
    public function destroy(Rifa $rifa)
    {
        if ($rifa->status === 'ativa' || $rifa->status === 'sorteada') {
            return back()->withErrors(['error' => 'Não é possível excluir rifas ativas ou já sorteadas.']);
        }

        try {
            // Remover imagem do prêmio
            if ($rifa->imagem_premio) {
                Storage::disk('public')->delete($rifa->imagem_premio);
            }

            // Remover imagem de cabeçalho
            if ($rifa->imagem_cabecalho) {
                Storage::disk('public')->delete($rifa->imagem_cabecalho);
            }

            $rifa->delete();

            return redirect()->route('rifas.index')
                           ->with('success', 'Rifa excluída com sucesso!');

        } catch (\Exception $e) {
            Log::error('Erro ao excluir rifa: ' . $e->getMessage());

            return back()->withErrors(['error' => 'Erro ao excluir rifa. Tente novamente.']);
        }
    }

    /**
     * Calcular total de números baseado no tipo de range
     */
    private function calcularTotalNumeros($tipoRange)
    {
        switch ($tipoRange) {
            case '00-99':
                return 100;
            case '000-999':
                return 1000;
            case '0000-9999':
                return 10000;
            default:
                return 1000;
        }
    }

    /**
     * Criar números da rifa
     */
    private function criarNumerosRifa(Rifa $rifa)
    {
        $tipoRange = $rifa->tipo_range ?? '000-999';
        
        // Definir range baseado no tipo
        switch ($tipoRange) {
            case '00-99':
                $numeroInicio = 0;
                $numeroFim = 99;
                $totalDigitos = 2;
                $totalNumeros = 100;
                break;
            case '000-999':
                $numeroInicio = 0;
                $numeroFim = 999;
                $totalDigitos = 3;
                $totalNumeros = 1000;
                break;
            case '0000-9999':
                $numeroInicio = 0;
                $numeroFim = 9999;
                $totalDigitos = 4;
                $totalNumeros = 10000;
                break;
            default:
                $numeroInicio = 0;
                $numeroFim = 999;
                $totalDigitos = 3;
                $totalNumeros = 1000;
        }

        // Atualizar total_numeros na rifa apenas se não foi atualizado recentemente
        if ($rifa->total_numeros !== $totalNumeros) {
            $rifa->update([
                'total_numeros' => $totalNumeros,
                'numeros_disponiveis' => $totalNumeros
            ]);
        }

        for ($i = $numeroInicio; $i <= $numeroFim; $i++) {
            $numero = str_pad($i, $totalDigitos, '0', STR_PAD_LEFT);

            $rifa->numeros()->create([
                'numero' => $numero,
                'status' => 'disponivel'
            ]);
        }
    }

    /**
     * Liberar números reservados expirados
     */
    public function liberarNumerosExpirados(Rifa $rifa)
    {
        $liberados = $rifa->liberarNumerosExpirados();

        return back()->with('success', "{$liberados} números reservados expirados foram liberados.");
    }

    /**
     * Exportar dados da rifa
     */
    public function exportar(Rifa $rifa)
    {
        try {
            // Criar um CSV temporário com os dados
            $filename = 'rifa_' . $rifa->id . '_' . date('Y-m-d_His') . '.csv';
            $filepath = storage_path('app/temp/' . $filename);
            
            // Criar diretório se não existir
            if (!is_dir(storage_path('app/temp'))) {
                mkdir(storage_path('app/temp'), 0755, true);
            }
            
            $file = fopen($filepath, 'w');
            
            // BOM para UTF-8 (Excel reconhece)
            fprintf($file, chr(0xEF).chr(0xBB).chr(0xBF));
            
            // Cabeçalho
            fputcsv($file, ['DADOS DA RIFA'], ';');
            fputcsv($file, [], ';');
            fputcsv($file, ['ID', 'Título', 'Slug', 'Status', 'Total de Números', 'Números Vendidos', 'Receita Total'], ';');
            fputcsv($file, [
                $rifa->id,
                $rifa->titulo,
                $rifa->slug,
                $rifa->status,
                $rifa->total_numeros,
                $rifa->numerosVendidos()->count(),
                number_format($rifa->receitaTotal(), 2, ',', '.')
            ], ';');
            fputcsv($file, [], ';');
            
            // Participantes
            fputcsv($file, ['PARTICIPANTES'], ';');
            fputcsv($file, ['ID', 'Nome', 'Email', 'Telefone', 'CPF', 'Último Acesso'], ';');
            
            $participantes = $rifa->participantes()->with('participante')->get();
            foreach ($participantes as $participante) {
                fputcsv($file, [
                    $participante->id,
                    $participante->nome,
                    $participante->email,
                    $participante->telefone,
                    $participante->cpf ?? '-',
                    $participante->ultimo_acesso ? $participante->ultimo_acesso->format('d/m/Y H:i') : '-'
                ], ';');
            }
            
            fputcsv($file, [], ';');
            
            // Números comprados
            fputcsv($file, ['NÚMEROS COMPRADOS'], ';');
            fputcsv($file, ['Número', 'Participante ID', 'Participante Nome', 'Status', 'Comprado em', 'Valor'], ';');
            
            $numerosVendidos = $rifa->numeros()->where('status', 'vendido')
                ->with('participante')->get();
            
            foreach ($numerosVendidos as $numero) {
                fputcsv($file, [
                    $numero->numero,
                    $numero->participante_id ?? '-',
                    $numero->participante ? $numero->participante->nome : '-',
                    $numero->status,
                    $numero->comprado_em ? $numero->comprado_em->format('d/m/Y H:i') : '-',
                    number_format($rifa->valor_numero, 2, ',', '.')
                ], ';');
            }
            
            fclose($file);
            
            // Retornar arquivo para download
            return response()->download($filepath, $filename)->deleteFileAfterSend(true);
            
        } catch (\Exception $e) {
            Log::error('Erro ao exportar dados da rifa: ' . $e->getMessage());
            
            return back()->withErrors(['error' => 'Erro ao exportar dados. Tente novamente.']);
        }
    }

    /**
     * Remover item da galeria
     */
    public function removerGaleria(RifaGaleria $galeria)
    {
        try {
            // Remover arquivo do storage
            if ($galeria->arquivo) {
                Storage::disk('public')->delete($galeria->arquivo);
            }

            // Remover do banco de dados
            $galeria->delete();

            return response()->json([
                'success' => true,
                'message' => 'Item da galeria removido com sucesso!'
            ]);

        } catch (\Exception $e) {
            Log::error('Erro ao remover item da galeria: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => 'Erro ao remover item da galeria. Tente novamente.'
            ], 500);
        }
    }

    /**
     * Exibir página de baixa manual de pagamentos
     */
    public function baixaManual()
    {
        // Buscar todos os pagamentos pendentes de todas as rifas
        // O email será buscado do participante (fonte da verdade) na view
        $pagamentosPendentes = RifaPayment::with(['rifa', 'participante.participante'])
            ->whereIn('status', ['PENDING', 'WAITING'])
            ->orderBy('created_at', 'desc')
            ->paginate(20);

        return view('admin.rifas.baixa-manual', compact('pagamentosPendentes'));
    }

    /**
     * Processar baixa manual de pagamento
     */
    public function processarBaixaManual(Request $request, RifaPayment $payment)
    {
        try {
            $validated = $request->validate([
                'paid_at' => 'required|date',
                'observacoes' => 'nullable|string|max:500'
            ]);

            DB::beginTransaction();

            // Atualizar status para PAID e marcar como baixa manual
            $payment->update([
                'status' => 'PAID',
                'paid_at' => $validated['paid_at'],
                'manual_clearance' => true,
                'cleared_by' => auth()->id(),
                'manual_clearance_notes' => $validated['observacoes'] ?? null
            ]);

            // Confirmar compra dos números
            $numerosSelecionados = is_string($payment->numeros_selecionados) 
                ? json_decode($payment->numeros_selecionados, true) 
                : $payment->numeros_selecionados;

            if (is_array($numerosSelecionados) && count($numerosSelecionados) > 0) {
                RifaNumero::where('rifa_id', $payment->rifa_id)
                    ->whereIn('numero', $numerosSelecionados)
                    ->update([
                        'status' => 'vendido',
                        'participante_id' => $payment->participante_id,
                        'comprado_em' => \Carbon\Carbon::now()
                    ]);
            }

            // Enviar email com comprovante
            if ($request->has('enviar_email') && $request->enviar_email) {
                $this->enviarComprovanteBaixaManual($payment, $validated['observacoes'] ?? '');
            }

            DB::commit();

            Log::info('Baixa manual processada', [
                'payment_id' => $payment->id,
                'order_id' => $payment->order_id,
                'rifa_id' => $payment->rifa_id
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Pagamento marcado como pago e números confirmados com sucesso!'
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Erro ao processar baixa manual: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => 'Erro ao processar baixa manual: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Processar baixa manual em lote
     */
    public function processarBaixaManualLote(Request $request)
    {
        try {
            $validated = $request->validate([
                'payment_ids' => 'required|array',
                'payment_ids.*' => 'required|integer|exists:rifa_payments,id',
                'paid_at' => 'required|date',
                'observacoes' => 'nullable|string|max:500'
            ]);

            $processed = 0;
            $errors = [];

            DB::beginTransaction();

            foreach ($validated['payment_ids'] as $paymentId) {
                try {
                    $payment = RifaPayment::findOrFail($paymentId);

                    // Atualizar status para PAID e marcar como baixa manual
                    $payment->update([
                        'status' => 'PAID',
                        'paid_at' => $validated['paid_at'],
                        'manual_clearance' => true,
                        'cleared_by' => auth()->id(),
                        'manual_clearance_notes' => $validated['observacoes'] ?? null
                    ]);

                    // Confirmar compra dos números
                    $numerosSelecionados = is_string($payment->numeros_selecionados) 
                        ? json_decode($payment->numeros_selecionados, true) 
                        : $payment->numeros_selecionados;

                    if (is_array($numerosSelecionados) && count($numerosSelecionados) > 0) {
                        RifaNumero::where('rifa_id', $payment->rifa_id)
                            ->whereIn('numero', $numerosSelecionados)
                            ->update([
                                'status' => 'vendido',
                                'participante_id' => $payment->participante_id,
                                'comprado_em' => \Carbon\Carbon::now()
                            ]);
                    }

                    // Enviar email com comprovante
                    if ($request->has('enviar_email') && $request->enviar_email) {
                        $this->enviarComprovanteBaixaManual($payment, $validated['observacoes'] ?? '');
                    }

                    $processed++;
                } catch (\Exception $e) {
                    $errors[] = "Pagamento {$paymentId}: " . $e->getMessage();
                    Log::error("Erro ao processar baixa manual para payment {$paymentId}: " . $e->getMessage());
                }
            }

            DB::commit();

            Log::info('Baixa manual em lote processada', [
                'total' => count($validated['payment_ids']),
                'processed' => $processed,
                'errors' => count($errors)
            ]);

            return response()->json([
                'success' => true,
                'processed' => $processed,
                'total' => count($validated['payment_ids']),
                'message' => $processed > 0 
                    ? "{$processed} pagamento(s) processado(s) com sucesso!" 
                    : 'Nenhum pagamento foi processado.',
                'errors' => $errors
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Erro ao processar baixa manual em lote: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => 'Erro ao processar baixa manual: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Enviar email com comprovante de baixa manual
     */
    private function enviarComprovanteBaixaManual(RifaPayment $payment, $observacoes = '')
    {
        try {
            $rifa = $payment->rifa;
            $participante = $payment->participante;

            if (!$participante) {
                Log::warning('Participante não encontrado para envio de email', [
                    'payment_id' => $payment->id,
                    'participante_id' => $payment->participante_id
                ]);
                return;
            }

            $numerosSelecionados = is_array($payment->numeros_selecionados) 
                ? $payment->numeros_selecionados 
                : json_decode($payment->numeros_selecionados, true);

            $emailData = [
                'participante_nome' => $payment->customer_name,
                'rifa_titulo' => $rifa->titulo,
                'order_id' => $payment->order_id,
                'valor' => number_format($payment->amount, 2, ',', '.'),
                'numeros' => $numerosSelecionados ?? [],
                'paid_at' => $payment->paid_at->format('d/m/Y H:i'),
                'observacoes' => $observacoes
            ];

            // Sempre usar o email do participante (fonte da verdade atualizada)
            $emailParaEnvio = $participante->email ?? $payment->customer_email;
            
            if (!$emailParaEnvio) {
                Log::warning('Email não encontrado para envio', [
                    'payment_id' => $payment->id,
                    'participante_id' => $payment->participante_id
                ]);
                return;
            }
            
            Mail::to($emailParaEnvio)->send(new \App\Mail\RifaBaixaManualMail($emailData));

            Log::info('Email de baixa manual enviado', [
                'payment_id' => $payment->id,
                'email' => $emailParaEnvio
            ]);

        } catch (\Exception $e) {
            Log::error('Erro ao enviar email de baixa manual: ' . $e->getMessage(), [
                'payment_id' => $payment->id
            ]);
        }
    }

    /**
     * Exibir página de reserva de números via administração
     */
    public function reservarNumeros(Rifa $rifa)
    {
        // Contadores para exibição
        $totalNumeros = $rifa->total_numeros;
        $numerosVendidos = $rifa->numerosVendidos()->count();
        $numerosDisponiveis = $rifa->numerosDisponiveis()->count();
        $numerosReservados = $rifa->numerosReservados()->count();

        // Buscar lista de números disponíveis para o select
        $listaNumerosDisponiveis = $rifa->numerosDisponiveis()
            ->orderBy('numero')
            ->pluck('numero')
            ->toArray();

        return view('admin.rifas.reservar-numeros', compact('rifa', 'totalNumeros', 'numerosVendidos', 'numerosDisponiveis', 'numerosReservados', 'listaNumerosDisponiveis'));
    }

    /**
     * Buscar participante por telefone
     */
    public function buscarParticipantePorTelefone(Request $request, Rifa $rifa)
    {
        $validated = $request->validate([
            'telefone' => 'required|string|min:10'
        ]);

        $telefoneLimpo = preg_replace('/\D/', '', $validated['telefone']);

        // Usar o ParticipanteService para buscar por telefone
        $participante = ParticipanteService::buscarPorEmailOuTelefone(null, $validated['telefone']);

        if (!$participante) {
            return response()->json([
                'success' => false,
                'message' => 'Participante não encontrado com este telefone. Você pode criar um novo participante.',
                'participante' => null
            ]);
        }

        // Verificar se já está vinculado à rifa
        $rifaParticipante = RifaParticipante::where('rifa_id', $rifa->id)
            ->where('participante_id', $participante->id)
            ->first();

        // Se não estiver vinculado, vincular agora
        if (!$rifaParticipante) {
            $rifaParticipante = ParticipanteService::vincularARifa(
                $participante,
                $rifa,
                'participante_externo'
            );
        }

        // Buscar números já reservados por este participante nesta rifa
        $numerosReservados = \App\Models\RifaNumero::where('rifa_id', $rifa->id)
            ->where('participante_id', $rifaParticipante->id)
            ->where('status', 'reservado')
            ->pluck('numero')
            ->toArray();

        return response()->json([
            'success' => true,
            'participante' => [
                'id' => $participante->id,
                'nome' => $participante->nome,
                'email' => $participante->email,
                'telefone' => $participante->telefone,
                'cpf' => $participante->cpf
            ],
            'rifa_participante_id' => $rifaParticipante->id,
            'numeros_reservados' => $numerosReservados,
            'ja_vinculado' => true
        ]);
    }

    /**
     * Criar participante e reservar números
     */
    public function criarParticipanteEReservar(Request $request, Rifa $rifa)
    {
        $validated = $request->validate([
            'nome' => 'required|string|max:255',
            'telefone' => 'required|string|min:10',
            'email' => 'nullable|email|max:255',
            'cpf' => 'nullable|string|max:14',
            'numeros' => 'required|array|min:1',
            'numeros.*' => 'required|string',
            'minutos_reserva' => 'nullable|integer|min:1|max:2880' // Máximo 2 dias (48 horas)
        ]);

        DB::beginTransaction();

        try {
            // Limpar telefone (remover formatação) para garantir consistência
            $telefoneLimpo = preg_replace('/\D/', '', $validated['telefone']);
            
            // Criar ou buscar participante (cadastro básico: nome + telefone obrigatórios, email e CPF opcionais)
            $emailParaCadastro = $validated['email'] ?? ($telefoneLimpo . '@reservado.local'); // Email temporário se não fornecido
            
            $participante = ParticipanteService::criarOuBuscar(
                $validated['nome'],
                $emailParaCadastro,
                $telefoneLimpo,
                $validated['cpf'] ?? null
            );

            // Vincular à rifa
            $rifaParticipante = ParticipanteService::vincularARifa(
                $participante,
                $rifa,
                'participante_externo'
            );

            // Verificar se números estão disponíveis
            $numerosIndisponiveis = [];
            foreach ($validated['numeros'] as $numero) {
                if (!$rifa->numeroDisponivel($numero)) {
                    $numerosIndisponiveis[] = $numero;
                }
            }

            if (!empty($numerosIndisponiveis)) {
                DB::rollBack();
                return response()->json([
                    'success' => false,
                    'message' => 'Os seguintes números não estão disponíveis: ' . implode(', ', $numerosIndisponiveis)
                ], 422);
            }

            // Reservar números
            $minutosReserva = $validated['minutos_reserva'] ?? 60; // Padrão: 1 hora
            $reservado = $rifa->reservarNumeros($validated['numeros'], $rifaParticipante->id, $minutosReserva);

            if (!$reservado) {
                DB::rollBack();
                return response()->json([
                    'success' => false,
                    'message' => 'Erro ao reservar números. Tente novamente.'
                ], 500);
            }

            DB::commit();

            Log::info('Números reservados via administração', [
                'rifa_id' => $rifa->id,
                'participante_id' => $participante->id,
                'rifa_participante_id' => $rifaParticipante->id,
                'numeros' => $validated['numeros'],
                'minutos_reserva' => $minutosReserva,
                'reservado_por' => auth()->id()
            ]);

            // Formatar mensagem de tempo
            $tempoFormatado = '';
            if ($minutosReserva >= 1440) {
                $dias = floor($minutosReserva / 1440);
                $horas = floor(($minutosReserva % 1440) / 60);
                if ($dias > 1) {
                    $tempoFormatado = "{$dias} dias";
                } elseif ($dias == 1) {
                    $tempoFormatado = $horas > 0 ? "1 dia e {$horas}h" : "1 dia";
                }
            } elseif ($minutosReserva >= 60) {
                $horas = floor($minutosReserva / 60);
                $tempoFormatado = $horas > 1 ? "{$horas} horas" : "1 hora";
            } else {
                $tempoFormatado = "{$minutosReserva} minuto(s)";
            }

            return response()->json([
                'success' => true,
                'message' => count($validated['numeros']) . ' número(s) reservado(s) com sucesso por ' . $tempoFormatado . '!',
                'participante' => [
                    'id' => $participante->id,
                    'nome' => $participante->nome,
                    'email' => $participante->email,
                    'telefone' => $participante->telefone
                ],
                'numeros_reservados' => $validated['numeros'],
                'reserva_ate' => now()->addMinutes($minutosReserva)->format('d/m/Y H:i')
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Erro ao criar participante e reservar números: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => 'Erro ao processar: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Reservar números para participante existente
     */
    public function reservarNumerosParticipante(Request $request, Rifa $rifa)
    {
        $validated = $request->validate([
            'rifa_participante_id' => 'required|integer|exists:rifa_participantes,id',
            'numeros' => 'required|array|min:1',
            'numeros.*' => 'required|string',
            'minutos_reserva' => 'nullable|integer|min:1|max:2880' // Máximo 2 dias (48 horas)
        ]);

        $rifaParticipante = RifaParticipante::findOrFail($validated['rifa_participante_id']);

        // Verificar se participante pertence à rifa
        if ($rifaParticipante->rifa_id !== $rifa->id) {
            return response()->json([
                'success' => false,
                'message' => 'Participante não pertence a esta rifa'
            ], 422);
        }

        // Verificar se números estão disponíveis
        $numerosIndisponiveis = [];
        foreach ($validated['numeros'] as $numero) {
            if (!$rifa->numeroDisponivel($numero)) {
                $numerosIndisponiveis[] = $numero;
            }
        }

        if (!empty($numerosIndisponiveis)) {
            return response()->json([
                'success' => false,
                'message' => 'Os seguintes números não estão disponíveis: ' . implode(', ', $numerosIndisponiveis)
            ], 422);
        }

        // Reservar números
        $minutosReserva = $validated['minutos_reserva'] ?? 60;
        $reservado = $rifa->reservarNumeros($validated['numeros'], $rifaParticipante->id, $minutosReserva);

        if (!$reservado) {
            return response()->json([
                'success' => false,
                'message' => 'Erro ao reservar números. Tente novamente.'
            ], 500);
        }

        Log::info('Números reservados via administração para participante existente', [
            'rifa_id' => $rifa->id,
            'rifa_participante_id' => $rifaParticipante->id,
            'numeros' => $validated['numeros'],
            'minutos_reserva' => $minutosReserva,
            'reservado_por' => auth()->id()
        ]);

        // Formatar mensagem de tempo
        $tempoFormatado = '';
        if ($minutosReserva >= 1440) {
            $dias = floor($minutosReserva / 1440);
            $horas = floor(($minutosReserva % 1440) / 60);
            if ($dias > 1) {
                $tempoFormatado = "{$dias} dias";
            } elseif ($dias == 1) {
                $tempoFormatado = $horas > 0 ? "1 dia e {$horas}h" : "1 dia";
            }
        } elseif ($minutosReserva >= 60) {
            $horas = floor($minutosReserva / 60);
            $tempoFormatado = $horas > 1 ? "{$horas} horas" : "1 hora";
        } else {
            $tempoFormatado = "{$minutosReserva} minuto(s)";
        }

        return response()->json([
            'success' => true,
            'message' => count($validated['numeros']) . ' número(s) reservado(s) com sucesso por ' . $tempoFormatado . '!',
            'numeros_reservados' => $validated['numeros'],
            'reserva_ate' => now()->addMinutes($minutosReserva)->format('d/m/Y H:i')
        ]);
    }

    /**
     * Comprar todos os números da rifa (para testes)
     * DISPONÍVEL APENAS EM AMBIENTE LOCAL
     */
    public function comprarTodosNumeros(Request $request, Rifa $rifa)
    {
        // Bloquear acesso em produção
        if (!app()->environment('local')) {
            Log::warning('Tentativa de acessar funcionalidade de teste em produção', [
                'rifa_id' => $rifa->id,
                'user_id' => auth()->user()->id ?? null,
                'ip' => $request->ip()
            ]);
            abort(403, 'Esta funcionalidade está disponível apenas em ambiente local.');
        }

        try {
            // Verificar se a rifa está ativa ou pausada
            if (!in_array($rifa->status, ['ativa', 'pausada'])) {
                return back()->withErrors(['error' => 'A rifa deve estar ativa ou pausada para realizar esta ação.']);
            }

            // Buscar todos os números disponíveis e reservados
            $numerosDisponiveis = RifaNumero::where('rifa_id', $rifa->id)
                ->whereIn('status', ['disponivel', 'reservado'])
                ->pluck('numero')
                ->toArray();

            if (empty($numerosDisponiveis)) {
                return back()->withErrors(['error' => 'Não há números disponíveis para comprar.']);
            }

            DB::beginTransaction();

            // Criar ou buscar participante de teste
            $participanteTeste = \App\Models\Participante::firstOrCreate(
                [
                    'email' => 'teste@compositor.top',
                    'cpf' => '00000000000'
                ],
                [
                    'nome' => 'Participante de Teste',
                    'telefone' => '71999999999',
                    'telefone_ddi' => '55',
                    'senha' => bcrypt('teste123'),
                    'foto' => null
                ]
            );

            // Criar ou buscar RifaParticipante
            $rifaParticipante = RifaParticipante::firstOrCreate(
                [
                    'rifa_id' => $rifa->id,
                    'participante_id' => $participanteTeste->id
                ],
                [
                    'nome' => $participanteTeste->nome,
                    'email' => $participanteTeste->email,
                    'telefone' => $participanteTeste->telefone,
                    'telefone_ddi' => $participanteTeste->telefone_ddi,
                    'cpf' => $participanteTeste->cpf,
                    'foto' => $participanteTeste->foto
                ]
            );

            // Calcular valor total
            $valorTotal = count($numerosDisponiveis) * $rifa->valor_numero;

            // Criar pagamento simulado
            $orderId = 'TESTE_' . strtoupper(uniqid());
            $referenceId = 'RIFA-' . $rifa->id . '-' . time() . '-teste';

            $rifaPayment = RifaPayment::create([
                'reference_id' => $referenceId,
                'order_id' => $orderId,
                'charge_id' => 'CHAR_TESTE_' . strtoupper(uniqid()),
                'customer_name' => $rifaParticipante->nome,
                'customer_email' => $rifaParticipante->email,
                'customer_cpf' => $rifaParticipante->cpf,
                'amount' => $valorTotal,
                'payment_type' => 'teste',
                'status' => 'PAID',
                'payment_data' => [
                    'test' => true,
                    'created_by' => auth()->user()->id ?? null,
                    'created_at' => now()->toIso8601String()
                ],
                'paid_at' => now(),
                'rifa_id' => $rifa->id,
                'participante_id' => $rifaParticipante->id,
                'numeros_selecionados' => $numerosDisponiveis,
                'manual_clearance' => true,
                'cleared_by' => auth()->user()->id ?? null,
                'manual_clearance_notes' => 'Compra de todos os números para testes - Ação administrativa'
            ]);

            // Processar compra confirmada (marca números como vendidos e envia email)
            $this->processarCompraConfirmada($rifaPayment);

            // Verificar se todos os números foram vendidos e atualizar status da rifa
            $totalNumeros = RifaNumero::where('rifa_id', $rifa->id)->count();
            $numerosVendidos = RifaNumero::where('rifa_id', $rifa->id)
                ->where('status', 'vendido')
                ->count();

            if ($numerosVendidos >= $totalNumeros && $rifa->status !== 'finalizada') {
                $rifa->update(['status' => 'finalizada']);
                Log::info('Rifa finalizada automaticamente após compra de todos os números', [
                    'rifa_id' => $rifa->id,
                    'total_numeros' => $totalNumeros,
                    'numeros_vendidos' => $numerosVendidos
                ]);
            }

            DB::commit();

            Log::info('Compra de todos os números realizada com sucesso', [
                'rifa_id' => $rifa->id,
                'participante_id' => $rifaParticipante->id,
                'payment_id' => $rifaPayment->id,
                'total_numeros' => count($numerosDisponiveis),
                'valor_total' => $valorTotal,
                'created_by' => auth()->user()->id ?? null
            ]);

            return back()->with('success', sprintf(
                'Todos os %d números foram comprados com sucesso! Valor total: R$ %s. A rifa foi %s.',
                count($numerosDisponiveis),
                number_format($valorTotal, 2, ',', '.'),
                $rifa->status === 'finalizada' ? 'finalizada automaticamente' : 'mantida no status atual'
            ));

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Erro ao comprar todos os números da rifa: ' . $e->getMessage(), [
                'rifa_id' => $rifa->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return back()->withErrors(['error' => 'Erro ao processar compra: ' . $e->getMessage()]);
        }
    }

    /**
     * Enviar e-mail de rifa fechada para todos os participantes
     */
    public function enviarEmailRifaFechada(Request $request, Rifa $rifa)
    {
        try {
            // Verificar se a rifa está finalizada
            if ($rifa->status !== 'finalizada') {
                return back()->withErrors(['error' => 'A rifa precisa estar finalizada para enviar o e-mail de fechamento.']);
            }

            // Verificar se há data de sorteio
            if (!$rifa->data_sorteio) {
                return back()->withErrors(['error' => 'A rifa precisa ter uma data de sorteio definida.']);
            }

            // Buscar todos os participantes únicos da rifa (com e-mail válido)
            // O email está na tabela participantes, não em rifa_participantes
            $participantes = RifaParticipante::where('rifa_id', $rifa->id)
                ->whereHas('participante', function($query) {
                    $query->whereNotNull('email')
                          ->where('email', '!=', '');
                })
                ->with('participante')
                ->get()
                ->unique(function($item) {
                    return $item->participante ? $item->participante->email : null;
                })
                ->filter(function($item) {
                    return $item->participante && $item->participante->email;
                });

            if ($participantes->isEmpty()) {
                return back()->withErrors(['error' => 'Nenhum participante com e-mail válido encontrado.']);
            }

            $enviados = 0;
            $erros = 0;

            foreach ($participantes as $participante) {
                try {
                    Mail::to($participante->email)->send(new \App\Mail\RifaFechadaMail($rifa, $participante));
                    $enviados++;
                    
                    Log::info('E-mail de rifa fechada enviado', [
                        'rifa_id' => $rifa->id,
                        'participante_id' => $participante->id,
                        'email' => $participante->email
                    ]);
                } catch (\Exception $e) {
                    $erros++;
                    Log::error('Erro ao enviar e-mail de rifa fechada', [
                        'rifa_id' => $rifa->id,
                        'participante_id' => $participante->id,
                        'email' => $participante->email,
                        'erro' => $e->getMessage()
                    ]);
                }
            }

            $mensagem = "E-mails enviados com sucesso! Total: {$enviados} enviados";
            if ($erros > 0) {
                $mensagem .= ", {$erros} com erro";
            }

            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => true,
                    'message' => $mensagem,
                    'enviados' => $enviados,
                    'erros' => $erros
                ]);
            }

            return back()->with('success', $mensagem);

        } catch (\Exception $e) {
            Log::error('Erro ao enviar e-mails de rifa fechada: ' . $e->getMessage(), [
                'rifa_id' => $rifa->id,
                'trace' => $e->getTraceAsString()
            ]);

            return back()->withErrors(['error' => 'Erro ao enviar e-mails: ' . $e->getMessage()]);
        }
    }

    /**
     * Enviar e-mail informando o ganhador para todos os participantes
     */
    public function enviarEmailGanhador(Request $request, Rifa $rifa)
    {
        try {
            // Verificar se a rifa foi sorteada
            if ($rifa->status !== 'sorteada') {
                $error = 'A rifa precisa estar sorteada para enviar o e-mail do ganhador.';
                
                if ($request->ajax() || $request->wantsJson()) {
                    return response()->json(['success' => false, 'error' => $error], 400);
                }
                
                return back()->withErrors(['error' => $error]);
            }

            // Verificar se há resultado do sorteio
            $resultado = $rifa->resultado;
            if (!$resultado) {
                $error = 'Não há resultado de sorteio para esta rifa.';
                
                if ($request->ajax() || $request->wantsJson()) {
                    return response()->json(['success' => false, 'error' => $error], 400);
                }
                
                return back()->withErrors(['error' => $error]);
            }

            // Buscar o ganhador
            $ganhador = null;
            if ($resultado->participante_id) {
                $ganhador = $resultado->participante;
                if ($ganhador && $ganhador->participante) {
                    $ganhador = $ganhador->participante;
                }
            }

            // Buscar todos os participantes únicos da rifa (com e-mail válido)
            $participantes = RifaParticipante::where('rifa_id', $rifa->id)
                ->whereHas('participante', function($query) {
                    $query->whereNotNull('email')
                          ->where('email', '!=', '');
                })
                ->with('participante')
                ->get()
                ->unique(function($item) {
                    return $item->participante ? $item->participante->email : null;
                })
                ->filter(function($item) {
                    return $item->participante && $item->participante->email;
                });

            if ($participantes->isEmpty()) {
                $error = 'Nenhum participante com e-mail válido encontrado.';
                
                if ($request->ajax() || $request->wantsJson()) {
                    return response()->json(['success' => false, 'error' => $error], 400);
                }
                
                return back()->withErrors(['error' => $error]);
            }

            $enviados = 0;
            $erros = 0;
            $errosDetalhes = [];

            foreach ($participantes as $participante) {
                try {
                    // Validar email antes de enviar
                    $email = $participante->email;
                    if (empty($email) || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
                        $erros++;
                        $errosDetalhes[] = "Email inválido para participante ID {$participante->id}: {$email}";
                        Log::warning('Email inválido ao enviar e-mail de sorteio realizado', [
                            'rifa_id' => $rifa->id,
                            'participante_id' => $participante->id,
                            'email' => $email ?? 'N/A'
                        ]);
                        continue;
                    }

                    // O modelo RifaParticipante tem accessor para email
                    Mail::to($email)->send(
                        new \App\Mail\RifaSorteioRealizadoMail($rifa, $participante, $ganhador)
                    );
                    $enviados++;
                    
                    Log::info('E-mail de sorteio realizado enviado', [
                        'rifa_id' => $rifa->id,
                        'participante_id' => $participante->id,
                        'email' => $email
                    ]);
                } catch (\Exception $e) {
                    $erros++;
                    $erroMsg = $e->getMessage();
                    $emailParticipante = $participante->email ?? 'N/A';
                    $errosDetalhes[] = "Participante ID {$participante->id} ({$emailParticipante}): {$erroMsg}";
                    
                    Log::error('Erro ao enviar e-mail de sorteio realizado', [
                        'rifa_id' => $rifa->id,
                        'participante_id' => $participante->id,
                        'email' => $participante->email ?? 'N/A',
                        'erro' => $erroMsg,
                        'trace' => $e->getTraceAsString()
                    ]);
                }
            }

            $mensagem = "E-mails enviados com sucesso! Total: {$enviados} enviados";
            if ($erros > 0) {
                $mensagem .= ", {$erros} com erro";
                if (count($errosDetalhes) > 0) {
                    $mensagem .= ". Detalhes: " . implode('; ', array_slice($errosDetalhes, 0, 3));
                    if (count($errosDetalhes) > 3) {
                        $mensagem .= " e mais " . (count($errosDetalhes) - 3) . " erro(s)";
                    }
                }
            }

            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => true,
                    'message' => $mensagem,
                    'enviados' => $enviados,
                    'erros' => $erros,
                    'erros_detalhes' => $errosDetalhes ?? []
                ]);
            }

            return back()->with('success', $mensagem);

        } catch (\Exception $e) {
            Log::error('Erro ao enviar e-mails de sorteio realizado: ' . $e->getMessage(), [
                'rifa_id' => $rifa->id,
                'trace' => $e->getTraceAsString()
            ]);

            $error = 'Erro ao enviar e-mails: ' . $e->getMessage();
            
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json(['success' => false, 'error' => $error], 500);
            }
            
            return back()->withErrors(['error' => $error]);
        }
    }

    /**
     * Enviar e-mail de teste informando o ganhador (apenas para o usuário logado)
     */
    public function enviarEmailGanhadorTeste(Request $request, Rifa $rifa)
    {
        try {
            // Verificar se a rifa foi sorteada
            if ($rifa->status !== 'sorteada') {
                $error = 'A rifa precisa estar sorteada para enviar o e-mail do ganhador.';
                
                if ($request->ajax() || $request->wantsJson()) {
                    return response()->json(['success' => false, 'error' => $error], 400);
                }
                
                return back()->withErrors(['error' => $error]);
            }

            // Verificar se há resultado do sorteio
            $resultado = $rifa->resultado;
            if (!$resultado) {
                $error = 'Não há resultado de sorteio para esta rifa.';
                
                if ($request->ajax() || $request->wantsJson()) {
                    return response()->json(['success' => false, 'error' => $error], 400);
                }
                
                return back()->withErrors(['error' => $error]);
            }

            // Buscar o ganhador
            $ganhador = null;
            if ($resultado->participante_id) {
                $ganhador = $resultado->participante;
                if ($ganhador && $ganhador->participante) {
                    $ganhador = $ganhador->participante;
                }
            }

            // Obter email do usuário logado ou usar email fornecido na requisição
            $user = auth()->user();
            $emailTeste = $request->input('email_teste', $user->email ?? null);

            // Se não forneceu email e não tem email do usuário, usar email padrão de teste
            if (!$emailTeste) {
                $emailTeste = 'nethonecarvalho@gmail.com'; // Email padrão para testes
            }

            // Validar formato do email
            if (!filter_var($emailTeste, FILTER_VALIDATE_EMAIL)) {
                $error = 'E-mail inválido fornecido para teste.';
                
                if ($request->ajax() || $request->wantsJson()) {
                    return response()->json(['success' => false, 'error' => $error], 400);
                }
                
                return back()->withErrors(['error' => $error]);
            }

            // Criar um participante fictício para o teste (usando o primeiro participante como base)
            $participanteTeste = $rifa->participantes()->with('participante')->first();
            
            if (!$participanteTeste) {
                $error = 'Não há participantes na rifa para criar o email de teste.';
                
                if ($request->ajax() || $request->wantsJson()) {
                    return response()->json(['success' => false, 'error' => $error], 400);
                }
                
                return back()->withErrors(['error' => $error]);
            }

            try {
                // Enviar email de teste
                Mail::to($emailTeste)->send(
                    new \App\Mail\RifaSorteioRealizadoMail($rifa, $participanteTeste, $ganhador)
                );
                
                Log::info('E-mail de teste de sorteio realizado enviado', [
                    'rifa_id' => $rifa->id,
                    'email_teste' => $emailTeste,
                    'user_id' => $user->id
                ]);

                $mensagem = "E-mail de teste enviado com sucesso para: {$emailTeste}";

                if ($request->ajax() || $request->wantsJson()) {
                    return response()->json([
                        'success' => true,
                        'message' => $mensagem,
                        'email_teste' => $emailTeste
                    ]);
                }

                return back()->with('success', $mensagem);

            } catch (\Exception $e) {
                $erroMsg = $e->getMessage();
                
                Log::error('Erro ao enviar e-mail de teste de sorteio realizado', [
                    'rifa_id' => $rifa->id,
                    'email_teste' => $emailTeste,
                    'user_id' => $user->id,
                    'erro' => $erroMsg,
                    'trace' => $e->getTraceAsString()
                ]);

                $error = 'Erro ao enviar e-mail de teste: ' . $erroMsg;
                
                if ($request->ajax() || $request->wantsJson()) {
                    return response()->json(['success' => false, 'error' => $error], 500);
                }
                
                return back()->withErrors(['error' => $error]);
            }

        } catch (\Exception $e) {
            Log::error('Erro ao enviar e-mail de teste de sorteio realizado: ' . $e->getMessage(), [
                'rifa_id' => $rifa->id,
                'trace' => $e->getTraceAsString()
            ]);

            $error = 'Erro ao enviar e-mail de teste: ' . $e->getMessage();
            
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json(['success' => false, 'error' => $error], 500);
            }
            
            return back()->withErrors(['error' => $error]);
        }
    }
}
