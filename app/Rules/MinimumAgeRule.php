<?php

namespace App\Rules;

use Carbon\Carbon;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class MinimumAgeRule implements ValidationRule
{
    public function __construct(protected int $minimumAge = 18) {}

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (empty($value)) {
            return;
        }

        try {
            $birthDate = Carbon::parse($value)->startOfDay();
        } catch (\Exception $e) {
            $fail('A data de nascimento informada é inválida.');
            return;
        }

        if ($birthDate->isFuture()) {
            $fail('A data de nascimento não pode ser no futuro.');
            return;
        }

        $minimumBirthDate = now()->subYears($this->minimumAge)->startOfDay();

        if ($birthDate->gt($minimumBirthDate)) {
            $fail("É necessário ter pelo menos {$this->minimumAge} anos para utilizar a plataforma.");
        }
    }
}
