<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\ConsentVersion;
use App\Models\LegalTemplate;
use App\Models\LegalLog;

class UpdateGeneralTermsToV3Seeder extends Seeder
{
    public function run(): void
    {
        // Garante que o template base id: 6 existe
        $template = LegalTemplate::firstOrCreate(
            ['id' => 6],
            [
                'title' => 'Termos Gerais de Uso',
                'slug' => 'termos-gerais-de-uso',
                'type' => 'termo',
                'owner_type' => 'plataforma',
                'context_key' => 'TERMOS_GERAIS_DE_USO',
                'version' => '2.0',
                'is_active' => true,
                'content' => '<h1>Termos Gerais de Uso</h1>',
            ]
        );

        // 1. Localiza a versão base dos Termos Gerais de Uso (v2.0 ou template)
        $baseVersion = ConsentVersion::where('legal_template_id', 6)
            ->where('version', '2.0')
            ->first() ?? ConsentVersion::find(34) ?? ConsentVersion::find(6);

        $baseContent = $baseVersion ? $baseVersion->content_html : '';

        // Prevenção de duplicação: remove qualquer seção 19 prévia do conteúdo base
        if (str_contains($baseContent, '<h1>19. Assinaturas')) {
            $parts = explode('<hr />', $baseContent);
            $cleanParts = [];
            foreach ($parts as $p) {
                if (!str_contains($p, '19. Assinaturas')) {
                    $cleanParts[] = $p;
                }
            }
            $baseContent = implode('<hr />', $cleanParts);
        }

        // Verifica se a versão 3.0 já foi criada
        $existingV3 = ConsentVersion::where('legal_template_id', 6)
            ->where('version', '3.0')
            ->first();

        $section19Html = <<<'HTML'

<hr />
<h1>19. Assinaturas, Planos Personalizados, Cr&eacute;ditos e Pagamentos</h1>

<h2>19.1. Objeto da Assinatura e Ingresso Autom&aacute;tico no Plano Gratuito</h2>
<p>A plataforma <strong>compositor.top</strong> disponibiliza modelos de assinatura destinados ao uso de suas ferramentas, m&oacute;dulos de intelig&ecirc;ncia artificial e servi&ccedil;os integrados. A contrata&ccedil;&atilde;o de um plano de assinatura concede ao Usu&aacute;rio acesso aos recursos contratados e/ou &agrave; franquia de cr&eacute;ditos vinculada ao pacote escolhido, destinados exclusivamente ao uso das funcionalidades dispon&iacute;veis na plataforma, conforme o plano vigente no momento da contrata&ccedil;&atilde;o.</p>
<p><strong>Ades&atilde;o Autom&aacute;tica ao Plano Gratuito no Cadastro:</strong> Todo Usu&aacute;rio que concluir seu cadastramento na plataforma torna-se, de forma autom&aacute;tica e imediata, assinante do <strong>Plano Gratuito</strong>, sem qualquer cobran&ccedil;a, sem taxa de ades&atilde;o e sem a necessidade de inclus&atilde;o pr&eacute;via de dados financeiros ou cart&atilde;o de cr&eacute;dito. A condi&ccedil;&atilde;o de assinante do Plano Gratuito assegura ao Usu&aacute;rio acesso imediato &agrave;s ferramentas essenciais e &agrave; franquia inicial de cr&eacute;ditos ou limites operacionais vigentes para experimenta&ccedil;&atilde;o dos servi&ccedil;os do ecossistema Compositor.top.</p>

<h2>19.2. Categorias de Planos: Gratuito, Fixos e Personalizados</h2>
<ul>
	<li>
		<p><strong>Plano Gratuito (Ades&atilde;o Autom&aacute;tica no Cadastro):</strong> Modalidade inicial concedida sem custos a todo usu&aacute;rio cadastrado, permitindo a explora&ccedil;&atilde;o demonstrativa das ferramentas da plataforma e o exerc&iacute;cio de suas atividades b&aacute;sicas de composi&ccedil;&atilde;o e gest&atilde;o, sem prazo determinado de expira&ccedil;&atilde;o de conta e sem fidelidade.</p>
	</li>
	<li>
		<p><strong>Planos Fixos:</strong> Possuem valores, franquias de cr&eacute;ditos e recursos previamente estabelecidos na vitrine de planos da plataforma.</p>
	</li>
	<li>
		<p><strong>Planos Personalizados:</strong> Permitem ao Usu&aacute;rio selecionar livremente as quantidades de cr&eacute;ditos por ferramenta dispon&iacute;vel, sendo o valor final calculado automaticamente antes da confirma&ccedil;&atilde;o do pedido.</p>
	</li>
</ul>

<h2>19.3. Validade e Expira&ccedil;&atilde;o dos Cr&eacute;ditos</h2>
<ul>
	<li>
		<p>Os cr&eacute;ditos adquiridos por meio de assinatura possuem <strong>validade de 30 (trinta) dias corridos</strong>, contados a partir da data e hora de confirma&ccedil;&atilde;o do pagamento.</p>
	</li>
	<li>
		<p>Cr&eacute;ditos n&atilde;o utilizados dentro do ciclo de 30 (trinta) dias expiram automaticamente ao t&eacute;rmino do per&iacute;odo, n&atilde;o sendo cumulativos para ciclos seguintes, exceto na hip&oacute;tese de upgrade prevista na cl&aacute;usula 19.5.</p>
	</li>
	<li>
		<p>Contas vinculadas a perfis administrativos internos operam sob regras pr&oacute;prias de gest&atilde;o e controle de saldo da plataforma.</p>
	</li>
</ul>

<h2>19.4. Modalidades de Pagamento e Renova&ccedil;&atilde;o</h2>
<p>Todos os valores s&atilde;o expressos e cobrados em <strong>Real (R$)</strong>. O Usu&aacute;rio poder&aacute; optar entre:</p>
<ul>
	<li>
		<p><strong>Cart&atilde;o de Cr&eacute;dito (Recorr&ecirc;ncia Autom&aacute;tica):</strong> A assinatura &eacute; renovada automaticamente a cada 30 (trinta) dias no cart&atilde;o cadastrado, mediante cobran&ccedil;a recorrente, at&eacute; que o Usu&aacute;rio solicite o cancelamento ou a altera&ccedil;&atilde;o do meio de pagamento na &aacute;rea <em>"Minha Assinatura"</em>. Em caso de falha na cobran&ccedil;a de renova&ccedil;&atilde;o, o acesso ao plano e &agrave; nova franquia de cr&eacute;ditos ficar&aacute; suspenso at&eacute; a regulariza&ccedil;&atilde;o do pagamento.</p>
	</li>
	<li>
		<p><strong>Pix (Ciclo Avulso com Notifica&ccedil;&atilde;o):</strong> O pagamento via Pix libera os recursos imediatamente ap&oacute;s a compensa&ccedil;&atilde;o e garante o uso pelo ciclo de 30 (trinta) dias. N&atilde;o h&aacute; d&eacute;bito autom&aacute;tico no Pix; pr&oacute;ximo ao vencimento, a plataforma enviar&aacute; notifica&ccedil;&otilde;es para que o Usu&aacute;rio realize a renova&ccedil;&atilde;o manualmente, caso deseje manter o plano ativo.</p>
	</li>
	<li>
		<p><strong>Altera&ccedil;&atilde;o de Meio de Pagamento:</strong> O Usu&aacute;rio poder&aacute; alternar entre Cart&atilde;o de Cr&eacute;dito e Pix ou atualizar o cart&atilde;o cadastrado a qualquer momento na &aacute;rea <em>"Minha Assinatura"</em>, passando a nova modalidade a reger as renova&ccedil;&otilde;es subsequentes sem preju&iacute;zo do ciclo de 30 (trinta) dias j&aacute; pago.</p>
	</li>
</ul>

<h2>19.5. Migra&ccedil;&atilde;o de Planos (Upgrade e Downgrade)</h2>
<p>O Usu&aacute;rio pode gerenciar ou alterar seu plano a qualquer momento no menu <strong>Financeiro &gt; Minha Assinatura</strong>:</p>
<ul>
	<li>
		<p><strong>Upgrade (Migra&ccedil;&atilde;o do Plano Gratuito ou Mudan&ccedil;a para Plano Superior):</strong> O Usu&aacute;rio assinante do Plano Gratuito poder&aacute; realizar upgrade para qualquer Plano Fixo ou Personalizado a qualquer momento. A altera&ccedil;&atilde;o entra em vigor imediatamente ap&oacute;s a confirma&ccedil;&atilde;o do novo pagamento. O saldo de cr&eacute;ditos remanescentes ser&aacute; somado aos cr&eacute;ditos do novo plano contratado, e todo o saldo acumulado passar&aacute; a ter validade de 30 (trinta) dias a partir da data do upgrade. A pr&oacute;xima renova&ccedil;&atilde;o ocorrer&aacute; no valor do novo plano vigente e conforme o m&eacute;todo de pagamento selecionado.</p>
	</li>
	<li>
		<p><strong>Downgrade (Mudan&ccedil;a para Plano Inferior):</strong> A altera&ccedil;&atilde;o fica agendada para o pr&oacute;ximo ciclo de faturamento. O Usu&aacute;rio permanecer&aacute; com seu plano atual, recursos e cr&eacute;ditos ativos at&eacute; o t&eacute;rmino do per&iacute;odo de 30 (trinta) dias j&aacute; pago, passando a vigorar o plano inferior, seu respectivo valor e o meio de pagamento ativo a partir da renova&ccedil;&atilde;o seguinte.</p>
	</li>
</ul>

<h2>19.6. Cancelamento, Direito de Arrependimento e Retorno ao Plano Gratuito</h2>
<ul>
	<li>
		<p>O Usu&aacute;rio pode cancelar a renova&ccedil;&atilde;o da assinatura paga a qualquer momento, sem multa ou fidelidade, diretamente na &aacute;rea <em>"Minha Assinatura"</em>.</p>
	</li>
	<li>
		<p>Efetuado o cancelamento, n&atilde;o haver&aacute; novas cobran&ccedil;as nos ciclos seguintes, e o Usu&aacute;rio continuar&aacute; podendo utilizar o plano e os cr&eacute;ditos remanescentes at&eacute; o encerramento do per&iacute;odo de 30 (trinta) dias j&aacute; pago.</p>
	</li>
	<li>
		<p>Encerrado o ciclo do plano pago cancelado, o Usu&aacute;rio retornar&aacute; automaticamente ao status de assinante do <strong>Plano Gratuito</strong>, preservando integralmente sua conta, seu acesso &agrave; plataforma e o hist&oacute;rico de suas m&uacute;sicas, projetos e contratos.</p>
	</li>
	<li>
		<p>Nos termos do art. 49 do C&oacute;digo de Defesa do Consumidor, o Usu&aacute;rio poder&aacute; exercer o direito de arrependimento no prazo de at&eacute; 7 (sete) dias corridos ap&oacute;s a contrata&ccedil;&atilde;o inicial, desde que n&atilde;o tenha consumido integralmente os benef&iacute;cios/cr&eacute;ditos disponibilizados no ciclo, mediante solicita&ccedil;&atilde;o pelos canais oficiais de atendimento da plataforma.</p>
	</li>
</ul>
HTML;

        $newContent = trim($baseContent) . "\n\n" . $section19Html;

        if ($existingV3) {
            $existingV3->update([
                'content_html' => $newContent,
                'summary' => 'Atualização dos Termos Gerais de Uso (v3.0) com inclusão da Seção 19: Assinaturas (com adesão automática ao Plano Gratuito no cadastro), Planos Personalizados, Créditos e Pagamentos.',
                'description' => 'Termos Gerais de Uso v3.0 com adição de cláusulas de Assinaturas, Plano Gratuito automático no cadastro, Planos Personalizados, Créditos e Pagamentos',
                'published_at' => now(),
            ]);
            $v3 = $existingV3;
        } else {
            $v3 = ConsentVersion::create([
                'type' => 'termo',
                'owner_type' => 'plataforma',
                'title' => 'Termos Gerais de Uso',
                'legal_template_id' => 6,
                'version' => '3.0',
                'content_html' => $newContent,
                'summary' => 'Atualização dos Termos Gerais de Uso (v3.0) com inclusão da Seção 19: Assinaturas, Planos Personalizados, Créditos e Pagamentos.',
                'description' => 'Termos Gerais de Uso v3.0 com adição de cláusulas de Assinaturas, Planos Personalizados, Créditos e Pagamentos Recorrentes',
                'is_global' => 1,
                'is_v2_enabled' => 1,
                'context_key' => 'TERMOS_GERAIS_DE_USO',
                'published_at' => now(),
            ]);

            // Copia roles e features da versão anterior se existirem
            if ($baseVersion) {
                if ($baseVersion->roles()->exists()) {
                    $v3->roles()->sync($baseVersion->roles->pluck('id')->toArray());
                }
                if ($baseVersion->features()->exists()) {
                    $v3->features()->sync($baseVersion->features->pluck('id')->toArray());
                }
            }
        }

        // 2. Atualiza o LegalTemplate associado
        $template = LegalTemplate::find(6);
        if ($template) {
            $template->update([
                'version' => '3.0',
                'content' => $newContent,
                'description' => 'Termos Gerais de Uso v3.0 com seção de Assinaturas, Planos Personalizados, Créditos e Pagamentos',
            ]);
        }

        // 3. Registra na auditoria jurídica
        LegalLog::create([
            'action' => 'publish_major_version',
            'entity_type' => 'ConsentVersion',
            'entity_id' => $v3->id,
            'user_id' => null,
            'details' => [
                'template_id' => 6,
                'previous_version' => $baseVersion ? $baseVersion->version : '2.0',
                'new_version' => '3.0',
                'reason' => 'Implementação do Sistema de Assinaturas, Planos e Créditos',
            ],
            'ip_address' => '127.0.0.1',
            'user_agent' => 'SystemSeeder/CLI',
        ]);
    }
}
