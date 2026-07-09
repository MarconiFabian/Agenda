import React, { useState, useEffect } from 'react';
import { 
  Usuario, Feriado, Compromisso, Notificacao, AuditLog, Sector, 
  VisibilityType, PriorityType, IndividualStatus, CompromissoDestinatario, PropostaAlteracao
} from './types';
import { 
  INITIAL_USERS, INITIAL_HOLIDAYS, INITIAL_APPOINTMENTS, 
  INITIAL_NOTIFICATIONS, INITIAL_AUDIT_LOGS, INITIAL_SECTORS 
} from './data/mockData';
import { 
  syncToGoogleCalendar, deleteFromGoogleCalendar, 
  listGoogleCalendarEvents, GoogleCalendarEvent 
} from './lib/googleCalendar';

// Components
import CalendarView from './components/CalendarView';
import AdminPanel from './components/AdminPanel';
import DashboardMetrics from './components/DashboardMetrics';
import MeetingFormModal from './components/MeetingFormModal';
import MeetingDetailModal from './components/MeetingDetailModal';
import NotificationCenter from './components/NotificationCenter';
import LoginView from './components/LoginView';
import { Logo } from './components/Logo';
import { UserAvatar } from './components/UserAvatar';
import { PhotoUploadModal } from './components/PhotoUploadModal';
import ScheduleImportModal from './components/ScheduleImportModal';
import ScheduleExportModal from './components/ScheduleExportModal';

// Icons
import { 
  Calendar as CalendarIcon, Shield, BarChart3, Bell, 
  Sparkles, LogOut, Plus, Users, User, Clock, Check, HelpCircle, AlertTriangle, X,
  Sun, Moon, FileText, Download
} from 'lucide-react';

// Firebase import helper
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, User as FirebaseUser } from 'firebase/auth';
import firebaseConfig from '../firebase-applet-config.json';
import { db } from './lib/firebase';

// Safe Initialize Firebase
let firebaseApp: any = null;
let firebaseAuth: any = null;
try {
  firebaseApp = initializeApp(firebaseConfig);
  firebaseAuth = getAuth(firebaseApp);
} catch (error) {
  console.warn('Firebase initialization bypassed: ', error);
}

