import { Usuario, Feriado, Compromisso, Notificacao, AuditLog, Sector } from '../types';

export const INITIAL_SECTORS: Sector[] = [
  { id: '1', nome: 'Tecnologia' },
  { id: '2', nome: 'Vendas' },
  { id: '3', nome: 'Recursos Humanos' },
  { id: '4', nome: 'Financeiro' },
  { id: '5', nome: 'Diretoria' }
];

export const INITIAL_USERS: Usuario[] = [
  {
    id: 'user-administrador',
    nome: 'Marconi Fabiano',
    email: 'marconifabiano@gmail.com',
    cargo: 'Diretor de Operações & TI',
    status: 'ativo',
    papel: 'administrador',
    agendas_permitidas: ['user-administrador', 'user-gestor-1', 'user-padrao-1', 'user-padrao-2', 'user-convidado-1'],
    pode_notificar_grupos: ['Tecnologia', 'Vendas', 'Recursos Humanos', 'Financeiro', 'Diretoria'],
    pode_agendar_terceiros: true,
    telefone: '(11) 98765-4321'
  },
  {
    id: 'user-gestor-1',
    nome: 'Carlos Silva',
    email: 'carlos.tecnologia@empresa.com',
    cargo: 'Gerente de Engenharia',
    status: 'ativo',
    papel: 'gestor',
    administrador_responsavel_id: 'user-administrador',
    agendas_permitidas: ['user-gestor-1', 'user-padrao-2'], // Can view subordinates
    pode_notificar_grupos: ['Tecnologia'],
    pode_agendar_terceiros: true,
    telefone: '(11) 91234-5678'
  },
  {
    id: 'user-padrao-1',
    nome: 'Ana Souza',
    email: 'ana.vendas@empresa.com',
    cargo: 'Consultora de Vendas Sr',
    status: 'ativo',
    papel: 'padrao',
    administrador_responsavel_id: 'user-administrador',
    agendas_permitidas: ['user-padrao-1'],
    pode_notificar_grupos: ['Vendas'],
    pode_agendar_terceiros: false,
    telefone: '(21) 99888-7766'
  },
  {
    id: 'user-padrao-2',
    nome: 'Bruno Lima',
    email: 'bruno.tecnologia@empresa.com',
    cargo: 'Desenvolvedor Frontend',
    status: 'ativo',
    papel: 'padrao',
    administrador_responsavel_id: 'user-administrador',
    agendas_permitidas: ['user-padrao-2'],
    pode_notificar_grupos: ['Tecnologia'],
    pode_agendar_terceiros: false,
    telefone: '(31) 98765-1122'
  },
  {
    id: 'user-convidado-1',
    nome: 'Dr. Roberto Santos',
    email: 'roberto@externo.com',
    cargo: 'Consultor de Compliance Externo',
    status: 'ativo',
    papel: 'convidado',
    administrador_responsavel_id: 'user-administrador',
    agendas_permitidas: ['user-convidado-1'],
    pode_notificar_grupos: [],
    pode_agendar_terceiros: false,
    telefone: '(11) 97766-5544'
  },
  {
    id: 'user-pendente-1',
    nome: 'Mariana Costa',
    email: 'mariana.rh@empresa.com',
    cargo: 'Analista de Recrutamento',
    status: 'pendente',
    papel: 'padrao',
    agendas_permitidas: [],
    pode_notificar_grupos: [],
    pode_agendar_terceiros: false,
    telefone: '(11) 96543-2109'
  },
  {
    id: 'user-pendente-2',
    nome: 'Felipe Dias',
    email: 'felipe.fin@empresa.com',
    cargo: 'Supervisor Financeiro',
    status: 'pendente',
    papel: 'gestor',
    agendas_permitidas: [],
    pode_notificar_grupos: [],
    pode_agendar_terceiros: false,
    telefone: '(11) 95432-1098'
  }
];

