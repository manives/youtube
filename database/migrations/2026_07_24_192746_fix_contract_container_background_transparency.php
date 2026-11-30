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

            // Remove background color from legal-contract-container
            $newHtml = preg_replace(
                '/(class="legal-contract-container"[^>]*style="[^"]*)\bbackground(-color)?:\s*(#[a-f0-9]{3,6}|white);?\s*/i',
                '$1',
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
