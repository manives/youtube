<?php

namespace App\Services\Linguistica;

class VerbConjugationService
{
    /**
     * Conjugações completas de verbos irregulares fundamentais da língua portuguesa.
     */
    protected static array $irregulares = [
        'ser' => [
            'indicativo' => [
                'presente' => ['sou', 'és', 'é', 'somos', 'sois', 'são'],
                'preterito_perfeito' => ['fui', 'foste', 'foi', 'fomos', 'fostes', 'foram'],
                'preterito_imperfeito' => ['era', 'eras', 'era', 'éramos', 'éreis', 'eram'],
                'preterito_mais_que_perfeito' => ['fora', 'foras', 'fora', 'fôramos', 'fôreis', 'foram'],
                'futuro_presente' => ['serei', 'serás', 'será', 'seremos', 'sereis', 'serão'],
                'futuro_preterito' => ['seria', 'serias', 'seria', 'seríamos', 'seríeis', 'seriam'],
            ],
            'subjuntivo' => [
                'presente' => ['seja', 'sejas', 'seja', 'sejamos', 'sejais', 'sejam'],
                'preterito_imperfeito' => ['fosse', 'fosses', 'fosse', 'fôssemos', 'fôsseis', 'fossem'],
                'futuro' => ['for', 'fores', 'for', 'formos', 'fordes', 'forem'],
            ],
            'imperativo' => [
                'afirmativo' => ['sê tu', 'seja você', 'sejamos nós', 'sede vós', 'sejam vocês'],
                'negativo' => ['não sejas tu', 'não seja você', 'não sejamos nós', 'não sejais vós', 'não sejam vocês'],
            ],
            'nominais' => [
                'infinitivo' => 'ser',
                'gerundio' => 'sendo',
                'participio' => 'sido',
            ]
        ],
        'estar' => [
            'indicativo' => [
                'presente' => ['estou', 'estás', 'está', 'estamos', 'estais', 'estão'],
                'preterito_perfeito' => ['estive', 'estiveste', 'esteve', 'estivemos', 'estivestes', 'estiveram'],
                'preterito_imperfeito' => ['estava', 'estavas', 'estava', 'estávamos', 'estáveis', 'estavam'],
                'preterito_mais_que_perfeito' => ['estivera', 'estiveras', 'estivera', 'estivéramos', 'estivéreis', 'estiveram'],
                'futuro_presente' => ['estarei', 'estarás', 'estará', 'estaremos', 'estareis', 'estarão'],
                'futuro_preterito' => ['estaria', 'estarias', 'estaria', 'estaríamos', 'estaríeis', 'estariam'],
            ],
            'subjuntivo' => [
                'presente' => ['esteja', 'estejas', 'esteja', 'estejamos', 'estejais', 'estejam'],
                'preterito_imperfeito' => ['estivesse', 'estivesses', 'estivesse', 'estivéssemos', 'estivésseis', 'estivessem'],
                'futuro' => ['estiver', 'estiveres', 'estiver', 'estivermos', 'estiverdes', 'estiverem'],
            ],
            'imperativo' => [
                'afirmativo' => ['está tu', 'esteja você', 'estejamos nós', 'estai vós', 'estejam vocês'],
                'negativo' => ['não estejas tu', 'não esteja você', 'não estejamos nós', 'não estejais vós', 'não estejam vocês'],
            ],
            'nominais' => [
                'infinitivo' => 'estar',
                'gerundio' => 'estando',
                'participio' => 'estado',
            ]
        ],
        'ter' => [
            'indicativo' => [
                'presente' => ['tenho', 'tens', 'tem', 'temos', 'tendes', 'têm'],
                'preterito_perfeito' => ['tive', 'tiveste', 'teve', 'tivemos', 'tivestes', 'tiveram'],
                'preterito_imperfeito' => ['tinha', 'tinhas', 'tinha', 'tínhamos', 'tínheis', 'tinham'],
                'preterito_mais_que_perfeito' => ['tivera', 'tiveras', 'tivera', 'tivéramos', 'tivéreis', 'tiveram'],
                'futuro_presente' => ['terei', 'terás', 'terá', 'teremos', 'tereis', 'terão'],
                'futuro_preterito' => ['teria', 'terias', 'teria', 'teríamos', 'teríeis', 'teriam'],
            ],
            'subjuntivo' => [
                'presente' => ['tenha', 'tenhas', 'tenha', 'tenhamos', 'tenhais', 'tenham'],
                'preterito_imperfeito' => ['tivesse', 'tivesses', 'tivesse', 'tivéssemos', 'tivésseis', 'tivessem'],
                'futuro' => ['tiver', 'tiveres', 'tiver', 'tivermos', 'tiverdes', 'tiverem'],
            ],
            'imperativo' => [
                'afirmativo' => ['tem tu', 'tenha você', 'tenhamos nós', 'tende vós', 'tenham vocês'],
                'negativo' => ['não tenhas tu', 'não tenha você', 'não tenhamos nós', 'não tenhais vós', 'não tenham vocês'],
            ],
            'nominais' => [
                'infinitivo' => 'ter',
                'gerundio' => 'tendo',
                'participio' => 'tido',
            ]
        ],
        'ir' => [
            'indicativo' => [
                'presente' => ['vou', 'vais', 'vai', 'vamos', 'ides', 'vão'],
                'preterito_perfeito' => ['fui', 'foste', 'foi', 'fomos', 'fostes', 'foram'],
                'preterito_imperfeito' => ['ia', 'ias', 'ia', 'íamos', 'íeis', 'iam'],
                'preterito_mais_que_perfeito' => ['fora', 'foras', 'fora', 'fôramos', 'fôreis', 'foram'],
                'futuro_presente' => ['irei', 'irás', 'irá', 'iremos', 'ireis', 'irão'],
                'futuro_preterito' => ['iria', 'irias', 'iria', 'iríamos', 'iríeis', 'iriam'],
            ],
            'subjuntivo' => [
                'presente' => ['vá', 'vás', 'vá', 'vamos', 'vades', 'vão'],
                'preterito_imperfeito' => ['fosse', 'fosses', 'fosse', 'fôssemos', 'fôsseis', 'fossem'],
                'futuro' => ['for', 'fores', 'for', 'formos', 'fordes', 'forem'],
            ],
            'imperativo' => [
                'afirmativo' => ['vai tu', 'vá você', 'vamos nós', 'ide vós', 'vão vocês'],
                'negativo' => ['não vás tu', 'não vá você', 'não vamos nós', 'não vades vós', 'não vão vocês'],
            ],
            'nominais' => [
                'infinitivo' => 'ir',
                'gerundio' => 'indo',
                'participio' => 'ido',
            ]
        ],
        'haver' => [
            'indicativo' => [
                'presente' => ['hei', 'hás', 'há', 'havemos', 'haveis', 'hão'],
                'preterito_perfeito' => ['houve', 'houveste', 'houve', 'houvemos', 'houvestes', 'houveram'],
                'preterito_imperfeito' => ['havia', 'havias', 'havia', 'havíamos', 'havíeis', 'haviam'],
                'preterito_mais_que_perfeito' => ['houvera', 'houveras', 'houvera', 'houvéramos', 'houvéreis', 'houveram'],
                'futuro_presente' => ['haverei', 'haverás', 'haverá', 'haveremos', 'havereis', 'haverão'],
                'futuro_preterito' => ['haveria', 'haverias', 'haveria', 'haveríamos', 'haveríeis', 'haveriam'],
            ],
            'subjuntivo' => [
                'presente' => ['haja', 'hajas', 'haja', 'hajamos', 'hajais', 'hajam'],
                'preterito_imperfeito' => ['houvesse', 'houvesses', 'houvesse', 'houvéssemos', 'houvésseis', 'houvessem'],
                'futuro' => ['houver', 'houveres', 'houver', 'houvermos', 'houverdes', 'houverem'],
            ],
            'imperativo' => [
                'afirmativo' => ['há tu', 'haja você', 'hajamos nós', 'havei vós', 'hajam vocês'],
                'negativo' => ['não hajas tu', 'não haja você', 'não hajamos nós', 'não hajais vós', 'não hajam vocês'],
            ],
            'nominais' => [
                'infinitivo' => 'haver',
                'gerundio' => 'havendo',
                'participio' => 'havido',
            ]
        ],
        'fazer' => [
            'indicativo' => [
                'presente' => ['faço', 'fazes', 'faz', 'fazemos', 'fazeis', 'fazem'],
                'preterito_perfeito' => ['fiz', 'fizeste', 'fez', 'fizemos', 'fizestes', 'fizeram'],
                'preterito_imperfeito' => ['fazia', 'fazias', 'fazia', 'fazíamos', 'fazíeis', 'faziam'],
                'preterito_mais_que_perfeito' => ['fizera', 'fizeras', 'fizera', 'fizéramos', 'fizéreis', 'fizeram'],
                'futuro_presente' => ['farei', 'farás', 'fará', 'faremos', 'fareis', 'farão'],
                'futuro_preterito' => ['faria', 'farias', 'faria', 'faríamos', 'faríeis', 'fariam'],
            ],
            'subjuntivo' => [
                'presente' => ['faça', 'faças', 'faça', 'façamos', 'façais', 'façam'],
                'preterito_imperfeito' => ['fizesse', 'fizesses', 'fizesse', 'fizéssemos', 'fizésseis', 'fizessem'],
                'futuro' => ['fizer', 'fizeres', 'fizer', 'fizermos', 'fizerdes', 'fizerem'],
            ],
            'imperativo' => [
                'afirmativo' => ['faze tu', 'faça você', 'façamos nós', 'fazei vós', 'façam vocês'],
                'negativo' => ['não faças tu', 'não faça você', 'não façamos nós', 'não façais vós', 'não façam vocês'],
            ],
            'nominais' => [
                'infinitivo' => 'fazer',
                'gerundio' => 'fazendo',
                'participio' => 'feito',
            ]
        ],
    ];

