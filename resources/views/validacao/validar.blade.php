<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Validar Assinatura Digital - {{ $payment->order_id }}</title>
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&family=Poppins:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    
    <style>
        :root {
            --primary: #3f51b5;
            --secondary: #546de5;
            --success: #28a745;
            --danger: #dc3545;
            --warning: #ffc107;
            --info: #17a2b8;
        }

        body {
            font-family: 'Poppins', sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 20px 0;
        }

        .validation-container {
            max-width: 900px;
            margin: 0 auto;
            background: white;
            border-radius: 20px;
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
            overflow: hidden;
        }

        .header-validation {
            background: linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%);
            color: white;
            padding: 40px 30px;
            text-align: center;
        }

        .content-validation {
            padding: 40px 30px;
        }

        .payment-info {
            background: #f8f9fa;
            border-radius: 15px;
            padding: 25px;
            margin-bottom: 30px;
            border-left: 5px solid var(--primary);
        }

        .validation-steps {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 30px;
            margin-bottom: 40px;
        }

        .step-card {
            background: white;
            border: 2px solid #e9ecef;
            border-radius: 15px;
            padding: 30px;
            text-align: center;
            transition: all 0.3s ease;
        }

        .step-card.completed {
            border-color: var(--success);
            background: #f8fff9;
        }

        .step-card.active {
            border-color: var(--primary);
            background: #f8f9ff;
        }

        .step-number {
            width: 50px;
            height: 50px;
            border-radius: 50%;
            background: #e9ecef;
            color: #666;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: bold;
            font-size: 1.2rem;
            margin: 0 auto 20px;
        }

        .step-card.completed .step-number {
            background: var(--success);
            color: white;
        }

        .step-card.active .step-number {
            background: var(--primary);
            color: white;
        }

        .upload-area {
            border: 3px dashed #ccc;
            border-radius: 15px;
            padding: 40px;
            text-align: center;
            transition: all 0.3s ease;
            cursor: pointer;
            margin: 20px 0;
        }

        .upload-area.dragover {
            border-color: var(--primary);
            background: #f8f9ff;
        }

        .upload-area:hover {
            border-color: var(--primary);
            background: #f8f9ff;
        }

        .file-input {
            display: none;
        }

        .upload-icon {
            font-size: 3rem;
            color: #ccc;
            margin-bottom: 20px;
        }

        .upload-area.has-file .upload-icon {
            color: var(--success);
        }

        .hash-comparison {
            background: #fff3cd;
            border: 1px solid #ffeaa7;
            border-radius: 10px;
            padding: 20px;
            margin: 20px 0;
            display: none;
        }

        .hash-item {
            display: flex;
            align-items: center;
            margin-bottom: 15px;
            padding: 10px;
            background: white;
            border-radius: 8px;
            border: 1px solid #e9ecef;
        }

        .hash-item.match {
            border-color: var(--success);
            background: #f8fff9;
        }

        .hash-item.mismatch {
            border-color: var(--danger);
            background: #fff5f5;
        }

        .hash-label {
            font-weight: bold;
            width: 80px;
            flex-shrink: 0;
        }

        .hash-value {
            font-family: monospace;
            font-size: 0.9rem;
            word-break: break-all;
            flex: 1;
            margin: 0 15px;
        }

        .hash-status {
            flex-shrink: 0;
        }

        .btn-validar {
            background: linear-gradient(135deg, var(--success) 0%, #22c55e 100%);
            border: none;
            padding: 15px 40px;
            border-radius: 10px;
            color: white;
            font-weight: 600;
            font-size: 1.1rem;
            transition: all 0.3s ease;
        }

        .btn-validar:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 25px rgba(40, 167, 69, 0.3);
        }

        .btn-validar:disabled {
            opacity: 0.6;
            cursor: not-allowed;
            transform: none;
            box-shadow: none;
        }

        .progress-container {
            margin: 20px 0;
            display: none;
        }

        .alert-validation {
            border-radius: 10px;
            padding: 20px;
            margin: 20px 0;
        }

        @media (max-width: 768px) {
            .validation-steps {
                grid-template-columns: 1fr;
            }

            .content-validation {
                padding: 30px 20px;
            }

            .step-card {
                padding: 20px;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="validation-container">
            <div class="header-validation">
                <i class="fas fa-file-signature fa-3x mb-3"></i>
                <h1>Validar Assinatura Digital</h1>
                <p>Código do Pedido: <strong>{{ $payment->order_id }}</strong></p>
            </div>

            <div class="content-validation">
                <!-- Informações do Pagamento -->
                <div class="payment-info">
                    <h4><i class="fas fa-info-circle me-2"></i>Informações do Documento</h4>
                    <div class="row">
                        <div class="col-md-6">
                            <p><strong>Cliente:</strong> {{ $payment->customer_name }}</p>
                            <p><strong>E-mail:</strong> {{ $payment->customer_email }}</p>
                        </div>
                        <div class="col-md-6">
                            <p><strong>Status:</strong> 
                                <span class="badge bg-{{ $payment->status === 'PAID' ? 'success' : 'warning' }}">
                                    {{ $payment->status === 'PAID' ? 'Pago' : 'Pendente' }}
                                </span>
                            </p>
                            <p><strong>Criado em:</strong> {{ $payment->created_at->format('d/m/Y H:i') }}</p>
                        </div>
                    </div>
                </div>

                <!-- Etapas da Validação -->
                <div class="validation-steps">
                    <!-- Etapa 1: Código de Validação -->
                    <div class="step-card active" id="step-code">
                        <div class="step-number">1</div>
                        <h4>Código de Validação</h4>
                        <p class="text-muted mb-4">Digite o código de 6 dígitos enviado por e-mail</p>
                        
                        <div class="mb-3">
                            <input type="text" 
                                   class="form-control text-center" 
                                   id="codigo_validacao" 
                                   placeholder="000000"
                                   maxlength="6"
                                   pattern="[0-9]{6}"
                                   style="font-size: 1.5rem; letter-spacing: 0.2em;">
                            <div class="invalid-feedback" id="codigo-feedback"></div>
                        </div>
                        
                        <button type="button" class="btn btn-primary" id="btn-validar-codigo">
                            <i class="fas fa-check me-2"></i>
                            Validar Código
                        </button>
                    </div>

                    <!-- Etapa 2: Upload do Documento -->
                    <div class="step-card" id="step-document">
                        <div class="step-number">2</div>
                        <h4>Verificar Documento</h4>
                        <p class="text-muted mb-4">Faça upload do arquivo PDF para verificar sua autenticidade</p>
                        
                        <div class="upload-area" id="upload-area">
                            <i class="fas fa-cloud-upload-alt upload-icon"></i>
                            <h5 id="upload-text">Clique ou arraste o arquivo PDF aqui</h5>
                            <p class="text-muted" id="upload-subtitle">Apenas arquivos PDF até 10MB</p>
                            <input type="file" id="file-input" class="file-input" accept=".pdf">
                        </div>

                        <div class="progress-container" id="progress-container">
                            <div class="progress">
                                <div class="progress-bar" id="progress-bar" role="progressbar" style="width: 0%"></div>
                            </div>
                            <small class="text-muted" id="progress-text">Calculando hashes...</small>
                        </div>

                        <button type="button" class="btn btn-validar" id="btn-validar-documento" disabled>
                            <i class="fas fa-shield-check me-2"></i>
                            Validar Documento
                        </button>
                    </div>
                </div>

                <!-- Comparação de Hashes -->
                <div class="hash-comparison" id="hash-comparison">
                    <h5><i class="fas fa-fingerprint me-2"></i>Verificação de Integridade</h5>
                    <div id="hash-results"></div>
                </div>

                <!-- Resultado Final -->
                <div id="resultado-final"></div>

                <!-- Botões de Ação -->
                <div class="text-center mt-4">
                    <a href="/" class="btn btn-outline-secondary me-3">
                        <i class="fas fa-home me-2"></i>
                        Voltar ao Início
                    </a>
                </div>
            </div>
        </div>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.1.1/crypto-js.min.js"></script>
    <script>
        let documentValidated = false;
        let codeValidated = false;
        let uploadedFile = null;
        let calculatedHashes = {};

        // URLs da API baseadas no ambiente
        const isProduction = window.location.hostname.includes('validar.compositor.top');
        const apiValidarCodigo = isProduction ? '/api/validar-codigo' : '/validar/api/validar-codigo';
        const apiValidarDocumento = isProduction ? '/api/validar-documento' : '/validar/api/validar-documento';

        // Validação do código
        document.getElementById('btn-validar-codigo').addEventListener('click', function() {
            const codigo = document.getElementById('codigo_validacao').value.trim();
            const feedback = document.getElementById('codigo-feedback');
            
            if (!codigo || codigo.length !== 6) {
                document.getElementById('codigo_validacao').classList.add('is-invalid');
                feedback.textContent = 'Digite um código de 6 dígitos';
                return;
            }

            this.disabled = true;
            this.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Validando...';

            // Simular fingerprint básico
            const fingerprint = {
                userAgent: navigator.userAgent,
                screen: `${screen.width}x${screen.height}`,
                timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                language: navigator.language,
                timestamp: new Date().toISOString()
            };

            fetch(apiValidarCodigo, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                },
                body: JSON.stringify({
                    order_id: '{{ $payment->order_id }}',
                    codigo_validacao: codigo,
                    fingerprint_validate: JSON.stringify(fingerprint)
                })
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    codeValidated = true;
                    document.getElementById('codigo_validacao').classList.remove('is-invalid');
                    document.getElementById('codigo_validacao').classList.add('is-valid');
                    document.getElementById('step-code').classList.add('completed');
                    document.getElementById('step-document').classList.add('active');
                    
                    this.innerHTML = '<i class="fas fa-check me-2"></i>Código Validado';
                    this.classList.remove('btn-primary');
                    this.classList.add('btn-success');
                    
                    // Scroll para a próxima etapa
                    document.getElementById('step-document').scrollIntoView({ behavior: 'smooth' });
                } else {
                    document.getElementById('codigo_validacao').classList.add('is-invalid');
                    feedback.textContent = data.message || 'Código inválido';
                }
            })
            .catch(error => {
                console.error('Erro:', error);
                document.getElementById('codigo_validacao').classList.add('is-invalid');
                feedback.textContent = 'Erro ao validar código. Tente novamente.';
            })
            .finally(() => {
                this.disabled = false;
                if (!codeValidated) {
                    this.innerHTML = '<i class="fas fa-check me-2"></i>Validar Código';
                }
            });
        });

        // Upload de arquivo
        const uploadArea = document.getElementById('upload-area');
        const fileInput = document.getElementById('file-input');
        const uploadText = document.getElementById('upload-text');
        const uploadSubtitle = document.getElementById('upload-subtitle');

        uploadArea.addEventListener('click', () => fileInput.click());
        
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('dragover');
        });

        uploadArea.addEventListener('dragleave', () => {
            uploadArea.classList.remove('dragover');
        });

        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                handleFileSelect(files[0]);
            }
        });

        fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                handleFileSelect(e.target.files[0]);
            }
        });

        function handleFileSelect(file) {
            if (file.type !== 'application/pdf') {
                Swal.fire({
                    icon: 'error',
                    title: 'Formato inválido',
                    text: 'Por favor, selecione apenas arquivos PDF.',
                    confirmButtonText: 'OK'
                });
                return;
            }

            if (file.size > 10 * 1024 * 1024) { // 10MB
                Swal.fire({
                    icon: 'error',
                    title: 'Arquivo muito grande',
                    text: 'O arquivo deve ter no máximo 10MB.',
                    confirmButtonText: 'OK'
                });
                return;
            }

            uploadedFile = file;
            uploadArea.classList.add('has-file');
            uploadText.textContent = file.name;
            uploadSubtitle.textContent = `${(file.size / 1024 / 1024).toFixed(2)} MB`;
            
            // Calcular hashes
            calculateHashes(file);
        }

        function calculateHashes(file) {
            const progressContainer = document.getElementById('progress-container');
            const progressBar = document.getElementById('progress-bar');
            const progressText = document.getElementById('progress-text');
            
            progressContainer.style.display = 'block';
            
            const reader = new FileReader();
            reader.onload = function(e) {
                const arrayBuffer = e.target.result;
                const wordArray = CryptoJS.lib.WordArray.create(arrayBuffer);
                
                // Simular progresso
                let progress = 0;
                const interval = setInterval(() => {
                    progress += 20;
                    progressBar.style.width = progress + '%';
                    
                    if (progress >= 100) {
                        clearInterval(interval);
                        
                        // Calcular hashes
                        calculatedHashes = {
                            md5: CryptoJS.MD5(wordArray).toString(),
                            sha256: CryptoJS.SHA256(wordArray).toString(),
                            sha512: CryptoJS.SHA512(wordArray).toString()
                        };
                        
                        progressText.textContent = 'Hashes calculados com sucesso!';
                        document.getElementById('btn-validar-documento').disabled = false;
                        
                        setTimeout(() => {
                            progressContainer.style.display = 'none';
                        }, 1000);
                    }
                }, 100);
            };
            
            reader.readAsArrayBuffer(file);
        }

        // Validação do documento
        document.getElementById('btn-validar-documento').addEventListener('click', function() {
            if (!codeValidated) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Código não validado',
                    text: 'Por favor, valide primeiro o código de verificação.',
                    confirmButtonText: 'OK'
                });
                return;
            }

            if (!uploadedFile || !calculatedHashes.md5) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Arquivo não enviado',
                    text: 'Por favor, faça upload de um arquivo PDF válido.',
                    confirmButtonText: 'OK'
                });
                return;
            }

            this.disabled = true;
            this.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Verificando...';

            // Chamar API para comparar hashes
            fetch(apiValidarDocumento, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                },
                body: JSON.stringify({
                    order_id: '{{ $payment->order_id }}',
                    hashes: calculatedHashes
                })
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    displayHashComparison(calculatedHashes, data.stored_hashes);
                    
                    if (data.all_match) {
                        document.getElementById('step-document').classList.add('completed');
                        showSuccessResult();
                        documentValidated = true;
                    } else {
                        showErrorResult(data.hash_matches);
                    }
                } else {
                    Swal.fire({
                        icon: 'error',
                        title: 'Erro na validação',
                        text: data.message || 'Erro ao validar documento',
                        confirmButtonText: 'OK'
                    });
                }
            })
            .catch(error => {
                console.error('Erro:', error);
                Swal.fire({
                    icon: 'error',
                    title: 'Erro',
                    text: 'Erro ao validar documento. Tente novamente.',
                    confirmButtonText: 'OK'
                });
            })
            .finally(() => {
                this.disabled = false;
                this.innerHTML = '<i class="fas fa-shield-check me-2"></i>Validar Documento';
            });
        });

        function displayHashComparison(calculated, stored) {
            const hashComparison = document.getElementById('hash-comparison');
            const hashResults = document.getElementById('hash-results');
            
            hashResults.innerHTML = '';
            
            Object.keys(calculated).forEach(type => {
                const match = calculated[type] === stored[type];
                const div = document.createElement('div');
                div.className = `hash-item ${match ? 'match' : 'mismatch'}`;
                div.innerHTML = `
                    <div class="hash-label">${type.toUpperCase()}:</div>
                    <div class="hash-value">${calculated[type]}</div>
                    <div class="hash-status">
                        <i class="fas fa-${match ? 'check text-success' : 'times text-danger'}"></i>
                    </div>
                `;
                hashResults.appendChild(div);
            });
            
            hashComparison.style.display = 'block';
        }

        function showSuccessResult() {
            const resultDiv = document.getElementById('resultado-final');
            resultDiv.innerHTML = `
                <div class="alert alert-success alert-validation">
                    <div class="d-flex align-items-center">
                        <i class="fas fa-shield-check fa-3x text-success me-4"></i>
                        <div style="flex-grow: 1;">
                            <h4 class="alert-heading mb-2">
                                <i class="fas fa-check-circle me-2"></i>
                                Documento Autêntico Verificado!
                            </h4>
                            <p class="mb-3">
                                ✅ Código de validação confirmado<br>
                                ✅ Integridade do documento verificada<br>
                                ✅ Todos os hashes criptográficos conferem<br>
                                ✅ Documento autêntico e íntegro
                            </p>
                            
                            <div class="certificate-info" style="background: rgba(255,255,255,0.3); padding: 15px; border-radius: 8px; margin: 15px 0;">
                                <h6><i class="fas fa-award me-2"></i>Certificado de Autenticidade Digital</h6>
                                <div class="row text-center">
                                    <div class="col-4">
                                        <i class="fas fa-key text-info" style="font-size: 1.2rem;"></i>
                                        <div><small><strong>MD5</strong></small></div>
                                        <div><small>Verificado</small></div>
                                    </div>
                                    <div class="col-4">
                                        <i class="fas fa-lock text-warning" style="font-size: 1.2rem;"></i>
                                        <div><small><strong>SHA-256</strong></small></div>
                                        <div><small>Verificado</small></div>
                                    </div>
                                    <div class="col-4">
                                        <i class="fas fa-shield-alt text-success" style="font-size: 1.2rem;"></i>
                                        <div><small><strong>SHA-512</strong></small></div>
                                        <div><small>Verificado</small></div>
                                    </div>
                                </div>
                            </div>
                            
                            <hr>
                            <div class="d-flex justify-content-between align-items-center">
                                <small class="text-muted">
                                    <i class="fas fa-calendar me-1"></i>
                                    Validado em: ${new Date().toLocaleString('pt-BR')}
                                </small>
                                <button class="btn btn-outline-success btn-sm" onclick="gerarCertificado()">
                                    <i class="fas fa-download me-1"></i>
                                    Baixar Certificado
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }

        function showErrorResult(hashMatches = {}) {
            const resultDiv = document.getElementById('resultado-final');
            
            // Determinar quais hashes falharam
            const hashStatus = Object.keys(hashMatches).map(type => {
                const isValid = hashMatches[type];
                const icon = isValid ? 'fas fa-check text-success' : 'fas fa-times text-danger';
                const status = isValid ? 'Válido' : 'Inválido';
                return `
                    <div class="col-4 text-center">
                        <i class="${icon}" style="font-size: 1.2rem;"></i>
                        <div><small><strong>${type.toUpperCase()}</strong></small></div>
                        <div><small>${status}</small></div>
                    </div>
                `;
            }).join('');

            resultDiv.innerHTML = `
                <div class="alert alert-danger alert-validation">
                    <div class="d-flex align-items-center">
                        <i class="fas fa-exclamation-triangle fa-3x text-danger me-4"></i>
                        <div style="flex-grow: 1;">
                            <h4 class="alert-heading mb-2">
                                <i class="fas fa-times-circle me-2"></i>
                                Documento Não Autêntico
                            </h4>
                            <p class="mb-3">
                                ❌ Os hashes do documento não conferem com os registros originais<br>
                                ⚠️ Este documento pode ter sido alterado ou corrompido<br>
                                🚨 <strong>ATENÇÃO:</strong> Documento suspeito de adulteração
                            </p>
                            
                            <div class="hash-status-summary" style="background: rgba(255,255,255,0.3); padding: 15px; border-radius: 8px; margin: 15px 0;">
                                <h6><i class="fas fa-exclamation-triangle me-2"></i>Status dos Hashes Criptográficos</h6>
                                <div class="row">
                                    ${hashStatus}
                                </div>
                            </div>
                            
                            <hr>
                            <div class="security-warning" style="background: rgba(220, 53, 69, 0.1); padding: 12px; border-radius: 6px; border-left: 4px solid #dc3545;">
                                <h6 class="text-danger mb-2">
                                    <i class="fas fa-shield-alt me-2"></i>
                                    Verificação de Segurança
                                </h6>
                                <ul class="mb-0 ps-3" style="font-size: 0.9rem;">
                                    <li>Um documento autêntico deve ter <strong>todos os hashes</strong> idênticos aos registrados</li>
                                    <li>Qualquer alteração no documento resulta em hashes diferentes</li>
                                    <li>Este documento pode ter sido modificado após a assinatura digital</li>
                                    <li>Para garantir autenticidade, use apenas o documento original fornecido</li>
                                </ul>
                            </div>
                            
                            <div class="mt-3 text-center">
                                <small class="text-muted">
                                    <i class="fas fa-calendar me-1"></i>
                                    Verificação realizada em: ${new Date().toLocaleString('pt-BR')}
                                </small>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }

        // Formatação automática do código
        document.getElementById('codigo_validacao').addEventListener('input', function(e) {
            e.target.value = e.target.value.replace(/[^0-9]/g, '');
        });

        // Função para gerar certificado (placeholder para implementação futura)
        function gerarCertificado() {
            const orderId = '{{ $payment->order_id }}';
            const customerName = '{{ $payment->customer_name }}';
            const timestamp = new Date().toLocaleString('pt-BR');

            // Mostrar informações do certificado
            Swal.fire({
                icon: 'success',
                title: '📄 Certificado de Autenticidade Digital',
                html: `<div style="text-align: left;">
                    <p><strong>📋 Pedido:</strong> ${orderId}</p>
                    <p><strong>👤 Cliente:</strong> ${customerName}</p>
                    <p><strong>📅 Validado em:</strong> ${timestamp}</p>
                </div>`,
                confirmButtonText: 'OK',
                width: '600px'
            });
        }
    </script>
</body>
</html> 