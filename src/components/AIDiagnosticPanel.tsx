/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { FicheProject, AIDiagnostic } from '../types';
import { Cpu, CheckCircle2, AlertTriangle, XCircle, ArrowRight, Zap, RefreshCw, KeyRound } from 'lucide-react';

interface AIDiagnosticPanelProps {
  project: FicheProject;
  diagnostic: AIDiagnostic | null;
  onSetDiagnostic: (diag: AIDiagnostic | null) => void;
  onApplyAlternative: (materialId: string, replacementName: string, carbonSaving: number) => void;
}

export default function AIDiagnosticPanel({
  project,
  diagnostic,
  onSetDiagnostic,
  onApplyAlternative,
}: AIDiagnosticPanelProps) {
  const [loading, setLoading] = useState(false);
  const [errorMess, setErrorMess] = useState<string | null>(null);
  const [loadingStep, setLoadingStep] = useState(0);

  const steps = [
    'Établissement de la liaison avec le serveur d\'analyse...',
    'Extraction de l\'arbre des composants FDES du projet...',
    'Calcul des coefficients d\'émissions carbone Ic_construction...',
    'Modélisation thermique préliminaire de l\'isolation relative...',
    'Interrogation du modèle d\'ingénierie carbone Gemini...',
    'Formulation des recommandations bio-sourcées et géo-sourcées...',
  ];

  const triggerDiagnostic = async () => {
    setLoading(true);
    setErrorMess(null);
    setLoadingStep(0);

    // Dynamic rotation of loading steps for immersive user feedback
    const stepInterval = setInterval(() => {
      setLoadingStep((prev) => (prev < steps.length - 1 ? prev + 1 : prev));
    }, 2200);

    try {
      const response = await fetch('/api/gemini/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ project }),
      });

      const data = await response.json();
      clearInterval(stepInterval);

      if (!response.ok) {
        throw new Error(data.error || 'Erreur lors de la génération du diagnostic.');
      }

      onSetDiagnostic(data.diagnostic);
    } catch (err: any) {
      clearInterval(stepInterval);
      setErrorMess(err.message || 'Impossible de contacter l\'intelligence artificielle.');
    } finally {
      setLoading(false);
    }
  };

  const statusBadge = (status: 'conforme' | 'limite' | 'non_conforme') => {
    switch (status) {
      case 'conforme':
        return (
          <span className="inline-flex items-center gap-1 bg-emerald-100/80 text-emerald-800 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide">
            <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
            Conforme Seuil Visé
          </span>
        );
      case 'limite':
        return (
          <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-800 border border-amber-200 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide">
            <AlertTriangle className="w-4.5 h-4.5 text-amber-500 shrink-0" />
            Vigilance / Seuil Limite
          </span>
        );
      case 'non_conforme':
        return (
          <span className="inline-flex items-center gap-1 bg-rose-100 text-rose-800 border border-rose-200 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide">
            <XCircle className="w-4.5 h-4.5 text-rose-600 shrink-0" />
            Non Conforme RE2020
          </span>
        );
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-600 border-emerald-200 bg-emerald-50';
    if (score >= 55) return 'text-amber-600 border-amber-200 bg-amber-50';
    return 'text-rose-600 border-rose-200 bg-rose-50';
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-xs space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="flex items-center gap-3">
          <Cpu className="w-6 h-6 text-emerald-600" />
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Diagnostic d'Éco-Conception IA</h2>
            <p className="text-xs text-slate-400 font-medium">Analyse carbone avancée & recommandations de matériaux alternatifs</p>
          </div>
        </div>

        {!loading && (
          <button
            type="button"
            onClick={triggerDiagnostic}
            disabled={project.materials.length === 0}
            className={`cursor-pointer px-5 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
              project.materials.length === 0
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                : 'bg-slate-900 text-white hover:bg-slate-800 shadow-md hover:shadow-lg active:scale-98'
            }`}
          >
            <Zap className="w-4.5 h-4.5 fill-amber-400 text-amber-400" />
            <span>Lancer l'analyse éco-conception</span>
          </button>
        )}
      </div>

      {loading && (
        <div className="text-center py-16 space-y-6 bg-slate-50/50 border border-slate-100 rounded-3xl">
          <div className="relative w-16 h-16 mx-auto">
            <span className="absolute inset-0 border-4 border-emerald-100 rounded-full" />
            <span className="absolute inset-0 border-4 border-t-emerald-600 border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin" />
            <Cpu className="w-7 h-7 text-emerald-600 absolute inset-0 m-auto animate-pulse" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h4 className="text-sm font-semibold text-slate-800">Évaluation de l'empreinte par Gemini...</h4>
            <p className="text-xs text-slate-500 font-medium font-mono animate-fade-in text-center px-4">
              {steps[loadingStep]}
            </p>
          </div>
        </div>
      )}

      {errorMess && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 space-y-3.5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-rose-900">Une clé d'API est manquante</h4>
              <p className="text-xs text-rose-700 leading-relaxed font-semibold">
                {errorMess}
              </p>
            </div>
          </div>
          <div className="bg-white/80 rounded-xl p-3 border border-rose-100/50 flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-slate-500 shrink-0" />
            <p className="text-[11px] text-slate-500 font-medium">
              Ouvrez le menu <strong className="text-slate-700">Settings &gt; Secrets</strong> du workspace pour injecter <strong className="text-slate-700">GEMINI_API_KEY</strong>.
            </p>
          </div>
          <button
            type="button"
            onClick={triggerDiagnostic}
            className="text-xs font-bold text-rose-800 bg-rose-100 hover:bg-rose-100/80 px-4 py-2 rounded-lg transition-all flex items-center gap-1 ml-8 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Réessayer
          </button>
        </div>
      )}

      {!loading && !errorMess && diagnostic && (
        <div className="space-y-6 animate-fade-in">
          {/* SCORES ROW */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className={`border rounded-2xl p-4 text-center space-y-1 flex flex-col justify-center ${getScoreColor(diagnostic.globalScore)}`}>
              <span className="text-[9px] font-bold uppercase tracking-wider block opacity-75">Score Éco Global</span>
              <span className="text-3xl font-extrabold font-mono">{diagnostic.globalScore}/100</span>
            </div>

            <div className={`border rounded-2xl p-4 text-center space-y-1 flex flex-col justify-center ${getScoreColor(diagnostic.carbonEmbodiesScore)}`}>
              <span className="text-[9px] font-bold uppercase tracking-wider block opacity-75">Carbone Matériaux</span>
              <span className="text-3xl font-extrabold font-mono">{diagnostic.carbonEmbodiesScore}/100</span>
            </div>

            <div className={`border rounded-2xl p-4 text-center space-y-1 flex flex-col justify-center ${getScoreColor(diagnostic.carbonOperationalScore)}`}>
              <span className="text-[9px] font-bold uppercase tracking-wider block opacity-75">Carbone Exploitation</span>
              <span className="text-3xl font-extrabold font-mono">{diagnostic.carbonOperationalScore}/100</span>
            </div>

            <div className={`border rounded-2xl p-4 text-center space-y-1 flex flex-col justify-center ${getScoreColor(diagnostic.thermalPerformanceScore)}`}>
              <span className="text-[9px] font-bold uppercase tracking-wider block opacity-75">Performance Thermique</span>
              <span className="text-3xl font-extrabold font-mono">{diagnostic.thermalPerformanceScore}/100</span>
            </div>
          </div>

          {/* SYNTHESE */}
          <div className="bg-slate-50 rounded-2xl border border-slate-100 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/50 pb-3">
              <h3 className="font-bold text-slate-800 text-sm">Synthèse Éco-Conception de l'expert</h3>
              {statusBadge(diagnostic.re2020Status)}
            </div>
            <p className="text-xs font-semibold text-slate-700 leading-relaxed leading-[1.6]">
              {diagnostic.analysisSummary}
            </p>
            <div className="text-xs bg-emerald-50 text-emerald-800 font-medium px-3.5 py-2.5 rounded-xl border border-emerald-100 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>Analyse de performance réglementaire : </strong> {diagnostic.re2020Explanation}</span>
            </div>
          </div>

          {/* POINTS FORTS ET PISTES */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h3 className="font-bold text-emerald-800 text-xs uppercase tracking-wider">
                ✅ Points Forts du concept
              </h3>
              <ul className="space-y-2">
                {diagnostic.pointsForts.map((pt, i) => (
                  <li key={i} className="text-xs font-semibold text-slate-600 flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0 mt-1.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="font-bold text-amber-800 text-xs uppercase tracking-wider">
                ⚡ Pistes d'optimisation carbone
              </h3>
              <ul className="space-y-2">
                {diagnostic.pistesAmelioration.map((ps, i) => (
                  <li key={i} className="text-xs font-semibold text-slate-600 flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0 mt-1.5" />
                    <span>{ps}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* DYNAMIC RECOMMENDATIONS AND REPLACEMENTS */}
          {diagnostic.alternatives && diagnostic.alternatives.length > 0 && (
            <div className="space-y-4 pt-4 border-t border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm">
                Propositions d'Alternatives Bas-Carbone Matériaux
              </h3>
              <p className="text-xs font-medium text-slate-500">
                L'IA a identifié des matériaux alternatifs. Vous pouvez cliquer sur "Appliquer" pour mettre à jour instantanément la fiche environnementale et les graphiques.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {diagnostic.alternatives.map((alt, i) => (
                  <div
                    key={i}
                    className="bg-white hover:bg-slate-50/50 border border-slate-200/90 rounded-xl p-4 transition-all flex flex-col justify-between gap-3.5"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider truncate max-w-[150px]">
                          Matériau d'origine: {alt.originalMaterialName}
                        </span>
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full font-mono border border-emerald-200 shrink-0">
                          -{alt.carbonSaving}% de CO₂
                        </span>
                      </div>

                      <div className="flex items-center gap-2 font-bold text-xs text-slate-800">
                        <span className="text-rose-600 line-through truncate max-w-[124px]">{alt.originalMaterialName}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="text-emerald-700">{alt.suggestedMaterial}</span>
                      </div>

                      <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
                        {alt.reason}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onApplyAlternative(alt.originalMaterialId, alt.suggestedMaterial, alt.carbonSaving)}
                      className="cursor-pointer text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-100 py-1.5 rounded-lg text-center transition-all w-full flex items-center justify-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3 animate-spin-hover" />
                      <span>Appliquer cette solution alternative</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {!loading && !diagnostic && !errorMess && (
        <div className="text-center py-12 text-xs text-slate-400 font-medium border border-dashed border-slate-200 rounded-2xl bg-slate-50/50 space-y-1">
          <p>L'analyse éco-conception est prête à être exécutée.</p>
          <p>Cliquez sur le bouton "Lancer l'analyse éco-conception" en haut à droite.</p>
        </div>
      )}
    </div>
  );
}
