import React, { useState } from 'react';
import { X, LogIn, AlertTriangle, Sparkles, Check, Database, KeyRound, Mail, UserPlus, ArrowRight } from 'lucide-react';
import { loginWithEmailAndPassword, registerWithEmailAndPassword } from '../firebase';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGoogleSignIn: () => void;
  onMockSignIn: () => void;
}

type AuthMode = 'signin' | 'register';

export default function LoginModal({ isOpen, onClose, onGoogleSignIn, onMockSignIn }: LoginModalProps) {
  if (!isOpen) return null;

  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('rebah.archi@gmail.com'); // Autofill the user's email to make it extremely easy
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Veuillez remplir l'adresse e-mail et le mot de passe.");
      return;
    }
    if (password.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (mode === 'signin') {
        await loginWithEmailAndPassword(email, password);
      } else {
        await registerWithEmailAndPassword(email, password);
      }
      setSuccess(true);
      setTimeout(() => {
        onClose();
      }, 1000);
    } catch (err: any) {
      console.error(err);
      let frenchMessage = err.message || String(err);
      if (err.code === 'auth/user-not-found') {
        frenchMessage = "Aucun espace architecte n'a été trouvé avec cet e-mail. Cliquez sur 'Créer un espace' ci-dessous pour créer votre accès avec cet e-mail.";
      } else if (err.code === 'auth/wrong-password') {
        frenchMessage = "Mot de passe incorrect. Veuillez réessayer ou créer un nouveau compte.";
      } else if (err.code === 'auth/email-already-in-use') {
        frenchMessage = "Cet e-mail est déjà associé à un espace existant. Veuillez vous connecter plutôt que de créer un compte.";
      } else if (err.code === 'auth/weak-password') {
        frenchMessage = "Le mot de passe choisi est trop faible. Veuillez choisir au moins 6 caractères.";
      } else if (err.code === 'auth/invalid-email') {
        frenchMessage = "L'adresse e-mail saisie n'est pas valide.";
      } else if (err.code === 'auth/operation-not-allowed') {
        frenchMessage = "La connexion par e-mail et mot de passe n'est pas activée par défaut dans votre console Firebase. Activez le 'Bypass local' pour démarrer immédiatement !";
      }
      setError(frenchMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" id="login-modal-overlay">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div className="flex min-h-full items-center justify-center p-4 text-center sm:p-0">
        <div 
          className="relative transform overflow-hidden rounded-3xl bg-white border border-slate-100 text-left shadow-2xl transition-all sm:my-8 sm:w-full sm:max-w-lg p-6 space-y-6 animate-fade-in"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-emerald-50 rounded-xl text-emerald-600">
                <LogIn className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">Accès Espace Architecte</h3>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Connexion sécurisée sans blocage de domaine</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-slate-50 text-slate-400 hover:text-slate-600 rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Success Overlay state */}
          {success ? (
            <div className="py-8 text-center space-y-3">
              <div className="mx-auto w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-inner">
                <Check className="w-6 h-6 animate-bounce" />
              </div>
              <h4 className="text-slate-800 font-black text-sm uppercase tracking-wider">Connexion établie !</h4>
              <p className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider">Chargement de votre espace dans un instant...</p>
            </div>
          ) : (
            <>
              {/* Error messages */}
              {error && (
                <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex gap-3 text-left">
                  <span className="text-rose-600 shrink-0 mt-0.5 text-xs font-black">ℹ️</span>
                  <div className="space-y-1">
                    <h4 className="text-rose-900 text-[10px] font-black uppercase tracking-wider">Problème rencontré</h4>
                    <p className="text-[11px] text-rose-800 leading-relaxed font-semibold">{error}</p>
                  </div>
                </div>
              )}

              {/* Email Login Form (Domain-independent) */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="flex gap-2 p-1 bg-slate-50 rounded-2xl border border-slate-100">
                  <button
                    type="button"
                    onClick={() => { setMode('signin'); setError(null); }}
                    className={`flex-1 py-2 text-center text-xs font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer ${mode === 'signin' ? 'bg-white shadow-xs text-slate-800 border border-slate-100' : 'text-slate-400 hover:text-slate-600'}`}
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Se Connecter</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMode('register'); setError(null); }}
                    className={`flex-1 py-2 text-center text-xs font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer ${mode === 'register' ? 'bg-white shadow-xs text-slate-800 border border-slate-100' : 'text-slate-400 hover:text-slate-600'}`}
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Créer un Espace</span>
                    </div>
                  </button>
                </div>

                <div className="space-y-3 text-left">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">E-mail Professionnel</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="rebah.archi@gmail.com"
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Mot De Passe</label>
                    <div className="relative">
                      <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white transition-all"
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-2xl transition-all shadow-md shadow-emerald-700/10 hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>{mode === 'signin' ? "Accéder à l'Espace Cloud" : "Créer l'Espace Cloud & Se Connecter"}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </form>

              {/* Standard buttons layout */}
              <div className="pt-2 border-t border-slate-100 flex flex-col gap-4">
                {/* Traditional Google Sign In */}
                <div className="space-y-1.5 text-left">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Connexion alternative (SSO)</span>
                  <button
                    onClick={onGoogleSignIn}
                    className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 hover:bg-slate-50 font-extrabold text-xs rounded-2xl transition-all cursor-pointer"
                  >
                    <Database className="w-4 h-4 text-blue-500" />
                    <span>Se connecter via Google Authenticator</span>
                  </button>
                </div>

                {/* Instant Bypass Section */}
                <div className="space-y-1 text-left bg-gradient-to-tr from-slate-50 to-emerald-50/20 p-3 rounded-2xl border border-dotted border-slate-200">
                  <span className="text-[9px] font-black text-emerald-600 uppercase tracking-widest block mb-1.5">🚀 Zéro configuration nécessaire (Recommandé Netlify)</span>
                  <button
                    onClick={() => {
                      onMockSignIn();
                      onClose();
                    }}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-black text-[10px] rounded-xl transition-all shadow-xs hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-emerald-300 animate-pulse" />
                    <span>Activer le Bypass local immédiat (rebah.archi@gmail.com)</span>
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Description of local bypass benefits */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-2 text-left text-slate-600 text-[10px] leading-relaxed select-none">
            <span className="font-extrabold text-slate-800 uppercase tracking-wider block mb-1">🔒 Avantages des modes d'accès sécurisés :</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-semibold">
              <div className="flex items-start gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>Bypass les restrictions de blocage de domaines Netlify</span>
              </div>
              <div className="flex items-start gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>Sauvegarde locale ou Cloud automatique sécurisée</span>
              </div>
              <div className="flex items-start gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>Synchronisation multi-appareil (par email)</span>
              </div>
              <div className="flex items-start gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>Accès complet et illimité à l'analyse thermique</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
