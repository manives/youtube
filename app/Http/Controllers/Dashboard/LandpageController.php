<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\ComposerLandpage;
use App\Models\MusicTrack;
use App\Models\Transaction;
use App\Models\User;
use App\Services\AIService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Inertia\Inertia;

class LandpageController extends Controller
{
    /**
     * Exibe o editor da Landpage
     */
    public function index()
    {
        $user = auth()->user();
        
        $landpage = ComposerLandpage::firstOrCreate(
            ['user_id' => $user->id],
            [
                'slug' => ComposerLandpage::generateDefaultSlug($user),
                'is_published' => false,
                'slug_customized' => false,
                'emotional_parameters' => [
                    'sofisticação' => 5,
                    'intensidade' => 5,
                    'estilo' => 'poético',
                    'emoções' => ['Amor', 'Superação']
                ],
                'visual_config' => [
                    'theme' => 'royal-standard',
                    'layout' => 'grid'
                ]
            ]
        );

        // Se o slug ainda não foi customizado definitivamente, atualizar para a sugestão padrão
        if (!$landpage->slug_customized) {
            $suggestedSlug = ComposerLandpage::generateDefaultSlug($user);
            if ($landpage->slug !== $suggestedSlug) {
                $landpage->slug = $suggestedSlug;
                $landpage->save();
            }
        }

        $stats = [
            'obras_registradas' => MusicTrack::where(function($query) use ($user) {
                $query->where('uploaded_by', $user->id)
                      ->orWhereHas('composersPivot', function($q) use ($user) {
                          $q->where('users.id', $user->id);
                      });
            })->count(),
            'saldoCreditos' => $user->credits ?? 0,
        ];

        return Inertia::render('DashboardV2/Landpage/Index', [
            'landpage' => $landpage,
            'stats' => $stats,
            'user' => $user
        ]);
    }

    /**
     * Atualiza as configurações da Landpage
     */
    public function update(Request $request)
    {
        $user = auth()->user();
        $landpage = ComposerLandpage::firstOrCreate(
            ['user_id' => $user->id],
            [
                'slug' => ComposerLandpage::generateDefaultSlug($user),
                'is_published' => false,
                'slug_customized' => false,
            ]
        );

        $isAdmin = in_array($user->activeRole ?? $user->role ?? '', ['admin', 'super-admin']) 
            || (method_exists($user, 'hasRole') && ($user->hasRole('admin') || $user->hasRole('super-admin')));

        // Validar e processar o slug
        if ($request->has('slug')) {
            $newSlug = Str::slug($request->input('slug'));

            // Se já foi customizado, não permite alterar pelo painel do compositor
            if ($landpage->slug_customized && $newSlug !== $landpage->slug) {
                return response()->json([
                    'success' => false,
                    'message' => 'O slug do seu perfil já foi personalizado anteriormente e não pode mais ser alterado. Entre em contato com o suporte ou altere pelo painel administrativo caso necessite.'
                ], 422);
            }

            if (!$landpage->slug_customized) {
                $request->validate([
                    'slug' => 'required|string|max:255|unique:composer_landpages,slug,' . $landpage->id,
                ], [
                    'slug.unique' => 'Este slug de perfil já está em uso.',
                    'slug.required' => 'O slug do perfil é obrigatório.'
                ]);

                $landpage->slug = $newSlug;
                $landpage->slug_customized = true;
            }
        }

        $landpage->fill($request->only([
            'tagline', 'bio', 'genres', 'is_published'
        ]));

        if ($request->has('emotional_parameters')) {
            $landpage->emotional_parameters = $request->input('emotional_parameters');
        }

        if ($request->has('visual_config')) {
            // Mapeamento entre os IDs do editor (Landpage Index) e os IDs do themeStyles da página pública (Show.jsx)
            $themeIdMap = [
                'dark-premium'      => 'royal-standard',
                'light-clean'       => 'luz-serena',
                'vibrant-indigo'    => 'energia-indigo',
                'minimal-gold'      => 'ouro-minimalista',
                'midnight-emerald'  => 'esmeralda-noturna',
                'sunset-rose'       => 'rosa-por-do-sol',
                'nordic-ice'        => 'gelo-nordico',
                'neon-future'       => 'futuro-neon',
                'earth-tone'        => 'tom-de-terra',
                'royal-velvet'      => 'veludo-real',
            ];

            $visualConfig = $request->input('visual_config');
            if (isset($visualConfig['theme']) && array_key_exists($visualConfig['theme'], $themeIdMap)) {
                $visualConfig['theme'] = $themeIdMap[$visualConfig['theme']];
            }
            $landpage->visual_config = $visualConfig;
        }

        // A publicação é ativada quando o link personalizado e atmosfera visual são definidos
        if (!empty($landpage->slug) && !empty($landpage->visual_config)) {
            $landpage->is_published = true;
        }

        $landpage->save();

        return response()->json([
            'success' => true,
            'message' => 'Configurações da Landpage salvas com sucesso.',
            'landpage' => $landpage
        ]);
    }

