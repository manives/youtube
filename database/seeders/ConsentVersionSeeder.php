<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\ConsentVersion;
use Illuminate\Support\Facades\File;

class ConsentVersionSeeder extends Seeder
{
    public function run(): void
    {
        $backupPath = database_path('backup/Termos Inteligentes.sql');

        if (\Illuminate\Support\Facades\File::exists($backupPath)) {
            \Illuminate\Support\Facades\DB::unprepared(\Illuminate\Support\Facades\File::get($backupPath));
            return;
        }

        // Limpar registros legados vazios ou duplicados
        ConsentVersion::whereNull('content_html')->orWhere('content_html', '')->delete();
        ConsentVersion::whereIn('context_key', ['TERMOS_USO_V1', 'POLITICA_PRIVACIDADE_V1'])->delete();
        ConsentVersion::whereNull('context_key')->delete();
    }

    private function extractContent($path)
    {
        if (!File::exists($path)) return null;
        
        $content = File::get($path);
        
        // Extract everything between the first <div class="content-section"> and the last </div> before contact-info
        if (preg_match('/<div class="content-section">.*(?=<div class="contact-info">)/s', $content, $matches)) {
            $html = $matches[0];
            $html = str_replace("{{ url('/termos-uso') }}", '/termos-uso', $html);
            $html = str_replace("{{ url('/politica-privacidade') }}", '/politica-privacidade', $html);
            $html = str_replace("{{ date('d/m/Y') }}", date('d/m/Y'), $html);
            return trim($html);
        }
        
        return $content;
    }
}

