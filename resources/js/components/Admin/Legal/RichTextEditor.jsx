import React, { useEffect, useRef, useState, forwardRef, useImperativeHandle } from 'react';

const RichTextEditor = forwardRef(({ value, onChange, placeholder = 'Comece a escrever...', height = 500 }, ref) => {
    const editorRef = useRef(null);
    const ckEditorInstance = useRef(null);
    const [editorId] = useState(`editor-${Math.random().toString(36).substr(2, 9)}`);
    const [isLoaded, setIsLoaded] = useState(false);

    useImperativeHandle(ref, () => ({
        insertText: (text) => {
            if (ckEditorInstance.current) {
                ckEditorInstance.current.insertText(text);
                const data = ckEditorInstance.current.getData();
                if (onChange) onChange(data);
            }
        },
        insertHtml: (html) => {
            if (ckEditorInstance.current) {
                ckEditorInstance.current.insertHtml(html);
                const data = ckEditorInstance.current.getData();
                if (onChange) onChange(data);
            }
        },
        getData: () => ckEditorInstance.current ? ckEditorInstance.current.getData() : (value || ''),
        focus: () => {
            if (ckEditorInstance.current) {
                ckEditorInstance.current.focus();
            }
        }
    }));

    useEffect(() => {
        const scriptId = 'ckeditor-script';
        let script = document.getElementById(scriptId);

        // Silenciar aviso de segurança no console
        const originalWarn = console.warn;
        console.warn = function (...args) {
            if (args[0] && typeof args[0] === 'string' && args[0].includes('CKEditor 4.22.1 version is not secure')) {
                return;
            }
            originalWarn.apply(console, args);
        };

        const init = () => {
            if (window.CKEDITOR) {
                setIsLoaded(true);
                initEditor();
            }
        };

        if (!window.CKEDITOR) {
            if (!script) {
                script = document.createElement('script');
                script.id = scriptId;
                script.src = "https://cdn.ckeditor.com/4.22.1/full/ckeditor.js";
                script.async = true;
                script.onload = init;
                document.body.appendChild(script);
            } else {
                script.addEventListener('load', init);
            }
        } else {
            init();
        }

        return () => {
            if (ckEditorInstance.current) {
                try {
                    ckEditorInstance.current.destroy(true);
                } catch (e) {
                    console.error("Error destroying CKEditor:", e);
                }
                ckEditorInstance.current = null;
            }
        };
    }, []);

    const initEditor = () => {
        if (!editorRef.current || (window.CKEDITOR && window.CKEDITOR.instances[editorId])) return;

        const config = {
            language: 'pt-br',
            height: height,
            placeholder: placeholder,
            allowedContent: true,
            // Desabilitar plugins que exigem licença comercial ou tokens de nuvem
            removePlugins: 'exportpdf,cloudservices,easyimage',
            extraPlugins: 'justify,colorbutton,font,panelbutton,floatpanel,button',
            autoParagraph: false,
            versionCheck: false,
            uiColor: '#ffffff',
            toolbar: [
                { name: 'document', items: ['Source', '-', 'Preview'] },
                { name: 'clipboard', items: ['Cut', 'Copy', 'Paste', 'PasteText', 'PasteFromWord', '-', 'Undo', 'Redo'] },
                { name: 'basicstyles', items: ['Bold', 'Italic', 'Underline', 'Strike', '-', 'RemoveFormat'] },
                { name: 'paragraph', items: ['NumberedList', 'BulletedList', '-', 'Outdent', 'Indent', '-', 'JustifyLeft', 'JustifyCenter', 'JustifyRight', 'JustifyBlock'] },
                { name: 'links', items: ['Link', 'Unlink'] },
                { name: 'insert', items: ['Table', 'HorizontalRule', 'SpecialChar'] },
                '/',
                { name: 'styles', items: ['Format', 'Font', 'FontSize'] },
                { name: 'colors', items: ['TextColor', 'BGColor'] },
                { name: 'tools', items: ['Maximize'] }
            ]
        };

        if (window.CKEDITOR) {
            try {
                const editor = window.CKEDITOR.replace(editorId, config);
                ckEditorInstance.current = editor;

                editor.on('instanceReady', () => {
                    editor.setData(value || '');
                });

                ['change', 'key', 'paste', 'selectionChange', 'blur'].forEach(evt => {
                    editor.on(evt, () => {
                        const data = editor.getData();
                        if (onChange) onChange(data);
                    });
                });
            } catch (e) {
                console.error("CKEDITOR replace error:", e);
            }
        }
    };

    // Update editor if value changes from outside
    useEffect(() => {
        if (ckEditorInstance.current && ckEditorInstance.current.status === 'ready') {
            const currentData = ckEditorInstance.current.getData();
            if (value !== currentData) {
                ckEditorInstance.current.setData(value || '');
            }
        }
    }, [value]);

    return (
        <div className="ckeditor-wrapper border border-slate-200 rounded-2xl overflow-hidden shadow-sm bg-white min-h-[200px]">
            <style dangerouslySetInnerHTML={{ __html: `
                .cke_notifications_area { display: none !important; }
            ` }} />
            {!isLoaded && (
                <div className="flex items-center justify-center p-12 text-slate-400 gap-3">
                    <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                    <span className="text-sm font-bold uppercase tracking-widest">Carregando Editor...</span>
                </div>
            )}
            <textarea 
                id={editorId} 
                ref={editorRef} 
                defaultValue={value}
                className={!isLoaded ? 'hidden' : ''}
            ></textarea>
        </div>
    );
});

export default RichTextEditor;
