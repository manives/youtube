<?php

namespace App\Http\Controllers\Ferramentas;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\File;
use Symfony\Component\Process\Process;
use Symfony\Component\Process\Exception\ProcessFailedException;

class CriadorMelodiasController extends Controller
{
    /**
     * Exibe a interface do Criador de Melodias & Piano Roll Studio
     */
    public function index()
    {
        return Inertia::render('Ferramentas/CriadorMelodias', [
            'engine_status' => [
                'ready' => true,
                'version' => '1.0.0',
                'supported_formats' => ['wav', 'mp3', 'flac', 'm4a', 'ogg', 'webm'],
                'live_recording_enabled' => true,
            ]
        ]);
    }

    /**
     * Processa a análise de arquivo de áudio para extração de melodia MIDI
     */
    public function analyze(Request $request)
    {
        $request->validate([
            'audio' => 'required|file|max:102400', // 100MB
            'mode' => 'nullable|string|in:accurate,fast',
        ]);

        return $this->processAudioToMelody($request->file('audio'), $request);
    }

    /**
     * Processa a gravação de instrumento ou voz ao vivo para conversão em MIDI
     */
    public function recordToMidi(Request $request)
    {
        $request->validate([
            'audio' => 'required|file|max:51200', // 50MB
        ]);

        return $this->processAudioToMelody($request->file('audio'), $request, true);
    }

