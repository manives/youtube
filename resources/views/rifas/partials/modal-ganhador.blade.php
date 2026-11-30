<div class="modal fade" id="modalGanhador" tabindex="-1" aria-labelledby="modalGanhadorLabel" aria-hidden="true" data-bs-backdrop="static" data-bs-keyboard="false">
    <div class="modal-dialog modal-dialog-centered modal-lg">
        <div class="modal-content ganhador-content">
            <div class="ganhador-header">
                <div class="ganhador-icon-wrapper">
                    <i class="fas fa-trophy ganhador-icon"></i>
                </div>
                <h2 id="modalGanhadorLabel">🎉 Parabéns! 🎉</h2>
                <p class="ganhador-subtitle">Temos um grande ganhador!</p>
            </div>
            <div class="ganhador-body">
                <!-- Dados do Concurso da Loteria Federal -->
                @if(!empty($numerosFormatados))
                <div class="ganhador-numeros-sorteados">
                    <div class="numeros-sorteados-header">
                        <i class="fas fa-ticket-alt me-2"></i>
                        <span>Resultado Oficial - Loteria Federal - Concurso {{ $concursoLoteria }}</span>
                    </div>
                    <div class="numeros-sorteados-badge">
                        @foreach($numerosFormatados as $index => $numero)
                            @php
                                // Verificar se o número da rifa está contido no número sorteado (da direita para esquerda)
                                $numeroStr = (string) $numero;
                                $numeroRifaStr = (string) $numeroFormatado;
                                $tamanhoRifa = strlen($numeroRifaStr);
                                $ultimosDigitos = substr($numeroStr, -$tamanhoRifa);
                                $ehNumeroRifa = ($ultimosDigitos === $numeroRifaStr);
                            @endphp
                            <span class="numero-sorteado-item {{ $ehNumeroRifa ? 'numero-destaque-rifa' : '' }}" 
                                  title="{{ $index === 0 ? 'Primeiro Prêmio' : 'Dezena ' . ($index + 1) }}">
                                {{ $numero }}
                                @if($ehNumeroRifa)
                                    <span class="badge-numero-rifa">✓</span>
                                @endif
                            </span>
                        @endforeach
                    </div>
                    <div class="numeros-sorteados-info">
                        <small>
                            <i class="fas fa-info-circle me-1"></i>
                            O número sorteado na rifa é extraído da última dezena do primeiro prêmio
                        </small>
                    </div>
                </div>
                @endif
                
                <!-- Foto ou Iniciais do Ganhador -->
                <div class="ganhador-foto-wrapper">
                    @if($temFoto && $fotoGanhador)
                        <img src="{{ $fotoGanhador }}" alt="{{ $nomeGanhador }}" class="ganhador-foto">
                    @else
                        <div class="ganhador-iniciais">{{ $iniciaisGanhador }}</div>
                    @endif
                    @if($temGanhador)
                    <div class="ganhador-badge">
                        <i class="fas fa-crown"></i>
                    </div>
                    @else
                    <div class="ganhador-badge" style="background: #6c757d;">
                        <i class="fas fa-question"></i>
                    </div>
                    @endif
                </div>
                <h3 class="ganhador-nome">{{ $nomeGanhador }}</h3>
                
                <!-- Número Sorteado em Destaque com Badge -->
                <div class="ganhador-numero-destaque">
                    <div class="numero-sorteado-badge-wrapper">
                        <span class="numero-sorteado-badge-label">Número Sorteado</span>
                        <span class="numero-sorteado-badge-valor">{{ $numeroFormatado }}</span>
                    </div>
                </div>
                
                <!-- Link para Conferir Resultado -->
                <div class="ganhador-link-loteria">
                    <a href="{{ $linkLoteriaFederal }}" target="_blank" class="btn-link-loteria">
                        <i class="fas fa-external-link-alt me-2"></i>
                        Conferir resultado na Loteria Federal
                    </a>
                </div>
                <div class="ganhador-premio">
                    <i class="fas fa-gift me-2"></i>
                    <strong>Prêmio:</strong> {{ $rifa->premio }}
                </div>
                @if($temGanhador)
                                    <div class="ganhador-mensagem">
                                        <i class="fas fa-heart text-danger me-2"></i>
                                        <span>Parabéns pelo seu prêmio! Entraremos em contato com você para confirmar os dados de entrega e lhe informar o valor do frete.</span>
                                    </div>
                @else
                <div class="ganhador-mensagem" style="background: rgba(255, 193, 7, 0.2);">
                    <i class="fas fa-info-circle me-2"></i>
                    <span>O número sorteado não foi vendido. O prêmio será acumulado para o próximo sorteio.</span>
                </div>
                @endif
            </div>
        </div>
    </div>
</div>

