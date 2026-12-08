import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  ListChecks,
  Mic,
  Plus,
  Sprout,
} from 'lucide-react';
import { classifyGuidedWizardReport, MOGI_COORDS } from './utils/agronomy';
import type { FieldReport, Microarea, MicroareaStatus, TreatmentEfficiency } from './types';
import {
  inicializarDadosDemo,
  resetDemoData,
  saveDemoMicroareas,
  saveDemoReports,
} from './utils/demoData';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AudioRecordings } from './components/AudioRecordings';
import { WeatherSection } from './components/WeatherSection';
import { FieldVoiceSection } from './components/FieldVoiceSection';
import {
  MicroareasPanel,
  PriorityKpiGrid,
  PriorityQueuePanel,
} from './components/PriorityDashboard';
import { SeasonalityReport } from './components/SeasonalityReport';

type WorkspaceTab = 'prioridades' | 'microareas' | 'sazonalidade' | 'audios';

function GestaoVerdeContent() {
  const [initialData] = useState(inicializarDadosDemo);
  const [microareas, setMicroareas] = useState<Microarea[]>(initialData.microareas);
  const [reports, setReports] = useState<FieldReport[]>(initialData.reports);
  const loadingData = false;
  const [dataError, setDataError] = useState<string | null>(null);

  const [selectedMicroareaId, setSelectedMicroareaId] = useState(
    initialData.microareas[0]?.id || ''
  );
  const [activeCoords, setActiveCoords] = useState(MOGI_COORDS);
  const [gpsLoading, setGpsLoading] = useState(false);

  const [showNewAreaForm, setShowNewAreaForm] = useState(false);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('prioridades');
  const [areaStatusFilter, setAreaStatusFilter] = useState<'todas' | MicroareaStatus>('todas');

  const openReportsCount = useMemo(
    () => reports.filter((r) => !r.resolved).length,
    [reports]
  );

  useEffect(() => {
    try {
      saveDemoMicroareas(microareas);
      saveDemoReports(reports);
      setDataError(null);
    } catch (err) {
      setDataError(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar os dados neste navegador.'
      );
    }
  }, [microareas, reports]);

  const handleCaptureGps = useCallback(async (): Promise<{
    latitude: number;
    longitude: number;
  } | null> => {
    if (!navigator.geolocation) {
      return null;
    }

    setGpsLoading(true);
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = {
            latitude: Number(pos.coords.latitude.toFixed(6)),
            longitude: Number(pos.coords.longitude.toFixed(6)),
          };
          setActiveCoords({
            ...coords,
            label: 'GPS Atual da Propriedade',
          });
          setGpsLoading(false);
          resolve(coords);
        },
        () => {
          setGpsLoading(false);
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
      );
    });
  }, []);

  const handleSaveReport = useCallback(
    async (payload: {
      microarea: Microarea;
      transcript: string;
      pestProblem: string;
      pestCount: string;
      currentTreatment: string;
      treatmentEfficiency: TreatmentEfficiency;
      recommendedSolution: string;
      latitude: number;
      longitude: number;
    }) => {
      const classification = classifyGuidedWizardReport({
        pestProblem: payload.pestProblem,
        pestCount: payload.pestCount,
        currentTreatment: payload.currentTreatment,
        treatmentEfficiency: payload.treatmentEfficiency,
      });

      const now = Date.now();
      const report: FieldReport = {
        id: crypto.randomUUID(),
        ownerId: 'local',
        microareaId: payload.microarea.id,
        microareaName: payload.microarea.name,
        crop: payload.microarea.crop,
        transcript: payload.transcript.trim().slice(0, 1000),
        pestProblem: payload.pestProblem.trim().slice(0, 160),
        pestCount: payload.pestCount.trim().slice(0, 120),
        currentTreatment: payload.currentTreatment.trim().slice(0, 200),
        treatmentEfficiency: payload.treatmentEfficiency,
        recommendedSolution: payload.recommendedSolution.trim().slice(0, 240),
        severity: classification.severity,
        category: classification.category,
        detectedKeywords: classification.detectedKeywords,
        latitude: payload.latitude,
        longitude: payload.longitude,
        resolved: false,
        seasonMonth: new Date(now).toISOString().slice(0, 7),
        createdAtMs: now,
        updatedAtMs: now,
      };

      setReports((current) => [report, ...current]);
      setMicroareas((current) =>
        current.map((area) =>
          area.id === payload.microarea.id
            ? {
                ...area,
                status:
                  classification.severity === 'urgente'
                    ? 'critico'
                    : classification.severity === 'media'
                      ? 'atencao'
                      : 'saudavel',
                lastSeverity: classification.severity,
                lastReportSummary: report.transcript,
                latitude: payload.latitude,
                longitude: payload.longitude,
                updatedAtMs: now,
              }
            : area
        )
      );
    },
    []
  );

  const handleCreateMicroarea = useCallback(
    async (payload: {
      name: string;
      crop: string;
      sector: string;
      latitude: number;
      longitude: number;
    }) => {
      if (payload.name.trim().length < 2 || payload.crop.trim().length < 2) {
        throw new Error('Preencha o nome da microárea e a cultura (mínimo 2 caracteres).');
      }
      const id = crypto.randomUUID();
      const now = Date.now();
      setMicroareas((current) => [
        ...current,
        {
          id,
          ownerId: 'local',
          name: payload.name.trim().slice(0, 80),
          crop: payload.crop.trim().slice(0, 50),
          sector: payload.sector.trim().slice(0, 40),
          status: 'saudavel',
          latitude: payload.latitude,
          longitude: payload.longitude,
          lastReportSummary: 'Microárea cadastrada e pronta para monitoramento.',
          lastSeverity: 'nenhuma',
          createdAtMs: now,
          updatedAtMs: now,
        },
      ]);
      return id;
    },
    []
  );

  const handleSeedStarters = useCallback(async () => {
    const starterData = resetDemoData();
    setMicroareas(starterData.microareas);
    setReports(starterData.reports);
    setSelectedMicroareaId(starterData.microareas[0]?.id || '');
  }, []);

  const handleResolveReport = useCallback(
    async (report: FieldReport) => {
      const now = Date.now();
      setReports((current) =>
        current.map((item) =>
          item.id === report.id ? { ...item, resolved: true, updatedAtMs: now } : item
        )
      );
      const hasRemaining = reports.some(
        (item) =>
          !item.resolved &&
          item.id !== report.id &&
          item.microareaId === report.microareaId
      );
      if (!hasRemaining) {
        setMicroareas((current) =>
          current.map((area) =>
            area.id === report.microareaId
              ? { ...area, status: 'saudavel', lastSeverity: 'nenhuma', updatedAtMs: now }
              : area
          )
        );
      }
    },
    [reports]
  );

  const scrollToElement = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectMicroareaAndScroll = useCallback((microareaId: string) => {
    setSelectedMicroareaId(microareaId);
    scrollToElement('campo');
  }, []);

  const handleKpiFilterClick = useCallback((status: 'todas' | MicroareaStatus) => {
    setAreaStatusFilter(status);
    setActiveTab('microareas');
    scrollToElement('painel-abas');
  }, []);

  return (
    <div className="min-h-dvh w-full overflow-x-hidden bg-[#F4F8F5] text-slate-900 pb-8">
      {/* 1. Cabeçalho Fixo (Navbar Minimalista com Foto e Nome do Produtor) */}
      <header className="sticky top-0 z-30 h-14 w-full bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="w-full max-w-5xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <a
              href="#clima"
              className="text-base sm:text-lg font-bold font-display tracking-tight text-emerald-900 whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <Sprout className="w-5 h-5 text-emerald-700 shrink-0" />
              <span>Gestão Verde</span>
            </a>
            <span className="hidden sm:inline text-xs text-slate-400" aria-hidden="true">
              ·
            </span>
            <span className="hidden sm:inline text-xs font-medium text-slate-500 truncate">
              Alto Tietê
            </span>
          </div>

          <div className="shrink-0 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
            Armazenamento local
          </div>
        </div>
      </header>

      <main className="w-full max-w-5xl mx-auto px-3 sm:px-6 pt-3.5 sm:pt-5 space-y-3.5 sm:space-y-4">
        {dataError && (
          <div
            role="alert"
            className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-900"
          >
            {dataError}
          </div>
        )}

        {/* 2. Seção de Clima Compacta no Topo (Card Unificado) */}
        <WeatherSection
          activeCoords={activeCoords}
          onUseCurrentGps={handleCaptureGps}
          gpsLoading={gpsLoading}
        />

        {/* 3. Guia Rápido de Atalhos (grid-cols-2 no celular) */}
        <nav
          aria-label="Atalhos rápidos"
          className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5"
        >
          <button
            type="button"
            onClick={() => {
              setShowNewAreaForm(false);
              scrollToElement('campo');
            }}
            className="min-h-[48px] px-3 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-2xl shadow-sm text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Mic className="w-4 h-4 shrink-0" />
            <span>Relato por Voz</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('prioridades');
              scrollToElement('painel-abas');
            }}
            className={`min-h-[48px] px-3 py-2.5 rounded-2xl shadow-sm border text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === 'prioridades'
                ? 'bg-emerald-50 border-emerald-600 text-emerald-950'
                : 'bg-white border-slate-200/80 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>Prioridades ({openReportsCount})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('sazonalidade');
              scrollToElement('painel-abas');
            }}
            className={`min-h-[48px] px-3 py-2.5 rounded-2xl shadow-sm border text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === 'sazonalidade'
                ? 'bg-emerald-50 border-emerald-600 text-emerald-950'
                : 'bg-white border-slate-200/80 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <BarChart3 className="w-4 h-4 shrink-0 text-emerald-700" />
            <span>Relatórios</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowNewAreaForm(true);
              scrollToElement('campo');
            }}
            className="min-h-[48px] px-3 py-2.5 bg-white hover:bg-emerald-50 border border-slate-200/80 rounded-2xl shadow-sm text-sm font-semibold text-emerald-900 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0 text-emerald-700" />
            <span>Nova Microárea</span>
          </button>
        </nav>

        {/* 4. Módulo de Campo Destacado (O Coração do App) */}
        <FieldVoiceSection
          microareas={microareas}
          selectedMicroareaId={selectedMicroareaId}
          onSelectMicroarea={setSelectedMicroareaId}
          activeCoords={activeCoords}
          onCaptureGps={handleCaptureGps}
          gpsLoading={gpsLoading}
          showNewForm={showNewAreaForm}
          onToggleNewForm={setShowNewAreaForm}
          onSaveReport={handleSaveReport}
          onCreateMicroarea={handleCreateMicroarea}
          onSeedStarters={handleSeedStarters}
        />

        {/* 5. Dashboard de Indicadores em Grid Compacto (4 Cards) */}
        <PriorityKpiGrid
          microareas={microareas}
          activeStatusFilter={activeTab === 'microareas' ? areaStatusFilter : 'todas'}
          onSelectStatusFilter={handleKpiFilterClick}
        />

        {/* 6. Fila de Prioridades e Abas Ocultas/Alternáveis */}
        <section
          id="painel-abas"
          aria-label="Painel de prioridades, microáreas e relatórios"
          className="scroll-mt-16 bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden"
        >
          {/* Barra de Abas Limpa e Responsiva */}
          <div className="p-3.5 sm:px-5 sm:py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div role="tablist" aria-label="Visualizações do painel" className="grid grid-cols-4 sm:flex sm:flex-wrap items-center gap-1 sm:gap-1.5">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'prioridades'}
                onClick={() => setActiveTab('prioridades')}
                className={`min-h-[42px] px-1.5 sm:px-3.5 py-1.5 text-[11px] sm:text-sm font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap min-w-0 ${
                  activeTab === 'prioridades'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
                }`}
              >
                <ListChecks className="w-4 h-4 shrink-0 hidden sm:inline" />
                <span className="truncate">Prioridades ({openReportsCount})</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'microareas'}
                onClick={() => setActiveTab('microareas')}
                className={`min-h-[42px] px-1.5 sm:px-3.5 py-1.5 text-[11px] sm:text-sm font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap min-w-0 ${
                  activeTab === 'microareas'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
                }`}
              >
                <Sprout className="w-4 h-4 shrink-0 hidden sm:inline" />
                <span className="truncate">Locais ({microareas.length})</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'sazonalidade'}
                onClick={() => setActiveTab('sazonalidade')}
                className={`min-h-[42px] px-1.5 sm:px-3.5 py-1.5 text-[11px] sm:text-sm font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap min-w-0 ${
                  activeTab === 'sazonalidade'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
                }`}
              >
                <BarChart3 className="w-4 h-4 shrink-0 hidden sm:inline" />
                <span className="truncate">Relatórios</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'audios'}
                onClick={() => setActiveTab('audios')}
                className={`min-h-[42px] px-1.5 sm:px-3.5 py-1.5 text-[11px] sm:text-sm font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap min-w-0 ${
                  activeTab === 'audios'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
                }`}
              >
                <Mic className="w-4 h-4 shrink-0 hidden sm:inline" />
                <span className="truncate">Áudios</span>
              </button>
            </div>

            <span className="text-[11px] text-slate-500">Dados salvos neste navegador</span>
          </div>

          <div className="p-4 sm:p-5">
            {activeTab === 'prioridades' && (
              <PriorityQueuePanel
                loadingData={loadingData}
                reports={reports}
                onResolveReport={handleResolveReport}
              />
            )}

            {activeTab === 'microareas' && (
              <MicroareasPanel
                microareas={microareas}
                selectedMicroareaId={selectedMicroareaId}
                statusFilter={areaStatusFilter}
                onChangeFilter={setAreaStatusFilter}
                onSelectMicroareaForReport={handleSelectMicroareaAndScroll}
              />
            )}

            {activeTab === 'sazonalidade' && (
              <SeasonalityReport reports={reports} />
            )}

            {activeTab === 'audios' && <AudioRecordings />}
          </div>
        </section>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <GestaoVerdeContent />
    </ErrorBoundary>
  );
}
