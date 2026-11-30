<?php

namespace App\Services;

use Illuminate\Validation\ValidationException;

class SocialPlatformService
{
    /**
     * Lista completa de todas as plataformas / redes sociais suportadas pela Zernio.
     * Inclui metadados, regras de validação e construtores de URL.
     */
    public static function getSupportedPlatforms(): array
    {
        return [
            'instagram' => [
                'id'            => 'instagram',
                'name'          => 'Instagram',
                'icon'          => 'fab fa-instagram',
                'color'         => 'from-pink-500 via-purple-500 to-orange-400',
                'textColor'     => 'text-pink-600',
                'bgColor'       => 'bg-pink-50',
                'borderColor'   => 'border-pink-200',
                'prefix'        => '@',
                'placeholder'   => '@seuperfil',
                'desc'          => 'Marcação em Reels, Feed e Stories oficiais',
                'url_template'  => 'https://www.instagram.com/{handle}',
                'rules_desc'    => '1 a 30 caracteres (letras, números, pontos e underlines). Não pode terminar em ponto nem ter pontos consecutivos.',
                'is_primary'    => true,
            ],
            'tiktok' => [
                'id'            => 'tiktok',
                'name'          => 'TikTok',
                'icon'          => 'fab fa-tiktok',
                'color'         => 'from-neutral-900 to-neutral-700',
                'textColor'     => 'text-neutral-900',
                'bgColor'       => 'bg-neutral-100',
                'borderColor'   => 'border-neutral-200',
                'prefix'        => '@',
                'placeholder'   => '@seuperfil',
                'desc'          => 'Vídeos curtos e áudios virais de suas composições',
                'url_template'  => 'https://www.tiktok.com/@{handle}',
                'rules_desc'    => '2 a 24 caracteres (letras, números, pontos e underlines). Não pode terminar em ponto.',
                'is_primary'    => true,
            ],
            'youtube' => [
                'id'            => 'youtube',
                'name'          => 'YouTube',
                'icon'          => 'fab fa-youtube',
                'color'         => 'from-red-600 to-red-500',
                'textColor'     => 'text-red-600',
                'bgColor'       => 'bg-red-50',
                'borderColor'   => 'border-red-200',
                'prefix'        => '@',
                'placeholder'   => '@seucanal',
                'desc'          => 'Divulgação em Shorts, clipes e descrições de lançamentos',
                'url_template'  => 'https://www.youtube.com/@{handle}',
                'rules_desc'    => '3 a 30 caracteres (letras, números, pontos, hífens e underlines).',
                'is_primary'    => true,
            ],
            'twitter' => [
                'id'            => 'twitter',
                'aliases'       => ['x'],
                'name'          => 'X (Twitter)',
                'icon'          => 'fab fa-x-twitter',
                'color'         => 'from-slate-900 to-slate-800',
                'textColor'     => 'text-slate-900',
                'bgColor'       => 'bg-slate-100',
                'borderColor'   => 'border-slate-200',
                'prefix'        => '@',
                'placeholder'   => '@seuperfil',
                'desc'          => 'Anúncios e threads em tempo real sobre seus hits',
                'url_template'  => 'https://x.com/{handle}',
                'rules_desc'    => '1 a 15 caracteres (apenas letras, números e underlines; sem pontos ou traços).',
                'is_primary'    => true,
            ],
            'facebook' => [
                'id'            => 'facebook',
                'name'          => 'Facebook',
                'icon'          => 'fab fa-facebook-f',
                'color'         => 'from-blue-600 to-blue-500',
                'textColor'     => 'text-blue-600',
                'bgColor'       => 'bg-blue-50',
                'borderColor'   => 'border-blue-200',
                'prefix'        => '',
                'placeholder'   => 'seuperfil ou @pagina',
                'desc'          => 'Páginas e perfis oficiais com links diretos',
                'url_template'  => 'https://www.facebook.com/{handle}',
                'rules_desc'    => '5 a 50 caracteres (letras, números e pontos; sem pontos consecutivos).',
                'is_primary'    => true,
            ],
            'threads' => [
                'id'            => 'threads',
                'name'          => 'Threads',
                'icon'          => 'fab fa-threads',
                'color'         => 'from-neutral-900 to-black',
                'textColor'     => 'text-neutral-900',
                'bgColor'       => 'bg-neutral-100',
                'borderColor'   => 'border-neutral-200',
                'prefix'        => '@',
                'placeholder'   => '@seuperfil',
                'desc'          => 'Discussões e novidades da comunidade musical',
                'url_template'  => 'https://www.threads.net/@{handle}',
                'rules_desc'    => '1 a 30 caracteres (letras, números, pontos e underlines).',
                'is_primary'    => true,
            ],
            'linkedin' => [
                'id'            => 'linkedin',
                'name'          => 'LinkedIn',
                'icon'          => 'fab fa-linkedin-in',
                'color'         => 'from-blue-700 to-blue-600',
                'textColor'     => 'text-blue-700',
                'bgColor'       => 'bg-blue-50',
                'borderColor'   => 'border-blue-200',
                'prefix'        => '',
                'placeholder'   => 'in/seuperfil ou seuperfil',
                'desc'          => 'Posicionamento profissional no mercado da música',
                'url_template'  => 'https://www.linkedin.com/in/{handle}',
                'rules_desc'    => '3 a 100 caracteres (letras, números, hífens e barras).',
                'is_primary'    => false,
            ],
            'pinterest' => [
                'id'            => 'pinterest',
                'name'          => 'Pinterest',
                'icon'          => 'fab fa-pinterest-p',
                'color'         => 'from-red-700 to-red-600',
                'textColor'     => 'text-red-700',
                'bgColor'       => 'bg-red-50',
                'borderColor'   => 'border-red-200',
                'prefix'        => '@',
                'placeholder'   => '@seuperfil',
                'desc'          => 'Pins visuais de capas, encartes e artes de divulgação',
                'url_template'  => 'https://www.pinterest.com/{handle}',
                'rules_desc'    => '3 a 30 caracteres (letras, números e underlines).',
                'is_primary'    => false,
            ],
            'bluesky' => [
                'id'            => 'bluesky',
                'name'          => 'Bluesky',
                'icon'          => 'fab fa-bluesky',
                'color'         => 'from-sky-500 to-blue-500',
                'textColor'     => 'text-sky-600',
                'bgColor'       => 'bg-sky-50',
                'borderColor'   => 'border-sky-200',
                'prefix'        => '@',
                'placeholder'   => '@seuperfil.bsky.social',
                'desc'          => 'Rede aberta descentralizada para engajamento dos fãs',
                'url_template'  => 'https://bsky.app/profile/{handle}',
                'rules_desc'    => 'Handle no formato seuperfil.bsky.social ou domínio próprio.',
                'is_primary'    => false,
            ],
            'reddit' => [
                'id'            => 'reddit',
                'name'          => 'Reddit',
                'icon'          => 'fab fa-reddit-alien',
                'color'         => 'from-orange-600 to-red-600',
                'textColor'     => 'text-orange-600',
                'bgColor'       => 'bg-orange-50',
                'borderColor'   => 'border-orange-200',
                'prefix'        => 'u/',
                'placeholder'   => 'u/seuperfil',
                'desc'          => 'Comunidades, subreddits de música e debates de composição',
                'url_template'  => 'https://www.reddit.com/user/{handle}',
                'rules_desc'    => '3 a 20 caracteres (letras, números, hífens e underlines).',
                'is_primary'    => false,
            ],
            'snapchat' => [
                'id'            => 'snapchat',
                'name'          => 'Snapchat',
                'icon'          => 'fab fa-snapchat',
                'color'         => 'from-yellow-400 to-amber-500',
                'textColor'     => 'text-yellow-600',
                'bgColor'       => 'bg-yellow-50',
                'borderColor'   => 'border-yellow-200',
                'prefix'        => '@',
                'placeholder'   => '@seuperfil',
                'desc'          => 'Stories e Spotlight para público jovem',
                'url_template'  => 'https://www.snapchat.com/add/{handle}',
                'rules_desc'    => '3 a 15 caracteres (começa com letra; permite números, pontos e hífens).',
                'is_primary'    => false,
            ],
            'googlebusiness' => [
                'id'            => 'googlebusiness',
                'name'          => 'Google Business Profile',
                'icon'          => 'fab fa-google',
                'color'         => 'from-blue-600 to-emerald-600',
                'textColor'     => 'text-blue-600',
                'bgColor'       => 'bg-blue-50',
                'borderColor'   => 'border-blue-200',
                'prefix'        => '',
                'placeholder'   => 'Nome da Empresa ou Link do Perfil',
                'desc'          => 'Atualizações, ficha de artista ou estúdio no Google',
                'url_template'  => 'https://www.google.com/search?q={handle}',
                'rules_desc'    => 'Nome do perfil comercial ou URL no Google (mínimo 3 caracteres).',
                'is_primary'    => false,
            ],
            'telegram' => [
                'id'            => 'telegram',
                'name'          => 'Telegram',
                'icon'          => 'fab fa-telegram-plane',
                'color'         => 'from-sky-400 to-blue-500',
                'textColor'     => 'text-sky-500',
                'bgColor'       => 'bg-sky-50',
                'borderColor'   => 'border-sky-200',
                'prefix'        => '@',
                'placeholder'   => '@seucanal ou @seuperfil',
                'desc'          => 'Canal ou grupo de lançamentos exclusivos',
                'url_template'  => 'https://t.me/{handle}',
                'rules_desc'    => '5 a 32 caracteres (letras, números e underlines; começa com letra).',
                'is_primary'    => false,
            ],
            'discord' => [
                'id'            => 'discord',
                'name'          => 'Discord',
                'icon'          => 'fab fa-discord',
                'color'         => 'from-indigo-600 to-indigo-500',
                'textColor'     => 'text-indigo-600',
                'bgColor'       => 'bg-indigo-50',
                'borderColor'   => 'border-indigo-200',
                'prefix'        => '@',
                'placeholder'   => '@seuperfil ou servidor',
                'desc'          => 'Comunidade privada de compositores e produtores',
                'url_template'  => 'https://discord.com/users/{handle}',
                'rules_desc'    => '2 a 32 caracteres minúsculos, números, pontos e underlines.',
                'is_primary'    => false,
            ],
        ];
    }

