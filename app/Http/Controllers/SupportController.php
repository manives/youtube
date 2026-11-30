<?php

namespace App\Http\Controllers;

use App\Models\SupportMessage;
use App\Models\SupportTicket;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class SupportController extends Controller
{
    /**
     * List all tickets for the authenticated user
     */
    public function index()
    {
        $tickets = SupportTicket::where('user_id', auth()->id())
            ->with('lastMessage')
            ->orderBy('updated_at', 'desc')
            ->get()
            ->map(function ($ticket) {
                return array_merge($ticket->toArray(), [
                    'status_info' => $ticket->status_info
                ]);
            });

        return Inertia::render('Support/Index', [
            'tickets' => $tickets
        ]);
    }

    /**
     * Show form to create a new ticket
     */
    public function create()
    {
        return Inertia::render('Support/Create');
    }

    /**
     * Store a new ticket and initial message
     */
    public function store(Request $request)
    {
        $request->validate([
            'subject' => 'required|string|max:255',
            'category' => 'required|string',
            'message' => 'required_without:attachments|nullable|string',
            'attachments.*' => 'nullable|file|mimes:jpg,jpeg,png,pdf,mp3,wav|max:10240',
        ]);

        $ticket = SupportTicket::create([
            'user_id' => auth()->id(),
            'subject' => $request->subject,
            'category' => $request->category,
            'status' => 'open',
        ]);

        $attachmentPaths = [];
        if ($request->hasFile('attachments')) {
            foreach ($request->file('attachments') as $file) {
                $path = $file->store('support/attachments', 'public');
                $attachmentPaths[] = $path;
            }
        }

        SupportMessage::create([
            'support_ticket_id' => $ticket->id,
            'user_id' => auth()->id(),
            'message' => $request->message ?? "",
            'attachments' => $attachmentPaths,
            'is_admin' => false,
        ]);

        // ✅ Notificar Administradores e Equipe de Suporte
        try {
            \App\Services\NotificationService::notifySupportTicketCreated($ticket, auth()->user());
        } catch (\Throwable $e) {
            \Log::warning("Erro ao notificar suporte sobre novo chamado: " . $e->getMessage());
        }

        return redirect()->route('support.show', $ticket->id)
            ->with('success', 'Chamado aberto com sucesso!');
    }

    /**
     * Store a guest support ticket (for registration validation inconsistency)
     */
    public function storeGuestTicket(Request $request)
    {
        $request->validate([
            'name' => 'required|string|min:3|max:255',
            'cpf' => 'required|string',
            'email' => 'required|email|max:255',
            'subject' => 'required|string|max:255',
            'message' => 'required|string|min:5',
        ], [
            'name.required' => 'Informe seu nome completo.',
            'cpf.required' => 'Informe o CPF.',
            'email.required' => 'Informe seu e-mail para que possamos responder.',
            'email.email' => 'Informe um e-mail válido.',
            'subject.required' => 'Informe o assunto do chamado.',
            'message.required' => 'Informe a mensagem descrevendo o ocorrido.',
        ]);

        $cleanCpf = preg_replace('/\D/', '', $request->cpf);

        $ticket = SupportTicket::create([
            'user_id' => null,
            'guest_name' => $request->name,
            'guest_email' => $request->email,
            'guest_cpf' => $cleanCpf,
            'subject' => $request->subject,
            'category' => 'Inconsistência Validação de CPF',
            'priority' => 'high',
            'status' => 'open',
        ]);

        SupportMessage::create([
            'support_ticket_id' => $ticket->id,
            'user_id' => null,
            'is_admin' => false,
            'message' => $request->message . "\n\n--- Informações Fornecidas ---\nNome: {$request->name}\nCPF: {$request->cpf}\nE-mail para resposta: {$request->email}",
        ]);

        try {
            \App\Services\NotificationService::notifySupportTicketCreated($ticket, null);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("Erro ao notificar suporte sobre chamado de inconsistência: " . $e->getMessage());
        }

        return response()->json([
            'success'     => true,
            'ticket_id'   => $ticket->id,
            'ticket_code' => '#' . $ticket->id,
            'message'     => "Chamado #{$ticket->id} aberto com sucesso! Nosso time de especialistas irá analisar o ocorrido.",
        ]);
    }

    /**
     * Show a specific ticket and its messages
     */
    public function show(SupportTicket $ticket)
    {
        // Ensure user owns the ticket
        if ($ticket->user_id !== auth()->id()) {
            abort(403);
        }

        $ticket->load(['messages.user']);
        
        return Inertia::render('Support/Show', [
            'ticket' => array_merge($ticket->toArray(), [
                'status_info' => $ticket->status_info
            ])
        ]);
    }

    /**
     * User or Admin adds a reply to a ticket
     */
    public function storeMessage(Request $request, SupportTicket $ticket)
    {
        $isAdmin = auth()->user()->hasRole('admin') || auth()->user()->hasRole('super-admin');

        if ($ticket->user_id !== auth()->id() && !$isAdmin) {
            abort(403);
        }

        $request->validate([
            'message' => 'required_without:attachments|nullable|string',
            'attachments.*' => 'nullable|file|mimes:jpg,jpeg,png,pdf,mp3,wav|max:10240',
        ]);

        $attachmentPaths = [];
        if ($request->hasFile('attachments')) {
            foreach ($request->file('attachments') as $file) {
                $path = $file->store('support/attachments', 'public');
                $attachmentPaths[] = $path;
            }
        }

        SupportMessage::create([
            'support_ticket_id' => $ticket->id,
            'user_id' => auth()->id(),
            'message' => $request->message ?? "",
            'attachments' => $attachmentPaths,
            'is_admin' => $isAdmin,
        ]);

        if ($isAdmin) {
            $ticket->update(['status' => 'replied']);
            // ✅ Notificar o Usuário sobre a resposta do Suporte
            try {
                \App\Services\NotificationService::notifySupportTicketReplied($ticket, $request->message ?? "Resposta da equipe de suporte.");
            } catch (\Throwable $e) {
                \Log::warning("Erro ao notificar cliente sobre resposta do suporte: " . $e->getMessage());
            }
        } else {
            $ticket->update(['status' => 'customer_reply']);
            // ✅ Notificar Administradores e Equipe de Suporte sobre a nova resposta do cliente
            try {
                \App\Services\NotificationService::notifySupportCustomerReplied($ticket, auth()->user());
            } catch (\Throwable $e) {
                \Log::warning("Erro ao notificar suporte sobre resposta do cliente: " . $e->getMessage());
            }
        }

        return back()->with('success', 'Mensagem enviada!');
    }

    /**
     * Resolve / Finaliza o chamado de suporte
     */
    public function resolve(SupportTicket $ticket)
    {
        $isAdmin = auth()->user()->hasRole('admin') || auth()->user()->hasRole('super-admin');

        if ($ticket->user_id !== auth()->id() && !$isAdmin) {
            abort(403);
        }

        $ticket->update(['status' => 'closed']);

        // ✅ Notificar o Usuário sobre a conclusão do Chamado
        try {
            \App\Services\NotificationService::notifySupportTicketResolved($ticket);
        } catch (\Throwable $e) {
            \Log::warning("Erro ao notificar finalização do ticket: " . $e->getMessage());
        }

        return back()->with('success', 'Chamado finalizado com sucesso!');
    }
}


