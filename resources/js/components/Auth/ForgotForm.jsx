import { useForm, usePage } from '@inertiajs/react';

/**
 * Shared Forgot Password Form Component
 * Matches "Image 1" design equilibrium.
 */
export default function ForgotForm({ onSuccess, onSwitch }) {
    const { flash } = usePage().props;
    const { data, setData, post, processing, errors } = useForm({
        email: '',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        const url = route('hitmaker.auth.forgot-password') === '#' ? '/hitmaker/auth/forgot-password' : route('hitmaker.auth.forgot-password');
        post(url, {
            onSuccess: () => onSuccess?.(),
        });
    };

    return (
        <form onSubmit={handleSubmit} className="w-full space-y-3">
            {(flash?.success || flash?.message) && (
                <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 mb-4">
                    <p className="text-[13px] font-bold text-emerald-600 leading-tight">
                        {flash.success || flash.message}
                    </p>
                </div>
            )}

            <div className="relative w-full mb-[12px]">
                <i className="fas fa-user absolute left-6 top-[28.5px] -translate-y-1/2 text-[#6e57ab] opacity-60 text-sm"></i>
                <input 
                    type="text"
                    value={data.email}
                    onChange={e => setData('email', e.target.value)}
                    placeholder="E-mail ou Telefone"
                    className="w-full h-[57px] rounded-full border border-slate-200 pl-[60px] pr-6 focus:border-indigo-500 outline-none transition-all font-['Outfit'] font-bold text-[16px] bg-white text-black placeholder:font-normal"
                />
                {errors.email && <p className="text-[12px] font-bold text-rose-500 px-6 mt-1.5">{errors.email}</p>}
            </div>

            <button 
                disabled={processing}
                className="w-full h-[57px] bg-gradient-to-r from-[#886adf] to-[#a78bfa] text-white border-none rounded-full text-[16px] font-bold font-['Outfit'] shadow-lg shadow-indigo-600/20 active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-60 cursor-pointer"
            >
                {processing ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Enviar Link'}
            </button>
        </form>
    );
}
