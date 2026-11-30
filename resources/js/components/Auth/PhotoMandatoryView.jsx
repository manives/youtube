import React, { useState, useCallback } from 'react';
import { usePage, router } from '@inertiajs/react';
import Cropper from 'react-easy-crop';
import Swal from 'sweetalert2';
import { capitalizeProperName } from '@/Utils/NameFormatter';

/**
 * Shared Photo Mandatory View Component
 * Used post-registration to ensure user uploads a profile photo.
 */
export default function PhotoMandatoryView({ user, onFinish }) {
    const { auth } = usePage().props;
    const currentUser = user || auth?.user;
    const [image, setImage] = useState(null);
    const [artisticName, setArtisticName] = useState(currentUser?.artistic_name || '');
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});

    const isArtisticRequired = currentUser?.is_compositor || currentUser?.is_singer;

    const onCropComplete = useCallback((croppedArea, croppedAreaPixels) => {
        setCroppedAreaPixels(croppedAreaPixels);
    }, []);

    const onFileChange = async (e) => {
        if (e.target.files && e.target.files.length > 0) {
            const file = e.target.files[0];
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => setImage(reader.result);
        }
    };

    const handleSave = async () => {
        if (isArtisticRequired && !artisticName.trim()) {
            setErrors({ artistic_name: 'O nome artístico é obrigatório para o seu perfil.' });
            return;
        }

        if (!croppedAreaPixels) {
            Swal.fire({
                icon: 'warning',
                title: 'Ajuste sua foto',
                text: 'Por favor, selecione e ajuste uma foto antes de continuar.'
            });
            return;
        }

        setLoading(true);
        try {
            const canvas = document.createElement('canvas');
            const img = new Image();
            img.src = image;
            await new Promise(resolve => img.onload = resolve);
            
            canvas.width = croppedAreaPixels.width;
            canvas.height = croppedAreaPixels.height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(
                img,
                croppedAreaPixels.x, croppedAreaPixels.y,
                croppedAreaPixels.width, croppedAreaPixels.height,
                0, 0,
                croppedAreaPixels.width, croppedAreaPixels.height
            );

            canvas.toBlob(async (blob) => {
                const formData = new FormData();
                formData.append('profile_photo', blob, 'avatar.jpg');
                formData.append('name', currentUser?.name || '');
                formData.append('artistic_name', artisticName);
                formData.append('email', currentUser?.email || '');
                formData.append('_method', 'PUT');

                router.post('/profile/update', formData, {
                    onSuccess: () => {
                        Swal.fire({
                            icon: 'success',
                            title: 'Perfil Completo!',
                            text: 'Sua foto foi salva com sucesso.',
                            timer: 2000,
                            showConfirmButton: false
                        }).then(() => onFinish?.());
                    },
                    onError: () => setLoading(false)
                });
            }, 'image/jpeg');
        } catch (e) {
            setLoading(false);
        }
    };

    if (!image) {
        return (
            <div className="w-full flex flex-col items-center py-4">
                <div className="w-32 h-32 rounded-full bg-slate-50 border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 mb-8 overflow-hidden group hover:border-indigo-400 transition-all relative">
                    <i className="fas fa-camera text-3xl mb-2 group-hover:scale-110 transition-transform"></i>
                    <span className="text-[16px] font-black uppercase tracking-tighter">Escolher Foto</span>
                    <input 
                        type="file" 
                        accept="image/*" 
                        onChange={onFileChange} 
                        className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                </div>
                
                <div className="text-center mb-8 px-4">
                    <p className="text-[16px] font-bold text-slate-600 leading-tight">Uma foto profissional aumenta em 80% as chances de venda!</p>
                </div>

                <label className="w-full h-14 bg-indigo-600 text-white rounded-full font-black uppercase tracking-widest text-[16px] shadow-lg shadow-indigo-600/20 active:scale-95 transition-all flex items-center justify-center cursor-pointer">
                    <i className="fas fa-upload mr-3"></i>
                    Selecionar Imagem
                    <input type="file" accept="image/*" onChange={onFileChange} className="hidden" />
                </label>
            </div>
        );
    }

    return (
        <div className="w-full flex flex-col items-center">
            <div className="relative w-full h-64 bg-slate-900 rounded-3xl overflow-hidden mb-6">
                <Cropper
                    image={image}
                    crop={crop}
                    zoom={zoom}
                    aspect={1}
                    onCropChange={setCrop}
                    onCropComplete={onCropComplete}
                    onZoomChange={setZoom}
                />
            </div>

            <div className="w-full px-4 mb-8">
                <p className="text-center text-[16px] font-bold text-slate-400 mb-4">Ajuste sua foto no círculo</p>
                <input
                    type="range"
                    value={zoom}
                    min={1}
                    max={3}
                    step={0.1}
                    aria-labelledby="Zoom"
                    onChange={(e) => setZoom(e.target.value)}
                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
            </div>

            {/* ARTISTIC NAME FIELD */}
            <div className="w-full px-4 mb-8">
                <label className="block text-[14px] font-black uppercase tracking-widest text-slate-400 mb-2 px-1">
                    Nome Artístico {isArtisticRequired && <span className="text-rose-500">*</span>}
                </label>
                <div className="relative">
                    <img src="/images/login/icon-user-logiin.svg" className="absolute left-6 top-1/2 -translate-y-1/2 w-4 opacity-40" alt="" />
                    <input 
                        type="text"
                        value={artisticName}
                        onChange={(e) => {
                            setArtisticName(capitalizeProperName(e.target.value, false, true));
                            if (errors.artistic_name) setErrors({});
                        }}
                        placeholder="Ex: MC Exemplo / Banda X"
                        className={`w-full h-[57px] pl-[60px] pr-5 border ${errors.artistic_name ? 'border-rose-500 bg-rose-50' : 'border-slate-200 bg-white'} rounded-full focus:border-indigo-500 outline-none transition-all font-['Outfit'] font-bold text-[16px] text-black placeholder:font-normal`}
                    />
                </div>
                {errors.artistic_name && (
                    <p className="text-[12px] font-bold text-rose-500 mt-2 px-5 animate-pulse">
                        {errors.artistic_name}
                    </p>
                )}
                {isArtisticRequired && !artisticName && !errors.artistic_name && (
                    <p className="text-[11px] font-medium text-slate-400 mt-2 px-5 italic">
                        Como você marcou {currentUser?.is_compositor ? 'Compositor' : ''} {currentUser?.is_compositor && currentUser?.is_singer ? 'e' : ''} {currentUser?.is_singer ? 'Cantor' : ''}, o nome artístico é necessário.
                    </p>
                )}
            </div>

            <div className="flex gap-3 w-full">
                <button 
                    onClick={() => setImage(null)}
                    className="flex-1 h-14 border-2 border-slate-100 text-slate-400 rounded-full font-black uppercase tracking-widest text-[16px] hover:bg-slate-50 transition-all"
                >
                    Voltar
                </button>
                <button 
                    disabled={loading}
                    onClick={handleSave}
                    className="flex-[2] h-14 bg-indigo-600 text-white rounded-full font-black uppercase tracking-widest text-[16px] shadow-lg shadow-indigo-600/20 active:scale-95 transition-all flex items-center justify-center"
                >
                    {loading ? <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Salvar Foto'}
                </button>
            </div>
        </div>
    );
}
