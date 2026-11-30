"""
Módulo de Separação de Stems de Áudio
Isola o algoritmo/modelo de source separation do restante da aplicação.
Permite trocar ou expandir modelos (Demucs, Spleeter, etc.) sem alterar o Laravel ou React.
"""

import os
import re
import sys
import shutil
import subprocess
from pathlib import Path

os.environ["PYTHONWARNINGS"] = "ignore"


class StemSeparator:
    def __init__(self, preferred_device=None):
        self.device = preferred_device or self._detect_best_device()
        self.demucs_bin = self._find_demucs_binary()

    def _detect_best_device(self) -> str:
        """Detecta o melhor dispositivo disponível (MPS para Mac Apple Silicon ou CPU)"""
        import warnings
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            try:
                import torch
                if hasattr(torch.backends, 'mps') and torch.backends.mps.is_available():
                    return 'mps'
                if hasattr(torch, 'cuda') and torch.cuda.is_available():
                    return 'cuda'
            except Exception:
                pass
        return 'cpu'

    def _find_demucs_binary(self) -> list:
        """Localiza o binário ou comando executável do Demucs no sistema"""
        # 1. Caminho explícito conhecido no Mac
        if os.path.exists('/usr/local/bin/demucs'):
            return ['/usr/local/bin/demucs']
        
        # 2. Busca no PATH
        which_demucs = shutil.which('demucs')
        if which_demucs:
            return [which_demucs]

        # 3. Execução como módulo python
        python_bin = sys.executable or 'python3'
        return [python_bin, '-m', 'demucs']

    def separate(
        self,
        input_audio_path: str,
        output_directory: str,
        model: str = 'htdemucs',
        progress_callback = None
    ) -> dict:
        """
        Executa a separação das fontes sonoras.
        
        Retorna um dicionário contendo os caminhos absolutos dos stems gerados:
        {
            'vocals': '/path/to/vocals.wav',
            'drums': '/path/to/drums.wav',
            'bass': '/path/to/bass.wav',
            'other': '/path/to/other.wav'
        }
        """
        input_file = Path(input_audio_path).resolve()
        if not input_file.exists():
            raise FileNotFoundError(f"Arquivo de áudio não encontrado: {input_audio_path}")

        out_dir = Path(output_directory).resolve()
        out_dir.mkdir(parents=True, exist_ok=True)

        cmd = list(self.demucs_bin) + [
            '-n', model,
            '-o', str(out_dir),
            '-d', self.device,
            '--filename', '{track}/{stem}.{ext}',
            str(input_file)
        ]

        print(f"[Separator] Executando comando: {' '.join(cmd)}")
        if progress_callback:
            progress_callback(20, "Iniciando rede neural Demucs...")

        # Executa capturando stderr (onde o tqdm do demucs envia o progresso)
        process = subprocess.Popen(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            universal_newlines=False
        )

        buffer = bytearray()
        percent_regex = re.compile(r'(\d+)%')
        last_reported_pct = 0

        # Lê stderr em tempo real para rastrear o progresso
        while True:
            char = process.stderr.read(1)
            if not char and process.poll() is not None:
                break
            if char:
                buffer.extend(char)
                if char in (b'\r', b'\n'):
                    line = buffer.decode('utf-8', errors='ignore')
                    buffer.clear()
                    match = percent_regex.search(line)
                    if match:
                        demucs_pct = int(match.group(1))
                        # Mapeia 0..100% do Demucs para 20..85% do progresso global do job
                        overall_pct = int(20 + (demucs_pct * 0.65))
                        if overall_pct > last_reported_pct:
                            last_reported_pct = overall_pct
                            if progress_callback:
                                progress_callback(
                                    overall_pct,
                                    f"Separando stems com IA (Demucs {model}): {demucs_pct}%"
                                )

        rc = process.wait()
        if rc != 0:
            stderr_rest = process.stderr.read().decode('utf-8', errors='ignore')
            raise RuntimeError(f"Demucs falhou com código de saída {rc}. Erro: {stderr_rest}")

        if progress_callback:
            progress_callback(85, "Localizando e validando stems gerados...")

        # Localiza os stems gerados
        expected_stems = ['vocals', 'drums', 'bass', 'other']
        found_stems = {}

        # Demucs salva em out_dir / model / track / {stem}.{ext} ou out_dir / track / {stem}.{ext}
        for stem_name in expected_stems:
            candidates = list(out_dir.glob(f"**/{stem_name}.*"))
            if candidates:
                # Pega o arquivo mais recente ou correspondente
                found_stems[stem_name] = str(candidates[0].resolve())
            else:
                # Tenta busca sem diferenciar maiúsculas/minúsculas
                matches = [p for p in out_dir.rglob('*') if p.is_file() and p.stem.lower() == stem_name]
                if matches:
                    found_stems[stem_name] = str(matches[0].resolve())

        # Validação mínima: pelo menos vocals ou outro stem deve existir
        if not found_stems:
            raise FileNotFoundError(f"Nenhum stem gerado foi encontrado no diretório: {out_dir}")

        print(f"[Separator] Stems gerados com sucesso: {list(found_stems.keys())}")
        return found_stems


if __name__ == '__main__':
    # Teste rápido se executado diretamente
    if len(sys.argv) > 1:
        sep = StemSeparator()
        print("Dispositivo:", sep.device)
        print("Binário:", sep.demucs_bin)
        res = sep.separate(sys.argv[1], './test_output', progress_callback=lambda p, m: print(f"[{p}%] {m}"))
        print("Resultado:", res)
    else:
        sep = StemSeparator()
        print(f"StemSeparator pronto. Dispositivo detectado: {sep.device}, Binário: {sep.demucs_bin}")
