#!/usr/bin/env node
/**
 * TopMídia Remotion Local Worker
 * Worker autônomo para renderização de vídeos em alta fidelidade.
 * Conecta-se à API Laravel do Compositor.top, processa os jobs da fila e devolve o MP4 pronto.
 * 
 * Uso:
 *   node worker.mjs --once                 # Processa 1 ciclo da fila e encerra (ideal para Cron)
 *   node worker.mjs --daemon               # Executa continuamente monitorando a fila
 *   node worker.mjs --server http://url    # Especifica a URL do servidor
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Carrega variáveis de ambiente básicas de .env (se existir localmente ou na raiz do projeto)
function loadEnv() {
  const envPaths = [
    path.join(__dirname, '.env'),
    path.join(__dirname, '..', '.env'),
  ];
  const envVars = {};

  for (const envPath of envPaths) {
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf8');
      for (const line of content.split('\n')) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx !== -1) {
          const key = trimmed.slice(0, eqIdx).trim();
          let val = trimmed.slice(eqIdx + 1).trim();
          if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
            val = val.slice(1, -1);
          }
          if (!envVars[key]) envVars[key] = val;
        }
      }
    }
  }
  return envVars;
}

const env = loadEnv();

// Parsing de argumentos CLI
const args = process.argv.slice(2);
const isOnce = args.includes('--once') || (!args.includes('--daemon') && !args.includes('-d'));
const isDaemon = args.includes('--daemon') || args.includes('-d');

function getArgValue(flag, fallback) {
  const idx = args.indexOf(flag);
  if (idx !== -1 && args[idx + 1]) {
    return args[idx + 1];
  }
  return fallback;
}

const SERVER_URL = (getArgValue('--server', env.SERVER_URL || env.APP_URL || 'http://127.0.0.1:8000')).replace(/\/$/, '');
const WORKER_SECRET = getArgValue('--secret', env.TOPMIDIA_WORKER_SECRET || 'compositortop_worker_secret_2026');
const safeHost = (os.hostname() || 'imac').replace(/\.local$/i, '').replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase();
const WORKER_ID = getArgValue('--worker-id', `worker-${safeHost}-${process.pid}`);
const POLL_INTERVAL = parseInt(getArgValue('--interval', env.POLL_INTERVAL_SEC || '10'), 10) * 1000;
const TEMP_DIR = path.join(__dirname, 'temp');

if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}

const serverClean = SERVER_URL.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
const LOCKFILE = `/tmp/topmidia-worker_${serverClean}.lock`;
const HEARTBEAT_FILE = `/tmp/topmidia-worker_${serverClean}_heartbeat.json`;
const GLOBAL_HEARTBEAT_FILE = `/tmp/topmidia-worker_heartbeat.json`;

/**
 * Atualiza o arquivo de Heartbeat local para monitoramento pelo S.O. e Watchdog
 */
function updateLocalHeartbeat(status = 'idle', jobId = null, progress = 0) {
  try {
    const data = {
      pid: process.pid,
      timestamp: Math.floor(Date.now() / 1000),
      iso: new Date().toISOString(),
      server: SERVER_URL,
      status, // 'idle' | 'rendering' | 'uploading'
      job_id: jobId,
      progress,
      memory_mb: Math.round(process.memoryUsage().rss / 1024 / 1024),
    };
    fs.writeFileSync(HEARTBEAT_FILE, JSON.stringify(data, null, 2));
    fs.writeFileSync(GLOBAL_HEARTBEAT_FILE, JSON.stringify(data, null, 2));
  } catch (_) {}
}

// Evita instâncias concorrentes
if (fs.existsSync(LOCKFILE)) {
  const existingPid = parseInt(fs.readFileSync(LOCKFILE, 'utf8').trim(), 10);
  if (existingPid && !isNaN(existingPid) && existingPid !== process.pid) {
    try {
      process.kill(existingPid, 0); // Testa se o processo ainda existe
      console.log(`[Worker] Outra instância do worker já está ativa (PID ${existingPid}). Encerrando.`);
      process.exit(0);
    } catch (_) {
      // Processo anterior morreu, lock antigo
    }
  }
}

