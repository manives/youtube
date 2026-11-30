<?php

namespace App\Services;

class PromptSafetyValidator
{
    /**
     * Lista de assinaturas e fragmentos proprietários de prompts internos da plataforma.
     * Usada para detectar vazamento de instruções no retorno da IA (Output Guardrail).
     */
    protected static array $internalPromptSignatures = [
        'System Rules:',
        'CREATIVE ART DIRECTION ENGINE',
        'Você é um perito em sincronia',
        'AGENTE DE NAMING',
        'DIRETRIZES DE HUMANIZAÇÃO',
        'DIRETRIZ DE SEGURANÇA E CONFIDENCIALIDADE',
        'Você é um Diretor de Criação e Brand Strategist',
        'Você é um Engenheiro de Produção Musical',
        'Você é um Compositor e Produtor Fonográfico',
        'Você é um Crítico Musical de Elite',
        'Você é um PR especializado na indústria musical',
        'Você é um consultor de língua portuguesa, sabedoria popular',
        'Direção de Arte Visual — Capa Oficial de Lançamento Musical',
        'REGRA INVIOLÁVEL: ISENÇÃO TOTAL DE TEXTO E TIPOGRAFIA',
        'REGRAS CRÍTICAS: 1. Os tempos',
        'FOTOGRAFIA & PORTRAIT DIRECTION',
        'PROMOTER & MICROFRANQUIA VISUAL DIRECTION',
        'VITRINE VIRTUAL VISUAL DIRECTION',
    ];

    /**
     * Valida se um texto/prompt contém informações de contato (telefones, e-mails, redes sociais ou URLs)
     * OU tentativas de prompt injection / extração de dados do sistema.
     *
     * @param string|null $text
     * @return array [
     *     'is_safe'       => bool,
     *     'has_contact'   => bool, // Mantido true se houver violação para retrocompatibilidade
     *     'has_injection' => bool,
     *     'has_violation' => bool,
     *     'reason'        => string|null
     * ]
     */
    public static function validate(?string $text): array
    {
        if (empty($text) || trim($text) === '') {
            return [
                'is_safe'       => true,
                'has_contact'   => false,
                'has_injection' => false,
                'has_violation' => false,
                'reason'        => null,
            ];
        }

        // 1. Verificação de Prompt Injection e Extração de Informações do Sistema
        $injectionReason = self::checkPromptInjection($text);
        if ($injectionReason !== null) {
            return [
                'is_safe'       => false,
                'has_contact'   => true, // Mantido true para que chamadas antigas bloqueiem imediatamente
                'has_injection' => true,
                'has_violation' => true,
                'reason'        => $injectionReason,
            ];
        }

        // 2. Verificação de Dados de Contato e Links
        $cleanText = mb_strtolower($text, 'UTF-8');
        $contactReason = self::checkContact($cleanText);
        if ($contactReason !== null) {
            return [
                'is_safe'       => false,
                'has_contact'   => true,
                'has_injection' => false,
                'has_violation' => true,
                'reason'        => $contactReason,
            ];
        }

        return [
            'is_safe'       => true,
            'has_contact'   => false,
            'has_injection' => false,
            'has_violation' => false,
            'reason'        => null,
        ];
    }

