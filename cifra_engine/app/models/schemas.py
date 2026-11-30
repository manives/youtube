from enum import Enum
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field


class AnalysisMode(str, Enum):
    FAST = "fast"
    ACCURATE = "accurate"


class ChordDisplayMode(str, Enum):
    SIMPLE = "simple"
    INTERMEDIATE = "intermediate"
    ADVANCED = "advanced"


class AnalysisStatus(str, Enum):
    QUEUED = "queued"
    PREPROCESSING = "preprocessing"
    SEPARATING = "separating"
    DETECTING_KEY = "detecting_key"
    DETECTING_BPM = "detecting_bpm"
    DETECTING_CHORDS = "detecting_chords"
    PROCESSING_SUBTITLE = "processing_subtitle"
    ALIGNING = "aligning"
    GENERATING_CHORD_SHEET = "generating_chord_sheet"
    COMPLETED = "completed"
    FAILED = "failed"


class AudioMetadata(BaseModel):
    name: str = "audio.wav"
    duration: float = 0.0
    sample_rate: int = 44100
    channels: int = 2
    codec: Optional[str] = "pcm_s16le"
    bitrate: Optional[int] = None
    format: Optional[str] = "wav"


class MusicAnalysis(BaseModel):
    key: str = "C"
    mode: str = "major"
    key_confidence: float = 0.85
    bpm: float = 120.0
    bpm_confidence: float = 0.85
    time_signature: str = "4/4"
    time_signature_name: str = "Compasso Quaternário"
    key_signature: str = "Nenhum acidente (Natural)"
    key_signature_short: str = "0 (Natural)"
    beat_offset: float = 0.0
    start_beat: int = 1
    anacrusis_beats: int = 0


class ChordItem(BaseModel):
    start: float
    end: float
    duration: float
    raw_chord: str
    normalized_chord: str
    degree: Optional[str] = None
    confidence: float = 0.80
    root: Optional[str] = None
    quality: Optional[str] = None
    bass: Optional[str] = None
    needs_review: bool = False
    edited: bool = False


class SubtitleWord(BaseModel):
    word: str
    start: float
    end: float


class SubtitleSegment(BaseModel):
    id: int
    start: float
    end: float
    text: str
    words: List[SubtitleWord] = Field(default_factory=list)


class SubtitleData(BaseModel):
    source: str = "external_platform_service"
    format: str = "srt"
    segments: List[SubtitleSegment] = Field(default_factory=list)


class PositionedChord(BaseModel):
    chord: str
    time: float
    char_index: int
    word: Optional[str] = None
    position_confidence: float = 0.80


class ChordLyricsLine(BaseModel):
    line_index: int
    lyrics: str
    chord_line: str
    chords_positioned: List[PositionedChord] = Field(default_factory=list)


class ChordSheetSection(BaseModel):
    section_type: str = "verse"  # intro, verse, pre-chorus, chorus, bridge, solo, outro, part
    section_name: str = "Verse 1"
    lines: List[ChordLyricsLine] = Field(default_factory=list)
    chords_only: Optional[List[str]] = None
    repetitions: int = 1


class ChordSheet(BaseModel):
    title: str = "Música"
    key: str = "C"
    mode: str = "major"
    bpm: float = 120.0
    display_mode: ChordDisplayMode = ChordDisplayMode.SIMPLE
    sections: List[ChordSheetSection] = Field(default_factory=list)
    raw_text: str = ""
    markdown_text: str = ""


class QualityMetrics(BaseModel):
    overall_confidence: float = 0.85
    low_confidence_segments: int = 0


class ProcessingInfo(BaseModel):
    ffmpeg: bool = True
    demucs: bool = False
    chord_detector: str = "chroma"
    processing_time_seconds: float = 0.0


class AnalysisResult(BaseModel):
    analysis_id: str
    status: AnalysisStatus = AnalysisStatus.COMPLETED
    file: AudioMetadata
    music: MusicAnalysis
    chords: List[ChordItem] = Field(default_factory=list)
    sections: List[Dict[str, Any]] = Field(default_factory=list)
    subtitle: Optional[SubtitleData] = None
    chord_sheet: Optional[ChordSheet] = None
    melody_notes: List[Dict[str, Any]] = Field(default_factory=list)
    quality: QualityMetrics = Field(default_factory=QualityMetrics)
    processing: ProcessingInfo = Field(default_factory=ProcessingInfo)
    error: Optional[str] = None


class AnalysisStatusResponse(BaseModel):
    analysis_id: str
    status: AnalysisStatus
    progress: int = Field(ge=0, le=100)
    current_step: str = ""
    error: Optional[str] = None


class AnalysisCreateResponse(BaseModel):
    analysis_id: str
    status: AnalysisStatus = AnalysisStatus.QUEUED
