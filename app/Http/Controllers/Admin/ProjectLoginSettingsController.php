<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Project;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ProjectLoginSettingsController extends Controller
{
    /**
     * Exibe a página de configurações de login para um projeto
     */
    public function edit(Project $project)
    {
        return view('admin.projects.login-settings', compact('project'));
    }

    /**
     * Atualiza as configurações de login do projeto
     */
    public function update(Request $request, Project $project)
    {
        $data = $request->validate([
            'login_background_image' => 'nullable|file|mimes:jpeg,png,jpg,gif,svg|max:102400', // 100MB
            'login_background_video' => 'nullable|file|mimes:mp4,webm,ogg|max:512000', // 500MB
            'login_position' => 'required|in:center,left,right',
            'login_overlay_color' => 'nullable|string|max:7',
            'login_overlay_opacity' => 'nullable|numeric|min:0|max:1',
            'login_card_background' => 'nullable|string|max:7',
            'login_card_text_color' => 'nullable|string|max:7',
            'login_button_color' => 'nullable|string|max:7',
            'login_button_text_color' => 'nullable|string|max:7',
        ]);

        // Processar upload da imagem de fundo
        if ($request->hasFile('login_background_image')) {
            // Deletar imagem anterior se existir
            if ($project->login_background_image && Storage::disk('public')->exists($project->login_background_image)) {
                Storage::disk('public')->delete($project->login_background_image);
            }

            $file = $request->file('login_background_image');
            $extension = $file->getClientOriginalExtension();
            $filename = 'login_bg_' . $project->id . '_' . time() . '.' . $extension;
            
            $path = 'project-login/' . $filename;
            Storage::disk('public')->put($path, file_get_contents($file->getPathname()));
            
            $data['login_background_image'] = $path;
        }

        // Processar upload do vídeo de fundo
        if ($request->hasFile('login_background_video')) {
            // Deletar vídeo anterior se existir
            if ($project->login_background_video && Storage::disk('public')->exists($project->login_background_video)) {
                Storage::disk('public')->delete($project->login_background_video);
            }

            $file = $request->file('login_background_video');
            $extension = $file->getClientOriginalExtension();
            $filename = 'login_video_' . $project->id . '_' . time() . '.' . $extension;
            
            $path = 'project-login/' . $filename;
            Storage::disk('public')->put($path, file_get_contents($file->getPathname()));
            
            $data['login_background_video'] = $path;
        }

        $project->update($data);

        // Se for requisição AJAX, retorna JSON
        if ($request->ajax() || $request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => 'Configurações de login atualizadas com sucesso!'
            ]);
        }

        return redirect()->back()->with('success', 'Configurações de login atualizadas com sucesso!');
    }

    /**
     * Remove a imagem de fundo
     */
    public function removeBackgroundImage(Project $project)
    {
        if ($project->login_background_image && Storage::disk('public')->exists($project->login_background_image)) {
            Storage::disk('public')->delete($project->login_background_image);
            $project->update(['login_background_image' => null]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Imagem de fundo removida com sucesso!'
        ]);
    }

    /**
     * Remove o vídeo de fundo
     */
    public function removeBackgroundVideo(Project $project)
    {
        if ($project->login_background_video && Storage::disk('public')->exists($project->login_background_video)) {
            Storage::disk('public')->delete($project->login_background_video);
            $project->update(['login_background_video' => null]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Vídeo de fundo removido com sucesso!'
        ]);
    }
}