<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class DirectDataService
{
    protected string $baseUrl;
    protected string $token;

    public function __construct()
    {
        $this->baseUrl = rtrim(config('services.directd.url', 'https://apiv3.directd.com.br/api'), '/');
        $this->token = config('services.directd.token', 'DB9774BC-E8C1-4264-9DC0-74B5C690B165');
    }

    /**
     * Consulta dados cadastrais de pessoa física pelo CPF no serviço externo DirectData.
     *
     * @param string $cpf
     * @return array|null Retorna os dados do nó 'retorno' ou null em caso de erro / não encontrado.
     */
    public function consultarPessoaFisica(string $cpf): ?array
    {
        $cleanCpf = preg_replace('/\D/', '', $cpf);

        if (strlen($cleanCpf) !== 11) {
            return null;
        }

        try {
            $response = Http::timeout(12)->get("{$this->baseUrl}/CadastroPessoaFisica", [
                'TOKEN' => $this->token,
                'CPF'   => $cleanCpf,
            ]);

            if (!$response->successful()) {
                Log::warning("DirectData API HTTP {$response->status()}: " . $response->body());
                return null;
            }

            $json = $response->json();
            return $json['retorno'] ?? null;
        } catch (\Throwable $e) {
            Log::error("DirectData API falha na requisição: " . $e->getMessage());
            return null;
        }
    }

    /**
     * Valida se o CPF é válido e pertence à pessoa com o nome fornecido.
     *
     * @param string $cpf
     * @param string $providedName
     * @return array
     */
    public function validarCpfComNome(string $cpf, string $providedName): array
    {
        $cleanCpf = preg_replace('/\D/', '', $cpf);
        $retorno = $this->consultarPessoaFisica($cleanCpf);

        $inconsistentMsg = 'Existe inconsistência nos dados e por esse motivo o cadastro não poderá seguir para as próximas fases.';
        $inconsistentDetails = 'Se você acredita que foi um equívoco de validação das informações abra um chamado para contato@compositor.top informando o ocorrido. Que nosso time de especialistas irão dar tratativa.';

        if (!$retorno || empty($retorno['nome'])) {
            return [
                'valid'         => false,
                'inconsistent'  => true,
                'message'       => $inconsistentMsg,
                'details'       => $inconsistentDetails,
                'official_name' => null,
            ];
        }

        $officialName = (string) $retorno['nome'];

        if ($this->nomesSaoCompativeis($providedName, $officialName)) {
            return [
                'valid'         => true,
                'inconsistent'  => false,
                'message'       => 'CPF e titular validados com sucesso.',
                'official_name' => $officialName,
            ];
        }

        return [
            'valid'         => false,
            'inconsistent'  => true,
            'message'       => $inconsistentMsg,
            'details'       => $inconsistentDetails,
            'official_name' => $officialName,
        ];
    }

    /**
     * Compara o nome fornecido com o nome oficial da Receita/DirectData.
     * Tolera caixa alta/baixa, acentuação, caracteres especiais e preposições comuns.
     */
    public function nomesSaoCompativeis(string $providedName, string $officialName): bool
    {
        $normProvided = $this->normalizarNome($providedName);
        $normOfficial = $this->normalizarNome($officialName);

        // 1. Igualdade direta após normalização de acentos e caixa alta
        if ($normProvided === $normOfficial) {
            return true;
        }

        // 2. Comparação ignorando preposições usuais em português (ex: "de", "da", "do", "dos", "das", "e")
        $prepositions = ['DE', 'DA', 'DO', 'DOS', 'DAS', 'E'];
        $wordsProvided = array_values(array_filter(
            explode(' ', $normProvided),
            fn($w) => !in_array($w, $prepositions) && strlen($w) > 0
        ));
        $wordsOfficial = array_values(array_filter(
            explode(' ', $normOfficial),
            fn($w) => !in_array($w, $prepositions) && strlen($w) > 0
        ));

        if (!empty($wordsProvided) && $wordsProvided === $wordsOfficial) {
            return true;
        }

        return false;
    }

    /**
     * Remove acentos, símbolos e espaços excessivos, retornando em caixa alta.
     */
    public function normalizarNome(string $name): string
    {
        $name = mb_strtoupper(trim($name), 'UTF-8');

        $transliterator = \Transliterator::create('NFD; [:Nonspacing Mark:] Remove; NFC');
        if ($transliterator) {
            $name = $transliterator->transliterate($name);
        } else {
            $name = iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $name);
        }

        // Mantém apenas letras A-Z e espaços
        $name = preg_replace('/[^A-Z\s]/', '', $name);

        // Remove espaços duplicados
        return trim(preg_replace('/\s+/', ' ', $name));
    }
}
