<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserAccessLog extends Model
{
    use HasFactory;

    public $timestamps = false;

    protected $table = 'user_access_logs';

    protected $fillable = [
        'user_id',
        'session_id',
        'method',
        'path',
        'url',
        'route_name',
        'page_title',
        'ip_address',
        'user_agent',
        'device_type',
        'browser',
        'platform',
        'referer',
        'response_status',
        'duration_ms',
        'created_at',
    ];

    protected $casts = [
        'created_at' => 'datetime',
        'response_status' => 'integer',
        'duration_ms' => 'integer',
    ];

    /**
     * Usuário que realizou o acesso
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Mapeamento de rotas e caminhos comuns para títulos amigáveis
     */
    public static function resolveFriendlyTitle(string $path, ?string $routeName = null): string
    {
        $normalized = trim($path, '/');

        // Mapeamentos diretos por rota ou caminho
        $map = [
            ''                                          => 'Página Inicial / Vitrine',
            'escritorio-virtual'                        => 'Painel Principal (Escritório Virtual)',
            'escritorio-virtual/notificacoes'           => 'Notificações',
            'escritorio-virtual/carteira'               => 'Carteira Virtual',
            'escritorio-virtual/licenciamentos'         => 'Minhas Licenças',
            'escritorio-virtual/videos'                 => 'Vídeos Hitmaker',
            'escritorio-virtual/campanhas'              => 'Minhas Divulgações',
            'escritorio-virtual/aparencia'              => 'Aparência da Vitrine',
            'escritorio-virtual/saques'                 => 'Solicitação de Saques',
            'escritorio-virtual/kyc'                    => 'Verificação de Identidade (KYC)',
            'escritorio-virtual/aptidao-operacional'    => 'Aptidão Operacional (APO)',
            'escritorio-virtual/editoras'               => 'Minhas Editoras',
            'escritorio-virtual/suporte'                => 'Suporte ao Usuário',
            'escritorio-virtual/sacadeiro'              => 'Ferramenta: O Sacadeiro',
            'escritorio-virtual/figuras-de-linguagem'   => 'Ferramenta: Aprimorar Figuras',
            'escritorio-virtual/notas'                  => 'Ferramenta: LabHits (Anotações)',
            'escritorio-virtual/topmidia'               => 'Ferramenta: TopMídia (Vídeos)',
            'escritorio-virtual/extrato-financeiro'     => 'Extrato Financeiro',
            'escritorio-virtual/extrato-creditos'       => 'Extrato de Créditos',
            'escritorio-virtual/analise-pesquisas'      => 'Análise de Pesquisas',
            'ferramentas/gerador-cifra'                 => 'Ferramenta: Gerador de Cifras',
            'ferramentas/separador-stems'               => 'Ferramenta: Separador de Stems',
            'ferramentas/criador-melodias'              => 'Ferramenta: Criador de Melodias',
            'ferramentas/detector-clipping'             => 'Ferramenta: Detector de Clipping',
            'ferramentas/gravador-audio'                => 'Ferramenta: Gravador de Áudio',
            'ferramentas/analisador-musical'            => 'Ferramenta: Analisador Musical IA',
            'ferramentas/afinador'                      => 'Ferramenta: Afinador Realista',
            'ferramentas/metronomo'                     => 'Ferramenta: Top Metrônomo',
            'ferramentas/top-rimas'                     => 'Ferramenta: Top Rimas',
            'editora/contratos'                         => 'Editora: Gerador de Contratos',
            'editora/obras'                             => 'Editora: Gestão de Obras',
            'editora/compositores'                      => 'Editora: Compositores Vinculados',
            'editora/extratos'                          => 'Editora: Extrato e Faturamento',
            'admin'                                     => 'Painel Administrativo',
            'admin/usuarios'                            => 'Admin: Gestão de Usuários',
            'admin/menus'                               => 'Admin: Gestão de Menus',
            'admin/roles'                               => 'Admin: Papéis e Permissões',
            'admin/platform-features'                   => 'Admin: Funcionalidades',
            'admin/curadoria'                           => 'Admin: Curadoria Musical',
            'admin/kyc'                                 => 'Admin: Validação KYC',
            'admin/legal/dashboard'                     => 'Admin: Termos e Contratos',
            'admin/financeiro/saques'                   => 'Admin: Gerenciador de Saques',
            'admin/financeiro/simulador-auditoria'      => 'Admin: Simulador e Auditoria',
            'admin/controladoria'                       => 'Admin: Controladoria Estratégica',
            'admin/financial/ledger'                    => 'Admin: Extrato da Plataforma (Ledger)',
            'admin/auditoria'                           => 'Admin: Logs do Sistema (Auditoria)',
            'admin/auditoria/forense'                   => 'Admin: Auditoria Forense',
            'admin/settings'                            => 'Admin: Parâmetros Globais',
            'admin/credit-packages'                     => 'Admin: Pacotes de Créditos',
            'admin/ai-analytics'                        => 'Admin: Consumo e Métricas de IA',
            'admin/musicas'                             => 'Admin: Catálogo de Músicas',
            'admin/topmidia/fila'                       => 'Admin: Fila de Vídeos TopMídia',
            'admin/financeiro/faturas'                  => 'Admin: Faturas e Cobranças',
            'admin/acessos'                             => 'Admin: Relatório de Acessos',
            'perfil'                                    => 'Meu Perfil',
            'minha-conta/perfil'                        => 'Meu Perfil & Cadastro',
        ];

        if (isset($map[$normalized])) {
            return $map[$normalized];
        }

        // Casos com parâmetros dinâmicos
        if (preg_match('#^escritorio-virtual/licenciamentos/(\d+)#', $normalized, $matches)) {
            return "Detalhes da Liberação #{$matches[1]}";
        }

        if (preg_match('#^escritorio-virtual/musicas/(\d+)#', $normalized, $matches)) {
            return "Edição de Música #{$matches[1]}";
        }

        if (preg_match('#^admin/usuarios/(\d+)#', $normalized, $matches)) {
            return "Admin: Usuário #{$matches[1]}";
        }

        if (preg_match('#^comprovante-licenciamento/([A-Za-z0-9\-_]+)#', $normalized, $matches)) {
            return "Comprovante de Licenciamento ({$matches[1]})";
        }

        if (preg_match('#^p/([A-Za-z0-9\-_\.]+)/obras/(\d+)#', $normalized, $matches)) {
            return "Vitrine: Obra #{$matches[2]} de @{$matches[1]}";
        }

        if (preg_match('#^p/([A-Za-z0-9\-_\.]+)#', $normalized, $matches)) {
            return "Vitrine Pública de @{$matches[1]}";
        }

        // Fallback: formatação legível a partir do path
        $segments = explode('/', $normalized);
        $clean = array_map(fn($s) => ucfirst(str_replace(['-', '_'], ' ', $s)), $segments);
        return implode(' › ', $clean);
    }
}
