<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class PromotionCampaign extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'promotion_campaigns';

    public const URL_FORBIDDEN_MESSAGE = 'Não é permitido adicionar URLs na mensagem, pois a única URL permitida é a URL da campanha, que será concatenada automaticamente à mensagem.';

    protected $fillable = [
        'owner_type',
        'owner_id',
        'title',
        'target_type',
        'campaign_type',  // vitrine | song | promoter | genres
        'target_id',
        'featured_song_id',
        'genre_ids',
        'destination',
        'campaign_code',
        'public_url',
        'share_message',
        'generated_art_url',
        'status',
        'views_count',
        'plays_count',
        'leads_count',
        'licenses_count',
    ];

    /**
     * Detecta se um texto contém qualquer URL, domínio ou padrão que remeta a um link.
     */
    public static function containsUrl(?string $text): bool
    {
        if ($text === null || trim($text) === '') {
            return false;
        }

        // 1. Protocolos explícitos (http://, https://, ftp://, mailto:, tel:, //dominio.tld)
        if (preg_match('/(?:https?|ftps?)\s*:\s*\/\/|\b(?:mailto|tel)\s*:|(?:^|[\s([{"\'<>])\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+/i', $text)) {
            return true;
        }

        // 2. Prefixos www. (inclusive com espaços como "www . site")
        if (preg_match('/(?:^|[\s([{"\'<>])www\s*\.\s*[a-z0-9-]+/i', $text)) {
            return true;
        }

        // 3. Endereços localhost com porta/caminho ou IPv4
        if (preg_match('/\blocalhost(?::\d{2,5}|\/\S*)|\b(?:\d{1,3}\.){3}\d{1,3}\b/i', $text)) {
            return true;
        }

        // 4. Qualquer domínio seguido de barra (ex.: exemplo.xyz/caminho)
        if (preg_match('/(?:^|[\s([{"\'<>@])(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}\/\S*/i', $text)) {
            return true;
        }

        // 5. Encurtadores e domínios populares de 2 letras (ex.: bit.ly, wa.me, t.me, youtu.be, linktr.ee)
        if (preg_match('/(?:^|[\s([{"\'<>@])(?:(?:bit|ow|cutt|short|rebrand|tiny|rb)\.(?:ly|gy|cc|url)|(?:wa|t|fb)\.me|youtu\.be|goo\.gl|linktr\.ee|instagr\.am|is\.gd|spoti\.fi|lnkd\.in|amzn\.to|shorturl\.at|x\.com)(?=$|[\s)\].,!?;:"\'<>\/?#])/i', $text)) {
            return true;
        }

        // 6. Domínios com TLDs comuns sem espaços ao redor do ponto (ex.: site.com, compositor.top, meusite.com.br)
        $tlds = 'com|net|org|gov|edu|br|top|io|app|dev|co|tv|info|biz|xyz|online|site|store|shop|music|fm|ai|gg|page|link|live|club|vip|pro|art|blog|digital|tech|cloud|local|bio|social|click|promo|band|show|studio|media|video|audio|news|world|space|one|pt|uk|es|fr|de|mx|ar|cl|ca|au|us|eu|cc|ws|vc|sh';
        if (preg_match('/(?:^|[\s([{"\'<>@])[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.(?:' . $tlds . ')(?:\.[a-z]{2})?(?=$|[\s)\].,!?;:"\'<>\/?#])/i', $text)) {
            return true;
        }

        // 7. Tentativas ofuscadas com espaço antes do ponto (ex.: "meusite . com", "bit . ly", "compositor . top")
        $obfuscatedTlds = 'com|net|org|gov|edu|br|top|io|app|dev|co|tv|info|biz|xyz|online|site|store|shop|music|fm|ai|gg|page|link|live|club|vip|pro|bio|social|click|local|ly|me|be|ee|gl|pt|uk|es|us';
        if (preg_match('/(?:^|[\s([{"\'<>@])[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\s+\.\s*(?:' . $obfuscatedTlds . ')(?:\s*\.\s*[a-z]{2})?(?=$|[\s)\].,!?;:"\'<>\/?#])/i', $text)) {
            return true;
        }

        return false;
    }

    protected $casts = [
        'genre_ids' => 'array',
    ];

    protected $appends = [
        'genres',
    ];

    /**
     * Retorna a coleção de gêneros vinculados à campanha (caso campaign_type seja genres).
     */
    public function getGenresAttribute()
    {
        if (empty($this->genre_ids)) {
            return collect();
        }
        return MusicCategory::whereIn('id', (array) $this->genre_ids)->get(['id', 'name', 'slug', 'color']);
    }



    /**
     * Relacionamento com o usuário dono da campanha (Compositor ou Promoter).
     */
    public function owner()
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    /**
     * Regra Fundamental: Relacionamento para UMA ÚNICA MÚSICA em destaque.
     */
    public function featuredSong()
    {
        return $this->belongsTo(MusicTrack::class, 'featured_song_id');
    }

    /**
     * Histórico de artes geradas para esta campanha.
     */
    public function arts()
    {
        return $this->hasMany(CampaignArt::class, 'campaign_id')->orderBy('created_at', 'desc');
    }

    /**
     * Eventos de telemetria e conversão atribuídos à campanha.
     */
    public function events()
    {
        return $this->hasMany(CampaignEvent::class, 'campaign_id');
    }

    /**
     * Gera um código alfanumérico curto e único para a campanha (ex: 8F73K2).
     */
    public static function generateUniqueCode(int $length = 6): string
    {
        do {
            $code = strtoupper(Str::random($length));
            // Substituir caracteres potencialmente confusos por letras/números claros
            $code = strtr($code, ['0' => 'A', 'O' => 'B', 'I' => 'C', '1' => 'D', 'L' => 'E']);
        } while (static::where('campaign_code', $code)->exists());

        return $code;
    }

    /**
     * Acessor para garantir sempre a URL no formato elegante /p/{slug}/{code}.
     */
    public function getPublicUrlAttribute($value)
    {
        if (!empty($value)) {
            return preg_replace('/(\/p\/[^\/?#]+)\?c=([A-Z0-9]+)/i', '$1/$2', $value);
        }
        if (!empty($this->campaign_code)) {
            $slug = $this->owner?->composerLandpage?->slug ?: $this->owner?->slug;
            if ($slug) {
                return static::buildPublicUrl($slug, $this->campaign_code);
            }
        }
        return $value;
    }

    /**
     * Constrói a URL pública oficial seguindo o formato elegante sem querystring:
     * https://compositor.top/p/{slug_publico}/{campaign_code}
     */
    public static function buildPublicUrl(string $slug, string $code): string
    {
        try {
            $baseUrl = config('app.url', 'https://compositor.top');
        } catch (\Throwable $e) {
            $baseUrl = 'https://compositor.top';
        }
        $baseUrl = rtrim($baseUrl ?: 'https://compositor.top', '/');
        return "{$baseUrl}/p/{$slug}/{$code}";
    }
}
