import React, { useState, useEffect } from 'react';
import { 
  CreditCard, 
  CheckCircle, 
  Sparkles, 
  ShieldAlert, 
  TrendingUp, 
  Users, 
  DollarSign, 
  ArrowUpRight, 
  Lock, 
  Zap, 
  Scale, 
  Building,
  Check,
  Award
} from 'lucide-react';

interface BillingModalProps {
  currentPlan: 'free' | 'pro' | 'agency' | 'single-report';
  onUpgrade: (plan: 'free' | 'pro' | 'agency' | 'single-report') => void;
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  reason?: string;
}

export default function BillingModal({ 
  currentPlan, 
  onUpgrade, 
  isOpen, 
  onClose,
  title = "Accès Fonctionnalité Premium",
  reason = "Cette action nécessite un abonnement actif pour couvrir les ressources de calcul intensif."
}: BillingModalProps) {
  const [activeTab, setActiveTab] = useState<'checkout' | 'devSettings'>('checkout');
  const [selectedPlanTier, setSelectedPlanTier] = useState<'single-report' | 'pro' | 'agency'>('single-report');
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');
  const [cardName, setCardName] = useState('ECOSCAN Client');
  const [expiry, setExpiry] = useState('11/29');
  const [cvc, setCvc] = useState('123');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Stats simulateur pour l'éditeur du SaaS
  const [pricePro, setPricePro] = useState(29);
  const [priceAgency, setPriceAgency] = useState(79);
  const [simulatedSubscribers, setSimulatedSubscribers] = useState(128);
  const [simulatedConversion, setSimulatedConversion] = useState(4.2);

  const hasStripeReport = String((import.meta as any).env.VITE_STRIPE_LINK_SINGLE_REPORT || '').startsWith('http');
  const hasStripePro = String((import.meta as any).env.VITE_STRIPE_LINK_PRO || '').startsWith('http');
  const hasStripeEnterprise = String((import.meta as any).env.VITE_STRIPE_LINK_ENTERPRISE || '').startsWith('http');
  const hasStripeBillingPortal = String((import.meta as any).env.VITE_STRIPE_BILLING_PORTAL || '').startsWith('http');

  // Calculs auto dynamiques pour l'administrateur
  const calculatedMRR = (simulatedSubscribers * 0.75 * pricePro) + (simulatedSubscribers * 0.25 * priceAgency);

  const handleSubmitPayment = (e: React.FormEvent) => {
    e.preventDefault();

    let liveLink = '';
    if (selectedPlanTier === 'single-report') {
      liveLink = (import.meta as any).env.VITE_STRIPE_LINK_SINGLE_REPORT;
    } else if (selectedPlanTier === 'pro') {
      liveLink = (import.meta as any).env.VITE_STRIPE_LINK_PRO;
    } else if (selectedPlanTier === 'agency') {
      liveLink = (import.meta as any).env.VITE_STRIPE_LINK_ENTERPRISE;
    }

    const isValidUrl = liveLink && (liveLink.startsWith('http://') || liveLink.startsWith('https://'));

    if (isValidUrl) {
      window.open(liveLink, '_blank', 'noopener,noreferrer');
      onClose();
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSuccess(true);
      onUpgrade(selectedPlanTier);
      setTimeout(() => {
        setIsSuccess(false);
        onClose();
      }, 1500);
    }, 1200);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-999 p-4 animate-fade-in">
      <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl max-w-3xl w-full overflow-hidden flex flex-col md:flex-row max-h-[90vh]">
        
        {/* LEFT COLUMN: VISUAL PRESENTATION OF PLANS & FEATURES */}
        <div className="bg-slate-900 text-white p-6 md:p-8 md:w-5/12 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2.5 py-1 rounded-full text-[9.5px] font-bold uppercase tracking-widest leading-none">
              <Zap className="w-3 h-3 fill-emerald-400 animate-pulse" />
              SaaS RE2020 Monetization
            </div>

            <div className="mt-6 space-y-2">
              <h3 className="text-xl font-black font-sans leading-tight tracking-tight">
                {currentPlan === 'free' ? "Libérez la Puissance du Calculateur" : "Félicitations pour votre abonnement !"}
              </h3>
              <p className="text-xs text-slate-400 font-medium leading-relaxed">
                Rejoignez les cabinets d'architectures optimisant leurs fiches techniques d'analyse de cycle de vie.
              </p>
            </div>

            {/* Premium feature list */}
            <div className="mt-6 space-y-4">
              <div className="flex items-start gap-2.5 text-xs">
                <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5 bg-emerald-950 rounded-full p-0.5" />
                <div>
                  <span className="font-extrabold text-slate-200 block">Import de fichiers CSV</span>
                  <span className="text-[10px] text-slate-400">Intégrez vos métrés en un clic depuis Archicad ou Revit.</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 text-xs">
                <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5 bg-emerald-950 rounded-full p-0.5" />
                <div>
                  <span className="font-extrabold text-slate-200 block">Exportation PDF illimitée</span>
                  <span className="text-[10px] text-slate-400">Téléchargez des fiches d'évaluation officielles pour vos permis.</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 text-xs">
                <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5 bg-emerald-950 rounded-full p-0.5" />
                <div>
                  <span className="font-extrabold text-slate-200 block">Diagnostics IA RE2020 illimités</span>
                  <span className="text-[10px] text-slate-400">Propositions d'alternativités biosourcées sans limites de requêtes.</span>
                </div>
              </div>
              
              <div className="flex items-start gap-2.5 text-xs">
                <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5 bg-emerald-950 rounded-full p-0.5" />
                <div>
                  <span className="font-extrabold text-slate-200 block">Matériaux de construction infinis</span>
                  <span className="text-[10px] text-slate-400">Saisissez plus de 4 fiches de composants dans vos calculs.</span>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-6 mt-6 md:mt-0">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-500 shrink-0" />
              <div>
                <span className="text-[10px] text-slate-400 uppercase tracking-widest font-extrabold block">Sécurité assurée</span>
                <span className="text-[10px] text-slate-350 font-medium">Protocoles Stripe 3D Secure / Sandbox actif</span>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: ACTION TABS (CHECKOUT / SAAS BACKOFFICE SIMULATOR) */}
        <div className="flex-1 p-6 md:p-8 flex flex-col justify-between overflow-y-auto max-h-[75vh] md:max-h-none">
          
          <div className="space-y-5">
            {/* Tab switchers in modal to explain both views */}
            <div className="flex p-0.5 bg-slate-100 rounded-xl border border-slate-200/60 justify-between items-center">
              <button 
                type="button"
                onClick={() => setActiveTab('checkout')}
                className={`flex-1 text-center font-bold text-xs py-2 rounded-lg cursor-pointer transition-all ${
                  activeTab === 'checkout' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
                }`}
              >
                💳 Tunnel de paiement (Simulé)
              </button>
              <button 
                type="button"
                onClick={() => setActiveTab('devSettings')}
                className={`flex-1 text-center font-bold text-xs py-2 rounded-lg cursor-pointer transition-all ${
                  activeTab === 'devSettings' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-500'
                }`}
              >
                📊 Dashboard d'Éditeur SaaS
              </button>
            </div>

            {/* TAB CONTENT 1: CHECKOUT CARD FOR EXERCISE */}
            {activeTab === 'checkout' && (
              <div className="space-y-4">
                {currentPlan !== 'free' && (
                  <div className="bg-emerald-50/70 border border-emerald-100 p-4 rounded-2xl text-left space-y-2.5 animate-fade-in" id="active-subscription-status">
                    <div className="flex items-center gap-1.5 text-emerald-900 text-xs font-extrabold uppercase tracking-widest">
                      <Award className="w-4 h-4 text-emerald-600 shrink-0 fill-emerald-100" />
                      <span>Votre Forfait Actif : {currentPlan === 'pro' ? 'Solo Architecte' : currentPlan === 'agency' ? 'Cabinet Agence' : 'Rapport Unique Débloqué'}</span>
                    </div>
                    <p className="text-[10.5px] text-emerald-800 font-semibold leading-relaxed">
                      Votre licence d'utilisation est active. Vous bénéficiez d'un accès sans limites pour vos projets d'écoconception de la RE2020.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {hasStripeBillingPortal ? (
                        <a
                          href={(import.meta as any).env.VITE_STRIPE_BILLING_PORTAL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[9px] uppercase tracking-wider rounded-lg transition-all shadow-sm inline-flex items-center gap-1"
                        >
                          Factures & Portail Stripe 🚀
                        </a>
                      ) : (
                        <div className="text-[9px] text-slate-400 font-semibold italic flex items-center bg-slate-50 border border-slate-100 rounded px-2">
                          Configurez VITE_STRIPE_BILLING_PORTAL (URL) pour activer le portail client
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onUpgrade('free');
                        }}
                        className="px-3 py-1.5 bg-rose-50 border border-rose-100 hover:bg-rose-100 text-rose-700 font-bold text-[9px] uppercase tracking-wider rounded-lg transition-all cursor-pointer"
                        title="Simuler une annulation d'abonnement pour tester le tunnel de monétisation"
                      >
                        Désactiver (Sandbox 🧪)
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-1">
                  <h4 className="text-sm font-black text-slate-900 tracking-tight">{title}</h4>
                  <p className="text-[10.5px] text-slate-500 font-medium leading-relaxed">{reason}</p>
                </div>

                {/* Switcher Single Report / Pro / Agency */}
                <div className="grid grid-cols-3 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setSelectedPlanTier('single-report')}
                    className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all relative ${
                      selectedPlanTier === 'single-report' 
                        ? 'border-emerald-600 bg-emerald-50/25 ring-2 ring-emerald-600/15' 
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    {selectedPlanTier === 'single-report' && (
                      <span className="absolute top-1 right-1 text-[7px] font-bold text-emerald-700 bg-emerald-100 border border-emerald-250 px-1 py-0.5 rounded-sm uppercase">Sélec.</span>
                    )}
                    <span className="block font-sans font-black text-[10px] text-slate-900 uppercase tracking-tight">Rapport Unique</span>
                    <span className="text-base font-black text-slate-900 font-mono tracking-tight block mt-1">
                      19€
                      <span className="text-[9px] text-slate-400 font-medium normal-case"> / unitaire</span>
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium leading-none block mt-1">Pay-per-report (CarVertical style)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedPlanTier('pro')}
                    className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all relative ${
                      selectedPlanTier === 'pro' 
                        ? 'border-emerald-600 bg-emerald-50/25 ring-2 ring-emerald-600/15' 
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    {selectedPlanTier === 'pro' && (
                      <span className="absolute top-1 right-1 text-[7px] font-bold text-emerald-700 bg-emerald-100 border border-emerald-250 px-1 py-0.5 rounded-sm uppercase">Sélec.</span>
                    )}
                    <span className="block font-sans font-black text-[10px] text-emerald-700 uppercase tracking-tight">RE2020 Solo</span>
                    <span className="text-base font-black text-slate-900 font-mono tracking-tight block mt-1">
                      {pricePro}€
                      <span className="text-[9px] text-slate-400 font-medium lowercase"> / mois</span>
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium leading-none block mt-1">Cabinet Indépendant (Projets illimités)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedPlanTier('agency')}
                    className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all relative ${
                      selectedPlanTier === 'agency' 
                        ? 'border-emerald-600 bg-emerald-50/25 ring-2 ring-emerald-600/15' 
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    {selectedPlanTier === 'agency' && (
                      <span className="absolute top-1 right-1 text-[7px] font-bold text-emerald-700 bg-emerald-100 border border-emerald-250 px-1 py-0.5 rounded-sm uppercase">Sélec.</span>
                    )}
                    <span className="block font-sans font-black text-[10px] text-slate-900 uppercase tracking-tight">Cabinet Agence</span>
                    <span className="text-base font-black text-slate-900 font-mono tracking-tight block mt-1">
                      {priceAgency}€
                      <span className="text-[9px] text-slate-400 font-medium lowercase"> / mois</span>
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium leading-none block mt-1">Whitelabel (Logo/Couleurs) + Variantes</span>
                  </button>
                </div>

                {/* Credit Card inputs (Sandbox) */}
                <form onSubmit={handleSubmitPayment} className="space-y-3.5 pt-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Numéro de carte de paiement</label>
                    <div className="relative">
                      <input 
                        type="text" 
                        required
                        value={cardNumber} 
                        onChange={(e) => setCardNumber(e.target.value)}
                        placeholder="4242 4242 4242 4242" 
                        className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-emerald-500 font-mono text-xs font-bold text-slate-800"
                      />
                      <CreditCard className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3.5">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Titulaire de la carte</label>
                      <input 
                        type="text" 
                        required
                        value={cardName} 
                        onChange={(e) => setCardName(e.target.value)}
                        placeholder="Nom de l'agence" 
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-emerald-500 text-xs font-bold text-slate-800"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Expiration</label>
                        <input 
                          type="text" 
                          required
                          value={expiry} 
                          onChange={(e) => setExpiry(e.target.value)}
                          placeholder="MM/AA" 
                          className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-emerald-500 font-mono text-xs text-center font-bold text-slate-800"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">CVC</label>
                        <input 
                          type="text" 
                          maxLength={3}
                          required
                          value={cvc} 
                          onChange={(e) => setCvc(e.target.value)}
                          placeholder="123" 
                          className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-emerald-500 font-mono text-xs text-center font-bold text-slate-800"
                        />
                      </div>
                    </div>
                  </div>

                  <hr className="border-slate-100 my-4" />

                  {/* Payment Alert box info */}
                  <div className="bg-emerald-50/60 border border-emerald-100 p-2.5 rounded-xl flex items-start gap-2 text-[10px] text-emerald-800 font-semibold leading-relaxed">
                    <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Mode simulateur actif : vous n'encourrez aucun frais réel. Vos identifiants de test préremplis débloqueront l'application instantanément.</span>
                  </div>

                  {/* Submit checkout buttons */}
                  <div className="flex gap-3 justify-end pt-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 rounded-xl text-xs font-bold transition-all cursor-pointer"
                    >
                      Retourner au projet
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting || isSuccess}
                      className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-2 shadow-sm relative overflow-hidden"
                    >
                      {isSubmitting ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin block shrink-0"></span>
                          <span>Validation 3D Secure...</span>
                        </>
                      ) : isSuccess ? (
                        <>
                          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span>Paiement Réussi !</span>
                        </>
                      ) : (
                        <>
                          <CreditCard className="w-4 h-4 text-slate-300" />
                          <span>
                            {selectedPlanTier === 'single-report' 
                              ? (hasStripeReport ? "Payer le Rapport Unique (Stripe 🚀)" : "Payer & Débloquer ce Rapport Unique — 19€")
                              : (selectedPlanTier === 'pro' && hasStripePro)
                                ? "S'abonner RE2020 Solo (Stripe 🚀)"
                                : (selectedPlanTier === 'agency' && hasStripeEnterprise)
                                  ? "S'abonner Cabinet Agence (Stripe 🚀)"
                                  : `Activer l'Abonnement RE2020 ${selectedPlanTier === 'pro' ? 'Solo' : 'Agence'} — ${selectedPlanTier === 'pro' ? pricePro : priceAgency}€/mois`
                            }
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB CONTENT 2: ADMIN MONETIZATION CONVERSION DIALS & ESTIMATORS */}
            {activeTab === 'devSettings' && (
              <div className="space-y-4 animate-fade-in text-left">
                <div className="space-y-1">
                  <h4 className="text-sm font-black text-emerald-700 tracking-tight flex items-center gap-1.5">
                    <TrendingUp className="w-4.5 h-4.5" /> Métriques d'Éditeur & Potentiel de Gain
                  </h4>
                  <p className="text-[10px] text-slate-450 font-medium leading-relaxed">
                    Ce module vous montre précisément comment vous allez rentabiliser votre application de calcul carbone en modulant les abonnements des utilisateurs !
                  </p>
                </div>

                {/* Simulated revenue counters bento deck */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-slate-50 border border-slate-100 p-3 rounded-xl">
                    <span className="text-slate-400 text-[8.5px] font-bold uppercase tracking-wider block">Abonnés Actifs</span>
                    <span className="text-lg font-black text-slate-800 font-mono block mt-1 tracking-tight flex items-center gap-1">
                      <Users className="w-4 h-4 text-blue-600" />
                      {simulatedSubscribers}
                    </span>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 p-3 rounded-xl">
                    <span className="text-slate-400 text-[8.5px] font-bold uppercase tracking-wider block">Prix Moyen Pro</span>
                    <span className="text-lg font-black text-slate-800 font-mono block mt-1 tracking-tight flex items-center gap-1">
                      <DollarSign className="w-4 h-4 text-emerald-600" />
                      {pricePro}€
                    </span>
                  </div>
                  <div className="bg-emerald-50 border border-emerald-100 p-3 rounded-xl">
                    <span className="text-emerald-700 text-[8.5px] font-bold uppercase tracking-wider block">Estimation MRR</span>
                    <span className="text-lg font-black text-emerald-800 font-mono block mt-1 tracking-tight flex items-center gap-1">
                      <ArrowUpRight className="w-4 h-4 text-emerald-600 animate-pulse" />
                      {calculatedMRR.toLocaleString('fr-FR', { maximumFractionDigits: 0 })}€
                    </span>
                  </div>
                </div>

                {/* Adjust interactive Pricing controls */}
                <div className="space-y-3.5 pt-1.5">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-semibold">
                      <span className="text-slate-500">Fixer Tarif Abonnement PRO (€ / mois)</span>
                      <span className="text-slate-800 font-bold font-mono">{pricePro} € / mois</span>
                    </div>
                    <input 
                      type="range" 
                      min={19} 
                      max={99} 
                      value={pricePro} 
                      onChange={(e) => setPricePro(Number(e.target.value))}
                      className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-semibold">
                      <span className="text-slate-500">Fixer Tarif Abonnement AGENCY (€ / mois)</span>
                      <span className="text-slate-800 font-bold font-mono">{priceAgency} € / mois</span>
                    </div>
                    <input 
                      type="range" 
                      min={99} 
                      max={299} 
                      value={priceAgency} 
                      onChange={(e) => setPriceAgency(Number(e.target.value))}
                      className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-semibold">
                      <span className="text-slate-500">Volume simulé de cabinets d'architecture ciblés</span>
                      <span className="text-slate-800 font-bold font-mono">{simulatedSubscribers} cabinets</span>
                    </div>
                    <input 
                      type="range" 
                      min={50} 
                      max={1000} 
                      value={simulatedSubscribers} 
                      onChange={(e) => setSimulatedSubscribers(Number(e.target.value))}
                      className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                    />
                  </div>
                </div>

                <div className="bg-slate-100 rounded-xl p-3 border border-slate-200/50 text-[10.5px] text-slate-550 leading-relaxed font-semibold">
                  💡 <span className="text-slate-800 font-extrabold">Exemple d'opportunité d'Affaires</span>: En vendant ce calculateur certifié RE2020 auprès de <strong className="text-slate-800">120 agences</strong> de Gironde / Île-de-France au tarif de <strong className="text-slate-800">{pricePro}€ / mois</strong>, l'application génère plus de <strong className="text-emerald-700">{(120 * pricePro).toLocaleString()}€ de Revenus Récurrents Annuels !</strong>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold cursor-pointer shadow-xs"
                  >
                    Fermer l'atelier d'exploitation
                  </button>
                </div>
              </div>
            )}

          </div>

          <div className="text-[10px] text-slate-400 text-center font-medium mt-4">
            Abonné connecté : <span className="font-bold text-slate-900">contact@ecoscan-re2020.fr</span> | Licencié sous le n° ACV-RE2020-FDES-9039
          </div>

        </div>

      </div>
    </div>
  );
}
