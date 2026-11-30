<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\MusicCategory;
use Illuminate\Support\Str;

class InsertCustomGenresSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $json = '[
  {"id":"sertanejo_raiz","name":"Sertanejo Raiz","genre":"sertanejo"},
  {"id":"sertanejo_romantico","name":"Sertanejo Romântico","genre":"sertanejo"},
  {"id":"sertanejo_universitario","name":"Sertanejo Universitário","genre":"sertanejo"},
  {"id":"sertanejo_pop","name":"Sertanejo Pop","genre":"sertanejo"},
  {"id":"sertanejo_moderno","name":"Sertanejo Moderno","genre":"sertanejo"},
  {"id":"sertanejo_feminino","name":"Sertanejo Feminino","genre":"sertanejo"},
  {"id":"sertanejo_sofrencia","name":"Sertanejo Sofrência","genre":"sertanejo"},
  {"id":"sertanejo_festa","name":"Sertanejo de Festa","genre":"sertanejo"},
  {"id":"sertanejo_agronejo","name":"Agronejo","genre":"sertanejo"},
  {"id":"moda_de_viola","name":"Moda de Viola","genre":"sertanejo"},
  {"id":"sertanejo_gospel","name":"Sertanejo Gospel","genre":"sertanejo"},
  {"id":"sertanejo_acustico","name":"Sertanejo Acústico","genre":"sertanejo"},
  {"id":"sertanejo_hibrido_pop","name":"Sertanejo Pop Híbrido","genre":"sertanejo"},
  {"id":"sertanejo_trap","name":"Sertanejo Trap","genre":"sertanejo"},
  {"id":"sertanejo_lofi","name":"Sertanejo Lo-fi","genre":"sertanejo"},
  {"id":"sertanejo_dance","name":"Sertanejo Dance","genre":"sertanejo"},
  {"id":"sertanejo_raiz_moderno","name":"Raiz Modernizado","genre":"sertanejo"},
  {"id":"sertanejo_de_bar","name":"Sertanejo de Bar","genre":"sertanejo"},
  {"id":"sertanejo_de_churrasco","name":"Sertanejo de Churrasco","genre":"sertanejo"},
  {"id":"sertanejo_de_paredao","name":"Sertanejo de Paredão","genre":"sertanejo"},
  {"id":"sertanejo_pagonejo","name":"Pagonejo","genre":"sertanejo"},

  {"id":"samba_de_raiz","name":"Samba de Raiz","genre":"samba"},
  {"id":"samba_enredo","name":"Samba Enredo","genre":"samba"},
  {"id":"pagode_90","name":"Pagode 90","genre":"samba"},
  {"id":"pagode_romantico","name":"Pagode Romântico","genre":"samba"},
  {"id":"pagode_moderno","name":"Pagode Moderno","genre":"samba"},
  {"id":"samba_rock","name":"Samba Rock","genre":"samba"},
  {"id":"samba_reggae","name":"Samba Reggae","genre":"samba"},
  {"id":"samba_funk","name":"Samba Funk","genre":"samba"},
  {"id":"partido_alto","name":"Partido Alto","genre":"samba"},
  {"id":"samba_choro","name":"Samba Choro","genre":"samba"},
  {"id":"pagode_baiano","name":"Pagode Baiano","genre":"samba"},
  {"id":"pagodao","name":"Pagodão","genre":"samba"},
  {"id":"swingueira","name":"Swingueira","genre":"samba"},
  {"id":"samba_pop","name":"Samba Pop","genre":"samba"},
  {"id":"samba_acustico","name":"Samba Acústico","genre":"samba"},
  {"id":"samba_lounge","name":"Samba Lounge","genre":"samba"},
  {"id":"samba_experimental","name":"Samba Experimental","genre":"samba"},
  {"id":"samba_trap","name":"Samba Trap","genre":"samba"},
  {"id":"samba_lofi","name":"Samba Lo-fi","genre":"samba"},
  {"id":"samba_de_roda","name":"Samba de Roda","genre":"samba"},

  {"id":"mpb_classica","name":"MPB Clássica","genre":"mpb"},
  {"id":"mpb_contemporanea","name":"MPB Contemporânea","genre":"mpb"},
  {"id":"mpb_pop","name":"MPB Pop","genre":"mpb"},
  {"id":"mpb_acustica","name":"MPB Acústica","genre":"mpb"},
  {"id":"mpb_jazz","name":"MPB Jazz","genre":"mpb"},
  {"id":"mpb_experimental","name":"MPB Experimental","genre":"mpb"},
  {"id":"mpb_lofi","name":"MPB Lo-fi","genre":"mpb"},
  {"id":"mpb_eletronica","name":"MPB Eletrônica","genre":"mpb"},
  {"id":"mpb_indie","name":"MPB Indie","genre":"mpb"},
  {"id":"mpb_poetica","name":"MPB Poética","genre":"mpb"},
  {"id":"mpb_romantica","name":"MPB Romântica","genre":"mpb"},
  {"id":"mpb_intimista","name":"MPB Intimista","genre":"mpb"},
  {"id":"mpb_orquestral","name":"MPB Orquestral","genre":"mpb"},
  {"id":"mpb_fusion","name":"MPB Fusion","genre":"mpb"},
  {"id":"mpb_cancao","name":"MPB Canção","genre":"mpb"},

  {"id":"bossa_nova_classica","name":"Bossa Nova Clássica","genre":"bossa_nova"},
  {"id":"bossa_jazz","name":"Bossa Jazz","genre":"bossa_nova"},
  {"id":"bossa_moderna","name":"Bossa Moderna","genre":"bossa_nova"},
  {"id":"bossa_lounge","name":"Bossa Lounge","genre":"bossa_nova"},
  {"id":"bossa_lofi","name":"Bossa Lo-fi","genre":"bossa_nova"},
  {"id":"bossa_chill","name":"Bossa Chill","genre":"bossa_nova"},
  {"id":"bossa_instrumental","name":"Bossa Instrumental","genre":"bossa_nova"},
  {"id":"bossa_pop","name":"Bossa Pop","genre":"bossa_nova"},

  {"id":"forro_pe_de_serra","name":"Forró Pé de Serra","genre":"forro"},
  {"id":"forro_universitario","name":"Forró Universitário","genre":"forro"},
  {"id":"forro_eletronico","name":"Forró Eletrônico","genre":"forro"},
  {"id":"forro_romantico","name":"Forró Romântico","genre":"forro"},
  {"id":"forro_vaquejada","name":"Forró de Vaquejada","genre":"forro"},
  {"id":"xote","name":"Xote","genre":"forro"},
  {"id":"baiao","name":"Baião","genre":"forro"},
  {"id":"arrasta_pe","name":"Arrasta Pé","genre":"forro"},
  {"id":"piseiro","name":"Piseiro","genre":"forro"},
  {"id":"forro_arrocha","name":"Forró Arrocha","genre":"forro"},
  {"id":"forro_pop","name":"Forró Pop","genre":"forro"},
  {"id":"forro_lofi","name":"Forró Lo-fi","genre":"forro"},
  {"id":"forro_trap","name":"Forró Trap","genre":"forro"},
  {"id":"forro_indie","name":"Forró Indie","genre":"forro"},

  {"id":"funk_carioca","name":"Funk Carioca","genre":"funk"},
  {"id":"funk_melody","name":"Funk Melody","genre":"funk"},
  {"id":"funk_ostentacao","name":"Funk Ostentação","genre":"funk"},
  {"id":"funk_proibidao","name":"Funk Proibidão","genre":"funk"},
  {"id":"funk_consciente","name":"Funk Consciente","genre":"funk"},
  {"id":"funk_mandelao","name":"Funk Mandelão","genre":"funk"},
  {"id":"funk_automotivo","name":"Funk Automotivo","genre":"funk"},
  {"id":"funk_brega","name":"Funk Brega","genre":"funk"},
  {"id":"funk_150bpm","name":"Funk 150 BPM","genre":"funk"},
  {"id":"funk_130bpm","name":"Funk 130 BPM","genre":"funk"},
  {"id":"funk_pop","name":"Funk Pop","genre":"funk"},
  {"id":"funk_trap","name":"Funk Trap","genre":"funk"},
  {"id":"funk_lofi","name":"Funk Lo-fi","genre":"funk"},
  {"id":"funk_dance","name":"Funk Dance","genre":"funk"},
  {"id":"funk_paredao","name":"Funk Paredão","genre":"funk"},
  {"id":"funk_rave","name":"Funk Rave","genre":"funk"},

  {"id":"arrocha","name":"Arrocha","genre":"arrocha"},
  {"id":"arrocha_romantico","name":"Arrocha Romântico","genre":"arrocha"},
  {"id":"arrocha_sofrencia","name":"Arrocha Sofrência","genre":"arrocha"},
  {"id":"arrocha_pop","name":"Arrocha Pop","genre":"arrocha"},
  {"id":"arrocha_acustico","name":"Arrocha Acústico","genre":"arrocha"},
  {"id":"arrocha_trap","name":"Arrocha Trap","genre":"arrocha"},
  {"id":"brega","name":"Brega","genre":"brega"},
  {"id":"brega_romantico","name":"Brega Romântico","genre":"brega"},
  {"id":"brega_pop","name":"Brega Pop","genre":"brega"},
  {"id":"tecnobrega","name":"Tecnobrega","genre":"brega"},
  {"id":"brega_funk","name":"Brega Funk","genre":"brega"},
  {"id":"brega_calypso","name":"Brega Calypso","genre":"brega"},

  {"id":"axe_classico","name":"Axé Clássico","genre":"axe"},
  {"id":"axe_pop","name":"Axé Pop","genre":"axe"},
  {"id":"axe_eletronico","name":"Axé Eletrônico","genre":"axe"},
  {"id":"axe_carnaval","name":"Axé Carnaval","genre":"axe"},
  {"id":"axe_pagode","name":"Axé Pagode","genre":"axe"},

  {"id":"rap_consciente","name":"Rap Consciente","genre":"rap"},
  {"id":"rap_underground","name":"Rap Underground","genre":"rap"},
  {"id":"rap_boom_bap","name":"Boom Bap BR","genre":"rap"},
  {"id":"trap_br","name":"Trap BR","genre":"rap"},
  {"id":"trap_funk","name":"Trap Funk","genre":"rap"},
  {"id":"trap_romantico","name":"Trap Romântico","genre":"rap"},
  {"id":"drill_br","name":"Drill BR","genre":"rap"},
  {"id":"rap_melodico","name":"Rap Melódico","genre":"rap"},

  {"id":"choro","name":"Choro","genre":"instrumental"},
  {"id":"chorinho","name":"Chorinho","genre":"instrumental"},
  {"id":"choro_moderno","name":"Choro Moderno","genre":"instrumental"},
  {"id":"instrumental_br","name":"Instrumental Brasileiro","genre":"instrumental"},

  {"id":"frevo","name":"Frevo","genre":"regional"},
  {"id":"maracatu","name":"Maracatu","genre":"regional"},
  {"id":"ciranda","name":"Ciranda","genre":"regional"},
  {"id":"coco","name":"Coco","genre":"regional"},
  {"id":"embolada","name":"Embolada","genre":"regional"},
  {"id":"carimbo","name":"Carimbó","genre":"regional"},
  {"id":"lambada","name":"Lambada","genre":"regional"},
  {"id":"calypso","name":"Calypso","genre":"regional"},
  {"id":"guitarrada","name":"Guitarrada","genre":"regional"},
  {"id":"boi_bumba","name":"Boi Bumbá","genre":"regional"},
  {"id":"toada","name":"Toada","genre":"regional"},
  {"id":"tecnomelody","name":"Tecnobrega Melody","genre":"regional"},

  {"id":"rock_nacional","name":"Rock Nacional","genre":"rock"},
  {"id":"rock_pop_br","name":"Rock Pop BR","genre":"rock"},
  {"id":"rock_alt_br","name":"Rock Alternativo BR","genre":"rock"},
  {"id":"indie_br","name":"Indie BR","genre":"rock"},
  {"id":"punk_br","name":"Punk BR","genre":"rock"},
  {"id":"grunge_br","name":"Grunge BR","genre":"rock"},

  {"id":"gospel_worship","name":"Worship","genre":"gospel"},
  {"id":"gospel_pentecostal","name":"Pentecostal","genre":"gospel"},
  {"id":"gospel_pop","name":"Gospel Pop","genre":"gospel"},
  {"id":"gospel_sertanejo","name":"Gospel Sertanejo","genre":"gospel"},

  {"id":"lofi_br","name":"Lo-fi Brasileiro","genre":"lofi"},
  {"id":"lofi_samba","name":"Lo-fi Samba","genre":"lofi"},
  {"id":"lofi_bossa","name":"Lo-fi Bossa","genre":"lofi"}
]';

        $data = json_decode($json, true);
        
        $genreMapping = [
            'sertanejo' => 'Sertanejo',
            'samba' => 'Samba',
            'mpb' => 'MPB',
            'bossa_nova' => 'Bossa Nova',
            'forro' => 'Forró',
            'funk' => 'Funk',
            'arrocha' => 'Arrocha',
            'brega' => 'Brega',
            'axe' => 'Axé',
            'rap' => 'Rap',
            'instrumental' => 'Instrumental',
            'regional' => 'Regional',
            'rock' => 'Rock',
            'gospel' => 'Gospel',
            'lofi' => 'Lo-fi',
        ];

        foreach ($data as $item) {
            $parentName = $genreMapping[$item['genre']] ?? Str::title(str_replace('_', ' ', $item['genre']));
            $parentSlug = Str::slug($parentName);
            
            // Encontrar ou criar o pai usando o SLUG como chave única
            $parent = MusicCategory::updateOrCreate(
                ['slug' => $parentSlug],
                [
                    'name' => $parentName,
                    'parent_id' => null,
                    'level' => 0,
                    'is_system' => true,
                    'is_active' => true,
                ]
            );

            // Encontrar ou criar o filho usando o SLUG como chave única
            $childSlug = Str::slug($item['name']);
            MusicCategory::updateOrCreate(
                ['slug' => $childSlug],
                [
                    'name' => $item['name'],
                    'parent_id' => $parent->id,
                    'level' => 1,
                    'is_system' => true,
                    'is_active' => true,
                ]
            );
            
            // Garantir que o pai tenha flag de subgêneros
            if (!$parent->has_subgenres) {
                $parent->update(['has_subgenres' => true]);
            }
        }

        $this->command->info("Categorias customizadas inseridas e sincronizadas via slug com sucesso!");
    }
}
