<?php

namespace App\Http\Requests\YoutubeStudio;

use Illuminate\Foundation\Http\FormRequest;

class StoreVideoProjectRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'title' => 'required|string|max:255',
            'topic' => 'required|string|max:255',
            'niche' => 'nullable|string|max:100',
            'format' => 'required|in:longform,short',
            'target_duration_sec' => 'nullable|integer|min:30|max:3600',
            'voice_id' => 'nullable|string|max:100',
            'bgm_style' => 'nullable|string|max:100',
            'youtube_channel_id' => 'nullable|exists:youtube_channels,id',
            'seo_metadata' => 'nullable|array',
        ];
    }

    public function messages(): array
    {
        return [
            'title.required' => 'O título é obrigatório.',
            'topic.required' => 'O tópico é obrigatório.',
            'format.required' => 'O formato é obrigatório.',
            'format.in' => 'O formato deve ser longform ou short.',
            'target_duration_sec.integer' => 'A duração alvo deve ser um número inteiro.',
            'youtube_channel_id.exists' => 'Canal do YouTube não encontrado.',
        ];
    }
}
