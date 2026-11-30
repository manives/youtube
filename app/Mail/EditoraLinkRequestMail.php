<?php

namespace App\Mail;

use App\Models\Publisher;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class EditoraLinkRequestMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly User $composer,
        public readonly User $editora,
        public readonly Publisher $publisher,
        public readonly string $linkType,
        public readonly float $sharePercentage,
        public readonly array $trackTitles = []
    ) {}

    public function envelope(): Envelope
    {
        $editoraName = $this->editora->nome_fantasia ?: ($this->editora->razao_social ?: ($this->editora->nome_artistico ?: $this->editora->name));

        if ($this->linkType === 'full_catalog') {
            $subject = "🏢 Solicitação de Vínculo de Catálogo: {$editoraName} - compositor.top";
        } elseif ($this->linkType === 'tracks' && !empty($this->trackTitles)) {
            $subject = "🎵 Solicitação de Vínculo de Obra(s): {$editoraName} - compositor.top";
        } else {
            $subject = "🤝 Solicitação de Vínculo de Editora: {$editoraName} - compositor.top";
        }

        return new Envelope(subject: $subject);
    }

    public function content(): Content
    {
        $editoraName = $this->editora->nome_fantasia ?: ($this->editora->razao_social ?: ($this->editora->nome_artistico ?: $this->editora->name));
        $composerName = $this->composer->nome_artistico ?: $this->composer->name;
        $shareFmt = number_format($this->sharePercentage, 2, ',', '.');
        $composerShare = max(0, 100 - $this->sharePercentage);
        $composerShareFmt = number_format($composerShare, 2, ',', '.');

        if ($this->linkType === 'full_catalog') {
            $headerTitle = "Solicitação de Vínculo de Catálogo";
            $headerSubtitle = "Uma editora musical solicitou autorização para representar seu catálogo";
            $scopeLabel = "Todo o seu Catálogo Musical";
            $introMessage = "A editora <strong style='color: #0f172a;'>{$editoraName}</strong> solicitou permissão formal para se vincular a <strong>TODO o seu catálogo musical</strong> com participação de <strong>{$shareFmt}%</strong> nos valores auferidos em licenciamentos.";
        } elseif ($this->linkType === 'tracks' && !empty($this->trackTitles)) {
            $tracksCount = count($this->trackTitles);
            $headerTitle = "Solicitação de Vínculo de Obra(s)";
            $headerSubtitle = "Uma editora musical solicitou autorização para representar {$tracksCount} obra(s)";
            $scopeLabel = "Obra(s) específica(s) ({$tracksCount} selecionada(s))";
            $introMessage = "A editora <strong style='color: #0f172a;'>{$editoraName}</strong> solicitou permissão formal para se vincular a <strong>{$tracksCount} obra(s) do seu catálogo</strong> com participação de <strong>{$shareFmt}%</strong> nos valores auferidos em licenciamentos.";
        } else {
            $headerTitle = "Solicitação de Vínculo de Editora";
            $headerSubtitle = "Uma editora musical solicitou representação para suas composições";
            $scopeLabel = "Vínculo de Compositor / Editoração";
            $introMessage = "A editora <strong style='color: #0f172a;'>{$editoraName}</strong> solicitou permissão formal para se vincular ao seu perfil de compositor com participação de <strong>{$shareFmt}%</strong> nos valores auferidos em licenciamentos.";
        }

        return new Content(
            view: 'emails.editora_link_request',
            with: [
                'composer' => $this->composer,
                'composerName' => $composerName,
                'editora' => $this->editora,
                'editoraName' => $editoraName,
                'publisher' => $this->publisher,
                'linkType' => $this->linkType,
                'shareFmt' => $shareFmt,
                'composerShareFmt' => $composerShareFmt,
                'scopeLabel' => $scopeLabel,
                'trackTitles' => $this->trackTitles,
                'headerTitle' => $headerTitle,
                'headerSubtitle' => $headerSubtitle,
                'introMessage' => $introMessage,
                'actionUrl' => config('app.url', 'https://compositor.top') . '/escritorio-virtual/editoras',
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
