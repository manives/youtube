<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $now = now();

        // -------------------------------------------------------------
        // 1. TERMO DE CADASTRAMENTO DE OBRA MUSICAL (Versão 3.0)
        // -------------------------------------------------------------
        $cadastramentoHtml = <<<'HTML'
<section>
<h2>🧾 1. Originalidade e Direitos</h2>

<h3>Obrigatório:</h3>

<ul>
	<li>A música deve ser 100% original ou possuir direitos autorais e autorização formal.</li>
</ul>

<h3>Proibido:</h3>

<ul>
	<li>Plágio total ou parcial</li>
	<li>Uso de samples sem licença</li>
	<li>Covers sem autorização</li>
</ul>

<p><strong>AVISO IMPORTANTE SOBRE AUTORIA E USO DE INTELIGÊNCIA ARTIFICIAL</strong></p>

<p>A Compositor.top é uma plataforma destinada à comercialização de obras musicais de autoria legítima.</p>

<p>É expressamente proibido utilizar recursos de Inteligência Artificial para burlar os mecanismos de validação da plataforma, incluindo, mas não se limitando a:</p>

<p>• Enviar músicas integralmente geradas por IA como se fossem composições autorais humanas;<br />
• Extrair voz, violão, piano ou outros stems de músicas geradas por IA e apresentá-los como pré-guia original;<br />
• Utilizar cifras, letras, melodias, arranjos ou estruturas geradas por IA para simular processo criativo próprio;<br />
• Manipular arquivos, metadados ou informações com o objetivo de ocultar a origem da obra;<br />
• Fornecer declarações falsas sobre autoria, composição ou titularidade dos direitos da obra.</p>

<p>A Compositor.top poderá realizar auditorias técnicas, análises documentais e verificações de autenticidade a qualquer momento.</p>

<p>A constatação de fraude, tentativa de fraude ou qualquer ação destinada a enganar os mecanismos de validação da plataforma poderá resultar, a exclusivo critério da Compositor.top, em:</p>

<p>• Rejeição imediata da obra;<br />
• Suspensão temporária da conta;<br />
• Encerramento definitivo da conta sem aviso prévio;<br />
• Cancelamento de vendas em andamento;<br />
• Retenção ou bloqueio de valores até conclusão da análise;<br />
• Comunicação aos compradores potencialmente afetados.<br />
&nbsp;<br />
Você poderá, fazer suas pré-guias voz e violão / piano / cavaquinho / banjo ou qualquer outro instrumento harmônico e produzi-las com IA, isso é perfeitamente aceitável dentro da plataforma.</p>
</section>

<section>
<h2>🎚️ 2. Qualidade de Áudio</h2>

<h3>Padrões mínimos:</h3>

<ul>
	<li>Formato: WAV ou FLAC (preferencial)</li>
	<li>Bitrate mínimo: 320kbps (MP3)</li>
	<li>Sample rate: 44.1kHz ou superior</li>
</ul>

<h3>Reprovação automática se:</h3>

<ul>
	<li>Áudio distorcido</li>
	<li>Volume inconsistente</li>
	<li>Ruídos excessivos</li>
	<li>Mixagem comprometida</li>
</ul>
</section>

<section>
<h2>🎼 3. Estrutura Musical</h2>

<ul>
	<li>Introdução identificável</li>
	<li>Desenvolvimento (versos / progressão)</li>
	<li>Refrão ou elemento de destaque</li>
	<li>Coerência harmônica e rítmica</li>
</ul>

<h3>Evitar:</h3>

<ul>
	<li>Loops repetitivos sem evolução</li>
	<li>Faixas incompletas ou rascunhos</li>
</ul>
</section>

<section>
<h2>✍️ 4. Letra (quando houver)</h2>

<h3>Obrigatório:</h3>

<ul>
	<li>Coerência textual</li>
	<li>Ortografia compreensível</li>
	<li>Estrutura mínima (verso / refrão)</li>
</ul>

<h3>Proibido:</h3>

<ul>
	<li>Conteúdo ofensivo extremo</li>
	<li>Discurso de ódio</li>
	<li>Apologia à violência explícita</li>
</ul>
</section>

<section>
<h2>🎯 5. Metadados Obrigatórios</h2>

<ul>
	<li>Título da música</li>
	<li>Nome artístico</li>
	<li>Gênero</li>
	<li>Subgênero</li>
	<li>Idioma</li>
	<li>Ano de produção</li>
</ul>

<h3>Opcional (recomendado):</h3>

<ul>
	<li>BPM</li>
	<li>Mood (romântico, triste, festa)</li>
	<li>Instrumentos</li>
