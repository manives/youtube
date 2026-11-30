import React, { useState } from 'react';

/**
 * Componente padronizado para exibição de fotos de perfil responsivas com srcset e sizes.
 * Suporta WebP de múltiplas resoluções (200px, 400px, 800px, 1200px) e faz fallback automático.
 */
export default function UserProfileImage({
    user,
    src,
    alt,
    className = 'w-full h-full object-cover',
    sizes = '(max-width: 600px) 200px, 400px',
    loading = 'lazy',
    decoding = 'async',
    fetchPriority,
    fallbackSrc = '/images/user-music.svg',
    style,
    onClick,
    ...props
}) {
    const [hasError, setHasError] = useState(false);

    // Extrai o objeto de thumbnails se presente no usuário
    const thumbnails = user?.profile_photo_thumbnails || user?.photo_thumbnails || null;
    
    // Resolve URL padrão da foto
    const rawPhoto = src || user?.photo_url || user?.photo || (user?.profile_photo 
        ? (user.profile_photo.startsWith('http') 
            ? user.profile_photo 
            : `/storage/${user.profile_photo.replace(/^(\/|storage\/|public\/)+/, '')}`)
        : null);

    const defaultPhoto = rawPhoto || fallbackSrc;

    // Prioriza 400px/200px para carregamento inicial rápido se houver thumbnails
    const baseSrc = !hasError && (thumbnails?.['400'] || thumbnails?.['200'])
        ? (thumbnails?.['400'] || thumbnails?.['200'])
        : (!hasError ? defaultPhoto : fallbackSrc);

    const srcSet = !hasError && thumbnails?.srcset 
        ? thumbnails.srcset 
        : undefined;

    const handleError = () => {
        if (!hasError) {
            setHasError(true);
        }
    };

    const userName = user?.nome_artistico || user?.display_name || user?.name || 'Foto de Perfil';

    return (
        <img
            src={baseSrc}
            srcSet={srcSet}
            sizes={srcSet ? sizes : undefined}
            alt={alt || userName}
            className={className}
            loading={loading}
            decoding={decoding}
            fetchPriority={fetchPriority}
            onError={handleError}
            style={style}
            onClick={onClick}
            {...props}
        />
    );
}