    /**
     * Normaliza a chave da plataforma (ex: 'x' -> 'twitter').
     */
    public static function normalizePlatformKey(string $key): string
    {
        $k = strtolower(trim($key));
        if ($k === 'x') {
            return 'twitter';
        }
        if ($k === 'google_business' || $k === 'google-business' || $k === 'gmb') {
            return 'googlebusiness';
        }
        return $k;
    }

    /**
     * Limpa o texto informado e extrai o handle limpo, mesmo se o usuário tiver colado uma URL completa.
     */
    public static function extractCleanHandle(string $platform, ?string $input): string
    {
        if ($input === null) {
            return '';
        }

        $str = trim($input);
        if ($str === '') {
            return '';
        }

        // Se o usuário colou uma URL completa (ex: https://instagram.com/nethonecarvalho/ ou https://www.tiktok.com/@nethone)
        if (preg_match('#^https?://#i', $str) || preg_match('#^(www\.)?(instagram|tiktok|facebook|twitter|x|youtube|threads|linkedin|pinterest|bsky|reddit|snapchat|t\.me|discord)\.(com|net|app|org|me)#i', $str)) {
            // Remove querystring e fragmento
            $parsed = parse_url($str, PHP_URL_PATH);
            if ($parsed) {
                $segments = array_values(array_filter(explode('/', trim($parsed, '/'))));
                if (!empty($segments)) {
                    $last = end($segments);
                    // No caso do LinkedIn: in/usuario
                    if (count($segments) >= 2 && $segments[0] === 'in') {
                        $str = $segments[1];
                    } elseif ($segments[0] === 'user' || $segments[0] === 'add' || $segments[0] === 'profile') {
                        $str = end($segments);
                    } else {
                        $str = $last;
                    }
                }
            }
        }

        // Remove prefixos redundantes
        $platform = self::normalizePlatformKey($platform);
        if ($platform === 'reddit') {
            $str = preg_replace('#^u/#i', '', $str);
        } elseif ($platform === 'linkedin') {
            $str = preg_replace('#^in/#i', '', $str);
        }

        // Remove @ inicial caso queiramos apenas o identificador base
        $str = ltrim($str, '@');
        return trim($str);
    }

