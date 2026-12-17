import { HelpCircle, Moon, RotateCcw } from 'lucide-react';
import {
  SESSION_LEVEL_META,
  TIME_SLOT_META,
  TRAFFIC_LOAD_LABEL,
  type DaySchedule,
  type SessionLevel,
  type TimeSlot,
  type WeekPlan,
} from '../engine/periodization';

interface WeekPlannerViewProps {
  week: DaySchedule[];
  weekPlan: WeekPlan;
  onUpdateDay: (dayIndex: number, patch: Partial<DaySchedule>) => void;
  onResetWeek: () => void;
  onJumpToDay: (dayIndex: number) => void;
}

const LEVELS: SessionLevel[] = ['green', 'amber_light', 'amber', 'red'];
const TIME_SLOTS: TimeSlot[] = ['early_morning', 'mid_morning', 'afternoon'];

export function WeekPlannerView({
  week,
  weekPlan,
  onUpdateDay,
  onResetWeek,
  onJumpToDay,
}: WeekPlannerViewProps) {
  return (
    <div className="view-stack">
      {/* Resumen semanal */}
      <section className="week-summary-card">
        <div className="week-summary-top">
          <div>
            <span className="hero-eyebrow">Media semanal prevista</span>
            <div className="week-summary-main">
              <strong>{weekPlan.avgGrams} g/día</strong>
              <span className="sep">·</span>
              <span>{weekPlan.avgGramsPerKg.toString().replace('.', ',')} g/kg</span>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onResetWeek}
            title="Restaurar semana de ejemplo"
            aria-label="Restaurar semana de ejemplo"
          >
            <RotateCcw size={16} />
          </button>
        </div>

        <div className="color-counters">
          <span className="counter-chip badge-green">
            {weekPlan.colorCounts.green} Carga baja
          </span>
          <span className="counter-chip badge-amber">
            {weekPlan.colorCounts.amber} Carga media
          </span>
          <span className="counter-chip badge-red">
            {weekPlan.colorCounts.red} Carga alta
          </span>
        </div>
      </section>

      {/* Ejemplos breves que orientan sin decidir por el usuario */}
      <section className="guide-card" aria-label="Orientación para elegir nivel de carga">
        <div className="calibration-header">
          <HelpCircle size={15} />
          <h3>Cómo elegir la carga del día (referencia orientativa)</h3>
        </div>
        <div className="guide-grid">
          <div className="guide-item">
            <span className="dot dot-green" />
            <div>
              <strong>Carga baja:</strong> descanso, paseo o movilidad.
            </div>
          </div>
          <div className="guide-item">
            <span className="dot dot-amber" />
            <div>
              <strong>Media suave:</strong> carrera Z2 ≤60 min o clase con predominio de técnica y
              WOD corto (permite entrenar en ayunas).
            </div>
          </div>
          <div className="guide-item">
            <span className="dot dot-amber" />
            <div>
              <strong>Media:</strong> CrossFit habitual de 60 min, intervalos moderados o rodaje Z2
              de 65–75 min.
            </div>
          </div>
          <div className="guide-item">
            <span className="dot dot-red" />
            <div>
              <strong>Carga alta:</strong> simulación HYROX sostenida, tirada &gt;75 min, series muy
              exigentes o doble sesión.
            </div>
          </div>
        </div>
      </section>

      {/* Editor de los 7 días (grid 2 cols en escritorio) */}
      <section className="planner-section">
        <div className="section-header">
          <h3>Tu semana de entrenamiento</h3>
          <span className="section-meta">Toca un día para ver sus comidas</span>
        </div>

        <div className="planner-grid">
          {week.map((day) => {
            const calculated = weekPlan.days[day.dayIndex];

            return (
              <article key={day.dayIndex} className={`planner-card border-${calculated.dayColor}`}>
                <div className="planner-card-head">
                  <button
                    type="button"
                    className="planner-day-link"
                    onClick={() => onJumpToDay(day.dayIndex)}
                  >
                    <span className={`dot dot-${calculated.dayColor}`} />
                    <strong>{day.label}</strong>
                    <span className={`mini-load-label text-${calculated.dayColor}`}>
                      {TRAFFIC_LOAD_LABEL[calculated.dayColor]}
                    </span>
                  </button>

                  <div className="planner-day-totals">
                    <span className="planner-grams">{calculated.totalGrams} g</span>
                    {calculated.dinnerDiffersFromDay && (
                      <span
                        className={`mini-dinner-tag badge-${calculated.dinnerColor}`}
                        title={`Cena: ${TRAFFIC_LOAD_LABEL[calculated.dinnerColor]}`}
                      >
                        <Moon size={10} />{' '}
                        {TRAFFIC_LOAD_LABEL[calculated.dinnerColor].replace('Carga ', '')}
                      </span>
                    )}
                  </div>
                </div>

                <input
                  type="text"
                  className="note-input"
                  value={day.note}
                  placeholder="Ej. CrossFit, intervalos, HYROX, descanso..."
                  onChange={(e) => onUpdateDay(day.dayIndex, { note: e.target.value })}
                  aria-label={`Sesión del ${day.label}`}
                />

                {/* Selector de 4 perfiles */}
                <div className="level-selector">
                  {LEVELS.map((lvl) => {
                    const meta = SESSION_LEVEL_META[lvl];
                    const selected = day.level === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        className={`level-btn lvl-${meta.color} ${selected ? 'is-selected' : ''}`}
                        onClick={() => onUpdateDay(day.dayIndex, { level: lvl })}
                        title={meta.examples}
                      >
                        {meta.shortName}
                      </button>
                    );
                  })}
                </div>

                {/* Desayuno: Bowl (oficina) vs Normal (casa / finde) */}
                <div className="timeslot-row">
                  <span className="timeslot-label">Desayuno:</span>
                  <div className="timeslot-pills">
                    <button
                      type="button"
                      className={`timeslot-btn ${calculated.usesBowl ? 'is-selected' : ''}`}
                      onClick={() => onUpdateDay(day.dayIndex, { breakfastMode: 'bowl' })}
                    >
                      Bowl (oficina)
                    </button>
                    <button
                      type="button"
                      className={`timeslot-btn ${!calculated.usesBowl ? 'is-selected' : ''}`}
                      onClick={() => onUpdateDay(day.dayIndex, { breakfastMode: 'normal' })}
                    >
                      Normal (casa)
                    </button>
                  </div>
                </div>

                {/* Franja horaria (solo visible si entrena ese día) */}
                {day.level !== 'green' && (
                  <div className="timeslot-row">
                    <span className="timeslot-label">Horario:</span>
                    <div className="timeslot-pills">
                      {TIME_SLOTS.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          className={`timeslot-btn ${day.timeSlot === slot ? 'is-selected' : ''}`}
                          onClick={() => onUpdateDay(day.dayIndex, { timeSlot: slot })}
                        >
                          {TIME_SLOT_META[slot].shortLabel}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {calculated.preWorkout.isCustomized && (
                  <div className="fasting-summary-note">
                    {calculated.preWorkout.summaryText}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
