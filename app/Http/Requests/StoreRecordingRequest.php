<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreRecordingRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        $user = $this->user();
        if (!$user) {
            return false;
        }

        return (method_exists($user, 'hasRole') && ($user->hasRole('admin') || $user->hasRole('super-admin')))
            || in_array($user->role ?? '', ['admin', 'super-admin']);
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'audio' => [
                'required',
                'file',
                'max:204800', // 200 MB
                'mimetypes:audio/webm,video/webm,audio/ogg,video/ogg,audio/wav,audio/x-wav,audio/wave,audio/mp3,audio/mpeg,audio/mp4,audio/aac,audio/x-m4a,application/octet-stream',
            ],
            'duration' => ['nullable', 'numeric', 'min:0'],
            'file_name' => ['nullable', 'string', 'max:255'],
            'metadata' => ['nullable'],
        ];
    }

    /**
     * Custom validation messages in Portuguese.
     */
    public function messages(): array
    {
        return [
            'audio.required' => 'O arquivo de áudio gravado é obrigatório.',
            'audio.file' => 'O arquivo enviado não é válido.',
            'audio.max' => 'O áudio gravado excede o limite máximo permitido de 200 MB.',
            'audio.mimetypes' => 'Formato de áudio não suportado.',
            'duration.numeric' => 'A duração informada deve ser um número válido.',
            'file_name.max' => 'O nome da gravação não pode ultrapassar 255 caracteres.',
        ];
    }
}