</ul>
</section>

<section>
<h2>🧠 6. Classificação de Conteúdo</h2>

<ul>
	<li>Livre</li>
	<li>Conteúdo explícito (quando aplicável)</li>
</ul>
</section>

<section>
<h2>🎨 7. Capa (obrigatório)</h2>

<ul>
	<li>Formato: JPG ou PNG</li>
	<li>Tamanho mínimo: 1280x1280px</li>
	<li>Sem marcas d’água</li>
	<li>Sem logos de terceiros</li>
	<li>Sem conteúdo impróprio</li>
</ul>
</section>

<section>
<h2>🚫 8. Conteúdos Proibidos</h2>

<ul>
	<li>Áudio de baixa qualidade gerado por IA</li>
	<li>Spam musical</li>
	<li>Sons genéricos sem identidade</li>
	<li>Conteúdo enganoso (uso de nome de artista famoso)</li>
</ul>
</section>

<section>
<h2>⚙️ 9. Padronização de Nomes</h2>

<p><strong>Nome da faixa:</strong></p>

<ul>
	<li>Sem CAPS LOCK excessivo</li>
	<li>Sem emojis</li>
	<li>Sem caracteres especiais abusivos</li>
</ul>

<p><strong>Exemplo incorreto:</strong>&nbsp;🔥HIT DO ANO!!!🔥</p>

<p><strong>Exemplo correto:</strong>&nbsp;Coração em Chamas</p>
</section>

<section>
<h2>📊 10. Critérios de Curadoria</h2>

<ul>
	<li>Originalidade (sacadas criativas)</li>
	<li>Potencial comercial</li>
	<li>Identidade sonora clara</li>
	<li>Qualidade de produção</li>
</ul>
</section>

<section>
<h2>🤝 11. Participação e Divisão de Direitos</h2>

<h3>Obrigatório:</h3>

<ul>
	<li>Os percentuais de participação da obra devem totalizar 100%.</li>
	<li>A divisão entre os participantes deve corresponder ao acordo informado no cadastro da obra.</li>
</ul>

<h3>Divisão igualitária:</h3>

<ul>
	<li>Quando os participantes optarem pela divisão igualitária, os 100% da obra serão divididos pelo número de participantes, com truncamento do resultado em duas casas decimais.</li>
	<li>Eventual saldo residual de 0,01% será distribuído sucessivamente entre os participantes, conforme a ordem apresentada no cadastro, até que a soma dos percentuais corresponda exatamente a 100%.</li>
	<li><strong>Exemplo:</strong> 7 participantes &rarr; 14,29% para os 4 primeiros e 14,28% para os 3 últimos = 100%.</li>
</ul>

<h3>Importante:</h3>

<ul>
	<li>Os percentuais finais serão registrados no cadastro da obra e no respectivo Contrato de Licenciamento.</li>
	<li>A regra de distribuição do saldo residual serve exclusivamente para compensar diferenças decorrentes do truncamento decimal.</li>
</ul>
</section>
HTML;

        // Atualizar Template se existir
        $cadastramentoTemplate = DB::table('legal_templates')
            ->whereIn('context_key', ['TERMO_DE_CADASTRAMENTO_DE_MUSICAS', 'TEMO_DE_CADASTRAMENTO_DE_MUSICAS'])
            ->orWhere('slug', 'termo-de-cadastramento-de-musicas')
            ->first();

        if ($cadastramentoTemplate) {
            DB::table('legal_templates')->where('id', $cadastramentoTemplate->id)->update([
                'title' => 'Termo de Cadastramento de Obra Musical',
                'context_key' => 'TERMO_DE_CADASTRAMENTO_DE_MUSICAS',
                'content' => $cadastramentoHtml,
                'version' => '3.0',
                'description' => 'Termo de Cadastramento de Obra Musical v3.0 com regras de Divisão e Participação',
                'updated_at' => $now
            ]);
        }

        // Criar ou atualizar consent_versions para TERMO_DE_CADASTRAMENTO_DE_MUSICAS (v3.0)
        DB::table('consent_versions')->updateOrInsert(
            [
                'type' => 'termo',
                'title' => 'Termo de Cadastramento de Obra Musical',
                'version' => '3.0'
            ],
            [
                'context_key' => 'TERMO_DE_CADASTRAMENTO_DE_MUSICAS',
                'legal_template_id' => $cadastramentoTemplate?->id,
                'content_html' => $cadastramentoHtml,
                'summary' => 'Regras de originalidade, qualidade de áudio, metadados e divisão igualitária com truncamento e distribuição residual.',
                'description' => 'Versão 3.0 com item 11: Participação e Divisão de Direitos',
                'is_global' => 0,
                'is_v2_enabled' => 1,
                'published_at' => $now,
                'updated_at' => $now
            ]
        );

        // -------------------------------------------------------------
        // 2. TERMOS GERAIS DE USO (Versão 2.0)
        // -------------------------------------------------------------
        $baseTermosGerais = DB::table('consent_versions')
            ->where('context_key', 'TERMOS_GERAIS_DE_USO')
            ->where('version', '1.0')
            ->first();

        $termosGeraisHtml = $baseTermosGerais?->content_html;

        $secaoCadastroObra = <<<'HTML'
