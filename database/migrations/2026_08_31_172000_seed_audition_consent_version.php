<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $title = 'Termo de Aceite para Audição Integral de Músicas';
        $slug = 'termo-de-aceite-para-audicao-integral-de-musicas';
        $contextKey = 'TERMO_DE_ACEITE_PARA_AUDICAO_INTEGRAL_DE_MUSICAS';
        $version = '1.0';

        $summary = '<p>Ao iniciar a audição integral das músicas selecionadas, o usuário declara estar ciente de que o conteúdo disponibilizado é protegido por direitos autorais e destinado exclusivamente para uso pessoal dentro da plataforma.</p>' . "\n\n" .
                   '<p>É proibido copiar, gravar, baixar, compartilhar, retransmitir ou utilizar as músicas de forma não autorizada. A plataforma poderá registrar informações técnicas da sessão para fins de segurança, auditoria e proteção jurídica.</p>' . "\n\n" .
                   '<p>Ao continuar, o usuário concorda com estes termos e responsabiliza-se pelo uso adequado do conteúdo disponibilizado.</p>';

        $contentHtml = '<p>Ao prosseguir com a audição integral das músicas selecionadas na plataforma, o usuário declara estar ciente e de acordo com os termos abaixo:</p>' . "\n\n" .
                       '<h3>1. OBJETO</h3>' . "\n" .
                       '<p>O presente Termo regula o acesso do usuário à funcionalidade de audição integral das obras musicais disponibilizadas na plataforma, mediante seleção prévia das músicas em carrinho, playlist, coleção ou mecanismo equivalente disponibilizado pelo sistema.</p>' . "\n\n" .
                       '<h3>2. LICENÇA DE USO</h3>' . "\n" .
                       '<p>A plataforma concede ao usuário uma licença pessoal, limitada, não exclusiva, intransferível e revogável para escuta privada das obras musicais disponibilizadas, exclusivamente dentro do ambiente da plataforma.</p>' . "\n\n" .
                       '<h3>3. RESTRIÇÕES DE USO</h3>' . "\n" .
                       '<p>O usuário compromete-se a não:</p>' . "\n" .
                       '<ul>' . "\n" .
                       "\t" . '<li><p>realizar download não autorizado das músicas;</p></li>' . "\n" .
                       "\t" . '<li><p>copiar, distribuir, compartilhar, reproduzir publicamente ou comercializar os conteúdos;</p></li>' . "\n" .
                       "\t" . '<li><p>gravar, retransmitir ou disponibilizar as músicas em outros meios digitais ou físicos;</p></li>' . "\n" .
                       "\t" . '<li><p>utilizar ferramentas automatizadas para captura, extração ou reprodução indevida do conteúdo;</p></li>' . "\n" .
                       "\t" . '<li><p>violar direitos autorais, conexos ou quaisquer direitos de propriedade intelectual relacionados às obras disponibilizadas.</p></li>' . "\n" .
                       '</ul>' . "\n\n" .
                       '<h3>4. DIREITOS AUTORAIS E PROPRIEDADE INTELECTUAL</h3>' . "\n" .
                       '<p>Todas as músicas, fonogramas, letras, interpretações, capas, metadados e demais conteúdos disponibilizados permanecem protegidos pela legislação aplicável de direitos autorais e propriedade intelectual, pertencendo aos seus respectivos titulares.</p>' . "\n" .
                       '<p>O acesso concedido ao usuário não implica cessão, transferência ou autorização de exploração econômica das obras.</p>' . "\n\n" .
                       '<h3>5. RESPONSABILIDADE DO USUÁRIO</h3>' . "\n" .
                       '<p>O usuário é integralmente responsável pelo uso realizado dentro da plataforma, incluindo eventuais violações legais decorrentes de reprodução, compartilhamento ou utilização indevida dos conteúdos acessados.</p>' . "\n\n" .
                       '<h3>6. MONITORAMENTO E REGISTROS</h3>' . "\n" .
                       '<p>A plataforma poderá registrar informações técnicas relacionadas à sessão de audição, incluindo data, horário, identificadores de acesso, endereço IP, dispositivo utilizado, músicas selecionadas e demais registros necessários para auditoria, segurança, prevenção a fraudes e comprovação de integridade operacional e jurídica.</p>' . "\n\n" .
                       '<h3>7. SUSPENSÃO DE ACESSO</h3>' . "\n" .
                       '<p>O descumprimento deste Termo poderá resultar na suspensão ou cancelamento do acesso do usuário, sem prejuízo das medidas legais cabíveis.</p>' . "\n\n" .
                       '<h3>8. ACEITE</h3>' . "\n" .
                       '<p>Ao clicar em "Ouvir Agora", "Iniciar Audição", "Continuar", "Comprar Audição" ou ação equivalente, o usuário declara que leu, compreendeu e concorda integralmente com os presentes termos de uso para audição integral das músicas disponibilizadas na plataforma.</p>';

        // 1. Inserir ou atualizar em legal_templates
        DB::table('legal_templates')->updateOrInsert(
            ['slug' => $slug],
            [
                'title' => $title,
                'type' => 'contrato',
                'context_key' => $contextKey,
                'content' => $contentHtml,
                'description' => 'Termo oficial de audição integral de músicas',
                'version' => $version,
                'is_active' => true,
                'requires_acceptance' => true,
                'is_mandatory' => true,
                'updated_at' => now(),
                'created_at' => now(),
            ]
        );

        $template = DB::table('legal_templates')->where('slug', $slug)->first();

        // 2. Inserir ou atualizar em consent_versions
        DB::table('consent_versions')->updateOrInsert(
            [
                'context_key' => $contextKey,
                'version' => $version,
            ],
            [
                'type' => 'contrato',
                'title' => $title,
                'legal_template_id' => $template?->id,
                'description' => 'Termo oficial de audição integral de músicas',
                'content_html' => $contentHtml,
                'summary' => $summary,
                'published_at' => now(),
                'is_global' => false,
                'is_v2_enabled' => true,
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
        // Keep legal documents intact
    }
};
