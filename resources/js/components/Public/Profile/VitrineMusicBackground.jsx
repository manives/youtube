import React from 'react';
import RandomSvgBackground from './RandomSvgBackground';

/**
 * VitrineMusicBackground
 * Wrapper de compatibilidade que renderiza o novo background procedural
 * utilizando diretamente os arquivos SVG autônomos de /images/vitrine/ (linhas, outros, simbolos-musicais, cowboys)
 */
const VitrineMusicBackground = ({
    seed,
    amount = 14,
    currentTheme = {},
    isLightTheme = false,
    className = '',
    style = {},
    opacity = 1,
    glow = true,
    enableCowboy = true,
    ...rest
}) => {
    return (
        <RandomSvgBackground
            seed={seed}
            amount={amount}
            isLightTheme={isLightTheme}
            opacity={opacity}
            glow={glow}
            enableCowboy={enableCowboy}
            className={className}
            style={style}
            spritePath="/images/vitrine/sprinte.svg"
            {...rest}
        />
    );
};

export { RandomSvgBackground };
export default React.memo(VitrineMusicBackground);