<hr />
<h1>Cadastro e Participação em Obras Musicais</h1>

<p>O cadastro de obras musicais e a defini&ccedil;&atilde;o dos respectivos participantes e percentuais de participa&ccedil;&atilde;o est&atilde;o sujeitos &agrave;s regras estabelecidas no Termo de Cadastramento de Obra Musical.</p>

<p>Os crit&eacute;rios de divis&atilde;o e c&aacute;lculo dos percentuais de participa&ccedil;&atilde;o ser&atilde;o aplicados conforme as condi&ccedil;&otilde;es estabelecidas no referido Termo.</p>

<hr />
<h1>7. Licenciamento de Uso da Plataforma</h1>
HTML;

        if ($termosGeraisHtml && str_contains($termosGeraisHtml, '<h1>7. Licenciamento de Uso da Plataforma</h1>')) {
            $updatedTermosGeraisHtml = str_replace(
                "<hr />\n<h1>7. Licenciamento de Uso da Plataforma</h1>",
                $secaoCadastroObra,
                $termosGeraisHtml
            );
            if ($updatedTermosGeraisHtml === $termosGeraisHtml) {
                $updatedTermosGeraisHtml = str_replace(
                    "<h1>7. Licenciamento de Uso da Plataforma</h1>",
                    "<hr />\n<h1>Cadastro e Participação em Obras Musicais</h1>\n\n<p>O cadastro de obras musicais e a definição dos respectivos participantes e percentuais de participação estão sujeitos às regras estabelecidas no Termo de Cadastramento de Obra Musical.</p>\n\n<p>Os critérios de divisão e cálculo dos percentuais de participação serão aplicados conforme as condições estabelecidas no referido Termo.</p>\n\n<hr />\n<h1>7. Licenciamento de Uso da Plataforma</h1>",
                    $termosGeraisHtml
                );
            }
        } else {
            $updatedTermosGeraisHtml = ($termosGeraisHtml ?: '') . "\n\n" . $secaoCadastroObra;
        }

        // Atualizar Template se existir
        $termosGeraisTemplate = DB::table('legal_templates')
            ->where('context_key', 'TERMOS_GERAIS_DE_USO')
            ->orWhere('slug', 'termos-gerais-de-uso')
            ->first();

        if ($termosGeraisTemplate) {
            DB::table('legal_templates')->where('id', $termosGeraisTemplate->id)->update([
                'title' => 'Termos Gerais de Uso',
                'context_key' => 'TERMOS_GERAIS_DE_USO',
                'content' => $updatedTermosGeraisHtml,
                'version' => '2.0',
                'description' => 'Termos Gerais de Uso v2.0 com seção de Cadastro e Participação em Obras Musicais',
                'updated_at' => $now
            ]);
        }

        // Criar ou atualizar consent_versions para TERMOS_GERAIS_DE_USO (v2.0)
        DB::table('consent_versions')->updateOrInsert(
            [
                'type' => 'termo',
                'title' => 'Termos Gerais de Uso',
                'version' => '2.0'
            ],
            [
                'context_key' => 'TERMOS_GERAIS_DE_USO',
                'legal_template_id' => $termosGeraisTemplate?->id,
                'content_html' => $updatedTermosGeraisHtml,
                'summary' => 'Estabelece as regras de uso da plataforma, licenciamento musical, cadastro e divisão de direitos em obras musicais.',
                'description' => 'Versão 2.0 com cláusula de Cadastro e Participação em Obras Musicais',
                'is_global' => 1,
                'is_v2_enabled' => 1,
                'published_at' => $now,
                'updated_at' => $now
            ]
        );
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::table('consent_versions')
            ->where('context_key', 'TERMOS_GERAIS_DE_USO')
            ->where('version', '2.0')
            ->delete();

        DB::table('consent_versions')
            ->where('context_key', 'TERMO_DE_CADASTRAMENTO_DE_MUSICAS')
            ->where('version', '3.0')
            ->delete();
    }
};