    /**
     * Valida um handle individual de uma rede social.
     * Retorna array com status, erros detalhados e URL pronta.
     */
    public static function validateHandle(string $platform, ?string $rawInput): array
    {
        $platformKey = self::normalizePlatformKey($platform);
        $platforms = self::getSupportedPlatforms();

        if (!isset($platforms[$platformKey])) {
            return [
                'valid'        => false,
                'handle'       => $rawInput,
                'clean_handle' => '',
                'url'          => null,
                'error'        => "A rede social '{$platform}' não é suportada pela Zernio.",
            ];
        }

        $meta = $platforms[$platformKey];
        $clean = self::extractCleanHandle($platformKey, $rawInput);

        // Se vazio, é considerado válido (campo opcional)
        if ($clean === '') {
            return [
                'valid'        => true,
                'empty'        => true,
                'handle'       => '',
                'clean_handle' => '',
                'url'          => null,
                'error'        => null,
            ];
        }

        $valid = true;
        $error = null;

        switch ($platformKey) {
            case 'instagram':
            case 'threads':
                // 1-30 chars, letras, números, '.', '_'
                // Não pode começar nem terminar com ponto, nem conter '..'
                if (strlen($clean) < 1 || strlen($clean) > 30) {
                    $valid = false;
                    $error = 'O usuário deve ter entre 1 e 30 caracteres.';
                } elseif (!preg_match('/^[a-zA-Z0-9._]+$/', $clean)) {
                    $valid = false;
                    $error = 'Contém caracteres inválidos. Use apenas letras, números, ponto e underline.';
                } elseif (str_starts_with($clean, '.') || str_ends_with($clean, '.')) {
                    $valid = false;
                    $error = 'Não pode começar nem terminar com ponto final.';
                } elseif (str_contains($clean, '..')) {
                    $valid = false;
                    $error = 'Não pode conter pontos consecutivos (..).';
                }
                $formattedHandle = '@' . $clean;
                $url = str_replace('{handle}', $clean, $meta['url_template']);
                break;

            case 'tiktok':
                // 2-24 chars, letras, números, '.', '_'
                // Não pode terminar em ponto, nem ter '..'
                if (strlen($clean) < 2 || strlen($clean) > 24) {
                    $valid = false;
                    $error = 'O usuário do TikTok deve ter entre 2 e 24 caracteres.';
                } elseif (!preg_match('/^[a-zA-Z0-9._]+$/', $clean)) {
                    $valid = false;
                    $error = 'Contém caracteres inválidos. Use apenas letras, números, ponto e underline.';
                } elseif (str_ends_with($clean, '.')) {
                    $valid = false;
                    $error = 'O nome de usuário não pode terminar com ponto.';
                } elseif (str_contains($clean, '..')) {
                    $valid = false;
                    $error = 'Não pode conter pontos consecutivos (..).';
                }
                $formattedHandle = '@' . $clean;
                $url = str_replace('{handle}', $clean, $meta['url_template']);
                break;

            case 'twitter':
                // 1-15 chars, alfanumérico e underline apenas (sem pontos)
                if (strlen($clean) < 1 || strlen($clean) > 15) {
                    $valid = false;
                    $error = 'O usuário do X (Twitter) deve ter entre 1 e 15 caracteres.';
                } elseif (!preg_match('/^[a-zA-Z0-9_]+$/', $clean)) {
                    $valid = false;
                    $error = 'O X não permite pontos, traços ou espaços no @ (apenas letras, números e underlines).';
                }
                $formattedHandle = '@' . $clean;
                $url = str_replace('{handle}', $clean, $meta['url_template']);
                break;

            case 'youtube':
                // 3-30 chars, alfanumérico, '.', '_', '-'
                if (strlen($clean) < 3 || strlen($clean) > 30) {
                    $valid = false;
                    $error = 'O identificador do YouTube (@handle) deve ter entre 3 e 30 caracteres.';
                } elseif (!preg_match('/^[a-zA-Z0-9._-]+$/', $clean)) {
                    $valid = false;
                    $error = 'Use apenas letras, números, pontos, hífens ou underlines.';
                }
                $formattedHandle = '@' . $clean;
                $url = str_replace('{handle}', $clean, $meta['url_template']);
                break;

            case 'facebook':
                // 5-50 chars, alfanumérico e ponto
                if (strlen($clean) < 5 || strlen($clean) > 50) {
                    $valid = false;
                    $error = 'O nome da página/perfil deve ter entre 5 e 50 caracteres.';
                } elseif (!preg_match('/^[a-zA-Z0-9.]+$/', $clean)) {
                    $valid = false;
                    $error = 'Use apenas letras, números e pontos.';
                } elseif (str_contains($clean, '..')) {
                    $valid = false;
                    $error = 'Não pode conter pontos consecutivos.';
                }
                $formattedHandle = $clean;
                $url = str_replace('{handle}', $clean, $meta['url_template']);
                break;

            case 'linkedin':
                // 3-100 chars, alfanumérico e hífen
                if (strlen($clean) < 3 || strlen($clean) > 100) {
                    $valid = false;
                    $error = 'O identificador do LinkedIn deve ter entre 3 e 100 caracteres.';
                } elseif (!preg_match('/^[a-zA-Z0-9-_]+$/', $clean)) {
                    $valid = false;
                    $error = 'Use apenas letras, números, hífens e underlines.';
                }
                $formattedHandle = 'in/' . $clean;
                $url = str_replace('{handle}', $clean, $meta['url_template']);
                break;

            case 'pinterest':
                // 3-30 chars, alfanumérico e underline
                if (strlen($clean) < 3 || strlen($clean) > 30) {
                    $valid = false;
                    $error = 'O usuário do Pinterest deve ter entre 3 e 30 caracteres.';
                } elseif (!preg_match('/^[a-zA-Z0-9_]+$/', $clean)) {
                    $valid = false;
                    $error = 'Use apenas letras, números e underlines.';
                }
                $formattedHandle = '@' . $clean;
                $url = str_replace('{handle}', $clean, $meta['url_template']);
                break;

            case 'bluesky':
                // Deve parecer com um handle (ex: usuario.bsky.social ou usuario)
                if (strlen($clean) < 3 || strlen($clean) > 100) {
                    $valid = false;
                    $error = 'O handle do Bluesky deve ter no mínimo 3 caracteres.';
                } elseif (!preg_match('/^[a-zA-Z0-9._-]+$/', $clean)) {
                    $valid = false;
                    $error = 'Contém caracteres inválidos para o Bluesky.';
                }
                // Se não informou domínio, adiciona .bsky.social por padrão
                $bskyHandle = str_contains($clean, '.') ? $clean : ($clean . '.bsky.social');
                $formattedHandle = '@' . $bskyHandle;
                $url = str_replace('{handle}', $bskyHandle, $meta['url_template']);
                break;

            case 'reddit':
                // 3-20 chars, alfanumérico, '-' e '_'
                if (strlen($clean) < 3 || strlen($clean) > 20) {
                    $valid = false;
                    $error = 'O usuário do Reddit deve ter entre 3 e 20 caracteres.';
                } elseif (!preg_match('/^[a-zA-Z0-9_-]+$/', $clean)) {
                    $valid = false;
                    $error = 'Use apenas letras, números, hífens ou underlines.';
                }
                $formattedHandle = 'u/' . $clean;
                $url = str_replace('{handle}', $clean, $meta['url_template']);
                break;

            case 'snapchat':
                // 3-15 chars, começa com letra, sem símbolos no final
                if (strlen($clean) < 3 || strlen($clean) > 15) {
                    $valid = false;
                    $error = 'O usuário do Snapchat deve ter entre 3 e 15 caracteres.';
                } elseif (!preg_match('/^[a-zA-Z][a-zA-Z0-9._-]+[a-zA-Z0-9]$/', $clean)) {
                    $valid = false;
                    $error = 'Deve começar com letra e conter apenas letras, números, pontos e traços.';
                }
                $formattedHandle = '@' . $clean;
                $url = str_replace('{handle}', $clean, $meta['url_template']);
                break;

            case 'googlebusiness':
                if (strlen($clean) < 3) {
                    $valid = false;
                    $error = 'Informe o nome comercial ou identificador com pelo menos 3 caracteres.';
                }
                $formattedHandle = $clean;
                $url = str_replace('{handle}', urlencode($clean), $meta['url_template']);
                break;

            case 'telegram':
                // 5-32 chars, começa com letra, letras, números e underlines
                if (strlen($clean) < 5 || strlen($clean) > 32) {
                    $valid = false;
                    $error = 'O usuário do Telegram deve ter entre 5 e 32 caracteres.';
                } elseif (!preg_match('/^[a-zA-Z][a-zA-Z0-9_]{4,31}$/', $clean)) {
                    $valid = false;
                    $error = 'Deve começar com letra e conter apenas letras, números e underlines.';
                }
                $formattedHandle = '@' . $clean;
                $url = str_replace('{handle}', $clean, $meta['url_template']);
                break;

            case 'discord':
                if (strlen($clean) < 2 || strlen($clean) > 32) {
                    $valid = false;
                    $error = 'O usuário do Discord deve ter entre 2 e 32 caracteres.';
                } elseif (!preg_match('/^[a-zA-Z0-9._]+$/', $clean)) {
                    $valid = false;
                    $error = 'Contém caracteres inválidos para o Discord.';
                }
                $formattedHandle = '@' . $clean;
                $url = str_replace('{handle}', $clean, $meta['url_template']);
                break;

            default:
                $formattedHandle = '@' . $clean;
                $url = str_replace('{handle}', $clean, $meta['url_template']);
                break;
        }

        return [
            'valid'        => $valid,
            'empty'        => false,
            'platform'     => $platformKey,
            'handle'       => $formattedHandle,
            'clean_handle' => $clean,
            'url'          => $url,
            'error'        => $error,
        ];
    }

