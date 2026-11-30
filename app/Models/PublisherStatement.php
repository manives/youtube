<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PublisherStatement extends Model
{
    use HasFactory;

    protected $table = 'publisher_statements';

    protected $fillable = [
        'publisher_id',
        'user_id',
        'period_start',
        'period_end',
        'total_tracks',
        'total_licenses',
        'total_addendums',
        'total_gross_amount',
        'statement_payload',
        'pdf_path',
        'document_name_original',
        'signature_hash',
        'pdf_generated_at',
        'pdf_purged_at',
        'status',
        'sent_to_email',
        'sent_at',
    ];

    protected $casts = [
        'period_start' => 'date',
        'period_end' => 'date',
        'sent_at' => 'datetime',
        'pdf_generated_at' => 'datetime',
        'pdf_purged_at' => 'datetime',
        'total_tracks' => 'integer',
        'total_licenses' => 'integer',
        'total_addendums' => 'integer',
        'total_gross_amount' => 'decimal:2',
        'statement_payload' => 'array',
    ];


    public function publisher(): BelongsTo
    {
        return $this->belongsTo(Publisher::class)->withTrashed();
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
