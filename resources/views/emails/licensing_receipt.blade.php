@extends('emails.layouts.master')

@section('title', 'Recibo de Licenciamento - compositor.top')
@section('header_bg', '#4f46e5')
@section('header_title', 'Licenciamento Concluído!')

@section('content')
<h2 style="font-size: 18px; font-weight: 600; color: #1e293b; margin: 0 0 20px 0; font-family: Arial, sans-serif;">
    Olá, {{ $payment->user->display_name ?? 'Usuário' }}! <span style="font-size: 20px;">👋</span>
</h2>

<p style="font-size: 16px; line-height: 1.6; color: #475569; margin-bottom: 20px; font-family: Arial, sans-serif;">
    O seu licenciamento foi concluído com sucesso! Abaixo estão os detalhes do seu pacote e em anexo você encontra o seu recibo em PDF validado.
</p>

<div style="background-color: #eef2ff; border: 1px solid #e0e7ff; border-radius: 12px; padding: 20px; margin: 24px 0;">
    <p style="margin: 0 0 10px 0; font-size: 15px; font-weight: 700; color: #3730a3; font-family: Arial, sans-serif;">
        Resumo do Licenciamento
    </p>
    <ul style="margin: 0; padding-left: 20px; font-size: 14px; color: #3730a3; font-family: Arial, sans-serif; line-height: 1.5;">
        <li><strong>ID do Documento:</strong> {{ $payment->document_id }}</li>
        <li><strong>Data:</strong> {{ $payment->paid_at ? $payment->paid_at->format('d/m/Y H:i') : $payment->created_at->format('d/m/Y H:i') }}</li>
        
        @if(!empty($licensedMusicTitles))
            <li>
                <strong>Obras Licenciadas:</strong>
                <ul style="margin: 5px 0 0 0; padding-left: 20px;">
                    @foreach($licensedMusicTitles as $title)
                        <li>{{ $title }}</li>
                    @endforeach
                </ul>
            </li>
        @endif
    </ul>
</div>

<div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin: 24px 0;">
    <p style="margin: 0 0 10px 0; font-size: 15px; font-weight: 700; color: #334155; font-family: Arial, sans-serif;">
        Validação e Autenticidade
    </p>
    <p style="font-size: 14px; color: #475569; margin-bottom: 10px; font-family: Arial, sans-serif; line-height: 1.5;">
        Este documento possui validade legal e pode ser verificado através do hash de autenticidade (SHA-256) abaixo:
    </p>
    <div style="background-color: #e2e8f0; padding: 10px; font-family: monospace; word-break: break-all; border-radius: 6px; font-size: 13px; color: #334155;">
        {{ $payment->verification_hash ?? 'Hash não disponível (Verifique o anexo)' }}
    </div>
</div>

<!-- Botão de Ação -->
<div style="text-align: center; margin: 30px 0;">
    <a href="{{ url('/escritorio-virtual/licenciamentos/extrato') }}" 
       style="background-color: #4f46e5; color: #ffffff; padding: 16px 32px; text-decoration: none; border-radius: 12px; font-weight: 700; font-size: 16px; display: inline-block; box-shadow: 0 4px 10px rgba(79, 70, 229, 0.3);">
        Acessar Minhas Licenças
    </a>
</div>
@endsection
