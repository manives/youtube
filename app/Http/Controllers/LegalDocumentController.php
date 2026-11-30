<?php

namespace App\Http\Controllers;

use App\Models\ConsentVersion;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\View;

class LegalDocumentController extends Controller
{
    protected $documentService;

    public function __construct(\App\Services\LegalDocumentService $documentService)
    {
        $this->documentService = $documentService;
    }

    public function show($slug)
    {
        try {
            $doc = $this->documentService->getDocumentData($slug);
        } catch (\Exception $e) {
            abort(404);
        }
        
        $hash256 = null;
        $user = auth()->user();
        if ($user) {
            $contextKey = strtoupper(str_replace('-', '_', $slug));
            $documentRecord = \Illuminate\Support\Facades\DB::table('documents')
                ->where(function ($query) use ($slug, $contextKey, $user) {
                    $query->where('document_name_original', "consentimento_{$slug}_{$user->id}.pdf")
                          ->orWhere('document_name_original', "platform_consent_{$contextKey}_{$user->id}.pdf");
                })
                ->whereNotNull('storage_path')
                ->latest()
                ->first();

            if ($documentRecord) {
                $hash256 = $documentRecord->hash256;
            } else {
                try {
                    if (in_array($contextKey, \App\Services\ConsentService::GLOBAL_PLATFORM_CONTEXT_KEYS, true)) {
                        $result = $this->documentService->generatePlatformConsentPdf($contextKey, $user);
                    } else {
                        $result = $this->documentService->generateAndRegister($slug, $user);
                    }
                    
                    if ($result) {
                        $hash256 = $result['hash256'];
                    }
                } catch (\Exception $e) {
                    \Illuminate\Support\Facades\Log::warning("Could not auto-generate PDF when viewing $slug: " . $e->getMessage());
                }
            }
        }

        if (request()->wantsJson() || request()->header('X-Inertia-Modal')) {
            return response()->json([
                'id' => $doc['id'],
                'title' => $doc['title'],
                'content' => $doc['content'],
                'hash256' => $hash256,
            ]);
        }

        $content = $doc['content'];
        $title = $doc['title'];

        // Renderiza como resposta HTML pura, sem Inertia/Ziggy
        $html = view('legal.document-viewer', compact('content', 'title', 'slug'))->render();
        return response($html, 200)->header('Content-Type', 'text/html; charset=UTF-8');
    }

    public function downloadPdf($slug)
    {
        try {
            $user = auth()->user();
            // Obtém os dados e a versão atual/aceita do documento
            $doc = $this->documentService->getDocumentData($slug, $user);
            $versionLabel = $doc['versionLabel'] ?? '1.0';

            // Tenta encontrar o registro do documento para ver se já existe um arquivo físico da versão correta
            $documentRecord = \Illuminate\Support\Facades\DB::table('documents')
                ->where('document_name_original', "consentimento_{$slug}_v{$versionLabel}_{$user->id}.pdf")
                ->whereNotNull('storage_path')
                ->latest()
                ->first();

            if ($documentRecord && \Illuminate\Support\Facades\Storage::exists($documentRecord->storage_path)) {
                $pdfContent = \Illuminate\Support\Facades\Storage::get($documentRecord->storage_path);
                $title = $doc['title'];

                return response($pdfContent, 200, [
                    'Content-Type' => 'application/pdf',
                    'Content-Disposition' => "inline; filename=\"" . \Illuminate\Support\Str::slug($title) . ".pdf\"",
                ]);
            }

            // Se não existir (legado ou primeira vez), gera, registra e salva
            $result = $this->documentService->generateAndRegister($slug);
            
            if (!$result) {
                throw new \Exception("Falha ao gerar PDF.");
            }

            $title = $doc['title'];

            return response($result['pdf_content'], 200, [
                'Content-Type' => 'application/pdf',
                'Content-Disposition' => "inline; filename=\"" . \Illuminate\Support\Str::slug($title) . ".pdf\"",
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error("Erro ao baixar PDF: " . $e->getMessage());
            
            // Fallback para mPDF
            try {
                $doc = $this->documentService->getDocumentData($slug);
                $content = $doc['content'];
                $title = $doc['title'];
                $id = $doc['id'];
                
                if (!file_exists(storage_path('app/temp'))) {
                    mkdir(storage_path('app/temp'), 0777, true);
                }
                
                $html = view('legal.pdf-template', compact('content', 'title', 'id'))->render();
                $mpdf = new \Mpdf\Mpdf(['format' => 'A4', 'tempDir' => storage_path('app/temp')]);
                $mpdf->shrink_tables_to_fit = 0;
                $mpdf->WriteHTML($html);
                $pdfContent = $mpdf->Output('', 'S');
                
                return response($pdfContent, 200, [
                    'Content-Type' => 'application/pdf',
                    'Content-Disposition' => "inline; filename=\"" . \Illuminate\Support\Str::slug($title) . ".pdf\"",
                ]);
            } catch (\Exception $e2) {
                abort(404);
            }
        }
    }
}

