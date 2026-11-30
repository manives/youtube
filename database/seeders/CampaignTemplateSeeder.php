<?php

namespace Database\Seeders;

use App\Models\CampaignTemplate;
use Illuminate\Database\Seeder;

class CampaignTemplateSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $templates = [
            // --- TEMPLATES PARA MÚSICA (SONG) ---
            [
                'title' => 'Palco Sertanejo Neon & Dourado',
                'type' => 'SONG',
                'aspect_ratio' => '1:1',
                'description' => 'Estética moderna com feixes de luz de palco, refletores vibrantes e tipografia em destaque comercial.',
                'image_url' => 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80',
                'prompt_with_character' => <<<PROMPT
Crie uma capa comercial e impactante para o lançamento musical da música "{titulo_musica}" interpretada por {responsavel}.

FOTOGRAFIA DO ARTISTA: Integre a foto de perfil do artista no centro da imagem em iluminação de palco vibrante, com luzes neon e refletores ao fundo.

DADOS DA ARTE:
- Formato: {formato_canvas}
- Título da Música: "{titulo_musica}" em letras grandes, metálicas e chamativas no centro superior.
- Nome do Artista/Compositor: {responsavel} logo abaixo do título.
- Frase em Destaque: "{frase_destaque}"
- Chamada para Ação (CTA): "{cta}"
- Estética Musical: {atmosfera_musical} no gênero {genero_musical} ({subgenero_musical}).
- Paleta de Cores: {paleta_visual}.

REGRA CRÍTICA DO QR CODE: Deixar um quadrado perfeito 1:1, de cor 100% BRANCO PURO SÓLIDO (RGB 255, 255, 255) E TOTALMENTE LISO/VAZIO centralizado no rodapé (entre 72% e 87% da altura), reservado para colagem do QR Code. NENHUM elemento preto, texto ou desenho dentro do quadrado branco.
PROMPT,
                'prompt_without_character' => <<<PROMPT
Crie uma capa conceitual tipográfica e abstrata de alto impacto para o lançamento da música "{titulo_musica}".

ESTILO ABSTRATO (SEM PESSOAS): Proibido desenhar rostos humanos ou pessoas. Foque exclusivamente em ondas sonoras 3D brilhantes, refletores de iluminação de palco e tipografia cinematográfica moderna.

DADOS DA ARTE:
- Formato: {formato_canvas}
- Título da Música: "{titulo_musica}" em letras imponentes e estilizadas.
- Compositor: {responsavel}
- Frase em Destaque: "{frase_destaque}"
- Texto CTA: "{cta}"
- Gênero Musical: {genero_musical} ({subgenero_musical}) - Atmosfera: {atmosfera_musical}.
- Paleta de Cores: {paleta_visual}.

REGRA CRÍTICA DO QR CODE: Deixar um quadrado 1:1 100% BRANCO PURO E TOTALMENTE VAZIO centralizado no rodapé (entre 72% e 87% da altura) para o QR Code. Nenhum texto ou rabisco dentro do quadrado.
PROMPT,
            ],

            [
                'title' => 'Hit Pop & Urban Studio',
                'type' => 'SONG',
                'aspect_ratio' => '4:5',
                'description' => 'Design urbano e dinâmico com iluminação estúdio, fumaça cênica e gradientes envolventes.',
                'image_url' => 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&auto=format&fit=crop&q=80',
                'prompt_with_character' => <<<PROMPT
Crie um flyer profissional em formato {formato_canvas} para a música "{titulo_musica}" do compositor/artista {responsavel}.

FOTOGRAFIA DO ARTISTA: Posicione a imagem do artista em destaque central com sombras suaves de estúdio musical profissional e ambiente de alta produção.

DADOS DO CARTAZ:
- Formato: {formato_canvas}
- Título em Destaque: "{titulo_musica}"
- Artista/Compositor: {responsavel}
- Slogan/Frase: "{frase_destaque}"
- Chamada: "{cta}"
- Gênero e Atmosfera: {genero_musical} ({subgenero_musical}) - {atmosfera_musical}.
- Cores de Destaque: {paleta_visual}.

REGRA CRÍTICA DO QR CODE: Reservar um bloco quadrado 1:1 100% BRANCO PURO LISO SEM NENHUM DESENHO no centro inferior para aplicação posterior do QR Code.
PROMPT,
                'prompt_without_character' => <<<PROMPT
Crie um flyer musical abstrato e tipográfico em formato {formato_canvas} para a faixa "{titulo_musica}".

ESTILO CONCEITUAL (SEM PESSOAS): Composição baseada em linhas de frequência de áudio, gradientes vibrantes, sintetizadores e tipografia premium. Sem figuras humanas.

DADOS:
- Formato: {formato_canvas}
- Título principal: "{titulo_musica}"
- Autor: {responsavel}
- Frase: "{frase_destaque}"
- Botão/CTA: "{cta}"
- Vibe Musical: {genero_musical} · {atmosfera_musical}.
- Paleta: {paleta_visual}.

REGRA CRÍTICA DO QR CODE: Manter um quadrado 1:1 limpo e 100% BRANCO PURO no rodapé para o QR Code.
PROMPT,
            ],

            [
                'title' => 'Stories & Reels Premium (9:16)',
                'type' => 'SONG',
                'aspect_ratio' => '9:16',
                'description' => 'Layout vertical otimizado para Stories do Instagram, Reels e TikTok com grande apelo de engajamento.',
                'image_url' => 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
                'prompt_with_character' => <<<PROMPT
Crie uma arte vertical Stories/Reels (9:16) sofisticada e comercial para a música "{titulo_musica}" por {responsavel}.

ARTISTA: Integre o retrato do artista no centro superior da tela com iluminação de show e efeitos visuais imersivos.

COMPOSIÇÃO:
- Formato Canvas: {formato_canvas}
- Título: "{titulo_musica}"
- Artista: {responsavel}
- Mensagem: "{frase_destaque}"
- Ação: "{cta}"
- Gênero: {genero_musical} · Atmosfera: {atmosfera_musical}.
- Paleta: {paleta_visual}.

REGRA CRÍTICA DO QR CODE: Manter um quadrado 1:1 centralizado entre 72% e 87% da altura 100% BRANCO PURO SÓLIDO E VAZIO para o QR Code scan.
PROMPT,
                'prompt_without_character' => <<<PROMPT
Crie uma arte vertical Stories/Reels (9:16) abstrata e conceitual para a música "{titulo_musica}".

VISUAL TIPOGRÁFICO (SEM PESSOAS): Arte 100% gráfica com ondas sonoras, iluminação neon de estúdio e tipografia 3D de alta performance. Zero pessoas ou rostos.

COMPOSIÇÃO:
- Formato Canvas: {formato_canvas}
- Título Principal: "{titulo_musica}"
- Autor: {responsavel}
- Destaque: "{frase_destaque}"
- CTA: "{cta}"
- Estilo: {genero_musical} · {atmosfera_musical}.
- Paleta: {paleta_visual}.

REGRA CRÍTICA DO QR CODE: Bloco quadrado 1:1 100% BRANCO PURO LISO no rodapé para QR Code.
PROMPT,
            ],

            // --- TEMPLATES PARA PERFIL / VITRINE (PROFILE) ---
            [
                'title' => 'Vitrine de Compositor Gold',
                'type' => 'PROFILE',
                'aspect_ratio' => '1:1',
                'description' => 'Banner institucional e elegante para divulgar o portfólio completo do compositor.',
                'image_url' => 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=600&auto=format&fit=crop&q=80',
                'prompt_with_character' => <<<PROMPT
Crie um card de divulgação institucional para a Vitrine de Músicas do compositor {responsavel}.

FOTOGRAFIA DO COMPOSITOR: Utilize o retrato do compositor como elemento principal no centro com visual elegante, estúdio musical profissional e ambiente luxuoso.

INFORMAÇÕES DA VITRINE:
- Formato: {formato_canvas}
- Título do Perfil: "{titulo_musica}"
- Nome do Compositor: {responsavel}
- Frase de Impacto: "{frase_destaque}"
- Chamada para Ação: "{cta}"
- Estilo do Portfólio: {genero_musical} ({subgenero_musical}) · {atmosfera_musical}.
- Cores: {paleta_visual}.

REGRA CRÍTICA DO QR CODE: Quadrado 1:1 100% BRANCO PURO E TOTALMENTE LISO centralizado no rodapé para leitura do QR Code.
PROMPT,
                'prompt_without_character' => <<<PROMPT
Crie um banner conceitual e tipográfico de luxo para a Vitrine Oficial do compositor {responsavel}.

ESTILO TIPOGRÁFICO ABSTRATO (SEM PESSOAS): Design minimalista e sofisticado com instrumentos musicais em penumbra, iluminação dourada/elegante e tipografia marcante. Sem figuras humanas.

INFORMAÇÕES:
- Formato: {formato_canvas}
- Destaque: "{titulo_musica}"
- Autor: {responsavel}
- Frase: "{frase_destaque}"
- CTA: "{cta}"
- Gênero Principal: {genero_musical} · {atmosfera_musical}.
- Paleta: {paleta_visual}.

REGRA CRÍTICA DO QR CODE: Quadrado 1:1 100% BRANCO PURO LISO no rodapé para QR Code.
PROMPT,
            ],

            [
                'title' => 'Cartão de Visita Digital (4:5 Feed)',
                'type' => 'PROFILE',
                'aspect_ratio' => '4:5',
                'description' => 'Cartão promocional vertical para divulgar repertório autoral para produtores e artistas.',
                'image_url' => 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=600&auto=format&fit=crop&q=80',
                'prompt_with_character' => <<<PROMPT
Crie um flyer profissional em formato {formato_canvas} para a Vitrine Musical do compositor {responsavel}.

COMPOSITOR: Apresente o compositor em pose confiante e profissional no centro da composição.

INFORMAÇÕES DA PEÇA:
- Formato: {formato_canvas}
- Título: "{titulo_musica}"
- Compositor: {responsavel}
- Chamada: "{frase_destaque}"
- Botão: "{cta}"
- Universo Musical: {genero_musical} · {atmosfera_musical}.
- Paleta: {paleta_visual}.

REGRA CRÍTICA DO QR CODE: Bloco quadrado 1:1 100% BRANCO PURO no rodapé para aplicação do QR Code.
PROMPT,
                'prompt_without_character' => <<<PROMPT
Crie uma peça publicitária conceitual em formato {formato_canvas} para divulgação do acervo de composições de {responsavel}.

ESTILO ABSTRATO (SEM PESSOAS): Foco em elementos sonoros gráficos, ondas de frequência em neon, mesa de som e tipografia marcante. Sem rostos ou pessoas.

INFORMAÇÕES:
- Formato: {formato_canvas}
- Título: "{titulo_musica}"
- Autor: {responsavel}
- Frase: "{frase_destaque}"
- CTA: "{cta}"
- Atmosfera: {genero_musical} · {atmosfera_musical}.
- Paleta: {paleta_visual}.

REGRA CRÍTICA DO QR CODE: Bloco 1:1 100% BRANCO PURO LISO no rodapé para QR Code.
PROMPT,
            ],
        ];

        foreach ($templates as $data) {
            CampaignTemplate::updateOrCreate(
                ['title' => $data['title'], 'type' => $data['type']],
                $data
            );
        }
    }
}
