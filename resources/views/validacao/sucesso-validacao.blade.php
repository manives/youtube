<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Validação de Documento - Resultado</title>
    
    <!-- Bootstrap CSS -->
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">
    
    <!-- Font Awesome -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    
    <!-- Google Fonts -->
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&family=Montserrat:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    
    <style>
        :root {
            --primary: #4f66de;
            --secondary: #5CBA7D;
            --success: #28a745;
            --danger: #dc3545;
            --warning: #ffc107;
            --info: #17a2b8;
            --light: #f8f9fa;
            --dark: #343a40;
        }

        body {
            background-color: #f0f2f5;
            color: var(--dark);
            font-family: 'Poppins', sans-serif;
            overflow-x: hidden;
        }

        h1, h2, h3, h4, h5, h6 {
            font-family: 'Montserrat', sans-serif;
            font-weight: 700;
        }

        /* Header Styles */
        .navbar {
            background-color: rgba(255, 255, 255, 0.95);
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
            padding: 15px 0;
            height: 60px;
            transition: all 0.3s ease;
        }

        .navbar-brand img {
            height: 40px;
            transition: all 0.3s ease;
        }

        .navbar .container {
            display: flex;
            align-items: center;
            position: relative;
            height: 100%;
        }

        .navbar-brand.mx-auto {
            position: absolute;
            left: 50%;
            transform: translateX(-50%);
            margin: 0;
        }

        /* Page Header */
        .page-header {
            background: linear-gradient(135deg, rgba(63, 81, 181, 0.9) 0%, rgba(48, 63, 159, 0.9) 100%), url('https://images.unsplash.com/photo-1511379938547-c1f69419868d?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1740&q=80') center/cover no-repeat;
            color: #fff;
            padding: 120px 0 100px;
            margin-bottom: 40px;
            position: relative;
        }

        .page-header h1 {
            font-size: 2.8rem;
            font-weight: 800;
            margin-bottom: 20px;
            font-family: 'Montserrat', sans-serif;
        }

        .page-header-shape {
            position: absolute;
            bottom: -2px;
            left: 0;
            width: 100%;
            height: 60px;
            background-color: #f8f9fa;
            border-radius: 100% 100% 0 0;
            z-index: 1;
        }

        /* Main Container */
        .main-container {
            padding: 40px 0;
            min-height: calc(100vh - 200px);
        }

        /* Layout Correto Title */
        .layout-title {
            text-align: center;
            font-size: 2.5rem;
            font-weight: 800;
            color: var(--dark);
            margin-bottom: 40px;
            text-transform: uppercase;
            letter-spacing: 2px;
        }

        /* Validation Card */
        .validation-card {
            background: white;
            border-radius: 20px;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
            overflow: hidden;
            margin-bottom: 30px;
        }

        .validation-header {
            background: linear-gradient(135deg, #4352AF 0%, #364395 100%);
            color: white;
            padding: 25px 30px;
            text-align: center;
        }

        .validation-header h2 {
            font-size: 1.8rem;
            font-weight: 700;
            margin: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 15px;
        }

        .validation-body {
            padding: 40px 30px;
        }

        /* Nova Validação Button */
        .nova-validacao-button {
            background: linear-gradient(135deg, #5CBA7D 0%, #4CAF50 100%);
            color: white;
            border: none;
            padding: 15px 40px;
            font-size: 1.1rem;
            font-weight: 600;
            border-radius: 50px;
            margin-bottom: 30px;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
            transition: all 0.3s ease;
            text-decoration: none;
            width: 100%;
            max-width: 300px;
            margin: 0 auto 30px;
        }

        .nova-validacao-button:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 25px rgba(92, 186, 125, 0.3);
            color: white;
        }

        /* Status Message */
        .status-message {
            text-align: center;
            font-size: 1.2rem;
            font-weight: 600;
            color: var(--dark);
            margin-bottom: 40px;
        }

        /* Document Card */
        .document-card {
            background: #F0F4FF;
            border-radius: 15px;
            padding: 30px;
            margin-bottom: 30px;
            border: 4px double #D3E1FF;
            position: relative;
        }

        .document-header {
            display: flex;
            align-items: center;
            margin-bottom: 25px;
        }

        .document-icon {
            width: 200px;
            height: 190px;
            margin-right: 25px;
            flex-shrink: 0;
        }

        .document-info h3 {
            color: #4f66de;
            font-size: 1.8rem;
            font-weight: 700;
            margin-bottom: 8px;
        }

        .document-info .customer-name {
            font-size: 1.3rem;
            font-weight: 600;
            color: #0D76B3;
            margin-bottom: 5px;
            text-transform: uppercase;
        }

        .document-info .document-details {
            font-size: 0.9rem;
            margin-bottom: 15px;
        }

        .document-logo {
            width: 250px;
            height: 60px;
            margin-bottom: 15px;
        }

        /* Signature Section */
        .signature-section {
            background: white;
            border-radius: 15px;
            padding: 30px;
        }

        .signature-header {
            display: flex;
            align-items: center;
            margin-bottom: 25px;
        }

        .signature-check {
            width: 29px;
            height: 58px;
            margin-right: 20px;
            flex-shrink: 0;
        }

        .signature-title {
            font-size: 1.4rem;
            font-weight: 600;
            color: var(--dark);
            margin: 0;
        }

        .signature-hashes {
            background: #f8f9fa;
            border-radius: 10px;
            padding: 25px;
            border-left: 5px solid var(--success);
        }

        .hash-item {
            margin-bottom: 15px;
            font-family: 'Courier New', monospace;
            font-size: 0.9rem;
            line-height: 1.6;
            word-break: break-all;
        }

        .hash-item:last-child {
            margin-bottom: 0;
        }

        .hash-md5 {
            color: var(--md5-color);
            font-weight: 600;
        }

        .hash-sha256 {
            color: var(--sha256-color);
            font-weight: 600;
        }

        .hash-sha512 {
            color: var(--sha512-color);
            font-weight: 600;
        }

        /* Document Card */
        .document-card {
            background: #F0F4FF;
            border-radius: 15px;
            padding: 30px;
            margin-bottom: 30px;
            border: 4px double #D3E1FF;
            position: relative;
        }

        /* Lock icon for signature section */
        .signature-lock {
            width: 119px;
            height: 94px;
            margin-left: 20px;
            flex-shrink: 0;
        }

        /* Responsive */
        @media (max-width: 768px) {
            .layout-title {
                font-size: 2rem;
            }

            .validation-body {
                padding: 30px 20px;
            }

            .document-card {
                padding: 20px;
            }

            .document-header {
                flex-direction: column;
                text-align: center;
            }

            .document-icon {
                margin-right: 0;
                margin-bottom: 15px;
            }

            .document-info .document-details {
                font-size: 0.9rem;
                margin-bottom: 15px;
            }

            .signature-header {
                flex-direction: column;
                text-align: center;
            }

            .signature-check {
                margin-right: 0;
                margin-bottom: 15px;
            }

            .signature-hashes {
                padding: 20px;
            }

            .hash-item {
                font-size: 0.8rem;
            }
        }
    </style>
</head>
<body>

<!-- Header -->
<nav class="navbar navbar-expand-lg fixed-top">
    <div class="container">
        <a class="navbar-brand mx-auto" href="{{ url('/') }}">
            <img src="{{ asset('images/logocompositortop.png') }}" alt="compositor.top Logo">
        </a>
    </div>
</nav>

<!-- Page Header -->
<header class="page-header">
    <div class="container">
        <div class="row">
            <div class="col-lg-10 mx-auto text-center">
                <h1>LAYOUT CORRETO</h1>
            </div>
        </div>
    </div>
    <div class="page-header-shape"></div>
</header>

<!-- Main Container -->
<div class="main-container">
    <div class="container">
        <div class="row justify-content-center">
            <div class="col-lg-10">
                <!-- Validation Card -->
                <div class="validation-card">
                    <div class="validation-header">
                        <h2>
                            <i class="fas fa-shield-alt"></i>
                            VALIDAÇÃO DE DOCUMENTO DIGITAL
                        </h2>
                    </div>
                    <div class="validation-body">
                        <!-- Nova Validação Button -->
                        <a href="javascript:void(0)" class="nova-validacao-button" onclick="novaValidacao()">
                            <img src="{{ asset('images/icon-gerar-contrato.svg') }}" alt="Nova Validação" style="width: 24px; height: 24px;">
                            Nova Validação
                        </a>

                        <!-- Status Message -->
                        <div class="status-message">
                            Documento assinado digitalmente na plataforma.
                        </div>

                        <!-- Document Card -->
                        <div class="document-card">
                            <div class="document-header">
                                <img src="{{ asset('images/icone-validate-document.svg') }}" alt="Documento" class="document-icon">
                                <div class="document-info">
                                    <img src="{{ asset('images/logo-250.svg') }}" alt="Logo" class="document-logo">
                                    <div class="customer-name" id="customer-name">MANOEL BENEDITO DE CARVALHO NETO</div>
                                    <div class="document-details">
                                        <div>DATA: <span id="document-date">03/03/2025 12:55:48-030</span></div>
                                        <div><span id="customer-doc-label">CPF</span>: <span id="customer-cpf">1**.4**.78*-09</span></div>
                                        <div>Email: <span id="customer-email">ne***********ho@g***.com</span></div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Signature Section -->
                        <div class="signature-section">
                            <div class="signature-header">
                                <img src="{{ asset('images/check.svg') }}" alt="Check" class="signature-check">
                                <h3 class="signature-title">Assinatura Digital do Documento</h3>
                                <img src="{{ asset('images/lock.svg') }}" alt="Lock" class="signature-lock">
                            </div>
                            
                            <div class="signature-hashes">
                                <div class="hash-item">
                                    <span class="hash-md5" id="hash-md5">b06f8a3ecca178a668f619bfc0a3a7b8</span>
                                    <span class="hash-sha256" id="hash-sha256">dd10ba80e2112c8c0c8ccf6b002da91c1bb0003abc3dbc4efa3af1e06cb8b62a</span>
                                    <span class="hash-sha512" id="hash-sha512">3644a44eeb50211dab1c82908ce9d71b9c44331dcc12c7498632d24286e0aadcb9f8bc7bea16ee0ac778db07ea71baa23bec0e9d4ef5fced9fabbbe26502d018</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>

<!-- Bootstrap JS -->
<script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js"></script>

<script>
    // Load validation result from sessionStorage
    document.addEventListener('DOMContentLoaded', function() {
        const validationResult = sessionStorage.getItem('validationResult');
        
        if (validationResult) {
            const data = JSON.parse(validationResult);
            
            if (data.success && data.valid && data.hashes && data.customer_data) {
                // Update hashes with real data
                document.getElementById('hash-md5').textContent = data.hashes.md5 || 'N/A';
                document.getElementById('hash-sha256').textContent = data.hashes.sha256 || 'N/A';
                document.getElementById('hash-sha512').textContent = data.hashes.sha512 || 'N/A';
                
                // Update customer data
                const isCnpj = !!(data.customer_data.is_cnpj 
                    || data.customer_data.document_label === 'CNPJ' 
                    || data.customer_data.doc_type === 'CNPJ'
                    || (data.customer_data.cpf && data.customer_data.cpf.replace(/\D/g, '').length === 14)
                    || (data.customer_data.cnpj && data.customer_data.cnpj.replace(/\D/g, '').length === 14));

                const docLabel = data.customer_data.document_label 
                    || data.customer_data.doc_type 
                    || (isCnpj ? 'CNPJ' : 'CPF');

                const docLabelEl = document.getElementById('customer-doc-label');
                if (docLabelEl) {
                    docLabelEl.textContent = docLabel;
                }

                let docVal = data.customer_data.cnpj || data.customer_data.cpf || 'N/A';
                if (docVal !== 'N/A') {
                    const rawVal = docVal.replace(/\D/g, '');
                    if (rawVal.length === 14 && !docVal.includes('/')) {
                        docVal = rawVal.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
                    } else if (rawVal.length === 11 && !docVal.includes('.')) {
                        docVal = rawVal.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
                    }
                }

                document.getElementById('customer-name').textContent = data.customer_data.name || 'N/A';
                document.getElementById('customer-cpf').textContent = docVal;
                document.getElementById('customer-email').textContent = data.customer_data.email || 'N/A';
                document.getElementById('document-date').textContent = data.customer_data.created_at || new Date().toLocaleString('pt-BR');
                
                // Clear sessionStorage
                sessionStorage.removeItem('validationResult');
            }
        }
    });

    // Nova Validação function
    function novaValidacao() {
        const isProduction = window.location.hostname.includes('validar.compositor.top');
        const uploadUrl = isProduction ? '/assinatura' : '/validar';
        window.location.href = uploadUrl;
    }
</script>

</body>
</html> 