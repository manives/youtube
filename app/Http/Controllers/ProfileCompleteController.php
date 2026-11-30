<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Rules\CpfValidation;
use App\Rules\MinimumAgeRule;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;

class ProfileCompleteController extends Controller
{
    /**
     * Exibe o formulário de edição completa do perfil
     */
    public function edit()
    {
        $user = Auth::user();
        
        return view('admin.profile.complete', compact('user'));
    }

    /**
     * Atualiza os dados completos do perfil
     */
    public function update(Request $request)
    {
        $user = Auth::user();
        
        // Validações por fase
        $rules = [
            // Fase 1 - Dados Pessoais
            'nome_completo' => 'required|string|max:255',
            'nome_artistico' => ['nullable', 'string', 'max:40', function($attribute, $value, $fail) {
                if ($value) {
                    $validation = \App\Helpers\ArtistNameHelper::validateRules($value);
                    if (!$validation['success']) {
                        $fail($validation['message']);
                    }
                }
            }],
            'cpf' => ['required', 'string', 'max:14', 'unique:users,cpf,' . $user->id, new CpfValidation],
            'rg' => 'required|string|max:20',
            'org_expeditor' => 'required|string|max:10',
            'data_nascimento' => ['required', 'date', 'before:today', new MinimumAgeRule(18)],
            'nacionalidade' => 'required|string|max:50',
            
            // Fase 2 - Endereço
            'cep' => 'required|string|max:9',
            'logradouro' => 'required|string|max:255',
            'numero' => 'required|string|max:20',
            'complemento' => 'nullable|string|max:100',
            'bairro' => 'required|string|max:100',
            'cidade' => 'required|string|max:100',
            'estado' => 'required|string|size:2',
            
            // Fase 3 - Contato
            'phone' => 'required|string|max:20',
            'email' => 'required|email|max:255|unique:users,email,' . $user->id,
            'whatsapp' => 'required|string|max:20',
            'redes_sociais' => 'nullable|string|max:255',
            
            // Senha (opcional)
            'password' => 'nullable|string|min:8|confirmed',
            
            // Foto de perfil
            'profile_photo' => 'nullable|file|mimes:jpeg,png,jpg,gif,svg|max:51200', // 50MB
        ];

        $request->validate($rules);

        // Preparar dados para atualização
        $data = $request->only([
            'nome_completo',
            'nome_artistico',
            'cpf',
            'rg',
            'org_expeditor',
            'data_nascimento',
            'nacionalidade',
            'cep',
            'logradouro',
            'numero',
            'complemento',
            'bairro',
            'cidade',
            'estado',
            'phone',
            'email',
            'whatsapp',
            'redes_sociais',
        ]);

        // Atualizar senha se fornecida
        if ($request->filled('password')) {
            $data['password'] = Hash::make($request->password);
        }

        // Processar upload da foto de perfil
        if ($request->hasFile('profile_photo')) {
            // Deletar foto anterior se existir
            if ($user->profile_photo && Storage::disk('public')->exists($user->profile_photo)) {
                Storage::disk('public')->delete($user->profile_photo);
            }

            $file = $request->file('profile_photo');
            $extension = $file->getClientOriginalExtension();
            $filename = 'profile_' . $user->id . '_' . time() . '.' . $extension;
            
            $path = 'profile-photos/' . $filename;
            Storage::disk('public')->put($path, file_get_contents($file->getPathname()));
            
            $data['profile_photo'] = $path;
        }

        // Atualizar usuário
        $user->update($data);
        
        // Atualizar status dos dados
        $user->atualizarStatusDados();

        return redirect()->route('profile.complete.edit')
                        ->with('success', 'Perfil atualizado com sucesso!');
    }

    /**
     * Remove a foto de perfil
     */
    public function removePhoto()
    {
        $user = Auth::user();
        
        if ($user->profile_photo && Storage::disk('public')->exists($user->profile_photo)) {
            Storage::disk('public')->delete($user->profile_photo);
            $user->update(['profile_photo' => null]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Foto removida com sucesso!'
        ]);
    }

    /**
     * Valida CPF
     */
    public function validateCpf(Request $request)
    {
        $cpf = $request->input('cpf');
        $userId = $request->input('user_id');
        
        // Verificar se CPF já existe para outro usuário
        $exists = User::where('cpf', $cpf)
                     ->when($userId, function($query, $userId) {
                         return $query->where('id', '!=', $userId);
                     })
                     ->exists();

        return response()->json([
            'valid' => !$exists,
            'message' => $exists ? 'CPF já está em uso' : 'CPF disponível'
        ]);
    }

    /**
     * Busca endereço por CEP
     */
    public function buscarCep(Request $request)
    {
        $cep = preg_replace('/[^0-9]/', '', $request->input('cep'));
        
        if (strlen($cep) !== 8) {
            return response()->json([
                'success' => false,
                'message' => 'CEP inválido'
            ]);
        }

        // Simular busca de CEP (você pode integrar com uma API real)
        $endereco = [
            'logradouro' => '',
            'bairro' => '',
            'cidade' => '',
            'estado' => ''
        ];

        return response()->json([
            'success' => true,
            'data' => $endereco
        ]);
    }
}