try {
  fs.writeFileSync(LOCKFILE, String(process.pid));
  updateLocalHeartbeat('idle');
} catch (_) {}

function cleanupLock() {
  try {
    if (fs.existsSync(LOCKFILE)) {
      const pidInFile = parseInt(fs.readFileSync(LOCKFILE, 'utf8').trim(), 10);
      if (pidInFile === process.pid) {
        fs.unlinkSync(LOCKFILE);
      }
    }
  } catch (_) {}
}

process.on('exit', cleanupLock);

console.log('='.repeat(65));
console.log('   TOPMÍDIA REMOTION LOCAL WORKER');
console.log('='.repeat(65));
console.log(`• Servidor:     ${SERVER_URL}`);
console.log(`• Worker ID:    ${WORKER_ID}`);
console.log(`• Modo:         ${isOnce ? 'ONCE (Executa 1 vez e finaliza - Cron)' : `DAEMON (Loop contínuo a cada ${POLL_INTERVAL / 1000}s)`}`);
console.log(`• Pasta Temp:   ${TEMP_DIR}`);
console.log('='.repeat(65));

let cachedBundleLocation = null;

/**
 * Compila o bundle do Remotion uma única vez para máxima performance
 */
async function getRemotionBundle() {
  if (cachedBundleLocation && fs.existsSync(cachedBundleLocation)) {
    return cachedBundleLocation;
  }
  console.log('[Remotion] Compilando bundle da composição TopMidiaVideo...');
  const { bundle } = await import('@remotion/bundler');
  cachedBundleLocation = await bundle({
    entryPoint: path.join(__dirname, 'src', 'index.ts'),
    webpackOverride: (config) => config,
  });
  console.log('[Remotion] Bundle pronto em:', cachedBundleLocation);
  return cachedBundleLocation;
}

/**
 * Baixa uma imagem remota e converte para Base64 Data URI
 * para carregamento 100% livre de bloqueios CORS no Chromium
 */
