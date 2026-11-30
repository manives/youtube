<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use App\Services\PhoneValidationService;

class CellPhoneValidation implements ValidationRule
{
    protected string $defaultCountry;

    public function __construct(string $defaultCountry = 'br')
    {
        $this->defaultCountry = $defaultCountry;
    }

    /**
     * Run the validation rule.
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (empty($value)) {
            return;
        }

        $result = PhoneValidationService::validate($value, $this->defaultCountry);

        if (!$result['valid']) {
            $fail($result['message']);
        }
    }
}
