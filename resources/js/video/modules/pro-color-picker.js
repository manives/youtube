/**
 * PRO COLOR PICKER
 * Advanced color picker with transparency support.
 */

export class ProColorPicker {
    constructor() {
        this.isOpen = false;
        this.activeTarget = null;
        this.color = { h: 0, s: 100, v: 100, a: 1 };

        console.log("🎨 [ColorPicker] Initializing UI...");
        this.initUI();
        this.attachGlobalEvents();
        console.log("🎨 [ColorPicker] Events attached and UI ready.");
    }

    initUI() {
        this.container = document.createElement('div');
        this.container.className = 'pro-color-picker';
        this.container.style.display = 'none';

        this.container.innerHTML = `
            <div class="pro-cp-sat-val" id="cpSatVal">
                <div class="pro-cp-sat-val-white"></div>
                <div class="pro-cp-sat-val-black"></div>
                <div class="pro-cp-sat-val-cursor" id="cpSatValCursor"></div>
            </div>
            <div class="pro-cp-controls">
                <div class="pro-cp-eye-dropper" id="cpEyeDropper">
                    <i class="fas fa-eye-dropper"></i>
                </div>
                <div class="pro-cp-sliders">
                    <div class="pro-cp-slider-container pro-cp-hue-slider" id="cpHueSlider">
                        <div class="pro-cp-slider-cursor" id="cpHueCursor"></div>
                    </div>
                    <div class="pro-cp-slider-container pro-cp-alpha-slider" id="cpAlphaSlider">
                        <div class="pro-cp-alpha-slider-inner" id="cpAlphaSliderInner"></div>
                        <div class="pro-cp-slider-cursor" id="cpAlphaCursor"></div>
                    </div>
                </div>
            </div>
            <div class="pro-cp-inputs">
                <div class="pro-cp-format-group">
                    <select class="pro-cp-format-select" id="cpFormatSelect">
                        <option value="hex">Hex</option>
                        <option value="rgba">RGBA</option>
                    </select>
                    <div class="pro-cp-hex-input" id="cpHexInput"></div>
                </div>
                <div class="pro-cp-alpha-group">
                    <div class="pro-cp-alpha-input" id="cpAlphaInput"></div>
                    <span class="pro-cp-alpha-label">%</span>
                </div>
            </div>
        `;

        document.body.appendChild(this.container);

        // References
        this.satValArea = this.container.querySelector('#cpSatVal');
        this.satValCursor = this.container.querySelector('#cpSatValCursor');
        this.hueSlider = this.container.querySelector('#cpHueSlider');
        this.hueCursor = this.container.querySelector('#cpHueCursor');
        this.alphaSlider = this.container.querySelector('#cpAlphaSlider');
        this.alphaSliderInner = this.container.querySelector('#cpAlphaSliderInner');
        this.alphaCursor = this.container.querySelector('#cpAlphaCursor');
        this.hexInput = this.container.querySelector('#cpHexInput');
        this.alphaInput = this.container.querySelector('#cpAlphaInput');
        this.formatSelect = this.container.querySelector('#cpFormatSelect');
        this.eyeDropperBtn = this.container.querySelector('#cpEyeDropper');

        this.attachInternalEvents();
    }

