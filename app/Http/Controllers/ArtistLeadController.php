<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\ArtistLead;
use App\Mail\ArtistLeadConfirmationMail;
use Illuminate\Support\Facades\Mail;

class ArtistLeadController extends Controller
{
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:artist_leads,email'
        ]);

        try {
            $lead = ArtistLead::create($validated);
            
            // Send confirmation email
            Mail::to($lead->email)->send(new ArtistLeadConfirmationMail($lead->name));

            return response()->json([
                'success' => true,
                'message' => 'Cadastro realizado com sucesso!'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erro ao realizar cadastro. Tente novamente mais tarde.'
            ], 500);
        }
    }
}
