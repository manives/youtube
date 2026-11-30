<?php

namespace App\Models\Financial;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use App\Models\Contrato;
use App\Models\MusicTrack;

class FinancialTransactionItem extends Model
{
    use HasFactory;

    protected $table = 'financial_transaction_items';

    protected $fillable = [
        'uuid',
        'financial_transaction_id',
        'item_type',
        'description',
        'quantity',
        'unit_amount',
        'total_amount',
        'contract_id',
        'music_id',
        'licensing_type',
        'metadata',
    ];

    protected $casts = [
        'unit_amount' => 'float',
        'total_amount' => 'float',
        'quantity' => 'integer',
        'metadata' => 'array',
    ];

    public function transaction()
    {
        return $this->belongsTo(FinancialTransaction::class, 'financial_transaction_id');
    }

    public function contract()
    {
        return $this->belongsTo(Contrato::class, 'contract_id');
    }

    public function musicTrack()
    {
        return $this->belongsTo(MusicTrack::class, 'music_id');
    }
}
