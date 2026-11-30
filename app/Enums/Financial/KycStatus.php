<?php

namespace App\Enums\Financial;

enum KycStatus: string
{
    case PENDING = 'pending';
    case APPROVED = 'approved';
    case REJECTED = 'rejected';
    case MANUAL_REVIEW = 'manual_review';
    case EXPIRED = 'expired';
}
