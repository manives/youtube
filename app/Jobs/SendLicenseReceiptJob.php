<?php

namespace App\Jobs;

use App\Models\Payment;
use App\Mail\LicensingReceiptMail;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;

class SendLicenseReceiptJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $payment;
    public $licensedMusicTitles;

    public function __construct(Payment $payment, array $licensedMusicTitles)
    {
        $this->payment = $payment;
        $this->licensedMusicTitles = $licensedMusicTitles;
    }

    public function handle()
    {
        try {
            // Garante que o comprovante foi gerado (chama a rotina do controller)
            $controller = app(\App\Http\Controllers\LicensingReceiptController::class);
            
            // Força o auth caso necessário para validação dentro do controller
            if (!auth()->check()) {
                auth()->loginUsingId($this->payment->user_id);
            }

            // Captura o response para forçar a geração e salvar no disco
            $controller->download($this->payment);

            $filename = $this->payment->payment_category === 'audition' 
                ? "comprovante-audicao-{$this->payment->reference_id}.pdf" 
                : "comprovante-licenciamento-{$this->payment->reference_id}.pdf";
            
            $storagePath = \Illuminate\Support\Facades\Storage::disk('local')->path('comprovantes/' . $filename);

            if (file_exists($storagePath)) {
                // Forçamos o reload para pegar o verification_hash atualizado
                $this->payment->refresh();
                Mail::to($this->payment->user->email)->send(new LicensingReceiptMail($this->payment, $this->licensedMusicTitles, $storagePath));
                Log::info("SendLicenseReceiptJob: E-mail de recibo enviado para " . $this->payment->user->email);
            } else {
                Log::error("SendLicenseReceiptJob: Arquivo PDF não encontrado após geração - {$storagePath}");
            }
        } catch (\Exception $e) {
            Log::error("SendLicenseReceiptJob: Erro ao gerar/enviar comprovante: " . $e->getMessage());
        }
    }
}
