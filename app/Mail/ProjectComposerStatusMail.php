<?php

namespace App\Mail;

use App\Models\Project;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ProjectComposerStatusMail extends Mailable
{
    use Queueable, SerializesModels;

    public User $composer;
    public Project $project;
    public string $action; // 'attached' ou 'detached'

    /**
     * Create a new message instance.
     */
    public function __construct(User $composer, Project $project, string $action = 'attached')
    {
        $this->composer = $composer;
        $this->project = $project;
        $this->action = $action;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        $subject = $this->action === 'attached'
            ? "🎉 Parabéns! Você foi vinculado ao projeto oficial '{$this->project->name}' - compositor.top"
            : "ℹ️ Notificação: Atualização de vínculo no projeto '{$this->project->name}' - compositor.top";

        return new Envelope(
            subject: $subject,
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.project_composer_status',
            with: [
                'composerName' => $this->composer->nome_artistico ?: $this->composer->name,
                'projectName'  => $this->project->name,
                'projectSlug'  => $this->project->slug,
                'projectUrl'   => config('app.url', 'https://compositor.top') . '/' . $this->project->slug,
                'action'       => $this->action,
            ]
        );
    }

    /**
     * Get the attachments for the message.
     */
    public function attachments(): array
    {
        return [];
    }
}
