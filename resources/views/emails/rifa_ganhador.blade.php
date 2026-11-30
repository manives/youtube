<x-mail::message>
# 🎉 Parabéns! Você é o Ganhador da Rifa!

Olá {{ $participante->nome }},

## Você Ganhou!

Temos o prazer de informar que **você foi o ganhador(a)** da rifa **{{ $rifa->titulo }}**!

### Detalhes do Sorteio:
- **Número da Sorte:** {{ $rifa->num_ganhador }}
- **Prêmio:** {{ $rifa->premio }}
- **Rifa:** {{ $rifa->titulo }}
- **Número Sorteado pela Loteria Federal:** {{ $rifa->numero_sorteado }}
@if($rifa->link_sorteio)
- **Confira o resultado oficial:** [Ver Sorteio]({{ $rifa->link_sorteio }})
@endif

### Seus Dados de Contato:
- **Nome:** {{ $participante->nome }}
- **Email:** {{ $participante->email }}
- **Telefone:** {{ $participante->telefone }}

@if($endereco)
### Endereço Cadastrado:
{{ $endereco->logradouro }}, {{ $endereco->numero }}
@if($endereco->complemento)
{{ $endereco->complemento }}
@endif
{{ $endereco->bairro }}
{{ $endereco->cidade }} - {{ $endereco->uf }}
CEP: {{ $endereco->cep }}
@endif

---

## Próximos Passos:

Entre em contato conosco o mais rápido possível para receber o seu prêmio!

@if($rifa->email_contato)
**Email de Contato:** {{ $rifa->email_contato }}
@endif

@if($rifa->numero_whatsapp)
**WhatsApp:** {{ $rifa->numero_whatsapp }}
@endif

Parabéns novamente pelo sorteio! 🎊

<x-mail::button :url="route('rifas.show', $rifa->slug)" color="success">
Ver Detalhes da Rifa
</x-mail::button>

---

Obrigado,<br>
**{{ config('app.name') }}**
</x-mail::message>

