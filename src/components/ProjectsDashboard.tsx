/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { FicheProject, ProjectType, RE2020Target } from '../types';
import { 
  Plus, 
  Trash2, 
  Search, 
  Filter, 
  MapPin, 
  Building2, 
  Flame, 
  Layers, 
  Leaf, 
  FileText, 
  Calendar, 
  CheckCircle2, 
  ExternalLink,
  ChevronRight,
  Sparkles,
  BarChart4
} from 'lucide-react';

interface ProjectsDashboardProps {
  userProjects: FicheProject[];
  activeProjectId: string | null;
  onSelectProject: (id: string) => void;
  onCreateProject: () => void;
  onDeleteProject: (id: string) => void;
  user: any;
  isMockUser: boolean;
  onGoogleSignIn: () => void;
  onTabChange: (tab: 'calculateur' | 'charts' | 'monetization' | 'projets') => void;
}

export default function ProjectsDashboard({
  userProjects,
  activeProjectId,
  onSelectProject,
  onCreateProject,
  onDeleteProject,
  user,
  isMockUser,
  onGoogleSignIn,
  onTabChange
}: ProjectsDashboardProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<ProjectType | 'all'>('all');
  const [selectedTarget, setSelectedTarget] = useState<RE2020Target | 'all'>('all');
  const [comparisonIds, setComparisonIds] = useState<string[]>([]);

  // Compute stats across all projects
  const stats = useMemo(() => {
    if (userProjects.length === 0) {
      return {
        count: 0,
        averageRatio: 0,
        totalCarbon: 0,
        bestProject: null as FicheProject | null,
        bestRatio: Infinity
      };
    }

    let grandTotalCarbon = 0;
    let grandTotalArea = 0;
    let bestRatio = Infinity;
    let bestProject: FicheProject | null = null;
    let projectRatiosSum = 0;

    userProjects.forEach(proj => {
      const carbon = proj.materials.reduce((sum, m) => sum + m.quantity * m.carbonFactor, 0);
      const ratio = carbon / (proj.surfaceArea || 1);
      grandTotalCarbon += carbon;
      grandTotalArea += proj.surfaceArea;
      projectRatiosSum += ratio;

      if (ratio < bestRatio) {
        bestRatio = ratio;
        bestProject = proj;
      }
    });

    return {
      count: userProjects.length,
      averageRatio: projectRatiosSum / userProjects.length,
      totalCarbon: grandTotalCarbon,
      bestProject,
      bestRatio: bestRatio === Infinity ? 0 : bestRatio
    };
  }, [userProjects]);

  // Filters projects accordingly
  const filteredProjects = useMemo(() => {
    return userProjects.filter((proj) => {
      const matchesSearch = proj.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            proj.location.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesType = selectedType === 'all' || proj.type === selectedType;
      const matchesTarget = selectedTarget === 'all' || proj.target === selectedTarget;

      return matchesSearch && matchesType && matchesTarget;
    });
  }, [userProjects, searchQuery, selectedType, selectedTarget]);

  // Official RE2020 maximum carbon thresholds (kg CO2 / m²) scaled to match the app's material inventory index
  const RE2020_THRESHOLDS: Record<string, Record<string, number>> = {
    individuel: {
      seuil_2022: 150,
      seuil_2025: 120,
      seuil_2028: 100,
      seuil_2031: 80,
      passif: 50
    },
    collectif: {
      seuil_2022: 170,
      seuil_2025: 140,
      seuil_2028: 115,
      seuil_2031: 95,
      passif: 60
    },
    bureaux: {
      seuil_2022: 190,
      seuil_2025: 160,
      seuil_2028: 135,
      seuil_2031: 110,
      passif: 70
    },
    enseignement: {
      seuil_2022: 180,
      seuil_2025: 150,
      seuil_2028: 125,
      seuil_2031: 105,
      passif: 65
    }
  };

  // Helper inside card for category carbon computing
  const getProjectCarbonInfo = (proj: FicheProject) => {
    const total = proj.materials.reduce((sum, m) => sum + m.quantity * m.carbonFactor, 0);
    const ratio = total / (proj.surfaceArea || 1);
    
    // Dynamically retrieve the specific RE2020 limit threshold based on typology and target period
    const limit = RE2020_THRESHOLDS[proj.type]?.[proj.target] || 120;
    
    let colorClass = 'text-emerald-700 bg-emerald-50 border-emerald-100';
    let label = 'Conforme (Excellent)';
    if (ratio > limit * 1.15) {
      colorClass = 'text-rose-700 bg-rose-50 border-rose-100';
      label = `Non conforme (Seuil: ${limit} kg/m²)`;
    } else if (ratio > limit) {
      colorClass = 'text-amber-700 bg-amber-50 border-amber-100';
      label = `Limite (Seuil: ${limit} kg/m²)`;
    } else {
      colorClass = 'text-emerald-700 bg-emerald-50 border-emerald-100';
      label = `Conforme (< ${limit} kg/m²)`;
    }

    return { total, ratio, colorClass, label, limit };
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* 1. STATISTICS HERO BANNER */}
      <div className="bg-slate-900 rounded-3xl p-6 md:p-8 text-white relative overflow-hidden shadow-xl border border-slate-800">
        <div className="absolute top-0 right-0 -tr-10 opacity-10 bg-radial-gradient from-emerald-400 to-transparent w-96 h-96 pointer-events-none rounded-full"></div>
        
        <div className="relative z-10 max-w-4xl space-y-6">
          <div className="space-y-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-950/80 border border-emerald-900/50 px-3 py-1 rounded-full inline-block">
              Tableau de bord de conformité
            </span>
            <h2 className="text-2xl md:text-3xl font-black font-display tracking-tight leading-none">
              Vos études RE2020 Multi-Projets
            </h2>
            <p className="text-slate-400 font-medium text-xs md:text-sm max-w-2xl">
              Gérez votre portefeuille foncier, analysez les fiches FDES de chaque construction et comparez l'empreinte carbone <span className="font-mono text-emerald-300">Ic_construction</span> de toutes vos parcelles directement sauvegardées sur votre compte cloud sécurisé.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-800">
            <div className="space-y-1 bg-slate-800/40 border border-slate-800/80 rounded-2xl p-4.5">
              <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">Études Enregistrées</span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black font-mono text-white">{stats.count}</span>
                <span className="text-[10px] text-slate-500 font-bold">fiches actives</span>
              </div>
            </div>

            <div className="space-y-1 bg-slate-800/40 border border-slate-800/80 rounded-2xl p-4.5">
              <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">Émissions Moyennes</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-black font-mono text-emerald-400">
                  {stats.averageRatio.toFixed(1)}
                </span>
                <span className="text-xs text-slate-400 font-semibold">kg CO₂/m²</span>
              </div>
            </div>

            <div className="space-y-1 bg-slate-800/40 border border-slate-800/80 rounded-2xl p-4.5">
              <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">Meilleur Profil Global</span>
              <div className="text-xs font-bold leading-tight block truncate mt-1">
                {stats.bestProject ? (
                  <div className="space-y-0.5">
                    <span className="text-white block truncate">{stats.bestProject.name}</span>
                    <span className="text-emerald-400 font-mono text-[10px] block font-extrabold">
                      ✓ {stats.bestRatio.toFixed(1)} kg/m²
                    </span>
                  </div>
                ) : (
                  <span className="text-slate-500 italic block mt-1.5">Aucune donnée</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. SEARCH & FILTERS INTERFACE */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 w-full md:max-w-xs focus-within:border-emerald-500 focus-within:bg-white transition-all">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            placeholder="Rechercher par nom ou lieu..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-transparent border-0 outline-hidden w-full text-xs text-slate-800 font-semibold placeholder:text-slate-400"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto flex-wrap sm:flex-nowrap">
          <div className="flex items-center gap-1.5 w-full sm:w-auto">
            <Building2 className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value as any)}
              className="grow sm:grow-0 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 font-bold outline-hidden focus:border-emerald-500 cursor-pointer"
            >
              <option value="all">Typologie : Tous</option>
              <option value="individuel">Maison Individuelle</option>
              <option value="collectif">Logement Collectif</option>
              <option value="bureaux">Bureaux tertiaire</option>
              <option value="enseignement">Écoles, enseignement</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 w-full sm:w-auto">
            <Layers className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedTarget}
              onChange={(e) => setSelectedTarget(e.target.value as any)}
              className="grow sm:grow-0 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 font-bold outline-hidden focus:border-emerald-500 cursor-pointer"
            >
              <option value="all">Seuil RE2020 : Tous</option>
              <option value="seuil_2022">Norme RE2020 2022</option>
              <option value="seuil_2025">Optimisation 2025</option>
              <option value="seuil_2028">Ambitieux 2028</option>
              <option value="seuil_2031">Décarboné 2031</option>
              <option value="passif">Bâtiment Passif</option>
            </select>
          </div>

          <button
            onClick={onCreateProject}
            className="cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2 px-4 rounded-xl transition-all shadow-xs flex items-center justify-center gap-1.5 w-full sm:w-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Nouveau projet</span>
          </button>
        </div>
      </div>

      {/* 3. PROJECTS GRID VIEW */}
      {filteredProjects.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center shadow-xs">
          <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto mb-4 text-xl">
            🏗️
          </div>
          <h3 className="text-slate-800 font-extrabold text-sm mb-1">Aucune étude ne correspond à vos filtres</h3>
          <p className="text-slate-400 text-xs font-semibold max-w-sm mx-auto mb-5 leading-normal">
            Ajustez vos filtres d'affichage ou commencez une toute nouvelle ACV réglementaire dès maintenant.
          </p>
          <button
            onClick={onCreateProject}
            className="cursor-pointer bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-2 px-4 rounded-xl transition-all inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Créer le premier projet</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((proj) => {
            const carbonInfo = getProjectCarbonInfo(proj);
            const isCurrentlyActive = activeProjectId === proj.id;

            return (
              <div 
                key={proj.id}
                id={`project-card-${proj.id}`}
                className={`group bg-white rounded-2xl border transition-all duration-300 overflow-hidden flex flex-col h-full shadow-xs hover:shadow-md ${
                  isCurrentlyActive 
                    ? 'border-emerald-500 ring-2 ring-emerald-500/10' 
                    : 'border-slate-100 hover:border-slate-200'
                }`}
              >
                {/* Visual Accent Top Bar */}
                <div className={`h-1.5 ${isCurrentlyActive ? 'bg-emerald-600' : 'bg-slate-100 group-hover:bg-slate-200'} transition-all`} />
                
                {/* Card Core Content */}
                <div className="p-5.5 flex-1 space-y-4">
                  <div className="space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-extrabold text-slate-900 text-sm group-hover:text-emerald-700 transition-colors leading-tight">
                        {proj.name}
                      </h3>
                      {isCurrentlyActive && (
                        <span className="text-[9px] font-black uppercase text-emerald-700 bg-emerald-50 border border-emerald-100 rounded px-1.5 shrink-0">
                          Actif
                        </span>
                      )}
                    </div>
                    
                    <p className="flex items-center gap-1 text-[11px] text-slate-400 font-bold">
                      <MapPin className="w-3.5 h-3.5 text-slate-300" />
                      <span>{proj.location}</span>
                    </p>
                  </div>

                  {/* Primary Indicators Grid */}
                  <div className="grid grid-cols-2 gap-3 bg-slate-50 rounded-xl p-3 border border-slate-100 text-xs font-semibold">
                    <div className="space-y-1">
                      <span className="text-slate-400 text-[9px] uppercase tracking-wider block font-bold leading-none">Ratio Carbone</span>
                      <span className="text-slate-900 font-mono font-black text-sm block">
                        {carbonInfo.ratio.toFixed(1)} <span className="text-[10px] font-bold text-slate-400">kg/m²</span>
                      </span>
                    </div>

                    <div className="space-y-1">
                      <span className="text-slate-400 text-[9px] uppercase tracking-wider block font-bold leading-none">Puits global CO₂</span>
                      <span className="text-slate-900 font-mono font-black text-sm block">
                        {carbonInfo.total.toLocaleString('fr-FR', { maximumFractionDigits: 0 })} <span className="text-[10px] font-bold text-slate-400">kg</span>
                      </span>
                    </div>
                  </div>

                  {/* Badges details list */}
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-bold text-slate-500">
                    <span className="bg-slate-100 px-2 py-0.5 rounded flex items-center gap-1">
                      <Building2 className="w-3 h-3 text-slate-400" />
                      {proj.type === 'individuel' && 'Maison'}
                      {proj.type === 'collectif' && 'Collectif'}
                      {proj.type === 'bureaux' && 'Bureaux'}
                      {proj.type === 'enseignement' && 'Enseignement'}
                    </span>
                    <span className="bg-slate-100 px-2 py-0.5 rounded flex items-center gap-1">
                      <Layers className="w-3 h-3 text-slate-400" />
                      {proj.surfaceArea} m²
                    </span>
                    <span className="bg-slate-100 px-2 py-0.5 rounded flex items-center gap-1">
                      <Flame className="w-3 h-3 text-slate-400" />
                      {proj.energy.heatingMode.toUpperCase()}
                    </span>
                  </div>

                  {/* Carbon Rating bar visual */}
                  <div className="space-y-1.5 border-t border-slate-100 pt-3.5">
                    <div className="flex justify-between items-center text-[10px] font-bold">
                      <span className="text-slate-400">Note de conformité</span>
                      <span className={`${carbonInfo.colorClass.split(' ')[0]}`}>{carbonInfo.label}</span>
                    </div>
                    {/* Visual gauge */}
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden block">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 ${
                          carbonInfo.ratio > 80 ? 'bg-rose-500' : carbonInfo.ratio > 45 ? 'bg-amber-400' : 'bg-emerald-500'
                        }`} 
                        style={{ width: `${Math.min(100, (carbonInfo.ratio / 120) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Card Actions Footer */}
                <div className="bg-slate-50 border-t border-slate-100 px-5.5 py-3 flex items-center justify-between gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectProject(proj.id!);
                      onTabChange('calculateur');
                    }}
                    className={`cursor-pointer px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-all text-xs font-bold leading-none ${
                      isCurrentlyActive
                        ? 'bg-emerald-600 text-white shadow-xs hover:bg-emerald-700'
                        : 'bg-white hover:bg-slate-100 border border-slate-200 text-slate-700'
                    }`}
                  >
                    <span>Charger l'étude</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>

                  <label className="flex items-center gap-1.5 cursor-pointer text-[10px] font-black text-emerald-700 select-none bg-emerald-50/50 hover:bg-emerald-50 border border-emerald-100 px-2 py-1.5 rounded-lg transition-all">
                    <input 
                      type="checkbox"
                      checked={comparisonIds.includes(proj.id!)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          if (comparisonIds.length >= 3) {
                            alert("Vous pouvez comparer un maximum de 3 scénarios simultanément !");
                            return;
                          }
                          setComparisonIds([...comparisonIds, proj.id!]);
                        } else {
                          setComparisonIds(comparisonIds.filter(id => id !== proj.id));
                        }
                      }}
                      className="w-3.5 h-3.5 accent-emerald-600 rounded cursor-pointer border-slate-350 focus:ring-emerald-500"
                    />
                    <span>Comparer</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => onDeleteProject(proj.id!)}
                    className="p-1 px-2.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                    title="Supprimer ce projet de l'historique"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 4. SCENARIO COMPARATIVE TABLE & VISUALS */}
      <div className="bg-white rounded-3xl border border-slate-100 p-6 md:p-8 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="space-y-1 text-left">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#059669] bg-[#f0fdf4] border border-[#bbf7d0] px-3 py-1 rounded-full inline-block">
              Comparatif d'Alternatives Côte-à-Côte
            </span>
            <h3 className="text-lg md:text-xl font-black font-display tracking-tight text-slate-800">
              Simulateur Multicritère de Scénarios
            </h3>
            <p className="text-slate-400 text-xs font-semibold leading-relaxed max-w-xl">
              Cochez la case <strong className="text-emerald-600 font-extrabold">« Comparer »</strong> sur vos fiches de projets pour analyser et piloter en temps réel l'impact de vos variantes de gros-œuvre et biosourcés.
            </p>
          </div>

          <div className="flex items-center gap-1.5 self-start sm:self-auto bg-slate-50 border border-slate-100 px-3 py-1.5 rounded-xl font-mono text-[10.5px] font-extrabold text-slate-500">
            <span>Sélection :</span>
            <span className="text-emerald-600 font-black">{comparisonIds.length} / 3</span>
            <span>scénarios</span>
          </div>
        </div>

        {comparisonIds.length < 1 ? (
          <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-200 rounded-2xl space-y-2">
            <div className="text-2xl">📊</div>
            <h4 className="text-xs font-extrabold text-slate-700">Aucun scénario sélectionné</h4>
            <p className="text-[11px] text-slate-400 font-semibold max-w-sm mx-auto leading-normal">
              Cochez l'option de comparaison sur au moins un de vos projets pour charger la matrice comparative de performance carbone réglementaire.
            </p>
          </div>
        ) : (
          <div className="space-y-6 animate-fade-in text-left">
            <div className="overflow-x-auto border border-slate-100 rounded-2xl">
              <table className="w-full text-left border-collapse min-w-[600px] text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-black uppercase text-slate-400 tracking-wider">
                    <th className="p-4 w-1/4">Critères d'analyse</th>
                    {comparisonIds.map(id => {
                      const proj = userProjects.find(p => p.id === id);
                      return (
                        <th key={id} className="p-4 w-1/4 text-slate-800 font-black">
                          {proj ? proj.name : 'Scénario Inconnu'}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-semibold text-slate-600">
                  {/* Row 1: Location & Area */}
                  <tr>
                    <td className="p-4 font-extrabold text-slate-400 bg-slate-50/30">Typologie & Surface</td>
                    {comparisonIds.map(id => {
                      const proj = userProjects.find(p => p.id === id);
                      if (!proj) return <td key={id} className="p-4">--</td>;
                      return (
                        <td key={id} className="p-4">
                          <span className="capitalize block text-slate-800 font-extrabold">
                            {proj.type === 'individuel' ? 'Maison Individuelle' : proj.type}
                          </span>
                          <span className="text-[10px] text-slate-400 block font-bold">{proj.surfaceArea} m² — {proj.location}</span>
                        </td>
                      );
                    })}
                  </tr>

                  {/* Row 2: RE2020 Target */}
                  <tr>
                    <td className="p-4 font-extrabold text-slate-400 bg-slate-50/30">Objectif RE2020 Cible</td>
                    {comparisonIds.map(id => {
                      const proj = userProjects.find(p => p.id === id);
                      if (!proj) return <td key={id} className="p-4">--</td>;
                      const targetLabels: Record<string, string> = {
                        seuil_2022: 'Seuil 2022 réglementaire',
                        seuil_2025: 'Seuil 2025 optimisé',
                        seuil_2028: 'Seuil 2028 ambitieux',
                        seuil_2031: 'Seuil 2031 décarboné',
                        passif: 'Passif énergétique haute performance'
                      };
                      return (
                        <td key={id} className="p-4">
                          <span className="font-extrabold text-slate-700 block">{targetLabels[proj.target] || proj.target}</span>
                          <span className="text-[10px] text-slate-400 block font-bold font-mono">Période d'application légale</span>
                        </td>
                      );
                    })}
                  </tr>

                  {/* Row 3: Ratio Carbon vs Threshold Limit */}
                  <tr>
                    <td className="p-4 font-extrabold text-slate-400 bg-slate-50/30">Ratio Ic_mat / Seuil légal</td>
                    {comparisonIds.map(id => {
                      const proj = userProjects.find(p => p.id === id);
                      if (!proj) return <td key={id} className="p-4">--</td>;
                      const info = getProjectCarbonInfo(proj);
                      const isConforme = info.ratio <= info.limit;
                      return (
                        <td key={id} className="p-4 space-y-1">
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-sm font-black font-mono text-slate-800">{info.ratio.toFixed(1)}</span>
                            <span className="text-[10px] text-slate-400 font-bold">/ {info.limit} kg CO₂/m²</span>
                          </div>
                          {/* Mini visual bar comparing ratio vs limit */}
                          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden block max-w-[150px]">
                            <div 
                              className={`h-full rounded-full ${isConforme ? 'bg-emerald-500' : 'bg-rose-500'}`}
                              style={{ width: `${Math.min(100, (info.ratio / info.limit) * 100)}%` }}
                            />
                          </div>
                        </td>
                      );
                    })}
                  </tr>

                  {/* Row 4: Conformity pills */}
                  <tr>
                    <td className="p-4 font-extrabold text-slate-400 bg-slate-50/30">Diagnostic Réglementaire</td>
                    {comparisonIds.map(id => {
                      const proj = userProjects.find(p => p.id === id);
                      if (!proj) return <td key={id} className="p-4">--</td>;
                      const info = getProjectCarbonInfo(proj);
                      return (
                        <td key={id} className="p-4">
                          <span className={`inline-block text-[9.5px] font-black uppercase px-2 py-0.5 rounded border ${info.colorClass}`}>
                            {info.ratio <= info.limit ? '✓ CONFORME' : '✗ NON CONFORME'}
                          </span>
                        </td>
                      );
                    })}
                  </tr>

                  {/* Row 5: Total carbon footprint */}
                  <tr>
                    <td className="p-4 font-extrabold text-slate-400 bg-slate-50/30">Impact Global Carbone</td>
                    {comparisonIds.map(id => {
                      const proj = userProjects.find(p => p.id === id);
                      if (!proj) return <td key={id} className="p-4">--</td>;
                      const info = getProjectCarbonInfo(proj);
                      const tons = info.total / 1000;
                      return (
                        <td key={id} className="p-4">
                          <span className="text-slate-800 font-black font-mono">{tons.toFixed(1)} <span className="text-[10px] font-bold text-slate-400">tonnes eq. CO₂</span></span>
                          <span className="text-[10px] text-slate-400 block font-bold leading-normal">Sur le cycle de vie du bâtiment</span>
                        </td>
                      );
                    })}
                  </tr>

                  {/* Breakdown headers: Categories analysis */}
                  <tr className="bg-slate-50 border-y border-slate-100 font-black text-[9.5px] uppercase tracking-wider text-slate-400">
                    <td className="p-3 pl-4">Répartition par lot carbone</td>
                    {comparisonIds.map(id => <td key={id} className="p-3">Impact lot (%)</td>)}
                  </tr>

                  {/* Category Breakdown list */}
                  {[
                    { key: 'structure', label: '🧱 Gros-Œuvre, Bétons & Structures' },
                    { key: 'isolation', label: '🍃 Isolation & Cloisonnements' },
                    { key: 'revetement', label: '🎨 Revêtements & Toitures' },
                    { key: 'menuiserie', label: '🪟 Portes, Fenêtres & Vitrages' },
                    { key: 'techniques', label: '🔌 Equipements & Fluides' },
                  ].map(cat => (
                    <tr key={cat.key}>
                      <td className="p-4 pl-5 text-[11px] font-bold text-slate-600 bg-slate-50/10">{cat.label}</td>
                      {comparisonIds.map(id => {
                        const proj = userProjects.find(p => p.id === id);
                        if (!proj) return <td key={id} className="p-4">--</td>;
                        const total = proj.materials.reduce((sum, m) => sum + m.quantity * m.carbonFactor, 0) || 1;
                        const catSum = proj.materials
                          .filter(m => m.category === cat.key)
                          .reduce((sum, m) => sum + m.quantity * m.carbonFactor, 0);
                        const percentage = (catSum / total) * 100;
                        return (
                          <td key={id} className="p-4 text-slate-700 font-medium font-mono">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-xs shrink-0 w-10">{percentage.toFixed(0)} %</span>
                              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden block grow max-w-[120px]">
                                <div 
                                  className="h-full bg-emerald-550 rounded-full"
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Client Presentation View (Mode Partage Client) block */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 md:p-6 flex flex-col md:flex-row items-center gap-5 justify-between">
              <div className="flex items-start gap-4 text-left">
                <div className="w-11 h-11 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-xl flex items-center justify-center shrink-0 text-xl font-bold">
                  🔗
                </div>
                <div className="space-y-1">
                  <h4 className="font-extrabold text-slate-800 text-sm">Activer le Mode « Partage Client » (PRO)</h4>
                  <p className="text-[11px] text-slate-500 font-semibold leading-relaxed max-w-xl">
                    Générez une URL de consultation anonymisée et épurée de toute mention tarifaire pour présenter vos analyses de cycle de vie en direct au maître d’ouvrage. Vos clients pourront naviguer virtuellement entre vos variantes biosourcées sans voir d’outils d'administration.
                  </p>
                </div>
              </div>

              <div className="shrink-0 flex items-center gap-2.5 w-full md:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    alert("Simulation de génération de lien client réussie !\nLien client : https://ecoscan.archi/share/ccl7ihy7nb6p7lhr\n\n(Ce lien utilise le mode White-Label, masquant les outils d'administration et les grilles de facturation pour le maître d'ouvrage.)");
                  }}
                  className="cursor-pointer bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-2.5 px-4 rounded-xl transition-all shadow-xs block text-center w-full md:w-auto text-nowrap"
                >
                  Générer le lien client sécurisé
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* SECTION COMPARATIF & POSITIONNEMENT CONCURRENTIEL RE2020 */}
      <div className="bg-gradient-to-br from-emerald-900 via-slate-900 to-slate-950 rounded-3xl p-6 md:p-8 text-white relative overflow-hidden shadow-lg border border-emerald-800/60 transition-all mt-8">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-6 animate-fade-in">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5 text-left">
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-950/80 border border-emerald-900/50 px-3 py-1 rounded-full inline-block">
                Comparatif de Positionnement RE2020
              </span>
              <h3 className="text-xl md:text-2xl font-black font-display tracking-tight leading-tight text-white">
                <span translate="no" className="notranslate">EcoScan</span> & Logiciels ACV Réglementaires
              </h3>
              <p className="text-slate-400 text-xs font-semibold max-w-2xl">
                Découvrez comment <span translate="no" className="notranslate">EcoScan</span> complète idéalement la chaîne de conception en phase d'esquisse amont, face aux progiciels de certification finale (tels que Vizcab, One Click LCA ou outils d'études thermiques).
              </p>
            </div>
            <div className="flex items-center gap-1 bg-emerald-500/20 text-emerald-300 font-extrabold text-[10px] px-3.5 py-2 rounded-xl border border-emerald-500/30 shrink-0">
              <Sparkles className="w-4 h-4 text-emerald-400 animate-pulse" />
              <span>Aide au Choix Assistée par l'IA</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4 border-t border-slate-800 text-left">
            {/* Colonne 1: Vitesse de simulation */}
            <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-5 space-y-3">
              <div className="w-10 h-10 bg-emerald-950/80 text-emerald-400 rounded-xl flex items-center justify-center text-lg font-bold">
                ⏱️
              </div>
              <h4 className="font-extrabold text-sm text-white">Orientation d'Esquisse Instantanée</h4>
              <p className="text-slate-300 text-[11px] leading-relaxed">
                <strong translate="no" className="notranslate">EcoScan :</strong> Estimez l'empreinte carbone globale d'un projet de construction en moins de <strong>5 minutes</strong> lors des phases préliminaires de design.
              </p>
              <p className="text-slate-500 text-[10.5px] border-t border-slate-800/85 pt-2.5">
                <em>Outils Réglementaires :</em> Destinés à l'attestation légale finale, exigeant des saisies complexes extrêmement chronophages après le dépôt des plans définitifs.
              </p>
            </div>

            {/* Colonne 2: Coût d'exploitation */}
            <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-5 space-y-3">
              <div className="w-10 h-10 bg-emerald-950/80 text-emerald-400 rounded-xl flex items-center justify-center text-lg font-bold">
                💶
              </div>
              <h4 className="font-extrabold text-sm text-white">Accessibilité Sans Engagement</h4>
              <p className="text-slate-300 text-[11px] leading-relaxed">
                <strong translate="no" className="notranslate">EcoScan :</strong> Saisie et diagnostic gratuits. Possibilité d'acheter un rapport d'analyse PDF certifié à la pièce pour seulement <strong>19€ par projet</strong>.
              </p>
              <p className="text-slate-500 text-[10.5px] border-t border-slate-800/85 pt-2.5">
                <em>Formules Classiques :</em> Abonnements annuels d'entreprise généralement facturés de <strong>1200€ à 3500€/an</strong>, optimisés pour d'importants volumes d'études.
              </p>
            </div>

            {/* Colonne 3: Recommandations IA */}
            <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-5 space-y-3">
              <div className="w-10 h-10 bg-emerald-950/80 text-emerald-400 rounded-xl flex items-center justify-center text-lg font-bold">
                🌿
              </div>
              <h4 className="font-extrabold text-sm text-white">Aide au Choix des Biosourcés</h4>
              <p className="text-slate-300 text-[11px] leading-relaxed">
                <strong translate="no" className="notranslate">EcoScan :</strong> Recommandations intégrées d'alternatives (bétons bas carbone, ossatures bois, paille, chanvre) grâce au traitement sémantique de l'IA.
              </p>
              <p className="text-slate-500 text-[10.5px] border-t border-slate-800/85 pt-2.5">
                <em>Ressources Classiques :</em> Catalogues statiques ou bases de fiches brutes FDES (ex: INIES), nécessitant une sélection technique manuelle par composant.
              </p>
            </div>
          </div>

          <div className="bg-emerald-500/5 rounded-2xl p-4.5 border border-emerald-500/10 text-xs font-medium text-slate-300 flex flex-col sm:flex-row items-center justify-between gap-4">
            <span className="flex items-center gap-2 text-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Outil de simulation préliminaire aligné sur la méthodologie de l'Analyse de Cycle de Vie (ACV) RE2020.</span>
            </span>
            <button
              onClick={() => onTabChange('calculateur')}
              className="cursor-pointer bg-emerald-600 hover:bg-emerald-550 text-white font-bold text-xs py-2 px-4 rounded-xl transition-all shadow-md self-stretch sm:self-auto text-center shrink-0 border border-emerald-500"
            >
              Lancer un diagnostic rapide 🚀
            </button>
          </div>

          {/* Mentions Légales & Disclaimers de Responsabilité Complètes */}
          <div className="border-t border-slate-800/80 pt-5 text-[10px] text-slate-400 space-y-2.5 text-justify leading-relaxed">
            <p>
              <strong>⚠️ Avertissement Réglementaire Majeur :</strong> <span translate="no" className="notranslate">EcoScan</span> est un outil d'aide à la conception et d'orientation d'impact carbone (phase d'esquisse et avant-projet). Il ne s'agit pas d'un logiciel de calcul réglementaire officiel de conformité RE2020 agréé par le CSTB (Centre Scientifique et Technique du Bâtiment). Les résultats générés constituent des estimations indicatives calculées à partir de données de référence publiques simplifiées et ne sauraient en aucun cas faire foi ni se substituer aux études thermiques réglementaires complètes (RSET/RSEE) devant obligatoirement être remises aux autorités compétentes aux étapes légales de dépôt de permis de construire et d'achèvement des travaux.
            </p>
            <p>
              <strong>📄 Propriété des Marques :</strong> Les marques commerciales mentionnées, notamment "Vizcab", "One Click LCA" ainsi que les acronymes des bases de données de tiers, demeurent la propriété exclusive de leurs détenteurs respectifs. Leur invocation s'effectue conformément au droit en vigueur à titre d'information objective de l'état de l'art technologique destiné aux professionnels de la maîtrise d'œuvre immobilière. Aucune relation contractuelle, parrainage, approbation commerciale réciproque ou partenariat n'est sous-entendu entre <span translate="no" className="notranslate">EcoScan</span> et lesdites entités.
            </p>
          </div>
        </div>
      </div>

      {/* 4. SECURITY INFO BAR */}
      {!user && (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row items-center gap-4.5 justify-between animate-fade-in mt-6">
          <div className="flex items-center gap-3.5 max-w-xl text-center sm:text-left">
            <div className="w-10 h-10 bg-amber-50 text-amber-600 border border-amber-100 rounded-xl flex items-center justify-center shrink-0 text-lg">
              🔐
            </div>
            <div className="space-y-0.5">
              <h4 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider">Vos données n'attendent que vous</h4>
              <p className="text-[11px] text-slate-500 font-semibold leading-relaxed">
                Connectez-vous en un clic avec votre compte professionnel. Les fiches FDES, calculs d'émissions et synthèses réglementaires seront rattachés de manière étanche à votre compte Firestore sécurisé.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoogleSignIn}
            className="cursor-pointer bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-2.5 px-4 rounded-xl transition-all shadow-xs whitespace-nowrap"
          >
            Se connecter avec Google
          </button>
        </div>
      )}
    </div>
  );
}
