<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>Redefinir Senha - Hitmaker Studio</title>
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <style>
        body {
            margin: 0;
            padding: 0;
            font-family: 'Outfit', sans-serif;
            background: linear-gradient(135deg, #1e1b18 0%, #3a2211 100%);
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            color: #333;
        }
        .reset-container {
            background: #fff;
            padding: 40px;
            border-radius: 20px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.5);
            max-width: 400px;
            width: 90%;
            text-align: center;
        }
        .logo {
            width: 150px;
            margin-bottom: 20px;
        }
        h2 {
            margin: 0 0 10px;
            color: #b45309;
            font-weight: 800;
        }
        p {
            font-size: 14px;
            color: #64748b;
            margin-bottom: 25px;
            line-height: 1.5;
        }
        .input-group {
            margin-bottom: 20px;
            text-align: left;
        }
        .input-group label {
            display: block;
            font-size: 13px;
            font-weight: 600;
            margin-bottom: 8px;
            color: #475569;
        }
        .pw-wrapper {
            position: relative;
        }
        .pw-wrapper input {
            padding-right: 45px;
        }
        .input-group input {
            width: 100%;
            padding: 12px 15px;
            border: 2px solid #e2e8f0;
            border-radius: 10px;
            font-size: 15px;
            font-family: inherit;
            box-sizing: border-box;
            transition: all 0.2s;
        }
        .input-group input:focus {
            outline: none;
            border-color: #d97706;
            box-shadow: 0 0 0 3px rgba(217,119,6,0.1);
        }
        .submit-btn {
            width: 100%;
            padding: 14px;
            background: linear-gradient(90deg, #BA560D, #F39E5F);
            color: white;
            border: none;
            border-radius: 50px;
            font-weight: 700;
            font-size: 16px;
            font-family: inherit;
            cursor: pointer;
            box-shadow: 0 4px 15px rgba(186,86,13,0.3);
            transition: all 0.2s;
        }
        .submit-btn:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(186,86,13,0.4);
        }
        .submit-btn:active {
            transform: translateY(0);
        }
        .message {
            margin-top: 15px;
            font-size: 14px;
            font-weight: 600;
            padding: 10px;
            border-radius: 8px;
            display: none;
        }
        .message.error {
            display: block;
            background: #fef2f2;
            color: #b91c1c;
            border: 1px solid #fecaca;
        }
        .message.success {
            display: block;
            background: #f0fdf4;
            color: #15803d;
            border: 1px solid #bbf7d0;
        }
        .back-link {
            display: inline-block;
            margin-top: 20px;
            color: #d97706;
            text-decoration: none;
            font-size: 14px;
            font-weight: 600;
        }
        .back-link:hover {
            text-decoration: underline;
        }
        /* PASSWORD STRENGTH */
        .pw-strength-box {
            margin: 4px 0 12px;
            padding: 10px 14px;
            background: #fdf8f4;
            border: 1px solid #f0e0d0;
            border-radius: 10px;
            text-align: left;
        }
        .pw-strength-bar-wrap { display:flex; gap:4px; margin-bottom:7px; }
        .pw-strength-seg { flex:1; height:5px; border-radius:3px; background:#e5e7eb; transition:background .3s; }
        .pw-strength-label { font-size:12px; font-weight:700; margin-bottom:7px; }
        .pw-criteria { display:grid; grid-template-columns:1fr 1fr; gap:3px 10px; }
        .pw-crit { display:flex; align-items:center; gap:5px; font-size:11px; color:#9ca3af; transition:color .25s; }
        .pw-crit.ok { color:#16a34a; }
        .pw-crit i { font-size:10px; width:12px; }
    </style>
</head>
<body>

    <div class="reset-container">
        <img src="{{ asset('images/logo-1000.png') }}" alt="Hitmaker Studio" class="logo">
        <h2>Criar Nova Senha</h2>
        <p>Insira sua nova senha abaixo para restaurar o acesso à sua conta.</p>

        <form id="resetForm" onsubmit="event.preventDefault(); doReset();">
            <input type="hidden" id="token" value="{{ $token }}">
            <input type="hidden" id="email" value="{{ $email }}">
            
            <div class="input-group">
                <label for="password">Nova Senha</label>
                <div class="pw-wrapper">
                    <input type="password" id="password" required placeholder="Nova Senha" oninput="checkStrength(this.value)" onfocus="showStrBox()" onblur="hideStrBox()">
                    <i class="fas fa-eye" onclick="togglePw('password', this)" style="position:absolute;right:15px;top:50%;transform:translateY(-50%);color:#BA560D;opacity:.6;cursor:pointer;font-size:16px;z-index:1;"></i>
                </div>
            </div>

            <!-- Strength Indicator -->
            <div class="pw-strength-box" id="strBox" style="display:none;">
                <div class="pw-strength-label" id="strLabel">Digite uma senha</div>
                <div class="pw-strength-bar-wrap">
                    <div class="pw-strength-seg" id="seg1"></div>
                    <div class="pw-strength-seg" id="seg2"></div>
                    <div class="pw-strength-seg" id="seg3"></div>
                    <div class="pw-strength-seg" id="seg4"></div>
                </div>
                <div class="pw-criteria">
                    <div class="pw-crit" id="cLen"><i class="fas fa-circle-dot"></i> Mín. 8 caracteres</div>
                    <div class="pw-crit" id="cUp"><i class="fas fa-circle-dot"></i> Letra maiúscula</div>
                    <div class="pw-crit" id="cLow"><i class="fas fa-circle-dot"></i> Letra minúscula</div>
                    <div class="pw-crit" id="cNum"><i class="fas fa-circle-dot"></i> Número</div>
                    <div class="pw-crit" id="cSpec"><i class="fas fa-circle-dot"></i> Símbolo (!@#...)</div>
                    <div class="pw-crit" id="c12"><i class="fas fa-circle-dot"></i> Mín. 12 (ideal)</div>
                </div>
            </div>

            <div class="input-group">
                <label for="password_confirmation">Confirmar Nova Senha</label>
                <div class="pw-wrapper">
                    <input type="password" id="password_confirmation" required placeholder="Repita a Senha">
                    <i class="fas fa-eye" onclick="togglePw('password_confirmation', this)" style="position:absolute;right:15px;top:50%;transform:translateY(-50%);color:#BA560D;opacity:.6;cursor:pointer;font-size:16px;z-index:1;"></i>
                </div>
            </div>

            <button type="submit" class="submit-btn" id="submitBtn">Redefinir Senha</button>
        </form>

        <div id="statusMessage" class="message"></div>

        <a href="/hitmaker" class="back-link">Voltar para o Hitmaker</a>
    </div>

    <script>
        async function doReset() {
            const btn = document.getElementById('submitBtn');
            const msgBox = document.getElementById('statusMessage');
            
            const token = document.getElementById('token').value;
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const password_confirmation = document.getElementById('password_confirmation').value;
            
            msgBox.className = 'message';
            const strength = checkStrength(password);
            if (strength < 3) {
                msgBox.className = 'message error';
                msgBox.innerText = 'A senha é muito fraca. Use maiúsculas, minúsculas, números e ao menos 8 caracteres.';
                return;
            }
            btn.disabled = true;
            btn.innerText = 'Processando...';
            
            try {
                const res = await fetch('/hitmaker/auth/reset-password', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                    },
                    body: JSON.stringify({
                        token, email, password, password_confirmation
                    })
                });
                
                const data = await res.json();
                
                if (res.ok && data.success) {
                    msgBox.className = 'message success';
                    msgBox.innerText = data.message;
                    document.getElementById('resetForm').reset();
                    setTimeout(() => {
                        window.location.href = '/login';
                    }, 3000);
                } else {
                    msgBox.className = 'message error';
                    msgBox.innerText = data.message || 'Erro ao redefinir a senha.';
                }
            } catch (err) {
                msgBox.className = 'message error';
                msgBox.innerText = 'Erro de conexão computacional. Tente novamente.';
            } finally {
                btn.disabled = false;
                btn.innerText = 'Redefinir Senha';
            }
        }
        const _colors = ['#ef4444','#f97316','#eab308','#22c55e'];
        const _labels = ['Muito fraca','Fraca','Moderada','Forte'];

        let _strTimeout = null;
        function showStrBox() {
            clearTimeout(_strTimeout);
            const box = document.getElementById('strBox');
            const pw  = document.getElementById('password');
            if (box && pw && pw.value.length > 0) box.style.display = 'block';
        }
        function hideStrBox() {
            _strTimeout = setTimeout(() => {
                const box = document.getElementById('strBox');
                if (box) box.style.display = 'none';
            }, 200);
        }

        function checkStrength(val) {
            const box = document.getElementById('strBox');
            const pw  = document.getElementById('password');
            if (!box || !pw) return;

            // Only update visibility if the field has focus
            if (document.activeElement === pw && val.length > 0) {
                box.style.display = 'block';
            } else if (val.length === 0) {
                box.style.display = 'none';
            }
            const ok = {
                len: val.length >= 8, upper: /[A-Z]/.test(val),
                lower: /[a-z]/.test(val), num: /[0-9]/.test(val),
                spec: /[^A-Za-z0-9]/.test(val), len12: val.length >= 12
            };
            function mk(id, pass) {
                const el = document.getElementById(id); if (!el) return;
                el.classList.toggle('ok', pass);
                el.querySelector('i').className = pass ? 'fas fa-check-circle' : 'fas fa-circle-dot';
            }
            mk('cLen', ok.len); mk('cUp', ok.upper); mk('cLow', ok.lower);
            mk('cNum', ok.num); mk('cSpec', ok.spec); mk('c12', ok.len12);
            const score = [ok.len,ok.upper,ok.lower,ok.num,ok.spec].filter(Boolean).length;
            const lvl = Math.min(Math.max(score - 1, 0), 3);
            const color = _colors[lvl];
            const lbl = document.getElementById('strLabel');
            lbl.textContent = _labels[lvl]; lbl.style.color = color;
            [1,2,3,4].forEach(i => {
                document.getElementById('seg'+i).style.background = i <= lvl+1 ? color : '#e5e7eb';
            });
            return score;
        }

        function togglePw(id, icon) {
            const input = document.getElementById(id);
            if (input.type === 'password') {
                input.type = 'text';
                icon.classList.replace('fa-eye', 'fa-eye-slash');
            } else {
                input.type = 'password';
                icon.classList.replace('fa-eye-slash', 'fa-eye');
            }
        }
    </script>
</body>
</html>
