<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;

class LoteriaFederalService
{
    protected $baseUrl = 'https://servicebus2.caixa.gov.br/portaldeloterias/api/lotofacil';
    protected $baseUrlFederal = 'https://servicebus2.caixa.gov.br/portaldeloterias/api/federal';
    
    /**
     * Obter resultado do último concurso
     */
    public function obterUltimoConcurso()
    {
        try {
            $response = Http::timeout(30)->get($this->baseUrl);
            
            if ($response->successful()) {
                $data = $response->json();
                
                return [
                    'success' => true,
                    'concurso' => $data['numero'] ?? null,
                    'data' => $data['dataApuracao'] ?? null,
                    'numeros_sorteados' => $data['listaDezenas'] ?? [],
                    'premios' => $data['listaRateioPremio'] ?? [],
                    'url_oficial' => 'https://loterias.caixa.gov.br/Paginas/Lotofacil.aspx'
                ];
            }
            
            return [
                'success' => false,
                'error' => 'Erro ao conectar com a API da Caixa'
            ];
            
        } catch (\Exception $e) {
            Log::error('Erro ao obter resultado da Loteria Federal: ' . $e->getMessage());
            
            return [
                'success' => false,
                'error' => 'Erro interno: ' . $e->getMessage()
            ];
        }
    }
    
    /**
     * Obter resultado de um concurso específico
     */
    public function obterConcurso($numeroConcurso)
    {
        try {
            $response = Http::timeout(30)->get($this->baseUrl . '/' . $numeroConcurso);
            
            if ($response->successful()) {
                $data = $response->json();
                
                return [
                    'success' => true,
                    'concurso' => $data['numero'] ?? null,
                    'data' => $data['dataApuracao'] ?? null,
                    'numeros_sorteados' => $data['listaDezenas'] ?? [],
                    'premios' => $data['listaRateioPremio'] ?? [],
                    'url_oficial' => 'https://loterias.caixa.gov.br/Paginas/Lotofacil.aspx'
                ];
            }
            
            return [
                'success' => false,
                'error' => 'Concurso não encontrado'
            ];
            
        } catch (\Exception $e) {
            Log::error('Erro ao obter concurso específico: ' . $e->getMessage());
            
            return [
                'success' => false,
                'error' => 'Erro interno: ' . $e->getMessage()
            ];
        }
    }
    
    /**
     * Obter próximo concurso
     */
    public function obterProximoConcurso()
    {
        try {
            $response = Http::timeout(30)->get($this->baseUrl . '/proximoconcurso');
            
            if ($response->successful()) {
                $data = $response->json();
                
                return [
                    'success' => true,
                    'proximo_concurso' => $data['numero'] ?? null,
                    'data_proximo_concurso' => $data['dataProximoConcurso'] ?? null,
                    'url_oficial' => 'https://loterias.caixa.gov.br/Paginas/Lotofacil.aspx'
                ];
            }
            
            return [
                'success' => false,
                'error' => 'Erro ao obter próximo concurso'
            ];
            
        } catch (\Exception $e) {
            Log::error('Erro ao obter próximo concurso: ' . $e->getMessage());
            
            return [
                'success' => false,
                'error' => 'Erro interno: ' . $e->getMessage()
            ];
        }
    }
    
    /**
     * Extrair número da rifa do resultado da loteria
     * Usa os últimos 3 dígitos do primeiro número sorteado
     */
    public function extrairNumeroRifa($numerosSorteados)
    {
        if (empty($numerosSorteados) || !is_array($numerosSorteados)) {
            return null;
        }
        
        // Pegar o primeiro número sorteado
        $primeiroNumero = $numerosSorteados[0];
        
        // Extrair os últimos 3 dígitos
        $numeroRifa = substr($primeiroNumero, -3);
        
        // Garantir que seja um número válido de 3 dígitos
        if (strlen($numeroRifa) < 3) {
            $numeroRifa = str_pad($numeroRifa, 3, '0', STR_PAD_LEFT);
        }
        
        return $numeroRifa;
    }
    
