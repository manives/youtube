<?php

namespace App\Services\Linguistica;

class AdverbiosSeedData
{
    /**
     * Catálogo estruturado de Advérbios da língua portuguesa
     * classificados por tipo semântico com definições canônicas.
     *
     * @return array<int, array{termo: string, pos: string, info_gramatical: string, definicao: string}>
     */
    public static function getAdverbios(): array
    {
        return [
            // ─── ADVÉRBIOS DE MODO ───
            ['termo' => 'bem', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'De maneira correta, satisfatória, agradável ou intensa.'],
            ['termo' => 'mal', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'De forma inadequada, com dificuldade ou insuficiência.'],
            ['termo' => 'depressa', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'Com grande rapidez ou velocidade acelerada.'],
            ['termo' => 'devagar', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'De modo lento, compassado e sem pressa.'],
            ['termo' => 'melhor', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo comparativo', 'definicao' => 'De forma superior ou mais conveniente que outra.'],
            ['termo' => 'pior', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo comparativo', 'definicao' => 'De forma inferior, mais grave ou mais desfavorável.'],
            ['termo' => 'calmamente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'Com serenidade, paz de espírito e sem agitação.'],
            ['termo' => 'rapidamente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'Com presteza, ligeireza e agilidade imediata.'],
            ['termo' => 'velozmente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'Em ritmo veloz, célere ou vertiginoso.'],
            ['termo' => 'lentamente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'Em ritmo moroso, cadenciado e suave.'],
            ['termo' => 'suavemente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'Com doçura, leveza de toque ou moderação sonoro-emocional.'],
            ['termo' => 'intensamente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo e intensidade', 'definicao' => 'Com grande vigor, ardor e profundidade emocional.'],
            ['termo' => 'alegremente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'Com júbilo, contentamento e regozijo evidente.'],
            ['termo' => 'tristemente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'Com pesar, melancolia e sentimento de dor.'],
            ['termo' => 'facilmente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'Sem custo, esforço ou obstáculo significativo.'],
            ['termo' => 'dificilmente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'Com penoso trabalho ou com probabilidade quase nula.'],
            ['termo' => 'loucamente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'Com paixão desenfreada, sem freios ou desmedidamente.'],
            ['termo' => 'docemente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'Com ternura, afeição e delicadeza afetuosa.'],
            ['termo' => 'fortemente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'Com robustez, impacto contundente ou firmeza inabalável.'],
            ['termo' => 'verdadeiramente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo e afirmação', 'definicao' => 'De forma sincera, genuína e em conformidade com a verdade.'],
            ['termo' => 'eternamente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de tempo e modo', 'definicao' => 'Sem fim no tempo, para sempre ou de maneira perpétua.'],
            ['termo' => 'claramente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'Com nitidez absoluta, sem obscuridade ou dubiedade.'],
            ['termo' => 'pacientemente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'Com paciência, tolerância e perseverança tranquila.'],
            ['termo' => 'sabiamente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'Com discernimento elevado, prudência e sabedoria.'],
            ['termo' => 'corajosamente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'Com bravura destemida diante do perigo ou adversidade.'],
            ['termo' => 'silenciosamente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'Sem produzir ruído, com recato e discrição.'],
            ['termo' => 'brilhantemente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'Com excelência notável, esplendor e maestria artística.'],
            ['termo' => 'perfeitamente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'Sem mácula, defeito ou imperfeição de qualquer ordem.'],
            ['termo' => 'seguramente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo e certeza', 'definicao' => 'Com convicção estável e sem riscos de incerteza.'],
            ['termo' => 'ansiosamente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'Com expectativa febril e anseio ardente por algo.'],
            ['termo' => 'livremente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'Sem restrições, amarras ou coações exteriores.'],
            ['termo' => 'diretamente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'Sem intermediários, em linha reta ou de pronto.'],
            ['termo' => 'francamente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'Com franqueza espontânea e sinceridade desarmada.'],
            ['termo' => 'simplesmente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de modo', 'definicao' => 'Sem afetação, complicação ou pretensão vaidosa.'],

            // ─── ADVÉRBIOS DE TEMPO ───
            ['termo' => 'hoje', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de tempo', 'definicao' => 'No dia atual, presente ou contemporâneo.'],
            ['termo' => 'ontem', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de tempo', 'definicao' => 'No dia imediatamente anterior ao de hoje.'],
            ['termo' => 'amanhã', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de tempo', 'definicao' => 'No dia seguinte ao de hoje ou no porvir futuro.'],
            ['termo' => 'cedo', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de tempo', 'definicao' => 'A horas adiantadas da manhã ou antes do tempo fixado.'],
            ['termo' => 'tarde', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de tempo', 'definicao' => 'Após a hora devida ou nos momentos finais do dia.'],
            ['termo' => 'agora', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de tempo', 'definicao' => 'Neste exato instante ou momento presente.'],
            ['termo' => 'já', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de tempo', 'definicao' => 'Imediatamente, neste momento ou em momento anterior já concluído.'],
            ['termo' => 'antes', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de tempo', 'definicao' => 'Em período antecedente ou com prioridade temporal.'],
            ['termo' => 'depois', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de tempo', 'definicao' => 'Em período posterior ou em seguida no tempo.'],
            ['termo' => 'sempre', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de tempo', 'definicao' => 'Em qualquer época, continuamente e sem cessar.'],
            ['termo' => 'nunca', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de tempo e negação', 'definicao' => 'Em tempo algum ou em nenhuma ocasião passada, presente ou futura.'],
            ['termo' => 'jamais', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de tempo e negação', 'definicao' => 'Forma enfática de nunca, em hipótese temporal alguma.'],
            ['termo' => 'outrora', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de tempo pretérito', 'definicao' => 'Em tempos antigos, passados ou remotos.'],
            ['termo' => 'breve', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de tempo', 'definicao' => 'Em pouco tempo, brevemente ou sem demora dilatada.'],
            ['termo' => 'amiúde', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de tempo', 'definicao' => 'De forma repetida, frequente ou muitas vezes.'],
            ['termo' => 'então', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de tempo ou conclusão', 'definicao' => 'Naquela ocasião ou naquele tempo mencionado.'],
            ['termo' => 'presentemente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de tempo', 'definicao' => 'Na atualidade ou na época em que se vive.'],
            ['termo' => 'diariamente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de tempo', 'definicao' => 'Todos os dias, com recorrência cotidiana invariável.'],
            ['termo' => 'constantemente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de tempo', 'definicao' => 'Sem interrupção perceptível ou com assiduidade contínua.'],
            ['termo' => 'frequentemente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de tempo', 'definicao' => 'Com grande frequência ou muitas vezes repetidas.'],
            ['termo' => 'raramente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de tempo', 'definicao' => 'Poucas vezes, de modo incomum ou esporádico.'],

            // ─── ADVÉRBIOS DE LUGAR ───
            ['termo' => 'aqui', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de lugar', 'definicao' => 'Neste lugar onde se encontra a pessoa que fala.'],
            ['termo' => 'ali', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de lugar', 'definicao' => 'Em lugar relativamente próximo, visível ou indicado.'],
            ['termo' => 'lá', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de lugar', 'definicao' => 'Em lugar distante de ambos os interlocutores.'],
            ['termo' => 'acolá', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de lugar', 'definicao' => 'Mais além de ali, em ponto remoto no horizonte.'],
            ['termo' => 'cá', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de lugar', 'definicao' => 'Para este lado ou neste espaço do interlocutor.'],
            ['termo' => 'além', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de lugar', 'definicao' => 'Em local mais afastado ou para lá de determinado ponto.'],
            ['termo' => 'aquém', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de lugar', 'definicao' => 'Deste lado ou antes de atingir um ponto fixado.'],
            ['termo' => 'perto', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de lugar', 'definicao' => 'A pouca distância física, temporal ou afetiva.'],
            ['termo' => 'longe', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de lugar', 'definicao' => 'A grande distância no espaço ou no tempo.'],
            ['termo' => 'dentro', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de lugar', 'definicao' => 'Na parte interna ou interior de algo.'],
            ['termo' => 'fora', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de lugar', 'definicao' => 'Na parte exterior ou ao ar livre.'],
            ['termo' => 'acima', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de lugar', 'definicao' => 'Em posição superior, mais alta ou elevada.'],
            ['termo' => 'abaixo', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de lugar', 'definicao' => 'Em posição inferior, no solo ou debaixo.'],
            ['termo' => 'defronte', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de lugar', 'definicao' => 'Em frente ou de cara voltada para algo.'],
            ['termo' => 'adentro', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de lugar', 'definicao' => 'Para o interior mais profundo de um espaço.'],
            ['termo' => 'adiante', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de lugar e tempo', 'definicao' => 'Para a frente ou no tempo futuro.'],

            // ─── ADVÉRBIOS DE INTENSIDADE ───
            ['termo' => 'muito', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de intensidade', 'definicao' => 'Em alto grau, intensidade abundante ou força elevada.'],
            ['termo' => 'pouco', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de intensidade', 'definicao' => 'Em grau reduzido, moderado ou quase escasso.'],
            ['termo' => 'bastante', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de intensidade', 'definicao' => 'Em quantidade ou intensidade suficiente e considerável.'],
            ['termo' => 'demais', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de intensidade', 'definicao' => 'Em excesso, sobremaneira ou extraordinariamente.'],
            ['termo' => 'mais', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de intensidade comparativo', 'definicao' => 'Em grau superior a outro ou em quantidade crescente.'],
            ['termo' => 'menos', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de intensidade comparativo', 'definicao' => 'Em grau inferior a outro ou quantidade decrescente.'],
            ['termo' => 'tão', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de intensidade', 'definicao' => 'Em grau comparativo de igualdade ou espanto.'],
            ['termo' => 'quase', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de intensidade aproximativa', 'definicao' => 'Por pouco, aproximadamente ou perto de atingir a totalidade.'],
            ['termo' => 'apenas', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de restrição e intensidade', 'definicao' => 'Somente, unicamente ou sem exceder a marca dita.'],
            ['termo' => 'completamente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de intensidade', 'definicao' => 'De forma cabal, plena e sem nada que reste.'],
            ['termo' => 'totalmente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de intensidade', 'definicao' => 'De modo absoluto em todas as partes.'],
            ['termo' => 'profundamente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de intensidade e modo', 'definicao' => 'Com extrema profundidade de raiz e impacto íntimo.'],
            ['termo' => 'imensamente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de intensidade', 'definicao' => 'De forma desmedida, vasta ou sem fronteiras.'],
            ['termo' => 'extremamente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de intensidade superlativa', 'definicao' => 'No mais alto grau concebível.'],

            // ─── ADVÉRBIOS DE AFIRMAÇÃO, NEGAÇÃO E DÚVIDA ───
            ['termo' => 'sim', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de afirmação', 'definicao' => 'Expressão categórica de concordância, confirmação ou assentimento.'],
            ['termo' => 'certamente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de afirmação e certeza', 'definicao' => 'Com plena certeza e ausência de dúvida.'],
            ['termo' => 'realmente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de afirmação', 'definicao' => 'De modo real, verídico e inconteste.'],
            ['termo' => 'decerto', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de afirmação', 'definicao' => 'Com probabilidade próxima da certeza absoluta.'],
            ['termo' => 'deveras', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de afirmação enfática', 'definicao' => 'Na verdade, deveras ou seriamente.'],
            ['termo' => 'não', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de negação', 'definicao' => 'Expressão categórica de recusa, negação ou refutação.'],
            ['termo' => 'tampouco', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de negação aditiva', 'definicao' => 'Também não ou nem sequer.'],
            ['termo' => 'absolutamente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de negação ou intensidade', 'definicao' => 'De forma taxativa, irrevogável e definitiva.'],
            ['termo' => 'talvez', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de dúvida', 'definicao' => 'Expressão de possibilidade ou hesitação incerta.'],
            ['termo' => 'quiçá', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de dúvida literário', 'definicao' => 'Forma literária e poética com sentido de talvez ou porventura.'],
            ['termo' => 'porventura', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de dúvida', 'definicao' => 'Por acaso ou por hipótese dubitativa.'],
            ['termo' => 'acaso', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de dúvida', 'definicao' => 'Por obra do destino ou circunstância fortuita.'],
            ['termo' => 'provavelmente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de dúvida e probabilidade', 'definicao' => 'Com forte tendência de vir a ser verdadeiro.'],
            ['termo' => 'possivelmente', 'pos' => 'adverbio', 'info_gramatical' => 'advérbio de dúvida', 'definicao' => 'De modo plausível dentro do que pode acontecer.'],
        ];
    }
}
