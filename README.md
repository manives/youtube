# YouTube Studio Automation Engine

Sistema full-stack para geração, montagem e publicação automatizada de vídeos profissionais no YouTube (Long-form 16:9 e Shorts 9:16).

## Stack Tecnológica

| Camada | Tecnologia |
|--------|------------|
| Backend / Orquestrador | PHP 8.3+, Laravel 12, Laravel Horizon (Redis Queues) |
| Frontend / Estúdio | React 18+, TypeScript, Vite, Tailwind CSS |
| Banco de Dados | MariaDB 10.11+ |
| Worker de Mídia | Node.js + TypeScript + FFmpeg |
| Storage | S3-compatible (MinIO / AWS S3 / Cloudflare R2) via Laravel Filesystem |
| Filas | Redis (llm, media-gen, ffmpeg-render, youtube-publish) |

## Estrutura do Banco de Dados (5 tabelas)

```
youtube_channels      → Canais YouTube conectados (OAuth 2.0, tokens criptografados)
video_projects        → Projetos de vídeo (status, SEO, metadados)
video_scenes          → Cenas individuais (roteiro, TTS, imagem, duração)
media_assets          → Assets de mídia (áudio, imagem, legendas, vídeo final, thumbnail)
publish_jobs          → Jobs de publicação no YouTube (upload, agendamento)
```

## 1. Instalação Local

### Pré-requisitos

- PHP 8.3+
- Composer
- MariaDB 10.11+
- Redis
- Node.js 18+ + npm
- FFmpeg + ffprobe

### 2. Clonar o repositório

```bash
git clone https://github.com/manives/youtube.git
cd youtube
composer install
npm install
cp .env.example .env
php artisan key:generate
```

### 3. Configurar o `.env`

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=db_youtube
DB_USERNAME=root
DB_PASSWORD=

# Redis (filas e cache)
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_PASSWORD=null

# YouTube Studio (drivers mock funcionam sem chaves externas)
YOUTUBE_SCRIPT_PROVIDER=mock
YOUTUBE_TTS_PROVIDER=mock
YOUTUBE_IMAGE_PROVIDER=mock
YOUTUBE_PUBLISHER_PROVIDER=mock
YOUTUBE_STORAGE_DISK=local

# YouTube Data API v3 (apenas para produção real)
YOUTUBE_CLIENT_ID=
YOUTUBE_CLIENT_SECRET=
YOUTUBE_REDIRECT_URI=
```

### 4. Criar o banco e rodar migrations

```bash
# Criar o banco (no MariaDB/MySQL)
mysql -u root -e "CREATE DATABASE db_youtube CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# Rodar migrations
php artisan migrate
```

### 5. Configurar filas (Horizon + Redis)

```bash
# Iniciar o Redis
brew services start redis   # macOS
# ou
sudo systemctl start redis  # Linux

# Iniciar o worker de filas Laravel
php artisan queue:work --queue=llm,media-gen,ffmpeg-render,youtube-publish

# Ou usar Horizon (recomendado para produção)
php artisan horizon
```

### 6. Rodar o Media Worker (Node.js + FFmpeg)

O media-worker roda como um serviço separado, acionado via job `DispatchRenderJob`:

```bash
cd media-worker
npm install

# Teste rápido com manifest próprio
node src/render.js /caminho/para/manifest.json

# Em produção, o job DispatchRenderJob chama:
# node media-worker/src/render.js /caminho/do/manifest.json
```

## 7. Pipeline de Geração (Fluxo Completo)

O pipeline é totalmente assíncrono via filas:

```
1. Criar projeto (POST /youtube-studio/projects)
   ↓
2. Gerar script (GenerateProjectScriptJob) → fila llm
   ↓
3. Gerar assets de cada cena (GenerateSceneAssetsJob) → fila media-gen (paralelo)
   ↓
4. Gerar extras: thumbnail + BGM (GenerateProjectExtrasJob)
   ↓
5. Gerar legendas .srt (BuildSubtitlesJob)
   ↓
6. Renderizar vídeo final (DispatchRenderJob) → fila ffmpeg-render → media-worker (FFmpeg)
   ↓
7. Publicar no YouTube (PublishToYouTubeJob) → fila youtube-publish
```

### Endpoints da API

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/api/youtube-studio/projects` | Listar projetos |
| POST | `/api/youtube-studio/projects` | Criar projeto |
| GET | `/api/youtube-studio/projects/{id}` | Detalhes do projeto |
| PUT | `/api/youtube-studio/projects/{id}` | Atualizar projeto |
| DELETE | `/api/youtube-studio/projects/{id}` | Excluir projeto |
| POST | `/api/youtube-studio/projects/{id}/generate-script` | Gerar roteiro via LLM |
| POST | `/api/youtube-studio/projects/{id}/generate-scene-assets` | Gerar TTS + imagens |
| POST | `/api/youtube-studio/projects/{id}/generate-extras` | Thumbnail + BGM |
| POST | `/api/youtube-studio/projects/{id}/build-subtitles` | Gerar legendas .srt |
| POST | `/api/youtube-studio/projects/{id}/render` | Renderizar vídeo (FFmpeg) |
| POST | `/api/youtube-studio/projects/{id}/regenerate-scene/{sceneId}` | Reprocessar uma cena |
| POST | `/api/youtube-studio/projects/{id}/publish` | Publicar no YouTube |
| GET | `/api/youtube-studio/channels` | Canais conectados |
| POST | `/api/youtube-studio/channels/connect` | Conectar canal (OAuth) |
| GET | `/api/youtube-studio/publish-jobs` | Jobs de publicação |

Todos os endpoints exigem autenticação via Sanctum (`auth:sanctum`).

## 8. Mock Providers (sem chaves externas)

Por padrão, todos os provedores de IA usam drivers `mock` que funcionam imediatamente:

- **MockScriptGenerator**: Gera roteiro fictício com cenas, capítulos e metadados SEO
- **MockTtsProvider**: Gera áudio de tom (sine wave 440Hz) via FFmpeg com duração baseada no texto
- **MockImageProvider**: Gera imagem placeholder via FFmpeg/GD com o texto do prompt
- **MockYoutubePublisher**: Simula upload e retorna um ID de vídeo fake

Para usar provedores reais (OpenAI, ElevenLabs, DALL-E, Google YouTube API), altere os drivers no `.env` e implemente as interfaces em `app/Contracts/YoutubeStudio/`.

## 9. Media Worker (FFmpeg)

O worker em `/media-worker` executa:

1. **Cenas estáticas**: Aplica scale + crop nas imagens com duração exata da cena
2. **Concatenação**: Une cenas com transições (cut / crossfade)
3. **Áudio**: Concatena TTS + BGM em loop com sidechaincompress (auto-ducking) + loudnorm (-14 LUFS)
4. **Legendas**: Burn-in opcional via filtro `subtitles`
5. **Exportação**: MP4 (libx264, crf 20, preset medium, yuv420p, aac 192kbps 48kHz)

## 10. Reprocessamento Granular

Edições em uma cena específica reprocessam apenas essa cena:

```bash
POST /api/youtube-studio/projects/{id}/regenerate-scene/{sceneId}
```

Isso remove os assets antigos da cena, reseta o status para `pending` e dispara um novo `GenerateSceneAssetsJob`. As demais cenas permanecem intactas.

## 11. Comandos Úteis

```bash
# Ver status das filas
php artisan queue:monitor

# Limpar cache
php artisan cache:clear

# Rodar testes
php artisan test

# Tinker (explorar models)
php artisan tinker
```

## 12. Licença

MIT