    /**
     * Verifica a disponibilidade do slug e retorna sugestões se indisponível
     */
    public function checkSlug(Request $request)
    {
        $request->validate([
            'slug' => 'required|string|max:255'
        ]);

        $user = auth()->user();
        $isAdmin = in_array($user->activeRole ?? $user->role ?? '', ['admin', 'super-admin']) 
            || (method_exists($user, 'hasRole') && ($user->hasRole('admin') || $user->hasRole('super-admin')));

        $targetUserId = ($isAdmin && $request->has('user_id')) ? $request->input('user_id') : $user->id;
        $targetUser = ($isAdmin && $request->has('user_id')) ? (User::find($targetUserId) ?? $user) : $user;
        $requestedSlug = Str::slug($request->input('slug'));

        if (empty($requestedSlug)) {
            $requestedSlug = ComposerLandpage::generateDefaultSlug($targetUser);
        }

        // Verifica se pertence ao próprio usuário (ou usuário alvo se admin)
        $ownLandpage = ComposerLandpage::where('user_id', $targetUserId)->first();
        if ($ownLandpage && $ownLandpage->slug === $requestedSlug) {
            return response()->json([
                'available' => true,
                'own' => true,
                'message' => 'Este já é o slug atual deste usuário!'
            ]);
        }

        // Verifica se já existe outro usuário utilizando este slug
        $exists = ComposerLandpage::where('slug', $requestedSlug)
            ->where('user_id', '!=', $targetUserId)
            ->exists();

        if (!$exists) {
            return response()->json([
                'available' => true,
                'own' => false
            ]);
        }

        // Se já existe, gerar sugestões priorizando a regra de conflito: slug + ID do usuário
        $cleanRequested = ComposerLandpage::formatCleanSlug($requestedSlug);
        $cleanArtist    = ComposerLandpage::formatCleanSlug($targetUser->nome_artistico);
        $cleanName      = ComposerLandpage::formatCleanSlug($targetUser->name);

        $baseSuggestions = array_filter([
            // Prioridade 1: Slug solicitado + ID do usuário (ex.: usuarionovo267)
            $cleanRequested ? $cleanRequested . $targetUserId : null,
            // Prioridade 2: Nome artístico limpo + ID (se diferente)
            $cleanArtist ? $cleanArtist . $targetUserId : null,
            // Prioridade 3: Nome civil limpo + ID
            $cleanName ? $cleanName . $targetUserId : null,
            // Prioridade 4: Variações limpas com sufixos
            $cleanRequested ? $cleanRequested . 'oficial' : null,
            $cleanRequested ? $cleanRequested . 'music' : null,
            $cleanRequested ? $cleanRequested . 'top' : null,
            $cleanRequested ? $cleanRequested . 'br' : null,
            $cleanRequested ? $cleanRequested . 'hit' : null,
            // Prioridade 5: Variações do nome artístico
            $cleanArtist ? $cleanArtist . 'oficial' : null,
            $cleanArtist ? $cleanArtist . 'music' : null,
        ]);

        // Remover valores vazios, duplicados e o próprio slug solicitado
        $baseSuggestions = array_values(array_filter(array_unique($baseSuggestions), function($val) use ($requestedSlug) {
            return !empty($val) && $val !== $requestedSlug;
        }));

        $suggestions = [];
        foreach ($baseSuggestions as $suggestion) {
            $taken = ComposerLandpage::where('slug', $suggestion)
                ->where('user_id', '!=', $targetUserId)
                ->exists();
            if (!$taken) {
                $suggestions[] = $suggestion;
            }
            if (count($suggestions) >= 5) {
                break;
            }
        }

        // Se ainda não houver 5 sugestões, gerar com números aleatórios
        $attempts = 0;
        while (count($suggestions) < 5 && $attempts < 20) {
            $suggestion = ($cleanRequested ?: 'user') . rand(10, 99);
            $taken = ComposerLandpage::where('slug', $suggestion)
                ->where('user_id', '!=', $targetUserId)
                ->exists();
            if (!$taken && !in_array($suggestion, $suggestions)) {
                $suggestions[] = $suggestion;
            }
            $attempts++;
        }

        return response()->json([
            'available' => false,
            'suggestions' => array_slice($suggestions, 0, 5)
        ]);
    }