export const INITIAL_HOLIDAYS: Feriado[] = [
  { id: 'f-1', data: '2026-01-01', nome: 'Ano Novo (Confraternização Universal)', tipo: 'nacional', recorrente: true },
  { id: 'f-2', data: '2026-02-17', nome: 'Carnaval (Ponto Facultativo)', tipo: 'nacional', recorrente: false },
  { id: 'f-3', data: '2026-04-03', nome: 'Sexta-feira Santa', tipo: 'nacional', recorrente: false },
  { id: 'f-4', data: '2026-04-21', nome: 'Tiradentes', tipo: 'nacional', recorrente: true },
  { id: 'f-5', data: '2026-05-01', nome: 'Dia do Trabalho', tipo: 'nacional', recorrente: true },
  { id: 'f-6', data: '2026-06-04', nome: 'Corpus Christi (Ponto Facultativo)', tipo: 'nacional', recorrente: false },
  { id: 'f-7', data: '2026-09-07', nome: 'Independência do Brasil', tipo: 'nacional', recorrente: true },
  { id: 'f-8', data: '2026-10-12', nome: 'Nossa Senhora Aparecida', tipo: 'nacional', recorrente: true },
  { id: 'f-9', data: '2026-11-02', nome: 'Finados', tipo: 'nacional', recorrente: true },
  { id: 'f-10', data: '2026-11-15', nome: 'Proclamação da República', tipo: 'nacional', recorrente: true },
  { id: 'f-11', data: '2026-12-25', nome: 'Natal', tipo: 'nacional', recorrente: true },
  { id: 'f-12', data: '2026-07-09', nome: 'Revolução Constitucionalista', tipo: 'estadual', recorrente: true },
  { id: 'f-13', data: '2026-12-31', nome: 'Recesso de Fim de Ano', tipo: 'corporativo', recorrente: true }
];

export const INITIAL_APPOINTMENTS: Compromisso[] = [
  {
    id: 'comp-1',
    titulo: 'Reunião Geral de Alinhamento Trimestral',
    descricao: 'Apresentação dos resultados do segundo trimestre e metas para o Q3.',
    data: '2026-07-02',
    hora_inicio: '09:00',
    hora_fim: '10:30',
    criado_por: 'user-administrador',
    criado_por_nome: 'Marconi Fabiano',
    local: 'Auditório Principal / Google Meet (https://meet.google.com/abc-defg-hij)',
    visibilidade: 'publico',
    prioridade: 'alta',
    status: 'confirmado',
    destinatarios: [
      { usuario_id: 'user-gestor-1', usuario_nome: 'Carlos Silva', status_individual: 'aceito', lido: true, data_leitura: '2026-07-01T08:30:00Z' },
      { usuario_id: 'user-padrao-1', usuario_nome: 'Ana Souza', status_individual: 'aceito', lido: true, data_leitura: '2026-07-01T09:12:00Z' },
      { usuario_id: 'user-padrao-2', usuario_nome: 'Bruno Lima', status_individual: 'aceito', lido: true, data_leitura: '2026-07-01T09:05:00Z' }
    ],
    historico_negociacao: []
  },
  {
    id: 'comp-2',
    titulo: 'Refatoração da Arquitetura de Componentes',
    descricao: 'Discussão técnica sobre padronização de UI e migração de pacotes legados.',
    data: '2026-07-03',
    hora_inicio: '14:00',
    hora_fim: '15:30',
    criado_por: 'user-gestor-1',
    criado_por_nome: 'Carlos Silva',
    local: 'Sala de Reuniões Ágil / Link: https://meet.google.com/tst-eng-ui',
    visibilidade: 'equipe',
    setor: 'Tecnologia',
    prioridade: 'media',
    status: 'pendente',
    destinatarios: [
      { usuario_id: 'user-padrao-2', usuario_nome: 'Bruno Lima', status_individual: 'pendente', lido: true, data_leitura: '2026-07-01T10:15:00Z' },
      { usuario_id: 'user-administrador', usuario_nome: 'Marconi Fabiano', status_individual: 'pendente', lido: false }
    ],
    historico_negociacao: []
  },
  {
    id: 'comp-3',
    titulo: 'Revisão de Contrato de Compliance',
    descricao: 'Sessão de auditoria para alinhar os termos contratuais com a nova regulamentação.',
    data: '2026-07-06',
    hora_inicio: '10:00',
    hora_fim: '11:30',
    criado_por: 'user-administrador',
    criado_por_nome: 'Marconi Fabiano',
    local: 'Sala da Diretoria (Híbrido) / https://meet.google.com/com-rsc-lgt',
    visibilidade: 'direcionado',
    prioridade: 'urgente',
    status: 'negociacao',
    destinatarios: [
      { usuario_id: 'user-convidado-1', usuario_nome: 'Dr. Roberto Santos', status_individual: 'sugestao', lido: true, data_leitura: '2026-07-01T11:00:00Z' }
    ],
    historico_negociacao: [
      {
        id: 'prop-1',
        compromisso_id: 'comp-3',
        proposto_por: 'user-convidado-1',
        proposto_por_nome: 'Dr. Roberto Santos',
        nova_data: '2026-07-07',
        nova_hora_inicio: '11:00',
        nova_hora_fim: '12:30',
        observacao: 'Infelizmente tenho um júri marcado no dia 06 de manhã. Sugiro movermos para o dia 07 às 11:00.',
        data_proposta: '2026-07-01T11:05:00Z',
        status: 'pendente'
      }
    ]
  },
  {
    id: 'comp-4',
    titulo: 'Mentoria Técnica de UI/UX',
    descricao: 'Análise de portfólio e boas práticas de acessibilidade corporativa.',
    data: '2026-07-02',
    hora_inicio: '16:00',
    hora_fim: '17:00',
    criado_por: 'user-padrao-2',
    criado_por_nome: 'Bruno Lima',
    local: 'Estação de Trabalho / Discord',
    visibilidade: 'privado',
    prioridade: 'baixa',
    status: 'confirmado',
    destinatarios: [],
    historico_negociacao: []
  }
];

