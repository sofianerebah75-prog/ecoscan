/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ProjectType = 'individuel' | 'collectif' | 'bureaux' | 'enseignement';

export type ClimaticZone = 'H1a' | 'H1b' | 'H1c' | 'H2a' | 'H2b' | 'H2c' | 'H3';

export type RE2020Target = 'seuil_2022' | 'seuil_2025' | 'seuil_2028' | 'seuil_2031' | 'passif';

export type MaterialCategory = 'structure' | 'isolation' | 'revetement' | 'menuiserie' | 'techniques';

export interface MaterialInput {
  id: string;
  category: MaterialCategory;
  name: string;
  quantity: number;
  unit: 'm³' | 'm²' | 'kg';
  carbonFactor: number; // kg CO2 eq / unit
  thickness?: number; // in cm
  thermalConductivity?: number; // W/m.K, lambda
  recyclability: number; // % (0 to 100)
  estimatedPrice?: number; // € per unit
}

export interface OperationalEnergy {
  heatingMode: 'biomasse' | 'pac' | 'gaz' | 'electricite' | 'reseau';
  annualHeatingConsumption: number; // kWh/m²/an
  otherConsumptions: number; // kWh/m²/an (ventilation, éclairage, ECS...)
}

export interface AgencyConfig {
  companyName?: string;
  logoUrl?: string; // Base64 or URL
  accentColor?: string; // hex
}

export interface FicheProject {
  id?: string;
  name: string;
  location: string;
  surfaceArea: number; // m² (SHAB or SU)
  type: ProjectType;
  zone: ClimaticZone;
  target: RE2020Target;
  materials: MaterialInput[];
  energy: OperationalEnergy;
  agencyConfig?: AgencyConfig;
}

export interface AIDiagnostic {
  globalScore: number; // 0-100
  carbonEmbodiesScore: number; // 0-100
  carbonOperationalScore: number; // 0-100
  thermalPerformanceScore: number; // 0-100
  analysisSummary: string;
  pointsForts: string[];
  pistesAmelioration: string[];
  re2020Status: 'conforme' | 'limite' | 'non_conforme';
  re2020Explanation: string;
  alternatives: {
    originalMaterialId: string;
    originalMaterialName: string;
    suggestedMaterial: string;
    carbonSaving: number; // % saved on this material
    reason: string;
  }[];
}

// Prefilled popular database mimicking FDES (Fiches de Déclaration Environnementale et Sanitaire)
export interface FDESTemplate {
  name: string;
  category: MaterialCategory;
  unit: 'm³' | 'm²' | 'kg';
  carbonFactor: number; // kg CO2 eq / unit
  thermalConductivity?: number; // W/m.K
  recyclability: number; // %
  estimatedPrice?: number; // €
}

