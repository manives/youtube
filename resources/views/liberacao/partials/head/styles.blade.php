<!-- Bootstrap CSS -->
<link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">

<!-- Font Awesome -->
<link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css" rel="stylesheet">

<!-- CSS customizado com versionamento -->
<link rel="stylesheet" href="{{ asset('css/liberacao-sistema.css') }}{{ app()->environment('local') ? '?v=' . time() : '' }}">

<!-- Custom Styles -->
<style>
    :root {
        --primary: #0d6efd;
        --secondary: #6c757d;
        --success: #198754;
        --danger: #dc3545;
        --warning: #ffc107;
        --info: #0dcaf0;
        --light: #f8f9fa;
        --dark: #212529;
        --gray: #6c757d;
        --gray-dark: #343a40;
        --gray-100: #f8f9fa;
        --gray-200: #e9ecef;
        --gray-300: #dee2e6;
        --gray-400: #ced4da;
        --gray-500: #adb5bd;
        --gray-600: #6c757d;
        --gray-700: #495057;
        --gray-800: #343a40;
        --gray-900: #212529;
    }

    body {
        background: linear-gradient(135deg, #4e54c8, #8f94fb);
        min-height: 100vh;
        font-family: 'Inter', sans-serif;
    }

    /* Header Section */
    .header-section {
        padding: 3rem 0;
        text-align: center;
        color: white;
    }

    .header-section h1 {
        font-size: 2.5rem;
        font-weight: 700;
        margin-bottom: 1rem;
        text-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    }

    .header-section p {
        font-size: 1.1rem;
        opacity: 0.9;
    }

    /* Main Content */
    .main-content {
        padding: 2rem 0 4rem;
    }

    .form-card {
        background: white;
        border-radius: 20px;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
        padding: 2rem;
        margin-bottom: 2rem;
    }

    /* Form Sections */
    .form-section {
        display: none;
        padding: 1rem;
    }
    
    #step1 {
        display: block;
    }
    
    .form-section.active {
        display: block;
    }

    /* Steps Navigation */
    .steps {
        display: flex;
        justify-content: center;
        align-items: center;
        margin-bottom: 2rem;
        padding: 1rem 0;
    }

    .step {
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background-color: var(--gray-200);
        color: var(--gray);
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 600;
        margin: 0 10px;
        position: relative;
        z-index: 1;
        transition: all 0.3s ease;
        box-shadow: 0 2px 5px rgba(0, 0, 0, 0.1);
        font-size: 16px;
    }

    .step.active {
        background-color: var(--primary);
        color: white !important;
        transform: scale(1.1);
        box-shadow: 0 4px 10px rgba(13, 110, 253, 0.3);
    }

    .step.completed {
        background-color: var(--success);
        color: white !important;
    }

    .steps-progress {
        height: 6px;
        background-color: var(--gray-200);
        position: relative;
        margin: -20px 100px 40px 100px;
        z-index: 0;
        border-radius: 10px;
    }

    .steps-progress-bar {
        height: 100%;
        background-color: var(--primary);
        width: 0%;
        transition: width 0.5s ease;
        border-radius: 10px;
    }

    /* Form Controls */
    .form-control {
        border: 1px solid var(--gray-300);
        border-radius: 8px;
        padding: 0.75rem 1rem;
        font-size: 1rem;
        transition: all 0.3s ease;
    }

    .form-control:focus {
        border-color: var(--primary);
        box-shadow: 0 0 0 0.25rem rgba(13, 110, 253, 0.25);
    }

    .form-label {
        font-weight: 500;
        color: var(--gray-700);
        margin-bottom: 0.5rem;
    }

    .invalid-feedback {
        display: none;
        color: var(--danger);
        font-size: 0.875rem;
        margin-top: 0.25rem;
    }

    /* Buttons */
    .btn {
        padding: 0.75rem 1.5rem;
        font-weight: 500;
        border-radius: 8px;
        transition: all 0.3s ease;
    }

    .btn-primary {
        background-color: var(--primary);
        border-color: var(--primary);
    }

    .btn-primary:hover {
        background-color: #0b5ed7;
        border-color: #0a58ca;
        transform: translateY(-1px);
        box-shadow: 0 4px 8px rgba(13, 110, 253, 0.2);
    }

    .btn-secondary {
        background-color: var(--secondary);
        border-color: var(--secondary);
    }

    .btn-secondary:hover {
        background-color: #5c636a;
        border-color: #565e64;
        transform: translateY(-1px);
        box-shadow: 0 4px 8px rgba(108, 117, 125, 0.2);
    }

    /* Footer Section */
    .footer-section {
        padding: 2rem 0;
        background: rgba(255, 255, 255, 0.1);
        backdrop-filter: blur(10px);
        margin-top: 2rem;
    }

    .site-homologation img {
        max-height: 40px;
        opacity: 0.8;
        transition: opacity 0.3s ease;
    }

    .site-homologation img:hover {
        opacity: 1;
    }

    /* Utility Classes */
    .form-group {
        margin-bottom: 1.5rem;
    }

    .form-navigation {
        margin-top: 2rem;
        display: flex;
        justify-content: space-between;
        align-items: center;
    }

    .form-navigation button {
        min-width: 120px;
    }

    /* Import Data Buttons */
    .import-buttons {
        display: flex;
        justify-content: center;
        gap: 1rem;
        margin: 1.5rem 0;
    }

    .import-button {
        padding: 0.75rem 1.5rem;
        border-radius: 8px;
        font-weight: 500;
        display: flex;
        align-items: center;
        gap: 0.5rem;
        transition: all 0.3s ease;
    }

    .import-button.parceiro {
        background-color: #3498db;
        color: white;
        border: none;
    }

    .import-button.meus-dados {
        background-color: #2ecc71;
        color: white;
        border: none;
    }

    .import-button:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    }

    .test-data-button {
        background: none;
        border: 2px solid var(--primary);
        color: var(--primary);
        padding: 0.5rem 1rem;
        border-radius: 8px;
        font-weight: 500;
        transition: all 0.3s ease;
        text-decoration: none;
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
    }

    .test-data-button:hover {
        background-color: var(--primary);
        color: white;
    }
</style> 