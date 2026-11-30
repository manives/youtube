<?php

namespace App\Enums\Financial;

enum RejectionReason: string
{
    case BLURRY_DOCUMENT = 'blurry_document';
    case CPF_MISMATCH = 'cpf_mismatch';
    case INVALID_SELFIE = 'invalid_selfie';
    case FAKE_DOCUMENT = 'fake_document';
    case AML_MATCH = 'aml_match';
}
