<?php

namespace Tests\Unit;

use Tests\TestCase;
use App\Services\PhoneValidationService;
use App\Rules\CellPhoneValidation;
use Illuminate\Support\Facades\Validator;

class CellPhoneValidationTest extends TestCase
{
    public function test_valid_brazilian_cellphone_passes(): void
    {
        $validNumbers = [
            '+5511984248380',
            '(11) 98321-7654',
            '11991234567',
            '+55 (71) 99123-4567',
            '+55 55 99611-2233', // DDD 55 (RS)
            '55996112233',
            '85981234567',
        ];

        foreach ($validNumbers as $number) {
            $result = PhoneValidationService::validate($number);
            $this->assertTrue($result['valid'], "Falhou para o número válido: {$number} - Mensagem: {$result['message']}");
        }
    }

    public function test_screenshot_case_invalid_number_starting_with_one_fails(): void
    {
        // (55) 10990-1111 da imagem do usuário
        $result = PhoneValidationService::validate('+5555109901111');
        $this->assertFalse($result['valid']);
        $this->assertStringContainsString('deve iniciar com o dígito 9', $result['message']);

        $result2 = PhoneValidationService::validate('(55) 10990-1111');
        $this->assertFalse($result2['valid']);
        $this->assertStringContainsString('deve iniciar com o dígito 9', $result2['message']);
    }

    public function test_fixed_line_ten_digits_fails(): void
    {
        // Telefone fixo de SP: (11) 3234-5678
        $result = PhoneValidationService::validate('(11) 3234-5678');
        $this->assertFalse($result['valid']);
        $this->assertEquals('landline', $result['type']);
        $this->assertStringContainsString('fixo', $result['message']);
    }

    public function test_invalid_ddd_fails(): void
    {
        // DDD 20 não existe
        $result = PhoneValidationService::validate('(20) 98765-4321');
        $this->assertFalse($result['valid']);
        $this->assertEquals('invalid_ddd', $result['type']);
        $this->assertStringContainsString('DDD (20) inválido', $result['message']);

        // DDD 26 não existe
        $result2 = PhoneValidationService::validate('(26) 98765-4321');
        $this->assertFalse($result2['valid']);
        $this->assertEquals('invalid_ddd', $result2['type']);
    }

    public function test_second_digit_zero_fails(): void
    {
        $result = PhoneValidationService::validate('(11) 90123-4567');
        $this->assertFalse($result['valid']);
        $this->assertStringContainsString('90', $result['message']);
    }

    public function test_dummy_and_repeated_numbers_fail(): void
    {
        $dummyNumbers = [
            '11111111111',
            '(11) 99999-9999',
            '(11) 98888-8888',
            '(11) 91111-1111',
            '(11) 91234-5678',
            '(11) 98765-4321',
        ];

        foreach ($dummyNumbers as $dummy) {
            $result = PhoneValidationService::validate($dummy);
            $this->assertFalse($result['valid'], "Deveria ter rejeitado o número fictício: {$dummy}");
        }
    }

    public function test_international_portugal_mobile_passes_and_landline_fails(): void
    {
        // Celular PT (+351 91...)
        $result = PhoneValidationService::validate('+351912345678');
        $this->assertTrue($result['valid']);

        // Fixo PT (+351 21...)
        $resultFixed = PhoneValidationService::validate('+351212345678');
        $this->assertFalse($resultFixed['valid']);
        $this->assertStringContainsString('fixo', $resultFixed['message']);
    }

    public function test_cell_phone_validation_rule_integration(): void
    {
        $rule = new CellPhoneValidation();

        $validator1 = Validator::make(['phone' => '(55) 10990-1111'], [
            'phone' => ['required', $rule],
        ]);
        $this->assertTrue($validator1->fails());
        $this->assertStringContainsString('deve iniciar com o dígito 9', $validator1->errors()->first('phone'));

        $validator2 = Validator::make(['phone' => '(11) 98424-8380'], [
            'phone' => ['required', $rule],
        ]);
        $this->assertFalse($validator2->fails());
    }
}