    /**
     * Extrair número da rifa baseado no tipo (00-99, 000-999, 0000-9999)
     * Para Loteria Federal, pega os dígitos da esquerda para direita
     * Exemplo: Se sortearam 48|94|26|23|05:
     * - Para 00-99: pega 48 (primeiras 2 dezenas)
     * - Para 000-999: pega 489 (3 primeiras dezenas)
     * - Para 0000-9999: pega 4894 (4 primeiras dezenas)
     */
    public function extrairNumeroRifaPorTipo($numerosSorteados, $tipoRange)
    {
        if (empty($numerosSorteados) || !is_array($numerosSorteados)) {
            return null;
        }
        
        // Convertendo dezenas da loteria para uma string única
        // Formatando cada dezena com 2 dígitos (ex: 5 vira "05")
        $dezenasFormatadas = array_map(function($num) {
            return str_pad($num, 2, '0', STR_PAD_LEFT);
        }, $numerosSorteados);
        
        // Criar uma string com todas as dezenas
        $stringDezenas = implode('', $dezenasFormatadas);
        
        // Determinar quantos dígitos pegar baseado no tipo da rifa
        switch ($tipoRange) {
            case '00-99':
                // Para rifa 00-99, pega os primeiros 2 dígitos
                return substr($stringDezenas, 0, 2);
                
            case '000-999':
                // Para rifa 000-999, pega os primeiros 3 dígitos
                return substr($stringDezenas, 0, 3);
                
            case '0000-9999':
                // Para rifa 0000-9999, pega os primeiros 4 dígitos
                return substr($stringDezenas, 0, 4);
                
            default:
                return null;
        }
    }
    
    /**
     * Verificar se um concurso é válido para sorteio
     */
    public function verificarConcursoValido($numeroConcurso)
    {
        $resultado = $this->obterConcurso($numeroConcurso);
        
        if (!$resultado['success']) {
            return false;
        }
        
        // Verificar se o concurso já foi realizado
        $dataConcurso = Carbon::parse($resultado['data']);
        
        return $dataConcurso->isPast();
    }
    
    /**
     * Obter estatísticas dos concursos
     */
    public function obterEstatisticas()
    {
        try {
            $ultimoConcurso = $this->obterUltimoConcurso();
            $proximoConcurso = $this->obterProximoConcurso();
            
            return [
                'success' => true,
                'ultimo_concurso' => $ultimoConcurso,
                'proximo_concurso' => $proximoConcurso,
                'atualizado_em' => now()->format('Y-m-d H:i:s')
            ];
            
        } catch (\Exception $e) {
            Log::error('Erro ao obter estatísticas da loteria: ' . $e->getMessage());
            
            return [
                'success' => false,
                'error' => 'Erro interno: ' . $e->getMessage()
            ];
        }
    }
    
    /**
     * Obter resultado do último concurso da Loteria Federal
     */
    public function obterUltimoConcursoFederal()
    {
        try {
            $response = Http::timeout(30)->get($this->baseUrlFederal);
            
            if ($response->successful()) {
                $data = $response->json();
                
                // A Loteria Federal tem 5 números sorteados (dezenas)
                $numerosSorteados = $data['listaDezenas'] ?? [];
                
                return [
                    'success' => true,
                    'concurso' => $data['numero'] ?? null,
                    'data' => $data['dataApuracao'] ?? null,
                    'numeros_sorteados' => $numerosSorteados,
                    'premios' => $data['listaRateioPremio'] ?? [],
                    'url_oficial' => 'https://loterias.caixa.gov.br/Paginas/Federal.aspx',
                    'tipo_loteria' => 'federal'
                ];
            }
            
            return [
                'success' => false,
                'error' => 'Erro ao conectar com a API da Caixa'
            ];
            
        } catch (\Exception $e) {
            Log::error('Erro ao obter resultado da Loteria Federal: ' . $e->getMessage());
            
            return [
                'success' => false,
                'error' => 'Erro interno: ' . $e->getMessage()
            ];
        }
    }
    
