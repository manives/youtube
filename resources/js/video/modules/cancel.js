/**
 * Cancel Module - Handles video generation cancellation
 * Provides cleanup logic for stopping generation and releasing resources
 */

import { log } from './utils.js';
import { stopSpeechRecognition } from './speech.js';

/**
 * Cancels the current video generation and cleans up all resources
 */
export function cancelGeneration() {
    log('Cancelando geração de vídeo...');

    // Access the global currentGeneration object
    const currentGeneration = window.currentGeneration;

    if (!currentGeneration) {
        console.warn('No active generation to cancel');
        return;
    }

    // Set cancellation flag
    currentGeneration.cancelled = true;
    currentGeneration.isGenerating = false;

    // Stop speech recognition if active
    try {
        stopSpeechRecognition();
    } catch (e) {
        console.error('Error stopping speech recognition:', e);
    }

    // Stop MediaRecorder
    if (currentGeneration.recorder) {
        try {
            if (currentGeneration.recorder.state === 'recording' ||
                currentGeneration.recorder.state === 'paused') {
                currentGeneration.recorder.stop();
                log('MediaRecorder stopped');
            }
        } catch (e) {
            console.error('Error stopping MediaRecorder:', e);
        }
    }

    // Stop audio source
    if (currentGeneration.source) {
        try {
            currentGeneration.source.stop();
            log('Audio source stopped');
        } catch (e) {
            // Source may already be stopped
            console.debug('Audio source already stopped or not started');
        }
    }

    // Stop video stream tracks
    if (currentGeneration.videoStream) {
        try {
            currentGeneration.videoStream.getTracks().forEach(track => {
                track.stop();
            });
            log('Video stream tracks stopped');
        } catch (e) {
            console.error('Error stopping video stream:', e);
        }
    }

    // Stop audio destination tracks
    if (currentGeneration.audioDestination && currentGeneration.audioDestination.stream) {
        try {
            currentGeneration.audioDestination.stream.getTracks().forEach(track => {
                track.stop();
            });
            log('Audio destination tracks stopped');
        } catch (e) {
            console.error('Error stopping audio destination:', e);
        }
    }

    // Cancel animation frame
    if (currentGeneration.animationFrameId) {
        try {
            cancelAnimationFrame(currentGeneration.animationFrameId);
            currentGeneration.animationFrameId = null;
            log('Animation frame cancelled');
        } catch (e) {
            console.error('Error cancelling animation frame:', e);
        }
    }

    // Clear progress interval
    if (currentGeneration.progressInterval) {
        try {
            clearInterval(currentGeneration.progressInterval);
            currentGeneration.progressInterval = null;
            log('Progress interval cleared');
        } catch (e) {
            console.error('Error clearing progress interval:', e);
        }
    }

    // Clear safety timeout
    if (currentGeneration.safetyTimeout) {
        try {
            clearTimeout(currentGeneration.safetyTimeout);
            currentGeneration.safetyTimeout = null;
            log('Safety timeout cleared');
        } catch (e) {
            console.error('Error clearing safety timeout:', e);
        }
    }

    // Remove canvas from DOM
    if (currentGeneration.canvas && currentGeneration.canvas.parentNode) {
        try {
            currentGeneration.canvas.parentNode.removeChild(currentGeneration.canvas);
            log('Canvas removed from DOM');
        } catch (e) {
            console.error('Error removing canvas:', e);
        }
    }

    log('Geração cancelada com sucesso');
}
