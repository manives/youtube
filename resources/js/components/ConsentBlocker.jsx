import React, { useEffect, useState } from 'react';
import { usePage, useForm, router } from '@inertiajs/react';
import LegalTermsModal from '@/Components/Legal/LegalTermsModal';
import Swal from 'sweetalert2';

const ConsentBlocker = () => {
    const { props } = usePage();
    const { pending_consents, auth } = props;
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    
    const currentConsent = pending_consents?.[0];

    const { post, processing, setData } = useForm({
        type: currentConsent?.type || '',
        title: currentConsent?.title || '',
        version: currentConsent?.version || '',
        context_key: currentConsent?.context_key || null,
    });

    // Sincroniza o form quando o conteúdo muda
    useEffect(() => {
        if (currentConsent) {
            setData({
                type: currentConsent.type,
                title: currentConsent.title,
                version: currentConsent.version,
                context_key: currentConsent.context_key || null,
            });
        }
    }, [currentConsent?.type, currentConsent?.title, currentConsent?.version]);

    // Se não houver pendências, não renderiza nada
    if (!auth?.user || !pending_consents || pending_consents.length === 0) {
        return null;
    }

    const handleAccept = () => {
        post(route('hitmaker.auth.consent'), {
            preserveScroll: true,
        });
    };

    const handleDecline = () => {
        if (isLoggingOut) return;

        Swal.fire({
            title: 'Declinar e Sair?',
            text: 'Para acessar a plataforma é necessário aceitar os termos legais atualizados. Ao declinar, sua sessão será encerrada e você será desconectado.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#e11d48',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, sair do sistema',
            cancelButtonText: 'Voltar aos termos',
            reverseButtons: true
        }).then((result) => {
            if (result.isConfirmed) {
                setIsLoggingOut(true);
                router.post('/logout', {}, {
                    onFinish: () => {
                        window.location.href = '/login';
                    }
                });
            }
        });
    };

    return (
        <LegalTermsModal
            isOpen={true}
            isBlocking={true}
            documents={pending_consents}
            currentDocIndex={0}
            onAccept={handleAccept}
            onDecline={handleDecline}
            isSubmitting={processing || isLoggingOut}
            requireScroll={true}
            sidebarTitle="Atualização Importante"
            sidebarDescription="Para garantir a transparência e segurança de todos, atualizamos nossos documentos legais."
            mobileHeaderTitle="Atualização de Termos"
            actionButtonText="Concordar e Continuar"
            declineButtonText="Declinar e Sair"
            badgeText="Revisão Necessária"
        />
    );
};

export default ConsentBlocker;