    /**
     * Verifica se o termo informado é um verbo ou infinitivo verbal.
     */
    public function isVerbo(string $termo, ?string $pos = null): bool
    {
        $t = mb_strtolower(trim($termo), 'UTF-8');
        if ($pos && (stripos($pos, 'verbo') !== false || stripos($pos, 'v.') !== false)) {
            return true;
        }

        if (isset(self::$irregulares[$t])) {
            return true;
        }

        // Se uma classe gramatical explícita foi definida e não é verbo, respeitar a classe
        if ($pos && in_array($pos, ['substantivo', 'adjetivo', 'advérbio', 'interjeição', 'preposição', 'conjunção', 'pronome'])) {
            return false;
        }

        // Palavras paroxítonas comuns que terminam em 'er'/'ar' mas são substantivos
        $substantivosComunsEmR = ['ácer', 'cadáver', 'líder', 'repórter', 'caráter', 'câncer', 'hambúrguer', 'suéter', 'mulher', 'açúcar', 'radar', 'lar', 'bar', 'par'];
        if (in_array($t, $substantivosComunsEmR, true)) {
            return false;
        }

        // Terminações de infinitivo
        return preg_match('/[aei]r$/u', $t) && mb_strlen($t, 'UTF-8') >= 3;
    }

    /**
     * Gera a conjugação completa de um verbo (regular ou irregular).
     */
    public function conjugar(string $verbo): ?array
    {
        $v = mb_strtolower(trim($verbo), 'UTF-8');

        // Se for um irregular cadastrado diretamente
        if (isset(self::$irregulares[$v])) {
            return self::$irregulares[$v];
        }

        // Se não terminar em -ar, -er, -ir, tentar achar o infinitivo ou não é verbo
        if (!preg_match('/([aei])r$/u', $v, $match)) {
            return null;
        }

        $vogalTematica = $match[1]; // a, e, i
        $radical = mb_substr($v, 0, -2, 'UTF-8');

        if ($vogalTematica === 'a') {
            return $this->conjugarPrimeira($radical, $v);
        } elseif ($vogalTematica === 'e') {
            return $this->conjugarSegunda($radical, $v);
        } elseif ($vogalTematica === 'i') {
            return $this->conjugarTerceira($radical, $v);
        }

        return null;
    }