    /**
     * Obter resultado de um concurso específico da Loteria Federal
     * Tenta primeiro a página pública, depois a API como fallback
     */
    public function obterConcursoFederal($numeroConcurso)
    {
        // Primeiro, tenta fazer scraping da página pública
        $resultadoPublico = $this->obterConcursoFederalPaginaPublica($numeroConcurso);
        if ($resultadoPublico['success']) {
            Log::info("Concurso {$numeroConcurso} obtido via página pública");
            return $resultadoPublico;
        }
        
        // Se falhar, tenta a API
        Log::info("Tentando obter concurso {$numeroConcurso} via API (fallback)");
        return $this->obterConcursoFederalAPI($numeroConcurso);
    }
    
    /**
     * Obter resultado da Loteria Federal via página pública (scraping)
     */
    protected function obterConcursoFederalPaginaPublica($numeroConcurso)
    {
        try {
            $url = 'https://loterias.caixa.gov.br/Paginas/Federal.aspx';
            
            $response = Http::timeout(30)
                ->withHeaders([
                    'User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                    'Accept' => 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                    'Accept-Language' => 'pt-BR,pt;q=0.9',
                    'Referer' => 'https://loterias.caixa.gov.br/',
                    'Origin' => 'https://loterias.caixa.gov.br',
                ])
                ->get($url);
            
            $statusCode = $response->status();
            
            // Se retornar 403, loga e retorna erro específico
            if ($statusCode === 403) {
                Log::warning("Acesso negado (403) ao acessar página pública da Loteria Federal");
                return [
                    'success' => false,
                    'error' => 'Acesso negado pela Caixa. A página pública está bloqueando requisições do servidor.',
                    'status_code' => 403
                ];
            }
            
            if (!$response->successful()) {
                Log::warning("Erro ao acessar página pública: HTTP {$statusCode}");
                return [
                    'success' => false,
                    'error' => "Erro ao acessar página pública (HTTP {$statusCode})",
                    'status_code' => $statusCode
                ];
            }
            
            $html = $response->body();
            
            // Tentar extrair dados do HTML usando DOMDocument
            $dom = new \DOMDocument();
            @$dom->loadHTML('<?xml encoding="UTF-8">' . $html);
            $xpath = new \DOMXPath($dom);
            
            // Buscar informações do concurso no HTML
            // A estrutura pode variar, então vamos tentar diferentes seletores
            $concursoEncontrado = null;
            $dataApuracao = null;
            $numerosSorteados = [];
            
            // Tentar encontrar o número do concurso
            $concursoNodes = $xpath->query("//*[contains(text(), 'Concurso') or contains(@class, 'concurso') or contains(@id, 'concurso')]");
            foreach ($concursoNodes as $node) {
                $texto = trim($node->textContent);
                if (preg_match('/concurso\s*[:\s]*(\d+)/i', $texto, $matches)) {
                    $concursoEncontrado = $matches[1];
                    break;
                }
            }
            
            // Se não encontrou pelo texto, tentar buscar diretamente pelo número
            if (!$concursoEncontrado || $concursoEncontrado != $numeroConcurso) {
                // Buscar por padrões comuns na página
                if (preg_match('/concurso[:\s]*' . preg_quote($numeroConcurso, '/') . '/i', $html)) {
                    $concursoEncontrado = $numeroConcurso;
                }
            }
            
            // Se não encontrou o concurso específico, retorna erro
            if (!$concursoEncontrado || $concursoEncontrado != $numeroConcurso) {
                return [
                    'success' => false,
                    'error' => "Concurso {$numeroConcurso} não encontrado na página pública",
                    'method' => 'pagina_publica'
                ];
            }
            
            // Tentar extrair os números sorteados
            // A Loteria Federal tem 5 números de 6 dígitos cada
            // Tentar diferentes seletores comuns
            $selectors = [
                "//*[contains(@class, 'numero-sorteado')]",
                "//*[contains(@class, 'dezena-sorteada')]",
                "//*[contains(@class, 'premio')]//*[contains(@class, 'numero')]",
                "//*[contains(@class, 'resultado')]//*[contains(@class, 'numero')]",
                "//*[contains(@id, 'numero')]",
                "//*[contains(@id, 'dezena')]",
            ];
            
            foreach ($selectors as $selector) {
                $numeroNodes = $xpath->query($selector);
                foreach ($numeroNodes as $node) {
                    $texto = trim($node->textContent);
                    // Buscar números de 6 dígitos (formato da Loteria Federal)
                    if (preg_match_all('/\b\d{6}\b/', $texto, $matches)) {
                        $numerosSorteados = array_merge($numerosSorteados, $matches[0]);
                    }
                }
            }
            
            // Se não encontrou pelos seletores, tentar buscar no texto completo
            if (empty($numerosSorteados)) {
                // Buscar padrões comuns: números de 6 dígitos
                if (preg_match_all('/\b\d{6}\b/', $html, $matches)) {
                    $numerosSorteados = array_unique($matches[0]);
                    $numerosSorteados = array_slice($numerosSorteados, 0, 5); // Pegar apenas os 5 primeiros
                }
            }
            
            // Tentar extrair de scripts JavaScript (muitas vezes os dados vêm em JSON dentro de scripts)
            if (empty($numerosSorteados)) {
                // Buscar por padrões JSON comuns
                $jsonPatterns = [
                    '/"listaDezenas"\s*:\s*\[(.*?)\]/i',
                    '/listaDezenas["\']?\s*:\s*\[(.*?)\]/i',
                    '/"dezenas"\s*:\s*\[(.*?)\]/i',
                    '/"numeros"\s*:\s*\[(.*?)\]/i',
                ];
                
                foreach ($jsonPatterns as $pattern) {
                    if (preg_match_all($pattern, $html, $matches)) {
                        foreach ($matches[1] as $match) {
                            // Tentar extrair números individuais
                            if (preg_match_all('/["\']?(\d{6})["\']?/', $match, $numMatches)) {
                                $numerosSorteados = array_merge($numerosSorteados, $numMatches[1]);
                            }
                        }
                    }
                }
                
                // Tentar extrair objeto JSON completo
                if (empty($numerosSorteados) && preg_match('/\{[^{}]*"numero"[^{}]*"listaDezenas"[^{}]*\}/i', $html, $jsonMatch)) {
                    $jsonData = json_decode($jsonMatch[0], true);
                    if (is_array($jsonData) && isset($jsonData['listaDezenas'])) {
                        $numerosSorteados = $jsonData['listaDezenas'];
                    }
                }
            }
            
            // Se ainda não encontrou, retorna erro
            if (empty($numerosSorteados)) {
                Log::warning("Concurso {$numeroConcurso} encontrado na página, mas números sorteados não puderam ser extraídos");
                return [
                    'success' => false,
                    'error' => "Concurso encontrado, mas não foi possível extrair os números sorteados",
                    'method' => 'pagina_publica'
                ];
            }
            
            return [
                'success' => true,
                'concurso' => $concursoEncontrado,
                'data' => $dataApuracao ?? now()->format('Y-m-d'),
                'numeros_sorteados' => array_values($numerosSorteados),
                'premios' => [],
                'url_oficial' => 'https://loterias.caixa.gov.br/Paginas/Federal.aspx',
                'tipo_loteria' => 'federal',
                'method' => 'pagina_publica'
            ];
            
        } catch (\Exception $e) {
            Log::error('Erro ao fazer scraping da página pública da Loteria Federal: ' . $e->getMessage());
            
            return [
                'success' => false,
                'error' => 'Erro ao processar página pública: ' . $e->getMessage(),
                'method' => 'pagina_publica'
            ];
        }
    }
    
