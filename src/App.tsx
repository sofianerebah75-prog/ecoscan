/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { FicheProject, MaterialInput, AIDiagnostic, FDES_DATABASE } from './types';
import ProjectMetadataForm from './components/ProjectMetadataForm';
import MaterialList from './components/MaterialList';
import EnvironmentalCharts from './components/EnvironmentalCharts';
import AIDiagnosticPanel from './components/AIDiagnosticPanel';
import ProjectsDashboard from './components/ProjectsDashboard';
import { Leaf, Info, Flame, Lightbulb, Heart, Award, FileText, CheckCircle2, Cloud, CloudOff, LogIn, LogOut, Plus, Trash2, Save, RefreshCw, Eye } from 'lucide-react';
import { exportProjectToPDF } from './utils/pdfExport';
import MonetizationPanel from './components/MonetizationPanel';
import BillingModal from './components/BillingModal';
import LoginModal from './components/LoginModal';
import { auth, db, signInWithGoogle, logoutUser, handleFirestoreError, OperationType } from './firebase';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { collection, doc, query, where, getDoc, getDocs, setDoc, onSnapshot, serverTimestamp, deleteDoc } from 'firebase/firestore';

const INITIAL_MATERIALS: MaterialInput[] = [
  {
    id: 'mat-1',
    category: 'structure',
    name: 'Béton armé standard (C25/30)',
    quantity: 45,
    unit: 'm³',
    carbonFactor: 275,
    recyclability: 85,
  },
  {
    id: 'mat-2',
    category: 'isolation',
    name: 'Polystyrène expansé (PSE)',
    quantity: 35,
    unit: 'm³',
    carbonFactor: 95,
    thermalConductivity: 0.032,
    recyclability: 10,
    thickness: 18,
  },
  {
    id: 'mat-3',
    category: 'revetement',
    name: 'Chape ciment classique (4cm)',
    quantity: 140,
    unit: 'm²',
    carbonFactor: 12,
    recyclability: 90,
  },
  {
    id: 'mat-4',
    category: 'menuiserie',
    name: 'Fenêtre double vitrage cadre alu RPT',
    quantity: 24,
    unit: 'm²',
    carbonFactor: 125,
    recyclability: 95,
  },
];

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userProjects, setUserProjects] = useState<FicheProject[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  const [project, setProject] = useState<FicheProject>({
    id: 'local-init',
    name: 'Villa Éco-Béton RE2020',
    location: 'Pessac, Gironde',
    surfaceArea: 140,
    type: 'individuel',
    zone: 'H2b',
    target: 'seuil_2025',
    materials: INITIAL_MATERIALS,
    energy: {
      heatingMode: 'pac',
      annualHeatingConsumption: 32,
      otherConsumptions: 18,
    },
  });

  const [diagnostic, setDiagnostic] = useState<AIDiagnostic | null>(null);
  const [activeTab, setActiveTab] = useState<'projets' | 'calculateur' | 'charts' | 'monetization'>('calculateur');
  const [legalModalType, setLegalModalType] = useState<'mentions' | 'cgu' | 'rgpd' | null>(null);
  const [tier, setTier] = useState<'free' | 'pro' | 'enterprise'>('free');
  const [unlockedReports, setUnlockedReports] = useState<string[]>([]);
  const [isBillingOpen, setIsBillingOpen] = useState(false);
  const [billingReason, setBillingReason] = useState({ title: '', reason: '' });
  const [isClientMode, setIsClientMode] = useState(false);

  // Custom bypassed login states for Netlify environments
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isMockUser, setIsMockUser] = useState<boolean>(() => {
    return localStorage.getItem('ecoscan_is_mock_user') === 'true';
  });

  // Fallback if active tab is monetization but user is not the admin
  useEffect(() => {
    if (activeTab === 'monetization' && (!user || user.email !== 'rebah.archi@gmail.com')) {
      setActiveTab('calculateur');
    }
  }, [activeTab, user]);

  // 1. Auth & Data Sync Effects
  useEffect(() => {
    // Check if there is a cached offline/demo session bypass from Netlify
    const hasMockSession = localStorage.getItem('ecoscan_is_mock_user') === 'true';
    if (hasMockSession) {
      setIsMockUser(true);
      const mockProfile = {
        uid: "mock-user-id-rebah",
        email: "rebah.archi@gmail.com",
        displayName: "Rebah Archi (Démo Netlify)",
        photoURL: null,
      } as any;
      setUser(mockProfile);
      setTier('enterprise');
      setUnlockedReports(['villa-report']);

      const storedProjects = localStorage.getItem('ecoscan_mock_projects');
      if (storedProjects) {
        try {
          const parsed = JSON.parse(storedProjects);
          setUserProjects(parsed);
          if (parsed.length > 0) {
            setProject(parsed[0]);
            setActiveProjectId(parsed[0].id);
          }
        } catch (e) {
          console.error("Error loading mock projects:", e);
        }
      } else {
        const defaultProj: FicheProject = {
          id: 'mock-proj-1',
          name: 'Villa Éco-Béton RE2020 (Démo)',
          location: 'Pessac, Gironde',
          surfaceArea: 140,
          type: 'individuel',
          zone: 'H2b',
          target: 'seuil_2025',
          materials: INITIAL_MATERIALS,
          energy: {
            heatingMode: 'pac',
            annualHeatingConsumption: 32,
            otherConsumptions: 18,
          },
        };
        setUserProjects([defaultProj]);
        setProject(defaultProj);
        setActiveProjectId('mock-proj-1');
        localStorage.setItem('ecoscan_mock_projects', JSON.stringify([defaultProj]));
      }
      return; // Skip standard Firebase listener setup when on local mock bypass
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        
        // Ensure user configuration document exists under /users/{uid}
        const userRef = doc(db, 'users', firebaseUser.uid);
        try {
          const userDoc = await getDoc(userRef);
          if (!userDoc.exists()) {
            await setDoc(userRef, {
              email: firebaseUser.email || '',
              tier: 'free',
              unlockedReports: [],
              updatedAt: serverTimestamp(),
            });
          } else {
            const userData = userDoc.data();
            if (userData) {
              if (userData.tier) setTier(userData.tier);
              if (userData.unlockedReports) setUnlockedReports(userData.unlockedReports);
            }
          }
        } catch (e) {
          console.error("Error checking/creating user profile configuration:", e);
        }

        // Live real-time subscription status listener
        const unsubUser = onSnapshot(doc(db, 'users', firebaseUser.uid), (snapshot) => {
          if (snapshot.exists()) {
            const data = snapshot.data();
            if (data.tier) setTier(data.tier);
            if (data.unlockedReports) setUnlockedReports(data.unlockedReports);
          }
        });

        // Live real-time user projects query listener
        const q = query(collection(db, 'projects'), where('ownerId', '==', firebaseUser.uid));
        const unsubProjects = onSnapshot(q, (snapshot) => {
          const loaded: FicheProject[] = [];
          snapshot.forEach((d) => {
            loaded.push({ id: d.id, ...d.data() } as any);
          });
          setUserProjects(loaded);

          if (loaded.length > 0) {
            setActiveProjectId((currentId) => {
              if (currentId && loaded.some(p => p.id === currentId)) {
                // Keep the active project from updated list
                const activeProj = loaded.find(p => p.id === currentId);
                if (activeProj) setProject(activeProj);
                return currentId;
              }
              const firstProj = loaded[0];
              setProject(firstProj);
              return firstProj.id || null;
            });
          } else {
            // Setup a default initial project document for this user in cloud
            const defaultId = `proj-${Date.now()}`;
            const initialProj: FicheProject = {
              id: defaultId,
              name: 'Villa Éco-Béton RE2020',
              location: 'Pessac, Gironde',
              surfaceArea: 140,
              type: 'individuel',
              zone: 'H2b',
              target: 'seuil_2025',
              materials: INITIAL_MATERIALS,
              energy: {
                heatingMode: 'pac',
                annualHeatingConsumption: 32,
                otherConsumptions: 18,
              },
            };
            setDoc(doc(db, 'projects', defaultId), {
              ...initialProj,
              ownerId: firebaseUser.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            }).catch((err) => console.error("Could not write default projects:", err));
          }
        });

        return () => {
          unsubUser();
          unsubProjects();
        };
      } else {
        setUser(null);
        setTier('free');
        setUnlockedReports([]);
        setUserProjects([]);
        setActiveProjectId(null);
        setProject({
          id: 'local-init',
          name: 'Villa Éco-Béton RE2020',
          location: 'Pessac, Gironde',
          surfaceArea: 140,
          type: 'individuel',
          zone: 'H2b',
          target: 'seuil_2025',
          materials: INITIAL_MATERIALS,
          energy: {
            heatingMode: 'pac',
            annualHeatingConsumption: 32,
            otherConsumptions: 18,
          },
        });
      }
    });

    return () => unsubscribe();
  }, []);

  // 2. Cloud Auto-Save synchronization hook
  useEffect(() => {
    if (!user || !project.id || project.id === 'local-init') return;

    const timer = setTimeout(() => {
      handleSyncProject(project);
    }, 1250);

    return () => clearTimeout(timer);
  }, [project, user, activeProjectId]);

  // Synchronize dynamic project state to LocalStorage for mock or Cloud DB for normal user
  const handleSyncProject = async (currentProj: FicheProject) => {
    if (!user || !currentProj.id || currentProj.id === 'local-init') return;
    setIsSaving(true);
    try {
      if (isMockUser || user.uid.startsWith('mock-')) {
        const stored = localStorage.getItem('ecoscan_mock_projects');
        let projectsList: FicheProject[] = [];
        if (stored) {
          try {
            projectsList = JSON.parse(stored);
          } catch (e) {}
        }
        const index = projectsList.findIndex(p => p.id === currentProj.id);
        if (index >= 0) {
          projectsList[index] = currentProj;
        } else {
          projectsList.push(currentProj);
        }
        localStorage.setItem('ecoscan_mock_projects', JSON.stringify(projectsList));
        setUserProjects(projectsList);
        setLastSaved(new Date());
        return;
      }

      const { id, ownerId, createdAt, updatedAt, ...cleanData } = currentProj as any;
      await setDoc(doc(db, 'projects', currentProj.id), {
        ...cleanData,
        ownerId: user.uid,
        createdAt: createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      }, { merge: true });
      setLastSaved(new Date());
    } catch (e) {
      console.error("Auto-save sync failure:", e);
    } finally {
      setIsSaving(false);
    }
  };

  const handleGoogleSignIn = () => {
    setIsLoginModalOpen(true);
  };

  const handleActualGoogleSignIn = async () => {
    try {
      await signInWithGoogle();
      setIsLoginModalOpen(false);
    } catch (e: any) {
      console.error("SignIn error:", e);
      alert(`Erreur de connexion Google. Si vous utilisez Netlify, activez le "Bypass local" dans la boîte de dialogue.\nDétail de l'erreur : ${e?.message || e}`);
    }
  };

  const handleMockSignIn = () => {
    localStorage.setItem('ecoscan_is_mock_user', 'true');
    setIsMockUser(true);
    const mockProfile = {
      uid: "mock-user-id-rebah",
      email: "rebah.archi@gmail.com",
      displayName: "Rebah Archi (Démo Netlify)",
      photoURL: null,
    } as any;
    setUser(mockProfile);
    setTier('enterprise');
    setUnlockedReports(['villa-report']);

    // Check existing or create initial mock project
    const stored = localStorage.getItem('ecoscan_mock_projects');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setUserProjects(parsed);
        if (parsed.length > 0) {
          setProject(parsed[0]);
          setActiveProjectId(parsed[0].id);
        }
      } catch (e) {}
    } else {
      const defaultProj: FicheProject = {
        id: 'mock-proj-1',
        name: 'Villa Éco-Béton RE2020 (Démo)',
        location: 'Pessac, Gironde',
        surfaceArea: 140,
        type: 'individuel',
        zone: 'H2b',
        target: 'seuil_2025',
        materials: INITIAL_MATERIALS,
        energy: {
          heatingMode: 'pac',
          annualHeatingConsumption: 32,
          otherConsumptions: 18,
        },
      };
      setUserProjects([defaultProj]);
      setProject(defaultProj);
      setActiveProjectId('mock-proj-1');
      localStorage.setItem('ecoscan_mock_projects', JSON.stringify([defaultProj]));
    }
  };

  const handleLogout = async () => {
    try {
      if (isMockUser || localStorage.getItem('ecoscan_is_mock_user') === 'true') {
        localStorage.removeItem('ecoscan_is_mock_user');
        localStorage.removeItem('ecoscan_mock_projects');
        setIsMockUser(false);
        setUser(null);
        setTier('free');
        setUnlockedReports([]);
        setUserProjects([]);
        setActiveProjectId(null);
        setProject({
          id: 'local-init',
          name: 'Villa Éco-Béton RE2020',
          location: 'Pessac, Gironde',
          surfaceArea: 140,
          type: 'individuel',
          zone: 'H2b',
          target: 'seuil_2025',
          materials: INITIAL_MATERIALS,
          energy: {
            heatingMode: 'pac',
            annualHeatingConsumption: 32,
            otherConsumptions: 18,
          },
        });
        return;
      }
      await logoutUser();
    } catch (e) {
      console.error("Logout error:", e);
    }
  };

  const handleSelectProject = (projId: string) => {
    const matched = userProjects.find(p => p.id === projId);
    if (matched) {
      setProject(matched);
      setActiveProjectId(projId);
      setDiagnostic(null);
    }
  };

  const handleCreateNewProject = async () => {
    if (tier === 'free' && userProjects.length >= 50) {
      setBillingReason({
        title: "Limite de Projet Atteinte",
        reason: "Le plan Gratuit (Libre) est limité à 50 projets RE2020 simultanés. Abonnez-vous à la formule Solo à 29€/mois pour concevoir des projets et variantes d'écoconception illimités !"
      });
      setIsBillingOpen(true);
      return;
    }

    const newProjId = `proj-${Date.now()}`;
    const newProj: FicheProject = {
      id: newProjId,
      name: 'Nouveau Projet RE2020',
      location: 'Bordeaux, France',
      surfaceArea: 100,
      type: 'individuel',
      zone: 'H2b',
      target: 'seuil_2025',
      materials: [],
      energy: {
        heatingMode: 'pac',
        annualHeatingConsumption: 30,
        otherConsumptions: 15,
      },
    };

    if (user) {
      if (isMockUser || user.uid.startsWith('mock-')) {
        const stored = localStorage.getItem('ecoscan_mock_projects');
        let projectsList: FicheProject[] = [];
        if (stored) {
          try {
            projectsList = JSON.parse(stored);
          } catch (e) {}
        }
        projectsList.push(newProj);
        localStorage.setItem('ecoscan_mock_projects', JSON.stringify(projectsList));
        setUserProjects(projectsList);
        setActiveProjectId(newProjId);
        setProject(newProj);
        setDiagnostic(null);
        return;
      }

      try {
        await setDoc(doc(db, 'projects', newProjId), {
          ...newProj,
          ownerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setActiveProjectId(newProjId);
        setProject(newProj);
        setDiagnostic(null);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `projects/${newProjId}`);
      }
    } else {
      setProject(newProj);
      setDiagnostic(null);
    }
  };

  const handleDeleteProject = async (projId: string) => {
    if (!user) return;
    if (userProjects.length <= 1) {
      alert("Vous devez garder au moins un projet.");
      return;
    }

    if (isMockUser || user.uid.startsWith('mock-')) {
      const stored = localStorage.getItem('ecoscan_mock_projects');
      let projectsList: FicheProject[] = [];
      if (stored) {
        try {
          projectsList = JSON.parse(stored);
        } catch (e) {}
      }
      const filtered = projectsList.filter(p => p.id !== projId);
      localStorage.setItem('ecoscan_mock_projects', JSON.stringify(filtered));
      setUserProjects(filtered);
      if (activeProjectId === projId && filtered.length > 0) {
        setActiveProjectId(filtered[0].id);
        setProject(filtered[0]);
      }
      return;
    }

    try {
      await deleteDoc(doc(db, 'projects', projId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `projects/${projId}`);
    }
  };

  const handleExportPDF = () => {
    const isUnlocked = unlockedReports.includes(project.name);
    if (tier === 'free' && !isUnlocked && !isClientMode) {
      setBillingReason({
        title: "Télécharger le rapport certifié RE2020 (PDF)",
        reason: "Le téléchargement d'exports PDF qualifiés est une fonctionnalité professionnelle. Vous pouvez acheter ce rapport unique pour 19€ (Modèle CarVertical à la demande) ou vous abonner pour bénéficier d'un accès pro illimité."
      });
      setIsBillingOpen(true);
      return;
    }
    exportProjectToPDF(project, diagnostic, totalCarbon);
  };

  // Helper to retrieve appropriate equipment FDES templates depending on heatingMode
  const getHeatingDeviceTemplate = (mode: string) => {
    switch (mode) {
      case 'pac':
        return { name: 'Pompe à chaleur air/eau bi-bloc chauffage seul', carbonFactor: 8.5, quantity: 250, unit: 'kg' as const, recyclability: 85 };
      case 'biomasse':
        return { name: 'Poêle à granulés de bois (Pellets font-acier)', carbonFactor: 4.5, quantity: 180, unit: 'kg' as const, recyclability: 95 };
      case 'gaz':
        return { name: 'Chaudière murale gaz condensation micro-accumulée', carbonFactor: 5.2, quantity: 65, unit: 'kg' as const, recyclability: 90 };
      case 'electricite':
        return { name: 'Radiateur inertie fluide caloporteur aluminium (pack x5)', carbonFactor: 6.4, quantity: 120, unit: 'kg' as const, recyclability: 95 };
      case 'reseau':
        return { name: 'Sous-station d’échangeur thermique de réseau urbain', carbonFactor: 4.8, quantity: 90, unit: 'kg' as const, recyclability: 92 };
      default:
        return { name: 'Pompe à chaleur air/eau bi-bloc chauffage seul', carbonFactor: 8.5, quantity: 250, unit: 'kg' as const, recyclability: 85 };
    }
  };

  const handleAddHeatingDeviceToMaterials = () => {
    const template = getHeatingDeviceTemplate(project.energy.heatingMode);
    const newMaterial: MaterialInput = {
      id: 'mat-' + Date.now(),
      category: 'techniques',
      name: template.name,
      quantity: template.quantity,
      unit: template.unit,
      carbonFactor: template.carbonFactor,
      recyclability: template.recyclability,
    };
    
    setProject(prev => {
      // Remove any existing techniques material if any to prevent duplicates or clean older heater equipment
      const cleaned = prev.materials.filter(m => m.category !== 'techniques');
      return {
        ...prev,
        materials: [...cleaned, newMaterial]
      };
    });
  };

  const handleRemoveHeatingDeviceFromMaterials = () => {
    setProject(prev => ({
      ...prev,
      materials: prev.materials.filter(m => m.category !== 'techniques')
    }));
  };

  // Metadata update handler
  const handleMetadataChange = (fields: Partial<FicheProject>) => {
    setProject((prev) => ({
      ...prev,
      ...fields,
    }));
  };

  // Add Material
  const handleAddMaterial = (newMat: Omit<MaterialInput, 'id'>) => {
    const id = `mat-${Date.now()}`;
    setProject((prev) => ({
      ...prev,
      materials: [...prev.materials, { id, ...newMat }],
    }));
  };

  // Update Material
  const handleUpdateMaterial = (id: string, updates: Partial<MaterialInput>) => {
    setProject((prev) => ({
      ...prev,
      materials: prev.materials.map((m) => (m.id === id ? { ...m, ...updates } : m)),
    }));
  };

  // Remove Material
  const handleRemoveMaterial = (id: string) => {
    setProject((prev) => ({
      ...prev,
      materials: prev.materials.filter((m) => m.id !== id),
    }));
  };

  // Apply alternative material recommended by Gemini
  const handleApplyAlternative = (materialId: string, replacementName: string, carbonSaving: number) => {
    setProject((prev) => {
      const updatedMaterials = prev.materials.map((mat) => {
        if (mat.id === materialId) {
          // Attempt to locate in template database to adopt ideal default properties
          const matchTemplate = FDES_DATABASE.find(
            (t) =>
              t.name.toLowerCase().includes(replacementName.toLowerCase()) ||
              replacementName.toLowerCase().includes(t.name.toLowerCase())
          );
          if (matchTemplate) {
            return {
              ...mat,
              name: matchTemplate.name,
              carbonFactor: matchTemplate.carbonFactor,
              thermalConductivity: matchTemplate.thermalConductivity ?? mat.thermalConductivity,
              recyclability: matchTemplate.recyclability,
            };
          } else {
            // calculated percentage savings fallback
            return {
              ...mat,
              name: replacementName,
              carbonFactor: Math.max(0, Math.round(mat.carbonFactor * (1 - carbonSaving / 100))),
            };
          }
        }
        return mat;
      });

      return {
        ...prev,
        materials: updatedMaterials,
      };
    });

    // Clear and invalidate current diagnostic because active material coefficients changed
    setDiagnostic((prevDiag) => {
      if (!prevDiag) return null;
      // Filter out applied suggestions instantly from the list
      return {
        ...prevDiag,
        alternatives: prevDiag.alternatives.filter((alt) => alt.originalMaterialId !== materialId),
      };
    });
  };

  // Total carbon calculation
  const totalCarbon = project.materials.reduce((sum, m) => sum + m.quantity * m.carbonFactor, 0);

  // Heat pump / heating equipment status derivation
  const hasHeatingDeviceInMaterials = project.materials.some(m => m.category === 'techniques');
  const currentHeatingDevice = project.materials.find(m => m.category === 'techniques');
  const currentHeatingDeviceName = currentHeatingDevice ? currentHeatingDevice.name : '';

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-sans text-slate-800 antialiased selection:bg-emerald-100 selection:text-emerald-900 pb-16">
      {/* HEADER BANNER */}
      <header className="bg-white border-b border-slate-200 py-5 sticky top-0 z-50 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 bg-gradient-to-br from-emerald-600 to-teal-700 rounded-xl flex items-center justify-center text-white shadow-md shadow-emerald-100 shrink-0">
              <svg className="w-5.5 h-5.5 text-white" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                {/* Architectural roof structure line */}
                <path d="M3 14.5L12 5.5L21 14.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                {/* Environmental leaf contour intersecting the building */}
                <path d="M12 5.5C12 11.5 16 16.5 21 16.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                {/* Secondary scanning grid alignment arc */}
                <path d="M6 18C8.5 18 12.5 16.5 14 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="1 1.5" />
                {/* Precision scanning target dot */}
                <circle cx="12" cy="11.5" r="2.5" className="fill-emerald-200 animate-pulse" />
              </svg>
            </div>
            <div translate="no" className="notranslate">
              <div className="flex items-center gap-1.5 leading-none mb-1">
                <span className="text-[9px] uppercase font-bold tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-100/60 px-1.5 py-0.5 rounded-sm">
                  ECOSCAN v1.3
                </span>
                <span className="text-[9px] uppercase font-bold tracking-wider bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-sm">
                  Pro Suite
                </span>
              </div>
              <h1 className="text-lg font-extrabold text-slate-900 tracking-tight font-display flex items-center gap-1.5 leading-none">
                <span>ECO</span><span className="text-emerald-600 font-medium font-sans">SCAN</span>
                <span className="text-[10px] font-mono tracking-widest px-1.5 py-0.5 rounded bg-slate-900 text-emerald-400 font-bold">
                  RE2020
                </span>
              </h1>
            </div>
          </div>

          {/* User profile details & PDF Exporter */}
          <div className="flex items-center gap-4">
            {/* Presentation Mode Toggle Selector */}
            <button
              onClick={() => setIsClientMode(!isClientMode)}
              className={`cursor-pointer font-extrabold text-xs py-2 px-3.5 rounded-xl transition-all flex items-center gap-1.5 border hover:scale-[1.01] ${
                isClientMode 
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800 ring-2 ring-emerald-500/10' 
                  : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
              }`}
              title="Masquer les éléments d'administration et de tarification"
            >
              <Eye className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{isClientMode ? "💡 Mode Client (Actif)" : "👥 Mode Présentation"}</span>
            </button>

            <button
              id="btn-export-pdf"
              onClick={handleExportPDF}
              className="cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2 px-4 rounded-xl transition-all shadow-xs flex items-center gap-1.5 border border-emerald-500 hover:scale-[1.02] active:scale-[0.98]"
            >
              <FileText className="w-4 h-4" />
              <span>Exporter en PDF</span>
            </button>
            
            <div className="h-8 w-[1px] bg-slate-200 hidden sm:block"></div>

            {user && !isClientMode && (
              <button
                type="button"
                onClick={() => {
                  setBillingReason({
                    title: "Gestion d'Abonnement",
                    reason: "Mettez à niveau votre compte pour débloquer les rapports illimités, variantes d'écoconception et exports de livrables RE2020 PDF certifiés."
                  });
                  setIsBillingOpen(true);
                }}
                className={`cursor-pointer hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider transition-all border shadow-xs hover:scale-[1.01] ${
                  tier === 'free' 
                    ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 border-amber-300 animate-pulse'
                    : tier === 'pro'
                    ? 'bg-emerald-500/10 text-emerald-700 border-emerald-300'
                    : 'bg-blue-500/10 text-blue-700 border-blue-300'
                }`}
                title={tier === 'free' ? "Mettre à niveau mon compte" : "Abonnement Actif - Gérer"}
              >
                <Award className={`w-3.5 h-3.5 ${tier === 'free' ? 'text-amber-500 fill-amber-500' : tier === 'pro' ? 'text-emerald-500 fill-emerald-500' : 'text-blue-500 fill-blue-500'}`} />
                <span>
                  {tier === 'free' && '⭐ Mettre à niveau'}
                  {tier === 'pro' && '✨ Solo Actif'}
                  {tier === 'enterprise' && '💎 Agence ACV'}
                </span>
              </button>
            )}

            {user ? (
              <div className="flex items-center gap-3">
                <div className="text-right md:block hidden animate-fade-in">
                  <span className="text-xs font-black text-slate-900 block leading-none">
                    {user.displayName || "Architecte"}
                  </span>
                  <span className="text-[9px] font-bold text-slate-400 block mt-0.5">
                    {user.email}
                  </span>
                </div>
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || "Avatar"}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full border border-slate-200 shadow-xs"
                  />
                ) : (
                  <div className="w-9 h-9 bg-emerald-100 border border-emerald-200 text-emerald-800 font-black flex items-center justify-center rounded-full text-xs font-mono uppercase shadow-inner">
                    {(user.email || 'IS')[0].toUpperCase()}
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="p-1 px-2 border border-slate-200 bg-slate-50 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-rose-600 transition-colors text-[9px] font-black cursor-pointer uppercase tracking-wider"
                  title="Déconnexion"
                >
                  <LogOut className="w-3 h-3 inline mr-1" />
                  <span>Déconnexion</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="cursor-pointer bg-slate-950 hover:bg-slate-800 text-white font-black text-[10px] uppercase tracking-wider py-2 px-3.5 rounded-xl transition-all shadow-xs flex items-center gap-1.5 border border-slate-900 hover:scale-[1.02] active:scale-[0.98]"
              >
                <LogIn className="w-4 h-4 text-emerald-400" />
                <span>Espace Architecte</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* CORE WRAPPER */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-8">
        {isClientMode && (
          <div className="bg-emerald-600 text-white px-5 py-3 rounded-2xl flex items-center justify-between text-xs font-semibold shadow-md animate-fade-in" id="client-presentation-banner">
            <div className="flex items-center gap-2.5">
              <span className="text-sm">🟢</span>
              <span><strong>MODE CLIENT ACTIF</strong> — Les éléments d'administration (monétisation, liens de facturation, boutons d'abonnement) sont masqués pour vos présentations en rendez-vous Client.</span>
            </div>
            <button
              type="button"
              onClick={() => setIsClientMode(false)}
              className="bg-emerald-700/50 hover:bg-emerald-700 hover:text-white transition-all text-emerald-100 font-bold px-3 py-1 rounded-lg text-[10px] uppercase cursor-pointer"
            >
              Quitter
            </button>
          </div>
        )}
        
        {/* TOP LIVE RATIOS SUMMARY DECK */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs">
            <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">Empreinte globale (Ic_mat)</span>
            <span className="text-2xl font-black font-mono text-slate-900 block mt-1">
              {totalCarbon.toLocaleString('fr-FR', { maximumFractionDigits: 0 })} <span className="text-xs font-semibold text-slate-500">kg CO₂</span>
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs">
            <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">Ratio par surface</span>
            <span className="text-2xl font-black font-mono text-emerald-700 block mt-1">
              {(totalCarbon / (project.surfaceArea || 1)).toFixed(1)} <span className="text-xs font-semibold text-emerald-600">kg CO₂/m²</span>
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs">
            <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">Mode Chauffage Opérationnel</span>
            <span className="text-base font-bold text-slate-800 block mt-1.5 uppercase tracking-wide flex items-center gap-1">
              <Flame className="w-4 h-4 text-amber-500 fill-amber-500 shrink-0" />
              {project.energy.heatingMode === 'pac' && 'Pompe à chaleur'}
              {project.energy.heatingMode === 'biomasse' && 'Bois & Biomasse'}
              {project.energy.heatingMode === 'gaz' && 'Gaz condensation'}
              {project.energy.heatingMode === 'electricite' && 'Énergie Directe'}
              {project.energy.heatingMode === 'reseau' && 'Réseau urbain'}
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">Cible d'analyse</span>
              <span className="text-xs font-bold text-slate-800 block mt-1">
                {project.target === 'seuil_2022' && 'RE2020 Standard'}
                {project.target === 'seuil_2025' && 'RE2020 Seuil 2025'}
                {project.target === 'seuil_2028' && 'Ambitieux 2028'}
                {project.target === 'seuil_2031' && 'Décarboné 2031'}
                {project.target === 'passif' && 'Bâtiment Passif/Zero-Carbone'}
              </span>
            </div>
            <span className="text-2xl">🌱</span>
          </div>
        </div>

        {/* TAB CONTROLS */}
        <div className="flex border-b border-slate-200 flex-wrap gap-y-2">
          <button
            type="button"
            onClick={() => setActiveTab('calculateur')}
            className={`cursor-pointer px-6 py-3.5 text-xs font-bold uppercase tracking-wider border-b-2 transition-all ${
              activeTab === 'calculateur'
                ? 'border-emerald-600 text-slate-950 font-black'
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            📋 Saisie Matériaux
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('charts')}
            className={`cursor-pointer px-6 py-3.5 text-xs font-bold uppercase tracking-wider border-b-2 transition-all ${
              activeTab === 'charts'
                ? 'border-emerald-600 text-slate-950 font-black'
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            📊 Graphiques d'Empreinte
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('projets')}
            className={`cursor-pointer px-6 py-3.5 text-xs font-bold uppercase tracking-wider border-b-2 transition-all ${
              activeTab === 'projets'
                ? 'border-emerald-600 text-slate-950 font-black'
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            🗂️ Portfolio Projets
          </button>

          {!isClientMode && user && user.email === 'rebah.archi@gmail.com' && (
            <button
              type="button"
              onClick={() => setActiveTab('monetization')}
              className={`cursor-pointer px-6 py-3.5 text-xs font-bold uppercase tracking-wider border-b-2 transition-all relative ${
                activeTab === 'monetization'
                  ? 'border-emerald-600 text-slate-950 font-black'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              🪙 Monétisation & Plans
              {tier === 'free' && (
                <span className="absolute top-2 right-2 flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
              )}
            </button>
          )}
        </div>

        {/* PROJECTS PORTFOLIO DASHBOARD CONTENT */}
        {activeTab === 'projets' && (
          <ProjectsDashboard
            userProjects={user ? userProjects : [project]}
            activeProjectId={activeProjectId}
            onSelectProject={handleSelectProject}
            onCreateProject={handleCreateNewProject}
            onDeleteProject={handleDeleteProject}
            user={user}
            isMockUser={isMockUser}
            onGoogleSignIn={handleGoogleSignIn}
            onTabChange={setActiveTab}
          />
        )}

        {/* CALCULATEUR TAB CONTENT */}
        {activeTab === 'calculateur' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* LEFT AND MID SECTION - INPUT FORMS */}
            <div className="lg:col-span-2 space-y-8">
              
              {/* CLOUD BAR COMPONENT */}
              {user ? (
                <div className="bg-white border border-slate-100 rounded-2xl p-4.5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fade-in">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-emerald-50 rounded-xl text-emerald-600">
                      <Cloud className={`w-5 h-5 ${isSaving ? 'animate-pulse' : ''}`} />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">Synchronisé dans le cloud</h4>
                      <p className="text-[10px] text-slate-400 font-bold font-mono mt-0.5">
                        {isSaving ? "Sauvegarde en cours..." : lastSaved ? `Sauvegardé à ${lastSaved.toLocaleTimeString('fr-FR')}` : "Données à jour"}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 self-stretch sm:self-auto">
                    <select
                      value={activeProjectId || ''}
                      onChange={(e) => handleSelectProject(e.target.value)}
                      className="grow sm:grow-0 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-bold cursor-pointer outline-hidden focus:border-emerald-500 font-sans"
                    >
                      {userProjects.map((p) => (
                        <option key={p.id} value={p.id}>{p.name || 'Projet sans nom'}</option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={handleCreateNewProject}
                      className="p-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-100 rounded-xl transition-all cursor-pointer shadow-xs h-8 w-8 flex items-center justify-center shrink-0"
                      title="Nouveau Projet"
                    >
                      <Plus className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => activeProjectId && handleDeleteProject(activeProjectId)}
                      className="p-2 bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-100 rounded-xl transition-all cursor-pointer shadow-xs h-8 w-8 flex items-center justify-center shrink-0"
                      title="Supprimer ce projet"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-amber-50/60 border border-amber-100 rounded-2xl p-4.5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fade-in">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-amber-100/60 rounded-xl text-amber-700">
                      <CloudOff className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">Mode invité (Hors Cloud)</h4>
                      <p className="text-[10px] text-slate-500 font-bold leading-relaxed mt-0.5">
                        Connectez-vous pour enregistrer vos projets RE2020 et y accéder sur mobile ou bureau !
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    className="cursor-pointer bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs py-2 px-4 rounded-xl transition-all shadow-xs shrink-0 self-center sm:self-auto flex items-center gap-1 h-8 flex items-center justify-center animate-pulse"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Se connecter</span>
                  </button>
                </div>
              )}
              {/* Projects Features form */}
              <ProjectMetadataForm
                name={project.name}
                location={project.location}
                surfaceArea={project.surfaceArea}
                type={project.type}
                zone={project.zone}
                target={project.target}
                agencyConfig={project.agencyConfig}
                onChangeAgencyConfig={(newConfig) => setProject(prev => ({ ...prev, agencyConfig: newConfig }))}
                subscriptionTier={isClientMode ? 'enterprise' : tier}
                onTriggerUpgrade={(title, reason) => {
                  setBillingReason({ title, reason });
                  setIsBillingOpen(true);
                }}
                onChange={handleMetadataChange}
              />

              {/* Advanced material adding & lists */}
              <MaterialList
                materials={project.materials}
                onAddMaterial={handleAddMaterial}
                onUpdateMaterial={handleUpdateMaterial}
                onRemoveMaterial={handleRemoveMaterial}
                subscriptionPlan={isClientMode ? 'agency' : (tier === 'free' ? 'free' : tier === 'pro' ? 'pro' : 'agency')}
                onTriggerUpgrade={(title, reason) => {
                  setBillingReason({ title, reason });
                  setIsBillingOpen(true);
                }}
                onImportRSET={(imported) => {
                  setProject(prev => ({
                    ...prev,
                    ...imported,
                  }));
                }}
              />
            </div>

            {/* RIGHT COLUMN SIDEBAR - ENERGY CONFIG & AI DIAGNOSTIC PANEL */}
            <div className="space-y-8">
              {/* OPERATIONAL ENERGY CONFIG BOX */}
              <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-xs space-y-5">
                <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
                  <Lightbulb className="w-5 h-5 text-emerald-600" />
                  <h3 className="font-semibold text-slate-900 tracking-tight">Consommations d'Opération</h3>
                </div>

                <div className="space-y-4">
                  {/* Heating Source Select */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Vecteur énergétique chauffage
                    </label>
                    <select
                      value={project.energy.heatingMode}
                      onChange={(e) =>
                        setProject((prev) => ({
                          ...prev,
                          energy: { ...prev.energy, heatingMode: e.target.value as any },
                        }))
                      }
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-emerald-500 text-xs text-slate-800 font-medium cursor-pointer"
                    >
                      <option value="pac">💨 Pompe à Chaleur (Air/Eau) (CO2 faible)</option>
                      <option value="biomasse">🪵 Bois / Granulés (CO2 neutre)</option>
                      <option value="gaz">🔥 Chaudière Gaz Condensation (CO2 moyen)</option>
                      <option value="electricite">⚡ Électricité direct (Effet joule, CO2 élevé)</option>
                      <option value="reseau">🏢 Réseau de chaleur urbain vert</option>
                    </select>

                    {/* Integrated dynamic sync box */}
                    <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-3 space-y-2 mt-2 text-xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm">🔌</span>
                          <div>
                            <span className="font-extrabold text-slate-800 block text-[11px] leading-tight">
                              Équipement Technique (FDES)
                            </span>
                          </div>
                        </div>
                        <span className="text-[10px] uppercase font-black px-1.5 py-0.5 rounded text-emerald-700 bg-emerald-50">
                          Auto-saisie
                        </span>
                      </div>

                      {hasHeatingDeviceInMaterials ? (
                        <div className="flex items-center justify-between text-[10px] text-emerald-700 font-bold bg-emerald-100/40 p-2 rounded-lg border border-emerald-200/50">
                          <span className="flex items-center gap-1 min-w-0">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span className="truncate">{currentHeatingDeviceName}</span>
                          </span>
                          <button
                            type="button"
                            onClick={handleRemoveHeatingDeviceFromMaterials}
                            className="text-slate-500 hover:text-rose-600 transition-colors font-bold cursor-pointer bg-white px-2 py-0.5 rounded border border-slate-200 shrink-0 ml-2"
                          >
                            Retirer
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          <p className="text-[10px] text-slate-500 font-semibold leading-normal">
                            Votre lot <span className="font-bold text-slate-700">Équipements &amp; Réseaux</span> est vide (0 kg). Intégrez la FDES calculée pour cet impact constructif.
                          </p>
                          <button
                            type="button"
                            onClick={handleAddHeatingDeviceToMaterials}
                            className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 hover:scale-[1.01] active:scale-[0.98] text-white font-bold text-[10px] rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer shadow-xs"
                          >
                            <span>Intégrer {project.energy.heatingMode === 'pac' ? 'la PAC air/eau' : 'cet équipement'} (+{getHeatingDeviceTemplate(project.energy.heatingMode).quantity * getHeatingDeviceTemplate(project.energy.heatingMode).carbonFactor} kg CO2)</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Heating Consumption Value */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                        Besoin Chauffage Cep,ch
                      </label>
                      <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-bold">
                        {project.energy.annualHeatingConsumption} kWh/m²/an
                      </span>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="120"
                      value={project.energy.annualHeatingConsumption}
                      onChange={(e) =>
                        setProject((prev) => ({
                          ...prev,
                          energy: { ...prev.energy, annualHeatingConsumption: Number(e.target.value) },
                        }))
                      }
                      className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                    />
                  </div>

                  {/* Other Consumptions */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                        Autres usages (Ventilation, éclairage...)
                      </label>
                      <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-bold">
                        {project.energy.otherConsumptions} kWh/m²/an
                      </span>
                    </div>
                    <input
                      type="range"
                      min="5"
                      max="50"
                      value={project.energy.otherConsumptions}
                      onChange={(e) =>
                        setProject((prev) => ({
                          ...prev,
                          energy: { ...prev.energy, otherConsumptions: Number(e.target.value) },
                        }))
                      }
                      className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-start gap-2 text-[10px] text-slate-400 font-medium">
                  <span className="text-amber-500 text-xs">ℹ️</span>
                  <p>
                    L'énergie d'opération (Ic_énergie) est le second pilier de la RE2020. Plus vos consommations et l'impact carbone du vecteur énergétique sont bas, plus le projet est pérenne.
                  </p>
                </div>
              </div>

              {/* DIAGNOSTIC IA STATUS PANEL */}
              <AIDiagnosticPanel
                project={project}
                diagnostic={diagnostic}
                onSetDiagnostic={setDiagnostic}
                onApplyAlternative={handleApplyAlternative}
              />
            </div>
          </div>
        )}

        {/* CHARTS GRAPHICS TAB CONTENT */}
        {activeTab === 'charts' && (
          <div className="space-y-8 animate-fade-in">
            <EnvironmentalCharts project={project} />
            
            <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-6 flex flex-col md:flex-row gap-5 items-center justify-between">
              <div className="space-y-1.5 max-w-2xl text-center md:text-left">
                <span className="text-[10px] font-extrabold text-emerald-700 uppercase tracking-widest block">Guide de décarbonation</span>
                <h4 className="font-extrabold text-slate-900 text-sm">Prêt pour optimiser votre empreinte carbone globale ?</h4>
                <p className="text-xs text-slate-600 leading-relaxed font-semibold">
                  Allez dans l'onglet des saisies et cliquez sur "Lancer l'analyse éco-conception" pour recevoir des rapports de composants alternatifs générés par le modèle expert de Gemini. Vous pourrez ensuite les appliquer au projet en un clic.
                </p>
              </div>
              <button
                type="button"
                className="cursor-pointer bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs py-3 px-5 rounded-xl transition-all shadow-md shrink-0"
                onClick={() => setActiveTab('calculateur')}
              >
                Accéder au Diagnostic IA 💡
              </button>
            </div>
          </div>
        )}



        {/* MONETIZATION & PLANS TAB CONTENT */}
        {activeTab === 'monetization' && user && user.email === 'rebah.archi@gmail.com' && (
          <MonetizationPanel 
            currentTier={tier} 
            onUpgradeTier={async (newTier) => {
              if (user && !isMockUser && !user.uid.startsWith('mock-')) {
                const userRef = doc(db, 'users', user.uid);
                try {
                  await setDoc(userRef, {
                    tier: newTier,
                    updatedAt: serverTimestamp(),
                  }, { merge: true });
                  setTier(newTier);
                } catch (err) {
                  handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
                }
              } else {
                setTier(newTier);
              }
            }} 
          />
        )}
      </main>

      {/* BILLING MODAL OVERLAY FOR ACCESS LIMITATIONS */}
      <BillingModal 
        isOpen={isBillingOpen}
        onClose={() => setIsBillingOpen(false)}
        currentPlan={tier === 'free' ? 'free' : unlockedReports.includes(project.name) ? 'single-report' : tier === 'pro' ? 'pro' : 'agency'}
        onUpgrade={async (plan) => {
          if (user && !isMockUser && !user.uid.startsWith('mock-')) {
            const userRef = doc(db, 'users', user.uid);
            try {
              if (plan === 'single-report') {
                const nextReports = [...unlockedReports, project.name];
                await setDoc(userRef, {
                  unlockedReports: nextReports,
                  updatedAt: serverTimestamp(),
                }, { merge: true });
                setUnlockedReports(nextReports);
              } else {
                const nextTier = plan === 'pro' ? 'pro' : 'enterprise';
                await setDoc(userRef, {
                  tier: nextTier,
                  updatedAt: serverTimestamp(),
                }, { merge: true });
                setTier(nextTier);
              }
            } catch (err) {
              handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
            }
          } else {
            if (plan === 'single-report') {
              setUnlockedReports((prev) => [...prev, project.name]);
            } else {
              setTier(plan === 'pro' ? 'pro' : 'enterprise');
            }
          }
        }}
        title={billingReason.title}
        reason={billingReason.reason}
      />

      {/* LOGIN POPUP OVERLAY FOR AUTHORIZATION WITH BYPASS */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onGoogleSignIn={handleActualGoogleSignIn}
        onMockSignIn={handleMockSignIn}
      />

      {/* FOOTER METRICS INFO */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 space-y-8 pb-12">
        {/* Brand Protection & Copyright Notices */}
        <div className="text-center text-xs text-slate-400 font-medium space-y-4 border-t border-slate-200 pt-6">
          <div className="flex flex-wrap justify-center gap-4.5 text-[11px] text-slate-500 font-bold">
            <button 
              type="button" 
              onClick={() => setLegalModalType('mentions')}
              className="cursor-pointer hover:text-emerald-700 hover:underline transition-all"
            >
              Mentions Légales ⚖️
            </button>
            <span className="text-slate-300 select-none">|</span>
            <button 
              type="button" 
              onClick={() => setLegalModalType('cgu')}
              className="cursor-pointer hover:text-emerald-700 hover:underline transition-all"
            >
              Conditions Générales d'Utilisation (CGU) 📄
            </button>
            <span className="text-slate-300 select-none">|</span>
            <button 
              type="button" 
              onClick={() => setLegalModalType('rgpd')}
              className="cursor-pointer hover:text-emerald-700 hover:underline transition-all"
            >
              Protection des Données (RGPD) 🔐
            </button>
          </div>
          
          <p className="flex items-center justify-center gap-1.5 flex-wrap">
            <span translate="no" className="font-bold text-slate-600 notranslate">ECOSCAN RE2020 ®</span> 
            <span>&copy; {new Date().getFullYear()} — Tous droits réservés.</span>
          </p>
          <p className="text-[10px] text-slate-400 max-w-4xl mx-auto leading-relaxed">
            Avertissement : EcoScan est une application d'orientation et de pré-diagnostic d'impact environnemental en phase d'avant-projet. Ce simulateur indicatif ne se substitue pas à l'indispensable étude thermique et d'Analyse de Cycle de Vie (ACV réglementaire) obligatoire requise pour la validation de conformité officielle de la RE2020 par un bureau d'études thermiques ou un ingénieur conseil certifié.
          </p>
        </div>
      </footer>

      {/* LEGAL MODALS OVERLAYS */}
      {legalModalType && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-55 animate-fade-in" id="legal-modal-backdrop">
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col shadow-2xl border border-slate-100 animate-slide-up" id="legal-modal">
            {/* Header */}
            <div className="bg-slate-50 border-b border-slate-100 p-5 flex items-center justify-between text-left">
              <div className="flex items-center gap-3">
                <span className="text-xl">
                  {legalModalType === 'mentions' ? '⚖️' : legalModalType === 'cgu' ? '📄' : '🔐'}
                </span>
                <div>
                  <h3 className="font-black text-slate-900 text-sm uppercase lg:tracking-wider">
                    {legalModalType === 'mentions' && <>Mentions Légales - <span translate="no" className="notranslate">EcoScan</span></>}
                    {legalModalType === 'cgu' && 'Conditions Générales d\'Utilisation'}
                    {legalModalType === 'rgpd' && 'Charte de Protection des Données (RGPD)'}
                  </h3>
                  <p className="text-[10px] text-slate-400 font-semibold uppercase">Informations juridiques et conformité</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLegalModalType(null)}
                className="cursor-pointer font-black text-xs text-slate-400 hover:text-slate-900 p-2 hover:bg-slate-200/50 rounded-xl transition-all"
              >
                Fermer ✕
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="p-6 overflow-y-auto text-left text-slate-600 text-xs space-y-4 leading-relaxed font-medium">
              {legalModalType === 'mentions' && (
                <div className="space-y-4">
                  <div>
                    <h4 className="font-extrabold text-slate-900 mb-1">1. Éditeur de l'application</h4>
                    <p>
                      L'application <strong>EcoScan RE2020 ®</strong> est éditée et développée sous la direction de M. Rebah (Architecte et Concepteur environnemental), joignable à l'adresse e-mail professionnelle : <a href="mailto:rebah.archi@gmail.com" className="text-emerald-700 underline font-semibold">rebah.archi@gmail.com</a>.
                    </p>
                  </div>
                  <div>
                    <h4 className="font-extrabold text-slate-900 mb-1">2. Directeurs de la publication</h4>
                    <p>Le directeur de publication et responsable éditorial de l'application est M. Rebah en sa qualité de créateur du service.</p>
                  </div>
                  <div>
                    <h4 className="font-extrabold text-slate-900 mb-1">3. Hébergement du Service</h4>
                    <p>
                      L'application et son serveur d'API sont hébergés de manière sécurisée sur la plateforme <strong>Cloud Run (Google Cloud Platform)</strong>, dans les datacenters de Google limitrophe de l'Union Européenne (Région europe-west2), garantissant une disponibilité permanente sous protocole chiffré TLS/SSL.
                    </p>
                  </div>
                  <div>
                    <h4 className="font-extrabold text-slate-900 mb-1">4. Propriété intellectuelle</h4>
                    <p>
                      Tous les éléments constituant la structure graphique, la mise en page, les codes sources algorithmiques et les bases de données internes du présent outil de simulation sont la propriété exclusive d'EcoScan. Toute réutilisation commerciale ou extraction automatisée des données de comparaison sans accord écrit préalable de l'éditeur est strictement interdite.
                    </p>
                  </div>
                </div>
              )}

              {legalModalType === 'cgu' && (
                <div className="space-y-4 text-justify">
                  <div>
                    <h4 className="font-extrabold text-slate-900 mb-1">1. Objet & Statu Non-Réglementaire d'EcoScan</h4>
                    <p>
                      EcoScan est un outil innovant de pré-diagnostic thermique et carbone basé sur des ratios et coefficients d'impact environnementaux inspirés de la réglementation environnementale RE2020. 
                       Ses résultats sont purement estimatifs et visent exclusivement à orienter la maîtrise d'œuvre immobilière dans ses arbitrages d'éco-conception préliminaire (phase d'esquisse amont).
                    </p>
                  </div>
                  <div>
                    <h4 className="font-extrabold text-slate-900 mb-1">2. Exclusion Totale de Responsabilité Judiciaire</h4>
                    <p>
                      L'éditeur ne garantit pas la stricte conformité réglementaire finale des estimations avec les fiches précises consolidées par les bureaux d'études thermiques. 
                      En conséquence, <strong>l'éditeur exclut expressément toute responsabilité judiciaire, civile ou commerciale</strong> découlant :
                    </p>
                    <ul className="list-disc pl-5 mt-1.5 space-y-1">
                      <li>De l'inexactitude résiduelle des facteurs d'émissions simplifiés ou de la base FDES indicative intégrée ;</li>
                      <li>D'une mauvaise saisie ou interprétation des quantités et coefficients par l'utilisateur du service ;</li>
                      <li>De la non-obtention d'un permis de construire ou du rejet d'une déclaration d'achèvement de travaux RE2020 qui s'appuierait uniquement sur les estimations d'EcoScan sans vérification par un progiciel officiel certifié par le CSTB.</li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-extrabold text-slate-900 mb-1">3. Non-Affiliation Commerciale</h4>
                    <p>
                      EcoScan s'engage à respecter scrupuleusement la liberté du marché. Notre outil est rigoureusement indépendant et ne bénéficie d'aucune exclusivité, sponsorship ou affiliation de marque avec les autres progiciels du secteur (tels que Vizcab ou One Click LCA) ni avec l'association gérant la base nationale de données environnementales.
                    </p>
                  </div>
                </div>
              )}

              {legalModalType === 'rgpd' && (
                <div className="space-y-4">
                  <div>
                    <h4 className="font-extrabold text-slate-900 mb-1">1. Collecte et Étanchéité des Données de Projets</h4>
                    <p>
                      Dans le respect strict du RGPD européen, nous veillons à la parfaite étanchéité de vos données d'analyse :
                    </p>
                    <ul className="list-disc pl-5 mt-1.5 space-y-1">
                      <li><strong>Authentification Professionnelle :</strong> Les connexions authentifiées s'effectuent via l'interface centralisée et sécurisée de Google Firebase Authentication.</li>
                      <li><strong>Isolement Firestore :</strong> Toutes vos fiches projets et simulations carbone de matériaux sont rattachées de manière exclusive à votre identifiant d'utilisateur (`uid`) sécurisé, rendant impossible toute consultation par un tiers.</li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-extrabold text-slate-900 mb-1">2. Objectif du Traitement</h4>
                    <p>Les e-mails et éléments d'impact carbone collectés servent exclusivement à la gestion sécurisée de votre espace personnel, au stockage persistant de votre historique de calculs et à l'édition des rapports PDF.</p>
                  </div>
                  <div>
                    <h4 className="font-extrabold text-slate-900 mb-1">3. Droits d'Accès, de Rectification et de Suppression</h4>
                    <p>
                      Conformément à la réglementation européenne, vous disposez d'un droit permanent d'accès, de modification et d'effacement total de vos données personnelles. Vous pouvez supprimer individuellement vos projets via la corbeille de votre tableau de bord, ou demander l'effacement définitif de votre compte utilisateur en écrivant à : <a href="mailto:rebah.archi@gmail.com" className="text-emerald-700 underline font-semibold">rebah.archi@gmail.com</a>.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Footer buttons */}
            <div className="bg-slate-50 border-t border-slate-100 p-4 shrink-0 flex justify-end">
              <button
                type="button"
                onClick={() => setLegalModalType(null)}
                className="cursor-pointer bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs py-2 px-5 rounded-xl transition-all shadow-md"
              >
                J'ai compris ✅
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
