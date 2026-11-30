
// Global State for Video Generation
export const currentGeneration = {
    cancelled: false,
    recorder: null,
    source: null,
    audioDestination: null,
    videoStream: null,
    animationFrameId: null,
    progressInterval: null,
    canvas: null,
    isGenerating: false
};

// Global State for Template Preview
export const templatePreviewState = {
    canvas: null,
    ctx: null,
    animationFrameId: null,
    audioContext: null,
    analyser: null,
    dataArray: null,
    source: null,
    startTime: 0,
    isPlaying: false,
    isDraggingLogo: false,
    isDraggingCaption: false,
    isLogoSnappedX: false,
    isLogoSnappedY: false,
    isCaptionSnappedY: false
};

// Global State for Mode Ranges (Timeline)
export const modeRanges = {
    'color': { start: 0, end: 100 },
    'image': { start: 0, end: 100 },
    'video_with_captions': { start: 0, end: 100 },
    'templates': { start: 0, end: 100 }
};

// Generation Context
export const GenerationContext = {
    activeTab: 'color', // 'color', 'image', 'video_with_captions', 'templates'
    generatedVideos: [],
    lastUsedFormat: '9:16'
};

// Initialize globals on window for backward compatibility (during refactor)
window.currentGeneration = currentGeneration;
window.templatePreviewState = templatePreviewState;
window.modeRanges = modeRanges;
window.GenerationContext = GenerationContext;
