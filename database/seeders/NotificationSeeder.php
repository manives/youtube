<?php
 
 namespace Database\Seeders;
 
 use Illuminate\Database\Seeder;
 use App\Models\PlatformNotification;
 use App\Models\User;
 
 class NotificationSeeder extends Seeder
 {
     public function run(): void
     {
         $user = User::first();
         if (!$user) return;
 
         $notifications = [
             [
                 'type' => 'contract.signed',
                 'category' => 'Contratos',
                 'priority' => 'high',
                 'title' => 'Contrato Assinado!',
                 'message' => 'O compositor João Silva acaba de assinar a liberação da obra "Coração de Ouro".',
                 'action_data' => [
                     'buttons' => [
                         ['label' => 'Ver Contrato', 'url' => '/escritorio-virtual?v=contratos', 'primary' => true],
                         ['label' => 'Baixar', 'url' => '#', 'primary' => false],
                     ]
                 ]
             ],
             [
                 'type' => 'payment.received',
                 'category' => 'Financeiro',
                 'priority' => 'medium',
                 'title' => 'Pagamento Confirmado',
                 'message' => 'Recebemos o pagamento de R$ 250,00 referente aos royalties do mês de Abril.',
                 'action_data' => [
                     'buttons' => [
                         ['label' => 'Ver Extrato', 'url' => '/minha-conta/extrato', 'primary' => true],
                     ]
                 ]
             ],
             [
                 'type' => 'system.update',
                 'category' => 'Sistema',
                 'priority' => 'low',
                 'title' => 'Nova Atualização',
                 'message' => 'Lançamos novas funcionalidades de IA para o seu Escritório Virtual. Confira as novidades!',
             ],
             [
                 'type' => 'security.login',
                 'category' => 'Segurança',
                 'priority' => 'critical',
                 'title' => 'Tentativa Suspeita de Login',
                 'message' => 'Detectamos um login vindo de um dispositivo desconhecido em São Paulo, SP.',
                 'action_data' => [
                     'buttons' => [
                         ['label' => 'Foi eu', 'url' => '#', 'primary' => false],
                         ['label' => 'Bloquear Acesso', 'url' => '#', 'primary' => true],
                     ]
                 ]
             ],
             [
                 'type' => 'ai.complete',
                 'category' => 'IA',
                 'priority' => 'medium',
                 'title' => 'Análise de Obra Concluída',
                 'message' => 'Nossa IA finalizou a análise da música "Vibe Surreal". Os indicadores de sucesso já estão disponíveis.',
                 'action_data' => [
                     'buttons' => [
                         ['label' => 'Ver Resultados', 'url' => '/escritorio-virtual?v=musicas', 'primary' => true],
                     ]
                 ]
             ]
         ];
 
         foreach ($notifications as $n) {
             PlatformNotification::firstOrCreate(
                 [
                     'receiver_id' => $user->id,
                     'type' => $n['type'],
                     'title' => $n['title'],
                 ],
                 array_merge($n, [
                     'receiver_id' => $user->id,
                     'status' => 'unread',
                     'is_read' => false,
                 ])
             );
         }
     }
 }
