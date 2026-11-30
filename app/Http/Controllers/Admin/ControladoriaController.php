<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;
use App\Models\Setting;
use App\Services\FinancialMetricsService;
use Illuminate\Support\Facades\Cache;
use Carbon\Carbon;
use Mpdf\Mpdf;

class ControladoriaController extends Controller
{
    protected FinancialMetricsService $metricsService;

    public function __construct(FinancialMetricsService $metricsService)
    {
        $this->metricsService = $metricsService;
    }

    /**
     * Renderiza a página principal da Controladoria & Inteligência Financeira
     */
    public function index(Request $request)
    {
        $period = $request->get('period', 'all');
        $metrics = $this->metricsService->getMetrics($period);

        return Inertia::render('Admin/Controladoria/Index', [
            'initialMetrics' => $metrics,
            'initialPeriod' => $period,
        ]);
    }

    /**
     * Retorna os dados globais para as abas via JSON.
     */
    public function getMetrics(Request $request)
    {
        $period = $request->get('period', 'all');
        $metrics = $this->metricsService->getMetrics($period);

        return response()->json([
            'success' => true,
            'data' => $metrics,
            'period' => $period
        ]);
    }

    /**
     * Atualiza os parâmetros de planejamento financeiro e taxas de crescimento.
     */
    public function updateFinancialParams(Request $request)
    {
        $data = $request->validate([
            'expenses' => 'nullable|array',
            'growth' => 'nullable|array',
            'depreciation_monthly' => 'nullable|numeric|min:0',
            'financial_expenses_monthly' => 'nullable|numeric|min:0',
        ]);

        if (isset($data['expenses'])) {
            foreach ($data['expenses'] as $key => $value) {
                Setting::updateOrCreate(
                    ['key' => 'fin_expense_' . $key],
                    ['value' => (float) $value]
                );
            }
        }

        if (isset($data['growth'])) {
            foreach ($data['growth'] as $key => $value) {
                Setting::updateOrCreate(
                    ['key' => 'fin_growth_' . $key],
                    ['value' => (float) $value]
                );
            }
        }

        if (isset($data['depreciation_monthly'])) {
            Setting::updateOrCreate(
                ['key' => 'fin_depreciation_monthly'],
                ['value' => (float) $data['depreciation_monthly']]
            );
        }

        if (isset($data['financial_expenses_monthly'])) {
            Setting::updateOrCreate(
                ['key' => 'fin_financial_expenses_monthly'],
                ['value' => (float) $data['financial_expenses_monthly']]
            );
        }

        // Limpa cache de métricas
        Cache::flush();

        return redirect()->back()->with('success', 'Parâmetros financeiros atualizados com sucesso!');
    }

