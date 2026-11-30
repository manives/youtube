<?php

namespace App\Services\Linguistica;

class ExpressoesSeedData
{
    /**
     * Retorna acervo canônico de expressões idiomáticas, locuções, gírias e provérbios da língua portuguesa.
     * Referências: Mário Souto Maior, Fred Navarro, Dicionário de Locuções e Repertórios de Gírias Regionais.
     */
    public static function getSeedData(): array
    {
        return [
            // --- EXPRESSÕES TERMINADAS EM -ENTES / -ENTE ---
            [
                'expressao' => 'dar com a língua nos dentes',
                'significado' => 'Revelar um segredo, contar algo confidencial de maneira precipitada ou descuidada.',
                'exemplo_uso' => 'Ele prometeu guardar segredo sobre a festa surpresa, mas acabou dando com a língua nos dentes.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'de dentes quentes',
                'significado' => 'Na hora, de pronto, sem hesitação ou logo após comer uma refeição quente.',
                'exemplo_uso' => 'Chegou do almoço de dentes quentes e já foi direto trabalhar na composição.',
                'tipo' => 'locucao',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'bater os dentes',
                'significado' => 'Sentir muito frio ou estar com medo intenso a ponto de tremer.',
                'exemplo_uso' => 'O vento do inverno era tão cortante que o violeiro ficou batendo os dentes.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'armado até os dentes',
                'significado' => 'Estar extremamente bem preparado, protegido ou munido de todos os recursos necessários.',
                'exemplo_uso' => 'O sanfoneiro subiu ao palco armado até os dentes com seu melhor repertório.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'olho por olho, dente por dente',
                'significado' => 'Princípio da retaliação proporcional (Lei de Talião); vingança na mesma medida.',
                'exemplo_uso' => 'Naquele enredo de novela do sertão, a regra era olho por olho, dente por dente.',
                'tipo' => 'proverbio',
                'regiao' => 'Geral'
            ],

            // --- EXPRESSÕES TERMINADAS EM -EMPO / -ENTO ---
            [
                'expressao' => 'perder tempo',
                'significado' => 'Desperdiçar horas com coisas fúteis ou infrutíferas.',
                'exemplo_uso' => 'Não vamos perder tempo discutindo bobagens quando podemos compor uma grande canção.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'no calor do momento',
                'significado' => 'Agir por impulso ou emoção momentânea sem pensar nas consequências.',
                'exemplo_uso' => 'Ela disse aquelas palavras duras no calor do momento, mas depois se arrependeu.',
                'tipo' => 'locucao',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'ao mesmo tempo',
                'significado' => 'De forma simultânea, concomitantemente.',
                'exemplo_uso' => 'Ele conseguia tocar violão e cantar versos improvisados ao mesmo tempo.',
                'tipo' => 'locucao',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'contra o tempo',
                'significado' => 'Com muita pressa e urgência para cumprir um prazo apertado.',
                'exemplo_uso' => 'Os compositores correram contra o tempo para finalizar a guia antes da meia-noite.',
                'tipo' => 'locucao',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'dar tempo ao tempo',
                'significado' => 'Ter paciência e esperar as coisas se resolverem com o decorrer dos dias.',
                'exemplo_uso' => 'Quando o coração fica magoado, o melhor remédio é dar tempo ao tempo.',
                'tipo' => 'proverbio',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'jogar a favor do vento',
                'significado' => 'Aproveitar as oportunidades e seguir a direção mais favorável sem resistência.',
                'exemplo_uso' => 'O artista soube jogar a favor do vento e lançou o hit no auge do Carnaval.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],

            // --- EXPRESSÕES TERMINADAS EM -AR (INFINITIVOS / AÇÃO) ---
            [
                'expressao' => 'botar para quebrar',
                'significado' => 'Fazer algo com energia máxima, entusiasmo e grande impacto.',
                'exemplo_uso' => 'A banda entrou no palco e botou para quebrar com o novo forró.',
                'tipo' => 'giria',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'ficar a bangu',
                'significado' => 'Ficar desorganizado, sem direção ou entregue à própria sorte.',
                'exemplo_uso' => 'Não deixe a gravação ficar a bangu, organize o arranjo desde já.',
                'tipo' => 'giria',
                'regiao' => 'Nordeste'
            ],
            [
                'expressao' => 'comer água',
                'significado' => 'Ingerir bebidas alcoólicas, beber cerveja ou cachaça em comemoração.',
                'exemplo_uso' => 'No fim de semana a turma se reúne no barzinho para comer água e ouvir modão.',
                'tipo' => 'giria',
                'regiao' => 'Nordeste'
            ],
            [
                'expressao' => 'dar o nó',
                'significado' => 'Enganar alguém, dar um calote ou driblar uma situação difícil.',
                'exemplo_uso' => 'O malandro tentou dar o nó no produtor, mas não conseguiu.',
                'tipo' => 'giria',
                'regiao' => 'Nordeste'
            ],
            [
                'expressao' => 'de pernas para o ar',
                'significado' => 'Em estado de total desordem, confusão ou repouso descontraído.',
                'exemplo_uso' => 'Depois do festival musical, o estúdio ficou de pernas para o ar.',
                'tipo' => 'locucao',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'a torto e a direito',
                'significado' => 'Desmedidamente, sem critério, para todos os lados e sem parar.',
                'exemplo_uso' => 'A nova música estava tocando no rádio a torto e a direito.',
                'tipo' => 'locucao',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'dar o que falar',
                'significado' => 'Gerar polêmica, comentários, repercussão ou fofoca.',
                'exemplo_uso' => 'A parceria entre os dois cantores rivais deu muito o que falar nas redes sociais.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'pagar para ver',
                'significado' => 'Assumir o risco e apostar no desfecho para conferir o resultado com os próprios olhos.',
                'exemplo_uso' => 'Ninguém acreditava no sucesso da música romântica, mas ele pagou para ver.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'tirar o cavalinho da chuva',
                'significado' => 'Desistir de uma pretensão ou expectativa ilusória.',
                'exemplo_uso' => 'Pode ir tirando o cavalinho da chuva se pensa que vou perdoar essa traição.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'chover no molhado',
                'significado' => 'Insistir em algo óbvio ou repetir o que já foi dito sem acrescentar nada.',
                'exemplo_uso' => 'Falar que você tem talento é chover no molhado.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'matar a pau',
                'significado' => 'Realizar uma apresentação ou tarefa com maestria e perfeição.',
                'exemplo_uso' => 'O guitarrista fez um solo épico e matou a pau no festival.',
                'tipo' => 'giria',
                'regiao' => 'Sudeste'
            ],

            // --- EXPRESSÕES COM ANIMAIS E METÁFORAS POPULARES ---
            [
                'expressao' => 'pagar o pato',
                'significado' => 'Levar a culpa ou sofrer as consequências por um erro cometido por outros.',
                'exemplo_uso' => 'O assistente acabou pagando o pato pelas falhas técnicas do show.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'engolir sapo',
                'significado' => 'Suportar ofensas, injustiças ou desaforos em silêncio por necessidade.',
                'exemplo_uso' => 'No início da carreira de cantor, é preciso engolir sapo para conquistar espaço.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'pensar na morte da bezerra',
                'significado' => 'Ficar distraído, pensativo, sonhando acordado ou alheio à realidade.',
                'exemplo_uso' => 'O poeta estava sentado na varanda pensando na morte da bezerra enquanto criava versos.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'amarrar o burro',
                'significado' => 'Ficar teimoso, emburrado ou firmar residência/compromisso em definitivo.',
                'exemplo_uso' => 'Depois de rodar o Brasil fazendo turnê, ele amarrou o burro em Salvador.',
                'tipo' => 'idiomatica',
                'regiao' => 'Nordeste'
            ],
            [
                'expressao' => 'pisar na bola',
                'significado' => 'Cometer uma falha, mancada ou decepcionar alguém de confiança.',
                'exemplo_uso' => 'O empresário pisou na bola ao cancelar a apresentação sem aviso prévio.',
                'tipo' => 'giria',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'acabar em pizza',
                'significado' => 'Terminar sem punição nem consequências para os culpados.',
                'exemplo_uso' => 'Todos esperavam uma punição severa, mas o escândalo acabou em pizza.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'bater as botas',
                'significado' => 'Falecer, morrer.',
                'exemplo_uso' => 'O velho coronel bateu as botas deixando muitas histórias de valentia.',
                'tipo' => 'giria',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'fazer vista grossa',
                'significado' => 'Fingir que não vê uma irregularidade ou erro.',
                'exemplo_uso' => 'O fiscal fez vista grossa para que a serenata continuasse pela madrugada.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'segurar vela',
                'significado' => 'Ficar sobrando ou acompanhando um casal de namorados.',
                'exemplo_uso' => 'Não quero ir ao cinema com vocês dois para ficar segurando vela.',
                'tipo' => 'giria',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'trocar as bolas',
                'significado' => 'Confundir ideias, palavras, nomes ou acontecimentos.',
                'exemplo_uso' => 'Na hora de declamar o poema, o nervosismo fez o trovador trocar as bolas.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'bater na mesma tecla',
                'significado' => 'Insistir repetidamente no mesmo assunto ou argumento cansativo.',
                'exemplo_uso' => 'Não adianta bater na mesma tecla se ele já decidiu seguir carreira solo.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'lavar as mãos',
                'significado' => 'Isentar-se de responsabilidade sobre uma situação difícil (alusão a Pôncio Pilatos).',
                'exemplo_uso' => 'Eu dei o meu aviso sincero, agora lavo as mãos para o que acontecer.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'quebrar o galho',
                'significado' => 'Fazer um favor informal, improvisar uma solução ou resolver um contratempo.',
                'exemplo_uso' => 'Aquele violão emprestado quebrou o galho durante o ensaio acústico.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'falar pelos cotovelos',
                'significado' => 'Falar sem parar, ser extremamente prolixo ou comunicativo.',
                'exemplo_uso' => 'Quando ela sobe no palco para conversar com o público, fala pelos cotovelos.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'enfiar o pé na jaca',
                'significado' => 'Cometer excessos, perder a compostura ou exagerar na bebida ou na comida.',
                'exemplo_uso' => 'Depois do show com ingressos esgotados, a equipe enfiou o pé na jaca.',
                'tipo' => 'giria',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'dar água na boca',
                'significado' => 'Despertar grande desejo, apetite ou vontade.',
                'exemplo_uso' => 'Aquele cheirinho de comida caseira dá água na boca de qualquer um.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'tirar de letra',
                'significado' => 'Resolver um problema ou executar uma tarefa com extrema facilidade e elegância.',
                'exemplo_uso' => 'Ele é um mestre das rimas e tirou o improviso de letra.',
                'tipo' => 'giria',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'custar os olhos da cara',
                'significado' => 'Ser excessivamente caro, ter preço exorbitante.',
                'exemplo_uso' => 'Aquele microfone vintage de estúdio custou os olhos da cara.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'matar a cobra e mostrar o pau',
                'significado' => 'Provar de forma indiscutível o que foi afirmado, apresentar provas cabais.',
                'exemplo_uso' => 'Quem compõe de verdade mata a cobra e mostra o pau rimando na hora.',
                'tipo' => 'proverbio',
                'regiao' => 'Nordeste'
            ],
            [
                'expressao' => 'ver passarinho verde',
                'significado' => 'Estar excessivamente alegre, radiante ou apaixonado sem motivo aparente.',
                'exemplo_uso' => 'O cantor está sorrindo à toa hoje, parece até que viu passarinho verde.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'puxar a sardinha para a sua brasa',
                'significado' => 'Defender os próprios interesses, favorecer a si mesmo ou à sua causa.',
                'exemplo_uso' => 'Cada debatedor tentava puxar a sardinha para a sua brasa no júri musical.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'por amor da arte',
                'significado' => 'Fazer algo por vocação e paixão, sem visar ganhos materiais imediatos.',
                'exemplo_uso' => 'Ele canta nas praças públicas puramente por amor da arte.',
                'tipo' => 'locucao',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'abrir o jogo',
                'significado' => 'Falar a verdade abertamente, ser sincero e não ocultar intenções.',
                'exemplo_uso' => 'Chegou a hora de você abrir o jogo e admitir o que sente.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'fechar com chave de ouro',
                'significado' => 'Encerrar um evento, obra ou ciclo de maneira triunfal e memorável.',
                'exemplo_uso' => 'O dueto dos dois ícones fechou a gravação do DVD com chave de ouro.',
                'tipo' => 'locucao',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'de coração partido',
                'significado' => 'Em estado de profunda dor emocional, desilusão amorosa ou tristeza.',
                'exemplo_uso' => 'Ele escreveu as baladas mais belas de sua vida de coração partido.',
                'tipo' => 'locucao',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'com a mão no coração',
                'significado' => 'Falar ou agir com honestidade absoluta, sinceridade e sentimento puro.',
                'exemplo_uso' => 'Com a mão no coração, posso jurar que esta canção nasceu para você.',
                'tipo' => 'locucao',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'matar a saudade',
                'significado' => 'Reencontrar quem se ama, reviver momentos queridos para aliviar a falta sentida.',
                'exemplo_uso' => 'Voltou à sua terra natal nas férias para matar a saudade da família.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'vida de gado',
                'significado' => 'Vida árdua, de labuta contínua e sofrimento no sertão brasileiro.',
                'exemplo_uso' => 'A letra retrata a saga do vaqueiro nordestino e sua dura vida de gado.',
                'tipo' => 'locucao',
                'regiao' => 'Nordeste'
            ],
            [
                'expressao' => 'levar a vida',
                'significado' => 'Conduzir os dias com paciência, perseverança ou de forma conformada.',
                'exemplo_uso' => 'Apesar das dificuldades da estrada, o grupo segue levando a vida com alegria.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'fazer o que der na telha',
                'significado' => 'Agir por capricho, vontade repentina ou sem prestar contas a ninguém.',
                'exemplo_uso' => 'Nas férias de verão, o artista prefere fazer o que der na telha sem agenda.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'entrar pelo cano',
                'significado' => 'Se dar mal, sofrer prejuízo ou cair em uma enrascada.',
                'exemplo_uso' => 'Quem assina contrato sem ler a letra miúda acaba entrando pelo cano.',
                'tipo' => 'giria',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'dar nós em pingo d\'água',
                'significado' => 'Ter habilidade extrema para se esquivar de problemas ou ser astuto demais.',
                'exemplo_uso' => 'Aquele compositor é tão sagaz que é capaz de dar nós em pingo d\'água.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'fazer das tripas coração',
                'significado' => 'Fazer um esforço sobre-humano para superar limitações e alcançar um objetivo.',
                'exemplo_uso' => 'Fez das tripas coração para terminar a canção a tempo da inscrição no concurso.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'dar zebra',
                'significado' => 'Acontecer um resultado inesperado, imprevisível ou surpreendente.',
                'exemplo_uso' => 'A música independente deu zebra e desbancou todos os favoritos na premiação.',
                'tipo' => 'giria',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'ficar a ver navios',
                'significado' => 'Ficar desiludido, enganado ou esperando por algo que jamais aconteceu.',
                'exemplo_uso' => 'O patrocinador prometeu investir no álbum, mas deixou a banda a ver navios.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'jogar a toalha',
                'significado' => 'Reconhecer a derrota, desistir de lutar ou se dar por vencido.',
                'exemplo_uso' => 'Por mais difícil que pareça a batalha, um guerreiro nunca joga a toalha.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'sem eira nem beira',
                'significado' => 'Sem bens, sem posses, desabrigado ou desprovido de qualquer recurso.',
                'exemplo_uso' => 'Começou sua trajetória na capital sem eira nem beira, apenas com seu violão.',
                'tipo' => 'locucao',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'ao Deus-dará',
                'significado' => 'Abandonado, desamparado, entregue ao acaso sem cuidado de ninguém.',
                'exemplo_uso' => 'Não podemos deixar o patrimônio cultural do sertão jogado ao Deus-dará.',
                'tipo' => 'locucao',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'dormir no ponto',
                'significado' => 'Perder a oportunidade por desatenção, lentidão ou descuido.',
                'exemplo_uso' => 'O produtor dormiu no ponto e outro selo assinou com a cantora revelação.',
                'tipo' => 'giria',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'pisar em ovos',
                'significado' => 'Agir com cautela extrema para não melindrar ninguém ou agravar um conflito.',
                'exemplo_uso' => 'Durante a reunião de partilha de direitos autorais, todos pisavam em ovos.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'meter o bedelho',
                'significado' => 'Entrometer-se indevidamente em assuntos alheios.',
                'exemplo_uso' => 'Ninguém pediu sua opinião, então pare de meter o bedelho na composição dos outros.',
                'tipo' => 'giria',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'bater o martelo',
                'significado' => 'Tomar uma decisão irrevogável, fechar um acordo ou concluir negociação.',
                'exemplo_uso' => 'Depois de semanas de conversa, o empresário bateu o martelo sobre a data da turnê.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'falar cobras e lagartos',
                'significado' => 'Insultar, proferir muitas ofensas e falar mal de alguém com fúria.',
                'exemplo_uso' => 'Depois da separação da dupla sertaneja, um falou cobras e lagartos do outro.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'soltar os cachorros',
                'significado' => 'Reclamar asperamente, dar uma bronca furiosa ou descarregar a raiva.',
                'exemplo_uso' => 'O maestro soltou os cachorros nos músicos que chegaram atrasados ao ensaio geral.',
                'tipo' => 'giria',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'tirar a limpo',
                'significado' => 'Averiguar os fatos, esclarecer uma dúvida ou resolver um mal-entendido.',
                'exemplo_uso' => 'Eles se encontraram a sós para tirar a limpo aquela fofoca que abalou a amizade.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'dar panos para mangas',
                'significado' => 'Oferecer muito assunto para discussão, comentários ou desdobramentos.',
                'exemplo_uso' => 'Aquela declaração polêmica na entrevista ainda vai dar muito pano para mangas.',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'de grão em grão a galinha enche o papo',
                'significado' => 'Com paciência e pequenas conquistas diárias, atinge-se grandes metas.',
                'exemplo_uso' => 'Vá compondo uma canção por dia, pois de grão em grão a galinha enche o papo.',
                'tipo' => 'proverbio',
                'regiao' => 'Geral'
            ],
            [
                'expressao' => 'quem canta seus males espanta',
                'significado' => 'A música e o canto têm o poder de afastar tristezas e aliviar dores da alma.',
                'exemplo_uso' => 'Mesmo em tempos difíceis ele sorria com o violão, provando que quem canta seus males espanta.',
                'tipo' => 'proverbio',
                'regiao' => 'Geral'
            ]
        ];
    }
}
