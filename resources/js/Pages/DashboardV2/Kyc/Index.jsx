import React, { useState, useEffect, useRef } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Swal from 'sweetalert2';
import axios from 'axios';

export default function Index({ auth, stats, historico, viewMode, kyc_withdrawal_limit = 'R$ 5.000,00 / dia', kyc_audit_time = 24 }) {
    const { user } = auth;
    
    const formatKycDate = (dateString) => {
        if (!dateString) return { date: '10/05/2024', time: '14:32' };
        const date = new Date(dateString);
        if (isNaN(date.getTime())) {
            return { date: '10/05/2024', time: '14:32' };
        }
        const d = date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
        const t = date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        return { date: d, time: t };
    };
    // Active phase in the wizard or dashboard
    const [activePhase, setActivePhase] = useState('resumo');
    const [loading, setLoading] = useState(false);

    // States for Phone phase
    const [phone, setPhone] = useState(user.phone || '');
    const [phoneCode, setPhoneCode] = useState(user.phone_validation_code || null);
    const [phoneVerified, setPhoneVerified] = useState(Boolean(user.phone_verified || user.phone_verified_at));
    const [whatsappSupport, setWhatsappSupport] = useState('5571988855400');

    // Sincroniza estados do usuário quando as props mudarem
    useEffect(() => {
        if (user) {
            setPhone(user.phone || '');
            setPhoneCode(user.phone_validation_code || null);
            setPhoneVerified(Boolean(user.phone_verified || user.phone_verified_at));
        }
    }, [user]);

    // Polling em tempo real do status do telefone enquanto estiver na fase de WhatsApp
    useEffect(() => {
        if (activePhase !== 'phone' || phoneVerified) return;

        const checkPhoneStatus = async () => {
            try {
                const res = await axios.get('/profile/kyc/phone-status');
                if (res.data?.success) {
                    if (res.data.phone_code !== undefined) {
                        setPhoneCode(res.data.phone_code);
                    }
                    if (res.data.phone_verified) {
                        setPhoneVerified(true);
                        router.reload({ only: ['auth', 'stats'] });
                    }
                    if (res.data.support_whatsapp) {
                        setWhatsappSupport(res.data.support_whatsapp);
                    }
                }
            } catch (e) {
                // Silencioso
            }
        };

        const interval = setInterval(checkPhoneStatus, 4000);
        return () => clearInterval(interval);
    }, [activePhase, phoneVerified]);

    // States for CPF phase
    const [cpf, setCpf] = useState(user.cpf || '');
    const [cpfError, setCpfError] = useState('');

    // States for Document phase
    const [documentType, setDocumentType] = useState(user.document_type || 'RG');
    const [frontFile, setFrontFile] = useState(null);
    const [backFile, setBackFile] = useState(null);
    const [frontPreview, setFrontPreview] = useState(null);
    const [backPreview, setBackPreview] = useState(null);
    const [isDocCameraActive, setIsDocCameraActive] = useState(false);
    const [docCameraSide, setDocCameraSide] = useState(null);
    const [docCameraFacing, setDocCameraFacing] = useState('environment');
    const [docCameraStarting, setDocCameraStarting] = useState(false);
    const docVideoRef = useRef(null);
    const docStreamRef = useRef(null);

    // States for Selfie phase
    const [selfieFile, setSelfieFile] = useState(null);
    const [selfiePreview, setSelfiePreview] = useState(null);
    
    // Upload progress state
    const [uploadProgress, setUploadProgress] = useState(0);

    // Camera states for Video recording
    const [isCameraActive, setIsCameraActive] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [recordingTime, setRecordingTime] = useState(0);
    const [recordedChunks, setRecordedChunks] = useState([]);
    const [aspectRatioMode, setAspectRatioMode] = useState('16:9');
    const [brightness, setBrightness] = useState(100);
    const [mediaRecorder, setMediaRecorder] = useState(null);
    
    const videoRef = useRef(null);
    const streamRef = useRef(null);
    const timerRef = useRef(null);

    // Format CPF (000.000.000-00)
    const formatCPF = (value) => {
        return value.replace(/\D/g, '')
            .replace(/(\d{3})(\d)/, '$1.$2')
            .replace(/(\d{3})(\d)/, '$1.$2')
            .replace(/(\d{3})(\d{1,2})$/, '$1-$2')
            .substring(0, 14);
    };

    // Format Phone ((00) 00000-0000)
    const formatPhone = (value) => {
        let digits = (value || '').replace(/\D/g, '');
        while (digits.startsWith('55') && digits.length > 11) {
            digits = digits.slice(2);
        }
        if (digits.length >= 10 && digits.startsWith('55')) {
            const thirdDigit = digits.charAt(2);
            if (['1', '2', '3', '4', '6', '7', '8'].includes(thirdDigit)) {
                digits = digits.slice(2);
            }
        }
        if (digits.length > 11) {
            digits = digits.slice(0, 11);
        }
        if (digits.length <= 10) {
            return digits
                .replace(/(\d{2})(\d)/, '($1) $2')
                .replace(/(\d{4})(\d)/, '$1-$2')
                .substring(0, 14);
        }
        return digits
            .replace(/(\d{2})(\d)/, '($1) $2')
            .replace(/(\d{5})(\d)/, '$1-$2')
            .substring(0, 15);
    };

    const handleCpfChange = (e) => {
        const formatted = formatCPF(e.target.value);
        setCpf(formatted);
        
        const cleanCPF = formatted.replace(/\D/g, '');
        if (cleanCPF.length !== 11) {
            setCpfError('O CPF deve ter exatamente 11 dígitos.');
            return;
        }

        // Validação de dígitos verificadores
        if (/^(\d)\1{10}$/.test(cleanCPF)) {
            setCpfError('CPF inválido (números repetidos).');
            return;
        }

        let sum = 0;
        let remainder;
        for (let i = 1; i <= 9; i++) {
            sum += parseInt(cleanCPF.substring(i - 1, i)) * (11 - i);
        }
        remainder = (sum * 10) % 11;
        if (remainder === 10 || remainder === 11) remainder = 0;
        if (remainder !== parseInt(cleanCPF.substring(9, 10))) {
            setCpfError('CPF inválido.');
            return;
        }

        sum = 0;
        for (let i = 1; i <= 10; i++) {
            sum += parseInt(cleanCPF.substring(i - 1, i)) * (12 - i);
        }
        remainder = (sum * 10) % 11;
        if (remainder === 10 || remainder === 11) remainder = 0;
        if (remainder !== parseInt(cleanCPF.substring(10, 11))) {
            setCpfError('CPF inválido.');
            return;
        }

        setCpfError('');
    };

    const handleCpfSubmit = async (e) => {
        e.preventDefault();
        if (cpfError || !cpf) {
            Swal.fire('Erro', 'Por favor, informe um CPF válido.', 'error');
            return;
        }

        setLoading(true);
        try {
            const response = await axios.post('/admin/kyc/users/' + user.id + '/verify-cpf', { cpf });
            if (response.data.success) {
                Swal.fire({
                    title: 'CPF Enviado com Sucesso! 🎉',
                    text: 'O CPF foi registrado e está pronto para validação financeira.',
                    icon: 'success',
                    confirmButtonColor: '#4f46e5',
                    customClass: { popup: 'rounded-[30px]' }
                });
                router.reload();
            }
        } catch (error) {
            Swal.fire('Erro', error.response?.data?.message || 'Erro ao salvar o CPF.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleGeneratePhoneCode = async () => {
        if (!phone || phone.length < 14) {
            Swal.fire('Atenção', 'Por favor, informe um número de WhatsApp válido!', 'warning');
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
                    text: `Envie a mensagem "${response.data.code}" para o WhatsApp oficial de verificação.`,
                    icon: 'success',
                    confirmButtonColor: '#4f46e5',
                    customClass: { popup: 'rounded-[30px]' }
                });
            }
        } catch (error) {
            Swal.fire('Erro', 'Ocorreu um erro ao gerar o código.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleFileChange = (e, setFile, setPreview) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 10 * 1024 * 1024) { // 10MB
                Swal.fire('Arquivo muito grande', 'O tamanho máximo configurável para envio é de 10MB!', 'error');
                return;
            }
            setFile(file);
            
            if (file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onloadend = () => {
                    setPreview(reader.result);
                };
                reader.readAsDataURL(file);
            } else {
                setPreview('pdf');
            }
        }
    };

    const handleUploadDocuments = async (e) => {
        e.preventDefault();
        if (!frontFile || !backFile) {
            Swal.fire('Atenção', 'Por favor, tire a foto da Frente e do Verso do documento usando a câmera!', 'warning');
            return;
        }

        setLoading(true);
        setUploadProgress(0);
        
        const formData = new FormData();
        formData.append('document_type', documentType);
        formData.append('front', frontFile);
        formData.append('back', backFile);

        try {
            const response = await axios.post('/profile/kyc/document', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
                onUploadProgress: (progressEvent) => {
                    const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                    setUploadProgress(percentCompleted);
                }
            });
            
            if (response.data.success) {
                Swal.fire({
                    title: 'Documentos Enviados! 📑',
                    text: 'As fotos foram encaminhadas com sucesso e estão em análise manual.',
                    icon: 'success',
                    confirmButtonColor: '#4f46e5',
                    customClass: { popup: 'rounded-[30px]' }
                });
                setFrontFile(null);
                setBackFile(null);
                setFrontPreview(null);
                setBackPreview(null);
                router.reload();
            }
        } catch (error) {
            const errorMsg = error.response?.data?.message || 'Erro ao enviar as fotos dos documentos.';
            Swal.fire('Erro', errorMsg, 'error');
        } finally {
            setLoading(false);
        }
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

    // Camera and Video logic
    const startCamera = async () => {
        try {
            const isDesktop = window.innerWidth >= 768;
            const constraints = {
                video: {
                    facingMode: 'user',
                    width: isDesktop ? { ideal: 1280 } : { ideal: 720 },
                    height: isDesktop ? { ideal: 720 } : { ideal: 1280 },
                    aspectRatio: isDesktop ? 16/9 : 9/16
                },
                audio: true
            };
            const stream = await navigator.mediaDevices.getUserMedia(constraints);
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
            streamRef.current = stream;
            setIsCameraActive(true);
            setAspectRatioMode(isDesktop ? '16:9' : '9:16');
        } catch (err) {
            Swal.fire('Erro na Câmera', 'Não foi possível acessar a câmera e microfone. Certifique-se de conceder as permissões.', 'error');
        }
    };

    const stopCamera = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        if (videoRef.current) {
            videoRef.current.srcObject = null;
        }
        setIsCameraActive(false);
        setIsRecording(false);
        clearInterval(timerRef.current);
        setRecordingTime(0);
    };

    const startRecording = () => {
        if (!streamRef.current) return;
        setRecordedChunks([]);
        
        const options = { mimeType: 'video/webm;codecs=vp9,opus' };
        let recorder;
        try {
            recorder = new MediaRecorder(streamRef.current, options);
        } catch (e) {
            try {
                recorder = new MediaRecorder(streamRef.current, { mimeType: 'video/webm' });
            } catch (err) {
                recorder = new MediaRecorder(streamRef.current);
            }
        }

        recorder.ondataavailable = (event) => {
            if (event.data && event.data.size > 0) {
                setRecordedChunks(prev => [...prev, event.data]);
            }
        };

        recorder.onstop = () => {
            clearInterval(timerRef.current);
        };

        recorder.start();
        setMediaRecorder(recorder);
        setIsRecording(true);
        setRecordingTime(0);

        timerRef.current = setInterval(() => {
            setRecordingTime(prev => {
                if (prev >= 30) {
                    recorder.stop();
                    clearInterval(timerRef.current);
                    setIsRecording(false);
                    return 30;
                }
                return prev + 1;
            });
        }, 1000);
    };

    const stopRecording = () => {
        if (mediaRecorder && isRecording) {
            mediaRecorder.stop();
            setIsRecording(false);
            clearInterval(timerRef.current);
        }
    };

    useEffect(() => {
        if (recordedChunks.length > 0 && !isRecording) {
            const blob = new Blob(recordedChunks, { type: 'video/webm' });
            const file = new File([blob], 'video_kyc.webm', { type: 'video/webm' });
            setSelfieFile(file);
            setSelfiePreview(URL.createObjectURL(blob));
            stopCamera();
        }
    }, [recordedChunks, isRecording]);

    useEffect(() => {
        if (isCameraActive && streamRef.current && videoRef.current) {
            if (videoRef.current.srcObject !== streamRef.current) {
                videoRef.current.srcObject = streamRef.current;
            }
            videoRef.current.play().catch(err => console.warn("Erro ao reproduzir feed da câmera:", err));
        }
    }, [isCameraActive, isRecording]);

    const handleRetakeSelfie = () => {
        Swal.fire({
            title: 'Gravar outro vídeo?',
            text: 'O vídeo gravado atualmente será descartado.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#3b82f6',
            confirmButtonText: 'Sim, gravar outro',
            cancelButtonText: 'Cancelar',
            customClass: { popup: 'rounded-[30px]' }
        }).then((result) => {
            if (result.isConfirmed) {
                setSelfieFile(null);
                setSelfiePreview(null);
                setRecordedChunks([]);
                startCamera();
            }
        });
    };

    const handleDiscardSelfie = () => {
        Swal.fire({
            title: 'Descartar gravação?',
            text: 'Você terá que fazer uma nova gravação para prosseguir.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#3b82f6',
            confirmButtonText: 'Sim, descartar',
            cancelButtonText: 'Cancelar',
            customClass: { popup: 'rounded-[30px]' }
        }).then((result) => {
            if (result.isConfirmed) {
                setSelfieFile(null);
                setSelfiePreview(null);
                setRecordedChunks([]);
                stopCamera();
            }
        });
    };

    const handleUploadSelfie = async (e) => {
        e.preventDefault();
        if (!selfieFile) {
            Swal.fire('Atenção', 'Por favor, grave o seu vídeo de identificação primeiro!', 'warning');
            return;
        }

        setLoading(true);
        setUploadProgress(0);
        
        const formData = new FormData();
        formData.append('selfie', selfieFile);

        try {
            const response = await axios.post('/profile/kyc/selfie', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
                onUploadProgress: (progressEvent) => {
                    const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                    setUploadProgress(percentCompleted);
                }
            });
            
            if (response.data.success) {
                Swal.fire({
                    title: 'Vídeo Enviado com Sucesso! 🤳',
                    text: 'Seu vídeo de conformidade foi encaminhado e está em análise humana.',
                    icon: 'success',
                    confirmButtonColor: '#4f46e5',
                    customClass: { popup: 'rounded-[30px]' }
                });
                setSelfieFile(null);
                setSelfiePreview(null);
                router.reload();
            }
        } catch (error) {
            Swal.fire('Erro', 'Ocorreu um erro ao enviar seu vídeo.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleSendEmailVerification = async () => {
        setLoading(true);
        try {
            const response = await axios.post('/email/verification-notification');
            if (response.data.success) {
                Swal.fire({
                    title: 'Link Enviado! ✉️',
                    text: 'Um novo link de verificação foi enviado para o seu endereço de e-mail.',
                    icon: 'success',
                    confirmButtonColor: '#4f46e5',
                    customClass: { popup: 'rounded-[30px]' }
                });
            }
        } catch (error) {
            Swal.fire('Erro', 'Erro ao enviar o link de verificação. Tente novamente mais tarde.', 'error');
        } finally {
            setLoading(false);
        }
    };

    // Clean up camera on unmount
    useEffect(() => {
        return () => {
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
            }
            clearInterval(timerRef.current);
        };
    }, []);

    const renderKycStatusText = (status) => {
        switch (status) {
            case 'APPROVED':
                return <span className="bg-emerald-50 text-emerald-650 border border-emerald-200 px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5"><i className="fas fa-check-circle text-xs"></i> APROVADO</span>;
            case 'PENDING_REVIEW':
                return <span className="bg-orange-50 text-orange-900 border border-orange-200 px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 shadow-xs"><i className="fas fa-clock text-orange-700 text-xs"></i> EM ANÁLISE</span>;
            case 'REJECTED':
                return <span className="bg-rose-50 text-rose-650 border border-rose-200 px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5"><i className="fas fa-times-circle text-xs"></i> REJEITADO</span>;
            default:
                return <span className="bg-[#fffbeb]/80 text-[#d97706] border border-[#f59e0b]/40 px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5"><i className="far fa-clock text-[11px]"></i> PENDENTE</span>;
        }
    };

    const getPhaseBadgeColor = (status) => {
        switch (status) {
            case 'APPROVED': return 'bg-emerald-500 text-white';
            case 'PENDING_REVIEW': return 'bg-indigo-500 text-white';
            case 'REJECTED': return 'bg-rose-500 text-white';
            default: return 'bg-slate-200 text-slate-500';
        }
    };

    const getScoreProgressColor = (score) => {
        if (score >= 70) return 'from-emerald-500 to-teal-500';
        if (score >= 40) return 'from-indigo-500 to-violet-500';
        return 'from-amber-500 to-orange-500';
    };

    const getClassificationBadge = (classification) => {
        switch (classification) {
            case 'HIGH_CONFIDENCE':
                return <span className="bg-emerald-600 text-white shadow-sm px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5 border border-emerald-700"><i className="fas fa-circle-check"></i> CONFIANÇA ALTA</span>;
            case 'MEDIUM_CONFIDENCE':
                return <span className="bg-indigo-600 text-white shadow-sm px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5 border border-indigo-700"><i className="fas fa-circle-check"></i> CONFIANÇA MÉDIA</span>;
            default:
                return <span className="bg-amber-600 text-white shadow-sm px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5 border border-amber-700"><i className="fas fa-triangle-exclamation"></i> CONFIANÇA BAIXA</span>;
        }
    };

    // Donut SVG logic
    const score = user.kyc_score || 0;
    const strokeDashoffset = 251.2 - (251.2 * score) / 100;

    return (
        <AuthenticatedLayout
            auth={auth}
            header="KYC & Verificação"
        >
            <Head title="KYC / Verificação de Identidade - Escritório Virtual" />

            <div className="space-y-10 w-full max-w-full">
                
                {/* BANNER PRINCIPAL DO NOVO LAYOUT BRANCO E PREMIUM */}
                <div className="bg-[#dfe7f7] border border-slate-100 rounded-[32px] p-8 shadow-sm text-slate-800 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-50/10 rounded-full blur-[100px] -mr-20 -mt-20"></div>
                    <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-50/5 rounded-full blur-[80px] -ml-20 -mb-20"></div>

                    <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-10">
                        <div className="flex-1 space-y-6">

                            <p className="text-slate-500 text-xs font-semibold leading-relaxed max-w-2xl">
                                Para garantir total segurança jurídica nas transações financeiras e no cumprimento de direitos autorais de contratos digitais de obras musicais, operamos sob as diretrizes de compliance de KYC.
                            </p>

                            {/* HORIZONTAL MINI METRICS */}
                            <div className="flex flex-wrap gap-4 pt-2">
                                <div className="bg-slate-50/50 border border-slate-100 rounded-2xl px-5 py-3 flex items-center gap-3 w-[200px]">
                                    <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
                                        <i className="fas fa-wallet text-sm"></i>
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-[8px] text-slate-400 font-bold uppercase tracking-wider">Limite de Saque</span>
                                        <span className="text-xs font-black text-slate-700">{kyc_withdrawal_limit}</span>
                                    </div>
                                </div>
                                <div className="bg-slate-50/50 border border-slate-100 rounded-2xl px-5 py-3 flex items-center gap-3 w-[200px]">
                                    <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                                        <i className="fas fa-hourglass-half text-sm"></i>
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-[8px] text-slate-400 font-bold uppercase tracking-wider">Tempo de Auditoria</span>
                                        <span className="text-xs font-black text-slate-700">
                                            {typeof kyc_audit_time === 'number' || !isNaN(Number(kyc_audit_time)) ? `Até ${kyc_audit_time}h úteis` : kyc_audit_time}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* RADIAL PROGRESS DONUT CHART */}
                        <div className="flex items-center gap-6 shrink-0 bg-white border border-slate-100 rounded-[32px] p-6 shadow-sm">
                            <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
                                <svg className="w-full h-full transform -rotate-90">
                                    <circle cx="56" cy="56" r="40" stroke="rgba(0,0,0,0.04)" strokeWidth="10" fill="transparent" />
                                    <circle 
                                        cx="56" 
                                        cy="56" 
                                        r="40" 
                                        stroke="#3b82f6" 
                                        strokeWidth="10" 
                                        fill="transparent" 
                                        strokeDasharray="251.2" 
                                        strokeDashoffset={strokeDashoffset} 
                                        strokeLinecap="round"
                                        className="transition-all duration-1000 ease-out"
                                    />
                                </svg>
                                <div className="absolute flex flex-col items-center justify-center text-center">
                                    <span className="text-2xl font-black leading-none text-slate-800">{score}</span>
                                    <span className="text-[8px] text-slate-400 font-black uppercase tracking-wider mt-0.5">Pts Score</span>
                                </div>
                            </div>
                            <div className="flex flex-col gap-2">
                                <span className="text-[8px] text-slate-450 font-black uppercase tracking-widest leading-none">Nível de Risco</span>
                                {getClassificationBadge(user.kyc_classification)}
                                <span className="flex items-center gap-1.5 text-[9px] text-slate-400 font-black uppercase tracking-widest mt-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                    PLANO DE REPASSE ATIVO
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* MATRIZ DE RECURSOS E LISTA DE FASES */}
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                    
                    {/* WIZARD NAVIGATION & PHASES */}
                    <div className="xl:col-span-1 space-y-6">
                        <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm space-y-4">
                            <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest px-1">Fases de Verificação</h3>
                            
                            <div className="space-y-2">
                                {/* Resumo */}
                                <button 
                                    onClick={() => setActivePhase('resumo')}
                                    className={`w-full p-4 rounded-2xl flex items-center justify-between transition-all border ${activePhase === 'resumo' ? 'bg-indigo-50 border-indigo-100 text-indigo-900 shadow-inner' : 'bg-slate-50 hover:bg-slate-100/80 border-transparent text-slate-600'}`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 text-xs shadow-sm">
                                            <i className="fas fa-table-columns"></i>
                                        </div>
                                        <span className="text-xs font-black uppercase tracking-wider">Painel Resumo</span>
                                    </div>
                                    <span className="text-[9px] font-black uppercase tracking-widest bg-white shadow-sm border border-slate-200 px-2.5 py-1 rounded-xl text-slate-400">Geral</span>
                                </button>

                                {/* E-mail */}
                                <button 
                                    onClick={() => setActivePhase('email')}
                                    className={`w-full p-4 rounded-2xl flex items-center justify-between transition-all border ${activePhase === 'email' ? 'bg-indigo-50/70 border-indigo-200/60 text-indigo-900 shadow-sm' : 'bg-slate-50/50 hover:bg-slate-100/80 border-transparent text-slate-600'}`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs shadow-sm transition-all ${user.email_verified || user.email_verified_at ? 'bg-emerald-500 text-white' : 'bg-slate-100 border border-slate-200 text-slate-500'}`}>
                                            <i className="fas fa-envelope"></i>
                                        </div>
                                        <span className="text-xs font-black uppercase tracking-wider">1. E-mail</span>
                                        {!!(user.email_verified || user.email_verified_at) && (
                                            <i className="fas fa-circle-check text-emerald-500 text-sm ml-1.5 shrink-0"></i>
                                        )}
                                    </div>
                                    <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-xl shadow-sm border ${activePhase === 'email' ? 'bg-emerald-50 border-emerald-600 text-emerald-600' : 'bg-white border-slate-200 text-slate-400'}`}>+10 Pts</span>
                                </button>

                                {/* CPF */}
                                <button 
                                    onClick={() => setActivePhase('cpf')}
                                    className={`w-full p-4 rounded-2xl flex items-center justify-between transition-all border ${activePhase === 'cpf' ? 'bg-indigo-50/70 border-indigo-200/60 text-indigo-900 shadow-sm' : 'bg-slate-50/50 hover:bg-slate-100/80 border-transparent text-slate-600'}`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs shadow-sm transition-all ${user.cpf_verified ? 'bg-emerald-500 text-white' : 'bg-slate-100 border border-slate-200 text-slate-500'}`}>
                                            <i className="fas fa-id-card"></i>
                                        </div>
                                        <span className="text-xs font-black uppercase tracking-wider">2. CPF</span>
                                        {!!user.cpf_verified && (
                                            <i className="fas fa-circle-check text-emerald-500 text-sm ml-1.5 shrink-0"></i>
                                        )}
                                    </div>
                                    <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-xl shadow-sm border ${activePhase === 'cpf' ? 'bg-emerald-50 border-emerald-600 text-emerald-600' : 'bg-white border-slate-200 text-slate-400'}`}>+20 Pts</span>
                                </button>

                                {/* Telefone */}
                                <button 
                                    onClick={() => setActivePhase('phone')}
                                    className={`w-full p-4 rounded-2xl flex items-center justify-between transition-all border ${activePhase === 'phone' ? 'bg-indigo-50/70 border-indigo-200/60 text-indigo-900 shadow-sm' : 'bg-slate-50/50 hover:bg-slate-100/80 border-transparent text-slate-600'}`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs shadow-sm transition-all ${user.phone_verified ? 'bg-emerald-500 text-white' : 'bg-slate-100 border border-slate-200 text-slate-500'}`}>
                                            <i className="fab fa-whatsapp"></i>
                                        </div>
                                        <span className="text-xs font-black uppercase tracking-wider">3. WhatsApp</span>
                                        {!!user.phone_verified && (
                                            <i className="fas fa-circle-check text-emerald-500 text-sm ml-1.5 shrink-0"></i>
                                        )}
                                    </div>
                                    <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-xl shadow-sm border ${activePhase === 'phone' ? 'bg-emerald-50 border-emerald-600 text-emerald-600' : 'bg-white border-slate-200 text-slate-400'}`}>+10 Pts</span>
                                </button>

                                {/* Documento */}
                                <button 
                                    onClick={() => setActivePhase('document')}
                                    className={`w-full p-4 rounded-2xl flex items-center justify-between transition-all border ${activePhase === 'document' ? 'bg-indigo-50/70 border-indigo-200/60 text-indigo-900 shadow-sm' : 'bg-slate-50/50 hover:bg-slate-100/80 border-transparent text-slate-600'}`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs shadow-sm transition-all ${user.document_status === 'APPROVED' ? 'bg-emerald-500 text-white' : 'bg-slate-100 border border-slate-200 text-slate-500'}`}>
                                            <i className="fas fa-file-invoice"></i>
                                        </div>
                                        <span className="text-xs font-black uppercase tracking-wider">4. Documento</span>
                                        {user.document_status === 'APPROVED' && (
                                            <i className="fas fa-circle-check text-emerald-500 text-sm ml-1.5 shrink-0"></i>
                                        )}
                                    </div>
                                    <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-xl shadow-sm border ${activePhase === 'document' ? 'bg-emerald-50 border-emerald-600 text-emerald-600' : 'bg-white border-slate-200 text-slate-400'}`}>+25 Pts</span>
                                </button>

                                {/* Selfie */}
                                <button 
                                    onClick={() => setActivePhase('selfie')}
                                    className={`w-full p-4 rounded-2xl flex items-center justify-between transition-all border ${activePhase === 'selfie' ? 'bg-indigo-50/70 border-indigo-200/60 text-indigo-900 shadow-sm' : 'bg-slate-50/50 hover:bg-slate-100/80 border-transparent text-slate-600'}`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs shadow-sm transition-all ${user.selfie_status === 'APPROVED' ? 'bg-emerald-500 text-white' : 'bg-indigo-600 text-white'}`}>
                                            <i className="fas fa-video"></i>
                                        </div>
                                        <div className="flex flex-col text-left">
                                            <span className="text-xs font-black uppercase tracking-wider leading-none">5. Vídeo de Identidade</span>
                                            {user.selfie_status === 'APPROVED' ? (
                                                <span className="flex items-center gap-1 text-[9px] text-emerald-500 font-bold mt-1">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Aprovado
                                                </span>
                                            ) : user.selfie_status === 'PENDING_REVIEW' ? (
                                                <span className="flex items-center gap-1 text-[9px] text-indigo-500 font-bold mt-1">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse"></span> Em Análise
                                                </span>
                                            ) : (
                                                <span className="flex items-center gap-1 text-[9px] text-amber-500 font-bold mt-1">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span> Pendente
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-xl shadow-sm border ${activePhase === 'selfie' ? 'bg-indigo-600 text-white border-indigo-600 animate-pulse' : 'bg-white border-slate-200 text-slate-400'}`}>+25 Pts</span>
                                </button>

                                {/* Saques */}
                                <button 
                                    onClick={() => setActivePhase('saques')}
                                    className={`w-full p-4 rounded-2xl flex items-center justify-between transition-all border ${activePhase === 'saques' ? 'bg-indigo-50/70 border-indigo-200/60 text-indigo-900 shadow-sm' : 'bg-slate-50/50 hover:bg-slate-100/80 border-transparent text-slate-600'}`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs shadow-sm transition-all ${user.withdrawal_approved ? 'bg-emerald-500 text-white' : 'bg-slate-900 text-white'}`}>
                                            <i className="fas fa-lock"></i>
                                        </div>
                                        <div className="flex flex-col text-left">
                                            <span className="text-xs font-black uppercase tracking-wider leading-none text-slate-500">6. Licenciamento de Saques</span>
                                            {user.withdrawal_approved ? (
                                                <span className="flex items-center gap-1 text-[9px] text-emerald-500 font-bold mt-1">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Liberado
                                                </span>
                                            ) : (
                                                <span className="flex items-center gap-1 text-[9px] text-slate-400 font-bold mt-1">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span> Bloqueado
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-xl shadow-sm border ${activePhase === 'saques' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white border-slate-200 text-slate-400'}`}>+10 Pts</span>
                                </button>
                            </div>
                        </div>

                        {/* HISTÓRICO DE AUDITORIA */}
                        <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm space-y-4">
                            <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest px-1">Histórico de Auditoria</h3>
                            
                            <div className="space-y-3 max-h-[240px] overflow-y-auto pr-1">
                                {historico && historico.length > 0 ? (
                                    historico.map((log) => {
                                        const { date, time } = formatKycDate(log.created_at);
                                        const isSystem = log.evidence_type === 'SYSTEM' || !log.evidence_type;
                                        return (
                                            <div 
                                                key={log.id} 
                                                className={`p-4 rounded-2xl border-l-4 ${isSystem ? 'bg-slate-50 border-l-slate-400 border-slate-100' : 'bg-indigo-50/20 border-l-indigo-500 border-indigo-50/30'} border-y border-r space-y-1.5 transition-all hover:bg-slate-50/80`}
                                            >
                                                <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-wider text-slate-400">
                                                    <span className={`px-2 py-0.5 rounded-md ${isSystem ? 'bg-slate-200/50 text-slate-600' : 'bg-indigo-50 text-indigo-600'}`}>
                                                        {log.evidence_type || 'SISTEMA'}
                                                    </span>
                                                    <span className="text-slate-400 flex items-center gap-1">
                                                        <i className="far fa-clock text-[8px]"></i> {date} às {time}
                                                    </span>
                                                </div>
                                                <p className="text-xs font-semibold text-slate-600 leading-snug">{log.notes || 'Ação de verificação realizada no sistema.'}</p>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <div className="text-center py-8 text-slate-400 text-xs font-semibold bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                                        <i className="fas fa-history text-lg text-slate-300 block mb-2"></i>
                                        Nenhum registro de auditoria disponível.
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* DYNAMIC FORMS & PHASES VIEW */}
                    <div className="xl:col-span-2 space-y-6">
                        <div className="bg-white rounded-[36px] p-8 border border-slate-100 shadow-sm min-h-[480px] flex flex-col justify-between">
                            
                            {/* TELA: RESUMO GERAL */}
                            {activePhase === 'resumo' && (
                                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
                                    <div>
                                        <h2 className="text-2xl font-black text-slate-800 tracking-tight">Painel de Conformidade</h2>
                                        <p className="text-slate-400 text-sm font-medium mt-1">Veja seus recursos liberados de acordo com sua pontuação de conformidade contratual.</p>
                                    </div>

                                    {/* Matriz de Licenciamento */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        {/* Compra de Conteúdo */}
                                        <div className="p-5 bg-slate-50 border border-slate-100 rounded-3xl flex justify-between items-center shadow-sm">
                                            <div className="space-y-1">
                                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Licenciamento de Músicas</span>
                                                <span className="text-xs font-black text-emerald-600 uppercase tracking-wider flex items-center gap-1"><i className="fas fa-check-circle"></i> Totalmente Liberado</span>
                                            </div>
                                            <span className="text-[9px] font-black bg-slate-200 text-slate-600 px-3 py-1 rounded-xl shrink-0">Mín: 0 Pts</span>
                                        </div>

                                        {/* Receber Comissões */}
                                        <div className="p-5 bg-slate-50 border border-slate-100 rounded-3xl flex justify-between items-center shadow-sm">
                                            <div className="space-y-1">
                                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Comissões & Repasses</span>
                                                {score >= 30 ? (
                                                    <span className="text-xs font-black text-emerald-600 uppercase tracking-wider flex items-center gap-1"><i className="fas fa-check-circle"></i> Liberado</span>
                                                ) : (
                                                    <span className="text-xs font-black text-rose-500 uppercase tracking-wider flex items-center gap-1"><i className="fas fa-lock"></i> Travado</span>
                                                )}
                                            </div>
                                            <span className="text-[9px] font-black bg-slate-200 text-slate-600 px-3 py-1 rounded-xl shrink-0">Mín: 30 Pts</span>
                                        </div>

                                        {/* Solicitar Saque */}
                                        <div className="p-5 bg-slate-50 border border-slate-100 rounded-3xl flex justify-between items-center shadow-sm">
                                            <div className="space-y-1">
                                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Solicitação de Saque</span>
                                                {score >= 70 ? (
                                                    <span className="text-xs font-black text-emerald-600 uppercase tracking-wider flex items-center gap-1"><i className="fas fa-check-circle"></i> Liberado</span>
                                                ) : (
                                                    <span className="text-xs font-black text-rose-500 uppercase tracking-wider flex items-center gap-1"><i className="fas fa-lock"></i> Travado</span>
                                                )}
                                            </div>
                                            <span className="text-[9px] font-black bg-slate-200 text-slate-600 px-3 py-1 rounded-xl shrink-0">Mín: 70 Pts</span>
                                        </div>

                                        {/* Licenciamento Efetiva do Saque */}
                                        <div className="p-5 bg-slate-50 border border-slate-100 rounded-3xl flex justify-between items-center shadow-sm">
                                            <div className="space-y-1">
                                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Efetivação de Saque</span>
                                                {score >= 90 && user.withdrawal_approved ? (
                                                    <span className="text-xs font-black text-emerald-600 uppercase tracking-wider flex items-center gap-1"><i className="fas fa-check-circle"></i> Homologado</span>
                                                ) : score >= 90 ? (
                                                    <span className="text-[10px] font-black text-indigo-650 uppercase tracking-wider flex items-center gap-1 animate-pulse"><i className="fas fa-spinner fa-spin"></i> Auditoria de Contas</span>
                                                ) : (
                                                    <span className="text-xs font-black text-rose-500 uppercase tracking-wider flex items-center gap-1"><i className="fas fa-lock"></i> Travado</span>
                                                )}
                                            </div>
                                            <span className="text-[9px] font-black bg-slate-200 text-slate-600 px-3 py-1 rounded-xl shrink-0">Mín: 90 Pts</span>
                                        </div>
                                    </div>

                                    {/* ALERTA DE SEGURANÇA */}
                                    <div className="bg-indigo-50/50 border border-[#c5d0f1] rounded-[32px] p-6 flex gap-4">
                                        <i className="fas fa-circle-info text-indigo-500 text-xl mt-0.5"></i>
                                        <div className="space-y-1.5 text-xs font-semibold text-indigo-900 leading-relaxed">
                                            <span className="font-black text-indigo-950 uppercase tracking-widest block mb-0.5">Diretriz Geral de Segurança:</span>
                                            O score de conformidade é dinâmico e pode ser recalculado caso algum dado seja alterado ou rejeitado durante as revisões manuais das chaves e das evidências jurídicas fornecidas.
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* TELA: 1. E-MAIL */}
                            {activePhase === 'email' && (
                                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
                                    <div>
                                        <h2 className="text-2xl font-black text-slate-800 tracking-tight">Verificação de E-mail</h2>
                                        <p className="text-slate-400 text-sm font-medium mt-1">Valide seu e-mail corporativo para receber comunicados e notificações de saques.</p>
                                    </div>

                                    <div className="flex justify-between items-center px-1 border-b border-slate-50 pb-4">
                                        <span className="text-xs text-slate-450 font-bold">Status do Envio</span>
                                        {renderKycStatusText((user.email_verified || user.email_verified_at) ? 'APPROVED' : 'PENDING')}
                                    </div>

                                    <div className="p-8 bg-slate-50/50 rounded-[32px] border border-slate-100 flex flex-col items-center text-center space-y-4 max-w-lg mx-auto shadow-sm">
                                        <div className="w-16 h-16 bg-white shadow-sm border border-slate-100 rounded-3xl flex items-center justify-center text-slate-350">
                                            <i className={`fas ${user.email_verified || user.email_verified_at ? 'fa-envelope-circle-check text-emerald-500' : 'fa-envelope text-indigo-500'} text-2xl`}></i>
                                        </div>
                                        <div>
                                            <h4 className="text-lg font-black text-slate-800">{user.email}</h4>
                                            <p className="text-xs text-slate-500 font-semibold leading-relaxed max-w-xs mx-auto mt-1">
                                                {user.email_verified || user.email_verified_at 
                                                    ? 'Seu endereço de e-mail foi homologado com sucesso.' 
                                                    : 'Seu e-mail corporativo ainda não foi validado. Por favor, solicite o link de verificação abaixo.'}
                                            </p>
                                        </div>
                                        
                                        {!(user.email_verified || user.email_verified_at) && (
                                            <button 
                                                onClick={handleSendEmailVerification}
                                                disabled={loading}
                                                className="h-[54px] w-full max-w-xs bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 text-white disabled:text-slate-400 font-black text-xs uppercase tracking-widest rounded-2xl transition-all cursor-pointer active:scale-98 shadow-xl shadow-indigo-100"
                                            >
                                                {loading ? 'Enviando...' : 'Reenviar Link de Verificação'}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* TELA: 2. CPF */}
                            {activePhase === 'cpf' && (
                                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
                                    <div>
                                        <h2 className="text-2xl font-black text-slate-800 tracking-tight">Validação de CPF</h2>
                                        <p className="text-slate-400 text-sm font-medium mt-1">Confirme ou ajuste o seu CPF abaixo pro nosso financeiro dar seguimento a validação.</p>
                                    </div>

                                    <div className="flex justify-between items-center px-1 border-b border-slate-50 pb-4">
                                        <span className="text-xs text-slate-450 font-bold">Status do CPF</span>
                                        {renderKycStatusText(user.cpf_verified ? 'APPROVED' : 'PENDING')}
                                    </div>

                                    <form onSubmit={handleCpfSubmit} className="space-y-6 max-w-lg mx-auto">
                                        <div className="space-y-2">
                                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">CPF</label>
                                            <input 
                                                type="text"
                                                value={cpf}
                                                onChange={handleCpfChange}
                                                placeholder="000.000.000-00"
                                                className="w-full h-[54px] border border-slate-200 rounded-2xl px-6 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100/50 transition-all"
                                                disabled={loading || user.cpf_verified}
                                            />
                                            {cpfError && <span className="text-xs font-semibold text-rose-500 block px-1 mt-1">{cpfError}</span>}
                                        </div>

                                        <div className="bg-amber-50/50 border border-dashed border-amber-200 rounded-3xl p-5 flex items-start gap-4">
                                            <i className="fas fa-shield-halved text-amber-500 text-lg mt-0.5"></i>
                                            <p className="text-[11px] text-amber-800 font-medium leading-relaxed">
                                                Usamos seu CPF apenas para verificação de identidade e segurança nas transações contratuais.
                                            </p>
                                        </div>

                                        {!user.cpf_verified && (
                                            <button 
                                                type="submit"
                                                disabled={loading || !cpf || !!cpfError}
                                                className="w-full h-[54px] bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 text-white disabled:text-slate-400 font-black text-xs uppercase tracking-widest rounded-2xl transition-all cursor-pointer active:scale-98 shadow-xl shadow-indigo-100"
                                            >
                                                {loading ? 'Salvando...' : 'Validar CPF'}
                                            </button>
                                        )}
                                    </form>
                                </div>
                            )}

                            {/* TELA: 3. WHATSAPP */}
                            {activePhase === 'phone' && (
                                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
                                    <div>
                                        <h2 className="text-2xl font-black text-slate-800 tracking-tight">Validação de WhatsApp</h2>
                                        <p className="text-slate-400 text-sm font-medium mt-1">Conecte seu WhatsApp para habilitar o recebimento seguro de códigos de saque de 2 fatores.</p>
                                    </div>

                                    <div className="flex justify-between items-center px-1 border-b border-slate-50 pb-4">
                                        <span className="text-xs text-slate-450 font-bold">Status do Telefone</span>
                                        {renderKycStatusText(phoneVerified ? 'APPROVED' : 'PENDING')}
                                    </div>

                                    {phoneVerified ? (
                                        <div className="p-8 bg-slate-50/50 rounded-[32px] border border-slate-100 flex flex-col items-center text-center space-y-4 max-w-lg mx-auto shadow-sm">
                                            <div className="w-16 h-16 bg-white shadow-sm border border-slate-100 rounded-3xl flex items-center justify-center text-slate-350">
                                                <i className="fab fa-whatsapp text-2xl text-emerald-500"></i>
                                            </div>
                                            <div>
                                                <h4 className="text-lg font-black text-slate-800">{phone || user.phone}</h4>
                                                <p className="text-xs text-slate-500 font-semibold leading-relaxed max-w-xs mx-auto mt-1">
                                                    Seu número de WhatsApp está verificado e homologado no nosso sistema.
                                                </p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="space-y-6 max-w-lg mx-auto">
                                            <div className="space-y-2">
                                                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">WhatsApp</label>
                                                <div className="flex gap-3">
                                                    <input 
                                                        type="text"
                                                        value={phone}
                                                        onChange={(e) => setPhone(formatPhone(e.target.value))}
                                                        placeholder="(00) 00000-0000"
                                                        className="flex-1 h-[54px] border border-slate-200 rounded-2xl px-6 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 transition-all"
                                                        disabled={loading}
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={handleGeneratePhoneCode}
                                                        disabled={loading || !phone || phone.length < 14}
                                                        className="h-[54px] px-6 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 text-white disabled:text-slate-400 font-black text-xs uppercase tracking-widest rounded-2xl transition-all cursor-pointer shadow-xl shadow-indigo-100"
                                                    >
                                                        {phoneCode ? 'Regerar Código' : 'Gerar Código'}
                                                    </button>
                                                </div>
                                            </div>

                                            {phoneCode && (
                                                <div className="p-6 bg-indigo-50/50 border border-dashed border-indigo-200 rounded-[32px] text-center space-y-4">
                                                    <span className="text-[10px] text-indigo-650 font-black uppercase tracking-widest block">Mensagem WhatsApp de Verificação</span>
                                                    <div className="inline-flex items-center gap-3 bg-white px-8 py-4 rounded-2xl border border-slate-100 shadow-md font-black text-slate-800 tracking-widest text-xl select-all font-mono">
                                                        {phoneCode}
                                                    </div>
                                                    <p className="text-xs text-slate-500 font-semibold leading-relaxed max-w-md mx-auto pt-1">
                                                        Envie exatamente o código acima para o nosso suporte oficial WhatsApp para confirmar a sua posse.
                                                    </p>
                                                    <div className="pt-2">
                                                        <a
                                                            href={`https://wa.me/${(whatsappSupport || '5571988855400').toString().replace(/\D/g, '')}?text=${encodeURIComponent(phoneCode)}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#25D366] hover:bg-[#20bd5a] text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg shadow-emerald-200 transition-all cursor-pointer active:scale-98"
                                                        >
                                                            <i className="fab fa-whatsapp text-lg"></i>
                                                            <span>Enviar Mensagem via WhatsApp</span>
                                                        </a>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* TELA: 4. DOCUMENTOS RG/CNH */}
                            {activePhase === 'document' && (
                                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
                                    <div>
                                        <h2 className="text-2xl font-black text-slate-800 tracking-tight">Documento Oficial</h2>
                                        <p className="text-slate-400 text-sm font-medium mt-1">Carregue imagens legíveis da frente e do verso de seu documento de identidade oficial (RG ou CNH).</p>
                                    </div>

                                    <div className="flex justify-between items-center px-1 border-b border-slate-50 pb-4">
                                        <span className="text-xs text-slate-450 font-bold">Status do Envio</span>
                                        {renderKycStatusText(user.document_status)}
                                    </div>

                                    {user.document_status === 'PENDING_REVIEW' && (
                                        <div className="p-8 bg-slate-50/50 rounded-[32px] border border-dashed border-slate-200 text-center space-y-5 max-w-lg mx-auto shadow-sm">
                                            <div className="w-16 h-16 bg-white shadow-inner border border-slate-100 rounded-2xl flex items-center justify-center text-slate-350 mx-auto">
                                                <i className="fas fa-spinner fa-spin text-2xl text-indigo-650"></i>
                                            </div>
                                            <div>
                                                <h4 className="text-lg font-black text-slate-800">Arquivos em Auditoria</h4>
                                                <p className="text-xs text-slate-500 font-medium leading-relaxed max-w-xs mx-auto mt-1">
                                                    Nossa equipe está auditando a frente e o verso do seu documento. Em breve você será notificado!
                                                </p>
                                            </div>

                                            {(user.document_front_url || user.document_back_url) && (
                                                <div className="grid grid-cols-2 gap-3 pt-2">
                                                    {user.document_front_url && (
                                                        <div className="bg-white border border-slate-200 rounded-2xl p-2.5 flex flex-col items-center">
                                                            <span className="text-[10px] font-black text-slate-600 uppercase mb-1.5">Frente</span>
                                                            <img src={user.document_front_url} alt="Frente" className="w-full h-20 object-cover rounded-xl border border-slate-100" />
                                                            <a href={user.document_front_url} target="_blank" rel="noreferrer" className="text-[9px] font-bold text-indigo-600 uppercase mt-1.5 flex items-center gap-1">
                                                                <i className="fas fa-eye text-[8px]"></i> Ver original
                                                            </a>
                                                        </div>
                                                    )}
                                                    {user.document_back_url && (
                                                        <div className="bg-white border border-slate-200 rounded-2xl p-2.5 flex flex-col items-center">
                                                            <span className="text-[10px] font-black text-slate-600 uppercase mb-1.5">Verso</span>
                                                            <img src={user.document_back_url} alt="Verso" className="w-full h-20 object-cover rounded-xl border border-slate-100" />
                                                            <a href={user.document_back_url} target="_blank" rel="noreferrer" className="text-[9px] font-bold text-indigo-600 uppercase mt-1.5 flex items-center gap-1">
                                                                <i className="fas fa-eye text-[8px]"></i> Ver original
                                                            </a>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {user.document_status === 'APPROVED' && (
                                        <div className="p-8 bg-slate-50/50 rounded-[32px] border border-slate-100 flex flex-col items-center text-center space-y-5 max-w-lg mx-auto shadow-sm">
                                            <div className="w-16 h-16 bg-white shadow-sm border border-slate-100 rounded-3xl flex items-center justify-center text-slate-350">
                                                <i className="fas fa-circle-check text-2xl text-emerald-500"></i>
                                            </div>
                                            <div>
                                                <h4 className="text-lg font-black text-slate-800">Documento Homologado</h4>
                                                <p className="text-xs text-slate-500 font-semibold leading-relaxed max-w-xs mx-auto mt-1">
                                                    Seu documento foi verificado e aprovado com sucesso!
                                                </p>
                                            </div>

                                            {(user.document_front_url || user.document_back_url) && (
                                                <div className="grid grid-cols-2 gap-3 pt-2 w-full">
                                                    {user.document_front_url && (
                                                        <div className="bg-white border border-slate-200 rounded-2xl p-2.5 flex flex-col items-center">
                                                            <span className="text-[10px] font-black text-slate-600 uppercase mb-1.5">Frente</span>
                                                            <img src={user.document_front_url} alt="Frente" className="w-full h-20 object-cover rounded-xl border border-slate-100" />
                                                        </div>
                                                    )}
                                                    {user.document_back_url && (
                                                        <div className="bg-white border border-slate-200 rounded-2xl p-2.5 flex flex-col items-center">
                                                            <span className="text-[10px] font-black text-slate-600 uppercase mb-1.5">Verso</span>
                                                            <img src={user.document_back_url} alt="Verso" className="w-full h-20 object-cover rounded-xl border border-slate-100" />
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    )}


                                    {user.document_status !== 'APPROVED' && user.document_status !== 'PENDING_REVIEW' && (
                                        <div className="space-y-6 max-w-lg mx-auto">
                                            {/* ALERTA DE ÚLTIMA REJEIÇÃO / COMO CORRIGIR */}
                                            {Boolean(user.document_rejection_reason) && (
                                                <div className="bg-rose-50/95 border-2 border-rose-200 rounded-[28px] p-5 text-left space-y-3.5 shadow-sm animate-in fade-in">
                                                    <div className="flex items-start gap-3">
                                                        <div className="w-9 h-9 rounded-2xl bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                                                            <i className="fas fa-triangle-exclamation text-sm"></i>
                                                        </div>
                                                        <div className="flex-1">
                                                            <h4 className="text-xs font-black uppercase tracking-wider text-rose-900">
                                                                Documentação Não Aprovada
                                                            </h4>
                                                            <p className="text-[11px] text-rose-700 font-medium mt-0.5">
                                                                Veja abaixo o motivo da recusa anterior e confira as orientações de como corrigir antes de realizar um novo envio:
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <div className="space-y-2.5 pt-1">
                                                        <div className="bg-white/95 p-3.5 rounded-2xl border border-rose-100 shadow-2xs">
                                                            <span className="text-[10px] font-black uppercase tracking-wider text-rose-800 flex items-center gap-1.5 mb-1">
                                                                <i className="fas fa-circle-xmark text-rose-600"></i> Motivo da Rejeição:
                                                            </span>
                                                            <p className="text-xs text-slate-800 font-bold leading-relaxed">
                                                                {user.document_rejection_reason}
                                                            </p>
                                                        </div>

                                                        {user.document_rejection_adjustment && (
                                                            <div className="bg-emerald-50/90 p-3.5 rounded-2xl border border-emerald-200 shadow-2xs">
                                                                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 flex items-center gap-1.5 mb-1">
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

                                            <form onSubmit={handleUploadDocuments} className="space-y-6">
                                                {/* Dicas e Instruções para Foto do Documento */}
                                                <div className="p-6 bg-slate-50 border border-slate-100 rounded-3xl space-y-4 shadow-sm text-left">
                                                    <div className="space-y-2">
                                                        <div className="relative w-full rounded-2xl overflow-hidden bg-white border border-slate-200/80 shadow-xs">
                                                            <a href="/images/exemplo-foto-documento-ampliado.png" target="_blank" rel="noreferrer" className="block cursor-pointer">
                                                                <img 
                                                                    src="/images/exemplo-foto-documento.png" 
                                                                    alt="Exemplo de foto do documento" 
                                                                    className="w-full h-auto object-cover" 
                                                                />
                                                            </a>
                                                        </div>
                                                        <div className="flex items-center justify-between px-1">
                                                            <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
                                                                <i className="fas fa-circle-info text-indigo-500 text-xs"></i> Como posicionar o documento
                                                            </span>
                                                            <a 
                                                                href="/images/exemplo-foto-documento-ampliado.png" 
                                                                target="_blank" 
                                                                rel="noreferrer"
                                                                className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 uppercase tracking-wider flex items-center gap-1 hover:underline cursor-pointer"
                                                            >
                                                                <i className="fas fa-magnifying-glass-plus text-xs"></i> Ampliar
                                                            </a>
                                                        </div>
                                                    </div>

                                                    <div className="space-y-2.5 pt-2 border-t border-slate-200/60">
                                                        <span className="text-xs font-black text-slate-800 uppercase tracking-widest block mb-1">Dicas para uma boa foto do documento:</span>
                                                        <div className="flex items-center gap-2 text-slate-700 text-xs sm:text-sm font-medium">
                                                            <i className="fas fa-circle-check text-emerald-500 text-sm shrink-0"></i> Coloque o documento sobre uma mesa plana. Não precisa segurar na mão.
                                                        </div>
                                                        <div className="flex items-center gap-2 text-slate-700 text-xs sm:text-sm font-medium">
                                                            <i className="fas fa-circle-check text-emerald-500 text-sm shrink-0"></i> Opte por iluminação natural diurna e retire da capinha plástica se houver reflexo.
                                                        </div>
                                                        <div className="flex items-center gap-2 text-slate-700 text-xs sm:text-sm font-medium">
                                                            <i className="fas fa-circle-check text-emerald-500 text-sm shrink-0"></i> Aguarde a câmera focar para que todas as informações e foto fiquem 100% nítidas.
                                                        </div>
                                                        <div className="flex items-center gap-2 text-slate-700 text-xs sm:text-sm font-medium">
                                                            <i className="fas fa-circle-check text-emerald-500 text-sm shrink-0"></i> Enquadre as 4 bordas completas sem cortes, enviando fotos separadas da frente e do verso.
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="space-y-2">
                                                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Tipo de Documento</label>
                                                <div className="flex gap-3">
                                                    {['RG', 'CNH'].map(type => (
                                                        <button
                                                            key={type}
                                                            type="button"
                                                            onClick={() => setDocumentType(type)}
                                                            className={`flex-1 h-[48px] rounded-2xl font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-2.5 ${documentType === type ? 'bg-indigo-50 text-indigo-700 border-2 border-indigo-600 shadow-xs font-black' : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'}`}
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

                                            {/* Câmera Ativa de Captura de Documento */}
                                            {isDocCameraActive ? (
                                                <div className="space-y-4 animate-in fade-in duration-200">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-[11px] font-black text-slate-700 uppercase tracking-wider flex items-center gap-2">
                                                            <img 
                                                                src={docCameraSide === 'front' 
                                                                    ? (documentType === 'CNH' ? '/images/icon-cnh-frente.png' : '/images/icon-rg-frente.png') 
                                                                    : (documentType === 'CNH' ? '/images/icon-cnh-verso.png' : '/images/icon-rg-verso.png')} 
                                                                alt="Ícone Documento" 
                                                                className="w-6 h-5 object-contain drop-shadow-xs"
                                                            />
                                                            <span>Capturar: <span className="text-indigo-600">{docCameraSide === 'front' ? `Frente da ${documentType}` : `Verso da ${documentType}`}</span></span>
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={toggleDocCameraFacing}
                                                            className="text-[10px] font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 cursor-pointer"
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
                                                    </div>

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
                                                <div className="grid grid-cols-2 gap-4">
                                                    {/* Frente */}
                                                    <div className="space-y-2">
                                                        <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Frente ({documentType})</label>
                                                        {frontPreview ? (
                                                            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col items-center justify-center text-center">
                                                                <div className="w-full h-24 rounded-xl overflow-hidden bg-white border border-slate-100 flex items-center justify-center shadow-xs mb-2 relative group">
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
                                                                <button
                                                                    type="button"
                                                                    onClick={() => startDocCamera('front')}
                                                                    className="text-[9px] font-bold text-indigo-600 hover:text-indigo-800 uppercase tracking-wider flex items-center gap-1 cursor-pointer bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 shadow-xs"
                                                                >
                                                                    <i className="fas fa-camera text-[8px]"></i> Tirar Outra Foto
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <div className="border-2 border-dashed border-slate-200 hover:border-indigo-400 rounded-2xl p-4 text-center transition-colors min-h-[145px] flex flex-col justify-center items-center bg-slate-50/50 space-y-2.5">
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
                                                        <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Verso ({documentType})</label>
                                                        {backPreview ? (
                                                            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col items-center justify-center text-center">
                                                                <div className="w-full h-24 rounded-xl overflow-hidden bg-white border border-slate-100 flex items-center justify-center shadow-xs mb-2 relative group">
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
                                                                <button
                                                                    type="button"
                                                                    onClick={() => startDocCamera('back')}
                                                                    className="text-[9px] font-bold text-indigo-600 hover:text-indigo-800 uppercase tracking-wider flex items-center gap-1 cursor-pointer bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 shadow-xs"
                                                                >
                                                                    <i className="fas fa-camera text-[8px]"></i> Tirar Outra Foto
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <div className="border-2 border-dashed border-slate-200 hover:border-indigo-400 rounded-2xl p-4 text-center transition-colors min-h-[145px] flex flex-col justify-center items-center bg-slate-50/50 space-y-2.5">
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
                                            )}

                                            {loading && (
                                                <div className="space-y-2 py-2">
                                                    <div className="flex justify-between items-center text-[10px] font-black text-indigo-650 uppercase tracking-widest px-1">
                                                        <span>Enviando documentos...</span>
                                                        <span>{uploadProgress}%</span>
                                                    </div>
                                                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                                        <div 
                                                            className="h-full bg-gradient-to-r from-indigo-500 to-violet-600 rounded-full transition-all duration-300 ease-out"
                                                            style={{ width: `${uploadProgress}%` }}
                                                        ></div>
                                                    </div>
                                                </div>
                                            )}

                                            <button
                                                type="submit"
                                                disabled={loading || !frontFile || !backFile}
                                                className="w-full h-[54px] bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 text-white disabled:text-slate-400 font-black text-xs uppercase tracking-widest rounded-2xl transition-all cursor-pointer active:scale-98 shadow-xl shadow-indigo-100"
                                            >
                                                {loading ? `Enviando (${uploadProgress}%)` : 'Enviar Documentos'}
                                            </button>
                                        </form>
                                        </div>
                                    )}

                                </div>
                            )}

                            {/* TELA: 5. VÍDEO KYC */}
                            {activePhase === 'selfie' && (
                                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
                                    <div>
                                        <h2 className="text-2xl font-black text-slate-800 tracking-tight flex items-center gap-1.5">
                                            Vídeo de Identidade
                                            <i className="fas fa-circle-check text-indigo-600"></i>
                                        </h2>
                                        <p className="text-slate-450 text-xs font-semibold leading-relaxed mt-1">Grave um vídeo curto de até 30 segundos para comprovação de identidade e prova de vida.</p>
                                    </div>

                                    <div className="flex justify-between items-center px-1 border-b border-slate-100 pb-4">
                                        <span className="text-xs text-slate-455 font-bold">Status da Verificação</span>
                                        {renderKycStatusText(user.selfie_status)}
                                    </div>

                                    {user.selfie_status === 'PENDING_REVIEW' && (
                                        <div className="p-8 bg-slate-50/50 rounded-[32px] border border-dashed border-slate-200 text-center space-y-4 max-w-lg mx-auto shadow-sm">
                                            {user.selfie_url ? (
                                                <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-indigo-500 shadow-md mx-auto">
                                                    <img src={user.selfie_url} alt="Selfie" className="w-full h-full object-cover" />
                                                </div>
                                            ) : (
                                                <div className="w-16 h-16 bg-white shadow-inner border border-slate-100 rounded-2xl flex items-center justify-center text-slate-350 mx-auto">
                                                    <i className="fas fa-spinner fa-spin text-2xl text-indigo-600"></i>
                                                </div>
                                            )}
                                            <h4 className="text-lg font-black text-slate-800">Vídeo / Selfie em Análise</h4>
                                            <p className="text-xs text-slate-500 font-medium leading-relaxed max-w-xs mx-auto">
                                                Nossa equipe está auditando a gravação fornecida. Em breve você será notificado!
                                            </p>
                                        </div>
                                    )}

                                    {user.selfie_status === 'APPROVED' && (
                                        <div className="p-8 bg-slate-50/50 rounded-[32px] border border-slate-100 flex flex-col items-center text-center space-y-4 max-w-lg mx-auto shadow-sm">
                                            {user.selfie_url ? (
                                                <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-emerald-500 shadow-md mx-auto">
                                                    <img src={user.selfie_url} alt="Selfie Homologada" className="w-full h-full object-cover" />
                                                </div>
                                            ) : (
                                                <div className="w-16 h-16 bg-white shadow-sm border border-slate-100 rounded-3xl flex items-center justify-center text-slate-350">
                                                    <i className="fas fa-circle-check text-2xl text-emerald-500"></i>
                                                </div>
                                            )}
                                            <div>
                                                <h4 className="text-lg font-black text-slate-800">Identidade Homologada</h4>
                                                <p className="text-xs text-slate-500 font-semibold leading-relaxed max-w-xs mx-auto mt-1">
                                                    Sua gravação/selfie foi analisada e aprovada com sucesso!
                                                </p>
                                            </div>
                                        </div>
                                    )}


                                    {user.selfie_status !== 'APPROVED' && user.selfie_status !== 'PENDING_REVIEW' && (
                                         <form onSubmit={handleUploadSelfie} className="space-y-6 max-w-3xl mx-auto">
                                             <div className="space-y-4">
                                                 <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Gravação de Vídeo</label>
                                                 
                                                 {!selfiePreview && !isCameraActive && (
                                                     <div className="space-y-6">
                                                         {/* 1. Dotted Box Container with Solid Light Blue/Lavender background */}
                                                         <div className="border border-dashed border-indigo-200 bg-[#fafbff] rounded-[32px] p-8 text-center min-h-[220px] flex flex-col justify-center items-center">
                                                             <div className="w-20 h-20 bg-indigo-50 border border-indigo-100/50 rounded-full flex items-center justify-center text-indigo-600 mb-4 shadow-inner relative">
                                                                 <i className="fas fa-video text-2xl text-[#3554e7]"></i>
                                                             </div>
                                                             <span className="text-sm font-black text-indigo-950">Gravar vídeo de prova de vida</span>
                                                             <p className="text-[10px] text-slate-450 mt-1 max-w-[280px] leading-relaxed">
                                                                 Grave um vídeo curto pronunciando seu nome e mostrando a frente de seu documento oficial.
                                                             </p>
 
                                                             {/* Unified single-row container for the 4 info points */}
                                                             <div className="w-full mt-6 border border-[#c5d0f1] bg-white rounded-2xl p-4 flex flex-col md:flex-row items-stretch justify-between gap-4 md:gap-0 md:divide-x divide-slate-100">
                                                                 <div className="flex-1 flex items-center gap-2.5 px-3 py-1">
                                                                     <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-500 flex items-center justify-center shrink-0">
                                                                         <i className="fas fa-shield text-xs"></i>
                                                                     </div>
                                                                     <div className="text-left">
                                                                         <span className="text-[10px] font-black text-slate-800 block leading-tight">Apenas câmera</span>
                                                                         <span className="text-[9px] text-slate-500 font-bold block leading-tight mt-0.5">em tempo real</span>
                                                                     </div>
                                                                 </div>
                                                                 <div className="flex-1 flex items-center gap-2.5 px-3 py-1">
                                                                     <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-500 flex items-center justify-center shrink-0">
                                                                         <i className="far fa-clock text-xs"></i>
                                                                     </div>
                                                                     <div className="text-left">
                                                                         <span className="text-[10px] font-black text-slate-800 block leading-tight">Máx. 30 segundos</span>
                                                                         <span className="text-[9px] text-slate-500 font-bold block leading-tight mt-0.5">de gravação</span>
                                                                     </div>
                                                                 </div>
                                                                 <div className="flex-1 flex items-center gap-2.5 px-3 py-1">
                                                                     <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-500 flex items-center justify-center shrink-0">
                                                                         <i className="fas fa-face-viewfinder text-xs"></i>
                                                                     </div>
                                                                     <div className="text-left">
                                                                         <span className="text-[10px] font-black text-slate-800 block leading-tight">Liveness (prova de vida)</span>
                                                                         <span className="text-[9px] text-slate-500 font-bold block leading-tight mt-0.5">obrigatória</span>
                                                                     </div>
                                                                 </div>
                                                                 <div className="flex-1 flex items-center gap-2.5 px-3 py-1">
                                                                     <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-500 flex items-center justify-center shrink-0">
                                                                         <i className="fas fa-volume-high text-xs"></i>
                                                                     </div>
                                                                     <div className="text-left">
                                                                         <span className="text-[10px] font-black text-slate-800 block leading-tight">Áudio</span>
                                                                         <span className="text-[9px] text-slate-500 font-bold block leading-tight mt-0.5">deve estar ativo</span>
                                                                     </div>
                                                                 </div>
                                                             </div>
                                                         </div>
 
                                                         {/* 2. Dicas Container with Solid Slate background */}
                                                         <div className="p-6 bg-slate-50 border border-slate-100 rounded-3xl space-y-4 shadow-sm">
                                                             <div className="space-y-2">
                                                                 <div className="relative w-full rounded-2xl overflow-hidden bg-white border border-slate-200/80 shadow-xs">
                                                                     <img 
                                                                         src="/images/exemplo-video-documento.png" 
                                                                         alt="Exemplo de posicionamento para o vídeo" 
                                                                         className="w-full h-auto object-cover" 
                                                                     />
                                                                 </div>
                                                                 <div className="flex items-center justify-between px-1">
                                                                     <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
                                                                         <i className="fas fa-circle-info text-indigo-500 text-xs"></i> Exemplo de como se posicionar
                                                                     </span>
                                                                     <a 
                                                                         href="/images/exemplo-video-documento.png" 
                                                                         target="_blank" 
                                                                         rel="noreferrer"
                                                                         className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 uppercase tracking-wider flex items-center gap-1 hover:underline cursor-pointer"
                                                                     >
                                                                         <i className="fas fa-magnifying-glass-plus text-xs"></i> Ampliar
                                                                     </a>
                                                                 </div>
                                                             </div>

                                                             <div className="space-y-2.5 pt-2 border-t border-slate-200/60">
                                                                 <span className="text-xs font-black text-slate-800 uppercase tracking-widest block mb-1">Dicas para uma boa gravação:</span>
                                                                 <div className="flex items-center gap-2 text-slate-700 text-xs sm:text-sm font-medium"><i className="fas fa-circle-check text-emerald-500 text-sm shrink-0"></i> Fale seu nome completo e seu CPF de forma clara e legível.</div>
                                                                 <div className="flex items-center gap-2 text-slate-700 text-xs sm:text-sm font-medium"><i className="fas fa-circle-check text-emerald-500 text-sm shrink-0"></i> Aproxime a frente e o verso do documento bem próximo à câmera.</div>
                                                                 <div className="flex items-center gap-2 text-slate-700 text-xs sm:text-sm font-medium"><i className="fas fa-circle-check text-emerald-500 text-sm shrink-0"></i> Certifique-se de que o ambiente está bem iluminado.</div>
                                                                 <div className="flex items-center gap-2 text-slate-700 text-xs sm:text-sm font-medium"><i className="fas fa-circle-check text-emerald-500 text-sm shrink-0"></i> Não utilize óculos escuros, chapéu ou máscara.</div>
                                                             </div>
                                                         </div>
 
                                                         {/* 3. Iniciar Gravação Premium Button with Solid Indigo Color */}
                                                         <button
                                                             type="button"
                                                             onClick={startCamera}
                                                             className="w-full bg-[#3554e7] hover:bg-[#2640ce] text-white py-4 rounded-2xl flex flex-col items-center justify-center transition-all active:scale-98 shadow-md cursor-pointer border-0"
                                                         >
                                                             <span className="flex items-center gap-2 font-black text-xs uppercase tracking-widest">
                                                                 <i className="fas fa-video text-white text-xs"></i>
                                                                 Iniciar Gravação
                                                             </span>
                                                             <span className="text-[9px] text-indigo-100 font-semibold mt-1 flex items-center gap-1">
                                                                 <i className="fas fa-lock text-[8.5px]"></i> Uso exclusivo da câmera. Galeria desativada.
                                                             </span>
                                                         </button>
 
                                                         {/* 4. Footer Description */}
                                                         <div className="text-[10px] text-slate-400 font-semibold flex items-center justify-center gap-1.5 py-1">
                                                             <i className="fas fa-lock text-[9px]"></i> Sua gravação é criptografada e utilizada apenas para verificação de identidade.
                                                         </div>
                                                     </div>
                                                 )}
 
                                                  {isCameraActive && (
                                                      <div className="space-y-6">
                                                          <div className="relative" style={{ background: 'none', border: 'none' }}>
                                                              <video 
                                                                  ref={videoRef} 
                                                                  autoPlay 
                                                                  playsInline 
                                                                  muted 
                                                                  className={`w-full ${aspectRatioMode === '16:9' ? 'aspect-[16/9]' : 'aspect-[9/16] max-h-[500px] max-w-[280px] mx-auto'} object-cover scale-x-[-1] transition-all duration-300`}
                                                                  style={{ 
                                                                      filter: `brightness(${brightness}%)`,
                                                                      border: '7px solid rgb(228, 236, 255)',
                                                                      padding: '10px',
                                                                      background: 'white',
                                                                      borderRadius: '38px'
                                                                  }}
                                                              ></video>
                                                              
                                                              {/* Artificial Brightness Control Overlay */}
                                                              <div className="absolute bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full text-white text-[10px] font-bold flex items-center gap-2 transition-all z-10" style={{ left: '40px', top: '40px' }}>
                                                                  <i className="fas fa-sun text-amber-400"></i>
                                                                  <input 
                                                                      type="range" 
                                                                      min="50" 
                                                                      max="150" 
                                                                      value={brightness} 
                                                                      onChange={(e) => setBrightness(Number(e.target.value))}
                                                                      className="w-16 h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-[#3554e7] transition-all hover:w-24 focus:outline-none"
                                                                  />
                                                                  <span className="font-mono text-[9px] w-6 text-right">{brightness}%</span>
                                                              </div>

                                                              <div className="absolute bg-black/60 backdrop-blur-md px-3.5 py-1.5 rounded-full text-white font-mono text-[10px] font-black tracking-widest flex items-center gap-1.5 z-10" style={{ right: '40px', top: '40px' }}>
                                                                  <div className={`w-2.5 h-2.5 rounded-full bg-rose-500 ${isRecording ? 'animate-ping' : ''}`}></div>
                                                                  00:{recordingTime < 10 ? '0' + recordingTime : recordingTime}
                                                              </div>
                                                              <div className="absolute bottom-4 inset-x-0 flex justify-center gap-3 z-10" style={{ marginBottom: '20px' }}>
                                                                  {isRecording ? (
                                                                      <button
                                                                          type="button"
                                                                          onClick={stopRecording}
                                                                          className="bg-rose-600 hover:bg-rose-700 text-white font-black px-6 py-3 rounded-full text-xs uppercase tracking-widest shadow-lg shadow-rose-100 flex items-center gap-2 transition-all active:scale-95 cursor-pointer animate-pulse"
                                                                      >
                                                                          <i className="fas fa-stop text-sm"></i> Parar Gravação
                                                                      </button>
                                                                  ) : (
                                                                      <button
                                                                          type="button"
                                                                          onClick={startRecording}
                                                                          className="bg-[#3554e7] hover:bg-[#2640ce] text-white font-black px-6 py-3 rounded-full text-xs uppercase tracking-widest flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
                                                                      >
                                                                          <span className="relative flex h-3.5 w-3.5 mr-1.5 items-center justify-center">
                                                                              <span className="absolute w-full h-full rounded-full bg-rose-500 opacity-75 animate-ping"></span>
                                                                              <span className="absolute w-[200%] h-[200%] rounded-full bg-rose-500 opacity-30 animate-ping [animation-duration:2s]"></span>
                                                                              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500"></span>
                                                                          </span>
                                                                          Iniciar Gravação
                                                                      </button>
                                                                  )}
                                                                  <button
                                                                      type="button"
                                                                      onClick={stopCamera}
                                                                      className="bg-slate-100 hover:bg-slate-200 text-slate-655 font-bold px-4 py-3 rounded-full text-[10px] uppercase tracking-widest transition-all active:scale-95 cursor-pointer"
                                                                  >
                                                                      Desativar
                                                                  </button>
                                                              </div>
                                                          </div>
                                                          
                                                          <div className="text-[10px] text-slate-400 font-semibold flex items-center justify-center gap-1.5 py-1">
                                                              <i className="fas fa-lock text-[9px]"></i> Sua gravação é criptografada e utilizada apenas para verificação de identidade.
                                                          </div>
                                                      </div>
                                                  )}
  
                                                  {selfiePreview && (
                                                      <div className="space-y-6">
                                                          <div className="relative" style={{ background: 'none', border: 'none' }}>
                                                              <video 
                                                                  src={selfiePreview} 
                                                                  controls 
                                                                  className={`w-full ${aspectRatioMode === '16:9' ? 'aspect-[16/9]' : 'aspect-[9/16] max-h-[500px] max-w-[280px] mx-auto'} object-cover`}
                                                                  style={{ 
                                                                      filter: `brightness(${brightness}%)`,
                                                                      border: '7px solid rgb(228, 236, 255)',
                                                                      padding: '10px',
                                                                      background: 'white',
                                                                      borderRadius: '38px'
                                                                  }}
                                                              ></video>
                                                              <div className="flex justify-between items-center px-1 mt-4">
                                                                  <div className="flex flex-col">
                                                                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Gravação de Vídeo</span>
                                                                      <span className="text-xs font-black text-indigo-650 uppercase tracking-widest mt-0.5">{selfieFile?.name || 'video_kyc.webm'}</span>
                                                                  </div>
                                                                  <button
                                                                      type="button"
                                                                      onClick={handleRetakeSelfie}
                                                                      className="flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors uppercase tracking-wider py-2"
                                                                  >
                                                                      <i className="fas fa-arrows-rotate"></i> Gravar Outro Vídeo
                                                                  </button>
                                                              </div>
                                                          </div>
 
                                                         {/* Dicas Container with Solid Slate background */}
                                                         <div className="p-6 bg-slate-50 border border-slate-100 rounded-3xl space-y-3 text-xs font-semibold text-slate-655 leading-relaxed shadow-sm">
                                                             <span className="text-[10px] font-black text-slate-800 uppercase tracking-widest block mb-1">Dicas para uma boa gravação:</span>
                                                             <div className="flex items-center gap-2 text-slate-600"><i className="fas fa-circle-check text-emerald-500 text-sm"></i> Fale seu nome completo e seu CPF de forma clara e legível.</div>
                                                             <div className="flex items-center gap-2 text-slate-600"><i className="fas fa-circle-check text-emerald-500 text-sm"></i> Aproxime a frente e o verso do documento bem próximo à câmera.</div>
                                                             <div className="flex items-center gap-2 text-slate-600"><i className="fas fa-circle-check text-emerald-500 text-sm"></i> Certifique-se de que o ambiente está bem iluminado.</div>
                                                             <div className="flex items-center gap-2 text-slate-600"><i className="fas fa-circle-check text-emerald-500 text-sm"></i> Não utilize óculos escuros, chapéu ou máscara.</div>
                                                         </div>
 
                                                         {loading && (
                                                             <div className="space-y-2 py-2">
                                                                 <div className="flex justify-between items-center text-[10px] font-black text-indigo-650 uppercase tracking-widest px-1">
                                                                     <span>Enviando gravação de vídeo...</span>
                                                                     <span>{uploadProgress}%</span>
                                                                 </div>
                                                                 <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                                                     <div 
                                                                         className="h-full bg-[#3554e7] rounded-full transition-all duration-300 ease-out"
                                                                         style={{ width: `${uploadProgress}%` }}
                                                                     ></div>
                                                                 </div>
                                                             </div>
                                                         )}
 
                                                          {/* Send and Discard Video Buttons */}
                                                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                              <button
                                                                  type="button"
                                                                  disabled={loading}
                                                                  onClick={handleDiscardSelfie}
                                                                  className="w-full h-[58px] bg-slate-100 hover:bg-slate-200 text-slate-655 font-black text-xs uppercase tracking-widest rounded-2xl transition-all cursor-pointer active:scale-98 shadow-sm flex items-center justify-center gap-2 border-0"
                                                              >
                                                                  <i className="fas fa-trash-can text-slate-500 text-sm"></i>
                                                                  Descartar Vídeo
                                                              </button>
                                                              <button
                                                                  type="submit"
                                                                  disabled={loading || !selfieFile}
                                                                  className="w-full h-[58px] bg-[#3554e7] hover:bg-[#2640ce] text-white font-black text-xs uppercase tracking-widest rounded-2xl transition-all cursor-pointer active:scale-98 shadow-md flex items-center justify-center gap-2 border-0"
                                                              >
                                                                  <i className="fas fa-circle-arrow-up text-white text-sm"></i>
                                                                  {loading ? `Enviando (${uploadProgress}%)` : 'Enviar Vídeo'}
                                                              </button>
                                                          </div>
 
                                                         <div className="text-[10px] text-slate-400 font-semibold flex items-center justify-center gap-1.5 py-1">
                                                             <i className="fas fa-lock text-[9px]"></i> Sua gravação é criptografada e utilizada apenas para verificação de identidade.
                                                         </div>
                                                     </div>
                                                 )}
                                             </div>
                                         </form>
                                     )}
                                </div>
                            )}

                            {/* TELA: 6. SAQUES */}
                            {activePhase === 'saques' && (
                                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
                                    <div>
                                        <h2 className="text-2xl font-black text-slate-800 tracking-tight">Licenciamento de Saques</h2>
                                        <p className="text-slate-400 text-sm font-medium mt-1">Veja a homologação contratual e a auditoria de contas bancárias para o licenciamento de saques na plataforma.</p>
                                    </div>

                                    <div className="flex justify-between items-center px-1 border-b border-slate-50 pb-4">
                                        <span className="text-xs text-slate-450 font-bold">Status do Financeiro</span>
                                        {renderKycStatusText(user.withdrawal_approved ? 'APPROVED' : 'PENDING')}
                                    </div>

                                    <div className="p-8 bg-slate-50/50 rounded-[32px] border border-slate-100 flex flex-col items-center text-center space-y-4 max-w-lg mx-auto shadow-sm">
                                        <div className="w-16 h-16 bg-white shadow-sm border border-slate-100 rounded-3xl flex items-center justify-center text-slate-350 mx-auto">
                                            <i className={`fas ${user.withdrawal_approved ? 'fa-wallet text-emerald-500' : 'fa-lock text-indigo-500'} text-2xl`}></i>
                                        </div>
                                        <div>
                                            <h4 className="text-lg font-black text-slate-800">
                                                {user.withdrawal_approved ? 'Saques Homologados' : 'Auditoria do Financeiro'}
                                            </h4>
                                            <p className="text-xs text-slate-500 font-semibold leading-relaxed max-w-xs mx-auto mt-1">
                                                {user.withdrawal_approved 
                                                    ? 'Suas chaves de repasse e conta bancária foram analisadas e homologadas. Seus saques estão totalmente liberados.' 
                                                    : 'Aguarde a finalização das fases anteriores de KYC para receber a homologação manual do nosso departamento financeiro.'}
                                            </p>
                                        </div>
                                        
                                        {!!user.withdrawal_approved && (
                                            <button 
                                                type="button"
                                                onClick={() => router.visit('/escritorio-virtual/saques')}
                                                className="bg-indigo-600 hover:bg-indigo-700 text-white font-black px-8 py-4 rounded-2xl text-xs uppercase tracking-widest shadow-xl shadow-indigo-100 transition-all active:scale-95 cursor-pointer w-full"
                                            >
                                                Ir para Solicitar Saque
                                            </button>
                                        )}
                                    </div>
                                </div>
                            )}

                        </div>
                    </div>

                </div>
            </div>
        </AuthenticatedLayout>
    );
}