<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('publishers', function (Blueprint $table) {
            if (!Schema::hasColumn('publishers', 'status')) {
                $table->string('status', 20)->default('accepted')->after('is_active');
            }
            if (!Schema::hasColumn('publishers', 'default_share')) {
                $table->decimal('default_share', 5, 2)->default(50.00)->after('status');
            }
            if (!Schema::hasColumn('publishers', 'is_full_catalog')) {
                $table->boolean('is_full_catalog')->default(false)->after('default_share');
            }
            if (!Schema::hasColumn('publishers', 'requested_by_editora')) {
                $table->boolean('requested_by_editora')->default(false)->after('is_full_catalog');
            }
            if (!Schema::hasColumn('publishers', 'responded_at')) {
                $table->timestamp('responded_at')->nullable()->after('requested_by_editora');
            }
        });

        Schema::table('publisher_music_tracks', function (Blueprint $table) {
            if (!Schema::hasColumn('publisher_music_tracks', 'status')) {
                $table->string('status', 20)->default('accepted')->after('publisher_share');
            }
            if (!Schema::hasColumn('publisher_music_tracks', 'responded_at')) {
                $table->timestamp('responded_at')->nullable()->after('assigned_at');
            }
        });

        if (!Schema::hasTable('publisher_license_settlements')) {
            Schema::create('publisher_license_settlements', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('payment_id')->index();
                $table->unsignedBigInteger('music_track_id')->nullable()->index();
                $table->unsignedBigInteger('publisher_id')->nullable()->index();
                $table->unsignedBigInteger('publisher_user_id')->nullable()->index();
                $table->unsignedBigInteger('composer_user_id')->nullable()->index();
                $table->decimal('publisher_share', 5, 2)->default(0.00);
                $table->decimal('gross_amount', 12, 2)->default(0.00);
                $table->decimal('composer_amount', 12, 2)->default(0.00);
                $table->decimal('publisher_amount', 12, 2)->default(0.00);
                $table->string('status', 20)->default('settled');
                $table->timestamp('settled_at')->nullable();
                $table->string('notes')->nullable();
                $table->timestamps();

                $table->index(['payment_id', 'music_track_id'], 'pls_payment_track_idx');
            });
        }

        // Adicionar itens de menu em Espaço TOP para o perfil editora
        if (Schema::hasTable('menu_items') && Schema::hasTable('menu_item_role')) {
            $espacoTop = DB::table('menu_items')
                ->whereNull('parent_id')
                ->where(function ($q) {
                    $q->where('label', 'like', '%Espaço%')
                      ->orWhere('label', 'like', '%Workspace%');
                })
                ->first();

            if ($espacoTop) {
                $itemsToEnsure = [
                    [
                        'label' => 'Vincular Compositores',
                        'url' => '/escritorio-virtual/editora/vincular-compositores',
                        'page_subtitle' => 'Vincule compositores parceiros à sua editora e defina percentuais de participação.',
                        'icon' => 'fas fa-user-plus',
                        'order' => 4,
                    ],
                    [
                        'label' => 'Vincular Obras',
                        'url' => '/escritorio-virtual/editora/vincular-obras',
                        'page_subtitle' => 'Gerencie o vínculo de catálogo completo ou obras específicas dos compositores.',
                        'icon' => 'fas fa-music',
                        'order' => 5,
                    ],
                    [
                        'label' => 'Extrato de Licenciamentos',
                        'url' => '/escritorio-virtual/editora/extrato-licenciamentos',
                        'page_subtitle' => 'Pesquise por artista ou obra, acompanhe todos os licenciamentos e marque quitações.',
                        'icon' => 'fas fa-file-invoice-dollar',
                        'order' => 6,
                    ],
                ];

                foreach ($itemsToEnsure as $itemData) {
                    $existing = DB::table('menu_items')
                        ->where('parent_id', $espacoTop->id)
                        ->where('url', $itemData['url'])
                        ->first();

                    if (!$existing) {
                        $menuItemId = DB::table('menu_items')->insertGetId([
                            'parent_id' => $espacoTop->id,
                            'label' => $itemData['label'],
                            'url' => $itemData['url'],
                            'page_subtitle' => $itemData['page_subtitle'],
                            'icon' => $itemData['icon'],
                            'type' => 'item',
                            'order' => $itemData['order'],
                            'is_active' => true,
                            'created_at' => now(),
                            'updated_at' => now(),
                        ]);
                    } else {
                        $menuItemId = $existing->id;
                    }

                    DB::table('menu_item_role')->updateOrInsert([
                        'menu_item_id' => $menuItemId,
                        'role_slug' => 'editora',
                    ]);
                }
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('publisher_license_settlements');

        Schema::table('publisher_music_tracks', function (Blueprint $table) {
            $cols = array_filter(['status', 'responded_at'], fn ($c) => Schema::hasColumn('publisher_music_tracks', $c));
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });

        Schema::table('publishers', function (Blueprint $table) {
            $cols = array_filter(['status', 'default_share', 'is_full_catalog', 'requested_by_editora', 'responded_at'], fn ($c) => Schema::hasColumn('publishers', $c));
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};
