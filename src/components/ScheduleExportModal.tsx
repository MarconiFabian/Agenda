import React, { useState, useMemo, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { Compromisso, Usuario } from '../types';
import { 
  X, Download, FileText, Printer, Calendar, Filter, Check, AlertCircle, Info, CloudLightning
} from 'lucide-react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

interface ScheduleExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  appointments: Compromisso[];
  allUsers: Usuario[];
  currentUser: Usuario;
}

export default function ScheduleExportModal({
  isOpen,
  onClose,
  appointments,
  allUsers,
  currentUser
}: ScheduleExportModalProps) {
  // Export filters
  const [startDate, setStartDate] = useState(() => {
    // Default to July 1, 2026 to capture the template dates
    return '2026-07-01';
  });
  const [endDate, setEndDate] = useState('2026-08-31');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'confirmado' | 'pendente' | 'cancelado'>('todos');
  const [showPrintPreview, setShowPrintPreview] = useState(false);

  // Custom logo slots persisted in localStorage & Firestore for cross-device support
  const [logo1, setLogo1] = useState<string>(() => localStorage.getItem('meel_pdf_logo1') || '');
  const [logo2, setLogo2] = useState<string>(() => localStorage.getItem('meel_pdf_logo2') || '');
  const [logo3, setLogo3] = useState<string>(() => localStorage.getItem('meel_pdf_logo3') || '');
  const [logo4, setLogo4] = useState<string>(() => localStorage.getItem('meel_pdf_logo4') || '');

  // Customizable Title & Subtitle for the premium banner
  const [bannerTitle, setBannerTitle] = useState<string>(() => localStorage.getItem('meel_pdf_banner_title') || 'TODA VIDA IMPORTA');
  const [bannerSubtitle, setBannerSubtitle] = useState<string>(() => localStorage.getItem('meel_pdf_banner_subtitle') || 'CRONOGRAMA MENSAL');

  const [isSyncing, setIsSyncing] = useState(false);

  // Load from Firestore on mount/open
  useEffect(() => {
    if (isOpen) {
      const loadConfig = async () => {
        try {
          setIsSyncing(true);
          const docRef = doc(db, 'config', 'banner');
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            const data = docSnap.data();
            if (data.logo1 !== undefined) {
              setLogo1(data.logo1);
              localStorage.setItem('meel_pdf_logo1', data.logo1);
            }
            if (data.logo2 !== undefined) {
              setLogo2(data.logo2);
              localStorage.setItem('meel_pdf_logo2', data.logo2);
            }
            if (data.logo3 !== undefined) {
              setLogo3(data.logo3);
              localStorage.setItem('meel_pdf_logo3', data.logo3);
            }
            if (data.logo4 !== undefined) {
              setLogo4(data.logo4);
              localStorage.setItem('meel_pdf_logo4', data.logo4);
            }
            if (data.bannerTitle !== undefined) {
              setBannerTitle(data.bannerTitle);
              localStorage.setItem('meel_pdf_banner_title', data.bannerTitle);
            }
            if (data.bannerSubtitle !== undefined) {
              setBannerSubtitle(data.bannerSubtitle);
              localStorage.setItem('meel_pdf_banner_subtitle', data.bannerSubtitle);
            }
          }
        } catch (error) {
          console.error('Erro ao buscar configuração do Firestore:', error);
        } finally {
          setIsSyncing(false);
        }
      };
      loadConfig();
    }
  }, [isOpen]);

  const saveConfigToFirestore = async (updates: {
    logo1?: string;
    logo2?: string;
    logo3?: string;
    logo4?: string;
    bannerTitle?: string;
    bannerSubtitle?: string;
  }) => {
    try {
      const docRef = doc(db, 'config', 'banner');
      await setDoc(docRef, updates, { merge: true });
    } catch (error) {
      console.error('Erro ao salvar configuração no Firestore:', error);
    }
  };

  const handleLogoSlotUpload = (slot: 'logo1' | 'logo2' | 'logo3' | 'logo4', e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = reader.result as string;
        if (slot === 'logo1') {
          setLogo1(base64);
          localStorage.setItem('meel_pdf_logo1', base64);
          await saveConfigToFirestore({ logo1: base64 });
        } else if (slot === 'logo2') {
          setLogo2(base64);
          localStorage.setItem('meel_pdf_logo2', base64);
          await saveConfigToFirestore({ logo2: base64 });
        } else if (slot === 'logo3') {
          setLogo3(base64);
          localStorage.setItem('meel_pdf_logo3', base64);
          await saveConfigToFirestore({ logo3: base64 });
        } else if (slot === 'logo4') {
          setLogo4(base64);
          localStorage.setItem('meel_pdf_logo4', base64);
          await saveConfigToFirestore({ logo4: base64 });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveLogoSlot = async (slot: 'logo1' | 'logo2' | 'logo3' | 'logo4') => {
    if (slot === 'logo1') {
      setLogo1('');
      localStorage.removeItem('meel_pdf_logo1');
      await saveConfigToFirestore({ logo1: '' });
    } else if (slot === 'logo2') {
      setLogo2('');
      localStorage.removeItem('meel_pdf_logo2');
      await saveConfigToFirestore({ logo2: '' });
    } else if (slot === 'logo3') {
      setLogo3('');
      localStorage.removeItem('meel_pdf_logo3');
      await saveConfigToFirestore({ logo3: '' });
    } else if (slot === 'logo4') {
      setLogo4('');
      localStorage.removeItem('meel_pdf_logo4');
      await saveConfigToFirestore({ logo4: '' });
    }
  };

  const [excludedIds, setExcludedIds] = useState<string[]>([]);

  const toggleAppointmentSelection = (id: string) => {
    setExcludedIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  if (!isOpen) return null;

  // Filter and sort appointments by date and start time
  const sortedAndFilteredAppointments = useMemo(() => {
    return appointments
      .filter(app => {
        const appDate = app.data; // YYYY-MM-DD
        const dateMatch = appDate >= startDate && appDate <= endDate;
        const statusMatch = statusFilter === 'todos' || app.status === statusFilter;
        return dateMatch && statusMatch;
      })
      .sort((a, b) => {
        if (a.data !== b.data) {
          return a.data.localeCompare(b.data);
        }
        return a.hora_inicio.localeCompare(b.hora_inicio);
      });
  }, [appointments, startDate, endDate, statusFilter]);

  const exportableAppointments = useMemo(() => {
    return sortedAndFilteredAppointments.filter(app => !excludedIds.includes(app.id));
  }, [sortedAndFilteredAppointments, excludedIds]);

  // Portuguese Date Formatter (DD/MM/YYYY to match spreadsheet image)
  const formatTableDate = (dateStr: string): string => {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const [year, month, day] = parts;
      return `${day}/${month}/${year}`;
    }
    return dateStr;
  };

  // Portuguese Time Formatter (HH:MM to match spreadsheet image)
  const formatTableTime = (startStr: string): string => {
    if (!startStr) return '';
    return startStr;
  };

  // Portuguese Date Formatter for tooltips (e.g., 1º/07 or 02/07)
  const formatPdfDate = (dateStr: string): string => {
    if (!dateStr) return '';
    const [_, month, day] = dateStr.split('-');
    const dayNum = parseInt(day, 10);
    if (dayNum === 1) {
      return `1º/${month}`;
    }
    return `${day.padStart(2, '0')}/${month}`;
  };

  // Portuguese Time Formatter (e.g. 8h, 13h30min, 9h as 13h)
  const formatPdfTime = (startStr: string, endStr?: string): string => {
    if (!startStr) return '';
    
    const formatSingleTime = (time: string): string => {
      const [h, m] = time.split(':');
      const hour = parseInt(h, 10);
      const min = parseInt(m, 10);
      if (min === 0) {
        return `${hour}h`;
      }
      return `${hour}h${String(min).padStart(2, '0')}min`;
    };

    const startFormatted = formatSingleTime(startStr);
    
    if (endStr && endStr !== startStr) {
      const endFormatted = formatSingleTime(endStr);
      return `${startFormatted} às ${endFormatted}`;
    }

    return startFormatted;
  };

  // Status map for excel/PDF
  const getStatusLabel = (status: string): string => {
    switch (status) {
      case 'confirmado': return 'Concluído';
      case 'cancelado': return 'Cancelado';
      case 'pendente': return 'Agendado';
      default: return 'Agendado';
    }
  };

  // Excel Export Handler (.XLSX using sheetjs)
  const handleExportExcel = () => {
    const data = exportableAppointments.map((app) => {
      const desc = app.descricao ? (app.descricao.startsWith('(') ? app.descricao : `(${app.descricao})`) : '';
      return {
        'DATA': formatTableDate(app.data),
        'HORÁRIO': formatTableTime(app.hora_inicio),
        'EVENTO': app.titulo,
        'LOCAL': app.local,
        'STATUS': getStatusLabel(app.status),
        'OBSERVAÇÕES/ACESSOR': desc,
        'CONTATO': app.telefone_contato || '',
        'EMAIL': app.email_contato || ''
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Cronograma Mensal');
    
    // Auto-adjust column widths for better XLSX UX
    const max_widths = [
      { wch: 12 }, // DATA
      { wch: 10 }, // HORÁRIO
      { wch: 45 }, // EVENTO
      { wch: 25 }, // LOCAL
      { wch: 12 }, // STATUS
      { wch: 55 }, // OBSERVAÇÕES/ACESSOR
      { wch: 15 }, // CONTATO
      { wch: 25 }  // EMAIL
    ];
    worksheet['!cols'] = max_widths;

    XLSX.writeFile(workbook, `cronograma_mensal_${startDate}_a_${endDate}.xlsx`);
  };

  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // High-fidelity direct PDF generation and download
  const handleDownloadPdfDirectly = async () => {
    const input = document.getElementById('printable-paper-sheet');
    if (!input) {
      console.error('Elemento do papel timbrado não encontrado.');
      return;
    }

    // Temporarily patch oklch colors in stylesheets to prevent html2canvas crash
    const originalStyleContents = new Map<HTMLStyleElement, string>();
    const styleElements = Array.from(document.querySelectorAll('style'));
    
    styleElements.forEach(style => {
      const content = style.innerHTML;
      if (content.includes('oklch')) {
        originalStyleContents.set(style, content);
        const safeContent = content.replace(/oklch\([^\)]+\)/g, 'rgb(0,0,0)');
        style.innerHTML = safeContent;
      }
    });

    const linkElements = Array.from(document.querySelectorAll('link[rel="stylesheet"]')) as HTMLLinkElement[];
    const temporaryStyles: HTMLStyleElement[] = [];
    
    for (const link of linkElements) {
      try {
        const response = await fetch(link.href);
        if (response.ok) {
          const cssText = await response.text();
          if (cssText.includes('oklch')) {
            const safeCss = cssText.replace(/oklch\([^\)]+\)/g, 'rgb(0,0,0)');
            const tempStyle = document.createElement('style');
            tempStyle.innerHTML = safeCss;
            document.head.appendChild(tempStyle);
            temporaryStyles.push(tempStyle);
            link.disabled = true;
          }
        }
      } catch (e) {
        console.warn('Could not process link stylesheet:', link.href, e);
      }
    }

    try {
      setIsGeneratingPdf(true);
      
      // Generate canvas of the paper card
      const canvas = await html2canvas(input, {
        scale: 2, // High resolution (retina/print quality)
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: false
      });

      const imgData = canvas.toDataURL('image/png');
      
      // Set up jsPDF page proportions (A4)
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const imgWidth = 210; // A4 width in mm
      const pageHeight = 297; // A4 height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      let heightLeft = imgHeight;
      let position = 0;

      // Add first page
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
      heightLeft -= pageHeight;

      // If content spans multiple pages, split it cleanly
      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
        heightLeft -= pageHeight;
      }

      pdf.save(`agenda_eventos_${startDate}_a_${endDate}.pdf`);
    } catch (error) {
      console.error('Erro ao gerar PDF:', error);
    } finally {
      // Restore original style contents
      originalStyleContents.forEach((content, style) => {
        style.innerHTML = content;
      });
      
      linkElements.forEach(link => {
        link.disabled = false;
      });
      temporaryStyles.forEach(style => {
        style.remove();
      });
      
      setIsGeneratingPdf(false);
    }
  };

  // Trigger standard browser print window for the PDF layout
  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <>
      {/* 1. Modal Dialog UI */}
      {!showPrintPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-lg bg-meel-bg-card border border-slate-800 rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
            
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-lg">
                  <Download className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <h3 className="text-sm font-classic font-bold text-white flex items-center gap-2">
                    Exportar Relatórios
                  </h3>
                  <p className="text-[11px] text-meel-slate-muted">Gere planilhas Excel (XLSX) ou PDFs oficiais com papel timbrado.</p>
                </div>
              </div>
              <button 
                onClick={onClose}
                className="p-1 text-slate-400 hover:text-white hover:bg-slate-800/60 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
              
              {/* Filter Date Range */}
              <div className="space-y-2">
                <label className="block font-bold text-slate-300 uppercase tracking-wide">Período de Exportação</label>
                <div className="grid grid-cols-2 gap-3">
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-slate-500 font-mono">De:</span>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 pl-9 pr-2.5 text-white focus:outline-none focus:border-amber-500 font-mono"
                    />
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-slate-500 font-mono">Até:</span>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 pl-10 pr-2.5 text-white focus:outline-none focus:border-amber-500 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Filter Status */}
              <div className="space-y-2">
                <label className="block font-bold text-slate-300 uppercase tracking-wide">Status dos Compromissos</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['todos', 'confirmado', 'pendente', 'cancelado'] as const).map(status => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      className={`py-1.5 px-2 rounded-lg border text-center font-bold transition capitalize cursor-pointer ${
                        statusFilter === status 
                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/40' 
                          : 'bg-slate-900 hover:bg-slate-850 text-slate-400 border-slate-800'
                      }`}
                    >
                      {status === 'todos' ? 'Todos' : getStatusLabel(status)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Banner Setup */}
              <div className="space-y-3 border-t border-slate-800/80 pt-3">
                <label className="block font-bold text-slate-300 uppercase tracking-wide">Configurações do Cabeçalho (Banner)</label>
                
                {/* Banner Text Inputs */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-400 font-bold uppercase flex items-center justify-between">
                      <span>Título do Banner</span>
                      {isSyncing && <span className="text-[9px] text-amber-400 animate-pulse">Sincronizando...</span>}
                    </span>
                    <input 
                      type="text" 
                      value={bannerTitle} 
                      onChange={(e) => {
                        const val = e.target.value;
                        setBannerTitle(val);
                        localStorage.setItem('meel_pdf_banner_title', val);
                        saveConfigToFirestore({ bannerTitle: val });
                      }}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg py-1.5 px-2.5 text-white focus:outline-none focus:border-amber-500 font-bold text-[11px]"
                      placeholder="Ex: TODA VIDA IMPORTA"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Subtítulo</span>
                    <input 
                      type="text" 
                      value={bannerSubtitle} 
                      onChange={(e) => {
                        const val = e.target.value;
                        setBannerSubtitle(val);
                        localStorage.setItem('meel_pdf_banner_subtitle', val);
                        saveConfigToFirestore({ bannerSubtitle: val });
                      }}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg py-1.5 px-2.5 text-white focus:outline-none focus:border-amber-500 font-bold text-[11px]"
                      placeholder="Ex: CRONOGRAMA MENSAL"
                    />
                  </div>
                </div>

                {/* Grid for 4 logos/photos */}
                <div className="space-y-2">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Imagens do Banner (As fotos que você insere)</span>
                  <div className="grid grid-cols-2 gap-2">
                    {/* Slot 1: Logo Gabinete */}
                    <div className="bg-slate-900/60 p-2 border border-slate-800 rounded-xl flex items-center gap-2">
                      <div className="relative shrink-0">
                        {logo1 ? (
                          <div className="relative">
                            <img src={logo1} alt="Logo 1" className="w-10 h-10 object-contain bg-white rounded border border-slate-700" referrerPolicy="no-referrer" />
                            <button type="button" onClick={() => handleRemoveLogoSlot('logo1')} className="absolute -top-1 -right-1 bg-rose-500 text-white p-0.5 rounded-full shadow hover:bg-rose-600 transition"><X className="w-2.5 h-2.5" /></button>
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded bg-slate-950 border border-dashed border-slate-800 flex items-center justify-center text-slate-600 text-[10px] font-bold">F1</div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[9px] text-slate-400 font-bold truncate leading-none mb-1">Logo Gabinete</p>
                        <label className="inline-block bg-slate-800 hover:bg-slate-750 text-white py-0.5 px-2 rounded text-[9px] cursor-pointer font-bold border border-slate-700 transition uppercase">
                          Upload
                          <input type="file" accept="image/*" onChange={(e) => handleLogoSlotUpload('logo1', e)} className="hidden" />
                        </label>
                      </div>
                    </div>

                    {/* Slot 2: Selo Causa */}
                    <div className="bg-slate-900/60 p-2 border border-slate-800 rounded-xl flex items-center gap-2">
                      <div className="relative shrink-0">
                        {logo2 ? (
                          <div className="relative">
                            <img src={logo2} alt="Logo 2" className="w-10 h-10 object-contain bg-white rounded border border-slate-700" referrerPolicy="no-referrer" />
                            <button type="button" onClick={() => handleRemoveLogoSlot('logo2')} className="absolute -top-1 -right-1 bg-rose-500 text-white p-0.5 rounded-full shadow hover:bg-rose-600 transition"><X className="w-2.5 h-2.5" /></button>
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded bg-slate-950 border border-dashed border-slate-800 flex items-center justify-center text-slate-600 text-[10px] font-bold">F2</div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[9px] text-slate-400 font-bold truncate leading-none mb-1">Selo Causa</p>
                        <label className="inline-block bg-slate-800 hover:bg-slate-750 text-white py-0.5 px-2 rounded text-[9px] cursor-pointer font-bold border border-slate-700 transition uppercase">
                          Upload
                          <input type="file" accept="image/*" onChange={(e) => handleLogoSlotUpload('logo2', e)} className="hidden" />
                        </label>
                      </div>
                    </div>

                    {/* Slot 3: Foto Perfil */}
                    <div className="bg-slate-900/60 p-2 border border-slate-800 rounded-xl flex items-center gap-2">
                      <div className="relative shrink-0">
                        {logo3 ? (
                          <div className="relative">
                            <img src={logo3} alt="Logo 3" className="w-10 h-10 object-contain bg-white rounded border border-slate-700" referrerPolicy="no-referrer" />
                            <button type="button" onClick={() => handleRemoveLogoSlot('logo3')} className="absolute -top-1 -right-1 bg-rose-500 text-white p-0.5 rounded-full shadow hover:bg-rose-600 transition"><X className="w-2.5 h-2.5" /></button>
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded bg-slate-950 border border-dashed border-slate-800 flex items-center justify-center text-slate-600 text-[10px] font-bold">F3</div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[9px] text-slate-400 font-bold truncate leading-none mb-1">Foto Vereadora</p>
                        <label className="inline-block bg-slate-800 hover:bg-slate-750 text-white py-0.5 px-2 rounded text-[9px] cursor-pointer font-bold border border-slate-700 transition uppercase">
                          Upload
                          <input type="file" accept="image/*" onChange={(e) => handleLogoSlotUpload('logo3', e)} className="hidden" />
                        </label>
                      </div>
                    </div>

                    {/* Slot 4: Logo Prefeitura */}
                    <div className="bg-slate-900/60 p-2 border border-slate-800 rounded-xl flex items-center gap-2">
                      <div className="relative shrink-0">
                        {logo4 ? (
                          <div className="relative">
                            <img src={logo4} alt="Logo 4" className="w-10 h-10 object-contain bg-white rounded border border-slate-700" referrerPolicy="no-referrer" />
                            <button type="button" onClick={() => handleRemoveLogoSlot('logo4')} className="absolute -top-1 -right-1 bg-rose-500 text-white p-0.5 rounded-full shadow hover:bg-rose-600 transition"><X className="w-2.5 h-2.5" /></button>
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded bg-slate-950 border border-dashed border-slate-800 flex items-center justify-center text-slate-600 text-[10px] font-bold">F4</div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[9px] text-slate-400 font-bold truncate leading-none mb-1">Logo Prefeitura</p>
                        <label className="inline-block bg-slate-800 hover:bg-slate-750 text-white py-0.5 px-2 rounded text-[9px] cursor-pointer font-bold border border-slate-700 transition uppercase">
                          Upload
                          <input type="file" accept="image/*" onChange={(e) => handleLogoSlotUpload('logo4', e)} className="hidden" />
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Individual Appointment Selection */}
              {sortedAndFilteredAppointments.length > 0 && (
                <div className="space-y-2 border-t border-slate-800/80 pt-3">
                  <div className="flex items-center justify-between">
                    <label className="block font-bold text-slate-300 uppercase tracking-wide">Incluir na Agenda</label>
                    <button 
                      type="button"
                      onClick={() => {
                        if (excludedIds.length === 0) {
                          setExcludedIds(sortedAndFilteredAppointments.map(a => a.id));
                        } else {
                          setExcludedIds([]);
                        }
                      }}
                      className="text-[10px] text-amber-400 hover:underline font-bold"
                    >
                      {excludedIds.length === 0 ? 'Desmarcar Todos' : 'Marcar Todos'}
                    </button>
                  </div>
                  <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-2 max-h-[160px] overflow-y-auto space-y-1">
                    {sortedAndFilteredAppointments.map(app => {
                      const isSelected = !excludedIds.includes(app.id);
                      return (
                        <label 
                          key={app.id} 
                          className="flex items-start gap-2 p-1.5 rounded-lg hover:bg-slate-800/60 cursor-pointer transition text-[11px]"
                        >
                          <input 
                            type="checkbox" 
                            checked={isSelected}
                            onChange={() => toggleAppointmentSelection(app.id)}
                            className="mt-0.5 rounded border-slate-700 bg-slate-950 text-amber-500 focus:ring-amber-500 cursor-pointer"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1 mb-0.5">
                              <span className="font-bold text-white truncate">{app.titulo}</span>
                              <span className="font-mono text-[9px] text-amber-400 shrink-0">{formatPdfDate(app.data)}</span>
                            </div>
                            <p className="text-[10px] text-slate-400 truncate">{app.local} • {formatPdfTime(app.hora_inicio, app.hora_fim)}</p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Selected stats info */}
              <div className="p-3 bg-slate-900/50 border border-slate-850 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-400">
                  <Info className="w-4 h-4 text-amber-500" />
                  <span>Compromissos selecionados:</span>
                </div>
                <span className="font-mono font-bold text-white bg-slate-800 px-2 py-0.5 rounded-md border border-slate-700">
                  {exportableAppointments.length} de {sortedAndFilteredAppointments.length}
                </span>
              </div>

              {/* Export Buttons Grid */}
              <div className="grid grid-cols-1 gap-3 pt-2">
                
                {/* Excel Exporter */}
                <button
                  onClick={handleExportExcel}
                  disabled={exportableAppointments.length === 0}
                  className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-black rounded-xl transition flex items-center justify-center gap-2.5 cursor-pointer shadow-md shadow-emerald-950/20 text-xs uppercase"
                >
                  <Download className="w-4 h-4 text-white" />
                  <span>Exportar para Excel (XLSX)</span>
                </button>

                {/* PDF Print Preview trigger */}
                <button
                  onClick={() => setShowPrintPreview(true)}
                  disabled={exportableAppointments.length === 0}
                  className="w-full py-3 px-4 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-black rounded-xl transition flex items-center justify-center gap-2.5 cursor-pointer shadow-md shadow-amber-950/20 text-xs uppercase"
                >
                  <Printer className="w-4 h-4 text-slate-950" />
                  <span>Visualizar PDF Timbrado</span>
                </button>
              </div>

            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-800 shrink-0 text-center bg-slate-900/20">
              <p className="text-[10px] text-slate-500">
                O layout PDF usa a papelaria timbrada da Câmara de Serra (Raphaela Moraes).
              </p>
            </div>

          </div>
        </div>
      )}

      {/* 2. Beautiful On-Screen Print Preview (that prints perfectly) */}
      {showPrintPreview && (
        <div className="fixed inset-0 z-[100] bg-slate-950/95 overflow-y-auto flex flex-col items-center py-8 px-4" id="printable-pdf-document">
          {/* Custom style to make printing bulletproof */}
          <style dangerouslySetInnerHTML={{__html: `
            @media print {
              /* Hide all other elements on the page during print */
              body * {
                visibility: hidden !important;
              }
              #printable-pdf-document, #printable-pdf-document * {
                visibility: visible !important;
              }
              #printable-pdf-document {
                position: absolute !important;
                left: 0 !important;
                top: 0 !important;
                width: 100% !important;
                height: auto !important;
                background: white !important;
                color: black !important;
                padding: 0 !important;
                margin: 0 !important;
                box-shadow: none !important;
              }
              .no-print {
                display: none !important;
                visibility: hidden !important;
              }
              /* Avoid awkward table row clipping */
              .page-break-inside-avoid {
                page-break-inside: avoid !important;
                break-inside: avoid !important;
              }
            }
          `}} />
          
          {/* Top floating bar (strictly hidden when printing) */}
          <div className="no-print w-full max-w-[800px] mb-6 flex items-center justify-between bg-slate-900 border border-slate-800 p-4 rounded-xl shadow-lg shrink-0">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-amber-500" />
              <div>
                <h4 className="text-xs font-black text-white uppercase tracking-wider">Visualização de Impressão (A4)</h4>
                <p className="text-[10px] text-slate-400">Verifique o layout timbrado antes de imprimir ou salvar em PDF.</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowPrintPreview(false)}
                disabled={isGeneratingPdf}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-750 disabled:opacity-40 text-slate-300 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Voltar</span>
              </button>
              <button
                onClick={handlePrintPdf}
                disabled={isGeneratingPdf}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-40 text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer uppercase"
                title="Abre a caixa de diálogo de impressão do navegador"
              >
                <Printer className="w-4 h-4 text-white" />
                <span>Imprimir via Navegador</span>
              </button>
              <button
                onClick={handleDownloadPdfDirectly}
                disabled={isGeneratingPdf}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 rounded-lg text-xs font-black transition flex items-center gap-1.5 cursor-pointer uppercase shadow-md shadow-amber-950/20"
              >
                {isGeneratingPdf ? (
                  <>
                    <svg className="animate-spin h-4 w-4 text-slate-950" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Gerando PDF...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 text-slate-950" />
                    <span>Baixar Arquivo PDF</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Paper sheet container matching exact proportions on screen */}
          <div 
            id="printable-paper-sheet" 
            className="w-full max-w-[900px] p-6 rounded-lg min-h-[1050px] flex flex-col justify-between print:p-0 print:shadow-none print:rounded-none relative overflow-hidden"
            style={{ backgroundColor: '#ffffff', color: '#000000', fontFamily: "'Arial', 'Helvetica', sans-serif", boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)' }}
          >
            {/* Watermark in the middle */}
            <div style={{ position: 'absolute', top: '55%', left: '50%', transform: 'translate(-50%, -50%) rotate(-10deg)', fontSize: '130px', fontWeight: '900', color: 'rgba(0,0,0,0.04)', zIndex: 0, pointerEvents: 'none', whiteSpace: 'nowrap', fontFamily: "'Arial Black', sans-serif" }}>
              Página 1
            </div>

            <div style={{ zIndex: 10, position: 'relative' }}>
              {/* Premium dark-blue banner from template */}
              <div 
                className="w-full p-4 rounded-xl flex items-center justify-between relative mb-6"
                style={{ 
                  backgroundColor: '#050a30', 
                  color: '#ffffff', 
                  borderBottom: '4px solid #105b33',
                  minHeight: '130px',
                  boxShadow: 'inset 0 0 30px rgba(0, 0, 0, 0.7)',
                  display: 'flex',
                  alignItems: 'center',
                  paddingLeft: '20px',
                  paddingRight: '20px'
                }}
              >
                {/* Left Side: Logo 1 & Logo 2 */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  {/* Logo 1: Vereadora Raphaela Moraes logo in a rounded white card */}
                  <div style={{ backgroundColor: '#ffffff', padding: '6px 12px', borderRadius: '8px', boxShadow: '0 3px 6px rgba(0,0,0,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {logo1 ? (
                      <img src={logo1} alt="Gabinete" style={{ height: '48px', objectFit: 'contain' }} referrerPolicy="no-referrer" />
                    ) : (
                      <div style={{ width: '85px', height: '45px', border: '1px dashed #cccccc', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#999999', fontSize: '9px', fontWeight: 'bold' }}>
                        <span>Gabinete</span>
                        <span>[Foto 1]</span>
                      </div>
                    )}
                  </div>

                  {/* Logo 2: Campaign animal logo (round circle) */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {logo2 ? (
                      <img src={logo2} alt="Causa" style={{ height: '56px', width: '56px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #ffffff', boxShadow: '0 3px 6px rgba(0,0,0,0.2)' }} referrerPolicy="no-referrer" />
                    ) : (
                      /* Default paw badge with ring */
                      <div style={{ width: '56px', height: '56px', borderRadius: '50%', border: '2.5px solid #ff007f', backgroundColor: '#ffffff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#ff007f', boxShadow: '0 3px 6px rgba(0,0,0,0.2)' }}>
                        <svg className="w-5 h-5 text-amber-500" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M12 14c1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3 1.34 3 3 3zm-4.5-3c.83 0 1.5-.67 1.5-1.5S8.33 8 7.5 8 6 8.67 6 9.5s.67 1.5 1.5 1.5zm9 0c.83 0 1.5-.67 1.5-1.5S17.67 8 16.5 8 15 8.67 15 9.5s.67 1.5 1.5 1.5zm-8.25 5c.69 0 1.25-.56 1.25-1.25S8.94 13.5 8.25 13.5 7 14.06 7 14.75 7.56 16 8.25 16zm7.5 0c.69 0 1.25-.56 1.25-1.25S15.94 13.5 15.25 13.5s-1.25.56-1.25 1.25.56 1.25 1.25 1.25z"/>
                        </svg>
                        <span style={{ fontSize: '5px', fontWeight: '900', color: '#ff007f', textTransform: 'uppercase', marginTop: '1px' }}>Eu Freio</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Center: Title & Portrait Cutout */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1, justifyContent: 'center', paddingLeft: '16px', paddingRight: '16px' }}>
                  {/* Logo 3: Photo of woman with animals */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {logo3 ? (
                      <img src={logo3} alt="Destaque" style={{ height: '75px', objectFit: 'contain' }} referrerPolicy="no-referrer" />
                    ) : (
                      /* Default portrait silhouette */
                      <div style={{ width: '56px', height: '56px', borderRadius: '50%', border: '2px solid #ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', backgroundColor: 'rgba(255,255,255,0.1)' }}>
                        <svg className="w-7 h-7 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                          <circle cx="12" cy="7" r="4" />
                        </svg>
                      </div>
                    )}
                  </div>

                  {/* Main Banner Title "TODA VIDA IMPORTA" */}
                  <div style={{ textAlign: 'center' }}>
                    <h1 
                      style={{ 
                        fontFamily: "'Times New Roman', 'Georgia', serif", 
                        fontSize: '34px', 
                        fontWeight: '900', 
                        letterSpacing: '1.5px', 
                        color: '#ff007f', 
                        textTransform: 'uppercase',
                        margin: '0',
                        textShadow: '2px 2px 0px #000, -1px -1px 0px #000, 1px -1px 0px #000, -1px 1px 0px #000, 1px 1px 0px #000, 0px 0px 8px rgba(255, 0, 127, 0.8)' 
                      }}
                    >
                      {bannerTitle}
                    </h1>
                  </div>
                </div>

                {/* Right Side: Logo 4 */}
                <div style={{ backgroundColor: '#ffffff', padding: '6px 12px', borderRadius: '8px', boxShadow: '0 3px 6px rgba(0,0,0,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {logo4 ? (
                    <img src={logo4} alt="Prefeitura Serra" style={{ height: '48px', objectFit: 'contain' }} referrerPolicy="no-referrer" />
                  ) : (
                    /* Default Serra Crest Emblem */
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <svg style={{ width: '40px', height: '40px' }} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M50 15C50 15 28 20 28 42C28 65 50 82 50 82C50 82 72 65 72 42C72 20 50 15 50 15Z" fill="#15803D" stroke="#EAB308" strokeWidth="2.5" />
                        <circle cx="50" cy="45" r="14" fill="#EAB308" />
                        <polygon points="50,22 51.5,25 54.5,25 52,27 53,30 50,28 47,30 48,27 45.5,25 48.5,25" fill="#EAB308" />
                      </svg>
                      <div style={{ fontSize: '7px', fontWeight: 'bold', color: '#105b33', lineHeight: '1.1', textTransform: 'uppercase', fontFamily: 'sans-serif', textAlign: 'left' }}>
                        Prefeitura<br/>da Serra
                      </div>
                    </div>
                  )}
                </div>

                {/* Left Subtitle overlay at bottom */}
                <div 
                  style={{ 
                    position: 'absolute', 
                    bottom: '8px', 
                    left: '20px', 
                    color: '#ff007f', 
                    fontSize: '15px', 
                    fontWeight: '900', 
                    letterSpacing: '1px', 
                    textTransform: 'uppercase',
                    fontFamily: "'Arial Black', sans-serif",
                    textShadow: '1.5px 1.5px 0px #000'
                  }}
                >
                  {bannerSubtitle}
                </div>
              </div>

              {/* Table layout exactly like spreadsheet image with filters and custom colors */}
              <div className="py-2" style={{ position: 'relative', zIndex: 5 }}>
                <table 
                  className="w-full border-collapse"
                  style={{ border: '2px solid #000000', color: '#000000', fontSize: '12px' }}
                >
                  <thead>
                    <tr 
                      style={{ backgroundColor: '#105b33', color: '#ffffff', fontWeight: 'bold' }}
                    >
                      {/* Column 1: DATA */}
                      <th className="p-2.5 text-center uppercase" style={{ border: '1.5px solid #000000', fontSize: '11px', fontWeight: 'bold', backgroundColor: '#105b33', width: '10%' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                          <span style={{ color: '#ffffff' }}>DATA</span>
                          <span style={{ fontSize: '7px', backgroundColor: '#ffffff', color: '#444444', border: '1px solid #777777', borderRadius: '2px', padding: '0px 2px', display: 'inline-flex', alignItems: 'center', fontWeight: 'normal' }}>▼</span>
                        </div>
                      </th>

                      {/* Column 2: HORÁRIO */}
                      <th className="p-2.5 text-center uppercase" style={{ border: '1.5px solid #000000', fontSize: '11px', fontWeight: 'bold', backgroundColor: '#105b33', width: '8%' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                          <span style={{ color: '#ffffff' }}>HORÁRIO</span>
                          <span style={{ fontSize: '7px', backgroundColor: '#ffffff', color: '#444444', border: '1px solid #777777', borderRadius: '2px', padding: '0px 2px', display: 'inline-flex', alignItems: 'center', fontWeight: 'normal' }}>▼</span>
                        </div>
                      </th>

                      {/* Column 3: EVENTO */}
                      <th className="p-2.5 text-center uppercase" style={{ border: '1.5px solid #000000', fontSize: '11px', fontWeight: 'bold', backgroundColor: '#105b33', width: '25%' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                          <span style={{ color: '#ffffff' }}>EVENTO</span>
                          <span style={{ fontSize: '7px', backgroundColor: '#ffffff', color: '#444444', border: '1px solid #777777', borderRadius: '2px', padding: '0px 2px', display: 'inline-flex', alignItems: 'center', fontWeight: 'normal' }}>▼</span>
                        </div>
                      </th>

                      {/* Column 4: LOCAL */}
                      <th className="p-2.5 text-center uppercase" style={{ border: '1.5px solid #000000', fontSize: '11px', fontWeight: 'bold', backgroundColor: '#105b33', width: '15%' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                          <span style={{ color: '#ffffff' }}>LOCAL</span>
                          <span style={{ fontSize: '7px', backgroundColor: '#ffffff', color: '#444444', border: '1px solid #777777', borderRadius: '2px', padding: '0px 2px', display: 'inline-flex', alignItems: 'center', fontWeight: 'normal' }}>▼</span>
                        </div>
                      </th>

                      {/* Column 5: STATUS */}
                      <th className="p-2.5 text-center uppercase" style={{ border: '1.5px solid #000000', fontSize: '11px', fontWeight: 'bold', backgroundColor: '#105b33', width: '10%' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                          <span style={{ color: '#ffffff' }}>STATUS</span>
                          <span style={{ fontSize: '7px', backgroundColor: '#ffffff', color: '#444444', border: '1px solid #777777', borderRadius: '2px', padding: '0px 2px', display: 'inline-flex', alignItems: 'center', fontWeight: 'normal' }}>▼</span>
                        </div>
                      </th>

                      {/* Column 6: OBSERVAÇÕES/ACESSOR */}
                      <th className="p-2.5 text-center uppercase" style={{ border: '1.5px solid #000000', fontSize: '11px', fontWeight: 'bold', backgroundColor: '#105b33', width: '18%' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                          <span style={{ color: '#ffffff' }}>OBSERVAÇÕES/ACESSOR</span>
                          <span style={{ fontSize: '7px', backgroundColor: '#ffffff', color: '#444444', border: '1px solid #777777', borderRadius: '2px', padding: '0px 2px', display: 'inline-flex', alignItems: 'center', fontWeight: 'normal' }}>▼</span>
                        </div>
                      </th>

                      {/* Column 7: CONTATO */}
                      <th className="p-2.5 text-center uppercase" style={{ border: '1.5px solid #000000', fontSize: '11px', fontWeight: 'bold', backgroundColor: '#105b33', width: '7%' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                          <span style={{ color: '#ffffff' }}>CONTATO</span>
                          <span style={{ fontSize: '7px', backgroundColor: '#ffffff', color: '#444444', border: '1px solid #777777', borderRadius: '2px', padding: '0px 2px', display: 'inline-flex', alignItems: 'center', fontWeight: 'normal' }}>▼</span>
                        </div>
                      </th>

                      {/* Column 8: EMAIL */}
                      <th className="p-2.5 text-center uppercase" style={{ border: '1.5px solid #000000', fontSize: '11px', fontWeight: 'bold', backgroundColor: '#105b33', width: '7%' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                          <span style={{ color: '#ffffff' }}>EMAIL</span>
                          <span style={{ fontSize: '7px', backgroundColor: '#ffffff', color: '#444444', border: '1px solid #777777', borderRadius: '2px', padding: '0px 2px', display: 'inline-flex', alignItems: 'center', fontWeight: 'normal' }}>▼</span>
                        </div>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {exportableAppointments.map((app) => {
                      const desc = app.descricao ? (app.descricao.startsWith('(') ? app.descricao : `(${app.descricao})`) : '';
                      return (
                        <tr 
                          key={app.id} 
                          className="page-break-inside-avoid"
                          style={{ backgroundColor: '#f3ffd0', color: '#000000' }}
                        >
                          {/* 1. DATA */}
                          <td className="p-2 text-center font-bold" style={{ border: '1px solid #000000', fontSize: '11px', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                            {formatTableDate(app.data)}
                          </td>
                          
                          {/* 2. HORÁRIO */}
                          <td className="p-2 text-center font-mono font-bold" style={{ border: '1px solid #000000', fontSize: '11px', verticalAlign: 'middle' }}>
                            {formatTableTime(app.hora_inicio)}
                          </td>
                          
                          {/* 3. EVENTO */}
                          <td className="p-2 text-left font-bold" style={{ border: '1px solid #000000', fontSize: '11.5px', verticalAlign: 'middle', lineHeight: '1.3' }}>
                            {app.titulo}
                          </td>
                          
                          {/* 4. LOCAL */}
                          <td className="p-2 text-center" style={{ border: '1px solid #000000', fontSize: '11px', verticalAlign: 'middle', lineHeight: '1.3' }}>
                            {app.local}
                          </td>
                          
                          {/* 5. STATUS */}
                          <td className="p-2 text-center font-bold" style={{ border: '1px solid #000000', fontSize: '11px', verticalAlign: 'middle' }}>
                            <span style={{ color: app.status === 'confirmado' ? '#15803d' : app.status === 'cancelado' ? '#b91c1c' : '#b45309' }}>
                              {getStatusLabel(app.status)}
                            </span>
                          </td>
                          
                          {/* 6. OBSERVAÇÕES/ACESSOR */}
                          <td className="p-2 text-left" style={{ border: '1px solid #000000', fontSize: '10.5px', verticalAlign: 'middle', lineHeight: '1.3', color: '#111111' }}>
                            {desc}
                          </td>
                          
                          {/* 7. CONTATO */}
                          <td className="p-2 text-center font-mono text-[10px]" style={{ border: '1px solid #000000', verticalAlign: 'middle' }}>
                            {app.telefone_contato || ''}
                          </td>
                          
                          {/* 8. EMAIL */}
                          <td className="p-2 text-center text-[10px] break-all" style={{ border: '1px solid #000000', verticalAlign: 'middle' }}>
                            {app.email_contato || ''}
                          </td>
                        </tr>
                      );
                    })}
                    {exportableAppointments.length === 0 && (
                      <tr>
                        <td 
                          colSpan={8} 
                          className="p-8 text-center italic"
                          style={{ border: '1.5px solid #000000', color: '#666666', fontSize: '12px', backgroundColor: '#f3ffd0' }}
                        >
                          Nenhum compromisso selecionado para o relatório.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Official printable signature / footer block */}
            <div 
              className="text-center pt-6 mt-auto text-[11px] space-y-1 print:mt-12 shrink-0"
              style={{ color: '#444444' }}
            >
              <p style={{ margin: '0' }}>Rua Major Pissarra nº 245, Centro – Serra - ES – CEP.: 29.176-020</p>
              <p style={{ margin: '0' }}>Telefone: 3251.8300</p>
            </div>

          </div>

          {/* Small floating hint (strictly hidden when printing) */}
          <div className="no-print mt-6 text-center text-slate-400 text-[11px] max-w-[800px]">
            💡 <strong>Dica:</strong> Na janela de impressão do navegador, marque a opção <strong>"Imprimir planos de fundo"</strong> (ou "Background graphics") e defina as <strong>Margens como "Nenhuma"</strong> (ou "None") para obter o melhor resultado visual!
          </div>

        </div>
      )}
    </>
  );
}
