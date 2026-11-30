/**
 * Text Animations Library - Compositor.top
 * 20 Entry Animations + 20 Exit Animations
 * 
 * Each function returns transformation values to be applied to the canvas context.
 * 
 * @param {number} progress - Animation progress (0-1)
 * @param {number} width - Canvas width
 * @param {number} height - Canvas height
 * @returns {Object} { translateX, translateY, scaleX, scaleY, rotation, alpha }
 */

// ============================================================================
// ENTRY ANIMATIONS (20)
// ============================================================================

/**
 * 1. Fade In - Simple opacity fade
 */
function entryFadeIn(progress, width, height) {
    return {
        translateX: 0,
        translateY: 0,
        scaleX: 1,
        scaleY: 1,
        rotation: 0,
        alpha: progress
    };
}

/**
 * 2. Slide From Left - Slide in from left side
 */
function entrySlideFromLeft(progress, width, height) {
    return {
        translateX: -width * 0.5 * (1 - progress),
        translateY: 0,
        scaleX: 1,
        scaleY: 1,
        rotation: 0,
        alpha: 1
    };
}

/**
 * 3. Slide From Right - Slide in from right side (current default)
 */
function entrySlideFromRight(progress, width, height) {
    return {
        translateX: width * 0.5 * (1 - progress),
        translateY: 0,
        scaleX: 1,
        scaleY: 1,
        rotation: 0,
        alpha: 1
    };
}

/**
 * 4. Slide From Top - Slide in from top
 */
function entrySlideFromTop(progress, width, height) {
    return {
        translateX: 0,
        translateY: -height * 0.3 * (1 - progress),
        scaleX: 1,
        scaleY: 1,
        rotation: 0,
        alpha: 1
    };
}

/**
 * 5. Slide From Bottom - Slide in from bottom
 */
function entrySlideFromBottom(progress, width, height) {
    return {
        translateX: 0,
        translateY: height * 0.3 * (1 - progress),
        scaleX: 1,
        scaleY: 1,
        rotation: 0,
        alpha: 1
    };
}

/**
 * 6. Zoom In - Scale from 0 to 1
 */
function entryZoomIn(progress, width, height) {
    const scale = progress;
    return {
        translateX: 0,
        translateY: 0,
        scaleX: scale,
        scaleY: scale,
        rotation: 0,
        alpha: progress
    };
}

/**
 * 7. Zoom Out - Scale from large to normal
 */
function entryZoomOut(progress, width, height) {
    const scale = 2.0 - progress;
    return {
        translateX: 0,
        translateY: 0,
        scaleX: scale,
        scaleY: scale,
        rotation: 0,
        alpha: progress
    };
}

/**
 * 8. Rotate In - Rotate while fading in
 */
function entryRotateIn(progress, width, height) {
    const rotation = -180 * (1 - progress);
    return {
        translateX: 0,
        translateY: 0,
        scaleX: progress,
        scaleY: progress,
        rotation: rotation,
        alpha: progress
    };
}

/**
 * 9. Bounce In - Bounce effect on entry
 */
function entryBounceIn(progress, width, height) {
    let scale;
    if (progress < 0.6) {
        scale = progress / 0.6;
    } else {
        const bounceProgress = (progress - 0.6) / 0.4;
        scale = 1 + Math.sin(bounceProgress * Math.PI * 2) * 0.1 * (1 - bounceProgress);
    }
    return {
        translateX: 0,
        translateY: 0,
        scaleX: scale,
        scaleY: scale,
        rotation: 0,
        alpha: Math.min(1, progress * 1.5)
    };
}

/**
 * 10. Flip In - 3D flip effect
 */
function entryFlipIn(progress, width, height) {
    const scaleX = Math.abs(Math.sin(progress * Math.PI / 2));
    return {
        translateX: 0,
        translateY: 0,
        scaleX: scaleX,
        scaleY: 1,
        rotation: 0,
        alpha: progress
    };
}

/**
 * 11. Slide Zoom Left - Slide from left + zoom
 */
function entrySlideZoomLeft(progress, width, height) {
    const scale = 0.3 + 0.7 * progress;
    return {
        translateX: -width * 0.5 * (1 - progress),
        translateY: 0,
        scaleX: scale,
        scaleY: scale,
        rotation: 0,
        alpha: 1
    };
}

/**
 * 12. Slide Zoom Right - Slide from right + zoom (current default)
 */
function entrySlideZoomRight(progress, width, height) {
    const scale = 0.3 + 0.7 * progress;
    return {
        translateX: width * 0.5 * (1 - progress),
        translateY: 0,
        scaleX: scale,
        scaleY: scale,
        rotation: 0,
        alpha: 1
    };
}

/**
 * 13. Slide Zoom Top - Slide from top + zoom
 */
