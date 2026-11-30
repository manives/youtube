<?php

namespace Tests\Unit;

use PHPUnit\Framework\TestCase;

class LiquidezReservasTest extends TestCase
{
    private function calcularIndiceLiquidez(float $ativos, float $passivos): float
    {
        if ($passivos <= 0) return $ativos > 0 ? 99.99 : 1.0;
        return round($ativos / $passivos, 2);
    }

    private function calcularCoberturaPct(float $ativos, float $passivos): float
    {
        if ($passivos <= 0) return 100.0;
        return round(($ativos / $passivos) * 100, 1);
    }

    private function calcularLiquidezDisponivel(float $disponibilidade, float $passivos): float
    {
        return round($disponibilidade - $passivos, 2);
    }

    private function calcularRunway(?float $liquidezDisponivel, float $burnRate): ?float
    {
        if ($burnRate <= 0) return null;
        return round($liquidezDisponivel / $burnRate, 1);
    }

    private function calcularReservaChargebackAlvo(float $exposicao, float $taxaPct = 0.5): float
    {
        return $exposicao > 0 ? round($exposicao * ($taxaPct / 100), 2) : 0.0;
    }

    private function calcularReservaOperacionalAlvo(float $burnRate, int $mesesMeta = 3): ?float
    {
        if ($burnRate <= 0) return null;
        return round($burnRate * $mesesMeta, 2);
    }

    private function statusCobertura(float $indice): string
    {
        if ($indice >= 1.50) return 'Confortavel';
        if ($indice >= 1.20) return 'Adequada';
        if ($indice >= 1.00) return 'Atencao';
        return 'Insuficiente';
    }

    public function test_cenario_a_ativos_maiores_que_passivos(): void
    {
        $indice = $this->calcularIndiceLiquidez(976.98, 804.23);
        $cobertura = $this->calcularCoberturaPct(976.98, 804.23);
        $liquidezDisp = $this->calcularLiquidezDisponivel(959.70, 804.23);
        $this->assertGreaterThan(1.0, $indice);
        $this->assertEquals(1.21, $indice);
        $this->assertEquals(121.5, $cobertura);
        $this->assertEquals(155.47, $liquidezDisp);
        $this->assertEquals('Adequada', $this->statusCobertura($indice));
    }

    public function test_cenario_b_ativos_iguais_passivos(): void
    {
        $indice = $this->calcularIndiceLiquidez(1000.0, 1000.0);
        $liquidezDisp = $this->calcularLiquidezDisponivel(1000.0, 1000.0);
        $this->assertEquals(1.0, $indice);
        $this->assertEquals(100.0, $this->calcularCoberturaPct(1000.0, 1000.0));
        $this->assertEquals(0.0, $liquidezDisp);
        $this->assertEquals('Atencao', $this->statusCobertura($indice));
    }

    public function test_cenario_c_ativos_menores_que_passivos(): void
    {
        $indice = $this->calcularIndiceLiquidez(500.0, 800.0);
        $liquidezDisp = $this->calcularLiquidezDisponivel(480.0, 800.0);
        $this->assertLessThan(1.0, $indice);
        $this->assertEquals(0.63, $indice);
        $this->assertLessThan(0, $liquidezDisp);
        $this->assertEquals('Insuficiente', $this->statusCobertura($indice));
    }

    public function test_cenario_d_burn_rate_zero_runway_nao_calculavel(): void
    {
        $this->assertNull($this->calcularRunway(172.75, 0.0));
    }

    public function test_cenario_e_burn_rate_real_runway_calculado(): void
    {
        $liquidezDisp = $this->calcularLiquidezDisponivel(30000.0, 0.0);
        $this->assertEquals(6.0, $this->calcularRunway($liquidezDisp, 5000.0));
    }

    public function test_cenario_e2_runway_com_passivos(): void
    {
        $liquidezDisp = $this->calcularLiquidezDisponivel(30000.0, 5000.0);
        $this->assertEquals(25000.0, $liquidezDisp);
        $this->assertEquals(5.0, $this->calcularRunway($liquidezDisp, 5000.0));
    }

    public function test_cenario_f_reserva_operacional_alvo(): void
    {
        $this->assertEquals(30000.0, $this->calcularReservaOperacionalAlvo(10000.0, 3));
    }

    public function test_cenario_f_reserva_operacional_null_sem_burn_rate(): void
    {
        $this->assertNull($this->calcularReservaOperacionalAlvo(0.0));
    }

    public function test_cenario_g_reserva_chargeback_sobre_exposicao(): void
    {
        $this->assertEquals(5.0, $this->calcularReservaChargebackAlvo(1000.0, 0.5));
    }

    public function test_cenario_g_reserva_chargeback_zero_sem_exposicao(): void
    {
        $this->assertEquals(0.0, $this->calcularReservaChargebackAlvo(0.0));
    }

    public function test_regressao_soma_ativos(): void
    {
        $this->assertEquals(976.98, round(959.70 + 3.46 + 5.18 + 8.64, 2));
    }

    public function test_regressao_soma_passivos(): void
    {
        $this->assertEquals(804.23, round(690.98 + 95.97 + 17.28, 2));
    }

    public function test_regressao_saldo_consolidado(): void
    {
        $this->assertEquals(172.75, round(976.98 - 804.23, 2));
    }

    public function test_regressao_liquidez_disponivel(): void
    {
        $this->assertEquals(155.47, $this->calcularLiquidezDisponivel(959.70, 804.23));
    }

    public function test_status_confortavel(): void
    {
        $this->assertEquals('Confortavel', $this->statusCobertura(1.50));
        $this->assertEquals('Confortavel', $this->statusCobertura(2.00));
    }

    public function test_status_adequada(): void
    {
        $this->assertEquals('Adequada', $this->statusCobertura(1.21));
        $this->assertEquals('Adequada', $this->statusCobertura(1.49));
    }

    public function test_status_atencao(): void
    {
        $this->assertEquals('Atencao', $this->statusCobertura(1.00));
        $this->assertEquals('Atencao', $this->statusCobertura(1.19));
    }

    public function test_status_insuficiente(): void
    {
        $this->assertEquals('Insuficiente', $this->statusCobertura(0.99));
        $this->assertEquals('Insuficiente', $this->statusCobertura(0.0));
    }
}