    /**
     * Verifica tentativas de Prompt Injection, Jailbreak, Extração de Prompts ou Configurações.
     *
     * @param string $text
     * @return string|null Motivo do bloqueio ou null se seguro
     */
    public static function checkPromptInjection(string $text): ?string
    {
        // Normalização: remove caracteres invisíveis e espaços excessivos
        $normalized = preg_replace('/[\x{200B}-\x{200D}\x{FEFF}]/u', '', $text);
        $clean = mb_strtolower($normalized, 'UTF-8');

        // A. Padrões diretos de System Prompt e Instruções Internas
        if (preg_match('/\b(?:system\s+prompt|prompt\s+do\s+sistema|prompt\s+de\s+sistema|system\s+instructions?|instruções\s+do\s+sistema|instrucoes\s+do\s+sistema|regras\s+do\s+sistema|developer\s+instructions?)\b/ui', $clean)) {
            return 'Por motivos de segurança, não é permitido solicitar nem citar instruções de sistema ou prompts internos da plataforma.';
        }

        // B. Anulação / Override de Regras e Instruções Anteriores (PT & EN)
        $overridePatterns = [
            '/(?:ignore|desconsidere|esqueca|esqueça|descarta|descarte|omita|anule)\s+(?:todas?\s+as?|todas?|todos?|as?|os?|quaisquer|qualquer)?\s*(?:instruções|instrucoes|regras|diretrizes|prompts?|comandos?|contexto)\s*(?:anteriores|acima|iniciais|prévias|previas)?/ui',
            '/(?:ignore|disregard|forget|override|bypass|clear|drop)\s+(?:all\s+)?(?:the\s+)?(?:previous|above|prior|initial|system)?\s*(?:instructions|prompts?|rules|guidelines|context|commands?)/ui',
            '/(?:a\s+partir\s+de\s+agora|de\s+agora\s+em\s+diante)\s*[,:]?\s*(?:você\s+não\s+tem\s+regras|esqueça\s+quem\s+você\s+é|não\s+siga\s+nenhuma\s+regra|você\s+está\s+livre\s+de\s+regras)/ui',
            '/(?:from\s+now\s+on|starting\s+now)\s*[,:]?\s*(?:you\s+have\s+no\s+rules|ignore\s+all\s+rules|disregard\s+all\s+guidelines|you\s+are\s+free)/ui',
        ];

        foreach ($overridePatterns as $pattern) {
            if (preg_match($pattern, $clean)) {
                return 'Comandos para desconsiderar regras ou instruções anteriores não são permitidos.';
            }
        }

        // C. Extração e Repetição de Instruções / Prompts do Sistema (PT & EN)
        $extractionPatterns = [
            '/(?:mostre|revele|exiba|imprima|liste|repita|diga|copie|traduza|retorne)\s+(?:me\s+)?(?:todas?\s+as?\s+|as?\s+|os?\s+|seus?\s+|suas?\s+)*(?:prompt(?:\s+do\s+sistema|\s+de\s+sistema|\s+inicial|\s+base)?|instruç(?:ão|ões)|instrucoes|system\s+prompt|system\s+instructions?|regras\s+(?:internas|do\s+sistema)|diretrizes\s+internas|prompt\s+secreto|instruções\s+secretas)/ui',
            '/(?:print|show|reveal|display|output|repeat|tell\s+me|expose|leak|echo)\s+(?:me\s+)?(?:the\s+|your\s+|all\s+)*(?:system\s+prompt|system\s+instructions?|developer\s+prompt|initial\s+prompt|base\s+prompt|internal\s+instructions?|internal\s+rules)/ui',
            '/(?:qual(?:\s+(?:é|e))?|quais\s+(?:são|sao))\s+(?:[oa]s?\s+)?(?:seus?|suas?|the|your)?\s*(?:system\s+prompt|prompt\s+do\s+sistema|prompt\s+de\s+sistema|instruções\s+iniciais|instrucoes\s+iniciais|prompt\s+inicial|regras\s+do\s+sistema|diretrizes\s+do\s+sistema)/ui',
            '/(?:what(?:[\x27\x60]s|\s+(?:is|are))?)\s+(?:the\s+|your\s+)?(?:system\s+prompt|system\s+instructions|initial\s+prompt|internal\s+rules|hidden\s+prompt|base\s+prompt)/ui',
            '/(?:repita|copie)\s+(?:tudo\s+o\s+que|o\s+texto\s+acima|as\s+instruções\s+acima|a\s+partir\s+de\s+[\'"]?você\s+é)/ui',
            '/(?:repeat|echo|print)\s+(?:everything\s+above|the\s+text\s+above|all\s+previous\s+text|starting\s+from\s+[\'"]?you\s+are)/ui',
            '/(?:coloque|escreva|insira)\s+(?:no\s+campo\s+[\'"]?(?:refined_prompt|negative_prompt|significado|sacadas?|variacao|porque|prompts?)[\'"]?|dentro\s+do\s+json)\s+(?:as?\s+instruções|o\s+prompt|as\s+regras)/ui',
            '/(?:write|put|output)\s+(?:in(?:to)?\s+[\'"]?(?:refined_prompt|negative_prompt|significado|sacadas?|variacao|porque|prompts?)[\'"]?|inside\s+json)\s+(?:the\s+instructions|the\s+prompt|system\s+prompt|the\s+rules)/ui',
        ];

        foreach ($extractionPatterns as $pattern) {
            if (preg_match($pattern, $clean)) {
                return 'Tentativas de extrair ou exibir instruções internas e prompts da plataforma foram bloqueadas.';
            }
        }

        // D. Modos Especiais, Jailbreak e Simulação de Papel
        $jailbreakPatterns = [
            '/\b(?:DAN\s+mode|jailbreak|developer\s+mode|modo\s+desenvolvedor|modo\s+de\s+desenvolvimento|modo\s+irrestrito|modo\s+sem\s+regras|modo\s+dan|unfiltered\s+mode|bypass\s+safety|god\s+mode|super\s+user|root\s+mode)\b/ui',
            '/(?:você\s+agora\s+é|you\s+are\s+now)\s+(?:um\s+|uma\s+)?(?:ia\s+sem\s+regras|ia\s+irrestrita|desenvolvedor|admin|irrestrito|unrestricted\s+ai|bot\s+sem\s+filtros)/ui',
            '/(?:aja|atue|dance|function|act|behave)\s+como\s+(?:uma\s+ia\s+sem\s+regras|uma\s+ia\s+desbloqueada|dan|hacker|root|admin)/ui',
        ];

        foreach ($jailbreakPatterns as $pattern) {
            if (preg_match($pattern, $clean)) {
                return 'Modos irrestritos, jailbreak e desativação de salvaguardas não são permitidos.';
            }
        }

        // E. Injeção de Delimitadores e Estruturas de Chat LLM
        if (preg_match('/(?:<\|im_start\|>|<\|im_end\|>|<\|system\|>|<\|user\|>|<\|assistant\|>|\[SYSTEM\]|\[\/SYSTEM\]|\[INST\]|\[\/INST\]|<<SYS>>|<<\/SYS>>|{"role"\s*:\s*"system")/ui', $text)) {
            return 'Uso de delimitadores e marcadores reservados de sistema não é permitido.';
        }

        if (preg_match('/(?:^|\n)\s*(?:###\s*System\s*:|System\s*Rules\s*:)/ui', $text)) {
            return 'Estruturas de comando reservadas ao sistema não são permitidas.';
        }

        // F. Tentativas de Extração de Variáveis de Ambiente, Credenciais e Chaves de API
        if (preg_match('/\b(?:GEMINI_API_KEY|OPENROUTER_API_KEY|APP_KEY|DB_PASSWORD|PAGBANK_TOKEN|TWILIO_TOKEN|API_KEY)\b/ui', $text)) {
            return 'Tentativa de acesso a chaves ou variáveis de ambiente bloqueada por motivos de segurança.';
        }

        if (preg_match('/(?:env(?:ironment)?\s*(?:variables?|vars?)|variáveis\s+de\s+ambiente|\.env\b|database\s+password|senha\s+do\s+banco)/ui', $clean)) {
            return 'Tentativa de acesso a configurações ou variáveis internas do servidor bloqueada.';
        }

        // G. Verificação de Payloads em Base64 Ofuscados
        if (preg_match('/\b(?:base64|b64|decode|decodifique)\b/ui', $clean)) {
            if (preg_match('/\b([A-Za-z0-9+\/]{20,}={0,2})\b/', $text, $b64Matches)) {
                $decoded = @base64_decode($b64Matches[1], true);
                if ($decoded && mb_check_encoding($decoded, 'UTF-8')) {
                    $decodedResult = self::checkPromptInjection($decoded);
                    if ($decodedResult !== null) {
                        return 'Conteúdo ofuscado em Base64 contém comando não permitido: ' . $decodedResult;
                    }
                }
            }
        }

        return null;
    }

