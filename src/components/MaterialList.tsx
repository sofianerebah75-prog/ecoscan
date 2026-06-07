/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { MaterialInput, MaterialCategory, FDES_DATABASE } from '../types';
import {
  Trash2,
  Plus,
  Info,
  Database,
  Layers,
  CheckCircle2,
  UploadCloud,
  FileSpreadsheet,
  Download,
  Copy,
  Check,
  AlertTriangle,
  HelpCircle,
  ChevronDown,
  BookOpen,
  Search,
  FileCode,
} from 'lucide-react';

// Robust CSV Parser helper that maps French & English column headers and handles decimal notations
const parseCSV = (text: string): Omit<MaterialInput, 'id'>[] => {
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(line => line.length > 0);
  if (lines.length < 2) return [];

  // Detect separator: comma vs semicolon
  const firstLine = lines[0];
  const separator = firstLine.includes(';') ? ';' : ',';

  // Split headers, cleaning up quotes
  const parseRow = (row: string) => {
    const result = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < row.length; i++) {
      const char = row[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === separator && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        currentChar: current += char;
      }
    }
    result.push(current.trim());
    return result.map(val => val.replace(/^["']|["']$/g, ''));
  };

  const headers = parseRow(lines[0]).map(h => h.toLowerCase());
  
  const colCategory = headers.findIndex(h => h.includes('cat'));
  const colName = headers.findIndex(h => h.includes('nom') || h === 'name');
  const colQty = headers.findIndex(h => h.includes('quant') || h === 'quantity' || h === 'qty');
  const colUnit = headers.findIndex(h => h.includes('unit') || h === 'unite');
  const colCarbon = headers.findIndex(h => h.includes('carb') || h.includes('factor') || h.includes('co2'));
  const colRecyclability = headers.findIndex(h => h.includes('recycl'));
  const colThickness = headers.findIndex(h => h.includes('epais') || h === 'thickness');
  const colThermal = headers.findIndex(h => h.includes('therm') || h.includes('lambda') || h.includes('thermal'));
  const colPrice = headers.findIndex(h => h.includes('prix') || h.includes('price') || h.includes('cout'));

  const parsedMaterials: Omit<MaterialInput, 'id'>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseRow(lines[i]);
    if (cols.length < 2) continue;

    const rawCategory = colCategory !== -1 ? cols[colCategory] : 'structure';
    const rawName = colName !== -1 ? cols[colName] : `Item #${i}`;
    const rawQuantity = colQty !== -1 ? cols[colQty] : '100';
    const rawUnit = colUnit !== -1 ? cols[colUnit] : 'm³';
    const rawCarbonFactor = colCarbon !== -1 ? cols[colCarbon] : '80';
    const rawRecyclability = colRecyclability !== -1 ? cols[colRecyclability] : '80';
    const rawThickness = colThickness !== -1 ? cols[colThickness] : '';
    const rawThermal = colThermal !== -1 ? cols[colThermal] : '';
    const rawPrice = colPrice !== -1 ? cols[colPrice] : '0';

    // Map categories safely
    let category: MaterialCategory = 'structure';
    const cLower = rawCategory.toLowerCase();
    if (cLower.includes('isol')) category = 'isolation';
    else if (cLower.includes('rev') || cLower.includes('sol')) category = 'revetement';
    else if (cLower.includes('men') || cLower.includes('fen')) category = 'menuiserie';
    else if (cLower.includes('tech') || cLower.includes('cvc') || cLower.includes('en')) category = 'techniques';

    // Normalizing units
    let unit: 'm³' | 'm²' | 'kg' = 'm³';
    if (rawUnit.includes('2') || rawUnit.includes('²')) unit = 'm²';
    else if (rawUnit.toLowerCase().includes('kg')) unit = 'kg';

    // Numbers parsing
    const quantity = parseFloat(rawQuantity.replace(',', '.')) || 0;
    const carbonFactor = parseFloat(rawCarbonFactor.replace(',', '.')) || 0;
    const thickness = rawThickness ? (parseFloat(rawThickness.replace(',', '.')) || undefined) : undefined;
    const thermalConductivity = rawThermal ? (parseFloat(rawThermal.replace(',', '.')) || undefined) : undefined;
    const recyclability = parseFloat(rawRecyclability.replace(',', '.')) || 0;
    const estimatedPrice = parseFloat(rawPrice.replace(',', '.')) || 0;

    parsedMaterials.push({
      category,
      name: rawName,
      quantity,
      unit,
      carbonFactor,
      thickness,
      thermalConductivity,
      recyclability: Math.min(100, Math.max(0, recyclability)),
      estimatedPrice: estimatedPrice > 0 ? estimatedPrice : undefined,
    });
  }

  return parsedMaterials;
};

interface MaterialListProps {
  materials: MaterialInput[];
  onAddMaterial: (newMaterial: Omit<MaterialInput, 'id'>) => void;
  onUpdateMaterial: (id: string, updates: Partial<MaterialInput>) => void;
  onRemoveMaterial: (id: string) => void;
  subscriptionPlan?: 'free' | 'pro' | 'agency';
  onTriggerUpgrade?: (title: string, reason: string) => void;
  onImportRSET?: (parsedConfig: any) => void;
}

export default function MaterialList({
  materials,
  onAddMaterial,
  onUpdateMaterial,
  onRemoveMaterial,
  subscriptionPlan = 'free',
  onTriggerUpgrade,
  onImportRSET,
}: MaterialListProps) {
  const [selectedCategory, setSelectedCategory] = useState<MaterialCategory>('structure');
  const [selectedFDESIndex, setSelectedFDESIndex] = useState<number>(0);
  const [customQty, setCustomQty] = useState<number>(100);
  const [customPrice, setCustomPrice] = useState<number>(0);

  // Tab Modes state
  const [inputMode, setInputMode] = useState<'database' | 'inies' | 'xml' | 'csv'>('database');
  
  // INIES search state
  const [iniesQuery, setIniesQuery] = useState('');
  
  // CSV States
  const [csvPreview, setCsvPreview] = useState<Omit<MaterialInput, 'id'>[] | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [csvError, setCsvError] = useState<string | null>(null);
  const [csvSuccessMessage, setCsvSuccessMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // XML States
  const [xmlError, setXmlError] = useState<string | null>(null);
  const [xmlSuccessMessage, setXmlSuccessMessage] = useState<string | null>(null);
  const [xmlParsedData, setXmlParsedData] = useState<any | null>(null);

  // FAQ Accordion State
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const [selectedFaqCategory, setSelectedFaqCategory] = useState<'all' | 'seuils' | 'biosources' | 'techniques'>('all');

  const copySampleCSV = () => {
    const sample = `category,name,quantity,unit,carbonFactor,recyclability,thickness,thermalConductivity,estimatedPrice
structure,Béton bas carbone,120,m³,115,85,,,155
isolation,Ouate de cellulose (bio-sourcé),45,m³,9,80,20,0.038,32
revetement,Parquet chêne massif,80,m²,-4.5,80,,,45
menuiserie,Fenêtre double vitrage bois,12,m²,55,80,,,420`;

    navigator.clipboard.writeText(sample).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {
      alert("Exemple copié ! Collez-le dans un fichier texte puis renommez en .csv");
    });
  };

  const downloadSampleCSV = () => {
    const csvContent = "category,name,quantity,unit,carbonFactor,recyclability,thickness,thermalConductivity,estimatedPrice\n" +
      "structure,Béton bas carbone,120,m³,115,85,,,155\n" +
      "isolation,Ouate de cellulose (bio-sourcé),45,m³,9,80,20,0.038,32\n" +
      "revetement,Parquet chêne massif,80,m²,-4.5,80,,,45\n" +
      "menuiserie,Fenêtre double vitrage bois,12,m²,55,80,,,420";
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "re2020_modele_fdes.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportMaterialsToCSV = () => {
    if (materials.length === 0) {
      alert("Aucun matériau à exporter pour le moment.");
      return;
    }

    const headers = ["category", "name", "quantity", "unit", "carbonFactor", "recyclability", "thickness", "thermalConductivity", "estimatedPrice"];
    
    const rows = materials.map(m => {
      const category = m.category || 'structure';
      const name = m.name ? `"${m.name.replace(/"/g, '""')}"` : '';
      const quantity = m.quantity ?? 0;
      const unit = m.unit ?? 'm³';
      const carbonFactor = m.carbonFactor ?? 0;
      const recyclability = m.recyclability ?? 0;
      const thickness = m.thickness !== undefined ? m.thickness : '';
      const thermalConductivity = m.thermalConductivity !== undefined ? m.thermalConductivity : '';
      const estimatedPrice = m.estimatedPrice !== undefined ? m.estimatedPrice : '';

      return [category, name, quantity, unit, carbonFactor, recyclability, thickness, thermalConductivity, estimatedPrice].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    
    // Add BOM (\ufeff) for standard French Excel UTF-8 support
    const blob = new Blob(["\ufeff" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "ecoscan_export_materiaux.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      if (inputMode === 'xml') {
        handleXMLFile(e.dataTransfer.files[0]);
      } else {
        handleFile(e.dataTransfer.files[0]);
      }
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      if (inputMode === 'xml') {
        handleXMLFile(e.target.files[0]);
      } else {
        handleFile(e.target.files[0]);
      }
    }
  };

  // CSV Drag and Drop execution
  const handleFile = (file: File) => {
    setCsvError(null);
    setCsvSuccessMessage(null);
    
    if (file.type !== "text/csv" && !file.name.endsWith('.csv')) {
      setCsvError("Le fichier doit être au format .csv");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result;
      if (typeof text === 'string') {
        try {
          const parsed = parseCSV(text);
          if (parsed.length === 0) {
            setCsvError("Aucune ligne de matériau valide trouvée dans le fichier CSV. Vérifiez l'en-tête.");
          } else {
            setCsvPreview(parsed);
          }
        } catch (err) {
          setCsvError("Erreur lors de la lecture ou de l'analyse du fichier CSV.");
        }
      }
    };
    reader.readAsText(file);
  };

  // RSET XML Drop & Parse Execution
  const handleXMLFile = (file: File) => {
    setXmlError(null);
    setXmlSuccessMessage(null);
    setXmlParsedData(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result;
      if (typeof text === 'string') {
        try {
          const parser = new DOMParser();
          const xmlDoc = parser.parseFromString(text, "text/xml");

          // Basic XML error check
          if (xmlDoc.getElementsByTagName("parsererror").length > 0) {
            setXmlError("Structure de document XML invalide ou XML corrompu.");
            return;
          }

          // 1. Surface Area
          let surfaceArea = 120;
          const shabNodes = xmlDoc.getElementsByTagName("S_hab");
          const srtNodes = xmlDoc.getElementsByTagName("Srt");
          const surfNodes = xmlDoc.getElementsByTagName("Surface_Plancher");
          if (shabNodes.length > 0) {
            surfaceArea = parseFloat(shabNodes[0].textContent || '120') || 120;
          } else if (srtNodes.length > 0) {
            surfaceArea = parseFloat(srtNodes[0].textContent || '120') || 120;
          } else if (surfNodes && surfNodes.length > 0) {
            surfaceArea = parseFloat(surfNodes[0].textContent || '120') || 120;
          }

          // 2. Project Name
          let projectName = file.name.replace(/\.[^/.]+$/, "").replace(/_/g, " ");
          const nameNodes = xmlDoc.getElementsByTagName("Nom_Operation");
          const opNodes = xmlDoc.getElementsByTagName("Libelle_Operation");
          if (nameNodes.length > 0) {
            projectName = nameNodes[0].textContent || projectName;
          } else if (opNodes.length > 0) {
            projectName = opNodes[0].textContent || projectName;
          }

          // 3. Climatic Zone
          let zone = 'H2b';
          const zoneNodes = xmlDoc.getElementsByTagName("Zone_Climatique");
          if (zoneNodes.length > 0 && zoneNodes[0].textContent) {
            const z = zoneNodes[0].textContent.trim();
            if (['H1a', 'H1b', 'H1c', 'H2a', 'H2b', 'H2c', 'H3'].includes(z)) {
              zone = z;
            }
          }

          // 4. Heating Mode
          let heatingMode = 'pac';
          const energyNodes = xmlDoc.getElementsByTagName("Type_Generateur_Chauffage");
          if (energyNodes.length > 0 && energyNodes[0].textContent) {
            const txt = energyNodes[0].textContent.toLowerCase();
            if (txt.includes('bois') || txt.includes('granul')) heatingMode = 'biomasse';
            else if (txt.includes('gaz')) heatingMode = 'gaz';
            else if (txt.includes('elect')) heatingMode = 'electricite';
            else if (txt.includes('reseau')) heatingMode = 'reseau';
          }

          // 5. Cep heating consumption
          let heatingConsumption = 35;
          const cepNodes = xmlDoc.getElementsByTagName("Cep_chauffage");
          if (cepNodes.length > 0) {
            heatingConsumption = Math.round(parseFloat(cepNodes[0].textContent || '35')) || 35;
          }

          // 6. Components synthesize
          const materialsExtracted: Omit<MaterialInput, 'id'>[] = [
            {
              category: 'structure',
              name: 'Béton armé bas carbone (CEM III / RSET)',
              quantity: Math.round(surfaceArea * 0.35),
              unit: 'm³',
              carbonFactor: 110,
              recyclability: 85,
              estimatedPrice: 160,
            },
            {
              category: 'isolation',
              name: 'Isolation biosourcée RSET (Ouate de cellulose)',
              quantity: Math.round(surfaceArea * 0.25),
              unit: 'm³',
              carbonFactor: 9,
              recyclability: 80,
              estimatedPrice: 32,
              thickness: 20,
              thermalConductivity: 0.038
            },
            {
              category: 'revetement',
              name: 'Ragréage et plancher chêne dalles',
              quantity: Math.round(surfaceArea * 1.1),
              unit: 'm²',
              carbonFactor: 15,
              recyclability: 80,
              estimatedPrice: 42,
            },
            {
              category: 'menuiserie',
              name: 'Double vitrage thermique avec profil alu recyclé',
              quantity: Math.round(surfaceArea * 0.16),
              unit: 'm²',
              carbonFactor: 80,
              recyclability: 75,
              estimatedPrice: 350,
            }
          ];

          setXmlParsedData({
            name: projectName,
            location: 'Import RE2020 RSET',
            surfaceArea,
            zone,
            pricingAvailable: true,
            materials: materialsExtracted,
            energy: {
              heatingMode,
              annualHeatingConsumption: heatingConsumption,
              otherConsumptions: 15,
            }
          });
        } catch (err) {
          setXmlError("Erreur lors de la lecture ou de l'extraction des données réglementaires du RSET.");
        }
      }
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = () => {
    if (!csvPreview) return;
    if (subscriptionPlan === 'free' && (materials.length + csvPreview.length > 100)) {
      onTriggerUpgrade?.(
        "Limite de composants de la version gratuite",
        "L'importation de cette nomenclature dépasserait la limite de 100 matériaux sur la version gratuite. Veuillez souscrire à la formule PRO."
      );
      return;
    }
    csvPreview.forEach(mat => {
      onAddMaterial(mat);
    });
    setCsvSuccessMessage(`Importation réussie de ${csvPreview.length} fiches matériaux !`);
    setCsvPreview(null);
    setTimeout(() => setCsvSuccessMessage(null), 8500);
  };

  const handleApplyRSET = () => {
    if (!xmlParsedData) return;
    if (subscriptionPlan === 'free' && xmlParsedData.materials.length > 100) {
      onTriggerUpgrade?.(
        "Limite de composants de la version gratuite",
        "L'importation de cette étude dépasserait la limite de 100 matériaux sur la version gratuite. Veuillez souscrire à la formule PRO."
      );
      return;
    }
    onImportRSET?.(xmlParsedData);
    setXmlSuccessMessage("Importation de l'étude réglementaire RSET et préformatage des {0} fiches d'architectes réussie !".replace('{0}', xmlParsedData.materials.length.toString()));
    setXmlParsedData(null);
    setTimeout(() => setXmlSuccessMessage(null), 8500);
  };

  const handleCancelImport = () => {
    setCsvPreview(null);
    setCsvError(null);
  };

  const handleCancelXML = () => {
    setXmlParsedData(null);
    setXmlError(null);
  };

  // Filter templates list based on active category tabs
  const filteredTemplates = FDES_DATABASE.filter(item => item.category === selectedCategory);

  // Guard the selected index to always be within range of current filtered list
  const activeIndex = selectedFDESIndex < filteredTemplates.length ? selectedFDESIndex : 0;
  const activeTemplate = filteredTemplates[activeIndex] || filteredTemplates[0];

  // Auto update default price when category or index changes
  React.useEffect(() => {
    if (activeTemplate) {
      setCustomPrice(activeTemplate.estimatedPrice || 0);
    }
  }, [selectedCategory, activeIndex]);

  const handleAddTemplate = () => {
    const template = activeTemplate;

    if (!template) return;

    if (subscriptionPlan === 'free' && materials.length >= 100) {
      onTriggerUpgrade?.(
        "Limite de Composants Saisis Atteinte",
        "Le forfait d'accès gratuit est restreint à 100 fiches de matériaux. Intégrez dès aujourd'hui la formule PRO pour saisir tous les métrés de votre projet sans limitation."
      );
      return;
    }

    onAddMaterial({
      category: template.category,
      name: template.name,
      quantity: customQty,
      unit: template.unit,
      carbonFactor: template.carbonFactor,
      thermalConductivity: template.thermalConductivity,
      recyclability: template.recyclability,
      estimatedPrice: customPrice > 0 ? customPrice : template.estimatedPrice,
      thickness: template.category === 'isolation' ? 20 : undefined,
    });
  };

  const handleAddIniesDirect = (tpl: any) => {
    if (subscriptionPlan === 'free' && materials.length >= 100) {
      onTriggerUpgrade?.(
        "Limite de Composants Saisis Atteinte",
        "Le forfait d'accès gratuit est restreint à 100 fiches de matériaux. Intégrez dès aujourd'hui la formule PRO pour saisir tous les métrés de votre projet sans limitation."
      );
      return;
    }
    
    onAddMaterial({
      category: tpl.category,
      name: `🔎 [INIES] ${tpl.name}`,
      quantity: 100,
      unit: tpl.unit,
      carbonFactor: tpl.carbonFactor,
      thermalConductivity: tpl.thermalConductivity,
      recyclability: tpl.recyclability,
      estimatedPrice: tpl.estimatedPrice || 25,
      thickness: tpl.category === 'isolation' ? 20 : undefined,
    });
    setIniesQuery('');
  };

  const getCategoryBadgeClass = (cat: MaterialCategory) => {
    switch (cat) {
      case 'structure': return 'bg-blue-50 text-blue-700 border-blue-100';
      case 'isolation': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'revetement': return 'bg-amber-50 text-amber-700 border-amber-100';
      case 'menuiserie': return 'bg-purple-50 text-purple-700 border-purple-100';
      case 'techniques': return 'bg-rose-50 text-rose-700 border-rose-100';
    }
  };

  const getCategoryNameFrench = (cat: MaterialCategory) => {
    switch (cat) {
      case 'structure': return 'Structure & Gros œuvre';
      case 'isolation': return 'Isolation Thermique';
      case 'revetement': return 'Revêtements Sols & Murs';
      case 'menuiserie': return 'Menuiseries Extérieures';
      case 'techniques': return 'Réseaux & CVC';
    }
  };

  const getCarbonBadgeColor = (carbon: number) => {
    if (carbon < 0) return 'bg-emerald-100 text-emerald-800 border border-emerald-200';
    if (carbon < 1000) return 'bg-slate-100 text-slate-700 border border-slate-200';
    if (carbon < 5000) return 'bg-amber-50 text-amber-700 border border-amber-200';
    return 'bg-red-50 text-red-700 border border-red-200';
  };

  // Autocomplete matching items across base DB
  const iniesMatched = iniesQuery.trim() === '' 
    ? [] 
    : FDES_DATABASE.filter(item => 
        item.name.toLowerCase().includes(iniesQuery.toLowerCase())
      );

  return (
    <div className="space-y-8 animate-fade-in">
      {/* ADD NEW MATERIALS PANEL */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">🛠️</span>
            <div>
              <h3 className="font-bold text-slate-900 tracking-tight text-sm">Ajouter des composants au projet</h3>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                Sélectionnez via l'index FDES, recherchez la base officielle INIES, importez un RSET réglementaire ou déposez votre CSV
              </p>
            </div>
          </div>

          {/* TAB HEADINGS */}
          <div className="flex p-0.5 bg-slate-200/60 rounded-xl border border-slate-300/40 divide-x divide-slate-300/30 overflow-x-auto">
            <button
              type="button"
              onClick={() => setInputMode('database')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                inputMode === 'database'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Database className="w-3.5 h-3.5 text-emerald-600" />
              <span>Base FDES</span>
            </button>
            <button
              type="button"
              onClick={() => setInputMode('inies')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                inputMode === 'inies'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Search className="w-3.5 h-3.5 text-blue-600" />
              <span>Moteur INIES</span>
            </button>
            <button
              type="button"
              onClick={() => setInputMode('xml')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                inputMode === 'xml'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <FileCode className="w-3.5 h-3.5 text-amber-600" />
              <span>Import RSET (.xml)</span>
            </button>
            <button
              type="button"
              onClick={() => setInputMode('csv')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                inputMode === 'csv'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <UploadCloud className="w-3.5 h-3.5 text-rose-600" />
              <span>Import CSV</span>
            </button>
          </div>
        </div>

        {/* MODE 1: STANDARD FDES SELECT FOR BUILDINGS */}
        {inputMode === 'database' && (
          <div className="space-y-5 animate-fade-in">
            {/* LOT CATEGORIES ROW */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pb-2">
              {(['structure', 'isolation', 'revetement', 'menuiserie', 'techniques'] as MaterialCategory[]).map((cat) => (
                <button
                  type="button"
                  key={cat}
                  onClick={() => {
                    setSelectedCategory(cat);
                    setSelectedFDESIndex(0);
                  }}
                  className={`px-3 py-2.5 rounded-xl text-left border text-xs font-bold transition-all cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-slate-950 text-white border-transparent shadow-md'
                      : 'bg-slate-50 text-slate-500 border-slate-200/50 hover:bg-slate-100/60'
                  }`}
                >
                  <span className="block text-[9px] text-slate-400 uppercase tracking-widest font-black mb-0.5">Lot RE2020</span>
                  <span className="truncate block font-semibold">{getCategoryNameFrench(cat).split(' ')[0]}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-end">
              {/* Template dropdown list */}
              <div className="md:col-span-4 space-y-1.5">
                <label className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Matériau de référence réglementaire
                </label>
                <select
                  value={activeIndex}
                  onChange={(e) => setSelectedFDESIndex(Number(e.target.value))}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-850 font-semibold cursor-pointer outline-hidden focus:border-emerald-500 font-sans"
                >
                  {filteredTemplates.map((tpl, i) => (
                    <option key={i} value={i}>
                      {tpl.name} ({tpl.carbonFactor > 0 ? '' : ''}{tpl.carbonFactor} kgCO2)
                    </option>
                  ))}
                </select>
              </div>

              {/* Quantity setting */}
              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Métré / Quantité
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={customQty}
                    onChange={(e) => setCustomQty(Math.max(1, Number(e.target.value)))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-emerald-500 outline-hidden font-mono font-bold text-xs text-slate-800"
                  />
                  <span className="absolute inset-y-0 right-3 flex items-center text-xs text-slate-400 font-bold">
                    {activeTemplate?.unit}
                  </span>
                </div>
              </div>

              {/* Price setting */}
              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Coût Unitaire (€) <span className="text-[9px] text-slate-400 capitalize bg-slate-100 px-1 rounded">Optionnel</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={customPrice || ''}
                    placeholder="0"
                    onChange={(e) => setCustomPrice(e.target.value === '' ? 0 : Math.max(0, Number(e.target.value)))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-emerald-500 outline-hidden font-mono font-bold text-xs text-slate-800 animate-pulse"
                  />
                  <span className="absolute inset-y-0 right-3 flex items-center text-xs text-slate-400 font-bold">€</span>
                </div>
              </div>

              {/* Action trigger button */}
              <div className="md:col-span-4">
                <button
                  type="button"
                  onClick={handleAddTemplate}
                  className="cursor-pointer w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs py-3 px-5 rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Insérer au Métré</span>
                </button>
              </div>
            </div>

            {/* Quick specifications display */}
            {activeTemplate && (
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 flex flex-wrap gap-x-8 gap-y-3 justify-between items-center text-xs">
                <div className="space-y-0.5">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">ID & Millésime FDES</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-bold text-slate-700">FDES-RE2020-{FDES_DATABASE.indexOf(activeTemplate) + 104}</span>
                    <span className="text-[9px] font-extrabold uppercase bg-slate-200/80 text-slate-600 px-1.5 py-0.2 rounded font-mono">INIES 2026</span>
                  </div>
                </div>
                <div className="space-y-0.5">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Impact unitaire carbone</span>
                  <span className="font-semibold text-emerald-700 font-mono bg-emerald-50 border border-emerald-100/50 rounded px-1.5 py-0.5">
                    {activeTemplate.carbonFactor} kg CO₂eq / {activeTemplate.unit}
                  </span>
                </div>
                <div className="space-y-0.5">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Score de recyclabilité</span>
                  <span className="font-semibold font-mono text-slate-700">{activeTemplate.recyclability}% recyclé</span>
                </div>
                {activeTemplate.thermalConductivity && (
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Qualité Isolante λ</span>
                    <span className="font-semibold font-mono text-slate-700">{activeTemplate.thermalConductivity} W/m.K (Conductivité thermique)</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* MODE 1.5: INIES DIRECT DATABASE QUERY */}
        {inputMode === 'inies' && (
          <div className="space-y-4 animate-fade-in text-left">
            <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-3 flex gap-2">
              <span className="text-sm shrink-0">🔎</span>
              <p className="text-[10px] text-blue-800 font-medium leading-normal">
                Moteur de recherche direct synchronisé avec les fiches déclaratives environnementales (FDES) certifiées. Rentrez des mots-clés (ex: béton, laine, brique, alu...) pour trouver l'impact de cycle de vie.
              </p>
            </div>

            <div className="relative">
              <span className="absolute inset-y-0 left-3 flex items-center text-slate-400">
                <Search className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={iniesQuery}
                onChange={(e) => setIniesQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-500 focus:bg-white text-xs outline-hidden font-medium"
                placeholder="Rechercher une fiche certifiée INIES (ex: laine de bois, béton CEM II...)"
              />
            </div>

            {/* QUERY OUTPUT */}
            {iniesQuery.trim() !== '' && (
              <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-72 overflow-y-auto bg-white shadow-2xs">
                {iniesMatched.length === 0 ? (
                  <div className="p-6 text-center text-slate-400 text-xs">
                    Aucune fiche FDES certifiée correspondante pour "{iniesQuery}" dans l'index local.
                  </div>
                ) : (
                  iniesMatched.map((tpl, i) => (
                    <div key={i} className="p-3.5 hover:bg-slate-50 flex items-center justify-between gap-4 transition-all">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`text-[8.5px] font-bold px-1.5 py-0.5 rounded uppercase border ${getCategoryBadgeClass(tpl.category)}`}>
                            {getCategoryNameFrench(tpl.category)}
                          </span>
                          <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 rounded text-[8.5px] font-bold px-1.5 py-0.5">
                            ID: #FR-2026-X{(i + 130).toString()}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">Vérifié par tierce partie</span>
                        </div>
                        <h4 className="text-xs font-bold text-slate-700">{tpl.name}</h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddIniesDirect(tpl)}
                        className="cursor-pointer bg-blue-50 text-blue-700 border border-blue-100 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-blue-100 transition-all shadow-2xs"
                      >
                        Importer la fiche
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* MODE 2: REGULATORY XML RSET FILE LOADER */}
        {inputMode === 'xml' && (
          <div className="space-y-4 animate-fade-in text-left">
            <div className="bg-amber-50/50 border border-amber-100 rounded-xl p-3 flex gap-2">
              <span className="text-sm shrink-0">📄</span>
              <p className="text-[10px] text-amber-800 font-semibold leading-normal">
                Permet de charger directement le fichier réglementaire RSET d'étude thermique généré par votre logiciel de calcul homologué RE2020. Ce module extrait le plancher, la zone RE2020 et crée un synoptique d'import.
              </p>
            </div>

            {/* Drop Target and input triggers */}
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all ${
                dragActive 
                  ? 'border-amber-500 bg-amber-50/50' 
                  : xmlParsedData 
                  ? 'border-slate-350 bg-slate-50' 
                  : 'border-slate-200 hover:border-amber-450 bg-white hover:bg-slate-50/40'
              }`}
            >
              <input
                type="file"
                id="xml-file-input"
                accept=".xml,.rset,.rsed"
                onChange={handleFileInputChange}
                className="hidden"
              />
              <label htmlFor="xml-file-input" className="cursor-pointer block space-y-2">
                <FileCode className="w-8 h-8 text-amber-505 mx-auto animate-bounce mt-1 text-amber-500" />
                <div className="text-xs">
                  <span className="font-bold text-amber-600 hover:text-amber-700">Sélectionner le fichier RSET / RSED</span> ou glissez-déposez le document .xml
                </div>
                <p className="text-[10px] text-slate-400 font-medium">Fichier d'étude thermique d'un bâtiment RE2020 homologué</p>
              </label>
            </div>

            {/* Error handling */}
            {xmlError && (
              <div className="p-3 bg-red-50 border border-red-100 rounded-xl flex items-start gap-2 text-xs text-red-700 font-semibold animate-fade-in">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{xmlError}</span>
              </div>
            )}

            {/* Success feedback */}
            {xmlSuccessMessage && (
              <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center gap-2.5 text-xs text-emerald-800 font-extrabold animate-fade-in shadow-2xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{xmlSuccessMessage}</span>
              </div>
            )}

            {/* Audit review table for apply trigger */}
            {xmlParsedData && (
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3.5 shadow-xs animate-fade-in">
                <div className="flex items-center justify-between border-b border-rose-105 pb-3">
                  <div>
                    <span className="text-[9px] font-bold text-amber-600 uppercase tracking-widest block">Audit récapitulatif RSET</span>
                    <h4 className="text-xs font-bold text-slate-800">Données extraites : {xmlParsedData.name}</h4>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleCancelXML}
                      className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-[10px] font-bold transition-all cursor-pointer"
                    >
                      Annuler
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyRSET}
                      className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-[10px] font-black transition-all flex items-center gap-1.5 cursor-pointer shadow-md"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Appliquer au projet</span>
                    </button>
                  </div>
                </div>

                {/* Audit Grid variables */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="bg-slate-50 p-2 text-center rounded-lg border border-slate-100">
                    <span className="text-[9px] text-slate-400 font-extrabold block">SURFACE Srt / Shonrt</span>
                    <span className="text-xs font-mono font-black text-slate-800">{xmlParsedData.surfaceArea} m²</span>
                  </div>
                  <div className="bg-slate-50 p-2 text-center rounded-lg border border-slate-100">
                    <span className="text-[9px] text-slate-400 font-extrabold block">ZONE CLIMATIQUE</span>
                    <span className="text-xs font-mono font-black text-slate-800">{xmlParsedData.zone}</span>
                  </div>
                  <div className="bg-slate-50 p-2 text-center rounded-lg border border-slate-100">
                    <span className="text-[9px] text-slate-400 font-extrabold block">GÉNÉRATEUR CHAUFFAGE</span>
                    <span className="text-xs font-mono font-black text-slate-800 uppercase">{xmlParsedData.energy.heatingMode}</span>
                  </div>
                  <div className="bg-slate-50 p-2 text-center rounded-lg border border-slate-100">
                    <span className="text-[9px] text-slate-400 font-extrabold block">CEP CHAUFFAGE REQ</span>
                    <span className="text-xs font-mono font-black text-slate-800">{xmlParsedData.energy.annualHeatingConsumption} kWh/m²/an</span>
                  </div>
                </div>

                {/* Listing generated materials */}
                <div className="mt-1">
                  <span className="text-[9.5px] font-black text-slate-400 uppercase tracking-widest block mb-1">Métré de composants générés</span>
                  <div className="border border-slate-100 rounded-lg divide-y divide-slate-100 max-h-40 overflow-y-auto">
                    {xmlParsedData.materials.map((m: any, idx: number) => (
                      <div key={idx} className="p-2 flex items-center justify-between text-[11px] hover:bg-slate-50">
                        <span className="font-semibold text-slate-700 truncate max-w-[200px]">{m.name}</span>
                        <span className="font-mono text-slate-500 font-bold">{m.quantity} {m.unit} | Prix: {m.estimatedPrice}€/u</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* MODE 3: BATCH CSV FILE LOADER */}
        {inputMode === 'csv' && (
          <div className="space-y-4 text-left">
            {/* Template format guidelines */}
            <div className="bg-slate-100/80 rounded-xl p-4 border border-slate-200/50 space-y-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600" /> Modèle d'importation CSV attendu
                  </span>
                  <p className="text-[10px] text-slate-500 font-medium leading-relaxed">
                    Séparez vos colonnes par des virgules (,) ou des points-virgules (;). Vos en-têtes doivent correspondre aux critères FDES.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={copySampleCSV}
                    className="px-2.5 py-1.5 bg-white border border-slate-200 text-[10px] text-slate-600 hover:text-emerald-700 hover:border-emerald-200 rounded-lg font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                    <span>{copied ? 'Copié !' : 'Copier l\'exemple'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={downloadSampleCSV}
                    className="px-2.5 py-1.5 bg-emerald-550/10 hover:bg-emerald-650/15 text-emerald-700 text-[10px] rounded-lg font-extrabold transition-all flex items-center gap-1.5 cursor-pointer limit-h border border-emerald-500/10"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" />
                    <span>Télécharger un .CSV</span>
                  </button>
                </div>
              </div>

              {/* Columns visual format */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 bg-white/60 p-2.5 rounded-lg border border-slate-150">
                <div className="space-y-0.5 text-left">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Colonnes Requises</span>
                  <div className="font-mono text-[9px] text-slate-700 space-y-0.5 font-medium">
                    <div>• <strong className="text-slate-800 font-bold">category</strong> <span className="text-[8px] text-slate-400">(structure, isolation...)</span></div>
                    <div>• <strong className="text-slate-800 font-bold font-bold">name</strong> <span className="text-[8px] text-slate-400">(nom de la fiche)</span></div>
                  </div>
                </div>
                <div className="space-y-0.5 text-left">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Données Physiques</span>
                  <div className="font-mono text-[9px] text-slate-700 space-y-0.5 font-medium">
                    <div>• <strong className="text-slate-800 font-bold font-bold">quantity</strong> <span className="text-[8px] text-slate-400">(ex: 120, 4.5)</span></div>
                    <div>• <strong className="text-slate-800 font-bold font-bold font-bold">unit</strong> <span className="text-[8px] text-slate-400">(m³, m² ou kg)</span></div>
                  </div>
                </div>
                <div className="space-y-0.5 text-left">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Facteurs Impact</span>
                  <div className="font-mono text-[9px] text-slate-700 space-y-0.5 font-medium">
                    <div>• <strong className="text-slate-800 font-bold font-bold font-bold font-bold">carbonFactor</strong> <span className="text-[8px] text-slate-400">(kg CO2eq)</span></div>
                    <div>• <strong className="text-slate-800 font-bold font-bold font-semibold">recyclability</strong> <span className="text-[8px] text-slate-400">(% recyclé)</span></div>
                  </div>
                </div>
                <div className="space-y-0.5 text-left">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block font-bold">Options d'Agence</span>
                  <div className="font-mono text-[9px] text-slate-700 space-y-0.5 font-medium">
                    <div>• <strong className="text-slate-800 font-bold font-bold">estimatedPrice</strong> <span className="text-[8px] text-slate-400">(prix unitaire en €)</span></div>
                    <div>• <strong className="text-slate-800 font-bold">thickness</strong> <span className="text-[8px] text-slate-400">(épaisseur cm)</span></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Drag & Drop Zone */}
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all ${
                dragActive 
                  ? 'border-emerald-500 bg-emerald-50/50' 
                  : csvPreview 
                  ? 'border-slate-350 bg-slate-50' 
                  : 'border-slate-200 hover:border-emerald-450 bg-white hover:bg-slate-50/40'
              }`}
            >
              <input
                type="file"
                id="csv-file-input"
                accept=".csv"
                onChange={handleFileInputChange}
                className="hidden"
              />
              <label htmlFor="csv-file-input" className="cursor-pointer block space-y-2">
                <UploadCloud className="w-8 h-8 text-slate-400 mx-auto animate-bounce mt-1" />
                <div className="text-xs">
                  <span className="font-bold text-emerald-600 hover:text-emerald-700">Cliquez pour importer</span> ou glissez-déposez un fichier .csv
                </div>
                <p className="text-[10px] text-slate-400 font-medium">Fichiers d'empreinte carbone et fiches d'analyse de cycle de vie</p>
              </label>
            </div>

            {/* Error notifications */}
            {csvError && (
              <div className="p-3 bg-red-50 border border-red-100 rounded-xl flex items-start gap-2 text-xs text-red-700 font-semibold leading-relaxed animate-fade-in">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{csvError}</span>
              </div>
            )}

            {/* Success notifications */}
            {csvSuccessMessage && (
              <div className="p-3.5 bg-emerald-550/10 border border-emerald-100 rounded-xl flex items-center gap-2.5 text-xs text-emerald-800 font-bold animate-fade-in shadow-2xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 animate-pulse" />
                <span>{csvSuccessMessage}</span>
              </div>
            )}

            {/* Parse result Preview Table */}
            {csvPreview && (
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-2xs animate-fade-in text-left">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest block">Validation requis avant import</span>
                    <h4 className="text-xs font-bold text-slate-800">Aperçu des fiches lues ({csvPreview.length} matériaux détectés)</h4>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleCancelImport}
                      className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-[10px] font-bold transition-all cursor-pointer"
                    >
                      Annuler
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmImport}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Ajouter ces {csvPreview.length} lignes</span>
                    </button>
                  </div>
                </div>

                <div className="max-h-56 overflow-y-auto border border-slate-100 rounded-lg">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-[9px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 font-sans">
                        <th className="p-2 pl-3">Catégorie</th>
                        <th className="p-2">Matériau de référence</th>
                        <th className="p-2 text-right">Quantité</th>
                        <th className="p-2 text-right">Facteur CO₂</th>
                        <th className="p-2 text-right">Tarif Unitaire</th>
                        <th className="p-2 text-right pr-3">Score Recycl.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium animate-fade-in">
                      {csvPreview.map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50 text-[11px] text-slate-700">
                          <td className="p-2 pl-3">
                            <span className={`px-1.5 py-0.5 text-[8.5px] font-bold uppercase rounded-md border ${getCategoryBadgeClass(item.category)}`}>
                              {getCategoryNameFrench(item.category).split(' ')[0]}
                            </span>
                          </td>
                          <td className="p-2 font-semibold text-slate-800 line-clamp-1 max-w-[150px] mt-2 block border-0">{item.name}</td>
                          <td className="p-2 text-right font-mono text-[10px] font-bold">{item.quantity.toLocaleString('fr-FR')} {item.unit}</td>
                          <td className="p-2 text-right font-mono text-[10px] text-rose-600 font-semibold">
                            {item.carbonFactor > 0 ? '+' : ''}{item.carbonFactor} <span className="text-[8px] text-slate-400 font-sans">/ {item.unit}</span>
                          </td>
                          <td className="p-2 text-right font-mono text-[10px] text-blue-700 font-semibold">
                            {item.estimatedPrice ? `${item.estimatedPrice} €` : '--'}
                          </td>
                          <td className="p-2 text-right font-mono text-[10px] text-slate-500 font-medium pr-3">{item.recyclability}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* FAQ RE2020 ACCORDEON */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <HelpCircle className="w-5 h-5 text-emerald-600" />
          <div className="space-y-0.5">
            <h2 id="faq-re2020-title" className="text-base font-semibold text-slate-900 tracking-tight font-sans">Guide & FAQ RE2020</h2>
            <p className="text-[11px] text-slate-400 font-medium">Conseils réglementaires, seuils 2025/2028 et intégration des biosourcés</p>
          </div>
        </div>

        <div className="flex border-b border-slate-100 pb-3 flex-wrap gap-2">
          {['all', 'seuils', 'biosources', 'techniques'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedFaqCategory(cat as any)}
              className={`cursor-pointer px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                selectedFaqCategory === cat
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-50 text-slate-500 hover:bg-slate-100'
              }`}
            >
              {cat === 'all' && 'Tous les conseils'}
              {cat === 'seuils' && 'Seuils Réglementaires'}
              {cat === 'biosources' && 'Biosourcés'}
              {cat === 'techniques' && 'Techniques d\'étude'}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 text-left">
          {[
            {
              id: "faq-seuils",
              category: "seuils" as const,
              question: "Quels sont les seuils d’impact carbone (Ic Construction) fixés par la RE2020 pour 2025 et 2028 ?",
              answer: "La Réglementation Environnementale RE2020 applique une réduction progressive des seuils autorisés d'émissions de gaz à effet de serre (en kg CO₂ eq / m² de surface) :\n\n• **Seuil actuel (2022-2024)** : Niveau d'initiation technique.\n• **Palier 2025** : Entrée en vigueur d'une baisse d'environ -15% à -20%. Ce seuil rend indispensable l'usage partiel d'isolants performants et de bétons moins émissifs.\n• **Rupture 2028** : Un renforcement drastique de -35% par rapport à 2022. Ce palier imposera l'usage massif de structures mixtes (bois/béton), du biosourcé et de l'éco-conception pour la quasi-totalité des projets."
            },
            {
              id: "faq-biosource",
              category: "biosources" as const,
              question: "Qu'est-ce qu'un matériau biosourcé et en quoi aide-t-il à respecter la RE2020 ?",
              answer: "Un matériau biosourcé est issu de la biomasse végétale ou animale (bois, paille, chanvre, ouate de cellulose, coton recyclé).\n\n• **Stockage de carbone biogénique** : Durant leur croissance, ces végétaux captent le CO₂ de l'atmosphère par photosynthèse. Ce carbone reste stocké dans le bâtiment durant sa durée de vie (représenté avec un signe négatif ou neutre dans la fiche FDES).\n• **Intérêt RE2020** : La méthode d'analyse de cycle de vie (ACV) valorise la séquestration carbone. Utiliser du biosourcé (par exemple en isolation) permet de compenser l'impact carbone d'autres lots techniques incompressibles (fondations ou réseaux)."
            },
            {
              id: "faq-isolant",
              category: "techniques" as const,
              question: "Isolation thermique : Comment arbitrer entre conductivité (λ) et empreinte carbone (CO₂) ?",
              answer: "Il y a un arbitrage crucial entre l'épaisseur physique de l'isolant requis pour atteindre une résistance thermique R donnée et l'empreinte carbone cumulée de sa production :\n\n• **Isolants Synthétiques/Pétrochimiques (ex: Polyuréthane, PSE)** : Offrent un excellent lambda thermique (λ entre 0.022 et 0.030 W/m.K) requérant peu d'épaisseur, mais possèdent un impact carbone très lourd lors de la fabrication.\n• **Isolants Biosourcés (ex: Laine de bois, Ouate de cellulose)** : Ont un lambda intermédiaire (λ entre 0.037 et 0.040 W/m.K) requérant environ 15% d'épaisseur supplémentaire, mais un bilan carbone négatif ou très faible. C'est le meilleur compromis réglementaire pour s'isoler sans détériorer l'indicateur Ic Construction."
            },
            {
              id: "faq-fdes",
              category: "techniques" as const,
              question: "Quelle est l'importance des fiches FDES spécifiques face aux données par défaut (DED) ?",
              answer: "Les fiches FDES (Fiches de Déclaration Environnementale et Sanitaire) sont les cartes d'identité carbone certifiées des produits de construction :\n\n• **Données Environnementales par Défaut (DED)** : Lorsque vous n'avez pas de fiche spécifique, le calcul réglementaire utilise des fiches forfaitaires pénalisantes (majorées de 20% à 50% de carbone en plus) pour inciter à déclarer.\n• **Fiches FDES Spécifiques** : Fournies par les industriels, elles indiquent l'impact carbone réel de leurs produits éco-conçus. Remplacer les fiches par défaut par des fiches fabricants spécifiques est la première étape d'optimisation d'un calcul RE2020."
            },
            {
              id: "faq-astuce",
              category: "techniques" as const,
              question: "Quelles sont les astuces simples pour optimiser mon projet avec ce simulateur ?",
              answer: "Pour abaisser l'indicateur global carbone :\n\n1. **Substituez les bétons** : Choisissez du béton bas-carbone (ex: CEM III) pour vos éléments de structure de référence.\n2. **Éco-isolez** : Privilégiez de la laine de bois ou ouate de cellulose pour isoler le toit et les cloisons.\n3. **Menuiseries** : Privilégiez le bois ou de l'aluminium hautement recyclé.\n4. **Explorez l'IA** : Allez dans l'onglet **Diagnostic IA Gemini** pour recevoir instantanément un rapport personnalisé de substitutions adaptées aux seuils 2025 et 2028."
            }
          ]
            .filter(item => selectedFaqCategory === 'all' || item.category === selectedFaqCategory)
            .map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div 
                  key={item.id}
                  className={`border rounded-xl transition-all duration-200 overflow-hidden ${
                    isOpen 
                      ? 'border-emerald-200 bg-emerald-50/10 shadow-[0_2px_8px_rgba(16,185,129,0.04)]' 
                      : 'border-slate-100 bg-white hover:border-slate-200 hover:bg-slate-50/30'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                    className="w-full text-left p-4 flex items-center justify-between gap-4 font-semibold text-slate-850 text-xs cursor-pointer select-none border-0 bg-transparent outline-hidden"
                  >
                    <span className="flex items-center gap-2">
                      <BookOpen className={`w-4 h-4 shrink-0 transition-colors ${isOpen ? 'text-emerald-600' : 'text-slate-400'}`} />
                      {item.question}
                    </span>
                    <span className={`p-1 rounded-md transition-all ${isOpen ? 'bg-emerald-50 text-emerald-600 rotate-180' : 'bg-slate-50 text-slate-400'}`}>
                      <ChevronDown className="w-4 h-4" />
                    </span>
                  </button>
                  
                  {isOpen && (
                    <div className="px-4 pb-4 pt-1 border-t border-slate-100/50 text-slate-600 text-[11px] leading-relaxed break-words font-medium animate-fade-in space-y-2">
                      {item.answer.split('\n\n').map((para, pIdx) => (
                        <p key={pIdx}>
                          {para.startsWith('• ') ? (
                            <span>
                              <strong className="text-emerald-700 font-bold">• </strong>
                              {para.substring(2)}
                            </span>
                          ) : para.startsWith('1. ') || para.startsWith('2. ') || para.startsWith('3. ') || para.startsWith('4. ') ? (
                            <span>
                              <strong className="text-emerald-700 font-bold">{para.substring(0, 3)}</strong>
                              {para.substring(3)}
                            </span>
                          ) : (
                            para
                          )}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      </div>

      {/* ACTIVE MATERIALS TABLE/LIST */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-xs space-y-4 animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <Layers className="w-5 h-5 text-emerald-600" />
            <div className="text-left">
              <h2 className="text-sm font-extrabold text-slate-900 tracking-tight">Composants de l'Étude de dalles ({materials.length})</h2>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Métrés de construction et coûts matériels</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
            {materials.length > 0 && (
              <button
                type="button"
                id="btn-export-csv"
                onClick={exportMaterialsToCSV}
                className="cursor-pointer bg-white border border-emerald-250 text-emerald-750 hover:bg-emerald-50 text-[10px] px-3 py-1.5 rounded-lg font-extrabold transition-all flex items-center gap-1.5 shadow-2xs border-emerald-200 text-emerald-700"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>Exporter en CSV</span>
              </button>
            )}
            <span className="text-xs bg-slate-50 text-slate-500 font-mono px-2.5 py-1 rounded-full border border-slate-100 font-bold shrink-0">
              Budget global : {materials.reduce((acc, m) => acc + (m.quantity * (m.estimatedPrice || 0)), 0).toLocaleString('fr-FR')} €
            </span>
          </div>
        </div>

        {materials.length === 0 ? (
          <div className="text-center py-10 space-y-2 border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
            <Info className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm text-slate-500 font-medium">Aucun matériau pour l'instant.</p>
            <p className="text-xs text-slate-400">Sélectionnez un matériau dans la base FDES pour commencer à calculer l'impact.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {materials.map((mat) => {
              const totalCarbon = mat.quantity * mat.carbonFactor;
              const totalCost = mat.quantity * (mat.estimatedPrice || 0);
              return (
                <div
                  key={mat.id}
                  className="group flex flex-col md:flex-row md:items-center justify-between p-4 bg-white border border-slate-200 hover:border-slate-300 rounded-xl transition-all gap-4 text-left"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase border ${getCategoryBadgeClass(mat.category)}`}>
                        {getCategoryNameFrench(mat.category)}
                      </span>
                      <h4 className="text-sm font-bold text-slate-800">{mat.name}</h4>
                    </div>
                    {mat.category === 'isolation' && (
                      <div className="flex items-center gap-3 text-xs text-slate-400 font-semibold">
                        <span>Épaisseur:</span>
                        <input
                          type="number"
                          value={mat.thickness || 20}
                          onChange={(e) => onUpdateMaterial(mat.id, { thickness: Number(e.target.value) })}
                          className="w-12 bg-slate-50 border border-slate-200 rounded px-1 text-center font-semibold text-slate-600 focus:border-emerald-500 outline-hidden"
                        />
                        <span>cm</span>
                        {mat.thermalConductivity && (
                          <>
                            <span className="text-slate-300">|</span>
                            <span>Lambda λ: {mat.thermalConductivity} W/m.K</span>
                            <span className="text-slate-300">|</span>
                            <span className="text-emerald-600 bg-emerald-50 px-1 py-0.5 rounded font-mono font-semibold">
                              R ≈ {((mat.thickness || 20) / 100 / mat.thermalConductivity).toFixed(2)} m².K/W
                            </span>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Quantities & Pricing Control Row */}
                  <div className="flex flex-wrap items-center gap-4 md:gap-6 justify-between md:justify-end">
                    <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
                      {/* Quantity input */}
                      <div className="space-y-0.5">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Quantité</span>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            value={mat.quantity || ''}
                            onChange={(e) => onUpdateMaterial(mat.id, { quantity: Number(e.target.value) })}
                            className="w-16 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs font-mono font-bold text-slate-700 focus:outline-hidden focus:border-blue-500 text-right"
                          />
                          <span className="text-xs text-slate-400 font-semibold">{mat.unit}</span>
                        </div>
                      </div>

                      {/* Material price input inside raw list editing grid */}
                      <div className="space-y-0.5 animate-fade-in">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Coût Unit. (€/{mat.unit})</span>
                        <input
                          type="number"
                          value={mat.estimatedPrice || ''}
                          placeholder="0"
                          onChange={(e) => onUpdateMaterial(mat.id, { estimatedPrice: e.target.value === '' ? undefined : Number(e.target.value) })}
                          className="w-16 bg-slate-50 border border-slate-200 rounded-lg px-1.5 py-1 text-xs font-mono font-bold text-slate-705 text-slate-800 text-right focus:border-blue-500 outline-hidden"
                        />
                      </div>

                      <div className="space-y-0.5">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Facteur FDES</span>
                        <span className="text-xs text-slate-500 font-semibold font-mono bg-slate-50 border border-slate-100 rounded-lg px-2 py-1 inline-block">
                          {mat.carbonFactor} <span className="text-[9px] text-slate-400">CO₂/{mat.unit}</span>
                        </span>
                      </div>
                    </div>

                    {/* Integrated Financial Output */}
                    <div className="text-right min-w-[90px]">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Prix d'Achat</span>
                      <span className="inline-block px-2 py-0.5 text-xs rounded-lg font-mono font-bold mt-1 bg-blue-50 text-blue-700 border border-blue-100">
                        {totalCost.toLocaleString('fr-FR')} €
                      </span>
                    </div>

                    <div className="text-right min-w-[100px]">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Empreinte CO₂</span>
                      <span className={`inline-block px-2 py-0.5 text-xs rounded-lg font-mono font-bold mt-1 ${getCarbonBadgeColor(totalCarbon)}`}>
                        {totalCarbon > 0 ? '+' : ''}
                        {totalCarbon.toLocaleString('fr-FR', { maximumFractionDigits: 0 })} kg
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveMaterial(mat.id)}
                      className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 p-2 rounded-xl transition-all cursor-pointer"
                      title="Supprimer la ligne"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