export const INITIAL_NOTIFICATIONS: Notificacao[] = [
  {
    id: 'not-1',
    usuario_id: 'user-administrador',
    compromisso_id: 'comp-3',
    tipo: 'negociacao',
    mensagem: 'Dr. Roberto Santos sugeriu alteração de data para "Revisão de Contrato de Compliance" para 07/07 às 11:00.',
    lida: false,
    data_envio: '2026-07-01T11:05:00Z'
  },
  {
    id: 'not-2',
    usuario_id: 'user-padrao-2',
    compromisso_id: 'comp-2',
    tipo: 'criacao',
    mensagem: 'Carlos Silva convidou você para o compromisso "Refatoração da Arquitetura de Componentes".',
    lida: false,
    data_envio: '2026-07-01T10:15:00Z'
  },
  {
    id: 'not-3',
    usuario_id: 'user-administrador',
    tipo: 'cadastro',
    mensagem: 'Mariana Costa realizou cadastro e aguarda liberação de acesso.',
    lida: false,
    data_envio: '2026-07-01T08:00:00Z'
  }
];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'log-1',
    realizado_por: 'user-administrador',
    realizado_por_nome: 'Marconi Fabiano',
    acao: 'Aprovação de Usuário',
    detalhes: 'Liberou acesso para Bruno Lima com papel "padrao" e agenda permitida apenas para si.',
    data: '2026-06-30T14:30:00Z'
  },
  {
    id: 'log-2',
    realizado_por: 'user-administrador',
    realizado_por_nome: 'Marconi Fabiano',
    acao: 'Configuração de Permissão',
    detalhes: 'Concedeu permissão para Carlos Silva visualizar a agenda de Bruno Lima.',
    data: '2026-06-30T14:35:00Z'
  },
  {
    id: 'log-3',
    realizado_por: 'user-gestor-1',
    realizado_por_nome: 'Carlos Silva',
    acao: 'Criação de Compromisso',
    detalhes: 'Criou o compromisso "Refatoração da Arquitetura de Componentes" direcionado para Tecnologia.',
    data: '2026-07-01T10:15:00Z'
  }
];
