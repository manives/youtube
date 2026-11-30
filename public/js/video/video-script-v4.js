/**
 * Sistema de Tour Interativo - Compositor.top
 * Guia passo a passo para novos usuários
 */


// Garantir que backgroundImages esteja disponível
(function () {
  'use strict';
  try {
    if (typeof window.backgroundImages === 'undefined') {
      window.backgroundImages = [];
    }
    if (typeof window.images === 'undefined') {
      window.images = window.backgroundImages;
    }
  } catch (e) {
    window.backgroundImages = window.backgroundImages || [];
    window.images = window.backgroundImages;
  }
})();

// Usar window.backgroundImages diretamente ao invés de criar variável global
// (evita conflito com declaração let em video.blade.php)
// Referências a backgroundImages dentro do IIFE usarão window.backgroundImages

(function () {
  'use strict';

  // Verificar se Shepherd está disponível
  function waitForShepherd(callback, maxAttempts = 50) {
    let attempts = 0;
    const checkInterval = setInterval(() => {
      attempts++;
      if (typeof Shepherd !== 'undefined' && Shepherd.Tour) {
        clearInterval(checkInterval);
        callback();
      } else if (attempts >= maxAttempts) {
        clearInterval(checkInterval);
      }
    }, 100);
  }

  // Função auxiliar para detectar se é dispositivo móvel
  function isMobile() {
    return window.innerWidth <= 1024;
  }

  // Inicializar tour (botão foi removido, mas tour ainda é necessário para ícones de ajuda)
  function initializeTour() {
    // Não precisa mais verificar o botão, pois ele foi removido
    // O tour será inicializado apenas para os ícones de ajuda funcionarem


    // Verificar se o tour já foi completado
    const tourCompleted = localStorage.getItem('video-tour-completed');

    waitForShepherd(() => {

      let tour = null;

      // Função para remover backdrop do Shepherd
      function removeShepherdBackdrop() {
        // Remover overlays do Shepherd (vários seletores possíveis)
        const shepherdOverlays = document.querySelectorAll(
          '.shepherd-modal-overlay-container, ' +
          '.shepherd-modal-overlay, ' +
          '.shepherd-overlay, ' +
          '[class*="shepherd"][class*="overlay"], ' +
          '[class*="shepherd"][class*="backdrop"], ' +
          '[id*="shepherd"][id*="overlay"], ' +
          'div[data-shepherd-step], ' +
          '.shepherd-element[data-shepherd-step]'
        );
        shepherdOverlays.forEach(overlay => {
          overlay.remove();
        });

        // Limpar classes do body se necessário
        document.body.classList.remove('shepherd-active', 'shepherd-enabled');
        document.body.style.overflow = '';
        document.body.style.paddingRight = '';

        // Forçar remoção de qualquer elemento com z-index alto que possa ser o overlay
        const allOverlays = document.querySelectorAll('[class*="overlay"], [class*="backdrop"]');
        allOverlays.forEach(element => {
          const zIndex = window.getComputedStyle(element).zIndex;
          if (zIndex && parseInt(zIndex) > 1000) {
            const isShepherd = element.className.includes('shepherd') ||
              element.id.includes('shepherd') ||
              element.getAttribute('data-shepherd') !== null;
            if (isShepherd) {
              element.remove();
            }
          }
        });

        // Tentar destruir o tour se ainda existir
        if (tour && typeof tour.destroy === 'function') {
          try {
            tour.destroy();
          } catch (e) {
          }
        }

      }

      // Função para criar o tour
      function createTour() {
        if (tour) {
          try {
            if (typeof tour.destroy === 'function') {
              tour.destroy();
            }
          } catch (e) {
          }
          removeShepherdBackdrop();
        }

        tour = new Shepherd.Tour({
          useModalOverlay: true,
          defaultStepOptions: {
            cancelIcon: {
              enabled: true
            },
            classes: 'shepherd-theme-custom',
            scrollTo: true
          }
        });

        // Garantir que o tour existe e tem os métodos necessários
        if (!tour || typeof tour.addStep !== 'function') {
          return null;
        }

        // Passo 0: Tela de boas-vindas (centralizada via CSS)
        tour.addStep({
          id: 'welcome',
          title: '<i class="fas fa-film" style="margin-right: 10px; font-size: 24px; color: #333;"></i> Bem-vindo',
          text: '<p style="color: #333; margin: 0; font-size: 16px; line-height: 1.6; text-align: center;">Este tour vai te mostrar como usar todas as funcionalidades para criar vídeos profissionais para suas redes sociais.</p>',
          attachTo: false,
          showCancelLink: false,
          buttons: [
            {
              text: 'Pular Tour',
              classes: 'shepherd-button-secondary',
              action: function () {
                localStorage.setItem('video-tour-completed', 'true');
                if (tour && typeof tour.cancel === 'function') {
                  tour.cancel();
                }
              }
            },
            {
              text: 'Começar',
              action: function () {
                if (tour && typeof tour.next === 'function') {
                  tour.next();
                }
              }
            }
          ],
          beforeHidePromise: function () {
            // Garantir que o modal suma ao sair
            return Promise.resolve();
          },
          canClickTarget: false,
          classes: 'shepherd-welcome-step',
          scrollTo: false,
          popperOptions: {
            modifiers: [
              {
                name: 'computeStyles',
                options: {
                  adaptive: false,
                  gpuAcceleration: false
                }
              },
              {
                name: 'offset',
                options: {
                  offset: [0, 0]
                }
              },
              {
                name: 'preventOverflow',
                enabled: false
              },
              {
                name: 'flip',
                enabled: false
              }
            ],
            placement: 'top',
            strategy: 'fixed'
          }
        });

        // Passo 1: Upload de áudio
        tour.addStep({
          id: 'audio-upload',
          title: '<i class="fas fa-music" style="color: #d97706; margin-right: 8px;"></i> Arquivo de áudio',
          text: function () {
            const imgSrc = isMobile()
              ? 'images/tutoriais/hitmaker/v1/arquivo_audio.png'
              : 'images/tutoriais/hitmaker/v1/arquivo_audio.png';

            const mobileNote = isMobile()
              ? '<br><br>Na <b>versão mobile</b> você poderá utilizar o microfone para efetuar <b>gravações</b> diretamente na ferramenta.'
              : '<br><br><b>Dica:</b> No seu smartphone, você também pode gravar áudio diretamente pelo microfone.';

            return `<div style="text-align:center; margin-bottom:15px;">
                      <img src="${imgSrc}" style="max-width:100%; border-radius:8px;">
                      <p style="font-size: 13px; color: #666; font-style: italic; margin-top: 5px; margin-bottom: 0;">Seletor de arquivos para enviar o áudio principal da sua música.</p>
                    </div>` +
              `<p>Comece fazendo o <b>upload</b> do seu arquivo de áudio. Clique no botão "Escolher arquivo" para selecionar um arquivo <b>MP3</b>, <b>WAV</b> ou outro formato de áudio.${mobileNote}</p>`;
          },
          attachTo: {
            element: '#audio',
            on: isMobile() ? 'bottom' : 'right'
          },
          buttons: [
            {
              text: 'Anterior',
              action: function () {
                if (tour && typeof tour.back === 'function') {
                  tour.back();
                }
              }
            },
            {
              text: 'Próximo',
              action: function () {
                if (tour && typeof tour.next === 'function') {
                  tour.next();
                }
              }
            }
          ]
        });

        // Passo 2: Selecionar trecho do áudio
        tour.addStep({
          id: 'audio-trim',
          title: '<i class="fas fa-cut" style="color: #d97706; margin-right: 8px;"></i> Selecionar trecho do áudio',
          text: function () {
            const mainImg = isMobile()
              ? 'images/tutoriais/hitmaker/v1/mobile_selecao_trecho_audio.png'
              : 'images/tutoriais/hitmaker/v1/desktop_selecao_trecho_audio.png';

            const detailImg = 'images/tutoriais/hitmaker/v1/fadeIn_fadeOut.png';

            return `<div style="text-align:center; margin-bottom:15px;">
                      <img src="${mainImg}" style="max-width:100%; border-radius:8px; margin-bottom: 5px;">
                      <p style="font-size: 13px; color: #666; font-style: italic; margin-top: 0; margin-bottom: 10px;">Interface de seleção do trecho e visualização da onda sonora.</p>
                      <img src="${detailImg}" style="max-width:80%; border-radius:8px; margin-bottom: 5px;">
                      <p style="font-size: 13px; color: #666; font-style: italic; margin-top: 0; margin-bottom: 0;">Controles de Fade para suavizar o início e o fim do áudio.</p>
                    </div>` +
              `<p>Após o <b>upload</b>, você pode selecionar um <b>trecho específico</b> do áudio.<br><br>O <b>FadeIn</b> suaviza o volume inicial e o <b>FadeOut</b> suaviza o final do vídeo.</p>`;
          },
          attachTo: {
            element: '#audioTrimContainer',
            on: isMobile() ? 'bottom' : 'left'
          },
          buttons: [
            {
              text: 'Anterior',
              action: function () {
                if (tour && typeof tour.back === 'function') {
                  tour.back();
                }
              }
            },
            {
              text: 'Próximo',
              action: function () {
                if (tour && typeof tour.next === 'function') {
                  tour.next();
                }
              }
            }
          ],
          beforeHidePromise: function () {
            // Limpar visibilidade ao sair do step (independente de como saiu)
            const audioInput = document.getElementById('audio');
            const hasAudio = audioInput && audioInput.files && audioInput.files.length > 0;

            if (!hasAudio) {
              const container = document.getElementById('audioTrimContainer');
              if (container) {
                container.style.display = 'none';
              }
            }
            return Promise.resolve();
          },
          beforeShowPromise: function () {
            // Mostrar o campo temporariamente para o tour
            const container = document.getElementById('audioTrimContainer');
            if (container) {
              // Forçar exibição do campo
              container.style.display = 'block';
              container.style.visibility = 'visible';
              container.style.opacity = '1';

              // Aguardar um pouco para garantir que o elemento está visível e renderizado
              return new Promise((resolve, reject) => {
                try {
                  setTimeout(() => {
                    try {
                      // Verificar se o elemento está realmente visível
                      const rect = container.getBoundingClientRect();
                      if (rect.height === 0 || rect.width === 0) {
                        // Se ainda não estiver visível, forçar novamente
                        container.style.display = 'block';
                        container.style.visibility = 'visible';
                        container.style.opacity = '1';
                        container.style.height = 'auto';
                      }

                      // Scroll suave para o elemento se necessário
                      if (container && container.scrollIntoView) {
                        container.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }

                      resolve();
                    } catch (e) {
                      resolve(); // Resolver mesmo com erro para não bloquear o tour
                    }
                  }, 400);
                } catch (e) {
                  resolve(); // Resolver mesmo com erro
                }
              });
            }
            return Promise.resolve();
          }
        });

        // Passo 3: Formato do vídeo
        tour.addStep({
          id: 'video-format',
          title: '<i class="fas fa-mobile-alt" style="color: #d97706; margin-right: 8px;"></i> Formato para Redes Sociais',
          text: function () {
            const imgSrc = 'images/tutoriais/hitmaker/v1/formato_redes_sociais.png';
            return `<div style="text-align:center; margin-bottom:15px;">
                      <img src="${imgSrc}" style="max-width:100%; border-radius:8px;">
                      <p style="font-size: 13px; color: #666; font-style: italic; margin-top: 5px; margin-bottom: 0;">Opções predefinidas para os formatos das redes sociais mais populares.</p>
                    </div>` +
              `<p>Escolha o <b>formato do vídeo</b> de acordo com a rede social onde você vai postar. <b>Instagram Stories</b>, <b>TikTok</b> e <b>Reels</b> usam formato <b>vertical (9:16)</b>.</p>`;
          },
          attachTo: {
            element: '#socialFormat',
            on: isMobile() ? 'bottom' : 'right'
          },
          buttons: [
            {
              text: 'Anterior',
              action: function () {
                if (tour && typeof tour.back === 'function') {
                  tour.back();
                }
              }
            },
            {
              text: 'Próximo',
              action: function () {
                if (tour && typeof tour.next === 'function') {
                  tour.next();
                }
              }
            }
          ]
        });

        // Passo 4: Compositores
        tour.addStep({
          id: 'composers',
          title: '<i class="fas fa-users" style="color: #d97706; margin-right: 8px;"></i> Compositores (separados por vírgula)',
          text: function () {
            const imgSrc = 'images/tutoriais/hitmaker/v1/compositores.png';
            return `<div style="text-align:center; margin-bottom:15px;">
                      <img src="${imgSrc}" style="max-width:100%; border-radius:8px;">
                      <p style="font-size: 13px; color: #666; font-style: italic; margin-top: 5px; margin-bottom: 0;">Campo para inserir os nomes dos compositores que aparecerão no vídeo.</p>
                    </div>` +
              `<p>Digite os nomes dos <b>compositores</b> separados por <b>vírgula</b>. Estes nomes aparecerão no vídeo.</p>`;
          },
          attachTo: {
            element: '#compositores',
            on: isMobile() ? 'bottom' : 'right'
          },
          buttons: [
            {
              text: 'Anterior',
              action: function () {
                if (tour && typeof tour.back === 'function') {
                  tour.back();
                }
              }
            },
            {
              text: 'Próximo',
              action: function () {
                if (tour && typeof tour.next === 'function') {
                  tour.next();
                }
              }
            }
          ]
        });

        // Passo 5: Telefone
        tour.addStep({
          id: 'phone',
          title: '<i class="fas fa-phone" style="color: #d97706; margin-right: 8px;"></i> Telefone (formato internacional)',
          text: function () {
            const imgSrc = 'images/tutoriais/hitmaker/v1/telefone.png';
            return `<div style="text-align:center; margin-bottom:15px;">
                      <img src="${imgSrc}" style="max-width:100%; border-radius:8px;">
                      <p style="font-size: 13px; color: #666; font-style: italic; margin-top: 5px; margin-bottom: 0;">Seletor de código de país e campo para seu número de WhatsApp.</p>
                    </div>` +
              `<p>Digite seu <b>telefone</b> no <b>formato internacional</b>. Este número aparecerá no vídeo para contato.</p>`;
          },
          attachTo: {
            element: '#phone-wrap-telefone',
            on: isMobile() ? 'bottom' : 'right'
          },
          buttons: [
            {
              text: 'Anterior',
              action: function () {
                if (tour && typeof tour.back === 'function') {
                  tour.back();
                }
              }
            },
            {
              text: 'Próximo',
              action: function () {
                if (tour && typeof tour.next === 'function') {
                  tour.next();
                }
              }
            }
          ]
        });

        // Passo 6: Textos do vídeo
        tour.addStep({
          id: 'texts',
          title: '<i class="fas fa-font" style="color: #d97706; margin-right: 8px;"></i> Textos do vídeo',
          text: function () {
            const imgSrc = 'images/tutoriais/hitmaker/v1/textos_dos_videos.png';
            return `<div style="text-align:center; margin-bottom:15px;">
                      <img src="${imgSrc}" style="max-width:100%; border-radius:8px;">
                      <p style="font-size: 13px; color: #666; font-style: italic; margin-top: 5px; margin-bottom: 0;">Personalize os textos que flutuam sobre o vídeo durante a exibição.</p>
                    </div>` +
              `<p>Configure os <b>textos</b> que aparecerão no vídeo. Você pode <b>marcar</b> ou <b>desmarcar</b> cada texto e <b>personalizar</b> as mensagens.</p>`;
          },
          attachTo: {
            element: '#showHitText',
            on: isMobile() ? 'bottom' : 'right'
          },
          buttons: [
            {
              text: 'Anterior',
              action: function () {
                if (tour && typeof tour.back === 'function') {
                  tour.back();
                }
              }
            },
            {
              text: 'Próximo',
              action: function () {
                if (tour && typeof tour.next === 'function') {
                  tour.next();
                }
              }
            }
          ]
        });

        // Passo 7: Fundo do vídeo (Tipo)
        tour.addStep({
          id: 'background',
          title: '<i class="fas fa-palette" style="color: #d97706; margin-right: 8px;"></i> Fundo do vídeo',
          text: function () {
            const imgSrc = 'images/tutoriais/hitmaker/v1/cor_fundo_background.png';
            return `<div style="text-align:center; margin-bottom:15px;">
                      <img src="${imgSrc}" style="max-width:100%; border-radius:8px;">
                      <p style="font-size: 13px; color: #666; font-style: italic; margin-top: 5px; margin-bottom: 0;">Seletor de cores sólidas para usar como fundo do seu vídeo.</p>
                    </div>` +
              `<p>Escolha o <b>fundo do vídeo</b>: uma <b>cor sólida</b> ou uma <b>imagem</b>.</p>`;
          },
          attachTo: {
            element: 'input[name="backgroundType"]',
            on: isMobile() ? 'bottom' : 'right'
          },
          buttons: [
            {
              text: 'Anterior',
              action: function () {
                if (tour && typeof tour.back === 'function') {
                  tour.back();
                }
              }
            },
            {
              text: 'Próximo',
              action: function () {
                if (tour && typeof tour.next === 'function') {
                  tour.next();
                }
              }
            }
          ]
        });

        // Passo 7.1: Upload de múltiplas imagens
        tour.addStep({
          id: 'background-images',
          title: '<i class="fas fa-images" style="color: #d97706; margin-right: 8px;"></i> Múltiplas Imagens',
          text: function () {
            const imgSrc = isMobile()
              ? 'images/tutoriais/hitmaker/v1/navegar_entre_as_imagens.png'
              : 'images/tutoriais/hitmaker/v1/desktop_editor_imagens_adicionadas.png';

            return `<div style="text-align:center; margin-bottom:15px;">
                      <img src="${imgSrc}" style="max-width:100%; border-radius:8px;">
                      <p style="font-size: 13px; color: #666; font-style: italic; margin-top: 5px; margin-bottom: 0;">Área de gerenciamento e navegação entre múltiplas imagens adicionadas.</p>
                    </div>` +
              `<p>Você pode fazer upload de <b>múltiplas imagens</b> para criar um vídeo dinâmico. Use as setas para <b>navegar</b> entre elas.</p>`;
          },
          attachTo: {
            element: '#backgroundFile',
            on: isMobile() ? 'bottom' : 'right'
          },
          buttons: [
            {
              text: 'Anterior',
              action: function () {
                if (tour && typeof tour.back === 'function') {
                  tour.back();
                }
              }
            },
            {
              text: 'Próximo',
              action: function () {
                if (tour && typeof tour.next === 'function') {
                  tour.next();
                }
              }
            }
          ]
        });

        // Passo 7.2: Timeline e Duração
        tour.addStep({
          id: 'timeline',
          title: '<i class="fas fa-clock" style="color: #d97706; margin-right: 8px;"></i> Timeline e Duração',
          text: function () {
            const imgSrc = isMobile()
              ? 'images/tutoriais/hitmaker/v1/mobile_timeline_duracao.png'
              : 'images/tutoriais/hitmaker/v1/desktop_timeline_duracao.png';

            const detailImg = isMobile()
              ? 'images/tutoriais/hitmaker/v1/indice_de_ordenacao_imagem.png'
              : 'images/tutoriais/hitmaker/v1/desktop_ajuste_duracao_imagem.png';

            return `<div style="text-align:center; margin-bottom:15px;">
                      <img src="${imgSrc}" style="max-width:100%; border-radius:8px; margin-bottom: 5px;">
                      <p style="font-size: 13px; color: #666; font-style: italic; margin-top: 0; margin-bottom: 10px;">Timeline visual para organizar a ordem e duração das suas imagens.</p>
                      <img src="${detailImg}" style="max-width:80%; border-radius:8px; margin-bottom: 5px;">
                      <p style="font-size: 13px; color: #666; font-style: italic; margin-top: 0; margin-bottom: 0;">Controles de precisão para definir o tempo exato de cada cena.</p>
                    </div>` +
              `<p>Ajuste o <b>tempo de exibição</b> de cada imagem. No desktop, arraste as bordas. No mobile, use os botões de ajuste.</p>`;
          },
          attachTo: {
            element: '#imagesTimelineContainer',
            on: 'top'
          },
          buttons: [
            {
              text: 'Anterior',
              action: function () {
                if (tour && typeof tour.back === 'function') {
                  tour.back();
                }
              }
            },
            {
              text: 'Próximo',
              action: function () {
                if (tour && typeof tour.next === 'function') {
                  tour.next();
                }
              }
            }
          ]
        });

        // Passo 7.3: Recursos Extras
        tour.addStep({
          id: 'background-extras',
          title: '<i class="fas fa-magic" style="color: #d97706; margin-right: 8px;"></i> Recursos Extras',
          text: function () {
            const transImg = 'images/tutoriais/hitmaker/v1/transicoes_aleatorias.png';
            const removeImg = 'images/tutoriais/hitmaker/v1/botao_remover_imagem.png';

            return `<div style="text-align:center; margin-bottom:15px;">
                      <div style="display:flex; gap:10px; justify-content:center; margin-bottom: 5px;">
                        <img src="${transImg}" style="max-width:45%; border-radius:8px;">
                        <img src="${removeImg}" style="max-width:45%; border-radius:8px;">
                      </div>
                      <p style="font-size: 13px; color: #666; font-style: italic; margin-top: 0; margin-bottom: 0;">Ative transições automáticas ou remova imagens para refinar seu vídeo.</p>
                    </div>` +
              `<p>Ative <b>transições aleatórias</b> para dar movimento e use o ícone de lixeira para <b>remover</b> imagens.</p>`;
          },
          attachTo: {
            element: '#imagesPreviewContainer',
            on: 'top'
          },
          buttons: [
            {
              text: 'Anterior',
              action: function () {
                if (tour && typeof tour.back === 'function') {
                  tour.back();
                }
              }
            },
            {
              text: 'Próximo',
              action: function () {
                if (tour && typeof tour.next === 'function') {
                  tour.next();
                }
              }
            }
          ]
        });

        // Passo 8: Gerar vídeo
        tour.addStep({
          id: 'generate',
          title: '<i class="fas fa-film" style="color: #d97706; margin-right: 8px;"></i> Gerar Vídeo',
          text: function () {
            const imgSrc = 'images/tutoriais/hitmaker/v1/gerar_video.png';

            return `<div style="text-align:center; margin-bottom:15px;">
                      <img src="${imgSrc}" style="max-width:100%; border-radius:8px;">
                      <p style="font-size: 13px; color: #666; font-style: italic; margin-top: 5px; margin-bottom: 0;">Botão final para processar e exportar sua criação pronta para as redes.</p>
                    </div>` +
              `<p>Tudo pronto? Clique em "<b>Gerar Vídeo</b>". O processo levará apenas alguns <b>segundos</b>.</p>`;
          },
          attachTo: {
            element: '#startBtn',
            on: isMobile() ? 'top' : 'right'
          },
          buttons: [
            {
              text: 'Anterior',
              action: function () {
                if (tour && typeof tour.back === 'function') {
                  tour.back();
                }
              }
            },
            {
              text: 'Próximo',
              action: function () {
                if (tour && typeof tour.next === 'function') {
                  tour.next();
                }
              }
            }
          ]
        });

        // Passo 9: Resultado e Download
        tour.addStep({
          id: 'finish',
          title: '<i class="fas fa-check-circle" style="color: #d97706; margin-right: 8px;"></i> Resultado Final',
          text: function () {
            const mainImg = isMobile()
              ? 'images/tutoriais/hitmaker/v1/mobile_geracao_video_download.png'
              : 'images/tutoriais/hitmaker/v1/desktop_geracao_video_download.png';

            const actionImg = isMobile()
              ? 'images/tutoriais/hitmaker/v1/mobile_baixar_video.png'
              : 'images/tutoriais/hitmaker/v1/desktop_baixar_video.png';

            const tipImg = isMobile()
              ? 'images/tutoriais/hitmaker/v1/mobile_pesquisar_conversores.png'
              : 'images/tutoriais/hitmaker/v1/desktop_pesquisar_conversores.png';

            const newVideoImg = isMobile()
              ? 'images/tutoriais/hitmaker/v1/mobile_gerar_novo_video.png'
              : 'images/tutoriais/hitmaker/v1/desktop_gerar_novo_video.png';

            return `<div style="height: 300px; overflow-y: auto; padding-right: 5px;">
                      <div style="text-align:center; margin-bottom:15px;">
                        <img src="${mainImg}" style="max-width:100%; border-radius:8px; margin-bottom: 5px;">
                        <p style="font-size: 13px; color: #666; font-style: italic; margin-top: 0; margin-bottom: 10px;">Confirmação de sucesso e prévia do vídeo renderizado.</p>
                        
                        <img src="${actionImg}" style="max-width:80%; border-radius:8px; margin-bottom: 5px;">
                        <p style="font-size: 13px; color: #666; font-style: italic; margin-top: 0; margin-bottom: 10px;">Opção para baixar o vídeo diretamente para seu dispositivo.</p>
                        
                        <img src="${newVideoImg}" style="max-width:60%; border-radius:8px; margin-bottom: 5px;">
                        <p style="font-size: 13px; color: #666; font-style: italic; margin-top: 0; margin-bottom: 10px;">Botão para iniciar uma nova criação do zero.</p>
                        
                        <img src="${tipImg}" style="max-width:100%; border-radius:8px; margin-bottom: 5px;">
                        <p style="font-size: 13px; color: #666; font-style: italic; margin-top: 0; margin-bottom: 10px;">Informações sobre conversores de formato para compatibilidade total.</p>
                      </div>
                      <p>Parabéns! Você já sabe como criar seus vídeos. <br><br><b>Dica:</b> Para WhatsApp, use um conversor para MP4.</p>
                      <div style="margin-top: 15px; padding: 12px; background: #fff5f5; border-radius: 8px; border: 1px solid #feb2b2; text-align: center;">
                        <p style="margin: 0 0 8px 0; font-size: 13px; color: #c53030; font-weight: 600;">Gostou da ferramenta?</p>
                        <p style="margin: 0 0 10px 0; font-size: 12px; color: #4a5568;">Sua doação ajuda a manter este projeto gratuito e sem anúncios!</p>
                        <button type="button" class="donation-button open-donation-modal" style="margin: 0 auto; background: #ef4444; font-size: 12px; padding: 6px 12px;" onclick="if(Shepherd.activeTour) Shepherd.activeTour.complete(); window.openDonationModal(event);">
                          <i class="fas fa-heart"></i> Apoiar Agora
                        </button>
                      </div>
                    </div>`;
          },
          attachTo: {
            element: '#startBtn',
            on: isMobile() ? 'top' : 'right'
          },
          buttons: [
            {
              text: 'Anterior',
              action: function () {
                if (tour && typeof tour.back === 'function') {
                  tour.back();
                }
              }
            },
            {
              text: 'Finalizar',
              action: function () {
                localStorage.setItem('video-tour-completed', 'true');
                if (tour && typeof tour.complete === 'function') {
                  tour.complete();
                }
              }
            }
          ]
        });

        // Event listeners do tour
        tour.on('complete', () => {
          localStorage.setItem('video-tour-completed', 'true');

          // Restaurar scroll
          setTimeout(() => {
            if (document.body.style.overflow === 'hidden' || document.body.style.overflowY === 'hidden') {
              document.body.style.overflow = '';
              document.body.style.overflowY = '';
            }
            if (document.documentElement.style.overflow === 'hidden' || document.documentElement.style.overflowY === 'hidden') {
              document.documentElement.style.overflow = '';
              document.documentElement.style.overflowY = '';
            }
            document.body.classList.remove('shepherd-active', 'shepherd-enabled');
          }, 100);

          // Remover backdrop/overlay do Shepherd
          setTimeout(() => {
            removeShepherdBackdrop();
          }, 200);

          // Ocultar campos após tour se não houver dados (v1.6 centralizada)
          function cleanupOptionalFields() {
            const audioInput = document.getElementById('audio');
            if (!audioInput || !audioInput.files || audioInput.files.length === 0) {
              const audioTrimContainer = document.getElementById('audioTrimContainer');
              if (audioTrimContainer) {
                audioTrimContainer.style.display = 'none';
              }
            }

            const backgroundImages = window.backgroundImages || [];
            if (!backgroundImages || backgroundImages.length === 0) {
              const imagesPreviewContainer = document.getElementById('imagesPreviewContainer');
              if (imagesPreviewContainer) {
                imagesPreviewContainer.style.display = 'none';
              }
            }
          }

          cleanupOptionalFields();
        });

        tour.on('cancel', () => {
          // Limpeza ao cancelar também (v1.6)
          const audioInput = document.getElementById('audio');
          if (!audioInput || !audioInput.files || audioInput.files.length === 0) {
            const audioTrimContainer = document.getElementById('audioTrimContainer');
            if (audioTrimContainer) {
              audioTrimContainer.style.display = 'none';
            }
          }
          // Restaurar scroll
          setTimeout(() => {
            if (document.body.style.overflow === 'hidden' || document.body.style.overflowY === 'hidden') {
              document.body.style.overflow = '';
              document.body.style.overflowY = '';
            }
            if (document.documentElement.style.overflow === 'hidden' || document.documentElement.style.overflowY === 'hidden') {
              document.documentElement.style.overflow = '';
              document.documentElement.style.overflowY = '';
            }
            document.body.classList.remove('shepherd-active', 'shepherd-enabled');
          }, 100);

          // Remover backdrop/overlay do Shepherd
          setTimeout(() => {
            removeShepherdBackdrop();
          }, 200);
        });

        // Event listener para o link do topo (v1.6)
        const startTourLink = document.getElementById('start-tour-link');
        if (startTourLink) {
          startTourLink.addEventListener('click', function (e) {
            e.preventDefault();
            createTour();
            if (tour) tour.start();
          });
        }

        return tour;
      }

      // Criar tour
      tour = createTour();

      // Expor funções de debug
      window.tourDebug = {
        startTour: function () {
          if (tour) {
            tour.start();
          } else {
            tour = createTour();
            tour.start();
          }
        },
        restartTour: function () {
          localStorage.removeItem('video-tour-completed');
          tour = createTour();
          tour.start();
        },
        getTour: function () {
          if (!tour) {
            tour = createTour();
          }
          return tour;
        }
      };


      // Botão foi removido, mas o tour ainda é necessário para os ícones de ajuda
      // Iniciar tour automaticamente se for primeiro acesso (comentado pois botão foi removido)
      // Auto-start logic moved to splash screen (video.blade.php)
      /*
      if (!tourCompleted) {
        setTimeout(() => {
          if (window.tourDebug && window.tourDebug.startTour) {
            window.tourDebug.startTour();
          }
        }, 1000);
      }
      */

    });
  }

  // Lógica de Doação
  function setupDonation() {
    // Escutar cliques fora do modal para fechar
    document.addEventListener('click', (e) => {
      if (e.target.classList.contains('donation-modal-overlay')) {
        window.closeDonationModal(e);
      } else if (e.target.classList.contains('video-preview-modal-overlay') ||
        e.target.classList.contains('progress-modal-overlay')) {
        e.target.style.display = 'none';
      }
    });

    // Lógica para o botão de copiar PIX usando delegação
    document.addEventListener('click', (e) => {
      const copyBtn = e.target.closest('#copyPixBtn');
      if (copyBtn) {
        const pixKeySpan = document.getElementById('pixKey');
        if (pixKeySpan) {
          const key = pixKeySpan.innerText.trim();
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(key).then(() => {
              showCopySuccess(copyBtn);
            }).catch(err => {
              fallbackCopyTextToClipboard(key, copyBtn);
            });
          } else {
            fallbackCopyTextToClipboard(key, copyBtn);
          }
        }
      }
    });

    function showCopySuccess(btn) {
      const originalContent = btn.innerHTML;
      btn.innerHTML = '<i class="fas fa-check"></i> Copiado!';
      btn.style.background = '#059669';

      setTimeout(() => {
        btn.innerHTML = originalContent;
        btn.style.background = '#2563eb';
      }, 2000);
    }

    function fallbackCopyTextToClipboard(text, btn) {
      const textArea = document.createElement("textarea");
      textArea.value = text;

      // Assegurar que o textarea não seja visível mas esteja no DOM para seleção
      textArea.style.position = "fixed";
      textArea.style.left = "-9999px";
      textArea.style.top = "0";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();

      try {
        const successful = document.execCommand('copy');
        if (successful) {
          showCopySuccess(btn);
        } else {
          alert('Não foi possível copiar a chave automaticamente. Por favor, copie manualmente.');
        }
      } catch (err) {
        alert('Não foi possível copiar a chave automaticamente. Por favor, copie manualmente.');
      }

      document.body.removeChild(textArea);
    }
  }

  // Aguardar DOM estar pronto
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      initializeTour();
      setupDonation();
    });
  } else {
    initializeTour();
    setupDonation();
  }
})();
