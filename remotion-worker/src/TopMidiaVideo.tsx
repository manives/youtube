import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Audio,
  continueRender,
  delayRender,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { ensureFontLoaded, loadImage, renderTopMidiaCanvas } from './CanvasEngine.js';
import { renderVideoCanvasFrame, THEME_PRESETS } from './VideoCanvasEngine.js';
import { DEFAULT_LOGO_BASE64 } from './fontsData.js';

export interface ComposerItem {
  id: string | number;
  name: string;
  avatar?: string | null;
  role?: string | null;
  is_main?: boolean;
}

export interface TopMidiaVideoProps {
  format?: string;
  duration?: number;
  title?: string;
  custom_title?: string;
  custom_subtitle?: string;
  genre?: string;
  audio_url?: string | null;
  cover_url?: string | null;
  logo_url?: string | null;
  audio_start_time?: number;
  audio_fade?: boolean;
  composers?: ComposerItem[];
  active_highlight_id?: string | number | null;
  theme?: any;
  filters?: Record<string, number>;
  bg_speed?: number;
  bg_zoom?: number;
  bg_pan_x?: number;
  bg_pan_y?: number;
  title_position?: string;
  title_scale?: number;
  composers_scale?: number;
  logo_align?: string;
  show_progress_bar?: boolean;
  progress_bar_orientation?: string;
  progress_direction?: string;
  show_equalizer?: boolean;
  show_lyrics?: boolean;
  lyrics_mode?: string;
  lyrics_font_size?: number;
  lyrics?: string;
  timed_lyrics?: any;
  custom_positions?: Record<string, any>;
  is_promoter?: boolean;
  hide_composer_photo?: boolean;
  hide_composer_url?: boolean;
}

export const defaultVideoProps: TopMidiaVideoProps = {
  format: '1:1',
  duration: 15,
  title: 'Minha Composição',
  custom_title: '',
  custom_subtitle: '',
  genre: 'Sertanejo Universitário',
  audio_url: null,
  cover_url: null,
  logo_url: null,
  audio_start_time: 0,
  audio_fade: true,
  composers: [
    {
      id: 1,
      name: 'Compositor Top',
      avatar: null,
      role: 'Autor Principal',
      is_main: true,
    },
  ],
  active_highlight_id: 1,
  theme: THEME_PRESETS[0],
  filters: {},
  bg_speed: 1.0,
  bg_zoom: 1.0,
  bg_pan_x: 0,
  bg_pan_y: 0,
  title_position: 'top',
  title_scale: 1.0,
  composers_scale: 1.0,
  logo_align: 'right',
  show_progress_bar: true,
  progress_bar_orientation: 'horizontal',
  progress_direction: 'crescente',
  show_equalizer: false,
  show_lyrics: false,
  lyrics_mode: 'por_palavra',
  lyrics_font_size: 28,
  lyrics: '',
  timed_lyrics: null,
  custom_positions: {},
};

