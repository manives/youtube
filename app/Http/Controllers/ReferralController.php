<?php

namespace App\Http\Controllers;

use App\Models\Referral;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Carbon\Carbon;

class ReferralController extends Controller
{
    /**
     * Invite a friend and earn credits.
     */
    public function invite(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:120',
            'email' => 'required_without:phone|nullable|email',
            'phone' => 'required_without:email|nullable|string|max:20',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Por favor, preencha o e-mail ou telefone corretamente.',
                'errors' => $validator->errors()
            ], 422);
        }

        $user = auth()->user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Não autorizado.'], 401);
        }

        // Clean phone if provided
        $phone = $request->phone ? preg_replace('/\D/', '', $request->phone) : null;

        // Check if there is already a pending referral for this person from THIS referrer
        $existing = Referral::where('referrer_id', $user->id)
            ->where(function($q) use ($request, $phone) {
                if ($request->email) $q->where('referred_email', $request->email);
                if ($phone) $q->orWhere('referred_phone', $phone);
            })
            ->where('credits_awarded', false)
            ->where('expires_at', '>', now())
            ->first();

        $referralUrl = url('/') . '/?ref=' . $user->id;

        if ($existing) {
            return response()->json([
                'success' => true,
                'message' => 'Você já indicou este amigo! Ele tem 15 dias para se cadastrar.',
                'referral' => $existing,
                'referral_url' => $referralUrl
            ]);
        }

        $referral = Referral::create([
            'referrer_id' => $user->id,
            'referred_name' => $request->name,
            'referred_email' => $request->email,
            'referred_phone' => $phone,
            'expires_at' => Carbon::now()->addDays(15),
            'credits_awarded' => false
        ]);

        $referralUrl = url('/') . '/?ref=' . $user->id;

        return response()->json([
            'success' => true,
            'message' => 'Indicação enviada com sucesso! Compartilhe o link abaixo com seu amigo.',
            'referral' => $referral,
            'referral_url' => $referralUrl
        ]);
    }
}
