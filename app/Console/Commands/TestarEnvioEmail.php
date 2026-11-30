<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Mail;
use App\Mail\ContratoMail;

class TestarEnvioEmail extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'email:testar {email : O e-mail de destino}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Testa o envio de e-mail do sistema';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $email = $this->argument('email');

        $this->info('Testando envio de e-mail para: ' . $email);
        $this->info('Configurações:');
        $this->info('MAIL_MAILER: ' . env('MAIL_MAILER'));
        $this->info('MAIL_HOST: ' . env('MAIL_HOST'));
        $this->info('MAIL_PORT: ' . env('MAIL_PORT'));
        $this->info('MAIL_FROM_ADDRESS: ' . env('MAIL_FROM_ADDRESS'));

        try {
            // Criar um arquivo PDF temporário para teste
            $tempContent = '%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R>>endobj
4 0 obj<</Length 44>>stream
BT /F1 24 Tf 100 700 Td (Teste de PDF) Tj ET
endstream
endobj
xref
0 5
0000000000 65535 f
0000000009 00000 n
0000000058 00000 n
0000000115 00000 n
0000000206 00000 n
trailer<</Size 5/Root 1 0 R>>
startxref
299
%%EOF';

            $tempFile = storage_path('app/temp/teste_email.pdf');

            // Certificar que o diretório existe
            if (!file_exists(storage_path('app/temp'))) {
                mkdir(storage_path('app/temp'), 0755, true);
            }

            file_put_contents($tempFile, $tempContent);

            $this->info('Enviando e-mail de teste...');

            Mail::to($email)->send(new ContratoMail(
                'Usuário de Teste',
                'Música de Teste',
                $tempFile,
                'teste_contrato.pdf'
            ));

            // Remover arquivo temporário
            if (file_exists($tempFile)) {
                unlink($tempFile);
            }

            $this->info('🟢   E-mail enviado com sucesso!');
            $this->warn('⚠️  Se não receber o e-mail, verifique:');
            $this->warn('   1. Pasta de SPAM/Lixo Eletrônico');
            $this->warn('   2. Configurações do servidor SMTP');
            $this->warn('   3. Reputação do domínio remetente');

        } catch (\Exception $e) {
            $this->error('❌ Erro ao enviar e-mail: ' . $e->getMessage());
            $this->error('Detalhes: ' . $e->getTraceAsString());
        }
    }
}
