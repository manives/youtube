import React, { useState, useRef, useEffect } from 'react';
import { usePage } from '@inertiajs/react';
import axios from 'axios';
import Swal from 'sweetalert2';
import ModalHeader from '@/components/ModalHeader';
import PhoneInput from '@/components/DashboardV2/Form/PhoneInput';

export default function KycTab({ user, onReloadUser }) {
    const { props } = usePage();
    const support_whatsapp = props?.support_whatsapp || props?.auth?.support_whatsapp || '5571988855400';
    const [whatsappSupport, setWhatsappSupport] = useState(support_whatsapp);
    const [loading, setLoading] = useState(false);

    // Estados do Telefone
    const [phone, setPhone] = useState(user?.whatsapp || user?.phone || '');
    const [phoneCode, setPhoneCode] = useState(user?.phone_validation_code || null);
    
    // Estados de Documentos
    const [documentType, setDocumentType] = useState(user?.document_type || 'RG');
    const [frontFile, setFrontFile] = useState(null);
    const [backFile, setBackFile] = useState(null);
    const [frontPreview, setFrontPreview] = useState(null);
    const [backPreview, setBackPreview] = useState(null);

    const [localDocStatus, setLocalDocStatus] = useState(user?.document_status || 'PENDING_VERIFICATION');
    const [localDocType, setLocalDocType] = useState(user?.document_type || 'RG');
    const [localDocFrontUrl, setLocalDocFrontUrl] = useState(user?.document_front_url || null);
    const [localDocBackUrl, setLocalDocBackUrl] = useState(user?.document_back_url || null);
    const [isReplacingDocs, setIsReplacingDocs] = useState(false);

    // Estados de Selfie
    const [selfieFile, setSelfieFile] = useState(null);
    const [selfiePreview, setSelfiePreview] = useState(null);
    const [localSelfieStatus, setLocalSelfieStatus] = useState(user?.selfie_status || 'PENDING_VERIFICATION');
    const [localSelfieUrl, setLocalSelfieUrl] = useState(user?.selfie_url || null);
    const [isRetakingSelfie, setIsRetakingSelfie] = useState(false);

    // Estados de Verificação de E-mail
    const [isSendingEmailVerification, setIsSendingEmailVerification] = useState(false);
    const [emailSentSuccess, setEmailSentSuccess] = useState(false);
    const [emailCooldown, setEmailCooldown] = useState(0);

    // Cooldown timer de e-mail
    useEffect(() => {
        if (emailCooldown <= 0) return;
        const timer = setInterval(() => {
            setEmailCooldown((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(timer);
    }, [emailCooldown]);

    const handleSendEmailVerification = async () => {
        if (isSendingEmailVerification || emailCooldown > 0) return;
        setIsSendingEmailVerification(true);
        try {
            const url = typeof route === 'function' ? route('verification.send') : '/email/verification-notification';
            const response = await axios.post(url);
            setEmailSentSuccess(true);
            setEmailCooldown(60);
            Swal.fire({
                icon: 'success',
                title: 'Link Enviado! ✉️',
                text: response.data?.message || `Enviamos um link de verificação para ${user?.email}. Abra seu e-mail e clique no link para validar.`,
                confirmButtonColor: '#4f46e5'
            });
        } catch (error) {
            console.error('Erro ao enviar link de verificação de e-mail:', error);
            const msg = error.response?.data?.message || 'Não foi possível enviar o link de verificação no momento. Tente novamente mais tarde.';
            Swal.fire({
                icon: 'error',
                title: 'Falha no Envio',
                text: msg,
                confirmButtonColor: '#ef4444'
            });
        } finally {
            setIsSendingEmailVerification(false);
        }
    };

    // Modal de Visualização de Arquivos e Imagens com Zoom & Pan
    const [previewModal, setPreviewModal] = useState({
        isOpen: false,
        title: '',
        imageUrl: '',
        isPdf: false,
    });
    const [previewZoom, setPreviewZoom] = useState(100); // 100% até 300%
    const [previewPan, setPreviewPan] = useState({ x: 0, y: 0 });
    const [isDraggingImage, setIsDraggingImage] = useState(false);
    const dragStartRef = useRef({ x: 0, y: 0 });
    const previewContainerRef = useRef(null);
    const previewImgRef = useRef(null);

    // Cálculo dinâmico e reativo do Score KYC (Total 100 Pts)
    const currentKycScore = React.useMemo(() => {
        let score = 0;
        if (user?.email_verified_at || user?.email_verified) score += 10;
        if (user?.cpf_verified || user?.cpf) score += 20;
        if (user?.phone_verified || user?.phone_verified_at) score += 10;
        if (user?.document_status === 'APPROVED' || localDocStatus === 'APPROVED') score += 25;
        if (user?.selfie_status === 'APPROVED' || localSelfieStatus === 'APPROVED') score += 25;
        if (user?.withdrawal_approved) score += 10;
        return score;
    }, [user, localDocStatus, localSelfieStatus]);

    const formatCpf = (val) => {
        if (!val) return 'CPF Não Informado';
        const digits = String(val).replace(/\D/g, '');
        if (digits.length === 11) {
            return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
        }
        return val;
    };

    const clampPan = (newX, newY, zoom = previewZoom) => {
        if (zoom <= 100) return { x: 0, y: 0 };
        if (!previewImgRef.current || !previewContainerRef.current) {
            return { x: newX, y: newY };
        }

        const scale = zoom / 100;
        const containerWidth = previewContainerRef.current.clientWidth || 600;
        const containerHeight = previewContainerRef.current.clientHeight || 400;
        
        const baseWidth = previewImgRef.current.offsetWidth || previewImgRef.current.clientWidth || (containerWidth * 0.85);
        const baseHeight = previewImgRef.current.offsetHeight || previewImgRef.current.clientHeight || (containerHeight * 0.85);

        const scaledWidth = baseWidth * scale;
        const scaledHeight = baseHeight * scale;

        // Limite máximo para evitar que a imagem saia do campo de visão e mostre o fundo preto
        const maxPanX = Math.max(0, (scaledWidth - containerWidth) / 2);
        const maxPanY = Math.max(0, (scaledHeight - containerHeight) / 2);

        const clampedX = Math.max(-maxPanX, Math.min(maxPanX, newX));
        const clampedY = Math.max(-maxPanY, Math.min(maxPanY, newY));

        return { x: clampedX, y: clampedY };
    };

    const openPreviewModal = (title, imageUrl, isPdf = false, isVideo = false) => {
        if (!imageUrl) return;
        setPreviewZoom(100);
        setPreviewPan({ x: 0, y: 0 });
        setIsDraggingImage(false);
        const detectedVideo = isVideo || (typeof imageUrl === 'string' && (imageUrl.toLowerCase().includes('.webm') || imageUrl.toLowerCase().includes('.mp4') || imageUrl.toLowerCase().includes('selfie-file') || imageUrl.startsWith('blob:')));
        setPreviewModal({
            isOpen: true,
            title,
            imageUrl,
            isPdf: !detectedVideo && (isPdf || (typeof imageUrl === 'string' && imageUrl.toLowerCase().endsWith('.pdf')) || imageUrl === 'pdf'),
            isVideo: detectedVideo
        });
    };

    const closePreviewModal = () => {
        setPreviewModal(prev => ({ ...prev, isOpen: false }));
        setPreviewZoom(100);
        setPreviewPan({ x: 0, y: 0 });
        setIsDraggingImage(false);
    };

    const handleZoomIn = () => {
        const nextZoom = Math.min(300, previewZoom + 25);
        setPreviewZoom(nextZoom);
        setPreviewPan(prev => clampPan(prev.x, prev.y, nextZoom));
    };

    const handleZoomOut = () => {
        const nextZoom = Math.max(100, previewZoom - 25);
        setPreviewZoom(nextZoom);
        if (nextZoom === 100) {
            setPreviewPan({ x: 0, y: 0 });
        } else {
            setPreviewPan(prev => clampPan(prev.x, prev.y, nextZoom));
        }
    };

    const handleSetZoom = (level) => {
        const clamped = Math.max(100, Math.min(300, level));
        setPreviewZoom(clamped);
        if (clamped === 100) {
            setPreviewPan({ x: 0, y: 0 });
        } else {
            setPreviewPan(prev => clampPan(prev.x, prev.y, clamped));
        }
    };

    const handleResetZoomAndPan = () => {
        setPreviewZoom(100);
        setPreviewPan({ x: 0, y: 0 });
    };

    // Pan / Drag Handlers (Mouse)
    const handleMouseDownPan = (e) => {
        if (previewZoom <= 100) return;
        e.preventDefault();
        setIsDraggingImage(true);
        dragStartRef.current = { x: e.clientX - previewPan.x, y: e.clientY - previewPan.y };
    };

    const handleMouseMovePan = (e) => {
        if (!isDraggingImage || previewZoom <= 100) return;
        e.preventDefault();
        const rawX = e.clientX - dragStartRef.current.x;
        const rawY = e.clientY - dragStartRef.current.y;
        setPreviewPan(clampPan(rawX, rawY, previewZoom));
    };

    const handleMouseUpPan = () => {
        setIsDraggingImage(false);
    };

    // Pan / Drag Handlers (Touch)
    const handleTouchStartPan = (e) => {
        if (previewZoom <= 100 || e.touches.length !== 1) return;
        setIsDraggingImage(true);
        const touch = e.touches[0];
        dragStartRef.current = { x: touch.clientX - previewPan.x, y: touch.clientY - previewPan.y };
    };

    const handleTouchMovePan = (e) => {
        if (!isDraggingImage || previewZoom <= 100 || e.touches.length !== 1) return;
        const touch = e.touches[0];
        const rawX = touch.clientX - dragStartRef.current.x;
        const rawY = touch.clientY - dragStartRef.current.y;
        setPreviewPan(clampPan(rawX, rawY, previewZoom));
    };

    const handleTouchEndPan = () => {
        setIsDraggingImage(false);
    };

    // Mouse Wheel Zoom
    const handleWheelZoom = (e) => {
        if (previewModal.isPdf) return;
        e.preventDefault();
        if (e.deltaY < 0) {
            handleZoomIn();
        } else {
            handleZoomOut();
        }
    };

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && previewModal.isOpen) {
                closePreviewModal();
            }
        };
        if (previewModal.isOpen) {
            window.addEventListener('keydown', handleKeyDown);
        }
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [previewModal.isOpen]);

    useEffect(() => {
        if (user) {
            setPhone(user.whatsapp || user.phone || '');
            setPhoneCode(user.phone_validation_code || null);
            setLocalDocStatus(user.document_status || 'PENDING_VERIFICATION');
            setLocalDocType(user.document_type || 'RG');
            setLocalDocFrontUrl(user.document_front_url || null);
            setLocalDocBackUrl(user.document_back_url || null);
            setLocalSelfieStatus(user.selfie_status || 'PENDING_VERIFICATION');
            setLocalSelfieUrl(user.selfie_url || null);
            if (user.document_type) setDocumentType(user.document_type);
        }
    }, [user]);

    // Polling em tempo real do status do telefone enquanto o telefone não estiver verificado
    useEffect(() => {
        if (user?.phone_verified || user?.phone_verified_at) return;

        const checkPhoneStatus = async () => {
            try {
                const res = await axios.get('/profile/kyc/phone-status');
                if (res.data?.success) {
                    if (res.data.phone_code !== undefined && res.data.phone_code !== phoneCode) {
                        setPhoneCode(res.data.phone_code);
                    }
                    if (res.data.phone_verified && onReloadUser) {
                        onReloadUser();
                    }
                    if (res.data.support_whatsapp) {
                        setWhatsappSupport(res.data.support_whatsapp);
                    }
                }
            } catch (e) {}
        };

        const interval = setInterval(checkPhoneStatus, 4000);
        return () => clearInterval(interval);
    }, [user?.phone_verified, user?.phone_verified_at, phoneCode, onReloadUser]);

    const hasUploadedDocs = (localDocStatus === 'PENDING_REVIEW' || localDocStatus === 'APPROVED') || Boolean(localDocFrontUrl || localDocBackUrl);
    const hasUploadedSelfie = (localSelfieStatus === 'PENDING_REVIEW' || localSelfieStatus === 'APPROVED') || Boolean(localSelfieUrl);

    // Câmera Selfie em Tempo Real & Ajustes de Imagem
    const DEFAULT_CAMERA_PARAMS = {
        exposure: 100,      // 50 a 150
        contrast: 100,      // 50 a 150
        saturation: 100,    // 0 a 200
        temperature: 0,     // -50 a 50
        tint: 0,            // -50 a 50
        highlights: 0,      // -50 a 50
        shadows: 0,         // -50 a 50
    };

    const [cameraParams, setCameraParams] = useState(DEFAULT_CAMERA_PARAMS);
    const [showAdjustments, setShowAdjustments] = useState(false);


    const updateCameraParam = (key, val) => {
        setCameraParams(prev => ({ ...prev, [key]: val }));
    };

    const resetCameraParams = () => {
        setCameraParams(DEFAULT_CAMERA_PARAMS);
    };

    const getCameraFilterString = (params) => {
        const {
            exposure = 100,
            contrast = 100,
            saturation = 100,
            temperature = 0,
            tint = 0,
            highlights = 0,
            shadows = 0
        } = params;

        const totalBrightness = Math.max(10, Math.min(200, exposure + highlights * 0.3 + shadows * 0.2));
        const totalContrast = Math.max(10, Math.min(200, contrast - highlights * 0.15 + shadows * 0.25));
        const totalSaturation = Math.max(0, Math.min(250, saturation + (temperature > 0 ? temperature * 0.2 : 0)));
        const totalHue = tint + (temperature < 0 ? temperature * 0.3 : 0);
        const sepiaVal = temperature > 0 ? Math.min(50, temperature * 0.5) : 0;

        let filterStr = `brightness(${totalBrightness}%) contrast(${totalContrast}%) saturate(${totalSaturation}%)`;
        if (totalHue !== 0) {
            filterStr += ` hue-rotate(${totalHue}deg)`;
        }
        if (sepiaVal > 0) {
            filterStr += ` sepia(${sepiaVal}%)`;
        }
        return filterStr;
    };

    const hasNonDefaultParams = Object.keys(DEFAULT_CAMERA_PARAMS).some(
        key => cameraParams[key] !== DEFAULT_CAMERA_PARAMS[key]
    );

    // Câmera de Gravação de Vídeo de Identidade (Fase 5)
    const videoRef = useRef(null);
    const videoStreamRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const recordingTimerRef = useRef(null);
    const [isVideoCameraActive, setIsVideoCameraActive] = useState(false);
    const [isRecordingVideo, setIsRecordingVideo] = useState(false);
    const [recordingTime, setRecordingTime] = useState(0);
    const [videoBrightness, setVideoBrightness] = useState(100);
    const [videoStarting, setVideoStarting] = useState(false);

    // Câmera para Documentos (Frente / Verso)
    const docVideoRef = useRef(null);
    const docStreamRef = useRef(null);
    const [isDocCameraActive, setIsDocCameraActive] = useState(false);
    const [docCameraSide, setDocCameraSide] = useState(null); // 'front' | 'back'
    const [docCameraStarting, setDocCameraStarting] = useState(false);
    const [docCameraFacing, setDocCameraFacing] = useState('environment'); // 'environment' | 'user'

    useEffect(() => {
        return () => {
            if (videoStreamRef.current) {
                videoStreamRef.current.getTracks().forEach(track => track.stop());
                videoStreamRef.current = null;
            }
            if (docStreamRef.current) {
                docStreamRef.current.getTracks().forEach(track => track.stop());
                docStreamRef.current = null;
            }
            if (recordingTimerRef.current) {
                clearInterval(recordingTimerRef.current);
                recordingTimerRef.current = null;
            }
        };
    }, []);

    useEffect(() => {
        if (isVideoCameraActive && videoStreamRef.current && videoRef.current) {
            if (videoRef.current.srcObject !== videoStreamRef.current) {
                videoRef.current.srcObject = videoStreamRef.current;
            }
            videoRef.current.play().catch(err => console.warn('Erro ao reproduzir feed de vídeo:', err));
        }
    }, [isVideoCameraActive, isRecordingVideo]);

    useEffect(() => {
        if (isDocCameraActive && docStreamRef.current && docVideoRef.current) {
            if (docVideoRef.current.srcObject !== docStreamRef.current) {
                docVideoRef.current.srcObject = docStreamRef.current;
            }
            docVideoRef.current.play().catch(err => console.warn('Erro ao reproduzir feed da câmera de documento:', err));
        }
    }, [isDocCameraActive]);

    const startVideoCamera = async () => {
        setVideoStarting(true);
        try {
            if (videoStreamRef.current) {
                videoStreamRef.current.getTracks().forEach(track => track.stop());
            }
            const isDesktop = window.innerWidth >= 768;
            const constraints = {
                video: {
                    facingMode: 'user',
                    width: isDesktop ? { ideal: 1280 } : { ideal: 720 },
                    height: isDesktop ? { ideal: 720 } : { ideal: 1280 }
                },
                audio: true
            };
            const stream = await navigator.mediaDevices.getUserMedia(constraints);
            videoStreamRef.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
            setIsVideoCameraActive(true);
            setSelfiePreview(null);
            setSelfieFile(null);
        } catch (err) {
            console.warn('Erro ao acessar câmera com áudio, tentando fallback:', err);
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
                videoStreamRef.current = stream;
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                }
                setIsVideoCameraActive(true);
                setSelfiePreview(null);
                setSelfieFile(null);
            } catch (err2) {
                console.error('Erro ao acessar câmera:', err2);
                Swal.fire({
                    title: 'Acesso à Câmera e Microfone',
                    text: 'Para gravar o vídeo de identidade, autorize o acesso à câmera e ao microfone no seu navegador.',
                    icon: 'warning',
                    confirmButtonColor: '#4f46e5',
                    customClass: { popup: 'rounded-[30px]' }
                });
            }
        } finally {
            setVideoStarting(false);
        }
    };

    const stopVideoCamera = () => {
        if (videoStreamRef.current) {
            videoStreamRef.current.getTracks().forEach(track => track.stop());
            videoStreamRef.current = null;
        }
        if (videoRef.current) {
            videoRef.current.srcObject = null;
        }
        setIsVideoCameraActive(false);
        setIsRecordingVideo(false);
        if (recordingTimerRef.current) {
            clearInterval(recordingTimerRef.current);
            recordingTimerRef.current = null;
        }
        setRecordingTime(0);
    };

    const startRecording = () => {
        if (!videoStreamRef.current) return;

        let recorder;
        const mimeTypes = [
            'video/webm;codecs=vp9,opus',
            'video/webm;codecs=vp8,opus',
            'video/webm',
            'video/mp4'
        ];
        
        for (const type of mimeTypes) {
            if (MediaRecorder.isTypeSupported(type)) {
                try {
                    recorder = new MediaRecorder(videoStreamRef.current, { mimeType: type });
                    break;
                } catch (e) {}
            }
        }
        if (!recorder) {
            try {
                recorder = new MediaRecorder(videoStreamRef.current);
            } catch (e) {
                Swal.fire('Erro', 'Seu navegador não suporta gravação de vídeo.', 'error');
                return;
            }
        }

        const chunks = [];
        recorder.ondataavailable = (event) => {
            if (event.data && event.data.size > 0) {
                chunks.push(event.data);
            }
        };

        recorder.onstop = () => {
            if (recordingTimerRef.current) {
                clearInterval(recordingTimerRef.current);
                recordingTimerRef.current = null;
            }
            if (chunks.length > 0) {
                const mime = recorder.mimeType || 'video/webm';
                const blob = new Blob(chunks, { type: mime });
                const ext = mime.includes('mp4') ? 'mp4' : 'webm';
                const file = new File([blob], `video_identidade_${Date.now()}.${ext}`, { type: mime });
                setSelfieFile(file);
                setSelfiePreview(URL.createObjectURL(blob));
                stopVideoCamera();
            }
        };

        recorder.start(100);
        mediaRecorderRef.current = recorder;
        setIsRecordingVideo(true);
        setRecordingTime(0);

        recordingTimerRef.current = setInterval(() => {
            setRecordingTime((prev) => {
                if (prev >= 30) {
                    if (recorder.state === 'recording') {
                        recorder.stop();
                    }
                    setIsRecordingVideo(false);
                    return 30;
                }
                return prev + 1;
            });
        }, 1000);
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecordingVideo) {
            if (mediaRecorderRef.current.state === 'recording') {
                mediaRecorderRef.current.stop();
            }
            setIsRecordingVideo(false);
            if (recordingTimerRef.current) {
                clearInterval(recordingTimerRef.current);
                recordingTimerRef.current = null;
            }
        }
    };

    const handleRetakeVideo = () => {
        setSelfieFile(null);
        setSelfiePreview(null);
        startVideoCamera();
    };

    // Document Camera Controls
    const startDocCamera = async (side, facing = docCameraFacing) => {
        setDocCameraStarting(true);
        setDocCameraSide(side);
        try {
            if (docStreamRef.current) {
                docStreamRef.current.getTracks().forEach(track => track.stop());
            }
            const constraints = {
                video: {
                    facingMode: facing,
                    width: { ideal: 1920 },
                    height: { ideal: 1080 }
                },
                audio: false
            };
            const stream = await navigator.mediaDevices.getUserMedia(constraints);
            docStreamRef.current = stream;
            if (docVideoRef.current) {
                docVideoRef.current.srcObject = stream;
            }
            setIsDocCameraActive(true);
        } catch (err) {
            console.warn('Tentando fallback para qualquer câmera de vídeo:', err);
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
                docStreamRef.current = stream;
                if (docVideoRef.current) {
                    docVideoRef.current.srcObject = stream;
                }
                setIsDocCameraActive(true);
            } catch (err2) {
                console.error('Erro ao acessar câmera do documento:', err2);
                Swal.fire({
                    title: 'Acesso à Câmera',
                    text: 'Não foi possível acessar a câmera para capturar a foto do documento. Verifique as permissões de acesso à câmera no seu navegador.',
                    icon: 'warning',
                    confirmButtonColor: '#4f46e5',
                    customClass: { popup: 'rounded-[30px]' }
                });
                setDocCameraSide(null);
            }
        } finally {
            setDocCameraStarting(false);
        }
    };

    const stopDocCamera = () => {
        if (docStreamRef.current) {
            docStreamRef.current.getTracks().forEach(track => track.stop());
            docStreamRef.current = null;
        }
        if (docVideoRef.current) {
            docVideoRef.current.srcObject = null;
        }
        setIsDocCameraActive(false);
        setDocCameraSide(null);
    };

    const toggleDocCameraFacing = () => {
        const nextFacing = docCameraFacing === 'environment' ? 'user' : 'environment';
        setDocCameraFacing(nextFacing);
        if (docCameraSide) {
            startDocCamera(docCameraSide, nextFacing);
        }
    };

    const takeDocSnapshot = () => {
        if (!docVideoRef.current) return;
        const video = docVideoRef.current;
        const canvas = document.createElement('canvas');
        const width = video.videoWidth || 1280;
        const height = video.videoHeight || 720;
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        // Aplica o filtro de ajustes de imagem
        ctx.filter = getCameraFilterString(cameraParams);
        if (docCameraFacing === 'user') {
            ctx.translate(width, 0);
            ctx.scale(-1, 1);
        }
        ctx.drawImage(video, 0, 0, width, height);

        canvas.toBlob((blob) => {
            if (blob) {
                const sideName = docCameraSide === 'front' ? 'frente' : 'verso';
                const file = new File([blob], `documento_${sideName}_${Date.now()}.jpg`, { type: 'image/jpeg' });
                const previewUrl = URL.createObjectURL(blob);
                if (docCameraSide === 'front') {
                    setFrontFile(file);
                    setFrontPreview(previewUrl);
                } else if (docCameraSide === 'back') {
                    setBackFile(file);
                    setBackPreview(previewUrl);
                }
                stopDocCamera();
            }
        }, 'image/jpeg', 0.95);
    };

    // Renderizador dos Sliders de Ajuste de Imagem
    const renderAdjustmentSliders = () => (
        <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-3.5 animate-in fade-in slide-in-from-top-2 duration-200 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="text-[11px] font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <i className="fas fa-sliders text-indigo-600 text-xs"></i>
                    Ajustes da Câmera
                </span>
                {hasNonDefaultParams && (
                    <button
                        type="button"
                        onClick={resetCameraParams}
                        className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 transition-colors uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                    >
                        <i className="fas fa-rotate-left text-[9px]"></i>
                        Redefinir
                    </button>
                )}
            </div>

            <div className="space-y-3">
                {/* Exposição */}
                <div className="flex items-center justify-between gap-3">
                    <span className="w-24 font-bold text-slate-600 text-[11px] select-none">Exposição</span>
                    <div className="flex-1 flex items-center gap-2">
                        <input
                            type="range"
                            min="50"
                            max="150"
                            value={cameraParams.exposure}
                            onChange={(e) => updateCameraParam('exposure', Number(e.target.value))}
                            className="w-full h-3 bg-slate-200 rounded-full appearance-none cursor-pointer accent-indigo-600"
                        />
                        <span className="w-8 text-right font-mono text-[10px] text-slate-400 font-semibold">{cameraParams.exposure}%</span>
                    </div>
                </div>

                {/* Contraste */}
                <div className="flex items-center justify-between gap-3">
                    <span className="w-24 font-bold text-slate-600 text-[11px] select-none">Contraste</span>
                    <div className="flex-1 flex items-center gap-2">
                        <input
                            type="range"
                            min="50"
                            max="150"
                            value={cameraParams.contrast}
                            onChange={(e) => updateCameraParam('contrast', Number(e.target.value))}
                            className="w-full h-3 bg-slate-200 rounded-full appearance-none cursor-pointer accent-indigo-600"
                        />
                        <span className="w-8 text-right font-mono text-[10px] text-slate-400 font-semibold">{cameraParams.contrast}%</span>
                    </div>
                </div>

                {/* Saturação */}
                <div className="flex items-center justify-between gap-3">
                    <span className="w-24 font-bold text-slate-600 text-[11px] select-none">Saturação</span>
                    <div className="flex-1 flex items-center gap-2">
                        <input
                            type="range"
                            min="0"
                            max="200"
                            value={cameraParams.saturation}
                            onChange={(e) => updateCameraParam('saturation', Number(e.target.value))}
                            className="w-full h-3 bg-slate-200 rounded-full appearance-none cursor-pointer accent-indigo-600"
                        />
                        <span className="w-8 text-right font-mono text-[10px] text-slate-400 font-semibold">{cameraParams.saturation}%</span>
                    </div>
                </div>

                {/* Temperatura */}
                <div className="flex items-center justify-between gap-3">
                    <span className="w-24 font-bold text-slate-600 text-[11px] select-none">Temperatura</span>
                    <div className="flex-1 flex items-center gap-2">
                        <input
                            type="range"
                            min="-50"
                            max="50"
                            value={cameraParams.temperature}
                            onChange={(e) => updateCameraParam('temperature', Number(e.target.value))}
                            className="w-full h-3 bg-slate-200 rounded-full appearance-none cursor-pointer accent-indigo-600"
                        />
                        <span className="w-8 text-right font-mono text-[10px] text-slate-400 font-semibold">{cameraParams.temperature}</span>
                    </div>
                </div>

                {/* Tonalidade */}
                <div className="flex items-center justify-between gap-3">
                    <span className="w-24 font-bold text-slate-600 text-[11px] select-none">Tonalidade</span>
                    <div className="flex-1 flex items-center gap-2">
                        <input
                            type="range"
                            min="-50"
                            max="50"
                            value={cameraParams.tint}
                            onChange={(e) => updateCameraParam('tint', Number(e.target.value))}
                            className="w-full h-3 bg-slate-200 rounded-full appearance-none cursor-pointer accent-indigo-600"
                        />
                        <span className="w-8 text-right font-mono text-[10px] text-slate-400 font-semibold">{cameraParams.tint}</span>
                    </div>
                </div>

                {/* Altas Luzes */}
                <div className="flex items-center justify-between gap-3">
                    <span className="w-24 font-bold text-slate-600 text-[11px] select-none">Altas Luzes</span>
                    <div className="flex-1 flex items-center gap-2">
                        <input
                            type="range"
                            min="-50"
                            max="50"
                            value={cameraParams.highlights}
                            onChange={(e) => updateCameraParam('highlights', Number(e.target.value))}
                            className="w-full h-3 bg-slate-200 rounded-full appearance-none cursor-pointer accent-indigo-600"
                        />
                        <span className="w-8 text-right font-mono text-[10px] text-slate-400 font-semibold">{cameraParams.highlights}</span>
                    </div>
                </div>

                {/* Sombras */}
                <div className="flex items-center justify-between gap-3">
                    <span className="w-24 font-bold text-slate-600 text-[11px] select-none">Sombras</span>
                    <div className="flex-1 flex items-center gap-2">
                        <input
                            type="range"
                            min="-50"
                            max="50"
                            value={cameraParams.shadows}
                            onChange={(e) => updateCameraParam('shadows', Number(e.target.value))}
                            className="w-full h-3 bg-slate-200 rounded-full appearance-none cursor-pointer accent-indigo-600"
                        />
                        <span className="w-8 text-right font-mono text-[10px] text-slate-400 font-semibold">{cameraParams.shadows}</span>
                    </div>
                </div>
            </div>
        </div>
    );

    // Helpers de formatação
    const formatPhone = (val) => {
        return val.replace(/\D/g, '')
            .replace(/(\d{2})(\d)/, '($1) $2')
            .replace(/(\d{5})(\d)/, '$1-$2')
            .substring(0, 15);
    };

    const handlePhoneChange = (e) => {
        setPhone(formatPhone(e.target.value));
    };

    // Gera o código do WhatsApp
    const handleGeneratePhoneCode = async () => {
        if (!phone || phone.length < 10) {
            Swal.fire('Atenção', 'Por favor, informe um número de telefone WhatsApp válido!', 'warning');
            return;
        }
        
        setLoading(true);
        try {
            const response = await axios.post('/profile/kyc/generate-phone-code', { phone });
            if (response.data.success) {
                setPhoneCode(response.data.code);
                if (response.data.support_whatsapp) {
                    setWhatsappSupport(response.data.support_whatsapp);
                }
                Swal.fire({
                    title: 'Código Gerado! 📱',
                    text: `Envie a mensagem "${response.data.code}" para o WhatsApp oficial da plataforma.`,
                    icon: 'success',
                    confirmButtonColor: '#4f46e5',
                    customClass: { popup: 'rounded-[30px]' }
                });
                if (onReloadUser) onReloadUser();
            }
        } catch (error) {
            Swal.fire('Erro', 'Ocorreu um erro ao gerar o código.', 'error');
        } finally {
            setLoading(false);
        }
    };

    // Upload dos Documentos
    const handleFileChange = (e, setFile, setPreview) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 10 * 1024 * 1024) { // 10MB
                Swal.fire('Arquivo muito grande', 'O tamanho máximo configurável para envio é de 10MB!', 'error');
                return;
            }
            setFile(file);
            
            // Gerar preview apenas para imagem
            if (file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onloadend = () => {
                    setPreview(reader.result);
                };
                reader.readAsDataURL(file);
            } else {
                setPreview('pdf'); // Representa PDF
            }
        }
    };

    const handleUploadDocuments = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        if (!frontFile || !backFile) {
            Swal.fire('Atenção', 'Por favor, tire a foto da Frente e do Verso do documento usando a câmera!', 'warning');
            return;
        }

        setLoading(true);
        const formData = new FormData();
        formData.append('document_type', documentType);
        formData.append('front', frontFile);
        formData.append('back', backFile);

        try {
            const response = await axios.post('/profile/kyc/document', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            if (response.data.success) {
                Swal.fire({
                    title: 'Documentos Enviados! 📑',
                    text: 'Os arquivos foram encaminhados com sucesso e estão em análise manual.',
                    icon: 'success',
                    confirmButtonColor: '#4f46e5',
                    customClass: { popup: 'rounded-[30px]' }
                });
                setLocalDocStatus('PENDING_REVIEW');
                setLocalDocType(documentType);
                setIsReplacingDocs(false);
                setLocalDocFrontUrl(frontPreview !== 'pdf' ? frontPreview : '/profile/kyc/document-file/front');
                setLocalDocBackUrl(backPreview !== 'pdf' ? backPreview : '/profile/kyc/document-file/back');
                setFrontFile(null);
                setBackFile(null);
                setFrontPreview(null);
                setBackPreview(null);
                if (onReloadUser) onReloadUser();
            }
        } catch (error) {
            const errorMsg = error.response?.data?.message || 'Erro ao fazer upload dos documentos.';
            Swal.fire('Erro', errorMsg, 'error');
        } finally {
            setLoading(false);
        }
    };

    // Upload de Vídeo de Identidade
    const handleUploadVideo = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        if (!selfieFile) {
            Swal.fire({
                title: 'Atenção',
                text: 'Por favor, grave seu vídeo segurando o documento antes de enviar!',
                icon: 'warning',
                confirmButtonColor: '#4f46e5',
                customClass: { popup: 'rounded-[30px]' }
            });
            return;
        }

        setLoading(true);
        const formData = new FormData();
        formData.append('selfie', selfieFile);

        try {
            const response = await axios.post('/profile/kyc/selfie', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            if (response.data.success) {
                Swal.fire({
                    title: 'Vídeo Enviado! 🎥',
                    text: 'Seu vídeo de identidade foi enviado com sucesso e está em análise humana de conformidade.',
                    icon: 'success',
                    confirmButtonColor: '#4f46e5',
                    customClass: { popup: 'rounded-[30px]' }
                });
                setLocalSelfieStatus('PENDING_REVIEW');
                setLocalSelfieUrl(selfiePreview || '/profile/kyc/selfie-file');
                setIsRetakingSelfie(false);
                setSelfieFile(null);
                setSelfiePreview(null);
                if (onReloadUser) onReloadUser();
            }
        } catch (error) {
            Swal.fire({
                title: 'Erro',
                text: error.response?.data?.message || 'Ocorreu um erro ao enviar seu vídeo.',
                icon: 'error',
                confirmButtonColor: '#4f46e5',
                customClass: { popup: 'rounded-[30px]' }
            });
        } finally {
            setLoading(false);
        }
    };


    // Helpers de visualização de status
    const renderStatusBadge = (status, hasFile = false) => {
        if (status === 'APPROVED') {
            return (
                <span className="bg-emerald-50 text-emerald-600 border border-emerald-200 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 shadow-xs">
                    <i className="fas fa-check-circle text-[11px]"></i> Aprovado
                </span>
            );
        }
        if (status === 'PENDING_REVIEW' || (hasFile && status !== 'REJECTED')) {
            return (
                <span className="bg-orange-50 text-orange-700 border border-orange-200 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 shadow-xs">
                    <i className="fas fa-clock text-[10px]"></i> Em Análise
                </span>
            );
        }
        if (status === 'REJECTED') {
            return (
                <span className="bg-rose-50 text-rose-600 border border-rose-200 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 shadow-xs">
                    <i className="fas fa-times-circle text-[10px]"></i> Rejeitado
                </span>
            );
        }
        return (
            <span className="bg-slate-100 text-slate-400 border border-slate-200 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5">
                <i className="fas fa-circle-arrow-up text-[10px]"></i> Não Enviado
            </span>
        );
    };


    const getScoreProgressColor = (score) => {
        if (score >= 70) return 'from-emerald-500 to-teal-500';
        if (score >= 40) return 'from-indigo-500 to-violet-500';
        return 'from-amber-500 to-orange-500';
    };

    const getClassificationBadge = (classification) => {
        switch (classification) {
            case 'HIGH_CONFIDENCE':
                return <span className="bg-emerald-500 text-white shadow-lg shadow-emerald-500/10 px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 border border-emerald-600/10"><i className="fas fa-shield-alt"></i> Confiança Alta</span>;
            case 'MEDIUM_CONFIDENCE':
                return <span className="bg-indigo-500 text-white shadow-lg shadow-indigo-500/10 px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 border border-indigo-600/10"><i className="fas fa-shield-halved"></i> Confiança Média</span>;
            default:
                return <span className="bg-amber-500 text-white shadow-lg shadow-amber-500/10 px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 border border-amber-600/10"><i className="fas fa-triangle-exclamation"></i> Confiança Baixa</span>;
        }
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-300">
            {/* Header com Score KYC */}
            <div className="bg-white rounded-[32px] p-6 sm:p-8 border border-slate-100 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-50/10 rounded-full blur-[100px] -mr-20 -mt-20"></div>
                <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-50/5 rounded-full blur-[80px] -ml-20 -mb-20"></div>

                <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="space-y-2 text-center md:text-left">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-600 text-[10px] font-black uppercase tracking-widest">
                            <i className="fas fa-shield-halved"></i>
                            Verificação de Identidade (KYC)
                        </div>
                        <h4 className="text-xl font-black text-slate-800">Conformidade e Segurança da Conta</h4>
                        <p className="text-xs text-slate-500 max-w-xl leading-relaxed">
                            Mantenha suas fases de verificação concluídas para elevar seus limites de saque, garantir compliance contratual e habilitar todos os recursos financeiros da plataforma.
                        </p>
                    </div>

                    {/* Barra de Progresso KYC */}
                    <div className="w-full md:w-64 bg-slate-50 border border-slate-100 rounded-2xl p-4 flex flex-col gap-2 shrink-0">
                        <div className="flex justify-between items-center text-xs">
                            <span className="font-bold text-slate-500">Score de Verificação</span>
                            <span className="font-black text-slate-800">{currentKycScore}%</span>
                        </div>
                        <div className="w-full h-3 bg-slate-200/80 rounded-full overflow-hidden p-0.5">
                            <div 
                                className={`h-full rounded-full bg-gradient-to-r ${getScoreProgressColor(currentKycScore)} transition-all duration-500`}
                                style={{ width: `${Math.min(100, Math.max(0, currentKycScore))}%` }}
                            ></div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Grid de Fases de Validação */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                
                {/* Left Side: Fases 1, 2 e 3 */}
                <div className="space-y-6">
                    {/* Fase 1: E-mail */}
                    <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm space-y-4">
                        <div className="flex justify-between items-center gap-2">
                            <h5 className="font-black text-slate-800 text-sm uppercase tracking-wide">Fase 1: Validação de E-mail</h5>
                            <span className="text-[10px] font-black text-indigo-600 uppercase tracking-wider bg-indigo-50 border border-indigo-100 px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0">+10 Pts</span>
                        </div>
                        
                        <div className="flex items-center justify-between gap-3 bg-slate-50 border border-slate-100 rounded-2xl p-4">
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 ${user?.email_verified_at || user?.email_verified ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                                    <i className={user?.email_verified_at || user?.email_verified ? "fas fa-envelope-circle-check" : "fas fa-envelope"}></i>
                                </div>
                                <div className="min-w-0 flex-1">
                                    <span className="text-xs font-black text-slate-800 block truncate" title={user?.email}>{user?.email}</span>
                                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block truncate">
                                        {user?.email_verified_at || user?.email_verified ? 'E-mail Verificado' : 'Verificação Pendente'}
                                    </span>
                                </div>
                            </div>
                            {user?.email_verified_at || user?.email_verified ? (
                                <span className="bg-emerald-50 text-emerald-600 border border-emerald-200 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 shadow-xs shrink-0 whitespace-nowrap">
                                    <i className="fas fa-check-circle text-[11px]"></i> Aprovado
                                </span>
                            ) : (
                                <span className="bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 shadow-xs shrink-0 whitespace-nowrap">
                                    <i className="fas fa-clock text-[10px]"></i> Pendente
                                </span>
                            )}
                        </div>

                        {!(user?.email_verified_at || user?.email_verified) && (
                            <div className="bg-amber-50/60 border border-amber-100 rounded-2xl p-4 space-y-3">
                                <div className="flex items-start gap-2.5 text-xs text-amber-900 leading-relaxed font-medium">
                                    <i className="fas fa-info-circle text-amber-600 mt-0.5 text-sm shrink-0"></i>
                                    <span>
                                        Para validar seu e-mail e acumular <strong>+10 pontos</strong>, clique no botão abaixo para receber o link seguro de verificação.
                                    </span>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleSendEmailVerification}
                                    disabled={isSendingEmailVerification || emailCooldown > 0}
                                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.99]"
                                >
                                    {isSendingEmailVerification ? (
                                        <>
                                            <i className="fas fa-spinner fa-spin text-sm"></i>
                                            Enviando Link...
                                        </>
                                    ) : emailCooldown > 0 ? (
                                        <>
                                            <i className="fas fa-clock text-sm"></i>
                                            Reenviar em {emailCooldown}s
                                        </>
                                    ) : (
                                        <>
                                            <i className="fas fa-paper-plane text-sm"></i>
                                            {emailSentSuccess ? 'Reenviar Link de Verificação' : 'Enviar Link de Verificação'}
                                        </>
                                    )}
                                </button>

                                {emailSentSuccess && (
                                    <div className="flex items-center gap-2 text-[11px] text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
                                        <i className="fas fa-check-circle text-emerald-600 shrink-0"></i>
                                        Link enviado para {user?.email}! Verifique sua caixa de entrada e spam.
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Fase 2: CPF */}
                    <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm space-y-4">
                        <div className="flex justify-between items-center gap-2">
                            <h5 className="font-black text-slate-800 text-sm uppercase tracking-wide">Fase 2: Validação (CPF)</h5>
                            <span className="text-[10px] font-black text-indigo-600 uppercase tracking-wider bg-indigo-50 border border-indigo-100 px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0">+20 Pts</span>
                        </div>
                        
                        <div className="flex items-center justify-between gap-3 bg-slate-50 border border-slate-100 rounded-2xl p-4">
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 ${user?.cpf_verified || user?.cpf ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                                    <i className="fas fa-id-card"></i>
                                </div>
                                <div className="min-w-0 flex-1">
                                    <span className="text-xs font-black text-slate-800 block truncate">{formatCpf(user?.cpf)}</span>
                                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block truncate">
                                        {user?.cpf_verified ? 'CPF Validado na Receita' : user?.cpf ? 'Cadastrado' : 'Pendente de Cadastro'}
                                    </span>
                                </div>
                            </div>
                            {user?.cpf_verified || user?.cpf ? (
                                <span className="bg-emerald-50 text-emerald-600 border border-emerald-200 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 shadow-xs shrink-0 whitespace-nowrap">
                                    <i className="fas fa-check-circle text-[11px]"></i> Aprovado
                                </span>
                            ) : (
                                <span className="bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 shadow-xs shrink-0 whitespace-nowrap">
                                    <i className="fas fa-clock text-[10px]"></i> Pendente
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Fase 3: WhatsApp */}
                    <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm space-y-5">
                        <div className="flex justify-between items-center gap-2">
                            <h5 className="font-black text-slate-800 text-sm uppercase tracking-wide">Fase 3: Validação WhatsApp</h5>
                            <span className="text-[10px] font-black text-indigo-600 uppercase tracking-wider bg-indigo-50 border border-indigo-100 px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0">+10 Pts</span>
                        </div>

                        {user?.phone_verified ? (
                            <div className="flex items-center justify-between gap-3 bg-slate-50 border border-slate-100 rounded-2xl p-4">
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-lg shrink-0">
                                        <i className="fab fa-whatsapp"></i>
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <span className="text-xs font-black text-slate-800 block truncate">{user?.phone}</span>
                                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block truncate">WhatsApp Validado</span>
                                    </div>
                                </div>
                                <span className="bg-emerald-50 text-emerald-600 border border-emerald-200 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 shadow-xs shrink-0 whitespace-nowrap">
                                    <i className="fas fa-check-circle text-[11px]"></i> Aprovado
                                </span>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <div className="w-full">
                                    <PhoneInput 
                                        value={phone} 
                                        onChange={(val) => setPhone(val)} 
                                        placeholder="(00) 00000-0000"
                                        disabled={loading}
                                    />
                                </div>
                                <button 
                                    type="button" 
                                    onClick={handleGeneratePhoneCode}
                                    disabled={loading || !phone}
                                    className="w-full h-[52px] bg-[#4f46e5] hover:bg-indigo-700 disabled:bg-slate-200 text-white disabled:text-slate-400 font-black text-xs uppercase tracking-widest rounded-2xl shadow-lg shadow-indigo-150 transition-all cursor-pointer active:scale-98 flex items-center justify-center gap-2.5"
                                >
                                    <i className="fab fa-whatsapp text-base"></i>
                                    <span>{phoneCode ? 'Regerar Código' : 'Gerar Código'}</span>
                                </button>

                                {phoneCode ? (
                                    <div className="p-5 bg-indigo-50/50 border border-dashed border-indigo-200 rounded-2xl text-center space-y-3">
                                        <span className="text-[10px] text-indigo-600 font-black uppercase tracking-wider block">Mensagem WhatsApp</span>
                                        <div className="inline-flex items-center gap-3 bg-white px-6 py-3.5 rounded-xl border border-slate-100 shadow-sm font-black text-slate-800 tracking-widest text-lg select-all">
                                            {phoneCode}
                                        </div>
                                        <p className="text-[11px] text-slate-500 font-medium leading-relaxed max-w-sm mx-auto pt-1">
                                            Envie exatamente a mensagem acima para o nosso suporte WhatsApp oficial para validar sua posse do número informado.
                                        </p>
                                        <div className="pt-2 flex flex-col gap-2">
                                            <a
                                                href={`https://wa.me/${(whatsappSupport || '5571988855400').toString().replace(/\D/g, '')}?text=${encodeURIComponent(phoneCode)}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="w-full h-[48px] bg-[#25D366] hover:bg-[#20bd5a] text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg shadow-emerald-200 transition-all cursor-pointer active:scale-98 flex items-center justify-center gap-2"
                                            >
                                                <i className="fab fa-whatsapp text-lg"></i>
                                                <span>Falar com Suporte via WhatsApp</span>
                                            </a>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="pt-2 text-center">
                                        <a
                                            href={`https://wa.me/${(whatsappSupport || '5571988855400').toString().replace(/\D/g, '')}?text=${encodeURIComponent('Olá, preciso de suporte na plataforma Compositor.top.')}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-2 text-xs text-slate-500 hover:text-emerald-600 font-bold transition-colors py-1.5 px-3.5 rounded-xl hover:bg-emerald-50/60 border border-slate-100"
                                        >
                                            <i className="fab fa-whatsapp text-emerald-500 text-sm"></i>
                                            <span>Falar com o Suporte via WhatsApp</span>
                                        </a>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Side: Document & Selfie Uploads */}
                <div className="space-y-6">
                    {/* Fase 4: Documentos RG/CNH */}
                    <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm space-y-5">
                        <div className="flex justify-between items-center gap-2">
                            <h5 className="font-black text-slate-800 text-sm uppercase tracking-wide">Fase 4: Documento Oficial</h5>
                            <span className="text-[10px] font-black text-indigo-600 uppercase tracking-wider bg-indigo-50 border border-indigo-100 px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0">+25 Pts</span>
                        </div>

                        <div className="flex justify-between items-center px-1">
                            <span className="text-xs text-slate-400 font-bold">Status do Envio</span>
                            {renderStatusBadge(localDocStatus, hasUploadedDocs)}
                        </div>

                        {/* ALERTA DE ÚLTIMA REJEIÇÃO / COMO CORRIGIR */}
                        {Boolean(user?.document_rejection_reason && (!hasUploadedDocs || isReplacingDocs || localDocStatus === 'REJECTED')) && (
                            <div className="bg-rose-50/95 border-2 border-rose-200 rounded-2xl p-4 text-left space-y-3 shadow-xs animate-in fade-in">
                                <div className="flex items-start gap-2.5">
                                    <div className="w-8 h-8 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                                        <i className="fas fa-triangle-exclamation text-xs"></i>
                                    </div>
                                    <div className="flex-1">
                                        <h4 className="text-xs font-black uppercase tracking-wider text-rose-900">
                                            Documentação Não Aprovada
                                        </h4>
                                        <p className="text-[11px] text-rose-700 font-medium mt-0.5 leading-snug">
                                            Confira abaixo o motivo da recusa anterior e a orientação de como corrigir antes de realizar o reenvio:
                                        </p>
                                    </div>
                                </div>

                                <div className="space-y-2 pt-1">
                                    <div className="bg-white/95 p-3 rounded-xl border border-rose-100 shadow-2xs">
                                        <span className="text-[10px] font-black uppercase tracking-wider text-rose-800 flex items-center gap-1.5 mb-0.5">
                                            <i className="fas fa-circle-xmark text-rose-600"></i> Motivo da Rejeição:
                                        </span>
                                        <p className="text-xs text-slate-800 font-bold leading-relaxed">
                                            {user.document_rejection_reason}
                                        </p>
                                    </div>

                                    {user.document_rejection_adjustment && (
                                        <div className="bg-emerald-50/90 p-3 rounded-xl border border-emerald-200 shadow-2xs">
                                            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 flex items-center gap-1.5 mb-0.5">
                                                <i className="fas fa-lightbulb text-emerald-600"></i> Como Corrigir (Ajuste Recomendado):
                                            </span>
                                            <p className="text-xs text-emerald-950 font-medium leading-relaxed">
                                                {user.document_rejection_adjustment}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Se já tiver documentos enviados e não estiver substituindo, exibe as capturas/arquivos enviados */}
                        {hasUploadedDocs && !isReplacingDocs ? (
                            <div className="space-y-4 border-t border-slate-50 pt-4 animate-in fade-in duration-200">
                                <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-black text-slate-500 uppercase tracking-wider">
                                        Tipo: <span className="text-indigo-600 font-black">{localDocType || 'RG / CNH'}</span>
                                    </span>
                                    <span className="text-[10px] text-slate-400 font-bold">Arquivos Carregados</span>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    {/* Frente */}
                                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 flex flex-col items-center justify-center text-center">
                                        <span className="text-[10px] font-black text-slate-600 uppercase tracking-wider mb-2">Frente</span>
                                        <div 
                                            onClick={() => localDocFrontUrl && openPreviewModal('Frente do Documento', localDocFrontUrl, Boolean(user?.document_front_is_pdf))}
                                            className={`w-full h-24 rounded-xl overflow-hidden bg-white border border-slate-100 flex items-center justify-center shadow-xs ${localDocFrontUrl ? 'cursor-pointer hover:opacity-90 transition-opacity' : ''}`}
                                            title={localDocFrontUrl ? "Clique para visualizar em tamanho expandido" : ""}
                                        >
                                            {localDocFrontUrl ? (
                                                <img
                                                    src={localDocFrontUrl}
                                                    alt="Frente do Documento"
                                                    className="w-full h-full object-cover"
                                                    onError={(e) => {
                                                        e.target.onerror = null;
                                                        e.target.parentElement.innerHTML = '<div class="flex flex-col items-center justify-center text-slate-400 p-2"><i class="fas fa-file-lines text-2xl mb-1 text-indigo-400"></i><span class="text-[9px] font-bold">Arquivo Frente</span></div>';
                                                    }}
                                                />
                                            ) : (
                                                <div className="flex flex-col items-center justify-center text-slate-400 p-2">
                                                    <i className="fas fa-file-lines text-2xl mb-1 text-indigo-400"></i>
                                                    <span className="text-[9px] font-bold">Arquivo Frente</span>
                                                </div>
                                            )}
                                        </div>
                                        {localDocFrontUrl && (
                                            <button
                                                type="button"
                                                onClick={() => openPreviewModal('Frente do Documento', localDocFrontUrl, Boolean(user?.document_front_is_pdf))}
                                                className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 uppercase tracking-wider mt-2 flex items-center gap-1 cursor-pointer"
                                            >
                                                <i className="fas fa-expand text-[9px]"></i> Visualizar
                                            </button>
                                        )}
                                    </div>

                                    {/* Verso */}
                                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 flex flex-col items-center justify-center text-center">
                                        <span className="text-[10px] font-black text-slate-600 uppercase tracking-wider mb-2">Verso</span>
                                        <div 
                                            onClick={() => localDocBackUrl && openPreviewModal('Verso do Documento', localDocBackUrl, Boolean(user?.document_back_is_pdf))}
                                            className={`w-full h-24 rounded-xl overflow-hidden bg-white border border-slate-100 flex items-center justify-center shadow-xs ${localDocBackUrl ? 'cursor-pointer hover:opacity-90 transition-opacity' : ''}`}
                                            title={localDocBackUrl ? "Clique para visualizar em tamanho expandido" : ""}
                                        >
                                            {localDocBackUrl ? (
                                                <img
                                                    src={localDocBackUrl}
                                                    alt="Verso do Documento"
                                                    className="w-full h-full object-cover"
                                                    onError={(e) => {
                                                        e.target.onerror = null;
                                                        e.target.parentElement.innerHTML = '<div class="flex flex-col items-center justify-center text-slate-400 p-2"><i class="fas fa-file-lines text-2xl mb-1 text-indigo-400"></i><span class="text-[9px] font-bold">Arquivo Verso</span></div>';
                                                    }}
                                                />
                                            ) : (
                                                <div className="flex flex-col items-center justify-center text-slate-400 p-2">
                                                    <i className="fas fa-file-lines text-2xl mb-1 text-indigo-400"></i>
                                                    <span className="text-[9px] font-bold">Arquivo Verso</span>
                                                </div>
                                            )}
                                        </div>
                                        {localDocBackUrl && (
                                            <button
                                                type="button"
                                                onClick={() => openPreviewModal('Verso do Documento', localDocBackUrl, Boolean(user?.document_back_is_pdf))}
                                                className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 uppercase tracking-wider mt-2 flex items-center gap-1 cursor-pointer"
                                            >
                                                <i className="fas fa-expand text-[9px]"></i> Visualizar
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {localDocStatus === 'APPROVED' ? (
                                    <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-center flex items-center justify-center gap-2">
                                        <i className="fas fa-circle-check text-emerald-600 text-sm"></i>
                                        <span className="text-xs font-bold text-emerald-800">Documento homologado e aprovado!</span>
                                    </div>
                                ) : (
                                    <div className="p-3 bg-orange-50 border border-orange-200 rounded-xl text-center flex items-center justify-center gap-2">
                                        <i className="fas fa-clock text-orange-700 text-sm"></i>
                                        <span className="text-xs font-bold text-orange-900">Documentos enviados e em análise manual pela equipe.</span>
                                    </div>
                                )}

                                <button
                                    type="button"
                                    onClick={() => setIsReplacingDocs(true)}
                                    className="w-full px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] sm:text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2.5 text-center leading-normal"
                                >
                                    <i className="fas fa-arrow-rotate-right text-xs shrink-0"></i>
                                    <span>Substituir / Enviar Novos Documentos</span>
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-5 border-t border-slate-50 pt-4 animate-in fade-in duration-200">
                                {/* Estado: Câmera Ativa de Captura de Documento */}
                                {isDocCameraActive ? (
                                    <div className="space-y-4 animate-in fade-in duration-200">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[11px] font-black text-slate-700 uppercase tracking-wider flex items-center gap-2">
                                                <img 
                                                    src={docCameraSide === 'front' 
                                                        ? (documentType === 'CNH' ? '/images/icon-cnh-frente.png' : '/images/icon-rg-frente.png') 
                                                        : (documentType === 'CNH' ? '/images/icon-cnh-verso.png' : '/images/icon-rg-verso.png')} 
                                                    alt="Ícone Documento" 
                                                    className="w-6 h-5 object-contain inline-block drop-shadow-xs"
                                                />
                                                <span>Capturar: <span className="text-indigo-600">{docCameraSide === 'front' ? `Frente da ${documentType}` : `Verso da ${documentType}`}</span></span>
                                            </span>
                                            <button
                                                type="button"
                                                onClick={toggleDocCameraFacing}
                                                className="text-[10px] font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                                                title="Alternar Câmera"
                                            >
                                                <i className="fas fa-camera-rotate text-[10px]"></i>
                                                Inverter Câmera
                                            </button>
                                        </div>

                                        <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden bg-black shadow-inner flex items-center justify-center border-2 border-slate-800">
                                            <video
                                                ref={docVideoRef}
                                                autoPlay
                                                playsInline
                                                muted
                                                onLoadedMetadata={(e) => {
                                                    e.target.play().catch(() => {});
                                                }}
                                                style={{
                                                    filter: getCameraFilterString(cameraParams)
                                                }}
                                                className={`w-full h-full object-cover transition-all ${docCameraFacing === 'user' ? 'scale-x-[-1]' : ''}`}
                                            />

                                            {/* Guia retangular de enquadramento do documento */}
                                            <div className="absolute inset-4 sm:inset-5 border-2 border-dashed border-white/70 rounded-2xl pointer-events-none flex flex-col items-center justify-between p-3">
                                                <span className="text-[9px] font-bold text-white bg-black/60 px-3 py-1 rounded-full select-none shadow-xs flex items-center gap-1.5">
                                                    <img 
                                                        src={docCameraSide === 'front' 
                                                            ? (documentType === 'CNH' ? '/images/icon-cnh-frente.png' : '/images/icon-rg-frente.png') 
                                                            : (documentType === 'CNH' ? '/images/icon-cnh-verso.png' : '/images/icon-rg-verso.png')} 
                                                        alt="Ícone" 
                                                        className="w-4 h-3 object-contain inline-block"
                                                    />
                                                    {docCameraSide === 'front' ? `Enquadre a FRENTE da ${documentType} aqui` : `Enquadre o VERSO da ${documentType} aqui`}
                                                </span>
                                                <span className="text-[8px] font-semibold text-white/90 bg-black/50 px-2.5 py-0.5 rounded-full select-none">
                                                    Evite reflexos e mantenha o texto legível
                                                </span>
                                            </div>

                                            {/* Botão de Toggle de Ajustes no Canto Inferior Direito */}
                                            <button
                                                type="button"
                                                onClick={() => setShowAdjustments(!showAdjustments)}
                                                className={`absolute bottom-3 right-3 z-20 text-[10px] font-bold px-3 py-1.5 rounded-full backdrop-blur-md transition-all flex items-center gap-1.5 cursor-pointer shadow-md ${
                                                    showAdjustments || hasNonDefaultParams
                                                        ? 'bg-indigo-600 text-white ring-2 ring-white/50'
                                                        : 'bg-black/60 text-white/90 hover:bg-black/80'
                                                }`}
                                                title="Ajustes de imagem da câmera"
                                            >
                                                <i className="fas fa-sliders text-[11px]"></i>
                                                <span>Ajustes</span>
                                                {hasNonDefaultParams && (
                                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                                                )}
                                            </button>
                                        </div>

                                        {/* Sliders de Ajuste de Imagem */}
                                        {showAdjustments && renderAdjustmentSliders()}

                                        <div className="flex items-center justify-center gap-3 pt-1">
                                            <button
                                                type="button"
                                                onClick={takeDocSnapshot}
                                                className="bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-black text-xs uppercase tracking-wider px-6 py-3 rounded-xl transition-all shadow-md flex items-center gap-2 cursor-pointer"
                                            >
                                                <i className="fas fa-circle-dot text-sm"></i>
                                                Capturar {docCameraSide === 'front' ? 'Frente' : 'Verso'}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={stopDocCamera}
                                                className="bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-600 font-bold text-xs uppercase tracking-wider px-4 py-3 rounded-xl transition-all cursor-pointer"
                                            >
                                                Cancelar
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <form onSubmit={handleUploadDocuments} className="space-y-5">
                                        {/* Dicas e Instruções para Foto do Documento */}
                                        <div className="p-4 sm:p-5 bg-indigo-50/60 border border-indigo-100 rounded-2xl space-y-4">
                                            {/* Imagem Exemplo de Posicionamento do Documento */}
                                            <div className="space-y-2">
                                                <div 
                                                    onClick={() => openPreviewModal('Exemplo: Como fotografar o documento', '/images/exemplo-foto-documento-ampliado.png', false, false)}
                                                    className="relative w-full rounded-xl overflow-hidden bg-white border border-indigo-100 shadow-xs cursor-pointer group transition-all hover:border-indigo-300 hover:shadow-md"
                                                    title="Clique para ampliar o exemplo"
                                                >
                                                    <img 
                                                        src="/images/exemplo-foto-documento.png" 
                                                        alt="Exemplo de posicionamento e foto do documento" 
                                                        className="w-full h-auto object-cover transition-transform duration-200 group-hover:scale-[1.01]" 
                                                    />
                                                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors flex items-center justify-center">
                                                        <span className="opacity-0 group-hover:opacity-100 transition-opacity bg-black/75 text-white text-[11px] font-bold px-3 py-1.5 rounded-full backdrop-blur-xs flex items-center gap-1.5 shadow-md">
                                                            <i className="fas fa-magnifying-glass-plus text-xs"></i> Clique para ampliar
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Barra de ação abaixo da imagem para ampliar */}
                                                <div className="flex items-center justify-between px-1">
                                                    <span className="text-[11px] sm:text-xs font-bold text-slate-500 flex items-center gap-1.5">
                                                        <i className="fas fa-circle-info text-indigo-500 text-xs"></i> Como posicionar o documento
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => openPreviewModal('Exemplo: Como fotografar o documento', '/images/exemplo-foto-documento-ampliado.png', false, false)}
                                                        className="text-[11px] sm:text-xs font-bold text-indigo-600 hover:text-indigo-800 uppercase tracking-wider flex items-center gap-1.5 cursor-pointer hover:underline"
                                                    >
                                                        <i className="fas fa-magnifying-glass-plus text-xs"></i> Ampliar
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Conteúdo textual das instruções com tipografia padronizada */}
                                            <div className="space-y-3 pt-1 border-t border-indigo-100/70">
                                                <span className="text-xs sm:text-[13px] font-black text-indigo-950 uppercase tracking-wider block">
                                                    Instruções para Foto do Documento:
                                                </span>
                                                <div className="space-y-2.5">
                                                    <div className="flex items-start gap-2.5">
                                                        <div className="w-6 h-6 rounded-lg bg-indigo-100/70 text-indigo-700 flex items-center justify-center shrink-0 mt-0.5">
                                                            <i className="fas fa-table text-xs"></i>
                                                        </div>
                                                        <span className="text-xs sm:text-sm text-slate-700 leading-snug font-medium">
                                                            Coloque o documento sobre uma mesa plana. Não precisa segurá-lo com as mãos.
                                                        </span>
                                                    </div>
                                                    <div className="flex items-start gap-2.5">
                                                        <div className="w-6 h-6 rounded-lg bg-indigo-100/70 text-indigo-700 flex items-center justify-center shrink-0 mt-0.5">
                                                            <i className="fas fa-sun text-xs"></i>
                                                        </div>
                                                        <span className="text-xs sm:text-sm text-slate-700 leading-snug font-medium">
                                                            Opte por iluminação natural diurna e evite reflexos ou luzes amarelas sobre o plástico.
                                                        </span>
                                                    </div>
                                                    <div className="flex items-start gap-2.5">
                                                        <div className="w-6 h-6 rounded-lg bg-indigo-100/70 text-indigo-700 flex items-center justify-center shrink-0 mt-0.5">
                                                            <i className="fas fa-crosshairs text-xs"></i>
                                                        </div>
                                                        <span className="text-xs sm:text-sm text-slate-700 leading-snug font-medium">
                                                            Aguarde a câmera focar para que todos os textos, números e foto fiquem 100% nítidos.
                                                        </span>
                                                    </div>
                                                    <div className="flex items-start gap-2.5">
                                                        <div className="w-6 h-6 rounded-lg bg-indigo-100/70 text-indigo-700 flex items-center justify-center shrink-0 mt-0.5">
                                                            <i className="fas fa-id-card text-xs"></i>
                                                        </div>
                                                        <span className="text-xs sm:text-sm text-slate-700 leading-snug font-medium">
                                                            Enquadre o documento inteiro sem cortar bordas, enviando fotos separadas da frente e do verso.
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <div className="flex items-center justify-between">
                                                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Tipo de Documento</label>
                                                {isReplacingDocs && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setIsReplacingDocs(false)}
                                                        className="text-[10px] font-bold text-slate-400 hover:text-slate-600 uppercase tracking-wider cursor-pointer"
                                                    >
                                                        Cancelar
                                                    </button>
                                                )}
                                            </div>
                                            <div className="flex gap-3">
                                                {['RG', 'CNH'].map(type => (
                                                    <button
                                                        key={type}
                                                        type="button"
                                                        onClick={() => setDocumentType(type)}
                                                        className={`flex-1 h-[48px] rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-2.5 ${documentType === type ? 'bg-indigo-50 text-indigo-700 border-2 border-indigo-600 shadow-xs font-black' : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'}`}
                                                    >
                                                        <img 
                                                            src={type === 'CNH' ? '/images/icon-cnh-frente.png' : '/images/icon-rg-frente.png'} 
                                                            alt={type} 
                                                            className="w-7 h-5 object-contain"
                                                        />
                                                        <span>{type}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4">
                                            {/* Frente */}
                                            <div className="space-y-2">
                                                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Frente (Documento)</label>
                                                {frontPreview ? (
                                                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col items-center justify-center text-center">
                                                        <div 
                                                            onClick={() => openPreviewModal('Pré-visualização: Frente do Documento', frontPreview, false)}
                                                            className="w-full h-20 rounded-xl overflow-hidden bg-white border border-slate-100 flex items-center justify-center shadow-xs mb-2 cursor-pointer hover:opacity-90 transition-opacity relative group"
                                                            title="Clique para visualizar"
                                                        >
                                                            <img src={frontPreview} alt="Frente" className="w-full h-full object-cover" />
                                                            <div className="absolute top-1 left-1 bg-black/65 backdrop-blur-xs rounded-md px-1.5 py-0.5 flex items-center gap-1">
                                                                <img 
                                                                    src={documentType === 'CNH' ? '/images/icon-cnh-frente.png' : '/images/icon-rg-frente.png'} 
                                                                    alt="Ícone Frente" 
                                                                    className="w-3.5 h-2.5 object-contain"
                                                                />
                                                                <span className="text-[8px] font-bold text-white uppercase">{documentType}</span>
                                                            </div>
                                                        </div>
                                                        <span className="text-[8px] font-black text-indigo-600 uppercase tracking-wider truncate max-w-[120px] mb-2">
                                                            {frontFile?.name || 'Frente Capturada'}
                                                        </span>
                                                        <div className="flex items-center gap-1.5 flex-wrap justify-center">
                                                            <button
                                                                type="button"
                                                                onClick={() => startDocCamera('front')}
                                                                className="text-[9px] font-bold text-indigo-600 hover:text-indigo-800 uppercase tracking-wider flex items-center gap-1 cursor-pointer bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 shadow-xs"
                                                            >
                                                                <i className="fas fa-camera text-[8px]"></i> Tirar Outra Foto
                                                            </button>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="border-2 border-dashed border-slate-200 hover:border-indigo-400 rounded-2xl p-3.5 text-center transition-colors min-h-[145px] flex flex-col justify-center items-center bg-slate-50/50 space-y-2">
                                                        <img 
                                                            src={documentType === 'CNH' ? '/images/icon-cnh-frente.png' : '/images/icon-rg-frente.png'} 
                                                            alt={`Frente da ${documentType}`} 
                                                            className="w-16 h-12 object-contain"
                                                        />
                                                        <span className="text-[10px] font-black text-slate-600 uppercase tracking-wider">Frente ({documentType})</span>
                                                        <button
                                                            type="button"
                                                            onClick={() => startDocCamera('front')}
                                                            disabled={docCameraStarting}
                                                            className="w-full py-2 bg-indigo-50 hover:bg-indigo-100 active:scale-98 text-indigo-700 font-bold text-[10px] uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-indigo-100 shadow-2xs"
                                                        >
                                                            <i className="fas fa-camera text-xs"></i> Tirar Foto
                                                        </button>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Verso */}
                                            <div className="space-y-2">
                                                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Verso (Documento)</label>
                                                {backPreview ? (
                                                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col items-center justify-center text-center">
                                                        <div 
                                                            onClick={() => openPreviewModal('Pré-visualização: Verso do Documento', backPreview, false)}
                                                            className="w-full h-20 rounded-xl overflow-hidden bg-white border border-slate-100 flex items-center justify-center shadow-xs mb-2 cursor-pointer hover:opacity-90 transition-opacity relative group"
                                                            title="Clique para visualizar"
                                                        >
                                                            <img src={backPreview} alt="Verso" className="w-full h-full object-cover" />
                                                            <div className="absolute top-1 left-1 bg-black/65 backdrop-blur-xs rounded-md px-1.5 py-0.5 flex items-center gap-1">
                                                                <img 
                                                                    src={documentType === 'CNH' ? '/images/icon-cnh-verso.png' : '/images/icon-rg-verso.png'} 
                                                                    alt="Ícone Verso" 
                                                                    className="w-3.5 h-2.5 object-contain"
                                                                />
                                                                <span className="text-[8px] font-bold text-white uppercase">{documentType}</span>
                                                            </div>
                                                        </div>
                                                        <span className="text-[8px] font-black text-indigo-600 uppercase tracking-wider truncate max-w-[120px] mb-2">
                                                            {backFile?.name || 'Verso Capturado'}
                                                        </span>
                                                        <div className="flex items-center gap-1.5 flex-wrap justify-center">
                                                            <button
                                                                type="button"
                                                                onClick={() => startDocCamera('back')}
                                                                className="text-[9px] font-bold text-indigo-600 hover:text-indigo-800 uppercase tracking-wider flex items-center gap-1 cursor-pointer bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 shadow-xs"
                                                            >
                                                                <i className="fas fa-camera text-[8px]"></i> Tirar Outra Foto
                                                            </button>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="border-2 border-dashed border-slate-200 hover:border-indigo-400 rounded-2xl p-3.5 text-center transition-colors min-h-[145px] flex flex-col justify-center items-center bg-slate-50/50 space-y-2">
                                                        <img 
                                                            src={documentType === 'CNH' ? '/images/icon-cnh-verso.png' : '/images/icon-rg-verso.png'} 
                                                            alt={`Verso da ${documentType}`} 
                                                            className="w-16 h-12 object-contain"
                                                        />
                                                        <span className="text-[10px] font-black text-slate-600 uppercase tracking-wider">Verso ({documentType})</span>
                                                        <button
                                                            type="button"
                                                            onClick={() => startDocCamera('back')}
                                                            disabled={docCameraStarting}
                                                            className="w-full py-2 bg-indigo-50 hover:bg-indigo-100 active:scale-98 text-indigo-700 font-bold text-[10px] uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-indigo-100 shadow-2xs"
                                                        >
                                                            <i className="fas fa-camera text-xs"></i> Tirar Foto
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <button
                                            type="submit"
                                            disabled={loading || !frontFile || !backFile}
                                            className="w-full h-[46px] bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 text-white disabled:text-slate-400 font-black text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer active:scale-98 shadow-md"
                                        >
                                            Enviar Documentos
                                        </button>
                                    </form>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Fase 5: Vídeo de Identidade */}
                    <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm space-y-5">
                        <div className="flex justify-between items-center gap-2">
                            <h5 className="font-black text-slate-800 text-sm uppercase tracking-wide">Fase 5: Vídeo de Identidade</h5>
                            <span className="text-[10px] font-black text-indigo-600 uppercase tracking-wider bg-indigo-50 border border-indigo-100 px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0">+25 Pts</span>
                        </div>

                        <div className="flex justify-between items-center px-1">
                            <span className="text-xs text-slate-400 font-bold">Status do Vídeo</span>
                            {renderStatusBadge(localSelfieStatus, hasUploadedSelfie)}
                        </div>

                        {/* Se já tiver vídeo enviado e não estiver regravando nem com câmera ativa */}
                        {hasUploadedSelfie && !isRetakingSelfie && !isVideoCameraActive && !selfiePreview ? (
                            <div className="space-y-4 border-t border-slate-50 pt-4 text-center animate-in fade-in duration-200">
                                <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl flex flex-col items-center justify-center space-y-3">
                                    <div className="w-14 h-14 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-200">
                                        <i className="fas fa-video text-xl"></i>
                                    </div>
                                    <div>
                                        <span className="text-xs font-black text-slate-800 uppercase tracking-wider block">Gravação de Identidade</span>
                                        <span className="text-[10px] text-slate-400 font-bold">Arquivo em conformidade cadastral</span>
                                    </div>
                                    {localSelfieUrl && (
                                        <button
                                            type="button"
                                            onClick={() => openPreviewModal('Vídeo de Identificação', localSelfieUrl, false, true)}
                                            className="inline-flex items-center gap-2 px-4 py-2 bg-white hover:bg-slate-50 text-indigo-600 font-black text-xs uppercase tracking-wider rounded-xl border border-slate-200 shadow-xs transition-all cursor-pointer active:scale-95"
                                        >
                                            <i className="fas fa-play text-xs text-indigo-500"></i> Assistir Gravação
                                        </button>
                                    )}
                                </div>

                                {localSelfieStatus === 'APPROVED' ? (
                                    <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-center flex items-center justify-center gap-2">
                                        <i className="fas fa-circle-check text-emerald-600 text-sm"></i>
                                        <span className="text-xs font-bold text-emerald-800">Vídeo de identidade homologado e aprovado!</span>
                                    </div>
                                ) : (
                                    <div className="p-3 bg-orange-50 border border-orange-200 rounded-xl text-center flex items-center justify-center gap-2">
                                        <i className="fas fa-clock text-orange-700 text-sm"></i>
                                        <span className="text-xs font-bold text-orange-900">Vídeo enviado e em análise humana de conformidade.</span>
                                    </div>
                                )}

                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsRetakingSelfie(true);
                                        startVideoCamera();
                                    }}
                                    className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2"
                                >
                                    <i className="fas fa-video text-xs"></i>
                                    Gravar Outro Vídeo / Reenviar
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-4 border-t border-slate-50 pt-4 animate-in fade-in duration-200">
                                {/* Estado 1: Câmera inativa e sem vídeo gravado */}
                                {!isVideoCameraActive && !selfiePreview && (
                                    <div className="space-y-4">
                                        {/* Dicas e Instruções */}
                                        <div className="p-4 sm:p-5 bg-indigo-50/60 border border-indigo-100 rounded-2xl space-y-4">
                                            {/* Imagem Exemplo de Posicionamento */}
                                            <div className="space-y-2">
                                                <div 
                                                    onClick={() => openPreviewModal('Exemplo: Como se posicionar para a gravação', '/images/exemplo-video-documento.png', false, false)}
                                                    className="relative w-full rounded-xl overflow-hidden bg-white border border-indigo-100 shadow-xs cursor-pointer group transition-all hover:border-indigo-300 hover:shadow-md"
                                                    title="Clique para ampliar o exemplo"
                                                >
                                                    <img 
                                                        src="/images/exemplo-video-documento.png" 
                                                        alt="Exemplo de posicionamento para a gravação" 
                                                        className="w-full h-auto object-cover transition-transform duration-200 group-hover:scale-[1.01]" 
                                                    />
                                                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors flex items-center justify-center">
                                                        <span className="opacity-0 group-hover:opacity-100 transition-opacity bg-black/75 text-white text-[11px] font-bold px-3 py-1.5 rounded-full backdrop-blur-xs flex items-center gap-1.5 shadow-md">
                                                            <i className="fas fa-magnifying-glass-plus text-xs"></i> Clique para ampliar
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Barra de ação abaixo da imagem para ampliar */}
                                                <div className="flex items-center justify-between px-1">
                                                    <span className="text-[11px] sm:text-xs font-bold text-slate-500 flex items-center gap-1.5">
                                                        <i className="fas fa-circle-info text-indigo-500 text-xs"></i> Como se posicionar no vídeo
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => openPreviewModal('Exemplo: Como se posicionar para a gravação', '/images/exemplo-video-documento.png', false, false)}
                                                        className="text-[11px] sm:text-xs font-bold text-indigo-600 hover:text-indigo-800 uppercase tracking-wider flex items-center gap-1.5 cursor-pointer hover:underline"
                                                    >
                                                        <i className="fas fa-magnifying-glass-plus text-xs"></i> Ampliar
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Conteúdo textual das instruções com tipografia ampliada */}
                                            <div className="space-y-3 pt-1 border-t border-indigo-100/70">
                                                <span className="text-xs sm:text-[13px] font-black text-indigo-950 uppercase tracking-wider block">
                                                    Instruções para Gravação:
                                                </span>
                                                <div className="space-y-2.5">
                                                    <div className="flex items-start gap-2.5">
                                                        <div className="w-6 h-6 rounded-lg bg-indigo-100/70 text-indigo-700 flex items-center justify-center shrink-0 mt-0.5">
                                                            <i className="fas fa-id-card text-xs"></i>
                                                        </div>
                                                        <span className="text-xs sm:text-sm text-slate-700 leading-snug font-medium">
                                                            Segure seu documento oficial ao lado do seu rosto de forma nítida.
                                                        </span>
                                                    </div>
                                                    <div className="flex items-start gap-2.5">
                                                        <div className="w-6 h-6 rounded-lg bg-indigo-100/70 text-indigo-700 flex items-center justify-center shrink-0 mt-0.5">
                                                            <i className="fas fa-microphone text-xs"></i>
                                                        </div>
                                                        <span className="text-xs sm:text-sm text-slate-700 leading-snug font-medium">
                                                            Fale em voz clara seu <strong className="font-bold text-slate-900">nome completo</strong> e seu <strong className="font-bold text-slate-900">número de CPF</strong>.
                                                        </span>
                                                    </div>
                                                    <div className="flex items-start gap-2.5">
                                                        <div className="w-6 h-6 rounded-lg bg-indigo-100/70 text-indigo-700 flex items-center justify-center shrink-0 mt-0.5">
                                                            <i className="fas fa-sun text-xs"></i>
                                                        </div>
                                                        <span className="text-xs sm:text-sm text-slate-700 leading-snug font-medium">
                                                            Certifique-se de que o ambiente está bem iluminado e sem ruídos.
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={startVideoCamera}
                                            disabled={videoStarting}
                                            className="w-full h-[52px] bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest rounded-2xl shadow-lg shadow-indigo-150 transition-all cursor-pointer active:scale-98 flex items-center justify-center gap-2.5"
                                        >
                                            <i className="fas fa-video text-base"></i>
                                            <span>{videoStarting ? 'Iniciando Câmera...' : 'Iniciar Câmera e Gravar'}</span>
                                        </button>
                                    </div>
                                )}

                                {/* Estado 2: Câmera de Vídeo Ativa */}
                                {isVideoCameraActive && (
                                    <div className="space-y-3">
                                        <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-video max-h-[300px] flex items-center justify-center border border-slate-200">
                                            <video
                                                ref={videoRef}
                                                autoPlay
                                                playsInline
                                                muted
                                                style={{ filter: `brightness(${videoBrightness}%)` }}
                                                className="w-full h-full object-cover scale-x-[-1]"
                                            />

                                            {/* Slider de Brilho */}
                                            <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full text-white text-[10px] font-bold flex items-center gap-2 z-10">
                                                <i className="fas fa-sun text-amber-400"></i>
                                                <input
                                                    type="range"
                                                    min="50"
                                                    max="150"
                                                    value={videoBrightness}
                                                    onChange={(e) => setVideoBrightness(Number(e.target.value))}
                                                    className="w-14 h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                                                />
                                                <span className="font-mono text-[9px]">{videoBrightness}%</span>
                                            </div>

                                            {/* Contador de Tempo */}
                                            <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full text-white font-mono text-[10px] font-black tracking-widest flex items-center gap-1.5 z-10">
                                                <div className={`w-2.5 h-2.5 rounded-full bg-rose-500 ${isRecordingVideo ? 'animate-ping' : ''}`}></div>
                                                00:{recordingTime < 10 ? `0${recordingTime}` : recordingTime} / 00:30
                                            </div>

                                            {/* Botões de Ação na Câmera */}
                                            <div className="absolute bottom-3 inset-x-0 flex items-center justify-center gap-2 z-10 px-3">
                                                {isRecordingVideo ? (
                                                    <button
                                                        type="button"
                                                        onClick={stopRecording}
                                                        className="bg-rose-600 hover:bg-rose-700 text-white font-black px-5 py-2.5 rounded-xl text-xs uppercase tracking-wider shadow-lg shadow-rose-600/30 flex items-center gap-2 transition-all active:scale-95 cursor-pointer animate-pulse"
                                                    >
                                                        <i className="fas fa-stop text-xs"></i>
                                                        Parar Gravação
                                                    </button>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={startRecording}
                                                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-black px-5 py-2.5 rounded-xl text-xs uppercase tracking-wider shadow-lg shadow-indigo-600/30 flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
                                                    >
                                                        <i className="fas fa-circle text-rose-400 text-xs"></i>
                                                        Gravar Vídeo
                                                    </button>
                                                )}

                                                <button
                                                    type="button"
                                                    onClick={stopVideoCamera}
                                                    className="bg-white/90 hover:bg-white text-slate-800 font-bold px-3 py-2.5 rounded-xl text-xs uppercase tracking-wider transition-all cursor-pointer"
                                                >
                                                    Cancelar
                                                </button>
                                            </div>
                                        </div>

                                        <p className="text-[10px] text-slate-400 text-center font-medium">
                                            <i className="fas fa-lock text-[9px] mr-1"></i>
                                            Grave até 30 segundos segurando o documento e falando seu nome e CPF.
                                        </p>
                                    </div>
                                )}

                                {/* Estado 3: Vídeo Gravado / Preview para envio */}
                                {selfiePreview && (
                                    <div className="space-y-4">
                                        <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-video max-h-[280px] border border-slate-200">
                                            <video
                                                src={selfiePreview}
                                                controls
                                                className="w-full h-full object-contain"
                                            />
                                        </div>

                                        <div className="flex items-center justify-between gap-3">
                                            <button
                                                type="button"
                                                onClick={handleRetakeVideo}
                                                className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
                                            >
                                                <i className="fas fa-arrows-rotate text-xs"></i>
                                                Gravar Outro
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleUploadVideo}
                                                disabled={loading}
                                                className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 text-white disabled:text-slate-400 font-black text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-md flex items-center justify-center gap-1.5"
                                            >
                                                <i className="fas fa-cloud-arrow-up text-xs"></i>
                                                {loading ? 'Enviando...' : 'Enviar Vídeo'}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Fase 6: Licenciamento de Saques */}
                    <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm space-y-4">
                        <div className="flex justify-between items-center gap-2">
                            <h5 className="font-black text-slate-800 text-sm uppercase tracking-wide">Fase 6: Licenciamento de Saques</h5>
                            <span className="text-[10px] font-black text-indigo-600 uppercase tracking-wider bg-indigo-50 border border-indigo-100 px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0">+10 Pts</span>
                        </div>

                        <div className="flex items-center justify-between bg-slate-50 border border-slate-100 rounded-2xl p-4">
                            <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${user?.withdrawal_approved ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-200 text-slate-600'}`}>
                                    <i className={user?.withdrawal_approved ? "fas fa-wallet" : "fas fa-lock"}></i>
                                </div>
                                <div>
                                    <span className="text-xs font-black text-slate-800 block">
                                        {user?.withdrawal_approved ? 'Saques Homologados' : 'Auditoria do Financeiro'}
                                    </span>
                                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                                        {user?.withdrawal_approved ? 'Homologação Concluída' : 'Aguardando Aprovação de KYC'}
                                    </span>
                                </div>
                            </div>
                            <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 shadow-xs ${user?.withdrawal_approved ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' : 'bg-slate-100 text-slate-500 border border-slate-200'}`}>
                                <i className={`fas ${user?.withdrawal_approved ? 'fa-check-circle text-emerald-600' : 'fa-lock text-slate-400'} text-[11px]`}></i>
                                {user?.withdrawal_approved ? 'Liberado' : 'Bloqueado'}
                            </span>
                        </div>

                        <p className="text-[11px] text-slate-500 font-medium leading-relaxed px-1">
                            {user?.withdrawal_approved 
                                ? 'Suas chaves de repasse e conta bancária foram analisadas e homologadas. Seus saques estão totalmente liberados.' 
                                : 'O licenciamento efetivo de saques é liberado automaticamente após a conclusão das fases anteriores e a validação do departamento financeiro.'}
                        </p>
                    </div>

                </div>


            </div>

            {/* Modal de Visualização Expandida com Zoom até 300% e Pan */}
            {previewModal.isOpen && (
                <div 
                    className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-in fade-in duration-200"
                >
                    <div 
                        className="relative max-w-2xl w-full bg-white rounded-[32px] overflow-hidden shadow-2xl border border-slate-100 flex flex-col animate-in zoom-in-95 duration-200"
                    >
                        {/* Header Padrão da Plataforma */}
                        <ModalHeader
                            title={previewModal.title || 'Visualizar Arquivo'}
                            subtitle={previewModal.isVideo ? 'Vídeo gravado para verificação de conformidade' : previewModal.isPdf ? 'Documento em formato PDF' : 'Use os controles de zoom de 100% até 300% e arraste a imagem para inspecionar os detalhes.'}
                            icon={previewModal.isVideo ? "fas fa-video" : previewModal.title?.toLowerCase().includes('vídeo') || previewModal.title?.toLowerCase().includes('selfie') ? "fas fa-user-shield" : "fas fa-id-card"}
                            onClose={closePreviewModal}
                        />

                        {/* Corpo do Modal com Visualizador Interativo sem bordas pretas */}
                        <div 
                            ref={previewContainerRef}
                            className="relative w-full bg-slate-900 flex items-center justify-center overflow-hidden select-none"
                            style={{
                                maxHeight: '65vh',
                                cursor: !previewModal.isVideo && previewZoom > 100 ? (isDraggingImage ? 'grabbing' : 'grab') : 'default'
                            }}
                            onMouseDown={!previewModal.isVideo ? handleMouseDownPan : undefined}
                            onMouseMove={!previewModal.isVideo ? handleMouseMovePan : undefined}
                            onMouseUp={!previewModal.isVideo ? handleMouseUpPan : undefined}
                            onMouseLeave={!previewModal.isVideo ? handleMouseUpPan : undefined}
                            onTouchStart={!previewModal.isVideo ? handleTouchStartPan : undefined}
                            onTouchMove={!previewModal.isVideo ? handleTouchMovePan : undefined}
                            onTouchEnd={!previewModal.isVideo ? handleTouchEndPan : undefined}
                            onWheel={!previewModal.isVideo ? handleWheelZoom : undefined}
                        >
                            {previewModal.isVideo ? (
                                <div className="w-full bg-black flex items-center justify-center p-2">
                                    <video
                                        src={previewModal.imageUrl}
                                        controls
                                        autoPlay
                                        className="w-full max-h-[60vh] object-contain rounded-none"
                                    />
                                </div>
                            ) : previewModal.isPdf ? (
                                <div className="text-center text-white space-y-4 py-12 px-6">
                                    <i className="fas fa-file-pdf text-6xl text-rose-500"></i>
                                    <p className="text-sm font-bold">Arquivo em formato PDF</p>
                                    <a
                                        href={previewModal.imageUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-md cursor-pointer"
                                    >
                                        <i className="fas fa-external-link-alt text-xs"></i>
                                        Abrir PDF em nova aba
                                    </a>
                                </div>
                            ) : (
                                <div className="w-full flex items-center justify-center overflow-hidden">
                                    <img
                                        ref={previewImgRef}
                                        src={previewModal.imageUrl}
                                        alt={previewModal.title}
                                        draggable={false}
                                        style={{
                                            transform: `translate(${previewPan.x}px, ${previewPan.y}px) scale(${previewZoom / 100})`,
                                            transition: isDraggingImage ? 'none' : 'transform 0.15s ease-out',
                                            transformOrigin: 'center center',
                                            maxHeight: '65vh',
                                            width: '100%',
                                            objectFit: 'contain',
                                            display: 'block'
                                        }}
                                        className="pointer-events-none select-none rounded-none"
                                    />

                                    {/* Dica de arraste quando em zoom */}
                                    {previewZoom > 100 && (
                                        <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md text-white/90 px-3 py-1.5 rounded-full text-[10px] font-bold flex items-center gap-1.5 pointer-events-none shadow-md z-10">
                                            <i className="fas fa-hand-pointer text-indigo-400"></i>
                                            Clique e arraste para mover
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Rodapé com Controles de Zoom até 300% (Apenas para imagens) */}
                        {!previewModal.isPdf && !previewModal.isVideo && (
                            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                                {/* Controles de Zoom +/- e porcentagem */}
                                <div className="flex items-center gap-3 w-full sm:w-auto justify-center sm:justify-start">
                                    <div className="flex items-center bg-white border border-slate-200 rounded-2xl shadow-xs p-1">
                                        <button
                                            type="button"
                                            onClick={handleZoomOut}
                                            disabled={previewZoom <= 100}
                                            className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 disabled:text-slate-300 disabled:hover:bg-transparent transition-all cursor-pointer"
                                            title="Diminuir Zoom (-)"
                                        >
                                            <i className="fas fa-minus text-xs"></i>
                                        </button>
                                        <div className="px-3 min-w-[65px] text-center">
                                            <span className="font-mono text-xs font-black text-slate-800">{previewZoom}%</span>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={handleZoomIn}
                                            disabled={previewZoom >= 300}
                                            className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 disabled:text-slate-300 disabled:hover:bg-transparent transition-all cursor-pointer"
                                            title="Aumentar Zoom (+)"
                                        >
                                            <i className="fas fa-plus text-xs"></i>
                                        </button>
                                    </div>

                                    {/* Slider de Zoom */}
                                    <div className="hidden md:flex items-center gap-2 w-28">
                                        <input
                                            type="range"
                                            min="100"
                                            max="300"
                                            step="5"
                                            value={previewZoom}
                                            onChange={(e) => handleSetZoom(Number(e.target.value))}
                                            className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 focus:outline-none"
                                        />
                                    </div>
                                </div>

                                {/* Atalhos rápidos de Zoom & Reset */}
                                <div className="flex items-center gap-1.5 flex-wrap justify-center">
                                    {[100, 150, 200, 300].map((level) => (
                                        <button
                                            key={level}
                                            type="button"
                                            onClick={() => handleSetZoom(level)}
                                            className={`px-3 py-1.5 rounded-xl font-black text-[10px] tracking-wider transition-all cursor-pointer border ${
                                                previewZoom === level
                                                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                                                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                                            }`}
                                        >
                                            {level}%
                                        </button>
                                    ))}

                                    {(previewZoom !== 100 || previewPan.x !== 0 || previewPan.y !== 0) && (
                                        <button
                                            type="button"
                                            onClick={handleResetZoomAndPan}
                                            className="w-7 h-7 rounded-full font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 flex items-center justify-center transition-all cursor-pointer ml-1 shadow-2xs active:scale-95"
                                            title="Redefinir visualização (100%)"
                                        >
                                            <i className="fas fa-rotate-left text-xs"></i>
                                        </button>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

        </div>
    );
}
