<!-- Dashboard para Produtor Musical -->
<div class="col-md-6 mb-4">
    <div class="card h-100">
        <div class="card-header bg-purple text-white" style="background-color: #6f42c1 !important;">
            <h6 class="mb-0">
                <i class="fas fa-microphone me-2"></i>{{ $role->name }}
            </h6>
        </div>
        <div class="card-body">
            <h6>Funcionalidades Disponíveis:</h6>
            <div class="d-grid gap-2">
                <button class="btn btn-outline-primary btn-sm">
                    <i class="fas fa-music me-2"></i>Produzir Música
                </button>
                <button class="btn btn-outline-success btn-sm">
                    <i class="fas fa-headphones me-2"></i>Mixagem
                </button>
                <button class="btn btn-outline-warning btn-sm">
                    <i class="fas fa-file-audio me-2"></i>Meus Projetos
                </button>
            </div>
            
            <hr>
            
            <h6>Estatísticas:</h6>
            <div class="row text-center">
                <div class="col-4">
                    <div class="border rounded p-2">
                        <strong class="text-primary">15</strong>
                        <br><small>Produções</small>
                    </div>
                </div>
                <div class="col-4">
                    <div class="border rounded p-2">
                        <strong class="text-success">12</strong>
                        <br><small>Finalizadas</small>
                    </div>
                </div>
                <div class="col-4">
                    <div class="border rounded p-2">
                        <strong class="text-warning">3</strong>
                        <br><small>Em Produção</small>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>
