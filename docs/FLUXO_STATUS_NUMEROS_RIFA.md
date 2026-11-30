# Fluxo de Status dos Números da Rifa

## 📊 **Status Possíveis**

### 1. **DISPONÍVEL** (Verde 💚)
- **Quando:** Número criado e não foi comprado/reservado
- **Regra:** Número está livre para compra
- **Ação:** Usuário pode selecionar e comprar

### 2. **RESERVADO** (Amarelo 💛)
- **Quando:** Usuário selecionou o número mas ainda não finalizou o pagamento
- **Duração:** 15 minutos (configurável)
- **Regra:** Número fica bloqueado temporariamente
- **Ação:** Usuário deve finalizar pagamento ou número volta para disponível

### 3. **VENDIDO** (Vermelho ❤️)
- **Quando:** Pagamento foi processado com sucesso
- **Regra:** Número pertence ao participante
- **Ação:** Número não pode mais ser comprado

### 4. **PAGO** (Azul 💙)
- **Quando:** Pagamento confirmado pelo gateway
- **Regra:** Número oficialmente pago
- **Ação:** Participante pode configurar foto/nome

### 5. **EXPIRADO** (Cinza 🤍)
- **Quando:** Reserva expirou sem pagamento
- **Regra:** Número volta para disponível
- **Ação:** Sistema libera automaticamente

## 🔄 **Fluxo Completo**

```
[DISPONÍVEL] → [RESERVADO] → [VENDIDO] → [PAGO]
     ↑              ↓
     └── [EXPIRADO] ←
```

## ⚙️ **Regras de Negócio**

### **Reserva de Números**
1. Usuário seleciona números
2. Sistema verifica disponibilidade
3. Números são reservados por 15 minutos
4. Status muda para "RESERVADO"

### **Processamento de Pagamento**
1. Usuário preenche dados e confirma compra
2. Sistema cria registro de compra
3. Status muda para "VENDIDO"
4. Gateway processa pagamento

### **Confirmação de Pagamento**
1. Gateway confirma pagamento
2. Sistema atualiza status para "PAGO"
3. Participante pode configurar foto/nome
4. Número aparece na lista de vendidos

### **Expiração de Reserva**
1. Timer de 15 minutos expira
2. Sistema verifica se pagamento foi feito
3. Se não foi pago: status volta para "DISPONÍVEL"
4. Se foi pago: mantém status "VENDIDO/PAGO"

## 🎯 **Implementação Técnica**

### **Campos do Banco**
- `status`: Enum com os status possíveis
- `reservado_ate`: Data/hora de expiração da reserva
- `participante_id`: ID do participante (quando vendido)
- `comprado_em`: Data/hora da compra
- `payment_id`: ID do pagamento processado

### **Validações**
- Verificar disponibilidade antes de reservar
- Verificar expiração antes de processar pagamento
- Verificar status antes de permitir ações

### **Jobs/Commands**
- Job para liberar números expirados
- Command para verificar pagamentos pendentes
- Job para atualizar status de pagamentos

## 🚨 **Casos Especiais**

### **Pagamento Falhou**
- Status volta para "DISPONÍVEL"
- Reserva é cancelada
- Usuário pode tentar novamente

### **Pagamento Pendente**
- Status fica "VENDIDO" temporariamente
- Sistema aguarda confirmação do gateway
- Timeout configurável (ex: 30 minutos)

### **Chargeback/Estorno**
- Status volta para "DISPONÍVEL"
- Participante é notificado
- Número fica disponível para nova compra

## 📱 **Interface do Usuário**

### **Corações de Status**
- 💚 Verde: Disponível para compra
- 💛 Amarelo: Reservado temporariamente
- ❤️ Vermelho: Vendido
- 💙 Azul: Pago e confirmado
- 🤍 Cinza: Expirado/Liberado

### **Ações Permitidas**
- **DISPONÍVEL**: Selecionar e comprar
- **RESERVADO**: Aguardar pagamento
- **VENDIDO**: Configurar foto/nome
- **PAGO**: Visualizar na lista de vendidos
- **EXPIRADO**: Selecionar novamente

## 🔧 **Configurações**

### **Tempo de Reserva**
- Padrão: 15 minutos
- Configurável por rifa
- Pode ser ajustado conforme necessidade

### **Timeout de Pagamento**
- Padrão: 30 minutos
- Configurável por gateway
- Pode ser ajustado conforme gateway

### **Notificações**
- Email de confirmação de compra
- SMS de confirmação (opcional)
- Notificação de expiração de reserva
