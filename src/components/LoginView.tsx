import React, { useState, useEffect } from 'react';
import { Usuario } from '../types';
import { 
  ArrowRight, Clock, Shield, AlertCircle, Plus, Calendar, Check,
  Sun, Moon, Sparkles, Users
} from 'lucide-react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { Logo } from './Logo';

interface LoginViewProps {
  allUsers: Usuario[];
  onLogin: (user: Usuario) => void;
  onRegisterUser: (name: string, email: string, cargo: string, papel: any, telefone: string, fotoUrl?: string) => void;
}

export default function LoginView({ allUsers, onLogin, onRegisterUser }: LoginViewProps) {
  const [error, setError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);

  // Self-contained login page theme state
  const [currentTheme, setCurrentTheme] = useState<'light' | 'dark'>(() => {
    return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
  });

  const toggleTheme = () => {
    const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
    setCurrentTheme(nextTheme);
    const root = document.documentElement;
    if (nextTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('meel-theme', nextTheme);
  };
  
  // Real-time local clock
  const [timeStr, setTimeStr] = useState('');
  const [dateStr, setDateStr] = useState('');

  // Registration form fields
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newCargo, setNewCargo] = useState('');
  const [newTelefone, setNewTelefone] = useState('');
  const [newPapel, setNewPapel] = useState<'padrao' | 'gestor' | 'convidado'>('padrao');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      setDateStr(now.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleGoogleLogin = async () => {
    setError('');
    setIsLoggingIn(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const userEmail = result.user?.email;
      const userName = result.user?.displayName || 'Marconi Fabiano';
      const userPhoto = result.user?.photoURL || '';
      
      if (!userEmail) {
        throw new Error('Não foi possível obter o e-mail da sua conta Google.');
      }
      
      const userEmailLower = userEmail.toLowerCase();
      const isMarconiAdmin = userEmailLower === 'marconifabiano@gmail.com';
      const existingUser = allUsers.find(u => u.email.toLowerCase() === userEmailLower);
      
      if (isMarconiAdmin) {
        // Marconi is ALWAYS an active administrator
        const adminUser: Usuario = existingUser ? {
          ...existingUser,
          status: 'ativo',
          papel: 'administrador',
          foto_url: existingUser.foto_url || userPhoto || ''
        } : {
          id: 'user-administrador',
          nome: userName || 'Marconi Fabiano',
          email: userEmail,
          cargo: 'Diretor de Operações & TI',
          status: 'ativo',
          papel: 'administrador',
          agendas_permitidas: ['user-administrador', 'user-gestor-1', 'user-padrao-1', 'user-padrao-2', 'user-convidado-1'],
          pode_notificar_grupos: ['Tecnologia', 'Vendas', 'Recursos Humanos', 'Financeiro', 'Diretoria'],
          pode_agendar_terceiros: true,
          telefone: '(11) 98765-4321',
          foto_url: userPhoto || ''
        };
        
        if (!existingUser) {
          onRegisterUser(adminUser.nome, adminUser.email, adminUser.cargo, 'administrador', adminUser.telefone || '', adminUser.foto_url);
        } else {
          onLogin(adminUser);
        }
      } else if (existingUser) {
        if (existingUser.status === 'ativo') {
          const updatedUser: Usuario = {
            ...existingUser,
            foto_url: existingUser.foto_url || userPhoto || ''
          };
          onLogin(updatedUser);
        } else if (existingUser.status === 'pendente') {
          setError(`Seu usuário (${userEmail}) está com cadastro pendente de aprovação. Entre em contato com o Administrador.`);
        } else {
          setError(`Seu usuário (${userEmail}) está inativo no sistema.`);
        }
      } else {
        setNewName(userName);
        setNewEmail(userEmail);
        setIsRegistering(true);
        setError('E-mail Google autenticado, mas não cadastrado. Preencha seus dados abaixo para enviar sua solicitação de acesso!');
      }
    } catch (err: any) {
      console.error('Google Sign-In Error:', err);
      if (err.code === 'auth/popup-closed-by-user') {
        setError('A janela de login do Google foi fechada ou bloqueada pelo navegador. Se você estiver usando o ambiente de testes (iFrame), utilize a opção de "Acesso por E-mail Cadastrado" abaixo.');
      } else if (err.code === 'auth/popup-blocked') {
        setError('O popup do Google foi bloqueado pelo seu navegador. Use a alternativa de e-mail abaixo ou habilite os popups.');
      } else {
        setError('Ocorreu um erro ao conectar com a sua conta Google. Tente a alternativa de login por e-mail abaixo.');
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const [fallbackEmail, setFallbackEmail] = useState('');
  const [showEmailFallback, setShowEmailFallback] = useState(false);

  const handleFallbackEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!fallbackEmail) {
      setError('Por favor, informe um e-mail.');
      return;
    }

    const emailTrimmed = fallbackEmail.trim().toLowerCase();
    const isMarconiAdmin = emailTrimmed === 'marconifabiano@gmail.com';
    const user = allUsers.find(u => u.email.toLowerCase() === emailTrimmed);
    
    if (isMarconiAdmin) {
      const adminUser: Usuario = user ? {
        ...user,
        status: 'ativo',
        papel: 'administrador'
      } : {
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
      };
      
      if (!user) {
        onRegisterUser(adminUser.nome, adminUser.email, adminUser.cargo, 'administrador', adminUser.telefone || '');
      } else {
        onLogin(adminUser);
      }
    } else if (user) {
      if (user.status === 'ativo') {
        onLogin(user);
      } else if (user.status === 'pendente') {
        setError(`O usuário (${fallbackEmail}) está com cadastro pendente de aprovação.`);
      } else {
        setError(`O usuário (${fallbackEmail}) está inativo no sistema.`);
      }
    } else {
      setError('E-mail corporativo não encontrado na base de dados. Caso seja seu primeiro acesso, solicite o cadastro abaixo.');
    }
  };

  const formatBrazilianPhone = (value: string) => {
    const digits = value.replace(/\D/g, '');
    if (digits.length <= 2) return digits;
    if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newEmail || !newCargo) return;
    onRegisterUser(newName, newEmail, newCargo, newPapel, newTelefone);
    setIsRegistering(false);
    setNewName('');
    setNewEmail('');
    setNewCargo('');
    setNewTelefone('');
    setNewPapel('padrao');
  };

  return (
    <div className="min-h-screen bg-meel-bg-dark text-slate-100 flex items-center justify-center p-4 md:p-8 font-sans relative overflow-hidden" id="login-container-frame">
      {/* Floating Ambient Lights & Floating Icons Background (Visible in Light and Dark mode) */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        {/* Ambient Lights Orbs (with floating drift) */}
        <div className="absolute top-[10%] left-[10%] w-[450px] h-[450px] rounded-full bg-meel-green/8 dark:bg-meel-green/12 blur-[100px] animate-drift-1"></div>
        <div className="absolute bottom-[15%] right-[5%] w-[500px] h-[500px] rounded-full bg-indigo-400/8 dark:bg-indigo-500/10 blur-[120px] animate-drift-2"></div>
        <div className="absolute top-[50%] left-[45%] w-[400px] h-[400px] rounded-full bg-amber-400/5 dark:bg-amber-400/8 blur-[100px] animate-drift-3"></div>

        {/* Floating Icons Outlines (drift and rotate) */}
        <div className="absolute top-[12%] right-[22%] opacity-[0.14] dark:opacity-[0.22] text-meel-green animate-float-1">
          <Calendar className="w-16 h-16 stroke-[1]" />
        </div>
        <div className="absolute bottom-[22%] left-[18%] opacity-[0.11] dark:opacity-[0.18] text-indigo-500 animate-float-2">
          <Clock className="w-20 h-20 stroke-[1]" />
        </div>
        <div className="absolute top-[65%] left-[8%] opacity-[0.11] dark:opacity-[0.18] text-amber-500 animate-float-3">
          <Sparkles className="w-12 h-12 stroke-[1]" />
        </div>
        <div className="absolute top-[42%] right-[7%] opacity-[0.11] dark:opacity-[0.18] text-emerald-500 animate-float-2">
          <Check className="w-14 h-14 stroke-[1]" />
        </div>
        <div className="absolute bottom-[8%] right-[28%] opacity-[0.11] dark:opacity-[0.18] text-sky-500 animate-float-1">
          <Users className="w-16 h-16 stroke-[1]" />
        </div>
      </div>

      <div className="w-full max-w-5xl space-y-8 relative z-10">
        
        {/* Top Header branding */}
        <div className="flex items-center justify-between">
          <Logo size="md" />
          <div className="flex items-center gap-4">
            {/* Elegant Login Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2.5 bg-meel-bg-card hover:bg-slate-800/40 border border-slate-800 rounded-full transition cursor-pointer flex items-center justify-center shadow-lg"
              title="Alternar entre modo claro e escuro"
              id="login-theme-toggle"
            >
              {currentTheme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-500" />
              )}
            </button>
            <div className="text-right hidden sm:block">
              <span className="text-xs font-mono font-bold text-meel-slate-muted">PORTAL SEGURO </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-meel-bg-card text-[10px] font-bold text-meel-green border border-meel-green/30">
                <span className="w-1.5 h-1.5 rounded-full bg-meel-green animate-pulse"></span>
                ATIVO & ONLINE
              </span>
            </div>
          </div>
        </div>

        {/* Dynamic Twin Panel Layout */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6" id="login-twin-grid">
          
          {/* Welcome & Live clock card (Col 7) */}
          <div className="md:col-span-7 bg-meel-bg-card rounded-3xl shadow-2xl border border-meel-green/15 p-8 md:p-10 flex flex-col justify-between text-white overflow-hidden relative min-h-[380px]" id="bento-welcome-cell">
            {/* Visual background decor */}
            <div className="absolute top-0 right-0 w-80 h-80 bg-meel-green/10 rounded-full blur-3xl -mr-20 -mt-20"></div>
            <div className="absolute bottom-0 left-0 w-60 h-60 bg-meel-green/5 rounded-full blur-2xl -ml-16 -mb-16"></div>
            
            <div className="space-y-6 relative z-10">
              <span className="text-[10px] uppercase font-bold text-meel-green bg-meel-green/10 border border-meel-green/30 px-3.5 py-1.5 rounded-full tracking-wider">
                SISTEMA DE AGENDAMENTO EXCLUSIVO
              </span>
              
              {/* Raphaela Moraes Premium Logo */}
              <div className="pt-2">
                <Logo size="xl" />
              </div>

              <div className="pt-4 border-t border-slate-850">
                <h2 className="text-3xl md:text-4xl font-bold tracking-tight font-classic text-white">
                  Agenda <span className="text-meel-green">.</span>
                </h2>
              </div>
            </div>

            <div className="mt-10 pt-8 border-t border-slate-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative z-10">
              <div>
                <p className="text-[10px] text-meel-slate-muted font-mono uppercase tracking-widest">Data de Hoje</p>
                <p className="text-lg font-bold text-white font-classic capitalize">{dateStr || 'Carregando data...'}</p>
              </div>
              <div className="flex items-center gap-2 bg-meel-bg-dark px-5 py-3 rounded-2xl border border-slate-800 font-mono text-3xl text-meel-green font-bold shadow-inner">
                <Clock className="w-6 h-6 text-meel-green shrink-0 animate-pulse" />
                <span>{timeStr || '--:--:--'}</span>
              </div>
            </div>
          </div>

          {/* Login Form card (Col 5) */}
          <div className="md:col-span-5 bg-meel-bg-card rounded-3xl shadow-2xl border border-slate-800 p-8 flex flex-col justify-between relative" id="bento-form-cell">
            <div>
              <div className="mb-8">
                <h3 className="text-2xl font-bold text-white tracking-tight font-classic">Acessar Agenda</h3>
                <p className="text-xs text-meel-slate-muted mt-1 font-mono font-semibold">Autenticação unificada via Google Accounts.</p>
              </div>

              {error && (
                <div className="mb-6 p-4 bg-rose-500/10 border border-rose-500/25 text-rose-300 rounded-2xl text-xs flex items-start gap-2.5 animate-fade-in">
                  <AlertCircle className="w-5 h-5 shrink-0 text-rose-400 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-6">
                <p className="text-xs text-meel-slate-muted leading-relaxed font-sans">
                  Para acessar sua agenda corporativa de forma rápida e segura, utilize seu login corporativo do Google clicando no botão flutuante abaixo:
                </p>

                {/* Google Sign In Button - Styled like "meel" with glowing mint hover */}
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={isLoggingIn}
                  className="w-full flex items-center justify-center gap-3.5 px-6 py-4 bg-meel-green hover:bg-meel-green-light active:scale-95 text-meel-bg-dark rounded-2xl font-bold text-sm shadow-xl meel-glow-green hover:shadow-2xl transition duration-200 relative cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <svg className="w-5 h-5 shrink-0 filter invert" viewBox="0 0 24 24">
                    <path
                      fill="currentColor"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="currentColor"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="currentColor"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="currentColor"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>{isLoggingIn ? 'Conectando ao Google...' : 'Entrar com o Google'}</span>
                </button>

                {/* Separator */}
                <div className="relative flex py-2 items-center">
                  <div className="flex-grow border-t border-slate-800/80"></div>
                  <span className="flex-shrink mx-4 text-[10px] text-meel-slate-muted font-bold uppercase tracking-wider font-mono">ou</span>
                  <div className="flex-grow border-t border-slate-800/80"></div>
                </div>

                {/* Fallback Email section */}
                {!showEmailFallback ? (
                  <button
                    type="button"
                    onClick={() => setShowEmailFallback(true)}
                    className="w-full text-center text-xs font-semibold text-meel-green hover:text-meel-green-light hover:underline py-1"
                  >
                    Entrar digitando e-mail cadastrado
                  </button>
                ) : (
                  <form onSubmit={handleFallbackEmailSubmit} className="space-y-4 animate-fade-in">
                    <div>
                      <label className="block text-[10px] font-mono uppercase text-meel-slate-muted mb-2 font-bold tracking-wider">Seu E-mail Cadastrado</label>
                      <input
                        type="email"
                        value={fallbackEmail}
                        onChange={(e) => setFallbackEmail(e.target.value)}
                        placeholder="marconifabiano@gmail.com"
                        className="w-full bg-meel-bg-dark border border-slate-850 focus:border-meel-green rounded-2xl px-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-meel-green transition-all font-sans"
                        required
                      />
                    </div>
                    <div className="flex gap-2.5">
                      <button
                        type="button"
                        onClick={() => setShowEmailFallback(false)}
                        className="flex-1 bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold py-3 rounded-2xl border border-slate-700/50 transition"
                      >
                        Voltar
                      </button>
                      <button
                        type="submit"
                        className="flex-1 bg-meel-green hover:bg-meel-green-light text-meel-bg-dark text-xs font-bold py-3 rounded-2xl transition shadow-md flex items-center justify-center gap-1.5"
                      >
                        <span>Acessar</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-800/60 text-center">
              <p className="text-xs text-meel-slate-muted">
                É sua primeira vez aqui?{' '}
                <button
                  onClick={() => {
                    setError('');
                    setNewName('');
                    setNewEmail('');
                    setIsRegistering(true);
                  }}
                  className="text-meel-green font-bold hover:underline font-mono"
                >
                  Solicitar Cadastro
                </button>
              </p>
            </div>
          </div>

        </div>

      </div>

      {/* Registration Modal Overlay */}
      {isRegistering && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in" id="register-portal-modal">
          <div className="bg-meel-bg-card border border-slate-800 rounded-3xl max-w-md w-full p-8 text-slate-100 shadow-2xl relative">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xl font-bold font-classic text-white">Solicitar Cadastro no Sistema</h3>
              <button 
                onClick={() => setIsRegistering(false)} 
                className="text-meel-slate-muted hover:text-white p-1 rounded-full hover:bg-slate-800 transition"
              >
                <Plus className="w-5 h-5 rotate-45" />
              </button>
            </div>
            <p className="text-xs text-meel-slate-muted mb-6 font-sans">
              Seu cadastro iniciará no estado <strong className="text-meel-green">"Pendente"</strong> e necessitará da aprovação manual de um <strong className="text-meel-green">Usuário Administrador</strong> para habilitar o acesso.
            </p>

            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-mono uppercase text-meel-slate-muted mb-1.5 font-bold tracking-wider">Nome Completo</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ex: Amanda Ferreira"
                  className="w-full bg-meel-bg-dark border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-meel-green"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-meel-slate-muted mb-1.5 font-bold tracking-wider">E-mail Corporativo</label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="Ex: amanda.rh@empresa.com"
                  className="w-full bg-meel-bg-dark border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-meel-green"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-meel-slate-muted mb-1.5 font-bold tracking-wider">Cargo / Função</label>
                <input
                  type="text"
                  required
                  value={newCargo}
                  onChange={(e) => setNewCargo(e.target.value)}
                  placeholder="Ex: Coordenadora de Talent Acquisition"
                  className="w-full bg-meel-bg-dark border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-meel-green"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-meel-slate-muted mb-1.5 font-bold tracking-wider">Telefone (Brasil)</label>
                <input
                  type="tel"
                  required
                  value={newTelefone}
                  onChange={(e) => setNewTelefone(formatBrazilianPhone(e.target.value))}
                  placeholder="Ex: (11) 98765-4321"
                  maxLength={15}
                  className="w-full bg-meel-bg-dark border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-meel-green"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-meel-slate-muted mb-1.5 font-bold tracking-wider">Papel Pretendido</label>
                <select
                  value={newPapel}
                  onChange={(e) => setNewPapel(e.target.value as any)}
                  className="w-full bg-meel-bg-dark border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-meel-green cursor-pointer"
                >
                  <option value="padrao">Funcionário Padrão</option>
                  <option value="gestor">Gestor / Supervisor</option>
                  <option value="convidado">Convidado Externo</option>
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setIsRegistering(false)}
                  className="flex-1 bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold py-3 rounded-xl border border-slate-700 transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-meel-green hover:bg-meel-green-light text-meel-bg-dark text-xs font-bold py-3 rounded-xl transition shadow-md"
                >
                  Enviar Cadastro
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
