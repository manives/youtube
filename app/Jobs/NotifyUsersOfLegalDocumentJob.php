<?php

namespace App\Jobs;

use App\Mail\LegalDocumentPublishedMail;
use App\Models\ConsentVersion;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;

class NotifyUsersOfLegalDocumentJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $consentVersionId;

    /**
     * Create a new job instance.
     */
    public function __construct($consentVersionId)
    {
        $this->consentVersionId = $consentVersionId;
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        $version = ConsentVersion::with('roles')->find($this->consentVersionId);

        \Log::info("Job started for ConsentVersion ID: {$this->consentVersionId}");

        if (!$version) {
            \Log::warning("Version not found.");
            return;
        }

        if ($version->type === 'contrato') {
            \Log::info("Version is a contract. Notification skipped.");
            return;
        }

        $roles = $version->roles->pluck('id')->toArray();
        \Log::info("Roles attached: " . json_encode($roles));

        $query = \App\Models\User::query();

        if (!empty($roles)) {
            // Document is linked to specific roles
            $userIds = DB::table('user_role')
                ->whereIn('role_id', $roles)
                ->where('active', true)
                ->pluck('user_id')
                ->unique();
                
            if ($userIds->isEmpty()) {
                \Log::info("No users found for specific roles.");
                return;
            }
            $query->whereIn('id', $userIds);
            \Log::info("Found users for specific roles.");
        } else {
            // Document has no roles. If it's global, notify all users. If not, don't notify.
            \Log::info("No roles. is_global is: " . $version->is_global);
            if (!$version->is_global) {
                \Log::info("Not global and no roles, returning early.");
                return;
            }
        }

        \Log::info("Preparing to chunk and send emails. Query count: " . $query->count());

        // Chunking the users to prevent memory exhaustion
        $query->chunk(100, function ($users) use ($version) {
            \Log::info("Sending emails and notifications to " . count($users) . " users.");
            foreach ($users as $user) {
                // Send the email to each user
                try {
                    Mail::to($user->email)->send(new LegalDocumentPublishedMail($version, $user));
                } catch (\Exception $e) {
                    \Log::error("Failed to send legal document published email to {$user->email}: " . $e->getMessage());
                }

                // Send internal platform notification
                try {
                    \App\Services\NotificationService::notify(
                        $user,
                        'legal.document.updated',
                        'Documento Atualizado 📜',
                        "Uma nova versão do documento \"{$version->title}\" acaba de ser publicada. Por favor, acesse a plataforma para revisar.",
                        'Plataforma',
                        'high',
                        [
                            'buttons' => [
                                ['label' => 'Acessar Plataforma', 'url' => '/login', 'primary' => true]
                            ]
                        ],
                        null,
                        'App\Models\ConsentVersion',
                        $version->id
                    );
                } catch (\Exception $e) {
                    \Log::error("Failed to send internal notification to {$user->id}: " . $e->getMessage());
                }
            }
        });
    }
}