function entrySlideZoomTop(progress, width, height) {
    const scale = 0.3 + 0.7 * progress;
    return {
        translateX: 0,
        translateY: -height * 0.3 * (1 - progress),
        scaleX: scale,
        scaleY: scale,
        rotation: 0,
        alpha: 1
    };
}

/**
 * 14. Slide Zoom Bottom - Slide from bottom + zoom
 */
function entrySlideZoomBottom(progress, width, height) {
    const scale = 0.3 + 0.7 * progress;
    return {
        translateX: 0,
        translateY: height * 0.3 * (1 - progress),
        scaleX: scale,
        scaleY: scale,
        rotation: 0,
        alpha: 1
    };
}

/**
 * 15. Spiral In - Spiral rotation inward
 */
function entrySpiralIn(progress, width, height) {
    const angle = 360 * (1 - progress);
    const radius = width * 0.3 * (1 - progress);
    const x = Math.cos(angle * Math.PI / 180) * radius;
    const y = Math.sin(angle * Math.PI / 180) * radius;
    return {
        translateX: x,
        translateY: y,
        scaleX: progress,
        scaleY: progress,
        rotation: angle,
        alpha: progress
    };
}

/**
 * 16. Elastic In - Elastic bounce effect
 */
function entryElasticIn(progress, width, height) {
    const elastic = Math.pow(2, -10 * progress) * Math.sin((progress - 0.1) * 5 * Math.PI) + 1;
    const scale = progress < 0.1 ? progress * 10 : elastic;
    return {
        translateX: 0,
        translateY: 0,
        scaleX: scale,
        scaleY: scale,
        rotation: 0,
        alpha: Math.min(1, progress * 2)
    };
}

/**
 * 17. Swing In - Pendulum swing
 */
function entrySwingIn(progress, width, height) {
    const rotation = 45 * Math.sin(progress * Math.PI) * (1 - progress);
    return {
        translateX: 0,
        translateY: 0,
        scaleX: progress,
        scaleY: progress,
        rotation: rotation,
        alpha: progress
    };
}

/**
 * 18. Roll In - Roll in from side
 */
function entryRollIn(progress, width, height) {
    const rotation = -360 * (1 - progress);
    return {
        translateX: -width * 0.5 * (1 - progress),
        translateY: 0,
        scaleX: 1,
        scaleY: 1,
        rotation: rotation,
        alpha: progress
    };
}

/**
 * 19. Light Speed In - Fast slide with skew
 */
function entryLightSpeedIn(progress, width, height) {
    const easeProgress = progress < 0.6 ? progress / 0.6 : 1;
    return {
        translateX: width * (1 - easeProgress),
        translateY: 0,
        scaleX: 1,
        scaleY: 1,
        rotation: 0,
        alpha: progress
    };
}

/**
 * 20. Typewriter - Gradual reveal (simulated with scale)
 */
function entryTypewriter(progress, width, height) {
    return {
        translateX: -width * 0.1 * (1 - progress),
        translateY: 0,
        scaleX: progress,
        scaleY: 1,
        rotation: 0,
        alpha: progress
    };
}

// ============================================================================
// EXIT ANIMATIONS (20)
// ============================================================================

/**
 * 1. Fade Out - Simple opacity fade
 */
function exitFadeOut(progress, width, height) {
    return {
        translateX: 0,
        translateY: 0,
        scaleX: 1,
        scaleY: 1,
        rotation: 0,
        alpha: progress
    };
}

/**
 * 2. Slide To Left - Slide out to left
 */
function exitSlideToLeft(progress, width, height) {
    return {
        translateX: -width * 0.5 * (1 - progress),
        translateY: 0,
        scaleX: 1,
        scaleY: 1,
        rotation: 0,
        alpha: 1
    };
}

/**
 * 3. Slide To Right - Slide out to right
 */
function exitSlideToRight(progress, width, height) {
    return {
        translateX: width * 0.5 * (1 - progress),
        translateY: 0,
        scaleX: 1,
        scaleY: 1,
        rotation: 0,
        alpha: 1
    };
}

/**
 * 4. Slide To Top - Slide out to top
 */
function exitSlideToTop(progress, width, height) {
    return {
        translateX: 0,
        translateY: -height * 0.3 * (1 - progress),
        scaleX: 1,
        scaleY: 1,
        rotation: 0,
        alpha: 1
    };
}

/**
 * 5. Slide To Bottom - Slide out to bottom
 */
function exitSlideToBottom(progress, width, height) {
    return {
        translateX: 0,
        translateY: height * 0.3 * (1 - progress),
        scaleX: 1,
        scaleY: 1,
        rotation: 0,
        alpha: 1
    };
}

/**
 * 6. Zoom Out - Scale from 1 to 0
 */
