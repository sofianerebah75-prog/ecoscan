/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { jsPDF } from 'jspdf';
import { FicheProject, AIDiagnostic, MaterialInput } from '../types';

// Helper to convert hexadecimal colors to RGB vectors
const hexToRgb = (hex: string) => {
  const cleanHex = hex.replace('#', '');
  const bigint = parseInt(cleanHex, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return { r, g, b };
};

// Safe French format helper for jsPDF to prevent narrow non-breaking space ([\u202f\u00a0]) from rendering as "/"
const formatNumberFR = (value: number, maximumFractionDigits: number = 0): string => {
  const formatted = value.toLocaleString('fr-FR', {
    maximumFractionDigits,
    minimumFractionDigits: 0
  });
  return formatted.replace(/[\u202f\u00a0\s]/g, ' ');
};

export function exportProjectToPDF(
  project: FicheProject,
  diagnostic: AIDiagnostic | null,
  totalCarbon: number
) {
  // Extract Agency config details
  const brandConfig = project.agencyConfig || { companyName: '', logoUrl: '', accentColor: '#059669' };
  const accentHex = brandConfig.accentColor || '#059669';
  const rgb = hexToRgb(accentHex);

  // Create PDF document instance
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageHeight = doc.internal.pageSize.getHeight();
  const pageWidth = doc.internal.pageSize.getWidth();
  let currentY = 15;
  let pageNumber = 1;

  // Helper to check for page break and insert elegant footer
  const checkPageBreak = (neededHeight: number) => {
    if (currentY + neededHeight > pageHeight - 17) {
      drawFooter();
      doc.addPage();
      pageNumber += 1;
      drawHeader();
      currentY = 25;
    }
  };

  const drawHeader = () => {
    // Dynamic top accent border matching the brand color
    doc.setFillColor(rgb.r, rgb.g, rgb.b);
    doc.rect(15, currentY - 5, pageWidth - 30, 1.5, 'F');
    currentY += 2;
  };

  const drawFooter = () => {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184); // slate-400
    
    // White label transmission text
    const footerText = brandConfig.companyName 
      ? `Rapport certifié transmis par ${brandConfig.companyName.toUpperCase()} — Calculateur ECOSCAN RE2020`
      : `ECOSCAN RE2020 — Rapport d'Éco-Conception de Synthèse Bâtiment`;

    doc.text(
      footerText,
      15,
      pageHeight - 10
    );
    doc.text(
      `Page ${pageNumber}`,
      pageWidth - 25,
      pageHeight - 10
    );
  };

  const truncateString = (str: string, maxLen: number) => {
    return str.length > maxLen ? str.slice(0, maxLen - 2) + '...' : str;
  };

  // --- START PDF GENERATION ---
  drawHeader();

  // 1. COVER / COMPAGNIE HEADER BLOCK
  if (brandConfig.logoUrl) {
    try {
      // Draw base64 logo on the top right
      doc.addImage(brandConfig.logoUrl, 'PNG', pageWidth - 55, currentY, 40, 12);
    } catch (e) {
      // String fallback
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(rgb.r, rgb.g, rgb.b);
      doc.text(brandConfig.companyName ? brandConfig.companyName.toUpperCase() : 'ECOSCAN RE2020', pageWidth - 55, currentY + 6);
    }
  }

  // Draw corporate main header text on the left
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(rgb.r, rgb.g, rgb.b);
  doc.text(brandConfig.companyName ? brandConfig.companyName.toUpperCase() : 'ECOSCAN RE2020', 15, currentY + 1);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text('Rapport d’Éco-Conception Bâtiment professionnel (ACV RE2020)', 15, currentY + 5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42); // slate-900
  doc.text('RÉFÉRENCE DATE: ' + new Date().toLocaleDateString('fr-FR'), pageWidth - 110, currentY + 1);
  
  doc.setFont('helvetica', 'normal');
  doc.text('PROTOCOLE : RE2020 v1.3 (Mise à Jour Janvier 2026)', pageWidth - 110, currentY + 5);

  currentY += 15;

  // 2. MAIN BENTO PROJECT SUM BOX
  doc.setFillColor(248, 250, 252); // slate-50
  doc.rect(15, currentY, pageWidth - 30, 28, 'F');
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.rect(15, currentY, pageWidth - 30, 28, 'D');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42); // slate-900
  doc.text(project.name, 19, currentY + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105); // slate-600
  doc.text(`Localisation : ${project.location}`, 19, currentY + 13);
  doc.text(`Typologie : ${project.type.toUpperCase()}`, 19, currentY + 18);
  
  const targetLabel = project.target === 'seuil_2022' ? 'RE2020 Seuil 2022' : 
                      project.target === 'seuil_2025' ? 'RE2020 Seuil 2025' :
                      project.target === 'seuil_2028' ? 'Ambitieux Seuil 2028' :
                      project.target === 'seuil_2031' ? 'Hautement décarboné 2031' : 'Bâtiment Passif';

  doc.text(`Objectif RE2020 : ${targetLabel}`, 19, currentY + 23);

  doc.text(`Surface Habitable : ${project.surfaceArea} m²`, pageWidth / 2 + 10, currentY + 13);
  doc.text(`Zone Climatique : ${project.zone}`, pageWidth / 2 + 10, currentY + 18);
  
  const heatingLabel = project.energy.heatingMode === 'pac' ? 'Pompe à chaleur (électrique)' :
                        project.energy.heatingMode === 'biomasse' ? 'Biomasse / Granulés' :
                        project.energy.heatingMode === 'gaz' ? 'Chaudière Gaz condensation' :
                        project.energy.heatingMode === 'electricite' ? 'Convecteurs électriques' : 'Réseau Urbain';
  doc.text(`Vecteur Énergie : ${heatingLabel}`, pageWidth / 2 + 10, currentY + 23);

  currentY += 36;

  // 3. GRAPHICS SECTION I: DYNAMIC PROGRESS BAR GAUGES (SCORES THERMIQUE & CARBONE)
  if (diagnostic) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text('RÉSULTATS DE CONFORMITÉ & RATING ÉCO-CONCEPTION', 15, currentY);
    
    doc.setDrawColor(rgb.r, rgb.g, rgb.b);
    doc.line(15, currentY + 1.5, pageWidth - 15, currentY + 1.5);
    currentY += 6;

    // Draw Score Bento Boxes
    const drawRatingBar = (x: number, y: number, w: number, label: string, score: number, colorRgb: {r: number, g: number, b: number}) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(label, x, y);
      
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text(`${score} / 100`, x + w - 16, y);

      // Gauge background
      doc.setFillColor(241, 245, 249);
      doc.rect(x, y + 2, w, 3.5, 'F');
      
      // Active bar
      doc.setFillColor(colorRgb.r, colorRgb.g, colorRgb.b);
      doc.rect(x, y + 2, w * (score / 100), 3.5, 'F');
    };

    // Calculate columns
    const colW = (pageWidth - 30 - 8) / 2; // Split page width in half with margin gap
    
    // Rows
    drawRatingBar(15, currentY + 4, colW, 'SCORE RE2020 GLOBAL', diagnostic.globalScore, rgb);
    drawRatingBar(15 + colW + 8, currentY + 4, colW, 'PERFORMANCE THERMIQUE ENVELOPPE', diagnostic.thermalPerformanceScore, { r: 59, g: 130, b: 246 }); // blue
    
    drawRatingBar(15, currentY + 16, colW, 'CARBONE MATÉRIAUX (Ic_matériaux)', diagnostic.carbonEmbodiesScore, { r: 16, g: 185, b: 129 }); // emerald
    drawRatingBar(15 + colW + 8, currentY + 16, colW, 'CARBONE OPÉRATIONNEL (Ic_énergie)', diagnostic.carbonOperationalScore, { r: 245, g: 158, b: 11 }); // amber

    // Status Banner Box inside Bento
    currentY += 26;
    doc.setFillColor(248, 250, 252);
    if (diagnostic.re2020Status === 'conforme') {
      doc.setFillColor(240, 253, 250); // soft emerald bg
      doc.setDrawColor(16, 185, 129);
    } else if (diagnostic.re2020Status === 'limite') {
      doc.setFillColor(255, 251, 235); // soft amber bg
      doc.setDrawColor(245, 158, 11);
    } else {
      doc.setFillColor(255, 241, 242); // soft rose bg
      doc.setDrawColor(244, 63, 94);
    }
    
    doc.rect(15, currentY, pageWidth - 30, 14, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    const statusText = diagnostic.re2020Status === 'conforme' ? '✓ STATUS ESTIMÉ : CONFORME (CONFIDENCE FORTE)' :
                       diagnostic.re2020Status === 'limite' ? '⚠ STATUS ESTIMÉ : ALERTE DE CONFORMITÉ (SEUILS LIMITES)' :
                       '✗ STATUS ESTIMÉ : CONFORME INCERTAIN / EX-SEUILS RE2020';
    let textR = 190;
    let textG = 24;
    let textB = 74;
    if (diagnostic.re2020Status === 'conforme') {
      textR = 16;
      textG = 115;
      textB = 81;
    } else if (diagnostic.re2020Status === 'limite') {
      textR = 146;
      textG = 84;
      textB = 12;
    }
    doc.setTextColor(textR, textG, textB);
    doc.text(statusText, 19, currentY + 5.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(diagnostic.re2020Explanation, 19, currentY + 10);

    currentY += 21;
  }

  // 4. GRAPHICS SECTION II: BAR CHART GENERATED FOR CATEGORY DISTRIBUTION
  checkPageBreak(55);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('RÉPARTITION VECTORIELLE DE L’IMPACT CARBONE PAR LOTS (Ic_matériaux)', 15, currentY);
  
  doc.setDrawColor(rgb.r, rgb.g, rgb.b);
  doc.line(15, currentY + 1.5, pageWidth - 15, currentY + 1.5);
  currentY += 6;

  // Compute category totals
  const categorySum: { [key: string]: number } = {
    'structure': 0,
    'isolation': 0,
    'revetement': 0,
    'menuiserie': 0,
    'techniques': 0
  };

  project.materials.forEach((m) => {
    const emission = m.quantity * m.carbonFactor;
    if (categorySum[m.category] !== undefined) {
      categorySum[m.category] += emission;
    } else {
      categorySum[m.category] = emission;
    }
  });

  const categories = [
    { key: 'structure', label: 'Structure & Gros Œuvre', color: '#1E293B', rgb: { r: 30, g: 41, b: 59 } },
    { key: 'isolation', label: 'Isolants Thermiques', color: '#059669', rgb: { r: 5, g: 150, b: 105 } },
    { key: 'revetement', label: 'Finitions / Plâtrerie', color: '#4F46E5', rgb: { r: 79, g: 70, b: 229 } },
    { key: 'menuiserie', label: 'Menuiseries / Baies', color: '#D97706', rgb: { r: 217, g: 119, b: 6 } },
    { key: 'techniques', label: 'Équipements & Réseaux', color: '#2563EB', rgb: { r: 37, g: 99, b: 235 } }
  ];

  // Find max value to calibrate scales
  const maxCategoryBytes = Math.max(...categories.map(c => Math.abs(categorySum[c.key])), 500); // minimum 500 for scale
  
  // Draw Chart Area
  doc.setFillColor(248, 250, 252); // slate-50 background for graphics
  doc.rect(15, currentY, pageWidth - 30, 48, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.rect(15, currentY, pageWidth - 30, 48, 'D');

  // Axis labels
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184); // slate-400
  doc.line(65, currentY + 3, 65, currentY + 41); // y-axis line at 65mm
  doc.text('0', 65, currentY + 45);
  doc.text(`${formatNumberFR(maxCategoryBytes / 2)} kg`, 115, currentY + 45);
  doc.text(`${formatNumberFR(maxCategoryBytes)} kg`, 165, currentY + 45);
  
  // Dotted helper grids
  doc.setDrawColor(241, 245, 249);
  doc.line(115, currentY + 3, 115, currentY + 41);
  doc.line(165, currentY + 3, 165, currentY + 41);

  let barStartY = currentY + 5;
  const maxBarLength = 105; // mm in page layout

  categories.forEach((cat) => {
    const val = categorySum[cat.key] || 0;
    
    // Label
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);
    doc.text(cat.label, 18, barStartY + 4);

    // Compute size
    const valueRatio = Math.min(1, Math.abs(val) / maxCategoryBytes);
    const barWidth = valueRatio * maxBarLength;

    if (val < 0) {
      // Carbon sink behavior (e.g. bio-sourced wood negative factor)
      doc.setFillColor(16, 185, 129); // green
      doc.rect(65 - Math.min(25, barWidth), barStartY + 1, Math.min(25, barWidth), 4.5, 'F');
      
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7);
      doc.setTextColor(16, 185, 129);
      doc.text(`Puits : ${formatNumberFR(val)} kg`, 65 + 2, barStartY + 4.5);
    } else {
      // Direct emission bar
      doc.setFillColor(cat.rgb.r, cat.rgb.g, cat.rgb.b);
      doc.rect(65, barStartY + 1, barWidth, 4.5, 'F');
      
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(15, 23, 42);
      doc.text(`${formatNumberFR(val)} kg`, 65 + barWidth + 2, barStartY + 4.5);
    }

    barStartY += 7;
  });

  currentY += 56;

  // 5. DETAILED TABLE OF MATERIALS
  checkPageBreak(40);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('I. COMPTABILITÉ ENVIRONNEMENTALE DES COMPOSANTS (FDES)', 15, currentY);

  doc.setDrawColor(rgb.r, rgb.g, rgb.b); // color with brand accent
  doc.setLineWidth(0.4);
  doc.line(15, currentY + 1.5, pageWidth - 15, currentY + 1.5);
  doc.setLineWidth(0.2); // reset

  currentY += 7;

  // Table Headers
  doc.setFillColor(241, 245, 249); // slate-100
  doc.rect(15, currentY, pageWidth - 30, 8, 'F');
  doc.setDrawColor(203, 213, 225); // slate-300
  doc.line(15, currentY, pageWidth - 15, currentY);
  doc.line(15, currentY + 8, pageWidth - 15, currentY + 8);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('Lot / Catégorie', 17, currentY + 5.5);
  doc.text('Nom du Matériau / Fiche FDES', 48, currentY + 5.5);
  doc.text('Quantité', 115, currentY + 5.5);
  doc.text('Facteur Carbone', 135, currentY + 5.5);
  doc.text('Impact Ic_construction', 165, currentY + 5.5);

  currentY += 8;

  // Materials Rows
  project.materials.forEach((mat) => {
    checkPageBreak(8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(30, 41, 59);

    const categoryText = mat.category.charAt(0).toUpperCase() + mat.category.slice(1);
    const totalMatCarbon = mat.quantity * mat.carbonFactor;

    doc.text(truncateString(categoryText, 14), 17, currentY + 5);
    doc.text(truncateString(mat.name, 35), 48, currentY + 5);
    doc.text(`${mat.quantity} ${mat.unit}`, 115, currentY + 5);
    doc.text(`${mat.carbonFactor} kgCO2/${mat.unit}`, 135, currentY + 5);

    // Color code and draw the contribution text
    if (totalMatCarbon <= 0) {
      doc.setTextColor(16, 185, 129); // carbon sink
    } else if (totalMatCarbon > 1500) {
      doc.setTextColor(190, 24, 74); // red alert
    } else {
      doc.setTextColor(30, 41, 59);
    }
    doc.text(
      `${totalMatCarbon > 0 ? '+' : ''}${formatNumberFR(totalMatCarbon)} kg CO2`,
      165,
      currentY + 5
    );

    // Trace line under row
    doc.setDrawColor(241, 245, 249);
    doc.line(15, currentY + 8, pageWidth - 15, currentY + 8);

    currentY += 8;
  });

  // Total summary block
  checkPageBreak(25);
  currentY += 2;
  doc.setFillColor(248, 250, 252);
  doc.rect(15, currentY, pageWidth - 30, 18, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.rect(15, currentY, pageWidth - 30, 18, 'D');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(`TOTAL CARBONE CONSTRUCTIF (Ic_matériaux) :`, 18, currentY + 7);
  
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(`${formatNumberFR(totalCarbon)} kg CO2eq`, 142, currentY + 7);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(rgb.r, rgb.g, rgb.b); // custom brand color
  doc.text(`EMPREINTE CARBONE SPÉCIFIQUE : ${(totalCarbon / (project.surfaceArea || 1)).toFixed(1)} kg CO2eq / m²`, 18, currentY + 13);

  currentY += 25;

  // 6. ENERGY SECTOR
  checkPageBreak(35);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('II. ESTIMATION DE L’ÉNERGIE OPÉRATIONNELLE CEP (Ic_énergie)', 15, currentY);

  doc.setDrawColor(rgb.r, rgb.g, rgb.b); // color with brand accent
  doc.setLineWidth(0.4);
  doc.line(15, currentY + 1.5, pageWidth - 15, currentY + 1.5);
  doc.setLineWidth(0.2); // reset

  currentY += 7;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.text(`• Mode de chauffage principal programmé : ${heatingLabel}`, 17, currentY + 4);
  doc.text(`• Consommation annuelle de chauffage estimée (Cep,ch) : ${project.energy.annualHeatingConsumption} kWh/m²/an`, 17, currentY + 9);
  doc.text(`• Autres consommations de l'immeuble (ventilation, éclairage, ECS...) : ${project.energy.otherConsumptions} kWh/m²/an`, 17, currentY + 14);

  currentY += 22;

  // --- SECTION III. COMPARAISON TECHNIQUE ET PROJECTIONS CARBONE RE2020 ---
  // Force Page Break to render these premium visual graphics on their own clean page
  doc.addPage();
  pageNumber += 1;
  drawHeader();
  currentY = 25;

  // RE2020 Threshold calculations
  const currentRatio = project.surfaceArea > 0 ? (totalCarbon / project.surfaceArea) : 0;
  const projectType = project.type || 'individuel';
  const thresholdsByType: Record<string, { 2022: number; 2025: number; 2028: number; 2031: number }> = {
    individuel: { 2022: 640, 2025: 530, 2028: 475, 2031: 415 },
    collectif: { 2022: 740, 2025: 650, 2028: 580, 2031: 490 },
    bureaux: { 2022: 980, 2025: 840, 2028: 720, 2031: 610 },
    enseignement: { 2022: 850, 2025: 750, 2028: 650, 2031: 550 },
  };
  const typeThresholds = thresholdsByType[projectType] || thresholdsByType.individuel;

  // Lifecycle calculations
  const heatingModeForLCA = project.energy.heatingMode || 'pac';
  let carbonFactorEnergy = 0.052; // kg CO2eq / kWh
  if (heatingModeForLCA === 'biomasse') carbonFactorEnergy = 0.024;
  else if (heatingModeForLCA === 'pac') carbonFactorEnergy = 0.052;
  else if (heatingModeForLCA === 'gaz') carbonFactorEnergy = 0.227;
  else if (heatingModeForLCA === 'electricite') carbonFactorEnergy = 0.075;
  else if (heatingModeForLCA === 'reseau') carbonFactorEnergy = 0.090;

  const annualHeatingConsumption = project.energy.annualHeatingConsumption || 0;
  const otherConsumptions = project.energy.otherConsumptions || 0;
  const annualConsumptionkWh = (annualHeatingConsumption + otherConsumptions) * project.surfaceArea;
  const annualCarbonEnergyKg = annualConsumptionkWh * carbonFactorEnergy;

  const projectionPoints: { year: number; std: number; opt: number }[] = [];
  let accumulativeStandardKg = totalCarbon;
  let accumulativeOptimizedKg = totalCarbon * 0.8;

  for (let year = 0; year <= 50; year++) {
    if (year > 0) {
      accumulativeStandardKg += annualCarbonEnergyKg;
      const energyEmissionsThisYear = annualCarbonEnergyKg * Math.pow(1 - 0.018, year);
      accumulativeOptimizedKg += energyEmissionsThisYear;
    }
    if (year === 0 || year === 10 || year === 20 || year === 30 || year === 40 || year === 50) {
      projectionPoints.push({
        year,
        std: accumulativeStandardKg / 1000, // Tonnes
        opt: accumulativeOptimizedKg / 1000, // Tonnes
      });
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('III. COMPARAISON TECHNIQUE ET PROJECTIONS CARBONE RE2020', 15, currentY);

  doc.setDrawColor(rgb.r, rgb.g, rgb.b); // color with brand accent
  doc.setLineWidth(0.4);
  doc.line(15, currentY + 1.5, pageWidth - 15, currentY + 1.5);
  doc.setLineWidth(0.2); // reset

  currentY += 8;

  // 1. Threshold Milestone Graph
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.text("Conformité réglementaire : Impact carbone Vs Seuils de l'État (kg CO2eq / m²)", 15, currentY);

  // Draw Threshold Milestone Graph Box
  const thrBoxY = currentY + 2;
  doc.setFillColor(248, 250, 252);
  doc.rect(15, thrBoxY, 180, 52, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.rect(15, thrBoxY, 180, 52, 'D');

  // Draw Grid Lines representing thresholds scale
  const maxY = Math.max(typeThresholds[2022], currentRatio) * 1.15;
  const gridPcts = [0.25, 0.5, 0.75, 1.0];
  doc.setDrawColor(235, 240, 245);
  doc.setLineWidth(0.25);
  gridPcts.forEach(pct => {
    const gridY = thrBoxY + 41 - (pct * 35);
    doc.line(18, gridY, 192, gridY);
    // Draw scale tick label on left
    doc.setFontSize(6.5);
    doc.setTextColor(148, 163, 184);
    doc.text(`${Math.round(pct * maxY)}`, 17, gridY - 0.5);
  });

  // Threshold Bars Setup
  const milestoneVals = [
    typeThresholds[2022],
    typeThresholds[2025],
    typeThresholds[2028],
    typeThresholds[2031],
    currentRatio
  ];
  const milestoneLabels = [
    'Seuil 2022',
    'Seuil 2025',
    'Seuil 2028',
    'Seuil 2031',
    'Projet Actuel'
  ];
  
  // Colors: slate-400 (slate-400), slate-500, slate-600, slate-750, and relative dynamic project color
  const milestoneColors = [
    { r: 148, g: 163, b: 184 },
    { r: 100, g: 116, b: 139 },
    { r: 71, g: 85, b: 105 },
    { r: 51, g: 65, b: 85 }
  ];

  let currentProjectColor = { r: 239, g: 68, b: 68 }; // Red default (Non conforme)
  let complianceBadgeText = "NON CONFORME RE2020";
  let complianceBadgeColor = { r: 220, g: 38, b: 38 }; // red

  if (currentRatio <= typeThresholds[2031]) {
    currentProjectColor = { r: 16, g: 185, b: 129 }; // Emerald (Excellent compliance)
    complianceBadgeText = "CONFORME RE2020 (Jalon Ambitieux 2031)";
    complianceBadgeColor = { r: 13, g: 148, b: 136 }; // teal/green
  } else if (currentRatio <= typeThresholds[2028]) {
    currentProjectColor = { r: 5, g: 150, b: 105 }; // Green 600
    complianceBadgeText = "CONFORME RE2020 (Jalon Futur 2028)";
    complianceBadgeColor = { r: 16, g: 115, b: 81 }; // emerald
  } else if (currentRatio <= typeThresholds[2025]) {
    currentProjectColor = { r: 59, g: 130, b: 246 }; // Blue
    complianceBadgeText = "CONFORME RE2020 (Jalon Standard 2025)";
    complianceBadgeColor = { r: 37, g: 99, b: 235 }; // blue
  } else if (currentRatio <= typeThresholds[2022]) {
    currentProjectColor = { r: 245, g: 158, b: 11 }; // Amber
    complianceBadgeText = "CONFORME LIMITE RE2020 (Jalon 2022)";
    complianceBadgeColor = { r: 180, g: 83, b: 9 }; // amber-700
  }

  // Render Milestones Bars
  for (let i = 0; i < 5; i++) {
    const val = milestoneVals[i];
    const isProject = i === 4;
    const color = isProject ? currentProjectColor : milestoneColors[i];
    const barHeight = (val / maxY) * 35;
    const barX = 15 + 23 + (i * 32); // coordinates evenly spacing out the five columns

    // Render bar
    doc.setFillColor(color.r, color.g, color.b);
    doc.rect(barX, thrBoxY + 41 - barHeight, 14, barHeight, 'F');

    // Value text above bar
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(isProject ? color.r : 51, isProject ? color.g : 65, isProject ? color.b : 85);
    doc.text(`${val.toFixed(1)}`, barX + 7, thrBoxY + 41 - barHeight - 1.5, { align: 'center' });

    // Label below bar
    doc.setFont('helvetica', 'semibold');
    doc.setFontSize(7);
    doc.setTextColor(isProject ? color.r : 100, isProject ? color.g : 116, isProject ? color.b : 139);
    doc.text(milestoneLabels[i], barX + 7, thrBoxY + 45.5, { align: 'center' });
  }

  // Draw mini-badge with compliance status inside chart box
  doc.setFillColor(255, 255, 255);
  doc.rect(20, thrBoxY + 4, 110, 6, 'F');
  doc.setDrawColor(complianceBadgeColor.r, complianceBadgeColor.g, complianceBadgeColor.b);
  doc.rect(20, thrBoxY + 4, 110, 6, 'D');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(complianceBadgeColor.r, complianceBadgeColor.g, complianceBadgeColor.b);
  doc.text(`   ${complianceBadgeText}`, 21, thrBoxY + 8);

  currentY += 61;

  // 2. 50-Year Cumulative LCA Line Graph
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.text('Analyse Prospective : ACV Prospective Cumulée à 50 Ans (Tonnes CO2eq)', 15, currentY);

  const lcaBoxY = currentY + 2;
  doc.setFillColor(248, 250, 252);
  doc.rect(15, lcaBoxY, 180, 52, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.rect(15, lcaBoxY, 180, 52, 'D');

  // Find max Tonnes for mapping coordinate system
  const maxT = Math.max(...projectionPoints.map(p => p.std)) * 1.1;

  // Grid lines
  const lcaGridPcts = [0.25, 0.5, 0.75, 1.0];
  doc.setDrawColor(235, 240, 245);
  doc.setLineWidth(0.25);
  lcaGridPcts.forEach(pct => {
    const gridY = lcaBoxY + 42 - (pct * 33);
    doc.line(18, gridY, 192, gridY);
    // Draw tick labels on the left axis
    doc.setFontSize(6.5);
    doc.setTextColor(148, 163, 184);
    doc.text(`${Math.round(pct * maxT)} t`, 16, gridY - 0.5);
  });

  // Year Ticks mapping coordinates
  const lcaPointsX = [0, 1, 2, 3, 4, 5].map(i => 15 + 22 + (i * 27.5)); // x positions beautifully centered (6 points)

  // Standard line reference
  doc.setDrawColor(100, 116, 139); // slate-500
  doc.setLineWidth(0.4);
  for (let i = 0; i < 5; i++) {
    const x1 = lcaPointsX[i];
    const y1 = lcaBoxY + 42 - (projectionPoints[i].std / maxT) * 33;
    const x2 = lcaPointsX[i+1];
    const y2 = lcaBoxY + 42 - (projectionPoints[i+1].std / maxT) * 33;
    doc.line(x1, y1, x2, y2);
  }

  // Optimized line trajectory
  doc.setDrawColor(16, 185, 129); // emerald-500
  doc.setLineWidth(1.0);
  for (let i = 0; i < 5; i++) {
    const x1 = lcaPointsX[i];
    const y1 = lcaBoxY + 42 - (projectionPoints[i].opt / maxT) * 33;
    const x2 = lcaPointsX[i+1];
    const y2 = lcaBoxY + 42 - (projectionPoints[i+1].opt / maxT) * 33;
    doc.line(x1, y1, x2, y2);
  }

  // Points and text values
  for (let i = 0; i < 6; i++) {
    const x = lcaPointsX[i];
    const pt = projectionPoints[i];
    const stdY = lcaBoxY + 42 - (pt.std / maxT) * 33;
    const optY = lcaBoxY + 42 - (pt.opt / maxT) * 33;

    // Standard dots
    doc.setFillColor(100, 116, 139);
    doc.circle(x, stdY, 0.8, 'F');
    // Standard label (only on every other point or end point to avoid crowding)
    if (i === 0 || i === 3 || i === 5) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(100, 116, 139);
      doc.text(`${Math.round(pt.std)}t`, x, stdY - 2, { align: 'center' });
    }

    // Optimized dots
    doc.setFillColor(16, 185, 129);
    doc.circle(x, optY, 0.9, 'F');
    // Optimized label
    if (i === 0 || i === 3 || i === 5) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(16, 185, 129);
      doc.text(`${Math.round(pt.opt)}t`, x, optY + 3.2, { align: 'center' });
    }

    // Year labels below axes
    doc.setFont('helvetica', 'semibold');
    doc.setFontSize(7);
    doc.setTextColor(71, 85, 105);
    doc.text(`An ${pt.year === 0 ? '0' : pt.year}`, x, lcaBoxY + 46.5, { align: 'center' });
  }

  // Legends inside LCA Box
  doc.setFont('helvetica', 'semibold');
  doc.setFontSize(6.5);
  
  // Statu Quo legend
  doc.setFillColor(100, 116, 139);
  doc.rect(20, lcaBoxY + 4, 3, 2.5, 'F');
  doc.setTextColor(71, 85, 105);
  doc.text('Référence (Statu Quo)', 25, lcaBoxY + 6.2);

  // Bas Carbone legend
  doc.setFillColor(16, 185, 129);
  doc.rect(53, lcaBoxY + 4, 3, 2.5, 'F');
  doc.setTextColor(16, 185, 129);
  doc.text('Trajectoire Bas Carbone (Gain de -20% lot construction + efficacité énergétique)', 58, lcaBoxY + 6.2);

  currentY += 65;

  // 7. DIAGNOSTIC RE2020 IA RECO (If available!)
  if (diagnostic) {
    checkPageBreak(65);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text('III. SYNTHÈSE ANALYTIQUE DE DÉCARBONATION PAR L’EXPERT IA', 15, currentY);

    doc.setDrawColor(rgb.r, rgb.g, rgb.b); // color with brand accent
    doc.setLineWidth(0.4);
    doc.line(15, currentY + 1.5, pageWidth - 15, currentY + 1.5);
    doc.setLineWidth(0.2);

    currentY += 7;

    // Split text into multiline to fit pdf margins safely
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    
    const splitSummary = doc.splitTextToSize(diagnostic.analysisSummary, pageWidth - 30);
    doc.text(splitSummary, 15, currentY + 4);

    currentY += (splitSummary.length * 4) + 8;

    // POINTS FORTS ET PISTES
    checkPageBreak(40);
    const startYLists = currentY;

    // Points forts column
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(16, 185, 129);
    doc.text('Gains de conformité & Atouts :', 15, currentY);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    let leftY = currentY + 5;
    diagnostic.pointsForts.forEach((pt) => {
      const splitPt = doc.splitTextToSize(`• ${pt}`, (pageWidth / 2) - 18);
      doc.text(splitPt, 15, leftY);
      leftY += (splitPt.length * 3.5) + 1.5;
    });

    // Pistes column
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(217, 119, 6); // amber-600
    doc.text('Recommandations d\'amélioration :', (pageWidth / 2) + 5, currentY);
    
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    let rightY = currentY + 5;
    diagnostic.pistesAmelioration.forEach((ps) => {
      const splitPs = doc.splitTextToSize(`• ${ps}`, (pageWidth / 2) - 18);
      doc.text(splitPs, (pageWidth / 2) + 5, rightY);
      rightY += (splitPs.length * 3.5) + 1.5;
    });

    currentY = Math.max(leftY, rightY) + 8;

    // ALTERNATIVE SUGGESTIONS
    if (diagnostic.alternatives && diagnostic.alternatives.length > 0) {
      checkPageBreak(50);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text('Substitutions biosourcées recommandées par Gemini :', 15, currentY);

      currentY += 5;

      diagnostic.alternatives.forEach((alt) => {
        checkPageBreak(25);
        doc.setFillColor(250, 250, 250);
        doc.rect(15, currentY, pageWidth - 30, 18, 'F');
        doc.setDrawColor(226, 232, 240);
        doc.rect(15, currentY, pageWidth - 30, 18, 'D');

        // Heading alternative Saving
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(16, 185, 129); // green brand
        doc.text(`Biosourcé conseillé : économie carbone de -${alt.carbonSaving}%`, 18, currentY + 5);

        // Origine vs Suggestion
        doc.setFont('helvetica', 'semibold');
        doc.setTextColor(15, 23, 42);
        doc.text(`${alt.originalMaterialName}  ➜  ${alt.suggestedMaterial}`, 18, currentY + 10);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(100, 116, 139);
        doc.text(truncateString(alt.reason, 115), 18, currentY + 14);

        currentY += 21;
      });
    }
  }

  // Draw footer on last page
  drawFooter();

  // Save the built PDF Report
  const filename = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_rapport_re2020.pdf`;
  doc.save(filename);
}
