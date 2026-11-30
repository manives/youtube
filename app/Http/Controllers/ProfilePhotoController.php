<?php

namespace App\Http\Controllers;

use App\Models\UserProfilePhoto;
use App\Models\Setting;
use App\Services\AIService;
use App\Services\ImageBrandingService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ProfilePhotoController extends Controller
{
    public function index()
    {
        $user = Auth::user();

        // Garante que a foto de perfil atual do usuário esteja cadastrada no histórico
        if ($user->profile_photo && UserProfilePhoto::where('user_id', $user->id)->count() === 0) {
            UserProfilePhoto::create([
                'user_id'   => $user->id,
                'photo_url' => $user->profile_photo,
                'is_active' => true,
                'source'    => 'upload',
            ]);
        }

        $photos = UserProfilePhoto::where('user_id', $user->id)
            ->orderBy('is_active', 'desc')
            ->orderBy('id', 'desc')
            ->get();

        $aiCost = (int) (Setting::getValue('ai_profile_photo_credit_cost', null, 'perfil')
            ?? Setting::getValue('ai_art_generation_credit_cost', null, 'campanhas')
            ?? Setting::getValue('ai_art_generation_credit_cost', 1));

        return response()->json([
            'success'          => true,
            'photos'           => $photos,
            'current_photo_url'=> $user->photo_url,
            'user_credits'     => $user->credits,
            'ai_cost'          => $aiCost,
        ]);
    }

    public function upload(Request $request)
    {
        $request->validate([
            'photo' => 'required|image|max:10240',
        ]);

        $user = Auth::user();
        $file = $request->file('photo');
        $filename = 'profile_photos/upload_' . $user->id . '_' . time() . '_' . Str::random(6) . '.' . $file->getClientOriginalExtension();
        
        Storage::disk('public')->putFileAs('profile_photos', $file, basename($filename));
        ImageBrandingService::generateBrandedCopyForStorage($filename);

        // Desativar todas as outras fotos do usuário
        UserProfilePhoto::where('user_id', $user->id)->update(['is_active' => false]);

        // Criar registro da nova foto e marcar como ativa
        $photo = UserProfilePhoto::create([
            'user_id'   => $user->id,
            'photo_url' => $filename,
            'is_active' => true,
            'source'    => 'upload',
        ]);

        // Atualizar foto de perfil no usuário
        $user->update(['profile_photo' => $filename]);

        $photos = UserProfilePhoto::where('user_id', $user->id)
            ->orderBy('is_active', 'desc')
            ->orderBy('id', 'desc')
            ->get();

        return response()->json([
            'success'   => true,
            'message'   => 'Foto de perfil atualizada com sucesso!',
            'photos'    => $photos,
            'new_photo' => $photo,
            'user'      => $user->fresh(),
        ]);
    }

    public function setActive(Request $request, $id)
    {
        $user = Auth::user();
        $photo = UserProfilePhoto::where('user_id', $user->id)->findOrFail($id);

        UserProfilePhoto::where('user_id', $user->id)->update(['is_active' => false]);
        $photo->update(['is_active' => true]);

        $user->update(['profile_photo' => $photo->photo_url]);
        ImageBrandingService::generateBrandedCopyForStorage($photo->photo_url);

        $photos = UserProfilePhoto::where('user_id', $user->id)
            ->orderBy('is_active', 'desc')
            ->orderBy('id', 'desc')
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Foto definida como oficial do perfil com sucesso!',
            'photos'  => $photos,
            'user'    => $user->fresh(),
        ]);
    }

    public function enhance(Request $request, AIService $aiService)
    {
        $request->validate([
            'artistic_direction' => 'required|string',
            'prompt'             => 'nullable|string',
            'target_photo_id'    => 'nullable|integer',
            'attached_images'    => 'nullable|array',
        ]);

        $user = Auth::user();
        $cost = (int) (Setting::getValue('ai_profile_photo_credit_cost', null, 'perfil')
            ?? Setting::getValue('ai_art_generation_credit_cost', null, 'campanhas')
            ?? Setting::getValue('ai_art_generation_credit_cost', 1));

        if ($user->credits < $cost) {
            return response()->json([
                'success' => false,
                'error'   => "Saldo insuficiente. Você possui {$user->credits} crédito(s) e o aprimoramento por IA requer {$cost} crédito(s).",
            ], 422);
        }

        // Resolver foto alvo a ser aprimorada (sempre a versão original limpa sem logomarcas)
        $targetPhotoUrl = null;
        if ($request->input('target_photo_id')) {
            $targetPhoto = UserProfilePhoto::where('user_id', $user->id)->find($request->input('target_photo_id'));
            if ($targetPhoto) {
                $targetPhotoUrl = ImageBrandingService::resolveCleanOriginalPhotoPath($targetPhoto->photo_url)
                    ?: ($targetPhoto->formatted_photo_url ?: $targetPhoto->photo_url);
            }
        }

        if (!$targetPhotoUrl) {
            $targetPhotoUrl = ImageBrandingService::resolveCleanOriginalPhotoPath($user)
                ?: ($user->photo_url ?: asset('images/default-avatar.png'));
        }

        $artisticDirection = $request->input('artistic_direction');
        $prompt            = $request->input('prompt', '');
        $attachedImages    = (array) $request->input('attached_images', []);

        // Validação de segurança contra Prompt Injection
        foreach (['prompt' => $prompt, 'artistic_direction' => $artisticDirection] as $fVal) {
            if (!empty($fVal)) {
                $safetyCheck = \App\Services\PromptSafetyValidator::validate($fVal);
                if (!$safetyCheck['is_safe']) {
                    return response()->json([
                        'success' => false,
                        'error'   => $safetyCheck['reason']
                    ], 422);
                }
            }
        }

        try {
            $generatedFilename = $aiService->enhanceProfilePhoto(
                $targetPhotoUrl,
                $artisticDirection,
                $prompt,
                $attachedImages
            );

            // Abater os créditos do usuário
            if ($cost > 0) {
                $user->decrement('credits', $cost);
                $user->update(['credits_updated_at' => now()]);
            }

            // Criar registro da foto gerada no histórico do usuário
            $newPhoto = UserProfilePhoto::create([
                'user_id'            => $user->id,
                'photo_url'          => $generatedFilename,
                'is_active'          => false, // Fica salva no histórico para o usuário escolher ativar
                'source'             => 'ai_enhancement',
                'prompt'             => $prompt,
                'artistic_direction' => $artisticDirection,
            ]);

            $photos = UserProfilePhoto::where('user_id', $user->id)
                ->orderBy('is_active', 'desc')
                ->orderBy('id', 'desc')
                ->get();

            return response()->json([
                'success'      => true,
                'message'      => 'Foto de perfil aprimorada com sucesso!',
                'new_photo'    => $newPhoto,
                'photos'       => $photos,
                'user_credits' => $user->fresh()->credits,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('[ProfilePhotoController] Erro ao aprimorar foto de perfil com IA.', ['error' => $e->getMessage()]);
            return response()->json([
                'success' => false,
                'error'   => $e->getMessage() ?: 'Falha ao aprimorar a foto com IA.',
            ], 500);
        }
    }

    public function destroy($id)
    {
        $user = Auth::user();
        $photo = UserProfilePhoto::where('user_id', $user->id)
            ->where('is_active', false)
            ->findOrFail($id);

        $photo->delete();

        $photos = UserProfilePhoto::where('user_id', $user->id)
            ->orderBy('is_active', 'desc')
            ->orderBy('id', 'desc')
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Foto removida do histórico.',
            'photos'  => $photos,
        ]);
    }
}
