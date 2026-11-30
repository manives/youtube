<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

class CidadeEstadoService
{
    private $dados;
    private const CACHE_KEY = 'cidades_estados_data';
    private const CACHE_DURATION = 86400; // 24 horas

    public function __construct()
    {
        $this->carregarDados();
    }

    private function carregarDados()
    {
        // Tentar buscar dados do cache primeiro
        $this->dados = Cache::get(self::CACHE_KEY);
        
        if ($this->dados === null) {
            $this->carregarDadosDoArquivo();
            $this->salvarDadosNoCache();
        } else {
            Log::debug("Dados carregados do cache", [
                'total_cidades' => count($this->dados),
                'cache_key' => self::CACHE_KEY
            ]);
        }
    }

    private function carregarDadosDoArquivo()
    {
        try {
            $arquivoPath = database_path('backup/cidades.json');
            
            if (!file_exists($arquivoPath)) {
                throw new \Exception("Arquivo cidades.json não encontrado");
            }

            $conteudo = file_get_contents($arquivoPath);
            $dadosJson = json_decode($conteudo, true);
            
            if (!$dadosJson) {
                throw new \Exception("Erro ao decodificar JSON");
            }

            // Pega o primeiro (e único) valor do array principal
            $this->dados = array_values($dadosJson)[0];
            
            Log::info("Dados carregados do arquivo com sucesso", [
                'total_cidades' => count($this->dados),
                'tamanho_arquivo' => filesize($arquivoPath) . ' bytes'
            ]);
            
        } catch (\Exception $e) {
            Log::error("Erro ao carregar dados: " . $e->getMessage());
            $this->dados = [];
        }
    }

    private function salvarDadosNoCache()
    {
        if (!empty($this->dados)) {
            Cache::put(self::CACHE_KEY, $this->dados, self::CACHE_DURATION);
            
            Log::info("Dados salvos no cache", [
                'total_cidades' => count($this->dados),
                'duracao_cache' => self::CACHE_DURATION . ' segundos (24h)'
            ]);
        }
    }

    /**
     * Busca cidades e estados baseado no texto fornecido
     */
    public function buscarPorTexto($texto)
    {
        if (empty($this->dados) || empty($texto)) {
            return [
                'cidades' => [],
                'estados' => [],
                'total_cidades' => 0,
                'total_estados' => 0
            ];
        }

        // Primeiro, remove contextos inválidos do texto
        $textoLimpo = $this->removerContextosInvalidos($texto);
        
        // Extrai nomes compostos ANTES de processar palavra por palavra
        $nomesCompostos = $this->extrairNomesCompostos($textoLimpo);
        
        // Explode o texto em palavras individuais
        $palavrasIndividuais = $this->processarTexto($textoLimpo);
        
        // Combina nomes compostos com palavras individuais (prioriza compostos)
        $palavras = array_merge($nomesCompostos, $palavrasIndividuais);
        
        if (empty($palavras)) {
            return [
                'cidades' => [],
                'estados' => [],
                'total_cidades' => 0,
                'total_estados' => 0
            ];
        }

        $cidadesEncontradas = [];
        $estadosEncontrados = [];

        foreach ($this->dados as $registro) {
            $cidade = $registro['CIDADE'];
            $estado = $registro['ESTADO'];
            $sigla = $registro['SIGLA'];

            // Busca por cidades com prioridade para nomes compostos
            if ($this->isCidadeMatch($cidade, $nomesCompostos, $palavrasIndividuais)) {
                $cidadesEncontradas[] = [
                    'nome' => $cidade,
                    'estado' => $estado,
                    'sigla' => $sigla,
                    'display' => $cidade . ' - ' . $sigla
                ];
            }

            // Busca por estados (nome completo ou sigla) - mais precisa
            if ($this->isEstadoMatch($estado, $sigla, $palavras)) {
                $estadosEncontrados[$sigla] = [
                    'nome' => $estado,
                    'sigla' => $sigla,
                    'display' => $estado . ' (' . $sigla . ')'
                ];
            }
        }

        // Remove duplicatas de cidades
        $cidadesEncontradas = $this->removerDuplicatasCidades($cidadesEncontradas);
        
        // Remove duplicatas de estados (já feito pela chave $sigla)
        $estadosEncontrados = array_values($estadosEncontrados);

        // Ordena os resultados
        usort($cidadesEncontradas, function($a, $b) {
            return strcmp($a['nome'], $b['nome']);
        });

        usort($estadosEncontrados, function($a, $b) {
            return strcmp($a['nome'], $b['nome']);
        });

        return [
            'cidades' => $cidadesEncontradas,
            'estados' => $estadosEncontrados,
            'total_cidades' => count($cidadesEncontradas),
            'total_estados' => count($estadosEncontrados),
            'palavras_buscadas' => $palavras
        ];
    }

