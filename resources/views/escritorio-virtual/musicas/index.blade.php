@extends('layouts.escritorio-virtual')

@section('title', 'Minhas Músicas - Escritório Virtual')

@section('content')
    <div id="musicas-partial-container">
        @include('escritorio-virtual.partials._musicas')
    </div>
@endsection