function exitZoomOut(progress, width, height) {
    return {
        translateX: 0,
        translateY: 0,
        scaleX: progress,
        scaleY: progress,
        rotation: 0,
        alpha: progress
    };
}

/**
 * 7. Zoom In - Scale from normal to large
 */
function exitZoomIn(progress, width, height) {
    const scale = 1 + (1 - progress);
    return {
        translateX: 0,
        translateY: 0,
        scaleX: scale,
        scaleY: scale,
        rotation: 0,
        alpha: progress
    };
}

/**
 * 8. Rotate Out - Rotate while fading out
 */
function exitRotateOut(progress, width, height) {
    const rotation = 180 * (1 - progress);
    return {
        translateX: 0,
        translateY: 0,
        scaleX: progress,
        scaleY: progress,
        rotation: rotation,
        alpha: progress
    };
}

/**
 * 9. Bounce Out - Bounce effect on exit
 */
function exitBounceOut(progress, width, height) {
    let scale;
    if (progress > 0.4) {
        scale = progress;
    } else {
        const bounceProgress = progress / 0.4;
        scale = bounceProgress + Math.sin(bounceProgress * Math.PI * 2) * 0.1 * bounceProgress;
    }
    return {
        translateX: 0,
        translateY: 0,
        scaleX: scale,
        scaleY: scale,
        rotation: 0,
        alpha: progress
    };
}

/**
 * 10. Flip Out - 3D flip effect
 */
function exitFlipOut(progress, width, height) {
    const scaleX = Math.abs(Math.cos(progress * Math.PI / 2));
    return {
        translateX: 0,
        translateY: 0,
        scaleX: scaleX,
        scaleY: 1,
        rotation: 0,
        alpha: progress
    };
}

/**
 * 11. Slide Zoom Left - Slide to left + zoom
 */
function exitSlideZoomLeft(progress, width, height) {
    return {
        translateX: -width * 0.5 * (1 - progress),
        translateY: 0,
        scaleX: progress,
        scaleY: progress,
        rotation: 0,
        alpha: 1
    };
}

/**
 * 12. Slide Zoom Right - Slide to right + zoom
 */
function exitSlideZoomRight(progress, width, height) {
    return {
        translateX: width * 0.5 * (1 - progress),
        translateY: 0,
        scaleX: progress,
        scaleY: progress,
        rotation: 0,
        alpha: 1
    };
}

/**
 * 13. Slide Zoom Top - Slide to top + zoom
 */
function exitSlideZoomTop(progress, width, height) {
    return {
        translateX: 0,
        translateY: -height * 0.3 * (1 - progress),
        scaleX: progress,
        scaleY: progress,
        rotation: 0,
        alpha: 1
    };
}

/**
 * 14. Slide Zoom Bottom - Slide to bottom + zoom
 */
function exitSlideZoomBottom(progress, width, height) {
    return {
        translateX: 0,
        translateY: height * 0.3 * (1 - progress),
        scaleX: progress,
        scaleY: progress,
        rotation: 0,
        alpha: 1
    };
}

/**
 * 15. Spiral Out - Spiral rotation outward
 */
function exitSpiralOut(progress, width, height) {
    const angle = 360 * (1 - progress);
    const radius = width * 0.3 * (1 - progress);
    const x = Math.cos(angle * Math.PI / 180) * radius;
    const y = Math.sin(angle * Math.PI / 180) * radius;
    return {
        translateX: x,
        translateY: y,
        scaleX: progress,
        scaleY: progress,
        rotation: -angle,
        alpha: progress
    };
}

/**
 * 16. Elastic Out - Elastic bounce effect
 */
function exitElasticOut(progress, width, height) {
    const elastic = Math.pow(2, -10 * (1 - progress)) * Math.sin(((1 - progress) - 0.1) * 5 * Math.PI) + 1;
    const scale = progress > 0.9 ? progress : elastic * progress;
    return {
        translateX: 0,
        translateY: 0,
        scaleX: scale,
        scaleY: scale,
        rotation: 0,
        alpha: progress
    };
}

/**
 * 17. Swing Out - Pendulum swing
 */
function exitSwingOut(progress, width, height) {
    const rotation = 45 * Math.sin((1 - progress) * Math.PI) * (1 - progress);
    return {
        translateX: 0,
        translateY: 0,
        scaleX: progress,
        scaleY: progress,
        rotation: rotation,
        alpha: progress
    };
}

/**
 * 18. Roll Out - Roll out to side
 */
function exitRollOut(progress, width, height) {
    const rotation = 360 * (1 - progress);
    return {
        translateX: width * 0.5 * (1 - progress),
        translateY: 0,
        scaleX: 1,
        scaleY: 1,
        rotation: rotation,
        alpha: progress
    };
}

