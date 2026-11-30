<?php

namespace App\Enums\Financial;

enum ChargebackStatus: string
{
    case OPENED = 'opened';
    case UNDER_REVIEW = 'under_review';
    case PROVISIONAL_LOSS = 'provisional_loss';
    case WON = 'won';
    case LOST = 'lost';
    case SETTLED = 'settled';
}
