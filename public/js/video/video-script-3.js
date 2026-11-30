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

        // Passo 0: Tela de boas-vindas (centralizada)
        // Criar elemento temporário no centro da viewport para ancorar o tour
        const welcomeAnchor = document.createElement('div');
        welcomeAnchor.id = 'tour-welcome-anchor';
        welcomeAnchor.style.cssText = 'position: fixed; top: 50vh; left: 50vw; transform: translate(-50%, -50%); width: 1px; height: 1px; pointer-events: none; z-index: -1; visibility: hidden;';
        document.body.appendChild(welcomeAnchor);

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
                if (welcomeAnchor.parentNode) {
                  welcomeAnchor.parentNode.removeChild(welcomeAnchor);
                }
                if (tour && typeof tour.cancel === 'function') {
                  tour.cancel();
                }
                // Restaurar scroll após cancelar
                setTimeout(function () {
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
              }
            },
            {
              text: 'Começar',
              action: function () {
                if (welcomeAnchor.parentNode) {
                  welcomeAnchor.parentNode.removeChild(welcomeAnchor);
                }
                if (tour && typeof tour.next === 'function') {
                  tour.next();
                }
              }
            }
          ],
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
          text: '<div style="text-align:center; margin-bottom:15px;"><img src="images/tutoriais/hitmaker/v1/Arquivo%20de%20%C3%A1udio.png" style="max-width:100%; border-radius:8px;"></div><p>Comece fazendo o <b>upload</b> do seu arquivo de áudio. Clique no botão "Escolher arquivo" para selecionar um arquivo <b>MP3</b>, <b>WAV</b> ou outro formato de áudio.<br><br>Na <b>versão mobile</b> você poderá utilizar o microfone para efetuar <b>gravações</b> diretamente na ferramenta.</p>',
          attachTo: {
            element: '#audio',
            on: 'bottom'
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
          text: '<div style="text-align:center; margin-bottom:15px;"><img src="images/tutoriais/hitmaker/v1/fadeIn_fadeOut.png" style="max-width:100%; border-radius:8px;"></div><p>Após o <b>upload</b>, você pode selecionar um <b>trecho específico</b> do áudio.<br><br>O <b>FadeIn</b> suaviza o volume inicial até ir para o seu volume normal e o <b>FadeOut</b> suaviza o volume para o final do trecho.</p>',
          attachTo: {
            element: '#audioTrimContainer',
            on: 'bottom'
          },
          buttons: [
            {
              text: 'Anterior',
              action: function () {
                // Verificar se há áudio importado antes de ocultar
                const audioInput = document.getElementById('audio');
                const hasAudio = audioInput && audioInput.files && audioInput.files.length > 0;

                // Se não houver áudio, ocultar o campo novamente
                if (!hasAudio) {
                  const container = document.getElementById('audioTrimContainer');
                  if (container) {
                    container.style.display = 'none';
                  }
                }

                if (tour && typeof tour.back === 'function') {
                  tour.back();
                }
              }
            },
            {
              text: 'Próximo',
              action: function () {
                // Verificar se há áudio importado antes de ocultar
                const audioInput = document.getElementById('audio');
                const hasAudio = audioInput && audioInput.files && audioInput.files.length > 0;

                // Se não houver áudio, ocultar o campo novamente
                if (!hasAudio) {
                  const container = document.getElementById('audioTrimContainer');
                  if (container) {
                    container.style.display = 'none';
                  }
                }

                tour.next();
              }
            }
          ],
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
          text: '<div style="text-align:center; margin-bottom:15px;"><img src="images/tutoriais/hitmaker/v1/formato_redes_sociais.png" style="max-width:100%; border-radius:8px;"></div><p>Escolha o <b>formato do vídeo</b> de acordo com a rede social onde você vai postar. <b>Instagram Stories</b>, <b>TikTok</b> e <b>Reels</b> usam formato <b>vertical (9:16)</b>.</p>',
          attachTo: {
            element: '#socialFormat',
            on: 'bottom'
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
          text: '<div style="text-align:center; margin-bottom:15px;"><img src="images/tutoriais/hitmaker/v1/compositores.png" style="max-width:100%; border-radius:8px;"></div><p>Digite os nomes dos <b>compositores</b> separados por <b>vírgula</b>. Estes nomes aparecerão no vídeo.</p>',
          attachTo: {
            element: '#compositores',
            on: 'bottom'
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
          text: '<div style="text-align:center; margin-bottom:15px;"><img src="images/tutoriais/hitmaker/v1/telefone.png" style="max-width:100%; border-radius:8px;"></div><p>Digite seu <b>telefone</b> no <b>formato internacional</b>. Este número aparecerá no vídeo para contato.</p>',
          attachTo: {
            element: '#phone-wrap-telefone',
            on: 'bottom'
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
          text: '<div style="text-align:center; margin-bottom:15px;"><img src="images/tutoriais/hitmaker/v1/textos_dos_videos.png" style="max-width:100%; border-radius:8px;"></div><p>Configure os <b>textos</b> que aparecerão no vídeo. Você pode <b>marcar</b> ou <b>desmarcar</b> cada texto e <b>personalizar</b> as mensagens.</p>',
          attachTo: {
            element: '#showHitText',
            on: 'bottom'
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

        // Passo 7: Fundo do vídeo
        tour.addStep({
          id: 'background',
          title: '<i class="fas fa-palette" style="color: #d97706; margin-right: 8px;"></i> Fundo do vídeo',
          text: '<div style="text-align:center; margin-bottom:15px;"><img src="images/tutoriais/hitmaker/v1/cor_fundo_background.png" style="max-width:100%; border-radius:8px;"></div><p>Escolha o <b>fundo do vídeo</b>: uma <b>cor sólida</b> ou uma <b>imagem</b>. Você também pode fazer upload de <b>múltiplas imagens</b> para criar <b>transições</b>.</p>',
          attachTo: {
            element: 'input[name="backgroundType"]',
            on: 'bottom'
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
          text: '<div style="text-align:center; margin-bottom:15px;"><img src="images/tutoriais/hitmaker/v1/gerar_video.png" style="max-width:100%; border-radius:8px;"></div><p>Quando tudo estiver configurado, clique em "<b>Gerar Vídeo</b>" para criar seu vídeo personalizado. O processo pode levar alguns <b>segundos</b>.</p>',
          attachTo: {
            element: '#startBtn',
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

          // Ocultar campos após tour se não houver dados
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
        });

        tour.on('cancel', () => {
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

  // Aguardar DOM estar pronto
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      initializeTour();
    });
  } else {
    initializeTour();
  }
})();
