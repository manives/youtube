<?php

namespace App\Services\Linguistica;

class PhoneticEngineService
{
    /**
     * Remove acentos e caracteres especiais gerando termo limpo (ASCII a-z).
     */
    public function limparTermo(string $termo): string
    {
        $minusculo = mb_strtolower(trim($termo), 'UTF-8');
        // Substituições específicas para caracteres como 'ç'
        $minusculo = str_replace('ç', 'c', $minusculo);
        $translit = iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $minusculo);
        return preg_replace('/[^a-z]/', '', $translit) ?? '';
    }

    /**
     * Extrai a rima perfeita (da vogal tônica até o fim, com equivalências sonoras da canção).
     */
    public function extrairRima(string $palavra): string
    {
        $p = mb_strtolower(trim($palavra), 'UTF-8');
        if (empty($p)) return '';

        // Se for locução ou expressão pluriverbal, a rima poética é ditada pela última palavra
        if (str_contains($p, ' ')) {
            $tokens = preg_split('/\s+/u', $p);
            $p = end($tokens);
        }

        // 1. Identificar a posição da vogal tônica
        $posTonica = $this->localizarVogalTonica($p);
        if ($posTonica === false || $posTonica < 0) {
            $posTonica = 0;
        }

        // Pedaço a partir da vogal tônica
        $rimaBruta = mb_substr($p, $posTonica, null, 'UTF-8');

        // 2. Aplicar equivalências fonéticas da canção popular
        return $this->converterFonemasRima($rimaBruta, $p);
    }

    /**
     * Extrai a rima por aproximação fonética (consoantes equivalentes / homorgânicas).
     * Permite rimas clássicas da canção como palácio e ginásio, massa e casa, vida e fita.
     */
    public function extrairRimaAproximada(string $palavra): string
    {
        $rima = $this->extrairRima($palavra);
        if (empty($rima)) return '';

        return $this->converterFonemasAproximados($rima);
    }

    /**
     * Agrupa consoantes em classes fonéticas homorgânicas / aproximadas:
     * - Sibilantes e fricativas dentais/alveolares: Z -> S (ginásio -> ASIO, palácio -> ASIO, casa -> ASA, massa -> ASA)
     * - Oclusivas dentais: D -> T (vida / fita, fado / pato)
     * - Oclusivas bilabiais: B -> P (baba / capa)
     * - Oclusivas velares: G -> C (droga / boca)
     * - Fricativas labiodentais: V -> F (chuva / trufa, novo / fofo)
     * - Fricativas palatais: J -> X (beijo / lixo)
     * - Nasais: M -> N (cama / cana)
     * - Líquidas em coda: L antes de consoante -> R (volta / porta)
     */
    public function converterFonemasAproximados(string $rima): string
    {
        $r = $rima;

        // 1. Sibilantes alveolares: Z -> S (casa/massa, ginásio/palácio, prazo/passo)
        $r = str_replace('Z', 'S', $r);

        // 2. Oclusivas dentais: D -> T (vida/fita, fado/pato)
        $r = str_replace('D', 'T', $r);

        // 3. Oclusivas bilabiais: B -> P (baba/capa, tubo/lupo)
        $r = str_replace('B', 'P', $r);

        // 4. Oclusivas velares: G antes de vogal -> C (droga/boca, toga/foca)
        $r = preg_replace('/G(?=[AOU])/u', 'C', $r);

        // 5. Fricativas labiodentais: V -> F (chuva/trufa, novo/fofo)
        $r = str_replace('V', 'F', $r);

        // 6. Fricativas palatais: J -> X (beijo/lixo)
        $r = str_replace('J', 'X', $r);

        // 7. Nasais intervocálicas: M -> N (cama/cana)
        $r = str_replace('M', 'N', $r);

        // 8. Líquidas em coda: L antes de consoante -> R (porta/volta, alma/arma)
        $r = preg_replace('/L(?=[BCDFGHJKLMNPQRSTVWXZ])/u', 'R', $r);

        return $r;
    }

    /**
     * Extrai a rima toante / asonante (esqueleto vocálico da sílaba tônica em diante).
     * Exemplo canônico da especificação: peito e vejo -> EI_O
     */
    public function extrairRimaToante(string $palavra): string
    {
        $p = mb_strtolower(trim($palavra), 'UTF-8');
        if (empty($p)) return '';

        // Se for locução ou expressão pluriverbal, a rima toante é ditada pela última palavra
        if (str_contains($p, ' ')) {
            $tokens = preg_split('/\s+/u', $p);
            $p = end($tokens);
        }

        $posTonica = $this->localizarVogalTonica($p);
        if ($posTonica === false || $posTonica < 0) {
            $posTonica = 0;
        }

        $trechoTonico = mb_substr($p, $posTonica, null, 'UTF-8');

        // Se terminar em -am átono, tratar como -ão
        if (preg_match('/am$/u', $p)) {
            $trechoTonico = preg_replace('/am$/u', 'ão', $trechoTonico);
        }

        // Converte ditongos populares e vogais tônicas equivalentes da canção
        // Na canção popular: e / ei são asonantes (ex: vejo e peito -> EI_O)
        // o / ou são asonantes (ex: choro e ouro -> OU_O / O_O)
        $len = mb_strlen($trechoTonico, 'UTF-8');
        $vogais = [];

        // Substituições de encontros vocálicos na rima toante
        $t = $trechoTonico;
        // Normaliza ão/am
        $t = preg_replace('/(ão|am)$/u', 'ÃO', $t);
        // Normaliza ditongos / vogais na sílaba tônica
        // Se a tônica começa com e/ei -> EI
        if (preg_match('/^(ei|e[jsczvfdpbmtnrgl])/u', $t)) {
            $t = preg_replace('/^e(?=[jsczvfdpbmtnrgl])/u', 'ei', $t);
        }

        $len = mb_strlen($t, 'UTF-8');
        for ($i = 0; $i < $len; $i++) {
            $c = mb_substr($t, $i, 1, 'UTF-8');
            $prox = ($i + 1 < $len) ? mb_substr($t, $i + 1, 1, 'UTF-8') : null;

            if ($c === 'Ã' && $prox === 'O') {
                $vogais[] = 'ÃO';
                $i++;
                continue;
            }

            if (in_array($c, ['a', 'á', 'à', 'â'])) {
                if ($prox === 'u') { $vogais[] = 'AU'; $i++; }
                elseif ($prox === 'i') { $vogais[] = 'AI'; $i++; }
                else { $vogais[] = 'A'; }
            } elseif (in_array($c, ['e', 'é', 'ê'])) {
                if ($prox === 'i') { $vogais[] = 'EI'; $i++; }
                elseif ($prox === 'u') { $vogais[] = 'EU'; $i++; }
                else { $vogais[] = (empty($vogais) && $c !== 'ê') ? 'EI' : 'E'; } // Na canção: e tônico pode soar como ei; pós-tônica é E simples (falasse -> A_E)
            } elseif (in_array($c, ['i', 'í'])) {
                if ($prox === 'u') { $vogais[] = 'IU'; $i++; }
                else { $vogais[] = 'I'; }
            } elseif (in_array($c, ['o', 'ó', 'ô'])) {
                if ($prox === 'u') { $vogais[] = 'OU'; $i++; }
                elseif ($prox === 'i') { $vogais[] = 'OI'; $i++; }
                else { $vogais[] = 'O'; }
            } elseif (in_array($c, ['u', 'ú'])) {
                if ($prox === 'i') { $vogais[] = 'UI'; $i++; }
                else { $vogais[] = 'U'; }
            } elseif ($c === 'ã') {
                if ($prox === 'o') { $vogais[] = 'ÃO'; $i++; }
                elseif ($prox === 'e') { $vogais[] = 'ÃE'; $i++; }
                else { $vogais[] = 'AN'; }
            } elseif ($c === 'õ') {
                if ($prox === 'e') { $vogais[] = 'ÕE'; $i++; }
                else { $vogais[] = 'ON'; }
            }
        }

        if (empty($vogais)) {
            return 'A';
        }

        return implode('_', $vogais);
    }

    /**
     * Conta a quantidade de sílabas poéticas/fonéticas da palavra ou de uma expressão inteira
     * (respeitando sinalefas/elisões e contagem até a última tônica).
     */
    public function contarSilabasPoeticas(string $termo): int
    {
        $trim = trim($termo);
        if (empty($trim)) return 0;

        if (str_contains($trim, ' ')) {
            $analise = $this->analisarVerso($trim);
            return max(1, $analise['silabas_metricas'] ?? 1);
        }

        $silabas = $this->separarSilabas($termo);
        return max(1, count($silabas));
    }

    /**
     * Analisa um verso lírico completo, aplicando sinalefas (elisões) e
     * contando até a última sílaba tônica do verso (escansão poética tradicional).
     */
    public function analisarVerso(string $verso): array
    {
        $versoTrim = trim($verso);
        if (empty($versoTrim)) {
            return [
                'verso' => $verso,
                'silabas_metricas' => 0,
                'palavras_count' => 0,
            ];
        }

        preg_match_all('/\b[\p{L}\p{M}\']+\b/u', $versoTrim, $matches);
        $palavras = $matches[0] ?? [];
        if (empty($palavras)) {
            return [
                'verso' => $verso,
                'silabas_metricas' => 0,
                'palavras_count' => 0,
            ];
        }

        $palavrasInfo = [];
        $totalSilabasGerais = 0;

        foreach ($palavras as $w) {
            $sils = $this->separarSilabas($w);
            $tonicaIdx = $this->identificarIndiceSilabaTonica($sils, $w);
            $palavrasInfo[] = [
                'palavra' => $w,
                'silabas' => $sils,
                'tonica_idx' => $tonicaIdx,
                'qtd' => count($sils)
            ];
            $totalSilabasGerais += count($sils);
        }

        // Sinalefas (fusão de vogais adjacentes entre palavras)
        $sinalefas = 0;
        for ($i = 0; $i < count($palavrasInfo) - 1; $i++) {
            $pAtual = $palavrasInfo[$i]['palavra'];
            $pProx = $palavrasInfo[$i + 1]['palavra'];

            $terminaVogal = preg_match('/[aeiouáéíóúâêôãõ][s]?$/ui', $pAtual);
            $comecaVogal = preg_match('/^[h]?[aeiouáéíóúâêôãõ]/ui', $pProx);

            if ($terminaVogal && $comecaVogal) {
                $sinalefas++;
            }
        }

        // Desconta sílabas após a tônica da última palavra
        $ultimaPalavra = end($palavrasInfo);
        $atonasFinais = count($ultimaPalavra['silabas']) - 1 - $ultimaPalavra['tonica_idx'];
        $atonasFinais = max(0, $atonasFinais);

        $silabasMetricas = max(1, $totalSilabasGerais - $sinalefas - $atonasFinais);

        return [
            'verso' => $verso,
            'silabas_metricas' => $silabasMetricas,
            'palavras_count' => count($palavras),
            'sinalefas' => $sinalefas,
            'atonas_descontadas' => $atonasFinais,
        ];
    }

    /**
     * Localiza a posição do caractere da vogal tônica na palavra.
     */
    public function localizarVogalTonica(string $p): int
    {
        $len = mb_strlen($p, 'UTF-8');
        if ($len <= 1) return 0;

        // 1. Procurar acento explícito
        for ($i = 0; $i < $len; $i++) {
            $c = mb_substr($p, $i, 1, 'UTF-8');
            if (in_array($c, ['á', 'à', 'ã', 'â', 'é', 'ê', 'í', 'ó', 'õ', 'ô', 'ú'])) {
                return $i;
            }
        }

        // 2. Regras naturais sem acento
        $silabas = $this->separarSilabas($p);
        $qtdSilabas = count($silabas);
        if ($qtdSilabas <= 1) {
            return $this->primeiraVogalPos($p);
        }

        $isOxitona = preg_match('/[rlzxiu]$/u', $p) ||
                     preg_match('/(is|us|im|um|ins|uns)$/u', $p);

        $silabaAlvoIndex = $isOxitona ? ($qtdSilabas - 1) : max(0, $qtdSilabas - 2);

        $posAcumulada = 0;
        for ($s = 0; $s < $silabaAlvoIndex; $s++) {
            $posAcumulada += mb_strlen($silabas[$s], 'UTF-8');
        }

        $silabaAlvo = $silabas[$silabaAlvoIndex];
        if ($isOxitona && preg_match('/[rlzx]$/u', $p)) {
            // Em oxítona terminada em consoante (ex: -ar, -iar, -uar, -al, -il, -az),
            // a vogal tônica é a última vogal antes da consoante final (ex: o-di-ar -> tônica no 'a' de -ar)
            $vogalNaSilaba = $this->ultimaVogalPos($silabaAlvo);
        } else {
            $vogalNaSilaba = $this->primeiraVogalPos($silabaAlvo);
        }

        return $posAcumulada + $vogalNaSilaba;
    }

    /**
     * Encontra a posição da última vogal na string.
     */
    protected function ultimaVogalPos(string $s): int
    {
        $len = mb_strlen($s, 'UTF-8');
        for ($i = $len - 1; $i >= 0; $i--) {
            $c = mb_substr($s, $i, 1, 'UTF-8');
            if (in_array($c, ['a', 'e', 'i', 'o', 'u', 'á', 'à', 'ã', 'â', 'é', 'ê', 'í', 'ó', 'õ', 'ô', 'ú'])) {
                return $i;
            }
        }
        return 0;
    }

    /**
     * Encontra a posição da primeira vogal na string.
     */
    protected function primeiraVogalPos(string $s): int
    {
        $len = mb_strlen($s, 'UTF-8');
        for ($i = 0; $i < $len; $i++) {
            $c = mb_substr($s, $i, 1, 'UTF-8');
            if (in_array($c, ['a', 'e', 'i', 'o', 'u', 'á', 'à', 'ã', 'â', 'é', 'ê', 'í', 'ó', 'õ', 'ô', 'ú'])) {
                return $i;
            }
        }
        return 0;
    }

    /**
     * Separação silábica fonética do português para canção e poesia.
     */
    public function separarSilabas(string $palavra): array
    {
        $p = mb_strtolower(trim($palavra), 'UTF-8');
        $p = preg_replace('/[^\p{L}\p{M}]/u', '', $p);
        if (empty($p)) return [];

        $vogais = 'aáàãâeéêiíoóõôuúü';
        $consoantes = 'bcçdfghjklmnpqrstvwxyz';

        $tokens = preg_split('//u', $p, -1, PREG_SPLIT_NO_EMPTY);
        $n = count($tokens);
        if ($n <= 2) return [$p];

        $silabas = [];
        $atual = '';

        for ($i = 0; $i < $n; $i++) {
            $atual .= $tokens[$i];
            $prox = $tokens[$i + 1] ?? null;
            $depois = $tokens[$i + 2] ?? null;

            if ($prox === null) {
                break;
            }

            $isVogalAtual = mb_strpos($vogais, $tokens[$i]) !== false;
            $isVogalProx = mb_strpos($vogais, $prox) !== false;
            $isVogalDepois = $depois !== null && mb_strpos($vogais, $depois) !== false;

            // Uma sílaba em português DEVE conter pelo menos uma vogal
            if (!preg_match('/[' . $vogais . ']/u', $atual)) {
                continue;
            }

            // 1. Dígrafos separáveis (rr, ss, sc, sç, xc)
            $par = $tokens[$i] . $prox;
            if (in_array($par, ['rr', 'ss', 'sc', 'sç', 'xc'])) {
                $silabas[] = $atual;
                $atual = '';
                continue;
            }

            // 2. Hiatos
            // 2a. Duas vogais abertas/médias (a, e, o) nunca formam ditongo oral: sempre se separam (ga-el, ta-el, ra-er, ja-ez, po-e-ta, te-a-tro, vo-ar, ca-os)
            // Nota: ditongos nasais como 'ão', 'ãe', 'õe' nunca se separam
            $parVogal = $tokens[$i] . $prox;
            $abertasMedias = ['a', 'á', 'à', 'â', 'e', 'é', 'ê', 'o', 'ó', 'ô'];
            if ($isVogalAtual && $isVogalProx && !in_array($parVogal, ['ão', 'ãe', 'õe']) && in_array($tokens[$i], $abertasMedias) && in_array($prox, $abertasMedias)) {
                $silabas[] = $atual;
                $atual = '';
                continue;
            }

            // 2b. Hiatos com acento na segunda vogal (sa-ú-de, pa-ís, ba-ú)
            if ($isVogalAtual && $isVogalProx && in_array($prox, ['í', 'ú'])) {
                $silabas[] = $atual;
                $atual = '';
                continue;
            }

            // 2c. Hiatos com i ou u em sílaba oxítona com r, z, l, m (ca-ir, sa-ir, ju-iz, ra-iz, ru-im)
            if ($isVogalAtual && $isVogalProx && in_array($prox, ['i', 'u']) && $depois !== null && in_array($depois, ['r', 'z', 'l', 'm', 'n'])) {
                $alem = $tokens[$i + 3] ?? null;
                if ($alem === null || mb_strpos($vogais, $alem) === false) {
                    $silabas[] = $atual;
                    $atual = '';
                    continue;
                }
            }

            // 2d. Hiatos verbais e oxítonos em -iar, -uar, -ior, -uor (o-di-ar, con-fi-ar, cri-ar, re-cu-ar, a-tu-ar, su-or, pi-or)
            if ($isVogalAtual && $isVogalProx && in_array($tokens[$i], ['i', 'u']) && in_array($prox, ['a', 'e', 'o']) && $depois === 'r') {
                $alem = $tokens[$i + 3] ?? null;
                if ($alem === null || mb_strpos($vogais, $alem) === false) {
                    $silabas[] = $atual;
                    $atual = '';
                    continue;
                }
            }

            // 3. V-C-V: quebra antes da consoante (ca-sa, a-mor, a-gu-çar, te-la)
            if ($isVogalAtual && !$isVogalProx && $isVogalDepois) {
                $silabas[] = $atual;
                $atual = '';
                continue;
            }

            // 4. Consoante pós-vocálica (coda: n, m, r, s, l, z) seguida de outra consoante e vogal
            // Ex: can-ção, can-tam, car-ta, por-ta, cus-to, pal-ma
            if (!$isVogalAtual && !$isVogalProx && $isVogalDepois) {
                $parCons = $tokens[$i] . $prox;
                $segundoInseparavel = in_array($prox, ['ch', 'lh', 'nh']);
                $encontroComRL = in_array($prox, ['b', 'c', 'd', 'f', 'g', 'p', 't', 'v']) && in_array($depois, ['r', 'l']);

                if (!$segundoInseparavel && !$encontroComRL) {
                    $silabas[] = $atual;
                    $atual = '';
                    continue;
                }
            }

            // 5. Encontro consonantal V-C-C-V onde a segunda consoante tem R ou L (ex: a-bril, pe-dra, li-vro)
            if ($isVogalAtual && !$isVogalProx && $depois !== null && !$isVogalDepois) {
                $alem = $tokens[$i + 3] ?? null;
                $isVogalAlem = $alem !== null && mb_strpos($vogais, $alem) !== false;
                if ($isVogalAlem) {
                    $comRL = in_array($prox, ['b', 'c', 'd', 'f', 'g', 'p', 't', 'v']) && in_array($depois, ['r', 'l']);
                    $parDigrafo = in_array($prox . $depois, ['ch', 'lh', 'nh', 'qu', 'gu']);
                    if ($comRL || $parDigrafo) {
                        $silabas[] = $atual;
                        $atual = '';
                        continue;
                    }
                }
            }
        }

        if (!empty($atual)) {
            if (empty($silabas)) {
                $silabas[] = $atual;
            } else {
                if (!preg_match('/[' . $vogais . ']/u', $atual)) {
                    $silabas[count($silabas) - 1] .= $atual;
                } else {
                    $silabas[] = $atual;
                }
            }
        }

        return $silabas;
    }

    /**
     * Identifica qual índice de sílaba é a tônica dentro da lista de sílabas.
     */
    protected function identificarIndiceSilabaTonica(array $silabas, string $palavraOriginal): int
    {
        $qtd = count($silabas);
        if ($qtd <= 1) return 0;

        foreach ($silabas as $idx => $s) {
            if (preg_match('/[áàãâéêíóõôú]/u', $s)) {
                return $idx;
            }
        }

        $p = mb_strtolower($palavraOriginal, 'UTF-8');
        $isOxitona = preg_match('/[rlzxiu]$/u', $p) ||
                     preg_match('/(is|us|im|um|ins|uns)$/u', $p);

        return $isOxitona ? ($qtd - 1) : max(0, $qtd - 2);
    }

    /**
     * Aplica equivalências fonéticas musicais ao segmento de rima.
     */
    protected function converterFonemasRima(string $rima, string $palavraCompleta): string
    {
        $r = $rima;

        // Formas verbais em -am unificadas a -ão
        if (preg_match('/am$/u', $palavraCompleta)) {
            $r = preg_replace('/am$/u', 'ão', $r);
        }

        // s intervocálico simples vira z (som de /z/ em casa, mesa, base)
        // Nota: apenas um 's' simples entre duas vogais tem som de z; 'ss' mantém som de s!
        $r = preg_replace('/([aeiouáéíóúâêôãõ])s([aeiouáéíóúâêôãõ])/u', '$1z$2', $r);

        // ç e c antes de e/i viram s
        $r = str_replace('ç', 's', $r);
        $r = preg_replace('/c(?=[eiéêí])/u', 's', $r);

        // g antes de e/i vira j (som de /ʒ/ em estágio, colégio, refúgio)
        $r = preg_replace('/g(?=[eiéêí])/u', 'j', $r);

        // ss, sc, sç, xc viram s (som de /s/ surdo em massa, falasse, amasse)
        $r = preg_replace('/(ss|sc|sç|xc)/u', 's', $r);

        // z final vira s
        $r = preg_replace('/z$/u', 's', $r);

        // x final vira s
        $r = preg_replace('/x$/u', 's', $r);

        // l final vira u
        $r = preg_replace('/([aeiouáéíóúâêôãõ])l$/u', '$1u', $r);

        $r = mb_strtoupper($r, 'UTF-8');

        $r = str_replace(['Á', 'À', 'Â'], 'A', $r);
        $r = str_replace(['É', 'Ê'], 'E', $r);
        $r = str_replace(['Í'], 'I', $r);
        $r = str_replace(['Ó', 'Ô'], 'O', $r);
        $r = str_replace(['Ú', 'Ü'], 'U', $r);

        return $r;
    }

    /**
     * Restaura a grafia normal de um texto que contenha separação silábica ou marcas poéticas.
     */
    public function restaurarGrafiaNormal(string $texto): string
    {
        if (empty($texto)) return '';
        $zwsp = "\u{200B}";
        $linhas = explode("\n", $texto);

        $resultado = array_map(function ($linha) use ($zwsp) {
            if (!str_contains($linha, '/') && !str_contains($linha, '_') && !str_contains($linha, $zwsp)) {
                $t = preg_replace('/\(([\p{L}\p{M}]+)\)/u', '$1', $linha);
                $t = str_replace(['‿', '·'], [' ', ''], $t);
                return preg_replace('/(?<=[\p{L}\p{M}])-(?=[\p{L}\p{M}])/u', '', $t);
            }

            $l = preg_replace('/\(([\p{L}\p{M}]+)\)/u', '$1', $linha);
            $l = str_replace(['‿', '·'], [' ', ''], $l);
            $l = str_replace('_', ' ', $l);
            $l = preg_replace('/(?<=[\p{L}\p{M}])-(?=[\p{L}\p{M}])/u', '', $l);

            $words = preg_split('/\s*\/\s*' . $zwsp . '|' . $zwsp . '/u', $l);
            $cleaned = array_map(function ($w) {
                return trim(preg_replace('/\s*\/\s*/u', '', $w));
            }, $words);

            return implode(' ', array_filter($cleaned, fn($w) => $w !== ''));
        }, $linhas);

        return implode("\n", $resultado);
    }

    /**
     * Converte um texto completo separando cada palavra em sílabas gramaticais com hífens.
     */
    public function separarTextoPorSilabas(string $texto): string
    {
        if (empty($texto)) return '';
        $limpo = $this->restaurarGrafiaNormal($texto);
        $linhas = explode("\n", $limpo);

        $resultado = array_map(function ($linha) {
            return preg_replace_callback('/[\p{L}\p{M}]+/u', function ($m) {
                $word = $m[0];
                $sils = $this->separarSilabas($word);
                if (empty($sils)) return $word;
                // Preservar maiúscula se original tiver
                if (mb_strtoupper(mb_substr($word, 0, 1, 'UTF-8'), 'UTF-8') === mb_substr($word, 0, 1, 'UTF-8') && !empty($sils[0])) {
                    $sils[0] = mb_strtoupper(mb_substr($sils[0], 0, 1, 'UTF-8'), 'UTF-8') . mb_substr($sils[0], 1, null, 'UTF-8');
                }
                return implode('-', $sils);
            }, $linha);
        }, $linhas);

        return implode("\n", $resultado);
    }

    /**
     * Converte um texto completo para sílabas poéticas no padrão clássico de escansão lírica:
     * - Delimitadas por ' / '
     * - Sinalefas (elisão intervocabular) ligadas com '_' (ex: la_a, a_a)
     * - Sílabas átonas pós-tônica finais entre parênteses: (co), (ta)
     * - Palavras oxítonas contadas até ao fim sem parênteses: mar
     * Exemplo canônico: 'ela aprende fácil a amar' -> 'E / la_a / pren / de / fá / cil / a_a / mar'
     */
    public function separarTextoPorSilabasPoeticas(string $texto): string
    {
        if (empty($texto)) return '';
        $limpo = $this->restaurarGrafiaNormal($texto);
        $linhas = explode("\n", $limpo);

        $zwsp = "\u{200B}";
        $vogais = 'aáàâãeéêiíoóôõuúü';

        $isVogal = function(string $c) use ($vogais): bool {
            return mb_strpos($vogais, mb_strtolower($c, 'UTF-8')) !== false;
        };

        $resultado = array_map(function ($linha) use ($zwsp, $isVogal) {
            $linhaTrim = trim($linha);
            if ($linhaTrim === '') return $linha;

            preg_match_all('/[\p{L}\p{M}]+|[^\p{L}\p{M}]+/u', $linha, $matches);
            $tokenMatches = $matches[0] ?? [];

            $words = [];
            foreach ($tokenMatches as $idx => $tok) {
                if (preg_match('/^[\p{L}\p{M}]+$/u', $tok)) {
                    $sils = $this->separarSilabas($tok);
                    $tonicaIdx = $this->identificarIndiceSilabaTonica($sils, $tok);

                    $words[] = [
                        'tokenIdx' => $idx,
                        'word' => $tok,
                        'origSils' => $sils,
                        'sils' => $sils,
                        'tonicaIdx' => $tonicaIdx,
                    ];
                }
            }

            if (empty($words)) return $linha;

            // Se a primeira palavra do verso inicia minúscula, capitaliza para escansão lírica
            if (!empty($words[0]['sils'][0])) {
                $firstChar = mb_strtoupper(mb_substr($words[0]['sils'][0], 0, 1, 'UTF-8'), 'UTF-8');
                $words[0]['sils'][0] = $firstChar . mb_substr($words[0]['sils'][0], 1, null, 'UTF-8');
            }

            $wordCount = count($words);
            $mergedWithNext = array_fill(0, $wordCount, false);
            $mergedSyllables = [];

            for ($i = 0; $i < $wordCount - 1; $i++) {
                $w1 = $words[$i];
                $w2 = $words[$i + 1];

                $entreTokens = '';
                for ($t = $w1['tokenIdx'] + 1; $t < $w2['tokenIdx']; $t++) {
                    $entreTokens .= $tokenMatches[$t];
                }

                if (preg_match('/[,;:.!?—–\-]/u', $entreTokens)) {
                    continue;
                }

                $lastSil = end($w1['sils']);
                $firstSil = $w2['sils'][0];

                $endsInVowel = $isVogal(mb_substr($lastSil, -1, 1, 'UTF-8'));
                $startsInVowel = $isVogal(mb_substr($firstSil, 0, 1, 'UTF-8')) ||
                    (mb_strtolower(mb_substr($firstSil, 0, 1, 'UTF-8'), 'UTF-8') === 'h' && $isVogal(mb_substr($firstSil, 1, 1, 'UTF-8')));

                if ($endsInVowel && $startsInVowel) {
                    $mergedWithNext[$i] = true;
                    $mergedSyllables[$i] = $lastSil . '_' . $firstSil;
                }
            }

            $poeticSyllables = [];
            $lastWordIdx = $wordCount - 1;

            for ($i = 0; $i < $wordCount; $i++) {
                $w = $words[$i];
                $isLastWord = ($i === $lastWordIdx);
                $tonicaIdxOriginal = $w['tonicaIdx'];

                $firstSilMerged = ($i > 0 && $mergedWithNext[$i - 1]);
                $lastSilMerged = $mergedWithNext[$i];

                $startSilIdx = $firstSilMerged ? 1 : 0;
                $endSilIdx = $lastSilMerged ? count($w['sils']) - 2 : count($w['sils']) - 1;

                if ($firstSilMerged) {
                    $mergedText = $mergedSyllables[$i - 1];
                    $prevWord = $words[$i - 1];
                    $prevWordMergedWithEarlier = ($i - 1 > 0 && $mergedWithNext[$i - 2]);
                    if ($i - 1 > 0 && count($prevWord['origSils']) === 1 && !$prevWordMergedWithEarlier) {
                        $mergedText = $zwsp . $mergedText;
                    }
                    $poeticSyllables[] = $mergedText;
                }

                for ($s = $startSilIdx; $s <= $endSilIdx; $s++) {
                    $sil = $w['sils'][$s];
                    if ($isLastWord && $s > $tonicaIdxOriginal) {
                        $sil = '(' . $sil . ')';
                    }
                    if ($s === 0 && $i > 0 && !$firstSilMerged) {
                        $sil = $zwsp . $sil;
                    }
                    $poeticSyllables[] = $sil;
                }
            }

            return implode(' / ', $poeticSyllables);
        }, $linhas);

        return implode("\n", $resultado);
    }
}
