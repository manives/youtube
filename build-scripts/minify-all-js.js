#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { minify } from 'terser';
import JavaScriptObfuscator from 'javascript-obfuscator';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configurações
const config = {
    publicJsDir: path.join(__dirname, '../public/js'),
    backupDir: path.join(__dirname, '../public/js/.backup-production'),
    
    // Arquivos a serem ignorados
    ignoreFiles: [
        '.backup-production',  // Diretório de backup
        '.backup',            // Outro diretório de backup  
        'version.json',       // Arquivo de metadados
        '.gitignore',         // Git ignore
    ],
    
    // Arquivos já minificados (não processar novamente)
    alreadyMinified: [
        'fingerprintjs.min.js',  // Já é uma biblioteca minificada
    ],
    
    // Configurações do Terser
    terserConfig: {
        compress: {
            drop_console: true,
            drop_debugger: true,
            passes: 2,
            dead_code: true,
            conditionals: true,
            evaluate: true,
            booleans: true,
            unused: true,
            if_return: true,
            join_vars: true,
        },
        mangle: {
            toplevel: true,
            safari10: true,
        },
        format: {
            comments: false,
            beautify: false,
        },
    },
    
    // Configurações do Obfuscator (Seguro para múltiplos arquivos)
    obfuscatorConfig: {
        compact: true,
        controlFlowFlattening: false,  // Reduzido para evitar conflitos
        controlFlowFlatteningThreshold: 0.1,
        deadCodeInjection: false,      // Desabilitado para evitar conflitos
        deadCodeInjectionThreshold: 0,
        debugProtection: false,
        debugProtectionInterval: 0,
        disableConsoleOutput: true,
        identifierNamesGenerator: 'mangled',  // Mais seguro que hexadecimal
        log: false,
        renameGlobals: false,          // CRÍTICO: não renomear globais
        rotateStringArray: true,
        selfDefending: false,          // Desabilitado para evitar conflitos
        shuffleStringArray: true,
        splitStrings: false,           // Desabilitado para evitar problemas
        splitStringsChunkLength: 5,
        stringArray: true,
        stringArrayThreshold: 0.5,     // Reduzido para maior compatibilidade
        transformObjectKeys: false,    // Desabilitado para preservar jQuery
        unicodeEscapeSequence: false,
        seed: Math.floor(Math.random() * 10000), // Seed único por arquivo
    },
};

// Funções auxiliares
function ensureDirectoryExists(dir) {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
        console.log(`📁 Diretório criado: ${dir}`);
    }
}

function getFileSize(filePath) {
    const stats = fs.statSync(filePath);
    return (stats.size / 1024).toFixed(2); // KB
}

function shouldIgnoreFile(fileName) {
    return config.ignoreFiles.some(ignore => fileName.includes(ignore)) ||
           config.alreadyMinified.includes(fileName) ||
           fileName.startsWith('.') ||
           !fileName.endsWith('.js');
}

async function processFile(filePath, relativePath) {
    console.log(`🔄 Processando: ${relativePath}`);
    
    try {
        // Ler arquivo original
        const originalCode = fs.readFileSync(filePath, 'utf8');
        const originalSize = getFileSize(filePath);
        
        // Fazer backup do arquivo original
        const backupPath = path.join(config.backupDir, relativePath);
        ensureDirectoryExists(path.dirname(backupPath));
        fs.writeFileSync(backupPath, originalCode);
        
        // Primeira etapa: Minificação com Terser
        console.log(`   ⚡ Minificando...`);
        const minifiedResult = await minify(originalCode, config.terserConfig);
        
        if (minifiedResult.error) {
            throw new Error(`Erro na minificação: ${minifiedResult.error}`);
        }
        
        // Segunda etapa: Obfuscação com JavaScript Obfuscator
        console.log(`   🔒 Obfuscando...`);
        
        // Configuração personalizada com seed único por arquivo
        const uniqueConfig = {
            ...config.obfuscatorConfig,
            seed: Math.floor(Math.random() * 100000) + Date.now(), // Seed verdadeiramente único
        };
        
        const obfuscatedResult = JavaScriptObfuscator.obfuscate(
            minifiedResult.code, 
            uniqueConfig
        );
        
        // Escrever arquivo processado (substitui o original)
        fs.writeFileSync(filePath, obfuscatedResult.getObfuscatedCode());
        
        const finalSize = getFileSize(filePath);
        const reduction = ((originalSize - finalSize) / originalSize * 100).toFixed(1);
        
        console.log(`   ✅ ${relativePath}: ${originalSize}KB → ${finalSize}KB (${reduction}% redução)`);
        
        return {
            file: relativePath,
            originalSize: parseFloat(originalSize),
            finalSize: parseFloat(finalSize),
            reduction: parseFloat(reduction)
        };
        
    } catch (error) {
        console.error(`❌ Erro ao processar ${relativePath}:`, error.message);
        return null;
    }
}