    /**
     * Normaliza e valida todas as redes sociais fornecidas.
     * Suporta array de plataformas, objeto associativo ou string legada.
     * Retorna array limpo com as redes validadas.
     * 
     * @throws ValidationException se alguma rede informada tiver formato inválido
     */
    public static function normalizeAndValidateAll(mixed $input): array
    {
        if (empty($input)) {
            return [];
        }

        $items = [];

        // Se for string JSON
        if (is_string($input)) {
            $trimmed = trim($input);
            if (str_starts_with($trimmed, '{') || str_starts_with($trimmed, '[')) {
                $decoded = json_decode($trimmed, true);
                if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
                    $items = $decoded;
                }
            } else {
                // Legado: string avulsa (ex: "@nethonecarvalho")
                $items = ['instagram' => $trimmed];
            }
        } elseif (is_array($input)) {
            $items = $input;
        }

        $validated = [];
        $errors = [];

        foreach ($items as $platform => $val) {
            if ($val === null || (is_string($val) && trim($val) === '')) {
                continue;
            }

            $platformKey = self::normalizePlatformKey((string) $platform);
            $validation = self::validateHandle($platformKey, (string) $val);

            if (!$validation['valid']) {
                $platName = self::getSupportedPlatforms()[$platformKey]['name'] ?? ucfirst($platformKey);
                $errors["redes_sociais.{$platformKey}"] = "Perfil do {$platName} inválido: " . $validation['error'];
            } else {
                if (!empty($validation['handle'])) {
                    $validated[$platformKey] = $validation['handle'];
                }
            }
        }

        if (!empty($errors)) {
            throw ValidationException::withMessages($errors);
        }

        return $validated;
    }

    /**
     * Converte o array para armazenamento no banco de dados (JSON estruturado ou null se vazio).
     */
    public static function formatForStorage(mixed $input): ?string
    {
        $validated = self::normalizeAndValidateAll($input);
        if (empty($validated)) {
            return null;
        }
        return json_encode($validated, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }
}
