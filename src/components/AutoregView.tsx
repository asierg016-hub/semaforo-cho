import { useMemo, useRef, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Download,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  TrendingDown,
  TrendingUp,
  Upload,
  Utensils,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  analyzeAutoregulation,
  FEELING_META,
  type CheckInEntry,
  type EnergyFeeling,
} from '../engine/autoregulation';
import { type UserProfile } from '../engine/periodization';
import { usePwaInstall } from '../hooks/usePwaInstall';

interface AutoregViewProps {
  profile: UserProfile;
  entries: CheckInEntry[];
  onAddOrUpdateEntry: (entry: CheckInEntry) => void;
  onDeleteEntry: (id: string) => void;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => { ok: boolean; message: string };
  offlineReady: boolean;
}

const FEELINGS: EnergyFeeling[] = ['low', 'good', 'heavy'];
const ADJUSTMENT_STEPS = [-1, -0.5, 0, 0.5, 1];

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function fmt(n: number): string {
  return n.toString().replace('.', ',');
}

function formatAdjustmentGrams(blocks: number, blockGrams = 30): string {
  const grams = Math.round(blocks * blockGrams);
  if (grams > 0) return `+${grams} g`;
  if (grams < 0) return `−${Math.abs(grams)} g`;
  return '0 g';
}

