<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Contrato;
use Carbon\Carbon;
use Illuminate\Support\Facades\Storage;

class PublicContratoController extends Controller
{
    /**
     * Exibe a tela de validação do contrato via link público.
     */
    public function validar(Request $request, $token)
    {
        $contrato = Contrato::where('acesso_token', $token)->firstOrFail();

        // Verificar se está bloqueado por excesso de tentativas
        if ($contrato->bloqueado_ate && Carbon::now()->lessThan($contrato->bloqueado_ate)) {
            $segundosRestantes = Carbon::now()->diffInSeconds($contrato->bloqueado_ate);
            $tempoFormatado = sprintf('%02d:%02d', floor($segundosRestantes / 60), $segundosRestantes % 60);
            
            return view('contratos.public.validar', [
                'contrato' => $contrato,
                'bloqueado' => true,
                'tempo' => $tempoFormatado
            ]);
        }

        return view('contratos.public.validar', [
            'contrato' => $contrato,
            'bloqueado' => false
        ]);
    }

    /**
     * Processa a validação dos 3 últimos dígitos do CPF.
     */
    public function processarValidacao(Request $request, $token)
    {
        $contrato = Contrato::where('acesso_token', $token)->firstOrFail();
        
        // Verificar bloqueio
        if ($contrato->bloqueado_ate && Carbon::now()->lessThan($contrato->bloqueado_ate)) {
             return back()->with('error', 'Acesso bloqueado temporariamente.');
        }

        $digitos = $request->input('cpf_digitos');
        
        if (empty($digitos) || strlen($digitos) !== 3) {
            return back()->with('error', 'Por favor, informe o código de segurança corretamente.');
        }

        // Debug Log (Temporário para diagnóstico)
        $cpfReal = $contrato->getArtistaCpfDecriptado();
        $ultimos3Real = $cpfReal ? substr($cpfReal, -3) : 'null';
        \Log::debug("Validação de Acesso Contrato - Token: {$token}, Informado: {$digitos}, Real(3): {$ultimos3Real}");

        if ($contrato->validarUltimos3DigitosCpf($digitos)) {
            // Sucesso na validação
            $contrato->update(['acesso_tentativas' => 0, 'bloqueado_ate' => null]);
            
            // Salvar na sessão que este contrato foi validado
            session(["contrato_acesso_{$token}" => true]);
            
            return redirect()->route('public_contratos.visualizar', $token);
        } else {
            // Falha na validação
            $tentativas = $contrato->acesso_tentativas + 1;
            $updates = ['acesso_tentativas' => $tentativas];
            
            if ($tentativas >= 5) {
                $updates['bloqueado_ate'] = Carbon::now()->addMinutes(15);
                $updates['acesso_tentativas'] = 0; // Resetar para o próximo ciclo após desbloqueio
            }
            
            $contrato->update($updates);
            
            $mensagem = $tentativas >= 5 
                ? 'Limite de tentativas excedido. Acesso bloqueado por 15 minutos.' 
                : "Código de segurança incorreto. Tentativa {$tentativas} de 5.";
                
            return back()->with('error', $mensagem);
        }
    }

    /**
     * Exibe o visualizador do contrato após validação.
     */
    public function visualizar(Request $request, $token)
    {
        // Verificar se a sessão de validação existe
        if (!session("contrato_acesso_{$token}")) {
            return redirect()->route('public_contratos.validar', $token)
                ->with('error', 'Por favor, valide seu acesso primeiro.');
        }

        $contrato = Contrato::where('acesso_token', $token)->firstOrFail();
        
        $dados = $contrato->dados_adicionais;
        // Decodificação robusta (prevenção de double-encoding ou strings corrompidas)
        if (is_string($dados)) {
            $decoded = json_decode($dados, true);
            if (json_last_error() === JSON_ERROR_NONE) {
                $dados = $decoded;
            }
        }

        $nomeMusica = data_get($dados, 'obra.titulo') ?? 
                      (data_get($dados, 'obra.tituloMusica') ?? 
                      ($contrato->titulo));
        
        // --- BUSCA PROFUNDA PELO NOME ARTÍSTICO ---
        // Usamos data_get que é imune a chaves inexistentes
        $cedenteArtistico = data_get($dados, 'cedente.artistico') ?? 
                            (data_get($dados, 'compositor.artistico') ?? 
                            (data_get($dados, 'responsavel.artistico') ?? 
                            (data_get($dados, 'obra.cedente_artistico') ?? 
                            (data_get($dados, 'cedente.nome_artistico') ?? ''))));

        // 2. Fallback: Tentar pelo banco de dados (relacionamento via pagamento)
        if (empty($cedenteArtistico)) {
            $pagamento = \App\Models\Payment::where('id', $contrato->pagamento_id)
                        ->orWhere('order_id', $contrato->order_id)
                        ->first();
            
            if ($pagamento && $pagamento->user_id) {
                $usuario = \App\Models\User::find($pagamento->user_id);
                if ($usuario && !empty($usuario->artistico)) {
                    $cedenteArtistico = $usuario->artistico;
                }
            }
        }

        $cedenteNomeCompleto = data_get($dados, 'cedente.nome') ?? 
                               (data_get($dados, 'responsavel.nome_completo') ?? 
                               (data_get($dados, 'compositor.nome') ?? 
                               ($contrato->cedente_nome)));

        // Log para diagnóstico se o artístico ainda estiver vazio
        if (empty($cedenteArtistico)) {
            \Log::warning("Aviso: Contrato ID {$contrato->id} sem nome artístico.", [
                'has_dados' => !empty($dados),
                'order_id' => $contrato->order_id
            ]);
        }

        return view('contratos.public.visualizar', [
            'contrato' => $contrato,
            'nome_musica' => $nomeMusica,
            'cedente_artistico' => $cedenteArtistico,
            'cedente_nome_completo' => $cedenteNomeCompleto
        ]);
    }

    /**
     * Permite o download do PDF validado.
     */
    public function download(Request $request, $token)
    {
        if (!session("contrato_acesso_{$token}")) {
             return abort(403);
        }

        $contrato = Contrato::where('acesso_token', $token)->firstOrFail();
        $encService = app(\App\Services\Security\EncryptedDocumentService::class);
        $path = $encService->resolveContractPath($contrato->arquivo);

        if (!$path) {
            return abort(404, 'Arquivo não encontrado.');
        }

        return $encService->streamFileResponse($path, $request, $contrato->arquivo, 'attachment');
    }

    /**
     * Permite a visualização inline (iframe / mobile) do PDF validado.
     */
    public function stream(Request $request, $token)
    {
        if (!session("contrato_acesso_{$token}")) {
             return abort(403);
        }

        $contrato = Contrato::where('acesso_token', $token)->firstOrFail();
        $encService = app(\App\Services\Security\EncryptedDocumentService::class);
        $path = $encService->resolveContractPath($contrato->arquivo);

        if (!$path) {
            return abort(404, 'Arquivo não encontrado.');
        }

        return $encService->streamFileResponse($path, $request, $contrato->arquivo, 'inline');
    }
}
