<?php

namespace App\Policies\YoutubeStudio;

use App\Models\User;
use App\Models\YoutubeStudio\VideoProject;

class VideoProjectPolicy
{
    public function view(User $user, VideoProject $project): bool
    {
        return $project->user_id === $user->id || $user->isAdmin();
    }

    public function update(User $user, VideoProject $project): bool
    {
        return $project->user_id === $user->id || $user->isAdmin();
    }

    public function delete(User $user, VideoProject $project): bool
    {
        return $project->user_id === $user->id || $user->isAdmin();
    }
}