    attachInternalEvents() {
        const handleDrag = (e, type) => {
            const rect = (type === 'satVal' ? this.satValArea : (type === 'hue' ? this.hueSlider : this.alphaSlider)).getBoundingClientRect();
            let x = ((e.clientX || e.touches?.[0].clientX) - rect.left) / rect.width;
            let y = ((e.clientY || e.touches?.[0].clientY) - rect.top) / rect.height;

            x = Math.max(0, Math.min(1, x));
            y = Math.max(0, Math.min(1, y));

            if (type === 'satVal') {
                this.color.s = x * 100;
                this.color.v = (1 - y) * 100;
            } else if (type === 'hue') {
                this.color.h = x * 360;
            } else if (type === 'alpha') {
                this.color.a = x;
            }

            this.updateUI();
            this.triggerChange();
        };

        const setupSlider = (el, type) => {
            const onMove = (e) => {
                if (this.isDragging) handleDrag(e, type);
            };
            const onUp = (e) => {
                this.isDragging = false;
                window.removeEventListener('mousemove', onMove);
                window.removeEventListener('mouseup', onUp);
                window.removeEventListener('touchmove', onMove);
                window.removeEventListener('touchend', onUp);

                // Auto-close if released outside the picker
                if (this.isOpen && e && e.target && !this.container.contains(e.target) && !this.isTarget(e.target)) {
                    this.close();
                    if (window.closeDesignPopovers) window.closeDesignPopovers();
                }
            };
            el.addEventListener('mousedown', (e) => {
                this.isDragging = true;
                handleDrag(e, type);
                window.addEventListener('mousemove', onMove);
                window.addEventListener('mouseup', onUp);
            });
            el.addEventListener('touchstart', (e) => {
                this.isDragging = true;
                handleDrag(e, type);
                window.addEventListener('touchmove', onMove, { passive: false });
                window.addEventListener('touchend', onUp);
            });
        };

        setupSlider(this.satValArea, 'satVal');
        setupSlider(this.hueSlider, 'hue');
        setupSlider(this.alphaSlider, 'alpha');

        this.hexInput.addEventListener('change', () => {
            this.setColorFromHex(this.hexInput.value);
        });

        this.alphaInput.addEventListener('change', () => {
            let val = parseFloat(this.alphaInput.value);
            if (isNaN(val)) val = 100;
            this.color.a = Math.max(0, Math.min(100, val)) / 100;
            this.updateUI();
            this.triggerChange();
        });

        this.formatSelect.addEventListener('change', () => this.updateUI());

        if (window.EyeDropper) {
            this.eyeDropperBtn.addEventListener('click', async () => {
                const dropper = new window.EyeDropper();
                try {
                    const result = await dropper.open();
                    this.setColorFromHex(result.sRGBHex);
                } catch (e) { }
            });
        } else {
            this.eyeDropperBtn.style.display = 'none';
        }
    }

    attachGlobalEvents() {
        document.addEventListener('mousedown', (e) => {
            const isBtn = e.target.closest('.color-picker-btn');
            if (this.isOpen && !this.container.contains(e.target) && !this.isTarget(e.target) && !isBtn) {
                this.close();
            }
        });

        // Intercept custom color inputs
        document.addEventListener('click', (e) => {
            const btn = e.target.closest('.color-picker-btn');
            const target = btn ? btn.querySelector('.custom-color-input') : e.target.closest('.custom-color-input');

            if (target) {
                console.log("🎨 [ColorPicker] Intercepted click on target:", target.id);
                e.preventDefault();
                e.stopPropagation();
                this.open(target);
            }
        });
    }

    isTarget(el) {
        return this.activeTarget === el || (this.activeTarget && this.activeTarget.contains(el));
    }

    open(target) {
        this.activeTarget = target;
        this.isOpen = true;

        const rect = target.getBoundingClientRect();
        this.container.style.display = 'block';

        // Position intelligently
        let top = rect.bottom + window.scrollY + 5;
        let left = rect.left + window.scrollX;

        if (left + 240 > window.innerWidth) left = window.innerWidth - 250;
        if (top + 280 > window.innerHeight + window.scrollY) top = rect.top + window.scrollY - 285;

        this.container.style.top = top + 'px';
        this.container.style.left = left + 'px';

        this.setColorFromHex(target.value);
    }

    close() {
        this.container.style.display = 'none';
        this.isOpen = false;
        this.activeTarget = null;
    }

