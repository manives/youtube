<?php

namespace App\Mail;

use App\Models\Payment;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class LicensingReceiptMail extends Mailable
{
    use Queueable, SerializesModels;

    public $payment;
    public $licensedMusicTitles;
    public $pdfPath;

    public function __construct(Payment $payment, array $licensedMusicTitles, string $pdfPath)
    {
        $this->payment = $payment;
        $this->licensedMusicTitles = $licensedMusicTitles;
        $this->pdfPath = $pdfPath;
    }

    public function build()
    {
        $filename = 'Recibo-Licenciamento-' . $this->payment->document_id . '.pdf';
        
        return $this->subject('🧾 Seu Recibo de Licenciamento - Compositor.top')
                    ->view('emails.licensing_receipt')
                    ->attach($this->pdfPath, [
                        'as' => $filename,
                        'mime' => 'application/pdf',
                    ]);
    }
}
