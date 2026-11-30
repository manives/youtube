import React from 'react';
import { Head } from '@inertiajs/react';
import AuthCard from '@/Components/Auth/AuthCard';

/**
 * Dedicated Reset Password Page
 * Part of the unified AuthCard ecosystem.
 */
export default function ResetPassword({ token, email }) {
    return (
        <>
            <Head title="Redefinir Senha — compositor.top" />

            <div 
                className="w-full min-h-[100dvh] bg-[#2a2143] font-['Poppins'] relative box-border flex flex-col items-center justify-center"
            >
                <AuthCard 
                    mode="standalone" 
                    initialView="reset" 
                    initialToken={token} 
                    initialEmail={email}
                />
            </div>
        </>
    );
}