    protected function conjugarPrimeira(string $rad, string $infinitivo): array
    {
        return [
            'indicativo' => [
                'presente' => [
                    $rad . 'o', $rad . 'as', $rad . 'a',
                    $rad . 'amos', $rad . 'ais', $rad . 'am'
                ],
                'preterito_perfeito' => [
                    $rad . 'ei', $rad . 'aste', $rad . 'ou',
                    $rad . 'amos', $rad . 'astes', $rad . 'aram'
                ],
                'preterito_imperfeito' => [
                    $rad . 'ava', $rad . 'avas', $rad . 'ava',
                    $rad . 'ávamos', $rad . 'áveis', $rad . 'avam'
                ],
                'preterito_mais_que_perfeito' => [
                    $rad . 'ara', $rad . 'aras', $rad . 'ara',
                    $rad . 'áramos', $rad . 'áreis', $rad . 'aram'
                ],
                'futuro_presente' => [
                    $rad . 'arei', $rad . 'arás', $rad . 'ará',
                    $rad . 'aremos', $rad . 'areis', $rad . 'arão'
                ],
                'futuro_preterito' => [
                    $rad . 'aria', $rad . 'arias', $rad . 'aria',
                    $rad . 'aríamos', $rad . 'aríeis', $rad . 'ariam'
                ],
            ],
            'subjuntivo' => [
                'presente' => [
                    $rad . 'e', $rad . 'es', $rad . 'e',
                    $rad . 'emos', $rad . 'eis', $rad . 'em'
                ],
                'preterito_imperfeito' => [
                    $rad . 'asse', $rad . 'asses', $rad . 'asse',
                    $rad . 'ássemos', $rad . 'ásseis', $rad . 'assem'
                ],
                'futuro' => [
                    $rad . 'ar', $rad . 'ares', $rad . 'ar',
                    $rad . 'armos', $rad . 'ardes', $rad . 'arem'
                ],
            ],
            'imperativo' => [
                'afirmativo' => [
                    $rad . 'a tu', $rad . 'e você',
                    $rad . 'emos nós', $rad . 'ai vós', $rad . 'em vocês'
                ],
                'negativo' => [
                    'não ' . $rad . 'es tu', 'não ' . $rad . 'e você',
                    'não ' . $rad . 'emos nós', 'não ' . $rad . 'eis vós', 'não ' . $rad . 'em vocês'
                ],
            ],
            'nominais' => [
                'infinitivo' => $infinitivo,
                'gerundio' => $rad . 'ando',
                'participio' => $rad . 'ado',
            ]
        ];
    }

