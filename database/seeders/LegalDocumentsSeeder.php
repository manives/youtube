<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class LegalDocumentsSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $backupPath = database_path('backup/Termos Inteligentes.sql');

        if (\Illuminate\Support\Facades\File::exists($backupPath)) {
            \Illuminate\Support\Facades\DB::unprepared(\Illuminate\Support\Facades\File::get($backupPath));
            return;
        }

        $documents = [
            [
                'title' => 'Termos Gerais de Uso',
                'slug' => 'termos-gerais-de-uso',
                'context_key' => 'TERMOS_GERAIS_DE_USO',
                'type' => 'termo',
                'is_global' => true
            ],
            [
                'title' => 'Política de Privacidade Geral',
                'slug' => 'politica-de-privacidade-geral',
                'context_key' => 'POLITICA_DE_PRIVACIDADE_GERAL',
                'type' => 'politica',
                'is_global' => true
            ],
            [
                'title' => 'Política de Cookies',
                'slug' => 'politica-de-cookies',
                'context_key' => 'POLITICA_DE_COOKIES',
                'type' => 'cookies',
                'is_global' => true
            ],
            [
                'title' => 'Política de Direitos Autorais',
                'slug' => 'politica-de-direitos-autorais',
                'context_key' => 'POLITICA_DE_DIREITOS_AUTORAIS',
                'type' => 'politica',
                'is_global' => false
            ],
            [
                'title' => 'Política de Assinatura Eletrônica',
                'slug' => 'politica-de-assinatura-eletronica',
                'context_key' => 'POLITICA_DE_ASSINATURA_ELETRONICA',
                'type' => 'politica',
                'is_global' => false
            ],
            [
                'title' => 'Política de Notificação de Violação Autoral',
                'slug' => 'politica-de-notificacao-de-violacao-autoral',
                'context_key' => 'POLITICA_DE_NOTIFICACAO_DE_VIOLACAO_AUTORAL',
                'type' => 'politica',
                'is_global' => false
            ],
            [
                'title' => 'Política de Licenciamento Estratégico',
                'slug' => 'politica-de-licenciamento-estrategico',
                'context_key' => 'POLITICA_DE_LICENCIAMENTO_ESTRATEGICO',
                'type' => 'politica',
                'is_global' => false
            ],
            [
                'title' => 'Política Financeira e de Pagamentos',
                'slug' => 'politica-financeira-e-de-pagamentos',
                'context_key' => 'POLITICA_FINANCEIRA_E_DE_PAGAMENTOS',
                'type' => 'politica',
                'is_global' => false
            ],
            [
                'title' => 'Política de Split e Repasses',
                'slug' => 'politica-de-split-e-repasses',
                'context_key' => 'POLITICA_DE_SPLIT_E_REPASSES',
                'type' => 'politica',
                'is_global' => false
            ],
            [
                'title' => 'Termo de Autorização para Representação e Assinatura Digital',
                'slug' => 'termo-de-autorizacao-para-representacao-e-assinatura-digital',
                'context_key' => 'TERMO_MANDATO_AUTORIZACAO',
                'type' => 'termo',
                'is_global' => false
            ],
            [
                'title' => 'Termo de Revogação de Autorização para Representação e Assinatura Digital',
                'slug' => 'termo-de-revogacao-de-autorizacao-para-representacao-e-assinatura-digital',
                'context_key' => 'TERMO_REVOGACAO_MANDATO',
                'type' => 'termo',
                'is_global' => false
            ],
            [
                'title' => 'Contrato de Licenciamento Musical (Completo)',
                'slug' => 'contrato-licenciamento-musical-v1',
                'context_key' => 'CONTRATO_LICENCIAMENTO_MUSICAL_V1',
                'type' => 'contrato',
                'is_global' => false
            ],
            [
                'title' => 'Termo de Aceite para Audição Integral de Músicas',
                'slug' => 'termo-de-aceite-para-audicao-integral-de-musicas',
                'context_key' => 'TERMO_DE_ACEITE_PARA_AUDICAO_INTEGRAL_DE_MUSICAS',
                'type' => 'contrato',
                'is_global' => false
            ],
            [
                'title' => 'Termo Aditivo de Prorrogação de Vigência de Licenciamento Simples',
                'slug' => 'termo-aditivo-de-prorrogacao-de-vigencia-de-licenciamento-simples',
                'context_key' => 'TERMO_ADITIVO_DE_PRORROGACAO_DE_VIGENCIA_DE_LICENCIAMENTO_SIMPLES',
                'type' => 'contrato',
                'is_global' => false
            ],
            [
                'title' => 'Termo Aditivo de Conversão de Licenciamento Simples para Licenciamento Exclusivo com Prorrogação de Vigência',
                'slug' => 'termo-aditivo-de-conversao-de-licenciamento-simples-para-licenciamento-exclusivo-com-prorrogacao-de-vigencia',
                'context_key' => 'TERMO_ADITIVO_DE_CONVERSAO_DE_LICENCIAMENTO_SIMPLES_PARA_EXCLUSIVO',
                'type' => 'contrato',
                'is_global' => false
            ],
            [
                'title' => 'TERMO ADITIVO DE PRORROGAÇÃO DE LICENCIAMENTO EXCLUSIVO',
                'slug' => 'termo-aditivo-de-prorrogacao-de-licenciamento-exclusivo',
                'context_key' => 'TERMO_ADITIVO_DE_PRORROGACAO_DE_LICENCIAMENTO_EXCLUSIVO',
                'type' => 'contrato',
                'is_global' => false
            ]
        ];

        foreach ($documents as $doc) {
            $template = \Illuminate\Support\Facades\DB::table('legal_templates')->where('slug', $doc['slug'])->first();

            \Illuminate\Support\Facades\DB::table('consent_versions')->updateOrInsert(
                [
                    'type' => $doc['type'],
                    'title' => $doc['title'],
                    'version' => '1.0'
                ],
                [
                    'context_key' => $doc['context_key'],
                    'legal_template_id' => $template?->id,
                    'content_html' => $template?->content,
                    'summary' => 'Resumo de ' . $doc['title'],
                    'description' => 'Versão inicial de produção 1.0',
                    'is_global' => $doc['is_global'],
                    'is_v2_enabled' => true,
                    'published_at' => now(),
                    'updated_at' => now()
                ]
            );
        }
    }
}