    /**
     * Remove apenas contextos claramente inválidos, preservando cidades/estados válidos
     */
    private function removerContextosInvalidos($texto)
    {
        // Padrões mais específicos para remover apenas contextos claramente inválidos
        $padroesInvalidos = [
            // Órgãos expedidores (SSP/GO, DETRAN/SP, etc.) - APENAS estes padrões específicos
            '/\b(SSP|DETRAN|IFP|PC|PM|CBM)\/[A-Z]{2}\b/i',
            
            // Números de documentos completos
            '/\bRG\s*n?º?\s*:?\s*[\d\.\-\/\s]+/i',
            '/\bCPF\s*:?\s*[\d\.\-\/\s]+/i',
            '/\bCNPJ\s*:?\s*[\d\.\-\/\s]+/i',
            
            // URLs e emails completos
            '/\b[\w\.-]+@[\w\.-]+\.\w+\b/i',
            '/\bhttps?:\/\/[^\s]+/i',
            
            // Telefones completos
            '/\(\d{2}\)\s*\d{4,5}\-?\d{4}/i',
            
            // CEPs
            '/\b\d{5}\-?\d{3}\b/',
            
            // Datas
            '/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/',
            
            // Horários
            '/\b\d{1,2}:\d{2}(:\d{2})?\b/',
            
            // Instagram handles
            '/@[a-zA-Z0-9_]+/i',
        ];
        
        $textoLimpo = $texto;
        
        foreach ($padroesInvalidos as $padrao) {
            $textoLimpo = preg_replace($padrao, ' ', $textoLimpo);
        }
        
        // Remove múltiplos espaços
        $textoLimpo = preg_replace('/\s+/', ' ', $textoLimpo);
        
        return trim($textoLimpo);
    }

