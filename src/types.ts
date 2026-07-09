export type UserRole = 'administrador' | 'gestor' | 'padrao' | 'convidado';
export type UserStatus = 'pendente' | 'ativo' | 'inativo';

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  cargo: string;
  status: UserStatus;
  papel: UserRole;
  administrador_responsavel_id?: string;
  agendas_permitidas: string[]; // List of user IDs they can view
  pode_notificar_grupos: string[]; // List of sector names
  pode_agendar_terceiros: boolean;
  foto_url?: string;
  telefone?: string;
  last_seen?: string;
}

export type HolidayType = 'nacional' | 'estadual' | 'municipal' | 'corporativo';

export interface Feriado {
  id: string;
  data: string; // YYYY-MM-DD
  nome: string;
  tipo: HolidayType;
  recorrente: boolean;
}

export type VisibilityType = 'privado' | 'direcionado' | 'equipe' | 'publico';
export type PriorityType = 'baixa' | 'media' | 'alta' | 'urgente';
export type CompromissoStatus = 'pendente' | 'confirmado' | 'recusado' | 'negociacao' | 'cancelado';
export type IndividualStatus = 'pendente' | 'aceito' | 'recusado' | 'sugestao';

export interface PropostaAlteracao {
  id: string;
  compromisso_id: string;
  proposto_por: string; // user ID
  proposto_por_nome: string;
  nova_data: string; // YYYY-MM-DD
  nova_hora_inicio: string; // HH:MM
  nova_hora_fim: string; // HH:MM
  observacao: string;
  data_proposta: string;
  status: 'pendente' | 'aceita' | 'recusada' | 'cancelada';
}

export interface CompromissoDestinatario {
  usuario_id: string;
  usuario_nome: string;
  status_individual: IndividualStatus;
  lido: boolean;
  data_leitura?: string;
  justificativa?: string;
}

export interface Compromisso {
  id: string;
  titulo: string;
  descricao: string;
  data: string; // YYYY-MM-DD
  hora_inicio: string; // HH:MM
  hora_fim: string; // HH:MM
  criado_por: string; // user ID
  criado_por_nome: string;
  local: string; // address or call link
  visibilidade: VisibilityType;
  prioridade: PriorityType;
  status: CompromissoStatus;
  destinatarios: CompromissoDestinatario[];
  historico_negociacao: PropostaAlteracao[];
  google_event_id?: string; // If synced to Google Calendar
  setor?: string; // E.g., 'Vendas', 'Engenharia'
  email_contato?: string;
  telefone_contato?: string;
}

export interface Notificacao {
  id: string;
  usuario_id: string; // target user
  compromisso_id?: string;
  tipo: 'criacao' | 'confirmacao' | 'recusa' | 'negociacao' | 'cancelamento' | 'permissao' | 'cadastro';
  mensagem: string;
  lida: boolean;
  data_envio: string;
}

export interface AuditLog {
  id: string;
  realizado_por: string; // user ID
  realizado_por_nome: string;
  acao: string;
  detalhes: string;
  data: string;
}

export interface Sector {
  id: string;
  nome: string;
}