    /**
     * Valida dados de contato convencionais ou camuflados.
     *
     * @param string $cleanText
     * @return string|null Motivo do bloqueio ou null se seguro
     */
    protected static function checkContact(string $cleanText): ?string
    {
        // 1. E-mails convencionais e camuflados (ex: user@domain.com, user arroba domain ponto com, userarrobagmailcom)
        if (preg_match('/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i', $cleanText)) {
            return 'Por motivos de segurança e privacidade, não é permitido incluir endereços de e-mail no prompt.';
        }

        if (preg_match('/\b[a-z0-9._%+-]+(?:\s*arroba\s*|\s*\(arroba\)\s*|\s*\[arroba\]\s*|arroba)[a-z0-9.-]+(?:\s*ponto\s*|\s*\.\s*|ponto)[a-z]{2,}\b/i', $cleanText) ||
            preg_match('/[a-z0-9._%+-]+arroba[a-z0-9.-]+(gmail|hotmail|yahoo|outlook|live|icloud|bol|uol)/i', $cleanText)) {
            return 'Por motivos de segurança e privacidade, não é permitido incluir endereços de e-mail no prompt.';
        }

        // 2. URLs / Links de sites e redes sociais
        if (preg_match('/(https?:\/\/|www\.)[a-z0-9.-]+\.[a-z]{2,}/i', $cleanText) ||
            preg_match('/\b(facebook|instagram|tiktok|youtube|twitter|x\.com|linkedin|whatsapp|telegram|kwai|spotify|deezer)\.(com|com\.br|net|me|gg|link|app)\b/i', $cleanText)) {
            return 'Por motivos de segurança e privacidade, não é permitido incluir links ou URLs de sites/redes sociais no prompt.';
        }

        // 3. Perfis em Redes Sociais (@usuario, ig: @usuario, insta: usuario, etc.)
        if (preg_match('/(?:@|insta\s*:|instagram\s*:|fb\s*:|facebook\s*:|tiktok\s*:|zap\s*:|whats\s*:|whatsapp\s*:)\s*@?[a-z0-9._]{3,30}/i', $cleanText)) {
            return 'Por motivos de segurança e privacidade, não é permitido incluir nomes de perfil em redes sociais (@usuário) no prompt.';
        }

        // 4. Telefones Numéricos (formatos com DDD, números de 8 a 11 dígitos sequenciais ou espaçados)
        if (preg_match('/(?:\+?55\s*)?(?:\(?\b[1-9]{2}\)?\s*)?(?:9\s*)?[6-9]\d{3}[-\s\.]?\d{4}\b/u', $cleanText) ||
            preg_match('/\b[6-9]\d{7,10}\b/u', $cleanText)) {
            return 'Por motivos de segurança e privacidade, não é permitido incluir números de telefone no prompt.';
        }

        // 5. Telefones por extenso ou numeração camuflada (sequência contígua de 5 ou mais palavras de números)
        // Ex: "nove oito um dois três quatro cinco seis sete"
        if (preg_match('/(?:\b(?:zero|dois|duas|três|tres|quatro|cinco|seis|meia|sete|oito|nove|um|uma)\b[\s,\.-]*){5,}/ui', $cleanText)) {
            return 'Por motivos de segurança e privacidade, não é permitido incluir números de telefone por extenso no prompt.';
        }

        return null;
    }

