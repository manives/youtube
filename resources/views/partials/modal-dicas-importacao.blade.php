<!-- Modal de Dicas de Importação -->
<div class="modal fade" id="modalDicasImportacao" tabindex="-1" aria-labelledby="modalDicasImportacaoLabel" aria-hidden="true">
  <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
    <div class="modal-content">
      <div class="modal-header" style="background: linear-gradient(135deg, #28a745 0%, #20c997 100%); color: white; position: relative;">
        <h5 class="modal-title" id="modalDicasImportacaoLabel">
          <i class="fas fa-lightbulb me-2"></i>Como Importar Seus Dados
        </h5>
        <button type="button" class="hm-close-btn" data-bs-dismiss="modal" aria-label="Fechar" style="top: 15px; right: 15px; width: 32px; height: 32px; font-size: 20px;">&times;</button>
      </div>
      <div class="modal-body">
        
        <div class="alert alert-info mb-3">
          <i class="fas fa-user me-2"></i><strong>Dados do Cedente (Seus Dados)</strong><br>
          <small>Os dados serão preenchidos nas etapas 1, 2 e 3 do formulário</small>
        </div>

        <div class="alert alert-success" role="alert">
          <i class="fas fa-robot me-2"></i>
          <strong>Parser Inteligente:</strong> O sistema pode identificar automaticamente os campos dos exemplos abaixo. Cole seus dados em qualquer um dos formatos e deixe o parser fazer o trabalho!
        </div>

        <div class="card mb-4">
          <div class="card-header bg-primary text-white">
            <h6 class="mb-0"><i class="fas fa-list me-2"></i>Formato 1: Dados Separados por Vírgula</h6>
          </div>
          <div class="card-body">
            <p class="mb-3">Cole seus dados separados por vírgula, na sequência que preferir:</p>
            <pre class="format-example-csv">João Silva Santos, DJ João, 123.456.789-01, 12345678, SSP/SP, joao@email.com, (11) 99999-9999, 15/03/1985, 01234-567, Rua das Flores, 123, 45, Centro, São Paulo, SP, @djjoao</pre>
          </div>
        </div>

        <div class="card mb-4">
          <div class="card-header bg-warning text-dark">
            <h6 class="mb-0"><i class="fas fa-tags me-2"></i>Formato 2: Com Rótulos (Recomendado)</h6>
          </div>
          <div class="card-body">
            <p class="mb-3">Use rótulos para identificar cada campo (formato mais preciso):</p>
            <pre class="format-example-labels">Nome: João Silva Santos
Pseudônimo: DJ João
CPF: 123.456.789-01
RG nº: 12345678
Org. Exp: SSP/SP
Email: joao@email.com
Telefone: (11) 99999-9999
Data Nascimento: 15/03/1985
CEP: 01234-567
Endereço: Rua das Flores, 123
Número: 45
Bairro: Centro
Cidade: São Paulo
UF: SP
Instagram: @djjoao</pre>
          </div>
        </div>

        <div class="alert alert-primary" role="alert">
          <h6><i class="fas fa-check-circle me-2"></i>Campos Reconhecidos Automaticamente:</h6>
          <div class="row">
            <div class="col-md-6">
              <ul class="list-unstyled mb-0">
                <li><i class="fas fa-check text-success me-2"></i>Nome Completo</li>
                <li><i class="fas fa-check text-success me-2"></i>Nome Artístico/Pseudônimo</li>
                <li><i class="fas fa-check text-success me-2"></i>CPF</li>
                <li><i class="fas fa-check text-success me-2"></i>RG e Órgão Expeditor</li>
                <li><i class="fas fa-check text-success me-2"></i>Email</li>
                <li><i class="fas fa-check text-success me-2"></i>Telefone/WhatsApp</li>
                <li><i class="fas fa-check text-success me-2"></i>Data de Nascimento</li>
              </ul>
            </div>
            <div class="col-md-6">
              <ul class="list-unstyled mb-0">
                <li><i class="fas fa-check text-success me-2"></i>CEP</li>
                <li><i class="fas fa-check text-success me-2"></i>Endereço/Logradouro</li>
                <li><i class="fas fa-check text-success me-2"></i>Número</li>
                <li><i class="fas fa-check text-success me-2"></i>Bairro</li>
                <li><i class="fas fa-check text-success me-2"></i>Cidade (validada em 5.700+ cidades)</li>
                <li><i class="fas fa-check text-success me-2"></i>Estado/UF</li>
                <li><i class="fas fa-check text-success me-2"></i>Redes Sociais</li>
              </ul>
            </div>
          </div>
        </div>

        <div class="alert alert-info" role="alert">
          <i class="fas fa-lightbulb me-2"></i>
          <strong>Dica:</strong> Você pode misturar os formatos! O parser é inteligente e reconhece dados mesmo em formatos diferentes.
        </div>

      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-success" data-bs-dismiss="modal">
          <i class="fas fa-check me-2"></i>Entendi, vamos começar!
        </button>
      </div>
    </div>
  </div>
</div>

<style>
.format-example-csv {
  background-color: #f8f9fa;
  padding: 15px;
  border-radius: 8px;
  font-size: 13px;
  font-family: 'Courier New', monospace;
  border-left: 4px solid #007bff;
  word-wrap: break-word;
  white-space: pre-wrap;
  color: #495057;
  margin: 0;
}

.format-example-labels {
  background-color: #f8f9fa;
  padding: 15px;
  border-radius: 8px;
  font-size: 13px;
  font-family: 'Courier New', monospace;
  border-left: 4px solid #ffc107;
  white-space: pre-wrap;
  color: #495057;
  margin: 0;
  line-height: 1.4;
}

.card-header h6 {
  margin: 0;
  font-weight: 600;
}

.alert ul {
  margin-bottom: 0;
}

.alert ul li {
  padding: 2px 0;
  font-size: 14px;
}

.hm-close-btn {
  position: absolute;
  top: 25px;
  right: 25px;
  width: 40px; height: 40px;
  border: none;
  border-radius: 50% !important;
  background: rgba(255,255,255,0.9) !important;
  color: #886adf !important;
  font-size: 24px !important;
  font-weight: 900 !important;
  display: flex !important;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 2001;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  text-decoration: none;
  box-shadow: 0 4px 15px rgba(0,0,0,0.1);
  line-height: 1;
}

.hm-close-btn:hover {
  background: #fff !important;
  color: #704ec3 !important;
  transform: scale(1.1) rotate(90deg) !important;
  box-shadow: 0 6px 20px rgba(136,106,223,0.25) !important;
}

button:active {
  transform: scale(0.96) !important;
  transition: transform 0.1s ease !important;
}
</style>