    /**
     * Obter resultado da Loteria Federal via API (método original)
     */
    protected function obterConcursoFederalAPI($numeroConcurso)
    {
        try {
            $response = Http::timeout(30)
                ->withHeaders([
                    'User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                    'Accept' => 'application/json',
                    'Referer' => 'https://loterias.caixa.gov.br/',
                ])
                ->get($this->baseUrlFederal . '/' . $numeroConcurso);
            
            $statusCode = $response->status();
            
            // Tratamento específico para 403
            if ($statusCode === 403) {
                Log::warning("Acesso negado (403) ao acessar API da Loteria Federal para concurso {$numeroConcurso}");
                return [
                    'success' => false,
                    'error' => 'Acesso negado pela Caixa. A API está bloqueando requisições do servidor.',
                    'status_code' => 403
                ];
            }
            
            if ($response->successful()) {
                $data = $response->json();
                
                // A Loteria Federal tem 5 números sorteados (dezenas)
                $numerosSorteados = $data['listaDezenas'] ?? [];
                
                return [
                    'success' => true,
                    'concurso' => $data['numero'] ?? null,
                    'data' => $data['dataApuracao'] ?? null,
                    'numeros_sorteados' => $numerosSorteados,
                    'premios' => $data['listaRateioPremio'] ?? [],
                    'url_oficial' => 'https://loterias.caixa.gov.br/Paginas/Federal.aspx',
                    'tipo_loteria' => 'federal',
                    'method' => 'api'
                ];
            }
            
            // Se retornou 404, o concurso realmente não existe
            if ($statusCode === 404) {
                return [
                    'success' => false,
                    'error' => "Concurso {$numeroConcurso} não encontrado",
                    'status_code' => 404
                ];
            }
            
            return [
                'success' => false,
                'error' => "Erro ao obter concurso (HTTP {$statusCode})",
                'status_code' => $statusCode
            ];
            
        } catch (\Exception $e) {
            Log::error('Erro ao obter concurso específico da Loteria Federal via API: ' . $e->getMessage());
            
            return [
                'success' => false,
                'error' => 'Erro interno: ' . $e->getMessage(),
                'method' => 'api'
            ];
        }
    }
    
