/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { MaterialInput, MaterialCategory, FicheProject } from '../types';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
  Legend,
} from 'recharts';
import { Leaf, Info, Percent, TrendingDown, ShieldCheck, Gauge } from 'lucide-react';

interface EnvironmentalChartsProps {
  project: FicheProject;
}

export default function EnvironmentalCharts({ project }: EnvironmentalChartsProps) {
  const { materials, surfaceArea, energy } = project;
  // 1. Calculate Category breakdown
  const categorySummary: { [key in MaterialCategory]: { name: string; value: number; color: string } } = {
    structure: { name: 'Structure', value: 0, color: '#475569' },
    isolation: { name: 'Isolation', value: 0, color: '#059669' },
    revetement: { name: 'Revêtement', value: 0, color: '#D97706' },
    menuiserie: { name: 'Menuiserie', value: 0, color: '#7C3AED' },
    techniques: { name: 'Techniques CVC', value: 0, color: '#E11D48' },
  };

  let totalEmbodied = 0;
  let totalRecyclablesScore = 0;
  let totalMaterialsWithRecyclability = 0;
  let totalSequestration = 0;

  materials.forEach((mat) => {
    const carbon = mat.quantity * mat.carbonFactor;
    categorySummary[mat.category].value += Math.max(0, carbon); // Carbon sinks are handled separately to avoid negative Pie slices
    totalEmbodied += carbon;

    if (carbon < 0) {
      totalSequestration += Math.abs(carbon);
    }

    totalRecyclablesScore += mat.recyclability * mat.quantity;
    totalMaterialsWithRecyclability += mat.quantity;
  });

  const pieData = Object.values(categorySummary).filter((item) => item.value > 0);

  // 2. Material-by-material ranking
  const barData = materials
    .map((mat) => ({
      name: mat.name.length > 22 ? mat.name.slice(0, 20) + '...' : mat.name,
      carbon: Math.round(mat.quantity * mat.carbonFactor),
    }))
    .sort((a, b) => b.carbon - a.carbon)
    .slice(0, 6); // Top 6 carbon emitters

  const averageRecyclability = totalMaterialsWithRecyclability > 0
    ? Math.round(totalRecyclablesScore / totalMaterialsWithRecyclability)
    : 0;

  // 3. Modélisation et comparaison des seuils réglementaires RE2020 (en kg CO2eq / m² de surface)
  const thresholdsByType: Record<string, { 2022: number; 2025: number; 2028: number; 2031: number }> = {
    individuel: { 2022: 640, 2025: 530, 2028: 475, 2031: 415 },
    collectif: { 2022: 740, 2025: 650, 2028: 580, 2031: 490 },
    bureaux: { 2022: 980, 2025: 840, 2028: 720, 2031: 610 },
    enseignement: { 2022: 850, 2025: 750, 2028: 650, 2031: 550 },
  };

  const projectType = project.type || 'individuel';
  const typeThresholds = thresholdsByType[projectType] || thresholdsByType.individuel;
  const currentRatio = surfaceArea > 0 ? (totalEmbodied / surfaceArea) : 0;
  const currentRatioRounded = Math.round(currentRatio * 10) / 10;

  let currentFill = '#EF4444'; // default red
  let thresholdStatus = '';
  let marginText = '';

  if (currentRatio <= typeThresholds[2031]) {
    currentFill = '#10B981'; // emerald-500
    thresholdStatus = 'Excellent : Conforme Seuils 2022-2031';
    const margin = typeThresholds[2031] - currentRatio;
    const marginPercent = Math.round((margin / typeThresholds[2031]) * 100);
    marginText = `Vous disposez d'un matelas de confort exceptionnel de +${marginPercent}% pour devancer la réglementation de 2031 !`;
  } else if (currentRatio <= typeThresholds[2028]) {
    currentFill = '#059669'; // emerald-600
    thresholdStatus = 'Ambitieux : Conforme Seuils 2022-2028';
    const margin = typeThresholds[2028] - currentRatio;
    const marginPercent = Math.round((margin / typeThresholds[2028]) * 100);
    marginText = `Conforme au futur seuil 2028 avec +${marginPercent}% d'avance. Encore un léger effort sur l'isolation ou le bio-sourcé pour le seuil 2031.`;
  } else if (currentRatio <= typeThresholds[2025]) {
    currentFill = '#3B82F6'; // blue-500
    thresholdStatus = 'Standard Moderne : Conforme Seuils 2022-2025';
    const margin = typeThresholds[2025] - currentRatio;
    const marginPercent = Math.round((margin / typeThresholds[2025]) * 100);
    marginText = `Conforme au seuil 2025 avec +${marginPercent}% de marge. Attention, ce projet s'approchera rapidement de la limite pour le jalon de 2028.`;
  } else if (currentRatio <= typeThresholds[2022]) {
    currentFill = '#F59E0B'; // amber-500
    thresholdStatus = 'Vigilance : Conforme Seuil 2022 uniquement';
    const margin = typeThresholds[2022] - currentRatio;
    const marginPercent = Math.round((margin / typeThresholds[2022]) * 100);
    marginText = `Conforme uniquement au seuil régressif actuel de 2022. Vous obtiendrez un permis de construire aujourd'hui, mais la marge de manœuvre est réduite (+${marginPercent}%).`;
  } else {
    currentFill = '#EF4444'; // red-500
    thresholdStatus = 'Non Conforme aux exigences réglementaires';
    const gap = currentRatio - typeThresholds[2022];
    const marginPercent = Math.round((gap / typeThresholds[2022]) * 100);
    marginText = `Dépassement du seuil de base 2022 de +${marginPercent}%. Réduisez d'ici le dépôt du permis l'utilisation du béton traditionnel au profit de biosourcés (ouate, bois) !`;
  }

  const thresholdChartData = [
    {
      name: 'Seuil 2022',
      valeur: typeThresholds[2022],
      type: 'Seuil Réglementaire',
      fill: '#94A3B8',
    },
    {
      name: 'Seuil 2025',
      valeur: typeThresholds[2025],
      type: 'Seuil Réglementaire',
      fill: '#64748B',
    },
    {
      name: 'Seuil 2028',
      valeur: typeThresholds[2028],
      type: 'Seuil Réglementaire',
      fill: '#475569',
    },
    {
      name: 'Seuil 2031',
      valeur: typeThresholds[2031],
      type: 'Seuil Réglementaire',
      fill: '#334155',
    },
    {
      name: 'Projet Actuel',
      valeur: currentRatioRounded,
      type: 'Performance Projet',
      fill: currentFill,
    },
  ];

  const thresholdMargins = [2022, 2025, 2028, 2031].map((year) => {
    const threshold = typeThresholds[year as 2022 | 2025 | 2028 | 2031];
    const diff = threshold - currentRatio;
    const isConform = diff >= 0;
    const percentDiff = Math.abs(Math.round((diff / threshold) * 100));
    return {
      year,
      threshold,
      diff,
      isConform,
      percentDiff,
    };
  });

  // 4. Projections cumulées carbone sur cycle de vie de 50 ans
  const heatingMode = energy?.heatingMode || 'pac';
  let carbonFactorEnergy = 0.052; // kg CO2eq / kWh
  if (heatingMode === 'biomasse') carbonFactorEnergy = 0.024;
  else if (heatingMode === 'pac') carbonFactorEnergy = 0.052;
  else if (heatingMode === 'gaz') carbonFactorEnergy = 0.227;
  else if (heatingMode === 'electricite') carbonFactorEnergy = 0.075;
  else if (heatingMode === 'reseau') carbonFactorEnergy = 0.090;

  // Consommation absolue annuelle (kWh/an)
  const annualHeatingConsumption = energy?.annualHeatingConsumption || 0;
  const otherConsumptions = energy?.otherConsumptions || 0;
  const annualConsumptionkWh = (annualHeatingConsumption + otherConsumptions) * surfaceArea;
  
  // Émissions annuelles d'énergie (kg CO2 eq/an)
  const annualCarbonEnergyKg = annualConsumptionkWh * carbonFactorEnergy;

  // Calcul du cumul sur 50 ans
  const projectionData = [];
  
  // Scénario de référence / statu quo (constante)
  let accumulativeStandardKg = totalEmbodied;
  
  // Scénario optimisé bas-carbone (par exemple, gain initial de 20% sur les matériaux de construction biosourcés / bas carbone + 1.8% d'amélioration d'efficacité annuelle sur l'énergie d'opération)
  let accumulativeOptimizedKg = totalEmbodied * 0.8; // gain initial matériaux 20%

  for (let year = 0; year <= 50; year++) {
    if (year > 0) {
      accumulativeStandardKg += annualCarbonEnergyKg;
      // Intégration d'un gain d'efficacité annuelle de 1,8% sur les émissions opérationnelles
      const energyEmissionsThisYear = annualCarbonEnergyKg * Math.pow(1 - 0.018, year);
      accumulativeOptimizedKg += energyEmissionsThisYear;
    }

    // On échantillonne toutes les années ou par pas de 5 ans pour plus de lisibilité sur le graphique
    if (year % 5 === 0 || year === 1) {
      projectionData.push({
        yearText: year === 0 ? 'Init (An 0)' : `An ${year}`,
        year: year,
        'Référence (Statu Quo)': Math.round((accumulativeStandardKg / 1000) * 10) / 10,
        'Trajectoire Cible (Optimisée)': Math.round((accumulativeOptimizedKg / 1000) * 10) / 10,
      });
    }
  }

  // Trier par année
  projectionData.sort((a, b) => a.year - b.year);

  return (
    <div className="space-y-8">
      {/* GRID LEVEL 1: DASHBOARD DECK */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* CARD 1: MACRO CALCULATIONS & COUNTERS */}
        <div id="card-indicators" className="bg-white rounded-2xl border border-slate-100 p-6 flex flex-col justify-between shadow-xs gap-6">
          <div>
            <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
              <Leaf className="w-5 h-5 text-emerald-600" />
              <h3 className="font-semibold text-slate-900 tracking-tight">Indicateurs Globaux</h3>
            </div>

            <div className="space-y-5 mt-6">
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest block">Empreinte carbone totale Ic_mat</span>
                <span className="text-3xl font-extrabold text-slate-900 font-mono tracking-tight leading-none">
                  {totalEmbodied.toLocaleString('fr-FR', { maximumFractionDigits: 0 })}
                  <span className="text-lg font-medium text-slate-400 ml-1">kg CO₂eq</span>
                </span>
              </div>

              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest block">Ratio par surface habitable</span>
                <span className="text-2xl font-bold text-slate-800 font-mono tracking-tight">
                  {surfaceArea > 0 ? (totalEmbodied / surfaceArea).toFixed(1) : 0}
                  <span className="text-sm font-medium text-slate-400 ml-1">kg CO₂eq / m²</span>
                </span>
              </div>

              <div className="border-t border-slate-100/80 pt-4">
                <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest block flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0 block" />
                  Séquestration Carbone (Puits Biosourcé)
                </span>
                <span className="text-2xl font-extrabold text-emerald-600 font-mono tracking-tight leading-none block mt-1">
                  -{totalSequestration.toLocaleString('fr-FR', { maximumFractionDigits: 0 })}
                  <span className="text-[11px] font-medium text-emerald-500 ml-1">kg CO₂eq stockés</span>
                </span>
                <span className="text-[9.5px] text-slate-400 font-medium leading-relaxed block mt-1">
                  Volume de CO₂ absorbé et stocké durablement par des matériaux biosourcés (bois de structure, ouate de cellulose, etc.).
                </span>
              </div>

              <div className="pt-2">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest block mb-2">Potentiel de Recyclabilité Global</span>
                <div className="flex items-center gap-3">
                  <div className="flex-1 bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full transition-all duration-500"
                      style={{ width: `${averageRecyclability}%` }}
                    />
                  </div>
                  <span className="text-sm font-bold text-slate-700 font-mono flex items-center gap-0.5">
                    {averageRecyclability}
                    <Percent className="w-3.5 h-3.5 text-slate-500" />
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 rounded-xl p-3 border border-slate-100/60 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
              RE2020 exige une réduction du seuil carbone des matériaux constructifs au fil de son cycle de vie (Ic_construction ou Ic_mat).
            </p>
          </div>
        </div>

        {/* CARD 2: PIE CHART BREAKDOWN BY CATEGORY */}
        <div id="card-pie" className="bg-white rounded-2xl border border-slate-100 p-6 flex flex-col justify-between shadow-xs">
          <div>
            <h3 className="font-semibold text-slate-900 tracking-tight border-b border-slate-100 pb-4">
              Empreinte Émise par Catégorie
            </h3>
            {pieData.length === 0 ? (
              <div className="flex items-center justify-center h-48 text-xs text-slate-400 font-medium">
                Aucun matériau d'émissions positives saisi.
              </div>
            ) : (
              <div className="h-48 mt-4 relative">
                <ResponsiveContainer width="105%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: any) => [`${Number(value).toLocaleString('fr-FR')} kg CO₂`, 'Carbone']}
                      contentStyle={{ borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">Total</span>
                  <span className="text-lg font-bold text-slate-800 font-mono">
                    {pieData.reduce((acc, curr) => acc + curr.value, 0).toLocaleString('fr-FR', { maximumFractionDigits: 0 })}
                  </span>
                  <span className="text-[9px] text-slate-400 font-semibold uppercase font-sans">kg CO₂</span>
                </div>
              </div>
            )}
          </div>

          {/* Legend */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 pt-4 border-t border-slate-100 text-[10px] font-bold uppercase text-slate-500 tracking-wider">
            {Object.values(categorySummary).map((cat) => (
              <div key={cat.name} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs block shrink-0" style={{ backgroundColor: cat.color }} />
                <span className="truncate">{cat.name}</span>
              </div>
            ))}
          </div>
        </div>

        {/* CARD 3: BAR CHART TOP EMITTERS */}
        <div id="card-bar" className="bg-white rounded-2xl border border-slate-100 p-6 shadow-xs flex flex-col justify-between">
          <h3 className="font-semibold text-slate-900 tracking-tight border-b border-slate-100 pb-4">
            Top Impact Carbone (Par matériau)
          </h3>

          {barData.length === 0 ? (
            <div className="flex items-center justify-center h-52 text-xs text-slate-400 font-medium">
              Entrez au moins un matériau constructif
            </div>
          ) : (
            <div className="h-52 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} layout="vertical" margin={{ left: -10, right: 10, top: 0, bottom: 0 }}>
                  <XAxis type="number" fontSize={9} fontStyle="bold" tickLine={false} axisLine={false} />
                  <YAxis dataKey="name" type="category" fontSize={9} fontStyle="bold" width={95} tickLine={false} axisLine={false} />
                  <Tooltip
                    formatter={(value: any) => [`${Math.abs(Number(value)).toLocaleString('fr-FR')} kg CO₂eq`, 'Impact']}
                    contentStyle={{ borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }}
                  />
                  <Bar dataKey="carbon" fill="#4B5563" radius={[0, 6, 6, 0]}>
                    {barData.map((entry, index) => {
                      const isSink = entry.carbon < 0;
                      return (
                        <Cell
                          key={`cell-${index}`}
                          fill={isSink ? '#10B981' : '#EF4444'}
                        />
                      );
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="text-[11px] text-slate-400 font-medium mt-3 flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-emerald-500 shrink-0 inline-block" />
            <span>Vert : Séquestration carbone / Bio-sourcé</span>
            <span className="w-2 h-2 rounded-xs bg-rose-500 shrink-0 inline-block ml-3" />
            <span>Rouge : Émission carbone</span>
          </div>
        </div>
      </div>

      {/* SECTION COMPARATIVE RE2020 */}
      <div id="section-re2020-thresholds" className="bg-white rounded-2xl border border-slate-100 p-6 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex items-center gap-2.5">
            <Gauge className="w-5.5 h-5.5 text-emerald-600 animate-pulse" />
            <div>
              <h3 className="font-bold text-slate-900 tracking-tight text-sm">Seuils Réglementaires RE2020 & Performance</h3>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                Analyse de conformité de l'empreinte carbone constructive (Ic_construction ou Ic_mat en kg CO₂eq/m²)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-bold text-slate-400">Typologie :</span>
            <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg font-bold font-sans text-[10px] uppercase tracking-wide">
              {projectType === 'individuel' ? 'Maison Individuelle' : projectType === 'collectif' ? 'Logement Collectif' : projectType === 'bureaux' ? 'Bureaux' : 'Enseignement'}
            </span>
            <span className={`px-2.5 py-1 rounded-lg font-bold font-sans text-[10px] uppercase tracking-wide ${
              currentRatio <= typeThresholds[2022] ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-rose-50 text-rose-700 border border-rose-100'
            }`}>
              {currentRatio <= typeThresholds[2022] ? 'Conforme 2022 ✅' : 'Non Conforme ❌'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-center">
          {/* BAR CHART RECHARTS COMPARING THRESHOLDS */}
          <div className="lg:col-span-3 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={thresholdChartData} margin={{ top: 20, right: 15, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="name" fontSize={10} fontStyle="bold" tickLine={false} axisLine={false} />
                <YAxis fontSize={10} fontStyle="bold" tickLine={false} axisLine={false} unit=" kg" />
                <Tooltip
                  formatter={(value: any, name: any, props: any) => [`${Number(value).toLocaleString('fr-FR')} kg CO₂eq / m²`, props.payload.type]}
                  contentStyle={{ borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }}
                />
                <Bar dataKey="valeur" radius={[6, 6, 0, 0]} maxBarSize={45}>
                  {thresholdChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* INSIGHTS / MARGIN OF MANEUVER SIDE COLUMN */}
          <div className="bg-slate-50/60 rounded-xl p-5 border border-slate-100 flex flex-col justify-between h-full min-h-[250px] space-y-4">
            <div className="space-y-3.5">
              <h4 className="font-bold text-slate-800 text-[10px] uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" /> Synthèse Réglementaire
              </h4>
              <div className="space-y-1">
                <span className="text-[11px] font-extrabold text-slate-800 block leading-tight">{thresholdStatus}</span>
                <p className="text-[10px] text-slate-500 font-medium leading-relaxed">{marginText}</p>
              </div>

              {/* Margins breakdown list to understand the leeway */}
              <div className="space-y-2 pt-1">
                <span className="text-[9.5px] font-bold text-slate-400 uppercase tracking-widest block">Marge de manœuvre par jalon</span>
                <div className="space-y-1.5">
                  {thresholdMargins.map((item) => (
                    <div key={item.year} className="flex items-center justify-between text-[11px] font-semibold">
                      <span className="text-slate-600 font-sans">Jalon {item.year}</span>
                      <span className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-xs ${
                        item.isConform 
                          ? 'bg-emerald-50 text-emerald-700' 
                          : 'bg-rose-50 text-rose-700'
                      }`}>
                        {item.isConform ? `+${item.percentDiff}%` : `-${item.percentDiff}%`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-slate-100/60 rounded-lg p-2.5 border border-slate-200/50 flex gap-1.5">
              <span className="text-sm shrink-0 mt-0.5">ℹ️</span>
              <p className="text-[9.5px] text-slate-500 font-medium leading-normal">
                Les jalons RE2020 deviennent de plus en plus stricts. Substituer le béton/acier par des isolants biosourcés maintient à flot votre conformité.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* NEW SECTION: ECO-FINANCIAL TRADE-OFF ANALYSIS */}
      <div id="section-eco-financial" className="bg-white rounded-2xl border border-slate-100 p-6 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">💰</span>
            <div>
              <h3 className="font-bold text-slate-900 tracking-tight text-sm">Arbitrage Éco-Financier : Coût global & Empreinte Carbone</h3>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Analyse croisée de la pertinence budgétaire brute (€) face aux gains environnementaux (kg CO₂eq)</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="bg-blue-50 text-blue-700 px-2.5 py-1 rounded-lg border border-blue-100 font-bold">
              Budget éval. : {Math.round(materials.reduce((acc, m) => acc + (m.quantity * (m.estimatedPrice || 0)), 0)).toLocaleString('fr-FR')} €
            </span>
          </div>
        </div>

        {/* ECO FINANCIAL METRICS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 text-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Coût par m² de Surface</span>
            <span className="text-lg font-black font-mono text-slate-800">
              {surfaceArea > 0 ? Math.round(materials.reduce((acc, m) => acc + (m.quantity * (m.estimatedPrice || 0)), 0) / surfaceArea).toLocaleString('fr-FR') : '0'} € / m²
            </span>
            <span className="block text-[9px] text-slate-400 font-medium mt-1">Sert d'indicateur de rentabilité foncière bas-carbone</span>
          </div>
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 text-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Index d'Arbitrage Carbone (IAC)</span>
            <span className="text-lg font-black font-mono text-emerald-600">
              {totalEmbodied > 0 ? (materials.reduce((acc, m) => acc + (m.quantity * (m.estimatedPrice || 0)), 0) / totalEmbodied).toFixed(2) : '0.00'} € / kg CO₂eq
            </span>
            <span className="block text-[9px] text-slate-400 font-medium mt-1">Rapport budget-évitement d'émissions constructif</span>
          </div>
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 text-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Catégorie Majeure de Dépenses</span>
            <span className="text-xs font-bold text-slate-800 truncate block mt-1 uppercase">
              {materials.length > 0
                ? (() => {
                    const priceByCat: Record<string, number> = {};
                    materials.forEach(m => {
                      priceByCat[m.category] = (priceByCat[m.category] || 0) + (m.quantity * (m.estimatedPrice || 0));
                    });
                    const maxCat = Object.entries(priceByCat).sort((a,b) => b[1] - a[1])[0];
                    return maxCat ? `${categorySummary[maxCat[0] as MaterialCategory]?.name} (${Math.round(maxCat[1]).toLocaleString('fr-FR')} €)` : 'AUCUNE';
                  })()
                : 'AUCUNE'}
            </span>
            <span className="block text-[9px] text-slate-400 font-medium mt-1">Segment concentrant la plus forte valeur marchande</span>
          </div>
        </div>

        {/* SIDE-BY-SIDE RECHARTS BAR CHART */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-center">
          <div className="lg:col-span-3 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={Object.keys(categorySummary).map((cat) => {
                  const items = materials.filter(m => m.category === cat);
                  const cost = items.reduce((acc, m) => acc + (m.quantity * (m.estimatedPrice || 0)), 0);
                  const carbon = items.reduce((acc, m) => acc + (m.quantity * m.carbonFactor), 0);
                  return {
                    name: categorySummary[cat as MaterialCategory].name,
                    'Coût (€)': Math.round(cost),
                    'Carbone (kg CO₂eq)': Math.round(Math.max(0, carbon)),
                  };
                })}
                margin={{ top: 20, right: 15, left: -10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="name" fontSize={10} fontStyle="bold" tickLine={false} axisLine={false} />
                <YAxis yAxisId="left" orientation="left" fontSize={10} fontStyle="bold" stroke="#3B82F6" tickLine={false} axisLine={false} unit=" €" />
                <YAxis yAxisId="right" orientation="right" fontSize={10} fontStyle="bold" stroke="#10B981" tickLine={false} axisLine={false} unit=" kg" />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', fontWeight: 'bold' }} />
                <Bar yAxisId="left" dataKey="Coût (€)" fill="#3B82F6" radius={[4, 4, 0, 0]} maxBarSize={30} />
                <Bar yAxisId="right" dataKey="Carbone (kg CO₂eq)" fill="#10B981" radius={[4, 4, 0, 0]} maxBarSize={30} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-slate-50/60 rounded-xl p-5 border border-slate-100 flex flex-col justify-between h-full min-h-[250px] space-y-4">
            <div className="space-y-3.5">
              <h4 className="font-bold text-slate-800 text-[10px] uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
                📢 Évaluation Financière du BET
              </h4>
              <p className="text-[11px] text-slate-600 font-medium leading-relaxed">
                Ce graphique permet de repérer instantanément les <strong className="text-slate-800">aberrations éco-financières</strong> (par exemple, une catégorie qui coûte cher sans stocker de carbone ou inversement).
              </p>
              <p className="text-[11px] text-slate-600 font-medium leading-relaxed">
                Le ratio optimal s'obtient en minimisant la barre verte (carbone) tout en gérant le budget de structures (barre bleue). C'est l'argument numéro un pour convaincre le maître d'ouvrage.
              </p>
            </div>

            <div className="bg-blue-50/60 rounded-lg p-2.5 border border-blue-100 flex items-center gap-1.5">
              <span className="text-[10px]">⚖️</span>
              <p className="text-[9.5px] text-blue-800 font-medium leading-normal">
                Les matériaux biosourcés (comme l'ouate ou le bois) ont souvent un index d'arbitrage carbone négatif ou extrêmement bas (très performant).
              </p>
            </div>
          </div>
        </div>

        {/* NEW: CARDS SHOWING RATIOS & RECHARTS GRAPH FOR OPTIMIZATION */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 pt-6 border-t border-slate-100 animate-fade-in">
          <div className="lg:col-span-3 space-y-3.5">
            <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider text-left flex items-center gap-2">
              <span>⚖️</span>
              <span>Coefficient d'Efficacité Carbone-Coût (€ / kg CO₂eq) par Lot</span>
            </h4>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={Object.keys(categorySummary).map((cat) => {
                    const items = materials.filter(m => m.category === cat);
                    const cost = items.reduce((acc, m) => acc + (m.quantity * (m.estimatedPrice || 0)), 0);
                    const carbon = items.reduce((acc, m) => acc + (m.quantity * m.carbonFactor), 0);
                    const ratio = carbon !== 0 ? Math.round((cost / Math.abs(carbon)) * 100) / 100 : 0;
                    return {
                      name: categorySummary[cat as MaterialCategory].name,
                      'Ratio (€/kg CO₂)': ratio,
                      isSink: carbon < 0,
                    };
                  })}
                  layout="vertical"
                  margin={{ top: 10, right: 30, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F1F5F9" />
                  <XAxis type="number" fontSize={10} fontStyle="bold" tickLine={false} axisLine={false} unit=" €/kg" />
                  <YAxis dataKey="name" type="category" fontSize={10} fontStyle="bold" tickLine={false} axisLine={false} />
                  <Tooltip
                    formatter={(value: any, name: any, props: any) => [
                      `${value} €/kg CO₂eq`,
                      props.payload.isSink ? 'Arbitrage Stockage Carbone (Puits)' : 'Coût d\'arbitrage Émissions'
                    ]}
                    contentStyle={{ borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }}
                  />
                  <Bar dataKey="Ratio (€/kg CO₂)" radius={[0, 4, 4, 0]} maxBarSize={25}>
                    {Object.keys(categorySummary).map((cat, idx) => {
                      const items = materials.filter(m => m.category === cat);
                      const carbon = items.reduce((acc, m) => acc + (m.quantity * m.carbonFactor), 0);
                      return (
                        <Cell
                          key={`cell-${idx}`}
                          fill={carbon < 0 ? '#10B981' : '#3B82F6'}
                        />
                      );
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-emerald-50/40 rounded-xl p-5 border border-emerald-100/60 flex flex-col justify-between h-full space-y-4 text-left">
            <div className="space-y-2.5">
              <h5 className="font-extrabold text-emerald-800 text-[10px] uppercase tracking-wider flex items-center gap-1.5 border-b border-emerald-100/40 pb-1.5 select-none">
                ⚙️ Guide du Ratio d'Arbitrage €/CO₂
              </h5>
              <div className="space-y-2 text-[11px] text-slate-600 leading-relaxed font-semibold">
                <p>
                  Ce diagnostic calcule la dépense unitaire consentie par rapport à l'empreinte carbone absolue.
                </p>
                <p>
                  <span className="inline-block w-2.5 h-2.5 rounded-xs bg-emerald-500 mr-1" />
                  <strong className="text-emerald-800">Barres Vertes (Stockage) :</strong> Excellent indicateur de captation. Vous investissez efficacement dans de la matière biosourcée (bois, ouate).
                </p>
                <p>
                  <span className="inline-block w-2.5 h-2.5 rounded-xs bg-blue-500 mr-1" />
                  <strong className="text-blue-800">Barres Bleues (Émissions) :</strong> Plus ce ratio est bas, plus vous optimisez le rapport performance carbone / coût de construction.
                </p>
              </div>
            </div>

            <div className="bg-white rounded-lg p-2.5 border border-emerald-200 text-[9px] font-bold text-emerald-800 flex gap-1.5 shadow-2xs leading-normal">
              💡 <span>Conseil d'optimisation : Substituez en priorité les matériaux à faible ratio €/kg Carbone pour minimiser l'impact global de la RE2020.</span>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION GRAPH LINEAIRE : PROJECTION CARBONE CUMULÉE SUR 50 ANS */}
      <div id="section-lifecycle-projection" className="bg-white rounded-2xl border border-slate-100 p-6 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex items-center gap-2.5">
            <TrendingDown className="w-5.5 h-5.5 text-emerald-600" />
            <div>
              <h3 className="font-bold text-slate-900 tracking-tight text-sm">Analyse Prospective : ACV Cumulative à 50 Ans</h3>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Projection théorique de l'empreinte carbone cumulée (Matériaux + Énergie opérationnelle en Tonnes de CO₂eq)</p>
            </div>
          </div>
          <div className="flex items-center gap-3 text-[10px] font-bold font-mono">
            <div className="flex items-center gap-1.5 bg-slate-50 text-slate-600 px-2.5 py-1 rounded-lg border border-slate-100">
              <span className="w-2 h-2 rounded-full bg-slate-400" />
              <span>Statu Quo : {Math.round(accumulativeStandardKg / 1000).toLocaleString('fr-FR')} t CO₂</span>
            </div>
            <div className="flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-lg border border-emerald-100">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Bas Carbone : {Math.round(accumulativeOptimizedKg / 1000).toLocaleString('fr-FR')} t CO₂</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-center">
          {/* GRAPHIQUE RECHARTS DE PROJECTION LINEAIRE */}
          <div className="lg:col-span-3 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={projectionData} margin={{ top: 20, right: 15, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="yearText" fontSize={10} fontStyle="bold" tickLine={false} axisLine={false} />
                <YAxis fontSize={10} fontStyle="bold" tickLine={false} axisLine={false} unit=" t" />
                <Tooltip
                  formatter={(value: any) => [`${Number(value).toLocaleString('fr-FR')} t CO₂eq`, '']}
                  contentStyle={{ borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', fontWeight: 'bold' }} />
                <Line
                  type="monotone"
                  dataKey="Référence (Statu Quo)"
                  stroke="#64748B"
                  strokeWidth={2.5}
                  activeDot={{ r: 6 }}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="Trajectoire Cible (Optimisée)"
                  stroke="#10B981"
                  strokeWidth={3}
                  activeDot={{ r: 8 }}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* ANALYSIS INSIGHT COLUMN */}
          <div className="bg-slate-50/60 rounded-xl p-5 border border-slate-100 flex flex-col justify-between h-full min-h-[250px] space-y-4">
            <div className="space-y-3">
              <h4 className="font-bold text-slate-800 text-[10px] uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
                <span className="text-emerald-500 text-sm leading-none">💡</span> Enseignements ACV
              </h4>
              <p className="text-[11px] text-slate-600 font-medium leading-relaxed">
                Sous la RE2020, l'impact initial des <strong className="text-slate-900">matériaux (An 0)</strong> représente près de <strong className="text-emerald-600">60% à 80%</strong> des émissions totales du cycle de vie du bâtiment.
              </p>
              <p className="text-[11px] text-slate-600 font-medium leading-relaxed">
                Adopter des <strong className="text-slate-900">alternatives biosourcées</strong> permet de réduire significativement le point d'origine, tandis qu'une gestion active de l'énergie opérationnelle décarbone les 50 années d'exploitation.
              </p>
            </div>
            
            <div className="bg-emerald-50/60 rounded-lg p-2.5 border border-emerald-100 flex items-center gap-2">
              <span className="text-lg">🎯</span>
              <div>
                <span className="block text-[9px] text-emerald-800 font-extrabold uppercase leading-none mb-1">Économies sur 50 Ans</span>
                <span className="text-sm font-black text-emerald-700 font-mono leading-none block">
                  -{Math.round(((accumulativeStandardKg - accumulativeOptimizedKg) / accumulativeStandardKg) * 100)} %
                </span>
                <span className="text-[10px] text-emerald-600 font-semibold block mt-1 leading-normal">soit -{Math.round((accumulativeStandardKg - accumulativeOptimizedKg) / 1000)} t CO₂eq évitées</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
