import React, { useState, useMemo } from 'react';
import { Usuario, Compromisso, CompromissoDestinatario, VisibilityType, PriorityType } from '../types';
import { 
  X, FileText, Sparkles, Upload, HelpCircle, 
  Check, Trash, AlertCircle, Calendar, MapPin, Clock, Users, User
} from 'lucide-react';

interface ScheduleImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  allUsers: Usuario[];
  currentUser: Usuario;
  onImport: (appointments: Compromisso[]) => void;
}

interface ParsedItem {
  id: string;
  data: string; // YYYY-MM-DD
  hora_inicio: string; // HH:MM
  hora_fim: string; // HH:MM
  titulo: string;
  local: string;
  status: 'pendente' | 'confirmado' | 'cancelado';
  descricao: string;
}

export default function ScheduleImportModal({ 
  isOpen, 
  onClose, 
  allUsers, 
  currentUser, 
  onImport 
}: ScheduleImportModalProps) {
  const [rawText, setRawText] = useState('');
  const [parsedItems, setParsedItems] = useState<ParsedItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [creatorId, setCreatorId] = useState<string>(currentUser.id);
  const [selectedAttendees, setSelectedAttendees] = useState<string[]>([]);
  const [isParsed, setIsParsed] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  // Smart Heuristic Parser
  const handleParseText = () => {
    if (!rawText.trim()) {
      setErrorMsg('Por favor, insira o texto do cronograma para análise.');
      return;
    }

    setErrorMsg('');
    const lines = rawText.split('\n');
    const items: ParsedItem[] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // Filter out header lines
      if (
        (line.toLowerCase().includes('data') && line.toLowerCase().includes('horário')) ||
        line.toLowerCase().includes('cronograma') ||
        line.toLowerCase().includes('toda vida importa')
      ) {
        continue;
      }

      // Regex matching date DD/MM/YYYY or DD/MM/YY or DD/MM
      const dateRegex = /^(\d{1,2})[\/\.-](\d{1,2})(?:[\/\.-](\d{2,4}))?/;
      const dateMatch = line.match(dateRegex);

      if (dateMatch) {
        const day = dateMatch[1].padStart(2, '0');
        const month = dateMatch[2].padStart(2, '0');
        // If year is not defined, default to 2026 (based on PDF template)
        const year = dateMatch[3] ? (dateMatch[3].length === 2 ? `20${dateMatch[3]}` : dateMatch[3]) : '2026';
        const dateStr = `${year}-${month}-${day}`;

        let remaining = line.substring(dateMatch[0].length).trim();

        // Check for start & end time
        let hora_inicio = '09:00';
        let hora_fim = '10:00';

        const timeRangeRegex = /^(\d{2}:\d{2})\s*(?:as|às|a|to)\s*(\d{2}:\d{2})/i;
        const singleTimeRegex = /^(\d{2}:\d{2})/;

        const timeRangeMatch = remaining.match(timeRangeRegex);
        const singleTimeMatch = remaining.match(singleTimeRegex);

        if (timeRangeMatch) {
          hora_inicio = timeRangeMatch[1];
          hora_fim = timeRangeMatch[2];
          remaining = remaining.substring(timeRangeMatch[0].length).trim();
        } else if (singleTimeMatch) {
          hora_inicio = singleTimeMatch[1];
          // Default duration is 1 hour
          const [h, m] = hora_inicio.split(':').map(Number);
          const endH = (h + 1) % 24;
          hora_fim = `${String(endH).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
          remaining = remaining.substring(singleTimeMatch[0].length).trim();
        }

        // Search for status keywords (from PDF template: Agendado, Concluído, Cancelado)
        let status: 'pendente' | 'confirmado' | 'cancelado' = 'confirmado';
        let splitKeyword = '';

        const statusKeywords = ['Agendado', 'Concluído', 'Concluido', 'Cancelado'];
        for (const kw of statusKeywords) {
          const idx = remaining.toLowerCase().indexOf(kw.toLowerCase());
          if (idx !== -1) {
            splitKeyword = kw;
            if (kw.toLowerCase() === 'cancelado') {
              status = 'cancelado';
            } else if (kw.toLowerCase() === 'agendado') {
              status = 'pendente'; // mappings: pendente is displayed as "Agendado"
            } else {
              status = 'confirmado'; // displayed as "Concluído" or "Confirmado"
            }
            break;
          }
        }

        let eventAndLocal = remaining;
        let descricao = '';

        if (splitKeyword) {
          const parts = remaining.split(new RegExp(`\\b${splitKeyword}\\b`, 'i'));
          if (parts.length >= 2) {
            eventAndLocal = parts[0].trim();
            descricao = parts.slice(1).join(splitKeyword).trim();
          }
        }

        let titulo = eventAndLocal;
        let local = 'Gabinete';

        const knownLocations = [
          'CAMARA DA SERRA', 'PLANALTO SERRANO', 'PORTO DOURADO', 'Plenário', 'Sala de Reuniões',
          'Praça Libertadores da América', 'Rua Olívia Ludgéro', 'Serra Grande Hotel', 'Auditório do Rest Serra Grande',
          'SETUR', 'MARBELLA', 'NOVA ALMEIDA', 'Chapadão (Nova Almeida)', 'Polo Multivix - Serra Sede',
          'Casa do Saulo Brum', 'Planalto Serrano Bloco A', 'Praça Encontro das Águas', 'Espaço Enseada', 'Manguinhos',
          'Campo do América', 'Bar da Vanusa', 'Gabinete', 'Jardim Camburi', 'R. Afonso Cláudio', 'Espaço Bela Mari',
          'SHOPPING LARANJEIRAS', 'Praça de Cidade Pomar', '1º Juizado Especial Serra/ES', 'Condomínio Residencial Club',
          'Cerimonial Porto Bello', 'Comunicação'
        ];

        let foundLocation = false;
        for (const loc of knownLocations) {
          const idx = eventAndLocal.toLowerCase().lastIndexOf(loc.toLowerCase());
          if (idx !== -1 && idx >= eventAndLocal.length - loc.length - 15) {
            titulo = eventAndLocal.substring(0, idx).trim();
            local = eventAndLocal.substring(idx).trim();
            foundLocation = true;
            break;
          }
        }

        if (!foundLocation) {
          const words = eventAndLocal.split(/\s+/);
          if (words.length > 1) {
            let uppercaseStartIndex = words.length;
            for (let w = words.length - 1; w >= 0; w--) {
              const word = words[w];
              const isUpper = /^[A-ZÁÉÍÓÚÂÊÔÇ\d\-\(\)\/\.]{2,}$/.test(word);
              if (isUpper || ['da', 'de', 'do', 'dos', 'das', 'c', '&'].includes(word.toLowerCase())) {
                uppercaseStartIndex = w;
              } else {
                break;
              }
            }

            if (uppercaseStartIndex < words.length && uppercaseStartIndex > 0) {
              titulo = words.slice(0, uppercaseStartIndex).join(' ').trim();
              local = words.slice(uppercaseStartIndex).join(' ').trim();
            } else if (words.length > 4) {
              titulo = words.slice(0, words.length - 2).join(' ').trim();
              local = words.slice(words.length - 2).join(' ').trim();
            }
          }
        }

        // Clean punctuation marks
        titulo = titulo.replace(/^[-\s\.\,–—\t]+|[-\s\.\,–—\t]+$/g, '').trim();
        local = local.replace(/^[-\s\.\,–—\t]+|[-\s\.\,–—\t]+$/g, '').trim();

        items.push({
          id: `parsed-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          data: dateStr,
          hora_inicio,
          hora_fim,
          titulo: titulo || 'Compromisso Sem Título',
          local: local || 'Gabinete',
          status,
          descricao
        });
      } else {
        // Appends to observations of last parsed item
        if (items.length > 0) {
          const last = items[items.length - 1];
          if (last.descricao) {
            last.descricao += ' ' + line;
          } else {
            last.descricao = line;
          }
        }
      }
    }

    if (items.length === 0) {
      setErrorMsg('Não foi possível identificar nenhum agendamento no texto informado. Verifique a formatação do texto (deve conter datas no formato DD/MM/YYYY).');
    } else {
      setParsedItems(items);
      setSelectedIds(new Set(items.map(item => item.id)));
      setIsParsed(true);
    }
  };

  const handleUpdateItem = (id: string, field: keyof ParsedItem, value: any) => {
    setParsedItems(prev => prev.map(item => {
      if (item.id === id) {
        return { ...item, [field]: value };
      }
      return item;
    }));
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleToggleSelectAll = () => {
    if (selectedIds.size === parsedItems.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(parsedItems.map(item => item.id)));
    }
  };

  const handleDeleteItem = (id: string) => {
    setParsedItems(prev => prev.filter(item => item.id !== id));
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  const handleToggleAttendee = (userId: string) => {
    setSelectedAttendees(prev => {
      if (prev.includes(userId)) {
        return prev.filter(id => id !== userId);
      } else {
        return [...prev, userId];
      }
    });
  };

  const handleImportSubmit = () => {
    const selectedItems = parsedItems.filter(item => selectedIds.has(item.id));
    if (selectedItems.length === 0) {
      setErrorMsg('Por favor, selecione pelo menos um compromisso para importar.');
      return;
    }

    const creatorUser = allUsers.find(u => u.id === creatorId) || currentUser;

    const appointmentsToImport: Compromisso[] = selectedItems.map((item, index) => {
      // Structure destinatarios
      const destinatarios: CompromissoDestinatario[] = selectedAttendees.map(uId => {
        const u = allUsers.find(usr => usr.id === uId);
        return {
          usuario_id: uId,
          usuario_nome: u ? u.nome : 'Usuário',
          status_individual: 'pendente' as const,
          lido: false
        };
      });

      return {
        id: `comp-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 5)}`,
        titulo: item.titulo,
        descricao: item.descricao,
        data: item.data,
        hora_inicio: item.hora_inicio,
        hora_fim: item.hora_fim,
        criado_por: creatorUser.id,
        criado_por_nome: creatorUser.nome,
        local: item.local,
        visibilidade: 'equipe' as VisibilityType,
        prioridade: 'media' as PriorityType,
        status: item.status,
        destinatarios,
        historico_negociacao: []
      };
    });

    onImport(appointmentsToImport);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-5xl bg-meel-bg-card border border-slate-800 rounded-2xl shadow-2xl flex flex-col my-8 max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-meel-green/10 border border-meel-green/20 text-meel-green rounded-xl">
              <FileText className="w-5 h-5 text-meel-green" />
            </div>
            <div>
              <h3 className="text-base font-classic font-bold text-white flex items-center gap-2">
                Importador de Cronograma Mensal
                <span className="text-[10px] bg-meel-green/15 text-meel-green border border-meel-green/35 px-2 py-0.5 rounded-full font-mono uppercase font-black tracking-wider">Novo</span>
              </h3>
              <p className="text-xs text-meel-slate-muted">Copie e cole dados do seu PDF de reuniões para transformar em agenda instantaneamente.</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800/60 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6 text-sm">
          {errorMsg && (
            <div className="flex items-start gap-2.5 p-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="text-xs font-semibold">{errorMsg}</p>
            </div>
          )}

          {!isParsed ? (
            /* Paste Phase */
            <div className="space-y-4">
              <div className="bg-slate-900/60 border border-slate-800/60 p-4 rounded-xl text-xs space-y-2 text-slate-300">
                <strong className="text-white font-bold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-meel-green" /> Como funciona:
                </strong>
                <p>1. Abra o arquivo PDF do Cronograma Mensal e selecione o texto da tabela de reuniões.</p>
                <p>2. Copie e cole no campo abaixo. Nosso algoritmo inteligente extrairá automaticamente as datas, horários, locais, status e observações!</p>
                <p>3. Você poderá revisar e editar as informações antes de salvar permanentemente na agenda.</p>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wide">Cole o conteúdo do cronograma aqui:</label>
                <textarea
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder={`Exemplo de conteúdo suportado:\n\n03/07/2026 09:00 Reunião com Lideranças Nova Almeida MARBELLA Agendado Solicitado pelo Anizio...\n03/07/2026 10:30 Reunião c Pastor Jefferson NOVA ALMEIDA Cancelado...`}
                  className="w-full h-80 bg-slate-900 border border-slate-800 focus:border-meel-green focus:ring-1 focus:ring-meel-green rounded-xl p-4 text-xs font-mono text-slate-200 placeholder-slate-600 focus:outline-none leading-relaxed"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={handleParseText}
                  className="bg-meel-green hover:bg-meel-green-light text-meel-bg-dark font-black px-6 py-3 rounded-xl transition shadow-md flex items-center gap-2 cursor-pointer text-xs uppercase"
                >
                  <Sparkles className="w-4 h-4 text-meel-bg-dark" />
                  Analisar e Extrair Dados
                </button>
              </div>
            </div>
          ) : (
            /* Review & Parameters Selection Phase */
            <div className="space-y-6">
              
              {/* Batch Configuration */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-slate-900/40 border border-slate-850 rounded-xl">
                {/* Atribuir Responsável */}
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-meel-green" /> Atribuir Responsável (Criado Por)
                  </label>
                  <select
                    value={creatorId}
                    onChange={(e) => setCreatorId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 text-xs text-white p-2.5 rounded-lg focus:outline-none focus:ring-1 focus:ring-meel-green cursor-pointer"
                  >
                    {allUsers.map(user => (
                      <option key={user.id} value={user.id}>
                        {user.nome} ({user.cargo})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Atribuir Participantes */}
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-meel-green" /> Convidar Participantes para Todos
                  </label>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto bg-slate-900 border border-slate-800 p-2 rounded-lg pr-1">
                    {allUsers.map(user => {
                      const selected = selectedAttendees.includes(user.id);
                      return (
                        <button
                          key={user.id}
                          type="button"
                          onClick={() => handleToggleAttendee(user.id)}
                          className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition flex items-center gap-1 cursor-pointer ${
                            selected 
                              ? 'bg-meel-green/15 text-meel-green border border-meel-green/30' 
                              : 'bg-slate-800 hover:bg-slate-750 text-slate-400 border border-transparent'
                          }`}
                        >
                          {selected && <Check className="w-3 h-3 text-meel-green shrink-0" />}
                          {user.nome}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Parsed List Header */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
                  Revisando {parsedItems.length} Compromissos Identificados
                </span>
                <button
                  onClick={handleToggleSelectAll}
                  className="text-xs text-meel-green hover:underline font-bold"
                >
                  {selectedIds.size === parsedItems.length ? 'Desmarcar Todos' : 'Selecionar Todos'}
                </button>
              </div>

              {/* Items List */}
              <div className="space-y-4 max-h-[45vh] overflow-y-auto pr-1">
                {parsedItems.map((item, idx) => {
                  const isChecked = selectedIds.has(item.id);
                  return (
                    <div 
                      key={item.id}
                      className={`p-4 border rounded-xl transition flex flex-col md:flex-row gap-4 items-start md:items-center justify-between ${
                        isChecked 
                          ? 'bg-slate-900/40 border-slate-800' 
                          : 'bg-slate-950/20 border-slate-900 opacity-60'
                      }`}
                    >
                      {/* Checkbox */}
                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          onClick={() => handleToggleSelect(item.id)}
                          className={`w-5 h-5 rounded-md border flex items-center justify-center transition cursor-pointer ${
                            isChecked 
                              ? 'bg-meel-green border-meel-green text-meel-bg-dark' 
                              : 'border-slate-750 hover:border-slate-500 text-transparent'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </button>
                        <span className="text-xs font-mono font-bold text-slate-600 bg-slate-900 px-2 py-0.5 rounded border border-slate-850">
                          #{idx + 1}
                        </span>
                      </div>

                      {/* Fields Edit Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3 flex-1 w-full">
                        {/* Title input */}
                        <div className="sm:col-span-2 space-y-1">
                          <label className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-1">
                            <FileText className="w-2.5 h-2.5" /> Evento / Título
                          </label>
                          <input
                            type="text"
                            value={item.titulo}
                            onChange={(e) => handleUpdateItem(item.id, 'titulo', e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800/80 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-meel-green"
                          />
                        </div>

                        {/* Date input */}
                        <div className="space-y-1">
                          <label className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-1">
                            <Calendar className="w-2.5 h-2.5" /> Data
                          </label>
                          <input
                            type="date"
                            value={item.data}
                            onChange={(e) => handleUpdateItem(item.id, 'data', e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800/80 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-meel-green"
                          />
                        </div>

                        {/* Time inputs */}
                        <div className="space-y-1">
                          <label className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5" /> Horário (Início - Fim)
                          </label>
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              placeholder="HH:MM"
                              value={item.hora_inicio}
                              onChange={(e) => handleUpdateItem(item.id, 'hora_inicio', e.target.value)}
                              className="w-1/2 bg-slate-900 border border-slate-800/80 rounded px-1.5 py-1.5 text-center text-xs text-white focus:outline-none focus:border-meel-green"
                            />
                            <span className="text-slate-600 text-[10px]">-</span>
                            <input
                              type="text"
                              placeholder="HH:MM"
                              value={item.hora_fim}
                              onChange={(e) => handleUpdateItem(item.id, 'hora_fim', e.target.value)}
                              className="w-1/2 bg-slate-900 border border-slate-800/80 rounded px-1.5 py-1.5 text-center text-xs text-white focus:outline-none focus:border-meel-green"
                            />
                          </div>
                        </div>

                        {/* Local input */}
                        <div className="space-y-1">
                          <label className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-1">
                            <MapPin className="w-2.5 h-2.5" /> Local
                          </label>
                          <input
                            type="text"
                            value={item.local}
                            onChange={(e) => handleUpdateItem(item.id, 'local', e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800/80 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-meel-green"
                          />
                        </div>

                        {/* Status Select */}
                        <div className="space-y-1">
                          <label className="text-[10px] uppercase font-bold text-slate-500">Status</label>
                          <select
                            value={item.status}
                            onChange={(e) => handleUpdateItem(item.id, 'status', e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800/80 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-meel-green cursor-pointer"
                          >
                            <option value="pendente">Agendado</option>
                            <option value="confirmado">Concluído</option>
                            <option value="cancelado">Cancelado</option>
                          </select>
                        </div>

                        {/* Observations / Description */}
                        <div className="sm:col-span-3 space-y-1">
                          <label className="text-[10px] uppercase font-bold text-slate-500">Observações / Assessor</label>
                          <input
                            type="text"
                            value={item.descricao}
                            placeholder="Notas adicionais, links ou detalhes do cerimonial..."
                            onChange={(e) => handleUpdateItem(item.id, 'descricao', e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800/80 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-meel-green"
                          />
                        </div>
                      </div>

                      {/* Delete item button */}
                      <button
                        onClick={() => handleDeleteItem(item.id)}
                        className="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition shrink-0 cursor-pointer self-end md:self-center"
                        title="Remover este item"
                      >
                        <Trash className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Back / Submit actions */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-800">
                <button
                  onClick={() => setIsParsed(false)}
                  className="px-5 py-2.5 bg-slate-800 hover:bg-slate-750 text-slate-300 font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  Voltar e Colar Novo Texto
                </button>

                <button
                  onClick={handleImportSubmit}
                  className="bg-meel-green hover:bg-meel-green-light text-meel-bg-dark font-black px-6 py-2.5 rounded-xl transition shadow-md flex items-center gap-2 cursor-pointer text-xs uppercase"
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                  Importar {selectedIds.size} Compromissos
                </button>
              </div>

            </div>
          )}
        </div>

      </div>
    </div>
  );
}
