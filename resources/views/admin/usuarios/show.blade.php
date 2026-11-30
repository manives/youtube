@extends('layouts.app')

@section('content')
<div class="container mt-4">
    <h2>Detalhes do Usuário</h2>
    <div class="card card-shadow-custom">
        <div class="card-body">
            <h5 class="card-title">{{ $usuario->name }}</h5>
            <p class="card-text"><strong>Email:</strong> {{ $usuario->email }}</p>
            <p class="card-text"><strong>Telefone:</strong> {{ $usuario->phone }}</p>
            <a href="{{ route('admin.usuarios.edit', $usuario) }}" class="btn btn-warning">Editar</a>
            <a href="{{ route('admin.usuarios.permissoes', $usuario) }}" class="btn btn-secondary">Permissões</a>
            <a href="{{ route('admin.usuarios.index') }}" class="btn btn-secondary">Voltar</a>
        </div>
    </div>
</div>
@endsection 