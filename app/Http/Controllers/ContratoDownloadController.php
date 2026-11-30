<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Mail;
use App\Mail\ContratoMail;
use App\Models\Contrato;
use Illuminate\Support\Facades\Log;

class ContratoDownloadController extends Controller
{
    /**
     * Registra o download do contrato e envia por email.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\Response
     */
    public function download(Request $request)
    {
        try {
            // Log de entrada da requisição
            Log::info('Requisição de download/envio de contrato recebida', [
                'request_data' => $request->all(),
                'user_agent' => $request->header('User-Agent'),
                'ip' => $request->ip()
            ]);

            // DIAGNÓSTICO: Verificar configurações de e-mail
            Log::info('=== DIAGNÓSTICO DE E-MAIL ===', [
                'MAIL_MAILER' => env('MAIL_MAILER', 'não configurado'),
                'MAIL_HOST' => env('MAIL_HOST', 'não configurado'),
                'MAIL_PORT' => env('MAIL_PORT', 'não configurado'),
                'MAIL_USERNAME' => env('MAIL_USERNAME', 'não configurado'),
                'MAIL_FROM_ADDRESS' => env('MAIL_FROM_ADDRESS', 'não configurado'),
                'MAIL_FROM_NAME' => env('MAIL_FROM_NAME', 'não configurado'),
                'config_mail_default' => config('mail.default'),
                'config_mail_from' => config('mail.from')
            ]);

            // Validar dados de entrada
            $request->validate([
                'file_name' => 'required|string',
                'email' => 'required|email',
                'nome' => 'required|string',
                'titulo_musica' => 'required|string',
            ]);

            // Obter o caminho do arquivo (privado ou legado)
            $fileName = $request->input('file_name');
            $encService = app(\App\Services\Security\EncryptedDocumentService::class);
            $filePath = $encService->resolveContractPath($fileName);

            // Log detalhado para depuração
            Log::info("Iniciando processo de envio de email com contrato em anexo", [
                'email' => $request->input('email'),
                'file_name' => $fileName,
                'file_path' => $filePath,
                'file_exists' => $filePath ? file_exists($filePath) : false,
                'file_size' => ($filePath && file_exists($filePath)) ? filesize($filePath) : 'arquivo não existe',
                'file_permissions' => ($filePath && file_exists($filePath)) ? substr(sprintf('%o', fileperms($filePath)), -4) : 'arquivo não existe'
            ]);

            // Verificar se o arquivo existe
            if (!$filePath || !file_exists($filePath)) {
                Log::error('Arquivo do contrato não encontrado: ' . $fileName);
                return response()->json([
                    'success' => false,
                    'message' => 'Arquivo do contrato não encontrado'
                ], 404);
            }

            // Verificar se o arquivo é legível
            if (!is_readable($filePath)) {
                Log::error('Arquivo do contrato não é legível: ' . $filePath);
                // Tentar corrigir as permissões
                chmod($filePath, 0644);

                if (!is_readable($filePath)) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Arquivo do contrato não tem permissão de leitura'
                    ], 500);
                }
            }

            // Verificar tamanho do arquivo
            $fileSize = filesize($filePath);
            if ($fileSize === 0) {
                Log::error('Arquivo do contrato tem tamanho zero: ' . $filePath);
                return response()->json([
                    'success' => false,
                    'message' => 'Arquivo do contrato está vazio'
                ], 500);
            }

            // Obter dados para o email
            $email = $request->input('email');
            $nome = $request->input('nome');
            $tituloMusica = $request->input('titulo_musica');

            Log::info('Tentando enviar email de download para: ' . $email . ' com arquivo: ' . $filePath);

            // Verificar se o mailer está configurado corretamente
            $currentMailer = config('mail.default');
            if ($currentMailer === 'log') {
                Log::warning('ATENÇÃO: Mailer configurado como "log" - e-mails não serão enviados, apenas registrados nos logs');

                // Simular envio bem-sucedido para o log
                Log::info('SIMULAÇÃO DE ENVIO DE E-MAIL (mailer = log)', [
                    'destinatario' => $email,
                    'nome' => $nome,
                    'titulo_musica' => $tituloMusica,
                    'arquivo' => $fileName
                ]);

                return response()->json([
                    'success' => true,
                    'message' => 'Contrato enviado para seu email: ' . $email . ' (MODO LOG - verifique os logs)',
                    'debug_info' => [
                        'mailer_mode' => 'log',
                        'note' => 'E-mail não foi realmente enviado, apenas registrado nos logs'
                    ]
                ]);
            }

            // Preparar arquivo temporário para anexo
            $tempFilePath = storage_path('app/temp/' . basename($filePath));

            // Certificar de que o diretório existe
            if (!file_exists(storage_path('app/temp'))) {
                mkdir(storage_path('app/temp'), 0755, true);
            }

            // Copiar ou descriptografar o arquivo
            if ($encService->isEncryptedFile($filePath)) {
                $decryptedContent = $encService->decryptFileToString($filePath);
                file_put_contents($tempFilePath, $decryptedContent);
            } else {
                copy($filePath, $tempFilePath);
            }

            if (!file_exists($tempFilePath)) {
                Log::error('Não foi possível criar cópia temporária do arquivo', [
                    'origem' => $filePath,
                    'destino' => $tempFilePath
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'Erro ao preparar arquivo para envio'
                ], 500);
            }

            // Definir remetente explicitamente para garantir o envio correto
            $fromAddress = env('MAIL_FROM_ADDRESS', 'liberacao@compositor.top');
            $fromName = env('MAIL_FROM_NAME', 'compositor.top');

            Log::info('Usando configurações de e-mail:', [
                'from_address' => $fromAddress,
                'from_name' => $fromName,
                'to_address' => $email,
                'to_name' => $nome,
                'subject' => '🟢  Seu Contrato de Liberação de Fonograma - ' . $tituloMusica,
                'mailer' => $currentMailer
            ]);

            // Tentar primeiro com o Mailable
            try {
                // Usar a classe ContratoMail COM ANEXO
                Mail::to($email)
                    ->send(new ContratoMail(
                        $nome,
                        $tituloMusica,
                        $tempFilePath,
                        basename($tempFilePath),
                        true // useAttachment = true para anexar o arquivo
                    ));

                Log::info('Email enviado com sucesso usando ContratoMail para: ' . $email);

                // Remover o arquivo temporário após o envio
                if (file_exists($tempFilePath)) {
                    unlink($tempFilePath);
                }

                return response()->json([
                    'success' => true,
                    'message' => 'Contrato enviado para seu email: ' . $email,
                    'debug_info' => [
                        'mailer_used' => 'ContratoMail',
                        'smtp_host' => env('MAIL_HOST'),
                        'from_address' => $fromAddress,
                        'file_size' => $fileSize,
                        'email_sent_at' => now()->toDateTimeString(),
                        'notice' => 'Se não recebeu o e-mail, verifique a pasta de SPAM/Lixo Eletrônico'
                    ]
                ]);
            } catch (\Exception $mailException) {
                Log::warning('Falha ao enviar email usando ContratoMail, tentando método alternativo: ' . $mailException->getMessage());

                // Enviar email usando método tradicional
                try {
                    // Usar o método mais direto possível para enviar o email
                    Mail::send('emails.contrato', [
                        'cedente' => $nome,
                        'tituloMusica' => $tituloMusica
                    ], function ($message) use ($email, $tempFilePath, $fileName, $nome, $tituloMusica, $fromAddress, $fromName) {
                        $message->from($fromAddress, $fromName)
                                ->to($email, $nome)
                                ->subject('🟢  Seu Contrato de Liberação de Fonograma - ' . $tituloMusica)
                                ->attach($tempFilePath, [
                                    'as' => $fileName,
                                    'mime' => 'application/pdf'
                                ]);

                        Log::info('Email configurado para envio', [
                            'destinatario' => $email,
                            'assunto' => '🟢  Seu Contrato de Liberação de Fonograma - ' . $tituloMusica,
                            'anexo' => $tempFilePath
                        ]);
                    });

                    Log::info('Email do contrato enviado com sucesso via método alternativo para: ' . $email);

                    // Remover o arquivo temporário após o envio
                    if (file_exists($tempFilePath)) {
                        unlink($tempFilePath);
                    }

                    return response()->json([
                        'success' => true,
                        'message' => 'Contrato enviado para seu email: ' . $email
                    ]);
                } catch (\Exception $emailException) {
                    Log::error('Erro ao enviar email (ambos os métodos falharam): ' . $emailException->getMessage());
                    Log::error($emailException->getTraceAsString());

                    // Adicionar informações mais detalhadas sobre o erro
                    Log::error('Detalhes do erro de email:', [
                        'error_code' => $emailException->getCode(),
                        'error_line' => $emailException->getLine(),
                        'error_file' => $emailException->getFile()
                    ]);

                    return response()->json([
                        'success' => false,
                        'message' => 'Erro ao enviar contrato por email: ' . $emailException->getMessage()
                    ], 500);
                }
            }
        } catch (\Exception $e) {
            Log::error('Erro ao processar download: ' . $e->getMessage());
            Log::error($e->getTraceAsString());

            return response()->json([
                'success' => false,
                'message' => 'Erro ao processar download: ' . $e->getMessage()
            ], 500);
        }
    }
}
