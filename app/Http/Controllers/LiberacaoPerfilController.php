<?php

namespace App\Http\Controllers;

use App\Models\Contrato;
use App\Models\LiberacaoPerfil;
use App\Models\Payment;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class LiberacaoPerfilController extends Controller
{
    /**
     * Salva um novo perfil de liberação (artista ou responsável)
     */
    public function salvar(Request $request)
    {
        $rules = [
            'tipo' => 'required|in:artista,responsavel,cedente,liberacao',
            'nome' => 'required|string|max:255',
            'payload' => 'required|array',
        ];

        if ($request->tipo !== 'liberacao') {
            $rules = array_merge($rules, [
                'payload.cpf' => 'required_if:payload.tipo_pessoa,PF',
                'payload.cnpj' => 'required_if:payload.tipo_pessoa,PJ',
                'payload.razao_social' => 'required_if:payload.tipo_pessoa,PJ',
                'payload.nome' => 'required_if:payload.tipo_pessoa,PF',
                'payload.email' => 'nullable|email',
                'payload.phone' => ['nullable', 'string', 'max:25', new \App\Rules\CellPhoneValidation()],
                'payload.cep' => 'nullable',
                'payload.logradouro' => 'nullable',
                'payload.numero' => 'nullable',
                'payload.bairro' => 'nullable',
                'payload.cidade' => 'nullable',
                'payload.estado' => 'nullable|size:2',
            ]);
        }

        $request->validate($rules, [
            'payload.cpf.required_if' => 'Campo obrigatório.',
            'payload.cnpj.required_if' => 'Campo obrigatório.',
            'payload.razao_social.required_if' => 'Campo obrigatório.',
            'payload.nome.required_if' => 'Campo obrigatório.',
            'required' => 'Campo obrigatório.',
            'email' => 'E-mail inválido.',
            'size' => 'Tamanho inválido.',
        ], [
            'payload.nome' => 'Nome Completo',
            'payload.cpf' => 'CPF',
            'payload.cnpj' => 'CNPJ',
            'payload.razao_social' => 'Razão Social',
            'payload.email' => 'E-mail',
            'payload.phone' => 'Telefone',
            'payload.cep' => 'CEP',
            'payload.logradouro' => 'Logradouro',
            'payload.numero' => 'Número',
            'payload.bairro' => 'Bairro',
            'payload.cidade' => 'Cidade',
            'payload.estado' => 'UF',
        ]);

        $user = Auth::user();
        $data = $request->payload;
        $perfilId = $request->perfil_id ?? $request->id;

        $perfilData = [
            'user_id' => $user->id,
            'tipo' => $request->tipo,
            'nome' => $request->nome,
            'tipo_pessoa' => $data['tipo_pessoa'] ?? 'PF',
            'nome_artistico' => $data['nome_artistico'] ?? null,
            'razao_social' => $data['razao_social'] ?? null,
            'nome_fantasia' => $data['nome_fantasia'] ?? null,
            'cpf' => $data['cpf'] ?? null,
            'cnpj' => $data['cnpj'] ?? null,
            'rg' => $data['rg'] ?? null,
            'org_expeditor' => $data['org_expeditor'] ?? null,
            'data_nascimento' => $data['data_nascimento'] ?? null,
            'email' => $data['email'] ?? null,
            'phone' => $data['phone'] ?? null,
            'cep' => $data['cep'] ?? null,
            'logradouro' => $data['logradouro'] ?? null,
            'numero' => $data['numero'] ?? null,
            'complemento' => $data['complemento'] ?? null,
            'bairro' => $data['bairro'] ?? null,
            'cidade' => $data['cidade'] ?? null,
            'estado' => $data['estado'] ?? null,
        ];
        
        $perfilData['payload'] = json_encode($perfilData);

        if ($perfilId && is_numeric($perfilId)) {
            $perfil = LiberacaoPerfil::where('user_id', $user->id)->findOrFail($perfilId);
            $perfil->update($perfilData);
        } else {
            $perfil = LiberacaoPerfil::create($perfilData);
        }

        return response()->json([
            'success' => true,
            'perfil' => $this->formatPerfil($perfil)
        ]);
    }

    /**
     * Busca perfis existentes do usuário
     */
    public function buscar(Request $request)
    {
        $search = $request->query('q');
        $tipo = strtolower(trim((string) $request->query('tipo', '')));
        $user = Auth::user();

        if ($tipo === 'artista') {
            return response()->json([
                'results' => $this->buscarArtistasDeContratosDoUsuario($user, $search),
            ]);
        }

        // Busca todos os perfis do usuário (necessário pois CPF/CNPJ são criptografados no banco)
        $perfis = LiberacaoPerfil::where('user_id', $user->id)
            ->orderBy('nome', 'asc')
            ->get();

        $results = $perfis->map(function ($perfil) {
            return $this->formatPerfil($perfil);
        });

        $results = $this->filterSearchResults($results, $search);

        // Limita os resultados e garante unicidade (agrupa por nome e documento real)
        $results = $results->groupBy(function ($item) {
            $nomeExibicao = mb_strtolower($item['nome'] ?? '');
            $rawDoc = !empty($item['payload']['cnpj'])
                ? $item['payload']['cnpj']
                : ($item['payload']['cpf'] ?? '');
            $docClean = preg_replace('/[^0-9]/', '', $rawDoc);
            $emailClean = mb_strtolower($item['email'] ?? ($item['payload']['email'] ?? ''));
            return $nomeExibicao . '_' . ($docClean ?: $emailClean);
        })->map(function ($group) {
            // Ordenar por quantidade de campos preenchidos no payload para pegar o mais completo
            return $group->sortByDesc(function ($item) {
                return $this->countMeaningfulPayloadFields($item['payload'] ?? []);
            })->first();
        })->values()->take(20);

        return response()->json(['results' => $results]);
    }

    /**
     * Retorna apenas artistas presentes em contratos já criados pelo usuário autenticado.
     */
    private function buscarArtistasDeContratosDoUsuario(User $user, ?string $search): Collection
    {
        $emailHash = !empty($user->email)
            ? hash('sha256', strtolower(trim($user->email)))
            : null;

        $contratos = Contrato::query()
            ->join('payments', function ($join) {
                $join->on('contratos.pagamento_id', '=', 'payments.id')
                    ->orOn(function ($q) {
                        $q->on('contratos.order_id', '=', 'payments.order_id')
                            ->whereNotNull('contratos.order_id')
                            ->where('contratos.order_id', '!=', '');
                    });
            })
            ->where(function ($q) use ($user, $emailHash) {
                $q->where('payments.user_id', $user->id);
                if ($emailHash) {
                    $q->orWhere('payments.customer_email_hash', $emailHash);
                }
            })
            ->where(function ($q) {
                $q->where('contratos.is_demo', false)
                    ->orWhereNull('contratos.is_demo');
            })
            ->select('contratos.*', 'payments.artist_perfil_id as payment_artist_perfil_id')
            ->orderByDesc('contratos.created_at')
            ->orderByDesc('contratos.id')
            ->get();

        if ($contratos->isEmpty()) {
            return collect();
        }

        // Carrega os perfis salvos do usuário uma única vez para enriquecer os dados e manter o perfil_id
        $userPerfis = LiberacaoPerfil::where('user_id', $user->id)->get();
        $perfisById = $userPerfis->keyBy('id');

        $rankPerfil = function (LiberacaoPerfil $perfil): int {
            $score = $this->countMeaningfulPayloadFields($perfil->payload ?? []);
            if ($this->isMeaningfulProfileValue($perfil->nome_artistico)) {
                $score += 5;
            }
            return $score;
        };

        $perfisByCpf = [];
        $perfisByNomeEmail = [];

        foreach ($userPerfis as $perfil) {
            $cpfClean = preg_replace('/[^0-9]/', '', (string) ($perfil->cpf ?? ''));
            if ($cpfClean !== '') {
                if (
                    !isset($perfisByCpf[$cpfClean])
                    || $rankPerfil($perfil) > $rankPerfil($perfisByCpf[$cpfClean])
                    || ($rankPerfil($perfil) === $rankPerfil($perfisByCpf[$cpfClean]) && $perfil->id > $perfisByCpf[$cpfClean]->id)
                ) {
                    $perfisByCpf[$cpfClean] = $perfil;
                }
            }

            $nomeKey = mb_strtolower(trim((string) ($perfil->nome ?? '')));
            $emailKey = mb_strtolower(trim((string) ($perfil->email ?? '')));
            if ($nomeKey !== '' && $emailKey !== '') {
                $compositeKey = $nomeKey . '|' . $emailKey;
                if (
                    !isset($perfisByNomeEmail[$compositeKey])
                    || $rankPerfil($perfil) > $rankPerfil($perfisByNomeEmail[$compositeKey])
                ) {
                    $perfisByNomeEmail[$compositeKey] = $perfil;
                }
            }
        }

        $items = collect();

        foreach ($contratos as $contrato) {
            $item = $this->buildArtistaResultFromContrato($contrato, $perfisById, $perfisByCpf, $perfisByNomeEmail);
            if ($item !== null) {
                $items->push($item);
            }
        }

        // Deduplica por documento real (CPF/CNPJ) ou por nome + e-mail quando sem documento
        $deduplicated = $items->groupBy(function ($item) {
            $rawDoc = !empty($item['payload']['cnpj'])
                ? $item['payload']['cnpj']
                : ($item['payload']['cpf'] ?? '');
            $docClean = preg_replace('/[^0-9]/', '', (string) $rawDoc);
            if ($docClean !== '') {
                return 'doc_' . $docClean;
            }

            $nomeExibicao = mb_strtolower(trim($item['nome'] ?? ''));
            $emailClean = mb_strtolower(trim($item['email'] ?? ($item['payload']['email'] ?? '')));
            return 'name_' . $nomeExibicao . '_' . $emailClean;
        })->map(function (Collection $group) {
            $primary = $group->first();

            foreach ($group->slice(1) as $fallback) {
                if (empty($primary['perfil_id']) && !empty($fallback['perfil_id'])) {
                    $primary['id'] = $fallback['id'];
                    $primary['perfil_id'] = $fallback['perfil_id'];
                }

                $primary['payload'] = $this->mergePayloadFields(
                    $primary['payload'] ?? [],
                    $fallback['payload'] ?? []
                );

                if (empty($primary['email']) && !empty($primary['payload']['email'])) {
                    $primary['email'] = $primary['payload']['email'];
                }

                if (($primary['identificacao'] ?? '') === 'Sem documento') {
                    $ident = $this->formatIdentificacao(
                        $primary['payload']['cnpj'] ?? null,
                        $primary['payload']['cpf'] ?? null
                    );
                    $primary['identificacao'] = $ident;
                    $primary['text'] = "{$primary['nome']} - {$ident}";
                    $primary['display_text'] = "{$primary['nome']} - {$ident}";
                }
            }

            return $primary;
        })->values();

        return $this->filterSearchResults($deduplicated, $search)
            ->sortBy(fn ($item) => mb_strtolower($item['nome'] ?? ''))
            ->values()
            ->take(20);
    }

    /**
     * Monta o item de artista no formato esperado pelo Select2 a partir de um contrato criado pelo usuário.
     */
    private function buildArtistaResultFromContrato(
        Contrato $contrato,
        Collection $perfisById,
        array $perfisByCpf,
        array $perfisByNomeEmail
    ): ?array {
        $dados = [];
        try {
            $rawDados = $contrato->dados_adicionais;
            if (is_array($rawDados)) {
                $dados = $rawDados;
            } elseif (is_string($rawDados) && $rawDados !== '') {
                $decoded = json_decode($rawDados, true);
                if (is_array($decoded)) {
                    $dados = $decoded;
                }
            }
        } catch (\Throwable $e) {
            $dados = [];
        }

        $artistaData = is_array($dados['artista'] ?? null) ? $dados['artista'] : [];

        $nome = trim((string) ($artistaData['nome'] ?? $contrato->artista_nome ?? ''));
        $nomeArtistico = trim((string) ($artistaData['artistico'] ?? $artistaData['nome_artistico'] ?? ''));
        $cpf = trim((string) ($artistaData['cpf'] ?? $contrato->getArtistaCpfDecriptado() ?? ''));
        $cpfClean = preg_replace('/[^0-9]/', '', $cpf);
        $email = trim((string) ($artistaData['email'] ?? ''));
        $emailLower = mb_strtolower($email);
        $phone = trim((string) ($artistaData['telefone'] ?? $artistaData['phone'] ?? ''));
        $dataNascimento = $this->normalizeDateToIso($artistaData['data_nascimento'] ?? $artistaData['nascimento'] ?? null);
        $estado = strtoupper(trim((string) ($artistaData['estado'] ?? ($artistaData['uf'] ?? ''))));

        $contractPayload = [
            'tipo_pessoa' => 'PF',
            'nome' => $nome !== '' ? $nome : null,
            'nome_artistico' => $nomeArtistico !== '' ? $nomeArtistico : null,
            'razao_social' => null,
            'nome_fantasia' => null,
            'cpf' => $cpf !== '' ? $cpf : null,
            'cnpj' => null,
            'rg' => !empty($artistaData['rg']) ? trim((string) $artistaData['rg']) : null,
            'org_expeditor' => !empty($artistaData['org_expeditor']) ? trim((string) $artistaData['org_expeditor']) : null,
            'data_nascimento' => $dataNascimento,
            'email' => $email !== '' ? $email : null,
            'phone' => $phone !== '' ? $phone : null,
            'cep' => !empty($artistaData['cep']) ? trim((string) $artistaData['cep']) : null,
            'logradouro' => !empty($artistaData['logradouro'])
                ? trim((string) $artistaData['logradouro'])
                : (!empty($artistaData['endereco']) ? trim((string) $artistaData['endereco']) : null),
            'numero' => !empty($artistaData['numero']) ? trim((string) $artistaData['numero']) : null,
            'complemento' => !empty($artistaData['complemento']) ? trim((string) $artistaData['complemento']) : null,
            'bairro' => !empty($artistaData['bairro']) ? trim((string) $artistaData['bairro']) : null,
            'cidade' => !empty($artistaData['cidade']) ? trim((string) $artistaData['cidade']) : null,
            'estado' => $estado !== '' ? $estado : null,
        ];

        $matchedPerfil = null;
        $paymentArtistPerfilId = $contrato->payment_artist_perfil_id ?? null;
        if (!empty($paymentArtistPerfilId) && $perfisById->has((int) $paymentArtistPerfilId)) {
            $candidate = $perfisById->get((int) $paymentArtistPerfilId);
            $candidateCpfClean = preg_replace('/[^0-9]/', '', (string) ($candidate->cpf ?? ''));
            if ($cpfClean === '' || $candidateCpfClean === '' || $candidateCpfClean === $cpfClean) {
                $matchedPerfil = $candidate;
            }
        }

        if (!$matchedPerfil && $cpfClean !== '' && isset($perfisByCpf[$cpfClean])) {
            $matchedPerfil = $perfisByCpf[$cpfClean];
        }

        if (!$matchedPerfil && $nome !== '' && $emailLower !== '') {
            $compositeKey = mb_strtolower($nome) . '|' . $emailLower;
            if (isset($perfisByNomeEmail[$compositeKey])) {
                $matchedPerfil = $perfisByNomeEmail[$compositeKey];
            }
        }

        if ($matchedPerfil) {
            $perfilFormatted = $this->formatPerfil($matchedPerfil);
            $preferPerfil = $matchedPerfil->updated_at
                && $contrato->updated_at
                && $matchedPerfil->updated_at->gt($contrato->updated_at);

            $mergedPayload = $preferPerfil
                ? $this->mergePayloadFields($perfilFormatted['payload'], $contractPayload)
                : $this->mergePayloadFields($contractPayload, $perfilFormatted['payload']);

            $nomeExibicao = $this->isMeaningfulProfileValue($mergedPayload['nome'] ?? null)
                ? trim((string) $mergedPayload['nome'])
                : trim((string) ($perfilFormatted['nome'] ?? ''));

            if ($nomeExibicao === '' && $this->isMeaningfulProfileValue($mergedPayload['nome_artistico'] ?? null)) {
                $nomeExibicao = trim((string) $mergedPayload['nome_artistico']);
            }

            if ($nomeExibicao === '') {
                return null;
            }

            $identificacao = $this->formatIdentificacao(
                $mergedPayload['cnpj'] ?? null,
                $mergedPayload['cpf'] ?? null
            );

            return [
                'id' => $matchedPerfil->id,
                'perfil_id' => $matchedPerfil->id,
                'nome' => $nomeExibicao,
                'tipo_pessoa' => $mergedPayload['tipo_pessoa'] ?: 'PF',
                'identificacao' => $identificacao,
                'email' => $mergedPayload['email'] ?? null,
                'text' => "{$nomeExibicao} - {$identificacao}",
                'display_text' => "{$nomeExibicao} - {$identificacao}",
                'payload' => $mergedPayload,
            ];
        }

        $nomeExibicao = $nome !== '' ? $nome : $nomeArtistico;
        if ($nomeExibicao === '') {
            return null;
        }

        $identificacao = $this->formatIdentificacao(null, $cpf);

        return [
            'id' => 'contrato_' . $contrato->id,
            'perfil_id' => null,
            'nome' => $nomeExibicao,
            'tipo_pessoa' => 'PF',
            'identificacao' => $identificacao,
            'email' => $email !== '' ? $email : null,
            'text' => "{$nomeExibicao} - {$identificacao}",
            'display_text' => "{$nomeExibicao} - {$identificacao}",
            'payload' => $contractPayload,
        ];
    }

    /**
     * Filtra resultados de busca em memória por nome, nome artístico, razão social, fantasia, e-mail ou documento.
     */
    private function filterSearchResults(Collection $results, ?string $search): Collection
    {
        if (!$search || trim($search) === '') {
            return $results;
        }

        $searchLower = mb_strtolower(trim($search));
        // Limpa caracteres especiais para facilitar a busca no documento numérico
        $searchCleanDoc = preg_replace('/[^0-9]/', '', $searchLower);

        return $results->filter(function ($item) use ($searchLower, $searchCleanDoc) {
            // Busca em campos de texto
            $matchNome = str_contains(mb_strtolower($item['nome'] ?? ''), $searchLower);
            $matchArtistico = isset($item['payload']['nome_artistico']) && str_contains(mb_strtolower((string) $item['payload']['nome_artistico']), $searchLower);
            $matchRazao = isset($item['payload']['razao_social']) && str_contains(mb_strtolower((string) $item['payload']['razao_social']), $searchLower);
            $matchFantasia = isset($item['payload']['nome_fantasia']) && str_contains(mb_strtolower((string) $item['payload']['nome_fantasia']), $searchLower);

            // Busca por e-mail
            $email = $item['email'] ?? ($item['payload']['email'] ?? '');
            $matchEmail = !empty($email) && str_contains(mb_strtolower((string) $email), $searchLower);

            // Busca por documento (usa CPF/CNPJ reais do payload)
            $cpfClean = preg_replace('/[^0-9]/', '', (string) ($item['payload']['cpf'] ?? ''));
            $cnpjClean = preg_replace('/[^0-9]/', '', (string) ($item['payload']['cnpj'] ?? ''));
            $matchDoc = !empty($searchCleanDoc) && (
                str_contains($cpfClean, $searchCleanDoc) ||
                str_contains($cnpjClean, $searchCleanDoc)
            );

            return $matchNome || $matchArtistico || $matchRazao || $matchFantasia || $matchEmail || $matchDoc;
        })->values();
    }

    private function isMeaningfulProfileValue($value): bool
    {
        if ($value === null) {
            return false;
        }

        $trimmed = trim((string) $value);
        if ($trimmed === '') {
            return false;
        }

        return !in_array($trimmed, ['N/A', '00000000000', 'Rua Demo', 'Bairro Demo'], true);
    }

    private function countMeaningfulPayloadFields($payload): int
    {
        if (!is_array($payload)) {
            return 0;
        }

        return count(array_filter($payload, fn ($val) => $this->isMeaningfulProfileValue($val)));
    }

    private function mergePayloadFields(array $primary, array $fallback): array
    {
        $merged = $primary;

        foreach ($fallback as $key => $value) {
            if (!$this->isMeaningfulProfileValue($merged[$key] ?? null) && $this->isMeaningfulProfileValue($value)) {
                $merged[$key] = $value;
            }
        }

        return $merged;
    }

    private function normalizeDateToIso($value): ?string
    {
        if ($value instanceof Carbon) {
            return $value->format('Y-m-d');
        }

        if (!is_string($value)) {
            return null;
        }

        $trimmed = trim($value);
        if ($trimmed === '') {
            return null;
        }

        if (preg_match('/^(\d{4}-\d{2}-\d{2})/', $trimmed, $m)) {
            return $m[1];
        }

        if (preg_match('/^(\d{2})\/(\d{2})\/(\d{4})$/', $trimmed, $m)) {
            return "{$m[3]}-{$m[2]}-{$m[1]}";
        }

        return null;
    }

    private function formatIdentificacao(?string $cnpj, ?string $cpf): string
    {
        $rawDoc = preg_replace('/[^0-9]/', '', !empty($cnpj) ? $cnpj : ($cpf ?? ''));

        if (strlen($rawDoc) === 11) {
            return $this->maskCpf($rawDoc);
        }

        if (strlen($rawDoc) === 14) {
            return preg_replace('/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/', '$1.$2.$3/$4-$5', $rawDoc);
        }

        return $rawDoc !== '' ? $rawDoc : 'Sem documento';
    }

    /**
     * Vincula um perfil a um pagamento (contrato)
     */
    public function vincular(Request $request)
    {
        $request->validate([
            'payment_id' => 'required|exists:payments,id',
            'perfil_id' => 'required|exists:liberacao_perfis,id',
            'funcao' => 'required|in:artista,responsavel'
        ]);

        $user = Auth::user();
        $perfil = LiberacaoPerfil::findOrFail($request->perfil_id);
        $payment = Payment::findOrFail($request->payment_id);

        $emailHash = hash('sha256', strtolower(trim($user->email)));
        $isPurchaser = ($payment->user_id === $user->id) || ($payment->customer_email_hash && $payment->customer_email_hash === $emailHash);
        $isAdmin = $user->hasRole('admin') || $user->hasRole('super-admin');

        if (!$isPurchaser && !$isAdmin) {
            return response()->json([
                'success' => false,
                'message' => 'Apenas o usuário que efetuou a compra da licença pode indicar ou alterar responsáveis e artistas.'
            ], 403);
        }

        if ($request->funcao === 'responsavel') {
            $payment->responsible_perfil_id = $perfil->id;
        } else {
            $payment->artist_perfil_id = $perfil->id;
        }
        
        $payment->save();

        // Registra o aceite do participante (auto-aceite se for o próprio licenciante, ou notifica por e-mail com token)
        $aceite = \App\Models\LicenciamentoAceite::registrarOuAtualizar(
            $payment,
            $perfil,
            $request->funcao,
            Auth::user(),
            $request
        );

        return response()->json([
            'success' => true,
            'perfil' => $this->formatPerfil($perfil),
            'aceite' => $aceite
        ]);
    }

    /**
     * O usuário assume o papel usando seus próprios dados
     */
    public function assumirProprio(Request $request)
    {
        try {
            $request->validate([
                'payment_id' => 'required|exists:payments,id',
                'funcao' => 'required|in:artista,responsavel'
            ]);

            $user = Auth::user();
            $payment = Payment::findOrFail($request->payment_id);

            $emailHash = hash('sha256', strtolower(trim($user->email)));
            $isPurchaser = ($payment->user_id === $user->id) || ($payment->customer_email_hash && $payment->customer_email_hash === $emailHash);
            $isAdmin = $user->hasRole('admin') || $user->hasRole('super-admin');

            if (!$isPurchaser && !$isAdmin) {
                return response()->json([
                    'success' => false,
                    'message' => 'Apenas o usuário que efetuou a compra da licença pode assumir a titularidade neste licenciamento.'
                ], 403);
            }
            
            $perfil = LiberacaoPerfil::where('user_id', $user->id)
                ->where('nome', $user->name)
                ->first();

            $perfilData = [
                'user_id' => $user->id,
                'tipo_pessoa' => 'PF',
                'nome' => $user->name,
                'nome_artistico' => $user->nome_artistico,
                'cpf' => $user->cpf,
                'rg' => $user->rg,
                'org_expeditor' => $user->org_expeditor,
                'data_nascimento' => $user->data_nascimento,
                'email' => $user->email,
                'phone' => $user->phone,
                'cep' => $user->cep,
                'logradouro' => $user->logradouro,
                'numero' => $user->numero,
                'complemento' => $user->complemento,
                'bairro' => $user->bairro,
                'cidade' => $user->cidade,
                'estado' => $user->estado,
            ];
            
            $perfilData['payload'] = json_encode($perfilData);

            if (!$perfil) {
                $perfil = LiberacaoPerfil::create($perfilData);
            } else {
                $perfil->update($perfilData);
            }

            return $this->vincular(new Request([
                'payment_id' => $request->payment_id,
                'perfil_id' => $perfil->id,
                'funcao' => $request->funcao
            ]));
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erro ao processar dados: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Deleta um perfil se ele não estiver vinculado a nenhum contrato
     */
    public function deletar($id)
    {
        $user = Auth::user();
        $perfil = LiberacaoPerfil::where('user_id', $user->id)->findOrFail($id);

        // Verificar se existe algum pagamento vinculado a este perfil
        $vinculoPagamento = Payment::where('responsible_perfil_id', $perfil->id)
            ->orWhere('artist_perfil_id', $perfil->id)
            ->exists();

        if ($vinculoPagamento) {
            return response()->json([
                'success' => false,
                'message' => 'Este perfil não pode ser deletado pois já possui contratos vinculados.'
            ], 422);
        }

        $perfil->delete();

        return response()->json([
            'success' => true,
            'message' => 'Perfil deletado com sucesso.'
        ]);
    }

    /**
     * Mascara CPF no formato X**.X**.X**-XX (ex: 7**.8**.9**-90)
     */
    private function maskCpf(string $rawCpf): string
    {
        return substr($rawCpf, 0, 1) . '**.'
            . substr($rawCpf, 3, 1) . '**.'
            . substr($rawCpf, 6, 1) . '**-'
            . substr($rawCpf, 9, 2);
    }

    /**
     * Helper para formatar o perfil para o frontend
     */
    private function formatPerfil($perfil)
    {
        $identificacaoFormatada = $this->formatIdentificacao($perfil->cnpj, $perfil->cpf);

        // Determinar o nome de exibição: PF usa nome, PJ usa nome_fantasia (fallback para razao_social)
        $nomeExibicao = $perfil->tipo_pessoa === 'PJ' 
            ? (!empty($perfil->nome_fantasia) ? $perfil->nome_fantasia : $perfil->razao_social)
            : $perfil->nome;
        
        $email = $perfil->email;
        if (empty($email) && !empty($perfil->payload)) {
            $decoded = is_array($perfil->payload) ? $perfil->payload : json_decode($perfil->payload, true);
            $email = $decoded['email'] ?? null;
        }

        return [
            'id' => $perfil->id,
            'perfil_id' => $perfil->id,
            'nome' => $nomeExibicao,
            'tipo_pessoa' => $perfil->tipo_pessoa,
            'identificacao' => $identificacaoFormatada,
            'email' => $email,
            'text' => "{$nomeExibicao} - {$identificacaoFormatada}",
            'display_text' => "{$nomeExibicao} - {$identificacaoFormatada}",
            'payload' => [
                'tipo_pessoa' => $perfil->tipo_pessoa,
                'nome' => $perfil->nome,
                'nome_artistico' => $perfil->nome_artistico,
                'razao_social' => $perfil->razao_social,
                'nome_fantasia' => $perfil->nome_fantasia,
                'cpf' => $perfil->cpf,
                'cnpj' => $perfil->cnpj,
                'rg' => $perfil->rg,
                'org_expeditor' => $perfil->org_expeditor,
                'data_nascimento' => ($perfil->data_nascimento instanceof \Carbon\Carbon) 
                    ? $perfil->data_nascimento->format('Y-m-d') 
                    : $perfil->data_nascimento,
                'email' => $email,
                'phone' => $perfil->phone,
                'cep' => $perfil->cep,
                'logradouro' => $perfil->logradouro,
                'numero' => $perfil->numero,
                'complemento' => $perfil->complemento,
                'bairro' => $perfil->bairro,
                'cidade' => $perfil->cidade,
                'estado' => $perfil->estado,
            ]
        ];
    }

    /**
     * Exporta dados criptografados (Para download seguro)
     */
    public function exportarCriptografado(Request $request)
    {
        try {
            $payload = $request->input('payload');
            if (is_string($payload)) {
                $payload = json_decode($payload, true);
            }
            
            // Laravel Crypt automatically serializes and creates the base64 encoded JSON payload with iv, value, mac
            $encrypted = \Illuminate\Support\Facades\Crypt::encryptString(json_encode($payload));
            
            return response()->json([
                'success' => true,
                'content' => $encrypted
            ]);
        } catch (\Exception $e) {
            return response()->json(['success' => false, 'message' => 'Erro ao criptografar dados'], 500);
        }
    }

    /**
     * Importa e descriptografa dados (Para upload seguro)
     */
    public function importarCriptografado(Request $request)
    {
        try {
            $content = $request->input('content');
            
            // A string pode estar em base64, então tentamos decriptar direto
            $decrypted = \Illuminate\Support\Facades\Crypt::decryptString($content);
            $payload = json_decode($decrypted, true);
            
            return response()->json([
                'success' => true,
                'payload' => $payload
            ]);
        } catch (\Exception $e) {
            return response()->json(['success' => false, 'message' => 'Falha na decriptação ou arquivo inválido'], 400);
        }
    }
}
