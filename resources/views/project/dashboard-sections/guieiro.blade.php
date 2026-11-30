<!-- Dashboard para Guieiro -->
<div class="col-md-6 mb-4">
    <div class="card h-100">
        <div class="card-header bg-success text-white">
            <h6 class="mb-0">
                <i class="fas fa-music me-2"></i>{{ $role->name }}
            </h6>
        </div>
        <div class="card-body">
            <h6>Funcionalidades Disponíveis:</h6>
            <div class="d-grid gap-2">
                <button class="btn btn-outline-primary btn-sm">
                    <i class="fas fa-microphone me-2"></i>Gravar Guia
                </button>
                <button class="btn btn-outline-success btn-sm">
                    <i class="fas fa-upload me-2"></i>Upload de Áudio
                </button>
                <button class="btn btn-outline-warning btn-sm">
                    <i class="fas fa-list me-2"></i>Minhas Gravações
                </button>
            </div>
            
            <hr>
            
            <h6>Estatísticas:</h6>
            <div class="row text-center">
                <div class="col-4">
                    <div class="border rounded p-2">
                        <strong class="text-primary">25</strong>
                        <br><small>Guias Gravados</small>
                    </div>
                </div>
                <div class="col-4">
                    <div class="border rounded p-2">
                        <strong class="text-success">18</strong>
                        <br><small>Aprovados</small>
                    </div>
                </div>
                <div class="col-4">
                    <div class="border rounded p-2">
                        <strong class="text-warning">7</strong>
                        <br><small>Em Análise</small>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>
