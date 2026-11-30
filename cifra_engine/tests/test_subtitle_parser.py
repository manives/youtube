import pytest
from app.lyrics.subtitle_parser import parse_srt, parse_vtt, parse_json_subtitles, parse_subtitles

SAMPLE_SRT = """1
00:00:01,200 --> 00:00:04,500
Eu estava pensando em você

2
00:00:05,100 --> 00:00:08,800
Mesmo sem saber por quê
"""

SAMPLE_VTT = """WEBVTT

1
00:00:01.200 --> 00:00:04.500
Eu estava pensando em você

2
00:00:05.100 --> 00:00:08.800
Mesmo sem saber por quê
"""

SAMPLE_JSON = """{
  "segments": [
    {
      "id": 1,
      "start": 1.2,
      "end": 4.5,
      "text": "Eu estava pensando em você",
      "words": [
        {"word": "Eu", "start": 1.2, "end": 1.5},
        {"word": "estava", "start": 1.6, "end": 2.2},
        {"word": "pensando", "start": 2.3, "end": 3.4},
        {"word": "em", "start": 3.5, "end": 3.7},
        {"word": "você", "start": 3.8, "end": 4.5}
      ]
    }
  ]
}"""


def test_parse_srt():
    segments = parse_srt(SAMPLE_SRT)
    assert len(segments) == 2
    assert segments[0].id == 1
    assert segments[0].start == 1.2
    assert segments[0].end == 4.5
    assert segments[0].text == "Eu estava pensando em você"

    assert segments[1].id == 2
    assert segments[1].start == 5.1
    assert segments[1].end == 8.8
    assert segments[1].text == "Mesmo sem saber por quê"


def test_parse_vtt():
    segments = parse_vtt(SAMPLE_VTT)
    assert len(segments) == 2
    assert segments[0].text == "Eu estava pensando em você"


def test_parse_json():
    segments = parse_json_subtitles(SAMPLE_JSON)
    assert len(segments) == 1
    assert segments[0].text == "Eu estava pensando em você"
    assert len(segments[0].words) == 5
    assert segments[0].words[2].word == "pensando"


def test_parse_subtitles_universal():
    data_srt = parse_subtitles(SAMPLE_SRT)
    assert data_srt.format == "srt"
    assert len(data_srt.segments) == 2

    data_json = parse_subtitles(SAMPLE_JSON)
    assert data_json.format == "json"
    assert len(data_json.segments) == 1
