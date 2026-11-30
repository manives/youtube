import './bootstrap';
import axios from 'axios';
import { route } from 'ziggy-js';
import '../css/app.css';
import { createRoot } from 'react-dom/client';
import { createInertiaApp, router } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import GlobalTooltip from './Components/GlobalTooltip';
import AppUpdateNotifier from './components/AppUpdateNotifier';
import PortraitOrientationEnforcer from './Components/PortraitOrientationEnforcer';

const appName = window.document.getElementsByTagName('title')[0]?.innerText || 'Laravel';

// Global Network Tracking to prevent double clicks
window.activeNetworkRequests = 0;

axios.interceptors.request.use(config => {
    window.activeNetworkRequests++;
    return config;
});
axios.interceptors.response.use(
    response => { 
        window.activeNetworkRequests = Math.max(0, window.activeNetworkRequests - 1); 
        return response; 
    },
    error => { 
        window.activeNetworkRequests = Math.max(0, window.activeNetworkRequests - 1); 
        return Promise.reject(error); 
    }
);

router.on('start', () => { window.activeNetworkRequests++; });
router.on('finish', () => { window.activeNetworkRequests = Math.max(0, window.activeNetworkRequests - 1); });

// Force reload on browser back/forward navigation to prevent stale data
window.addEventListener('popstate', (event) => {
    setTimeout(() => {
        router.reload({ preserveState: false, preserveScroll: true });
    }, 50);
});

// Global Button Interceptor - Prevent double clicks and active state
document.addEventListener('mousedown', (e) => {
    const btn = e.target.closest('button');
    if (btn && btn.hasAttribute('data-processing')) {
        e.preventDefault(); // Prevents the browser from applying the :active pseudo-class (shrinking)
        e.stopPropagation();
        e.stopImmediatePropagation();
    }
}, true);

document.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;

    if (btn.hasAttribute('data-processing')) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        return;
    }

    // Allow the first click and mark as processing
    btn.setAttribute('data-processing', 'true');
    
    // Apply visual disabled state directly via inline styles with important
    btn.style.setProperty('cursor', 'not-allowed', 'important');
    btn.style.setProperty('opacity', '0.6', 'important');
    btn.style.setProperty('transform', 'none', 'important');
    btn.style.setProperty('transition', 'none', 'important');

    const startTime = Date.now();
    const checkInterval = setInterval(() => {
        // If button is removed from DOM, clean up interval
        if (!document.body.contains(btn)) {
            clearInterval(checkInterval);
            return;
        }
        
        // Wait at least 600ms, AND ensure no active network requests
        if (Date.now() - startTime >= 600 && window.activeNetworkRequests === 0) {
            clearInterval(checkInterval);
            btn.removeAttribute('data-processing');
            btn.style.removeProperty('cursor');
            btn.style.removeProperty('opacity');
            btn.style.removeProperty('transform');
            btn.style.removeProperty('transition');
        }
    }, 100);
}, true); // use capture phase to intercept before React

createInertiaApp({
    title: (title) => `${title} - ${appName}`,
    resolve: (name) => {
        return resolvePageComponent(`./Pages/${name}.jsx`, import.meta.glob('./Pages/**/*.jsx'));
    },
    setup({ el, App, props }) {
        // Configura o Ziggy com as rotas vindas como prop do Inertia (HandleInertiaRequests)
        window.route = (name, params, absolute) =>
            route(name, params, absolute, props.initialPage.props.ziggy);

        
        if (!el) {
            console.error('ERROR: Root element "#app" not found!');
            return;
        }

        if (!props || !props.initialPage) {
            console.error('ERROR: Inertia initialPage is missing! This usually happens due to a backend error or version mismatch.', props);
        }

        const root = createRoot(el);
        root.render(
            <>
                <PortraitOrientationEnforcer />
                <GlobalTooltip />
                <AppUpdateNotifier />
                <App {...props} />
            </>
        );
    },
    progress: {
        color: '#6366f1',
    },
});
