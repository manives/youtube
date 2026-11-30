<?php

namespace App\Helpers;

use Illuminate\Support\Facades\Storage;

class ProfileHelper
{
    /**
     * Obter URL da foto do perfil do usuário
     */
    public static function getProfilePhotoUrl($user)
    {
        if (!$user) {
            return null;
        }

        if (isset($user->photo_url) && !empty($user->photo_url)) {
            $version = $user->updated_at ? $user->updated_at->timestamp : '1';
            return $user->photo_url . '?v=' . $version;
        }

        if ($user->profile_photo) {
            $cleanPath = ltrim($user->profile_photo, '/');
            if (str_starts_with($cleanPath, 'storage/')) {
                $cleanPath = substr($cleanPath, 8);
            }
            $version = $user->updated_at ? $user->updated_at->timestamp : '1';
            return asset('storage/' . $cleanPath) . '?v=' . $version;
        }
        
        return null;
    }

    /**
     * Obter foto padrão do usuário
     */
    public static function getDefaultProfilePhoto()
    {
        return 'data:image/svg+xml;base64,' . base64_encode('
            <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">
                <rect width="40" height="40" fill="#6c757d" rx="20"/>
                <path d="M20 20c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" fill="white"/>
            </svg>
        ');
    }

    /**
     * Obter HTML da foto do perfil
     */
    public static function getProfilePhotoHtml($user, $size = '40px', $class = '')
    {
        $photoUrl = self::getProfilePhotoUrl($user);
        
        if ($photoUrl) {
            return '<img src="' . $photoUrl . '" alt="Foto do perfil" class="profile-photo ' . $class . '" style="width: ' . $size . '; height: ' . $size . '; border-radius: 50%; object-fit: cover; border: 2px solid #dee2e6;">';
        }
        
        return '<div class="profile-photo-placeholder ' . $class . '" style="width: ' . $size . '; height: ' . $size . '; border-radius: 50%; background-color: #6c757d; display: flex; align-items: center; justify-content: center; border: 2px solid #dee2e6;"><i class="fas fa-user text-white" style="font-size: ' . ($size === '40px' ? '16px' : '20px') . ';"></i></div>';
    }
}
