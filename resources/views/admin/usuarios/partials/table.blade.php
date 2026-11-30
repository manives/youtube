<tbody id="usuarios-tbody">
    @foreach($users as $user)
        <tr id="usuario-row-{{ $user->id }}">
            <td>{{ $user->id }}</td>
            <td>{{ $user->name }}</td>
            <td>{{ $user->email }}</td>
            <td>{{ $user->phone }}</td>
            <td>
                <a href="{{ route('admin.usuarios.show', $user) }}" class="btn btn-sm btn-info">Ver</a>
                <a href="{{ route('admin.usuarios.edit', $user) }}" class="btn btn-sm btn-warning">Editar</a>
                <a href="{{ route('admin.usuarios.permissoes', $user) }}" class="btn btn-sm btn-secondary">Permissões</a>
                <form action="{{ route('admin.usuarios.destroy', $user) }}" method="POST" class="d-inline delete-user-form" data-user-name="{{ $user->name }}">
                    @csrf
                    @method('DELETE')
                    <button type="button" class="btn btn-sm btn-danger excluir-usuario-btn">Excluir</button>
                </form>
            </td>
        </tr>
    @endforeach
</tbody>
<div class="d-flex justify-content-center mt-4" id="usuarios-pagination">
    {{ $users->links('vendor.pagination.bootstrap-5') }}
</div> 