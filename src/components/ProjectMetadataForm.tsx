/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ProjectType, ClimaticZone, RE2020Target, AgencyConfig } from '../types';
import { Building, MapPin, ShieldCheck, Palette, Lock, Upload, Image as ImageIcon } from 'lucide-react';

interface ProjectMetadataFormProps {
  name: string;
  location: string;
  surfaceArea: number;
  type: ProjectType;
  zone: ClimaticZone;
  target: RE2020Target;
  agencyConfig?: AgencyConfig;
  onChangeAgencyConfig?: (newConfig: AgencyConfig) => void;
  subscriptionTier?: 'free' | 'pro' | 'enterprise';
  onTriggerUpgrade?: (title: string, reason: string) => void;
  onChange: (fields: Partial<{
    name: string;
    location: string;
    surfaceArea: number;
    type: ProjectType;
    zone: ClimaticZone;
    target: RE2020Target;
  }>) => void;
}

export default function ProjectMetadataForm({
  name,
  location,
  surfaceArea,
  type,
  zone,
  target,
  agencyConfig = { companyName: '', logoUrl: '', accentColor: '#059669' },
  onChangeAgencyConfig,
  subscriptionTier = 'free',
  onTriggerUpgrade,
  onChange,
}: ProjectMetadataFormProps) {
  const isLocked = subscriptionTier !== 'enterprise';
  const [logoPreview, setLogoPreview] = useState<string | null>(agencyConfig.logoUrl || null);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isLocked) {
      onTriggerUpgrade?.(
        "Personnalisation de marque",
        "L'intégration d'un logo d'agence sur les rapports PDF est une option Premium réservée aux cabinets d'architecture abonnés AGENCE."
      );
      return;
    }
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        setLogoPreview(base64);
        onChangeAgencyConfig?.({
          ...agencyConfig,
          logoUrl: base64
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePresetColor = (color: string) => {
    if (isLocked) {
      onTriggerUpgrade?.(
        "Couleurs de charte graphique",
        "La définition de couleurs d'accentuation sur les livrables thermiques RE2020 est réservée aux abonnés AGENCE."
      );
      return;
    }
    onChangeAgencyConfig?.({
      ...agencyConfig,
      accentColor: color
    });
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-xs space-y-6">
      {/* Title block */}
      <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
        <Building className="w-5 h-5 text-emerald-600" />
        <h2 className="text-lg font-semibold text-slate-900 tracking-tight">Caractéristiques du Projet</h2>
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Project Name */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-500 uppercase tracking-wider">
            Nom du projet architectural
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => onChange({ name: e.target.value })}
            className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/10 transition-all text-sm text-slate-800 outline-hidden font-medium"
            placeholder="Villa Eco-Concept"
          />
        </div>

        {/* Location */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-500 uppercase tracking-wider">
            Localisation / Ville
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-3 flex items-center text-slate-400">
              <MapPin className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={location}
              onChange={(e) => onChange({ location: e.target.value })}
              className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/10 transition-all text-sm text-slate-800 outline-hidden font-medium"
              placeholder="Bordeaux, France"
            />
          </div>
        </div>

        {/* Surface Area */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-500 uppercase tracking-wider">
            Surface Habitable / Plancher (m²)
          </label>
          <input
            type="number"
            value={surfaceArea || ''}
            onChange={(e) => onChange({ surfaceArea: Math.max(1, Number(e.target.value)) })}
            className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/10 transition-all text-sm text-slate-800 outline-hidden font-mono font-medium"
            placeholder="120"
          />
        </div>

        {/* Project Type */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-500 uppercase tracking-wider">
            Typologie du Bâtiment
          </label>
          <select
            value={type}
            onChange={(e) => onChange({ type: e.target.value as ProjectType })}
            className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/10 transition-all text-sm text-slate-800 outline-hidden font-medium cursor-pointer"
          >
            <option value="individuel">🏡 Maison Individuelle</option>
            <option value="collectif">🏢 Logement Collectif</option>
            <option value="bureaux">💼 Bureaux Tertiaires</option>
            <option value="enseignement">🏫 Établissement Enseignement</option>
          </select>
        </div>

        {/* Climatic Zone */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-500 uppercase tracking-wider">
            Zone Climatique H1a-H3 (RE2020)
          </label>
          <select
            value={zone}
            onChange={(e) => onChange({ zone: e.target.value as ClimaticZone })}
            className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/10 transition-all text-sm text-slate-800 outline-hidden font-medium cursor-pointer"
          >
            <option value="H1a">❄️ Climatique H1a (Nord / St-Quentin)</option>
            <option value="H1b">❄️ Climatique H1b (Est / Nancy)</option>
            <option value="H1c">❄️ Climatique H1c (Alpes / Grenoble)</option>
            <option value="H2a">⛅ Climatique H2a (Ouest / Rennes)</option>
            <option value="H2b">⛅ Climatique H2b (Sud-Ouest / Bordeaux)</option>
            <option value="H2c">⛅ Climatique H2c (Littoral Ouest / Biarritz)</option>
            <option value="H3">☀️ Climatique H3 (Méditerranée / Nice)</option>
          </select>
        </div>

        {/* RE2020 Target */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-500 uppercase tracking-wider flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Performance Réglementaire Visée
          </label>
          <select
            value={target}
            onChange={(e) => onChange({ target: e.target.value as RE2020Target })}
            className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/10 transition-all text-sm text-slate-800 outline-hidden font-medium cursor-pointer"
          >
            <option value="seuil_2022">🍃 RE2020 Seuil Standard (2022)</option>
            <option value="seuil_2025">🍀 RE2020 Niveau Intermédiaire (2025)</option>
            <option value="seuil_2028">🌲 RE2020 Niveau Ambitieux (2028)</option>
            <option value="seuil_2031">💎 RE2020 Niveau Décarboné (2031)</option>
            <option value="passif">🌟 Passif / Energie positive (Bâtiment Passivhaus)</option>
          </select>
        </div>
      </div>

      {/* WHITE LABEL BRAND CUSTOMIZATION CONTAINER */}
      <div className="relative border border-slate-200/50 rounded-2xl p-5 bg-slate-50/50 space-y-4 overflow-hidden mt-2">
        {/* Upgrade block overlay for free users */}
        {isLocked && (
          <div className="absolute inset-0 bg-slate-900/85 backdrop-blur-[2px] z-10 flex flex-col items-center justify-center p-4 text-center space-y-3">
            <div className="p-2 bg-emerald-500/10 border border-emerald-500/35 rounded-full text-emerald-400">
              <Lock className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <span className="block text-xs font-black text-white uppercase tracking-wider">Personnalisation (White-Label) de Permis</span>
              <p className="max-w-md text-[10px] text-slate-300 font-semibold leading-normal">
                Générez des rapports thermiques officiels RE2020 ornés du logo de votre cabinet d'architectes et de votre propre charte graphique couleurs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onTriggerUpgrade?.("Marque Blanche Agence", "Personnaliser des livrables PC avec votre logo et couleurs d'accent.")}
              className="cursor-pointer bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[10px] uppercase tracking-wider py-1.5 px-4 rounded-lg transition-all shadow-md mt-1"
            >
              Débloquer l'accès Cabinet Agence 🚀
            </button>
          </div>
        )}

        <div className="flex items-center gap-2 border-b border-rose-100 pb-2.5">
          <Palette className="w-4 h-4 text-emerald-600" />
          <span className="text-xs font-bold text-slate-800 uppercase tracking-tight">Option d'Agence : Éditeur de Marque Blanche (PDF)</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Company Name Input */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Nom de la Société / Cabinet</label>
            <input
              type="text"
              disabled={isLocked}
              value={agencyConfig.companyName || ''}
              onChange={(e) => onChangeAgencyConfig?.({ ...agencyConfig, companyName: e.target.value })}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:outline-hidden"
              placeholder="Ex: ARCHI VENTOUX"
            />
          </div>

          {/* Hex Accent Color Picker */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Couleur d'accentuation (Charte)</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                disabled={isLocked}
                value={agencyConfig.accentColor || '#059669'}
                onChange={(e) => onChangeAgencyConfig?.({ ...agencyConfig, accentColor: e.target.value })}
                className="w-8 h-8 rounded-lg overflow-hidden border border-slate-200 cursor-pointer outline-hidden"
              />
              <span className="text-xs font-mono font-bold text-slate-600">{agencyConfig.accentColor || '#059669'}</span>
            </div>
            {/* Swatch shortcuts */}
            <div className="flex gap-1.5 mt-1.5">
              {['#059669', '#1e3a8a', '#7c3aed', '#b91c1c', '#0f172a'].map((col) => (
                <button
                  key={col}
                  type="button"
                  disabled={isLocked}
                  onClick={() => handlePresetColor(col)}
                  className="w-3.5 h-3.5 rounded-full border border-white shadow-xs cursor-pointer focus:ring-1 focus:ring-slate-400"
                  style={{ backgroundColor: col }}
                  title={col}
                />
              ))}
            </div>
          </div>

          {/* Logo Upload */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Logo de l'Agence (.png, .jpg)</label>
            <div className="flex items-center gap-2">
              <label className={`grow flex items-center justify-center gap-1.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg px-2 py-1.5 text-slate-600 text-[10px] font-bold cursor-pointer transition-all ${isLocked ? 'opacity-50' : ''}`}>
                <Upload className="w-3.5 h-3.5" />
                <span>Télécharger</span>
                <input
                  type="file"
                  accept="image/png, image/jpeg, image/jpg"
                  className="hidden"
                  onChange={handleLogoUpload}
                  disabled={isLocked}
                />
              </label>
              {logoPreview && (
                <div className="w-8 h-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center p-0.5 overflow-hidden shrink-0">
                  <img src={logoPreview} alt="Preview" className="max-w-full max-h-full object-contain" />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