    /**
     * Método central de conversão de áudio para melodia MIDI
     */
    protected function processAudioToMelody($audioFile, Request $request, bool $isLiveRecording = false)
    {
        $jobId = (string) Str::uuid();
        $jobDir = storage_path("app/cifra_jobs/{$jobId}");
        File::ensureDirectoryExists($jobDir);

        try {
            $clientExt = strtolower($audioFile->getClientOriginalExtension() ?: '');
            if (!$clientExt || $clientExt === 'blob' || $clientExt === 'webm') {
                $audioExt = 'wav';
                $tempPath = "{$jobDir}/raw_recording." . ($clientExt ?: 'webm');
                $audioFile->move($jobDir, basename($tempPath));

                // Converte webm/blob para WAV estéreo/mono limpo via ffmpeg
                $audioPath = "{$jobDir}/audio.wav";
                $ffmpegCmd = "ffmpeg -y -i " . escapeshellarg($tempPath) . " -ar 22050 -ac 1 " . escapeshellarg($audioPath);
                exec($ffmpegCmd);

                if (!file_exists($audioPath) || filesize($audioPath) < 100) {
                    // Fallback para arquivo original se ffmpeg falhar
                    $audioPath = $tempPath;
                }
            } else {
                $audioExt = $clientExt;
                $audioPath = "{$jobDir}/audio.{$audioExt}";
                $audioFile->move($jobDir, "audio.{$audioExt}");
            }

            $rawOriginalName = $audioFile->getClientOriginalName() ?: ($isLiveRecording ? 'Gravacao_Instrumento.wav' : 'Melodia.wav');
            $titleBase = pathinfo($rawOriginalName, PATHINFO_FILENAME);
            $songTitle = ucwords(trim(preg_replace('/[_\-\.]+/u', ' ', $titleBase)));
            if (empty($songTitle) || $songTitle === 'Blob') {
                $songTitle = $isLiveRecording ? 'Gravação de Instrumento' : 'Melodia';
            }

            // Identifica o binário Python e o script do motor
            $pythonCandidates = [
                base_path('cifra_engine/.venv/bin/python'),
                base_path('cifra_engine/.venv/bin/python3'),
                '/opt/alt/python311/bin/python3',
                '/opt/alt/python312/bin/python3',
                '/usr/local/bin/python3',
                '/usr/bin/python3',
                'python3',
                'python'
            ];
            $pythonBin = 'python3';
            foreach ($pythonCandidates as $cand) {
                if (file_exists($cand) && is_executable($cand)) {
                    $pythonBin = $cand;
                    break;
                }
            }

            $scriptPath = base_path('cifra_engine/scripts/analyze.py');
            $outputPath = "{$jobDir}/analysis.json";

            $cmd = [
                $pythonBin,
                $scriptPath,
                $audioPath,
                '--title', $songTitle,
                '--mode', $request->input('mode', 'accurate'),
                '--outdir', $jobDir,
            ];

            if ($request->filled('key') && $request->input('key') !== 'auto') {
                $cmd[] = '--key';
                $cmd[] = $request->input('key');
            }

            if ($request->filled('tracks')) {
                $cmd[] = '--tracks';
                $cmd[] = $request->input('tracks');
            }

            $process = new Process($cmd);
            $process->setTimeout(300);
            $process->setEnv([
                'PYTHONPATH' => base_path('cifra_engine'),
                'PATH' => getenv('PATH') . ':/usr/local/bin:/usr/bin:/bin'
            ]);

            $process->run();

            if (!$process->isSuccessful()) {
                \Log::error('[CriadorMelodiasController] Falha no processamento Python: ' . $process->getErrorOutput());
                throw new ProcessFailedException($process);
            }

            if (!file_exists($outputPath)) {
                throw new \Exception('Arquivo de análise JSON não foi gerado.');
            }

            $analysisData = json_decode(File::get($outputPath), true);

            // Gera arquivo MIDI multitrack para download
            $this->generateMidiFiles($jobDir, $analysisData, $pythonBin);

            return response()->json([
                'success' => true,
                'job_id' => $jobId,
                'data' => $analysisData,
                'audio_url' => url("storage/cifra_jobs/{$jobId}/" . basename($audioPath)),
                'message' => $isLiveRecording ? 'Gravação convertida em melodia MIDI com sucesso!' : 'Áudio convertido com sucesso!'
            ]);

        } catch (\Exception $e) {
            \Log::error("[CriadorMelodiasController] Erro na análise: " . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Erro ao processar áudio: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Harmoniza as notas da melodia com progressão de acordes
     */
    public function harmonize(Request $request)
    {
        $request->validate([
            'melody_notes' => 'required|array|min:1',
            'melody_notes.*.start' => 'required|numeric',
            'melody_notes.*.end' => 'required|numeric',
            'melody_notes.*.pitch' => 'required|integer',
            'key' => 'nullable|string',
            'bpm' => 'nullable|numeric',
        ]);

        $jobId = $request->input('job_id') ?: (string) Str::uuid();
        $jobDir = storage_path("app/cifra_jobs/{$jobId}");
        File::ensureDirectoryExists($jobDir);

        try {
            $notesFile = "{$jobDir}/input_melody_notes.json";
            File::put($notesFile, json_encode($request->input('melody_notes'), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));

            $pythonCandidates = [
                base_path('cifra_engine/.venv/bin/python'),
                base_path('cifra_engine/.venv/bin/python3'),
                '/opt/alt/python311/bin/python3',
                '/usr/local/bin/python3',
                'python3',
                'python'
            ];
            $pythonBin = 'python3';
            foreach ($pythonCandidates as $cand) {
                if (file_exists($cand) && is_executable($cand)) {
                    $pythonBin = $cand;
                    break;
                }
            }

            $scriptPath = base_path('cifra_engine/scripts/harmonize.py');
            $outputPath = "{$jobDir}/harmonized_analysis.json";

            $cmd = [
                $pythonBin,
                $scriptPath,
                '--notes', $notesFile,
                '--output', $outputPath,
            ];

            if ($request->filled('key') && $request->input('key') !== 'auto') {
                $cmd[] = '--key';
                $cmd[] = $request->input('key');
            }
            if ($request->filled('bpm')) {
                $cmd[] = '--bpm';
                $cmd[] = (string) $request->input('bpm');
            }

            $process = new Process($cmd);
            $process->setTimeout(120);
            $process->setEnv([
                'PYTHONPATH' => base_path('cifra_engine'),
                'PATH' => getenv('PATH') . ':/usr/local/bin:/usr/bin:/bin'
            ]);

            $process->run();

            if (!$process->isSuccessful()) {
                \Log::error('[CriadorMelodiasController] Falha na harmonização Python: ' . $process->getErrorOutput());
                throw new ProcessFailedException($process);
            }

            if (!file_exists($outputPath)) {
                throw new \Exception('Arquivo de harmonização não gerado.');
            }

            $harmonizedData = json_decode(File::get($outputPath), true);
            $this->generateMidiFiles($jobDir, $harmonizedData, $pythonBin);

            return response()->json([
                'success' => true,
                'job_id' => $jobId,
                'data' => $harmonizedData,
                'message' => 'Harmonia calculada com sucesso a partir da melodia!'
            ]);

        } catch (\Exception $e) {
            \Log::error("[CriadorMelodiasController] Erro ao harmonizar: " . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Erro ao harmonizar: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Gera arquivos MIDI para download
     */
    protected function generateMidiFiles(string $jobDir, array $data, string $pythonBin)
    {
        try {
            $exportScript = base_path('cifra_engine/scripts/export_midi.py');
            if (file_exists($exportScript)) {
                $jsonPath = "{$jobDir}/analysis.json";
                $midiPath = "{$jobDir}/cifra.mid";
                $process = new Process([$pythonBin, $exportScript, '--input', $jsonPath, '--output', $midiPath]);
                $process->setEnv(['PYTHONPATH' => base_path('cifra_engine')]);
                $process->run();
            }
        } catch (\Exception $e) {
            \Log::warning("[CriadorMelodiasController] Não foi possível gerar MIDI: " . $e->getMessage());
        }
    }

    /**
     * Download de arquivos gerados (MIDI, JSON, etc.)
     */
    public function download(string $jobId, string $format)
    {
        $jobDir = storage_path("app/cifra_jobs/{$jobId}");
        
        $files = [
            'midi' => "{$jobDir}/cifra.mid",
            'json' => "{$jobDir}/analysis.json",
        ];

        if (!isset($files[$format]) || !file_exists($files[$format])) {
            abort(404, 'Arquivo não encontrado ou expirado.');
        }

        $filePath = $files[$format];
        $filename = "melodia-{$jobId}.{$format}";
        if ($format === 'midi') $filename = "melodia-{$jobId}.mid";

        return response()->download($filePath, $filename);
    }
}
