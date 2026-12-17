import { CheckCircle2, Sparkles } from 'lucide-react';
import {
  BOWL_PRESETS,
  calculateBowlNutrition,
  type BowlRecipe,
} from '../engine/foodConverter';
import { type DayPlan, type TrafficColor } from '../engine/periodization';

interface BowlCalibratorProps {
  recipe: BowlRecipe;
  onChangeRecipe: (next: BowlRecipe) => void;
  activeDay: DayPlan;
  contextDayLabel?: string;
  contextMealLabel?: string;
  contextTargetGrams?: number;
}

function fmt(n: number): string {
  return n.toString().replace('.', ',');
}

export function BowlCalibrator({
  recipe,
  onChangeRecipe,
  activeDay,
  contextDayLabel,
  contextMealLabel,
  contextTargetGrams,
}: BowlCalibratorProps) {
  const postMeal = activeDay.meals.find((m) => m.id === 'post')!;
  const targetGrams = contextTargetGrams ?? postMeal.grams;
  const targetDayLabel = contextDayLabel ?? activeDay.label;
  const targetMealLabel = contextMealLabel ?? postMeal.title;

  const nutrition = calculateBowlNutrition(recipe);
  const diffGrams = nutrition.netCarbsGrams - targetGrams;
  const isExact = diffGrams === 0;
  const isWithinMargin = !isExact && Math.abs(diffGrams) <= 8;

  const update = (patch: Partial<BowlRecipe>) => onChangeRecipe({ ...recipe, ...patch });

  const applyPreset = (color: TrafficColor) => {
    onChangeRecipe(BOWL_PRESETS[color]);
  };

  return (
    <div className="view-stack">
      <section className={`bowl-hero accent-${activeDay.dayColor}`}>
        <div className="bowl-hero-top">
          <div>
            <span className="hero-eyebrow">
              {targetDayLabel} · {targetMealLabel}
            </span>
            <div className="bowl-target-line">
              <strong>{targetGrams} g CHO</strong>
              <span className="sep">·</span>
              <span>receta guardada</span>
            </div>
          </div>
          <span
            className={`pill-tag ${
              isExact || isWithinMargin ? 'tag-ok' : diffGrams < 0 ? 'tag-streak' : 'tag-over'
            }`}
          >
            {isExact ? (
              <>
                <CheckCircle2 size={12} /> En objetivo
              </>
            ) : isWithinMargin ? (
              `${nutrition.netCarbsGrams} de ${targetGrams} g · Dentro del margen`
            ) : diffGrams < 0 ? (
              `Faltan ${Math.abs(diffGrams)} g`
            ) : (
              `Superas +${diffGrams} g`
            )}
          </span>
        </div>

        <div className="hero-metrics">
          <div className="hero-main-metric">
            <span className="metric-big">{nutrition.netCarbsGrams} g</span>
            <span className="metric-unit">CHO netos</span>
          </div>
          <div className="hero-sub-metrics">
            <span>
              <strong>{nutrition.proteinGrams} g</strong> proteína
            </span>
            <span className="sep">·</span>
            <span>
              <strong>{fmt(nutrition.fiberGrams)} g</strong> fibra
            </span>
          </div>
        </div>

        <div className="preset-row">
          <button
            type="button"
            className="preset-btn lvl-green"
            onClick={() => applyPreset('green')}
          >
            Baja (~70 g)
          </button>
          <button
            type="button"
            className="preset-btn lvl-amber"
            onClick={() => applyPreset('amber')}
          >
            Media (~90 g)
          </button>
          <button
            type="button"
            className="preset-btn lvl-red"
            onClick={() => applyPreset('red')}
          >
            Alta (~130 g)
          </button>
        </div>
      </section>

      <section className="calibration-card">
        <div className="calibration-header">
          <Sparkles size={15} />
          <h3>Ingredientes de tu bowl (g alimento → g CHO)</h3>
        </div>

        <div className="bowl-control-row">
          <div>
            <span className="cal-label">Copos de avena (en seco)</span>
            <span className="cal-sub">
              {Math.round((recipe.oatsGrams * 58.3) / 100)} g CHO · 58,3 g/100 g
            </span>
          </div>
          <div className="stepper">
            <button
              type="button"
              onClick={() => update({ oatsGrams: Math.max(0, recipe.oatsGrams - 5) })}
              aria-label="Restar 5 g avena"
            >
              −
            </button>
            <span>{recipe.oatsGrams} g</span>
            <button
              type="button"
              onClick={() => update({ oatsGrams: Math.min(150, recipe.oatsGrams + 5) })}
              aria-label="Sumar 5 g avena"
            >
              +
            </button>
          </div>
        </div>

        <div className="bowl-control-row">
          <div>
            <span className="cal-label">Plátano pelado (120 g/ud)</span>
            <span className="cal-sub">
              {Math.round(recipe.bananaUnits * 120 * 0.202)} g CHO ·{' '}
              {Math.round(recipe.bananaUnits * 120)} g alimento
            </span>
          </div>
          <div className="stepper">
            <button
              type="button"
              onClick={() =>
                update({ bananaUnits: Math.max(0, Number((recipe.bananaUnits - 0.5).toFixed(1))) })
              }
              aria-label="Restar medio plátano"
            >
              −
            </button>
            <span>{fmt(recipe.bananaUnits)} ud</span>
            <button
              type="button"
              onClick={() =>
                update({ bananaUnits: Math.min(2.5, Number((recipe.bananaUnits + 0.5).toFixed(1))) })
              }
              aria-label="Sumar medio plátano"
            >
              +
            </button>
          </div>
        </div>

        <div className="bowl-control-row">
          <div>
            <span className="cal-label">Arándanos frescos</span>
            <span className="cal-sub">
              {Math.round((recipe.blueberriesGrams * 12.1) / 100)} g CHO · 1 puñado ≈ 75 g
            </span>
          </div>
          <div className="stepper">
            <button
              type="button"
              onClick={() => update({ blueberriesGrams: Math.max(0, recipe.blueberriesGrams - 25) })}
              aria-label="Restar 25 g arándanos"
            >
              −
            </button>
            <span>{recipe.blueberriesGrams} g</span>
            <button
              type="button"
              onClick={() =>
                update({ blueberriesGrams: Math.min(200, recipe.blueberriesGrams + 25) })
              }
              aria-label="Sumar 25 g arándanos"
            >
              +
            </button>
          </div>
        </div>

        <div className="bowl-control-row">
          <div>
            <div className="inline-toggle">
              <button
                type="button"
                className={recipe.dairyType === 'kefir' ? 'is-selected' : ''}
                onClick={() => update({ dairyType: 'kefir' })}
              >
                Kéfir
              </button>
              <button
                type="button"
                className={recipe.dairyType === 'milk' ? 'is-selected' : ''}
                onClick={() => update({ dairyType: 'milk' })}
              >
                Leche entera
              </button>
            </div>
            <span className="cal-sub">
              {Math.round((recipe.dairyMl * (recipe.dairyType === 'kefir' ? 4.5 : 4.8)) / 100)} g
              CHO · 1 taza ≈ 240 ml
            </span>
          </div>
          <div className="stepper">
            <button
              type="button"
              onClick={() => update({ dairyMl: Math.max(0, recipe.dairyMl - 40) })}
              aria-label="Restar 40 ml lácteo"
            >
              −
            </button>
            <span>{recipe.dairyMl} ml</span>
            <button
              type="button"
              onClick={() => update({ dairyMl: Math.min(400, recipe.dairyMl + 40) })}
              aria-label="Sumar 40 ml lácteo"
            >
              +
            </button>
          </div>
        </div>

        <div className="bowl-control-row">
          <div>
            <span className="cal-label">Miel natural</span>
            <span className="cal-sub">
              {Math.round((recipe.honeyGrams * 82.2) / 100)} g CHO · 1 cda ≈ 20 g
            </span>
          </div>
          <div className="stepper">
            <button
              type="button"
              onClick={() => update({ honeyGrams: Math.max(0, recipe.honeyGrams - 10) })}
              aria-label="Restar 10 g miel"
            >
              −
            </button>
            <span>{recipe.honeyGrams} g</span>
            <button
              type="button"
              onClick={() => update({ honeyGrams: Math.min(50, recipe.honeyGrams + 10) })}
              aria-label="Sumar 10 g miel"
            >
              +
            </button>
          </div>
        </div>

        <div className="bowl-control-row">
          <div>
            <span className="cal-label">Pan blanco extra (30 g/reb.)</span>
            <span className="cal-sub">
              {Math.round(recipe.extraToastSlices * 30 * 0.484)} g CHO · útil en días de carga alta
            </span>
          </div>
          <div className="stepper">
            <button
              type="button"
              onClick={() => update({ extraToastSlices: Math.max(0, recipe.extraToastSlices - 1) })}
              aria-label="Quitar tostada"
            >
              −
            </button>
            <span>{recipe.extraToastSlices} reb.</span>
            <button
              type="button"
              onClick={() => update({ extraToastSlices: Math.min(3, recipe.extraToastSlices + 1) })}
              aria-label="Añadir tostada"
            >
              +
            </button>
          </div>
        </div>

        <div className="bowl-control-row">
          <div>
            <span className="cal-label">Proteína en polvo</span>
            <span className="cal-sub">
              ~{Math.round(recipe.proteinPowderGrams * 0.78)} g proteína (+ pizca de sal)
            </span>
          </div>
          <div className="stepper">
            <button
              type="button"
              onClick={() =>
                update({ proteinPowderGrams: Math.max(0, recipe.proteinPowderGrams - 5) })
              }
              aria-label="Restar 5 g proteína"
            >
              −
            </button>
            <span>{recipe.proteinPowderGrams} g</span>
            <button
              type="button"
              onClick={() =>
                update({ proteinPowderGrams: Math.min(60, recipe.proteinPowderGrams + 5) })
              }
              aria-label="Sumar 5 g proteína"
            >
              +
            </button>
          </div>
        </div>
      </section>

      <section className="breakdown-card">
        <h4>Desglose de carbohidratos del bowl</h4>
        <div className="breakdown-list">
          {nutrition.breakdown.map((item) => (
            <div key={item.label} className="breakdown-row">
              <span>{item.label}</span>
              <span className="cho-pill">{item.carbsGrams} g CHO</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
