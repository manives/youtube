import React from 'react';
import { Head } from '@inertiajs/react';
import AuthCard from '@/Components/Auth/AuthCard';

/**
 * Unified Login Page
 * Now consumes the AuthCard orchestrator which handles its own atmosphere and logic.
 */
export default function Login({ initial_view, reset_token, reset_email, auth_role }) {
    return (
        <>
            <Head title="Acesso — compositor.top" />

            <div 
                className="w-full min-h-[100dvh] bg-[#2a2143] font-['Poppins'] relative box-border flex flex-col items-center justify-start md:justify-center overflow-x-hidden"
            >
                {/* The atmosphere (Waveform/Circles) is now managed internally by AuthCard */}
                <AuthCard 
                    mode="standalone" 
                    initialView={initial_view || (reset_token ? 'reset' : 'login')} 
                    initialToken={reset_token}
                    initialEmail={reset_email}
                    authRole={auth_role}
                />
            </div>
        </>
    );
}
