@forelse($tracks as $track)
    <tr>
        <td>{{ $track->id }}</td>
        <td>
            <strong>{{ $track->title }}</strong>
            @if($track->is_featured)
                <span class="badge bg-warning status-badge ms-1">Destaque</span>
            @endif
        </td>
        <td>
            @if(is_array($track->composers) && count($track->composers) > 0)
                {{ implode(', ', array_column($track->composers, 'name')) }}
            @else
                -
            @endif
        </td>
        <td>
            <span class="badge bg-primary">{{ $track->project_name }}</span>
        </td>
        <td>
            @if($track->categories && $track->categories->count() > 0)
                @foreach($track->categories as $category)
                    <span class="badge bg-secondary me-1">{{ $category->name }}</span>
                @endforeach
            @else
                -
            @endif
        </td>
        <td>{{ $track->duration ?? '-' }}</td>
        <td>
            @if($track->status === 'revision_pending')
                <span class="badge bg-warning text-dark status-badge">Pendente de Revisão</span>
            @elseif($track->is_active)
                <span class="badge bg-success status-badge">Ativo</span>
            @else
                <span class="badge bg-secondary status-badge">Inativo</span>
            @endif
            @if($track->show_on_landing)
                <span class="badge bg-info status-badge ms-1">Landing</span>
            @endif
        </td>
        <td>{{ $track->created_at->format('d/m/Y') }}</td>
        <td>
            <div class="music-actions">
                @if($track->status === 'revision_pending')
                    <button class="btn btn-sm btn-outline-success" onclick="approveMusic({{ $track->id }})" title="Aprovar Música">
                        <i class="fas fa-check"></i>
                    </button>
                @endif
                <a href="{{ route('admin.music.global.edit', $track->id) }}" class="btn btn-sm btn-outline-primary" title="Editar">
                    <i class="fas fa-edit"></i>
                </a>
                <a href="{{ route('admin.projects.music.index', $track->project_id) }}" class="btn btn-sm btn-outline-info" title="Ver projeto">
                    <i class="fas fa-folder"></i>
                </a>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteMusic({{ $track->id }}, {{ $track->project_id }})" title="Excluir">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </td>
    </tr>
@empty
    <tr>
        <td colspan="9" class="text-center text-muted">Nenhuma música encontrada</td>
    </tr>
@endforelse
