import React, { useState, useEffect } from 'react';
import {
  Coins,
  CreditCard,
  Globe,
  Users,
  Check,
  Lock,
  Settings,
  Zap,
  BarChart,
  ShoppingBag,
  ArrowRight,
  ShieldCheck,
  Percent,
  TrendingUp,
  ExternalLink,
  Laptop,
  CheckCircle,
  Clock,
  Code,
  DollarSign,
  Info
} from 'lucide-react';

interface MonetizationPanelProps {
  currentTier: 'free' | 'pro' | 'enterprise';
  onUpgradeTier: (tier: 'free' | 'pro' | 'enterprise') => void;
}

export default function MonetizationPanel({ currentTier, onUpgradeTier }: MonetizationPanelProps) {
  const [monetizationTab, setMonetizationTab] = useState<'plans' | 'editor'>('plans');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [showStripeModal, setShowStripeModal] = useState(false);
  const [modalTargetTier, setModalTargetTier] = useState<'pro' | 'enterprise' | null>(null);
  
  const hasStripeReport = String((import.meta as any).env.VITE_STRIPE_LINK_SINGLE_REPORT || '').startsWith('http');
  const hasStripePro = String((import.meta as any).env.VITE_STRIPE_LINK_PRO || '').startsWith('http');
  const hasStripeEnterprise = String((import.meta as any).env.VITE_STRIPE_LINK_ENTERPRISE || '').startsWith('http');

  // Simulation states
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvc, setCardCvc] = useState('123');
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [isPaying, setIsPaying] = useState(false);

  // Editor configuration states
  const [stripeConnected, setStripeConnected] = useState(false);
  const [domainName, setDomainName] = useState('calculateur-re2020.archi.fr');
  const [logoColor, setLogoColor] = useState('#059669');
  const [isPublished, setIsPublished] = useState(false);

  // Simulated metrics for ECOSCAN's Dashboard
  const [mrr, setMrr] = useState(1420);
  const [subscribers, setSubscribers] = useState(24);
  const [visitors, setVisitors] = useState(480);
  const [conversionRate, setConversionRate] = useState(5.0);

  // Auto increment simulated stats slightly over time to feel real
  useEffect(() => {
    const timer = setInterval(() => {
      setVisitors(prev => prev + Math.floor(Math.random() * 3));
      if (Math.random() > 0.85) {
        setSubscribers(prev => prev + 1);
        setMrr(prev => prev + 29);
      }
    }, 12000);
    return () => clearInterval(timer);
  }, []);

  const getPrice = (tier: 'pro' | 'enterprise') => {
    if (tier === 'pro') {
      return billingCycle === 'monthly' ? 29 : 24;
    }
    return billingCycle === 'monthly' ? 79 : 65;
  };

  const handleOpenCheckout = (tier: 'pro' | 'enterprise') => {
    setModalTargetTier(tier);
    setShowStripeModal(true);
    setPaymentSuccess(false);
  };

  const processSimulatedPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setIsPaying(true);
    setTimeout(() => {
      setIsPaying(false);
      setPaymentSuccess(true);
      setTimeout(() => {
        if (modalTargetTier) {
          onUpgradeTier(modalTargetTier);
          // Add to simulated stats
          setSubscribers(prev => prev + 1);
          setMrr(prev => prev + getPrice(modalTargetTier));
        }
        setShowStripeModal(false);
        setPaymentSuccess(false);
      }, 1500);
    }, 1800);
  };

  const toggleStripeConnection = () => {
    setStripeConnected(!stripeConnected);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* HEADER WITH TOGGLE */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5 text-left">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Coins className="w-5.5 h-5.5 text-emerald-600" />
            <h2 className="text-base font-black text-slate-900 tracking-tight">Portail de Publication & Monétisation</h2>
          </div>
          <p className="text-xs text-slate-400 font-medium leading-relaxed">
            Configurez les plans de paiement Stripe, suivez les abonnements des cabinets d'architectures et personnalisez l'application.
          </p>
        </div>

        {/* Tab Swallower */}
        <div className="flex p-1 bg-slate-100/80 rounded-xl border border-slate-200 shrink-0">
          <button
            type="button"
            onClick={() => setMonetizationTab('plans')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-2 cursor-pointer ${
              monetizationTab === 'plans'
                ? 'bg-white text-emerald-700 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Offres & Simulation</span>
          </button>
          <button
            type="button"
            onClick={() => setMonetizationTab('editor')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-2 cursor-pointer ${
              monetizationTab === 'editor'
                ? 'bg-white text-emerald-700 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <BarChart className="w-4 h-4" />
            <span>Console Éditeur (ECOSCAN)</span>
          </button>
        </div>
      </div>

      {/* PLAN TAB CONTENT */}
      {monetizationTab === 'plans' && (
        <div className="space-y-8">
          {/* Active Status Ribbon */}
          <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left">
            <div className="flex items-start gap-3">
              <Zap className="w-5 h-5 text-emerald-600 mt-0.5 fill-emerald-500" />
              <div>
                <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-widest block">Licence en cours</span>
                <span className="text-sm font-extrabold text-slate-800 block">
                  {currentTier === 'free' && 'Version d\'évaluation gratuite (Standard)'}
                  {currentTier === 'pro' && 'Licence Solo Architecte - Active ✅ (Pass Stripe validé)'}
                  {currentTier === 'enterprise' && 'Formule Agence & BIM Sync - Active ✅'}
                </span>
                <p className="text-xs text-slate-500 font-medium leading-relaxed mt-1">
                  {currentTier === 'free' && 'Limitations actives : 1 seul projet, pas de téléchargement PDF ou fiches Whitelabel.'}
                  {currentTier === 'pro' && 'Toutes les fonctionnalités Solo débloquées : Projets illimités, Diagnostic IA, exports PDF certifiés.'}
                  {currentTier === 'enterprise' && 'Mode Whitelabel (logo/couleurs logo d\'agence), accès exclusif au simulateur de variantes et multi-utilisateurs.'}
                </p>
              </div>
            </div>
            {currentTier !== 'free' && (
              <button
                type="button"
                onClick={() => onUpgradeTier('free')}
                className="text-[10px] text-slate-400 hover:text-rose-600 font-bold underline bg-transparent cursor-pointer shrink-0"
              >
                Réinitialiser à la version gratuite
              </button>
            )}
          </div>

          <div className="text-center space-y-4">
            <div className="space-y-1.5">
              <h3 className="font-extrabold text-slate-900 text-lg">Choisissez votre plan de calcul environnemental</h3>
              <p className="text-xs text-slate-400 font-medium">Bénéficiez d'une conformité RE2020 assurée avec nos outils professionnels</p>
            </div>

            {/* Monthly / Yearly cycle selector */}
            <div className="inline-flex items-center gap-2 bg-slate-100 p-1 rounded-xl border border-slate-250">
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-all ${
                  billingCycle === 'monthly' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
                }`}
              >
                Mensuel
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('yearly')}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-all flex items-center gap-1.5 ${
                  billingCycle === 'yearly' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-500'
                }`}
              >
                <span>Annuel</span>
                <span className="bg-emerald-100 text-emerald-800 text-[8.5px] px-1.5 py-0.5 rounded-md font-extrabold uppercase">
                  -20%
                </span>
              </button>
            </div>
          </div>

          {/* Pricing Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
            {/* Starter Plan */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5 flex flex-col justify-between shadow-2xs text-left relative overflow-hidden">
              <div className="space-y-4">
                <div className="space-y-1">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Accès Initial</span>
                  <h4 className="text-sm font-black text-slate-900">Évaluation Libre</h4>
                  <p className="text-[11px] text-slate-400 font-semibold leading-relaxed">Tester et estimer l'impact carbone brut de petites pièces ou pavillons.</p>
                </div>

                <div className="pt-1">
                  <span className="text-2xl font-black text-slate-900 font-mono">0€</span>
                  <span className="text-xs font-semibold text-slate-405 text-slate-400 ml-1">sans engagement</span>
                </div>

                <div className="h-[1px] bg-slate-100" />

                <ul className="space-y-2.5">
                  {[
                    'Saisie jusqu\'à 5 matériaux',
                    'Fiches FDES classiques',
                    'Ratios généraux de CO₂',
                    'Graphique linéaire',
                  ].map((feat, idx) => (
                    <li key={idx} className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                  {[
                    'Rapport PDF certifié bloqué',
                    'Diagnostics IA Gemini limités',
                    'Importation CSV de masse bloquée',
                  ].map((feat, idx) => (
                    <li key={idx} className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-350 line-through">
                      <span className="w-3.5 text-slate-300 text-center shrink-0">•</span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-6">
                <button
                  type="button"
                  disabled={currentTier === 'free'}
                  onClick={() => onUpgradeTier('free')}
                  className={`w-full py-2.5 px-3 rounded-xl text-[11px] font-bold uppercase tracking-wide transition-all border ${
                    currentTier === 'free'
                      ? 'bg-slate-50 text-slate-400 border-transparent cursor-not-allowed'
                      : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50 cursor-pointer'
                  }`}
                >
                  {currentTier === 'free' ? 'Formule Active' : 'Choisir Starter'}
                </button>
              </div>
            </div>

            {/* CarVertical Style Pay-per-report Plan */}
            <div className="bg-gradient-to-b from-emerald-50/30 to-white rounded-3xl border-2 border-emerald-500/40 p-5 flex flex-col justify-between shadow-2xs text-left relative overflow-hidden">
              <div className="absolute top-2.5 right-2.5 bg-emerald-700 text-white font-extrabold text-[8px] px-2 py-0.5 rounded uppercase tracking-wider shadow-xs">
                Modèle CarVertical
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <span className="text-[9px] font-black text-emerald-700 uppercase tracking-widest block flex items-center gap-1">
                    <Coins className="w-3 h-3 text-emerald-600 fill-emerald-500" /> REPAS À LA CARTE
                  </span>
                  <h4 className="text-sm font-black text-slate-900">Rapport Unique</h4>
                  <p className="text-[11px] text-slate-400 font-semibold leading-relaxed">Payez uniquement pour le dossier de calcul carbone RE2020 exporté.</p>
                </div>

                <div className="pt-1">
                  <span className="text-2xl font-black text-slate-900 font-mono">19€</span>
                  <span className="text-xs font-semibold text-slate-400 ml-1">/ rapport PDF complet</span>
                </div>

                <div className="h-[1px] bg-slate-100" />

                <ul className="space-y-2.5">
                  {[
                    'Saisie et essais libres en amont',
                    'Génération de l\'export PDF certifié',
                    'Comprend tous les diagnostics IA',
                    'Partage immédiat aux BE thermiques',
                    'Aucun frais récurrent ni abonnement',
                  ].map((feat, idx) => (
                    <li key={idx} className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-6">
                <button
                  type="button"
                  onClick={() => {
                    const link = (import.meta as any).env.VITE_STRIPE_LINK_SINGLE_REPORT;
                    if (hasStripeReport && link) {
                      window.open(link, '_blank', 'noopener,noreferrer');
                    } else {
                      handleOpenCheckout('pro');
                    }
                  }}
                  className="w-full py-2.5 px-3 bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold uppercase tracking-wide transition-all shadow-md text-center cursor-pointer rounded-xl"
                >
                  {hasStripeReport ? 'Acheter le Rapport (Stripe 🚀)' : 'Acheter 1 Rapport (19€)'}
                </button>
              </div>
            </div>

            {/* Pro Plan */}
            <div className="bg-white rounded-3xl border-2 border-emerald-500 p-5 flex flex-col justify-between shadow-md text-left relative overflow-hidden">
              <div className="absolute top-2.5 right-2.5 bg-emerald-500 text-white font-extrabold text-[8px] px-2 py-0.5 rounded uppercase tracking-wider shadow-xs">
                Le Plus Populaire
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <span className="text-[9px] font-bold text-emerald-600 uppercase tracking-widest block flex items-center gap-1">
                    <Zap className="w-3 h-3 fill-emerald-500 shrink-0" /> ACCÈS ILLIMITÉ
                  </span>
                  <h4 className="text-sm font-black text-slate-900">Solo Architecte</h4>
                  <p className="text-[11px] text-slate-400 font-semibold leading-relaxed">Dossiers et rapports carbone à volonté avec diagnostics IA d'adaptation RE2020.</p>
                </div>

                <div className="pt-1">
                  <span className="text-2xl font-black text-slate-900 font-mono">
                    {getPrice('pro')}€
                  </span>
                  <span className="text-xs font-semibold text-slate-400 ml-1">
                    / mois {billingCycle === 'yearly' && 'facturé annuellement'}
                  </span>
                </div>

                <div className="h-[1px] bg-emerald-100" />

                <ul className="space-y-2.5">
                  {[
                    'Saisie de matériaux illimitée d\'ACV',
                    'Projets et variantes illimités',
                    'Diagnostic IA complet & Optimisations',
                    'Téléchargement des rapports PDF certifiés',
                  ].map((feat, idx) => (
                    <li key={idx} className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-800">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-6">
                <button
                  type="button"
                  onClick={() => {
                    if (currentTier === 'pro') return;
                    const link = (import.meta as any).env.VITE_STRIPE_LINK_PRO;
                    if (hasStripePro && link) {
                      window.open(link, '_blank', 'noopener,noreferrer');
                    } else {
                      handleOpenCheckout('pro');
                    }
                  }}
                  className={`w-full py-2.5 px-3 rounded-xl text-[11px] font-bold uppercase tracking-wide transition-all shadow-md ${
                    currentTier === 'pro'
                      ? 'bg-slate-100 border border-slate-200 text-slate-500 cursor-not-allowed'
                      : 'bg-emerald-600 text-white hover:bg-emerald-700 hover:scale-[1.01] cursor-pointer'
                  }`}
                >
                  {currentTier === 'pro' ? 'Abonnement Actif' : hasStripePro ? 'S\'abonner (Stripe 🚀)' : 'S\'abonner Solo'}
                </button>
              </div>
            </div>

            {/* Enterprise Plan */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5 flex flex-col justify-between shadow-2xs text-left relative overflow-hidden">
              <div className="space-y-4">
                <div className="space-y-1">
                  <span className="text-[9px] font-bold text-blue-600 uppercase tracking-widest block">HAUTE PERFORMANCE</span>
                  <h4 className="text-sm font-black text-slate-900">Agence & BIM Sync</h4>
                  <p className="text-[11px] text-slate-400 font-semibold leading-relaxed">Pour les cabinets d'architectes, promoteurs et bureaux d'études.</p>
                </div>

                <div className="pt-1">
                  <span className="text-2xl font-black text-slate-900 font-mono">
                    {getPrice('enterprise')}€
                  </span>
                  <span className="text-xs font-semibold text-slate-400 ml-1">
                    / mois {billingCycle === 'yearly' && 'facturé annuellement'}
                  </span>
                </div>

                <div className="h-[1px] bg-slate-100" />

                <ul className="space-y-2.5">
                  {[
                    'Tout le plan Solo de base',
                    'Whitelabel personnalisé (Logo & Marque)',
                    'Multi-utilisateurs & Cabinet d\'agence',
                    'Accès au simulateur rapide de variantes',
                  ].map((feat, idx) => (
                    <li key={idx} className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-800">
                      <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-6">
                <button
                  type="button"
                  onClick={() => {
                    if (currentTier === 'enterprise') return;
                    const link = (import.meta as any).env.VITE_STRIPE_LINK_ENTERPRISE;
                    if (hasStripeEnterprise && link) {
                      window.open(link, '_blank', 'noopener,noreferrer');
                    } else {
                      handleOpenCheckout('enterprise');
                    }
                  }}
                  className={`w-full py-2.5 px-3 rounded-xl text-[11px] font-bold uppercase tracking-wide transition-all border ${
                    currentTier === 'enterprise'
                      ? 'bg-slate-100 border border-slate-100 text-slate-500 cursor-not-allowed'
                      : 'bg-slate-900 text-white hover:bg-slate-800 cursor-pointer text-white border-transparent shadow-xs'
                  }`}
                >
                  {currentTier === 'enterprise' ? 'Abonnement Actif' : hasStripeEnterprise ? 'Choisir (Stripe 🚀)' : 'Choisir Agence'}
                </button>
              </div>
            </div>
          </div>

          {/* Checkout Guarantee Footer */}
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/65 flex flex-col sm:flex-row items-center justify-between gap-4 text-left">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-5.5 h-5.5 text-emerald-600 shrink-0" />
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-slate-800 block">Environnement de Démo Monétisation Sécurisé</span>
                <p className="text-[10.5px] text-slate-400 font-semibold uppercase tracking-wider leading-relaxed">
                  Pas de frais réels • Simulation transactionnelle instantanée • Conforme aux directives de la plateforme
                </p>
              </div>
            </div>
            <div className="font-mono text-[10px] text-slate-500 bg-slate-100 py-1.5 px-3 rounded-lg border border-slate-200 font-bold shrink-0">
              GATEWAY: DEMO_STRIPE_SANDBOX_OK
            </div>
          </div>
        </div>
      )}

      {/* PUBLISHER VIEW TAB CONTENT */}
      {monetizationTab === 'editor' && (
        <div className="space-y-6">
          {/* Quick Metrics Stats Deck */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-left">
            <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs relative overflow-hidden">
              <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">Revenus Récurrents (MRR)</span>
              <span className="text-3xl font-black font-mono text-slate-900 block mt-1">
                {mrr.toLocaleString('fr-FR')} € <span className="text-xs font-bold text-emerald-600">/mois</span>
              </span>
              <div className="flex items-center gap-1 text-[10px] text-emerald-600 font-bold mt-2">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>+18.5% ce mois-ci</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs relative overflow-hidden">
              <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">Clients Architectes Actifs</span>
              <span className="text-3xl font-black font-mono text-emerald-700 block mt-1">
                {subscribers} <span className="text-xs font-semibold text-slate-400">abonnés</span>
              </span>
              <div className="flex items-center gap-1 text-[10px] text-emerald-600 font-bold mt-2">
                <Users className="w-3.5 h-3.5" />
                <span>92% de rétention semestrielle</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs relative overflow-hidden">
              <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">Taux de Conversion (Starter &gt; Pro)</span>
              <span className="text-3xl font-black font-mono text-slate-900 block mt-1">
                {conversionRate.toFixed(1)} %
              </span>
              <div className="flex items-center gap-1 text-[10px] text-emerald-600 font-bold mt-2">
                <Percent className="w-3.5 h-3.5" />
                <span>Excellent par rapport au marché (3%)</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs relative overflow-hidden">
              <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">Visiteurs Uniques (Portail)</span>
              <span className="text-3xl font-black font-mono text-slate-900 block mt-1">
                {visitors}
              </span>
              <div className="flex items-center gap-1 text-[10px] text-slate-400 font-bold mt-2">
                <Clock className="w-3.5 h-3.5" />
                <span>Mis à jour en temps réel</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Stripe connection & Product settings */}
            <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-xs space-y-5 text-left">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
                <Settings className="w-5 h-5 text-emerald-600" />
                <h4 className="font-bold text-slate-900 text-sm tracking-tight font-display">Paramétrage Technique Stripe & Whitelabel</h4>
              </div>

              <div className="space-y-4">
                {/* Stripe integration details */}
                <div className="p-4 bg-slate-50/80 rounded-xl border border-slate-150 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-slate-800 block">Liaison API Stripe Connect</span>
                      <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">État : {stripeConnected ? 'Connecté (Live)' : 'En attente'}</p>
                    </div>
                    <button
                      type="button"
                      onClick={toggleStripeConnection}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-extrabold cursor-pointer uppercase tracking-wider transition-all ${
                        stripeConnected 
                          ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200' 
                          : 'bg-emerald-600 text-white hover:bg-emerald-700'
                      }`}
                    >
                      {stripeConnected ? 'Déconnecter' : 'Connecter Stripe'}
                    </button>
                  </div>
                  <div className="text-[10px] text-slate-500 space-y-1.5 font-medium leading-normal">
                    <p>
                      Pour monétiser l'outil pour de vrai, configurez les clés secrètes dans vos variables d'environnement (fichier <code className="font-mono text-xs bg-slate-100 px-1 font-bold text-slate-800">.env</code>) :
                    </p>
                    <div className="bg-zinc-900 text-zinc-100 p-2.5 rounded-lg font-mono text-[9px] mt-1 space-y-1">
                      <div>STRIPE_SECRET_KEY=sk_live_51Nw...</div>
                      <div>STRIPE_WEBHOOK_SECRET=whsec_...</div>
                    </div>
                  </div>
                </div>

                {/* Whitelabel / Custom domain */}
                <div className="space-y-3 pt-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Domaine personnalisé (SaaS)</span>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={domainName}
                      onChange={(e) => setDomainName(e.target.value)}
                      placeholder="exemple: re2020.votre-agence.fr"
                      className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 font-semibold focus:border-emerald-500 outline-hidden"
                    />
                    <button
                      type="button"
                      onClick={() => alert(`Domaine DNS configuré pour pointer vers notre Cloud Run. En attente de propagation (SSL).`)}
                      className="bg-slate-900 border border-transparent hover:bg-slate-800 text-white font-bold text-[10px] uppercase tracking-wide px-3.5 rounded-xl transition-all cursor-pointer"
                    >
                      Associer DNS
                    </button>
                  </div>
                </div>

                {/* Theme brand customized for architectural agency */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold text-slate-405 text-slate-400 uppercase tracking-widest block">Couleur principale</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={logoColor}
                        onChange={(e) => setLogoColor(e.target.value)}
                        className="w-8 h-8 rounded-lg cursor-pointer border border-slate-200"
                      />
                      <span className="text-xs font-mono font-bold text-slate-700">{logoColor}</span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-sans">Statut publication</span>
                    <div className="flex items-center gap-2 mt-1">
                      <button
                        type="button"
                        onClick={() => setIsPublished(!isPublished)}
                        className={`w-10 h-5 rounded-full p-0.5 transition-colors duration-200 focus:outline-hidden ${isPublished ? 'bg-emerald-500' : 'bg-slate-300'}`}
                      >
                        <div className={`w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform duration-200 ${isPublished ? 'translate-x-5' : 'translate-x-0'}`} />
                      </button>
                      <span className="text-xs font-bold text-slate-700">{isPublished ? 'En Ligne 🚀' : 'Mode Sandbox'}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Step to Production checklist */}
            <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-xs space-y-4 text-left">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
                <CheckCircle className="w-5 h-5 text-emerald-600" />
                <h4 className="font-bold text-slate-900 text-sm tracking-tight font-display">Plan de mise en production de la Monétisation</h4>
              </div>

              <div className="space-y-3">
                <p className="text-xs text-slate-500 font-medium leading-relaxed">
                  Suivez cette marche à suivre simple pour encaisser vos premiers paiements réels via l'application :
                </p>

                <div className="space-y-2.5">
                  <div className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-slate-50 transition-colors">
                    <span className="w-5 h-5 rounded-full bg-emerald-100 border border-emerald-200 flex items-center justify-center text-[10px] font-bold text-emerald-800 mt-0.5">1</span>
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-slate-800 block">Configurez vos Produits Stripe</span>
                      <p className="text-[10px] text-slate-400 font-semibold leading-relaxed">Créer les plans recurrents dans votre tableau de bord Stripe avec les montants de 49€ et 149€.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-slate-50 transition-colors">
                    <span className="w-5 h-5 rounded-full bg-emerald-100 border border-emerald-200 flex items-center justify-center text-[10px] font-bold text-emerald-800 mt-0.5">2</span>
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-slate-800 block">Intégration d'un bouton de Check-out Direct</span>
                      <p className="text-[10px] text-slate-400 font-semibold leading-relaxed">Liez les boutons de plans à un lien de paiement Stripe Payment Links (idéal pour éviter d'écrire du code de paiement).</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-slate-50 transition-colors">
                    <span className="w-5 h-5 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-500 mt-0.5">3</span>
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-slate-500 block">Activez le mode paywall dynamique</span>
                      <p className="text-[10px] text-slate-400 font-semibold leading-relaxed">Brisez les fonctionnalités d'analyse d'éco-conception ou de l'import complet de fichiers pour inciter à payer.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-slate-50 transition-colors">
                    <span className="w-5 h-5 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-500 mt-0.5">4</span>
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-slate-500 block">Générez une landing page de conversion</span>
                      <p className="text-[10px] text-slate-400 font-semibold leading-relaxed">Publiez les fonctionnalités du projet sur vos réseaux ou envoyez par emailing pour capter de futures agences.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STRIPE SIMULATED CHECKOUT MODAL */}
      {showStripeModal && modalTargetTier && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-[200] p-4 text-left animate-fade-in">
          <div className="bg-white rounded-3xl shadow-xl border border-slate-200 w-full max-w-md p-6 relative overflow-hidden space-y-5">
            {/* Modal absolute glow */}
            <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-100/40 rounded-full blur-2xl" />

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                <span className="text-[10px] font-black text-emerald-700 bg-emerald-50 border border-emerald-150 px-2.5 py-0.5 rounded uppercase tracking-wider">
                  Stripe Sandbox Secure
                </span>
              </div>
              <h3 className="font-extrabold text-slate-900 text-base tracking-tight">Finaliser votre abonnement</h3>
              <p className="text-[11px] text-slate-400 font-medium">Vous mettez à niveau vers la formule <strong className="text-slate-800 font-bold">{modalTargetTier === 'pro' ? 'Pro Architecte' : 'Entreprise & BIM'}</strong>.</p>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-700 block">Total à régler (Simulation)</span>
                <span className="text-[10px] text-slate-400 font-medium">Frais réels : 0€ (Portail d'évaluation)</span>
              </div>
              <div className="text-right">
                <span className="text-lg font-black font-mono text-slate-900">{getPrice(modalTargetTier)} €</span>
                <span className="text-[9.5px] text-slate-400 block font-medium">/ mois</span>
              </div>
            </div>

            {/* Mock Credit Card Form */}
            <form onSubmit={processSimulatedPayment} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Numéro de carte</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800 outline-hidden focus:border-emerald-500 transition-colors"
                  />
                  <CreditCard className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Échéance</label>
                  <input
                    type="text"
                    required
                    placeholder="MM/AA"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-semibold text-slate-800 outline-hidden focus:border-emerald-500 transition-colors text-center"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Crypto (CVC)</label>
                  <input
                    type="test"
                    required
                    maxLength={3}
                    value={cardCvc}
                    onChange={(e) => setCardCvc(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-semibold text-slate-800 outline-hidden focus:border-emerald-500 transition-colors text-center"
                  />
                </div>
              </div>

              {paymentSuccess ? (
                <div className="bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-xl p-3 flex items-center justify-center gap-2 text-xs font-bold animate-fade-in shadow-2xs">
                  <CheckCircle className="w-4.5 h-4.5 text-emerald-600 block" />
                  <span>Validation de la transaction sandbox réussie !</span>
                </div>
              ) : (
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowStripeModal(false)}
                    className="flex-1 py-3 px-4 bg-slate-105 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold uppercase transition-all text-center cursor-pointer bg-slate-100"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={isPaying}
                    className="flex-2 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold uppercase tracking-wide transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {isPaying ? (
                      <>
                        <span className="w-4 h-4 border-2 border-white/35 border-t-white rounded-full animate-spin shrink-0" />
                        <span>Sécurisation...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4 text-emerald-100" />
                        <span>Débloquer le Plan</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
