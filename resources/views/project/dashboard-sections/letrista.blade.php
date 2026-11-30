<!-- Dashboard para Letrista -->
<div class="col-md-6 mb-4">
    <div class="card h-100">
        <div class="card-header bg-warning text-dark">
            <h6 class="mb-0">
                <i class="fas fa-pen me-2"></i>{{ $role->name }}
            </h6>
        </div>
        <div class="card-body">
            <h6>Funcionalidades Disponíveis:</h6>
            <div class="d-grid gap-2">
                <button class="btn btn-outline-primary btn-sm">
                    <i class="fas fa-pen-fancy me-2"></i>Escrever Letra
                </button>
                <button class="btn btn-outline-success btn-sm">
                    <i class="fas fa-book me-2"></i>Minhas Letras
                </button>
                <button class="btn btn-outline-warning btn-sm">
                    <i class="fas fa-share me-2"></i>Compartilhar
                </button>
            </div>
            
            <hr>
            
            <h6>Estatísticas:</h6>
            <div class="row text-center">
                <div class="col-4">
                    <div class="border rounded p-2">
                        <strong class="text-primary">32</strong>
                        <br><small>Letras Criadas</small>
                    </div>
                </div>
                <div class="col-4">
                    <div class="border rounded p-2">
                        <strong class="text-success">28</strong>
                        <br><small>Publicadas</small>
                    </div>
                </div>
                <div class="col-4">
                    <div class="border rounded p-2">
                        <strong class="text-warning">4</strong>
                        <br><small>Rascunhos</small>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>
