import os
import io
import time
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.storage.repository import get_repository
from .test_audio_music import generate_synthetic_audio

client = TestClient(app)


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "cifra-engine"
    assert "ffmpeg" in data["dependencies"]


def test_analyze_api_flow(tmp_path):
    wav_path = str(tmp_path / "api_test.wav")
    generate_synthetic_audio(wav_path, duration=5.0)

    srt_content = "1\n00:00:01,000 --> 00:00:04,000\nCanção de teste\n"

    with open(wav_path, "rb") as f_audio:
        response = client.post(
            "/analyze",
            files={"audio": ("api_test.wav", f_audio, "audio/wav")},
            data={"subtitle_text": srt_content, "mode": "fast", "display_mode": "simple"}
        )

    assert response.status_code == 202
    data = response.json()
    assert "analysis_id" in data
    aid = data["analysis_id"]

    # Aguarda conclusão do background worker
    max_wait = 20
    status_data = None
    for _ in range(max_wait):
        st_res = client.get(f"/analyze/{aid}/status")
        assert st_res.status_code == 200
        status_data = st_res.json()
        if status_data["status"] == "completed":
            break
        time.sleep(0.5)

    assert status_data["status"] == "completed"
    assert status_data["progress"] == 100

    # Obtém resultado completo
    res_full = client.get(f"/analyze/{aid}")
    assert res_full.status_code == 200
    res_json = res_full.json()
    assert res_json["music"]["key"] is not None
    assert len(res_json["chords"]) > 0
    assert res_json["chord_sheet"] is not None

    # Obtém acordes
    chords_res = client.get(f"/analyze/{aid}/chords")
    assert chords_res.status_code == 200
    assert isinstance(chords_res.json(), list)

    # Obtém Cifra em TXT
    txt_res = client.get(f"/analyze/{aid}/chord-sheet?format=txt")
    assert txt_res.status_code == 200
    assert "TOM:" in txt_res.text
    assert "Canção de teste" in txt_res.text

    # Obtém Cifra em Markdown
    md_res = client.get(f"/analyze/{aid}/chord-sheet?format=md")
    assert md_res.status_code == 200
    assert "#" in md_res.text

    # Obtém Cifra em PDF
    pdf_res = client.get(f"/analyze/{aid}/chord-sheet?format=pdf")
    assert pdf_res.status_code == 200
    assert pdf_res.headers["content-type"] == "application/pdf"

    # Exclui análise
    del_res = client.delete(f"/analyze/{aid}")
    assert del_res.status_code == 200
