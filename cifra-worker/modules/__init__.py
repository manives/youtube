"""
Módulos Especializados do MusicProcessingWorker
Compositor.top - Analisador Musical IA
"""

from .audio_analyzer import AudioAnalyzer
from .harmonic_analyzer import HarmonicAnalyzer
from .rhythm_analyzer import RhythmAnalyzer
from .stem_processor import StemProcessor
from .instrument_detector import InstrumentDetector
from .structure_detector import StructureDetector
from .production_analyzer import ProductionAnalyzer
from .mix_analyzer import MixAnalyzer
from .profile_builder import MusicProfileBuilder

__all__ = [
    'AudioAnalyzer',
    'HarmonicAnalyzer',
    'RhythmAnalyzer',
    'StemProcessor',
    'InstrumentDetector',
    'StructureDetector',
    'ProductionAnalyzer',
    'MixAnalyzer',
    'MusicProfileBuilder',
]
