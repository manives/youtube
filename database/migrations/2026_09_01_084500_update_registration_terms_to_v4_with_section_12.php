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
        // TERMO DE CADASTRAMENTO DE OBRA MUSICAL (Versão 4.0 com Item 12)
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

<section>
<h2>🔄 12. Alteração e Integridade dos Dados</h2>

<h3>Cadastro e alterações:</h3>

<ul>
	<li>O Compositor Principal é o responsável pelo cadastramento da obra na Plataforma.</li>
	<li>A condição de Compositor Principal não implica participação autoral ou econômica superior à dos demais participantes.</li>
	<li>As alterações realizadas no cadastro da obra poderão ser registradas em histórico (log), permitindo a rastreabilidade das modificações realizadas.</li>
</ul>

<h3>Percentuais de participação:</h3>

<ul>
	<li>Após a publicação efetiva da obra, qualquer alteração nos percentuais de participação deverá ser submetida à aprovação conjunta dos participantes envolvidos.</li>
	<li>A alteração do percentual somente será efetivada após a aprovação conjunta necessária.</li>
	<li>Enquanto a aprovação conjunta não for concluída, permanecerão válidos os percentuais de participação anteriormente registrados e vigentes.</li>
	<li>A solicitação de alteração, suas respectivas aprovações ou rejeições e os percentuais anteriores e propostos poderão ser registrados no histórico da obra.</li>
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
                'version' => '4.0',
                'description' => 'Termo de Cadastramento de Obra Musical v4.0 com regras de Alteração e Integridade dos Dados',
                'updated_at' => $now
            ]);
        }

        // Criar ou atualizar consent_versions para TERMO_DE_CADASTRAMENTO_DE_MUSICAS (v4.0)
        DB::table('consent_versions')->updateOrInsert(
            [
                'type' => 'termo',
                'title' => 'Termo de Cadastramento de Obra Musical',
                'version' => '4.0'
            ],
            [
                'context_key' => 'TERMO_DE_CADASTRAMENTO_DE_MUSICAS',
                'legal_template_id' => $cadastramentoTemplate?->id,
                'content_html' => $cadastramentoHtml,
                'summary' => 'Regras de originalidade, qualidade de áudio, metadados, divisão igualitária e aprovação conjunta para alteração de percentuais.',
                'description' => 'Versão 4.0 com item 12: Alteração e Integridade dos Dados',
                'is_global' => 0,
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
            ->where('context_key', 'TERMO_DE_CADASTRAMENTO_DE_MUSICAS')
            ->where('version', '4.0')
            ->delete();
    }
};
