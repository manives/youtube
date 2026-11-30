@extends('layouts.escritorio-virtual')

@section('title', 'Extrato de Créditos — HitMaker & LiberaFácil')

@section('content')
    <div id="extrato-partial-container">
        @include('minha-conta.partials._extrato')
    </div>
@endsection
