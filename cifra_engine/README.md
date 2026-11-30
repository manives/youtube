# 🎸 CifraEngine — Motor Local de Análise Harmônica e Geração de Cifras

Serviço local de alta performance para análise musical automática (Tonalidade, Modo Maior/Menor, BPM, Detecção de Acordes e Graus Harmônicos) e alinhamento com legendas sincronizadas (SRT, VTT, JSON) para geração de **músicas cifradas completas** para músicos em formato TXT, Markdown, JSON e PDF.

---

## 🚀 Princípios Fundamentais

* **Isolamento de Responsabilidades:** O serviço **não realiza transcrição de voz nem executa Whisper/Speech-to-Text**. Ele consome estritamente as legendas sincronizadas oficiais já geradas pelo serviço existente da plataforma e faz o alinhamento temporal inteligente entre acordes e letras.
* **Detecção Harmônica 100% Local:** Sem custos de APIs externas pagas.
* **Processamento Assíncrono:** Arquitetura non-blocking via background tasks com polling em tempo real.
* **Modularidade:** Motores de detecção de acordes e tonalidade desacoplados por interfaces abstratas.

---

## 📦 Stack Tecnológica

* **Linguagem:** Python 3.11+
* **Framework Web:** FastAPI / Uvicorn
* **Áudio & Espectral:** FFmpeg, SoundFile, NumPy, SciPy (STFT / Chroma / Fluxo Espectral)
* **Validação:** Pydantic v2
* **Geração de PDF:** ReportLab

---

## 🛠️ Instalação e Execução

### 1. Criar ambiente virtual e instalar dependências:
```bash
cd cifra_engine
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### 2. Executar Servidor FastAPI:
```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
Acesse a Interface Web em: `http://localhost:8000`

---

## 💻 Uso via Linha de Comando (CLI)

```bash
# Análise completa com áudio e legenda sincronizada:
python scripts/analyze.py musica.wav --subtitle legenda.srt

# Análise harmônica sem legenda:
python scripts/analyze.py musica.wav

# Opções de modo e exibição de acordes:
python scripts/analyze.py musica.wav --subtitle legenda.srt --mode accurate --display intermediate
```

---

## 📡 Endpoints da API REST

| Método | Endpoint | Descrição |
| :--- | :--- | :--- |
| `POST` | `/analyze` | Inicia o processamento assíncrono (multipart: `audio`, `subtitle`, `mode`, `display_mode`) |
| `GET` | `/analyze/{id}/status` | Retorna o status atual, etapa e progresso em % (0-100%) |
| `GET` | `/analyze/{id}` | Retorna o JSON completo da análise harmônica |
| `GET` | `/analyze/{id}/chords` | Retorna a lista detalhada de acordes detectados |
| `GET` | `/analyze/{id}/chord-sheet?format=txt\|markdown\|json\|pdf` | Retorna a cifra formatada no formato solicitado |
| `DELETE` | `/analyze/{id}` | Exclui a análise e remove arquivos temporários |
| `GET` | `/health` | Verificação de integridade e dependências do sistema |

---

## 🐳 Execução via Docker / Docker Compose

```bash
docker-compose up --build -d
```

---

## 🧪 Testes Automatizados

```bash
pytest tests/ -v
```