// Função recursiva para encontrar todos os arquivos JS
function findAllJSFiles(dir, baseDir = dir) {
    let jsFiles = [];
    
    if (!fs.existsSync(dir)) {
        return jsFiles;
    }
    
    const items = fs.readdirSync(dir);
    
    for (const item of items) {
        const itemPath = path.join(dir, item);
        const stat = fs.statSync(itemPath);
        
        if (stat.isDirectory()) {
            // Recursão para subdiretórios
            jsFiles = jsFiles.concat(findAllJSFiles(itemPath, baseDir));
        } else if (stat.isFile() && item.endsWith('.js')) {
            const relativePath = path.relative(baseDir, itemPath);
            if (!shouldIgnoreFile(item)) {
                jsFiles.push({
                    fullPath: itemPath,
                    relativePath: relativePath
                });
            }
        }
    }
    
    return jsFiles;
}

async function main() {
    console.log('🚀 Processando TODOS os arquivos JavaScript de public/js/...\n');
    
    // Encontrar todos os arquivos JS
    const allJSFiles = findAllJSFiles(config.publicJsDir);
    
    if (allJSFiles.length === 0) {
        console.log('⚠️  Nenhum arquivo JavaScript encontrado para processar.');
        return;
    }
    
    console.log(`📋 Encontrados ${allJSFiles.length} arquivos para processar:\n`);
    
    // Processar cada arquivo
    const results = [];
    let totalOriginalSize = 0;
    let totalFinalSize = 0;
    
    for (const fileInfo of allJSFiles) {
        const result = await processFile(fileInfo.fullPath, fileInfo.relativePath);
        if (result) {
            results.push(result);
            totalOriginalSize += result.originalSize;
            totalFinalSize += result.finalSize;
        }
    }
    
    // Relatório final
    const totalReduction = ((totalOriginalSize - totalFinalSize) / totalOriginalSize * 100).toFixed(1);
    
    console.log('\n📊 RELATÓRIO FINAL:');
    console.log('═'.repeat(50));
    console.log(`📁 Arquivos processados: ${results.length}`);
    console.log(`📈 Tamanho original total: ${totalOriginalSize.toFixed(2)}KB`);
    console.log(`📉 Tamanho final total: ${totalFinalSize.toFixed(2)}KB`);
    console.log(`🎯 Redução total: ${totalReduction}%`);
    console.log('═'.repeat(50));
    
    console.log('\n✅ Processo concluído!');
    console.log(`💾 Backups salvos em: ${config.backupDir}`);
    console.log(`🔄 Todos os arquivos JS foram minificados e obfuscados`);
    
    // Criar arquivo de versão
    const versionInfo = {
        buildDate: new Date().toISOString(),
        buildType: 'production-all',
        version: '1.0.0',
        minified: true,
        obfuscated: true,
        totalFiles: results.length,
        totalSizeReduction: `${totalReduction}%`
    };
    
    fs.writeFileSync(
        path.join(config.publicJsDir, 'version.json'),
        JSON.stringify(versionInfo, null, 2)
    );
    
    console.log(`📄 Arquivo de versão criado: ${path.join(config.publicJsDir, 'version.json')}`);
}

// Executar apenas se for chamado diretamente
if (import.meta.url === `file://${process.argv[1]}`) {
    main().catch(console.error);
}

export { main };
