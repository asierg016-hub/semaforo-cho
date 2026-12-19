import { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Clock, Info, Moon, Pencil, Sun, Zap } from 'lucide-react';
import {
  getNextMealIdForNow,
  SESSION_LEVEL_META,
  TIME_SLOT_META,
  TRAFFIC_LOAD_LABEL,
  type AfternoonOverride,
  type DayPlan,
  type MealTarget,
  type PreDiffDisposition,
  type PreWorkoutOverride,
  type WeekPlan,
} from '../engine/periodization';

interface TodayViewProps {
  weekPlan: WeekPlan;
  selectedDayIndex: number;
  currentDayIndex: number;
  onSelectDay: (idx: number) => void;
  onOpenMealInFoods: (meal: MealTarget, day: DayPlan) => void;
  onChangePreWorkout: (dayIndex: number, override: PreWorkoutOverride | undefined) => void;
  onChangeAfternoon: (dayIndex: number, override: AfternoonOverride | undefined) => void;
}

function getQuickPreGrams(suggested: number): number[] {
  const values = [0];
  for (let g = 15; g < suggested; g += 15) {
    values.push(g);
  }
  values.push(suggested);
  return values;
}

function getQuickAfternoonGrams(suggested: number, maxGrams: number): number[] {
  const upper = Math.min(maxGrams, Math.max(60, suggested + 30));
  const set = new Set<number>([0, suggested]);
  for (let g = 15; g <= upper; g += 15) {
    set.add(g);
  }
  return Array.from(set)
    .filter((g) => g >= 0 && g <= maxGrams)
    .sort((a, b) => a - b);
}

