<?php

namespace App\Enums\Financial;

enum JournalStatus: string
{
    case PENDING = 'pending';
    case PROCESSING = 'processing';
    case COMMITTED = 'committed';
    case FAILED = 'failed';
    case REVERSED = 'reversed';
}