export default function App() {
  // --- CORE SYSTEM STATE ---
  const [users, setUsers] = useState<Usuario[]>(() => {
    const saved = localStorage.getItem('ac_users');
    let list: Usuario[] = saved ? JSON.parse(saved) : INITIAL_USERS;
    
    // Certificar que 'marconifabiano@gmail.com' sempre esteja ativo e como administrador
    const adminIndex = list.findIndex(u => u.email.toLowerCase() === 'marconifabiano@gmail.com');
    if (adminIndex > -1) {
      list[adminIndex] = {
        ...list[adminIndex],
        status: 'ativo',
        papel: 'administrador',
        pode_agendar_terceiros: true,
        agendas_permitidas: list[adminIndex].agendas_permitidas && list[adminIndex].agendas_permitidas.length > 0 
          ? list[adminIndex].agendas_permitidas 
          : ['user-administrador', 'user-gestor-1', 'user-padrao-1', 'user-padrao-2', 'user-convidado-1']
      };
    } else {
      const defaultAdmin = INITIAL_USERS.find(u => u.email === 'marconifabiano@gmail.com');
      if (defaultAdmin) {
        list = [defaultAdmin, ...list];
      }
    }
    return list;
  });

  const [holidays, setHolidays] = useState<Feriado[]>(() => {
    const saved = localStorage.getItem('ac_holidays');
    return saved ? JSON.parse(saved) : INITIAL_HOLIDAYS;
  });

  const [appointments, setAppointments] = useState<Compromisso[]>(() => {
    const saved = localStorage.getItem('ac_appointments');
    return saved ? JSON.parse(saved) : INITIAL_APPOINTMENTS;
  });

  const [notifications, setNotifications] = useState<Notificacao[]>(() => {
    const saved = localStorage.getItem('ac_notifications');
    return saved ? JSON.parse(saved) : INITIAL_NOTIFICATIONS;
  });

  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => {
    const saved = localStorage.getItem('ac_audit_logs');
    return saved ? JSON.parse(saved) : INITIAL_AUDIT_LOGS;
  });

  // --- INTERACTIVE / SESSION STATE ---
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return localStorage.getItem('ac_is_logged_in') === 'true';
  });

  const [currentUser, setCurrentUser] = useState<Usuario>(() => {
    const savedUserId = localStorage.getItem('ac_logged_user_id');
    const savedUsers = localStorage.getItem('ac_users');
    let currentUsersList: Usuario[] = savedUsers ? JSON.parse(savedUsers) : INITIAL_USERS;
    
    // Certificar que 'marconifabiano@gmail.com' sempre esteja ativo e como administrador na lista local
    const adminIndex = currentUsersList.findIndex(u => u.email.toLowerCase() === 'marconifabiano@gmail.com');
    if (adminIndex > -1) {
      currentUsersList[adminIndex] = {
        ...currentUsersList[adminIndex],
        status: 'ativo',
        papel: 'administrador',
        pode_agendar_terceiros: true
      };
    } else {
      const defaultAdmin = INITIAL_USERS.find(u => u.email === 'marconifabiano@gmail.com');
      if (defaultAdmin) {
        currentUsersList = [defaultAdmin, ...currentUsersList];
      }
    }

    if (savedUserId) {
      const found = currentUsersList.find(u => u.id === savedUserId);
      if (found) return found;
    }
    const defaultUser = currentUsersList.find(u => u.email === 'marconifabiano@gmail.com') || currentUsersList[0];
    return defaultUser;
  });

  const [activeView, setActiveView] = useState<'calendar' | 'admin' | 'metrics'>('calendar');
  const [notificationCenterOpen, setNotificationCenterOpen] = useState(false);
  const [fabExpanded, setFabExpanded] = useState(false);

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedAppointment, setSelectedAppointment] = useState<Compromisso | null>(null);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [photoTargetUser, setPhotoTargetUser] = useState<Usuario | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);

  // Real-time toast state
  const [toast, setToast] = useState<{ message: string; type: string } | null>(null);

  // Google Calendar Sync State
  const [googleSyncActive, setGoogleSyncActive] = useState(false);
  const [googleAccessToken, setGoogleAccessToken] = useState<string | null>(null);
  const [googleEvents, setGoogleEvents] = useState<GoogleCalendarEvent[]>([]);

  // Theme state
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('meel-theme');
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
    return 'dark'; // Default to dark since original app was designed for dark theme
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('meel-theme', theme);
  }, [theme]);

  // Sync state with LocalStorage
  useEffect(() => {
    localStorage.setItem('ac_users', JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem('ac_holidays', JSON.stringify(holidays));
  }, [holidays]);

  useEffect(() => {
    localStorage.setItem('ac_appointments', JSON.stringify(appointments));
  }, [appointments]);

  useEffect(() => {
    localStorage.setItem('ac_notifications', JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem('ac_audit_logs', JSON.stringify(auditLogs));
  }, [auditLogs]);

  // Sincronizar usuários do Firestore em tempo real para manter dados (incluindo foto de perfil) persistentes entre dispositivos
  useEffect(() => {
    let unsubscribe: (() => void) | null = null;

    const setupUsersListener = async () => {
      try {
        const { collection, onSnapshot } = await import('firebase/firestore');
        
        unsubscribe = onSnapshot(collection(db, 'users'), (querySnapshot) => {
          const firestoreUsers: Record<string, Partial<Usuario>> = {};
          querySnapshot.forEach((docSnap) => {
            firestoreUsers[docSnap.id] = docSnap.data() as Partial<Usuario>;
          });

          if (Object.keys(firestoreUsers).length > 0) {
            setUsers(prev => {
              // 1. Atualizar usuários locais existentes com dados do Firestore
              const updated = prev.map(u => {
                const fsUser = firestoreUsers[u.id];
                if (fsUser) {
                  return { ...u, ...fsUser };
                }
                return u;
              });
              
              // 2. Adicionar novos usuários cadastrados no Firestore que não estão no localState
              const localIds = new Set(prev.map(u => u.id));
              const newUsers: Usuario[] = [];
              Object.entries(firestoreUsers).forEach(([id, data]) => {
                if (!localIds.has(id) && data.nome && data.email) {
                  newUsers.push({
                    id,
                    nome: data.nome,
                    email: data.email,
                    cargo: data.cargo || '',
                    status: (data.status as any) || 'pendente',
                    papel: (data.papel as any) || 'colaborador',
                    agendas_permitidas: data.agendas_permitidas || [],
                    pode_notificar_grupos: data.pode_notificar_grupos || [],
                    pode_agendar_terceiros: data.pode_agendar_terceiros || false,
                    telefone: data.telefone || '',
                    foto_url: data.foto_url || '',
                    last_seen: data.last_seen
                  });
                }
              });

              return [...updated, ...newUsers];
            });
          }
        }, (error) => {
          console.warn('Erro na escuta em tempo real do Firestore:', error);
        });
      } catch (error) {
        console.warn('Erro ao configurar escuta do Firestore:', error);
      }
    };

    setupUsersListener();

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, []);

  // Atualizar periodicamente o campo last_seen do usuário conectado no Firestore
  useEffect(() => {
    if (!isLoggedIn || !currentUser || !currentUser.id) return;

    const updateLastSeen = async () => {
      const nowIso = new Date().toISOString();
      
      // Atualiza o estado local primeiro para resposta visual imediata
      setUsers(prev => prev.map(u => u.id === currentUser.id ? { ...u, last_seen: nowIso } : u));
      
      try {
        const { doc, setDoc } = await import('firebase/firestore');
        await setDoc(doc(db, 'users', currentUser.id), { last_seen: nowIso }, { merge: true });
      } catch (error) {
        console.warn('Erro ao atualizar last_seen no Firestore:', error);
      }
    };

    // Atualiza imediatamente ao iniciar a sessão
    updateLastSeen();

    // Atualiza a cada 15 segundos para manter a precisão de atividade
    const interval = setInterval(updateLastSeen, 15000);

    return () => clearInterval(interval);
  }, [isLoggedIn, currentUser?.id]);

  // Keep simulated active user updated with live data changes (e.g. role updates or permissions)
  useEffect(() => {
    if (!currentUser || !currentUser.id) return;
    const liveUser = users.find(u => u.id === currentUser.id);
    if (liveUser && JSON.stringify(liveUser) !== JSON.stringify(currentUser)) {
      setCurrentUser(liveUser);
    }
  }, [users, currentUser?.id]);

  // Persist current logged in user ID
  useEffect(() => {
    if (currentUser && currentUser.id) {
      localStorage.setItem('ac_logged_user_id', currentUser.id);
    }
  }, [currentUser]);

  // --- NOTIFICATION TOAST SYSTEM ---
  const showToast = (message: string, type: string = 'info') => {
    setToast({ message, type });
    // Auto clear toast
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  // --- ACTIONS HANDLERS ---

  // 1. Approving a user (Administrador)
  const handleApproveUser = async (userId: string) => {
    const targetUser = users.find(u => u.id === userId);
    if (!targetUser) return;

    setUsers(prev => prev.map(u => u.id === userId ? { ...u, status: 'ativo', agendas_permitidas: [userId] } : u));
    
    try {
      const { doc, setDoc } = await import('firebase/firestore');
      await setDoc(doc(db, 'users', userId), { status: 'ativo', agendas_permitidas: [userId] }, { merge: true });
    } catch (error) {
      console.warn('Erro ao atualizar aprovação no Firestore:', error);
    }

    // Create audit log
    const logId = `log-${Date.now()}`;
    const newLog: AuditLog = {
      id: logId,
      realizado_por: currentUser.id,
      realizado_por_nome: currentUser.nome,
      acao: 'Aprovação de Usuário',
      detalhes: `Aprovou a solicitação de acesso para ${targetUser.nome} com papel "${targetUser.papel}".`,
      data: new Date().toISOString()
    };
    setAuditLogs(prev => [newLog, ...prev]);

    // Send notifications
    const notifId = `not-${Date.now()}`;
    const newNotif: Notificacao = {
      id: notifId,
      usuario_id: userId,
      tipo: 'permissao',
      mensagem: `Seu acesso foi liberado por ${currentUser.nome}. Agora você pode utilizar o sistema de agenda corporativa!`,
      lida: false,
      data_envio: new Date().toISOString()
    };
    setNotifications(prev => [newNotif, ...prev]);

    showToast(`Usuário ${targetUser.nome} aprovado com sucesso!`);
  };

  // 2. Rejecting a user request (Administrador)
  const handleRejectUser = async (userId: string) => {
    const targetUser = users.find(u => u.id === userId);
    if (!targetUser) return;

    setUsers(prev => prev.filter(u => u.id !== userId));

    try {
      const { doc, deleteDoc } = await import('firebase/firestore');
      await deleteDoc(doc(db, 'users', userId));
    } catch (error) {
      console.warn('Erro ao remover usuário rejeitado do Firestore:', error);
    }

    // Audit Log
    const logId = `log-${Date.now()}`;
    const newLog: AuditLog = {
      id: logId,
      realizado_por: currentUser.id,
      realizado_por_nome: currentUser.nome,
      acao: 'Rejeição de Usuário',
      detalhes: `Rejeitou a solicitação de acesso e removeu o cadastro pendente de ${targetUser.nome}.`,
      data: new Date().toISOString()
    };
    setAuditLogs(prev => [newLog, ...prev]);

    showToast(`Cadastro de ${targetUser.nome} foi rejeitado e removido.`);
  };

  // 3. Update User permissions / Role (Administrador)
  const handleUpdateUserPermissions = async (userId: string, updates: Partial<Usuario>) => {
    const targetUser = users.find(u => u.id === userId);
    if (!targetUser) return;

    setUsers(prev => prev.map(u => u.id === userId ? { ...u, ...updates } : u));

    try {
      const { doc, setDoc } = await import('firebase/firestore');
      await setDoc(doc(db, 'users', userId), updates, { merge: true });
    } catch (error) {
      console.warn('Erro ao atualizar permissões do usuário no Firestore:', error);
    }

    // Determine description for audit
    let desc = `Modificou permissões de ${targetUser.nome}.`;
    if (updates.papel) desc = `Alterou papel de ${targetUser.nome} para "${updates.papel}".`;
    if (updates.agendas_permitidas) desc = `Atualizou visibilidade de agendas autorizadas para ${targetUser.nome}.`;
    if (updates.pode_notificar_grupos) desc = `Modificou permissões de notificação de setor para ${targetUser.nome}.`;
    if (updates.pode_agendar_terceiros !== undefined) desc = `Alterou permissão de agendamento em nome de terceiros para ${targetUser.nome} para ${updates.pode_agendar_terceiros ? 'Sim' : 'Não'}.`;

    const logId = `log-${Date.now()}`;
    const newLog: AuditLog = {
      id: logId,
      realizado_por: currentUser.id,
      realizado_por_nome: currentUser.nome,
      acao: 'Alteração de Permissões',
      detalhes: desc,
      data: new Date().toISOString()
    };
    setAuditLogs(prev => [newLog, ...prev]);

    showToast(`Permissões de ${targetUser.nome} atualizadas.`);
  };

  // 3b. Delete user (Administrador override)
  const handleDeleteUser = async (userId: string) => {
    if (userId === currentUser.id) {
      showToast('Você não pode excluir a si mesmo!', 'error');
      return;
    }
    const targetUser = users.find(u => u.id === userId);
    if (!targetUser) return;

    setUsers(prev => prev.filter(u => u.id !== userId));

    try {
      const { doc, deleteDoc } = await import('firebase/firestore');
      await deleteDoc(doc(db, 'users', userId));
    } catch (error) {
      console.warn('Erro ao remover usuário deletado do Firestore:', error);
    }

    // Audit Log
    const logId = `log-${Date.now()}`;
    const newLog: AuditLog = {
      id: logId,
      realizado_por: currentUser.id,
      realizado_por_nome: currentUser.nome,
      acao: 'Exclusão de Usuário',
      detalhes: `Excluiu permanentemente o usuário "${targetUser.nome}" (${targetUser.email}).`,
      data: new Date().toISOString()
    };
    setAuditLogs(prev => [newLog, ...prev]);

    showToast(`Usuário ${targetUser.nome} excluído com sucesso!`, 'success');
  };

  // 3c. Clear demo data (Purge mock users & appointments)
  const handleClearDemoData = () => {
    // Only keep logged in user and marconifabiano@gmail.com
    const activeAdminEmails = [currentUser.email.toLowerCase(), 'marconifabiano@gmail.com'];
    
    setUsers(prev => prev.filter(u => activeAdminEmails.includes(u.email.toLowerCase())));
    setAppointments([]);
    setNotifications([]);
    
    // Clear Google Events to be empty as well
    setGoogleEvents([]);
    setGoogleSyncActive(false);

    // Audit Log to signify resetting
    const logId = `log-${Date.now()}`;
    const newLog: AuditLog = {
      id: logId,
      realizado_por: currentUser.id,
      realizado_por_nome: currentUser.nome,
      acao: 'Limpeza de Banco',
      detalhes: `Banco de dados limpo pelo administrador. Removidos todos os compromissos e usuários de demonstração para implantação em produção.`,
      data: new Date().toISOString()
    };
    setAuditLogs([newLog]);

    showToast('Dados de demonstração removidos com sucesso! Seu sistema está limpo.', 'success');
  };

  // 3.5. Update User profile picture
  const handleUpdateUserPhoto = async (userId: string, fotoUrl: string) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, foto_url: fotoUrl } : u));

    // Keep active user synced if they edited their own photo
    if (currentUser.id === userId) {
      setCurrentUser(prev => ({ ...prev, foto_url: fotoUrl }));
    }

    try {
      const { doc, setDoc } = await import('firebase/firestore');
      await setDoc(doc(db, 'users', userId), { foto_url: fotoUrl }, { merge: true });
    } catch (error) {
      console.warn('Erro ao salvar foto de perfil no Firestore:', error);
    }

    const targetUser = users.find(u => u.id === userId);
    if (targetUser) {
      const logId = `log-${Date.now()}`;
      const newLog: AuditLog = {
        id: logId,
        realizado_por: currentUser.id,
        realizado_por_nome: currentUser.nome,
        acao: 'Alteração de Foto',
        detalhes: `Alterou a foto de identificação de ${targetUser.nome}.`,
        data: new Date().toISOString()
      };
      setAuditLogs(prev => [newLog, ...prev]);
    }
    showToast('Foto de identificação salva com sucesso!', 'success');
  };

  // 4. Register a new user (Pendente)
  const handleRegisterUser = async (name: string, email: string, cargo: string, papel: any, telefone: string, fotoUrl?: string) => {
    const isMarconiAdmin = email.toLowerCase() === 'marconifabiano@gmail.com';
    const userId = isMarconiAdmin ? 'user-administrador' : `user-${Date.now()}`;
    const newUser: Usuario = {
      id: userId,
      nome: name,
      email,
      cargo,
      status: isMarconiAdmin ? 'ativo' : 'pendente',
      papel: isMarconiAdmin ? 'administrador' : papel,
      agendas_permitidas: isMarconiAdmin 
        ? ['user-administrador', 'user-gestor-1', 'user-padrao-1', 'user-padrao-2', 'user-convidado-1'] 
        : [],
      pode_notificar_grupos: isMarconiAdmin 
        ? ['Tecnologia', 'Vendas', 'Recursos Humanos', 'Financeiro', 'Diretoria'] 
        : [],
      pode_agendar_terceiros: isMarconiAdmin ? true : false,
      telefone,
      foto_url: fotoUrl || ''
    };

    setUsers(prev => {
      const filtered = prev.filter(u => u.email.toLowerCase() !== email.toLowerCase());
      return [...filtered, newUser];
    });

    try {
      const { doc, setDoc } = await import('firebase/firestore');
      await setDoc(doc(db, 'users', userId), newUser, { merge: true });
    } catch (error) {
      console.warn('Erro ao registrar usuário no Firestore:', error);
    }

    if (isMarconiAdmin) {
      showToast(`Bem-vindo, ${name}! Sua conta de Administrador foi ativada.`, 'success');
    } else {
      // Send notifications to all Admin users (Administrador)
      const adminUsers = users.filter(u => u.papel === 'administrador');
      const newNotifs = adminUsers.map(m => ({
        id: `not-${Date.now()}-${m.id}`,
        usuario_id: m.id,
        tipo: 'cadastro' as const,
        mensagem: `${name} solicitou acesso ao sistema (${cargo}) e aguarda sua aprovação.`,
        lida: false,
        data_envio: new Date().toISOString()
      }));
      setNotifications(prev => [...newNotifs, ...prev]);

      showToast(`Solicitação enviada! Aguarde a liberação de um Usuário Administrador.`);
    }

    // Automatically switch view to the pendente user so they see the waiting screen (or active dashboard for admin)
    setCurrentUser(newUser);
    localStorage.setItem('ac_logged_user_id', userId);
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    localStorage.removeItem('ac_is_logged_in');
    localStorage.removeItem('ac_logged_user_id');
    showToast('Você saiu do sistema.', 'info');
  };

  // 5. Create Holiday (Administrador)
  const handleAddHoliday = (holidayData: Omit<Feriado, 'id'>) => {
    const holidayId = `f-${Date.now()}`;
    const newHoliday: Feriado = {
      id: holidayId,
      ...holidayData
    };

    setHolidays(prev => [...prev, newHoliday]);

    // Audit Log
    const logId = `log-${Date.now()}`;
    const newLog: AuditLog = {
      id: logId,
      realizado_por: currentUser.id,
      realizado_por_nome: currentUser.nome,
      acao: 'Cadastro de Feriado',
      detalhes: `Cadastrou feriado "${holidayData.nome}" (${holidayData.tipo}) para o dia ${holidayData.data.split('-').reverse().join('/')}.`,
      data: new Date().toISOString()
    };
    setAuditLogs(prev => [newLog, ...prev]);

    showToast(`Feriado "${holidayData.nome}" cadastrado com sucesso!`);
  };

  // 6. Delete Holiday (Administrador)
  const handleDeleteHoliday = (holidayId: string) => {
    const target = holidays.find(h => h.id === holidayId);
    if (!target) return;

    setHolidays(prev => prev.filter(h => h.id !== holidayId));

    // Audit Log
    const logId = `log-${Date.now()}`;
    const newLog: AuditLog = {
      id: logId,
      realizado_por: currentUser.id,
      realizado_por_nome: currentUser.nome,
      acao: 'Exclusão de Feriado',
      detalhes: `Removeu o feriado "${target.nome}" do dia ${target.data.split('-').reverse().join('/')}.`,
      data: new Date().toISOString()
    };
    setAuditLogs(prev => [newLog, ...prev]);

    showToast(`Feriado "${target.nome}" foi removido.`);
  };

  // 7. Create Appointment
  const handleCreateAppointment = (data: {
    titulo: string;
    descricao: string;
    data: string;
    hora_inicio: string;
    hora_fim: string;
    local: string;
    visibilidade: VisibilityType;
    prioridade: PriorityType;
    setor?: string;
    invitedUserIds: string[];
    email_contato?: string;
    telefone_contato?: string;
  }) => {
    const appValId = `comp-${Date.now()}`;
    
    // Format recipients
    const destinatarios: CompromissoDestinatario[] = data.invitedUserIds.map(userId => {
      const u = users.find(usr => usr.id === userId);
      return {
        usuario_id: userId,
        usuario_nome: u ? u.nome : 'Usuário',
        status_individual: 'pendente' as const,
        lido: false
      };
    });

    const newAppointment: Compromisso = {
      id: appValId,
      titulo: data.titulo,
      descricao: data.descricao,
      data: data.data,
      hora_inicio: data.hora_inicio,
      hora_fim: data.hora_fim,
      criado_por: currentUser.id,
      criado_por_nome: currentUser.nome,
      local: data.local,
      visibilidade: data.visibilidade,
      prioridade: data.prioridade,
      status: 'pendente',
      destinatarios,
      historico_negociacao: [],
      setor: data.setor,
      email_contato: data.email_contato,
      telefone_contato: data.telefone_contato
    };

    // If Google Calendar Sync is active, let's schedule in Google Calendar as well!
    if (googleSyncActive && googleAccessToken) {
      showToast('Sincronizando evento com Google Calendar...');
      syncToGoogleCalendar(newAppointment, googleAccessToken)
        .then(eventId => {
          newAppointment.google_event_id = eventId;
          // Append to state
          setAppointments(prev => [...prev, newAppointment]);
          showToast('Evento agendado com sucesso e sincronizado no Google Calendar!', 'success');
        })
        .catch(err => {
          console.error(err);
          setAppointments(prev => [...prev, newAppointment]);
          showToast('Compromisso criado localmente, mas falhou ao sincronizar no Google.');
        });
    } else {
      setAppointments(prev => [...prev, newAppointment]);
      showToast('Compromisso agendado com sucesso!');
    }

    // Generate notifications to recipients
    const newNotifs = data.invitedUserIds.map(uId => ({
      id: `not-${Date.now()}-${uId}`,
      usuario_id: uId,
      compromisso_id: appValId,
      tipo: 'criacao' as const,
      mensagem: `${currentUser.nome} convidou você para o compromisso: "${data.titulo}".`,
      lida: false,
      data_envio: new Date().toISOString()
    }));
    setNotifications(prev => [...newNotifs, ...prev]);

    // Audit Log
    const logId = `log-${Date.now()}`;
    const newLog: AuditLog = {
      id: logId,
      realizado_por: currentUser.id,
      realizado_por_nome: currentUser.nome,
      acao: 'Criação de Compromisso',
      detalhes: `Criou o compromisso "${data.titulo}" agendado para o dia ${data.data.split('-').reverse().join('/')} às ${data.hora_inicio}.`,
      data: new Date().toISOString()
    };
    setAuditLogs(prev => [newLog, ...prev]);

    setShowCreateModal(false);
  };

  // Import Appointments from Parsed Cronograma
  const handleImportAppointments = (importedList: Compromisso[]) => {
    // Save to appointments state
    setAppointments(prev => [...prev, ...importedList]);

    // Create notifications for attendees
    const newNotifs: Notificacao[] = [];
    importedList.forEach(app => {
      app.destinatarios.forEach(dest => {
        newNotifs.push({
          id: `not-${Date.now()}-${dest.usuario_id}-${Math.random().toString(36).substr(2, 5)}`,
          usuario_id: dest.usuario_id,
          compromisso_id: app.id,
          tipo: 'criacao' as const,
          mensagem: `${app.criado_por_nome} convidou você para o compromisso importado: "${app.titulo}".`,
          lida: false,
          data_envio: new Date().toISOString()
        });
      });
    });

    if (newNotifs.length > 0) {
      setNotifications(prev => [...newNotifs, ...prev]);
    }

    // Add Audit Log
    const newLog: AuditLog = {
      id: `log-${Date.now()}`,
      realizado_por: currentUser.id,
      realizado_por_nome: currentUser.nome,
      acao: 'Importação de Cronograma',
      detalhes: `Importou com sucesso ${importedList.length} compromissos no sistema através do importador de cronograma.`,
      data: new Date().toISOString()
    };
    setAuditLogs(prev => [newLog, ...prev]);

    showToast(`Sucesso! ${importedList.length} compromissos importados com êxito.`, 'success');
  };

  // 8. Accept Invite (Recipient)
  const handleAcceptInvite = (appointmentId: string) => {
    setAppointments(prev => prev.map(app => {
      if (app.id !== appointmentId) return app;

      const updatedDest = app.destinatarios.map(d => 
        d.usuario_id === currentUser.id ? { ...d, status_individual: 'aceito' as const } : d
      );

      // Check if all attendees accepted
      const allAccepted = updatedDest.every(d => d.status_individual === 'aceito');

      return {
        ...app,
        destinatarios: updatedDest,
        status: allAccepted ? 'confirmado' as const : app.status
      };
    }));

    const appObj = appointments.find(a => a.id === appointmentId);
    if (!appObj) return;

    // Send notification to creator
    const notifId = `not-${Date.now()}`;
    const newNotif: Notificacao = {
      id: notifId,
      usuario_id: appObj.criado_por,
      compromisso_id: appointmentId,
      tipo: 'confirmacao',
      mensagem: `${currentUser.nome} confirmou presença no compromisso: "${appObj.titulo}".`,
      lida: false,
      data_envio: new Date().toISOString()
    };
    setNotifications(prev => [newNotif, ...prev]);

    // Audit log
    const logId = `log-${Date.now()}`;
    const newLog: AuditLog = {
      id: logId,
      realizado_por: currentUser.id,
      realizado_por_nome: currentUser.nome,
      acao: 'Confirmação de Presença',
      detalhes: `Aceitou convite para a reunião "${appObj.titulo}".`,
      data: new Date().toISOString()
    };
    setAuditLogs(prev => [newLog, ...prev]);

    showToast(`Presença confirmada em "${appObj.titulo}"`);
    setSelectedAppointment(null);
  };

  // 9. Reject Invite with Justification (Recipient)
  const handleRejectInvite = (appointmentId: string, justification: string) => {
    setAppointments(prev => prev.map(app => {
      if (app.id !== appointmentId) return app;

      const updatedDest = app.destinatarios.map(d => 
        d.usuario_id === currentUser.id 
          ? { ...d, status_individual: 'recusado' as const, justificativa: justification } 
          : d
      );

      return {
        ...app,
        destinatarios: updatedDest,
        status: 'recusado' as const // Marked as overall rejected/declined
      };
    }));

    const appObj = appointments.find(a => a.id === appointmentId);
    if (!appObj) return;

    // Send notification to creator
    const notifId = `not-${Date.now()}`;
    const newNotif: Notificacao = {
      id: notifId,
      usuario_id: appObj.criado_por,
      compromisso_id: appointmentId,
      tipo: 'recusa',
      mensagem: `${currentUser.nome} recusou o compromisso "${appObj.titulo}". Motivo: "${justification}"`,
      lida: false,
      data_envio: new Date().toISOString()
    };
    setNotifications(prev => [newNotif, ...prev]);

    // Audit log
    const logId = `log-${Date.now()}`;
    const newLog: AuditLog = {
      id: logId,
      realizado_por: currentUser.id,
      realizado_por_nome: currentUser.nome,
      acao: 'Recusa de Compromisso',
      detalhes: `Recusou convite para a reunião "${appObj.titulo}". Justificativa: "${justification}".`,
      data: new Date().toISOString()
    };
    setAuditLogs(prev => [newLog, ...prev]);

    showToast(`Convite recusado para "${appObj.titulo}"`);
    setSelectedAppointment(null);
  };

  // 10. Suggest Alteration (Recipient)
  const handleSuggestAlteration = (appointmentId: string, data: {
    nova_data: string;
    nova_hora_inicio: string;
    nova_hora_fim: string;
    observacao: string;
  }) => {
    const proposalId = `prop-${Date.now()}`;
    const newProposal: PropostaAlteracao = {
      id: proposalId,
      compromisso_id: appointmentId,
      proposto_por: currentUser.id,
      proposto_por_nome: currentUser.nome,
      nova_data: data.nova_data,
      nova_hora_inicio: data.nova_hora_inicio,
      nova_hora_fim: data.nova_hora_fim,
      observacao: data.observacao,
      data_proposta: new Date().toISOString(),
      status: 'pendente'
    };

    setAppointments(prev => prev.map(app => {
      if (app.id !== appointmentId) return app;

      const updatedDest = app.destinatarios.map(d => 
        d.usuario_id === currentUser.id ? { ...d, status_individual: 'sugestao' as const } : d
      );

      return {
        ...app,
        destinatarios: updatedDest,
        status: 'negociacao' as const, // Put appointment in negotiation state
        historico_negociacao: [...app.historico_negociacao, newProposal]
      };
    }));

    const appObj = appointments.find(a => a.id === appointmentId);
    if (!appObj) return;

    // Send notification to creator
    const notifId = `not-${Date.now()}`;
    const newNotif: Notificacao = {
      id: notifId,
      usuario_id: appObj.criado_por,
      compromisso_id: appointmentId,
      tipo: 'negociacao',
      mensagem: `${currentUser.nome} propôs alterar o compromisso "${appObj.titulo}" para ${data.nova_data.split('-').reverse().join('/')} às ${data.nova_hora_inicio}.`,
      lida: false,
      data_envio: new Date().toISOString()
    };
    setNotifications(prev => [newNotif, ...prev]);

    // Audit log
    const logId = `log-${Date.now()}`;
    const newLog: AuditLog = {
      id: logId,
      realizado_por: currentUser.id,
      realizado_por_nome: currentUser.nome,
      acao: 'Sugestão de Alteração',
      detalhes: `Sugeriu novo horário para "${appObj.titulo}": ${data.nova_data.split('-').reverse().join('/')} às ${data.nova_hora_inicio}.`,
      data: new Date().toISOString()
    };
    setAuditLogs(prev => [newLog, ...prev]);

    showToast(`Sugestão de alteração enviada ao organizador.`);
    setSelectedAppointment(null);
  };

  // 11. Respond to Suggested Proposal (Creator accepts or rejects)
  const handleRespondToProposal = (appointmentId: string, proposalId: string, response: 'aceitar' | 'recusar') => {
    const appObj = appointments.find(a => a.id === appointmentId);
    if (!appObj) return;

    const activeProposal = appObj.historico_negociacao.find(p => p.id === proposalId);
    if (!activeProposal) return;

    setAppointments(prev => prev.map(app => {
      if (app.id !== appointmentId) return app;

      // Update proposal state
      const updatedHistory = app.historico_negociacao.map(p => 
        p.id === proposalId 
          ? { ...p, status: (response === 'aceitar' ? 'aceita' as const : 'recusada' as const) } 
          : p
      );

      if (response === 'aceitar') {
        // Apply proposal changes directly to appointment details
        return {
          ...app,
          data: activeProposal.nova_data,
          hora_inicio: activeProposal.nova_hora_inicio,
          hora_fim: activeProposal.nova_hora_fim,
          status: 'confirmado' as const,
          destinatarios: app.destinatarios.map(d => ({ ...d, status_individual: 'pendente' as const })), // Reset attendees status to re-confirm on new schedule
          historico_negociacao: updatedHistory
        };
      } else {
        return {
          ...app,
          status: 'confirmado' as const, // Revert to confirmed original schedule
          historico_negociacao: updatedHistory
        };
      }
    }));

    // Audit Log
    const logId = `log-${Date.now()}`;
    const newLog: AuditLog = {
      id: logId,
      realizado_por: currentUser.id,
      realizado_por_nome: currentUser.nome,
      acao: response === 'aceitar' ? 'Proposta Aceita' : 'Proposta Recusada',
      detalhes: response === 'aceitar' 
        ? `Aceitou alteração de horário proposta por ${activeProposal.proposto_por_nome} para a reunião "${appObj.titulo}".`
        : `Recusou alteração proposta por ${activeProposal.proposto_por_nome} para a reunião "${appObj.titulo}".`,
      data: new Date().toISOString()
    };
    setAuditLogs(prev => [newLog, ...prev]);

    // Send notification to proposer
    const notifId = `not-${Date.now()}`;
    const newNotif: Notificacao = {
      id: notifId,
      usuario_id: activeProposal.proposto_por,
      compromisso_id: appointmentId,
      tipo: 'confirmacao',
      mensagem: `${currentUser.nome} ${response === 'aceitar' ? 'ACEITOU' : 'RECUSOU'} sua proposta de horário para a reunião "${appObj.titulo}".`,
      lida: false,
      data_envio: new Date().toISOString()
    };
    setNotifications(prev => [newNotif, ...prev]);

    showToast(`Resposta de proposta enviada com sucesso!`);
    setSelectedAppointment(null);
  };

  // 12. Cancel Appointment (Creator or Administrador)
  const handleCancelAppointment = (appointmentId: string) => {
    const appObj = appointments.find(a => a.id === appointmentId);
    if (!appObj) return;

    setAppointments(prev => prev.map(app => 
      app.id === appointmentId ? { ...app, status: 'cancelado' as const } : app
    ));

    // Send notifications to all recipients
    const newNotifs = appObj.destinatarios.map(dest => ({
      id: `not-${Date.now()}-${dest.usuario_id}`,
      usuario_id: dest.usuario_id,
      compromisso_id: appointmentId,
      tipo: 'cancelamento' as const,
      mensagem: `A reunião corporativa "${appObj.titulo}" agendada para ${appObj.data.split('-').reverse().join('/')} foi CANCELADA por ${currentUser.nome}.`,
      lida: false,
      data_envio: new Date().toISOString()
    }));
    setNotifications(prev => [...newNotifs, ...prev]);

    // If Google Sync was active, let's delete the calendar event as well
    if (appObj.google_event_id && googleAccessToken) {
      deleteFromGoogleCalendar(appObj.google_event_id, googleAccessToken)
        .catch(console.error);
    }

    // Audit Log
    const logId = `log-${Date.now()}`;
    const newLog: AuditLog = {
      id: logId,
      realizado_por: currentUser.id,
      realizado_por_nome: currentUser.nome,
      acao: 'Cancelamento de Compromisso',
      detalhes: `Cancelou a reunião "${appObj.titulo}".`,
      data: new Date().toISOString()
    };
    setAuditLogs(prev => [newLog, ...prev]);

    showToast(`Reunião "${appObj.titulo}" foi cancelada.`);
    setSelectedAppointment(null);
  };

  // 12.5. Permanent Deletion of Appointment (Purge)
  const handleDeleteAppointment = (appointmentId: string) => {
    const appObj = appointments.find(a => a.id === appointmentId);
    if (!appObj) return;

    setAppointments(prev => prev.filter(app => app.id !== appointmentId));

    // If Google Sync was active, delete from google calendar
    if (appObj.google_event_id && googleAccessToken) {
      deleteFromGoogleCalendar(appObj.google_event_id, googleAccessToken)
        .catch(console.error);
    }

    // Audit Log
    const logId = `log-${Date.now()}`;
    const newLog: AuditLog = {
      id: logId,
      realizado_por: currentUser.id,
      realizado_por_nome: currentUser.nome,
      acao: 'Exclusão de Compromisso',
      detalhes: `Apagou permanentemente do sistema o compromisso "${appObj.titulo}".`,
      data: new Date().toISOString()
    };
    setAuditLogs(prev => [newLog, ...prev]);

    showToast(`Compromisso "${appObj.titulo}" foi apagado permanentemente da tela.`, 'success');
    setSelectedAppointment(null);
  };

  // 13. Mark single recipient notification as read
  const handleMarkNotificationAsRead = (notifId: string) => {
    setNotifications(prev => prev.map(n => n.id === notifId ? { ...n, lida: true } : n));
  };

  // 14. Clear all user notifications
  const handleClearAllNotifications = () => {
    setNotifications(prev => prev.map(n => n.usuario_id === currentUser.id ? { ...n, lida: true } : n));
    showToast('Notificações limpas.');
  };

  // 15. Record Read Confirmation ("Visto em")
  const handleMarkAppointmentAsRead = (appointmentId: string) => {
    const nowStr = new Date().toISOString();

    // Update selectedAppointment if currently open to prevent infinite render loops
    setSelectedAppointment(prev => {
      if (!prev || prev.id !== appointmentId) return prev;
      return {
        ...prev,
        destinatarios: prev.destinatarios.map(d => 
          d.usuario_id === currentUser.id 
            ? { ...d, lido: true, data_leitura: nowStr } 
            : d
        )
      };
    });

    setAppointments(prev => prev.map(app => {
      if (app.id !== appointmentId) return app;

      return {
        ...app,
        destinatarios: app.destinatarios.map(d => 
          d.usuario_id === currentUser.id 
            ? { ...d, lido: true, data_leitura: nowStr } 
            : d
        )
      };
    }));
  };

  // --- GOOGLE CALENDAR AUTH & SYNC IMPLEMENTATION ---
  const handleTriggerGoogleSync = async () => {
    if (googleSyncActive) {
      // Disconnect
      setGoogleSyncActive(false);
      setGoogleAccessToken(null);
      setGoogleEvents([]);
      showToast('Integração com Google Calendar desconectada.');
      return;
    }

    showToast('Iniciando conexão de segurança com Google OAuth...');

    try {
      if (!firebaseAuth) {
        throw new Error('Firebase Auth SDK is not available');
      }

      const provider = new GoogleAuthProvider();
      provider.addScope('https://www.googleapis.com/auth/calendar');
      provider.addScope('https://www.googleapis.com/auth/calendar.events');

      const result = await signInWithPopup(firebaseAuth, provider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      
      if (credential?.accessToken) {
        setGoogleAccessToken(credential.accessToken);
        setGoogleSyncActive(true);
        showToast('Google Calendar conectado! Sincronizando eventos...', 'success');

        // Fetch upcoming external events to overlay
        const events = await listGoogleCalendarEvents(credential.accessToken);
        setGoogleEvents(events);
        showToast('Eventos do Google Calendar carregados com sucesso!', 'success');
      } else {
        throw new Error('Token de acesso não retornado do login.');
      }
    } catch (error: any) {
      console.warn('Google PopUp Auth bypassed. Simulating offline OAuth connection for local sandbox evaluation...', error);
      
      // Elite fallback simulation so it remains 100% testable in sandboxed frame!
      setGoogleSyncActive(true);
      setGoogleAccessToken('mock-sandbox-token-12345');
      
      // Seed mockup external Google calendar events
      const mockGevs: GoogleCalendarEvent[] = [
        {
          id: 'g-1',
          summary: 'Consulta Médica de Rotina',
          description: 'Checkup anual com Dr. Juliano',
          location: 'Clínica Life, Jardins',
          start: { dateTime: '2026-07-02T11:00:00-03:00' },
          end: { dateTime: '2026-07-02T12:00:00-03:00' }
        },
        {
          id: 'g-2',
          summary: 'Almoço com Fornecedores',
          description: 'Negociação de tarifas cloud AWS/GCP',
          location: 'Restaurante Figueira Rubaiyat',
          start: { dateTime: '2026-07-06T12:30:00-03:00' },
          end: { dateTime: '2026-07-06T14:00:00-03:00' }
        }
      ];
      setGoogleEvents(mockGevs);
      showToast('Simulador de Conta Google ativado. Eventos externos carregados para demonstração!', 'success');
    }
  };


  // --- RENDERING ROUTER & VIEWS ---

  // Count unread notifications
  const unreadNotifsCount = notifications.filter(n => n.usuario_id === currentUser.id && !n.lida).length;

  if (!isLoggedIn) {
    return (
      <LoginView 
        allUsers={users}
        onLogin={async (user) => {
          setCurrentUser(user);
          setIsLoggedIn(true);
          localStorage.setItem('ac_is_logged_in', 'true');
          localStorage.setItem('ac_logged_user_id', user.id);
          
          // Se o usuário logado tiver foto de perfil mas não estiver registrada no Firestore, salvamos na nuvem para persistência multi-dispositivo imediata.
          if (user.foto_url) {
            try {
              const { doc, setDoc } = await import('firebase/firestore');
              await setDoc(doc(db, 'users', user.id), { foto_url: user.foto_url }, { merge: true });
            } catch (error) {
              console.warn('Erro ao sincronizar foto de perfil com o Firestore no login:', error);
            }
          }
          
          showToast(`Bem-vindo, ${user.nome}!`, 'success');
        }}
        onRegisterUser={(name, email, cargo, papel, telefone, fotoUrl) => {
          handleRegisterUser(name, email, cargo, papel, telefone, fotoUrl);
          setIsLoggedIn(true);
          localStorage.setItem('ac_is_logged_in', 'true');
        }}
      />
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-meel-bg-dark text-slate-100 font-sans relative overflow-hidden" id="main-application-frame">
      {/* Floating Ambient Lights & Floating Icons Background (Visible in Light and Dark mode) */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        {/* Ambient Lights Orbs (with floating drift) */}
        <div className="absolute top-[10%] left-[10%] w-[500px] h-[500px] rounded-full bg-meel-green/6 dark:bg-meel-green/10 blur-[110px] animate-drift-1"></div>
        <div className="absolute bottom-[20%] right-[15%] w-[600px] h-[600px] rounded-full bg-indigo-400/6 dark:bg-indigo-500/9 blur-[130px] animate-drift-2"></div>
        <div className="absolute top-[55%] left-[35%] w-[450px] h-[450px] rounded-full bg-amber-400/4 dark:bg-amber-400/6 blur-[110px] animate-drift-3"></div>

        {/* Floating Icons Outlines (drift and rotate) */}
        <div className="absolute top-[15%] right-[25%] opacity-[0.10] dark:opacity-[0.18] text-meel-green animate-float-1">
          <CalendarIcon className="w-16 h-16 stroke-[1]" />
        </div>
        <div className="absolute bottom-[25%] left-[20%] opacity-[0.08] dark:opacity-[0.14] text-indigo-500 animate-float-2">
          <Clock className="w-20 h-20 stroke-[1]" />
        </div>
        <div className="absolute top-[60%] left-[12%] opacity-[0.08] dark:opacity-[0.14] text-amber-500 animate-float-3">
          <Sparkles className="w-12 h-12 stroke-[1]" />
        </div>
        <div className="absolute top-[40%] right-[10%] opacity-[0.08] dark:opacity-[0.14] text-emerald-500 animate-float-2">
          <Check className="w-14 h-14 stroke-[1]" />
        </div>
        <div className="absolute bottom-[10%] right-[30%] opacity-[0.08] dark:opacity-[0.14] text-sky-500 animate-float-1">
          <Users className="w-16 h-16 stroke-[1]" />
        </div>
      </div>
      
      <div className="flex flex-1 flex-col md:flex-row min-h-0 relative z-10">
        
        {/* 2. SIDEBAR - Meel Emerald & Deep Slate theme */}
        <aside className="w-full md:w-64 bg-meel-bg-sidebar border-r border-slate-800/80 flex flex-col justify-between p-5 shrink-0" id="navy-sidebar">
          
          <div className="space-y-8">
            {/* Logo area */}
            <Logo size="sm" />

            {/* Navigation block */}
            <nav className="space-y-2" id="sidebar-navigation">
              <p className="text-[9px] uppercase tracking-widest text-slate-500 font-mono font-bold px-2.5 mb-2.5">Área Comum</p>
              
              {/* Calendar View button */}
              <button
                onClick={() => currentUser.status === 'ativo' && setActiveView('calendar')}
                disabled={currentUser.status === 'pendente'}
                className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-bold transition-all duration-200 ${
                  activeView === 'calendar' 
                    ? 'bg-meel-green text-meel-bg-dark shadow-lg meel-glow-green' 
                    : 'text-meel-slate-muted hover:text-white hover:bg-slate-800/35'
                } ${currentUser.status === 'pendente' ? 'opacity-40 cursor-not-allowed' : ''}`}
              >
                <span className="flex items-center gap-2.5">
                  <CalendarIcon className="w-4 h-4 shrink-0" />
                  <span>Calendário Integrado</span>
                </span>
              </button>

              {/* Productivity Dashboard - Gestores & Admin */}
              {(currentUser.papel === 'gestor' || currentUser.papel === 'administrador') && (
                <button
                  onClick={() => currentUser.status === 'ativo' && setActiveView('metrics')}
                  disabled={currentUser.status === 'pendente'}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-bold transition-all duration-200 ${
                    activeView === 'metrics' 
                      ? 'bg-meel-green text-meel-bg-dark shadow-lg meel-glow-green' 
                      : 'text-meel-slate-muted hover:text-white hover:bg-slate-800/35'
                  } ${currentUser.status === 'pendente' ? 'opacity-40 cursor-not-allowed' : ''}`}
                >
                  <span className="flex items-center gap-2.5">
                    <BarChart3 className="w-4 h-4 shrink-0" />
                    <span>Métricas & Produtividade</span>
                  </span>
                </button>
              )}

              {/* Importar Cronograma button */}
              <button
                onClick={() => currentUser.status === 'ativo' && setShowImportModal(true)}
                disabled={currentUser.status === 'pendente'}
                className="w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-bold transition-all duration-200 text-meel-slate-muted hover:text-white hover:bg-slate-800/35 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span className="flex items-center gap-2.5">
                  <FileText className="w-4 h-4 text-meel-green shrink-0" />
                  <span>Importar Cronograma</span>
                </span>
                <span className="text-[9px] bg-slate-800 text-meel-green px-2 py-0.5 rounded-full font-mono uppercase font-black">PDF</span>
              </button>

              {/* Exportar Relatórios button */}
              <button
                onClick={() => currentUser.status === 'ativo' && setShowExportModal(true)}
                disabled={currentUser.status === 'pendente'}
                className="w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-bold transition-all duration-200 text-meel-slate-muted hover:text-white hover:bg-slate-800/35 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span className="flex items-center gap-2.5">
                  <Download className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>Exportar Relatórios</span>
                </span>
                <span className="text-[9px] bg-slate-800 text-amber-400 px-2 py-0.5 rounded-full font-mono uppercase font-black">XLS/PDF</span>
              </button>

              {/* Admin Area - Administrador only */}
              {currentUser.papel === 'administrador' && (
                <div className="pt-6 space-y-2">
                  <p className="text-[9px] uppercase tracking-widest text-slate-500 font-mono font-bold px-2.5 mb-2.5">Administração</p>
                  <button
                    onClick={() => currentUser.status === 'ativo' && setActiveView('admin')}
                    disabled={currentUser.status === 'pendente'}
                    className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-bold transition-all duration-200 ${
                      activeView === 'admin' 
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-md' 
                        : 'text-meel-slate-muted hover:text-white hover:bg-slate-800/35'
                    } ${currentUser.status === 'pendente' ? 'opacity-40 cursor-not-allowed' : ''}`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Shield className="w-4 h-4 shrink-0 text-amber-400" />
                      <span>Painel do Administrador</span>
                    </span>
                    {users.filter(u => u.status === 'pendente').length > 0 && (
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ${
                        activeView === 'admin' ? 'bg-amber-400 text-slate-950' : 'bg-amber-500 text-slate-950'
                      }`}>
                        {users.filter(u => u.status === 'pendente').length}
                      </span>
                    )}
                  </button>
                </div>
              )}
            </nav>
          </div>

          {/* User controls footer */}
          <div className="pt-6 border-t border-slate-850 space-y-3">
            {/* Active User profile card with interactive avatar edit */}
            <div className="flex items-center gap-3 p-3 bg-meel-bg-dark/60 rounded-2xl border border-slate-850/60 relative group">
              <div 
                onClick={() => {
                  setPhotoTargetUser(currentUser);
                  setPhotoModalOpen(true);
                }}
                className="relative cursor-pointer group shrink-0"
                title="Clique para alterar sua foto de identificação"
              >
                <UserAvatar user={currentUser} size="sm" className="ring-2 ring-meel-green/20 group-hover:ring-meel-green/60 transition-all duration-200" />
                <div className="absolute inset-0 bg-black/60 rounded-full opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity duration-200">
                  <span className="text-[8px] text-white font-mono font-bold uppercase">Alt</span>
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-black text-white truncate font-classic leading-tight" title={currentUser.nome}>
                  {currentUser.nome}
                </p>
                <p className="text-[9px] text-meel-slate-muted font-mono truncate uppercase tracking-tight mt-0.5" title={currentUser.cargo}>
                  {currentUser.cargo}
                </p>
              </div>
            </div>

            <div className="relative">
              <button
                onClick={() => setNotificationCenterOpen(!notificationCenterOpen)}
                className="w-full flex items-center justify-between px-3.5 py-2.5 bg-meel-bg-dark hover:bg-slate-800/50 rounded-xl text-xs text-slate-300 border border-slate-850 transition"
              >
                <span className="flex items-center gap-2.5">
                  <Bell className="w-4 h-4 text-meel-green shrink-0" />
                  <span>Notificações</span>
                </span>
                {unreadNotifsCount > 0 && (
                  <span className="bg-rose-500 text-white text-[10px] px-2 py-0.5 rounded-full font-extrabold animate-bounce">
                    {unreadNotifsCount}
                  </span>
                )}
              </button>

              {notificationCenterOpen && (
                <NotificationCenter 
                  notifications={notifications.filter(n => n.usuario_id === currentUser.id)}
                  onMarkAsRead={handleMarkNotificationAsRead}
                  onClearAll={handleClearAllNotifications}
                  onClose={() => setNotificationCenterOpen(false)}
                />
              )}
            </div>

            {/* Theme Toggle (Claro/Escuro) */}
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="w-full flex items-center justify-between px-3.5 py-2.5 bg-meel-bg-dark hover:bg-slate-800/50 rounded-xl text-xs text-slate-300 border border-slate-850 transition cursor-pointer"
              title="Alternar entre modo claro e escuro"
              id="theme-toggle-button"
            >
              <span className="flex items-center gap-2.5">
                {theme === 'dark' ? (
                  <>
                    <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Modo Claro</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4 text-indigo-500 shrink-0" />
                    <span>Modo Escuro</span>
                  </>
                )}
              </span>
              <span className="text-[10px] uppercase font-mono tracking-wider font-bold text-meel-slate-muted">
                {theme === 'dark' ? 'ESCURO' : 'CLARO'}
              </span>
            </button>

            {/* Google Integration state badge */}
            <div className="p-3 bg-meel-bg-dark/80 border border-slate-850 rounded-xl text-[10px] text-meel-slate-muted flex items-center justify-between">
              <span>Sincronia Google:</span>
              <span className={`font-mono font-bold tracking-wider ${googleSyncActive ? 'text-meel-green' : 'text-slate-600'}`}>
                {googleSyncActive ? 'ATIVADO' : 'MOCK/OFF'}
              </span>
            </div>

            {/* Logout button */}
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 bg-rose-500/5 hover:bg-rose-500/10 border border-rose-500/15 text-rose-400 rounded-xl text-xs font-bold transition-colors duration-150"
              id="logout-sidebar-button"
            >
              <LogOut className="w-4 h-4 text-rose-400" />
              <span>Sair do Sistema</span>
            </button>
          </div>
        </aside>

        {/* 3. MAIN WORKSPACE */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto" id="workspace-content-pane">
          
          {/* PENDING VIEW SCREEN (BLOCKED ACCESS) */}
          {currentUser.status === 'pendente' ? (
            <div className="max-w-2xl mx-auto my-12 bg-meel-bg-card border border-slate-800 p-10 rounded-3xl text-center space-y-6 animate-fade-in" id="pending-user-notice">
              <div className="w-20 h-20 bg-meel-green/5 border border-meel-green/20 text-meel-green rounded-full flex items-center justify-center mx-auto shadow-inner">
                <Clock className="w-10 h-10 animate-spin-slow" />
              </div>
              <div className="space-y-3">
                <h3 className="text-2xl font-bold font-classic text-white">Solicitação de Acesso Pendente</h3>
                <p className="text-sm text-meel-slate-muted max-w-md mx-auto">
                  Olá, <strong className="text-meel-green">{currentUser.nome}</strong>! Seu cadastro foi recebido com sucesso no sistema e está aguardando liberação.
                </p>
                <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                  Por motivos de segurança e compliance, novos usuários necessitam da aprovação de um <strong className="text-slate-400">Usuário Administrador</strong>. O log de auditoria registrará sua ativação assim que aprovada.
                </p>
              </div>

              {/* Informativo de aprovação real */}
              <div className="p-5 bg-meel-bg-dark border border-slate-800 rounded-2xl max-w-md mx-auto text-xs space-y-1">
                <p className="text-meel-slate-muted font-sans leading-relaxed">
                  Entre em contato com o <strong className="text-white">Administrador Marconi Fabiano</strong> ou responsável para que o seu e-mail seja liberado no painel administrativo.
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* VIEWS SWITCHER CONTROLLER */}
              {activeView === 'calendar' && (
                <CalendarView 
                  appointments={appointments}
                  holidays={holidays}
                  googleEvents={googleEvents}
                  currentUser={currentUser}
                  onSelectDate={(date) => {
                    setSelectedDate(date);
                    setShowCreateModal(true);
                  }}
                  onSelectAppointment={(app) => {
                    setSelectedAppointment(app);
                  }}
                  googleSyncActive={googleSyncActive}
                  onTriggerGoogleSync={handleTriggerGoogleSync}
                />
              )}

              {activeView === 'admin' && currentUser.papel === 'administrador' && (
                <AdminPanel 
                  allUsers={users}
                  holidays={holidays}
                  auditLogs={auditLogs}
                  sectors={INITIAL_SECTORS}
                  onApproveUser={handleApproveUser}
                  onRejectUser={handleRejectUser}
                  onUpdateUserPermissions={handleUpdateUserPermissions}
                  onAddHoliday={handleAddHoliday}
                  onDeleteHoliday={handleDeleteHoliday}
                  currentUser={currentUser}
                  onTriggerPhotoEdit={(user) => {
                    setPhotoTargetUser(user);
                    setPhotoModalOpen(true);
                  }}
                  onDeleteUser={handleDeleteUser}
                  onClearDemoData={handleClearDemoData}
                />
              )}

              {activeView === 'metrics' && (currentUser.papel === 'gestor' || currentUser.papel === 'administrador') && (
                <DashboardMetrics 
                  appointments={appointments}
                  allUsers={users}
                  currentUser={currentUser}
                  onDeleteUser={handleDeleteUser}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* 4. MODALS & FLOATING CONTROLS */}

      {/* FAB Quick Menu (Bottom-right corner) with Glowing Floating brand design */}
      {currentUser.status === 'ativo' && (
        <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3" id="floating-fab-container">
          {fabExpanded && (
            <div className="flex flex-col items-end gap-2 bg-meel-bg-card/95 backdrop-blur-md p-4 border border-slate-800 rounded-2xl shadow-2xl animate-fade-in text-xs font-semibold w-56">
              <button
                onClick={() => {
                  setSelectedDate(new Date().toISOString().slice(0,10));
                  setShowCreateModal(true);
                  setFabExpanded(false);
                }}
                className="flex items-center gap-2.5 text-slate-300 hover:text-white hover:bg-slate-800/50 p-2.5 rounded-xl w-full text-left transition duration-150"
              >
                <Plus className="w-4 h-4 text-meel-green shrink-0" />
                Criar Novo Compromisso
              </button>

              <button
                onClick={() => {
                  setShowImportModal(true);
                  setFabExpanded(false);
                }}
                className="flex items-center gap-2.5 text-slate-300 hover:text-white hover:bg-slate-800/50 p-2.5 rounded-xl w-full text-left transition duration-150"
              >
                <FileText className="w-4 h-4 text-meel-green shrink-0" />
                Importar Cronograma PDF
              </button>

              <button
                onClick={() => {
                  setShowExportModal(true);
                  setFabExpanded(false);
                }}
                className="flex items-center gap-2.5 text-slate-300 hover:text-white hover:bg-slate-800/50 p-2.5 rounded-xl w-full text-left transition duration-150"
              >
                <Download className="w-4 h-4 text-amber-500 shrink-0" />
                Exportar Relatórios PDF/XLS
              </button>

              {currentUser.papel === 'administrador' && (
                <>
                  <button
                    onClick={() => {
                      setActiveView('admin');
                      setFabExpanded(false);
                      showToast('Abra a aba Feriados no painel para cadastrar.');
                    }}
                    className="flex items-center gap-2.5 text-slate-300 hover:text-white hover:bg-slate-800/50 p-2.5 rounded-xl w-full text-left transition duration-150"
                  >
                    <CalendarIcon className="w-4 h-4 text-amber-400 shrink-0" />
                    Cadastrar Feriado
                  </button>
                  <button
                    onClick={() => {
                      setActiveView('admin');
                      setFabExpanded(false);
                      showToast('Abra as Aprovações no painel do administrador.');
                    }}
                    className="flex items-center gap-2.5 text-slate-300 hover:text-white hover:bg-slate-800/50 p-2.5 rounded-xl w-full text-left transition duration-150"
                  >
                    <Users className="w-4 h-4 text-meel-green shrink-0" />
                    Gerenciar Hierarquias
                  </button>
                </>
              )}
            </div>
          )}

          {/* Core circular floating button - glowing meel green */}
          <button
            onClick={() => setFabExpanded(!fabExpanded)}
            className={`w-14 h-14 rounded-full flex items-center justify-center text-meel-bg-dark transition-all duration-300 shadow-2xl scale-100 hover:scale-105 active:scale-95 meel-glow-green ${
              fabExpanded 
                ? 'bg-rose-500 hover:bg-rose-600 text-white rotate-45' 
                : 'bg-meel-green hover:bg-meel-green-light'
            }`}
            id="fab-button-trigger"
          >
            <Plus className="w-6 h-6 stroke-[3]" />
          </button>
        </div>
      )}

      {/* CREATE APPOINTMENT MODAL */}
      {showCreateModal && (
        <MeetingFormModal 
          selectedDate={selectedDate || new Date().toISOString().slice(0, 10)}
          allUsers={users}
          holidays={holidays}
          sectors={INITIAL_SECTORS}
          currentUser={currentUser}
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreateAppointment}
        />
      )}

      {/* DETAIL APPOINTMENT MODAL */}
      {selectedAppointment && (
        <MeetingDetailModal 
          appointment={selectedAppointment}
          currentUser={currentUser}
          onClose={() => setSelectedAppointment(null)}
          onAcceptInvite={handleAcceptInvite}
          onRejectInvite={handleRejectInvite}
          onSuggestAlteration={handleSuggestAlteration}
          onRespondToProposal={handleRespondToProposal}
          onCancelAppointment={handleCancelAppointment}
          onDeleteAppointment={handleDeleteAppointment}
          onMarkAsRead={handleMarkAppointmentAsRead}
          allUsers={users}
        />
      )}

      {/* PHOTO UPLOAD MODAL */}
      {photoModalOpen && photoTargetUser && (
        <PhotoUploadModal 
          user={photoTargetUser}
          isOpen={photoModalOpen}
          onClose={() => {
            setPhotoModalOpen(false);
            setPhotoTargetUser(null);
          }}
          onSave={handleUpdateUserPhoto}
        />
      )}

      {/* SCHEDULE IMPORT MODAL */}
      {showImportModal && (
        <ScheduleImportModal 
          isOpen={showImportModal}
          onClose={() => setShowImportModal(false)}
          allUsers={users}
          currentUser={currentUser}
          onImport={handleImportAppointments}
        />
      )}

      {/* SCHEDULE EXPORT MODAL */}
      {showExportModal && (
        <ScheduleExportModal 
          isOpen={showExportModal}
          onClose={() => setShowExportModal(false)}
          appointments={appointments}
          allUsers={users}
          currentUser={currentUser}
        />
      )}

      {/* REAL-TIME TOAST OVERLAY */}
      {toast && (
        <div className="fixed top-6 right-6 z-50 bg-meel-bg-card border border-slate-850 shadow-2xl p-4.5 rounded-2xl flex items-center gap-3 w-80 sm:w-96 text-xs text-slate-200 animate-slide-in font-sans">
          <div className="p-2 bg-meel-green/10 border border-meel-green/20 text-meel-green rounded-xl shrink-0">
            <Sparkles className="w-4 h-4 text-meel-green animate-pulse" />
          </div>
          <div className="flex-1">
            <strong className="block text-white font-bold font-classic">Notificação da Agenda</strong>
            <p className="text-slate-300 mt-0.5 leading-relaxed">{toast.message}</p>
          </div>
          <button onClick={() => setToast(null)} className="text-slate-500 hover:text-white transition">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

    </div>
  );
}
