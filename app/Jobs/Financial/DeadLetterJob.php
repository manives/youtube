<?php

namespace App\Jobs\Financial;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use App\Models\Financial\DeadLetterJob as DeadLetterJobModel;

class DeadLetterJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    private string $jobType;
    private array $payload;
    private string $failureReason;
    private int $retryCount;

    /**
     * Create a new job instance.
     */
    public function __construct(string $jobType, array $payload, string $failureReason, int $retryCount = 0)
    {
        $this->jobType = $jobType;
        $this->payload = $payload;
        $this->failureReason = $failureReason;
        $this->retryCount = $retryCount;
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        DeadLetterJobModel::create([
            'job_type' => $this->jobType,
            'payload' => $this->payload,
            'failure_reason' => $this->failureReason,
            'retry_count' => $this->retryCount,
        ]);
    }
}
