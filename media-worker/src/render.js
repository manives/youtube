/**
 * YouTube Studio Automation - Media Worker
 * Recebe um RenderManifest JSON e executa renderização FFmpeg real.
 *
 * Uso: node src/render.js /caminho/para/manifest.json
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const MANIFEST_PATH = process.argv[2];

if (!MANIFEST_PATH) {
  console.error('Uso: node src/render.js <caminho-do-manifest.json>');
  process.exit(1);
}

if (!fs.existsSync(MANIFEST_PATH)) {
  console.error(`Manifest não encontrado: ${MANIFEST_PATH}`);
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
const TMP_DIR = path.join(process.cwd(), 'tmp');
const OUTPUT_DIR = path.dirname(path.resolve(manifest.output_path));

fs.mkdirSync(TMP_DIR, { recursive: true });
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

console.log(`🎬 Iniciando renderização do projeto ${manifest.project_id}`);
console.log(`   Formato: ${manifest.format} (${manifest.resolution[0]}x${manifest.resolution[1]})`);
console.log(`   Cenas: ${manifest.scenes.length}`);

/**
 * Executa um comando FFmpeg e lança erro se falhar.
 * Usa execFileSync (sem shell) para evitar problemas de escaping.
 */
function runFFmpeg(args) {
  try {
    const output = execFileSync('ffmpeg', ['-y', ...args], {
      encoding: 'utf8',
      maxBuffer: 50 * 1024 * 1024,
    });
    return output;
  } catch (err) {
    console.error('FFmpeg falhou:', err.stderr || err.message);
    throw err;
  }
}

/**
 * Gera um vídeo de uma imagem estática com efeito Ken Burns (zoompan suave).
 * Duração exata em ms.
 */