    protected function conjugarSegunda(string $rad, string $infinitivo): array
    {
        return [
            'indicativo' => [
                'presente' => [
                    $rad . 'o', $rad . 'es', $rad . 'e',
                    $rad . 'emos', $rad . 'eis', $rad . 'em'
                ],
                'preterito_perfeito' => [
                    $rad . 'i', $rad . 'este', $rad . 'eu',
                    $rad . 'emos', $rad . 'estes', $rad . 'eram'
                ],
                'preterito_imperfeito' => [
                    $rad . 'ia', $rad . 'ias', $rad . 'ia',
                    $rad . 'íamos', $rad . 'íeis', $rad . 'iam'
                ],
                'preterito_mais_que_perfeito' => [
                    $rad . 'era', $rad . 'eras', $rad . 'era',
                    $rad . 'éramos', $rad . 'éreis', $rad . 'eram'
                ],
                'futuro_presente' => [
                    $rad . 'erei', $rad . 'erás', $rad . 'erá',
                    $rad . 'eremos', $rad . 'ereis', $rad . 'erão'
                ],
                'futuro_preterito' => [
                    $rad . 'eria', $rad . 'erias', $rad . 'eria',
                    $rad . 'eríamos', $rad . 'eríeis', $rad . 'eriam'
                ],
            ],
            'subjuntivo' => [
                'presente' => [
                    $rad . 'a', $rad . 'as', $rad . 'a',
                    $rad . 'amos', $rad . 'ais', $rad . 'am'
                ],
                'preterito_imperfeito' => [
                    $rad . 'esse', $rad . 'esses', $rad . 'esse',
                    $rad . 'éssemos', $rad . 'ésseis', $rad . 'essem'
                ],
                'futuro' => [
                    $rad . 'er', $rad . 'eres', $rad . 'er',
                    $rad . 'ermos', $rad . 'erdes', $rad . 'erem'
                ],
            ],
            'imperativo' => [
                'afirmativo' => [
                    $rad . 'e tu', $rad . 'a você',
                    $rad . 'amos nós', $rad . 'ei vós', $rad . 'am vocês'
                ],
                'negativo' => [
                    'não ' . $rad . 'as tu', 'não ' . $rad . 'a você',
                    'não ' . $rad . 'amos nós', 'não ' . $rad . 'ais vós', 'não ' . $rad . 'am vocês'
                ],
            ],
            'nominais' => [
                'infinitivo' => $infinitivo,
                'gerundio' => $rad . 'endo',
                'participio' => $rad . 'ido',
            ]
        ];
    }