    /**
     * Extrair número da rifa baseado no tipo_range da Loteria Federal
     * A Loteria Federal sorteia 5 números (cada um com 6 dígitos)
     * O número a ser validado é o PRIMEIRO PRÊMIO (primeiro número do array)
     * A validação é da DIREITA para a ESQUERDA do primeiro prêmio
     * Exemplo: Se o primeiro prêmio for 011462:
     * - Para 00-99: pega 62 (últimos 2 dígitos)
     * - Para 000-999: pega 462 (últimos 3 dígitos)
     * - Para 0000-9999: pega 1462 (últimos 4 dígitos)
     */
    public function extrairNumeroRifaFederal($numerosSorteados, $tipoRange)
    {
        if (empty($numerosSorteados) || !is_array($numerosSorteados)) {
            return null;
        }
        
        // Pegar o primeiro prêmio (primeiro número do array)
        $primeiroPremio = $numerosSorteados[0];
        
        // Garantir que seja uma string
        $primeiroPremio = (string) $primeiroPremio;
        
        // Determinar quantos dígitos pegar da DIREITA do primeiro prêmio baseado no tipo da rifa
        switch ($tipoRange) {
            case '00-99':
                // Para rifa 00-99, pega os últimos 2 dígitos do primeiro prêmio
                return substr($primeiroPremio, -2);
                
            case '000-999':
                // Para rifa 000-999, pega os últimos 3 dígitos do primeiro prêmio
                return substr($primeiroPremio, -3);
                
            case '0000-9999':
                // Para rifa 0000-9999, pega os últimos 4 dígitos do primeiro prêmio
                return substr($primeiroPremio, -4);
                
            default:
                // Padrão: pega os últimos 2 dígitos do primeiro prêmio
                return substr($primeiroPremio, -2);
        }
    }
    
    /**
     * Simular resultado para testes (apenas em ambiente de desenvolvimento)
     */
    public function simularResultado()
    {
        if (config('app.env') !== 'local') {
            throw new \Exception('Simulação apenas permitida em ambiente local');
        }
        
        $numerosSorteados = [];
        for ($i = 1; $i <= 15; $i++) {
            $numerosSorteados[] = str_pad(random_int(1, 25), 2, '0', STR_PAD_LEFT);
        }
        
        return [
            'success' => true,
            'concurso' => 'SIMULADO',
            'data' => now()->format('Y-m-d'),
            'numeros_sorteados' => $numerosSorteados,
            'premios' => [],
            'url_oficial' => 'https://loterias.caixa.gov.br/Paginas/Lotofacil.aspx',
            'simulado' => true
        ];
    }
}