export const TopMidiaVideo: React.FC<TopMidiaVideoProps> = (props) => {
  const mergedProps = { ...defaultVideoProps, ...props };
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [assetsReady, setAssetsReady] = useState(false);
  const loadedAssetsRef = useRef<{
    cover: HTMLImageElement | null;
    logo: HTMLImageElement | null;
    composers: Record<string, HTMLImageElement | null>;
  }>({
    cover: null,
    logo: null,
    composers: {},
  });

  const [handle] = useState(() => delayRender('Carregando assets do TopMídia'));

  // Pré-carregamento determinístico de fontes e imagens antes de renderizar qualquer quadro
  useEffect(() => {
    let isCancelled = false;

    const preload = async () => {
      try {
        // 1. Garante fontes embutidas (Sunset Brush, Playball e Montserrat)
        await ensureFontLoaded();

        // 2. Carrega imagem da capa
        const coverImg = mergedProps.cover_url
          ? await loadImage(mergedProps.cover_url)
          : null;

        // 3. Carrega logomarca oficial branca
        const logoUrl = mergedProps.logo_url || DEFAULT_LOGO_BASE64;
        const logoImg = await loadImage(logoUrl);

        // 4. Carrega avatares dos compositores
        const compImages: Record<string, HTMLImageElement | null> = {};
        if (mergedProps.composers && Array.isArray(mergedProps.composers)) {
          await Promise.all(
            mergedProps.composers.map(async (c) => {
              const avatarSrc = c.avatar || (c as any).photo || (c as any).photo_url || null;
              if (avatarSrc) {
                try {
                  const img = await loadImage(avatarSrc);
                  if (c.id) compImages[String(c.id)] = img;
                  if (c.name) {
                    compImages[String(c.name)] = img;
                    compImages[String(c.name).trim()] = img;
                  }
                } catch (imgErr) {
                  console.warn(`[Remotion Worker] Falha ao carregar foto do compositor ${c.name}:`, imgErr);
                }
              }
            })
          );
        }

        if (!isCancelled) {
          loadedAssetsRef.current = {
            cover: coverImg,
            logo: logoImg,
            composers: compImages,
          };
          setAssetsReady(true);
          continueRender(handle);
        }
      } catch (err) {
        console.error('[Remotion Worker] Erro ao pré-carregar assets:', err);
        if (!isCancelled) {
          setAssetsReady(true);
          continueRender(handle);
        }
      }
    };

    preload();

    return () => {
      isCancelled = true;
    };
  }, [handle]);

  // Renderização síncrona no Canvas a cada quadro
  useLayoutEffect(() => {
    if (!canvasRef.current || !assetsReady) return;

    const activeTheme = mergedProps.theme || THEME_PRESETS[0];
    const isPromoter = Boolean(mergedProps.is_promoter || mergedProps.active_highlight_id === 'promoter');

    // Frame 0 serve como Capa/Thumbnail estática de alta fidelidade para redes sociais
    if (frame === 0) {
      renderTopMidiaCanvas(canvasRef.current, {
        music: {
          title: mergedProps.title || 'Título da Música',
          genre_name: mergedProps.genre || 'TopMídia',
        },
        format: mergedProps.format || '1:1',
        titlePosition: (mergedProps.title_position as any) || 'top-left',
        titleScale: mergedProps.title_scale || 1.0,
        subtitleText: mergedProps.custom_subtitle || '',
        customTitle: mergedProps.custom_title || '',
        composers: isPromoter ? [] : (mergedProps.composers || []),
        logoAlign: (mergedProps.logo_align as any) || 'right',
        filters: mergedProps.filters || {},
        coverImageObj: loadedAssetsRef.current.cover,
        composerImageObjs: isPromoter ? {} : loadedAssetsRef.current.composers,
        logoImageObj: loadedAssetsRef.current.logo,
        customPositions: mergedProps.custom_positions || {},
        baseHighlightId: isPromoter ? 'promoter' : mergedProps.active_highlight_id,
        theme: activeTheme,
        composersScale: mergedProps.composers_scale || 1.0,
        exportScale: 1,
      });
      return;
    }

    const duration = mergedProps.duration || 15;
    const clipOffset = frame / fps;
    const currentTime = (mergedProps.audio_start_time || 0) + clipOffset;
    const progressRatio = duration > 0 ? Math.min(1, Math.max(0, clipOffset / duration)) : 0;

    // Batimento musical sintético (~120 BPM) para equalizador
    const beatPeriod = 0.5;
    const beatPhase = (currentTime % beatPeriod) / beatPeriod;
    const beatIntensity = Math.max(0, Math.sin(beatPhase * Math.PI) ** 3);

    renderVideoCanvasFrame(canvasRef.current, {
      format: mergedProps.format || '1:1',
      coverImage: loadedAssetsRef.current.cover,
      logoImage: loadedAssetsRef.current.logo,
      music: {
        title: mergedProps.title || 'Título da Música',
        genre_name: mergedProps.genre || 'TopMídia',
      },
      composers: isPromoter ? [] : (mergedProps.composers || []),
      composerImages: isPromoter ? {} : loadedAssetsRef.current.composers,
      activeHighlightId: isPromoter ? 'promoter' : mergedProps.active_highlight_id,
      isPromoter,
      hideComposerPhoto: isPromoter || Boolean(mergedProps.hide_composer_photo),
      hideComposerUrl: isPromoter || Boolean(mergedProps.hide_composer_url),
      titlePosition: mergedProps.title_position || 'top',
      titleScale: mergedProps.title_scale || 1.0,
      composersScale: mergedProps.composers_scale || 1.0,
      customTitle: mergedProps.custom_title,
      customSubtitle: mergedProps.custom_subtitle,
      logoAlign: mergedProps.logo_align || 'right',
      customPositions: mergedProps.custom_positions || {},
      filters: mergedProps.filters || {},
      currentTime,
      audioStartTime: mergedProps.audio_start_time || 0,
      clipDuration: duration,
      beatIntensity,
      bgSpeed: mergedProps.bg_speed ?? 1.0,
      bgZoom: mergedProps.bg_zoom ?? 1.0,
      bgPanX: mergedProps.bg_pan_x ?? 0,
      bgPanY: mergedProps.bg_pan_y ?? 0,
      theme: activeTheme,
      showProgressBar: isPromoter ? true : (mergedProps.show_progress_bar ?? true),
      progressBarOrientation: mergedProps.progress_bar_orientation || 'horizontal',
      progressBarDirection: mergedProps.progress_direction || 'crescente',
      progressRatio,
      showLyrics: isPromoter ? true : (mergedProps.show_lyrics ?? false),
      lyricsMode: mergedProps.lyrics_mode || 'por_palavra',
      lyricsText: mergedProps.lyrics,
      timedLyrics: mergedProps.timed_lyrics,
      lyricsFontSize: mergedProps.lyrics_font_size || 28,
      showEqualizer: isPromoter ? false : (mergedProps.show_equalizer ?? false),
      isStatic: false,
    });
  }, [frame, fps, assetsReady, mergedProps]);

  const audioStartFrame = Math.round((mergedProps.audio_start_time || 0) * fps);
  const duration = mergedProps.duration || 15;
  const durationInFrames = Math.round(duration * fps);
  const fadeFrames = Math.min(Math.round(fps * 0.5), Math.floor(durationInFrames / 4));

  // Fade Out suave para encerramento do vídeo (sem fade in no início para manter o frame 0 nítido como capa)
  const fadeOut = interpolate(
    frame,
    [durationInFrames - fadeFrames, durationInFrames],
    [1, 0],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }
  );
  const videoOpacity = mergedProps.audio_fade !== false ? fadeOut : 1;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        backgroundColor: '#0a0a0f',
        overflow: 'hidden',
      }}
    >
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
          opacity: videoOpacity,
        }}
      />

      {mergedProps.audio_url && (
        <Audio
          src={mergedProps.audio_url}
          startFrom={audioStartFrame}
          volume={(f) => {
            if (mergedProps.audio_fade === false) return 1;
            const vIn = interpolate(f, [0, fadeFrames], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            const vOut = interpolate(
              f,
              [durationInFrames - fadeFrames, durationInFrames],
              [1, 0],
              {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }
            );
            return Math.min(vIn, vOut);
          }}
        />
      )}
    </div>
  );
};