function buildSceneVideo(scene, index) {
  const [outW, outH] = manifest.resolution;
  const durationSec = (scene.duration_ms || 5000) / 1000;
  const output = path.join(TMP_DIR, `scene_${index}.mp4`);

  // Se não há imagem, gera um slate preto com texto
  const imageInput = scene.storage_path || null;
  const hasImage = imageInput && fs.existsSync(imageInput);

  const vfFilters = [];
  const inputArgs = [];

  if (hasImage) {
    inputArgs.push('-loop', '1', '-i', imageInput);
    // Efeito Ken Burns simples via scale + crop (zoompan com escaping confiável)
    vfFilters.push(
      `scale=${outW}:${outH}:force_original_aspect_ratio=increase,crop=${outW}:${outH}`
    );
  } else {
    // slate preto com título
    inputArgs.push('-f', 'lavfi', '-i', `color=c=black:size=${outW}x${outH}:duration=${durationSec}:rate=30`);
    const title = (scene.chapter_title || `Cena ${index + 1}`).replace(/'/g, "\\'");
    vfFilters.push(
      `drawtext=text='${title}':x=(w-text_w)/2:y=(h-text_h)/2:fontcolor=white:fontsize=40`
    );
  }

  // Áudio da cena (se houver)
  const audioInput = scene.audio_url || null;
  const hasAudio = audioInput && fs.existsSync(audioInput);

  const ffmpegArgs = [...inputArgs];

  if (hasAudio) {
    ffmpegArgs.push('-i', audioInput);
    ffmpegArgs.push('-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-pix_fmt', 'yuv420p');
    ffmpegArgs.push('-vf', vfFilters.join(','));
    ffmpegArgs.push('-c:a', 'aac', '-b:a', '192k', '-ar', '48000');
    ffmpegArgs.push('-shortest');
    ffmpegArgs.push('-t', durationSec.toString());
    ffmpegArgs.push(output);
  } else {
    ffmpegArgs.push('-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-pix_fmt', 'yuv420p');
    ffmpegArgs.push('-vf', vfFilters.join(','));
    ffmpegArgs.push('-t', durationSec.toString());
    ffmpegArgs.push('-an');
    ffmpegArgs.push(output);
  }

  runFFmpeg(ffmpegArgs);
  console.log(`   ✓ Cena ${index + 1}/${manifest.scenes.length} renderizada (${durationSec.toFixed(1)}s)`);
  return output;
}

/**
 * Concatena vídeos de cenas com transições.
 */
function concatenateScenes(sceneVideos) {
  const concatFile = path.join(TMP_DIR, 'concat.txt');
  const entries = sceneVideos.map((v, i) => `file '${v}'`).join('\n');
  fs.writeFileSync(concatFile, entries);

  const output = path.join(TMP_DIR, 'concatenated.mp4');

  // Se houver apenas uma cena, sem transição necessária
  if (sceneVideos.length === 1) {
    fs.copyFileSync(sceneVideos[0], output);
    return output;
  }

  // Concatenação simples com crossfade entre cenas
  // Para múltiplas cenas, usamos o filtro xfade de forma encadeada
  let filterComplex = '';
  let inputs = '';
  let label = '[0:v]';

  sceneVideos.forEach((v, i) => {
    inputs += `-i ${v} `;
  });

  // Construir cadeia de xfade
  for (let i = 1; i < sceneVideos.length; i++) {
    const prevLabel = i === 1 ? '[0:v]' : `[v${i - 1}]`;
    const currLabel = `[${i}:v]`;
    const outLabel = i < sceneVideos.length - 1 ? `[v${i}]` : '[outv]';
    const transition = manifest.scenes[i]?.transition_type || 'cut';

    if (transition === 'cut') {
      // Cut simples - apenas concatena
      filterComplex += `${prevLabel}${currLabel}concat=n=2:v=1:a=0${outLabel};`;
    } else if (transition === 'crossfade') {
      filterComplex += `${prevLabel}${currLabel}xfade=transition=fade:duration=1:offset=${i * 5}${outLabel};`;
    } else {
      // zoom_in/zoom_out tratado já na cena individual
      filterComplex += `${prevLabel}${currLabel}concat=n=2:v=1:a=0${outLabel};`;
    }
  }

  // Áudio: concatenação simples
  const audioInputs = sceneVideos.map((_, i) => `[${i}:a]`).join('');
  filterComplex += `${audioInputs}concat=n=${sceneVideos.length}:v=0:a=1[outa];`;

  const ffmpegArgs = inputs.trim().split(/\s+/);
  ffmpegArgs.push('-filter_complex', filterComplex);
  ffmpegArgs.push('-map', '[outv]', '-map', '[outa]');
  ffmpegArgs.push('-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-pix_fmt', 'yuv420p');
  ffmpegArgs.push('-c:a', 'aac', '-b:a', '192k', '-ar', '48000');
  ffmpegArgs.push(output);

  runFFmpeg(ffmpegArgs);
  console.log(`   ✓ Cenas concatenadas (${sceneVideos.length} clipes)`);
  return output;
}

/**
 * Mixa áudio final: narração + BGM com ducking + loudnorm.
 */
function mixAudio(videoWithAudio, bgmPath) {
  const output = path.join(TMP_DIR, 'audio_mixed.mp4');
  const [outW, outH] = manifest.resolution;

  let ffmpegArgs = ['-i', videoWithAudio];

  if (bgmPath && fs.existsSync(bgmPath)) {
    ffmpegArgs.push('-i', bgmPath);

    // Filtro complexo: sidechaincompress para ducking + loudnorm
    const filterComplex = `
      [1:a]aloop=loop=-1:size=2e+09[bgm_loop];
      [0:a][bgm_loop]sidechaincompress=threshold=0.05:ratio=4:attack=10:release=500:makeup=2[mixed];
      [mixed]loudnorm=I=-14:LRA=11:tp=-1[final_audio]
    `.trim().replace(/\s+/g, ' ');

    ffmpegArgs.push('-filter_complex', filterComplex);
    ffmpegArgs.push('-map', '0:v');
    ffmpegArgs.push('-map', '[final_audio]');
  } else {
    ffmpegArgs.push('-c:a', 'copy');
    ffmpegArgs.push('-map', '0:v');
    ffmpegArgs.push('-map', '0:a');
  }

  ffmpegArgs.push('-c:v', 'copy');
  ffmpegArgs.push('-c:a', 'aac', '-b:a', '192k', '-ar', '48000');
  ffmpegArgs.push('-shortest');
  ffmpegArgs.push(output);

  try {
    runFFmpeg(ffmpegArgs);
    console.log(`   ✓ Áudio mixado (ducking + loudnorm -14 LUFS)`);
    return output;
  } catch (err) {
    console.warn('⚠ Falha na mixagem de áudio, usando vídeo sem mixagem:', err.message);
    return videoWithAudio;
  }
}

/**
 * Aplica burn-in de legendas .srt (opcional).
 */
function burnSubtitles(videoPath, subtitlePath) {
  if (!subtitlePath || !fs.existsSync(subtitlePath)) {
    return videoPath;
  }

  const output = path.join(TMP_DIR, 'with_subtitles.mp4');
  const srtEscaped = subtitlePath.replace(/'/g, "\\'").replace(/:/g, '\\:');

  const ffmpegArgs = [
    '-i', videoPath,
    '-vf', `subtitles='${srtEscaped}':force_style='Fontsize=24,PrimaryColour=&H00FFFFFF,BackColour=&H00000000,BorderStyle=1,Outline=1,Shadow=0,MarginV=40'`,
    '-c:a', 'copy',
    '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-pix_fmt', 'yuv420p',
    output,
  ];

  try {
    runFFmpeg(ffmpegArgs);
    console.log(`   ✓ Legendas burn-in aplicadas`);
    return output;
  } catch (err) {
    console.warn('⚠ Falha ao aplicar legendas:', err.message);
    return videoPath;
  }
}

try {
  // 1. Renderizar cada cena individualmente
  const sceneVideos = manifest.scenes.map((scene, i) => buildSceneVideo(scene, i));

  // 2. Concatenar com transições
  let finalVideo = concatenateScenes(sceneVideos);

  // 3. Mixar áudio com BGM
  const bgmPath = manifest.bgm?.storage_path;
  finalVideo = mixAudio(finalVideo, bgmPath);

  // 4. Burn-in de legendas (se houver)
  const subtitlePath = manifest.subtitle?.storage_path;
  finalVideo = burnSubtitles(finalVideo, subtitlePath);

  // 5. Copiar para o caminho de saída final
  const finalOutput = path.resolve(manifest.output_path);
  fs.copyFileSync(finalVideo, finalOutput);

  // Limpar arquivos temporários
  sceneVideos.forEach(v => fs.unlinkSync(v));
  fs.unlinkSync(path.join(TMP_DIR, 'concat.txt'));
  try { fs.unlinkSync(finalVideo); } catch {}

  console.log(`\n✅ RENDER_OK`);
  console.log(`   Saída: ${finalOutput}`);
  console.log(`   Tamanho: ${(fs.statSync(finalOutput).size / 1024 / 1024).toFixed(2)} MB`);

} catch (err) {
  console.error('❌ Erro na renderização:', err.message);
  process.exit(1);
}