export function TodayView({
  weekPlan,
  selectedDayIndex,
  currentDayIndex,
  onSelectDay,
  onOpenMealInFoods,
  onChangePreWorkout,
  onChangeAfternoon,
}: TodayViewProps) {
  const day: DayPlan = weekPlan.days[selectedDayIndex];
  const levelMeta = SESSION_LEVEL_META[day.today.level];
  const isViewingCurrentDay = selectedDayIndex === currentDayIndex;

  const [isEditingPre, setIsEditingPre] = useState(false);
  const [isEditingAfternoon, setIsEditingAfternoon] = useState(false);

  // Cerrar el editor automáticamente al cambiar de día
  useEffect(() => {
    setIsEditingPre(false);
    setIsEditingAfternoon(false);
  }, [selectedDayIndex]);

  const nextMealId = useMemo(() => {
    if (!isViewingCurrentDay) return null;
    const now = new Date();
    const hourFloat = now.getHours() + now.getMinutes() / 60;
    return getNextMealIdForNow(day, hourFloat);
  }, [day, isViewingCurrentDay]);

  const maxWeekGrams = useMemo(
    () => Math.max(...weekPlan.days.map((d) => d.totalGrams), 1),
    [weekPlan.days]
  );

  const pre = day.preWorkout;
  const quickPreValues = useMemo(
    () => (pre.available ? getQuickPreGrams(pre.suggestedGrams) : []),
    [pre.available, pre.suggestedGrams]
  );

  const afternoon = day.afternoon;
  const quickAfternoonValues = useMemo(
    () =>
      afternoon.available
        ? getQuickAfternoonGrams(afternoon.suggestedGrams, afternoon.maxGrams)
        : [],
    [afternoon.available, afternoon.suggestedGrams, afternoon.maxGrams]
  );

  const handleSelectPreGrams = (grams: number, autoCloseIfFull = false) => {
    const clamped = Math.max(0, Math.min(pre.suggestedGrams, Math.round(grams)));
    if (clamped >= pre.suggestedGrams) {
      onChangePreWorkout(day.dayIndex, undefined);
      if (autoCloseIfFull) setIsEditingPre(false);
      return;
    }
    onChangePreWorkout(day.dayIndex, {
      takenGrams: clamped,
      disposition: pre.disposition,
    });
  };

  const handleSelectDisposition = (disposition: PreDiffDisposition) => {
    onChangePreWorkout(day.dayIndex, {
      takenGrams: pre.takenGrams,
      disposition,
    });
    setIsEditingPre(false);
  };

  const handleSelectAfternoonQuickGrams = (grams: number) => {
    if (grams === afternoon.suggestedGrams) {
      onChangeAfternoon(day.dayIndex, undefined);
      setIsEditingAfternoon(false);
      return;
    }
    const clamped = Math.max(0, Math.min(afternoon.maxGrams, Math.round(grams)));
    onChangeAfternoon(day.dayIndex, { takenGrams: clamped });
  };

  return (
    <div className="today-layout">
      <div className="view-stack today-main-col">
        {/* Franja semanal con leyenda clara Día vs Cena */}
        <div className="strip-block">
          <div className="strip-legend" aria-hidden="true">
            <span className="legend-item">
              <span className="legend-dot-sample" /> Día
            </span>
            <span className="legend-item">
              <Moon size={11} /> Cena (si cambia)
            </span>
            <span className="legend-unit">Cifras en g CHO</span>
          </div>

          <div className="day-strip" role="tablist" aria-label="Días de la semana">
            {weekPlan.days.map((d) => {
              const active = d.dayIndex === selectedDayIndex;
              const isToday = d.dayIndex === currentDayIndex;
              return (
                <button
                  key={d.dayIndex}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`day-pill ${active ? 'is-active' : ''} ${isToday ? 'is-today' : ''}`}
                  onClick={() => onSelectDay(d.dayIndex)}
                >
                  <span className="day-pill-name">{d.shortLabel}</span>
                  <span className="day-pill-dots">
                    <span
                      className={`dot dot-${d.dayColor}`}
                      title={`Día: ${TRAFFIC_LOAD_LABEL[d.dayColor]}`}
                    />
                    {d.dinnerDiffersFromDay && (
                      <span
                        className={`dinner-indicator dinner-ind-${d.dinnerColor}`}
                        title={`Cena: ${TRAFFIC_LOAD_LABEL[d.dinnerColor]}`}
                      >
                        <Moon size={9} />
                      </span>
                    )}
                  </span>
                  <span className="day-pill-grams">{d.totalGrams}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Resumen principal del día */}
        <section className={`hero-card accent-${day.dayColor}`}>
          <div className="hero-top">
            <div>
              <div className="hero-eyebrow">
                <span>{day.label}</span>
                {isViewingCurrentDay && <span className="today-chip">Hoy</span>}
                {day.today.level !== 'green' && (
                  <>
                    <span className="sep">·</span>
                    <span>{TIME_SLOT_META[day.today.timeSlot].shortLabel}</span>
                  </>
                )}
              </div>
              <h2 className="hero-title">{day.today.note || levelMeta.name}</h2>
            </div>

            <div className="dual-badges">
              <span className={`traffic-badge badge-${day.dayColor}`}>
                <Sun size={13} />
                <span>{TRAFFIC_LOAD_LABEL[day.dayColor]}</span>
              </span>
              {day.dinnerDiffersFromDay && (
                <span className={`traffic-badge badge-${day.dinnerColor}`}>
                  <Moon size={13} />
                  <span>Cena · {TRAFFIC_LOAD_LABEL[day.dinnerColor].replace('Carga ', '')}</span>
                </span>
              )}
            </div>
          </div>

          <div className="hero-metrics">
            <div className="hero-main-metric">
              <span className="metric-big">{day.totalGrams} g</span>
              <span className="metric-unit">CHO previstos</span>
            </div>
            <div className="hero-sub-metrics">
              <span>{day.gramsPerKg.toString().replace('.', ',')} g/kg</span>
            </div>
          </div>
        </section>

        {/* Reparto por comidas inmediatamente después del resumen */}
        <section className="meals-section">
          <div className="section-header">
            <h3>
              Reparto de {isViewingCurrentDay ? 'hoy' : day.label.toLowerCase()} (
              {day.activeMeals.length} {day.activeMeals.length === 1 ? 'toma' : 'tomas'})
            </h3>
            <span className="section-meta">Toca una comida para montarla</span>
          </div>

          {/* Control compacto de preentreno en todas las sesiones que lo incluyan */}
          {pre.available && !isEditingPre && (
            <div className={`pre-compact-bar ${pre.isCustomized ? 'is-customized' : ''}`}>
              <span className="pre-compact-text">{pre.summaryText}</span>
              <button
                type="button"
                className="pre-edit-btn"
                onClick={() => setIsEditingPre(true)}
              >
                <Pencil size={12} />
                <span>Editar</span>
              </button>
            </div>
          )}

          {pre.available && isEditingPre && (
            <div className="optional-pre-card" aria-label="Ajustar preentreno">
              <div className="pre-editor-head">
                <div>
                  <span className="cal-label">
                    Preentreno (sugerido: {pre.suggestedGrams} g)
                  </span>
                  <span className="cal-sub">
                    Elige 0 g, la sugerencia o una cantidad intermedia
                  </span>
                </div>
                <button
                  type="button"
                  className="pre-done-btn"
                  onClick={() => setIsEditingPre(false)}
                >
                  Listo
                </button>
              </div>

              <div className="pre-grams-row">
                <div className="pre-quick-pills">
                  {quickPreValues.map((g) => (
                    <button
                      key={g}
                      type="button"
                      className={`fasting-opt-btn ${pre.takenGrams === g ? 'is-selected' : ''}`}
                      onClick={() => handleSelectPreGrams(g, g === pre.suggestedGrams)}
                    >
                      {g === 0 ? '0 g (ayunas)' : g === pre.suggestedGrams ? `${g} g (sug.)` : `${g} g`}
                    </button>
                  ))}
                </div>

                <label className="pre-custom-input-wrap">
                  <span className="cal-sub">Otra cantidad:</span>
                  <div className="pre-number-box">
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      max={pre.suggestedGrams}
                      value={pre.takenGrams}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (raw === '') {
                          handleSelectPreGrams(0, false);
                          return;
                        }
                        handleSelectPreGrams(Number(raw), false);
                      }}
                      aria-label="Gramos de carbohidratos de preentreno"
                    />
                    <span>g</span>
                  </div>
                </label>
              </div>

              {pre.diffGrams > 0 && (
                <div className="pre-diff-block">
                  <span className="cal-sub">
                    Faltan {pre.diffGrams} g respecto a la sugerencia. ¿Qué prefieres hacer?
                  </span>
                  <div
                    className="fasting-options-grid"
                    role="group"
                    aria-label="Destino de la diferencia del preentreno"
                  >
                    <button
                      type="button"
                      className={`fasting-opt-btn ${
                        pre.disposition === 'discount' ? 'is-selected' : ''
                      }`}
                      onClick={() => handleSelectDisposition('discount')}
                    >
                      Descontar (−{pre.diffGrams} g)
                    </button>
                    <button
                      type="button"
                      className={`fasting-opt-btn ${
                        pre.disposition === 'move_post' ? 'is-selected' : ''
                      }`}
                      onClick={() => handleSelectDisposition('move_post')}
                    >
                      Pasar al desayuno
                    </button>
                    <button
                      type="button"
                      className={`fasting-opt-btn ${
                        pre.disposition === 'move_lunch' ? 'is-selected' : ''
                      }`}
                      onClick={() => handleSelectDisposition('move_lunch')}
                    >
                      Pasar a la comida
                    </button>
                    <button
                      type="button"
                      className={`fasting-opt-btn ${
                        pre.disposition === 'move_dinner' ? 'is-selected' : ''
                      }`}
                      onClick={() => handleSelectDisposition('move_dinner')}
                    >
                      Pasar a la cena
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Control compacto de merienda cuando está activa o visible */}
          {afternoon.available && !isEditingAfternoon && (
            <div className={`pre-compact-bar ${afternoon.isCustomized ? 'is-customized' : ''}`}>
              <span className="pre-compact-text">{afternoon.summaryText}</span>
              <button
                type="button"
                className="pre-edit-btn"
                onClick={() => setIsEditingAfternoon(true)}
              >
                <Pencil size={12} />
                <span>Editar</span>
              </button>
            </div>
          )}

          {afternoon.available && isEditingAfternoon && (
            <div className="optional-pre-card" aria-label="Ajustar merienda">
              <div className="pre-editor-head">
                <div>
                  <span className="cal-label">
                    Merienda (sugerido: {afternoon.suggestedGrams} g)
                  </span>
                  <span className="cal-sub">
                    Elige los gramos de CHO; el resto se reparte entre comida y cena
                  </span>
                </div>
                <button
                  type="button"
                  className="pre-done-btn"
                  onClick={() => setIsEditingAfternoon(false)}
                >
                  Listo
                </button>
              </div>

              <div className="pre-grams-row">
                <div className="pre-quick-pills">
                  {quickAfternoonValues.map((g) => {
                    const isSuggested = g === afternoon.suggestedGrams;
                    const isSelected =
                      afternoon.customGrams === null ? isSuggested : afternoon.takenGrams === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        className={`fasting-opt-btn ${isSelected ? 'is-selected' : ''}`}
                        onClick={() => handleSelectAfternoonQuickGrams(g)}
                      >
                        {isSuggested ? `${g} g (sug.)` : `${g} g`}
                      </button>
                    );
                  })}
                </div>

                <label className="pre-custom-input-wrap">
                  <span className="cal-sub">Otra cantidad:</span>
                  <div className="pre-number-box">
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      max={afternoon.maxGrams}
                      placeholder={String(afternoon.suggestedGrams)}
                      value={afternoon.customGrams !== null ? afternoon.customGrams : ''}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (raw === '') {
                          onChangeAfternoon(day.dayIndex, undefined);
                          return;
                        }
                        const parsed = Number(raw);
                        if (!Number.isFinite(parsed)) return;
                        const clamped = Math.max(
                          0,
                          Math.min(afternoon.maxGrams, Math.round(parsed))
                        );
                        onChangeAfternoon(day.dayIndex, { takenGrams: clamped });
                      }}
                      aria-label="Gramos de carbohidratos de merienda"
                    />
                    <span>g</span>
                  </div>
                </label>
              </div>

              {afternoon.isCustomized && (
                <div className="pre-diff-block">
                  <div className="pre-editor-head" style={{ alignItems: 'center' }}>
                    <span className="cal-sub">
                      Total diario: {day.totalGrams} g · Comida{' '}
                      {afternoon.lunchDeltaGrams >= 0
                        ? `+${afternoon.lunchDeltaGrams}`
                        : `−${Math.abs(afternoon.lunchDeltaGrams)}`}{' '}
                      g, Cena{' '}
                      {afternoon.dinnerDeltaGrams >= 0
                        ? `+${afternoon.dinnerDeltaGrams}`
                        : `−${Math.abs(afternoon.dinnerDeltaGrams)}`}{' '}
                      g
                    </span>
                    <button
                      type="button"
                      className="text-clear-btn"
                      onClick={() => {
                        onChangeAfternoon(day.dayIndex, undefined);
                        setIsEditingAfternoon(false);
                      }}
                    >
                      Restaurar
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="meals-list">
            {day.activeMeals.map((meal) => {
              const isNext = nextMealId === meal.id;
              const isDinnerPrep = meal.id === 'dinner' && meal.preparesEarlyTomorrow;

              return (
                <article
                  key={meal.id}
                  className={`meal-card is-clickable ${isNext ? 'is-next-meal' : ''} ${
                    isDinnerPrep ? `dinner-highlight-${day.dinnerColor}` : ''
                  }`}
                  onClick={() => onOpenMealInFoods(meal, day)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenMealInFoods(meal, day);
                    }
                  }}
                >
                  <div className="meal-info">
                    <div className="meal-title-row">
                      <h4>{meal.title}</h4>
                      {isNext && (
                        <span className="pill-tag tag-next">
                          <Clock size={11} /> Próxima comida
                        </span>
                      )}
                      {meal.lowFiberRecommended && (
                        <span className="pill-tag tag-lowfiber">
                          <Zap size={11} /> Baja fibra
                        </span>
                      )}
                      {!meal.lowFiberRecommended && meal.badge && (
                        <span className="pill-tag tag-streak">{meal.badge}</span>
                      )}
                      {meal.optional && (
                        <span className="pill-tag tag-optional">Opcional</span>
                      )}
                    </div>
                    <p className="meal-subtitle">{meal.subtitle}</p>
                  </div>

                  <div className="meal-qty">
                    <span className="meal-grams-main">{meal.grams} g</span>
                    <span className="meal-grams meal-link-hint">
                      CHO <ChevronRight size={12} />
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Orientaciones ajustables */}
        {day.insights.length > 0 && (
          <section className="insights-box" aria-label="Orientaciones del día">
            <span className="insights-title">Orientaciones ajustables</span>
            {day.insights.map((text, idx) => (
              <div key={idx} className="insight-row">
                <Info size={14} className="insight-icon icon-sky" />
                <span>{text}</span>
              </div>
            ))}
          </section>
        )}
      </div>

      {/* Columna comparativa semanal en escritorio */}
      <aside className="desktop-week-aside" aria-label="Comparativa semanal">
        <div className="aside-card">
          <div className="aside-header">
            <div>
              <span className="hero-eyebrow">Comparativa semanal</span>
              <h3>Media: {weekPlan.avgGrams} g/día</h3>
            </div>
            <span className="section-meta">
              {weekPlan.avgGramsPerKg.toString().replace('.', ',')} g/kg
            </span>
          </div>

          <div className="aside-days-list">
            {weekPlan.days.map((d) => {
              const active = d.dayIndex === selectedDayIndex;
              const widthPct = Math.round((d.totalGrams / maxWeekGrams) * 100);
              return (
                <button
                  key={d.dayIndex}
                  type="button"
                  className={`aside-day-row ${active ? 'is-active' : ''}`}
                  onClick={() => onSelectDay(d.dayIndex)}
                >
                  <div className="aside-day-top">
                    <span className="aside-day-name">
                      <span className={`dot dot-${d.dayColor}`} />
                      <strong>{d.shortLabel}</strong>
                      <small>{d.today.note || SESSION_LEVEL_META[d.today.level].shortName}</small>
                    </span>
                    <span className="aside-day-val">
                      <strong>{d.totalGrams} g</strong>
                      {d.dinnerDiffersFromDay && (
                        <span
                          className={`dinner-indicator dinner-ind-${d.dinnerColor}`}
                          title={`Cena: ${TRAFFIC_LOAD_LABEL[d.dinnerColor]}`}
                        >
                          <Moon size={10} />
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="aside-bar-track">
                    <div
                      className={`aside-bar-fill fill-${d.dayColor}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </aside>
    </div>
  );
}