async function downloadImageAsDataUri(url) {
  if (!url || typeof url !== 'string') return null;
  if (url.startsWith('data:')) return url;

  let fetchUrl = url;

  // Se for caminho relativo na pasta public do Laravel
  if (!fetchUrl.startsWith('http://') && !fetchUrl.startsWith('https://') && !fetchUrl.startsWith('file://')) {
    const localCheck = path.resolve(__dirname, '..', 'public', fetchUrl.replace(/^\//, ''));
    if (fs.existsSync(localCheck)) {
      const buffer = fs.readFileSync(localCheck);
      const ext = path.extname(localCheck).toLowerCase().replace('.', '') || 'jpeg';
      const mime = ext === 'png' ? 'image/png' : (ext === 'svg' ? 'image/svg+xml' : 'image/jpeg');
      return `data:${mime};base64,${buffer.toString('base64')}`;
    }
    // Se não existir localmente, resolve através do SERVER_URL
    fetchUrl = `${SERVER_URL}/${fetchUrl.replace(/^\//, '')}`;
  }

  try {
    const res = await fetch(fetchUrl, {
      headers: {
        'User-Agent': 'curl/8.7.1',
      },
    });
    if (!res.ok) {
      console.warn(`[Asset] Imagem não encontrada: ${fetchUrl} (HTTP ${res.status})`);
      return null;
    }
    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const mime = res.headers.get('content-type') || 'image/jpeg';
    return `data:${mime};base64,${buffer.toString('base64')}`;
  } catch (err) {
    console.warn(`[Asset] Erro ao carregar imagem ${fetchUrl}:`, err.message);
    return null;
  }
}

/**
 * Consulta a API do Laravel se há algum job pendente
 */
async function pollJob() {
  try {
    const res = await fetch(`${SERVER_URL}/api/topmidia/process`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Worker-Secret': WORKER_SECRET,
        'User-Agent': 'curl/8.7.1',
      },
      body: JSON.stringify({
        worker_id: WORKER_ID,
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      console.error(`[Poll] Erro na requisição HTTP ${res.status}:`, text);
      return null;
    }

    const data = await res.json();
    return data;
  } catch (err) {
    console.error('[Poll] Erro de conexão com o servidor:', err.message);
    return null;
  }
}

/**
 * Reporta falha do job para a API
 */
async function reportFailure(jobId, errorMessage) {
  try {
    console.log(`[Job #${jobId}] Reportando falha: ${errorMessage}`);
    const res = await fetch(`${SERVER_URL}/api/topmidia/fail`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Worker-Secret': WORKER_SECRET,
        'User-Agent': 'curl/8.7.1',
      },
      body: JSON.stringify({
        job_id: jobId,
        error: errorMessage,
        worker_id: WORKER_ID,
      }),
    });
    if (!res.ok) {
      console.error(`[Job #${jobId}] Falha ao reportar erro para API: HTTP ${res.status}`);
    }
  } catch (err) {
    console.error(`[Job #${jobId}] Erro ao contatar API de falha:`, err.message);
  }
}

/**
 * Envia batimento cardíaco com progresso de renderização para o servidor
 * e retorna se o job foi cancelado remotamente.
 */
let lastHeartbeatTime = 0;
async function sendHeartbeat(jobId, percent, force = false) {
  const now = Date.now();
  if (!force && now - lastHeartbeatTime < 2500 && percent !== 100) {
    return { cancelled: false, skipped: true };
  }
  lastHeartbeatTime = now;

  try {
    const res = await fetch(`${SERVER_URL}/api/topmidia/heartbeat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Worker-Secret': WORKER_SECRET,
        'User-Agent': 'curl/8.7.1',
      },
      body: JSON.stringify({
        worker_id: WORKER_ID,
        job_id: jobId,
        progress: percent,
      }),
    });
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      return { cancelled: Boolean(data?.cancelled) };
    }
  } catch (_) {}
  return { cancelled: false };
}

/**
 * Faz upload do arquivo MP4 final para a API do Laravel
 */
async function uploadVideo(jobId, videoPath) {
  console.log(`[Job #${jobId}] Fazendo upload do vídeo final (${(fs.statSync(videoPath).size / 1024 / 1024).toFixed(2)} MB)...`);

  const fileBuffer = fs.readFileSync(videoPath);
  const blob = new Blob([fileBuffer], { type: 'video/mp4' });

  const formData = new FormData();
  formData.append('job_id', String(jobId));
  formData.append('video', blob, `job_${jobId}.mp4`);

  const res = await fetch(`${SERVER_URL}/api/topmidia/save`, {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'X-Worker-Secret': WORKER_SECRET,
      'User-Agent': 'curl/8.7.1',
    },
    body: formData,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Falha no upload (HTTP ${res.status}): ${text}`);
  }

  const result = await res.json();
  return result;
}

/**
 * Processa um job de vídeo completo
 */
async function processJob(jobData) {
  const job = jobData.job;
  const payload = job.payload || {};
  const jobId = job.id;
  const format = job.format || payload.format || '1:1';
  const duration = Number(job.duration || payload.duration || 15);
  const isPromoter = job.composer_id === 'promoter' || payload.is_promoter === true;

  console.log(`\n>>> [Job #${jobId}] INICIANDO RENDERIZAÇÃO`);
  console.log(`    • Formato:  ${format}`);
  console.log(`    • Duração:  ${duration}s`);
  console.log(`    • Música:   ${payload.title || 'Sem título'}`);
  console.log(`    • Tipo:     ${isPromoter ? 'PROMOTER (Somente com legenda • Sem fotos/URLs)' : (payload.composers?.[0]?.name || 'Autor')}`);

  updateLocalHeartbeat('rendering', jobId, 0);
  const tempJobFiles = [];

  // Limpeza preventiva de processos filhos órfãos residuais
  try {
    execSync('pkill -f "chrome-headless-shell"', { stdio: 'ignore' });
    execSync('pkill -f "remotion.*ffmpeg"', { stdio: 'ignore' });
  } catch (_) {}

  try {
    // 1. Preparar assets de imagem
    let processedCoverUrl = null;
    if (payload.cover_url) {
      processedCoverUrl = await downloadImageAsDataUri(payload.cover_url);
    }

    let processedLogoUrl = null;
    const rawLogoUrl = payload.logo_url || '/images/logo-branca-1000.png';
    processedLogoUrl = await downloadImageAsDataUri(rawLogoUrl);

    const processedComposers = [];
    if (!isPromoter && payload.composers && Array.isArray(payload.composers)) {
      console.log(`[Job #${jobId}] Processando capas e fotos de compositores...`);
      for (const comp of payload.composers) {
        let avatarData = null;
        const rawAvatar = comp.avatar || comp.photo || comp.photo_url || comp.foto || null;
        if (rawAvatar) {
          avatarData = await downloadImageAsDataUri(rawAvatar);
          if (avatarData) {
            console.log(`[Job #${jobId}] Foto do compositor ${comp.name || comp.id} carregada com sucesso`);
          } else {
            console.warn(`[Job #${jobId}] Falha ao converter foto do compositor ${comp.name || comp.id} (${rawAvatar})`);
          }
        }
        processedComposers.push({
          ...comp,
          avatar: avatarData || rawAvatar || null,
        });
      }
    } else if (isPromoter) {
      console.log(`[Job #${jobId}] Modo Promoter ativo: fotos de usuários e URLs de vitrines ocultadas.`);
    }

    // Áudio: Remotion baixa e multiplexa via FFmpeg através de URLs HTTP/HTTPS
    let audioUrlToUse = payload.audio_url || null;
    if (audioUrlToUse && !audioUrlToUse.startsWith('http://') && !audioUrlToUse.startsWith('https://')) {
      const localAudio = path.resolve(__dirname, '..', 'public', audioUrlToUse.replace(/^\//, ''));
      if (fs.existsSync(localAudio)) {
        audioUrlToUse = `file://${localAudio}`;
      } else {
        audioUrlToUse = `${SERVER_URL}/${audioUrlToUse.replace(/^\//, '')}`;
      }
    }
    if (audioUrlToUse) {
      console.log(`[Job #${jobId}] Trilha sonora: ${audioUrlToUse}`);
    } else {
      console.log(`[Job #${jobId}] Renderizando sem trilha sonora`);
    }

    const inputProps = {
      ...payload,
      format,
      duration,
      audio_url: audioUrlToUse,
      cover_url: processedCoverUrl || payload.cover_url || null,
      logo_url: processedLogoUrl || payload.logo_url || null,
      composers: isPromoter ? [] : processedComposers,
      is_promoter: isPromoter,
      show_lyrics: isPromoter ? true : (payload.show_lyrics ?? true),
      show_progress_bar: isPromoter ? true : (payload.show_progress_bar ?? true),
      show_equalizer: isPromoter ? false : (payload.show_equalizer ?? false),
      hide_composer_photo: isPromoter ? true : (payload.hide_composer_photo ?? false),
      hide_composer_url: isPromoter ? true : (payload.hide_composer_url ?? false),
      active_highlight_id: isPromoter ? 'promoter' : payload.active_highlight_id,
    };

    // 2. Compilar Remotion bundle
    const bundleLocation = await getRemotionBundle();

    // Verifica se o job já foi cancelado antes mesmo de iniciar a renderização
    const preStartHeartbeat = await sendHeartbeat(jobId, 0, true);
    if (preStartHeartbeat?.cancelled) {
      console.log(`⛔ [Job #${jobId}] Cancelamento detectado antes da renderização. Pulando job.\n`);
      return false;
    }

    // 3. Selecionar Composição
    const { selectComposition, renderMedia, makeCancelSignal } = await import('@remotion/renderer');
    const { cancelSignal, cancel: triggerRemotionCancel } = makeCancelSignal();

    const composition = await selectComposition({
      serveUrl: bundleLocation,
      id: 'TopMidiaVideo',
      inputProps,
    });

    console.log(`[Job #${jobId}] Configuração: ${composition.width}x${composition.height} @ ${composition.fps}fps (${composition.durationInFrames} quadros)`);

    const outputMp4Path = path.join(TEMP_DIR, `job_${jobId}_${job.uuid || Date.now()}.mp4`);
    tempJobFiles.push(outputMp4Path);

    let lastLoggedPercent = -1;
    let currentPercent = 0;
    let isJobCancelled = false;
    const startTime = Date.now();

    // 4. Renderizar vídeo MP4 via FFmpeg + Chromium Headless
    console.log(`[Job #${jobId}] Renderizando quadros e multiplexando áudio com FFmpeg...`);
    
    let lastProgressTime = Date.now();
    let watchdogTimer = null;
    let cancelCheckTimer = null;
    let rejectCancelPromise = null;

    const abortLocalRender = () => {
      if (isJobCancelled) return;
      isJobCancelled = true;
      console.log(`\n⛔ [Job #${jobId}] CANCELAMENTO DETECTADO PELO SERVIDOR! Interrompendo renderização local...`);
      if (cancelCheckTimer) clearInterval(cancelCheckTimer);
      if (watchdogTimer) clearInterval(watchdogTimer);
      try {
        triggerRemotionCancel();
      } catch (_) {}
      try {
        execSync('pkill -f "chrome-headless-shell"', { stdio: 'ignore' });
        execSync('pkill -f "remotion.*ffmpeg"', { stdio: 'ignore' });
      } catch (_) {}
      if (rejectCancelPromise) {
        const cancelErr = new Error('JOB_CANCELLED_BY_SERVER');
        cancelErr.isCancelled = true;
        rejectCancelPromise(cancelErr);
      }
    };

    const cancelPromise = new Promise((_, reject) => {
      rejectCancelPromise = reject;
      // Verifica a cada 2.5s se o job foi cancelado na fila do servidor
      cancelCheckTimer = setInterval(async () => {
        if (isJobCancelled) return;
        const hb = await sendHeartbeat(jobId, currentPercent, true);
        if (hb?.cancelled) {
          abortLocalRender();
        }
      }, 2500);
    });

    const renderPromise = renderMedia({
      composition,
      serveUrl: bundleLocation,
      codec: 'h264',
      pixelFormat: 'yuv420p',
      outputLocation: outputMp4Path,
      inputProps,
      cancelSignal,
      concurrency: format === '16:9' ? 1 : Math.min(2, os.cpus().length || 1),
      chromiumOptions: {
        disableWebSecurity: true,
        gl: 'angle',
      },
      timeoutInMilliseconds: 120000,
      onProgress: ({ renderedFrames }) => {
        lastProgressTime = Date.now();
        const total = composition.durationInFrames;
        const percent = Math.floor((renderedFrames / total) * 100);
        currentPercent = percent;
        updateLocalHeartbeat('rendering', jobId, percent);
        if (percent % 10 === 0 && percent !== lastLoggedPercent) {
          lastLoggedPercent = percent;
          const elapsedSec = ((Date.now() - startTime) / 1000).toFixed(1);
          console.log(`    [Render] ${percent}% concluído (${renderedFrames}/${total} quadros, ${elapsedSec}s)`);
          sendHeartbeat(jobId, percent).then((hb) => {
            if (hb?.cancelled) abortLocalRender();
          }).catch(() => {});
        }
      },
    });
    // Evita UnhandledPromiseRejection caso renderPromise rejeite após cancelPromise já ter vencido o race
    renderPromise.catch(() => {});

    const watchdogPromise = new Promise((_, reject) => {
      watchdogTimer = setInterval(() => {
        const stalledSeconds = (Date.now() - lastProgressTime) / 1000;
        if (stalledSeconds > 120) {
          clearInterval(watchdogTimer);
          console.error(`[Job #${jobId}] Watchdog: Nenhuma evolução na renderização há mais de 120s. Abortando processo travado...`);
          try {
            triggerRemotionCancel();
          } catch (_) {}
          try {
            execSync('pkill -f "chrome-headless-shell"', { stdio: 'ignore' });
            execSync('pkill -f "remotion.*ffmpeg"', { stdio: 'ignore' });
          } catch (_) {}
          reject(new Error(`Timeout de renderização: nenhum quadro processado nos últimos ${Math.round(stalledSeconds)}s.`));
        }
      }, 10000);
    });

    try {
      await Promise.race([renderPromise, watchdogPromise, cancelPromise]);
    } finally {
      if (watchdogTimer) clearInterval(watchdogTimer);
      if (cancelCheckTimer) clearInterval(cancelCheckTimer);
    }

    // Verificação final antes de enviar o arquivo (evita upload de job cancelado no último segundo)
    const preUploadCheck = await sendHeartbeat(jobId, 100, true);
    if (isJobCancelled || preUploadCheck?.cancelled) {
      console.log(`⛔ [Job #${jobId}] Job cancelado antes do upload. Removendo arquivo temporário local...\n`);
      for (const f of tempJobFiles) {
        try {
          if (fs.existsSync(f)) fs.unlinkSync(f);
        } catch (_) {}
      }
      return false;
    }

    const totalElapsedSec = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`[Job #${jobId}] Renderização concluída em ${totalElapsedSec}s!`);

    // 5. Upload do vídeo para o Laravel
    updateLocalHeartbeat('uploading', jobId, 100);
    const uploadRes = await uploadVideo(jobId, outputMp4Path);
    if (uploadRes?.cancelled) {
      console.log(`⛔ [Job #${jobId}] Upload descartado pelo servidor (job cancelado).`);
    } else {
      console.log(`[Job #${jobId}] Vídeo salvo com sucesso na plataforma:`, uploadRes.video?.url || uploadRes.message);
    }

    // 6. Limpar arquivos temporários
    for (const f of tempJobFiles) {
      try {
        if (fs.existsSync(f)) fs.unlinkSync(f);
      } catch (_) {}
    }

    updateLocalHeartbeat('idle');
    console.log(`>>> [Job #${jobId}] FINALIZADO COM SUCESSO!\n`);
    return true;
  } catch (err) {
    updateLocalHeartbeat('idle');
    // Limpa arquivos temporários locais em qualquer erro ou cancelamento
    for (const f of tempJobFiles) {
      try {
        if (fs.existsSync(f)) fs.unlinkSync(f);
      } catch (_) {}
    }

    if (err?.isCancelled || err?.message === 'JOB_CANCELLED_BY_SERVER') {
      console.log(`✅ [Job #${jobId}] Renderização abortada e arquivos temporários locais removidos com sucesso.\n`);
      return false;
    }

    console.error(`[Job #${jobId}] ERRO DURANTE PROCESSAMENTO:`, err.message);
    await reportFailure(jobId, err.message || 'Erro durante a renderização no Worker.');

    return false;
  }
}

/**
 * Loop principal de execução
 */
async function main() {
  let isRunning = true;

  process.on('SIGINT', () => {
    console.log('\n[Worker] Encerrando por SIGINT...');
    isRunning = false;
    cleanupLock();
    process.exit(0);
  });

  process.on('SIGTERM', () => {
    console.log('\n[Worker] Encerrando por SIGTERM...');
    isRunning = false;
    cleanupLock();
    process.exit(0);
  });

  let pollCount = 0;
  let completedJobsCount = 0;
  do {
    pollCount++;
    updateLocalHeartbeat('idle');
    const pollResult = await pollJob();

    if (pollResult?.success && pollResult?.has_job && pollResult?.job) {
      await processJob(pollResult);
      completedJobsCount++;

      // Reciclagem preventiva de processos no modo daemon para garantir 0 acúmulo de memória no Chromium/V8
      if (isDaemon && completedJobsCount >= 8) {
        console.log(`[Worker] Ciclo de ${completedJobsCount} jobs finalizado. Reiniciando processo para limpeza preventiva de memória...`);
        cleanupLock();
        try {
          const { spawn } = await import('node:child_process');
          const child = spawn(process.argv[0], process.argv.slice(1), {
            detached: true,
            stdio: 'inherit'
          });
          child.unref();
        } catch (_) {}
        process.exit(0);
      }
    } else if (pollResult?.success && !pollResult?.has_job) {
      if (isOnce) {
        console.log('[Worker] Nenhum job pendente no momento. Modo --once finalizado.');
        break;
      }
      if (isDaemon && pollCount % 6 === 0) {
        const now = new Date().toLocaleTimeString('pt-BR');
        console.log(`[Worker Daemon] [${now}] Conectado ao servidor. Fila vazia (aguardando novos jobs)...`);
      }
    }

    if (isDaemon && isRunning) {
      await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL));
    }
  } while (isDaemon && isRunning);
}

main().catch((err) => {
  console.error('[Worker Fatal Error]:', err);
  process.exit(1);
});
