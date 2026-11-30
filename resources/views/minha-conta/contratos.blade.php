@extends('layouts.escritorio-virtual')

@section('title', 'Contratos Avulsos - Escritório Virtual')

@section('content')
    <div id="contratos-partial-container">
        @include('escritorio-virtual.partials._contratos')
    </div>
@endsection
