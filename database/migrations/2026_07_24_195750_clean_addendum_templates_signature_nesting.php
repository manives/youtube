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

            // Strip paragraph and inline wrappers (like <p>, <strong>, etc.) around signature placeholders
            $newHtml = preg_replace(
                '/<p[^>]*>(?:\s*|<strong[^>]*>|<span[^>]*>|&nbsp;|<br\s*\/?>)*\{\{\s*(assinatura_(?:liberacao|plataforma|autorizante))\s*\}\}(?:\s*|<\/strong>|<\/span>|&nbsp;|<br\s*\/?>)*<\/p>/i',
                '{{$1}}',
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
        //
    }
};
