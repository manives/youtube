@component('mail::message')
# Olá, {{ $user->display_name }}!

Notamos que você gerou um novo vídeo (**{{ $videoName }}**), mas seu saldo de créditos está zerado.

Para garantir que o sistema continue rápido para todos os compositores, arquivos temporários de vídeos criados por usuários sem saldo são removidos automaticamente após **12 horas**.

@component('mail::button', ['url' => config('app.url')])
Comprar Créditos Agora
@endcomponent

Ao adquirir créditos, seu vídeo será processado prioritariamente e ficará disponível para download sem risco de remoção imediata.

Se você já realizou o pagamento, desconsidere este aviso. Seus créditos serão adicionados assim que o pagamento for confirmado.

Obrigado por usar a **{{ config('app.name') }}**!

Atenciosamente,<br>
Equipe {{ config('app.name') }}
@endcomponent