    /**
     * Extrai nomes compostos potenciais do texto (ex: "São Paulo", "Rio de Janeiro")
     */
    private function extrairNomesCompostos($texto)
    {
        $candidatos = [];
        
        // Padrões simples para extrair candidatos potenciais
        $padroes = [
            // Estados compostos específicos (sempre válidos)
            '/\b(Rio Grande do Norte|Rio Grande do Sul|Mato Grosso do Sul|Mato Grosso|Distrito Federal|Espírito Santo|Espirito Santo|Minas Gerais)\b/ui',
            
            // Cidades específicas conhecidas
            '/\b(São Paulo|Feira de Santana|Rio de Janeiro|Belo Horizonte|Porto Alegre|Campo Grande)\b/ui',
            
            // Padrão para São/Santa/Santo + palavra
            '/\b(São|Santa|Santo)\s+[A-Za-zÀ-ÿ]+\b/ui',
            
            // Padrão para [palavra] de [palavra]
            '/\b[A-Za-zÀ-ÿ]+\s+de\s+[A-Za-zÀ-ÿ]+\b/ui',
            
            // Padrão para duas palavras simples
            '/\b[A-Za-zÀ-ÿ]{4,}\s+[A-Za-zÀ-ÿ]{4,}\b/ui',
        ];
        
        foreach ($padroes as $padrao) {
            if (preg_match_all($padrao, $texto, $matches)) {
                foreach ($matches[0] as $match) {
                    $candidatos[] = trim($match);
                }
            }
        }
        
        // Agora limpa os candidatos removendo palavras inválidas do final
        $nomesLimpos = [];
        $stoppers = ['associação', 'direitos', 'autorais', 'rg', 'cpf', 'org', 'exp', 'telefone', 'email', 'endereço', 'endereco', 'logradouro', 'rua', 'avenida', 'av', 'complemento', 'bairro', 'cep', 'instagram', 'nacionalidade', 'profissão', 'profissao'];
        
        foreach ($candidatos as $candidato) {
            $palavras = preg_split('/\s+/', $candidato);
            $palavrasLimpas = [];
            
            foreach ($palavras as $palavra) {
                $palavraLower = mb_strtolower($palavra, 'UTF-8');
                
                // Para se encontrar uma palavra inválida
                if (in_array($palavraLower, $stoppers) || 
                    preg_match('/\d{2,}/', $palavra) || 
                    preg_match('/[@:\.\/]/', $palavra)) {
                    break;
                }
                
                $palavrasLimpas[] = $palavra;
            }
            
            $nomeLimpo = implode(' ', $palavrasLimpas);
            
            // Valida se o nome limpo é válido
            if (strlen($nomeLimpo) >= 5 && 
                strlen($nomeLimpo) <= 40 && 
                count($palavrasLimpas) >= 1) {
                
                $nomesLimpos[] = $nomeLimpo;
            }
        }
        
        // Remove duplicatas e ordena por comprimento
        $nomesLimpos = array_unique($nomesLimpos);
        usort($nomesLimpos, function($a, $b) {
            return strlen($b) - strlen($a);
        });
        
        return $nomesLimpos;
    }

    /**
     * Processa o texto de forma mais abrangente para capturar todas as palavras relevantes
     */
    private function processarTexto($texto)
    {
        // Remove apenas caracteres claramente inválidos, mantendo acentos e hífens
        $texto = preg_replace('/[^\p{L}\p{N}\s\-]/u', ' ', $texto);
        
        // Explode em palavras (antes de converter para minúsculas para preservar siglas)
        $palavras = preg_split('/\s+/', trim($texto));
        
        // Filtra e processa palavras
        $palavrasProcessadas = [];
        $siglasEstados = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];
        
        foreach ($palavras as $palavra) {
            $palavra = trim($palavra);
            
            if (empty($palavra)) continue;
            
            // Mantém siglas de estados em maiúsculo
            if (in_array(strtoupper($palavra), $siglasEstados)) {
                $palavrasProcessadas[] = strtoupper($palavra);
                continue;
            }
            
            // Para outras palavras, converte para minúsculas
            $palavraLower = mb_strtolower($palavra, 'UTF-8');
            
            // Filtros básicos - aceita palavras com 3+ caracteres ou palavras conhecidas importantes
            if (mb_strlen($palavraLower, 'UTF-8') >= 3 || 
                in_array($palavraLower, ['de', 'da', 'do', 'das', 'dos'])) { // Mantém conectores importantes
                
                // Remove apenas stop words muito específicas
                $stopWords = ['com', 'para', 'por', 'entre', 'sobre', 'muito', 'mais', 'menos', 'como', 'quando', 'onde', 'que', 'quem', 'qual', 'este', 'esta', 'esse', 'essa'];
                
                if (!in_array($palavraLower, $stopWords)) {
                    $palavrasProcessadas[] = $palavraLower;
                }
            }
        }

