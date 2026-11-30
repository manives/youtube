import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import Swal from 'sweetalert2';
import { router, usePage } from '@inertiajs/react';
import PhoneInput from '@/Components/DashboardV2/Form/PhoneInput';
import { capitalizeProperName } from '@/Utils/NameFormatter';
import { validateMobilePhone } from '@/Utils/phoneValidation';

const formatDocumentDisplay = (doc) => {
    if (!doc) return '';
    const clean = doc.replace(/\D/g, '');
    if (clean.length === 11) return clean.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
    if (clean.length === 14) return clean.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
    return doc;
};

const getDisplayName = (perfil) => {
    if (!perfil) return '';
    if (perfil.payload?.tipo_pessoa === 'PJ') {
        return perfil.payload?.razao_social || perfil.payload?.nome_fantasia || 'Nome não informado';
    }
    return perfil.nome || perfil.payload?.nome || 'Nome não informado';
};

export default function ParticipantesLibaracao({ user, pagamento, musicas, stats, onGenerating }) {
    const { errors: pageErrors } = usePage().props;
    const [loading, setLoading] = useState(false);

    // Permissão de operabilidade: apenas o perfil que efetuou a compra da licença pode indicar e gerar contratos
    const canManageLicensing = Boolean(
        pagamento?.can_manage_licensing ?? 
        stats?.can_manage_licensing ?? 
        (pagamento?.user_id && user?.id && pagamento.user_id === user.id)
    );

    const [perfilResponsavel, setPerfilResponsavel] = useState(pagamento.responsible || null);
    const [perfilArtista, setPerfilArtista] = useState(pagamento.artist || null);
    const [aceiteResponsavel, setAceiteResponsavel] = useState(pagamento.aceite_responsavel || null);
    const [aceiteArtista, setAceiteArtista] = useState(pagamento.aceite_artista || null);

    const isGenerationAlreadyStarted = (pagamento.contratos || []).length > 0;
    const allGenerated = isGenerationAlreadyStarted && stats?.tracks_ready > 0 && stats?.tracks_ready === stats?.total_tracks;

    // Sincroniza o estado local quando as props mudarem (ex: após router.reload)
    useEffect(() => {
        setPerfilResponsavel(pagamento.responsible || null);
        setPerfilArtista(pagamento.artist || null);
        setAceiteResponsavel(pagamento.aceite_responsavel || null);
        setAceiteArtista(pagamento.aceite_artista || null);
    }, [pagamento]);
    
    // Modals State
    const [showSelectionModal, setShowSelectionModal] = useState(false);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [activeFuncao, setActiveFuncao] = useState(null); // 'responsavel' or 'artista'
    
    // Search & List State
    const [perfis, setPerfis] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [errors, setErrors] = useState({});
    
    // Edit State
    const [isEditing, setIsEditing] = useState(false);
    const [editingId, setEditingId] = useState(null);
    
    // Refs
    const numeroRef = useRef(null);
    
    // Initial Form State
    const initialFormData = {
        tipo_pessoa: 'PF',
        nome: '',
        nome_artistico: '',
        razao_social: '',
        nome_fantasia: '',
        cnpj: '',
        cpf: '',
        rg: '',
        org_expeditor: '',
        data_nascimento: '',
        phone: '',
        email: '',
        cep: '',
        logradouro: '',
        numero: '',
        complemento: '',
        bairro: '',
        cidade: '',
        estado: '',
    };

    // Create Form State
    const [tipoPessoa, setTipoPessoa] = useState('PF');
    const [formData, setFormData] = useState(initialFormData);

    const resetForm = () => {
        setFormData(initialFormData);
        setErrors({});
        setTipoPessoa('PF');
        setSearchTerm('');
        setIsEditing(false);
        setEditingId(null);
    };

    const fetchPerfis = async (query = searchTerm) => {
        setLoading(true);
        try {
            // Removido o parâmetro 'tipo' pois agora a busca é global para reaproveitamento
            const response = await axios.get('/licenciamento/perfil/buscar', {
                params: { q: query }
            });
            setPerfis(response.data.results);
        } catch (error) {
            console.error("Erro ao buscar registros", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (showSelectionModal) {
            const timer = setTimeout(() => {
                fetchPerfis(searchTerm);
            }, searchTerm ? 250 : 0);
            return () => clearTimeout(timer);
        }
    }, [showSelectionModal, searchTerm]);

    const handleOpenSelection = (funcao) => {
        if (!canManageLicensing) {
            Swal.fire({
                icon: 'info',
                title: 'Modo Somente Leitura',
                text: 'A indicação e alteração dos responsáveis e artistas só pode ser realizada pelo perfil que efetuou a compra da licença.',
                customClass: { popup: 'rounded-[32px]' }
            });
            return;
        }
        resetForm();
        setActiveFuncao(funcao);
        if (funcao === 'artista') setTipoPessoa('PF'); // Artista sempre é Pessoa Física
        setShowSelectionModal(true);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        let finalValue = value;

        // Máscaras e Formatações
        if (name === 'cpf') {
            finalValue = value.replace(/\D/g, '')
                .replace(/(\d{3})(\d)/, '$1.$2')
                .replace(/(\d{3})(\d)/, '$1.$2')
                .replace(/(\d{3})(\d{1,2})$/, '$1-$2')
                .substring(0, 14);
        } else if (name === 'cnpj') {
            finalValue = value.replace(/\D/g, '')
                .replace(/^(\d{2})(\d)/, '$1.$2')
                .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
                .replace(/\.(\d{3})(\d)/, '.$1/$2')
                .replace(/(\d{4})(\d)/, '$1-$2')
                .substring(0, 18);
        } else if (name === 'cep') {
            finalValue = value.replace(/\D/g, '')
                .replace(/(\d{5})(\d)/, '$1-$2')
                .substring(0, 9);
        } else if (name === 'nome' || name === 'razao_social') {
            finalValue = capitalizeProperName(value, true);
        } else if (name === 'nome_artistico' || name === 'nome_fantasia') {
            finalValue = capitalizeProperName(value, false, true);
        }

        setFormData(prev => ({ ...prev, [name]: finalValue }));
        // Limpar erro ao digitar
        if (errors[`payload.${name}`]) {
            setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[`payload.${name}`];
                return newErrors;
            });
        }
    };

    const formatDateTime = (dateStr) => {
        if (!dateStr) return '';
        try {
            const d = new Date(dateStr);
            return d.toLocaleDateString('pt-BR') + ' às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        } catch {
            return dateStr;
        }
    };

    const copyText = (text, msg = 'Copiado para a área de transferência!') => {
        if (!text) return;
        navigator.clipboard.writeText(text);
        Swal.fire({
            icon: 'success',
            title: msg,
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 2500,
            customClass: { container: 'z-[3000]' }
        });
    };

    const handleReenviarNotificacao = async (tipo) => {
        try {
            setLoading(true);
            const response = await axios.post('/licenciamento/aceite/reenviar', {
                payment_id: pagamento.id,
                tipo: tipo
            });
            if (response.data.success) {
                Swal.fire({
                    icon: 'success',
                    title: 'Notificação Reenviada!',
                    text: response.data.message,
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3500,
                    customClass: { container: 'z-[3000]' }
                });
                router.reload({ only: ['pagamento'] });
            }
        } catch (err) {
            Swal.fire({
                icon: 'error',
                title: 'Erro ao reenviar',
                text: err.response?.data?.message || 'Não foi possível reenviar o e-mail de notificação.',
                customClass: { container: 'z-[3000]' }
            });
        } finally {
            setLoading(false);
        }
    };

    const handleVincular = async (perfilId) => {
        try {
            const response = await axios.post('/licenciamento/perfil/vincular', {
                payment_id: pagamento.id,
                perfil_id: perfilId,
                funcao: activeFuncao
            });
            
            if (response.data.success) {
                if (activeFuncao === 'responsavel') {
                    setPerfilResponsavel(response.data.perfil);
                    if (response.data.aceite) setAceiteResponsavel(response.data.aceite);
                } else {
                    setPerfilArtista(response.data.perfil);
                    if (response.data.aceite) setAceiteArtista(response.data.aceite);
                }
                
                setShowSelectionModal(false);
                
                // Força o Inertia a recarregar o estado do pagamento para sincronizar com o pai
                router.reload({ only: ['pagamento'] });

                Swal.fire({
                    icon: 'success',
                    title: 'Vínculo realizado!',
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3000,
                    customClass: { container: 'z-[3000]' }
                });
            }
        } catch (error) {
            Swal.fire({
                icon: 'error',
                title: 'Erro',
                text: 'Não foi possível vincular os dados.',
                customClass: { container: 'z-[3000]' }
            });
        }
    };

    const handleAssumirProprio = async () => {
        try {
            const response = await axios.post('/licenciamento/perfil/assumir-proprio', {
                payment_id: pagamento.id,
                funcao: activeFuncao
            });
            
            if (response.data.success) {
                if (activeFuncao === 'responsavel') {
                    setPerfilResponsavel(response.data.perfil);
                    if (response.data.aceite) setAceiteResponsavel(response.data.aceite);
                } else {
                    setPerfilArtista(response.data.perfil);
                    if (response.data.aceite) setAceiteArtista(response.data.aceite);
                }
                
                setShowSelectionModal(false);
                
                // Força o Inertia a recarregar o estado do pagamento para sincronizar com o pai
                router.reload({ only: ['pagamento'] });

                Swal.fire({
                    icon: 'success',
                    title: 'Vínculo realizado!',
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3000,
                    customClass: { container: 'z-[3000]' }
                });
            }
        } catch (error) {
            console.error(error);
            Swal.fire({
                icon: 'error',
                title: 'Erro',
                text: error.response?.data?.message || 'Não foi possível realizar a ação. Verifique se seus dados de perfil estão completos.',
                customClass: { container: 'z-[3000]' }
            });
        }
    };

    const handleEdit = (e, perfil) => {
        e.stopPropagation(); // Evita selecionar ao clicar em editar
        setIsEditing(true);
        setEditingId(perfil.id);
        setFormData({
            ...initialFormData,
            ...perfil.payload
        });
        setTipoPessoa(activeFuncao === 'artista' ? 'PF' : (perfil.payload.tipo_pessoa || 'PF'));
        setShowSelectionModal(false);
        setShowCreateModal(true);
    };

    const handleDelete = async (e, perfil) => {
        e.stopPropagation();
        
        const result = await Swal.fire({
            title: 'Excluir registro?',
            text: `Deseja realmente excluir "${perfil.nome}"? Esta ação não poderá ser desfeita.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#e11d48',
            cancelButtonColor: '#94a3b8',
            confirmButtonText: 'Sim, excluir!',
            cancelButtonText: 'Cancelar',
            customClass: { container: 'z-[3000]' }
        });

        if (result.isConfirmed) {
            setLoading(true);
            try {
                const response = await axios.delete(`/licenciamento/perfil/${perfil.id}`);
                if (response.data.success) {
                    Swal.fire({
                        icon: 'success',
                        title: 'Excluído!',
                        text: 'O registro foi removido com sucesso.',
                        timer: 2000,
                        showConfirmButton: false,
                        customClass: { container: 'z-[3000]' }
                    });
                    fetchPerfis(); // Recarrega a lista
                }
            } catch (error) {
                Swal.fire({
                    icon: 'error',
                    title: 'Falha na exclusão',
                    text: error.response?.data?.message || 'Não foi possível excluir o registro.',
                    customClass: { container: 'z-[3000]' }
                });
            } finally {
                setLoading(false);
            }
        }
    };

    const handleSaveNew = async (e) => {
        e.preventDefault();
        setLoading(true);
        setErrors({});

        if (formData.phone) {
            const phoneVal = validateMobilePhone(formData.phone);
            if (!phoneVal.valid) {
                setErrors({ 'payload.phone': [phoneVal.message] });
                setLoading(false);
                return;
            }
        }
        try {
            const finalTipoPessoa = activeFuncao === 'artista' ? 'PF' : tipoPessoa;
            const nomeFinal = finalTipoPessoa === 'PJ' ? formData.razao_social : formData.nome;
            
            const response = await axios.post('/licenciamento/perfil/salvar', {
                tipo: activeFuncao,
                nome: nomeFinal,
                perfil_id: editingId,
                payload: { ...formData, tipo_pessoa: finalTipoPessoa, nome: nomeFinal }
            });
            
            if (response.data.success) {
                handleVincular(response.data.perfil.id);
                setShowCreateModal(false);
                resetForm();
            }
        } catch (error) {
            if (error.response?.status === 422) {
                setErrors(error.response.data.errors || {});
                // Rola para o topo do formulário se houver erros
                const formEl = document.querySelector('form');
                if (formEl) formEl.scrollTop = 0;
            } else {
                Swal.fire({
                    icon: 'error',
                    title: 'Erro',
                    text: 'Não foi possível salvar os dados.',
                    customClass: { container: 'z-[3000]' }
                });
            }
        } finally {
            setLoading(false);
        }
    };

    const handleCepBlur = async () => {
        const cep = formData.cep.replace(/\D/g, '');
        if (cep.length === 8) {
            try {
                const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
                const data = await response.json();
                if (!data.erro) {
                    setFormData(prev => ({
                        ...prev,
                        logradouro: data.logradouro,
                        bairro: data.bairro,
                        cidade: data.localidade,
                        estado: data.uf
                    }));
                    setTimeout(() => numeroRef.current?.focus(), 100);
                    // Limpar erros de endereço
                    setErrors(prev => {
                        const newErrors = { ...prev };
                        delete newErrors['payload.cep'];
                        delete newErrors['payload.logradouro'];
                        delete newErrors['payload.bairro'];
                        delete newErrors['payload.cidade'];
                        delete newErrors['payload.estado'];
                        return newErrors;
                    });
                }
            } catch (error) {
                console.error("Erro ao buscar CEP", error);
            }
        }
    };

    // Helper para renderizar campo de input com erro
    const renderInput = (label, name, placeholder, type = 'text') => (
        <div className="w-full">
            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">{label}</label>
            <input 
                name={name}
                type={type} 
                value={formData[name]}
                onChange={handleChange}
                placeholder={placeholder}
                className={`w-full border ${errors[`payload.${name}`] ? 'border-rose-400 bg-rose-50/50 ring-4 ring-rose-500/10' : 'border-slate-200'} rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all`}
            />
            {errors[`payload.${name}`] && (
                <div className="flex items-start gap-1 mt-1.5 px-1 text-rose-500">
                    <p className="text-[10px] font-bold leading-tight">{errors[`payload.${name}`][0]}</p>
                </div>
            )}
        </div>
    );

    const handleGerarContratos = () => {
        console.log('Iniciando handleGerarContratos');

        if (!canManageLicensing) {
            Swal.fire({
                icon: 'warning',
                title: 'Acesso Restrito',
                text: 'A geração dos contratos em si somente pode ser executada pelo perfil que efetuou a compra da licença.',
                customClass: { popup: 'rounded-[32px]' }
            });
            return;
        }
        
        if (user?.missing_fields?.length > 0) {
            Swal.fire({
                icon: 'warning',
                title: 'Perfil Incompleto',
                html: `Para gerar contratos, você precisa completar seu cadastro.<br/><br/><b>Campos pendentes:</b><br/>${user.missing_fields.join(', ')}.`,
                footer: '<button id="swal-open-profile" style="color: #4f46e5; font-weight: bold; background: none; border: none; cursor: pointer; text-decoration: underline;">Ir para meu perfil agora</button>',
                didOpen: () => {
                    const btn = document.getElementById('swal-open-profile');
                    if (btn) {
                        btn.onclick = (e) => {
                            e.preventDefault();
                            window.dispatchEvent(new CustomEvent('openProfileModal', { detail: { tab: 'identity' } }));
                            Swal.close();
                        };
                    }
                }
            });
            return;
        }

        if (!perfilResponsavel || !perfilArtista || loading) return;

        // ✅ CONFIRMAÇÃO FINAL DE DADOS
        Swal.fire({
            title: 'Confirmar Geração?',
            html: `
                <div class="text-left bg-indigo-50 p-6 rounded-[32px] border border-indigo-100 mt-4">
                    <p class="text-sm text-indigo-900 font-bold mb-2 uppercase tracking-tight">Aviso Importante:</p>
                    <p class="text-xs text-indigo-700 font-medium leading-relaxed">
                        Após a geração dos contratos <b>não será mais possível alterar o responsável legal e o artista</b> desto licenciamento.
                    </p>
                    <p class="text-[11px] text-indigo-500 font-bold mt-4">Deseja continuar com a geração?</p>
                </div>
            `,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'SIM, CONTINUAR',
            cancelButtonText: 'CANCELAR',
            reverseButtons: true,
            buttonsStyling: false,
            customClass: {
                confirmButton: 'bg-slate-900 hover:bg-black text-white px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all ml-3',
                cancelButton: 'bg-slate-100 hover:bg-slate-200 text-slate-600 px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all',
                popup: 'rounded-[40px] p-10',
                title: 'text-2xl font-black text-slate-800'
            }
        }).then((result) => {
            if (result.isConfirmed) {
                checkPendenciesAndGenerate();
            }
        });
    };

    const checkPendenciesAndGenerate = () => {
        // ✅ VERIFICAÇÃO DE COMPOSITORES PENDENTES (EM TODAS AS MÚSICAS)
        const allComposers = (musicas || []).flatMap(m => m.composers || []);
        const pendingComposers = allComposers.filter(c => !c.is_profile_complete || !c.is_authorized);
        
        // Remover duplicatas por ID
        const uniquePending = Array.from(new Map(pendingComposers.map(c => [c.id, c])).values());

        if (uniquePending.length > 0) {
            Swal.fire({
                title: 'Atenção: Compositores Pendentes',
                html: `
                    <div class="text-left bg-slate-50 p-6 rounded-[32px] border border-slate-200 mt-4">
                        <p class="text-sm text-slate-600 font-bold mb-4">Detectamos que os seguintes compositores possuem pendências cadastrais ou de autorização, mas não se preocupa, a gente tá cuidando de tudo pra você:</p>
                        <div class="max-h-40 overflow-y-auto pr-2 custom-scrollbar">
                            <ul class="space-y-2">
                                ${uniquePending.map(c => `
                                    <li class="flex items-center gap-2 text-xs font-black text-amber-600 uppercase">
                                        <div class="w-1.5 h-1.5 rounded-full bg-amber-500"></div>
                                        ${c.name}
                                    </li>
                                `).join('')}
                            </ul>
                        </div>
                        <p class="text-[11px] text-slate-400 font-medium mt-6 leading-relaxed bg-white p-3 rounded-xl border border-slate-100">
                            Ao prosseguir, eles receberão notificações automáticas para regularização. Seus contratos serão processados, mas o download final só será liberado após a conclusão dessas pendências.
                        </p>
                    </div>
                `,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'GERAR E NOTIFICAR',
                cancelButtonText: 'CANCELAR',
                reverseButtons: true,
                buttonsStyling: false,
                customClass: {
                    confirmButton: 'bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-indigo-100 transition-all ml-3',
                    cancelButton: 'bg-slate-100 hover:bg-slate-200 text-slate-600 px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all',
                    popup: 'rounded-[40px] p-10',
                    title: 'text-2xl font-black text-slate-800'
                }
            }).then((result) => {
                if (result.isConfirmed) {
                    executeGeneration();
                }
            });
        } else {
            executeGeneration();
        }
    };

    const executeGeneration = () => {
        setLoading(true);
        if (onGenerating) onGenerating(true);

        try {
            // Montagem do payload conforme mapeamento do legado fornecido pelo USER
            const payload = {
                // CEDENTE (DADOS DO USUÁRIO LOGADO)
                nome: user?.name || '',
                artistico: user?.nome_artistico || '',
                cpf: user?.cpf || '',
                cep: user?.cep || '',
                bairro: user?.bairro || '',
                cidade: user?.cidade || '',
                uf: user?.estado || '',
                logradouro: user?.logradouro || '',
                numero: user?.numero || '',
                email: user?.email || '',
                telefone: user?.phone || '',

                // ARTISTA
                artistaCompleto: perfilArtista.nome || '',
                artistaNome: perfilArtista.payload?.nome_artistico || '',
                artistaCpf: perfilArtista.payload?.cpf || '',
                artistaNascimento: perfilArtista.payload?.data_nascimento || '',
                artistaEndereco: perfilArtista.payload?.logradouro || '',
                artistaNumero: perfilArtista.payload?.numero || '',
                artistaComplemento: perfilArtista.payload?.complemento || '',
                artistaBairro: perfilArtista.payload?.bairro || '',
                artistaCidade: perfilArtista.payload?.cidade || '',
                artistaUf: perfilArtista.payload?.estado || '',
                artistaCep: perfilArtista.payload?.cep || '',
                artistaEmail: perfilArtista.payload?.email || '',
                artistaTelefone: perfilArtista.payload?.phone || '',

                // RESPONSÁVEL
                artistaEResponsavel: perfilResponsavel.id === perfilArtista.id ? 'true' : 'false',
                responsavelNomeCompleto: perfilResponsavel.id !== perfilArtista.id ? getDisplayName(perfilResponsavel) : '',
                responsavelCpf: perfilResponsavel.id !== perfilArtista.id ? (perfilResponsavel.payload?.cpf || perfilResponsavel.payload?.cnpj) : '',
                responsavelDataNascimento: perfilResponsavel.id !== perfilArtista.id ? perfilResponsavel.payload?.data_nascimento : '',
                responsavelEndereco: perfilResponsavel.id !== perfilArtista.id ? perfilResponsavel.payload?.logradouro : '',
                responsavelNumero: perfilResponsavel.id !== perfilArtista.id ? perfilResponsavel.payload?.numero : '',
                responsavelComplemento: perfilResponsavel.id !== perfilArtista.id ? perfilResponsavel.payload?.complemento : '',
                responsavelBairro: perfilResponsavel.id !== perfilArtista.id ? perfilResponsavel.payload?.bairro : '',
                responsavelCidade: perfilResponsavel.id !== perfilArtista.id ? perfilResponsavel.payload?.cidade : '',
                responsavelUf: perfilResponsavel.id !== perfilArtista.id ? perfilResponsavel.payload?.estado : '',
                responsavelCep: perfilResponsavel.id !== perfilArtista.id ? perfilResponsavel.payload?.cep : '',
                responsavelEmail: perfilResponsavel.id !== perfilArtista.id ? perfilResponsavel.payload?.email : '',
                responsavelTelefone: perfilResponsavel.id !== perfilArtista.id ? perfilResponsavel.payload?.phone : '',

                // MÚSICA (Baseado na primeira música se for múltipla, ou metadados do pagamento)
                tituloMusica: musicas?.[0]?.title || pagamento?.music_title || 'Múltiplas Obras',
                tipoLiberacao: pagamento?.release_type || 'Exclusiva com ônus',
                formatoDisponibilidade: pagamento?.format || 'Todos (físicos e digitais)',
                vigenciaLiberacao: pagamento?.duration || '12',
                percentualCedido: pagamento?.percentage || '50.00',
                letraMusica: musicas?.[0]?.lyrics || pagamento?.lyrics || '',

                // PAGAMENTO / FAVORECIDO
                favorecido_nome: pagamento?.favored_name || '',
                favorecido_chave_pix: pagamento?.pix_key || '',
                favorecido_num_parcelas: pagamento?.installments || 1,
                favorecido_data_primeira: pagamento?.first_payment_date || '',
                valor_onus: pagamento?.onus_value || '0,00',
                
                // CONFIGS
                assinatura_digital: 'true',
                compositores: JSON.stringify(
                    (musicas || []).flatMap(m => 
                        (m?.composers || []).map(c => ({
                            id: c.id,
                            music_id: m.id,
                            nome: c.name,
                            artistico: c.artistic_name || c.name,
                            cpf: '', // O backend buscará se necessário ou usará o nome
                            percentual: c.percentage || '0.00'
                        }))
                    )
                ),
                clausulas: JSON.stringify([]),
                payment_id: pagamento?.id // Importante para o backend vincular ao pagamento atual
            };
            
            console.log('Enviando payload para geração:', payload);
            
            Swal.fire({
                title: 'Processando...',
                text: 'Enviando dados para o servidor...',
                allowOutsideClick: false,
                didOpen: () => {
                    Swal.showLoading();
                },
                timer: 2000,
                timerProgressBar: true,
                toast: true,
                position: 'top-end',
                showConfirmButton: false
            });

            router.post('/licenciamento/gerar-com-creditos', payload, {
                preserveScroll: true,
                onSuccess: (page) => {
                    // O feedback visual premium agora é tratado pelo componente pai (Show.jsx)
                    // que monitora o estado de isGenerating.
                },
                onError: (errors) => {
                    console.error("Erro na geração:", errors);
                    Swal.fire({
                        icon: 'error',
                        title: 'Falha na Geração',
                        text: errors?.generation || 'Ocorreu um erro ao processar seus créditos ou gerar os arquivos.'
                    });
                },
                onFinish: () => {
                    setLoading(false);
                    if (onGenerating) onGenerating(false);
                }
            });
        } catch (err) {
            console.error("Erro ao preparar dados:", err);
            setLoading(false);
            if (onGenerating) onGenerating(false);
            Swal.fire({
                icon: 'error',
                title: 'Erro de Dados',
                text: 'Não foi possível preparar as informações dos contratos. Verifique o console do navegador.'
            });
        }
    };

    const renderAceiteStatus = (aceite, tipoLabel, tipoKey) => {
        if (!aceite) return null;

        if (aceite.status === 'rejected') {
            return (
                <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 mb-4 text-left animate-in fade-in">
                    <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2 text-rose-700 font-black text-xs uppercase tracking-wider">
                            <i className="fas fa-times-circle text-rose-500 text-sm"></i>
                            <span>Inclusão Recusada</span>
                        </div>
                        <span className="bg-rose-100 text-rose-700 text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                            Recusado
                        </span>
                    </div>
                    <p className="text-[11px] font-bold text-rose-600 uppercase tracking-tight mb-1">Motivo informado pelo {tipoLabel.toLowerCase()}:</p>
                    <div className="bg-white/80 border border-rose-200 rounded-xl p-3 text-xs text-rose-900 font-medium italic mb-2">
                        "{aceite.motivo_recusa || 'Nenhum motivo informado.'}"
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-rose-500 font-semibold">
                        <span>{formatDateTime(aceite.rejected_at)}</span>
                        <span className="italic">Altere o registro para prosseguir</span>
                    </div>
                </div>
            );
        }

        if (aceite.status === 'accepted' || aceite.status === 'auto_accepted') {
            return (
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 mb-4 text-left animate-in fade-in">
                    <div className="flex items-center justify-between gap-2 mb-2 pb-2 border-b border-emerald-100">
                        <div className="flex items-center gap-2 text-emerald-800 font-black text-xs uppercase tracking-wider">
                            <i className="fas fa-shield-alt text-emerald-600 text-sm"></i>
                            <span>{aceite.status === 'auto_accepted' ? 'Aceite Automático (Titular)' : 'Trilha Jurídica do Aceite'}</span>
                        </div>
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                            {aceite.status === 'auto_accepted' ? 'Auto-Aprovado' : 'Aceite Formal'}
                        </span>
                    </div>
                    
                    <div className="space-y-1.5 text-[11px]">
                        <div className="flex items-center justify-between text-slate-600">
                            <span className="font-bold text-slate-400">DATA / HORA:</span>
                            <span className="font-black text-slate-700">{formatDateTime(aceite.accepted_at)}</span>
                        </div>
                        <div className="flex items-center justify-between text-slate-600">
                            <span className="font-bold text-slate-400">IP REGISTRADO:</span>
                            <span className="font-mono font-bold text-slate-700">{aceite.ip_address || 'Registrado via auditoria'}</span>
                        </div>
                        {aceite.hash_aceite && (
                            <div className="pt-1.5 border-t border-emerald-100/60">
                                <div className="flex items-center justify-between text-slate-400 font-bold mb-1">
                                    <span>HASH CRIPTOGRÁFICO:</span>
                                    <button 
                                        type="button"
                                        onClick={() => copyText(aceite.hash_aceite, 'Hash copiado!')} 
                                        className="text-emerald-700 hover:text-emerald-900 font-black text-[10px] flex items-center gap-1 cursor-pointer"
                                    >
                                        <i className="fas fa-copy"></i> Copiar
                                    </button>
                                </div>
                                <div className="bg-white/80 border border-emerald-200/80 rounded-lg p-2 font-mono text-[10px] text-slate-600 break-all select-all">
                                    {aceite.hash_aceite}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            );
        }

        if (aceite.status === 'pending') {
            return (
                <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 mb-4 text-left animate-in fade-in">
                    <div className="flex items-center justify-between gap-2 mb-2 pb-2 border-b border-amber-100">
                        <div className="flex items-center gap-2 text-amber-800 font-black text-xs uppercase tracking-wider">
                            <i className="fas fa-clock text-amber-500 text-sm"></i>
                            <span>Aguardando Aceite Formal</span>
                        </div>
                        <span className="bg-amber-100 text-amber-800 text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                            Pendente
                        </span>
                    </div>
                    
                    <p className="text-[11px] text-slate-600 leading-relaxed mb-3">
                        Notificação enviada para: <strong className="text-slate-800">{aceite.email || 'E-mail não informado'}</strong>.
                    </p>

                    {canManageLicensing && (
                        <div className="flex items-center gap-2">
                            {aceite.email && (
                                <button
                                    type="button"
                                    disabled={loading}
                                    onClick={() => handleReenviarNotificacao(tipoKey)}
                                    className="flex-1 bg-amber-500 hover:bg-amber-600 active:scale-[0.98] text-white font-black text-[10px] uppercase tracking-wider py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                                >
                                    <i className="fas fa-paper-plane"></i> Reenviar E-mail
                                </button>
                            )}
                            {aceite.token && (
                                <button
                                    type="button"
                                    onClick={() => copyText(`${window.location.origin}/licenciamento/aceite/${aceite.token}`, 'Link de aceite copiado!')}
                                    className="bg-white hover:bg-amber-100 text-amber-800 border border-amber-300 font-black text-[10px] uppercase tracking-wider py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                                    title="Copiar link externo para enviar manualmente"
                                >
                                    <i className="fas fa-link"></i> Copiar Link
                                </button>
                            )}
                        </div>
                    )}
                </div>
            );
        }

        return null;
    };

    const isRespAccepted = aceiteResponsavel && (aceiteResponsavel.status === 'accepted' || aceiteResponsavel.status === 'auto_accepted');
    const isArtAccepted = aceiteArtista && (aceiteArtista.status === 'accepted' || aceiteArtista.status === 'auto_accepted');
    const allParticipantsAccepted = isRespAccepted && isArtAccepted;

    const isRespRejected = aceiteResponsavel && aceiteResponsavel.status === 'rejected';
    const isArtRejected = aceiteArtista && aceiteArtista.status === 'rejected';
    const hasAnyRejection = isRespRejected || isArtRejected;

    const isRespPending = perfilResponsavel && !isRespAccepted && !isRespRejected;
    const isArtPending = perfilArtista && !isArtAccepted && !isArtRejected;
    const hasAnyPending = isRespPending || isArtPending;

    const canGenerate = canManageLicensing && perfilResponsavel && perfilArtista && allParticipantsAccepted && !loading && !allGenerated;

    return (
        <div className="w-full mb-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* ── Responsável Card ──────────────────────────────── */}
                <div className="bg-slate-50 border border-slate-200 rounded-[32px] p-6 transition-all hover:shadow-lg group">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="w-14 h-14 bg-white border-2 border-indigo-100 rounded-2xl flex items-center justify-center text-indigo-500 shadow-sm group-hover:scale-110 transition-transform">
                            <i className="fas fa-user-tie text-2xl"></i>
                        </div>
                        <div className="flex-1 min-w-0">
                            <h3 className="text-[13px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Responsável pelo Licenciamento</h3>
                            {perfilResponsavel ? (
                                <p className="text-lg font-black text-slate-800 leading-tight truncate" data-tooltip={getDisplayName(perfilResponsavel)}>{getDisplayName(perfilResponsavel)}</p>
                            ) : (
                                <p className="text-slate-400 font-bold text-xs italic">Não informado</p>
                            )}
                        </div>
                    </div>
                    
                    {perfilResponsavel ? (
                        <div className="bg-white/60 border border-indigo-100 rounded-2xl p-3 mb-4">
                            <div className="flex items-center justify-between text-[11px] font-bold text-indigo-600 mb-1 px-1">
                                <span>{perfilResponsavel.payload?.tipo_pessoa === 'PJ' ? 'CNPJ' : 'CPF'}</span>
                                <span>IDENTIFICADO</span>
                            </div>
                            <div className="flex items-center justify-between px-1 gap-2">
                                <p className="text-sm font-black text-slate-700 whitespace-nowrap shrink-0">
                                    {formatDocumentDisplay(perfilResponsavel.payload?.cnpj || perfilResponsavel.payload?.cpf)}
                                </p>
                                {perfilResponsavel.payload?.tipo_pessoa === 'PJ' && perfilResponsavel.payload?.nome_fantasia && (
                                    <span className="bg-indigo-50 text-indigo-600 text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wider truncate max-w-[150px]" data-tooltip={perfilResponsavel.payload.nome_fantasia}>
                                        {perfilResponsavel.payload.nome_fantasia}
                                    </span>
                                )}
                            </div>
                        </div>
                    ) : null}

                    {/* Card de Status do Aceite do Responsável */}
                    {perfilResponsavel && renderAceiteStatus(aceiteResponsavel, 'Responsável pelo licenciamento', 'responsavel')}

                    {canManageLicensing ? (
                        <button 
                            onClick={() => handleOpenSelection('responsavel')}
                            disabled={isGenerationAlreadyStarted}
                            className={`w-full font-black py-4 rounded-2xl text-xs uppercase tracking-widest transition-all active:scale-[0.98] flex items-center justify-center gap-2 
                                ${isGenerationAlreadyStarted 
                                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200' 
                                    : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-200 cursor-pointer'}`}
                        >
                            <i className={isGenerationAlreadyStarted ? "fas fa-lock" : "fas fa-search"}></i>
                            {isGenerationAlreadyStarted ? 'Responsável Bloqueado' : (perfilResponsavel ? 'Alterar Responsável' : 'Informar Responsável pelo Licenciamento')}
                        </button>
                    ) : (
                        <div className="w-full py-3.5 px-4 rounded-2xl text-[11px] font-black uppercase tracking-wider flex items-center justify-center gap-2 bg-slate-100/80 text-slate-400 border border-slate-200 select-none">
                            <i className={perfilResponsavel ? "fas fa-shield-alt text-indigo-400" : "fas fa-lock text-slate-400"}></i>
                            <span>{perfilResponsavel ? 'Definido pelo Comprador' : 'Aguardando Indicação pelo Comprador'}</span>
                        </div>
                    )}
                </div>

                {/* ── Artista Principal Card ─────────────────────────────── */}
                <div className="bg-slate-50 border border-slate-200 rounded-[32px] p-6 transition-all hover:shadow-lg group">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="w-14 h-14 bg-white border-2 border-amber-100 rounded-2xl flex items-center justify-center text-amber-500 shadow-sm group-hover:scale-110 transition-transform">
                            <i className="fas fa-microphone-alt text-2xl"></i>
                        </div>
                        <div className="flex-1 min-w-0">
                            <h3 className="text-[13px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Artista Principal</h3>
                            {perfilArtista ? (
                                <p className="text-lg font-black text-slate-800 leading-tight truncate" data-tooltip={getDisplayName(perfilArtista)}>{getDisplayName(perfilArtista)}</p>
                            ) : (
                                <p className="text-slate-400 font-bold text-xs italic">Não informado</p>
                            )}
                        </div>
                    </div>

                    {perfilArtista ? (
                        <div className="bg-white/60 border border-amber-100 rounded-2xl p-3 mb-4">
                            <div className="flex items-center justify-between text-[11px] font-bold text-amber-600 mb-1 px-1">
                                <span>{perfilArtista.payload?.tipo_pessoa === 'PJ' ? 'CNPJ' : 'CPF'}</span>
                                <span>IDENTIFICADO</span>
                            </div>
                            <div className="flex items-center justify-between px-1 gap-2">
                                <p className="text-sm font-black text-slate-700 whitespace-nowrap shrink-0">
                                    {formatDocumentDisplay(perfilArtista.payload?.cnpj || perfilArtista.payload?.cpf)}
                                </p>
                                {perfilArtista.payload?.nome_artistico && (
                                    <span className="bg-amber-50 text-amber-600 text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wider truncate max-w-[150px]" data-tooltip={perfilArtista.payload.nome_artistico}>
                                        {perfilArtista.payload.nome_artistico}
                                    </span>
                                )}
                            </div>
                        </div>
                    ) : null}

                    {/* Card de Status do Aceite do Artista */}
                    {perfilArtista && renderAceiteStatus(aceiteArtista, 'Artista Principal', 'artista')}

                    {canManageLicensing ? (
                        <button 
                            onClick={() => handleOpenSelection('artista')}
                            disabled={isGenerationAlreadyStarted}
                            className={`w-full font-black py-4 rounded-2xl text-xs uppercase tracking-widest transition-all active:scale-[0.98] flex items-center justify-center gap-2
                                ${isGenerationAlreadyStarted 
                                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200' 
                                    : 'bg-amber-500 hover:bg-amber-600 text-white shadow-lg shadow-amber-200 cursor-pointer'}`}
                        >
                            <i className={isGenerationAlreadyStarted ? "fas fa-lock" : "fas fa-search"}></i>
                            {isGenerationAlreadyStarted ? 'Artista Bloqueado' : (perfilArtista ? 'Alterar Artista' : 'Informar Artista Principal')}
                        </button>
                    ) : (
                        <div className="w-full py-3.5 px-4 rounded-2xl text-[11px] font-black uppercase tracking-wider flex items-center justify-center gap-2 bg-slate-100/80 text-slate-400 border border-slate-200 select-none">
                            <i className={perfilArtista ? "fas fa-shield-alt text-amber-400" : "fas fa-lock text-slate-400"}></i>
                            <span>{perfilArtista ? 'Definido pelo Comprador' : 'Aguardando Indicação pelo Comprador'}</span>
                        </div>
                    )}
                </div>

            </div>

            {/* ── Botão de Ação Final ────────────────────────────────── */}
            <div className="mt-10 flex flex-col items-center">
                {canManageLicensing ? (
                    <>
                        <button
                            disabled={!canGenerate}
                            onClick={handleGerarContratos}
                            className={`
                                relative group overflow-hidden px-10 py-5 rounded-[24px] font-black text-sm uppercase tracking-widest transition-all duration-500
                                ${(!canGenerate) 
                                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200' 
                                    : 'bg-slate-900 text-white shadow-2xl shadow-indigo-200 hover:shadow-indigo-400 hover:-translate-y-1 active:scale-95 cursor-pointer'}
                            `}
                        >
                            <div className="relative z-10 flex items-center gap-3">
                                {loading ? (
                                     <i className="fas fa-spinner fa-spin text-lg text-indigo-400"></i>
                                ) : allGenerated ? (
                                     <i className="fas fa-check-circle text-lg text-emerald-500"></i>
                                ) : (
                                     <i className={`fas fa-file-signature text-lg ${(!canGenerate) ? 'text-slate-300' : 'text-indigo-400'}`}></i>
                                )}
                                <span>{loading ? 'Gerando...' : allGenerated ? 'Contratos Gerados' : isGenerationAlreadyStarted ? 'Gerar contratos pendentes' : 'Gerar todos os contratos'}</span>
                            </div>
                            
                            {/* Efeito de brilho no hover */}
                            {canGenerate && (
                                <div className="absolute inset-0 bg-gradient-to-r from-indigo-600/0 via-indigo-600/20 to-indigo-600/0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
                            )}
                        </button>

                        {/* Avisos Contextuais de Bloqueio ou Orientações */}
                        {!allGenerated && (
                            <div className="w-full max-w-xl">
                                {hasAnyRejection ? (
                                    <div className="mt-4 px-6 py-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-3 text-rose-700 text-xs font-bold animate-in fade-in shadow-sm">
                                        <i className="fas fa-exclamation-circle text-rose-500 text-base shrink-0"></i>
                                        <span>A inclusão foi recusada por um dos participantes. Verifique o motivo no card correspondente e selecione outro registro para prosseguir.</span>
                                    </div>
                                ) : hasAnyPending ? (
                                    <div className="mt-4 px-6 py-3.5 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-3 text-amber-700 text-xs font-bold animate-in fade-in shadow-sm">
                                        <i className="fas fa-clock text-amber-500 text-base shrink-0"></i>
                                        <span>
                                            Aguardando o aceite formal de {isRespPending && isArtPending ? 'responsável legal e artista principal' : (isRespPending ? 'responsável legal' : 'artista principal')} para liberar a geração dos contratos.
                                        </span>
                                    </div>
                                ) : !perfilResponsavel || !perfilArtista ? (
                                    <p className="mt-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center px-4 leading-relaxed">
                                        Defina o responsável legal e o artista principal para continuar com a geração dos contratos.
                                    </p>
                                ) : (
                                    <p className="mt-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center px-4 leading-relaxed">
                                        {isGenerationAlreadyStarted 
                                            ? 'A geração já foi iniciada. Caso existam pendências, os compositores foram notificados para finalizar.'
                                            : 'Após a geração dos contratos não será mais possível alterar o responsável legal e o artista.'
                                        }
                                    </p>
                                )}
                            </div>
                        )}
                    </>
                ) : (
                    allGenerated ? (
                        <div className="px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-2.5 shadow-xs select-none">
                            <i className="fas fa-check-double text-emerald-500 text-base"></i>
                            <span>Todos os Contratos Foram Gerados pelo Comprador</span>
                        </div>
                    ) : (
                        <div className="w-full max-w-xl bg-slate-50 border border-slate-200 rounded-[28px] p-6 text-center shadow-xs">
                            <div className="w-12 h-12 bg-white rounded-2xl border border-slate-200 flex items-center justify-center mx-auto mb-3 text-slate-400 shadow-xs">
                                <i className="fas fa-lock text-base"></i>
                            </div>
                            <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider mb-1">
                                Geração Restrita ao Comprador da Licença
                            </h4>
                            <p className="text-[11px] text-slate-400 font-medium leading-relaxed max-w-md mx-auto">
                                A emissão e assinatura dos contratos deste licenciamento somente podem ser executadas pelo perfil que efetuou a compra. Os documentos estarão disponíveis para consulta e download assim que gerados.
                            </p>
                        </div>
                    )
                )}
            </div>

            {/* ── MODAL: Seleção ────────────────────────────────── */}
            {showSelectionModal && (
                <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 animate-in fade-in duration-200">
                    <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowSelectionModal(false)}></div>
                    <div className="relative bg-white w-full max-w-xl rounded-[40px] shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
                        <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                            <div>
                                <h2 className="text-2xl font-black text-slate-800">Selecionar {activeFuncao === 'responsavel' ? 'Responsável' : 'Artista'}</h2>
                                <p className="text-slate-400 text-sm font-bold">Escolha um registro existente ou cadastre um novo.</p>
                            </div>
                            <button onClick={() => setShowSelectionModal(false)} className="w-10 h-10 bg-slate-50 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 transition-colors">
                                <i className="fas fa-times"></i>
                            </button>
                        </div>

                        <div className="p-8 overflow-y-auto custom-scrollbar flex-1 pt-0">
                            <div className="sticky top-0 z-20 bg-white pt-8 pb-4">
                                <button 
                                    onClick={handleAssumirProprio}
                                    className="w-full bg-indigo-50 border-2 border-dashed border-indigo-200 text-indigo-600 p-6 rounded-[24px] font-black text-lg flex items-center justify-center gap-3 hover:bg-indigo-100 transition-all mb-6 group"
                                >
                                    <i className="fas fa-user-check group-hover:scale-110 transition-transform"></i>
                                    Eu Sou o {activeFuncao === 'responsavel' ? 'Responsável' : 'Artista'}
                                </button>

                                <div className="relative">
                                    <i className="fas fa-search absolute left-5 top-1/2 -translate-y-1/2 text-slate-300"></i>
                                    <input 
                                        type="text" 
                                        placeholder="Pesquisar por nome, documento ou e-mail..." 
                                        className="w-full border border-slate-200 rounded-2xl pl-12 pr-10 py-4 text-sm font-bold focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 transition-all"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                    {searchTerm && (
                                        <button 
                                            type="button"
                                            onClick={() => setSearchTerm('')}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                                            title="Limpar busca"
                                        >
                                            <i className="fas fa-times text-xs"></i>
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-3 px-1">
                                {loading ? (
                                    <div className="py-12 text-center text-slate-300">
                                        <i className="fas fa-spinner fa-spin text-3xl"></i>
                                    </div>
                                ) : perfis.filter(p => activeFuncao === 'artista' ? p.payload?.tipo_pessoa !== 'PJ' : true).length > 0 ? (
                                    perfis.filter(p => activeFuncao === 'artista' ? p.payload?.tipo_pessoa !== 'PJ' : true).map(perfil => (
                                        <div 
                                            key={perfil.id} 
                                            onClick={() => handleVincular(perfil.id)}
                                            className="flex items-center justify-between p-4 bg-slate-50 border border-slate-100 rounded-2xl hover:bg-indigo-50 hover:border-indigo-100 cursor-pointer transition-all group"
                                        >
                                            <div>
                                                <p className="font-black text-slate-700 group-hover:text-indigo-600 transition-colors">{perfil.nome}</p>
                                                <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                                                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest shrink-0">{perfil.identificacao}</span>
                                                    {(perfil.email || perfil.payload?.email) && (
                                                        <>
                                                            <span className="text-slate-300 text-[10px]">•</span>
                                                            <span className="text-[11px] font-medium text-slate-400 lowercase truncate max-w-[200px] sm:max-w-[280px]" title={perfil.email || perfil.payload?.email}>
                                                                {perfil.email || perfil.payload?.email}
                                                            </span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <button 
                                                    onClick={(e) => handleEdit(e, perfil)}
                                                    className="w-9 h-9 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 hover:text-indigo-600 hover:border-indigo-200 hover:shadow-sm transition-all"
                                                    title="Editar dados"
                                                >
                                                    <i className="fas fa-pen text-[10px]"></i>
                                                </button>
                                                <button 
                                                    onClick={(e) => handleDelete(e, perfil)}
                                                    className="w-9 h-9 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-600 hover:border-rose-200 hover:shadow-sm transition-all"
                                                    title="Excluir registro"
                                                >
                                                    <i className="fas fa-trash-alt text-[10px]"></i>
                                                </button>
                                                <i className="fas fa-chevron-right text-slate-300 group-hover:text-indigo-400 transition-colors ml-1"></i>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="py-12 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                                        <p className="text-slate-400 font-bold text-sm">Nenhum registro compatível encontrado.</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="p-8 bg-slate-50 border-t border-slate-100">
                            <button 
                                onClick={() => { setShowSelectionModal(false); setShowCreateModal(true); setErrors({}); }}
                                className="w-full bg-white border-2 border-slate-200 text-slate-600 font-black py-4 rounded-2xl text-xs uppercase tracking-widest hover:border-indigo-600 hover:text-indigo-600 transition-all flex items-center justify-center gap-2"
                            >
                                <i className="fas fa-plus"></i>
                                Adicionar Novo {activeFuncao === 'responsavel' ? 'Responsável' : 'Artista'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── MODAL: Cadastro ────────────────────────────────── */}
            {showCreateModal && (
                <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 animate-in fade-in duration-200">
                    <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowCreateModal(false)}></div>
                    <div className="relative bg-white w-full max-w-2xl rounded-[40px] shadow-2xl flex flex-col max-h-[95vh] overflow-hidden">
                        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                            <div>
                                <h2 className="text-xl font-black text-slate-800">{isEditing ? 'Editar' : 'Cadastrar Novo'} {activeFuncao === 'responsavel' ? 'Responsável' : 'Artista'}</h2>
                                <p className="text-slate-400 text-[11px] font-bold">{isEditing ? 'Atualize as informações do registro.' : 'Preencha os dados abaixo com atenção.'}</p>
                            </div>
                            <button onClick={() => setShowCreateModal(false)} className="w-10 h-10 bg-slate-50 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 transition-colors">
                                <i className="fas fa-times"></i>
                            </button>
                        </div>

                        <form onSubmit={handleSaveNew} noValidate className="overflow-y-auto custom-scrollbar flex-1">
                            <div className="p-6 space-y-5">
                                
                                {/* Tipo Pessoa Toggle - Oculto para Artistas (Sempre PF) */}
                                {activeFuncao !== 'artista' && (
                                    <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1.5 rounded-2xl">
                                        <button 
                                            type="button" 
                                            onClick={() => { setTipoPessoa('PF'); setErrors({}); }}
                                            className={`py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-all ${tipoPessoa === 'PF' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                                        >
                                            Pessoa Física
                                        </button>
                                        <button 
                                            type="button" 
                                            onClick={() => { setTipoPessoa('PJ'); setErrors({}); }}
                                            className={`py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-all ${tipoPessoa === 'PJ' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                                        >
                                            Pessoa Jurídica
                                        </button>
                                    </div>
                                )}

                                <div className="grid grid-cols-12 gap-x-4 gap-y-5">
                                    {tipoPessoa === 'PJ' ? (
                                        <>
                                            <div className="col-span-12 md:col-span-6">
                                                {renderInput('Razão Social', 'razao_social', 'Razão Social da Empresa')}
                                            </div>
                                            <div className="col-span-12 md:col-span-6">
                                                {renderInput('Nome Fantasia (Opcional)', 'nome_fantasia', 'Nome Fantasia')}
                                            </div>
                                            <div className="col-span-12 md:col-span-6">
                                                {renderInput('CNPJ', 'cnpj', '00.000.000/0000-00')}
                                            </div>
                                            <div className="col-span-12 md:col-span-6">
                                                {renderInput('CPF do Responsável', 'cpf', '000.000.000-00')}
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <div className="col-span-12 md:col-span-6">
                                                {renderInput('Nome Completo', 'nome', activeFuncao === 'responsavel' ? "Nome do Responsável" : "Nome do Artista")}
                                            </div>
                                            <div className={`col-span-12 md:col-span-6 ${activeFuncao === 'responsavel' ? 'hidden' : ''}`}>
                                                {renderInput('Nome Artístico', 'nome_artistico', 'Como o artista é conhecido')}
                                            </div>
                                            <div className={`col-span-12 ${activeFuncao === 'responsavel' ? 'md:col-span-4' : 'md:col-span-4'}`}>
                                                {renderInput('CPF', 'cpf', '000.000.000-00')}
                                            </div>
                                            <div className="col-span-6 md:col-span-4">
                                                {renderInput('RG', 'rg', '')}
                                            </div>
                                            <div className="col-span-6 md:col-span-4">
                                                {renderInput('Exp.', 'org_expeditor', 'SSP/SP')}
                                            </div>
                                            <div className="col-span-12 md:col-span-4">
                                                {renderInput('Data de Nasc.', 'data_nascimento', '', 'date')}
                                            </div>
                                            <div className={`col-span-12 ${activeFuncao === 'responsavel' ? 'md:col-span-8' : 'md:col-span-8'}`}>
                                                {renderInput('E-mail', 'email', 'email@exemplo.com', 'email')}
                                            </div>
                                        </>
                                    )}

                                    {tipoPessoa === 'PJ' && (
                                        <div className="col-span-12">
                                            {renderInput('E-mail Corporativo', 'email', 'email@empresa.com', 'email')}
                                        </div>
                                    )}

                                    <div className="col-span-12">
                                        <PhoneInput 
                                            label="Telefone Principal" 
                                            name="phone" 
                                            value={formData.phone} 
                                            onChange={(val) => {
                                                setFormData({ ...formData, phone: val });
                                                if (errors['payload.phone']) {
                                                    setErrors(prev => {
                                                        const newErrors = { ...prev };
                                                        delete newErrors['payload.phone'];
                                                        return newErrors;
                                                    });
                                                }
                                            }}
                                            error={errors['payload.phone'] ? errors['payload.phone'][0] : null}
                                        />
                                    </div>

                                    <div className="col-span-12 md:col-span-3">
                                        <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">CEP</label>
                                        <input 
                                            name="cep"
                                            type="text" 
                                            className={`w-full border ${errors['payload.cep'] ? 'border-rose-400 bg-rose-50/50 ring-4 ring-rose-500/10' : 'border-slate-200'} rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all`}
                                            placeholder="00000-000" 
                                            value={formData.cep} 
                                            onChange={handleChange} 
                                            onBlur={handleCepBlur} 
                                        />
                                        {errors['payload.cep'] && (
                                            <div className="flex items-start gap-1 mt-1.5 px-1 text-rose-500">
                                                <p className="text-[10px] font-bold leading-tight">{errors['payload.cep'][0]}</p>
                                            </div>
                                        )}
                                    </div>
                                    <div className="col-span-12 md:col-span-6">
                                        {renderInput('Logradouro', 'logradouro', 'Rua, Av...')}
                                    </div>
                                    <div className="col-span-12 md:col-span-3">
                                        <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Núm.</label>
                                        <input 
                                            ref={numeroRef}
                                            name="numero"
                                            type="text" 
                                            className={`w-full border ${errors['payload.numero'] ? 'border-rose-400 bg-rose-50/50 ring-4 ring-rose-500/10' : 'border-slate-200'} rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all`}
                                            value={formData.numero} 
                                            onChange={handleChange} 
                                        />
                                        {errors['payload.numero'] && (
                                            <div className="flex items-start gap-1 mt-1.5 px-1 text-rose-500">
                                                <p className="text-[10px] font-bold leading-tight">{errors['payload.numero'][0]}</p>
                                            </div>
                                        )}
                                    </div>
                                    <div className="col-span-12 md:col-span-5">
                                        {renderInput('Bairro', 'bairro', '')}
                                    </div>
                                    <div className="col-span-12 md:col-span-5">
                                        {renderInput('Cidade', 'cidade', '')}
                                    </div>
                                    <div className="col-span-12 md:col-span-2">
                                        {renderInput('UF', 'estado', 'BA')}
                                    </div>
                                </div>
                            </div>

                            <div className="p-8 bg-slate-50 border-t border-slate-100 flex items-center gap-4 mt-auto">
                                <button 
                                    type="button" 
                                    onClick={() => { setShowCreateModal(false); setShowSelectionModal(true); }}
                                    className="flex-1 bg-white border border-slate-200 text-slate-400 font-black py-4 rounded-2xl text-xs uppercase tracking-widest hover:text-slate-600 transition-all"
                                >
                                    Voltar
                                </button>
                                <button 
                                    type="submit" 
                                    disabled={loading}
                                    className="flex-[2] bg-indigo-600 hover:bg-indigo-700 text-white font-black py-4 rounded-2xl text-xs uppercase tracking-widest shadow-lg shadow-indigo-100 transition-all disabled:opacity-50"
                                >
                                    {loading ? <i className="fas fa-spinner fa-spin mr-2"></i> : <i className="fas fa-save mr-2"></i>}
                                    Salvar e Selecionar
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
