<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Contrato;
use App\Models\VideoGeneration;
use App\Models\User;
use App\Models\CreditPackage;
use App\Models\MusicTrack;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class EscritorioVirtualController extends Controller
{
    /**
     * Exibe o dashboard do Escritório Virtual do Compositor.
     */
    public function index(Request $request)
    {
        $user = Auth::user();

        // Restaura active_role da sessão a partir do cookie se a sessão não tiver o valor
        $activeRole = session('active_role');
        if (!$activeRole && $request->cookie('active_role')) {
            $cookieRole = $request->cookie('active_role');
            $isValidRole = $user->activeRoles()->where('slug', $cookieRole)->exists();
            $roleToUse = $isValidRole ? $cookieRole : ($user->activeRoles()->first()?->slug);
            session(['active_role' => $roleToUse]);
            $activeRole = $roleToUse;
        }
        if (!$activeRole) {
            $activeRole = $user->activeRoles()->count() === 1 ? $user->activeRoles()->first()?->slug : null;
        }

        $viewMode = $request->query('v', 'dashboard');
        $data = ['user' => $user, 'viewMode' => $viewMode];

        // ─── DASHBOARD / GENERAL DATA ───
        $totalVideos = VideoGeneration::where('user_id', $user->id)->where('role_slug', $activeRole)->count();
        $totalObras = MusicTrack::where(function($query) use ($user) {
            $query->where('uploaded_by', $user->id)
                  ->orWhereHas('composersPivot', function($q) use ($user) {
                      $q->where('users.id', $user->id);
                  });
        })
        ->count();
        
        // Contagem de contratos filtrada por perfil
        $emailHash = hash('sha256', strtolower(trim($user->email)));
        $cpfHash = !empty($user->cpf) ? hash('sha256', preg_replace('/\D/', '', $user->cpf)) : null;
        
        // Contagem real de contratos gerados
        $idsComprador = \App\Models\Contrato::join('payments', function ($join) {
                $join->on('contratos.order_id', '=', 'payments.order_id')
                     ->orOn('contratos.pagamento_id', '=', 'payments.id');
            })
            ->where('payments.customer_email_hash', $emailHash)
            ->where('contratos.role_slug', $activeRole)
            ->pluck('contratos.id');

        $idsParticipante = \App\Models\Contrato::where(function($q) use ($cpfHash, $emailHash) {
                if ($cpfHash) {
                    $q->where('artista_cpf_hash', $cpfHash)
                      ->orWhere('cedente_cpf_hash', $cpfHash)
                      ->orWhere('responsavel_cpf_hash', $cpfHash);
                }
                $q->orWhere('artista_email_hash', $emailHash)
                  ->orWhere('cedente_email_hash', $emailHash)
                  ->orWhere('responsavel_email_hash', $emailHash);
            })
            ->where('role_slug', $activeRole)
            ->pluck('id');

        $totalContratosGerados = $idsComprador->merge($idsParticipante)->unique()->count();

        // Contagem de licenciamentos onde o usuário é o cedente/titular dos direitos
        $totalLicenciamentos = \App\Models\Contrato::where(function($q) use ($cpfHash, $emailHash) {
                if ($cpfHash) {
                    $q->where('cedente_cpf_hash', $cpfHash);
                }
                $q->orWhere('cedente_email_hash', $emailHash);
            })
            ->where('role_slug', $activeRole)
            ->count();

        $data['stats'] = [
            'saldoCreditos' => $user->credits ?? 0,
            'obras_registradas' => $totalObras,
            'total_videos' => $totalVideos,
            'total_contratos' => $totalContratosGerados,
            'total_licenciamentos' => $totalLicenciamentos,
            'total_agendas_futuras' => $user->futuras_agendas_count,
            'próximos_lancamentos' => 3,
            'engajamento_mensal' => '+15%',
            'status_assinatura' => 'Premium Plus',
            'verificado' => true,
        ];

        // ✅ Adicionar Estatísticas Administrativas se o perfil ativo for admin ou super-admin
        $hasAdmin = in_array($activeRole, ['admin', 'super-admin']);
        if ($hasAdmin) {
            $ledgerData = [];
            try {
                // Garante que o usuário sistêmico da plataforma existe
                if (!User::where('id', 2)->exists()) {
                    DB::table('users')->insertOrIgnore([
                        'id' => 2,
                        'name' => 'Receita da Plataforma',
                        'email' => 'system.platform@compositor.top',
                        'password' => bcrypt(\Illuminate\Support\Str::random(32)),
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }

                // Busca o somatório da Plataforma para os gráficos
                $platformWallet = \App\Models\Financial\Wallet::firstOrCreate(['user_id' => 2]);
                $totals = \App\Models\Financial\WalletTransaction::select('ledger_account', 'debit_credit_type', DB::raw('SUM(amount) as total_amount'))
                    ->where('wallet_id', $platformWallet->id)
                    ->groupBy('ledger_account', 'debit_credit_type')
                    ->get();

                $ledgerBalances = [];
                foreach ($totals as $total) {
                    $account = $total->ledger_account;
                    if (!isset($ledgerBalances[$account])) {
                        $ledgerBalances[$account] = 0.0;
                    }
                    if ($total->debit_credit_type === 'credit') {
                        $ledgerBalances[$account] += (float) $total->total_amount;
                    } else {
                        $ledgerBalances[$account] -= (float) $total->total_amount;
                    }
                }

                // Converter para um formato amigável para gráficos [{name: 'TAX', value: 100}]
                foreach ($ledgerBalances as $acc => $val) {
                    if ($val > 0) { // Mostrar apenas saldos positivos nos gráficos para facilitar
                        $ledgerData[] = [
                            'name' => $acc,
                            'value' => round($val, 2)
                        ];
                    }
                }
            } catch (\Throwable $e) {
                \Log::warning('Erro ao carregar saldos do ledger administrativo no Escritório Virtual: ' . $e->getMessage());
            }

            $data['adminStats'] = [
                'active_users' => User::count(),
                'total_projects' => \App\Models\Project::count(),
                'custom_icons' => \App\Models\CustomIcon::count(),
                'music_categories' => \App\Models\MusicCategory::count(),
                'total_payments' => \App\Models\Payment::count(),
                'total_rifas' => \App\Models\Rifa::count(),
                'ledgerData' => $ledgerData
            ];
        }

        $data['social'] = ['seguidores' => 1250, 'seguindo' => 482];

        // ─── PRICING DATA ───
        if ($viewMode === 'comprar-creditos' || !$request->ajax()) {
            $data['creditPackages'] = CreditPackage::orderBy('credits', 'asc')->get();
        }

        // ─── VIDEOS DATA ───
        if ($viewMode === 'videos') {
            $defaultStart = now()->subDays(90)->format('Y-m-d');
            $defaultEnd = now()->format('Y-m-d');
            $data['startDate'] = $request->query('start_date', $defaultStart);
            $data['endDate'] = $request->query('end_date', $defaultEnd);
            $data['availableResolutions'] = VideoGeneration::where('user_id', $user->id)->where('role_slug', $activeRole)->whereNotNull('resolution')->distinct()->pluck('resolution');
            $data['resolution'] = $request->query('resolution');
            
            if (!$data['resolution'] && $data['availableResolutions']->isNotEmpty()) {
                $data['resolution'] = $data['availableResolutions']->first();
            }

            $query = VideoGeneration::where('user_id', $user->id)->where('role_slug', $activeRole)->whereNotNull('video_id');
            if ($data['resolution']) $query->where('resolution', $data['resolution']);
            $query->whereBetween('created_at', [$data['startDate'] . ' 00:00:00', $data['endDate'] . ' 23:59:59']);
            
            $data['videos'] = $query->orderBy('created_at', 'desc')->paginate(12)->withQueryString();
        }

        // ─── MUSIC DATA (Listing) ───
        if ($viewMode === 'musicas') {
            $query = MusicTrack::with(['category', 'categories'])
                ->where(function($query) use ($user) {
                    $query->where('uploaded_by', $user->id)
                          ->orWhereHas('composersPivot', function($q) use ($user) {
                              $q->where('users.id', $user->id);
                          })
                          ->orWhereHas('shareProposalPending.approvals', function($q) use ($user) {
                              $q->where('user_id', $user->id);
                          });
                });
            if ($request->filled('q')) $query->where('title', 'like', '%' . $request->q . '%');
            if ($request->filled('category')) $query->where('category_id', $request->category);
            if ($request->filled('composer')) {
                $composerFilter = trim($request->composer);
                $matchingComposer = User::where(function($q) use ($composerFilter) {
                    $q->where('name', $composerFilter)
                      ->orWhere('nome_artistico', $composerFilter);
                })->first();

                $query->where(function($q) use ($composerFilter, $matchingComposer) {
                    $q->where('composers', 'like', '%' . $composerFilter . '%')
                      ->orWhere('partners', 'like', '%' . $composerFilter . '%')
                      ->orWhereHas('uploader', function($u) use ($composerFilter) {
                          $u->where('name', 'like', '%' . $composerFilter . '%')
                            ->orWhere('nome_artistico', 'like', '%' . $composerFilter . '%');
                      })
                      ->orWhereHas('composersPivot', function($p) use ($composerFilter) {
                          $p->where('users.name', 'like', '%' . $composerFilter . '%')
                            ->orWhere('users.nome_artistico', 'like', '%' . $composerFilter . '%');
                      });

                    if ($matchingComposer) {
                        $q->orWhere('uploaded_by', $matchingComposer->id)
                          ->orWhere('composers', 'like', '%"id":' . $matchingComposer->id . '%')
                          ->orWhere('composers', 'like', '%"id": "' . $matchingComposer->id . '"%')
                          ->orWhere('composers', 'like', '%"id": ' . $matchingComposer->id . '%')
                          ->orWhereHas('composersPivot', function($p) use ($matchingComposer) {
                              $p->where('users.id', $matchingComposer->id);
                          });
                    }
                });
            }
            if ($request->filled('status')) {
                if ($request->status === 'chorus_review') {
                    $query->where('needs_chorus_review', true);
                } else {
                    $query->where('status', $request->status);
                }
            }
            
            $musicas = $query->orderBy('created_at', 'desc')->paginate(12)->withQueryString();

            // Marca quais músicas já possuem licença ativa e calcula pendências dos parceiros
            $musicIds = $musicas->pluck('id');
            $licensedIds = \Illuminate\Support\Facades\DB::table('contratos')
                ->join('music_track_payments', 'contratos.pagamento_id', '=', 'music_track_payments.payment_id')
                ->whereIn('music_track_payments.music_track_id', $musicIds)
                ->whereNull('contratos.deleted_at')
                ->pluck('music_track_payments.music_track_id')
                ->unique()
                ->toArray();

            // Extrai a lista de todas as músicas do usuário para contagem exata
            $allUserTracks = MusicTrack::where(function($query) use ($user) {
                    $query->where('uploaded_by', $user->id)
                          ->orWhereHas('composersPivot', function($q) use ($user) {
                              $q->where('users.id', $user->id);
                          })
                          ->orWhereHas('shareProposalPending.approvals', function($q) use ($user) {
                              $q->where('user_id', $user->id);
                          });
                })->with('composersPivot')->get(['id', 'composers', 'partners', 'uploaded_by']);

            // Mapeia todos os IDs de usuários registrados envolvidos
            $composerUserIds = collect();
            foreach ($allUserTracks as $track) {
                if (!empty($track->composers) && is_array($track->composers)) {
                    foreach ($track->composers as $c) {
                        if (is_array($c) && !empty($c['id'])) {
                            $composerUserIds->push((int)$c['id']);
                        }
                    }
                }
            }
            foreach ($musicas->getCollection() as $m) {
                if (!empty($m->composers) && is_array($m->composers)) {
                    foreach ($m->composers as $c) {
                        if (is_array($c) && !empty($c['id'])) {
                            $composerUserIds->push((int)$c['id']);
                        }
                    }
                }
            }
            $registeredUsersMap = User::whereIn('id', $composerUserIds->unique()->filter()->values())
                ->get(['id', 'name', 'nome_artistico', 'profile_photo'])
                ->keyBy('id');

            $musicas->getCollection()->transform(function ($m) use ($licensedIds, $user, $registeredUsersMap) {
                $m->has_active_license = in_array($m->id, $licensedIds);
                $pendingPartners = $m->getPendingPartners();
                $m->pending_partners = $pendingPartners;
                $m->has_cadastral_pendencies = count($pendingPartners) > 0;
                $m->logs_count = $m->changeLogs()->count();

                if (is_array($m->composers)) {
                    $compList = $m->composers;
                    $compChanged = false;
                    foreach ($compList as &$c) {
                        if (is_array($c) && !empty($c['id']) && $registeredUsersMap->has($c['id'])) {
                            $regUser = $registeredUsersMap[$c['id']];
                            $currName = $regUser->nome_artistico ?: $regUser->name;
                            $currPhoto = $regUser->photo_url ?: ($regUser->profile_photo ? asset('storage/' . $regUser->profile_photo) : null);
                            if (!empty($currName) && ($c['name'] ?? '') !== $currName) {
                                $c['name'] = $currName;
                                $compChanged = true;
                            }
                            if ($currPhoto && ($c['photo'] ?? '') !== $currPhoto) {
                                $c['photo'] = $currPhoto;
                                $compChanged = true;
                            }
                        }
                    }
                    unset($c);
                    if ($compChanged) {
                        $m->composers = $compList;
                    }
                }

                $isOfficialAuthor = ($m->uploaded_by === $user->id) || $m->composersPivot()->where('users.id', $user->id)->exists();
                if (!$isOfficialAuthor && is_array($m->composers)) {
                    foreach ($m->composers as $c) {
                        if (is_array($c) && !empty($c['id']) && (int)$c['id'] === (int)$user->id) {
                            $isOfficialAuthor = true;
                            break;
                        }
                    }
                }
                $m->is_guest_proposal_only = !$isOfficialAuthor;

                return $m;
            });

            // 1. Mapeamento de contagem de faixas por compositor (por ID e por Nome)
            $trackCountById = [];
            $trackCountByName = [];
            $relatedUserIds = collect();

            foreach ($allUserTracks as $track) {
                $trackUserIds = [];
                $trackNames = [];

                if (!empty($track->uploaded_by)) {
                    $uid = (int)$track->uploaded_by;
                    $trackUserIds[] = $uid;
                    $relatedUserIds->push($uid);
                }

                if (!empty($track->composers) && is_array($track->composers)) {
                    foreach ($track->composers as $c) {
                        if (is_array($c)) {
                            if (!empty($c['id'])) {
                                $cid = (int)$c['id'];
                                $trackUserIds[] = $cid;
                                $relatedUserIds->push($cid);
                            } elseif (!empty($c['name']) && trim($c['name']) !== '') {
                                $trackNames[] = trim($c['name']);
                            }
                        } elseif (is_string($c) && trim($c) !== '') {
                            $trackNames[] = trim($c);
                        }
                    }
                }

                if ($track->relationLoaded('composersPivot')) {
                    foreach ($track->composersPivot as $pUser) {
                        $trackUserIds[] = (int)$pUser->id;
                        $relatedUserIds->push((int)$pUser->id);
                    }
                }

                foreach (array_unique($trackUserIds) as $uid) {
                    $trackCountById[$uid] = ($trackCountById[$uid] ?? 0) + 1;
                }
                foreach (array_unique($trackNames) as $cname) {
                    $normalized = mb_strtolower($cname);
                    $trackCountByName[$normalized] = ($trackCountByName[$normalized] ?? 0) + 1;
                }
            }

            $registeredUsers = User::whereIn('id', $relatedUserIds->unique()->filter()->values())
                ->get(['id', 'name', 'nome_artistico', 'profile_photo'])
                ->keyBy('id');

            $composersCollection = collect();

            // Adiciona o próprio usuário
            $userName = $user->nome_artistico ?: $user->name;
            $userPhotoUrl = $user->photo_url ?: ($user->profile_photo ? asset('storage/' . $user->profile_photo) : null);
            $userTracksCount = $trackCountById[$user->id] ?? $allUserTracks->count();

            $composersCollection->push([
                'name'        => trim($userName),
                'id'          => $user->id,
                'photo_url'   => $userPhotoUrl,
                'track_count' => $userTracksCount,
            ]);

            // Adiciona demais parceiros cadastrados
            foreach ($registeredUsers as $regUser) {
                if ($regUser->id === $user->id) continue;
                $regName = trim($regUser->nome_artistico ?: $regUser->name);
                if (!$regName || $regName === '—') continue;
                $photo = $regUser->photo_url ?: ($regUser->profile_photo ? asset('storage/' . $regUser->profile_photo) : null);
                $count = $trackCountById[$regUser->id] ?? 0;
                $composersCollection->push([
                    'name'        => $regName,
                    'id'          => $regUser->id,
                    'photo_url'   => $photo,
                    'track_count' => $count,
                ]);
            }

            // Adiciona nomes não cadastrados
            foreach ($trackCountByName as $norm => $count) {
                $already = $composersCollection->first(fn($item) => mb_strtolower($item['name']) === $norm);
                if (!$already) {
                    $origName = null;
                    foreach ($allUserTracks as $t) {
                        if (is_array($t->composers)) {
                            foreach ($t->composers as $c) {
                                $n = is_array($c) ? ($c['name'] ?? null) : (is_string($c) ? $c : null);
                                if ($n && mb_strtolower(trim($n)) === $norm) {
                                    $origName = trim($n);
                                    break 2;
                                }
                            }
                        }
                    }
                    $composersCollection->push([
                        'name'        => $origName ?: ucfirst($norm),
                        'id'          => null,
                        'photo_url'   => null,
                        'track_count' => $count,
                    ]);
                }
            }

            $composers = $composersCollection->unique('name')->sortBy('name', SORT_NATURAL | SORT_FLAG_CASE)->values()->all();

            $partnerComposers = collect($composers)
                ->filter(fn($c) => ($c['id'] ?? null) !== $user->id && ($c['track_count'] ?? 0) > 0)
                ->sortByDesc('track_count')
                ->values()
                ->all();

            $data['musicas']          = $musicas;
            $data['categories']       = \App\Models\MusicCategory::active()->whereNull('parent_id')->get();
            $data['composers']        = $composers;
            $data['partnerComposers'] = $partnerComposers;
            $data['totalTracksCount'] = $allUserTracks->count();
        }

        // ─── MUSIC DATA (Creation) ───
        if ($viewMode === 'musica-nova') {
            $data['categories'] = \App\Models\MusicCategory::with('activeChildren')->active()->whereNull('parent_id')->orderBy('name')->get();
            $data['maxGenres'] = \App\Models\Setting::getValue('max_music_genres', 3);
            $data['chorusMinStart'] = \App\Models\Setting::getValue('chorus_min_start', 35);
            $data['chorusMaxDuration'] = \App\Models\Setting::getValue('chorus_max_duration', 45);
        }

        // ─── CONTRATOS DATA ───
        if ($viewMode === 'contratos') {
            $emailHash = hash('sha256', strtolower(trim($user->email)));
            $cpfHash = null;
            if (!empty($user->cpf)) {
                $cpfLimpo = preg_replace('/\D/', '', $user->cpf);
                $cpfHash = hash('sha256', $cpfLimpo);
            }

            $idsComprador = \App\Models\Contrato::withTrashed()->join('payments', function ($join) {
                    $join->on('contratos.order_id', '=', 'payments.order_id')
                         ->orOn('contratos.pagamento_id', '=', 'payments.id');
                })
                ->where('payments.customer_email_hash', $emailHash)
                ->where('contratos.role_slug', $activeRole)
                ->pluck('contratos.id');

            $idsParticipante = \App\Models\Contrato::withTrashed()->where(function($q) use ($cpfHash, $emailHash) {
                    if ($cpfHash) {
                        $q->where('artista_cpf_hash', $cpfHash)
                          ->orWhere('cedente_cpf_hash', $cpfHash)
                          ->orWhere('responsavel_cpf_hash', $cpfHash);
                    }
                    $q->orWhere('artista_email_hash', $emailHash)
                      ->orWhere('cedente_email_hash', $emailHash)
                      ->orWhere('responsavel_email_hash', $emailHash);
                })
                ->where('role_slug', $activeRole)
                ->pluck('id');

            $allPotentialIds = $idsComprador->merge($idsParticipante)->unique();

            // Garante que se o usuário tiver acesso apenas ao aditivo, o contrato original também seja carregado
            $originalContractIdsFromAddendums = \App\Models\Contrato::withTrashed()
                ->whereIn('id', $allPotentialIds)
                ->where('is_addendum', true)
                ->whereNotNull('original_contract_id')
                ->pluck('original_contract_id');

            $allPotentialIds = $allPotentialIds->merge($originalContractIdsFromAddendums)->unique();

            $deduplicatedIds = \App\Models\Contrato::withTrashed()->whereIn('id', $allPotentialIds)
                ->select(\DB::raw('MAX(id) as id'))
                ->groupBy('order_id', 'titulo', 'cedente_nome')
                ->pluck('id');

            $queryFinal = \App\Models\Contrato::withTrashed()->whereIn('contratos.id', $deduplicatedIds)
                ->where('contratos.is_addendum', false)
                ->where('contratos.arquivo', '!=', 'pendente.pdf')
                ->leftJoin('payments', function ($join) {
                    $join->on('contratos.order_id', '=', 'payments.order_id')
                         ->orOn('contratos.pagamento_id', '=', 'payments.id');
                })
                ->select(
                    'contratos.id as id', 'contratos.titulo', 'contratos.cedente_nome', 'contratos.cedente_email_hash', 'contratos.cedente_cpf_hash',
                    'contratos.artista_nome', 'contratos.artista_email_hash', 'contratos.artista_cpf_hash', 'contratos.responsavel_email_hash', 'contratos.responsavel_cpf_hash',
                    'contratos.arquivo', 'contratos.acesso_token', 'contratos.created_at', 'contratos.is_addendum', 'contratos.original_contract_id', 'contratos.dados_adicionais',
                    'payments.status as payment_status', 'payments.paid_at', 'payments.value_signature', 'payments.payment_type', 'payments.customer_email_hash as buyer_email_hash'
                )
                ->with(['addendums' => function($q) {
                    $q->withTrashed()
                      ->leftJoin('payments', function ($join) {
                          $join->on('contratos.order_id', '=', 'payments.order_id')
                               ->orOn('contratos.pagamento_id', '=', 'payments.id');
                      })
                      ->select(
                          'contratos.id as id', 'contratos.titulo', 'contratos.cedente_nome', 'contratos.cedente_email_hash', 'contratos.cedente_cpf_hash',
                          'contratos.artista_nome', 'contratos.artista_email_hash', 'contratos.artista_cpf_hash', 'contratos.responsavel_email_hash', 'contratos.responsavel_cpf_hash',
                          'contratos.arquivo', 'contratos.acesso_token', 'contratos.created_at', 'contratos.is_addendum', 'contratos.original_contract_id', 'contratos.dados_adicionais',
                          'payments.status as payment_status', 'payments.paid_at', 'payments.value_signature', 'payments.payment_type', 'payments.customer_email_hash as buyer_email_hash'
                      )
                      ->orderBy('contratos.created_at', 'asc');
                }]);

            $filter = $request->query('filter', 'todos');
            if ($filter === 'compositor') {
                // Compositor = cedente do contrato. CPF tem prioridade sobre e-mail.
                $queryFinal->where(function($q) use ($cpfHash, $emailHash) {
                    if ($cpfHash) {
                        $q->where('contratos.cedente_cpf_hash', $cpfHash);
                    } else {
                        $q->where('contratos.cedente_email_hash', $emailHash);
                    }
                });
            } elseif ($filter === 'artista') {
                // Artista = artista do contrato. CPF tem prioridade sobre e-mail.
                $queryFinal->where(function($q) use ($cpfHash, $emailHash) {
                    if ($cpfHash) {
                        $q->where('contratos.artista_cpf_hash', $cpfHash);
                    } else {
                        $q->where('contratos.artista_email_hash', $emailHash);
                    }
                });
            } elseif ($filter === 'responsavel') {
                // Responsável = responsavel_* do contrato. CPF tem prioridade sobre e-mail.
                $queryFinal->where(function($q) use ($cpfHash, $emailHash) {
                    if ($cpfHash) {
                        $q->where('contratos.responsavel_cpf_hash', $cpfHash);
                    } else {
                        $q->where('contratos.responsavel_email_hash', $emailHash);
                    }
                });
            } elseif ($filter === 'pagador') {
                // Pagador = quem efetuou o pagamento (buyer)
                $queryFinal->where('payments.customer_email_hash', $emailHash);
            }

            $contratos = $queryFinal->orderBy('contratos.created_at', 'desc')
                ->paginate(12)
                ->withQueryString();

            $processRole = function($c) use ($emailHash, $cpfHash) {
                $roles = [];
                if ($c->buyer_email_hash === $emailHash) $roles[] = 'Pagador';
                
                $matchRole = function($contractCpfHash, $contractEmailHash) use ($cpfHash, $emailHash) {
                    if ($cpfHash && $contractCpfHash) {
                        return $cpfHash === $contractCpfHash;
                    }
                    return $emailHash === $contractEmailHash;
                };

                if ($matchRole($c->cedente_cpf_hash, $c->cedente_email_hash)) {
                    $roles[] = 'Compositor';
                }

                if ($matchRole($c->artista_cpf_hash, $c->artista_email_hash)) {
                    $roles[] = 'Artista';
                }
                
                if ($matchRole($c->responsavel_cpf_hash, $c->responsavel_email_hash)) {
                    $roles[] = 'Responsável';
                }
                
                $c->user_roles = array_unique($roles);
                return $c;
            };

            // Pré-carrega nome_artistico dos usuários referenciados nos compositores
            $allComposerIds = $contratos->getCollection()->flatMap(function($c) {
                $dados = is_string($c->dados_adicionais)
                    ? json_decode($c->dados_adicionais, true)
                    : (array) $c->dados_adicionais;
                $ids = collect($dados['compositores'] ?? [])->pluck('id')->filter()->values();
                // Também pega dos aditivos, se carregados
                if ($c->relationLoaded('addendums')) {
                    foreach ($c->addendums as $aditivo) {
                        $adDados = is_string($aditivo->dados_adicionais)
                            ? json_decode($aditivo->dados_adicionais, true)
                            : (array) $aditivo->dados_adicionais;
                        $ids = $ids->merge(collect($adDados['compositores'] ?? [])->pluck('id')->filter());
                    }
                }
                return $ids;
            })->unique()->values()->toArray();

            $userNomesArtisticos = \App\Models\User::whereIn('id', $allComposerIds)
                ->pluck('nome_artistico', 'id')
                ->toArray();

            // Função auxiliar: resolve nome artístico do compositor
            $resolveArtistico = function($comp, $cedente) use ($userNomesArtisticos) {
                $userId = $comp['id'] ?? null;
                // 1. Tenta pelo nome_artistico do User no banco
                if ($userId && !empty($userNomesArtisticos[$userId])) {
                    return $userNomesArtisticos[$userId];
                }
                // 2. Se o compositor for o cedente principal, usa cedente.artistico
                $compNome = trim($comp['nome'] ?? '');
                $cedenteNome = trim($cedente['nome'] ?? '');
                if ($compNome && $cedenteNome && strcasecmp($compNome, $cedenteNome) === 0) {
                    $cedenteArtistico = trim($cedente['artistico'] ?? '');
                    if (!empty($cedenteArtistico) && strcasecmp($cedenteArtistico, $compNome) !== 0) {
                        return $cedenteArtistico;
                    }
                }
                // 3. Fallback: usa o nome completo
                return $compNome ?: ($comp['artistico'] ?? '');
            };

            $contratos->getCollection()->transform(function($c) use ($processRole, $resolveArtistico) {
                $c = $processRole($c);

                // Extrair nome da música e compositores de dados_adicionais
                $dados = is_string($c->dados_adicionais)
                    ? json_decode($c->dados_adicionais, true)
                    : (array) $c->dados_adicionais;

                $c->musica_nome = $dados['obra']['tituloMusica']
                    ?? $dados['obra']['titulo']
                    ?? $c->titulo
                    ?? null;

                $c->artista_nome_display = $dados['artista']['artistico'] 
                    ?: ($dados['artista']['nome'] ?? $c->artista_nome ?? 'Artista');

                $isEditora = !empty($dados['used_editora_contract']) 
                    || !empty($dados['is_pending_editora_contract'])
                    || !empty($dados['editora_id'])
                    || (strlen(preg_replace('/[^0-9]/', '', $c->cedente_cpf ?? '')) === 14);

                $c->used_editora_contract = $isEditora;
                $c->is_editora = $isEditora;

                $cedente = $dados['cedente'] ?? [];
                $c->cedente_artistico = $cedente['artistico'] ?? $cedente['nome'] ?? $c->cedente_nome;
                $rawComposers = $dados['compositores'] ?? [];
                $c->compositores_lista = array_values(array_map(fn($comp) => [
                    'nome'      => $comp['nome'] ?? '',
                    'artistico' => $resolveArtistico($comp, $cedente),
                ], $rawComposers));

                if ($c->relationLoaded('addendums')) {
                    $c->addendums->transform(function($aditivo) use ($processRole, $resolveArtistico, $dados, $isEditora) {
                        $aditivo = $processRole($aditivo);
                        $adDados = is_string($aditivo->dados_adicionais)
                            ? json_decode($aditivo->dados_adicionais, true)
                            : (array) $aditivo->dados_adicionais;
                        $aditivo->musica_nome = $adDados['obra']['tituloMusica']
                            ?? $adDados['obra']['titulo']
                            ?? $aditivo->titulo
                            ?? null;

                        $adIsEditora = !empty($adDados['used_editora_contract'])
                            || !empty($adDados['is_pending_editora_contract'])
                            || !empty($adDados['editora_id'])
                            || !empty($dados['used_editora_contract'])
                            || !empty($dados['editora_id'])
                            || (strlen(preg_replace('/[^0-9]/', '', $aditivo->cedente_cpf ?? '')) === 14)
                            || $isEditora;

                        $aditivo->used_editora_contract = $adIsEditora;
                        $aditivo->is_editora = $adIsEditora;

                        $aditivo->artista_nome_display = !empty($adDados['artista']['artistico']) 
                            ? $adDados['artista']['artistico'] 
                            : (!empty($adDados['artista']['nome']) ? $adDados['artista']['nome'] : ($aditivo->artista_nome ?? $c->artista_nome_display ?? 'Artista'));

                        $adCedente = $adDados['cedente'] ?? $dados['cedente'] ?? [];
                        $aditivo->cedente_artistico = $adCedente['artistico'] ?? $adCedente['nome'] ?? $aditivo->cedente_nome;
                        $rawAdComp = $adDados['compositores'] ?? $dados['compositores'] ?? [];
                        $aditivo->compositores_lista = array_values(array_map(fn($comp) => [
                            'nome'      => $comp['nome'] ?? '',
                            'artistico' => $resolveArtistico($comp, $adCedente),
                        ], $rawAdComp));
                        return $aditivo;
                    });
                }
                return $c;
            });


            $data['contratos'] = $contratos;
            $data['creditPackages'] = \App\Models\CreditPackage::where('active', true)->orderBy('order')->get();
        }

        // Conexões de redes sociais do usuário (Zernio)
        $data['socialConnections'] = \App\Models\SocialConnection::where('user_id', $user->id)
            ->orderBy('created_at', 'desc')
            ->get();

        // ─── DASHBOARD V2 RENDERING (Principal) ───
        $component = 'DashboardV2/Index';
        if ($viewMode === 'contratos') $component = 'DashboardV2/Contratos/Index';
        elseif ($viewMode === 'musicas') $component = 'DashboardV2/Musicas/Index';
        
        return Inertia::render($component, $data);
    }

    /**
     * Exibe a listagem de liberações (Minhas Liberações)
     */
    public function liberacoes(Request $request)
    {
        $user = Auth::user();
        $activeRole = session('active_role')
            ?? $request->cookie('active_role')
            ?? ($user->activeRoles()->count() === 1 ? $user->activeRoles()->first()?->slug : null);

        if ($activeRole === 'editora') {
            return app(\App\Http\Controllers\Editora\EditoraManagementController::class)->licenciamentosIndex($request);
        }

        // ✅ Self-healing: gerar contratos pendentes se o cadastro estiver completo
        if ($user->todosDadosCompletos()) {
            $pendentes = \App\Models\Payment::where('user_id', $user->id)
                ->licenseReleases()
                ->where('status', 'PAID')
                ->whereDoesntHave('contratos')
                ->get();

            if ($pendentes->isNotEmpty()) {
                $service = new \App\Services\ContractService();
                foreach ($pendentes as $p) {
                    $service->finalizePaymentService($p);
                }
            }
        }

        $cpfLimpo = preg_replace('/\D/', '', $user->cpf ?? '');
        $cpfHash = $cpfLimpo ? hash('sha256', $cpfLimpo) : null;
        $emailHash = hash('sha256', strtolower(trim($user->email)));
        $isAdmin = $user->hasRole('admin') || $user->hasRole('super-admin');

        // ✅ Apenas pagamentos de liberação musical (exclui roleta, consumos avulsos e aditivos)
        $query = \App\Models\Payment::licenseReleases()
            ->where('status', 'PAID')
            ->where('reference_id', 'not like', 'EXTENSAO-%')
            ->where('reference_id', 'not like', 'EXCLUSIVIDADE-%')
            ->with(['contratos', 'licensedTracks.composersPivot', 'responsible', 'artist']);

        if (!$isAdmin) {
            $query->where(function ($q) use ($user, $emailHash, $cpfHash) {
                // Comprador da licença
                $q->where('user_id', $user->id)
                  ->orWhere('customer_email_hash', $emailHash);

                // Compositor / Autor da obra licenciada
                $q->orWhereHas('licensedTracks', function ($tq) use ($user) {
                    $tq->where('uploaded_by', $user->id)
                       ->orWhereHas('composersPivot', fn($cq) => $cq->where('users.id', $user->id));
                });

                // Participante direto em contratos gerados
                $q->orWhereHas('contratos', function ($cq) use ($cpfHash, $emailHash) {
                    if ($cpfHash) {
                        $cq->where('artista_cpf_hash', $cpfHash)
                           ->orWhere('cedente_cpf_hash', $cpfHash)
                           ->orWhere('responsavel_cpf_hash', $cpfHash);
                    }
                    $cq->orWhere('artista_email_hash', $emailHash)
                       ->orWhere('cedente_email_hash', $emailHash)
                       ->orWhere('responsavel_email_hash', $emailHash);
                });
            });
        }

        if ($request->filled('q')) {
            $search = trim($request->q);
            $query->where(function ($q) use ($search) {
                $q->where('reference_id', 'like', '%' . $search . '%')
                  ->orWhere('order_id',    'like', '%' . $search . '%')
                  ->orWhereHas('licensedTracks', function ($tq) use ($search) {
                      $tq->where('title', 'like', '%' . $search . '%');
                  })
                  ->orWhereHas('contratos', function ($cq) use ($search) {
                      $cq->where('titulo', 'like', '%' . $search . '%')
                         ->orWhere('artista_nome', 'like', '%' . $search . '%')
                         ->orWhere('cedente_nome', 'like', '%' . $search . '%');
                  });
            });
        }

        $liberacoes = $query->orderBy('created_at', 'desc')->paginate(12);

        $musicasLicenciadas = collect();
        $totalOriginalContractsCount = 0;
        $totalAditivosCount = 0;
        $totalAudioFilesCount = 0;

        $liberacoes->getCollection()->transform(function ($p) use ($user, &$musicasLicenciadas, &$totalOriginalContractsCount, &$totalAditivosCount, &$totalAudioFilesCount) {
            // ✅ Fonte de verdade: tabela music_track_payments (via licensedTracks)
            $tracks = $p->licensedTracks->unique('id');

            // Fallback para contratos se pivot estiver vazia
            if ($tracks->isEmpty() && $p->contratos->isNotEmpty()) {
                $trackIds = $p->contratos->map(fn($c) => $c->dados_adicionais['music_id'] ?? null)->filter()->unique();
                if ($trackIds->isNotEmpty()) {
                    $tracks = \App\Models\MusicTrack::with('composersPivot')->whereIn('id', $trackIds)->get();
                }
            }

            $p->musicas_count = $tracks->count();
            $p->musicas_nomes = $tracks->pluck('title')->values()->toArray();

            if (empty($p->musicas_nomes)) {
                if ($p->contratos->count() > 0) {
                    $p->musicas_nomes = $p->contratos->pluck('titulo')->unique()->values()->toArray();
                    $p->musicas_count = count($p->musicas_nomes);
                } else {
                    $p->musicas_nomes = ['Liberação de Sistema'];
                    $p->musicas_count = 1;
                }
            }

            // Calcular status dos contratos baseado nos compositores das músicas únicas
            $totalComposersNeeded = 0;
            if ($tracks->isNotEmpty()) {
                foreach ($tracks as $music) {
                    $composerIds = $music->composersPivot->pluck('id');
                    if ($composerIds->isEmpty()) {
                        $ids = is_array($music->partners) ? $music->partners : [$music->uploaded_by];
                        $totalComposersNeeded += count($ids);
                    } else {
                        $totalComposersNeeded += $composerIds->count();
                    }
                }
            } else {
                $totalComposersNeeded = $p->contratos->count() ?: 1;
            }

            $generatedCount = 0;
            $allContracts = $p->contratos;

            if ($tracks->isNotEmpty()) {
                foreach ($tracks as $music) {
                    $composerIds = $music->composersPivot->pluck('id');
                    if ($composerIds->isEmpty()) {
                        $composerIds = collect(is_array($music->partners) ? $music->partners : [$music->uploaded_by]);
                    }

                    foreach ($composerIds as $cId) {
                        $hasContract = $allContracts->first(function($c) use ($music, $cId) {
                            $meta = $c->dados_adicionais;
                            return (isset($meta['music_id']) && $meta['music_id'] == $music->id) &&
                                   (isset($meta['composer_id']) && $meta['composer_id'] == $cId) &&
                                   ($c->arquivo !== 'pendente.pdf');
                        });

                        if ($hasContract) {
                            $generatedCount++;
                        }
                    }
                }
            }

            if (in_array(strtoupper($p->status), ['REFUNDED', 'REEMBOLSADO', 'ESTORNADO'])) {
                $p->status_label = '🔴 Cancelado (Estornado)';
                $p->status_color = 'danger';
                $p->pendencia    = false;
            } elseif (in_array(strtoupper($p->status), ['CANCELADO', 'CANCELLED'])) {
                $p->status_label = '🔴 Cancelado';
                $p->status_color = 'danger';
                $p->pendencia    = false;
            } elseif (strtoupper($p->status) !== 'PAID') {
                $p->status_label = 'Aguardando Pagamento';
                $p->status_color = 'warning';
                $p->pendencia    = false;
            } elseif ($generatedCount >= $totalComposersNeeded && $totalComposersNeeded > 0) {
                $p->status_label = 'Contratos Gerados';
                $p->status_color = 'success';
                $p->pendencia    = false;
            } elseif ($generatedCount > 0) {
                $p->status_label  = 'Parcialmente Gerado';
                $p->status_color  = 'info';
                $p->pendencia     = true;
                $p->pendencia_tipo = 'compositor';
            } else {
                $missing = $user->getMissingFields();
                $p->status_label  = 'Pendente';
                $p->status_color  = 'danger';
                $p->pendencia     = true;
                
                if (empty($missing)) {
                    $p->pendencia_tipo = 'compositor';
                } else {
                    $p->pendencia_tipo = 'geral';
                    $p->missing_fields = $missing;
                }
            }

            $p->completion_rate = $totalComposersNeeded > 0 ? round(($generatedCount / $totalComposersNeeded) * 100) : 0;
            $p->total_needed    = $totalComposersNeeded;
            $p->total_generated = $generatedCount;

            // Fetch aditivos for this parent payment
            $contractIds = $p->contratos->pluck('id')->toArray();
            $aditivos = [];
            if (!empty($contractIds)) {
                $aditivos = \App\Models\Contrato::whereIn('original_contract_id', $contractIds)
                    ->where('is_addendum', true)
                    ->get()
                    ->groupBy('pagamento_id')
                    ->map(function ($group) {
                        $first = $group->first();
                        $label = $first->addendum_type === 'exclusividade' ? 'Aditivo Exclusivo' : 'Aditivo Simples';
                        $isEditora = $group->contains(function($c) {
                            $meta = $c->dados_adicionais ?? [];
                            return !empty($meta['used_editora_contract']) 
                                || !empty($meta['is_pending_editora_contract'])
                                || !empty($meta['editora_id'])
                                || (strlen(preg_replace('/[^0-9]/', '', $c->cedente_cpf ?? '')) === 14);
                        });
                        return [
                            'pagamento_id' => $first->pagamento_id,
                            'label' => "#{$first->pagamento_id} Aditivo " . ($first->addendum_type === 'exclusividade' ? 'Exclusivo' : 'Simples'),
                            'type' => $first->addendum_type,
                            'is_editora' => $isEditora,
                        ];
                    })->values()->toArray();
            }
            $p->aditivos = $aditivos;

            // Flag de elegibilidade de cancelamento (Regra dos 7 dias)
            $pBaseDate = $p->paid_at ?? $p->created_at;
            $p->is_cancellation_allowed = $pBaseDate ? \Carbon\Carbon::parse($pBaseDate)->addDays(7)->endOfDay()->isFuture() : false;
            $p->is_cancelled = in_array(strtoupper($p->status), ['REFUNDED', 'REEMBOLSADO', 'ESTORNADO', 'CANCELADO', 'CANCELLED']);

            // ✅ EXTRAIR AS MÚSICAS LICENCIADAS E SEUS CONTRATOS E ADITIVOS
            foreach ($tracks as $track) {
                // Contratos originais desta música
                $originalContracts = $p->contratos->filter(function($c) use ($track) {
                    return !$c->is_addendum && (
                        ($c->dados_adicionais['music_id'] ?? null) == $track->id
                        || $c->titulo == $track->title
                    );
                })->values();

                $originalContractIds = $originalContracts->pluck('id')->toArray();
                $totalOriginalContractsCount += $originalContracts->count();

                // Aditivos desta música
                $aditivosRaw = \App\Models\Contrato::where('is_addendum', true)
                    ->where(function($q) use ($originalContractIds, $track) {
                        if (!empty($originalContractIds)) {
                            $q->whereIn('original_contract_id', $originalContractIds);
                        }
                        $q->orWhere('dados_adicionais->music_id', $track->id);
                    })
                    ->get();

                $aditivosGroups = $aditivosRaw->sortBy('created_at')->groupBy('pagamento_id')->values();
                $totalAditivosForTrack = $aditivosGroups->count();
                $totalAditivosCount += $totalAditivosForTrack;

                $aditivosList = $aditivosGroups->map(function($group, $idx) use ($totalAditivosForTrack) {
                    $first = $group->first();
                    $isLast = ($idx === $totalAditivosForTrack - 1);

                    $isEditora = $group->contains(function($c) {
                        $meta = $c->dados_adicionais ?? [];
                        return !empty($meta['used_editora_contract'])
                            || !empty($meta['is_pending_editora_contract'])
                            || !empty($meta['editora_id'])
                            || (strlen(preg_replace('/[^0-9]/', '', $c->cedente_cpf ?? '')) === 14);
                    });

                    $contratosList = $group->map(function($c) {
                        $meta = $c->dados_adicionais ?? [];
                        $isEd = !empty($meta['used_editora_contract']) || (strlen(preg_replace('/[^0-9]/', '', $c->cedente_cpf ?? '')) === 14);
                        return [
                            'id' => $c->id,
                            'cedente_nome' => $c->cedente_nome,
                            'artista_nome' => $c->artista_nome,
                            'arquivo' => $c->arquivo,
                            'pdf_url' => "/contrato-view/{$c->arquivo}",
                            'download_url' => "/contrato-download/{$c->arquivo}",
                            'status' => ($c->arquivo && $c->arquivo !== 'pendente.pdf') ? 'Gerado' : 'Pendente',
                            'is_editora' => $isEd,
                            'editora_name' => $meta['editora_name'] ?? ($isEd ? $c->cedente_nome : null),
                            'created_at' => $c->created_at?->format('d/m/Y'),
                        ];
                    })->values()->toArray();

                    $validityPeriod = (int)($first->addendum_validity_period ?: $first->vigencia ?: 0);
                    $type = $first->addendum_type ?? 'extensao';
                    $typeLabel = $type === 'exclusividade' ? 'Aditivo de Exclusividade' : 'Aditivo de Extensão Simples';
                    $novaVigenciaDate = $first->created_at ? $first->created_at->copy()->addMonths($validityPeriod ?: 12)->format('d/m/Y') : null;

                    return [
                        'id' => $first->id,
                        'pagamento_id' => $first->pagamento_id,
                        'type' => $type,
                        'label' => "#{$first->pagamento_id} " . ($type === 'exclusividade' ? 'Aditivo Exclusivo' : 'Aditivo Simples'),
                        'type_label' => $typeLabel,
                        'validity_period' => $validityPeriod,
                        'nova_vigencia_date' => $novaVigenciaDate,
                        'is_current' => $isLast,
                        'is_editora' => $isEditora,
                        'created_at' => $first->created_at?->format('d/m/Y'),
                        'contratos' => $contratosList,
                    ];
                })->values()->toArray();

                $contratosOriginaisList = $originalContracts->map(function($c) {
                    $meta = $c->dados_adicionais ?? [];
                    $isEd = !empty($meta['used_editora_contract']) 
                        || !empty($meta['is_pending_editora_contract'])
                        || !empty($meta['editora_id'])
                        || (strlen(preg_replace('/[^0-9]/', '', $c->cedente_cpf ?? '')) === 14);

                    return [
                        'id' => $c->id,
                        'cedente_nome' => $c->cedente_nome,
                        'artista_nome' => $c->artista_nome,
                        'arquivo' => $c->arquivo,
                        'pdf_url' => "/contrato-view/{$c->arquivo}",
                        'download_url' => "/contrato-download/{$c->arquivo}",
                        'status' => ($c->arquivo && $c->arquivo !== 'pendente.pdf') ? 'Gerado' : 'Pendente',
                        'is_editora' => $isEd,
                        'editora_name' => $meta['editora_name'] ?? ($isEd ? $c->cedente_nome : null),
                        'created_at' => $c->created_at?->format('d/m/Y'),
                    ];
                })->values()->toArray();

                $composersList = $track->composersPivot;
                if ($composersList->isEmpty()) {
                    $cIds = is_array($track->partners) ? $track->partners : [$track->uploaded_by];
                    $composersList = \App\Models\User::whereIn('id', array_filter($cIds))->get();
                }

                $composers = $composersList->map(function($composer) use ($originalContracts) {
                    $c = $originalContracts->first(function($item) use ($composer) {
                        $meta = $item->dados_adicionais ?? [];
                        return (isset($meta['composer_id']) && $meta['composer_id'] == $composer->id);
                    });
                    return [
                        'id' => $composer->id,
                        'name' => $composer->name,
                        'artistic_name' => $composer->nome_artistico ?: $composer->name,
                        'photo_url' => $composer->photo_url,
                        'contract_id' => $c?->id,
                        'contract_file' => $c?->arquivo,
                        'contract_status' => ($c && $c->arquivo !== 'pendente.pdf') ? 'Gerado' : 'Pendente',
                    ];
                })->values()->toArray();

                // Arquivos de áudio
                $preGuiaSize = ($track->pre_guia_file && \Storage::disk('public')->exists($track->pre_guia_file)) 
                    ? \Storage::disk('public')->size($track->pre_guia_file) 
                    : ($track->pre_guia_size ?? null);
                $playbackSize = ($track->playback_file && \Storage::disk('public')->exists($track->playback_file)) 
                    ? \Storage::disk('public')->size($track->playback_file) 
                    : ($track->playback_size ?? null);
                $audioSize = ($track->audio_file && \Storage::disk('public')->exists($track->audio_file)) 
                    ? \Storage::disk('public')->size($track->audio_file) 
                    : ($track->audio_size ?? null);

                $audioFiles = [
                    'pre_guia' => $track->pre_guia_file_url ? [
                        'url' => $track->pre_guia_file_url,
                        'ext' => strtoupper(pathinfo($track->pre_guia_file ?? '', PATHINFO_EXTENSION) ?: 'MP3'),
                        'size' => $preGuiaSize,
                    ] : null,
                    'playback' => $track->playback_file_url ? [
                        'url' => $track->playback_file_url,
                        'ext' => strtoupper(pathinfo($track->playback_file ?? '', PATHINFO_EXTENSION) ?: 'MP3'),
                        'size' => $playbackSize,
                    ] : null,
                    'guia' => $track->audio_file_url ? [
                        'url' => $track->audio_file_url,
                        'ext' => strtoupper(pathinfo($track->audio_file ?? '', PATHINFO_EXTENSION) ?: 'WAV'),
                        'size' => $audioSize,
                    ] : null,
                ];

                if (!empty($audioFiles['pre_guia'])) $totalAudioFilesCount++;
                if (!empty($audioFiles['playback'])) $totalAudioFilesCount++;
                if (!empty($audioFiles['guia'])) $totalAudioFilesCount++;

                $artistaNome = $p->artist?->name 
                    ?? $originalContracts->first()?->artista_nome 
                    ?? $p->customer_name 
                    ?? 'Artista';

                $musicasLicenciadas->push([
                    'id' => $track->id,
                    'title' => $track->title,
                    'cover' => $track->cover_image_url,
                    'isrc' => $track->isrc,
                    'composers' => $composers,
                    'audio_files' => $audioFiles,

                    // Licenciamento / Pedido
                    'pagamento_id' => $p->id,
                    'order_id' => $p->order_id,
                    'reference_id' => $p->reference_id,
                    'data_licenciamento' => $p->paid_at ?? $p->created_at,
                    'data_formatada' => ($p->paid_at ?? $p->created_at)?->format('d/m/Y'),
                    'artista_nome' => $artistaNome,
                    'status_label' => $p->status_label,
                    'status_color' => $p->status_color,
                    'completion_rate' => $p->completion_rate,
                    'total_generated' => $p->total_generated,
                    'total_needed' => $p->total_needed,
                    'comprovante_url' => "/comprovante-licenciamento/{$p->order_id}",
                    'detalhes_url' => "/escritorio-virtual/licenciamentos/{$p->id}",
                    'is_cancellation_allowed' => $p->is_cancellation_allowed,
                    'is_cancelled' => $p->is_cancelled,

                    // Contratos e Aditivos vinculados
                    'contratos' => $contratosOriginaisList,
                    'contratos_count' => count($contratosOriginaisList),
                    'aditivos' => $aditivosList,
                    'aditivos_count' => count($aditivosList),
                ]);
            }

            return $p;
        });

        $stats = [
            'total_musicas'     => $musicasLicenciadas->count(),
            'total_contratos'   => $totalOriginalContractsCount,
            'total_aditivos'    => $totalAditivosCount,
            'total_arquivos'    => $totalAudioFilesCount,
            'saldoCreditos'     => $user->credits ?? 0,
        ];

        return Inertia::render('DashboardV2/Liberacoes/Index', [
            'musicas'    => $musicasLicenciadas->values(),
            'liberacoes' => $liberacoes,
            'stats'      => $stats,
            'filters'    => ['q' => $request->q],
            'viewMode'   => 'liberacoes',
        ]);
    }

    /**
     * Extrato Financeiro / Extrato de Licenciamentos para quem compra licenças
     */
    public function extratoLicenciamentos(Request $request)
    {
        $user = \Illuminate\Support\Facades\Auth::user();
        if (!$user) {
            return redirect()->route('login');
        }

        $query = \App\Models\Payment::forUser($user)
            ->licenseReleases()
            ->where('status', 'PAID')
            ->with(['contratos', 'licensedTracks']);

        // Filters
        if ($request->filled('start_date')) {
            $query->whereDate('paid_at', '>=', $request->start_date);
        }
        if ($request->filled('end_date')) {
            $query->whereDate('paid_at', '<=', $request->end_date);
        }
        if ($request->filled('music_title')) {
            $query->whereHas('licensedTracks', function($q) use ($request) {
                $q->where('title', 'like', '%' . $request->music_title . '%');
            });
        }
        if ($request->filled('license_id')) {
            $query->where('reference_id', 'like', '%' . $request->license_id . '%');
        }
        if ($request->filled('transaction_id')) {
            $query->where('order_id', 'like', '%' . $request->transaction_id . '%');
        }

        // Clone the query to calculate stats before paginating
        $statsQuery = clone $query;
        $allPayments = $statsQuery->get();

        $licencasAdquiridas = $allPayments->count();
        $valorInvestido = 0;
        $contratosGerados = 0;
        $arquivosDisponiveis = 0;
        $processedTracks = collect();

        foreach ($allPayments as $p) {
            $fd = $p->finance_details;
            $itemPaid = $fd['tem_parcelas'] ? ($fd['valor_parcela'] * $fd['parcelas']) : $fd['investimento_total'];
            $valorInvestido += $itemPaid;

            $contratosGerados += $p->contratos->count();
            foreach ($p->licensedTracks as $track) {
                if (!$processedTracks->contains($track->id)) {
                    $processedTracks->push($track->id);
                    if ($track->pre_guia_file) $arquivosDisponiveis++;
                    if ($track->audio_file) $arquivosDisponiveis++;
                    if ($track->playback_file) $arquivosDisponiveis++;
                }
            }
        }

        $stats = [
            'licencas_adquiridas'  => $licencasAdquiridas,
            'valor_investido'      => (float) $valorInvestido,
            'contratos_gerados'    => $contratosGerados,
            'arquivos_disponiveis' => $arquivosDisponiveis,
        ];

        $extrato = $query->orderBy('paid_at', 'desc')->paginate(20);

        $extrato->getCollection()->transform(function ($p) {
            $tracks = $p->licensedTracks->unique('id');
            $p->musicas_nomes = $tracks->pluck('title')->values()->toArray();
            if (empty($p->musicas_nomes)) {
                $p->musicas_nomes = $p->contratos->pluck('titulo')->unique()->values()->toArray();
                if (empty($p->musicas_nomes)) {
                    $p->musicas_nomes = ['Liberação de Sistema'];
                }
            }

            // Simple status based on generated contracts
            $status_label = 'Ativa';
            $status_color = 'success';

            // Determine license type based on contract
            $contrato = $p->contratos->first();
            $tipo = 'Simples com ônus'; // default
            $parentPaymentId = null;
            
            if ($contrato && $contrato->is_addendum) {
                $originalContract = \App\Models\Contrato::find($contrato->original_contract_id);
                if ($originalContract) {
                    $parentPaymentId = $originalContract->pagamento_id;
                }
                
                if ($contrato->addendum_type === 'extensao') {
                    $tipo = 'Aditivo / Extensão';
                } elseif ($contrato->addendum_type === 'exclusividade') {
                    if (str_starts_with($p->document_id, 'EPL')) {
                        $tipo = 'Aditivo / Prorrogação de Exclusiva';
                    } else {
                        $tipo = 'Aditivo / Conversão para Exclusiva';
                    }
                }
            } else {
                if (isset($p->payment_data['is_exclusive']) && $p->payment_data['is_exclusive']) {
                    $tipo = 'Exclusiva com ônus';
                }
            }

            $cover = null;
            if ($tracks->isNotEmpty() && $tracks->first()->cover_image_url) {
                $cover = $tracks->first()->cover_image_url;
            }

            $fd = $p->finance_details;
            $itemPaid = $fd['tem_parcelas'] ? ($fd['valor_parcela'] * $fd['parcelas']) : $fd['investimento_total'];

            return [
                'id' => $p->id,
                'data' => $p->paid_at ? $p->paid_at->format('d/m/Y') : $p->created_at->format('d/m/Y'),
                'musica' => implode(', ', $p->musicas_nomes),
                'cover'  => $cover,
                'licenca' => $p->document_id,
                'order_id' => $p->order_id,
                'tipo_licenca' => $tipo,
                'parent_payment_id' => $parentPaymentId,
                'valor_pago' => $itemPaid,
                'status_label' => $status_label,
                'status_color' => $status_color,
            ];
        });

        return \Inertia\Inertia::render('DashboardV2/Liberacoes/Extrato', [
            'extrato' => $extrato,
            'stats'   => $stats,
            'filters' => $request->only(['start_date', 'end_date', 'music_title', 'license_id', 'transaction_id']),
        ]);
    }

    /**
     * Detalhes de uma liberação específica
     */
    public function showLiberacao($id)
    {
        \Illuminate\Support\Facades\Log::info("EscritorioVirtualController@showLiberacao atingido com ID: " . $id);
        $user      = Auth::user();
        $cpfLimpo  = preg_replace('/\D/', '', $user->cpf ?? '');
        $cpfHash   = $cpfLimpo ? hash('sha256', $cpfLimpo) : null;
        $emailHash = hash('sha256', strtolower(trim($user->email)));
        $isAdmin   = $user->hasRole('admin') || $user->hasRole('super-admin');

        $query = \App\Models\Payment::licenseReleases()
            ->with(['contratos', 'responsible', 'artist']);

        if (!$isAdmin) {
            $query->where(function ($q) use ($user, $emailHash, $cpfHash) {
                // Comprador da licença
                $q->where('user_id', $user->id)
                  ->orWhere('customer_email_hash', $emailHash);

                // Compositor / Autor da obra licenciada
                $q->orWhereHas('licensedTracks', function ($tq) use ($user) {
                    $tq->where('uploaded_by', $user->id)
                       ->orWhereHas('composersPivot', fn($cq) => $cq->where('users.id', $user->id));
                });

                // Participante direto em contratos gerados
                $q->orWhereHas('contratos', function ($cq) use ($cpfHash, $emailHash) {
                    if ($cpfHash) {
                        $cq->where('artista_cpf_hash', $cpfHash)
                           ->orWhere('cedente_cpf_hash', $cpfHash)
                           ->orWhere('responsavel_cpf_hash', $cpfHash);
                    }
                    $cq->orWhere('artista_email_hash', $emailHash)
                       ->orWhere('cedente_email_hash', $emailHash)
                       ->orWhere('responsavel_email_hash', $emailHash);
                });
            });
        }

        $payment = $query->findOrFail($id);

        if (!$payment->responsible_perfil_id && $payment->contratos->isNotEmpty()) {
            $firstContract = $payment->contratos->first();
            if ($firstContract->is_addendum && $firstContract->original_contract_id) {
                $originalContract = \App\Models\Contrato::find($firstContract->original_contract_id);
                if ($originalContract && $originalContract->pagamento_id) {
                    $originalPayment = \App\Models\Payment::with(['responsible', 'artist'])->find($originalContract->pagamento_id);
                    if ($originalPayment) {
                        $payment->setRelation('responsible', $originalPayment->responsible);
                        $payment->setRelation('artist', $originalPayment->artist);
                    }
                }
            }
        }

        $tracks = $payment->licensedTracks->unique('id');
        $allContracts = $payment->contratos;

        $userAllContracts = \App\Models\Contrato::where('pagamento_id', $payment->id)
            ->orWhere(function($q) use ($payment) {
                $q->where('is_addendum', true)
                  ->whereIn('original_contract_id', function($sub) use ($payment) {
                      $sub->select('id')->from('contratos')->where('pagamento_id', $payment->id);
                  });
            })
            ->with(['payment'])
            ->get();

        $musicas = $tracks->map(function ($music) use ($payment, $allContracts, $userAllContracts) {
        $composers = $music->composersPivot;
        
        if ($composers->isEmpty()) {
            // Fallback legado
            $composerIds = is_array($music->partners) ? $music->partners : [$music->uploaded_by];
            $composers = \App\Models\User::whereIn('id', $composerIds)->get();
        }

        $publisherContractService = app(\App\Services\PublisherContractService::class);
        $composers = $composers->map(function ($composer) use ($music, $payment, $allContracts, $userAllContracts, $publisherContractService) {
            if (!$composer) return null;

            $contrato = $userAllContracts->first(function($c) use ($music, $composer, $payment) {
                $meta = $c->dados_adicionais;
                return ($c->pagamento_id == $payment->id) &&
                       (isset($meta['music_id']) && $meta['music_id'] == $music->id) &&
                       (isset($meta['composer_id']) && $meta['composer_id'] == $composer->id);
            });

            $meta = $contrato?->dados_adicionais ?? [];
            $isPendingEditora = !empty($meta['is_pending_editora_contract']);
            $editoraName = $meta['editora_name'] ?? null;
            $editoraMessage = $meta['editora_message'] ?? null;
            $usedEditoraContract = !empty($meta['used_editora_contract']);

            // Detecção completa de Editora para o contrato original
            if (!$usedEditoraContract) {
                if ($contrato && !empty($contrato->cedente_cpf) && strlen(preg_replace('/[^0-9]/', '', $contrato->cedente_cpf)) === 14) {
                    $usedEditoraContract = true;
                } else {
                    $editoraStatus = $publisherContractService->checkComposerTrackPublisher($music->id, $composer->id);
                    if ($editoraStatus['is_managed']) {
                        $editoraName = $editoraStatus['editora_name'] ?? $editoraName;
                        if (!$contrato || $contrato->arquivo === 'pendente.pdf') {
                            if (!$editoraStatus['has_ready_contract']) {
                                $isPendingEditora = true;
                                $editoraMessage = $editoraStatus['editora_message'];
                            }
                        } else {
                            $usedEditoraContract = true;
                        }
                    }
                }
            }

            return [
                'id'                          => $composer->id,
                'name'                        => $composer->name,
                'artistic_name'               => $composer->nome_artistico ?: $composer->name,
                'photo_url'                   => $composer->photo_url,
                'is_profile_complete'         => $composer->todos_dados_completos,
                'is_authorized'               => $composer->is_authorized,
                'percentage'                  => $composer->pivot->share ?? '0.00',
                'contract_id'                 => ($contrato && $contrato->arquivo !== 'pendente.pdf') ? $contrato->id : null,
                'contract_file'               => $contrato?->arquivo,
                'contract_status'             => ($contrato && $contrato->arquivo !== 'pendente.pdf') ? 'Gerado' : 'Pendente',
                'was_notified'                => ($contrato && $contrato->arquivo === 'pendente.pdf'),
                'is_pending_editora_contract' => $isPendingEditora,
                'editora_name'                => $editoraName,
                'editora_message'             => $editoraMessage,
                'used_editora_contract'       => $usedEditoraContract,
                'is_editora'                  => ($usedEditoraContract || $isPendingEditora),
            ];
        })->filter()->values();

            // Fetch original contracts for this specific licensing payment AND this specific track
            $musicOriginalContracts = $userAllContracts->filter(function($c) use ($payment, $music) {
                $meta = $c->dados_adicionais;
                return $c->pagamento_id == $payment->id && !$c->is_addendum && (isset($meta['music_id']) && $meta['music_id'] == $music->id);
            })->pluck('id');
            
            // Fetch addendums that have original_contract_id IN ($musicOriginalContracts)
            $rawAditivos = $userAllContracts->filter(function($c) use ($musicOriginalContracts) {
                return $c->is_addendum && $musicOriginalContracts->contains($c->original_contract_id);
            })->values();
                
            $groupedAditivos = $rawAditivos->sortBy('created_at')->groupBy('pagamento_id')->values()->map(function ($group, $index) use ($payment, $music, $publisherContractService) {
                $first = $group->first();
                
                $aditivoPayment = $first->payment;
                if ($aditivoPayment) {
                    $aditivoPayment->append('finance_details');
                }

                $composersData = $group->map(function ($c) use ($music, $publisherContractService) {
                    // Try to get composer photo from dados_adicionais
                    $meta = $c->dados_adicionais ?? [];
                    $composerUserId = $meta['composer_id'] ?? null;
                    $composerUser = $composerUserId ? \App\Models\User::find($composerUserId) : null;
                    $photoUrl = $composerUser && $composerUser->profile_photo && \Storage::disk('public')->exists($composerUser->profile_photo)
                        ? asset('storage/' . $composerUser->profile_photo)
                        : null;

                    // arquivo path: aditivos have the full filename directly (not nested in /contratos/)
                    $rawArquivo = $c->arquivo;
                    $arquivoUrl = null;
                    if ($rawArquivo && $rawArquivo !== 'pendente.pdf' && $rawArquivo !== 'gerando.pdf') {
                        $arquivoUrl = route('contrato.view', ['filename' => $rawArquivo]);
                    }

                    // DETECÇÃO ROBUSTA DE EDITORA (TODOS OS CENÁRIOS POSSÍVEIS)
                    $isEditora = !empty($meta['used_editora_contract'])
                        || !empty($meta['is_pending_editora_contract'])
                        || !empty($meta['editora_id']);
                    $editoraName = $meta['editora_name'] ?? null;

                    // Cenário 1: Verificar contrato original vinculado
                    if (!$isEditora && $c->original_contract_id) {
                        $origContract = \App\Models\Contrato::find($c->original_contract_id);
                        if ($origContract) {
                            $origMeta = $origContract->dados_adicionais ?? [];
                            if (!empty($origMeta['used_editora_contract']) || !empty($origMeta['is_pending_editora_contract']) || !empty($origMeta['editora_id'])) {
                                $isEditora = true;
                                $editoraName = $editoraName ?: ($origMeta['editora_name'] ?? null);
                            }
                            if (!$isEditora && !empty($origContract->cedente_cpf) && strlen(preg_replace('/[^0-9]/', '', $origContract->cedente_cpf)) === 14) {
                                $isEditora = true;
                            }
                            if (!$composerUserId && !empty($origMeta['composer_id'])) {
                                $composerUserId = $origMeta['composer_id'];
                            }
                        }
                    }

                    // Cenário 2: Verificar se o aditivo foi emitido com CNPJ no cedente_cpf (14 dígitos)
                    if (!$isEditora && !empty($c->cedente_cpf) && strlen(preg_replace('/[^0-9]/', '', $c->cedente_cpf)) === 14) {
                        $isEditora = true;
                    }

                    // Cenário 3: Verificar vínculo na tabela de editoras (publisher_music_tracks ou full catalog)
                    if (!$isEditora && $composerUserId) {
                        $editoraStatus = $publisherContractService->checkComposerTrackPublisher($music->id, $composerUserId);
                        if (!empty($editoraStatus['is_managed'])) {
                            $isEditora = true;
                            $editoraName = $editoraName ?: ($editoraStatus['editora_name'] ?? null);
                        }
                    }

                    return [
                        'id'                    => $c->id,
                        'artista_nome'          => $composerUser ? ($composerUser->nome_artistico ?: $composerUser->name) : ($c->cedente_nome ?? $c->artista_nome),
                        'foto_url'              => $photoUrl,
                        'arquivo'               => $arquivoUrl,
                        'raw_arquivo'           => $rawArquivo,
                        'used_editora_contract' => $isEditora,
                        'is_editora'            => $isEditora,
                        'editora_name'          => $editoraName,
                    ];
                });

                $hasEditora = $composersData->contains(fn($cd) => !empty($cd['used_editora_contract']) || !empty($cd['is_editora']));

                return [
                    'id'                   => $first->id,
                    'pagamento_id'         => $first->pagamento_id,   // ID do pagamento do aditivo
                    'document_id'          => $aditivoPayment ? $aditivoPayment->document_id : null,
                    'parent_pagamento_id'  => $payment->id,    // ID do pagamento original (licenciamento pai)
                    'type'                 => $first->addendum_type, // 'extensao' or 'exclusividade'
                    'validity_period'      => $first->addendum_validity_period,
                    'created_at'           => $first->created_at->format('d/m/Y'),
                    'order_id'             => $first->order_id,
                    'index'                => $index + 1,
                    'finance_details'      => $aditivoPayment ? $aditivoPayment->finance_details : null,
                    'composers'            => $composersData,
                    'has_editora_contract' => $hasEditora,
                    'is_editora'           => $hasEditora,
                ];
            });

            // Calculate nova_vigencia date cumulatively
            $originalContractForMusic = $userAllContracts->whereIn('id', $musicOriginalContracts)->first();
            if ($originalContractForMusic) {
                $currentVigencia = (int) $originalContractForMusic->vigencia;
                $sumAllAditivos = $groupedAditivos->sum('validity_period');
                $originalVigencia = $currentVigencia - $sumAllAditivos;
                if ($originalVigencia <= 0) {
                    $originalVigencia = (int) ($payment->duration ?? 12);
                }
            } else {
                $originalVigencia = (int) ($payment->duration ?? 12);
            }
            
            $runningMonths = $originalVigencia;
            $activationDate = $payment->paid_at ? \Carbon\Carbon::parse($payment->paid_at) : \Carbon\Carbon::parse($payment->created_at);

            $hasExclusivity = $userAllContracts->whereIn('id', $musicOriginalContracts)
                                               ->contains(function($c) {
                                                   $meta = $c->dados_adicionais ?? [];
                                                   $tipo = strtolower($meta['liberacao']['tipo'] ?? $meta['obra']['tipoLiberacao'] ?? '');
                                                   return str_contains($tipo, 'exclusiv');
                                               });

            $groupedAditivos = $groupedAditivos->map(function($aditivo) use (&$runningMonths, $activationDate, $originalVigencia, &$hasExclusivity) {
                if ($aditivo['type'] === 'exclusividade') {
                    if ($hasExclusivity) {
                        $aditivo['is_exclusivity_extension'] = true;
                    } else {
                        $aditivo['is_exclusivity_extension'] = false;
                        $hasExclusivity = true;
                    }
                } else {
                    $aditivo['is_exclusivity_extension'] = false;
                }
                // Calculate state before this aditivo
                $previousMonths = $runningMonths;
                $previousEndDate = $activationDate->copy()->addMonths($previousMonths)->format('d/m/Y');
                
                // Add current aditivo
                $runningMonths += (int)$aditivo['validity_period'];
                $newEndDate = $activationDate->copy()->addMonths($runningMonths)->format('d/m/Y');
                
                $aditivo['nova_vigencia_date'] = $newEndDate;
                
                $aditivo['timeline_data'] = [
                    'original_start_date' => $activationDate->format('d/m/Y'),
                    'original_vigencia_months' => $originalVigencia,
                    'previous_end_date' => $previousEndDate,
                    'aditivo_months' => $aditivo['validity_period'],
                    'new_end_date' => $newEndDate,
                ];
                
                return $aditivo;
            });

            $isrc = null;
            if ($musicOriginalContracts->isNotEmpty()) {
                $firstOrigId = $musicOriginalContracts->first();
                $firstOrig = $userAllContracts->firstWhere('id', $firstOrigId);
                if ($firstOrig && isset($firstOrig->dados_adicionais['isrc'])) {
                    $isrc = $firstOrig->dados_adicionais['isrc'];
                }
            }

            $isExclusive = $userAllContracts->filter(function($c) use ($music) {
                $meta = $c->dados_adicionais;
                return isset($meta['music_id']) && $meta['music_id'] == $music->id && $c->tipo_liberacao === 'exclusiva';
            })->isNotEmpty();

            return [
                'id'               => $music->id,
                'isrc'             => $isrc,
                'title'            => $music->title,
                'cover'            => $music->cover_image_url,
                'lyrics'           => $music->lyrics,
                'composers'        => $composers,
                'pre_guia_url'     => $music->pre_guia_file     ? \Storage::disk('public')->url($music->pre_guia_file)     : null,
                'playback_url'     => $music->playback_file     ? \Storage::disk('public')->url($music->playback_file)     : null,
                'guia_url'         => $music->audio_file        ? \Storage::disk('public')->url($music->audio_file)        : null,
                'pre_guia_size'    => $music->pre_guia_file     ? \Storage::disk('public')->size($music->pre_guia_file)    : null,
                'playback_size'    => $music->playback_file     ? \Storage::disk('public')->size($music->playback_file)    : null,
                'guia_size'        => $music->audio_file        ? \Storage::disk('public')->size($music->audio_file)       : null,
                'pre_guia_ext'     => $music->pre_guia_file     ? strtoupper(pathinfo($music->pre_guia_file, PATHINFO_EXTENSION)) : null,
                'playback_ext'     => $music->playback_file     ? strtoupper(pathinfo($music->playback_file, PATHINFO_EXTENSION)) : null,
                'guia_ext'         => $music->audio_file        ? strtoupper(pathinfo($music->audio_file, PATHINFO_EXTENSION))    : null,
                'aditivos'         => $groupedAditivos,
                'is_exclusive'     => $isExclusive,
            ];
        });

        // Adiciona detalhes financeiros
        $payment->append('finance_details');

        $isPurchaser = ($payment->user_id === $user->id) || ($emailHash && $payment->customer_email_hash === $emailHash);
        $canManageLicensing = $isPurchaser || $isAdmin;

        if (!$payment->user_id && $isPurchaser) {
            $payment->user_id = $user->id;
            $payment->save();
        }

        $payment->setAttribute('is_purchaser', $isPurchaser);
        $payment->setAttribute('can_manage_licensing', $canManageLicensing);

        // Cálculo de progresso baseado em MÚSICAS (conforme solicitado pelo usuário)
        $totalTracks = $musicas->count();
        $tracksWithContracts = $musicas->filter(function($m) {
            // Uma música está "pronta" se todos os seus compositores têm contrato_id
            return collect($m['composers'])->every(fn($c) => !empty($c['contract_id']));
        })->count();

        return Inertia::render('DashboardV2/Liberacoes/Show', [
            'user'      => $user,
            'pagamento' => $payment,
            'musicas'   => $musicas,
            'viewMode'  => 'liberacoes',
            'stats'     => [
                'total_tracks' => $totalTracks,
                'tracks_ready' => $tracksWithContracts,
                'is_purchaser' => $isPurchaser,
                'can_manage_licensing' => $canManageLicensing,
                'extension_prices' => json_decode(\App\Models\Setting::getValue('licensing_extension_prices', '{"3":50000,"6":70000,"9":90000,"12":100000}', 'licensing'), true),
                'exclusivity_prices' => json_decode(\App\Models\Setting::getValue('licensing_exclusivity_prices', '{"12":1000000,"24":1800000,"36":2400000}', 'licensing'), true),
                'exclusivity_price' => (int) \App\Models\Setting::getValue('licensing_exclusivity_price', 1000000, 'licensing'),
                'is_cancellation_allowed' => $canManageLicensing && (($payment->paid_at ?? $payment->created_at) ? \Carbon\Carbon::parse($payment->paid_at ?? $payment->created_at)->addDays(7)->endOfDay()->isFuture() : false),
                'cancellation_deadline' => ($payment->paid_at ?? $payment->created_at) ? \Carbon\Carbon::parse($payment->paid_at ?? $payment->created_at)->addDays(7)->endOfDay()->format('d/m/Y') : null,
                'is_cancelled' => in_array(strtoupper($payment->status), ['REFUNDED', 'REEMBOLSADO', 'ESTORNADO', 'CANCELADO', 'CANCELLED']),
            ]
        ]);
    }

    /**
     * Cancelar licenciamento com base no direito de arrependimento (7 dias)
     */
    public function cancelarLicenciamento(Request $request, $id)
    {
        $user = Auth::user();
        $payment = \App\Models\Payment::forUser($user)
            ->licenseReleases()
            ->findOrFail($id);

        $baseDate = $payment->paid_at ?? $payment->created_at;
        $deadline = $baseDate ? \Carbon\Carbon::parse($baseDate)->addDays(7)->endOfDay() : null;

        if (!$deadline || now()->gt($deadline)) {
            return response()->json([
                'success' => false,
                'message' => 'O prazo legal de 7 dias para cancelamento deste licenciamento expirou.'
            ], 422);
        }

        if (in_array(strtoupper($payment->status), ['REFUNDED', 'REEMBOLSADO', 'ESTORNADO', 'CANCELADO', 'CANCELLED'])) {
            return response()->json([
                'success' => false,
                'message' => 'Este licenciamento já se encontra cancelado ou estornado.'
            ], 422);
        }

        try {
            DB::beginTransaction();

            // 1. Atualizar status do pagamento
            $payment->update([
                'status' => 'CANCELLED',
                'cancellation_reason' => $request->input('reason', 'Solicitação de cancelamento pelo comprador (Regra dos 7 dias).'),
                'cancelled_at' => now(),
            ]);

            // 2. Cancelar contratos associados
            \App\Models\Contrato::where('pagamento_id', $payment->id)
                ->orWhere('order_id', $payment->order_id)
                ->update([
                    'status' => 'CANCELADO',
                    'updated_at' => now(),
                ]);

            // 3. Registrar no Ledger / Refund se houver transação financeira
            $finTx = \App\Models\Financial\FinancialTransaction::where('payment_id', $payment->id)
                ->orWhere('order_id', $payment->order_id)
                ->first();

            if ($finTx) {
                $finTx->update([
                    'status' => 'CANCELLED',
                    'cancellation_status' => 'CANCELLED',
                    'cancellation_requested_at' => now(),
                ]);
            }

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Licenciamento cancelado com sucesso. Todos os contratos associados foram desativados.'
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            \Illuminate\Support\Facades\Log::error('Erro ao cancelar licenciamento: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => 'Ocorreu um erro ao processar o cancelamento: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Exibe a listagem de vídeos gerados (Meus Vídeos)
     */
    public function videos(Request $request)
    {
        $user = Auth::user();
        $activeRole = session('active_role') 
            ?? $request->cookie('active_role') 
            ?? ($user->activeRoles()->count() === 1 ? $user->activeRoles()->first()?->slug : null);
        
        // Datas padrão: Últimos 90 dias até hoje
        $defaultStart = now()->subDays(90)->format('Y-m-d');
        $defaultEnd = now()->format('Y-m-d');
        
        $startDate = $request->query('start_date', $defaultStart);
        $endDate = $request->query('end_date', $defaultEnd);
        // Buscar resoluções disponíveis para o filtro
        $availableResolutions = VideoGeneration::where('user_id', $user->id)
            ->where('role_slug', $activeRole)
            ->whereNotNull('resolution')
            ->distinct()
            ->pluck('resolution');

        $resolution = $request->query('resolution');

        // Se não houver resolução selecionada, tenta pegar a primeira disponível para evitar o "Todas"
        if (!$resolution && $availableResolutions->isNotEmpty()) {
            $resolution = $availableResolutions->first();
        }

        $query = VideoGeneration::where('user_id', $user->id)
            ->where('role_slug', $activeRole)
            ->whereNotNull('video_id');

        // Filtro de Resolução
        if ($resolution) {
            $query->where('resolution', $resolution);
        }

        // Filtro de Busca (Nome da música ou Prompt)
        if ($request->filled('search')) {
            $q = $request->query('search');
            $query->where(function($query) use ($q) {
                $query->where('music_name', 'like', "%{$q}%")
                      ->orWhere('prompt', 'like', "%{$q}%");
            });
        }

        // Filtro de Data
        if ($startDate && $endDate) {
            $query->whereBetween('created_at', [
                $startDate . ' 00:00:00',
                $endDate . ' 23:59:59'
            ]);
        }

        $videos = $query->orderBy('created_at', 'desc')
            ->paginate(12)
            ->withQueryString();

        // Adicionar URLs absolutas para evitar erros de domínio no frotend (Inertia)
        $videos->getCollection()->transform(function ($v) {
            $v->download_url = route('hitmaker.api.video.download', $v->video_id);
            return $v;
        });

        // ─── DASHBOARD V2 RENDERING (Videos) ───
        $stats = [
            'saldoCreditos' => $user->credits ?? 0,
            'obras_registradas' => \App\Models\MusicTrack::where(function($query) use ($user) {
                $query->where('uploaded_by', $user->id)
                      ->orWhereHas('composersPivot', function($q) use ($user) {
                          $q->where('users.id', $user->id);
                      });
            })->count(),
            'total_videos' => VideoGeneration::where('user_id', $user->id)->count(),
            'total_contratos' => $user->contracts_count,
        ];
        $hitmaker_url = route('hitmaker.pro-engine');
        return Inertia::render('DashboardV2/Videos/Index', compact(
            'videos', 'startDate', 'endDate', 'resolution', 'availableResolutions', 'stats', 'hitmaker_url'
        ));
    }

    /**
     * Remove um vídeo do histórico (soft delete).
     */
    public function destroyVideo($id)
    {
        $user = \Auth::user();
        $video = \App\Models\VideoGeneration::where('user_id', $user->id)->findOrFail($id);
        
        $video->delete();

        return redirect()->back()->with('success', 'Vídeo removido com sucesso.');
    }

    /**
     * Marca o onboarding do compositor como visto.
     */
    public function markOnboardingSeen(Request $request)
    {
        $user = Auth::user();
        
        \Log::info('Onboarding Seen Request', [
            'user_id' => $user?->id,
            'email' => $user?->email,
            'method' => $request->method(),
            'url' => $request->fullUrl()
        ]);

        if ($user) {
            // Tenta atualizar de forma direta e bruta
            $updated = DB::table('users')
                ->where('id', $user->id)
                ->update(['onboarding_compositor_seen' => 1]);
            
            \Log::info('Onboarding DB Update Status', ['success' => $updated, 'user_id' => $user->id]);
            
            // Também tenta via Eloquent para manter consistência em memória
            $user->onboarding_compositor_seen = true;
            $user->save();
        }

        if ($request->header('X-Inertia')) {
            return redirect()->route('escritorio-virtual');
        }

        return response()->json(['success' => true]);
    }

    public function saveIsrc(Request $request, $id, $musicId)
    {
        $request->validate([
            'isrc' => ['required', 'string', 'regex:/^[A-Z]{2}-?[A-Z0-9]{3}-?[0-9]{2}-?[0-9]{5}$/']
        ]);

        $user = Auth::user();
        
        $userAllContracts = \App\Models\Contrato::whereHas('payment', function($q) use ($user) {
            $q->where('user_id', $user->id);
        })->where('is_addendum', false)->get();

        $updated = false;
        foreach ($userAllContracts as $contrato) {
            $meta = $contrato->dados_adicionais;
            if (isset($meta['music_id']) && $meta['music_id'] == $musicId) {
                $meta['isrc'] = $request->isrc;
                $contrato->dados_adicionais = $meta;
                $contrato->save();
                $updated = true;
            }
        }

        if ($updated) {
            return response()->json(['success' => true, 'message' => 'ISRC salvo com sucesso.']);
        }

        return response()->json(['success' => false, 'message' => 'Contrato originário não encontrado.'], 404);
    }
    public function exclusivityCredit(Request $request, $musicId)
    {
        $userId = Auth::id();
        $creditData = \App\Services\ExclusivityCalculator::calculateCredit($musicId, $userId);

        if ($creditData) {
            return response()->json([
                'success' => true,
                'data' => $creditData
            ]);
        }

        return response()->json([
            'success' => false,
            'message' => 'Nenhum crédito de migração aplicável.'
        ]);
    }
}
