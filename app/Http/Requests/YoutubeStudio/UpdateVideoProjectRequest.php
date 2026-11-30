<?php

namespace App\Http\Requests\YoutubeStudio;

use Illuminate\Foundation\Http\FormRequest;

class UpdateVideoProjectRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'title' => 'sometimes|string|max:255',
            'topic' => 'sometimes|string|max:255',
            'niche' => 'nullable|string|max:100',
            'format' => 'sometimes|in:longform,short',
            'target_duration_sec' => 'sometimes|integer|min:30|max:3600',
            'voice_id' => 'nullable|string|max:100',
            'bgm_style' => 'nullable|string|max:100',
            'seo_metadata' => 'sometimes|array',
            'status' => 'sometimes|in:draft,generating_script,generating_assets,ready_to_render,rendering,rendered,publishing,published,failed',
        ];
    }
}
