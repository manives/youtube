<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

return new class extends Migration
{
    /**
     * Map of ID => Corrected Portuguese / Cleaned Name
     */
    protected array $updates = [
        // MPB e subgêneros
        1096 => 'MPB',
        2160 => 'MPB Clássica',
        2161 => 'MPB Contemporânea',
        2162 => 'MPB Pop',
        2163 => 'MPB Acústica',
        2164 => 'MPB Jazz',
        2165 => 'MPB Experimental',
        2166 => 'MPB Lo-Fi',
        2167 => 'MPB Eletrônica',
        2168 => 'MPB Indie',
        2169 => 'MPB Poética',
        2170 => 'MPB Romântica',
        2171 => 'MPB Intimista',
        2172 => 'MPB Orquestral',
        2173 => 'MPB Fusion',
        2174 => 'MPB Canção',

        // Siglas e métricas
        1957 => 'Funk de BH',
        2193 => 'Funk 150 BPM',
        2194 => 'Funk 130 BPM',

        // Hifenização de gêneros tradicionais brasileiros
        2186 => 'Arrasta-Pé',
        2226 => 'Boi-Bumbá',
        1437 => 'Samba-Enredo',
        1436 => 'Samba-Choro',
        1441 => 'Samba-Reggae',
        1442 => 'Samba-Rock',
        2183 => 'Forró Pé-de-Serra',

        // Adequação Ortográfica de Termos Hispânicos
        731 => 'Gênero Chico',
        732 => 'Gênero Grande',
        201 => 'Bolero Espanhol',
        271 => 'Canção Melódica',
        2099 => 'Salsa Romântica',
        1904 => 'Cumbia Amazônica',
        1909 => 'Cumbia Nortenha Mexicana',
        1913 => 'Cumbia Salvadorenha',
        1201 => 'Nova Canção',
        2040 => 'Nova Canção Chilena',
        2041 => 'Nova Canção Espanhola',
        2092 => 'Rock Urbano (Espanhol)',

        // Limpeza de anotações e parênteses em inglês
        31 => 'Afrobeat',
        32 => 'Afrobeats',
        90 => 'Asian Rock',
        154 => 'Beat Rock',
        200 => 'Bolero Cubano',
        278 => 'Canto Degli Alpini',
        286 => 'Canção Napolitana',
        718 => 'Guaracha Cubana',
        719 => 'Guaracha EDM',
        803 => 'Hyper Techno',
        805 => 'Hypertechno',
        857 => 'Jerk',
        858 => 'Jerk Rap',
        883 => 'Kabarett',
        900 => 'Kaseko',
        901 => 'Kasékò (Guiana Francesa)',
        1161 => 'New Jazz',
        1269 => 'Rare Phonk',
        1291 => 'Polca Crioula',
        1292 => 'Polifonia Occitana',
        1328 => 'Psicodelia Oculta Italiana',
        1398 => 'Rumba de Salão',
        1641 => 'Tearout',
        1796 => 'Western',
        2088 => 'Rock Andino',
        2095 => 'Rumba Cubana',
        2121 => 'Trap Latino',
        2129 => 'Zarzuela Barroca',

        // Siglas internacionais eletrônicas em caixa alta
        551 => 'EDM',
        1919 => 'Darkcore EDM',
        1984 => 'Glitch Hop EDM',
        2120 => 'Trap EDM',
        810 => 'IDM',
        549 => 'EBM',
        1735 => 'UK Drill',
        1736 => 'UK Funky',
        1737 => 'UK Garage',
        1738 => 'UK Hardcore',
        1739 => 'UK Jackin',
        1740 => 'UK Street Soul',
        1751 => 'US Power Metal',

        // Nomes consagrados em português
        328 => 'Música Infantil',
        366 => 'Música Clássica',
        560 => 'Música Eletrônica',
    ];

    /**
     * Map of ID => Previous Name for Rollback
     */
    protected array $reverts = [
        1096 => 'Mpb',
        2160 => 'Mpb Clássica',
        2161 => 'Mpb Contemporânea',
        2162 => 'Mpb Pop',
        2163 => 'Mpb Acústica',
        2164 => 'Mpb Jazz',
        2165 => 'Mpb Experimental',
        2166 => 'Mpb Lo-Fi',
        2167 => 'Mpb Eletrônica',
        2168 => 'Mpb Indie',
        2169 => 'Mpb Poética',
        2170 => 'Mpb Romântica',
        2171 => 'Mpb Intimista',
        2172 => 'Mpb Orquestral',
        2173 => 'Mpb Fusion',
        2174 => 'Mpb Canção',
        1957 => 'Funk de Bh',
        2193 => 'Funk 150 Bpm',
        2194 => 'Funk 130 Bpm',
        2186 => 'Arrasta Pé',
        2226 => 'Boi Bumbá',
        1437 => 'Samba Enredo',
        1436 => 'Samba Choro',
        1441 => 'Samba Reggae',
        1442 => 'Samba Rock',
        2183 => 'Forró Pé de Serra',
        731 => 'Género Chico',
        732 => 'Género Grande',
        201 => 'Bolero Español',
        271 => 'Canción Melódica',
        2099 => 'Salsa Romántica',
        1904 => 'Cumbia Amazónica',
        1909 => 'Cumbia Norteña Mexicana',
        1913 => 'Cumbia Salvadoreña',
        1201 => 'Nueva Canción',
        2040 => 'Nueva Canción Chilena',
        2041 => 'Nueva Canción Española',
        2092 => 'Rock Urbano (Español)',
        31 => 'Afrobeat (Funk/Soul + West African Sounds)',
        32 => 'Afrobeats (West African Urban/Pop Music)',
        90 => 'Asian Rock (Pluggnb Subgenre - Not Rock From Asia)',
        154 => 'Beat Rock (Japanese 1980S Genre)',
        200 => 'Bolero (Cuban Song)',
        278 => 'Canto Degli Alpini (Alpini Song)',
        286 => 'Canzone Napoletana (Neapolitan Song)',
        718 => 'Guaracha (Cuban)',
        719 => 'Guaracha Edm (Colombian Electronic Genre)',
        803 => 'Hyper Techno (Italo-Japanese 1990S Genre)',
        805 => 'Hypertechno (2020S Genre)',
        857 => 'Jerk (2020S)',
        858 => 'Jerk Rap (2000S)',
        883 => 'Kabarett (German Political Satire)',
        900 => 'Kaseko (Suriname)',
        901 => 'Kasékò (Guiana)',
        1161 => 'New Jazz (Trap Subgenre)',
        1269 => 'Phonk (Older Style, A.k.a. Rare Phonk)',
        1291 => 'Polca Criolla (Peruvian Polka)',
        1292 => 'Polifonia Occitana (Pyrenean Polyphonic Singing)',
        1328 => 'Psichedelia Occulta Italiana (Italian Occult Psychedelia)',
        1398 => 'Rhumba (Us "Ballroom Rumba")',
        1641 => 'Tearout (Older Dubstep Subgenre)',
        1796 => 'Western (Cowboy/Western Country)',
        2088 => 'Rock Andino (Andean Rock)',
        2095 => 'Rumba Cubana (Cuban Rumba)',
        2121 => 'Trap Latino (Latin Trap)',
        2129 => 'Zarzuela Barroca (Baroque Zarzuela)',
        551 => 'Edm',
        1919 => 'Darkcore Edm',
        1984 => 'Glitch Hop Edm',
        2120 => 'Trap Edm',
        810 => 'Idm',
        549 => 'Ebm',
        1735 => 'Uk Drill',
        1736 => 'Uk Funky',
        1737 => 'Uk Garage',
        1738 => 'Uk Hardcore',
        1739 => 'Uk Jackin',
        1740 => 'Uk Street Soul',
        1751 => 'Us Power Metal',
        328 => 'Children\'s Music',
        366 => 'Classical',
        560 => 'Electronic',
    ];

    /**
     * Run the migrations.
     */
    public function up(): void
    {
        foreach ($this->updates as $id => $name) {
            $slug = Str::slug($name);
            DB::table('music_categories')
                ->where('id', $id)
                ->update([
                    'name' => $name,
                    'slug' => $slug,
                    'updated_at' => now(),
                ]);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        foreach ($this->reverts as $id => $name) {
            $slug = Str::slug($name);
            DB::table('music_categories')
                ->where('id', $id)
                ->update([
                    'name' => $name,
                    'slug' => $slug,
                    'updated_at' => now(),
                ]);
        }
    }
};
