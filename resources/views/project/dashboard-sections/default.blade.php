<!-- Dashboard Padrão para Outros Perfis -->
<div class="col-md-6 mb-4">
    <div class="card h-100">
        <div class="card-header bg-secondary text-white">
            <h6 class="mb-0">
                <i class="fas fa-user me-2"></i>{{ $role->name }}
            </h6>
        </div>
        <div class="card-body">
            <h6>Funcionalidades Disponíveis:</h6>
            <div class="d-grid gap-2">
                <button class="btn btn-outline-primary btn-sm">
                    <i class="fas fa-tasks me-2"></i>Minhas Tarefas
                </button>
                <button class="btn btn-outline-success btn-sm">
                    <i class="fas fa-chart-bar me-2"></i>Relatórios
                </button>
                <button class="btn btn-outline-warning btn-sm">
                    <i class="fas fa-cog me-2"></i>Configurações
                </button>
            </div>
            
            <hr>
            
            <h6>Estatísticas:</h6>
            <div class="row text-center">
                <div class="col-4">
                    <div class="border rounded p-2">
                        <strong class="text-primary">--</strong>
                        <br><small>Atividades</small>
                    </div>
                </div>
                <div class="col-4">
                    <div class="border rounded p-2">
                        <strong class="text-success">--</strong>
                        <br><small>Concluídas</small>
                    </div>
                </div>
                <div class="col-4">
                    <div class="border rounded p-2">
                        <strong class="text-warning">--</strong>
                        <br><small>Pendentes</small>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>