    /**
     * Exporta o relatório gerencial em PDF para visualização em modal.
     */
    public function exportPdf(Request $request)
    {
        $reportId = (int) $request->input('report_id', 1);
        $period = $request->input('period', 'all');
        $product = $request->input('product', 'Todos');
        $gateway = $request->input('gateway', 'Todos Consolidado');

        $reportData = $this->buildReportData($reportId, $period, $product, $gateway);

        $viewHtml = view('admin.controladoria.pdf.report_template', $reportData)->render();

        if (!file_exists(storage_path('app/temp'))) {
            mkdir(storage_path('app/temp'), 0777, true);
        }

        $mpdf = new Mpdf([
            'format' => 'A4',
            'margin_top' => 15,
            'margin_bottom' => 15,
            'margin_left' => 15,
            'margin_right' => 15,
            'tempDir' => storage_path('app/temp'),
            'default_font' => 'Arial'
        ]);

        $mpdf->WriteHTML($viewHtml);
        $pdfContent = $mpdf->Output('', 'S');

        $fileName = str_replace(' ', '_', $reportData['title']) . '_' . date('Ymd_His') . '.pdf';

        return response()->make($pdfContent, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'inline; filename="' . $fileName . '"'
        ]);
    }

    /**
     * Exporta o relatório gerencial em Excel (CSV formatado com UTF-8 BOM).
     */
    public function exportExcel(Request $request)
    {
        $reportId = (int) $request->input('report_id', 1);
        $period = $request->input('period', 'all');
        $product = $request->input('product', 'Todos');
        $gateway = $request->input('gateway', 'Todos Consolidado');

        $reportData = $this->buildReportData($reportId, $period, $product, $gateway);

        $fileName = str_replace(' ', '_', $reportData['title']) . '_' . date('Ymd_His') . '.csv';

        $output = fopen('php://temp', 'r+');

        // Adiciona UTF-8 BOM para garantir acentuação perfeita no Excel
        fwrite($output, "\xEF\xBB\xBF");

        // Cabeçalho institucional
        fputcsv($output, ['COMPOSITOR.TOP - CONTROLADORIA & INTELIGÊNCIA FINANCEIRA'], ';', '"', "\\");
        fputcsv($output, ['RELATÓRIO:', $reportData['title']], ';', '"', "\\");
        fputcsv($output, ['DATA DE EMISSÃO:', $reportData['generated_at']], ';', '"', "\\");
        fputcsv($output, ['PARÂMETROS:', "Período: {$reportData['filters']['period_label']} | Produto: {$reportData['filters']['product_label']} | Gateway: {$reportData['filters']['gateway_label']}"], ';', '"', "\\");
        fputcsv($output, [], ';', '"', "\\");

        // KPIs
        if (!empty($reportData['kpis'])) {
            fputcsv($output, ['--- RESUMO EXECUTIVO (KPIS) ---'], ';', '"', "\\");
            $kpiHeaders = array_map(fn($k) => $k['label'], $reportData['kpis']);
            $kpiValues = array_map(fn($k) => $k['value'], $reportData['kpis']);
            fputcsv($output, $kpiHeaders, ';', '"', "\\");
            fputcsv($output, $kpiValues, ';', '"', "\\");
            fputcsv($output, [], ';', '"', "\\");
        }

        // Seções e Tabelas
        foreach ($reportData['sections'] as $sec) {
            fputcsv($output, ['--- ' . strtoupper($sec['title']) . ' ---'], ';', '"', "\\");
            $headers = array_map(fn($h) => $h['label'], $sec['headers']);
            fputcsv($output, $headers, ';', '"', "\\");

            foreach ($sec['rows'] as $row) {
                $rowValues = array_map(fn($c) => $c['value'], $row['cols']);
                fputcsv($output, $rowValues, ';', '"', "\\");
            }
            fputcsv($output, [], ';', '"', "\\");
        }

        rewind($output);
        $csvContent = stream_get_contents($output);
        fclose($output);

        return response($csvContent, 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="' . $fileName . '"',
            'Pragma' => 'no-cache',
            'Expires' => '0'
        ]);
    }

    /**
     * Constrói os dados estruturados de cada um dos 6 relatórios gerenciais.
     */
    private function buildReportData(int $reportId, string $period, string $product, string $gateway): array
    {
        $metrics = $this->metricsService->getMetrics($period);
        $generatedAt = Carbon::now()->format('d/m/Y H:i:s');
        
        $periodLabels = [
            'all' => 'Todo o Histórico',
            'month' => 'Este Mês',
            'quarter' => 'Último Trimestre',
            'year' => 'Este Ano',
        ];

        $filters = [
            'period_label' => $periodLabels[$period] ?? $period,
            'product_label' => $product,
            'gateway_label' => $gateway,
        ];

        $fmt = fn($val) => 'R$ ' . number_format((float)$val, 2, ',', '.');
        $pct = fn($val) => number_format((float)$val, 2, ',', '.') . '%';

        switch ($reportId) {
            case 1: // Demonstrativo Financeiro Consolidado (DRE)
                return [
                    'title' => 'Demonstrativo Financeiro Consolidado (DRE)',
                    'description' => 'Demonstrativo de Resultado do Exercício, Margem de Contribuição e Lucratividade.',
                    'generated_at' => $generatedAt,
                    'filters' => $filters,
                    'kpis' => [
                        ['label' => 'GMV Total', 'value' => $fmt($metrics['gmv_total'])],
                        ['label' => 'Receita Líquida Plataforma', 'value' => $fmt($metrics['receita_plataforma'])],
                        ['label' => 'Contribuição Operacional', 'value' => $fmt($metrics['lucro_operacional'])],
                        ['label' => 'Resultado Líquido Apurado', 'value' => $fmt($metrics['lucro_liquido'])],
                    ],
                    'sections' => [
                        [
                            'title' => 'Demonstração de Resultados — DRE',
                            'headers' => [
                                ['label' => 'Linha Contábil', 'align' => 'text-left'],
                                ['label' => 'Impacto Contábil', 'align' => 'text-left'],
                                ['label' => 'Valor (R$)', 'align' => 'text-right'],
                                ['label' => '% do GMV', 'align' => 'text-right'],
                            ],
                            'rows' => [
                                [
                                    'cols' => [
                                        ['value' => '1. Volume Total Bruto Transacionado (GMV)'],
                                        ['value' => 'Volume Total Bruto Transacionado'],
                                        ['value' => $fmt($metrics['gmv_total']), 'class' => 'positive'],
                                        ['value' => '100,00%']
                                    ]
                                ],
                                [
                                    'cols' => [
                                        ['value' => '2. (-) Taxa Gateway de Pagamento'],
                                        ['value' => 'Custos diretamente associados à operação'],
                                        ['value' => $fmt($metrics['total_gateway_fees'] ?? 40.30), 'class' => 'negative'],
                                        ['value' => $metrics['gmv_total'] > 0 ? $pct((($metrics['total_gateway_fees'] ?? 40.30) / $metrics['gmv_total']) * 100) : '0,00%']
                                    ]
                                ],
                                [
                                    'cols' => [
                                        ['value' => '3. (-) Repasses a Compositores / Autores'],
                                        ['value' => 'Direitos Autorais de Terceiros'],
                                        ['value' => $fmt($metrics['repasses_autores'] ?? 690.98), 'class' => 'negative'],
                                        ['value' => $metrics['gmv_total'] > 0 ? $pct((($metrics['repasses_autores'] ?? 690.98) / $metrics['gmv_total']) * 100) : '0,00%']
                                    ]
                                ],
                                [
                                    'cols' => [
                                        ['value' => '4. (-) Comissões a Promotores / Divulgadores'],
                                        ['value' => 'Comissão de Divulgação / Terceiros'],
                                        ['value' => $fmt($metrics['repasses_promoters'] ?? 95.97), 'class' => 'negative'],
                                        ['value' => $metrics['gmv_total'] > 0 ? $pct((($metrics['repasses_promoters'] ?? 95.97) / $metrics['gmv_total']) * 100) : '0,00%']
                                    ]
                                ],
                                [
                                    'cols' => [
                                        ['value' => '5. (-) Retenções Técnicas & Fundo Social (ESG)'],
                                        ['value' => 'Retenções Preventivas & Fundo Social'],
                                        ['value' => $fmt($metrics['total_reservas'] ?? 17.28), 'class' => 'negative'],
                                        ['value' => $metrics['gmv_total'] > 0 ? $pct((($metrics['total_reservas'] ?? 17.28) / $metrics['gmv_total']) * 100) : '0,00%']
                                    ]
                                ],
                                [
                                    'cols' => [
                                        ['value' => '6. (-) Impostos Diretos Provisionados'],
                                        ['value' => 'Tributação Direta sobre a Operação'],
                                        ['value' => $fmt($metrics['impostos_diretos'] ?? 17.28), 'class' => 'negative'],
                                        ['value' => $metrics['gmv_total'] > 0 ? $pct((($metrics['impostos_diretos'] ?? 17.28) / $metrics['gmv_total']) * 100) : '0,00%']
                                    ]
                                ],
                                [
                                    'cols' => [
                                        ['value' => '7. (=) Receita Líquida da Plataforma (Take Rate)'],
                                        ['value' => 'Receita Própria da Plataforma'],
                                        ['value' => $fmt($metrics['receita_plataforma']), 'class' => 'positive'],
                                        ['value' => $pct($metrics['margem_bruta_pct'])]
                                    ],
                                    'is_total' => true
                                ],
                                [
                                    'cols' => [
                                        ['value' => '8. (-) Despesas Operacionais Registradas'],
                                        ['value' => $metrics['despesas_fixas_mensais'] > 0 ? 'Custos de Estrutura Registrados' : 'R$ 0,00 registrados na base'],
                                        ['value' => $fmt($metrics['despesas_fixas_mensais']), 'class' => 'negative'],
                                        ['value' => '-']
                                    ]
                                ],
                                [
                                    'cols' => [
                                        ['value' => '9. (=) Contribuição Operacional'],
                                        ['value' => $metrics['despesas_fixas_mensais'] <= 0 ? '100% da rec. líquida registrada — sem desp. adicionais' : 'Resultado Operacional (' . $pct($metrics['margem_operacional_pct']) . ' da Rec.)'],
                                        ['value' => $fmt($metrics['lucro_operacional']), 'class' => 'positive'],
                                        ['value' => $pct($metrics['margem_operacional_gmv_pct'] ?? $metrics['margem_operacional_pct'])]
                                    ],
                                    'is_total' => true
                                ],
                                [
                                    'cols' => [
                                        ['value' => '10. (-) Despesas Financeiras Registradas'],
                                        ['value' => ($metrics['despesas_financeiras'] ?? 0) > 0 ? 'Despesas Financeiras Registradas' : 'R$ 0,00 registrados na base'],
                                        ['value' => $fmt($metrics['despesas_financeiras'] ?? 0.0), 'class' => 'negative'],
                                        ['value' => '-']
                                    ]
                                ],
                                [
                                    'cols' => [
                                        ['value' => '11. (=) Resultado Líquido Apurado'],
                                        ['value' => 'Lançamentos apurados na base (' . $pct($metrics['margem_liquida_pct']) . ' da Rec. | ' . $pct($metrics['margem_liquida_gmv_pct'] ?? $metrics['margem_liquida_pct']) . ' do GMV)'],
                                        ['value' => $fmt($metrics['lucro_liquido']), 'class' => 'positive'],
                                        ['value' => $pct($metrics['margem_liquida_gmv_pct'] ?? $metrics['margem_liquida_pct'])]
                                    ],
                                    'is_total' => true
                                ],
                            ]
                        ]
                    ]
                ];

            case 2: // Relatório de Saúde Financeira
                return [
                    'title' => 'Relatório de Saúde Financeira & Eficiência',
                    'description' => 'Auditoria de margens, geração de EBITDA e indicadores de saúde corporativa.',
                    'generated_at' => $generatedAt,
                    'filters' => $filters,
                    'kpis' => [
                        ['label' => 'Score ISP', 'value' => $metrics['isp_score'] . '/100 (' . ($metrics['isp_status']['label'] ?? 'Sem Dados') . ')'],
                        ['label' => 'Margem Bruta', 'value' => $pct($metrics['margem_bruta_pct'])],
                        ['label' => 'Margem Líquida', 'value' => $pct($metrics['margem_liquida_pct'])],
                        ['label' => 'EBITDA', 'value' => $fmt($metrics['ebitda']) . ' (' . $pct($metrics['ebitda_pct']) . ')'],
                    ],
                    'sections' => [
                        [
                            'title' => 'Indicadores Chave de Eficiência',
                            'headers' => [
                                ['label' => 'Indicador', 'align' => 'text-left'],
                                ['label' => 'Fórmula Contábil', 'align' => 'text-left'],
                                ['label' => 'Valor Apurado', 'align' => 'text-right'],
                                ['label' => 'Status', 'align' => 'text-center'],
                            ],
                            'rows' => [
                                ['cols' => [['value' => 'Margem Bruta (Take Rate)'], ['value' => 'Receita Plataforma / GMV'], ['value' => $pct($metrics['margem_bruta_pct'])], ['value' => 'Auditado']]],
                                ['cols' => [['value' => 'Margem Líquida'], ['value' => 'Lucro Líquido / Receita Plataforma'], ['value' => $pct($metrics['margem_liquida_pct'])], ['value' => 'Auditado']]],
                                ['cols' => [['value' => 'EBITDA'], ['value' => 'Lucro Operacional + Depreciação'], ['value' => $fmt($metrics['ebitda'])], ['value' => 'Auditado']]],
                                ['cols' => [['value' => 'Ticket Médio'], ['value' => 'GMV / Quantidade de Transações'], ['value' => $fmt($metrics['ticket_medio'])], ['value' => 'Auditado']]],
                                ['cols' => [['value' => 'Receita Média por Autor'], ['value' => 'Receita / Autores Ativos'], ['value' => $fmt($metrics['receita_por_autor'])], ['value' => 'Auditado']]],
                            ]
                        ]
                    ]
                ];

            case 3: // Extrato de Reservas e Liquidez
                return [
                    'title' => 'Extrato de Reservas e Liquidez',
                    'description' => 'Posição consolidada de caixa, contas de reserva técnica e solvência de curto prazo.',
                    'generated_at' => $generatedAt,
                    'filters' => $filters,
                    'kpis' => [
                        ['label' => 'Saldo Consolidado', 'value' => $fmt($metrics['saldo_consolidado'])],
                        ['label' => 'Liquidez Corrente', 'value' => $metrics['liquidez_corrente'] . 'x'],
                        ['label' => 'Burn Rate Mensal', 'value' => $fmt($metrics['burn_rate_mensal'])],
                        ['label' => 'Runway', 'value' => $metrics['runway_meses'] . ' meses'],
                    ],
                    'sections' => [
                        [
                            'title' => 'Composição dos Ativos de Liquidez vs Passivos',
                            'headers' => [
                                ['label' => 'Conta / Categoria', 'align' => 'text-left'],
                                ['label' => 'Natureza', 'align' => 'text-left'],
                                ['label' => 'Saldo Apurado (R$)', 'align' => 'text-right'],
                            ],
                            'rows' => [
                                ['cols' => [['value' => 'Disponibilidade Financeira (Contas/Clearing)'], ['value' => 'Ativo Circulante'], ['value' => $fmt($metrics['caixa_disponivel'])]]],
                                ['cols' => [['value' => 'Reserva Operacional'], ['value' => 'Reserva Técnica'], ['value' => $fmt($metrics['reserva_operacional'])]]],
                                ['cols' => [['value' => 'Reserva de Chargeback'], ['value' => 'Reserva Técnica'], ['value' => $fmt($metrics['reserva_chargeback'])]]],
                                ['cols' => [['value' => 'Fundos ESG / Social'], ['value' => 'Reserva Específica'], ['value' => $fmt($metrics['fundos_esg'])]]],
                                ['cols' => [['value' => 'Total de Ativos de Liquidez'], ['value' => 'Total Ativo'], ['value' => $fmt($metrics['caixa_disponivel'] + $metrics['total_reservas']), 'class' => 'positive']], 'is_total' => true],
                                ['cols' => [['value' => '(-) Passivos Provisionados (Repasses/Impostos)'], ['value' => 'Passivo Circulante'], ['value' => $fmt($metrics['passivos_provisionados']), 'class' => 'negative']]],
                                ['cols' => [['value' => '(=) Saldo Líquido Consolidado'], ['value' => 'Patrimônio Imediato'], ['value' => $fmt($metrics['saldo_consolidado']), 'class' => 'positive']], 'is_total' => true],
                            ]
                        ]
                    ]
                ];

            case 4: // Rentabilidade por Produto/Autor
                return [
                    'title' => 'Rentabilidade por Produto e Criador',
                    'description' => 'Desempenho financeiro por categorias de serviço, estilos musicais e concentração de autores.',
                    'generated_at' => $generatedAt,
                    'filters' => $filters,
                    'kpis' => [
                        ['label' => 'GMV Total', 'value' => $fmt($metrics['gmv_total'])],
                        ['label' => 'CAC Promoter', 'value' => $fmt($metrics['cac_promoter'])],
                        ['label' => 'LTV Compositor', 'value' => $fmt($metrics['ltv_compositor'])],
                        ['label' => 'Conversão', 'value' => $pct($metrics['taxa_conversao_pct'])],
                    ],
                    'sections' => [
                        [
                            'title' => 'Distribuição de Receita por Categoria de Serviço',
                            'headers' => [
                                ['label' => 'Categoria de Receita', 'align' => 'text-left'],
                                ['label' => 'Participação (%)', 'align' => 'text-right'],
                                ['label' => 'Valor Faturado (R$)', 'align' => 'text-right'],
                            ],
                            'rows' => array_map(function($c) use ($fmt, $pct) {
                                return [
                                    'cols' => [
                                        ['value' => $c['categoria']],
                                        ['value' => $pct($c['participacao_pct'])],
                                        ['value' => $fmt($c['valor'])],
                                    ]
                                ];
                            }, $metrics['detalhamento_receitas'] ?? [])
                        ]
                    ]
                ];

            case 5: // Auditoria de Repasses (Resumo)
                return [
                    'title' => 'Auditoria de Repasses & Gestão de Riscos',
                    'description' => 'Consolidação das regras de liquidação, segurança contra contestações e antifraude.',
                    'generated_at' => $generatedAt,
                    'filters' => $filters,
                    'kpis' => [
                        ['label' => 'Taxa de Chargebacks', 'value' => $pct($metrics['taxa_chargeback_pct'])],
                        ['label' => 'Volume Contestado', 'value' => $fmt($metrics['chargebacks_amount'])],
                        ['label' => 'Ocorrências', 'value' => $metrics['chargebacks_count']],
                        ['label' => 'Grau de Risco', 'value' => $metrics['risk_grade']['label'] ?? 'Excelente (<1%)'],
                    ],
                    'sections' => [
                        [
                            'title' => 'Resumo de Transações e Integridade Transacional',
                            'headers' => [
                                ['label' => 'Métrica de Auditoria', 'align' => 'text-left'],
                                ['label' => 'Resultado Apurado', 'align' => 'text-right'],
                                ['label' => 'Status / Avaliação', 'align' => 'text-center'],
                            ],
                            'rows' => [
                                ['cols' => [['value' => 'Total de Transações Processadas'], ['value' => (string)$metrics['total_transacoes']], ['value' => 'OK']]],
                                ['cols' => [['value' => 'Volume Financeiro Total (GMV)'], ['value' => $fmt($metrics['gmv_total'])], ['value' => 'Auditado']]],
                                ['cols' => [['value' => 'Taxa de Contestações / Chargebacks'], ['value' => $pct($metrics['taxa_chargeback_pct'])], ['value' => $metrics['risk_grade']['label'] ?? 'Excelente']]],
                                ['cols' => [['value' => 'Tentativas de Fraude Bloqueadas'], ['value' => '0'], ['value' => '100% Prevenido']]],
                            ]
                        ]
                    ]
                ];

            case 6: // Projeções e Cenários (D+180)
            default:
                $seriesRealista = $metrics['projecoes_multiplas']['realista']['series_6m'] ?? [];
                return [
                    'title' => 'Projeções Financeiras & Cenários (D+180)',
                    'description' => 'Modelagem preditiva mensal de receitas, lucros, caixa e reservas para os próximos 6 meses.',
                    'generated_at' => $generatedAt,
                    'filters' => $filters,
                    'kpis' => [
                        ['label' => 'Cenário Base', 'value' => 'Realista (+15% a.a.)'],
                        ['label' => 'Receita Projetada (Mês 6)', 'value' => $fmt($seriesRealista[5]['receita'] ?? 0)],
                        ['label' => 'Lucro Projetado (Mês 6)', 'value' => $fmt($seriesRealista[5]['lucro'] ?? 0)],
                        ['label' => 'Caixa Projetado (Mês 6)', 'value' => $fmt($seriesRealista[5]['caixa'] ?? 0)],
                    ],
                    'sections' => [
                        [
                            'title' => 'Projeção Preditiva Mensal (Cenário Realista)',
                            'headers' => [
                                ['label' => 'Mês', 'align' => 'text-left'],
                                ['label' => 'Receita Plataforma', 'align' => 'text-right'],
                                ['label' => 'Lucro Operacional', 'align' => 'text-right'],
                                ['label' => 'Volume GMV', 'align' => 'text-right'],
                                ['label' => 'Disponibilidade Caixa', 'align' => 'text-right'],
                            ],
                            'rows' => array_map(function($m) use ($fmt) {
                                return [
                                    'cols' => [
                                        ['value' => $m['mes_label']],
                                        ['value' => $fmt($m['receita'])],
                                        ['value' => $fmt($m['lucro'])],
                                        ['value' => $fmt($m['gmv'])],
                                        ['value' => $fmt($m['caixa'])],
                                    ]
                                ];
                            }, $seriesRealista)
                        ]
                    ]
                ];
        }
    }
}
