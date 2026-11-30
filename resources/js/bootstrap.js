// Desabilita logs de debug em produção para segurança e privacidade
if (typeof window !== 'undefined' && (import.meta.env?.PROD || (!['localhost', '127.0.0.1'].includes(window.location.hostname) && !window.location.hostname.endsWith('.local')))) {
    const noop = () => {};
    if (window.console) {
        window.console.log = noop;
        window.console.debug = noop;
        window.console.info = noop;
        window.console.trace = noop;
        window.console.warn = noop;
    }
}

import axios from 'axios';
window.axios = axios;

window.axios.defaults.headers.common['X-Requested-With'] = 'XMLHttpRequest';

// Defensive patch for Node.prototype.removeChild and insertBefore
// Prevents React crashes when Google Translate, browser extensions, or third-party DOM scripts mutate the DOM
if (typeof window !== 'undefined' && typeof Node === 'function' && Node.prototype) {
    const originalRemoveChild = Node.prototype.removeChild;
    Node.prototype.removeChild = function (child) {
        if (child && child.parentNode !== this) {
            if (typeof console !== 'undefined' && console.warn) {
                console.warn('[DOM Patch] Prevented NotFoundError: Node is not a child of this parent.', child, this);
            }
            return child;
        }
        return originalRemoveChild.apply(this, arguments);
    };

    const originalInsertBefore = Node.prototype.insertBefore;
    Node.prototype.insertBefore = function (newNode, referenceNode) {
        if (referenceNode && referenceNode.parentNode !== this) {
            if (typeof console !== 'undefined' && console.warn) {
                console.warn('[DOM Patch] Prevented NotFoundError: Reference node is not a child of this parent.', referenceNode, this);
            }
            return newNode;
        }
        return originalInsertBefore.apply(this, arguments);
    };
}