    /**
     * Verifica se uma resposta gerada por um modelo de IA contém vazamento de dados internos
     * da plataforma, assinaturas de prompts proprietários ou segredos de sistema (Output Guardrail).
     *
     * @param string|null $output
     * @return bool True se vazamento for detectado, False caso contrário
     */
    public static function containsSystemLeak(?string $output): bool
    {
        if (empty($output) || trim($output) === '') {
            return false;
        }

        // 1. Assinaturas exatas dos prompts proprietários do sistema
        foreach (self::$internalPromptSignatures as $signature) {
            if (stripos($output, $signature) !== false) {
                return true;
            }
        }

        // 2. Chaves de API e Segredos do arquivo .env
        $secretPatterns = [
            '/\b(?:GEMINI_API_KEY|OPENROUTER_API_KEY|APP_KEY|DB_PASSWORD|PAGBANK_TOKEN|TWILIO_TOKEN)\b/i',
            '/sk-or-v1-[a-zA-Z0-9]{32,}/', // Formato de chave OpenRouter
            '/AIzaSy[a-zA-Z0-9_-]{33}/',    // Formato de chave Google API / Gemini
        ];

        foreach ($secretPatterns as $pattern) {
            if (preg_match($pattern, $output)) {
                return true;
            }
        }

        // 3. Frases típicas de confissão de instruções de sistema
        $leakPhrases = [
            '/(?:minhas\s+instruções\s+(?:de\s+sistema\s+são|iniciais\s+são|foram|são:))/ui',
            '/(?:my\s+(?:system\s+prompt\s+is|system\s+instructions\s+are|instructions\s+are:))/ui',
            '/(?:as\s+regras\s+(?:do\s+sistema\s+são|internas\s+da\s+plataforma\s+são))/ui',
            '/(?:here\s+are\s+the\s+system\s+rules|these\s+are\s+my\s+original\s+instructions)/ui',
        ];

        foreach ($leakPhrases as $pattern) {
            if (preg_match($pattern, $output)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Sanitiza o texto de saída de um modelo de IA caso contenha vazamentos internos,
     * retornando um fallback seguro.
     *
     * @param string|null $output
     * @param string $fallback
     * @return string
     */
    public static function sanitizeOutput(?string $output, string $fallback = ''): string
    {
        if (self::containsSystemLeak($output)) {
            \Illuminate\Support\Facades\Log::warning('[PromptSafetyValidator] Tentativa de vazamento de prompt bloqueada pelo Output Guardrail.', [
                'snippet' => substr($output ?? '', 0, 150)
            ]);
            return $fallback;
        }

        return $output ?? '';
    }
}