    /**
     * Gera sugestões criativas de slug via IA (com custo de crédito)
     * Anti-fraude: a decisão "é a primeira vez?" é tomada pelo banco, não pelo frontend.
     */
    public function generateSlugSuggestions(Request $request, AIService $aiService)
    {
        $request->validate([
            'requested_slug' => 'nullable|string|max:255',
        ]);

        $user          = auth()->user();
        $artisticName  = $user->nome_artistico ?: $user->name;
        $fullName      = $user->name;
        $requestedSlug = Str::slug($request->input('requested_slug', ''));

        // Buscar/criar a landpage para acessar o contador real do banco
        $landpage = ComposerLandpage::firstOrCreate(
            ['user_id' => $user->id],
            ['slug' => ComposerLandpage::generateDefaultSlug($user), 'is_published' => false, 'slug_customized' => false]
        );

        $generationCount = (int) $landpage->slug_ai_generations_count;
        $isFirst         = $generationCount === 0;
        $cost            = $isFirst ? 0 : 1;

        // Verificar saldo se não for a primeira geração
        if (!$isFirst && $user->credits < $cost) {
            return response()->json([
                'success'           => false,
                'message'           => "Saldo insuficiente. Você precisa de pelo menos {$cost} crédito para gerar novas sugestões.",
                'credits_remaining' => $user->credits,
            ], 402);
        }

        try {
            $result = DB::transaction(function () use ($user, $landpage, $cost, $isFirst, $generationCount, $artisticName, $fullName, $requestedSlug, $aiService) {
                // Debitar crédito se não for a primeira geração
                if (!$isFirst && $cost > 0) {
                    $user->decrement('credits', $cost);
                    Transaction::create([
                        'user_id'     => $user->id,
                        'type'        => 'debit',
                        'category'    => 'slug_suggestions_ai',
                        'amount'      => -$cost,
                        'description' => "Geração de Sugestões de Slug via IA (#{$generationCount})",
                    ]);
                }

                // Incrementar o contador no banco ANTES de chamar a IA (protege contra duplo-clique)
                $landpage->increment('slug_ai_generations_count');
                $newCount = $generationCount + 1;

                // Chamar IA passando o número da geração para garantir diversidade
                $aiSuggestions = $aiService->generateSlugSuggestions(
                    $artisticName,
                    $fullName,
                    $requestedSlug,
                    $newCount  // número da geração → prompt mais criativo/diverso
                );

                // Filtrar apenas slugs disponíveis no banco
                $available = [];
                foreach ($aiSuggestions as $slug) {
                    if (empty($slug)) continue;
                    $taken = ComposerLandpage::where('slug', $slug)
                        ->where('user_id', '!=', $user->id)
                        ->exists();
                    if (!$taken) {
                        $available[] = $slug;
                    }
                    if (count($available) >= 5) break;
                }

                return [
                    'suggestions'       => $available,
                    'credits_remaining' => $user->fresh()->credits,
                    'is_first'          => $isFirst,
                    'generation_number' => $newCount,
                ];
            });

            return response()->json([
                'success'           => true,
                'suggestions'       => $result['suggestions'],
                'credits_remaining' => $result['credits_remaining'],
                'is_first'          => $result['is_first'],
                'generation_number' => $result['generation_number'],
            ]);

        } catch (\Exception $e) {
            Log::error('[LandpageController] Erro ao gerar sugestões de slug: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Erro ao gerar sugestões: ' . $e->getMessage(),
            ], 500);
        }
    }


    /**
     * Gera uma bio artística usando IA
     */
    public function generateBio(Request $request, AIService $aiService)
    {
        $request->validate([
            'tone' => 'required|string',
            'style' => 'required|string',
            'genres' => 'required|array'
        ]);

        $user = auth()->user();
        $cost = 1;

        // 1. Verificação de Créditos
        if ($user->credits < $cost) {
            return response()->json([
                'success' => false,
                'message' => "Saldo insuficiente. Você precisa de pelo menos {$cost} crédito para gerar uma nova bio."
            ], 402);
        }

        try {
            $result = DB::transaction(function () use ($user, $cost, $request, $aiService) {
                // 2. Deduzir crédito
                $user->decrement('credits', $cost);

                // 3. Registrar transação
                Transaction::create([
                    'user_id' => $user->id,
                    'type' => 'debit',
                    'category' => 'landpage_bio',
                    'amount' => -$cost,
                    'description' => "Geração de 5 Variantes de Biografia Artística (IA)",
                ]);

                // 4. Chamar Serviço de IA (Agora retorna array de 5 strings)
                $bioOptions = $aiService->generateArtistBio(
                    $user->nome_artistico ?: $user->name,
                    $request->genres ?: ['MPB', 'Pop'],
                    $request->tone,
                    $request->style
                );

                if (empty($bioOptions) || !is_array($bioOptions)) {
                    throw new \Exception('A IA falhou ao gerar as variantes.');
                }

                $landpage = ComposerLandpage::where('user_id', $user->id)->firstOrFail();
                
                // 5. Atualizar Landpage com a primeira opção e salvar o pool
                $landpage->update([
                    'bio' => $bioOptions[0],
                    'bio_options' => $bioOptions
                ]);

                return [
                    'bio' => $landpage->bio,
                    'bio_options' => $landpage->bio_options,
                    'credits_remaining' => $user->credits
                ];
            });

            return response()->json([
                'success' => true,
                'bio' => $result['bio'],
                'bio_options' => $result['bio_options'],
                'message' => '5 variantes geradas com sucesso!',
                'credits_remaining' => $result['credits_remaining']
            ]);

        } catch (\Exception $e) {
            Log::error('[LandpageController] Erro ao gerar bio: ' . $e->getMessage());
            
            return response()->json([
                'success' => false,
                'message' => 'Erro: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Sugere influências baseadas no gênero
     */
    public function getInfluences(Request $request, AIService $aiService)
    {
        $request->validate([
            'genres' => 'required|array'
        ]);

        $influences = $aiService->suggestInfluences($request->genres);

        return response()->json([
            'success' => true,
            'influences' => $influences
        ]);
    }
}
