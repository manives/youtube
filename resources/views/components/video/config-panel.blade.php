<!-- Google Fonts para Legendas removidos (já no layout principal) -->

<!-- Hidden file input for config import -->
<input type="file" id="importConfig" accept=".json" style="display:none">

<div class="panel">
    <!-- Botão Importar Full Span -->
    <div style="margin-bottom: 20px;">
        <button type="button" id="btnImportConfig"
            style="width: 100%; padding: 12px; background: #fef3c7; color: #92400e; border: 1px solid #fcd34d; border-radius: 10px; font-weight: 600; font-size: 14px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: all 0.2s;">
            <i class="fas fa-file-import"></i>
            Importar parametrizações
        </button>
    </div>

    <div id="persistencePartnerMessageWrapper" style="margin-top: 20px; margin-bottom: 20px;">
        <p id="persistencePartnerMessage"
            style="display: none; width: 100%; box-sizing: border-box; font-size: 11px; color: #92400e; line-height: 1.4; background: #fffcf0; padding: 12px; border-radius: 8px; border: 1px solid #fef3c7;">
            <i class="fas fa-info-circle" style="margin-right: 4px;"></i>
            Se você recebeu de algum parceiro o arquivo de parametrização peça a ele também arquivo da guia se você for
            fazer o seu vídeo com o mesmo áudio que ele utilizou
        </p>
    </div>

    <div style="display:flex;gap:12px;align-items:center;margin-top:20px;margin-bottom:8px">
        <div style="flex:1">
            <label for="audio" style="display:flex;align-items:center;gap:8px">
                <i class="fas fa-music" style="color:#d97706;font-size:14px"></i>
                Arquivo de áudio
                <i class="fas fa-question-circle field-help" data-field="audio"
                    style="color:#d97706;cursor:pointer;font-size:14px" title="Ajuda"></i>
            </label>
            <input type="file" id="audio"
                accept=".mp3,.wav,.ogg,.m4a,.aac,.flac,audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/x-m4a,audio/aac,audio/flac"
                style="width:100%;padding:10px;border:2px dashed #d97706;border-radius:8px;cursor:pointer;font-size:13px;background:#faf9f7">
        </div>
    </div>


    <div id="audioPlayerContainer"
        style="display:none;margin-top:12px;padding:12px;background:rgba(255,255,255,0.05);border-radius:8px">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px">
            <button id="playPauseBtn" type="button"
                style="padding:8px 16px;background:var(--accent);border:none;border-radius:4px;cursor:pointer;color:#fff">
                ▶ Play
            </button>
            <div style="flex:1;position:relative">
                <input type="range" id="audioSeekBar" min="0" max="100" value="0" style="width:100%;cursor:pointer">
                <div
                    style="display:flex;justify-content:space-between;font-size:11px;color:var(--muted);margin-top:4px">
                    <span id="currentTime">0:00</span>
                    <span id="duration">0:00</span>
                </div>
            </div>
        </div>
        <audio id="audioPlayer" style="display:none"></audio>
    </div>

    <!-- Versão Mobile: Inputs de Tempo -->
    <div id="rangeMobile" class="range-mobile" style="display:none">
        <div style="display:flex;flex-direction:column;gap:12px">
            <div style="display:flex;flex-direction:column;gap:6px">
                <label style="font-size:12px;font-weight:600;color:var(--text);display:flex;align-items:center;gap:6px">
                    <i class="fas fa-play-circle" style="color:var(--accent);font-size:11px"></i>
                    Início
                </label>
                <div style="display:flex;gap:8px;align-items:center">
                    <input type="text" id="rangeStartMobile" placeholder="0:00"
                        style="flex:1;padding:10px;border:2px solid var(--border);border-radius:8px;font-size:14px;text-align:center">
                    <button type="button" id="rangeStartDecrease"
                        style="width:40px;height:40px;border:2px solid var(--accent);background:#fff;color:var(--accent);border-radius:8px;cursor:pointer;font-weight:bold;font-size:24px;display:flex;align-items:center;justify-content:center;padding:0;line-height:1">
                        −
                    </button>
                    <button type="button" id="rangeStartIncrease"
                        style="width:40px;height:40px;border:2px solid var(--accent);background:var(--accent);color:#fff;border-radius:8px;cursor:pointer;font-weight:bold;font-size:24px;display:flex;align-items:center;justify-content:center;padding:0;line-height:1">
                        +
                    </button>
                </div>
            </div>

            <div style="display:flex;flex-direction:column;gap:6px">
                <label style="font-size:12px;font-weight:600;color:var(--text);display:flex;align-items:center;gap:6px">
                    <i class="fas fa-flag-checkered" style="color:var(--accent);font-size:11px"></i>
                    Fim
                </label>
                <div style="display:flex;gap:8px;align-items:center">
                    <input type="text" id="rangeEndMobile" placeholder="0:00"
                        style="flex:1;padding:10px;border:2px solid var(--border);border-radius:8px;font-size:14px;text-align:center">
                    <button type="button" id="rangeEndDecrease"
                        style="width:40px;height:40px;border:2px solid var(--accent);background:#fff;color:var(--accent);border-radius:8px;cursor:pointer;font-weight:bold;font-size:24px;display:flex;align-items:center;justify-content:center;padding:0;line-height:1">
                        −
                    </button>
                    <button type="button" id="rangeEndIncrease"
                        style="width:40px;height:40px;border:2px solid var(--accent);background:var(--accent);color:#fff;border-radius:8px;cursor:pointer;font-weight:bold;font-size:24px;display:flex;align-items:center;justify-content:center;padding:0;line-height:1">
                        +
                    </button>
                </div>
            </div>

            <div style="padding:10px;background:rgba(217,119,6,0.1);border-radius:8px;text-align:center">
                <span
                    style="font-size:12px;color:var(--text);display:flex;align-items:center;justify-content:center;gap:6px">
                    <i class="fas fa-stopwatch" style="color:var(--accent)"></i>
                    Duração: <strong id="rangeDurationMobile">0:00</strong>
                </span>
            </div>
        </div>
    </div>
    <!-- Mensagem de alerta discreta -->

    <!-- Campos ocultos para manter compatibilidade -->
    <input type="hidden" id="inicio" value="0s">
    <input type="hidden" id="fim" value="0s">


    <hr>

    <div style="margin-top:12px; display:flex; flex-direction:column; gap:6px">
        <label style="display:flex;align-items:center;gap:8px">
            <i class="fas fa-mobile-alt" style="color:#d97706;font-size:14px"></i>
            Formato para Redes Sociais
            <i class="fas fa-question-circle field-help" data-field="format"
                style="color:#d97706;cursor:pointer;font-size:14px" title="Ajuda"></i>
        </label>
        <select id="socialFormat" style="width:100%">
            <option value="9:16">Instagram Stories / Reels / TikTok (9:16 - 1080x1920)</option>
            <option value="1:1">Instagram Feed / Facebook / Twitter (1:1 - 1080x1080)</option>
            <option value="16:9">YouTube / Facebook / LinkedIn (16:9 - 1920x1080)</option>
            <option value="4:5">Instagram Feed Retrato (4:5 - 1080x1350)</option>
        </select>
    </div>

    <hr>


    <label style="margin-top:20px;display:flex;align-items:center;gap:8px">
        <i class="fas fa-phone" style="color:#d97706;font-size:14px"></i>
        Telefone (formato internacional)
        <i class="fas fa-question-circle field-help" data-field="phone"
            style="color:#d97706;cursor:pointer;font-size:14px" title="Ajuda"></i>
    </label>
    <div class="phone-group" id="phone-wrap-telefone"
        style="display:flex;align-items:center;gap:8px;padding:0;border:1px solid var(--border);background:var(--input-bg);border-radius:10px;overflow:visible;position:relative">
        <div style="position:relative;flex-shrink:0;z-index:10001">
            <button type="button" id="countrySelector-telefone"
                style="display:flex;align-items:center;gap:8px;border:none;padding:14px 12px;background:transparent;color:var(--text);cursor:pointer;transition:background 0.2s;position:relative;z-index:10001">
                <img id="countryFlag-telefone" src="{{ asset('images/flags/br.svg') }}" alt="br" width="24"
                    style="border-radius:3px;height:auto">
                <span id="countryCode-telefone" style="font-weight:600">+55</span>
                <i class="fas fa-chevron-down" style="font-size:12px;opacity:0.7"></i>
            </button>
            <div id="countryDropdown-telefone"
                style="position:absolute;top:calc(100% + 8px);left:0;width:320px;max-width:90vw;max-height:300px;overflow-y:auto;background:#ffffff;border:1px solid var(--border);border-radius:12px;box-shadow:0 8px 32px rgba(0,0,0,0.15);display:none;z-index:10002;margin-top:0">
                <input type="text" id="countrySearch-telefone" placeholder="Buscar país..."
                    style="width:100%;padding:12px 16px;border:none;border-bottom:1px solid var(--border);background:#ffffff;color:var(--text);outline:none;font-size:14px">
                <div id="countryList-telefone" style="max-height:250px;overflow-y:auto"></div>
            </div>
        </div>
        <input type="tel" id="telefone" value="(99) 99999-9999" placeholder="(99) 99999-9999"
            style="flex:1;border:none;outline:none;padding:14px 16px;background:transparent;color:var(--text);font-size:15px">
    </div>

    <div
        style="margin-top:16px;padding:12px;background:var(--input-bg);border:1px solid var(--border);border-radius:10px">
        <label style="font-weight:600;margin-bottom:4px;display:flex;align-items:center;gap:8px">
            <i class="fas fa-font" style="color:#d97706;font-size:14px"></i>
            Textos do vídeo
            <i class="fas fa-question-circle field-help" data-field="texts"
                style="color:#d97706;cursor:pointer;font-size:14px" title="Ajuda"></i>
        </label>
        <p style="font-size:11px;color:var(--muted);margin-top:0;margin-bottom:10px">Desmarque para ocultar
            textos caso você tenha preparado uma imagem estática contendo informações relevantes.</p>
        <div style="display:flex;flex-direction:column;gap:12px">
            <!-- 1. Texto de Chamada -->
            <div style="display:flex;flex-direction:column;gap:4px">
                <div style="display:flex;align-items:center;gap:10px">
                    <input type="checkbox" id="showHitText" checked
                        style="width:18px;height:18px;cursor:pointer;flex-shrink:0">
                    <input type="text" id="hitTextInput" value="Esse é o seu hit!" placeholder="Esse é o seu hit!"
                        style="flex:1;padding:8px 12px;border:1px solid var(--border);border-radius:6px;font-size:14px;background:#fff">
                </div>
                <div style="display:flex;align-items:center;gap:10px;margin-left:28px;margin-top:4px">
                    <span style="font-size:11px;color:var(--muted);min-width:70px">Fonte: <span
                            id="hitTextFontSizeValue">50</span>px</span>
                    <button type="button" class="btn-size-adjust" data-target="hitTextFontSize" data-action="decrease"
                        style="width:30px;height:30px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;color:#64748b;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all 0.2s"><i
                            class="fas fa-minus"></i></button>
                    <input type="range" id="hitTextFontSize" min="10" max="150" value="50"
                        style="flex:1;height:4px;cursor:pointer">
                    <button type="button" class="btn-size-adjust" data-target="hitTextFontSize" data-action="increase"
                        style="width:30px;height:30px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;color:#64748b;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all 0.2s"><i
                            class="fas fa-plus"></i></button>
                </div>
            </div>

            <!-- 2. Nome da Música -->
            <div style="display:flex;flex-direction:column;gap:4px">
                <div style="display:flex;align-items:center;gap:10px">
                    <input type="checkbox" id="showMusicName" checked
                        style="width:18px;height:18px;cursor:pointer;flex-shrink:0">
                    <input type="text" id="musicNameInput" placeholder="Nome da música (opcional)"
                        style="flex:1;padding:8px 12px;border:1px solid var(--border);border-radius:6px;font-size:14px;background:#fff">
                </div>
                <div style="display:flex;align-items:center;gap:10px;margin-left:28px;margin-top:4px">
                    <span style="font-size:11px;color:var(--muted);min-width:70px">Fonte: <span
                            id="musicNameFontSizeValue">70</span>px</span>
                    <button type="button" class="btn-size-adjust" data-target="musicNameFontSize" data-action="decrease"
                        style="width:30px;height:30px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;color:#64748b;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all 0.2s"><i
                            class="fas fa-minus"></i></button>
                    <input type="range" id="musicNameFontSize" min="10" max="200" value="70"
                        style="flex:1;height:4px;cursor:pointer">
                    <button type="button" class="btn-size-adjust" data-target="musicNameFontSize" data-action="increase"
                        style="width:30px;height:30px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;color:#64748b;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all 0.2s"><i
                            class="fas fa-plus"></i></button>
                </div>
            </div>

            <!-- 3. Telefone -->
            <div style="display:flex;flex-direction:column;gap:4px">
                <div style="display:flex;align-items:center;gap:10px">
                    <input type="checkbox" id="showPhoneText" checked
                        style="width:18px;height:18px;cursor:pointer;flex-shrink:0">
                    <input type="text" id="phoneTextPrefix" value="Chama no PV" placeholder="Chama no PV"
                        style="flex:1;padding:8px 12px;border:1px solid var(--border);border-radius:6px;font-size:14px;background:#fff">
                    <span style="color:var(--muted);font-size:12px;white-space:nowrap">+ telefone</span>
                </div>
                <div style="display:flex;align-items:center;gap:10px;margin-left:28px;margin-top:4px">
                    <span style="font-size:11px;color:var(--muted);min-width:70px">Fonte: <span
                            id="phoneFontSizeValue">50</span>px</span>
                    <button type="button" class="btn-size-adjust" data-target="phoneFontSize" data-action="decrease"
                        style="width:30px;height:30px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;color:#64748b;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all 0.2s"><i
                            class="fas fa-minus"></i></button>
                    <input type="range" id="phoneFontSize" min="10" max="150" value="50"
                        style="flex:1;height:4px;cursor:pointer">
                    <button type="button" class="btn-size-adjust" data-target="phoneFontSize" data-action="increase"
                        style="width:30px;height:30px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;color:#64748b;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all 0.2s"><i
                            class="fas fa-plus"></i></button>
                </div>
            </div>

            <!-- 4. Compositores -->
            <div style="display:flex;flex-direction:column;gap:4px">
                <div style="display:flex;align-items:center;gap:10px">
                    <input type="checkbox" id="showComposersText" checked
                        style="width:18px;height:18px;cursor:pointer;flex-shrink:0">
                    <input type="text" id="compositoresInput"
                        value="compositor1, compositor2, compositor3, compositor4, compositor5"
                        placeholder="Compositores (separados por vírgula)"
                        style="flex:1;padding:8px 12px;border:1px solid var(--border);border-radius:6px;font-size:14px;background:#fff">
                    <i class="fas fa-question-circle field-help" data-field="composers"
                        style="color:#d97706;cursor:pointer;font-size:14px" title="Ajuda"></i>
                </div>
                <div style="display:flex;align-items:center;gap:10px;margin-left:28px;margin-top:4px">
                    <span style="font-size:11px;color:var(--muted);min-width:70px">Fonte: <span
                            id="composersFontSizeValue">40</span>px</span>
                    <button type="button" class="btn-size-adjust" data-target="composersFontSize" data-action="decrease"
                        style="width:30px;height:30px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;color:#64748b;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all 0.2s"><i
                            class="fas fa-minus"></i></button>
                    <input type="range" id="composersFontSize" min="10" max="150" value="40"
                        style="flex:1;height:4px;cursor:pointer">
                    <button type="button" class="btn-size-adjust" data-target="composersFontSize" data-action="increase"
                        style="width:30px;height:30px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;color:#64748b;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all 0.2s"><i
                            class="fas fa-plus"></i></button>
                </div>
            </div>
        </div>
        <div
            style="display:flex;align-items:center;gap:10px;margin-top:12px;background:#f4edd5;padding:10px;border-radius:10px">
            <label for="textDisplayDuration"
                style="font-size:13px;color:var(--text);white-space:nowrap;display:flex;align-items:center;margin:0">
                <i class="fas fa-stopwatch" style="color:#d97706;margin-right:6px"></i>
                Tempo de visibilidade:
            </label>
            <input type="number" id="textDisplayDuration" value="5" min="0" max="1200" step="1"
                style="width:70px;padding:6px 10px;border:1px solid var(--border);border-radius:6px;font-size:14px;text-align:center;background:#fff">
            <span style="font-size:12px;color:var(--muted)">segundos (0 = permanente)</span>
        </div>
        <div
            style="font-size:11px;color:#92400e;margin-top:6px;padding:8px;background:#fef3c7;border-radius:6px;border-left:3px solid #f59e0b">
            <i class="fas fa-info-circle" style="margin-right:4px"></i>
            <strong>Nota:</strong> Este é o tempo que o texto fica <strong>totalmente visível</strong>.
            As animações de entrada (1s) e saída (1s) são adicionadas automaticamente.
            <br><small>Ex: 5s = 1s entrada + 5s visível + 1s saída = <strong>7s total</strong></small>
        </div>

        <div
            style="display:flex;align-items:center;gap:10px;margin-top:10px;background:#f4edd5;padding:10px;border-radius:10px">
            <label for="textEntryAnimation"
                style="font-size:13px;color:var(--text);white-space:nowrap;display:flex;align-items:center;margin:0">
                <i class="fas fa-sign-in-alt" style="color:#d97706;margin-right:6px"></i>
                Animação de Entrada:
            </label>
            <select id="textEntryAnimation"
                style="flex:1;padding:6px 10px;border:1px solid var(--border);border-radius:6px;font-size:14px;background:#fff;cursor:pointer">
                <option value="fadeIn">Fade In</option>
                <option value="slideFromLeft">Slide ← Esquerda</option>
                <option value="slideFromRight">Slide → Direita</option>
                <option value="slideFromTop">Slide ↑ Cima</option>
                <option value="slideFromBottom">Slide ↓ Baixo</option>
                <option value="zoomIn">Zoom In</option>
                <option value="zoomOut">Zoom Out (Grande)</option>
                <option value="rotateIn">Rotação Entrada</option>
                <option value="bounceIn">Bounce In</option>
                <option value="flipIn">Flip 3D</option>
                <option value="slideZoomLeft">Slide + Zoom ← Esquerda</option>
                <option value="slideZoomRight" selected>Slide + Zoom → Direita (Padrão)</option>
                <option value="slideZoomTop">Slide + Zoom ↑ Cima</option>
                <option value="slideZoomBottom">Slide + Zoom ↓ Baixo</option>
                <option value="spiralIn">Espiral Entrada</option>
                <option value="elasticIn">Elástico Entrada</option>
                <option value="swingIn">Balanço Entrada</option>
                <option value="rollIn">Rolagem Entrada</option>
                <option value="lightSpeedIn">Velocidade da Luz</option>
                <option value="typewriter">Máquina de Escrever</option>
            </select>
        </div>

        <div
            style="display:flex;align-items:center;gap:10px;margin-top:10px;background:#f4edd5;padding:10px;border-radius:10px">
            <label for="textExitAnimation"
                style="font-size:13px;color:var(--text);white-space:nowrap;display:flex;align-items:center;margin:0">
                <i class="fas fa-sign-out-alt" style="color:#d97706;margin-right:6px"></i>
                Animação de Saída:
            </label>
            <select id="textExitAnimation"
                style="flex:1;padding:6px 10px;border:1px solid var(--border);border-radius:6px;font-size:14px;background:#fff;cursor:pointer">
                <option value="fadeOut" selected>Fade Out (Padrão)</option>
                <option value="slideToLeft">Slide ← Esquerda</option>
                <option value="slideToRight">Slide → Direita</option>
                <option value="slideToTop">Slide ↑ Cima</option>
                <option value="slideToBottom">Slide ↓ Baixo</option>
                <option value="zoomOut">Zoom Out</option>
                <option value="zoomIn">Zoom In (Grande)</option>
                <option value="rotateOut">Rotação Saída</option>
                <option value="bounceOut">Bounce Out</option>
                <option value="flipOut">Flip 3D</option>
                <option value="slideZoomLeft">Slide + Zoom ← Esquerda</option>
                <option value="slideZoomRight">Slide + Zoom → Direita</option>
                <option value="slideZoomTop">Slide + Zoom ↑ Cima</option>
                <option value="slideZoomBottom">Slide + Zoom ↓ Baixo</option>
                <option value="spiralOut">Espiral Saída</option>
                <option value="elasticOut">Elástico Saída</option>
                <option value="swingOut">Balanço Saída</option>
                <option value="rollOut">Rolagem Saída</option>
                <option value="lightSpeedOut">Velocidade da Luz</option>
                <option value="dissolve">Dissolver</option>
            </select>
        </div>

        <div
            style="display:flex;align-items:center;gap:10px;margin-top:10px;background:#f4edd5;padding:10px;border-radius:10px">
            <label for="textFontFamily"
                style="font-size:13px;color:var(--text);white-space:nowrap;display:flex;align-items:center;margin:0">
                <i class="fas fa-text-height" style="color:#d97706;margin-right:6px"></i>
                Fonte dos textos:
            </label>
            <select id="textFontFamily"
                style="flex:1;padding:6px 10px;border:1px solid var(--border);border-radius:6px;font-size:14px;background:#fff;cursor:pointer">
                <optgroup label="Sans-serif Modernas">
                    <option value="Outfit" selected>Outfit (padrão)</option>
                    <option value="Roboto">Roboto</option>
                    <option value="Open Sans">Open Sans</option>
                    <option value="Montserrat">Montserrat</option>
                    <option value="Poppins">Poppins</option>
                    <option value="Lato">Lato</option>
                    <option value="Raleway">Raleway</option>
                    <option value="Nunito">Nunito</option>
                    <option value="Ubuntu">Ubuntu</option>
                    <option value="Rubik">Rubik</option>
                    <option value="Work Sans">Work Sans</option>
                    <option value="Quicksand">Quicksand</option>
                    <option value="Barlow">Barlow</option>
                    <option value="Exo 2">Exo 2</option>
                    <option value="Josefin Sans">Josefin Sans</option>
                    <option value="Cabin">Cabin</option>
                    <option value="Comfortaa">Comfortaa</option>
                </optgroup>
                <optgroup label="Display / Impacto">
                    <option value="Oswald">Oswald</option>
                    <option value="Bebas Neue">Bebas Neue</option>
                    <option value="Anton">Anton</option>
                    <option value="Archivo Black">Archivo Black</option>
                    <option value="Righteous">Righteous</option>
                    <option value="Russo One">Russo One</option>
                    <option value="Teko">Teko</option>
                    <option value="Fredoka One">Fredoka One</option>
                    <option value="Bangers">Bangers</option>
                    <option value="Permanent Marker">Permanent Marker</option>
                </optgroup>
                <optgroup label="Serifadas / Elegantes">
                    <option value="Playfair Display">Playfair Display</option>
                    <option value="Merriweather">Merriweather</option>
                    <option value="Abril Fatface">Abril Fatface</option>
                    <option value="Cinzel">Cinzel</option>
                    <option value="Bitter">Bitter</option>
                    <option value="PT Sans">PT Sans</option>
                    <option value="Georgia">Georgia</option>
                    <option value="Times New Roman">Times New Roman</option>
                </optgroup>
                <optgroup label="Cursivas / Decorativas">
                    <option value="Lobster">Lobster</option>
                    <option value="Pacifico">Pacifico</option>
                    <option value="Dancing Script">Dancing Script</option>
                </optgroup>
                <optgroup label="Sistema">
                    <option value="Arial">Arial</option>
                    <option value="Impact">Impact</option>
                    <option value="Comic Sans MS">Comic Sans MS</option>
                </optgroup>
            </select>
        </div>
    </div>

    <hr>

    <!-- Seção de Legendas (Relocated) -->
    <div class="template-section"
        style="margin-bottom:20px;padding:16px;background:#f0f9ff;border:1px solid rgba(59,130,246,0.1);border-radius:12px">
        <h4
            style="margin:0 0 12px 0;font-size:14px;font-weight:600;color:var(--text);display:flex;align-items:center;gap:8px">
            <i class="fas fa-closed-captioning" style="color:#3b82f6"></i>
            Legendas do Vídeo
        </h4>

        <div style="display:flex;gap:10px">
            <button id="templateGenerateCaptionsBtn" type="button"
                style="flex:1;padding:10px 16px;background:#10b981;color:#fff;border:none;border-radius:8px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;font-size:13px;font-weight:600;border:1px solid rgba(0,0,0,0.1)">
                <i class="fas fa-magic"></i> Gerar legenda
            </button>
            <button id="templateEditCaptionsBtn" type="button"
                style="flex:1;padding:10px 16px;background:#3b82f6;color:#fff;border:none;border-radius:8px;cursor:pointer;display:none;align-items:center;justify-content:center;gap:8px;font-size:13px;font-weight:600;border:1px solid rgba(0,0,0,0.1)">
                <i class="fas fa-edit"></i> Editar legendas
            </button>
        </div>

        <!-- v1.126: Botão de Alternância de Visibilidade das Legendas -->
        <button id="templateToggleCaptionsBtn" type="button"
            style="display:none;width:100%;margin-top:12px;padding:10px 16px;background:#f8fafc;color:#1e293b;border:1px solid #e2e8f0;border-radius:8px;font-weight:600;cursor:pointer;align-items:center;justify-content:center;gap:8px;font-size:13px;transition:all 0.2s">
            <i class="fas fa-eye-slash"></i> <span>Ocultar legenda</span>
        </button>
        <p style="margin:8px 0 8px 0;font-size:11px;color:#64748b;line-height:1.4">
            Aqui você vai poder gerar a legenda da sua música.
        </p>

        <!-- Novos Controles de Legenda -->
        <div id="templateCaptionControls"
            style="display:none;margin-top:16px;border-top:1px solid rgba(59,130,246,0.1);padding-top:16px">

            <!-- Modo de Exibição -->
            <div style="margin-bottom:16px">
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text);margin-bottom:8px">
                    Formato de Exibição
                </label>
                <div style="display:flex;gap:12px">
                    <label style="display:flex;align-items:center;gap:6px;font-size:12px;cursor:pointer">
                        <input type="radio" name="templateCaptionMode" value="phrase" checked
                            style="width:16px;height:16px">
                        <span>Por Frases</span>
                    </label>
                    <label style="display:flex;align-items:center;gap:6px;font-size:12px;cursor:pointer">
                        <input type="radio" name="templateCaptionMode" value="word" style="width:16px;height:16px">
                        <span>Por Palavras</span>
                    </label>
                </div>
            </div>

            <!-- Fonte e Estilo -->
            <div style="display:flex;gap:12px;margin-bottom:16px;flex-wrap:wrap">
                <div style="flex:2;min-width:150px">
                    <label
                        style="display:block;font-size:12px;font-weight:600;color:var(--text);margin-bottom:8px">Fonte</label>
                    <select id="templateCaptionFontFamily"
                        style="width:100%;padding:6px;border-radius:6px;border:1px solid #e2e8f0;font-size:12px">
                        <option value="Arial">Arial</option>
                        <option value="Roboto">Roboto (Google)</option>
                        <option value="Montserrat">Montserrat (Google)</option>
                        <option value="Inter">Inter (Google)</option>
                        <option value="Outfit">Outfit (Google)</option>
                        <option value="Bebas Neue">Bebas Neue (Google - Ideal p/ Caps)</option>
                        <option value="Oswald">Oswald (Google)</option>
                        <option value="Impact">Impact</option>
                        <option value="Verdana">Verdana</option>
                        <option value="Georgia">Georgia</option>
                    </select>
                </div>
                <div style="flex:1;min-width:80px">
                    <label
                        style="display:block;font-size:12px;font-weight:600;color:var(--text);margin-bottom:8px">Cor</label>
                    <input type="color" id="templateCaptionColor" value="#ffffff"
                        style="width:100%;height:32px;padding:2px;border-radius:6px;border:1px solid #e2e8f0;cursor:pointer">
                </div>
                <div style="display:flex;gap:12px">
                    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center">
                        <label
                            style="display:block;font-size:12px;font-weight:600;color:var(--text);margin-bottom:8px">Negrito</label>
                        <input type="checkbox" id="templateCaptionBold" checked
                            style="width:20px;height:20px;cursor:pointer">
                    </div>
                </div>
            </div>

            <!-- Controle de Caixa -->
            <div style="margin-bottom:16px">
                <label
                    style="display:block;font-size:12px;font-weight:600;color:var(--text);margin-bottom:8px">Formatação
                    de Texto</label>
                <div style="display:flex;gap:10px">
                    <select id="templateCaptionTextCase"
                        style="flex:1;padding:6px;border-radius:6px;border:1px solid #e2e8f0;font-size:12px">
                        <option value="normal">Normal (Como digitado)</option>
                        <option value="uppercase">TUDO EM MAIÚSCULO</option>
                        <option value="lowercase">tudo em minúsculo</option>
                    </select>
                </div>
            </div>

            <!-- Tamanho da Fonte -->
            <div style="margin-bottom:16px">
                <div style="display:flex;justify-content:space-between;margin-bottom:8px">
                    <label style="font-size:12px;font-weight:600;color:var(--text)">Tamanho da Fonte</label>
                    <span id="templateCaptionFontSizeValue"
                        style="font-size:12px;font-weight:700;color:#3b82f6">35</span>
                </div>
                <div style="display:flex;align-items:center;gap:12px">
                    <button type="button" class="btn-size-adjust" data-target="templateCaptionFontSize"
                        data-action="decrease"
                        style="width:36px;height:36px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#64748b;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all 0.2s">
                        <i class="fas fa-minus"></i>
                    </button>
                    <input type="range" id="templateCaptionFontSize" min="15" max="150" value="70"
                        style="flex:1;cursor:pointer">
                    <button type="button" class="btn-size-adjust" data-target="templateCaptionFontSize"
                        data-action="increase"
                        style="width:36px;height:36px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#64748b;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all 0.2s">
                        <i class="fas fa-plus"></i>
                    </button>
                </div>
            </div>

            <!-- Instrução de Posicionamento Vertical -->
            <div style="padding:12px;background:rgba(59,130,246,0.05);border-left:3px solid #3b82f6;border-radius:6px">
                <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
                    <i class="fas fa-arrows-alt-v" style="color:#3b82f6;font-size:14px"></i>
                    <span style="font-size:12px;font-weight:600;color:var(--text)">Posicionamento
                        Vertical</span>
                </div>
                <p style="margin:0;font-size:11px;color:#475569;line-height:1.4">
                    Arraste a legenda para cima ou para baixo no preview para ajustar a altura.
                </p>
            </div>
        </div>
    </div>

    <!-- Seção Logo (Relocated) -->
    <div class="template-section"
        style="margin-bottom:20px;padding:16px;background:#faf9f7;border:1px solid rgba(217,119,6,0.1);border-radius:12px">
        <h4
            style="margin:0 0 12px 0;font-size:14px;font-weight:600;color:var(--text);display:flex;align-items:center;gap:8px">
            <i class="fas fa-image" style="color:#d97706"></i>
            Logo do Vídeo
        </h4>
        <input type="file" id="templateLogoInput" accept="image/*"
            style="width:100%;padding:10px;border:2px dashed #d97706;border-radius:8px;cursor:pointer;font-size:13px">
        <div id="templateLogoPreview" style="display:none;margin-top:12px;text-align:center">
            <img id="templateLogoImg" src="" alt="Logo Preview"
                style="max-width:150px;max-height:150px;border-radius:8px;box-shadow:0 2px 8px rgba(0,0,0,0.1)">
            <div style="margin-top:8px;display:flex;gap:8px;justify-content:center;align-items:center">
                <button type="button" id="templateLogoRemove"
                    style="padding:4px 12px;background:#ef4444;color:#fff;border:none;border-radius:6px;font-size:12px;cursor:pointer">
                    <i class="fas fa-trash"></i> Remover
                </button>
            </div>


            <!-- Controles Avançados de Logo -->
            <div id="templateLogoControls" style="margin-top:16px;text-align:left">

                <!-- Instrução de Arrastar e Soltar -->
                <div
                    style="margin-bottom:16px;padding:12px;background:rgba(217,119,6,0.1);border-left:3px solid #d97706;border-radius:6px">
                    <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
                        <i class="fas fa-hand-pointer" style="color:#d97706;font-size:14px"></i>
                        <span style="font-size:12px;font-weight:600;color:var(--text)">Posicionamento</span>
                    </div>
                    <p style="margin:0;font-size:11px;color:#856404;line-height:1.4">
                        Arraste e solte a logo no preview para posicioná-la onde desejar
                    </p>
                </div>

                <!-- Tamanho -->
                <div style="margin-bottom:12px">
                    <label style="display:block;margin-bottom:6px;font-size:12px;font-weight:600;color:var(--text)">
                        <i class="fas fa-expand-arrows-alt" style="color:#d97706;margin-right:4px"></i>
                        Tamanho
                    </label>
                    <div style="display:flex;align-items:center;gap:8px">
                        <input type="range" id="templateLogoSize" min="5" max="60" value="10" step="1"
                            style="flex:1;cursor:pointer">
                        <span id="templateLogoSizeValue"
                            style="min-width:40px;text-align:right;font-size:12px;font-weight:600;color:#d97706">10%</span>
                    </div>
                </div>

                <!-- Arredondamento -->
                <div style="margin-bottom:12px">
                    <label style="display:block;margin-bottom:6px;font-size:12px;font-weight:600;color:var(--text)">
                        <i class="fas fa-circle-notch" style="color:#d97706;margin-right:4px"></i>
                        Arredondamento
                    </label>
                    <div style="display:flex;align-items:center;gap:8px">
                        <input type="range" id="templateLogoBorderRadius" min="0" max="50" value="0" step="1"
                            style="flex:1;cursor:pointer">
                        <span id="templateLogoBorderRadiusValue"
                            style="min-width:40px;text-align:right;font-size:12px;font-weight:600;color:#d97706">0%</span>
                    </div>
                </div>

                <!-- Opacidade -->
                <div style="margin-bottom:12px">
                    <label style="display:block;margin-bottom:6px;font-size:12px;font-weight:600;color:var(--text)">
                        <i class="fas fa-adjust" style="color:#d97706;margin-right:4px"></i>
                        Opacidade
                    </label>
                    <div style="display:flex;align-items:center;gap:8px">
                        <input type="range" id="templateLogoOpacity" min="0" max="100" value="95" step="1"
                            style="flex:1;cursor:pointer">
                        <span id="templateLogoOpacityValue"
                            style="min-width:40px;text-align:right;font-size:12px;font-weight:600;color:#d97706">95%</span>
                    </div>
                    <div style="display:flex; gap:12px; margin-bottom:12px">
                        <div style="flex:1">
                            <label
                                style="display:block;margin-bottom:6px;font-size:12px;font-weight:600;color:var(--text)">
                                <i class="fas fa-sign-in-alt" style="color:#d97706;margin-right:4px"></i>
                                Animação Entrada
                            </label>
                            <select id="templateLogoEntryAnimation"
                                style="width:100%;padding:8px;border:1px solid #d1d5db;border-radius:6px;font-size:12px">
                                <option value="none">Nenhuma</option>
                                <option value="fade">Esmaecer (Fade)</option>
                                <option value="zoom">Zoom</option>
                                <option value="slide_up">Deslizar ↑</option>
                                <option value="slide_down">Deslizar ↓</option>
                            </select>
                        </div>
                    </div>

                    <div style="margin-bottom:12px">
                        <label
                            style="display:flex;align-items:center;gap:8px;font-size:12px;cursor:pointer;font-weight:600;color:var(--text)">
                            <input type="checkbox" id="templateLogoSmoothMove" style="width:18px;height:18px">
                            <i class="fas fa-water" style="color:#d97706"></i>
                            Animar suavemente (Ondas)
                        </label>
                    </div>

                    <!-- v5.80: Intensidade da Logo -->
                    <div id="templateLogoSmoothIntensityContainer" style="margin-bottom:12px; display:none">
                        <div style="display:flex; justify-content:space-between; margin-bottom:6px">
                            <label style="font-size:11px; font-weight:600; color:#64748b">Intensidade do
                                Balanço</label>
                            <span id="templateLogoSmoothIntensityValue"
                                style="font-size:11px; font-weight:700; color:#d97706">1.0</span>
                        </div>
                        <div style="display:flex; align-items:center; gap:8px">
                            <input type="range" id="templateLogoSmoothIntensity" min="0.1" max="5.0" value="1.0"
                                step="0.1" style="flex:1; cursor:pointer">
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- Seção do Mostrador de Progresso (Waveform) (Relocated) -->
    <div class="template-section"
        style="margin-bottom:20px; padding:16px; background:#faf9f7; border:1px solid rgba(217,119,6,0.1); border-radius:12px">
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:16px">
            <h4
                style="font-size:14px; font-weight:600; color:var(--text); margin:0; display:flex; align-items:center; gap:8px">
                <i class="fas fa-wave-square" style="color:#d97706"></i>
                Mostrador de Progresso (Waveform)
            </h4>
            <label
                style="display:flex; align-items:center; gap:10px; cursor:pointer; background: #fff; padding: 6px 12px; border-radius: 8px; border: 1px solid #e2e8f0">
                <input type="checkbox" id="templateWaveformEnabled" style="width:18px; height:18px; cursor:pointer">
                <span style="font-size:12px; font-weight:600; color:var(--text)">Exibir</span>
            </label>
        </div>

        <div id="templateWaveformControls" style="display:none">
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px">
                <div>
                    <label style="display:block; font-size:11px; font-weight:600; color:#64748b; margin-bottom:6px">
                        Cor do Progresso:
                    </label>
                    <input type="color" id="templateWaveformColorPrimary" value="#ffffff"
                        style="width:100%; height:32px; border:1px solid #d1d5db; border-radius:6px; cursor:pointer; padding:2px">
                </div>
                <div>
                    <label style="display:block; font-size:11px; font-weight:600; color:#64748b; margin-bottom:6px">
                        Cor de Fundo:
                    </label>
                    <input type="color" id="templateWaveformColorSecondary" value="#ffffff40"
                        style="width:100%; height:32px; border:1px solid #d1d5db; border-radius:6px; cursor:pointer; padding:2px">
                </div>
            </div>

            <div style="margin-top:12px">
                <label style="display:block; font-size:11px; font-weight:600; color:#64748b; margin-bottom:6px">
                    Estilo do Mostrador:
                </label>
                <select id="templateWaveformStyle"
                    style="width:100%; padding:8px; border:1px solid #d1d5db; border-radius:6px; font-size:12px; cursor:pointer">
                    <option value="bars" selected>📊 Barras (Padrão)</option>
                    <option value="thin">➖ Linhas Finas</option>
                    <option value="dots">🟢 Bolhas (Dots)</option>
                    <option value="wave">〰️ Onda (Wave)</option>
                </select>
            </div>
            <p style="font-size:11px; color:#94a3b8; margin-top:8px; font-style:italic">
                * Arraste verticalmente no preview para posicionar.
            </p>
        </div>
    </div>

    <hr>

    <div style="margin-top:10px;display:none">
        <label><i class="fas fa-closed-captioning" style="color:var(--accent);margin-right:6px"></i>Legendas
            Automáticas</label>
        <div style="display:flex;align-items:center;gap:10px;margin-top:8px">
            <input type="checkbox" id="enableAutoSubtitles" style="width:18px;height:18px;cursor:pointer;flex-shrink:0">
            <span style="font-size:14px;color:var(--text)">Ativar reconhecimento de fala</span>
        </div>
        <div id="subtitlesStatus"
            style="display:none;margin-top:8px;padding:10px;background:#f8f5f0;border-radius:8px;font-size:12px">
            <div style="display:flex;align-items:center;gap:8px">
                <i class="fas fa-microphone" style="color:var(--accent)"></i>
                <span id="subtitlesStatusText">Aguardando...</span>
            </div>
        </div>
        <p style="font-size:11px;color:var(--muted);margin-top:8px;margin-bottom:0">
            <i class="fas fa-info-circle"></i>
            <strong>Para arquivos de áudio:</strong> Usa inteligência artificial para transcrever automaticamente.
            <strong>Para microfone:</strong> Usa reconhecimento de voz em tempo real.
        </p>
    </div>

    <hr>

    <hr>

    <div style="margin-top:10px">
        <label style="display:flex;align-items:center;gap:8px">
            <i class="fas fa-palette" style="color:#d97706;font-size:14px"></i>
            Formato de Exibição:
            <i class="fas fa-question-circle field-help" data-field="background"
                style="color:#d97706;cursor:pointer;font-size:14px" title="Ajuda"></i>
        </label>

        <!-- Tabs para tipo de fundo - estilo de abas reais -->
        <div id="backgroundTabsWrapper" style="margin-top:8px;margin-bottom:0">
            <div id="backgroundTypeTabs" style="display:flex;gap:4px;align-items:flex-end">
                <button type="button" class="bg-type-tab active" data-value="image"
                    style="padding:10px 18px;border:none;background:#ffffff;color:#333;font-weight:600;cursor:pointer;transition:all 0.2s;font-size:13px;border-radius:8px 8px 0 0;box-shadow:0 -2px 4px rgba(0,0,0,0.05);position:relative;z-index:2;border:1px solid #e0e0e0;border-bottom:1px solid #ffffff">
                    <i class="fas fa-images" style="margin-right:6px;color:#d97706"></i>Só Imagens
                </button>
                <button type="button" class="bg-type-tab" data-value="video_with_captions"
                    style="padding:10px 18px;border:none;background:#e8e4d9;color:#666;font-weight:500;cursor:pointer;transition:all 0.2s;font-size:13px;border-radius:8px 8px 0 0;position:relative;z-index:1;border:1px solid #d5d1c4;border-bottom:none">
                    <i class="fas fa-closed-captioning" style="margin-right:6px;color:#888"></i>Com Legendas
                </button>
                <button type="button" class="bg-type-tab" data-value="templates"
                    style="padding:10px 18px;border:none;background:#e8e4d9;color:#666;font-weight:500;cursor:pointer;transition:all 0.2s;font-size:13px;border-radius:8px 8px 0 0;position:relative;z-index:1;border:1px solid #d5d1c4;border-bottom:none">
                    <i class="fas fa-magic" style="margin-right:6px;color:#888"></i>Templates + Legendas
                </button>
            </div>
            <!-- Área de conteúdo abaixo das abas -->
            <!-- Inputs hidden para manter compatibilidade -->
            <input type="radio" name="backgroundType" value="image" checked style="display:none">
            <input type="radio" name="backgroundType" value="video_with_captions" style="display:none">
            <input type="radio" name="backgroundType" value="templates" style="display:none">
        </div>



        <!-- CONTAINER: SÓ IMAGENS -->
        <div id="backgroundImagesOnlyContainer"
            style="display:block;margin-top:-1px;padding:16px;background:#ffffff;border:1px solid #e0e0e0;border-radius:0 8px 8px 8px">

            <!-- 1. Upload de Imagens -->
            <div
                style="display:flex;justify-content:space-between;align-items:flex-start;gap:20px;flex-wrap:wrap;margin-bottom:12px">
                <div style="flex:1;min-width:200px">
                    <label style="display:flex;align-items:center;gap:8px">
                        <i class="fas fa-images" style="color:#d97706;font-size:14px"></i>
                        Imagens de fundo
                    </label>
                    <input type="file" id="backgroundFile" accept="image/*" multiple style="margin-top:8px">
                </div>
            </div>

            <!-- 2. Carrossel de Imagens (imagesPreviewContainer) -->
            <div id="imagesPreviewContainer" style="display:none;margin-top:12px;margin-bottom:20px">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
                    <span style="font-size:13px;font-weight:600"><span id="imagesCount">0</span> imagem(ns)
                        selecionada(s)</span>
                    <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px">
                        <input type="checkbox" id="randomTransitions" style="width:16px;height:16px;cursor:pointer">
                        <i class="fas fa-random" style="color:#d97706;font-size:12px"></i>
                        <span>Transições aleatórias</span>
                    </label>
                </div>
                <div id="imagesList"></div>
            </div>

            <!-- 3. Selecionar trecho do áudio (tab-range-container) -->
            <div class="tab-range-container"
                style="width:100%;margin-top:0px;padding:16px;background:#faf9f7;border:1px solid rgba(217,119,6,0.1);border-radius:12px">
                <div id="rangeCaptionsWrapper"
                    style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
                    <label
                        style="display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600;color:var(--text)">
                        <i class="fas fa-cut" style="color:#d97706;font-size:14px"></i>
                        Selecionar trecho do áudio
                        <i class="fas fa-question-circle field-help" data-field="audio-trim"
                            style="color:#d97706;cursor:pointer;font-size:12px" title="Ajuda"></i>
                    </label>
                    <div style="display:flex;gap:12px">
                        <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px">
                            <input type="checkbox" class="tab-fadein" checked
                                style="width:16px;height:16px;cursor:pointer">
                            <span>Fade-in</span>
                        </label>
                        <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px">
                            <input type="checkbox" class="tab-fadeout" checked
                                style="width:16px;height:16px;cursor:pointer">
                            <span>Fade-out</span>
                        </label>
                    </div>
                </div>
                <div class="range-desktop">
                    <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:8px;color:#666">
                        <div style="display:flex;align-items:center;gap:4px">
                            <i class="fas fa-play-circle" style="color:#d97706;font-size:10px"></i>
                            Início: <strong class="rs-display-start">0:00</strong>
                        </div>
                        <div style="display:flex;align-items:center;gap:4px">
                            <i class="fas fa-stopwatch" style="color:#d97706;font-size:10px"></i>
                            Duração: <strong class="rs-display-duration">0:00</strong>
                        </div>
                        <div style="display:flex;align-items:center;gap:4px">
                            <i class="fas fa-flag-checkered" style="color:#666;font-size:10px"></i>
                            Fim: <strong class="rs-display-end">0:00</strong>
                        </div>
                    </div>
                    <div class="range-wrap-compact">
                        <input type="range" class="rs-start" min="0" max="100" step="0.01" value="0">
                        <input type="range" class="rs-end" min="0" max="100" step="0.01" value="100">
                    </div>
                </div>
            </div>

            <!-- 4. Info Box -->
            <div
                style="margin-top:12px;margin-bottom:12px;padding:10px 12px;background:rgba(217,119,6,0.1);border-left:3px solid rgba(217,119,6,0.5);border-radius:6px;font-size:11px;color:#856404">
                <i class="fas fa-info-circle" style="margin-right:6px"></i>
                Ao alterar a duração do trecho, a duração das imagens na timeline será recalculada
                automaticamente. A duração de cada imagem pode ser ajustada na timeline abaixo. Transições de
                2 segundos.
            </div>

            <!-- 5. Timeline de Duração (Movida para dentro da aba Só Imagens) -->
            <div id="imagesTimelineContainer"
                style="display:none;margin-top:20px;padding:16px;background:#f8f5f0;border:1px solid #e0e0e0;border-radius:12px">
                <!-- Versão Desktop: Timeline Visual -->
                <div id="timelineDesktop" class="timeline-desktop">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
                        <label style="font-size:14px;font-weight:600;color:var(--text);margin:0">
                            <i class="fas fa-clock" style="color:#d97706;margin-right:6px"></i>
                            Timeline de Duração
                        </label>
                        <span id="totalDurationDisplay"
                            style="font-size:12px;color:var(--muted);font-weight:600">0:00</span>
                    </div>
                    <div id="imagesTimeline"
                        style="position:relative;width:100%;height:80px;background:#fff;border-radius:8px;overflow:visible;border:2px solid var(--border);cursor:pointer;touch-action:none">
                        <!-- Timeline será renderizada dinamicamente via JavaScript -->
                    </div>
                    <div id="timelineMarkers"
                        style="display:flex;justify-content:space-between;margin-top:8px;font-size:10px;color:var(--muted)">
                        <!-- Marcadores de tempo serão adicionados dinamicamente -->
                    </div>
                </div>

                <!-- Versão Mobile: Lista Vertical com Inputs -->
                <div id="timelineMobile" class="timeline-mobile" style="display:none">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
                        <label style="font-size:14px;font-weight:600;color:var(--text);margin:0">
                            <i class="fas fa-clock" style="color:#d97706;margin-right:6px"></i>
                            Duração das Imagens
                        </label>
                        <span id="totalDurationMobile"
                            style="font-size:12px;color:var(--muted);font-weight:600">0:00</span>
                    </div>
                    <div id="timelineMobileList" style="display:flex;flex-direction:column;gap:10px">
                        <!-- Lista será renderizada dinamicamente via JavaScript -->
                    </div>
                </div>
                <p style="font-size:11px;color:var(--muted);margin-top:12px;margin-bottom:0">
                    <i class="fas fa-info-circle"></i> Arraste as bordas das imagens na timeline para ajustar a
                    duração. Transições de 2 segundos.
                </p>
            </div>
        </div>

        <!-- CONTAINER: COM LEGENDAS -->
        <div id="backgroundCaptionsContainer"
            style="display:none;margin-top:-1px;padding:16px;background:#ffffff;border:1px solid #e0e0e0;border-radius:0 8px 8px 8px">
            <div
                style="display:flex;justify-content:space-between;align-items:flex-start;gap:20px;flex-wrap:wrap;margin-bottom:12px">
                <div style="flex:1;min-width:200px">
                    <label style="display:flex;align-items:center;gap:8px">
                        <i class="fas fa-closed-captioning" style="color:#d97706;font-size:14px"></i>
                        Edição de Cenas e Legendas
                    </label>
                    <div style="display:flex;gap:10px;margin-top:8px">
                        <button id="generateCaptionsBtn" type="button"
                            style="padding:10px 16px;background:#10b981;color:#fff;border:none;border-radius:8px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;font-size:13px;font-weight:500;border:1px solid rgba(0,0,0,0.1);display:none">
                            <i class="fas fa-magic"></i> Gerar legenda
                        </button>
                        <button id="viewCaptionsBtn" type="button"
                            style="padding:10px 16px;background:#3b82f6;color:#fff;border:none;border-radius:8px;cursor:pointer;display:none;align-items:center;justify-content:center;gap:8px;font-size:13px;font-weight:500;border:1px solid rgba(0,0,0,0.1)">
                            <i class="fas fa-list-alt"></i> Ver Legendas
                        </button>
                        <button id="expandBtn"
                            onclick="event.preventDefault(); event.stopPropagation(); toggleFullpageEditor()"
                            type="button"
                            style="padding:10px 16px;background:#d97706;border:none;border-radius:8px;cursor:pointer;font-size:13px;color:#ffffff;display:flex;align-items:center;gap:8px;font-weight:500">
                            <i class="fas fa-expand"></i> Editor Full
                        </button>
                    </div>
                </div>

            </div>

            <!-- Empty State Message -->
            <div id="captionsEmptyState"
                style="padding:40px;text-align:center;color:#6b7280;display:flex;flex-direction:column;align-items:center;gap:12px">
                <i class="fas fa-closed-captioning" style="font-size:48px;opacity:0.3;margin-bottom:8px"></i>
                <p style="font-size:16px;font-weight:normal;margin:0;padding:30px">Nenhuma legenda encontrada</p>
                <p style="font-size:13px;opacity:0.8;margin:0;max-width:320px;padding:30px">
                    Importe o áudio e clique em <strong style="color:#10b981"><i class="fas fa-magic"></i>
                        Gerar
                        legenda</strong> para processar e criar as cenas automaticamente.
                </p>
            </div>

            <!-- Content Wrapper (Hidden Initially) -->
            <div id="captionsContentWrapper" style="display:none">
                <!-- Range específico para Com Legendas (Oculto inicialmente para evitar uso sem legendas) -->
                <div class="tab-range-container" id="rangeCaptionsContainer"
                    style="display:none;width:100%;margin-top:20px;padding:16px;background:#faf9f7;border:1px solid rgba(217,119,6,0.1);border-radius:12px">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
                        <label
                            style="display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600;color:var(--text)">
                            <i class="fas fa-cut" style="color:#d97706;font-size:14px"></i>
                            Selecionar trecho do áudio
                            <i class="fas fa-question-circle field-help" data-field="audio-trim"
                                style="color:#d97706;cursor:pointer;font-size:12px" title="Ajuda"></i>
                        </label>
                        <div style="display:flex;gap:12px">
                            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px">
                                <input type="checkbox" class="tab-fadein" checked
                                    style="width:16px;height:16px;cursor:pointer">
                                <span>Fade-in</span>
                            </label>
                            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px">
                                <input type="checkbox" class="tab-fadeout" checked
                                    style="width:16px;height:16px;cursor:pointer">
                                <span>Fade-out</span>
                            </label>
                        </div>
                    </div>
                    <div class="range-desktop">
                        <div
                            style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:8px;color:#666">
                            <div style="display:flex;align-items:center;gap:4px">
                                <i class="fas fa-play-circle" style="color:#d97706;font-size:10px"></i>
                                Início: <strong class="rs-display-start">0:00</strong>
                            </div>
                            <div style="display:flex;align-items:center;gap:4px">
                                <i class="fas fa-stopwatch" style="color:#d97706;font-size:10px"></i>
                                Duração: <strong class="rs-display-duration">0:00</strong>
                            </div>
                            <div style="display:flex;align-items:center;gap:4px">
                                <i class="fas fa-flag-checkered" style="color:#666;font-size:10px"></i>
                                Fim: <strong class="rs-display-end">0:00</strong>
                            </div>
                        </div>
                        <div class="range-wrap-compact">
                            <input type="range" class="rs-start" min="0" max="100" step="0.01" value="0">
                            <input type="range" class="rs-end" min="0" max="100" step="0.01" value="100">
                        </div>
                    </div>
                </div>
                <div
                    style="margin-top:12px;padding:10px 12px;background:rgba(217,119,6,0.1);border-left:3px solid rgba(217,119,6,0.5);border-radius:6px;font-size:11px;color:#856404">
                    <i class="fas fa-info-circle" style="margin-right:6px"></i>
                    Ao alterar a duração do trecho as cenas corresponderam exatamente ao trecho selecionado;
                </div>
                <div id="captionsPreviewContainer" style="display:none;margin-top:12px">
                    <!-- O mesmo imagesList será usado ou um específico para legendas -->
                    <div id="captionsList"></div>
                </div>
            </div> <!-- End Content Wrapper -->
        </div><!-- End Background Captions Container -->


        <!-- Container da Aba Templates + Legendas -->
        <div id="backgroundTemplatesContainer"
            style="display:none;margin-top:-1px;padding:16px;background:#ffffff;border:1px solid #e0e0e0;border-radius:0 8px 8px 8px">

            <!-- Controle de Trecho do Áudio (v4.30: Centralizado fora das seções) -->
            <div class="tab-range-container" id="rangeTemplatesContainer"
                style="width:100%;margin-bottom:20px;padding:16px;background:#faf9f7;border:1px solid rgba(217,119,6,0.1);border-radius:12px">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
                    <label
                        style="display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600;color:var(--text)">
                        <i class="fas fa-cut" style="color:#d97706;font-size:14px"></i>
                        Selecionar trecho do áudio
                        <i class="fas fa-question-circle field-help" data-field="audio-trim"
                            style="color:#d97706;cursor:pointer;font-size:12px" title="Ajuda"></i>
                    </label>
                    <div style="display:flex;gap:12px">
                        <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px">
                            <input type="checkbox" class="tab-fadein" checked
                                style="width:16px;height:16px;cursor:pointer">
                            <span>Fade-in</span>
                        </label>
                        <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px">
                            <input type="checkbox" class="tab-fadeout" checked
                                style="width:16px;height:16px;cursor:pointer">
                            <span>Fade-out</span>
                        </label>
                    </div>
                </div>
                <div class="range-desktop">
                    <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:8px;color:#666">
                        <div style="display:flex;align-items:center;gap:4px">
                            <i class="fas fa-play-circle" style="color:#d97706;font-size:10px"></i>
                            Início: <strong class="rs-display-start">0:00</strong>
                        </div>
                        <div style="display:flex;align-items:center;gap:4px">
                            <i class="fas fa-stopwatch" style="color:#d97706;font-size:10px"></i>
                            Duração: <strong class="rs-display-duration">0:00</strong>
                        </div>
                        <div style="display:flex;align-items:center;gap:4px">
                            <i class="fas fa-flag-checkered" style="color:#666;font-size:10px"></i>
                            Fim: <strong class="rs-display-end">0:00</strong>
                        </div>
                    </div>
                    <div class="range-wrap-compact">
                        <input type="range" class="rs-start" min="0" max="100" step="0.01" value="0">
                        <input type="range" class="rs-end" min="0" max="100" step="0.01" value="100">
                    </div>
                </div>
            </div>

            <!-- Seção Animação de Fundo -->
            <div class="template-section"
                style="margin-bottom:20px;padding:16px;background:#faf9f7;border:1px solid rgba(217,119,6,0.1);border-radius:12px">
                <h4
                    style="margin:0 0 12px 0;font-size:14px;font-weight:600;color:var(--text);display:flex;align-items:center;gap:8px">
                    <i class="fas fa-image" style="color:#d97706"></i>
                    Fundo do Vídeo
                </h4>

                <!-- Seleção de Tipo de Fundo (v1.150) -->
                <div
                    style="margin-bottom:16px; display:flex; gap:16px; border-bottom:1px solid rgba(0,0,0,0.05); padding-bottom:12px">
                    <label style="display:none; align-items:center; gap:8px; font-size:13px; cursor:pointer; margin:0">
                        <input type="radio" name="templateBgType" value="animation" style="width:18px; height:18px">
                        <span>Animação de Fundo</span>
                    </label>
                    <label style="display:flex; align-items:center; gap:8px; font-size:13px; cursor:pointer; margin:0">
                        <input type="radio" name="templateBgType" value="static" checked
                            style="width:18px; height:18px">
                        <span>Fundo Estático (Imagem)</span>
                    </label>
                    <label style="display:flex; align-items:center; gap:8px; font-size:13px; cursor:pointer; margin:0">
                        <input type="radio" name="templateBgType" value="color" style="width:18px; height:18px">
                        <span>Cor Sólida</span>
                    </label>
                </div>

                <!-- Interface para Animação (Oculta) -->
                <div id="templateBgAnimationControls" style="display:none">
                    <label style="display:block; font-size:12px; font-weight:600; color:#64748b; margin-bottom:8px">
                        Escolha o efeito:
                    </label>
                    <select id="templateAnimationSelect"
                        style="width:100%;padding:10px;border:1px solid #d1d5db;border-radius:8px;font-size:13px;cursor:pointer">
                        <option value="liquid_blobs" selected>🌊 Blobs Líquidos</option>
                        <option value="cosmic_voyage">🌌 Viagem Cósmica</option>
                        <option value="overlapping_waves">〰️ Ondas Sobrepostas</option>
                        <option value="equalizer_bars">📊 Barras de Equalizador</option>
                    </select>

                    <!-- Container de Parâmetros Dinâmicos -->
                    <div id="templateParamsContainer" style="margin-top:16px">
                        <!-- Parâmetros serão gerados dinamicamente via JavaScript -->
                    </div>
                </div>

                <!-- Interface para Cor Sólida -->
                <div id="templateBgColorControls" style="display:none">
                    <label style="display:block; font-size:12px; font-weight:600; color:#64748b; margin-bottom:8px">
                        Escolha a cor:
                    </label>
                    <input type="color" id="templateBgColorInput" value="#0b1220"
                        style="width:100%;height:45px;border:1px solid #d1d5db;border-radius:8px;cursor:pointer;padding:4px">
                </div>

                <!-- Interface para Fundo Estático (Aberto por padrão) -->
                <div id="templateBgStaticControls" style="display:block">
                    <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px">
                        <label style="font-size:12px; font-weight:600; color:#64748b; margin:0">
                            Escolha um fundo pronto:
                        </label>
                        <div style="display:flex; align-items:center; gap:8px">
                            <span style="font-size:11px; font-weight:600; color:#64748b">Cor de Fundo da
                                Arte:</span>
                            <input type="color" id="templateBgCanvasColor" value="#0b1220"
                                style="width:28px; height:28px; border:1px solid #d1d5db; border-radius:4px; cursor:pointer; padding:2px">
                        </div>
                    </div>
                    <div class="template-gallery"
                        style="display:grid; grid-template-columns: repeat(5, 1fr); gap:8px; margin-bottom:16px">
                        @php
                            $templateFiles = glob(public_path('images/hitmaker/templates/backmusic*.jpg'));
                            if ($templateFiles) {
                                sort($templateFiles, SORT_NATURAL);
                            } else {
                                $templateFiles = [];
                            }
                        @endphp
                        @foreach($templateFiles as $file)
                            @php $filename = basename($file); @endphp
                            <div class="gallery-item" data-url="{{ asset('images/hitmaker/templates/' . $filename) }}"
                                style="aspect-ratio: 9/16; background: #eee; border-radius: 4px; overflow: hidden; cursor: pointer; border: 2px solid transparent; transition: all 0.2s">
                                <img src="{{ asset('images/hitmaker/templates/' . $filename) }}"
                                    style="width: 100%; height: 100%; object-fit: cover">
                            </div>
                        @endforeach
                    </div>

                    <label style="display:block; font-size:12px; font-weight:600; color:#64748b; margin-bottom:8px">
                        Ou envie sua própria imagem:
                    </label>
                    <div style="display:flex; flex-direction:column; gap:12px">
                        <input type="file" id="templateBgStaticInput" accept="image/*"
                            style="width:100%;padding:10px;border:2px dashed #d97706;border-radius:10px;cursor:pointer;font-size:13px">

                        <div id="templateBgStaticPreview"
                            style="display:none; text-align:center; position:relative; margin-top: 10px">
                            <img id="templateBgStaticImg" src="" alt="Background Preview"
                                style="max-width:100%; max-height:150px; border-radius:8px; box-shadow:0 4px 12px rgba(0,0,0,0.1)">
                            <div style="margin-top:8px;display:flex;justify-content:center">
                                <button type="button" id="templateBgStaticRemove"
                                    style="padding:4px 12px;background:#ef4444;color:#fff;border:none;border-radius:6px;font-size:12px;cursor:pointer">
                                    <i class="fas fa-trash"></i> Remover
                                </button>
                            </div>
                        </div>

                        <!-- v5.25: Escala do Fundo -->
                        <div id="templateBgScaleContainer" style="margin-top:12px; display:none">
                            <div style="display:flex; justify-content:space-between; margin-bottom:8px">
                                <label style="font-size:12px; font-weight:600; color:#64748b">Escala do
                                    Fundo</label>
                                <span id="templateBgStaticScaleValue"
                                    style="font-size:12px; font-weight:700; color:#d97706">110%</span>
                            </div>
                            <div style="display:flex; align-items:center; gap:12px">
                                <input type="range" id="templateBgStaticScale" min="100" max="300" value="110" step="5"
                                    style="flex:1; cursor:pointer">
                                <button type="button" class="btn-size-adjust" id="resetBgScale" title="Resetar Escala"
                                    style="width:28px; height:28px; border-radius:6px; border:1px solid #cbd5e1; background:#fff; color:#64748b; cursor:pointer; display:flex; align-items:center; justify-content:center; transition:all 0.2s">
                                    <i class="fas fa-undo" style="font-size: 10px"></i>
                                </button>
                            </div>
                        </div>

                        <!-- v1.171: Ajustes de Imagem (Exposure, Contrast, etc.) -->
                        <div style="margin-top:16px; padding-top:16px; border-top:1px solid rgba(0,0,0,0.05)">
                            <label
                                style="display:block;margin-bottom:12px;font-size:12px;font-weight:600;color:var(--text)">
                                <i class="fas fa-sliders-h" style="color:#d97706;margin-right:4px"></i>
                                Ajustes de Imagem
                            </label>

                            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px">
                                <!-- Exposure -->
                                <div>
                                    <div style="display:flex; justify-content:space-between; margin-bottom:4px">
                                        <span
                                            style="font-size:10px; font-weight:600; color:#64748b; text-transform:uppercase">Exposure</span>
                                        <span id="templateBgExposureValue"
                                            style="font-size:10px; font-weight:700; color:#d97706">0</span>
                                    </div>
                                    <input type="range" id="templateBgExposure" min="-100" max="100" value="0" step="1"
                                        style="width:100%; cursor:pointer; height:4px">
                                </div>

                                <!-- Contrast -->
                                <div>
                                    <div style="display:flex; justify-content:space-between; margin-bottom:4px">
                                        <span
                                            style="font-size:10px; font-weight:600; color:#64748b; text-transform:uppercase">Contrast</span>
                                        <span id="templateBgContrastValue"
                                            style="font-size:10px; font-weight:700; color:#d97706">0</span>
                                    </div>
                                    <input type="range" id="templateBgContrast" min="-100" max="100" value="0" step="1"
                                        style="width:100%; cursor:pointer; height:4px">
                                </div>

                                <!-- Saturation -->
                                <div>
                                    <div style="display:flex; justify-content:space-between; margin-bottom:4px">
                                        <span
                                            style="font-size:10px; font-weight:600; color:#64748b; text-transform:uppercase">Saturation</span>
                                        <span id="templateBgSaturationValue"
                                            style="font-size:10px; font-weight:700; color:#d97706">0</span>
                                    </div>
                                    <input type="range" id="templateBgSaturation" min="-100" max="100" value="0"
                                        step="1" style="width:100%; cursor:pointer; height:4px">
                                </div>

                                <!-- Temperature -->
                                <div>
                                    <div style="display:flex; justify-content:space-between; margin-bottom:4px">
                                        <span
                                            style="font-size:10px; font-weight:600; color:#64748b; text-transform:uppercase">Temperature</span>
                                        <span id="templateBgTempValue"
                                            style="font-size:10px; font-weight:700; color:#d97706">0</span>
                                    </div>
                                    <input type="range" id="templateBgTemp" min="-100" max="100" value="0" step="1"
                                        style="width:100%; cursor:pointer; height:4px">
                                </div>

                                <!-- Tint -->
                                <div>
                                    <div style="display:flex; justify-content:space-between; margin-bottom:4px">
                                        <span
                                            style="font-size:10px; font-weight:600; color:#64748b; text-transform:uppercase">Tint</span>
                                        <span id="templateBgTintValue"
                                            style="font-size:10px; font-weight:700; color:#d97706">0</span>
                                    </div>
                                    <input type="range" id="templateBgTint" min="-100" max="100" value="0" step="1"
                                        style="width:100%; cursor:pointer; height:4px">
                                </div>

                                <!-- Highlights -->
                                <div>
                                    <div style="display:flex; justify-content:space-between; margin-bottom:4px">
                                        <span
                                            style="font-size:10px; font-weight:600; color:#64748b; text-transform:uppercase">Highlights</span>
                                        <span id="templateBgHighlightsValue"
                                            style="font-size:10px; font-weight:700; color:#d97706">0</span>
                                    </div>
                                    <input type="range" id="templateBgHighlights" min="-100" max="100" value="0"
                                        step="1" style="width:100%; cursor:pointer; height:4px">
                                </div>

                                <!-- Shadows -->
                                <div style="grid-column: span 2">
                                    <div style="display:flex; justify-content:space-between; margin-bottom:4px">
                                        <span
                                            style="font-size:10px; font-weight:600; color:#64748b; text-transform:uppercase">Shadows</span>
                                        <span id="templateBgShadowsValue"
                                            style="font-size:10px; font-weight:700; color:#d97706">0</span>
                                    </div>
                                    <input type="range" id="templateBgShadows" min="-100" max="100" value="0" step="1"
                                        style="width:100%; cursor:pointer; height:4px">
                                </div>
                            </div>

                            <button type="button" id="resetBgAdjusts"
                                style="width:100%; padding:6px; background:#f1f5f9; border:1px solid #cbd5e1; border-radius:6px; font-size:10px; font-weight:700; color:#64748b; cursor:pointer; margin-top:12px; text-transform:uppercase; transition:all 0.2s">
                                <i class="fas fa-undo" style="font-size:9px"></i> Resetar Filtros
                            </button>
                        </div>

                        <!-- v5.60: Animações do Fundo (Movido para seção correta) -->
                        <div style="margin-top:16px; padding-top:16px; border-top:1px solid rgba(0,0,0,0.05)">
                            <div style="display:flex; gap:12px; margin-bottom:12px">
                                <div style="flex:1">
                                    <label
                                        style="display:block;margin-bottom:6px;font-size:12px;font-weight:600;color:var(--text)">
                                        <i class="fas fa-sign-in-alt" style="color:#d97706;margin-right:4px"></i>
                                        Animação Entrada
                                    </label>
                                    <select id="templateBgEntryAnimation"
                                        style="width:100%;padding:8px;border:1px solid #d1d5db;border-radius:6px;font-size:12px">
                                        <option value="none">Nenhuma</option>
                                        <option value="fade">Esmaecer (Fade)</option>
                                        <option value="zoom">Zoom</option>
                                    </select>
                                </div>
                            </div>
                            <div style="margin-bottom:0">
                                <label
                                    style="display:flex;align-items:center;gap:8px;font-size:12px;cursor:pointer;font-weight:600;color:var(--text)">
                                    <input type="checkbox" id="templateBgSmoothMove" style="width:18px;height:18px">
                                    <i class="fas fa-water" style="color:#d97706"></i>
                                    Animar suavemente (Ondas)
                                </label>
                            </div>

                            <!-- v5.80: Intensidade do Fundo -->
                            <div id="templateBgSmoothIntensityContainer" style="margin-bottom:0; display:none">
                                <div style="display:flex; justify-content:space-between; margin-bottom:6px">
                                    <label style="font-size:11px; font-weight:600; color:#64748b">Intensidade do
                                        Balanço</label>
                                    <span id="templateBgSmoothIntensityValue"
                                        style="font-size:11px; font-weight:700; color:#d97706">1.0</span>
                                </div>
                                <div style="display:flex; align-items:center; gap:8px">
                                    <input type="range" id="templateBgSmoothIntensity" min="0.1" max="5.0" value="1.0"
                                        step="0.1" style="flex:1; cursor:pointer">
                                </div>
                            </div>
                        </div>

                        <p style="margin:8px 0 0; font-size:11px; color:#64748b; line-height:1.4">
                            <i class="fas fa-info-circle"></i> Recomendado: 1080x1920 (9:16). <br>
                            <strong>Dica:</strong> Use o slider para zoom e arraste no preview para posicionar.
                        </p>
                    </div>
                </div>
            </div>


            <!-- Dica de Legenda Removida -->
        </div>
    </div>

    <div style="margin-top: 24px; padding-top: 20px; border-top: 1px dashed #ffdfa5;">
        <div style="display:flex; gap:12px; align-items:center; justify-content:center">
            <button id="btnExportConfig" type="button"
                style="flex: 1; max-width: 200px; padding: 16px; font-size: 14px; font-weight: 600; display: flex; align-items: center; justify-content: center; gap: 8px; border-radius: 12px; background: #fff; border: 1px solid #d1d5db; color: #374151; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
                <i class="fas fa-save" style="font-size: 16px; color: #6366f1;"></i>
                Salvar
            </button>
            <button id="startBtn" disabled
                style="flex: 2; max-width: 300px; padding: 16px 32px; font-size: 18px; display: flex; align-items: center; justify-content: center; gap: 12px; border-radius: 12px; background: linear-gradient(135deg, #d97706 0%, #f59e0b 100%); color: #fff; box-shadow: 0 10px 20px rgba(217, 119, 6, 0.25);">
                <i class="fas fa-film" style="font-size: 20px;"></i>
                Gerar Vídeo
            </button>
        </div>
    </div>
</div>