export function AutoregView({
  profile,
  entries,
  onAddOrUpdateEntry,
  onDeleteEntry,
  onUpdateProfile,
  onExportBackup,
  onImportBackup,
  offlineReady,
}: AutoregViewProps) {
  const [date, setDate] = useState<string>(todayIso);
  const [weightInput, setWeightInput] = useState<string>(() => profile.weightKg.toFixed(1));
  const [feeling, setFeeling] = useState<EnergyFeeling>('good');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const { canInstall, isStandalone, isOnline, promptInstall } = usePwaInstall();

  const report = useMemo(
    () => analyzeAutoregulation(entries, profile.masterAdjustmentBlocks, profile.blockGrams),
    [entries, profile.masterAdjustmentBlocks, profile.blockGrams]
  );

  const sortedRecent = useMemo(
    () => [...entries].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 10),
    [entries]
  );

  const proteinDailyGrams = Math.round(profile.weightKg * 1.9);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(weightInput.replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed < 40 || parsed > 160) return;
    onAddOrUpdateEntry({
      id: date,
      date,
      weightKg: Number(parsed.toFixed(1)),
      feeling,
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = onImportBackup(text);
    setImportFeedback(res.message);
    e.target.value = '';
  };

  const statusAccent =
    report.status === 'increase'
      ? 'accent-amber'
      : report.status === 'decrease'
        ? 'accent-red'
        : report.status === 'stable'
          ? 'accent-green'
          : '';

  return (
    <div className="autoreg-layout">
      <div className="view-stack">
        {/* Diagnóstico del ajuste quincenal */}
        <section className={`hero-card ${statusAccent}`}>
          <div className="hero-top">
            <div>
              <span className="hero-eyebrow">Ajuste quincenal · Orientación</span>
              <h2 className="hero-title">{report.headline}</h2>
            </div>
            <span className="pill-tag tag-optional">
              Ajuste: {formatAdjustmentGrams(profile.masterAdjustmentBlocks, profile.blockGrams)}/día
            </span>
          </div>

          <p className="autoreg-detail">{report.detail}</p>

          {report.recentAvgKg !== null && (
            <div className="autoreg-stats">
              <div className="macro-chip">
                <span className="macro-chip-label">Media últimos 7 d</span>
                <span className="macro-chip-value">{fmt(report.recentAvgKg)} kg</span>
                <span className="macro-chip-sub">{report.recentCount} registros</span>
              </div>
              <div className="macro-chip">
                <span className="macro-chip-label">Tendencia semanal</span>
                <span className="macro-chip-value trend-val">
                  {report.weeklyDeltaKg !== null ? (
                    <>
                      {report.weeklyDeltaKg < 0 ? (
                        <TrendingDown size={14} className="icon-amber" />
                      ) : report.weeklyDeltaKg > 0 ? (
                        <TrendingUp size={14} className="icon-sky" />
                      ) : null}
                      {report.weeklyDeltaKg > 0 ? '+' : ''}
                      {fmt(report.weeklyDeltaKg)} kg
                    </>
                  ) : (
                    'Pendiente'
                  )}
                </span>
                <span className="macro-chip-sub">
                  {report.prevAvgKg !== null
                    ? `Semana previa: ${fmt(report.prevAvgKg)} kg`
                    : 'Falta semana previa'}
                </span>
              </div>
            </div>
          )}

          {report.shouldChange && (
            <button
              type="button"
              className="primary-action-btn"
              onClick={() =>
                onUpdateProfile({ masterAdjustmentBlocks: report.recommendedAdjustment })
              }
            >
              <Activity size={16} />
              <span>
                Aplicar ajuste orientativo (
                {formatAdjustmentGrams(report.recommendedAdjustment, profile.blockGrams)}/día)
              </span>
            </button>
          )}
        </section>

        {/* Formulario rápido de registro */}
        <form className="calibration-card" onSubmit={handleSubmit}>
          <div className="calibration-header">
            <Activity size={15} />
            <h3>Registrar pesaje y sensaciones</h3>
          </div>

          <div className="checkin-inputs">
            <label className="field-group">
              <span className="cal-sub">Fecha</span>
              <input
                type="date"
                className="note-input"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </label>
            <label className="field-group">
              <span className="cal-sub">Peso en ayunas (kg)</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                min="40"
                max="160"
                className="note-input"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                required
              />
            </label>
          </div>

          <div className="field-group">
            <span className="cal-sub">¿Cómo respondiste en tus sesiones?</span>
            <div className="feeling-grid">
              {FEELINGS.map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`feeling-btn feeling-${f} ${feeling === f ? 'is-selected' : ''}`}
                  onClick={() => setFeeling(f)}
                >
                  <strong>{FEELING_META[f].label}</strong>
                </button>
              ))}
            </div>
          </div>

          <button type="submit" className="secondary-action-btn">
            Guardar registro
          </button>
        </form>

        {/* Histórico reciente */}
        {sortedRecent.length > 0 && (
          <section className="calibration-card">
            <div className="section-header" style={{ marginBottom: 0 }}>
              <h3>Últimos registros ({entries.length})</h3>
              <span className="section-meta">3–4 mañanas/semana</span>
            </div>
            <div className="history-list">
              {sortedRecent.map((item) => (
                <div key={item.id} className="history-row">
                  <span className="history-date">{item.date}</span>
                  <strong>{fmt(item.weightKg)} kg</strong>
                  <span className={`pill-tag history-tag-${item.feeling}`}>
                    {FEELING_META[item.feeling]?.shortLabel ?? item.feeling}
                  </span>
                  <button
                    type="button"
                    className="history-del"
                    onClick={() => onDeleteEntry(item.id)}
                    aria-label={`Borrar registro ${item.date}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <div className="view-stack">
        {/* Calibración manual (decisión final siempre del usuario) */}
        <section className="calibration-card">
          <div className="calibration-header">
            <SlidersHorizontal size={15} />
            <h3>Tu peso y ajuste manual</h3>
          </div>

          <div className="calibration-row">
            <div>
              <span className="cal-label">Peso de referencia</span>
              <span className="cal-sub">Escala la pauta diaria y la proteína (~1,9 g/kg)</span>
            </div>
            <div className="stepper">
              <button
                type="button"
                onClick={() => onUpdateProfile({ weightKg: Math.max(45, profile.weightKg - 1) })}
                aria-label="Restar 1 kg"
              >
                −
              </button>
              <span>{profile.weightKg} kg</span>
              <button
                type="button"
                onClick={() => onUpdateProfile({ weightKg: Math.min(130, profile.weightKg + 1) })}
                aria-label="Sumar 1 kg"
              >
                +
              </button>
            </div>
          </div>

          <div className="calibration-row vertical">
            <div>
              <span className="cal-label">Ajuste diario orientativo (g CHO/día)</span>
              <span className="cal-sub">
                Tú decides cuándo moverlo según tu tendencia de 2 semanas y tus sensaciones
              </span>
            </div>
            <div className="segmented-control">
              {ADJUSTMENT_STEPS.map((step) => (
                <button
                  key={step}
                  type="button"
                  className={profile.masterAdjustmentBlocks === step ? 'is-selected' : ''}
                  onClick={() => onUpdateProfile({ masterAdjustmentBlocks: step })}
                >
                  {formatAdjustmentGrams(step, profile.blockGrams)}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Pautas generales de proteína y grasas */}
        <section className="calibration-card">
          <div className="calibration-header">
            <Utensils size={15} />
            <h3>Pautas generales de proteína y grasas</h3>
          </div>

          <div className="macro-guideline-box">
            <span className="cal-label">Proteína diaria constante: ~{proteinDailyGrams} g/día</span>
            <span className="cal-sub">
              Aprox. 1,9 g/kg repartidos en 3 comidas principales de 40–50 g (carne, pescado,
              huevos, lácteos o legumbres).
            </span>
          </div>

          <div className="fat-guidelines-list">
            <div className="fat-guide-row">
              <span className="dot dot-green" />
              <div>
                <strong>Carga baja:</strong> grasas más generosas (3–4 raciones: aceite de oliva,
                frutos secos, aguacate, huevos o pescado azul) para mantener la saciedad.
              </div>
            </div>
            <div className="fat-guide-row">
              <span className="dot dot-amber" />
              <div>
                <strong>Carga media:</strong> grasas moderadas (2–3 raciones: aceite habitual de
                cocinado y un acompañamiento ligero).
              </div>
            </div>
            <div className="fat-guide-row">
              <span className="dot dot-red" />
              <div>
                <strong>Carga alta:</strong> grasas más contenidas (1–2 raciones) para digerir con
                comodidad los carbohidratos y mantener el peso estable.
              </div>
            </div>
          </div>
        </section>

        {/* Instalación móvil y uso sin conexión */}
        <section className="calibration-card">
          <div className="calibration-header">
            <Smartphone size={15} />
            <h3>Instalación en el móvil</h3>
          </div>

          <div className="pwa-status-row">
            <span className={`pill-tag ${isOnline ? 'tag-ok' : 'tag-streak'}`}>
              {isOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
              {isOnline ? 'Con conexión' : 'Sin conexión'}
            </span>
            {offlineReady && (
              <span className="pill-tag tag-ok">
                <CheckCircle2 size={12} /> Lista sin cobertura
              </span>
            )}
            {isStandalone && <span className="pill-tag tag-lowfiber">Instalada en inicio</span>}
          </div>

          {canInstall && (
            <button
              type="button"
              className="primary-action-btn"
              onClick={() => void promptInstall()}
            >
              <Download size={16} />
              <span>Instalar Semáforo CHO en este dispositivo</span>
            </button>
          )}

          {!isStandalone && (
            <div className="pwa-guide">
              <p>
                <strong>iPhone (Safari):</strong> abre el menú <em>Compartir</em> →{' '}
                <strong>«Añadir a pantalla de inicio»</strong>.
              </p>
              <p>
                <strong>Android (Chrome):</strong> menú <strong>⋮</strong> →{' '}
                <strong>«Instalar aplicación»</strong>.
              </p>
            </div>
          )}
        </section>

        {/* Copia de seguridad JSON */}
        <section className="calibration-card">
          <div className="calibration-header">
            <Download size={15} />
            <h3>Copia de seguridad</h3>
          </div>
          <span className="cal-sub">
            Tus datos se guardan en este dispositivo. Exporta un archivo JSON si cambias de móvil.
          </span>
          <div className="backup-row">
            <button type="button" className="secondary-action-btn" onClick={onExportBackup}>
              <Download size={14} /> Exportar JSON
            </button>
            <button
              type="button"
              className="secondary-action-btn"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={14} /> Importar JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              style={{ display: 'none' }}
              onChange={(e) => void handleFileChange(e)}
            />
          </div>
          {importFeedback && <p className="food-note">{importFeedback}</p>}
        </section>
      </div>
    </div>
  );
}
