<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\UserProfilePhoto;
use App\Services\ImageBrandingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CleanProfilePhotoResolutionTest extends TestCase
{
    use RefreshDatabase;

    public function test_prioritizes_original_backup_file_over_branded_file(): void
    {
        Storage::fake('public');

        // Cria imagem padrão e versão _original no disco
        Storage::disk('public')->put('profile_photos/user_test.jpg', 'branded_content_with_logo');
        Storage::disk('public')->put('profile_photos/user_test_original.jpg', 'clean_original_content');

        $user = User::factory()->create([
            'profile_photo' => 'profile_photos/user_test.jpg',
        ]);

        $resolved = ImageBrandingService::resolveCleanOriginalPhotoPath($user);

        $this->assertNotNull($resolved);
        $this->assertStringContainsString('user_test_original.jpg', $resolved);
        $this->assertEquals('clean_original_content', file_get_contents($resolved));
    }

    public function test_strips_shares_directory_to_find_clean_photo(): void
    {
        Storage::fake('public');

        Storage::disk('public')->put('profile_photos/user_sample.jpg', 'clean_image');
        Storage::disk('public')->put('profile_photos/shares/user_sample.jpg', 'share_with_logo');

        $shareUrl = Storage::disk('public')->url('profile_photos/shares/user_sample.jpg');

        $resolved = ImageBrandingService::resolveCleanOriginalPhotoPath($shareUrl);

        $this->assertNotNull($resolved);
        $this->assertStringNotContainsString('/shares/', $resolved);
        $this->assertStringContainsString('user_sample.jpg', $resolved);
    }

    public function test_user_accessor_clean_profile_photo_path_works(): void
    {
        Storage::fake('public');

        Storage::disk('public')->put('profile-photos/my_avatar.png', 'avatar_clean');

        $user = User::factory()->create([
            'profile_photo' => 'profile-photos/my_avatar.png',
        ]);

        $this->assertNotNull($user->clean_profile_photo_path);
        $this->assertStringContainsString('my_avatar.png', $user->clean_profile_photo_path);
    }

    public function test_resolves_clean_photo_from_active_user_profile_photo(): void
    {
        Storage::fake('public');

        Storage::disk('public')->put('profile_photos/history_photo.png', 'history_clean');

        $user = User::factory()->create([
            'profile_photo' => null,
        ]);

        UserProfilePhoto::create([
            'user_id' => $user->id,
            'photo_url' => 'profile_photos/history_photo.png',
            'is_active' => true,
            'source' => 'upload',
        ]);

        $resolved = ImageBrandingService::resolveCleanOriginalPhotoPath($user);

        $this->assertNotNull($resolved);
        $this->assertStringContainsString('history_photo.png', $resolved);
    }
}
