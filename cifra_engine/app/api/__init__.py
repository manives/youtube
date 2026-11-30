from .routes_health import router as health_router
from .routes_analysis import router as analysis_router
from .routes_chord_sheet import router as chord_sheet_router

__all__ = ["health_router", "analysis_router", "chord_sheet_router"]
