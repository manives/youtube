import React, { useState } from 'react';

/**
 * Componente padronizado para exibição de capas de músicas responsivas com srcset e sizes.
 * Suporta WebP de múltiplas resoluções (200px, 400px, 800px, 1200px) e faz fallback automático.
 */
export default function MusicCoverImage({
    track,
    src,
    alt,
    className = 'w-full h-full object-cover',
    sizes = '(max-width: 600px) 200px, (max-width: 1200px) 400px, 800px',
    loading = 'lazy',
    fallbackSrc = '/images/user-music.svg',
    style,
    onClick,
    ...props
}) {
    const [hasError, setHasError] = useState(false);

    // Extrai o objeto de thumbnails se presente no track
    const thumbnails = track?.cover_thumbnails || null;
    const defaultCover = track?.cover_image_url || track?.cover_url || track?.cover || src || fallbackSrc;

    // Prioriza 800px como imagem base para telas de alta densidade se houver srcset
    const baseSrc = !hasError && thumbnails?.['800'] 
        ? thumbnails['800'] 
        : (!hasError ? defaultCover : fallbackSrc);

    const srcSet = !hasError && thumbnails?.srcset 
        ? thumbnails.srcset 
        : undefined;

    const handleError = () => {
        if (!hasError) {
            setHasError(true);
        }
    };

    return (
        <img
            src={baseSrc}
            srcSet={srcSet}
            sizes={srcSet ? sizes : undefined}
            alt={alt || track?.title || 'Capa da música'}
            className={className}
            loading={loading}
            onError={handleError}
            style={style}
            onClick={onClick}
            {...props}
        />
    );
}
