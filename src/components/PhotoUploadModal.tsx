import React, { useState, useRef } from "react";
import { Usuario } from "../types";
import { X, Upload, Link, Check, Image as ImageIcon } from "lucide-react";
import { UserAvatar } from "./UserAvatar";

interface PhotoUploadModalProps {
  user: Usuario;
  isOpen: boolean;
  onClose: () => void;
  onSave: (userId: string, fotoUrl: string) => void;
}

// Custom curated preset avatars matching her brand (animal advocate & elegant professional colors)
const PRESET_AVATARS = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80", // Prof Mulher 1
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80", // Prof Homem 1
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80", // Prof Mulher 2
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80", // Prof Homem 2
  "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&q=80", // Prof Mulher 3
  // Elegant animal-themed presets for cause advocates
  "https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=150&q=80", // Cão fofo
  "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=150&q=80", // Gato fofo
  "https://images.unsplash.com/photo-1535268647977-a403b69fc756?auto=format&fit=crop&w=150&q=80", // Golfinho
  "https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&w=150&q=80", // Natureza verde
];

export function PhotoUploadModal({ user, isOpen, onClose, onSave }: PhotoUploadModalProps) {
  const [method, setMethod] = useState<"file" | "url" | "preset">("file");
  const [urlInput, setUrlInput] = useState(user.foto_url || "");
  const [previewUrl, setPreviewUrl] = useState(user.foto_url || "");
  const [dragActive, setDragActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  // Real-time save helper that triggers onSave immediately and closes the modal after database write
  const savePhotoDirect = async (fotoUrl: string) => {
    setIsSaving(true);
    setErrorMsg("");
    try {
      await onSave(user.id, fotoUrl);
      // Brief aesthetic pause to let the user see the success before closing
      await new Promise((resolve) => setTimeout(resolve, 800));
      onClose();
    } catch (error) {
      console.error("Erro ao salvar foto de perfil no banco de dados:", error);
      setErrorMsg("Falha ao salvar a imagem no banco de dados. Tente novamente.");
    } finally {
      setIsSaving(false);
    }
  };

  // Handle Drag Events
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  // Convert file to Base64 and downscale/compress to fit inside Firestore size constraints (< 100KB)
  const processFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setErrorMsg("Apenas arquivos de imagem são suportados.");
      return;
    }

    setErrorMsg("");
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_WIDTH = 200;
        const MAX_HEIGHT = 200;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressedBase64 = canvas.toDataURL("image/jpeg", 0.7);
          setPreviewUrl(compressedBase64);
          // SAVE TO FIRESTORE IMMEDIATELY!
          savePhotoDirect(compressedBase64);
        } else {
          const rawBase64 = e.target?.result as string;
          setPreviewUrl(rawBase64);
          // SAVE TO FIRESTORE IMMEDIATELY!
          savePhotoDirect(rawBase64);
        }
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (urlInput.trim()) {
      const url = urlInput.trim();
      setPreviewUrl(url);
      savePhotoDirect(url);
    }
  };

  const handleSave = () => {
    savePhotoDirect(previewUrl);
  };

  const handleRemovePhoto = () => {
    setPreviewUrl("");
    setUrlInput("");
    savePhotoDirect("");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" id="photo-upload-modal-overlay">
      {/* Background overlay */}
      <div 
        className="absolute inset-0 bg-meel-bg-dark/80 backdrop-blur-sm cursor-pointer" 
        onClick={onClose}
      />

      {/* Modal Card */}
      <div 
        className="bg-meel-bg-card border border-slate-800 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl relative z-10 flex flex-col max-h-[90vh] animate-fade-in"
        id="photo-upload-modal-content"
      >
        {/* Real-time saving overlay spinner */}
        {isSaving && (
          <div className="absolute inset-0 bg-meel-bg-dark/75 backdrop-blur-sm z-50 flex flex-col items-center justify-center gap-4 animate-fade-in">
            <div className="w-12 h-12 border-4 border-meel-green border-t-transparent rounded-full animate-spin"></div>
            <div className="text-center space-y-1">
              <p className="text-sm font-bold text-meel-green tracking-wider uppercase font-mono animate-pulse">
                Salvando Foto...
              </p>
              <p className="text-[10px] text-slate-400 font-sans">
                Gravando alterações no banco de dados Firestore
              </p>
            </div>
          </div>
        )}
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-850">
          <div>
            <h3 className="text-lg font-bold font-classic text-white">Adicionar/Alterar Foto</h3>
            <p className="text-xs text-meel-slate-muted mt-0.5">Identifique o colaborador {user.nome} com uma imagem.</p>
          </div>
          <button 
            onClick={onClose} 
            className="text-slate-400 hover:text-white transition p-1.5 rounded-full hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          
          {/* Current / New Avatar Preview */}
          <div className="flex flex-col items-center justify-center space-y-3 bg-meel-bg-dark/40 py-5 rounded-2xl border border-slate-850/60">
            <UserAvatar 
              user={{ ...user, foto_url: previewUrl }} 
              size="xl" 
              className="ring-4 ring-meel-green/20" 
            />
            <div className="text-center">
              <p className="text-xs font-bold text-white font-classic">{user.nome}</p>
              <p className="text-[10px] text-slate-500 font-mono mt-0.5">{user.cargo}</p>
            </div>
            {previewUrl && (
              <button
                onClick={handleRemovePhoto}
                className="text-[10px] text-rose-400 hover:text-rose-300 font-bold font-mono transition"
              >
                REMOVER FOTO
              </button>
            )}
          </div>

          {/* Methods selector Tabs */}
          <div className="flex border-b border-slate-850 text-xs font-bold font-classic">
            <button
              onClick={() => setMethod("file")}
              className={`flex-1 pb-3 text-center transition border-b-2 ${
                method === "file" 
                  ? "text-meel-green border-meel-green" 
                  : "text-slate-400 border-transparent hover:text-white"
              }`}
            >
              Enviar Arquivo
            </button>
            <button
              onClick={() => setMethod("url")}
              className={`flex-1 pb-3 text-center transition border-b-2 ${
                method === "url" 
                  ? "text-meel-green border-meel-green" 
                  : "text-slate-400 border-transparent hover:text-white"
              }`}
            >
              Inserir Link URL
            </button>
            <button
              onClick={() => setMethod("preset")}
              className={`flex-1 pb-3 text-center transition border-b-2 ${
                method === "preset" 
                  ? "text-meel-green border-meel-green" 
                  : "text-slate-400 border-transparent hover:text-white"
              }`}
            >
              Presets Rápidos
            </button>
          </div>

          {/* Method body */}
          <div className="min-h-[140px] flex flex-col justify-center">
            
            {/* FILE METHOD */}
            {method === "file" && (
              <div 
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-6 text-center transition cursor-pointer flex flex-col items-center justify-center gap-3 ${
                  dragActive 
                    ? "border-meel-green bg-meel-green/5" 
                    : "border-slate-800 hover:border-slate-700 bg-meel-bg-dark/30 hover:bg-meel-bg-dark/50"
                }`}
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileChange} 
                  accept="image/*" 
                  className="hidden" 
                />
                <div className="w-12 h-12 rounded-xl bg-slate-800 border border-slate-750 flex items-center justify-center text-slate-400">
                  <Upload className="w-5 h-5 text-meel-green" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-300">
                    Arraste sua imagem aqui ou <span className="text-meel-green underline">procure nos arquivos</span>
                  </p>
                  <p className="text-[10px] text-slate-500 mt-1">PNG, JPG, WEBP de até 2MB</p>
                </div>
                {errorMsg && <p className="text-xs text-rose-400 font-bold mt-1">{errorMsg}</p>}
              </div>
            )}

            {/* URL METHOD */}
            {method === "url" && (
              <form onSubmit={handleUrlSubmit} className="space-y-3">
                <label className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                  Link direto da imagem
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <span className="absolute inset-y-0 left-3.5 flex items-center text-slate-500">
                      <Link className="w-4 h-4" />
                    </span>
                    <input
                      type="url"
                      placeholder="https://exemplo.com/sua-foto.jpg"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      className="w-full bg-meel-bg-dark border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-xs text-slate-300 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-meel-green focus:border-transparent"
                    />
                  </div>
                  <button
                    type="submit"
                    className="bg-slate-800 hover:bg-slate-750 border border-slate-700 hover:border-slate-600 text-xs text-slate-300 px-4 py-2.5 rounded-xl font-bold transition duration-150"
                  >
                    Visualizar
                  </button>
                </div>
                <p className="text-[10px] text-slate-500 leading-relaxed">
                  Dica: Você pode copiar o endereço de imagem do seu perfil do Google, LinkedIn ou outra rede social.
                </p>
              </form>
            )}

            {/* PRESETS METHOD */}
            {method === "preset" && (
              <div className="space-y-3">
                <label className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-2">
                  Selecione um preset
                </label>
                <div className="grid grid-cols-5 gap-3">
                  {PRESET_AVATARS.map((presetUrl, idx) => {
                    const isSelected = previewUrl === presetUrl;
                    return (
                      <button
                        key={idx}
                        onClick={() => {
                          setPreviewUrl(presetUrl);
                          savePhotoDirect(presetUrl);
                        }}
                        className={`relative rounded-xl overflow-hidden aspect-square border-2 transition focus:outline-none ${
                          isSelected ? "border-meel-green scale-95" : "border-transparent hover:scale-105 hover:border-slate-600"
                        }`}
                      >
                        <img 
                          src={presetUrl} 
                          alt={`Preset ${idx + 1}`} 
                          className="w-full h-full object-cover" 
                        />
                        {isSelected && (
                          <div className="absolute inset-0 bg-meel-green/25 flex items-center justify-center text-meel-bg-dark">
                            <div className="bg-meel-green rounded-full p-0.5">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </div>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

          </div>

        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-850 flex gap-3 bg-slate-900/40">
          <button
            onClick={onClose}
            className="flex-1 border border-slate-850 hover:border-slate-800 text-slate-400 hover:text-white text-xs font-bold py-3 rounded-xl transition duration-150 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            className="flex-1 bg-meel-green hover:bg-meel-green-light text-meel-bg-dark text-xs font-black py-3 rounded-xl transition duration-150 shadow-md cursor-pointer"
          >
            Salvar Foto de Identificação
          </button>
        </div>

      </div>
    </div>
  );
}