        return array_unique($palavrasProcessadas);
    }

    /**
     * Verifica se uma string é exatamente igual a alguma das palavras buscadas (busca precisa)
     */
    private function contemPalavras($texto, $palavras)
    {
        $textoNormalizado = mb_strtolower($this->removeAcentos($texto), 'UTF-8');
        
        foreach ($palavras as $palavra) {
            $palavraNormalizada = mb_strtolower($this->removeAcentos($palavra), 'UTF-8');
            
            // Busca exata: o texto completo deve ser igual à palavra
            if ($textoNormalizado === $palavraNormalizada) {
                return true;
            }
        }
        
        return false;
    }

    /**
     * Verifica se uma cidade corresponde às palavras buscadas, priorizando nomes compostos
     */
    private function isCidadeMatch($nomeCidade, $nomesCompostos, $palavrasIndividuais)
    {
        $cidadeNormalizada = mb_strtolower($this->removeAcentos($nomeCidade), 'UTF-8');
        
        // Removi o filtro incorreto - todas as cidades válidas devem ser detectadas
        
        // PRIORIDADE 1: Busca exata por nomes compostos
        foreach ($nomesCompostos as $nomeComposto) {
            $compostoNormalizado = mb_strtolower($this->removeAcentos($nomeComposto), 'UTF-8');
            
            if ($cidadeNormalizada === $compostoNormalizado) {
                return true;
            }
        }
        
        // PRIORIDADE 2: Busca exata por palavras individuais (apenas se não foi encontrado nos compostos)
        foreach ($palavrasIndividuais as $palavra) {
            $palavraNormalizada = mb_strtolower($this->removeAcentos($palavra), 'UTF-8');
            
            if ($cidadeNormalizada === $palavraNormalizada) {
                // Verifica se esta palavra não faz parte de um nome composto já encontrado
                $fazParteDeComposto = false;
                
                foreach ($nomesCompostos as $nomeComposto) {
                    $compostoNormalizado = mb_strtolower($this->removeAcentos($nomeComposto), 'UTF-8');
                    
                    if (strpos($compostoNormalizado, $palavraNormalizada) !== false) {
                        $fazParteDeComposto = true;
                        break;
                    }
                }
                
                // Só retorna true se a palavra não faz parte de um nome composto
                if (!$fazParteDeComposto) {
                    return true;
                }
            }
        }
        
        return false;
    }

    /**
     * Verifica se um estado (nome ou sigla) corresponde às palavras buscadas
     */
    private function isEstadoMatch($nomeEstado, $siglaEstado, $palavras)
    {
        $nomeNormalizado = mb_strtolower($this->removeAcentos($nomeEstado), 'UTF-8');
        $siglaNormalizada = mb_strtolower($siglaEstado, 'UTF-8');
        
        foreach ($palavras as $palavra) {
            $palavraNormalizada = mb_strtolower($this->removeAcentos($palavra), 'UTF-8');
            
            // Busca exata pela sigla
            if ($siglaNormalizada === $palavraNormalizada) {
                return true;
            }
            
            // Busca exata pelo nome completo do estado
            if ($nomeNormalizado === $palavraNormalizada) {
                return true;
            }
        }
        
        return false;
    }

    /**
     * Remove acentos de uma string
     */
    private function removeAcentos($string)
    {
        $acentos = [
            'À'=>'A', 'Á'=>'A', 'Â'=>'A', 'Ã'=>'A', 'Ä'=>'A', 'Å'=>'A',
            'à'=>'a', 'á'=>'a', 'â'=>'a', 'ã'=>'a', 'ä'=>'a', 'å'=>'a',
            'È'=>'E', 'É'=>'E', 'Ê'=>'E', 'Ë'=>'E',
            'è'=>'e', 'é'=>'e', 'ê'=>'e', 'ë'=>'e',
            'Ì'=>'I', 'Í'=>'I', 'Î'=>'I', 'Ï'=>'I',
            'ì'=>'i', 'í'=>'i', 'î'=>'i', 'ï'=>'i',
            'Ò'=>'O', 'Ó'=>'O', 'Ô'=>'O', 'Õ'=>'O', 'Ö'=>'O',
            'ò'=>'o', 'ó'=>'o', 'ô'=>'o', 'õ'=>'o', 'ö'=>'o',
            'Ù'=>'U', 'Ú'=>'U', 'Û'=>'U', 'Ü'=>'U',
            'ù'=>'u', 'ú'=>'u', 'û'=>'u', 'ü'=>'u',
            'Ç'=>'C', 'ç'=>'c', 'Ñ'=>'N', 'ñ'=>'n'
        ];
        
        return strtr($string, $acentos);
    }

    /**
     * Remove cidades duplicadas mantendo apenas uma ocorrência
     */
    private function removerDuplicatasCidades($cidades)
    {
        $cidadesUnicas = [];
        $chavesVistas = [];
        
        foreach ($cidades as $cidade) {
            $chave = $cidade['nome'] . '|' . $cidade['sigla'];
            
            if (!in_array($chave, $chavesVistas)) {
                $cidadesUnicas[] = $cidade;
                $chavesVistas[] = $chave;
            }
        }
        
        return $cidadesUnicas;
    }

    /**
     * Obtém todas as cidades de um estado específico
     */
    public function obterCidadesPorEstado($siglaEstado)
    {
        if (empty($this->dados) || empty($siglaEstado)) {
            return [];
        }

        $cidades = [];
        
        foreach ($this->dados as $registro) {
            if ($registro['SIGLA'] === strtoupper($siglaEstado)) {
                $cidades[] = [
                    'nome' => $registro['CIDADE'],
                    'estado' => $registro['ESTADO'],
                    'sigla' => $registro['SIGLA']
                ];
            }
        }

        // Ordena alfabeticamente
        usort($cidades, function($a, $b) {
            return strcmp($a['nome'], $b['nome']);
        });

        return $cidades;
    }

    /**
     * Obtém todos os estados únicos
     */
    public function obterTodosEstados()
    {
        if (empty($this->dados)) {
            return [];
        }

        $estados = [];
        
        foreach ($this->dados as $registro) {
            $sigla = $registro['SIGLA'];
            
            if (!isset($estados[$sigla])) {
                $estados[$sigla] = [
                    'nome' => $registro['ESTADO'],
                    'sigla' => $sigla,
                    'display' => $registro['ESTADO'] . ' (' . $sigla . ')'
                ];
            }
        }

        // Converte para array indexado e ordena
        $estadosArray = array_values($estados);
        usort($estadosArray, function($a, $b) {
            return strcmp($a['nome'], $b['nome']);
        });

        return $estadosArray;
    }

    /**
     * Obtém estatísticas dos dados carregados
     */
    public function obterEstatisticas()
    {
        if (empty($this->dados)) {
            return [
                'total_cidades' => 0,
                'total_estados' => 0,
                'carregado' => false
            ];
        }

        $estados = [];
        foreach ($this->dados as $registro) {
            $estados[$registro['SIGLA']] = true;
        }

        return [
            'total_cidades' => count($this->dados),
            'total_estados' => count($estados),
            'carregado' => true
        ];
    }

    /**
     * Verifica se uma string é uma cidade válida
     */
    public function isCidadeValida($nome)
    {
        if (empty($this->dados) || empty($nome)) {
            return false;
        }

        $nome = mb_strtolower(trim($nome), 'UTF-8');
        
        foreach ($this->dados as $registro) {
            if (mb_strtolower($registro['CIDADE'], 'UTF-8') === $nome) {
                return true;
            }
        }
        
        return false;
    }

    /**
     * Verifica se uma string é um estado válido (nome ou sigla)
     */
    public function isEstadoValido($nome)
    {
        if (empty($this->dados) || empty($nome)) {
            return false;
        }

        $nome = mb_strtolower(trim($nome), 'UTF-8');
        
        foreach ($this->dados as $registro) {
            $nomeEstado = mb_strtolower($registro['ESTADO'], 'UTF-8');
            $siglaEstado = mb_strtolower($registro['SIGLA'], 'UTF-8');
            
            if ($nomeEstado === $nome || $siglaEstado === $nome) {
                return true;
            }
        }
        
        return false;
    }
} 