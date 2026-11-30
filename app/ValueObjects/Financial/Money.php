<?php

namespace App\ValueObjects\Financial;

use InvalidArgumentException;

final class Money
{
    private string $amount;

    /**
     * Money constructor.
     * Rejeita ativamente floats para evitar qualquer drift binário.
     */
    public function __construct(string|int $amount)
    {
        if (is_float($amount)) {
            throw new InvalidArgumentException("Floats are strictly forbidden in Money Value Object constructor to prevent drift.");
        }

        $this->amount = self::normalize((string) $amount);
    }

    /**
     * Cria uma instância de Money a partir de uma string.
     */
    public static function fromString(string $amount): self
    {
        return new self($amount);
    }

    /**
     * Normaliza a representação decimal contendo 8 casas decimais de precisão fixa.
     */
    private static function normalize(string $amount): string
    {
        return bcadd($amount, '0', 8);
    }

    /**
     * Soma duas instâncias de Money.
     */
    public function add(self $other): self
    {
        return new self(bcadd($this->amount, $other->amount, 8));
    }

    /**
     * Subtrai uma instância de Money da outra.
     */
    public function subtract(self $other): self
    {
        return new self(bcsub($this->amount, $other->amount, 8));
    }

    /**
     * Multiplica o valor monetário por um fator (ex: taxa percentual de split).
     */
    public function multiply(string|int $factor): self
    {
        if (is_float($factor)) {
            throw new InvalidArgumentException("Floats are strictly forbidden in Money multiplication to prevent drift.");
        }
        return new self(bcmul($this->amount, (string) $factor, 8));
    }

    /**
     * Divide o valor monetário por um fator (ex: divisor de parcelas).
     */
    public function divide(string|int $divisor): self
    {
        if (is_float($divisor)) {
            throw new InvalidArgumentException("Floats are strictly forbidden in Money division to prevent drift.");
        }
        return new self(bcdiv($this->amount, (string) $divisor, 8));
    }

    /**
     * Compara duas instâncias de Money.
     * Retorna:
     * -  0 se forem iguais.
     * -  1 se $this for maior que $other.
     * - -1 se $this for menor que $other.
     */
    public function compare(self $other): int
    {
        return bccomp($this->amount, $other->amount, 8);
    }

    /**
     * Retorna a string pura decimal contábil.
     */
    public function getAmount(): string
    {
        return $this->amount;
    }

    /**
     * Retorna a representação em string.
     */
    public function __toString(): string
    {
        return $this->amount;
    }
}