/**
 * 19. Light Speed Out - Fast slide with skew
 */
function exitLightSpeedOut(progress, width, height) {
    const easeProgress = progress > 0.4 ? (progress - 0.4) / 0.6 : 0;
    return {
        translateX: width * (1 - easeProgress),
        translateY: 0,
        scaleX: 1,
        scaleY: 1,
        rotation: 0,
        alpha: progress
    };
}

/**
 * 20. Dissolve - Particle dissolve effect (simulated with scale + fade)
 */
function exitDissolve(progress, width, height) {
    const scale = 1 + (1 - progress) * 0.5;
    return {
        translateX: 0,
        translateY: -height * 0.1 * (1 - progress),
        scaleX: scale,
        scaleY: scale,
        rotation: 0,
        alpha: progress * progress // Quadratic fade for dissolve effect
    };
}

// ============================================================================
// ANIMATION REGISTRY
// ============================================================================

const TEXT_ANIMATIONS = {
    entry: {
        'fadeIn': { name: 'Fade In', func: entryFadeIn },
        'slideFromLeft': { name: 'Slide ← Esquerda', func: entrySlideFromLeft },
        'slideFromRight': { name: 'Slide → Direita', func: entrySlideFromRight },
        'slideFromTop': { name: 'Slide ↑ Cima', func: entrySlideFromTop },
        'slideFromBottom': { name: 'Slide ↓ Baixo', func: entrySlideFromBottom },
        'zoomIn': { name: 'Zoom In', func: entryZoomIn },
        'zoomOut': { name: 'Zoom Out (Grande)', func: entryZoomOut },
        'rotateIn': { name: 'Rotação Entrada', func: entryRotateIn },
        'bounceIn': { name: 'Bounce In', func: entryBounceIn },
        'flipIn': { name: 'Flip 3D', func: entryFlipIn },
        'slideZoomLeft': { name: 'Slide + Zoom ← Esquerda', func: entrySlideZoomLeft },
        'slideZoomRight': { name: 'Slide + Zoom → Direita', func: entrySlideZoomRight },
        'slideZoomTop': { name: 'Slide + Zoom ↑ Cima', func: entrySlideZoomTop },
        'slideZoomBottom': { name: 'Slide + Zoom ↓ Baixo', func: entrySlideZoomBottom },
        'spiralIn': { name: 'Espiral Entrada', func: entrySpiralIn },
        'elasticIn': { name: 'Elástico Entrada', func: entryElasticIn },
        'swingIn': { name: 'Balanço Entrada', func: entrySwingIn },
        'rollIn': { name: 'Rolagem Entrada', func: entryRollIn },
        'lightSpeedIn': { name: 'Velocidade da Luz', func: entryLightSpeedIn },
        'typewriter': { name: 'Máquina de Escrever', func: entryTypewriter }
    },
    exit: {
        'fadeOut': { name: 'Fade Out', func: exitFadeOut },
        'slideToLeft': { name: 'Slide ← Esquerda', func: exitSlideToLeft },
        'slideToRight': { name: 'Slide → Direita', func: exitSlideToRight },
        'slideToTop': { name: 'Slide ↑ Cima', func: exitSlideToTop },
        'slideToBottom': { name: 'Slide ↓ Baixo', func: exitSlideToBottom },
        'zoomOut': { name: 'Zoom Out', func: exitZoomOut },
        'zoomIn': { name: 'Zoom In (Grande)', func: exitZoomIn },
        'rotateOut': { name: 'Rotação Saída', func: exitRotateOut },
        'bounceOut': { name: 'Bounce Out', func: exitBounceOut },
        'flipOut': { name: 'Flip 3D', func: exitFlipOut },
        'slideZoomLeft': { name: 'Slide + Zoom ← Esquerda', func: exitSlideZoomLeft },
        'slideZoomRight': { name: 'Slide + Zoom → Direita', func: exitSlideZoomRight },
        'slideZoomTop': { name: 'Slide + Zoom ↑ Cima', func: exitSlideZoomTop },
        'slideZoomBottom': { name: 'Slide + Zoom ↓ Baixo', func: exitSlideZoomBottom },
        'spiralOut': { name: 'Espiral Saída', func: exitSpiralOut },
        'elasticOut': { name: 'Elástico Saída', func: exitElasticOut },
        'swingOut': { name: 'Balanço Saída', func: exitSwingOut },
        'rollOut': { name: 'Rolagem Saída', func: exitRollOut },
        'lightSpeedOut': { name: 'Velocidade da Luz', func: exitLightSpeedOut },
        'dissolve': { name: 'Dissolver', func: exitDissolve }
    }
};

// Export for use in video.blade.php
if (typeof window !== 'undefined') {
    window.TEXT_ANIMATIONS = TEXT_ANIMATIONS;
}