export const FDES_DATABASE: FDESTemplate[] = [
  // --- STRUCTURE & GROS OEUVRE ---
  { name: 'Béton armé standard (C25/30 - CEM I)', category: 'structure', unit: 'm³', carbonFactor: 275, recyclability: 85, estimatedPrice: 130 },
  { name: 'Béton bas carbone (CEM III ciment de laitier)', category: 'structure', unit: 'm³', carbonFactor: 115, recyclability: 85, estimatedPrice: 155 },
  { name: 'Béton ultra-bas carbone (H-UKR sans clinker)', category: 'structure', unit: 'm³', carbonFactor: 60, recyclability: 85, estimatedPrice: 195 },
  { name: 'Béton léger isolant d\'argile expansée', category: 'structure', unit: 'm³', carbonFactor: 180, thermalConductivity: 0.150, recyclability: 80, estimatedPrice: 220 },
  { name: 'Dalle précontrainte alvéolaire de béton', category: 'structure', unit: 'm²', carbonFactor: 42, recyclability: 90, estimatedPrice: 75 },
  { name: 'Bloc de béton creux standard (Aggloméré)', category: 'structure', unit: 'm²', carbonFactor: 18, recyclability: 90, estimatedPrice: 24 },
  { name: 'Brique de terre cuite alvéolaire (Mono\'mur)', category: 'structure', unit: 'm³', carbonFactor: 190, recyclability: 60, estimatedPrice: 165 },
  { name: 'Brique de terre crue compressée (BTC)', category: 'structure', unit: 'm³', carbonFactor: 35, recyclability: 95, estimatedPrice: 120 },
  { name: 'Pisé ou terre crue banchée local', category: 'structure', unit: 'm³', carbonFactor: 12, recyclability: 100, estimatedPrice: 85 },
  { name: 'Bois d\'œuvre Résineux d\'Europe (Ossature local)', category: 'structure', unit: 'm³', carbonFactor: -120, recyclability: 90, estimatedPrice: 380 }, // Carbon sink
  { name: 'Bois de feuillus massifs (Poteau-poutre Chêne/Hêtre)', category: 'structure', unit: 'm³', carbonFactor: -140, recyclability: 85, estimatedPrice: 720 }, // Carbon sink
  { name: 'Bois Lamellé Collé (BLC structurel)', category: 'structure', unit: 'm³', carbonFactor: -80, recyclability: 75, estimatedPrice: 550 },
  { name: 'Panneau bois lamellé croisé (CLT d\'épicéa)', category: 'structure', unit: 'm³', carbonFactor: -95, recyclability: 80, estimatedPrice: 620 },
  { name: 'Charpente traditionnelle en Sapin d\'Épicéa', category: 'structure', unit: 'm³', carbonFactor: -110, recyclability: 90, estimatedPrice: 420 },
  { name: 'Acier de construction recyclé (Filière électrique)', category: 'structure', unit: 'kg', carbonFactor: 0.9, recyclability: 99, estimatedPrice: 1.8 },
  { name: 'Acier de construction primaire (Haut-fourneau)', category: 'structure', unit: 'kg', carbonFactor: 2.2, recyclability: 99, estimatedPrice: 1.4 },
  { name: 'Pierre de taille calcaire de carrière locale', category: 'structure', unit: 'm³', carbonFactor: 45, recyclability: 95, estimatedPrice: 340 },
  { name: 'Mortier de ciment standard de pose', category: 'structure', unit: 'kg', carbonFactor: 0.22, recyclability: 80, estimatedPrice: 0.25 },
  { name: 'Mortier de chaux hydraulique naturelle', category: 'structure', unit: 'kg', carbonFactor: 0.12, recyclability: 90, estimatedPrice: 0.35 },

  // --- ISOLATION THERMIQUE ---
  { name: 'Laine de verre soufflée (combles perdus)', category: 'isolation', unit: 'm³', carbonFactor: 28, thermalConductivity: 0.042, recyclability: 30, estimatedPrice: 22 },
  { name: 'Laine de verre en rouleau (semi-rigide)', category: 'isolation', unit: 'm³', carbonFactor: 34, thermalConductivity: 0.035, recyclability: 30, estimatedPrice: 28 },
  { name: 'Laine de roche granulée soufflée', category: 'isolation', unit: 'm³', carbonFactor: 42, thermalConductivity: 0.040, recyclability: 40, estimatedPrice: 35 },
  { name: 'Polystyrène expansé standard (PSE blanc)', category: 'isolation', unit: 'm³', carbonFactor: 95, thermalConductivity: 0.038, recyclability: 10, estimatedPrice: 65 },
  { name: 'Polystyrène expansé graphité (PSE gris)', category: 'isolation', unit: 'm³', carbonFactor: 110, thermalConductivity: 0.031, recyclability: 12, estimatedPrice: 78 },
  { name: 'Polyuréthane projeté in-situ (mousse de sol)', category: 'isolation', unit: 'm³', carbonFactor: 165, thermalConductivity: 0.025, recyclability: 5, estimatedPrice: 115 },
  { name: 'Verre cellulaire rigide pare-vapeur (FOAMGLAS)', category: 'isolation', unit: 'm³', carbonFactor: 135, thermalConductivity: 0.038, recyclability: 50, estimatedPrice: 190 },
  { name: 'Ouate de cellulose (bio-sourcé en vrac)', category: 'isolation', unit: 'm³', carbonFactor: 9, thermalConductivity: 0.039, recyclability: 80, estimatedPrice: 18 },
  { name: 'Fibre de bois rigide pare-pluie dense (PXD)', category: 'isolation', unit: 'm³', carbonFactor: -15, thermalConductivity: 0.036, recyclability: 85, estimatedPrice: 52 },
  { name: 'Laine de chanvre & lin en sous-toiture', category: 'isolation', unit: 'm³', carbonFactor: -8, thermalConductivity: 0.038, recyclability: 80, estimatedPrice: 48 },
  { name: 'Métisse (lin/coton de recyclage textile)', category: 'isolation', unit: 'm³', carbonFactor: 12, thermalConductivity: 0.039, recyclability: 90, estimatedPrice: 32 },
  { name: 'Liège expansé naturel en dalles', category: 'isolation', unit: 'm³', carbonFactor: 18, thermalConductivity: 0.040, recyclability: 95, estimatedPrice: 145 },
  { name: 'Botte de paille agricole structurée (locale)', category: 'isolation', unit: 'm³', carbonFactor: -45, thermalConductivity: 0.048, recyclability: 100, estimatedPrice: 12 },
  { name: 'Béton de chanvre banché à la chaux', category: 'isolation', unit: 'm³', carbonFactor: -35, thermalConductivity: 0.070, recyclability: 90, estimatedPrice: 95 },

  // --- REVETEMENTS, PLATRERIE & TOITURES ---
  { name: 'Carrelage grès cérame émaillé (grands formats)', category: 'revetement', unit: 'm²', carbonFactor: 14, recyclability: 50, estimatedPrice: 35 },
  { name: 'Plaque de plâtre standard unitaire (BA13)', category: 'revetement', unit: 'm²', carbonFactor: 2.5, recyclability: 70, estimatedPrice: 6.5 },
  { name: 'Plaque de plâtre hydrofugée (BA13 Vert)', category: 'revetement', unit: 'm²', carbonFactor: 3.2, recyclability: 70, estimatedPrice: 9.8 },
  { name: 'Plâtre d\'intérieur projeté chaux-plâtre', category: 'revetement', unit: 'm²', carbonFactor: 1.8, recyclability: 80, estimatedPrice: 15 },
  { name: 'Enduit à base d\'argile et de sable naturel', category: 'revetement', unit: 'm²', carbonFactor: 0.4, recyclability: 100, estimatedPrice: 22 },
  { name: 'Chape de ravoirage ciment classique', category: 'revetement', unit: 'm²', carbonFactor: 12, recyclability: 90, estimatedPrice: 14 },
  { name: 'Parquet contrecollé sur mousse de liège', category: 'revetement', unit: 'm²', carbonFactor: 6.5, recyclability: 75, estimatedPrice: 48 },
  { name: 'Parquet chêne massif vernis direct usine', category: 'revetement', unit: 'm²', carbonFactor: -4.5, recyclability: 80, estimatedPrice: 95 },
  { name: 'Sol souple linoléum naturel sur jute (lin)', category: 'revetement', unit: 'm²', carbonFactor: 4.2, recyclability: 85, estimatedPrice: 32 },
  { name: 'Sol souple PVC dalles clipsées standard', category: 'revetement', unit: 'm²', carbonFactor: 8.5, recyclability: 30, estimatedPrice: 18 },
  { name: 'Bardage extérieur en clins de mélèze brut', category: 'revetement', unit: 'm²', carbonFactor: -3.8, recyclability: 90, estimatedPrice: 42 },
  { name: 'Bardage bois composite thermo-traité', category: 'revetement', unit: 'm²', carbonFactor: 7.2, recyclability: 60, estimatedPrice: 58 },
  { name: 'Tuiles plates de toiture en terre cuite', category: 'revetement', unit: 'm²', carbonFactor: 15, recyclability: 85, estimatedPrice: 28 },
  { name: 'Ardoises naturelles d\'Espagne pour toiture', category: 'revetement', unit: 'm²', carbonFactor: 6.8, recyclability: 90, estimatedPrice: 65 },
  { name: 'Couverture bac acier nervuré laqué', category: 'revetement', unit: 'm²', carbonFactor: 11, recyclability: 98, estimatedPrice: 22 },
  { name: 'Couverture zinc naturel à joint debout', category: 'revetement', unit: 'm²', carbonFactor: 19, recyclability: 95, estimatedPrice: 85 },
  { name: 'Peinture intérieure éco-labellisée biosourcée', category: 'revetement', unit: 'kg', carbonFactor: 1.5, recyclability: 0, estimatedPrice: 12 },

  // --- MENUISERIES & VITRAGES ---
  { name: 'Fenêtre double vitrage cadre bois résineux d\'Europe', category: 'menuiserie', unit: 'm²', carbonFactor: 55, recyclability: 80, estimatedPrice: 310 },
  { name: 'Fenêtre double vitrage cadre alu RPT haute isolation', category: 'menuiserie', unit: 'm²', carbonFactor: 125, recyclability: 95, estimatedPrice: 480 },
  { name: 'Fenêtre double vitrage cadre PVC multi-chambres', category: 'menuiserie', unit: 'm²', carbonFactor: 85, recyclability: 60, estimatedPrice: 260 },
  { name: 'Fenêtre triple vitrage haute performance cadre bois', category: 'menuiserie', unit: 'm²', carbonFactor: 65, recyclability: 80, estimatedPrice: 460 },
  { name: 'Fenêtre triple vitrage cadre composite Bois-Alu', category: 'menuiserie', unit: 'm²', carbonFactor: 110, recyclability: 90, estimatedPrice: 590 },
  { name: 'Porte-fenêtre vitrée coulissante coulissante alu RPT', category: 'menuiserie', unit: 'm²', carbonFactor: 138, recyclability: 95, estimatedPrice: 850 },
  { name: 'Porte extérieure blindée isolée acier & bois massif', category: 'menuiserie', unit: 'm²', carbonFactor: 145, recyclability: 80, estimatedPrice: 1200 },
  { name: 'Porte intérieure alvéolaire postformée de base', category: 'menuiserie', unit: 'm²', carbonFactor: 18, recyclability: 70, estimatedPrice: 120 },
  { name: 'Porte intérieure massive en hêtre à peindre', category: 'menuiserie', unit: 'm²', carbonFactor: -6.5, recyclability: 85, estimatedPrice: 240 },
  { name: 'Bloc-porte technique coupe-feu REI30 / EI30', category: 'menuiserie', unit: 'm²', carbonFactor: 48, recyclability: 65, estimatedPrice: 380 },
  { name: 'Verrière intérieure d\'atelier en acier thermolaqué', category: 'menuiserie', unit: 'm²', carbonFactor: 82, recyclability: 98, estimatedPrice: 650 },
  { name: 'Châssis de toit vitré double vitrage type VELUX', category: 'menuiserie', unit: 'm²', carbonFactor: 95, recyclability: 80, estimatedPrice: 350 },

  // --- TECHNIQUES (CVC, ELECTRICITE & ECO-SYSTEMES) ---
  { name: 'Réseaux aérauliques VMC Double Flux (mètres linéaires)', category: 'techniques', unit: 'kg', carbonFactor: 2.8, recyclability: 70, estimatedPrice: 15 },
  { name: 'Centrale double-flux échangeur rotatif haut rdt', category: 'techniques', unit: 'kg', carbonFactor: 12.5, recyclability: 80, estimatedPrice: 4500 },
  { name: 'Pompe à chaleur air/eau bi-bloc chauffage seul', category: 'techniques', unit: 'kg', carbonFactor: 8.5, recyclability: 85, estimatedPrice: 8500 },
  { name: 'Pompe à chaleur air/air multisplit gainable', category: 'techniques', unit: 'kg', carbonFactor: 9.8, recyclability: 80, estimatedPrice: 6200 },
  { name: 'Pompe à chaleur géothermique fluide/eau sondes', category: 'techniques', unit: 'kg', carbonFactor: 11.2, recyclability: 85, estimatedPrice: 14000 },
  { name: 'Chaudière murale gaz condensation micro-accumulée', category: 'techniques', unit: 'kg', carbonFactor: 5.2, recyclability: 90, estimatedPrice: 3200 },
  { name: 'Poêle à granulés de bois (Pellets fonte d\'acier)', category: 'techniques', unit: 'kg', carbonFactor: 4.5, recyclability: 95, estimatedPrice: 3800 },
  { name: 'Chauffe-eau thermodynamique intégré sur air ambiant', category: 'techniques', unit: 'kg', carbonFactor: 7.8, recyclability: 82, estimatedPrice: 2400 },
  { name: 'Radiateur inertie fluide caloporteur aluminium', category: 'techniques', unit: 'kg', carbonFactor: 6.4, recyclability: 95, estimatedPrice: 350 },
  { name: 'Panneaux solaires photovoltaïques monocristallins', category: 'techniques', unit: 'm²', carbonFactor: 165, recyclability: 90, estimatedPrice: 220 },
  { name: 'Capteurs solaires thermiques plans à eau glycolée', category: 'techniques', unit: 'm²', carbonFactor: 85, recyclability: 92, estimatedPrice: 450 },
  { name: 'Câblages électriques cuivre de distribution', category: 'techniques', unit: 'kg', carbonFactor: 1.8, recyclability: 95, estimatedPrice: 8 },
  { name: 'Cuve de récupération d\'eau de pluie béton 5000L', category: 'techniques', unit: 'kg', carbonFactor: 0.15, recyclability: 95, estimatedPrice: 1400 }
];
