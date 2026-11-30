<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Intervention\Image\ImageManager;
use Intervention\Image\Drivers\Gd\Driver;

class ProfileController extends Controller
{
    /**
     * Mostrar o formulário de edição do perfil
     */
    public function edit()
    {
        $user = Auth::user();
        return view('profile.edit', compact('user'));
    }

    /**
     * Atualizar as informações do perfil
     */
    public function update(Request $request)
    {
        $user = Auth::user();
        
        // Incluir configurações PHP dinâmicas
        include_once public_path('php-config.php');
        
        $request->validate([
            'name' => 'required|string|max:255',
            'nome_artistico' => 'nullable|string|max:255',
            'email' => 'required|email|unique:users,email,' . $user->id,
            'password' => 'nullable|string|min:4|confirmed',
            'profile_photo' => 'nullable|file|mimes:jpeg,png,jpg,gif,svg|max:51200', // 50MB
            'razao_social' => 'nullable|string|max:255',
            'nome_fantasia' => 'nullable|string|max:255',
            'cnpj' => 'nullable|string|max:25',
        ]);

        $data = $request->only(['name', 'email', 'nome_artistico', 'razao_social', 'nome_fantasia']);
        if ($request->filled('cnpj')) {
            $cleanCnpj = preg_replace('/\D/', '', $request->cnpj);
            if (strlen($cleanCnpj) === 14) {
                $data['cnpj'] = $request->cnpj;
                $data['cnpj_hash'] = hash('sha256', $cleanCnpj);
            }
        }
        
        // Atualizar senha se fornecida
        if ($request->filled('password')) {
            $data['password'] = Hash::make($request->password);
        }

        // Processar upload da foto do perfil
        if ($request->hasFile('profile_photo')) {
            // Deletar foto anterior se existir
            if ($user->profile_photo) {
                Storage::disk('public')->delete($user->profile_photo);
            }

            // Upload e compressão da nova foto
            $file = $request->file('profile_photo');
            $extension = $file->getClientOriginalExtension();
            $filename = 'profile_' . $user->id . '_' . time() . '.' . $extension;
            
            // Se for SVG, salvar diretamente sem processamento
            if (strtolower($extension) === 'svg') {
                $path = 'profile-photos/' . $filename;
                Storage::disk('public')->put($path, file_get_contents($file->getPathname()));
                $data['profile_photo'] = $path;
            } else {
                // Para outros formatos, usar ImageManager
                $manager = new ImageManager(new Driver());
                $image = $manager->read($file)
                    ->resize(400, 400)
                    ->toJpeg(85); // 85% de qualidade
                
                // Salvar a imagem comprimida
                $path = 'profile-photos/' . $filename;
                Storage::disk('public')->put($path, $image);
                $data['profile_photo'] = $path;
            }
        }

        $user->update($data);

        // Logs de auditoria para suporte
        \Log::info("Perfil atualizado pelo usuário ID: {$user->id}. Campos alterados: " . implode(', ', array_keys($data)));

        if ($request->filled('password')) {
            \Log::info("Usuário ID: {$user->id} alterou a própria senha.");
        }

        return redirect()->back()->with('success', 'Seu perfil foi atualizado com sucesso no CompositorTop!');
    }

    /**
     * Remover foto do perfil
     */
    public function removePhoto()
    {
        $user = Auth::user();
        
        if ($user->profile_photo) {
            Storage::disk('public')->delete($user->profile_photo);
            $user->update(['profile_photo' => null]);
        }

        return redirect()->back()->with('success', 'Foto do perfil removida com sucesso!');
    }

    /**
     * Obter URL da foto do perfil
     */
    public function getProfilePhotoUrl($user)
    {
        if ($user->profile_photo && Storage::disk('public')->exists($user->profile_photo)) {
            return asset('storage/' . $user->profile_photo);
        }
        
        return null;
    }
    /**
     * Alternar papel/perfil ativo do usuário
     */
    public function switchRole(Request $request)
    {
        $request->validate([
            'role' => 'required|string|exists:roles,slug'
        ]);

        $user = Auth::user();
        $roleSlug = $request->role;

        $hasRole = $user->hasRole($roleSlug);

        // Admins e super-admins têm permissão para acessar o perfil de editora e perfis de gestão
        if (!$hasRole && ($user->hasRole('admin') || $user->hasRole('super-admin'))) {
            $hasRole = true;
        }

        if (!$hasRole) {
            return back()->with('error', 'Você não possui permissão para acessar este perfil.');
        }

        // Salvar na sessão e no cookie para persistência
        $base_domain = ltrim(config('session.domain', '.compositortop.local'), '.');
        session(['active_role' => $roleSlug]);
        cookie()->queue('active_role', $roleSlug, 60 * 24 * 30, '/', '.' . $base_domain, false, false); // 30 dias persistente e global

        $authRoleCategory = 'compositor';
        if ($roleSlug === 'editora') {
            $authRoleCategory = 'editora';
        } elseif ($roleSlug === 'promoter') {
            $authRoleCategory = 'promoter';
        } elseif ($roleSlug === 'cantor') {
            $authRoleCategory = 'cantor';
        } elseif (in_array($roleSlug, ['produtor', 'produtor-musical'])) {
            $authRoleCategory = 'produtor';
        }
        cookie()->queue('last_auth_role', $authRoleCategory, 60 * 24 * 30, '/', '.' . $base_domain, false, false);

        return redirect()->route('escritorio-virtual')->with('success', 'Perfil alterado com sucesso!');
    }

    /**
     * Atualizar os dados bancários e chave PIX do usuário
     */
    public function updateBanking(Request $request)
    {
        /** @var \App\Models\User $user */
        $user = Auth::user();

        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Não autenticado.'], 401);
        }

        $request->validate([
            'bank_name' => 'nullable|string|max:255',
            'bank_agency' => 'nullable|string|max:50',
            'bank_account' => 'nullable|string|max:50',
            'bank_account_type' => 'nullable|string|in:corrente,poupanca',
            'pix_key' => 'nullable|string|max:255',
            'pix_key_type' => 'nullable|string|in:cpf,cnpj,email,telefone,aleatoria',
            'preferred_payout_method' => 'nullable|string|in:bank,pix',
        ]);

        $data = $request->only([
            'bank_name',
            'bank_agency',
            'bank_account',
            'bank_account_type',
            'pix_key',
            'pix_key_type',
            'preferred_payout_method'
        ]);

        $user->update($data);

        \Log::info("Dados bancários atualizados pelo usuário ID: {$user->id}.");

        if ($request->wantsJson() || $request->ajax() || $request->isJson() || $request->header('X-Inertia') === null) {
            return response()->json([
                'success' => true,
                'message' => 'Dados bancários atualizados com sucesso!',
                'user' => $user->fresh(),
            ]);
        }

        return redirect()->back()->with('success', 'Dados bancários atualizados com sucesso!');
    }
}