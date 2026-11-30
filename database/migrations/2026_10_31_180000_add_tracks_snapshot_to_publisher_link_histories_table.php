<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('publisher_link_histories')) {
            Schema::table('publisher_link_histories', function (Blueprint $table) {
                if (!Schema::hasColumn('publisher_link_histories', 'tracks_snapshot')) {
                    $table->json('tracks_snapshot')->nullable()->after('track_count');
                }
            });
        }

        // Popula registros históricos existentes com os snapshots de faixas
        $histories = DB::table('publisher_link_histories')->whereNull('tracks_snapshot')->get();
        foreach ($histories as $h) {
            $tracks = [];
            $defaultShare = (float) ($h->default_share ?? 50.00);
            $composerShare = round(max(0, 100 - $defaultShare), 2);

            if ($h->is_full_catalog) {
                $query = DB::table('music_tracks')->where('uploaded_by', $h->composer_user_id);
                if (Schema::hasTable('music_categories')) {
                    $cTracks = $query->leftJoin('music_categories', 'music_tracks.category_id', '=', 'music_categories.id')
                        ->select('music_tracks.id', 'music_tracks.title', 'music_tracks.cover_image', 'music_categories.name as genre')
                        ->get();
                } else {
                    $cTracks = $query->select('id', 'title', 'cover_image')->get();
                }

                foreach ($cTracks as $ct) {
                    $tracks[] = [
                        'id' => $ct->id,
                        'title' => $ct->title,
                        'genre' => $ct->genre ?? 'Geral',
                        'cover_image' => $ct->cover_image,
                        'publisher_share' => $defaultShare,
                        'composer_share' => $composerShare,
                    ];
                }
            } else {
                // Tenta recuperar do último extrato
                $lastStatement = DB::table('publisher_statements')
                    ->where('user_id', $h->composer_user_id)
                    ->where('publisher_id', $h->publisher_id)
                    ->orderByDesc('sent_at')
                    ->first();

                if ($lastStatement && !empty($lastStatement->statement_payload)) {
                    $payload = json_decode($lastStatement->statement_payload, true);
                    if (!empty($payload['tracks'])) {
                        foreach ($payload['tracks'] as $stTrack) {
                            $tracks[] = [
                                'id' => $stTrack['id'] ?? null,
                                'title' => $stTrack['title'] ?? 'Obra Musical',
                                'genre' => $stTrack['genre'] ?? 'Geral',
                                'cover_image' => null,
                                'publisher_share' => $defaultShare,
                                'composer_share' => $composerShare,
                            ];
                        }
                    }
                }

                if (empty($tracks)) {
                    $limit = $h->track_count > 0 ? $h->track_count : 6;
                    $query = DB::table('music_tracks')->where('uploaded_by', $h->composer_user_id)->take($limit);
                    if (Schema::hasTable('music_categories')) {
                        $cTracks = $query->leftJoin('music_categories', 'music_tracks.category_id', '=', 'music_categories.id')
                            ->select('music_tracks.id', 'music_tracks.title', 'music_tracks.cover_image', 'music_categories.name as genre')
                            ->get();
                    } else {
                        $cTracks = $query->select('id', 'title', 'cover_image')->get();
                    }

                    foreach ($cTracks as $ct) {
                        $tracks[] = [
                            'id' => $ct->id,
                            'title' => $ct->title,
                            'genre' => $ct->genre ?? 'Geral',
                            'cover_image' => $ct->cover_image,
                            'publisher_share' => $defaultShare,
                            'composer_share' => $composerShare,
                        ];
                    }
                }
            }

            if (!empty($tracks)) {
                DB::table('publisher_link_histories')
                    ->where('id', $h->id)
                    ->update([
                        'tracks_snapshot' => json_encode($tracks),
                        'track_count' => count($tracks),
                    ]);
            }
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('publisher_link_histories')) {
            Schema::table('publisher_link_histories', function (Blueprint $table) {
                if (Schema::hasColumn('publisher_link_histories', 'tracks_snapshot')) {
                    $table->dropColumn('tracks_snapshot');
                }
            });
        }
    }
};
