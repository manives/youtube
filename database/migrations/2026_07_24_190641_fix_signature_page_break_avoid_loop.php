<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $versions = DB::table('consent_versions')->get();
        foreach ($versions as $v) {
            if (!$v->content_html) continue;
            
            // Remove page-break-inside: avoid from signature wrapper
            $newHtml = preg_replace(
                '/(<(section|div)[^>]*style="[^"]*)\bpage-break-inside:\s*avoid;?\s*([^"]*"[^>]*>\s*\{\{\s*assinatura_(?:liberacao|plataforma|autorizante)\s*\}\})/i',
                '$1$3',
                $v->content_html
            );
            
            if ($newHtml !== $v->content_html) {
                DB::table('consent_versions')->where('id', $v->id)->update([
                    'content_html' => $newHtml
                ]);
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // No rollback needed for clean-up
    }
};
