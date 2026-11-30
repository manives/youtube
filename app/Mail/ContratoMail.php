<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class ContratoMail extends Mailable
{
    use Queueable, SerializesModels;

    /**
     * O caminho para o arquivo do contrato.
     *
     * @var string
     */
    protected $filePath;

    /**
     * O nome do arquivo do contrato.
     *
     * @var string
     */
    protected $fileName;

    /**
     * O nome do cedente.
     *
     * @var string
     */
    public $cedente;

    /**
     * O título da música.
     *
     * @var string
     */
    public $tituloMusica;

    /**
     * Usar anexo ou não.
     *
     * @var bool
     */
    protected $useAttachment;

    /**
     * Create a new message instance.
     */
    public function __construct(string $cedente, string $tituloMusica, string $filePath, string $fileName, bool $useAttachment = false)
    {
        $this->cedente = $cedente;
        $this->tituloMusica = $tituloMusica;
        $this->filePath = $filePath;
        $this->fileName = $fileName;
        $this->useAttachment = $useAttachment;

        Log::info('Construindo e-mail para envio de contrato', [
            'cedente' => $cedente,
            'titulo_musica' => $tituloMusica,
            'file_path' => $filePath,
            'file_name' => $fileName,
            'file_exists' => file_exists($filePath),
            'use_attachment' => $useAttachment
        ]);
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: '🟢  Seu Contrato de Liberação de Fonograma - ' . $this->tituloMusica,
            tags: ['contrato', 'liberacao'],
            metadata: [
                'tipo' => 'contrato_liberacao',
                'musica' => $this->tituloMusica
            ],
        );
    }

    /**
     * Build the message.
     */
    public function build()
    {
        $message = $this->view('emails.contrato')
                        ->subject('🟢  Seu Contrato de Liberação de Fonograma - ' . $this->tituloMusica)
                        ->from(config('mail.from.address'), config('mail.from.name'));

        // Headers específicos para melhorar entrega
        $message->withSwiftMessage(function ($swiftMessage) {
            $headers = $swiftMessage->getHeaders();
            
            // Headers para melhorar reputação
            $headers->addTextHeader('X-Mailer', 'compositor.top Platform v1.0');
            $headers->addTextHeader('X-Priority', '3');
            $headers->addTextHeader('X-MSMail-Priority', 'Normal');
            $headers->addTextHeader('Importance', 'Normal');
            $headers->addTextHeader('X-Auto-Response-Suppress', 'OOF, DR, RN, NRN');
            
            // Headers específicos para anexos PDF
            $headers->addTextHeader('X-PDF-Type', 'Legal-Document');
            $headers->addTextHeader('X-Content-Purpose', 'Business-Contract');
            
            // Anti-spam headers
            $headers->addTextHeader('List-Unsubscribe', '<mailto:unsubscribe@compositor.top>');
            $headers->addTextHeader('List-Id', 'contratos.compositor.top');
        });

        // Se usar anexo, anexar o arquivo (descriptografando sob demanda se estiver cifrado)
        if ($this->useAttachment && file_exists($this->filePath)) {
            $encService = app(\App\Services\Security\EncryptedDocumentService::class);
            if ($encService->isEncryptedFile($this->filePath)) {
                $decryptedBytes = $encService->decryptFileToString($this->filePath);
                $message->attachData($decryptedBytes, $this->fileName, [
                    'mime' => 'application/pdf'
                ]);
            } else {
                $message->attach($this->filePath, [
                    'as' => $this->fileName,
                    'mime' => 'application/pdf'
                ]);
            }
        }

        return $message;
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.contrato',
        );
    }

    /**
     * Get the attachments for the message.
     *
     * @return array<int, \Illuminate\Mail\Mailables\Attachment>
     */
    public function attachments(): array
    {
        // Se não usar anexo, retornar array vazio (usar link no email)
        if (!$this->useAttachment) {
            Log::info('Enviando email com link de download em vez de anexo');
            return [];
        }

        // Verificar e registrar informações sobre o arquivo
        Log::info('Anexando arquivo ao e-mail via método attachments()', [
            'filePath' => $this->filePath,
            'fileName' => $this->fileName,
            'file_exists' => file_exists($this->filePath),
            'file_size' => file_exists($this->filePath) ? filesize($this->filePath) : 'arquivo não existe'
        ]);

        if (!file_exists($this->filePath)) {
            Log::error('Arquivo não encontrado para anexar ao email: ' . $this->filePath);
            return [];
        }

        // Garantir que o arquivo existe e é acessível
        try {
            // Verificar tamanho e permissões
            $fileSize = filesize($this->filePath);
            $filePerms = substr(sprintf('%o', fileperms($this->filePath)), -4);

            Log::info('Verificação do arquivo para anexo:', [
                'fileSize' => $fileSize,
                'filePerms' => $filePerms,
                'isReadable' => is_readable($this->filePath)
            ]);

            // Se não é legível, tentar corrigir permissões
            if (!is_readable($this->filePath)) {
                chmod($this->filePath, 0644);
                Log::info('Tentativa de correção de permissões do arquivo');
            }

            // Se for criptografado, entrega o anexo descriptografado
            $encService = app(\App\Services\Security\EncryptedDocumentService::class);
            if ($encService->isEncryptedFile($this->filePath)) {
                return [
                    Attachment::fromData(fn () => $encService->decryptFileToString($this->filePath), $this->fileName)
                        ->withMime('application/pdf'),
                ];
            }

            // Usar o método moderno de anexo do Laravel
            return [
                Attachment::fromPath($this->filePath)
                    ->as($this->fileName)
                    ->withMime('application/pdf'),
            ];
        } catch (\Exception $e) {
            Log::error('Erro ao anexar arquivo no método attachments(): ' . $e->getMessage(), [
                'filePath' => $this->filePath,
                'exception' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return [];
        }
    }
}
