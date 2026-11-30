import React, { useState, useCallback, useEffect } from 'react';
import Cropper from 'react-easy-crop';
import { router, usePage } from '@inertiajs/react';
import Swal from 'sweetalert2';
import ModalHeader from '@/components/ModalHeader';

export default function ImageCropModal() {
    const { auth } = usePage().props;
    const [isOpen, setIsOpen] = useState(false);
    const [image, setImage] = useState(null);
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const handleOpen = (e) => {
            const file = e.detail.file;
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => {
                setImage(reader.result);
                setIsOpen(true);
            };
        };
        window.addEventListener('openImageCropModal', handleOpen);
        return () => window.removeEventListener('openImageCropModal', handleOpen);
    }, []);

    const onCropComplete = useCallback((croppedArea, croppedAreaPixels) => {
        setCroppedAreaPixels(croppedAreaPixels);
    }, []);

    const createImage = (url) =>
        new Promise((resolve, reject) => {
            const image = new Image();
            image.addEventListener('load', () => resolve(image));
            image.addEventListener('error', (error) => reject(error));
            image.setAttribute('crossOrigin', 'anonymous');
            image.src = url;
        });

    const getCroppedImg = async (imageSrc, pixelCrop) => {
        if (!pixelCrop || !imageSrc) {
            throw new Error("Dados de recorte inválidos.");
        }

        const image = await createImage(imageSrc);
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        if (!ctx) {
            throw new Error("Não foi possível criar o contexto do canvas.");
        }

        canvas.width = pixelCrop.width;
        canvas.height = pixelCrop.height;

        ctx.drawImage(
            image,
            pixelCrop.x,
            pixelCrop.y,
            pixelCrop.width,
            pixelCrop.height,
            0,
            0,
            pixelCrop.width,
            pixelCrop.height
        );

        return new Promise((resolve, reject) => {
            canvas.toBlob((blob) => {
                if (!blob) {
                    reject(new Error('Falha ao gerar o arquivo da imagem.'));
                    return;
                }
                resolve(blob);
            }, 'image/jpeg', 0.85); // 85% qualidade
        });
    };

    const handleSave = async () => {
        if (!croppedAreaPixels) {
            Swal.fire('Aviso', 'Ajuste a imagem antes de salvar.', 'warning');
            return;
        }

        setLoading(true);
        try {
            const croppedImageBlob = await getCroppedImg(image, croppedAreaPixels);
            const formData = new FormData();
            formData.append('profile_photo', croppedImageBlob, 'profile.jpg');
            formData.append('name', auth.user.name);
            formData.append('email', auth.user.email);
            formData.append('_method', 'PUT');

            router.post('/profile/update', formData, {
                forceFormData: true,
                onSuccess: () => {
                    setIsOpen(false);
                    Swal.fire({
                        icon: 'success',
                        title: 'Foto atualizada!',
                        text: 'Sua foto de perfil foi sincronizada em todo o painel.',
                        timer: 2000,
                        showConfirmButton: false
                    });
                },
                onError: (errors) => {
                    console.error('Inertia Error:', errors);
                    const firstError = Object.values(errors)[0];
                    Swal.fire('Erro no Servidor', firstError || 'Não foi possível salvar a foto.', 'error');
                },
                onFinish: () => setLoading(false)
            });
        } catch (e) {
            console.error('JS Error:', e);
            Swal.fire({
                icon: 'error',
                title: 'Erro de Processamento',
                text: e.message || 'Não foi possível processar a imagem localmente.',
            });
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-md" onClick={() => !loading && setIsOpen(false)}></div>
            <div className="relative bg-white w-full max-w-2xl rounded-[40px] overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-300">
                <ModalHeader
                    title="Ajustar Foto de Perfil"
                    subtitle="Recorte e centralize a imagem para obter o enquadramento ideal."
                    icon="fas fa-crop-alt"
                    onClose={() => setIsOpen(false)}
                    roundedTop="rounded-t-[40px]"
                />

                <div className="relative h-96 bg-slate-100">
                    <Cropper
                        image={image}
                        crop={crop}
                        zoom={zoom}
                        aspect={1}
                        onCropChange={setCrop}
                        onCropComplete={onCropComplete}
                        onZoomChange={setZoom}
                        cropShape="round"
                        showGrid={false}
                    />
                </div>

                <div className="p-8 space-y-6">
                    <div className="flex items-center gap-4">
                        <i className="fas fa-search-minus text-slate-400"></i>
                        <input
                            type="range"
                            value={zoom}
                            min={1}
                            max={3}
                            step={0.1}
                            aria-labelledby="Zoom"
                            onChange={(e) => setZoom(e.target.value)}
                            className="flex-1 h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                        />
                        <i className="fas fa-search-plus text-slate-400"></i>
                    </div>

                    <div className="flex gap-4">
                        <button 
                            disabled={loading}
                            onClick={() => setIsOpen(false)}
                            className="flex-1 py-4 rounded-2xl font-black text-slate-500 bg-slate-100 hover:bg-slate-200 transition-all"
                        >
                            Cancelar
                        </button>
                        <button 
                            disabled={loading}
                            onClick={handleSave}
                            className="flex-1 py-4 rounded-2xl font-black text-white bg-indigo-600 hover:bg-indigo-700 shadow-xl shadow-indigo-600/30 transition-all flex items-center justify-center gap-2"
                        >
                            {loading ? <i className="fas fa-spinner fa-spin"></i> : <><i className="fas fa-check"></i> Salvar Foto</>}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