    protected function conjugarTerceira(string $rad, string $infinitivo): array
    {
        return [
            'indicativo' => [
                'presente' => [
                    $rad . 'o', $rad . 'es', $rad . 'e',
                    $rad . 'imos', $rad . 'is', $rad . 'em'
                ],
                'preterito_perfeito' => [
                    $rad . 'i', $rad . 'iste', $rad . 'iu',
                    $rad . 'imos', $rad . 'istes', $rad . 'iram'
                ],
                'preterito_imperfeito' => [
                    $rad . 'ia', $rad . 'ias', $rad . 'ia',
                    $rad . 'íamos', $rad . 'íeis', $rad . 'iam'
                ],
                'preterito_mais_que_perfeito' => [
                    $rad . 'ira', $rad . 'iras', $rad . 'ira',
                    $rad . 'íramos', $rad . 'íreis', $rad . 'iram'
                ],
                'futuro_presente' => [
                    $rad . 'irei', $rad . 'irás', $rad . 'irá',
                    $rad . 'iremos', $rad . 'ireis', $rad . 'irão'
                ],
                'futuro_preterito' => [
                    $rad . 'iria', $rad . 'irias', $rad . 'iria',
                    $rad . 'iríamos', $rad . 'iríeis', $rad . 'iriam'
                ],
            ],
            'subjuntivo' => [
                'presente' => [
                    $rad . 'a', $rad . 'as', $rad . 'a',
                    $rad . 'amos', $rad . 'ais', $rad . 'am'
                ],
                'preterito_imperfeito' => [
                    $rad . 'isse', $rad . 'isses', $rad . 'isse',
                    $rad . 'íssemos', $rad . 'ísseis', $rad . 'issem'
                ],
                'futuro' => [
                    $rad . 'ir', $rad . 'ires', $rad . 'ir',
                    $rad . 'irmos', $rad . 'irdes', $rad . 'irem'
                ],
            ],
            'imperativo' => [
                'afirmativo' => [
                    $rad . 'e tu', $rad . 'a você',
                    $rad . 'amos nós', $rad . 'i vós', $rad . 'am vocês'
                ],
                'negativo' => [
                    'não ' . $rad . 'as tu', 'não ' . $rad . 'a você',
                    'não ' . $rad . 'amos nós', 'não ' . $rad . 'ais vós', 'não ' . $rad . 'am vocês'
                ],
            ],
            'nominais' => [
                'infinitivo' => $infinitivo,
                'gerundio' => $rad . 'indo',
                'participio' => $rad . 'ido',
            ]
        ];
    }
}
