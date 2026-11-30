<?php

namespace App\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;
use App\Models\VideoGeneration;

class CleanupTempVideo implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $video;

    public function __construct(VideoGeneration $video)
    {
        $this->video = $video;
    }

    public function handle()
    {
        if ($this->video && !$this->video->trashed()) {
            $this->video->delete();
            Log::info("Video record soft-deleted (CleanupTempVideo)", ['id' => $this->video->id]);
        }
    }
}
