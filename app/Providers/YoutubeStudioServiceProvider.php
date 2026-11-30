<?php

namespace App\Providers;

use App\Contracts\YoutubeStudio\ImageProviderInterface;
use App\Contracts\YoutubeStudio\ScriptGeneratorInterface;
use App\Contracts\YoutubeStudio\TtsProviderInterface;
use App\Contracts\YoutubeStudio\YoutubePublisherInterface;
use App\Services\YoutubeStudio\MockImageProvider;
use App\Services\YoutubeStudio\MockScriptGenerator;
use App\Services\YoutubeStudio\MockTtsProvider;
use App\Services\YoutubeStudio\MockYoutubePublisher;
use Illuminate\Support\ServiceProvider;

class YoutubeStudioServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        // Script Generator (LLM)
        $this->app->singleton(ScriptGeneratorInterface::class, function ($app) {
            $driver = config('youtube-studio.providers.script', 'mock');

            return match ($driver) {
                'mock' => new MockScriptGenerator(),
                // 'openai' => new OpenAiScriptGenerator(),
                default => new MockScriptGenerator(),
            };
        });

        // TTS Provider
        $this->app->singleton(TtsProviderInterface::class, function ($app) {
            $driver = config('youtube-studio.providers.tts', 'mock');

            return match ($driver) {
                'mock' => new MockTtsProvider(),
                // 'elevenlabs' => new ElevenLabsTtsProvider(),
                default => new MockTtsProvider(),
            };
        });

        // Image Provider
        $this->app->singleton(ImageProviderInterface::class, function ($app) {
            $driver = config('youtube-studio.providers.image', 'mock');

            return match ($driver) {
                'mock' => new MockImageProvider(),
                // 'dalle' => new DalleImageProvider(),
                default => new MockImageProvider(),
            };
        });

        // YouTube Publisher
        $this->app->singleton(YoutubePublisherInterface::class, function ($app) {
            $driver = config('youtube-studio.providers.youtube', 'mock');

            return match ($driver) {
                'mock' => new MockYoutubePublisher(),
                // 'google' => new GoogleYoutubePublisher(),
                default => new MockYoutubePublisher(),
            };
        });
    }

    public function boot(): void
    {
        $this->publishes([
            __DIR__ . '/../../config/youtube-studio.php' => config_path('youtube-studio.php'),
        ], 'youtube-studio-config');
    }
}