    setColorFromHex(hex) {
        if (!hex) hex = '#ffffff';
        if (!hex.startsWith('#')) hex = '#' + hex;

        // Handle 3, 6, 8 digit hex
        let color = hex.replace('#', '');
        let r, g, b, a = 1;

        if (color.length === 3) {
            r = parseInt(color[0] + color[0], 16);
            g = parseInt(color[1] + color[1], 16);
            b = parseInt(color[2] + color[2], 16);
        } else if (color.length === 6) {
            r = parseInt(color.substring(0, 2), 16);
            g = parseInt(color.substring(2, 4), 16);
            b = parseInt(color.substring(4, 6), 16);
        } else if (color.length === 8) {
            r = parseInt(color.substring(0, 2), 16);
            g = parseInt(color.substring(2, 4), 16);
            b = parseInt(color.substring(4, 6), 16);
            a = parseInt(color.substring(6, 8), 16) / 255;
        } else {
            r = 255; g = 255; b = 255;
        }

        const hsv = this.rgbToHsv(r, g, b);
        this.color = { ...hsv, a };
        this.updateUI();
    }

    updateUI() {
        const pureHueRgb = this.hsvToRgb(this.color.h, 100, 100);
        this.satValArea.style.backgroundColor = `rgb(${pureHueRgb.r}, ${pureHueRgb.g}, ${pureHueRgb.b})`;

        this.satValCursor.style.left = this.color.s + '%';
        this.satValCursor.style.top = (100 - this.color.v) + '%';

        this.hueCursor.style.left = (this.color.h / 360 * 100) + '%';
        this.alphaCursor.style.left = (this.color.a * 100) + '%';

        const rgb = this.hsvToRgb(this.color.h, this.color.s, this.color.v);
        const rgba = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${this.color.a})`;
        const rgbFull = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;

        this.alphaSliderInner.style.background = `linear-gradient(to right, transparent, ${rgbFull})`;

        const hex = this.rgbToHex(rgb.r, rgb.g, rgb.b);

        if (this.formatSelect.value === 'rgba') {
            this.hexInput.textContent = `${rgb.r}, ${rgb.g}, ${rgb.b}`;
        } else {
            this.hexInput.textContent = hex.substring(1).toUpperCase();
        }

        this.alphaInput.textContent = Math.round(this.color.a * 100);

        if (this.activeTarget) {
            const alphaHex = Math.round(this.color.a * 255).toString(16).padStart(2, '0');
            const hexa = hex + alphaHex;

            // Standard <input type="color"> does not support alpha (8-digit hex)
            if (this.activeTarget.type === 'color') {
                this.activeTarget.value = hex;
            } else {
                this.activeTarget.value = hexa;
            }

            this.activeTarget.style.backgroundColor = hexa;
            this.activeTarget.dispatchEvent(new Event('input', { bubbles: true }));
        }
    }

    triggerChange() {
        if (!this.activeTarget) return;
        this.activeTarget.dispatchEvent(new Event('change', { bubbles: true }));
    }

    // Converters
    rgbToHsv(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        let h, s, v = max;
        const d = max - min;
        s = max === 0 ? 0 : d / max;
        if (max === min) {
            h = 0;
        } else {
            switch (max) {
                case r: h = (g - b) / d + (g < b ? 6 : 0); break;
                case g: h = (b - r) / d + 2; break;
                case b: h = (r - g) / d + 4; break;
            }
            h /= 6;
        }
        return { h: h * 360, s: s * 100, v: v * 100 };
    }

    hsvToRgb(h, s, v) {
        h /= 360; s /= 100; v /= 100;
        let r, g, b;
        const i = Math.floor(h * 6);
        const f = h * 6 - i;
        const p = v * (1 - s);
        const q = v * (1 - f * s);
        const t = v * (1 - (1 - f) * s);
        switch (i % 6) {
            case 0: r = v, g = t, b = p; break;
            case 1: r = q, g = v, b = p; break;
            case 2: r = p, g = v, b = t; break;
            case 3: r = p, g = q, b = v; break;
            case 4: r = t, g = p, b = v; break;
            case 5: r = v, g = p, b = q; break;
        }
        return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
    }

    rgbToHex(r, g, b) {
        return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
    }
}
