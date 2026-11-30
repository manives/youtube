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

        DB::table('legal_templates')->updateOrInsert(
            ['slug' => 'termo-aditivo-de-prorrogacao-de-vigencia-de-licenciamento-simples'],
            [
                'title' => 'Termo Aditivo de Prorrogação de Vigência de Licenciamento Simples',
                'type' => 'contrato',
                'owner_type' => 'plataforma',
                'context_key' => 'TERMO_ADITIVO_DE_PRORROGACAO_DE_VIGENCIA_DE_LICENCIAMENTO_SIMPLES',
                'content' => '<h1>TERMO ADITIVO DE PRORROGA&Ccedil;&Atilde;O DE VIG&Ecirc;NCIA DE LICENCIAMENTO SIMPLES</h1>

<h2>DADOS DO ADITIVO</h2>

<p><strong>C&oacute;digo do Aditivo:</strong> {{codigo_aditivo}}<br />
<strong>Identificador da Opera&ccedil;&atilde;o do Aditivo:</strong> {{id_operacao_aditivo}}</p>

<p><strong>Contrato Vinculado Original:</strong> {{codigo_licenca_vinculada_original}}<br />
<strong>Identificador da Opera&ccedil;&atilde;o Vinculada Original:</strong> {{id_operacao_vinculada_original}}<br />
<strong>Vers&atilde;o Contratual do Contrato Original:</strong> {{versao_contratual_contrato_original}}</p>

<p>Pelo presente instrumento particular, as partes vinculadas ao <strong>Contrato de Licenciamento n&ordm; {{codigo_licenca_vinculada_original}}</strong>, j&aacute; devidamente qualificadas e identificadas no instrumento origin&aacute;rio e em seus respectivos registros sist&ecirc;micos, resolvem firmar o presente <strong>TERMO ADITIVO DE PRORROGA&Ccedil;&Atilde;O DE VIG&Ecirc;NCIA DE LICENCIAMENTO SIMPLES</strong>, que se reger&aacute; pelas cl&aacute;usulas e condi&ccedil;&otilde;es abaixo:</p>

<h2>CL&Aacute;USULA 1 &ndash; DO V&Iacute;NCULO COM O CONTRATO ORIGINAL</h2>

<p><strong>1.1.</strong> O presente Termo Aditivo encontra-se integralmente vinculado ao <strong>Contrato de Licenciamento n&ordm; {{codigo_licenca_vinculada_original}}</strong>, ao qual se incorpora para todos os fins de direito.</p>

<p><strong>1.2.</strong> As qualifica&ccedil;&otilde;es dos <strong>CEDENTES</strong>, do <strong>RESPONS&Aacute;VEL/CONTRATANTE</strong> e do(s) <strong>ARTISTA(S)</strong> permanecem aquelas j&aacute; constantes do contrato origin&aacute;rio e de seus registros correspondentes no sistema, n&atilde;o havendo qualquer altera&ccedil;&atilde;o subjetiva nas partes vinculadas ao licenciamento.</p>

<h2>CL&Aacute;USULA 2 &ndash; DO OBJETO DO ADITIVO</h2>

<p><strong>2.1.</strong> O presente Termo Aditivo tem por objeto exclusivamente a <strong>prorroga&ccedil;&atilde;o da vig&ecirc;ncia</strong> do licenciamento previsto no contrato origin&aacute;rio, sem modifica&ccedil;&atilde;o do escopo material da autoriza&ccedil;&atilde;o/licen&ccedil;a j&aacute; concedida.</p>

<p><strong>2.2.</strong> Permanecem inalterados o objeto contratual originalmente pactuado, a identifica&ccedil;&atilde;o das obras musicais, fonogramas, produtos, pacotes de obras musicais, artistas, respons&aacute;veis, percentuais, territ&oacute;rios, modalidades de uso, condi&ccedil;&otilde;es econ&ocirc;micas, limita&ccedil;&otilde;es, obriga&ccedil;&otilde;es e demais elementos j&aacute; previstos no contrato-base e em seus registros sist&ecirc;micos correspondentes.</p>

<h2>CL&Aacute;USULA 3 &ndash; DA PRORROGA&Ccedil;&Atilde;O DE VIG&Ecirc;NCIA</h2>

<p><strong>3.1.</strong> Fica prorrogada a vig&ecirc;ncia do <strong>Contrato de Licenciamento n&ordm; {{codigo_licenca_vinculada_original}}</strong> por per&iacute;odo adicional de <strong>{{prazo_adicional}}</strong>, contado a partir do t&eacute;rmino da vig&ecirc;ncia ent&atilde;o em curso no contrato origin&aacute;rio.</p>

<p><strong>3.2.</strong> Em raz&atilde;o da prorroga&ccedil;&atilde;o ora pactuada, a licen&ccedil;a passar&aacute; a vigorar at&eacute; <strong>{{nova_vigencia_final}}</strong>, mantidos, durante todo o per&iacute;odo adicional, os efeitos jur&iacute;dicos, limita&ccedil;&otilde;es, condi&ccedil;&otilde;es de explora&ccedil;&atilde;o e demais disposi&ccedil;&otilde;es do instrumento origin&aacute;rio.</p>

<h2>CL&Aacute;USULA 4 &ndash; DA MANUTEN&Ccedil;&Atilde;O DA MODALIDADE DE LICENCIAMENTO</h2>

<p><strong>4.1.</strong> A presente prorroga&ccedil;&atilde;o <strong>n&atilde;o altera a natureza jur&iacute;dica da licen&ccedil;a originalmente contratada</strong>, permanecendo em pleno vigor a modalidade de <strong>licenciamento simples</strong> prevista no contrato origin&aacute;rio.</p>

<p><strong>4.2.</strong> Em raz&atilde;o da natureza <strong>n&atilde;o exclusiva</strong> do licenciamento simples, a prorroga&ccedil;&atilde;o ora formalizada <strong>n&atilde;o importa em exclusividade, prefer&ecirc;ncia, reserva de cat&aacute;logo ou bloqueio de explora&ccedil;&atilde;o da obra</strong>, permanecendo os CEDENTES aptos a autorizar novos licenciamentos da(s) obra(s), inclusive para terceiros, nos limites permitidos pelo contrato origin&aacute;rio e pela legisla&ccedil;&atilde;o aplic&aacute;vel.</p>

<p><strong>4.3.</strong> O presente Termo Aditivo limita-se &agrave; extens&atilde;o temporal da vig&ecirc;ncia do licenciamento originalmente contratado, sem conferir ao RESPONS&Aacute;VEL/CONTRATANTE ou ao(s) ARTISTA(S) qualquer direito adicional al&eacute;m daqueles j&aacute; previstos no contrato-base.</p>

<h2>CL&Aacute;USULA 5 &ndash; DA MANUTEN&Ccedil;&Atilde;O INTEGRAL DAS DEMAIS CONDI&Ccedil;&Otilde;ES</h2>

<p><strong>5.1.</strong> Permanecem integralmente v&aacute;lidas, ratificadas e em pleno vigor todas as cl&aacute;usulas, condi&ccedil;&otilde;es, obriga&ccedil;&otilde;es, declara&ccedil;&otilde;es, restri&ccedil;&otilde;es, responsabilidades, autoriza&ccedil;&otilde;es e disposi&ccedil;&otilde;es constantes do <strong>Contrato de Licenciamento n&ordm; {{codigo_licenca_vinculada_original}}</strong>, desde que n&atilde;o conflitantes com o presente Termo Aditivo.</p>

<p><strong>5.2.</strong> O presente aditivo n&atilde;o implica nova&ccedil;&atilde;o, substitui&ccedil;&atilde;o ou extin&ccedil;&atilde;o do contrato origin&aacute;rio, constituindo apenas instrumento acess&oacute;rio de extens&atilde;o do prazo de vig&ecirc;ncia da licen&ccedil;a, preservando-se a continuidade jur&iacute;dica do licenciamento anteriormente formalizado.</p>

<h2>CL&Aacute;USULA 6 &ndash; DA EFIC&Aacute;CIA</h2>

<p><strong>6.1.</strong> O presente Termo Aditivo produzir&aacute; efeitos a partir de sua assinatura eletr&ocirc;nica, ficando sua efic&aacute;cia material vinculada &agrave; prorroga&ccedil;&atilde;o da vig&ecirc;ncia do contrato-base nos termos aqui previstos.</p>

<p><strong>6.2.</strong> Este Termo Aditivo dever&aacute; ser interpretado em conjunto com o contrato origin&aacute;rio, prevalecendo, em caso de diverg&ecirc;ncia, exclusivamente as disposi&ccedil;&otilde;es deste instrumento no que se refere &agrave; prorroga&ccedil;&atilde;o do prazo de vig&ecirc;ncia.</p>

<h2>INFORMA&Ccedil;&Otilde;ES DE CONTROLE DO ADITIVO</h2>

<p><strong>Tipo de Instrumento:</strong> Termo Aditivo de Prorroga&ccedil;&atilde;o de Vig&ecirc;ncia de Licenciamento Simples<br />
<strong>Contrato Vinculado:</strong> {{codigo_licenca_vinculada_original}}<br />
<strong>Objeto do Aditivo:</strong> Extens&atilde;o do prazo de vig&ecirc;ncia da licen&ccedil;a contratada<br />
<strong>Modalidade da Licen&ccedil;a:</strong> Licenciamento Simples<br />
<strong>Prazo Adicional:</strong> {{prazo_adicional}}<br />
<strong>Nova Vig&ecirc;ncia Final:</strong> {{nova_vigencia_final}}</p>',
                'description' => null,
                'version' => '1.0',
                'is_active' => 1,
                'requires_acceptance' => 1,
                'is_mandatory' => 1,
                'updated_at' => now(),
                'created_at' => now(),
            ]
        );

        DB::table('legal_templates')->updateOrInsert(
            ['slug' => 'termo-aditivo-de-conversao-de-licenciamento-simples-para-licenciamento-exclusivo-com-prorrogacao-de-vigencia'],
            [
                'title' => 'Termo Aditivo de Conversão de Licenciamento Simples para Licenciamento Exclusivo com Prorrogação de Vigência',
                'type' => 'contrato',
                'owner_type' => 'plataforma',
                'context_key' => 'TERMO_ADITIVO_DE_CONVERSAO_DE_LICENCIAMENTO_SIMPLES_PARA_EXCLUSIVO',
                'content' => '<h1>TERMO ADITIVO DE CONVERS&Atilde;O DE LICENCIAMENTO SIMPLES PARA LICENCIAMENTO EXCLUSIVO COM PRORROGA&Ccedil;&Atilde;O DE VIG&Ecirc;NCIA</h1>

<h2><br />
<strong>DADOS DO ADITIVO</strong></h2>

<p>C&oacute;digo do Aditivo: <strong>{{codigo_aditivo}}</strong><br />
Identificador da Opera&ccedil;&atilde;o do Aditivo: <strong>{{id_operacao_aditivo}}</strong><br />
Vers&atilde;o Contratual do Aditivo: <strong>{{versao_contratual_aditivo}}</strong><br />
&nbsp;</p>

<h2><strong>V&Iacute;NCULO COM O CONTRATO ORIGIN&Aacute;RIO</strong></h2>

<p>Contrato Vinculado Original: <strong>{{codigo_licenca_vinculada_original}}</strong><br />
Identificador da Opera&ccedil;&atilde;o Vinculada Original: <strong>{{id_operacao_vinculada_original}}</strong><br />
Vers&atilde;o Contratual do Contrato Origin&aacute;rio: <strong>{{versao_contratual_contrato_original}}</strong><br />
&nbsp;</p>

<h2><strong>IDENTIFICA&Ccedil;&Atilde;O DA OBRA OBJETO DA CONVERS&Atilde;O</strong></h2>

<p>Obra Musical Convertida para Exclusiva: <strong>{{titulo_obra_convertida}}</strong><br />
Identificador da Obra / Item do Pacote: <strong>{{id_obra_convertida}}</strong></p>

<p>Pelo presente instrumento particular, as partes vinculadas ao Contrato de Licenciamento n&ordm; <strong>{{codigo_licenca_vinculada_original}}</strong>, j&aacute; devidamente qualificadas e identificadas no instrumento origin&aacute;rio e em seus respectivos registros sist&ecirc;micos, resolvem firmar o presente <strong>TERMO ADITIVO DE CONVERS&Atilde;O DE LICENCIAMENTO SIMPLES PARA LICENCIAMENTO EXCLUSIVO COM PRORROGA&Ccedil;&Atilde;O DE VIG&Ecirc;NCIA</strong>, que se reger&aacute; pelas cl&aacute;usulas e condi&ccedil;&otilde;es abaixo:</p>

<h2><br />
<strong>CL&Aacute;USULA 1 &ndash; DO V&Iacute;NCULO COM O CONTRATO ORIGINAL</strong></h2>

<p><strong>1.1.</strong> O presente Termo Aditivo encontra-se integralmente vinculado ao Contrato de Licenciamento n&ordm; <strong>{{codigo_licenca_vinculada_original}}</strong>, ao qual se incorpora para todos os fins de direito.</p>

<p><strong>1.2.</strong> As qualifica&ccedil;&otilde;es dos <strong>CEDENTES</strong>, do <strong>RESPONS&Aacute;VEL/CONTRATANTE</strong> e do(s) <strong>ARTISTA(S)</strong> permanecem aquelas j&aacute; constantes do contrato origin&aacute;rio e de seus registros correspondentes no sistema, n&atilde;o havendo qualquer altera&ccedil;&atilde;o subjetiva nas partes vinculadas ao licenciamento.</p>

<p><strong>1.3.</strong> O presente instrumento possui natureza acess&oacute;ria e complementar ao contrato origin&aacute;rio, devendo ambos ser interpretados de forma conjunta, observada a preval&ecirc;ncia deste aditivo exclusivamente no que se refere &agrave; convers&atilde;o da modalidade de licenciamento da obra objeto da convers&atilde;o, &agrave; prorroga&ccedil;&atilde;o da vig&ecirc;ncia e &agrave;s condi&ccedil;&otilde;es econ&ocirc;micas espec&iacute;ficas aqui pactuadas.</p>

<h2><br />
<strong>CL&Aacute;USULA 2 &ndash; DO OBJETO DO ADITIVO</strong></h2>

<p><strong>2.1.</strong> O presente Termo Aditivo tem por objeto a <strong>convers&atilde;o da modalidade de licenciamento da obra musical identificada neste instrumento, originalmente licenciada em regime simples, para o regime exclusivo</strong>, bem como a <strong>prorroga&ccedil;&atilde;o da vig&ecirc;ncia do contrato origin&aacute;rio</strong> e o ajuste das condi&ccedil;&otilde;es econ&ocirc;micas correspondentes &agrave; contrata&ccedil;&atilde;o da licen&ccedil;a exclusiva.</p>

<p><strong>2.2.</strong> A convers&atilde;o prevista neste aditivo recai especificamente sobre a obra musical <strong>{{titulo_obra_convertida}}</strong>, integrante do contrato origin&aacute;rio, e n&atilde;o implica substitui&ccedil;&atilde;o do contrato-base, mas sim modifica&ccedil;&atilde;o superveniente da modalidade de explora&ccedil;&atilde;o da obra convertida, preservando-se a continuidade jur&iacute;dica do v&iacute;nculo contratual origin&aacute;rio.</p>

<p><strong>2.3.</strong> Permanecem inalterados, exceto naquilo que for expressamente modificado por este aditivo, o objeto contratual originalmente pactuado, a identifica&ccedil;&atilde;o das demais obras, fonogramas, produtos, pacotes de obras musicais, artistas, respons&aacute;veis, percentuais, territ&oacute;rios, modalidades de uso j&aacute; autorizadas, limita&ccedil;&otilde;es, obriga&ccedil;&otilde;es, responsabilidades e demais elementos constantes do contrato-base e de seus registros sist&ecirc;micos correspondentes.</p>

<h2><br />
<strong>CL&Aacute;USULA 3 &ndash; DA CONVERS&Atilde;O DA MODALIDADE DE LICENCIAMENTO</strong></h2>

<p><strong>3.1.</strong> A partir de <strong>{{data_eficacia_aditivo}}</strong>, a obra musical <strong>{{titulo_obra_convertida}}</strong>, anteriormente abrangida pelo licenciamento simples vinculado ao Contrato de Licenciamento n&ordm; <strong>{{codigo_licenca_vinculada_original}}</strong>, passa a vigorar sob a modalidade de <strong>licenciamento exclusivo</strong>, nos termos deste instrumento.</p>

<p><strong>3.2.</strong> A convers&atilde;o da modalidade produzir&aacute; efeitos <strong>prospectivos</strong>, passando a valer a partir da data de efic&aacute;cia deste aditivo, sem retroagir para desfazer, invalidar ou descaracterizar os efeitos regularmente produzidos pelo licenciamento simples anteriormente vigente.</p>

<p><strong>3.3.</strong> Em raz&atilde;o da convers&atilde;o para a modalidade exclusiva, a obra musical <strong>{{titulo_obra_convertida}}</strong> ficar&aacute; indispon&iacute;vel para <strong>novos licenciamentos a terceiros</strong> a partir da efic&aacute;cia deste aditivo, ressalvados os atos, autoriza&ccedil;&otilde;es e contratos validamente celebrados anteriormente, quando existentes, os quais permanecer&atilde;o regidos pelas condi&ccedil;&otilde;es em que foram constitu&iacute;dos.</p>

<p><strong>3.4.</strong> A convers&atilde;o para a modalidade exclusiva n&atilde;o implica nova&ccedil;&atilde;o, rescis&atilde;o ou extin&ccedil;&atilde;o do contrato origin&aacute;rio, constituindo modifica&ccedil;&atilde;o superveniente da modalidade de explora&ccedil;&atilde;o da obra convertida, com preserva&ccedil;&atilde;o da cadeia jur&iacute;dica e documental da licen&ccedil;a origin&aacute;ria.</p>

<h2><br />
<strong>CL&Aacute;USULA 4 &ndash; DA PRORROGA&Ccedil;&Atilde;O DE VIG&Ecirc;NCIA</strong></h2>

<p><strong>4.1.</strong> Fica prorrogada a vig&ecirc;ncia do licenciamento da obra musical objeto deste aditivo por per&iacute;odo adicional de <strong>{{prazo_adicional_exclusivo}}</strong>, contado de forma complementar &agrave; vig&ecirc;ncia ent&atilde;o existente no contrato origin&aacute;rio.</p>

<p><strong>4.2.</strong> Para todos os fins de direito e de operacionaliza&ccedil;&atilde;o sist&ecirc;mica, a prorroga&ccedil;&atilde;o ora pactuada preserva o per&iacute;odo remanescente ainda vigente da licen&ccedil;a simples origin&aacute;ria aplic&aacute;vel &agrave; obra convertida na data de efic&aacute;cia do presente aditivo e acrescenta, a esse saldo temporal, o prazo adicional da licen&ccedil;a exclusiva contratada.</p>

<p><strong>4.3.</strong> Em raz&atilde;o da convers&atilde;o e da prorroga&ccedil;&atilde;o ora formalizadas, a nova data final de vig&ecirc;ncia do licenciamento exclusivo da obra <strong>{{titulo_obra_convertida}}</strong> passar&aacute; a ser <strong>{{nova_vigencia_final}}</strong>, permanecendo &iacute;ntegros e cont&iacute;nuos os efeitos jur&iacute;dicos do contrato origin&aacute;rio no que couber.</p>

<p><strong>4.4.</strong> A nova vig&ecirc;ncia contratual resultante deste aditivo substitui, para fins de t&eacute;rmino da licen&ccedil;a exclusiva da obra convertida, a data final anteriormente vigente, sem preju&iacute;zo da continuidade e da unidade jur&iacute;dica do licenciamento originalmente celebrado.</p>

<h2><br />
<strong>CL&Aacute;USULA 5 &ndash; DO APROVEITAMENTO FINANCEIRO DO SALDO DA LICEN&Ccedil;A SIMPLES</strong></h2>

<p><strong>5.1.</strong> O valor correspondente ao per&iacute;odo remanescente n&atilde;o utilizado da <strong>fra&ccedil;&atilde;o econ&ocirc;mica da obra musical objeto da convers&atilde;o</strong>, integrante da licen&ccedil;a simples origin&aacute;ria, ser&aacute; aproveitado como <strong>cr&eacute;dito financeiro</strong> para fins de contrata&ccedil;&atilde;o da licen&ccedil;a exclusiva, mediante c&aacute;lculo proporcional ao saldo de vig&ecirc;ncia ainda existente em <strong>{{data_eficacia_aditivo}}</strong>, abatendo-se o montante apurado do valor bruto da licen&ccedil;a exclusiva contratada.</p>

<p><strong>5.2.</strong> Quando a licen&ccedil;a simples origin&aacute;ria abranger <strong>duas ou mais obras musicais licenciadas em conjunto</strong>, o cr&eacute;dito financeiro ser&aacute; calculado a partir do <strong>valor m&eacute;dio individual atribu&iacute;do &agrave; obra objeto da convers&atilde;o</strong>, obtido mediante a divis&atilde;o do valor total da licen&ccedil;a simples origin&aacute;ria pela quantidade de obras musicais integrantes do pacote licenciado, apurando-se, em seguida, o valor proporcional remanescente da obra convertida com base no prazo ainda n&atilde;o fru&iacute;do da licen&ccedil;a simples na data da convers&atilde;o.</p>

<p><strong>5.3.</strong> O c&aacute;lculo do cr&eacute;dito financeiro observar&aacute;, conforme o caso, a seguinte l&oacute;gica econ&ocirc;mica:<br />
I &ndash; apura&ccedil;&atilde;o do <strong>valor m&eacute;dio individual da obra convertida</strong> dentro do pacote simples origin&aacute;rio, mediante a divis&atilde;o do valor total da licen&ccedil;a simples pela quantidade de obras musicais integrantes do pacote;<br />
II &ndash; apura&ccedil;&atilde;o do <strong>valor mensal de refer&ecirc;ncia da obra convertida</strong>, mediante a divis&atilde;o do valor m&eacute;dio individual da obra pelo prazo total da licen&ccedil;a simples origin&aacute;ria;<br />
III &ndash; apura&ccedil;&atilde;o do <strong>cr&eacute;dito financeiro da convers&atilde;o</strong>, mediante a multiplica&ccedil;&atilde;o do valor mensal de refer&ecirc;ncia da obra convertida pela quantidade de meses remanescentes ainda n&atilde;o fru&iacute;dos na data de efic&aacute;cia deste aditivo.</p>

<p><strong>5.4.</strong> Para fins de registro e transpar&ecirc;ncia contratual, o c&aacute;lculo do cr&eacute;dito financeiro decorrente do saldo remanescente da licen&ccedil;a simples observar&aacute; os seguintes par&acirc;metros:</p>

<ul>
	<li>Valor total da licen&ccedil;a simples origin&aacute;ria: <strong>{{valor_total_licenca_simples_original}}</strong></li>
	<li>Quantidade de obras musicais integrantes do pacote simples origin&aacute;rio: <strong>{{quantidade_musicas_pacote_simples}}</strong></li>
	<li>Valor m&eacute;dio individual da obra convertida no pacote simples: <strong>{{valor_medio_por_musica_simples}}</strong></li>
	<li>Prazo total da licen&ccedil;a simples origin&aacute;ria: <strong>{{prazo_licenca_simples_original_meses}}</strong></li>
	<li>Valor mensal de refer&ecirc;ncia da obra convertida: <strong>{{valor_mensal_musica_simples}}</strong></li>
	<li>Meses remanescentes da obra convertida na data da convers&atilde;o: <strong>{{meses_remanescentes_musica_convertida}}</strong></li>
	<li>Cr&eacute;dito financeiro apurado para abatimento: <strong>{{credito_migracao_musica}}</strong></li>
</ul>

<p><strong>5.5.</strong> O cr&eacute;dito financeiro apurado nos termos desta cl&aacute;usula ser&aacute; abatido do valor bruto da licen&ccedil;a exclusiva contratada, compondo o c&aacute;lculo do valor l&iacute;quido devido em raz&atilde;o da convers&atilde;o.</p>

<p><strong>5.6.</strong> O aproveitamento financeiro do saldo remanescente da licen&ccedil;a simples possui natureza exclusivamente compensat&oacute;ria e comercial, n&atilde;o descaracterizando a autonomia econ&ocirc;mica da licen&ccedil;a exclusiva nem implicando restitui&ccedil;&atilde;o, devolu&ccedil;&atilde;o em esp&eacute;cie ou cancelamento retroativo do contrato origin&aacute;rio.</p>

<h2><br />
<strong>CL&Aacute;USULA 6 &ndash; DAS CONDI&Ccedil;&Otilde;ES ECON&Ocirc;MICAS DA LICEN&Ccedil;A EXCLUSIVA</strong></h2>

<p><strong>6.1.</strong> A licen&ccedil;a exclusiva contratada por meio deste aditivo, relativamente &agrave; obra musical <strong>{{titulo_obra_convertida}}</strong>, possui o valor bruto de <strong>{{valor_licenca_exclusiva_bruto}}</strong>.</p>

<p><strong>6.2.</strong> Do valor bruto da licen&ccedil;a exclusiva ser&aacute; abatido o cr&eacute;dito financeiro apurado nos termos da <strong>Cl&aacute;usula 5</strong>, correspondente ao saldo remanescente da fra&ccedil;&atilde;o econ&ocirc;mica da obra convertida dentro da licen&ccedil;a simples origin&aacute;ria, bem como eventuais descontos comerciais adicionais formalmente concedidos, quando houver.</p>

<p><strong>6.3.</strong> O valor final devido pela convers&atilde;o da licen&ccedil;a simples em exclusiva, ap&oacute;s a aplica&ccedil;&atilde;o dos abatimentos cab&iacute;veis, corresponder&aacute; a <strong>{{valor_licenca_exclusiva_final}}</strong>.</p>

<p><strong>6.4.</strong> Para fins de composi&ccedil;&atilde;o econ&ocirc;mica deste aditivo, ficam registrados os seguintes elementos:</p>

<ul>
	<li>Valor bruto da licen&ccedil;a exclusiva: <strong>{{valor_licenca_exclusiva_bruto}}</strong></li>
	<li>Cr&eacute;dito financeiro aproveitado da licen&ccedil;a simples: <strong>{{credito_migracao_musica}}</strong></li>
	<li>Desconto comercial adicional (se houver): <strong>{{desconto_comercial_exclusiva}}</strong></li>
	<li>Valor final da licen&ccedil;a exclusiva / valor l&iacute;quido do aditivo: <strong>{{valor_licenca_exclusiva_final}}</strong></li>
</ul>

<h2><br />
<strong>CL&Aacute;USULA 7 &ndash; DA MANUTEN&Ccedil;&Atilde;O DAS DEMAIS CONDI&Ccedil;&Otilde;ES CONTRATUAIS</strong></h2>

<p><strong>7.1.</strong> Permanecem integralmente v&aacute;lidas, ratificadas e em pleno vigor todas as cl&aacute;usulas, condi&ccedil;&otilde;es, obriga&ccedil;&otilde;es, declara&ccedil;&otilde;es, restri&ccedil;&otilde;es, responsabilidades, autoriza&ccedil;&otilde;es e disposi&ccedil;&otilde;es constantes do Contrato de Licenciamento n&ordm; <strong>{{codigo_licenca_vinculada_original}}</strong>, desde que n&atilde;o conflitantes com o presente Termo Aditivo.</p>

<p><strong>7.2.</strong> O presente aditivo n&atilde;o implica nova&ccedil;&atilde;o, substitui&ccedil;&atilde;o integral, rescis&atilde;o ou extin&ccedil;&atilde;o do contrato origin&aacute;rio, constituindo instrumento acess&oacute;rio de <strong>convers&atilde;o da modalidade contratual da obra objeto deste aditivo</strong>, <strong>prorroga&ccedil;&atilde;o de vig&ecirc;ncia</strong> e <strong>ajuste das condi&ccedil;&otilde;es econ&ocirc;micas correspondentes</strong>.</p>

<p><strong>7.3.</strong> O contrato origin&aacute;rio e o presente aditivo dever&atilde;o ser interpretados de forma conjunta e complementar, prevalecendo este instrumento exclusivamente no que se refere:<br />
I &ndash; &agrave; convers&atilde;o da modalidade simples para exclusiva da obra musical <strong>{{titulo_obra_convertida}}</strong>;<br />
II &ndash; &agrave; nova vig&ecirc;ncia aplic&aacute;vel &agrave; obra convertida;<br />
III &ndash; ao bloqueio de novos licenciamentos a terceiros da obra convertida a partir da efic&aacute;cia da exclusividade;<br />
IV &ndash; ao aproveitamento financeiro do saldo remanescente da fra&ccedil;&atilde;o econ&ocirc;mica da obra convertida dentro da licen&ccedil;a simples origin&aacute;ria; e<br />
V &ndash; &agrave;s condi&ccedil;&otilde;es econ&ocirc;micas espec&iacute;ficas da licen&ccedil;a exclusiva ora contratada.</p>

<h2><br />
<strong>CL&Aacute;USULA 8 &ndash; DA EFIC&Aacute;CIA</strong></h2>

<p><strong>8.1.</strong> O presente Termo Aditivo produzir&aacute; efeitos a partir de <strong>{{data_eficacia_aditivo}}</strong>, ficando a convers&atilde;o para a modalidade exclusiva, a prorroga&ccedil;&atilde;o da vig&ecirc;ncia e os efeitos econ&ocirc;micos aqui previstos subordinados a essa data.</p>

<p><strong>8.2.</strong> Este Termo Aditivo dever&aacute; ser interpretado em conjunto com o contrato origin&aacute;rio, prevalecendo, em caso de diverg&ecirc;ncia, exclusivamente as disposi&ccedil;&otilde;es deste instrumento no que se refere &agrave; convers&atilde;o da modalidade de licenciamento da obra objeto deste aditivo, &agrave; exclusividade, &agrave; nova vig&ecirc;ncia e &agrave;s condi&ccedil;&otilde;es econ&ocirc;micas do upgrade contratual.</p>

<hr />
<h2><strong>INFORMA&Ccedil;&Otilde;ES DE CONTROLE DO ADITIVO</strong></h2>

<p><strong>Tipo de Instrumento:</strong> Termo Aditivo de Convers&atilde;o de Licenciamento Simples para Licenciamento Exclusivo com Prorroga&ccedil;&atilde;o de Vig&ecirc;ncia<br />
Contrato Vinculado: <strong>{{codigo_licenca_vinculada_original}}</strong><br />
Obra Convertida: <strong>{{titulo_obra_convertida}}</strong><br />
Identificador da Obra Convertida: <strong>{{id_obra_convertida}}</strong><br />
<strong>Objeto do Aditivo:</strong> Convers&atilde;o da licen&ccedil;a simples da obra convertida em exclusiva, com prorroga&ccedil;&atilde;o de vig&ecirc;ncia e aproveitamento financeiro do saldo remanescente da fra&ccedil;&atilde;o econ&ocirc;mica correspondente no pacote origin&aacute;rio<br />
Prazo Adicional da Exclusiva: <strong>{{prazo_adicional_exclusivo}}</strong><br />
Nova Vig&ecirc;ncia Final: <strong>{{nova_vigencia_final}}</strong></p>

<h2>Dados da Licen&ccedil;a Simples Origin&aacute;ria</h2>

<p>Valor Total da Licen&ccedil;a Simples Origin&aacute;ria: <strong>{{valor_total_licenca_simples_original}}</strong><br />
Quantidade de M&uacute;sicas no Pacote Simples: <strong>{{quantidade_musicas_pacote_simples}}</strong><br />
Valor M&eacute;dio por M&uacute;sica no Pacote Simples: <strong>{{valor_medio_por_musica_simples}}</strong><br />
Prazo da Licen&ccedil;a Simples Origin&aacute;ria: <strong>{{prazo_licenca_simples_original_meses}}</strong><br />
Valor Mensal da M&uacute;sica Convertida na Simples: <strong>{{valor_mensal_musica_simples}}</strong><br />
Meses Remanescentes da M&uacute;sica Convertida: <strong>{{meses_remanescentes_musica_convertida}}</strong><br />
Cr&eacute;dito Financeiro Aproveitado: <strong>{{credito_migracao_musica}}</strong></p>

<h2>Dados da Licen&ccedil;a Exclusiva</h2>

<p>Valor Bruto da Licen&ccedil;a Exclusiva: <strong>{{valor_licenca_exclusiva_bruto}}</strong><br />
Desconto Comercial Adicional: <strong>{{desconto_comercial_exclusiva}}</strong><br />
Valor Final da Licen&ccedil;a Exclusiva / Valor L&iacute;quido do Aditivo: <strong>{{valor_licenca_exclusiva_final}}</strong></p>

<p>&nbsp;</p>

<p style="text-align: center;">{{assinatura_autorizante}}</p>',
                'description' => null,
                'version' => '1.0',
                'is_active' => 1,
                'requires_acceptance' => 1,
                'is_mandatory' => 1,
                'updated_at' => now(),
                'created_at' => now(),
            ]
        );

        DB::table('legal_templates')->updateOrInsert(
            ['slug' => 'termo-aditivo-de-prorrogacao-de-licenciamento-exclusivo'],
            [
                'title' => 'TERMO ADITIVO DE PRORROGAÇÃO DE LICENCIAMENTO EXCLUSIVO',
                'type' => 'contrato',
                'owner_type' => 'plataforma',
                'context_key' => 'TERMO_ADITIVO_DE_PRORROGACAO_DE_LICENCIAMENTO_EXCLUSIVO',
                'content' => '<h1 style="text-align: center;">TERMO ADITIVO DE PRORROGA&Ccedil;&Atilde;O DE LICENCIAMENTO EXCLUSIVO</h1>

<h3>&nbsp;</h3>

<p><strong>DADOS DO ADITIVO</strong></p>

<p>C&oacute;digo do Aditivo: <strong>{{codigo_aditivo}}</strong><br />
Identificador da Opera&ccedil;&atilde;o do Aditivo: <strong>{{id_operacao_aditivo}}</strong><br />
Vers&atilde;o Contratual do Aditivo: <strong>{{versao_contratual_aditivo}}</strong><br />
&nbsp;</p>

<p><strong>V&Iacute;NCULO COM O CONTRATO ORIGIN&Aacute;RIO</strong></p>

<p>Contrato Vinculado Original: <strong>{{codigo_licenca_vinculada_original}}</strong><br />
Identificador da Opera&ccedil;&atilde;o Vinculada Original: <strong>{{id_operacao_vinculada_original}}</strong><br />
Vers&atilde;o Contratual do Contrato Origin&aacute;rio: <strong>{{versao_contratual_contrato_original}}</strong><br />
&nbsp;</p>

<p><strong>IDENTIFICA&Ccedil;&Atilde;O DA OBRA OBJETO DA PRORROGA&Ccedil;&Atilde;O</strong></p>

<p>Obra Musical: <strong>{{titulo_obra}}</strong><br />
Identificador da Obra / Item do Pacote: <strong>{{id_obra}}</strong></p>

<p>Pelo presente instrumento particular, as partes vinculadas ao Contrato de Licenciamento n&ordm; <strong>{{codigo_licenca_vinculada_original}}</strong>, j&aacute; devidamente qualificadas e identificadas no instrumento origin&aacute;rio e em seus respectivos registros sist&ecirc;micos, resolvem firmar o presente <strong>TERMO ADITIVO DE PRORROGA&Ccedil;&Atilde;O DE LICENCIAMENTO EXCLUSIVO</strong>, que se reger&aacute; pelas cl&aacute;usulas e condi&ccedil;&otilde;es abaixo:<br />
&nbsp;</p>

<p><strong>CL&Aacute;USULA 1 &ndash; DO V&Iacute;NCULO COM O CONTRATO ORIGINAL</strong></p>

<p>1.1. O presente Termo Aditivo encontra-se integralmente vinculado ao Contrato de Licenciamento n&ordm; <strong>{{codigo_licenca_vinculada_original}}</strong>, ao qual se incorpora para todos os fins de direito.</p>

<p>1.2. As qualifica&ccedil;&otilde;es dos CEDENTES, do RESPONS&Aacute;VEL/CONTRATANTE e do(s) ARTISTA(S) permanecem aquelas j&aacute; constantes do contrato origin&aacute;rio e de seus registros correspondentes no sistema, n&atilde;o havendo qualquer altera&ccedil;&atilde;o subjetiva nas partes vinculadas ao licenciamento.</p>

<p>1.3. O presente instrumento possui natureza acess&oacute;ria e complementar ao contrato origin&aacute;rio, devendo ambos ser interpretados de forma conjunta, observada a preval&ecirc;ncia deste aditivo exclusivamente no que se refere &agrave; prorroga&ccedil;&atilde;o da vig&ecirc;ncia da licen&ccedil;a exclusiva e &agrave;s condi&ccedil;&otilde;es econ&ocirc;micas espec&iacute;ficas aqui pactuadas.<br />
&nbsp;</p>

<p><strong>CL&Aacute;USULA 2 &ndash; DO OBJETO DO ADITIVO</strong></p>

<p>2.1. O presente Termo Aditivo tem por objeto a prorroga&ccedil;&atilde;o da vig&ecirc;ncia da licen&ccedil;a exclusiva da obra musical identificada neste instrumento, preservando-se integralmente a modalidade exclusiva anteriormente contratada.</p>

<p>2.2. A prorroga&ccedil;&atilde;o prevista neste aditivo recai especificamente sobre a obra musical <strong>{{titulo_obra}}</strong>, integrante do contrato origin&aacute;rio e j&aacute; submetida ao regime de licenciamento exclusivo, n&atilde;o implicando nova concess&atilde;o de exclusividade, substitui&ccedil;&atilde;o do contrato-base ou modifica&ccedil;&atilde;o da modalidade contratual, mas apenas extens&atilde;o da vig&ecirc;ncia originalmente pactuada.</p>

<p>2.3. Permanecem inalterados, exceto naquilo que for expressamente modificado por este aditivo, o objeto contratual originalmente pactuado, a identifica&ccedil;&atilde;o das obras, fonogramas, produtos, pacotes de obras musicais, artistas, respons&aacute;veis, percentuais, territ&oacute;rios, modalidades de uso autorizadas, limita&ccedil;&otilde;es, obriga&ccedil;&otilde;es, responsabilidades e demais elementos constantes do contrato-base e dos aditivos anteriormente celebrados.<br />
&nbsp;</p>

<p><strong>CL&Aacute;USULA 3 &ndash; DA CONTINUIDADE DA EXCLUSIVIDADE</strong></p>

<p>3.1. A licen&ccedil;a exclusiva anteriormente concedida permanecer&aacute; plenamente vigente durante todo o per&iacute;odo adicional previsto neste aditivo, sem qualquer interrup&ccedil;&atilde;o da exclusividade.</p>

<p>3.2. A obra musical <strong>{{titulo_obra}}</strong> permanecer&aacute; indispon&iacute;vel para novos licenciamentos a terceiros durante toda a vig&ecirc;ncia da licen&ccedil;a exclusiva prorrogada, ressalvados apenas os atos, contratos e autoriza&ccedil;&otilde;es regularmente constitu&iacute;dos antes da concess&atilde;o da exclusividade.</p>

<p>3.3. A presente prorroga&ccedil;&atilde;o n&atilde;o implica nova&ccedil;&atilde;o, nova contrata&ccedil;&atilde;o da exclusividade, rescis&atilde;o, substitui&ccedil;&atilde;o ou extin&ccedil;&atilde;o do contrato origin&aacute;rio, constituindo mera continuidade temporal da licen&ccedil;a exclusiva anteriormente concedida.</p>

<p>3.4. Todos os direitos, restri&ccedil;&otilde;es, obriga&ccedil;&otilde;es, garantias e efeitos jur&iacute;dicos decorrentes da licen&ccedil;a exclusiva permanecem integralmente v&aacute;lidos durante todo o per&iacute;odo adicional ora contratado.<br />
&nbsp;</p>

<p><strong>CL&Aacute;USULA 4 &ndash; DA PRORROGA&Ccedil;&Atilde;O DE VIG&Ecirc;NCIA</strong></p>

<p>4.1. Fica prorrogada a vig&ecirc;ncia da licen&ccedil;a exclusiva da obra musical <strong>{{titulo_obra}}</strong> por per&iacute;odo adicional de <strong>{{prazo_prorrogacao}}</strong>.</p>

<p>4.2. O prazo adicional ser&aacute; contado imediatamente ap&oacute;s o t&eacute;rmino da vig&ecirc;ncia anteriormente existente, assegurando a continuidade ininterrupta da exclusividade.</p>

<p>4.3. A nova data final da licen&ccedil;a exclusiva da obra musical <strong>{{titulo_obra}}</strong> passar&aacute; a ser <strong>{{nova_vigencia_final}}</strong>, permanecendo &iacute;ntegros e cont&iacute;nuos todos os efeitos jur&iacute;dicos do contrato origin&aacute;rio e dos aditivos anteriormente celebrados.</p>

<p>4.4. A nova vig&ecirc;ncia contratual resultante deste aditivo substitui exclusivamente a data final anteriormente vigente para a licen&ccedil;a exclusiva da obra objeto deste instrumento, permanecendo inalteradas todas as demais condi&ccedil;&otilde;es contratuais.<br />
&nbsp;</p>

<p><strong>CL&Aacute;USULA 5 &ndash; DAS CONDI&Ccedil;&Otilde;ES ECON&Ocirc;MICAS</strong></p>

<p>5.1. A prorroga&ccedil;&atilde;o da licen&ccedil;a exclusiva da obra musical <strong>{{titulo_obra}}</strong> possui o valor bruto de <strong>{{valor_prorrogacao_bruto}}</strong>.</p>

<p>5.2. Sobre o valor bruto poder&atilde;o incidir descontos comerciais formalmente concedidos, quando houver.</p>

<p>5.3. O valor final devido pela presente prorroga&ccedil;&atilde;o da licen&ccedil;a exclusiva corresponder&aacute; a <strong>{{valor_prorrogacao_final}}</strong>.</p>

<p>5.4. Para fins de composi&ccedil;&atilde;o econ&ocirc;mica deste aditivo, ficam registrados os seguintes elementos:</p>

<p>Valor bruto da prorroga&ccedil;&atilde;o: <strong>{{valor_prorrogacao_bruto}}</strong><br />
Desconto comercial adicional (se houver): <strong>{{desconto_comercial}}</strong><br />
Valor final da prorroga&ccedil;&atilde;o: <strong>{{valor_prorrogacao_final}}</strong><br />
&nbsp;</p>

<p><strong>CL&Aacute;USULA 6 &ndash; DA MANUTEN&Ccedil;&Atilde;O DAS DEMAIS CONDI&Ccedil;&Otilde;ES CONTRATUAIS</strong></p>

<p>6.1. Permanecem integralmente v&aacute;lidas, ratificadas e em pleno vigor todas as cl&aacute;usulas, condi&ccedil;&otilde;es, obriga&ccedil;&otilde;es, declara&ccedil;&otilde;es, restri&ccedil;&otilde;es, responsabilidades, autoriza&ccedil;&otilde;es e disposi&ccedil;&otilde;es constantes do Contrato de Licenciamento n&ordm; <strong>{{codigo_licenca_vinculada_original}}</strong>, bem como dos eventuais termos aditivos anteriormente celebrados, desde que n&atilde;o conflitantes com o presente instrumento.</p>

<p>6.2. O presente Termo Aditivo n&atilde;o implica nova&ccedil;&atilde;o, substitui&ccedil;&atilde;o integral, rescis&atilde;o, extin&ccedil;&atilde;o ou celebra&ccedil;&atilde;o de novo contrato de licenciamento, constituindo instrumento acess&oacute;rio destinado exclusivamente &agrave; prorroga&ccedil;&atilde;o da vig&ecirc;ncia da licen&ccedil;a exclusiva anteriormente concedida e ao ajuste das condi&ccedil;&otilde;es econ&ocirc;micas correspondentes.</p>

<p>6.3. O contrato origin&aacute;rio, os eventuais aditivos anteriormente celebrados e o presente instrumento dever&atilde;o ser interpretados de forma conjunta e complementar, prevalecendo este aditivo exclusivamente no que se refere:</p>

<p>I &ndash; &agrave; prorroga&ccedil;&atilde;o da vig&ecirc;ncia da licen&ccedil;a exclusiva da obra musical <strong>{{titulo_obra}}</strong>;<br />
<br />
II &ndash; &agrave; nova data final de vig&ecirc;ncia da licen&ccedil;a exclusiva;<br />
<br />
III &ndash; &agrave; continuidade ininterrupta dos efeitos jur&iacute;dicos da exclusividade anteriormente concedida; e<br />
<br />
IV &ndash; &agrave;s condi&ccedil;&otilde;es econ&ocirc;micas espec&iacute;ficas da presente prorroga&ccedil;&atilde;o.</p>

<p>6.4. A celebra&ccedil;&atilde;o deste Termo Aditivo n&atilde;o afasta, limita ou modifica quaisquer direitos adquiridos, obriga&ccedil;&otilde;es assumidas, garantias prestadas ou responsabilidades previstas no contrato origin&aacute;rio e nos aditivos anteriores, permanecendo todos plenamente eficazes durante o per&iacute;odo prorrogado.</p>

<p>6.5. A presente prorroga&ccedil;&atilde;o n&atilde;o altera a ordem de prefer&ecirc;ncia, titularidade, abrang&ecirc;ncia da exclusividade ou quaisquer demais direitos anteriormente concedidos, limitando-se exclusivamente &agrave; extens&atilde;o do prazo de vig&ecirc;ncia da licen&ccedil;a exclusiva nas condi&ccedil;&otilde;es ora pactuadas.<br />
&nbsp;</p>

<p><strong>CL&Aacute;USULA 7 &ndash; DA EFIC&Aacute;CIA</strong></p>

<p>7.1. O presente Termo Aditivo produzir&aacute; efeitos a partir de <strong>{{data_eficacia_aditivo}}</strong>, ficando a prorroga&ccedil;&atilde;o da licen&ccedil;a exclusiva e os efeitos econ&ocirc;micos aqui previstos subordinados a essa data.</p>

<p>7.2. A prorroga&ccedil;&atilde;o da licen&ccedil;a exclusiva produzir&aacute; efeitos de forma imediatamente subsequente ao t&eacute;rmino da vig&ecirc;ncia anteriormente existente, assegurando a continuidade jur&iacute;dica e operacional da exclusividade, sem qualquer solu&ccedil;&atilde;o de continuidade.</p>

<p>7.3. Caso este Termo Aditivo seja firmado antes do encerramento da vig&ecirc;ncia da licen&ccedil;a exclusiva atualmente em vigor, sua efic&aacute;cia quanto ao prazo adicional observar&aacute; automaticamente a data final da vig&ecirc;ncia ent&atilde;o existente, acrescendo-se o per&iacute;odo ora contratado sem interrup&ccedil;&atilde;o da exclusividade.</p>

<p>7.4. Este Termo Aditivo dever&aacute; ser interpretado em conjunto com o contrato origin&aacute;rio e com os eventuais aditivos anteriormente celebrados, prevalecendo, em caso de diverg&ecirc;ncia, exclusivamente as disposi&ccedil;&otilde;es deste instrumento no que se refere &agrave; nova vig&ecirc;ncia da licen&ccedil;a exclusiva e &agrave;s respectivas condi&ccedil;&otilde;es econ&ocirc;micas.<br />
&nbsp;</p>

<h3><strong>INFORMA&Ccedil;&Otilde;ES DE CONTROLE DO ADITIVO</strong></h3>

<p>Tipo de Instrumento:<br />
Termo Aditivo de Prorroga&ccedil;&atilde;o de Licenciamento Exclusivo</p>

<p>Contrato Vinculado:<br />
<strong>{{codigo_licenca_vinculada_original}}</strong></p>

<p>Identificador da Opera&ccedil;&atilde;o Vinculada:<br />
<strong>{{id_operacao_vinculada_original}}</strong></p>

<p>Obra Musical:<br />
<strong>{{titulo_obra}}</strong></p>

<p>Identificador da Obra:<br />
<strong>{{id_obra}}</strong></p>

<p>Objeto do Aditivo:<br />
Prorroga&ccedil;&atilde;o da vig&ecirc;ncia da licen&ccedil;a exclusiva anteriormente concedida &agrave; obra musical identificada neste instrumento, preservando-se integralmente a continuidade da exclusividade e ajustando-se as condi&ccedil;&otilde;es econ&ocirc;micas correspondentes.</p>

<p>Prazo Adicional da Prorroga&ccedil;&atilde;o:<br />
<strong>{{prazo_prorrogacao}}</strong></p>

<p>Nova Vig&ecirc;ncia Final:<br />
<strong>{{nova_vigencia_final}}</strong><br />
&nbsp;</p>

<h3><strong>DADOS ECON&Ocirc;MICOS DA PRORROGA&Ccedil;&Atilde;O</strong></h3>

<p>Valor Bruto da Prorroga&ccedil;&atilde;o:<br />
<strong>{{valor_prorrogacao_bruto}}</strong></p>

<p>Desconto Comercial Adicional:<br />
<strong>{{desconto_comercial}}</strong></p>

<p>Valor Final da Prorroga&ccedil;&atilde;o:<br />
<strong>{{valor_prorrogacao_final}}</strong></p>

<p style="text-align:center;"><strong>{{assinatura_autorizante}}</strong></p>',
                'description' => null,
                'version' => '1.0',
                'is_active' => 1,
                'requires_acceptance' => 1,
                'is_mandatory' => 1,
                'updated_at' => now(),
                'created_at' => now(),
            ]
        );

        $ltId_63 = DB::table('legal_templates')->where('slug', 'termo-aditivo-de-prorrogacao-de-vigencia-de-licenciamento-simples')->value('id');

        DB::table('consent_versions')->updateOrInsert(
            [
                'context_key' => 'TERMO_ADITIVO_DE_PRORROGACAO_DE_VIGENCIA_DE_LICENCIAMENTO_SIMPLES',
                'version' => '1.0',
            ],
            [
                'type' => 'contrato',
                'owner_type' => 'plataforma',
                'title' => 'Termo Aditivo de Prorrogação de Vigência de Licenciamento Simples',
                'legal_template_id' => $ltId_63,
                'description' => 'Criado a partir do template: Termo Aditivo de Prorrogação de Vigência de Licenciamento Simples',
                'content_html' => '<h1>TERMO ADITIVO DE PRORROGA&Ccedil;&Atilde;O DE VIG&Ecirc;NCIA DE LICENCIAMENTO SIMPLES</h1>

<h2>DADOS DO ADITIVO</h2>

<p><strong>C&oacute;digo do Aditivo:</strong> {{codigo_aditivo}}<br />
<strong>Identificador da Opera&ccedil;&atilde;o do Aditivo:</strong> {{id_operacao_aditivo}}</p>

<p><strong>Contrato Vinculado Original:</strong> {{codigo_licenca_vinculada_original}}<br />
<strong>Identificador da Opera&ccedil;&atilde;o Vinculada Original:</strong> {{id_operacao_vinculada_original}}<br />
<strong>Vers&atilde;o Contratual do Contrato Original:</strong> {{versao_contratual_contrato_original}}</p>

<p>Pelo presente instrumento particular, as partes vinculadas ao <strong>Contrato de Licenciamento n&ordm; {{codigo_licenca_vinculada_original}}</strong>, j&aacute; devidamente qualificadas e identificadas no instrumento origin&aacute;rio e em seus respectivos registros sist&ecirc;micos, resolvem firmar o presente <strong>TERMO ADITIVO DE PRORROGA&Ccedil;&Atilde;O DE VIG&Ecirc;NCIA DE LICENCIAMENTO SIMPLES</strong>, que se reger&aacute; pelas cl&aacute;usulas e condi&ccedil;&otilde;es abaixo:</p>

<h2>CL&Aacute;USULA 1 &ndash; DO V&Iacute;NCULO COM O CONTRATO ORIGINAL</h2>

<p><strong>1.1.</strong> O presente Termo Aditivo encontra-se integralmente vinculado ao <strong>Contrato de Licenciamento n&ordm; {{codigo_licenca_vinculada_original}}</strong>, ao qual se incorpora para todos os fins de direito.</p>

<p><strong>1.2.</strong> As qualifica&ccedil;&otilde;es dos <strong>CEDENTES</strong>, do <strong>RESPONS&Aacute;VEL/CONTRATANTE</strong> e do(s) <strong>ARTISTA(S)</strong> permanecem aquelas j&aacute; constantes do contrato origin&aacute;rio e de seus registros correspondentes no sistema, n&atilde;o havendo qualquer altera&ccedil;&atilde;o subjetiva nas partes vinculadas ao licenciamento.</p>

<h2>CL&Aacute;USULA 2 &ndash; DO OBJETO DO ADITIVO</h2>

<p><strong>2.1.</strong> O presente Termo Aditivo tem por objeto exclusivamente a <strong>prorroga&ccedil;&atilde;o da vig&ecirc;ncia</strong> do licenciamento previsto no contrato origin&aacute;rio, sem modifica&ccedil;&atilde;o do escopo material da autoriza&ccedil;&atilde;o/licen&ccedil;a j&aacute; concedida.</p>

<p><strong>2.2.</strong> Permanecem inalterados o objeto contratual originalmente pactuado, a identifica&ccedil;&atilde;o das obras musicais, fonogramas, produtos, pacotes de obras musicais, artistas, respons&aacute;veis, percentuais, territ&oacute;rios, modalidades de uso, condi&ccedil;&otilde;es econ&ocirc;micas, limita&ccedil;&otilde;es, obriga&ccedil;&otilde;es e demais elementos j&aacute; previstos no contrato-base e em seus registros sist&ecirc;micos correspondentes.</p>

<h2>CL&Aacute;USULA 3 &ndash; DA PRORROGA&Ccedil;&Atilde;O DE VIG&Ecirc;NCIA</h2>

<p><strong>3.1.</strong> Fica prorrogada a vig&ecirc;ncia do <strong>Contrato de Licenciamento n&ordm; {{codigo_licenca_vinculada_original}}</strong> por per&iacute;odo adicional de <strong>{{prazo_adicional}}</strong>, contado a partir do t&eacute;rmino da vig&ecirc;ncia ent&atilde;o em curso no contrato origin&aacute;rio.</p>

<p><strong>3.2.</strong> Em raz&atilde;o da prorroga&ccedil;&atilde;o ora pactuada, a licen&ccedil;a passar&aacute; a vigorar at&eacute; <strong>{{nova_vigencia_final}}</strong>, mantidos, durante todo o per&iacute;odo adicional, os efeitos jur&iacute;dicos, limita&ccedil;&otilde;es, condi&ccedil;&otilde;es de explora&ccedil;&atilde;o e demais disposi&ccedil;&otilde;es do instrumento origin&aacute;rio.</p>

<h2>CL&Aacute;USULA 4 &ndash; DA MANUTEN&Ccedil;&Atilde;O DA MODALIDADE DE LICENCIAMENTO</h2>

<p><strong>4.1.</strong> A presente prorroga&ccedil;&atilde;o <strong>n&atilde;o altera a natureza jur&iacute;dica da licen&ccedil;a originalmente contratada</strong>, permanecendo em pleno vigor a modalidade de <strong>licenciamento simples</strong> prevista no contrato origin&aacute;rio.</p>

<p><strong>4.2.</strong> Em raz&atilde;o da natureza <strong>n&atilde;o exclusiva</strong> do licenciamento simples, a prorroga&ccedil;&atilde;o ora formalizada <strong>n&atilde;o importa em exclusividade, prefer&ecirc;ncia, reserva de cat&aacute;logo ou bloqueio de explora&ccedil;&atilde;o da obra</strong>, permanecendo os CEDENTES aptos a autorizar novos licenciamentos da(s) obra(s), inclusive para terceiros, nos limites permitidos pelo contrato origin&aacute;rio e pela legisla&ccedil;&atilde;o aplic&aacute;vel.</p>

<p><strong>4.3.</strong> O presente Termo Aditivo limita-se &agrave; extens&atilde;o temporal da vig&ecirc;ncia do licenciamento originalmente contratado, sem conferir ao RESPONS&Aacute;VEL/CONTRATANTE ou ao(s) ARTISTA(S) qualquer direito adicional al&eacute;m daqueles j&aacute; previstos no contrato-base.</p>

<h2>CL&Aacute;USULA 5 &ndash; DA MANUTEN&Ccedil;&Atilde;O INTEGRAL DAS DEMAIS CONDI&Ccedil;&Otilde;ES</h2>

<p><strong>5.1.</strong> Permanecem integralmente v&aacute;lidas, ratificadas e em pleno vigor todas as cl&aacute;usulas, condi&ccedil;&otilde;es, obriga&ccedil;&otilde;es, declara&ccedil;&otilde;es, restri&ccedil;&otilde;es, responsabilidades, autoriza&ccedil;&otilde;es e disposi&ccedil;&otilde;es constantes do <strong>Contrato de Licenciamento n&ordm; {{codigo_licenca_vinculada_original}}</strong>, desde que n&atilde;o conflitantes com o presente Termo Aditivo.</p>

<p><strong>5.2.</strong> O presente aditivo n&atilde;o implica nova&ccedil;&atilde;o, substitui&ccedil;&atilde;o ou extin&ccedil;&atilde;o do contrato origin&aacute;rio, constituindo apenas instrumento acess&oacute;rio de extens&atilde;o do prazo de vig&ecirc;ncia da licen&ccedil;a, preservando-se a continuidade jur&iacute;dica do licenciamento anteriormente formalizado.</p>

<h2>CL&Aacute;USULA 6 &ndash; DA EFIC&Aacute;CIA</h2>

<p><strong>6.1.</strong> O presente Termo Aditivo produzir&aacute; efeitos a partir de sua assinatura eletr&ocirc;nica, ficando sua efic&aacute;cia material vinculada &agrave; prorroga&ccedil;&atilde;o da vig&ecirc;ncia do contrato-base nos termos aqui previstos.</p>

<p><strong>6.2.</strong> Este Termo Aditivo dever&aacute; ser interpretado em conjunto com o contrato origin&aacute;rio, prevalecendo, em caso de diverg&ecirc;ncia, exclusivamente as disposi&ccedil;&otilde;es deste instrumento no que se refere &agrave; prorroga&ccedil;&atilde;o do prazo de vig&ecirc;ncia.</p>

<h2>INFORMA&Ccedil;&Otilde;ES DE CONTROLE DO ADITIVO</h2>

<p><strong>Tipo de Instrumento:</strong> Termo Aditivo de Prorroga&ccedil;&atilde;o de Vig&ecirc;ncia de Licenciamento Simples<br />
<strong>Contrato Vinculado:</strong> {{codigo_licenca_vinculada_original}}<br />
<strong>Objeto do Aditivo:</strong> Extens&atilde;o do prazo de vig&ecirc;ncia da licen&ccedil;a contratada<br />
<strong>Modalidade da Licen&ccedil;a:</strong> Licenciamento Simples<br />
<strong>Prazo Adicional:</strong> {{prazo_adicional}}<br />
<strong>Nova Vig&ecirc;ncia Final:</strong> {{nova_vigencia_final}}</p>',
                'summary' => null,
                'published_at' => '2026-06-25 21:56:42',
                'is_global' => 0,
                'is_v2_enabled' => 1,
                'updated_at' => now(),
                'created_at' => now(),
            ]
        );

        $ltId_64 = DB::table('legal_templates')->where('slug', 'termo-aditivo-de-prorrogacao-de-vigencia-de-licenciamento-simples')->value('id');

        DB::table('consent_versions')->updateOrInsert(
            [
                'context_key' => 'TERMO_ADITIVO_DE_PRORROGACAO_DE_VIGENCIA_DE_LICENCIAMENTO_SIMPLES',
                'version' => '2.0',
            ],
            [
                'type' => 'contrato',
                'owner_type' => 'plataforma',
                'title' => 'Termo Aditivo de Prorrogação de Vigência de Licenciamento Simples',
                'legal_template_id' => $ltId_64,
                'description' => 'Criado a partir do template: Termo Aditivo de Prorrogação de Vigência de Licenciamento Simples',
                'content_html' => '<h1>TERMO ADITIVO DE PRORROGA&Ccedil;&Atilde;O DE VIG&Ecirc;NCIA DE LICENCIAMENTO SIMPLES</h1>

<h2>DADOS DO ADITIVO</h2>

<p><strong>C&oacute;digo do Aditivo:</strong> {{codigo_aditivo}}<br />
<strong>Identificador da Opera&ccedil;&atilde;o do Aditivo:</strong> {{id_operacao_aditivo}}</p>

<p><strong>Contrato Vinculado Original:</strong> {{codigo_licenca_vinculada_original}}<br />
<strong>Identificador da Opera&ccedil;&atilde;o Vinculada Original:</strong> {{id_operacao_vinculada_original}}<br />
<strong>Vers&atilde;o Contratual do Contrato Original:</strong> {{versao_contratual_contrato_original}}</p>

<p>Pelo presente instrumento particular, as partes vinculadas ao <strong>Contrato de Licenciamento n&ordm; {{codigo_licenca_vinculada_original}}</strong>, j&aacute; devidamente qualificadas e identificadas no instrumento origin&aacute;rio e em seus respectivos registros sist&ecirc;micos, resolvem firmar o presente <strong>TERMO ADITIVO DE PRORROGA&Ccedil;&Atilde;O DE VIG&Ecirc;NCIA DE LICENCIAMENTO SIMPLES</strong>, que se reger&aacute; pelas cl&aacute;usulas e condi&ccedil;&otilde;es abaixo:</p>

<h2>CL&Aacute;USULA 1 &ndash; DO V&Iacute;NCULO COM O CONTRATO ORIGINAL</h2>

<p><strong>1.1.</strong> O presente Termo Aditivo encontra-se integralmente vinculado ao <strong>Contrato de Licenciamento n&ordm; {{codigo_licenca_vinculada_original}}</strong>, ao qual se incorpora para todos os fins de direito.</p>

<p><strong>1.2.</strong> As qualifica&ccedil;&otilde;es dos <strong>CEDENTES</strong>, do <strong>RESPONS&Aacute;VEL/CONTRATANTE</strong> e do(s) <strong>ARTISTA(S)</strong> permanecem aquelas j&aacute; constantes do contrato origin&aacute;rio e de seus registros correspondentes no sistema, n&atilde;o havendo qualquer altera&ccedil;&atilde;o subjetiva nas partes vinculadas ao licenciamento.</p>

<h2>CL&Aacute;USULA 2 &ndash; DO OBJETO DO ADITIVO</h2>

<p><strong>2.1.</strong> O presente Termo Aditivo tem por objeto exclusivamente a <strong>prorroga&ccedil;&atilde;o da vig&ecirc;ncia</strong> do licenciamento previsto no contrato origin&aacute;rio, sem modifica&ccedil;&atilde;o do escopo material da autoriza&ccedil;&atilde;o/licen&ccedil;a j&aacute; concedida.</p>

<p><strong>2.2.</strong> Permanecem inalterados o objeto contratual originalmente pactuado, a identifica&ccedil;&atilde;o das obras musicais, fonogramas, produtos, pacotes de obras musicais, artistas, respons&aacute;veis, percentuais, territ&oacute;rios, modalidades de uso, condi&ccedil;&otilde;es econ&ocirc;micas, limita&ccedil;&otilde;es, obriga&ccedil;&otilde;es e demais elementos j&aacute; previstos no contrato-base e em seus registros sist&ecirc;micos correspondentes.</p>

<h2>CL&Aacute;USULA 3 &ndash; DA PRORROGA&Ccedil;&Atilde;O DE VIG&Ecirc;NCIA</h2>

<p><strong>3.1.</strong> Fica prorrogada a vig&ecirc;ncia do <strong>Contrato de Licenciamento n&ordm; {{codigo_licenca_vinculada_original}}</strong> por per&iacute;odo adicional de <strong>{{prazo_adicional}}</strong>, contado a partir do t&eacute;rmino da vig&ecirc;ncia ent&atilde;o em curso no contrato origin&aacute;rio.</p>

<p><strong>3.2.</strong> Em raz&atilde;o da prorroga&ccedil;&atilde;o ora pactuada, a licen&ccedil;a passar&aacute; a vigorar at&eacute; <strong>{{nova_vigencia_final}}</strong>, mantidos, durante todo o per&iacute;odo adicional, os efeitos jur&iacute;dicos, limita&ccedil;&otilde;es, condi&ccedil;&otilde;es de explora&ccedil;&atilde;o e demais disposi&ccedil;&otilde;es do instrumento origin&aacute;rio.</p>

<h2>CL&Aacute;USULA 4 &ndash; DA MANUTEN&Ccedil;&Atilde;O DA MODALIDADE DE LICENCIAMENTO</h2>

<p><strong>4.1.</strong> A presente prorroga&ccedil;&atilde;o <strong>n&atilde;o altera a natureza jur&iacute;dica da licen&ccedil;a originalmente contratada</strong>, permanecendo em pleno vigor a modalidade de <strong>licenciamento simples</strong> prevista no contrato origin&aacute;rio.</p>

<p><strong>4.2.</strong> Em raz&atilde;o da natureza <strong>n&atilde;o exclusiva</strong> do licenciamento simples, a prorroga&ccedil;&atilde;o ora formalizada <strong>n&atilde;o importa em exclusividade, prefer&ecirc;ncia, reserva de cat&aacute;logo ou bloqueio de explora&ccedil;&atilde;o da obra</strong>, permanecendo os CEDENTES aptos a autorizar novos licenciamentos da(s) obra(s), inclusive para terceiros, nos limites permitidos pelo contrato origin&aacute;rio e pela legisla&ccedil;&atilde;o aplic&aacute;vel.</p>

<p><strong>4.3.</strong> O presente Termo Aditivo limita-se &agrave; extens&atilde;o temporal da vig&ecirc;ncia do licenciamento originalmente contratado, sem conferir ao RESPONS&Aacute;VEL/CONTRATANTE ou ao(s) ARTISTA(S) qualquer direito adicional al&eacute;m daqueles j&aacute; previstos no contrato-base.</p>

<h2>CL&Aacute;USULA 5 &ndash; DA MANUTEN&Ccedil;&Atilde;O INTEGRAL DAS DEMAIS CONDI&Ccedil;&Otilde;ES</h2>

<p><strong>5.1.</strong> Permanecem integralmente v&aacute;lidas, ratificadas e em pleno vigor todas as cl&aacute;usulas, condi&ccedil;&otilde;es, obriga&ccedil;&otilde;es, declara&ccedil;&otilde;es, restri&ccedil;&otilde;es, responsabilidades, autoriza&ccedil;&otilde;es e disposi&ccedil;&otilde;es constantes do <strong>Contrato de Licenciamento n&ordm; {{codigo_licenca_vinculada_original}}</strong>, desde que n&atilde;o conflitantes com o presente Termo Aditivo.</p>

<p><strong>5.2.</strong> O presente aditivo n&atilde;o implica nova&ccedil;&atilde;o, substitui&ccedil;&atilde;o ou extin&ccedil;&atilde;o do contrato origin&aacute;rio, constituindo apenas instrumento acess&oacute;rio de extens&atilde;o do prazo de vig&ecirc;ncia da licen&ccedil;a, preservando-se a continuidade jur&iacute;dica do licenciamento anteriormente formalizado.</p>

<h2>CL&Aacute;USULA 6 &ndash; DA EFIC&Aacute;CIA</h2>

<p><strong>6.1.</strong> O presente Termo Aditivo produzir&aacute; efeitos a partir de sua assinatura eletr&ocirc;nica, ficando sua efic&aacute;cia material vinculada &agrave; prorroga&ccedil;&atilde;o da vig&ecirc;ncia do contrato-base nos termos aqui previstos.</p>

<p><strong>6.2.</strong> Este Termo Aditivo dever&aacute; ser interpretado em conjunto com o contrato origin&aacute;rio, prevalecendo, em caso de diverg&ecirc;ncia, exclusivamente as disposi&ccedil;&otilde;es deste instrumento no que se refere &agrave; prorroga&ccedil;&atilde;o do prazo de vig&ecirc;ncia.</p>

<h2>INFORMA&Ccedil;&Otilde;ES DE CONTROLE DO ADITIVO</h2>

<p><strong>Tipo de Instrumento:</strong> Termo Aditivo de Prorroga&ccedil;&atilde;o de Vig&ecirc;ncia de Licenciamento Simples<br />
<strong>Contrato Vinculado:</strong> {{codigo_licenca_vinculada_original}}<br />
<strong>Objeto do Aditivo:</strong> Extens&atilde;o do prazo de vig&ecirc;ncia da licen&ccedil;a contratada<br />
<strong>Modalidade da Licen&ccedil;a:</strong> Licenciamento Simples<br />
<strong>Prazo Adicional:</strong> {{prazo_adicional}}<br />
<strong>Nova Vig&ecirc;ncia Final:</strong> {{nova_vigencia_final}}</p><p>&nbsp;</p>{{assinatura_autorizante}}',
                'summary' => null,
                'published_at' => '2026-06-25 22:28:41',
                'is_global' => 0,
                'is_v2_enabled' => 1,
                'updated_at' => now(),
                'created_at' => now(),
            ]
        );

        $ltId_65 = DB::table('legal_templates')->where('slug', 'termo-aditivo-de-conversao-de-licenciamento-simples-para-licenciamento-exclusivo-com-prorrogacao-de-vigencia')->value('id');

        DB::table('consent_versions')->updateOrInsert(
            [
                'context_key' => 'TERMO_ADITIVO_DE_CONVERSAO_DE_LICENCIAMENTO_SIMPLES_PARA_EXCLUSIVO',
                'version' => '1.0',
            ],
            [
                'type' => 'contrato',
                'owner_type' => 'plataforma',
                'title' => 'Termo Aditivo de Conversão de Licenciamento Simples para Licenciamento Exclusivo com Prorrogação de Vigência',
                'legal_template_id' => $ltId_65,
                'description' => 'Criado a partir do template: Termo Aditivo de Conversão de Licenciamento Simples para Licenciamento Exclusivo com Prorrogação de Vigência',
                'content_html' => '<h1 data-end="528" data-section-id="jjvn9s" data-start="418">TERMO ADITIVO DE CONVERS&Atilde;O DE LICENCIAMENTO SIMPLES PARA LICENCIAMENTO EXCLUSIVO COM PRORROGA&Ccedil;&Atilde;O DE VIG&Ecirc;NCIA</h1>

<h2 data-end="549" data-section-id="1u0fu1n" data-start="530">DADOS DO ADITIVO</h2>

<p data-end="725" data-start="550"><strong data-end="572" data-start="550">C&oacute;digo do Aditivo:</strong> {{codigo_aditivo}}<br data-end="594" data-start="591" />
<strong data-end="635" data-start="594">Identificador da Opera&ccedil;&atilde;o do Aditivo:</strong> {{id_operacao_aditivo}}<br data-end="662" data-start="659" />
<strong data-end="695" data-start="662">Vers&atilde;o Contratual do Aditivo:</strong> {{versao_contratual_aditivo}}</p>

<h2 data-end="763" data-section-id="p559mc" data-start="727">V&Iacute;NCULO COM O CONTRATO ORIGIN&Aacute;RIO</h2>

<p data-end="1009" data-start="764"><strong data-end="796" data-start="764">Contrato Vinculado Original:</strong> {{codigo_licenca_vinculada_original}}<br data-end="837" data-start="834" />
<strong data-end="886" data-start="837">Identificador da Opera&ccedil;&atilde;o Vinculada Original:</strong> {{id_operacao_vinculada_original}}<br data-end="924" data-start="921" />
<strong data-end="969" data-start="924">Vers&atilde;o Contratual do Contrato Origin&aacute;rio:</strong> {{versao_contratual_contrato_original}}</p>

<h2 data-end="1055" data-section-id="1nhpv8j" data-start="1011">IDENTIFICA&Ccedil;&Atilde;O DA OBRA OBJETO DA CONVERS&Atilde;O</h2>

<p data-end="1195" data-start="1056"><strong data-end="1099" data-start="1056">Obra Musical Convertida para Exclusiva:</strong> {{titulo_obra_convertida}}<br data-end="1129" data-start="1126" />
<strong data-end="1172" data-start="1129">Identificador da Obra:</strong> {{id_obra_convertida}}</p>

<p data-end="1635" data-start="1197">Pelo presente instrumento particular, as partes vinculadas ao <strong data-end="1329" data-start="1259">Contrato de Licenciamento n&ordm; {{codigo_licenca_vinculada_original}}</strong>, j&aacute; devidamente qualificadas e identificadas no instrumento origin&aacute;rio e em seus respectivos registros sist&ecirc;micos, resolvem firmar o presente <strong data-end="1584" data-start="1472">TERMO ADITIVO DE CONVERS&Atilde;O DE LICENCIAMENTO SIMPLES PARA LICENCIAMENTO EXCLUSIVO COM PRORROGA&Ccedil;&Atilde;O DE VIG&Ecirc;NCIA</strong>, que se reger&aacute; pelas cl&aacute;usulas e condi&ccedil;&otilde;es abaixo:</p>

<hr data-end="1640" data-start="1637" />
<h2 data-end="1691" data-section-id="aovue" data-start="1642">CL&Aacute;USULA 1 &ndash; DO V&Iacute;NCULO COM O CONTRATO ORIGINAL</h2>

<p data-end="1889" data-start="1693"><strong data-end="1701" data-start="1693">1.1.</strong> O presente Termo Aditivo encontra-se integralmente vinculado ao <strong data-end="1836" data-start="1766">Contrato de Licenciamento n&ordm; {{codigo_licenca_vinculada_original}}</strong>, ao qual se incorpora para todos os fins de direito.</p>

<p data-end="2173" data-start="1891"><strong data-end="1899" data-start="1891">1.2.</strong> As qualifica&ccedil;&otilde;es dos <strong data-end="1933" data-start="1921">CEDENTES</strong>, do <strong data-end="1965" data-start="1938">RESPONS&Aacute;VEL/CONTRATANTE</strong> e do(s) <strong data-end="1988" data-start="1974">ARTISTA(S)</strong> permanecem aquelas j&aacute; constantes do contrato origin&aacute;rio e de seus registros correspondentes no sistema, n&atilde;o havendo qualquer altera&ccedil;&atilde;o subjetiva nas partes vinculadas ao licenciamento.</p>

<p data-end="2544" data-start="2175"><strong data-end="2183" data-start="2175">1.3.</strong> O presente instrumento possui natureza acess&oacute;ria e complementar ao contrato origin&aacute;rio, devendo ambos ser interpretados de forma conjunta, observada a preval&ecirc;ncia deste aditivo exclusivamente no que se refere &agrave; convers&atilde;o da modalidade de licenciamento da obra objeto da convers&atilde;o, &agrave; prorroga&ccedil;&atilde;o da vig&ecirc;ncia e &agrave;s condi&ccedil;&otilde;es econ&ocirc;micas espec&iacute;ficas aqui pactuadas.</p>

<hr data-end="2549" data-start="2546" />
<h2 data-end="2586" data-section-id="1by7h1i" data-start="2551">CL&Aacute;USULA 2 &ndash; DO OBJETO DO ADITIVO</h2>

<p data-end="2950" data-start="2588"><strong data-end="2596" data-start="2588">2.1.</strong> O presente Termo Aditivo tem por objeto a <strong data-end="2799" data-start="2639">convers&atilde;o da modalidade de licenciamento da obra musical identificada neste instrumento, originalmente licenciada em regime simples, para o regime exclusivo</strong>, bem como a <strong data-end="2862" data-start="2812">prorroga&ccedil;&atilde;o da vig&ecirc;ncia do contrato origin&aacute;rio</strong> e o ajuste das condi&ccedil;&otilde;es econ&ocirc;micas correspondentes &agrave; contrata&ccedil;&atilde;o da licen&ccedil;a exclusiva.</p>

<p data-end="3305" data-start="2952"><strong data-end="2960" data-start="2952">2.2.</strong> A convers&atilde;o prevista neste aditivo recai especificamente sobre a obra musical <strong data-end="3069" data-start="3039">{{titulo_obra_convertida}}</strong>, integrante do contrato origin&aacute;rio, e n&atilde;o implica substitui&ccedil;&atilde;o do contrato-base, mas sim modifica&ccedil;&atilde;o superveniente da modalidade de explora&ccedil;&atilde;o da obra convertida, preservando-se a continuidade jur&iacute;dica do v&iacute;nculo contratual origin&aacute;rio.</p>

<p data-end="3754" data-start="3307"><strong data-end="3315" data-start="3307">2.3.</strong> Permanecem inalterados, exceto naquilo que for expressamente modificado por este aditivo, o objeto contratual originalmente pactuado, a identifica&ccedil;&atilde;o das demais obras, fonogramas, produtos, pacotes de obras musicais, artistas, respons&aacute;veis, percentuais, territ&oacute;rios, modalidades de uso j&aacute; autorizadas, limita&ccedil;&otilde;es, obriga&ccedil;&otilde;es, responsabilidades e demais elementos constantes do contrato-base e de seus registros sist&ecirc;micos correspondentes.</p>

<hr data-end="3759" data-start="3756" />
<h2 data-end="3819" data-section-id="8yqdqu" data-start="3761">CL&Aacute;USULA 3 &ndash; DA CONVERS&Atilde;O DA MODALIDADE DE LICENCIAMENTO</h2>

<p data-end="4150" data-start="3821"><strong data-end="3829" data-start="3821">3.1.</strong> A partir de <strong data-end="3871" data-start="3842">{{data_eficacia_aditivo}}</strong>, a obra musical <strong data-end="3918" data-start="3888">{{titulo_obra_convertida}}</strong>, anteriormente abrangida pelo licenciamento simples vinculado ao <strong data-end="4054" data-start="3984">Contrato de Licenciamento n&ordm; {{codigo_licenca_vinculada_original}}</strong>, passa a vigorar sob a modalidade de <strong data-end="4119" data-start="4092">licenciamento exclusivo</strong>, nos termos deste instrumento.</p>

<p data-end="4426" data-start="4152"><strong data-end="4160" data-start="4152">3.2.</strong> A convers&atilde;o da modalidade produzir&aacute; efeitos <strong data-end="4221" data-start="4205">prospectivos</strong>, passando a valer a partir da data de efic&aacute;cia deste aditivo, sem retroagir para desfazer, invalidar ou descaracterizar os efeitos regularmente produzidos pelo licenciamento simples anteriormente vigente.</p>

<p data-end="4807" data-start="4428"><strong data-end="4436" data-start="4428">3.3.</strong> Em raz&atilde;o da convers&atilde;o para a modalidade exclusiva, a obra musical <strong data-end="4533" data-start="4503">{{titulo_obra_convertida}}</strong> ficar&aacute; indispon&iacute;vel para <strong data-end="4595" data-start="4559">novos licenciamentos a terceiros</strong> a partir da efic&aacute;cia deste aditivo, ressalvados os atos, autoriza&ccedil;&otilde;es e contratos validamente celebrados anteriormente, quando existentes, os quais permanecer&atilde;o regidos pelas condi&ccedil;&otilde;es em que foram constitu&iacute;dos.</p>

<p data-end="5081" data-start="4809"><strong data-end="4817" data-start="4809">3.4.</strong> A convers&atilde;o para a modalidade exclusiva n&atilde;o implica nova&ccedil;&atilde;o, rescis&atilde;o ou extin&ccedil;&atilde;o do contrato origin&aacute;rio, constituindo modifica&ccedil;&atilde;o superveniente da modalidade de explora&ccedil;&atilde;o da obra convertida, com preserva&ccedil;&atilde;o da cadeia jur&iacute;dica e documental da licen&ccedil;a origin&aacute;ria.</p>

<hr data-end="5086" data-start="5083" />
<h2 data-end="5129" data-section-id="4vwdl9" data-start="5088">CL&Aacute;USULA 4 &ndash; DA PRORROGA&Ccedil;&Atilde;O DE VIG&Ecirc;NCIA</h2>

<p data-end="5361" data-start="5131"><strong data-end="5139" data-start="5131">4.1.</strong> Fica prorrogada a vig&ecirc;ncia do licenciamento da obra musical objeto deste aditivo por per&iacute;odo adicional de <strong data-end="5279" data-start="5246">{{prazo_adicional_exclusivo}}</strong>, contado de forma complementar &agrave; vig&ecirc;ncia ent&atilde;o existente no contrato origin&aacute;rio.</p>

<p data-end="5694" data-start="5363"><strong data-end="5371" data-start="5363">4.2.</strong> Para todos os fins de direito e de operacionaliza&ccedil;&atilde;o sist&ecirc;mica, a prorroga&ccedil;&atilde;o ora pactuada preserva o per&iacute;odo remanescente ainda vigente da licen&ccedil;a simples origin&aacute;ria aplic&aacute;vel &agrave; obra convertida na data de efic&aacute;cia do presente aditivo e acrescenta, a esse saldo temporal, o prazo adicional da licen&ccedil;a exclusiva contratada.</p>

<p data-end="5993" data-start="5696"><strong data-end="5704" data-start="5696">4.3.</strong> Em raz&atilde;o da convers&atilde;o e da prorroga&ccedil;&atilde;o ora formalizadas, a nova data final de vig&ecirc;ncia do licenciamento exclusivo da obra <strong data-end="5857" data-start="5827">{{titulo_obra_convertida}}</strong> passar&aacute; a ser <strong data-end="5899" data-start="5872">{{nova_vigencia_final}}</strong>, permanecendo &iacute;ntegros e cont&iacute;nuos os efeitos jur&iacute;dicos do contrato origin&aacute;rio no que couber.</p>

<p data-end="6257" data-start="5995"><strong data-end="6003" data-start="5995">4.4.</strong> A nova vig&ecirc;ncia contratual resultante deste aditivo substitui, para fins de t&eacute;rmino da licen&ccedil;a exclusiva da obra convertida, a data final anteriormente vigente, sem preju&iacute;zo da continuidade e da unidade jur&iacute;dica do licenciamento originalmente celebrado.</p>

<hr data-end="6262" data-start="6259" />
<h2 data-end="6335" data-section-id="14zq6ac" data-start="6264">CL&Aacute;USULA 5 &ndash; DO APROVEITAMENTO FINANCEIRO DO SALDO DA LICEN&Ccedil;A SIMPLES</h2>

<p data-end="6781" data-start="6337"><strong data-end="6345" data-start="6337">5.1.</strong> O valor correspondente ao per&iacute;odo remanescente n&atilde;o utilizado da <strong data-end="6466" data-start="6410">fra&ccedil;&atilde;o econ&ocirc;mica da obra musical objeto da convers&atilde;o</strong>, integrante da licen&ccedil;a simples origin&aacute;ria, ser&aacute; aproveitado como <strong data-end="6554" data-start="6532">cr&eacute;dito financeiro</strong> para fins de contrata&ccedil;&atilde;o da licen&ccedil;a exclusiva, mediante c&aacute;lculo proporcional ao saldo de vig&ecirc;ncia ainda existente em <strong data-end="6701" data-start="6672">{{data_eficacia_aditivo}}</strong>, abatendo-se o montante apurado do valor bruto da licen&ccedil;a exclusiva contratada.</p>

<p data-end="7299" data-start="6783"><strong data-end="6791" data-start="6783">5.2.</strong> Quando a licen&ccedil;a simples origin&aacute;ria abranger <strong data-end="6892" data-start="6837">duas ou mais obras musicais licenciadas em conjunto</strong>, o cr&eacute;dito financeiro ser&aacute; calculado a partir do <strong data-end="7005" data-start="6942">valor m&eacute;dio individual atribu&iacute;do &agrave; obra objeto da convers&atilde;o</strong>, obtido mediante a divis&atilde;o do valor total da licen&ccedil;a simples origin&aacute;ria pela quantidade de obras musicais integrantes do pacote licenciado, apurando-se, em seguida, o valor proporcional remanescente da obra convertida com base no prazo ainda n&atilde;o fru&iacute;do da licen&ccedil;a simples na data da convers&atilde;o.</p>

<p data-end="8001" data-start="7301"><strong data-end="7309" data-start="7301">5.3.</strong> O c&aacute;lculo do cr&eacute;dito financeiro observar&aacute;, conforme o caso, a seguinte l&oacute;gica econ&ocirc;mica:<br />
I &ndash; apura&ccedil;&atilde;o do <strong data-end="7460" data-start="7415">valor m&eacute;dio individual da obra convertida</strong> dentro do pacote simples origin&aacute;rio, mediante a divis&atilde;o do valor total da licen&ccedil;a simples pela quantidade de obras musicais integrantes do pacote;<br data-end="7610" data-start="7607" />
II &ndash; apura&ccedil;&atilde;o do <strong data-end="7676" data-start="7627">valor mensal de refer&ecirc;ncia da obra convertida</strong>, mediante a divis&atilde;o do valor m&eacute;dio individual da obra pelo prazo total da licen&ccedil;a simples origin&aacute;ria;<br data-end="7781" data-start="7778" />
III &ndash; apura&ccedil;&atilde;o do <strong data-end="7834" data-start="7799">cr&eacute;dito financeiro da convers&atilde;o</strong>, mediante a multiplica&ccedil;&atilde;o do valor mensal de refer&ecirc;ncia da obra convertida pela quantidade de meses remanescentes ainda n&atilde;o fru&iacute;dos na data de efic&aacute;cia deste aditivo.</p>

<p data-end="8180" data-start="8003"><strong data-end="8011" data-start="8003">5.4.</strong> Para fins de registro e transpar&ecirc;ncia contratual, o c&aacute;lculo do cr&eacute;dito financeiro decorrente do saldo remanescente da licen&ccedil;a simples observar&aacute; os seguintes par&acirc;metros:</p>

<ul data-end="8849" data-start="8181">
	<li data-end="8270" data-section-id="vhjntx" data-start="8181"><strong data-end="8229" data-start="8183">Valor total da licen&ccedil;a simples origin&aacute;ria:</strong> {{valor_total_licenca_simples_original}}</li>
	<li data-end="8385" data-section-id="uszljg" data-start="8271"><strong data-end="8347" data-start="8273">Quantidade de obras musicais integrantes do pacote simples origin&aacute;rio:</strong> {{quantidade_musicas_pacote_simples}}</li>
	<li data-end="8487" data-section-id="12kizuf" data-start="8386"><strong data-end="8452" data-start="8388">Valor m&eacute;dio individual da obra convertida no pacote simples:</strong> {{valor_medio_por_musica_simples}}</li>
	<li data-end="8577" data-section-id="dkbyiy" data-start="8488"><strong data-end="8536" data-start="8490">Prazo total da licen&ccedil;a simples origin&aacute;ria:</strong> {{prazo_licenca_simples_original_meses}}</li>
	<li data-end="8662" data-section-id="w2hzlk" data-start="8578"><strong data-end="8630" data-start="8580">Valor mensal de refer&ecirc;ncia da obra convertida:</strong> {{valor_mensal_musica_simples}}</li>
	<li data-end="8771" data-section-id="1eel4mo" data-start="8663"><strong data-end="8729" data-start="8665">Meses remanescentes da obra convertida na data da convers&atilde;o:</strong> {{meses_remanescentes_musica_convertida}}</li>
	<li data-end="8849" data-section-id="1t4wn1f" data-start="8772"><strong data-end="8821" data-start="8774">Cr&eacute;dito financeiro apurado para abatimento:</strong> {{credito_migracao_musica}}</li>
</ul>

<p data-end="9041" data-start="8851"><strong data-end="8859" data-start="8851">5.5.</strong> O cr&eacute;dito financeiro apurado nos termos desta cl&aacute;usula ser&aacute; abatido do valor bruto da licen&ccedil;a exclusiva contratada, compondo o c&aacute;lculo do valor l&iacute;quido devido em raz&atilde;o da convers&atilde;o.</p>

<p data-end="9343" data-start="9043"><strong data-end="9051" data-start="9043">5.6.</strong> O aproveitamento financeiro do saldo remanescente da licen&ccedil;a simples possui natureza exclusivamente compensat&oacute;ria e comercial, n&atilde;o descaracterizando a autonomia econ&ocirc;mica da licen&ccedil;a exclusiva nem implicando restitui&ccedil;&atilde;o, devolu&ccedil;&atilde;o em esp&eacute;cie ou cancelamento retroativo do contrato origin&aacute;rio.</p>

<hr data-end="9348" data-start="9345" />
<h2 data-end="9410" data-section-id="pvbe4" data-start="9350">CL&Aacute;USULA 6 &ndash; DAS CONDI&Ccedil;&Otilde;ES ECON&Ocirc;MICAS DA LICEN&Ccedil;A EXCLUSIVA</h2>

<p data-end="9599" data-start="9412"><strong data-end="9420" data-start="9412">6.1.</strong> A licen&ccedil;a exclusiva contratada por meio deste aditivo, relativamente &agrave; obra musical <strong data-end="9535" data-start="9505">{{titulo_obra_convertida}}</strong>, possui o valor bruto de <strong data-end="9598" data-start="9561">{{valor_licenca_exclusiva_bruto}}</strong>.</p>

<p data-end="9921" data-start="9601"><strong data-end="9609" data-start="9601">6.2.</strong> Do valor bruto da licen&ccedil;a exclusiva ser&aacute; abatido o cr&eacute;dito financeiro apurado nos termos da <strong data-end="9716" data-start="9702">Cl&aacute;usula 5</strong>, correspondente ao saldo remanescente da fra&ccedil;&atilde;o econ&ocirc;mica da obra convertida dentro da licen&ccedil;a simples origin&aacute;ria, bem como eventuais descontos comerciais adicionais formalmente concedidos, quando houver.</p>

<p data-end="10098" data-start="9923"><strong data-end="9931" data-start="9923">6.3.</strong> O valor final devido pela convers&atilde;o da licen&ccedil;a simples em exclusiva, ap&oacute;s a aplica&ccedil;&atilde;o dos abatimentos cab&iacute;veis, corresponder&aacute; a <strong data-end="10097" data-start="10060">{{valor_licenca_exclusiva_final}}</strong>.</p>

<p data-end="10199" data-start="10100"><strong data-end="10108" data-start="10100">6.4.</strong> Para fins de composi&ccedil;&atilde;o econ&ocirc;mica deste aditivo, ficam registrados os seguintes elementos:</p>

<ul data-end="10540" data-start="10200">
	<li data-end="10273" data-section-id="1c2uooc" data-start="10200"><strong data-end="10239" data-start="10202">Valor bruto da licen&ccedil;a exclusiva:</strong> {{valor_licenca_exclusiva_bruto}}</li>
	<li data-end="10358" data-section-id="4z8vus" data-start="10274"><strong data-end="10330" data-start="10276">Cr&eacute;dito financeiro aproveitado da licen&ccedil;a simples:</strong> {{credito_migracao_musica}}</li>
	<li data-end="10439" data-section-id="1favgd2" data-start="10359"><strong data-end="10406" data-start="10361">Desconto comercial adicional (se houver):</strong> {{desconto_comercial_exclusiva}}</li>
	<li data-end="10540" data-section-id="170tnvl" data-start="10440"><strong data-end="10506" data-start="10442">Valor final da licen&ccedil;a exclusiva / valor l&iacute;quido do aditivo:</strong> {{valor_licenca_exclusiva_final}}</li>
</ul>

<hr data-end="10545" data-start="10542" />
<h2 data-end="10608" data-section-id="yfq43l" data-start="10547">CL&Aacute;USULA 7 &ndash; DA MANUTEN&Ccedil;&Atilde;O DAS DEMAIS CONDI&Ccedil;&Otilde;ES CONTRATUAIS</h2>

<p data-end="10938" data-start="10610"><strong data-end="10618" data-start="10610">7.1.</strong> Permanecem integralmente v&aacute;lidas, ratificadas e em pleno vigor todas as cl&aacute;usulas, condi&ccedil;&otilde;es, obriga&ccedil;&otilde;es, declara&ccedil;&otilde;es, restri&ccedil;&otilde;es, responsabilidades, autoriza&ccedil;&otilde;es e disposi&ccedil;&otilde;es constantes do <strong data-end="10880" data-start="10810">Contrato de Licenciamento n&ordm; {{codigo_licenca_vinculada_original}}</strong>, desde que n&atilde;o conflitantes com o presente Termo Aditivo.</p>

<p data-end="11246" data-start="10940"><strong data-end="10948" data-start="10940">7.2.</strong> O presente aditivo n&atilde;o implica nova&ccedil;&atilde;o, substitui&ccedil;&atilde;o integral, rescis&atilde;o ou extin&ccedil;&atilde;o do contrato origin&aacute;rio, constituindo instrumento acess&oacute;rio de <strong data-end="11162" data-start="11095">convers&atilde;o da modalidade contratual da obra objeto deste aditivo</strong>, <strong data-end="11191" data-start="11164">prorroga&ccedil;&atilde;o de vig&ecirc;ncia</strong> e <strong data-end="11245" data-start="11194">ajuste das condi&ccedil;&otilde;es econ&ocirc;micas correspondentes</strong>.</p>

<p data-end="11905" data-start="11248"><strong data-end="11256" data-start="11248">7.3.</strong> O contrato origin&aacute;rio e o presente aditivo dever&atilde;o ser interpretados de forma conjunta e complementar, prevalecendo este instrumento exclusivamente no que se refere:<br />
I &ndash; &agrave; convers&atilde;o da modalidade simples para exclusiva da obra musical <strong data-end="11522" data-start="11492">{{titulo_obra_convertida}}</strong>;<br data-end="11526" data-start="11523" />
II &ndash; &agrave; nova vig&ecirc;ncia aplic&aacute;vel &agrave; obra convertida;<br data-end="11578" data-start="11575" />
III &ndash; ao bloqueio de novos licenciamentos a terceiros da obra convertida a partir da efic&aacute;cia da exclusividade;<br data-end="11692" data-start="11689" />
IV &ndash; ao aproveitamento financeiro do saldo remanescente da fra&ccedil;&atilde;o econ&ocirc;mica da obra convertida dentro da licen&ccedil;a simples origin&aacute;ria; e<br data-end="11829" data-start="11826" />
V &ndash; &agrave;s condi&ccedil;&otilde;es econ&ocirc;micas espec&iacute;ficas da licen&ccedil;a exclusiva ora contratada.</p>

<hr data-end="11910" data-start="11907" />
<h2 data-end="11938" data-section-id="g21b17" data-start="11912">CL&Aacute;USULA 8 &ndash; DA EFIC&Aacute;CIA</h2>

<p data-end="12174" data-start="11940"><strong data-end="11948" data-start="11940">8.1.</strong> O presente Termo Aditivo produzir&aacute; efeitos a partir de <strong data-end="12033" data-start="12004">{{data_eficacia_aditivo}}</strong>, ficando a convers&atilde;o para a modalidade exclusiva, a prorroga&ccedil;&atilde;o da vig&ecirc;ncia e os efeitos econ&ocirc;micos aqui previstos subordinados a essa data.</p>

<p data-end="12524" data-start="12176"><strong data-end="12184" data-start="12176">8.2.</strong> Este Termo Aditivo dever&aacute; ser interpretado em conjunto com o contrato origin&aacute;rio, prevalecendo, em caso de diverg&ecirc;ncia, exclusivamente as disposi&ccedil;&otilde;es deste instrumento no que se refere &agrave; convers&atilde;o da modalidade de licenciamento da obra objeto deste aditivo, &agrave; exclusividade, &agrave; nova vig&ecirc;ncia e &agrave;s condi&ccedil;&otilde;es econ&ocirc;micas do upgrade contratual.</p>

<hr data-end="12529" data-start="12526" />
<h2 data-end="12567" data-section-id="1pyikk2" data-start="12531">INFORMA&Ccedil;&Otilde;ES DE CONTROLE DO ADITIVO</h2>

<p data-end="13219" data-start="12569"><strong data-end="12593" data-start="12569">Tipo de Instrumento:</strong> Termo Aditivo de Convers&atilde;o de Licenciamento Simples para Licenciamento Exclusivo com Prorroga&ccedil;&atilde;o de Vig&ecirc;ncia<br data-end="12705" data-start="12702" />
<strong data-end="12728" data-start="12705">Contrato Vinculado:</strong> {{codigo_licenca_vinculada_original}}<br data-end="12769" data-start="12766" />
<strong data-end="12789" data-start="12769">Obra Convertida:</strong> {{titulo_obra_convertida}}<br data-end="12819" data-start="12816" />
<strong data-end="12856" data-start="12819">Identificador da Obra Convertida:</strong> {{id_obra_convertida}}<br data-end="12882" data-start="12879" />
<strong data-end="12904" data-start="12882">Objeto do Aditivo:</strong> Convers&atilde;o da licen&ccedil;a simples da obra convertida em exclusiva, com prorroga&ccedil;&atilde;o de vig&ecirc;ncia e aproveitamento financeiro do saldo remanescente da fra&ccedil;&atilde;o econ&ocirc;mica correspondente no pacote origin&aacute;rio<br data-end="13103" data-start="13100" />
<strong data-end="13136" data-start="13103">Prazo Adicional da Exclusiva:</strong> {{prazo_adicional_exclusivo}}<br data-end="13169" data-start="13166" />
<strong data-end="13193" data-start="13169">Nova Vig&ecirc;ncia Final:</strong> {{nova_vigencia_final}}</p>

<h3 data-end="13260" data-section-id="19fn0av" data-start="13221">Dados da Licen&ccedil;a Simples Origin&aacute;ria</h3>

<p data-end="13842" data-start="13261"><strong data-end="13307" data-start="13261">Valor Total da Licen&ccedil;a Simples Origin&aacute;ria:</strong> {{valor_total_licenca_simples_original}}<br data-end="13351" data-start="13348" />
<strong data-end="13395" data-start="13351">Quantidade de M&uacute;sicas no Pacote Simples:</strong> {{quantidade_musicas_pacote_simples}}<br data-end="13436" data-start="13433" />
<strong data-end="13481" data-start="13436">Valor M&eacute;dio por M&uacute;sica no Pacote Simples:</strong> {{valor_medio_por_musica_simples}}<br data-end="13519" data-start="13516" />
<strong data-end="13559" data-start="13519">Prazo da Licen&ccedil;a Simples Origin&aacute;ria:</strong> {{prazo_licenca_simples_original_meses}}<br data-end="13603" data-start="13600" />
<strong data-end="13652" data-start="13603">Valor Mensal da M&uacute;sica Convertida na Simples:</strong> {{valor_mensal_musica_simples}}<br data-end="13687" data-start="13684" />
<strong data-end="13732" data-start="13687">Meses Remanescentes da M&uacute;sica Convertida:</strong> {{meses_remanescentes_musica_convertida}}<br data-end="13777" data-start="13774" />
<strong data-end="13812" data-start="13777">Cr&eacute;dito Financeiro Aproveitado:</strong> {{credito_migracao_musica}}</p>

<h3 data-end="13874" data-section-id="1pvaw4f" data-start="13844">Dados da Licen&ccedil;a Exclusiva</h3>

<p data-end="14116" data-start="13875"><strong data-end="13912" data-start="13875">Valor Bruto da Licen&ccedil;a Exclusiva:</strong> {{valor_licenca_exclusiva_bruto}}<br data-end="13949" data-start="13946" />
<strong data-end="13982" data-start="13949">Desconto Comercial Adicional:</strong> {{desconto_comercial_exclusiva}}<br data-end="14018" data-start="14015" />
<strong data-end="14082" data-start="14018">Valor Final da Licen&ccedil;a Exclusiva / Valor L&iacute;quido do Aditivo:</strong> {{valor_licenca_exclusiva_final}}</p>

<p data-end="14116" data-start="13875">&nbsp;</p>

{{assinatura_autorizante}}',
                'summary' => null,
                'published_at' => '2026-06-25 23:29:34',
                'is_global' => 0,
                'is_v2_enabled' => 1,
                'updated_at' => now(),
                'created_at' => now(),
            ]
        );

        $ltId_66 = DB::table('legal_templates')->where('slug', 'termo-aditivo-de-prorrogacao-de-licenciamento-exclusivo')->value('id');

        DB::table('consent_versions')->updateOrInsert(
            [
                'context_key' => 'TERMO_ADITIVO_DE_PRORROGACAO_DE_LICENCIAMENTO_EXCLUSIVO',
                'version' => '1.0',
            ],
            [
                'type' => 'contrato',
                'owner_type' => 'plataforma',
                'title' => 'TERMO ADITIVO DE PRORROGAÇÃO DE LICENCIAMENTO EXCLUSIVO',
                'legal_template_id' => $ltId_66,
                'description' => 'Criado a partir do template: TERMO ADITIVO DE PRORROGAÇÃO DE LICENCIAMENTO EXCLUSIVO',
                'content_html' => '<h1 style="text-align: center;">TERMO ADITIVO DE PRORROGA&Ccedil;&Atilde;O DE LICENCIAMENTO EXCLUSIVO</h1>

<h3>&nbsp;</h3>

<p><strong>DADOS DO ADITIVO</strong></p>

<p>C&oacute;digo do Aditivo: <strong>{{codigo_aditivo}}</strong><br />
Identificador da Opera&ccedil;&atilde;o do Aditivo: <strong>{{id_operacao_aditivo}}</strong><br />
Vers&atilde;o Contratual do Aditivo: <strong>{{versao_contratual_aditivo}}</strong></p>

<p><strong>V&Iacute;NCULO COM O CONTRATO ORIGIN&Aacute;RIO</strong></p>

<p>Contrato Vinculado Original: <strong>{{codigo_licenca_vinculada_original}}</strong><br />
Identificador da Opera&ccedil;&atilde;o Vinculada Original: <strong>{{id_operacao_vinculada_original}}</strong><br />
Vers&atilde;o Contratual do Contrato Origin&aacute;rio: <strong>{{versao_contratual_contrato_original}}</strong></p>

<p><strong>IDENTIFICA&Ccedil;&Atilde;O DA OBRA OBJETO DA PRORROGA&Ccedil;&Atilde;O</strong></p>

<p>Obra Musical: <strong>{{titulo_obra}}</strong><br />
Identificador da Obra: <strong>{{id_obra}}</strong></p>

<p>Pelo presente instrumento particular, as partes vinculadas ao Contrato de Licenciamento n&ordm; <strong>{{codigo_licenca_vinculada_original}}</strong>, j&aacute; devidamente qualificadas e identificadas no instrumento origin&aacute;rio e em seus respectivos registros sist&ecirc;micos, resolvem firmar o presente <strong>TERMO ADITIVO DE PRORROGA&Ccedil;&Atilde;O DE LICENCIAMENTO EXCLUSIVO</strong>, que se reger&aacute; pelas cl&aacute;usulas e condi&ccedil;&otilde;es abaixo:</p>

<p><strong>CL&Aacute;USULA 1 &ndash; DO V&Iacute;NCULO COM O CONTRATO ORIGINAL</strong></p>

<p>1.1. O presente Termo Aditivo encontra-se integralmente vinculado ao Contrato de Licenciamento n&ordm; <strong>{{codigo_licenca_vinculada_original}}</strong>, ao qual se incorpora para todos os fins de direito.</p>

<p>1.2. As qualifica&ccedil;&otilde;es dos <strong>CEDENTES</strong>, do <strong>RESPONS&Aacute;VEL/CONTRATANTE</strong> e do(s) <strong>ARTISTA(S)</strong> permanecem aquelas j&aacute; constantes do contrato origin&aacute;rio e de seus registros correspondentes no sistema, n&atilde;o havendo qualquer altera&ccedil;&atilde;o subjetiva nas partes vinculadas ao licenciamento.</p>

<p>1.3. O presente instrumento possui natureza acess&oacute;ria e complementar ao contrato origin&aacute;rio, devendo ambos ser interpretados de forma conjunta, observada a preval&ecirc;ncia deste aditivo exclusivamente no que se refere &agrave; prorroga&ccedil;&atilde;o da vig&ecirc;ncia da licen&ccedil;a exclusiva e &agrave;s condi&ccedil;&otilde;es econ&ocirc;micas espec&iacute;ficas aqui pactuadas.</p>

<p><strong>CL&Aacute;USULA 2 &ndash; DO OBJETO DO ADITIVO</strong></p>

<p>2.1. O presente Termo Aditivo tem por objeto a prorroga&ccedil;&atilde;o da vig&ecirc;ncia da licen&ccedil;a exclusiva da obra musical identificada neste instrumento, preservando-se integralmente a modalidade exclusiva anteriormente contratada.</p>

<p>2.2. A prorroga&ccedil;&atilde;o prevista neste aditivo recai especificamente sobre a obra musical <strong>{{titulo_obra}}</strong>, integrante do contrato origin&aacute;rio e j&aacute; submetida ao regime de licenciamento exclusivo, n&atilde;o implicando nova concess&atilde;o de exclusividade, substitui&ccedil;&atilde;o do contrato-base ou modifica&ccedil;&atilde;o da modalidade contratual, mas apenas extens&atilde;o da vig&ecirc;ncia originalmente pactuada.</p>

<p>2.3. Permanecem inalterados, exceto naquilo que for expressamente modificado por este aditivo, o objeto contratual originalmente pactuado, a identifica&ccedil;&atilde;o das obras, fonogramas, produtos, pacotes de obras musicais, artistas, respons&aacute;veis, percentuais, territ&oacute;rios, modalidades de uso autorizadas, limita&ccedil;&otilde;es, obriga&ccedil;&otilde;es, responsabilidades e demais elementos constantes do contrato-base e dos aditivos anteriormente celebrados.</p>

<p><strong>CL&Aacute;USULA 3 &ndash; DA CONTINUIDADE DA EXCLUSIVIDADE</strong></p>

<p>3.1. A licen&ccedil;a exclusiva anteriormente concedida permanecer&aacute; plenamente vigente durante todo o per&iacute;odo adicional previsto neste aditivo, sem qualquer interrup&ccedil;&atilde;o da exclusividade.</p>

<p>3.2. A obra musical <strong>{{titulo_obra}}</strong> permanecer&aacute; indispon&iacute;vel para novos licenciamentos a terceiros durante toda a vig&ecirc;ncia da licen&ccedil;a exclusiva prorrogada, ressalvados apenas os atos, contratos e autoriza&ccedil;&otilde;es regularmente constitu&iacute;dos antes da concess&atilde;o da exclusividade.</p>

<p>3.3. A presente prorroga&ccedil;&atilde;o n&atilde;o implica nova&ccedil;&atilde;o, nova contrata&ccedil;&atilde;o da exclusividade, rescis&atilde;o, substitui&ccedil;&atilde;o ou extin&ccedil;&atilde;o do contrato origin&aacute;rio, constituindo mera continuidade temporal da licen&ccedil;a exclusiva anteriormente concedida.</p>

<p>3.4. Todos os direitos, restri&ccedil;&otilde;es, obriga&ccedil;&otilde;es, garantias e efeitos jur&iacute;dicos decorrentes da licen&ccedil;a exclusiva permanecem integralmente v&aacute;lidos durante todo o per&iacute;odo adicional ora contratado.</p>

<p><strong>CL&Aacute;USULA 4 &ndash; DA PRORROGA&Ccedil;&Atilde;O DE VIG&Ecirc;NCIA</strong></p>

<p>4.1. Fica prorrogada a vig&ecirc;ncia da licen&ccedil;a exclusiva da obra musical <strong>{{titulo_obra}}</strong> por per&iacute;odo adicional de <strong>{{prazo_prorrogacao}}</strong>.</p>

<p>4.2. O prazo adicional ser&aacute; contado imediatamente ap&oacute;s o t&eacute;rmino da vig&ecirc;ncia anteriormente existente, assegurando a continuidade ininterrupta da exclusividade.</p>

<p>4.3. A nova data final da licen&ccedil;a exclusiva da obra musical <strong>{{titulo_obra}}</strong> passar&aacute; a ser <strong>{{nova_vigencia_final}}</strong>, permanecendo &iacute;ntegros e cont&iacute;nuos todos os efeitos jur&iacute;dicos do contrato origin&aacute;rio e dos aditivos anteriormente celebrados.</p>

<p>4.4. A nova vig&ecirc;ncia contratual resultante deste aditivo substitui exclusivamente a data final anteriormente vigente para a licen&ccedil;a exclusiva da obra objeto deste instrumento, permanecendo inalteradas todas as demais condi&ccedil;&otilde;es contratuais.</p>

<p><strong>CL&Aacute;USULA 5 &ndash; DAS CONDI&Ccedil;&Otilde;ES ECON&Ocirc;MICAS</strong></p>

<p>5.1. A prorroga&ccedil;&atilde;o da licen&ccedil;a exclusiva da obra musical <strong>{{titulo_obra}}</strong> possui o valor bruto de <strong>{{valor_prorrogacao_bruto}}</strong>.</p>

<p>5.2. Sobre o valor bruto poder&atilde;o incidir descontos comerciais formalmente concedidos, quando houver.</p>

<p>5.3. O valor final devido pela presente prorroga&ccedil;&atilde;o da licen&ccedil;a exclusiva corresponder&aacute; a <strong>{{valor_prorrogacao_final}}</strong>.</p>

<p>5.4. Para fins de composi&ccedil;&atilde;o econ&ocirc;mica deste aditivo, ficam registrados os seguintes elementos:</p>

<p>Valor bruto da prorroga&ccedil;&atilde;o: <strong>{{valor_prorrogacao_bruto}}</strong><br />
Desconto comercial adicional (se houver): <strong>{{desconto_comercial}}</strong><br />
Valor final da prorroga&ccedil;&atilde;o: <strong>{{valor_prorrogacao_final}}</strong></p>

<p><strong>CL&Aacute;USULA 6 &ndash; DA MANUTEN&Ccedil;&Atilde;O DAS DEMAIS CONDI&Ccedil;&Otilde;ES CONTRATUAIS</strong></p>

<p>6.1. Permanecem integralmente v&aacute;lidas, ratificadas e em pleno vigor todas as cl&aacute;usulas, condi&ccedil;&otilde;es, obriga&ccedil;&otilde;es, declara&ccedil;&otilde;es, restri&ccedil;&otilde;es, responsabilidades, autoriza&ccedil;&otilde;es e disposi&ccedil;&otilde;es constantes do Contrato de Licenciamento n&ordm; <strong>{{codigo_licenca_vinculada_original}}</strong>, bem como dos eventuais termos aditivos anteriormente celebrados, desde que n&atilde;o conflitantes com o presente instrumento.</p>

<p>6.2. O presente Termo Aditivo n&atilde;o implica nova&ccedil;&atilde;o, substitui&ccedil;&atilde;o integral, rescis&atilde;o, extin&ccedil;&atilde;o ou celebra&ccedil;&atilde;o de novo contrato de licenciamento, constituindo instrumento acess&oacute;rio destinado exclusivamente &agrave; prorroga&ccedil;&atilde;o da vig&ecirc;ncia da licen&ccedil;a exclusiva anteriormente concedida e ao ajuste das condi&ccedil;&otilde;es econ&ocirc;micas correspondentes.</p>

<p>6.3. O contrato origin&aacute;rio, os eventuais aditivos anteriormente celebrados e o presente instrumento dever&atilde;o ser interpretados de forma conjunta e complementar, prevalecendo este aditivo exclusivamente no que se refere:</p>

<p>I &ndash; &agrave; prorroga&ccedil;&atilde;o da vig&ecirc;ncia da licen&ccedil;a exclusiva da obra musical <strong>{{titulo_obra}}</strong>;<br />
<br />
II &ndash; &agrave; nova data final de vig&ecirc;ncia da licen&ccedil;a exclusiva;<br />
<br />
III &ndash; &agrave; continuidade ininterrupta dos efeitos jur&iacute;dicos da exclusividade anteriormente concedida; e<br />
<br />
IV &ndash; &agrave;s condi&ccedil;&otilde;es econ&ocirc;micas espec&iacute;ficas da presente prorroga&ccedil;&atilde;o.</p>

<p>6.4. A celebra&ccedil;&atilde;o deste Termo Aditivo n&atilde;o afasta, limita ou modifica quaisquer direitos adquiridos, obriga&ccedil;&otilde;es assumidas, garantias prestadas ou responsabilidades previstas no contrato origin&aacute;rio e nos aditivos anteriores, permanecendo todos plenamente eficazes durante o per&iacute;odo prorrogado.</p>

<p>6.5. A presente prorroga&ccedil;&atilde;o n&atilde;o altera a ordem de prefer&ecirc;ncia, titularidade, abrang&ecirc;ncia da exclusividade ou quaisquer demais direitos anteriormente concedidos, limitando-se exclusivamente &agrave; extens&atilde;o do prazo de vig&ecirc;ncia da licen&ccedil;a exclusiva nas condi&ccedil;&otilde;es ora pactuadas.</p>

<p><strong>CL&Aacute;USULA 7 &ndash; DA EFIC&Aacute;CIA</strong></p>

<p>7.1. O presente Termo Aditivo produzir&aacute; efeitos a partir de <strong>{{data_eficacia_aditivo}}</strong>, ficando a prorroga&ccedil;&atilde;o da licen&ccedil;a exclusiva e os efeitos econ&ocirc;micos aqui previstos subordinados a essa data.</p>

<p>7.2. A prorroga&ccedil;&atilde;o da licen&ccedil;a exclusiva produzir&aacute; efeitos de forma imediatamente subsequente ao t&eacute;rmino da vig&ecirc;ncia anteriormente existente, assegurando a continuidade jur&iacute;dica e operacional da exclusividade, sem qualquer solu&ccedil;&atilde;o de continuidade.</p>

<p>7.3. Caso este Termo Aditivo seja firmado antes do encerramento da vig&ecirc;ncia da licen&ccedil;a exclusiva atualmente em vigor, sua efic&aacute;cia quanto ao prazo adicional observar&aacute; automaticamente a data final da vig&ecirc;ncia ent&atilde;o existente, acrescendo-se o per&iacute;odo ora contratado sem interrup&ccedil;&atilde;o da exclusividade.</p>

<p>7.4. Este Termo Aditivo dever&aacute; ser interpretado em conjunto com o contrato origin&aacute;rio e com os eventuais aditivos anteriormente celebrados, prevalecendo, em caso de diverg&ecirc;ncia, exclusivamente as disposi&ccedil;&otilde;es deste instrumento no que se refere &agrave; nova vig&ecirc;ncia da licen&ccedil;a exclusiva e &agrave;s respectivas condi&ccedil;&otilde;es econ&ocirc;micas.</p>

<h3><strong>INFORMA&Ccedil;&Otilde;ES DE CONTROLE DO ADITIVO</strong></h3>

<p>Tipo de Instrumento:<br />
Termo Aditivo de Prorroga&ccedil;&atilde;o de Licenciamento Exclusivo</p>

<p>Contrato Vinculado:<br />
<strong>{{codigo_licenca_vinculada_original}}</strong></p>

<p>Identificador da Opera&ccedil;&atilde;o Vinculada:<br />
<strong>{{id_operacao_vinculada_original}}</strong></p>

<p>Obra Musical:<br />
<strong>{{titulo_obra}}</strong></p>

<p>Identificador da Obra:<br />
<strong>{{id_obra}}</strong></p>

<p>Objeto do Aditivo:<br />
Prorroga&ccedil;&atilde;o da vig&ecirc;ncia da licen&ccedil;a exclusiva anteriormente concedida &agrave; obra musical identificada neste instrumento, preservando-se integralmente a continuidade da exclusividade e ajustando-se as condi&ccedil;&otilde;es econ&ocirc;micas correspondentes.</p>

<p>Prazo Adicional da Prorroga&ccedil;&atilde;o:<br />
<strong>{{prazo_prorrogacao}}</strong></p>

<p>Nova Vig&ecirc;ncia Final:<br />
<strong>{{nova_vigencia_final}}</strong></p>

<h3><strong>DADOS ECON&Ocirc;MICOS DA PRORROGA&Ccedil;&Atilde;O</strong></h3>

<p>Valor Bruto da Prorroga&ccedil;&atilde;o:<br />
<strong>{{valor_prorrogacao_bruto}}</strong></p>

<p>Desconto Comercial Adicional:<br />
<strong>{{desconto_comercial}}</strong></p>

<p>Valor Final da Prorroga&ccedil;&atilde;o:<br />
<strong>{{valor_prorrogacao_final}}</strong></p>

{{assinatura_autorizante}}',
                'summary' => null,
                'published_at' => '2026-06-28 22:59:33',
                'is_global' => 1,
                'is_v2_enabled' => 1,
                'updated_at' => now(),
                'created_at' => now(),
            ]
        );

        $ltId_67 = DB::table('legal_templates')->where('slug', 'termo-aditivo-de-prorrogacao-de-licenciamento-exclusivo')->value('id');

        DB::table('consent_versions')->updateOrInsert(
            [
                'context_key' => 'TERMO_ADITIVO_DE_PRORROGACAO_DE_LICENCIAMENTO_EXCLUSIVO',
                'version' => '2.0',
            ],
            [
                'type' => 'contrato',
                'owner_type' => 'plataforma',
                'title' => 'TERMO ADITIVO DE PRORROGAÇÃO DE LICENCIAMENTO EXCLUSIVO',
                'legal_template_id' => $ltId_67,
                'description' => 'Criado a partir do template: TERMO ADITIVO DE PRORROGAÇÃO DE LICENCIAMENTO EXCLUSIVO',
                'content_html' => '<h1 style="text-align: center;">TERMO ADITIVO DE PRORROGA&Ccedil;&Atilde;O DE LICENCIAMENTO EXCLUSIVO</h1>

<h3>&nbsp;</h3>

<p><strong>DADOS DO ADITIVO</strong></p>

<p>C&oacute;digo do Aditivo: <strong>{{codigo_aditivo}}</strong><br />
Identificador da Opera&ccedil;&atilde;o do Aditivo: <strong>{{id_operacao_aditivo}}</strong><br />
Vers&atilde;o Contratual do Aditivo: <strong>{{versao_contratual_aditivo}}</strong></p>

<p><strong>V&Iacute;NCULO COM O CONTRATO ORIGIN&Aacute;RIO</strong></p>

<p>Contrato Vinculado Original: <strong>{{codigo_licenca_vinculada_original}}</strong><br />
Identificador da Opera&ccedil;&atilde;o Vinculada Original: <strong>{{id_operacao_vinculada_original}}</strong><br />
Vers&atilde;o Contratual do Contrato Origin&aacute;rio: <strong>{{versao_contratual_contrato_original}}</strong></p>

<p><strong>IDENTIFICA&Ccedil;&Atilde;O DA OBRA OBJETO DA PRORROGA&Ccedil;&Atilde;O</strong></p>

<p>Obra Musical: <strong>{{titulo_obra}}</strong><br />
Identificador da Obra: <strong>{{id_obra}}</strong></p>

<p>Pelo presente instrumento particular, as partes vinculadas ao Contrato de Licenciamento n&ordm; <strong>{{codigo_licenca_vinculada_original}}</strong>, j&aacute; devidamente qualificadas e identificadas no instrumento origin&aacute;rio e em seus respectivos registros sist&ecirc;micos, resolvem firmar o presente <strong>TERMO ADITIVO DE PRORROGA&Ccedil;&Atilde;O DE LICENCIAMENTO EXCLUSIVO</strong>, que se reger&aacute; pelas cl&aacute;usulas e condi&ccedil;&otilde;es abaixo:</p>

<p><strong>CL&Aacute;USULA 1 &ndash; DO V&Iacute;NCULO COM O CONTRATO ORIGINAL</strong></p>

<p>1.1. O presente Termo Aditivo encontra-se integralmente vinculado ao Contrato de Licenciamento n&ordm; <strong>{{codigo_licenca_vinculada_original}}</strong>, ao qual se incorpora para todos os fins de direito.</p>

<p>1.2. As qualifica&ccedil;&otilde;es dos <strong>CEDENTES</strong>, do <strong>RESPONS&Aacute;VEL/CONTRATANTE</strong> e do(s) <strong>ARTISTA(S)</strong> permanecem aquelas j&aacute; constantes do contrato origin&aacute;rio e de seus registros correspondentes no sistema, n&atilde;o havendo qualquer altera&ccedil;&atilde;o subjetiva nas partes vinculadas ao licenciamento.</p>

<p>1.3. O presente instrumento possui natureza acess&oacute;ria e complementar ao contrato origin&aacute;rio, devendo ambos ser interpretados de forma conjunta, observada a preval&ecirc;ncia deste aditivo exclusivamente no que se refere &agrave; prorroga&ccedil;&atilde;o da vig&ecirc;ncia da licen&ccedil;a exclusiva e &agrave;s condi&ccedil;&otilde;es econ&ocirc;micas espec&iacute;ficas aqui pactuadas.</p>

<p><strong>CL&Aacute;USULA 2 &ndash; DO OBJETO DO ADITIVO</strong></p>

<p>2.1. O presente Termo Aditivo tem por objeto a prorroga&ccedil;&atilde;o da vig&ecirc;ncia da licen&ccedil;a exclusiva da obra musical identificada neste instrumento, preservando-se integralmente a modalidade exclusiva anteriormente contratada.</p>

<p>2.2. A prorroga&ccedil;&atilde;o prevista neste aditivo recai especificamente sobre a obra musical <strong>{{titulo_obra}}</strong>, integrante do contrato origin&aacute;rio e j&aacute; submetida ao regime de licenciamento exclusivo, n&atilde;o implicando nova concess&atilde;o de exclusividade, substitui&ccedil;&atilde;o do contrato-base ou modifica&ccedil;&atilde;o da modalidade contratual, mas apenas extens&atilde;o da vig&ecirc;ncia originalmente pactuada.</p>

<p>2.3. Permanecem inalterados, exceto naquilo que for expressamente modificado por este aditivo, o objeto contratual originalmente pactuado, a identifica&ccedil;&atilde;o das obras, fonogramas, produtos, pacotes de obras musicais, artistas, respons&aacute;veis, percentuais, territ&oacute;rios, modalidades de uso autorizadas, limita&ccedil;&otilde;es, obriga&ccedil;&otilde;es, responsabilidades e demais elementos constantes do contrato-base e dos aditivos anteriormente celebrados.</p>

<p><strong>CL&Aacute;USULA 3 &ndash; DA CONTINUIDADE DA EXCLUSIVIDADE</strong></p>

<p>3.1. A licen&ccedil;a exclusiva anteriormente concedida permanecer&aacute; plenamente vigente durante todo o per&iacute;odo adicional previsto neste aditivo, sem qualquer interrup&ccedil;&atilde;o da exclusividade.</p>

<p>3.2. A obra musical <strong>{{titulo_obra}}</strong> permanecer&aacute; indispon&iacute;vel para novos licenciamentos a terceiros durante toda a vig&ecirc;ncia da licen&ccedil;a exclusiva prorrogada, ressalvados apenas os atos, contratos e autoriza&ccedil;&otilde;es regularmente constitu&iacute;dos antes da concess&atilde;o da exclusividade.</p>

<p>3.3. A presente prorroga&ccedil;&atilde;o n&atilde;o implica nova&ccedil;&atilde;o, nova contrata&ccedil;&atilde;o da exclusividade, rescis&atilde;o, substitui&ccedil;&atilde;o ou extin&ccedil;&atilde;o do contrato origin&aacute;rio, constituindo mera continuidade temporal da licen&ccedil;a exclusiva anteriormente concedida.</p>

<p>3.4. Todos os direitos, restri&ccedil;&otilde;es, obriga&ccedil;&otilde;es, garantias e efeitos jur&iacute;dicos decorrentes da licen&ccedil;a exclusiva permanecem integralmente v&aacute;lidos durante todo o per&iacute;odo adicional ora contratado.</p>

<p><strong>CL&Aacute;USULA 4 &ndash; DA PRORROGA&Ccedil;&Atilde;O DE VIG&Ecirc;NCIA</strong></p>

<p>4.1. Fica prorrogada a vig&ecirc;ncia da licen&ccedil;a exclusiva da obra musical <strong>{{titulo_obra}}</strong> por per&iacute;odo adicional de <strong>{{prazo_prorrogacao}}</strong>.</p>

<p>4.2. O prazo adicional ser&aacute; contado imediatamente ap&oacute;s o t&eacute;rmino da vig&ecirc;ncia anteriormente existente, assegurando a continuidade ininterrupta da exclusividade.</p>

<p>4.3. A nova data final da licen&ccedil;a exclusiva da obra musical <strong>{{titulo_obra}}</strong> passar&aacute; a ser <strong>{{nova_vigencia_final}}</strong>, permanecendo &iacute;ntegros e cont&iacute;nuos todos os efeitos jur&iacute;dicos do contrato origin&aacute;rio e dos aditivos anteriormente celebrados.</p>

<p>4.4. A nova vig&ecirc;ncia contratual resultante deste aditivo substitui exclusivamente a data final anteriormente vigente para a licen&ccedil;a exclusiva da obra objeto deste instrumento, permanecendo inalteradas todas as demais condi&ccedil;&otilde;es contratuais.</p>

<p><strong>CL&Aacute;USULA 5 &ndash; DAS CONDI&Ccedil;&Otilde;ES ECON&Ocirc;MICAS</strong></p>

<p>5.1. A prorroga&ccedil;&atilde;o da licen&ccedil;a exclusiva da obra musical <strong>{{titulo_obra}}</strong> possui o valor bruto de <strong>{{valor_prorrogacao_bruto}}</strong>.</p>

<p>5.2. Sobre o valor bruto poder&atilde;o incidir descontos comerciais formalmente concedidos, quando houver.</p>

<p>5.3. O valor final devido pela presente prorroga&ccedil;&atilde;o da licen&ccedil;a exclusiva corresponder&aacute; a <strong>{{valor_prorrogacao_final}}</strong>.</p>

<p>5.4. Para fins de composi&ccedil;&atilde;o econ&ocirc;mica deste aditivo, ficam registrados os seguintes elementos:</p>

<p>Valor bruto da prorroga&ccedil;&atilde;o: <strong>{{valor_prorrogacao_bruto}}</strong><br />
Desconto comercial adicional (se houver): <strong>{{desconto_comercial}}</strong><br />
Valor final da prorroga&ccedil;&atilde;o: <strong>{{valor_prorrogacao_final}}</strong></p>

<p><strong>CL&Aacute;USULA 6 &ndash; DA MANUTEN&Ccedil;&Atilde;O DAS DEMAIS CONDI&Ccedil;&Otilde;ES CONTRATUAIS</strong></p>

<p>6.1. Permanecem integralmente v&aacute;lidas, ratificadas e em pleno vigor todas as cl&aacute;usulas, condi&ccedil;&otilde;es, obriga&ccedil;&otilde;es, declara&ccedil;&otilde;es, restri&ccedil;&otilde;es, responsabilidades, autoriza&ccedil;&otilde;es e disposi&ccedil;&otilde;es constantes do Contrato de Licenciamento n&ordm; <strong>{{codigo_licenca_vinculada_original}}</strong>, bem como dos eventuais termos aditivos anteriormente celebrados, desde que n&atilde;o conflitantes com o presente instrumento.</p>

<p>6.2. O presente Termo Aditivo n&atilde;o implica nova&ccedil;&atilde;o, substitui&ccedil;&atilde;o integral, rescis&atilde;o, extin&ccedil;&atilde;o ou celebra&ccedil;&atilde;o de novo contrato de licenciamento, constituindo instrumento acess&oacute;rio destinado exclusivamente &agrave; prorroga&ccedil;&atilde;o da vig&ecirc;ncia da licen&ccedil;a exclusiva anteriormente concedida e ao ajuste das condi&ccedil;&otilde;es econ&ocirc;micas correspondentes.</p>

<p>6.3. O contrato origin&aacute;rio, os eventuais aditivos anteriormente celebrados e o presente instrumento dever&atilde;o ser interpretados de forma conjunta e complementar, prevalecendo este aditivo exclusivamente no que se refere:</p>

<p>I &ndash; &agrave; prorroga&ccedil;&atilde;o da vig&ecirc;ncia da licen&ccedil;a exclusiva da obra musical <strong>{{titulo_obra}}</strong>;<br />
<br />
II &ndash; &agrave; nova data final de vig&ecirc;ncia da licen&ccedil;a exclusiva;<br />
<br />
III &ndash; &agrave; continuidade ininterrupta dos efeitos jur&iacute;dicos da exclusividade anteriormente concedida; e<br />
<br />
IV &ndash; &agrave;s condi&ccedil;&otilde;es econ&ocirc;micas espec&iacute;ficas da presente prorroga&ccedil;&atilde;o.</p>

<p>6.4. A celebra&ccedil;&atilde;o deste Termo Aditivo n&atilde;o afasta, limita ou modifica quaisquer direitos adquiridos, obriga&ccedil;&otilde;es assumidas, garantias prestadas ou responsabilidades previstas no contrato origin&aacute;rio e nos aditivos anteriores, permanecendo todos plenamente eficazes durante o per&iacute;odo prorrogado.</p>

<p>6.5. A presente prorroga&ccedil;&atilde;o n&atilde;o altera a ordem de prefer&ecirc;ncia, titularidade, abrang&ecirc;ncia da exclusividade ou quaisquer demais direitos anteriormente concedidos, limitando-se exclusivamente &agrave; extens&atilde;o do prazo de vig&ecirc;ncia da licen&ccedil;a exclusiva nas condi&ccedil;&otilde;es ora pactuadas.</p>

<p><strong>CL&Aacute;USULA 7 &ndash; DA EFIC&Aacute;CIA</strong></p>

<p>7.1. O presente Termo Aditivo produzir&aacute; efeitos a partir de <strong>{{data_eficacia_aditivo}}</strong>, ficando a prorroga&ccedil;&atilde;o da licen&ccedil;a exclusiva e os efeitos econ&ocirc;micos aqui previstos subordinados a essa data.</p>

<p>7.2. A prorroga&ccedil;&atilde;o da licen&ccedil;a exclusiva produzir&aacute; efeitos de forma imediatamente subsequente ao t&eacute;rmino da vig&ecirc;ncia anteriormente existente, assegurando a continuidade jur&iacute;dica e operacional da exclusividade, sem qualquer solu&ccedil;&atilde;o de continuidade.</p>

<p>7.3. Caso este Termo Aditivo seja firmado antes do encerramento da vig&ecirc;ncia da licen&ccedil;a exclusiva atualmente em vigor, sua efic&aacute;cia quanto ao prazo adicional observar&aacute; automaticamente a data final da vig&ecirc;ncia ent&atilde;o existente, acrescendo-se o per&iacute;odo ora contratado sem interrup&ccedil;&atilde;o da exclusividade.</p>

<p>7.4. Este Termo Aditivo dever&aacute; ser interpretado em conjunto com o contrato origin&aacute;rio e com os eventuais aditivos anteriormente celebrados, prevalecendo, em caso de diverg&ecirc;ncia, exclusivamente as disposi&ccedil;&otilde;es deste instrumento no que se refere &agrave; nova vig&ecirc;ncia da licen&ccedil;a exclusiva e &agrave;s respectivas condi&ccedil;&otilde;es econ&ocirc;micas.</p>

<h3><strong>INFORMA&Ccedil;&Otilde;ES DE CONTROLE DO ADITIVO</strong></h3>

<p>Tipo de Instrumento:<br />
Termo Aditivo de Prorroga&ccedil;&atilde;o de Licenciamento Exclusivo</p>

<p>Contrato Vinculado:<br />
<strong>{{codigo_licenca_vinculada_original}}</strong></p>

<p>Identificador da Opera&ccedil;&atilde;o Vinculada:<br />
<strong>{{id_operacao_vinculada_original}}</strong></p>

<p>Obra Musical:<br />
<strong>{{titulo_obra}}</strong></p>

<p>Identificador da Obra:<br />
<strong>{{id_obra}}</strong></p>

<p>Objeto do Aditivo:<br />
Prorroga&ccedil;&atilde;o da vig&ecirc;ncia da licen&ccedil;a exclusiva anteriormente concedida &agrave; obra musical identificada neste instrumento, preservando-se integralmente a continuidade da exclusividade e ajustando-se as condi&ccedil;&otilde;es econ&ocirc;micas correspondentes.</p>

<p>Prazo Adicional da Prorroga&ccedil;&atilde;o:<br />
<strong>{{prazo_prorrogacao}}</strong></p>

<p>Nova Vig&ecirc;ncia Final:<br />
<strong>{{nova_vigencia_final}}</strong></p>

<h3><strong>DADOS ECON&Ocirc;MICOS DA PRORROGA&Ccedil;&Atilde;O</strong></h3>

<p>Valor Bruto da Prorroga&ccedil;&atilde;o:<br />
<strong>{{valor_prorrogacao_bruto}}</strong></p>

<p>Desconto Comercial Adicional:<br />
<strong>{{desconto_comercial}}</strong></p>

<p>Valor Final da Prorroga&ccedil;&atilde;o:<br />
<strong>{{valor_prorrogacao_final}}</strong></p>

{{assinatura_autorizante}}',
                'summary' => null,
                'published_at' => '2026-06-28 23:00:41',
                'is_global' => 0,
                'is_v2_enabled' => 1,
                'updated_at' => now(),
                'created_at' => now(),
            ]
        );

        $ltId_68 = DB::table('legal_templates')->where('slug', 'termo-aditivo-de-prorrogacao-de-licenciamento-exclusivo')->value('id');

        DB::table('consent_versions')->updateOrInsert(
            [
                'context_key' => 'TERMO_ADITIVO_DE_PRORROGACAO_DE_LICENCIAMENTO_EXCLUSIVO',
                'version' => '3.0',
            ],
            [
                'type' => 'contrato',
                'owner_type' => 'plataforma',
                'title' => 'TERMO ADITIVO DE PRORROGAÇÃO DE LICENCIAMENTO EXCLUSIVO',
                'legal_template_id' => $ltId_68,
                'description' => 'Criado a partir do template: TERMO ADITIVO DE PRORROGAÇÃO DE LICENCIAMENTO EXCLUSIVO',
                'content_html' => '<h1 style="text-align: center;">TERMO ADITIVO DE PRORROGA&Ccedil;&Atilde;O DE LICENCIAMENTO EXCLUSIVO</h1>

<h3>&nbsp;</h3>

<p><strong>DADOS DO ADITIVO</strong></p>

<p>C&oacute;digo do Aditivo: <strong>{{codigo_aditivo}}</strong><br />
Identificador da Opera&ccedil;&atilde;o do Aditivo: <strong>{{id_operacao_aditivo}}</strong><br />
Vers&atilde;o Contratual do Aditivo: <strong>{{versao_contratual_aditivo}}</strong><br />
&nbsp;</p>

<p><strong>V&Iacute;NCULO COM O CONTRATO ORIGIN&Aacute;RIO</strong></p>

<p>Contrato Vinculado Original: <strong>{{codigo_licenca_vinculada_original}}</strong><br />
Identificador da Opera&ccedil;&atilde;o Vinculada Original: <strong>{{id_operacao_vinculada_original}}</strong><br />
Vers&atilde;o Contratual do Contrato Origin&aacute;rio: <strong>{{versao_contratual_contrato_original}}</strong><br />
&nbsp;</p>

<p><strong>IDENTIFICA&Ccedil;&Atilde;O DA OBRA OBJETO DA PRORROGA&Ccedil;&Atilde;O</strong></p>

<p>Obra Musical: <strong>{{titulo_obra}}</strong><br />
Identificador da Obra: <strong>{{id_obra}}</strong></p>

<p>Pelo presente instrumento particular, as partes vinculadas ao Contrato de Licenciamento n&ordm; <strong>{{codigo_licenca_vinculada_original}}</strong>, j&aacute; devidamente qualificadas e identificadas no instrumento origin&aacute;rio e em seus respectivos registros sist&ecirc;micos, resolvem firmar o presente <strong>TERMO ADITIVO DE PRORROGA&Ccedil;&Atilde;O DE LICENCIAMENTO EXCLUSIVO</strong>, que se reger&aacute; pelas cl&aacute;usulas e condi&ccedil;&otilde;es abaixo:<br />
&nbsp;</p>

<p><strong>CL&Aacute;USULA 1 &ndash; DO V&Iacute;NCULO COM O CONTRATO ORIGINAL</strong></p>

<p>1.1. O presente Termo Aditivo encontra-se integralmente vinculado ao Contrato de Licenciamento n&ordm; <strong>{{codigo_licenca_vinculada_original}}</strong>, ao qual se incorpora para todos os fins de direito.</p>

<p>1.2. As qualifica&ccedil;&otilde;es dos CEDENTES, do RESPONS&Aacute;VEL/CONTRATANTE e do(s) ARTISTA(S) permanecem aquelas j&aacute; constantes do contrato origin&aacute;rio e de seus registros correspondentes no sistema, n&atilde;o havendo qualquer altera&ccedil;&atilde;o subjetiva nas partes vinculadas ao licenciamento.</p>

<p>1.3. O presente instrumento possui natureza acess&oacute;ria e complementar ao contrato origin&aacute;rio, devendo ambos ser interpretados de forma conjunta, observada a preval&ecirc;ncia deste aditivo exclusivamente no que se refere &agrave; prorroga&ccedil;&atilde;o da vig&ecirc;ncia da licen&ccedil;a exclusiva e &agrave;s condi&ccedil;&otilde;es econ&ocirc;micas espec&iacute;ficas aqui pactuadas.<br />
&nbsp;</p>

<p><strong>CL&Aacute;USULA 2 &ndash; DO OBJETO DO ADITIVO</strong></p>

<p>2.1. O presente Termo Aditivo tem por objeto a prorroga&ccedil;&atilde;o da vig&ecirc;ncia da licen&ccedil;a exclusiva da obra musical identificada neste instrumento, preservando-se integralmente a modalidade exclusiva anteriormente contratada.</p>

<p>2.2. A prorroga&ccedil;&atilde;o prevista neste aditivo recai especificamente sobre a obra musical <strong>{{titulo_obra}}</strong>, integrante do contrato origin&aacute;rio e j&aacute; submetida ao regime de licenciamento exclusivo, n&atilde;o implicando nova concess&atilde;o de exclusividade, substitui&ccedil;&atilde;o do contrato-base ou modifica&ccedil;&atilde;o da modalidade contratual, mas apenas extens&atilde;o da vig&ecirc;ncia originalmente pactuada.</p>

<p>2.3. Permanecem inalterados, exceto naquilo que for expressamente modificado por este aditivo, o objeto contratual originalmente pactuado, a identifica&ccedil;&atilde;o das obras, fonogramas, produtos, pacotes de obras musicais, artistas, respons&aacute;veis, percentuais, territ&oacute;rios, modalidades de uso autorizadas, limita&ccedil;&otilde;es, obriga&ccedil;&otilde;es, responsabilidades e demais elementos constantes do contrato-base e dos aditivos anteriormente celebrados.<br />
&nbsp;</p>

<p><strong>CL&Aacute;USULA 3 &ndash; DA CONTINUIDADE DA EXCLUSIVIDADE</strong></p>

<p>3.1. A licen&ccedil;a exclusiva anteriormente concedida permanecer&aacute; plenamente vigente durante todo o per&iacute;odo adicional previsto neste aditivo, sem qualquer interrup&ccedil;&atilde;o da exclusividade.</p>

<p>3.2. A obra musical <strong>{{titulo_obra}}</strong> permanecer&aacute; indispon&iacute;vel para novos licenciamentos a terceiros durante toda a vig&ecirc;ncia da licen&ccedil;a exclusiva prorrogada, ressalvados apenas os atos, contratos e autoriza&ccedil;&otilde;es regularmente constitu&iacute;dos antes da concess&atilde;o da exclusividade.</p>

<p>3.3. A presente prorroga&ccedil;&atilde;o n&atilde;o implica nova&ccedil;&atilde;o, nova contrata&ccedil;&atilde;o da exclusividade, rescis&atilde;o, substitui&ccedil;&atilde;o ou extin&ccedil;&atilde;o do contrato origin&aacute;rio, constituindo mera continuidade temporal da licen&ccedil;a exclusiva anteriormente concedida.</p>

<p>3.4. Todos os direitos, restri&ccedil;&otilde;es, obriga&ccedil;&otilde;es, garantias e efeitos jur&iacute;dicos decorrentes da licen&ccedil;a exclusiva permanecem integralmente v&aacute;lidos durante todo o per&iacute;odo adicional ora contratado.<br />
&nbsp;</p>

<p><strong>CL&Aacute;USULA 4 &ndash; DA PRORROGA&Ccedil;&Atilde;O DE VIG&Ecirc;NCIA</strong></p>

<p>4.1. Fica prorrogada a vig&ecirc;ncia da licen&ccedil;a exclusiva da obra musical <strong>{{titulo_obra}}</strong> por per&iacute;odo adicional de <strong>{{prazo_prorrogacao}}</strong>.</p>

<p>4.2. O prazo adicional ser&aacute; contado imediatamente ap&oacute;s o t&eacute;rmino da vig&ecirc;ncia anteriormente existente, assegurando a continuidade ininterrupta da exclusividade.</p>

<p>4.3. A nova data final da licen&ccedil;a exclusiva da obra musical <strong>{{titulo_obra}}</strong> passar&aacute; a ser <strong>{{nova_vigencia_final}}</strong>, permanecendo &iacute;ntegros e cont&iacute;nuos todos os efeitos jur&iacute;dicos do contrato origin&aacute;rio e dos aditivos anteriormente celebrados.</p>

<p>4.4. A nova vig&ecirc;ncia contratual resultante deste aditivo substitui exclusivamente a data final anteriormente vigente para a licen&ccedil;a exclusiva da obra objeto deste instrumento, permanecendo inalteradas todas as demais condi&ccedil;&otilde;es contratuais.<br />
&nbsp;</p>

<p><strong>CL&Aacute;USULA 5 &ndash; DAS CONDI&Ccedil;&Otilde;ES ECON&Ocirc;MICAS</strong></p>

<p>5.1. A prorroga&ccedil;&atilde;o da licen&ccedil;a exclusiva da obra musical <strong>{{titulo_obra}}</strong> possui o valor bruto de <strong>{{valor_prorrogacao_bruto}}</strong>.</p>

<p>5.2. Sobre o valor bruto poder&atilde;o incidir descontos comerciais formalmente concedidos, quando houver.</p>

<p>5.3. O valor final devido pela presente prorroga&ccedil;&atilde;o da licen&ccedil;a exclusiva corresponder&aacute; a <strong>{{valor_prorrogacao_final}}</strong>.</p>

<p>5.4. Para fins de composi&ccedil;&atilde;o econ&ocirc;mica deste aditivo, ficam registrados os seguintes elementos:</p>

<p>Valor bruto da prorroga&ccedil;&atilde;o: <strong>{{valor_prorrogacao_bruto}}</strong><br />
Desconto comercial adicional (se houver): <strong>{{desconto_comercial}}</strong><br />
Valor final da prorroga&ccedil;&atilde;o: <strong>{{valor_prorrogacao_final}}</strong><br />
&nbsp;</p>

<p><strong>CL&Aacute;USULA 6 &ndash; DA MANUTEN&Ccedil;&Atilde;O DAS DEMAIS CONDI&Ccedil;&Otilde;ES CONTRATUAIS</strong></p>

<p>6.1. Permanecem integralmente v&aacute;lidas, ratificadas e em pleno vigor todas as cl&aacute;usulas, condi&ccedil;&otilde;es, obriga&ccedil;&otilde;es, declara&ccedil;&otilde;es, restri&ccedil;&otilde;es, responsabilidades, autoriza&ccedil;&otilde;es e disposi&ccedil;&otilde;es constantes do Contrato de Licenciamento n&ordm; <strong>{{codigo_licenca_vinculada_original}}</strong>, bem como dos eventuais termos aditivos anteriormente celebrados, desde que n&atilde;o conflitantes com o presente instrumento.</p>

<p>6.2. O presente Termo Aditivo n&atilde;o implica nova&ccedil;&atilde;o, substitui&ccedil;&atilde;o integral, rescis&atilde;o, extin&ccedil;&atilde;o ou celebra&ccedil;&atilde;o de novo contrato de licenciamento, constituindo instrumento acess&oacute;rio destinado exclusivamente &agrave; prorroga&ccedil;&atilde;o da vig&ecirc;ncia da licen&ccedil;a exclusiva anteriormente concedida e ao ajuste das condi&ccedil;&otilde;es econ&ocirc;micas correspondentes.</p>

<p>6.3. O contrato origin&aacute;rio, os eventuais aditivos anteriormente celebrados e o presente instrumento dever&atilde;o ser interpretados de forma conjunta e complementar, prevalecendo este aditivo exclusivamente no que se refere:</p>

<p>I &ndash; &agrave; prorroga&ccedil;&atilde;o da vig&ecirc;ncia da licen&ccedil;a exclusiva da obra musical <strong>{{titulo_obra}}</strong>;<br />
<br />
II &ndash; &agrave; nova data final de vig&ecirc;ncia da licen&ccedil;a exclusiva;<br />
<br />
III &ndash; &agrave; continuidade ininterrupta dos efeitos jur&iacute;dicos da exclusividade anteriormente concedida; e<br />
<br />
IV &ndash; &agrave;s condi&ccedil;&otilde;es econ&ocirc;micas espec&iacute;ficas da presente prorroga&ccedil;&atilde;o.</p>

<p>6.4. A celebra&ccedil;&atilde;o deste Termo Aditivo n&atilde;o afasta, limita ou modifica quaisquer direitos adquiridos, obriga&ccedil;&otilde;es assumidas, garantias prestadas ou responsabilidades previstas no contrato origin&aacute;rio e nos aditivos anteriores, permanecendo todos plenamente eficazes durante o per&iacute;odo prorrogado.</p>

<p>6.5. A presente prorroga&ccedil;&atilde;o n&atilde;o altera a ordem de prefer&ecirc;ncia, titularidade, abrang&ecirc;ncia da exclusividade ou quaisquer demais direitos anteriormente concedidos, limitando-se exclusivamente &agrave; extens&atilde;o do prazo de vig&ecirc;ncia da licen&ccedil;a exclusiva nas condi&ccedil;&otilde;es ora pactuadas.<br />
&nbsp;</p>

<p><strong>CL&Aacute;USULA 7 &ndash; DA EFIC&Aacute;CIA</strong></p>

<p>7.1. O presente Termo Aditivo produzir&aacute; efeitos a partir de <strong>{{data_eficacia_aditivo}}</strong>, ficando a prorroga&ccedil;&atilde;o da licen&ccedil;a exclusiva e os efeitos econ&ocirc;micos aqui previstos subordinados a essa data.</p>

<p>7.2. A prorroga&ccedil;&atilde;o da licen&ccedil;a exclusiva produzir&aacute; efeitos de forma imediatamente subsequente ao t&eacute;rmino da vig&ecirc;ncia anteriormente existente, assegurando a continuidade jur&iacute;dica e operacional da exclusividade, sem qualquer solu&ccedil;&atilde;o de continuidade.</p>

<p>7.3. Caso este Termo Aditivo seja firmado antes do encerramento da vig&ecirc;ncia da licen&ccedil;a exclusiva atualmente em vigor, sua efic&aacute;cia quanto ao prazo adicional observar&aacute; automaticamente a data final da vig&ecirc;ncia ent&atilde;o existente, acrescendo-se o per&iacute;odo ora contratado sem interrup&ccedil;&atilde;o da exclusividade.</p>

<p>7.4. Este Termo Aditivo dever&aacute; ser interpretado em conjunto com o contrato origin&aacute;rio e com os eventuais aditivos anteriormente celebrados, prevalecendo, em caso de diverg&ecirc;ncia, exclusivamente as disposi&ccedil;&otilde;es deste instrumento no que se refere &agrave; nova vig&ecirc;ncia da licen&ccedil;a exclusiva e &agrave;s respectivas condi&ccedil;&otilde;es econ&ocirc;micas.<br />
&nbsp;</p>

<h3><strong>INFORMA&Ccedil;&Otilde;ES DE CONTROLE DO ADITIVO</strong></h3>

<p>Tipo de Instrumento:<br />
<strong>Termo Aditivo de Prorroga&ccedil;&atilde;o de Licenciamento Exclusivo</strong></p>

<p>Contrato Vinculado:<br />
<strong>{{codigo_licenca_vinculada_original}}</strong></p>

<p>Identificador da Opera&ccedil;&atilde;o Vinculada:<br />
<strong>{{id_operacao_vinculada_original}}</strong></p>

<p>Obra Musical:<br />
<strong>{{titulo_obra}}</strong></p>

<p>Identificador da Obra:<br />
<strong>{{id_obra}}</strong></p>

<p>Objeto do Aditivo:<br />
Prorroga&ccedil;&atilde;o da vig&ecirc;ncia da licen&ccedil;a exclusiva anteriormente concedida &agrave; obra musical identificada neste instrumento, preservando-se integralmente a continuidade da exclusividade e ajustando-se as condi&ccedil;&otilde;es econ&ocirc;micas correspondentes.</p>

<p>Prazo Adicional da Prorroga&ccedil;&atilde;o:<br />
<strong>{{prazo_prorrogacao}}</strong></p>

<p>Nova Vig&ecirc;ncia Final:<br />
<strong>{{nova_vigencia_final}}</strong><br />
&nbsp;</p>

<h3><strong>DADOS ECON&Ocirc;MICOS DA PRORROGA&Ccedil;&Atilde;O</strong></h3>

<p>Valor Bruto da Prorroga&ccedil;&atilde;o:<br />
<strong>{{valor_prorrogacao_bruto}}</strong></p>

<p>Desconto Comercial Adicional:<br />
<strong>{{desconto_comercial}}</strong></p>

<p>Valor Final da Prorroga&ccedil;&atilde;o:<br />
<strong>{{valor_prorrogacao_final}}</strong></p>

{{assinatura_autorizante}}',
                'summary' => null,
                'published_at' => '2026-06-29 07:16:15',
                'is_global' => 0,
                'is_v2_enabled' => 1,
                'updated_at' => now(),
                'created_at' => now(),
            ]
        );

    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Keep legal templates and versions intact
    }
};
