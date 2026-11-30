<!-- Dashboard para Editor -->
<div class="col-md-6 mb-4">
    <div class="card h-100">
        <div class="card-header bg-info text-white">
            <h6 class="mb-0">
                <i class="fas fa-edit me-2"></i>{{ $role->name }}
            </h6>
        </div>
        <div class="card-body">
            <h6>Funcionalidades Disponíveis:</h6>
            <div class="d-grid gap-2">
                <button class="btn btn-outline-primary btn-sm">
                    <i class="fas fa-file-alt me-2"></i>Editar Conteúdo
                </button>
                <button class="btn btn-outline-success btn-sm">
                    <i class="fas fa-save me-2"></i>Salvar Alterações
                </button>
                <button class="btn btn-outline-warning btn-sm">
                    <i class="fas fa-eye me-2"></i>Visualizar Preview
                </button>
            </div>
            
            <hr>
            
            <h6>Estatísticas:</h6>
            <div class="row text-center">
                <div class="col-4">
                    <div class="border rounded p-2">
                        <strong class="text-primary">12</strong>
                        <br><small>Documentos Editados</small>
                    </div>
                </div>
                <div class="col-4">
                    <div class="border rounded p-2">
                        <strong class="text-success">8</strong>
                        <br><small>Salvos Hoje</small>
                    </div>
                </div>
                <div class="col-4">
                    <div class="border rounded p-2">
                        <strong class="text-warning">3</strong>
                        <br><small>Em Revisão</small>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>
