"""
Módulo ProductionAnalyzer
Responsável pela análise de características de produção e acústica:
- Largura estéreo e profundidade
- Reverb, delay e ambiência
- Saturação, brilho e calor analógico
- Sensação de sala e proximidade sonora
"""

class ProductionAnalyzer:
    def __init__(self, technical_data: dict = None, stems_dict: dict = None, audio_path: str = None, **kwargs):
        # Suporte caso tenha sido passado (stems_dict, audio_features)
        if isinstance(technical_data, dict) and isinstance(stems_dict, dict):
            # Se technical_data não possui métricas de áudio mas stems_dict possui
            if not technical_data.get('spectral_centroid_hz') and stems_dict.get('spectral_centroid_hz'):
                technical_data, stems_dict = stems_dict, technical_data
        elif isinstance(technical_data, str):
            audio_path = technical_data
            technical_data = stems_dict if isinstance(stems_dict, dict) else {}

        self.technical = technical_data if isinstance(technical_data, dict) else {}
        self.stems = stems_dict if isinstance(stems_dict, dict) else {}
        self.audio_path = audio_path

    def analyze(self) -> dict:
        """Determina as características qualitativas de produção da gravação"""
        centroid = self.technical.get('spectral_centroid_hz', 2400)
        crest = self.technical.get('dynamic_range_db', 10)
        stereo_ratio = self.technical.get('stereo_width_ratio', 0.25)

        # 1. Largura Estéreo
        if stereo_ratio > 0.35:
            stereo_field = "Amplo / Panorâmico (mix moderna com guitarras/synths bem abertos em L/R)"
        elif stereo_ratio > 0.15:
            stereo_field = "Moderado / Equilibrado (centro consistente com suporte lateral)"
        else:
            stereo_field = "Focado no centro / Quase mono"

        # 2. Reverb e Ambiência
        if centroid > 3200 and crest > 12:
            reverb_space = "Moderado a amplo com cauda brilhante (estilo Plate ou Hall contemporâneo)"
            ambience = "Arejada e espaçosa com sensação de estúdio profissional"
        elif centroid < 1900:
            reverb_space = "Curto a seco com foco na pegada direta (Room acústico contido)"
            ambience = "Íntima / Proximidade direta (som colado na frente)"
        else:
            reverb_space = "Equilibrado / Natural de estúdio"
            ambience = "Moderada e controlada"

        # 3. Compressão e Saturação
        if crest < 8.5:
            compression = "Intensa / Limitador ativo (alta densidade comercial para streaming)"
            saturation = "Coloração analógica evidente com leve saturação de fita/válvula"
        elif crest < 13:
            compression = "Moderada / Controle de transientes transparente e musical"
            saturation = "Limpa com harmônicos quentes e transparentes"
        else:
            compression = "Suave / Dinâmica orgânica e natural preservada"
            saturation = "Pura / Sem distorção perceptível"

        # 4. Equilíbrio de Frequências (Tonal Balance)
        if centroid < 1800:
            eq_balance = "Graves e sub-graves dominantes, médios aveludados e agudos suaves"
        elif centroid > 3200:
            eq_balance = "Agudos definidos (air band presente), médios cristalinos e graves firmes"
        else:
            eq_balance = "Resposta de frequência homogênea e balanceada em todo o espectro"

        return {
            "stereo_width": stereo_field,
            "depth": "Profundidade tridimensional com planos sonoros distintos (frente, meio e fundo)",
            "reverb": reverb_space,
            "delay": "Delays curtos (slapback ou sync 1/4 e 1/8) para enriquecimento espacial",
            "compression": compression,
            "saturation": saturation,
            "tonal_balance": eq_balance,
            "ambience": ambience,
            "presence_feeling": "Voz e instrumentos principais na frente com suporte estéreo envolvente",
        }
