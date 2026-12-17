import { useMemo, useState } from 'react';
import { CheckCircle2, Leaf, Plus, RotateCcw, Search, Trash2, UtensilsCrossed, X, Zap } from 'lucide-react';
import { FOODS, type Digestibility, type FoodCategory, type FoodItem } from '../data/foods';
import {
  amountForCarbGrams,
  calculateMealCombo,
  getEffectiveNetCarbsPer100,
  getFoodStateLabel,
  type BowlRecipe,
  type MealComboItem,
  type WeightMode,
} from '../engine/foodConverter';
import { type DayPlan, type MealSlotId } from '../engine/periodization';
import { BowlCalibrator } from './BowlCalibrator';

export type FoodsSubTab = 'converter' | 'bowl';

export interface StoredMealContext {
  dayIndex: number;
  mealId: MealSlotId;
  lowFiberOnly: boolean;
}

export interface ResolvedMealContext extends StoredMealContext {
  dayLabel: string;
  mealLabel: string;
  planTargetGrams: number;
  dayPlan: DayPlan;
}

interface FoodsViewProps {
  subTab: FoodsSubTab;
  onChangeSubTab: (tab: FoodsSubTab) => void;
  targetCarbGrams: number;
  planTargetGrams: number | null;
  onChangeTargetCarbGrams: (grams: number) => void;
  onRestorePlanTarget: () => void;
  digestFilter: 'all' | Digestibility;
  onChangeDigestFilter: (filter: 'all' | Digestibility) => void;
  context: ResolvedMealContext | null;
  onClearContext: () => void;
  comboItems: MealComboItem[];
  onChangeComboItems: (items: MealComboItem[]) => void;
  onClearCurrentPlate: () => void;
  bowlRecipe: BowlRecipe;
  onChangeBowlRecipe: (recipe: BowlRecipe) => void;
  activeDay: DayPlan;
}

const QUICK_CARB_GRAMS = [15, 30, 45, 60, 90, 105, 120, 150];
const CATEGORY_SHORT_LABELS: Record<'all' | FoodCategory, string> = {
  all: 'Todas',
  cereales: 'Cereales',
  panes: 'Panes y papillas',
  legumbres: 'Legumbres',
  frutas: 'Frutas',
  verduras: 'Verduras',
  lacteos: 'Lácteos y miel',
};

function fmt(n: number): string {
  return n.toString().replace('.', ',');
}

export function FoodsView({
  subTab,
  onChangeSubTab,
  targetCarbGrams,
  planTargetGrams,
  onChangeTargetCarbGrams,
  onRestorePlanTarget,
  digestFilter,
  onChangeDigestFilter,
  context,
  onClearContext,
  comboItems,
  onChangeComboItems,
  onClearCurrentPlate,
  bowlRecipe,
  onChangeBowlRecipe,
  activeDay,
}: FoodsViewProps) {
  const [weightMode, setWeightMode] = useState<WeightMode>('cooked');
  const [category, setCategory] = useState<'all' | FoodCategory>('all');
  const [search, setSearch] = useState('');

  const comboNutrition = useMemo(() => calculateMealCombo(comboItems), [comboItems]);
  const diffGrams = comboNutrition.netCarbsGrams - targetCarbGrams;
  const isExact = diffGrams === 0;
  const isWithinMargin = !isExact && Math.abs(diffGrams) <= 5;
  const remainingGrams = Math.max(0, targetCarbGrams - comboNutrition.netCarbsGrams);
  const progressPct =
    targetCarbGrams > 0
      ? Math.min(100, Math.round((comboNutrition.netCarbsGrams / targetCarbGrams) * 100))
      : 0;

  const hasCustomTarget = planTargetGrams !== null && targetCarbGrams !== planTargetGrams;

  const filteredFoods = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FOODS.filter((f) => {
      if (category !== 'all' && f.category !== category) return false;
      if (digestFilter !== 'all' && f.digestibility !== digestFilter) return false;
      if (q && !f.name.toLowerCase().includes(q) && !(f.note?.toLowerCase().includes(q) ?? false)) {
        return false;
      }
      return true;
    });
  }, [category, digestFilter, search]);

  const handleAddIngredient = (food: FoodItem) => {
    const lockedMode: WeightMode = food.dryNetCarbsPer100 !== undefined ? weightMode : 'cooked';
    const defaultServing =
      lockedMode === 'dry' && food.standardServing.amountDry !== undefined
        ? food.standardServing.amountDry
        : food.standardServing.amount;

    let suggestedAmount = defaultServing;
    if (comboItems.length > 0 && remainingGrams > 0) {
      const neededForRest = amountForCarbGrams(food, remainingGrams, lockedMode);
      if (neededForRest > 0 && neededForRest < defaultServing) {
        suggestedAmount = neededForRest;
      }
    }

    const newItem: MealComboItem = {
      id: `${food.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      foodId: food.id,
      amount: suggestedAmount,
      unit: food.unit,
      mode: lockedMode,
    };
    onChangeComboItems([...comboItems, newItem]);
  };

  const handleUpdateAmount = (id: string, nextAmount: number) => {
    const safe = Number.isFinite(nextAmount) ? Math.max(0, Math.round(nextAmount)) : 0;
    onChangeComboItems(
      comboItems.map((item) => (item.id === id ? { ...item, amount: safe } : item))
    );
  };

  const handleRemoveIngredient = (id: string) => {
    onChangeComboItems(comboItems.filter((item) => item.id !== id));
  };

  return (
    <div className="view-stack">
      {/* Sub-navegación compartida */}
      <div className="subtab-bar" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'converter'}
          className={subTab === 'converter' ? 'is-selected' : ''}
          onClick={() => onChangeSubTab('converter')}
        >
          Montar comida y tabla
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'bowl'}
          className={subTab === 'bowl' ? 'is-selected' : ''}
          onClick={() => onChangeSubTab('bowl')}
        >
          Mi bowl
        </button>
      </div>

      {/* Contexto compartido entre «Montar comida y tabla» y «Mi bowl» */}
      {context && (
        <div className="context-banner">
          <div className="context-text">
            <span className="context-eyebrow">Comida vinculada</span>
            <strong>
              {context.dayLabel} · {context.mealLabel}
            </strong>
          </div>
          <div className="context-actions">
            {subTab === 'converter' && hasCustomTarget && (
              <button
                type="button"
                className="icon-btn"
                onClick={onRestorePlanTarget}
                title={`Restaurar objetivo del plan (${planTargetGrams} g)`}
                aria-label={`Restaurar objetivo del plan (${planTargetGrams} g)`}
              >
                <RotateCcw size={14} />
              </button>
            )}
            <button
              type="button"
              className="icon-btn"
              onClick={onClearContext}
              aria-label="Cerrar contexto de comida"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {subTab === 'bowl' ? (
        <BowlCalibrator
          recipe={bowlRecipe}
          onChangeRecipe={onChangeBowlRecipe}
          activeDay={context ? context.dayPlan : activeDay}
          contextDayLabel={context?.dayLabel}
          contextMealLabel={context?.mealLabel}
          contextTargetGrams={context?.planTargetGrams}
        />
      ) : (
        <div className="foods-layout">
          <div className="view-stack foods-builder-col">
            {/* Objetivo de la combinación */}
            <section className="converter-panel">
              <div className="converter-top">
                <div>
                  {hasCustomTarget ? (
                    <>
                      <span className="plan-ref-line" style={{ marginTop: 0, marginBottom: 3 }}>
                        Previsto en el plan: {planTargetGrams} g
                      </span>
                      <span className="hero-eyebrow">Objetivo de esta combinación:</span>
                      <div className="converter-target">
                        <strong>{targetCarbGrams} g</strong>
                        <span>CHO netos</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <span className="hero-eyebrow">Objetivo de la comida</span>
                      <div className="converter-target">
                        <strong>{targetCarbGrams} g</strong>
                        <span>CHO netos</span>
                      </div>
                    </>
                  )}
                </div>

                <div className="stepper">
                  <button
                    type="button"
                    onClick={() => onChangeTargetCarbGrams(Math.max(15, targetCarbGrams - 15))}
                    aria-label="Restar 15 g CHO"
                  >
                    −
                  </button>
                  <span>{targetCarbGrams} g</span>
                  <button
                    type="button"
                    onClick={() => onChangeTargetCarbGrams(Math.min(240, targetCarbGrams + 15))}
                    aria-label="Sumar 15 g CHO"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="quick-blocks-row">
                {QUICK_CARB_GRAMS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    className={`quick-blk-btn ${targetCarbGrams === g ? 'is-selected' : ''}`}
                    onClick={() => onChangeTargetCarbGrams(g)}
                  >
                    {g}g
                  </button>
                ))}
              </div>
            </section>

            {/* Combinador de varios alimentos (guardado automáticamente por día y comida) */}
            <section className="builder-card" aria-label="Combinador de comida">
              <div className="builder-head">
                <div className="calibration-header">
                  <UtensilsCrossed size={15} />
                  <h3>
                    {context
                      ? `Plato · ${context.dayLabel} (${context.mealLabel})`
                      : 'Tu comida combinada'}
                  </h3>
                </div>
                {comboItems.length > 0 && (
                  <button
                    type="button"
                    className="text-clear-btn"
                    onClick={onClearCurrentPlate}
                  >
                    Vaciar
                  </button>
                )}
              </div>

              {comboItems.length === 0 ? (
                <p className="builder-empty">
                  Pulsa <strong>+ Añadir</strong> en cualquier alimento para montar este plato
                  (se guarda automáticamente para esta comida). O consulta directamente la columna
                  de un solo alimento.
                </p>
              ) : (
                <>
                  <div className="builder-summary">
                    <div className="builder-metric">
                      <span className="cal-sub">Objetivo</span>
                      <strong>{targetCarbGrams} g CHO</strong>
                    </div>
                    <div className="builder-metric">
                      <span className="cal-sub">Acumulado</span>
                      <strong className="cho-highlight">{comboNutrition.netCarbsGrams} g CHO</strong>
                    </div>
                    <div className="builder-metric align-end">
                      <span className="cal-sub">Estado</span>
                      <span
                        className={`pill-tag ${
                          isExact || isWithinMargin
                            ? 'tag-ok'
                            : diffGrams < 0
                              ? 'tag-streak'
                              : 'tag-over'
                        }`}
                      >
                        {isExact ? (
                          <>
                            <CheckCircle2 size={11} /> En objetivo
                          </>
                        ) : isWithinMargin ? (
                          `${comboNutrition.netCarbsGrams} de ${targetCarbGrams} g · Dentro del margen`
                        ) : diffGrams < 0 ? (
                          `Faltan ${Math.abs(diffGrams)} g`
                        ) : (
                          `Superas +${diffGrams} g`
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="builder-bar-track" aria-hidden="true">
                    <div
                      className={`builder-bar-fill ${
                        isExact || isWithinMargin
                          ? 'fill-green'
                          : diffGrams > 5
                            ? 'fill-red'
                            : 'fill-sky'
                      }`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>

                  <div className="combo-items-list">
                    {comboNutrition.items.map((item) => (
                      <div key={item.id} className="combo-item-row">
                        <div className="combo-item-meta">
                          <strong>{item.label}</strong>
                          <span className="combo-state-tag">{item.stateLabel}</span>
                        </div>

                        <div className="combo-item-controls">
                          <div className="food-amount-editor">
                            <button
                              type="button"
                              onClick={() => handleUpdateAmount(item.id, item.amount - 10)}
                              aria-label={`Restar 10 ${item.unit} de ${item.label}`}
                            >
                              −
                            </button>
                            <input
                              type="number"
                              inputMode="numeric"
                              min="0"
                              max="2000"
                              value={item.amount}
                              onChange={(e) => handleUpdateAmount(item.id, Number(e.target.value))}
                              aria-label={`Cantidad de ${item.label} en ${item.unit} de alimento`}
                            />
                            <span className="amount-unit-label">{item.unit} alim.</span>
                            <button
                              type="button"
                              onClick={() => handleUpdateAmount(item.id, item.amount + 10)}
                              aria-label={`Sumar 10 ${item.unit} de ${item.label}`}
                            >
                              +
                            </button>
                          </div>

                          <span className="cho-pill">{item.carbsGrams} g CHO</span>

                          <button
                            type="button"
                            className="history-del"
                            onClick={() => handleRemoveIngredient(item.id)}
                            aria-label={`Quitar ${item.label}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="combo-extra-stats">
                    <span>Fibra estimada: {fmt(comboNutrition.fiberGrams)} g</span>
                    {comboNutrition.proteinGrams > 0 && (
                      <>
                        <span className="sep">·</span>
                        <span>Proteína aportada: ~{comboNutrition.proteinGrams} g</span>
                      </>
                    )}
                  </div>
                </>
              )}
            </section>
          </div>

          <div className="view-stack foods-catalog-col">
            <div className="catalog-controls-card">
              <div className="mode-toggle-row">
                <div>
                  <span className="cal-label">Estado para consultar o añadir</span>
                  <span className="cal-sub">No cambia los ingredientes ya añadidos arriba</span>
                </div>
                <div className="inline-toggle">
                  <button
                    type="button"
                    className={weightMode === 'cooked' ? 'is-selected' : ''}
                    onClick={() => setWeightMode('cooked')}
                  >
                    Cocido / Listo
                  </button>
                  <button
                    type="button"
                    className={weightMode === 'dry' ? 'is-selected' : ''}
                    onClick={() => setWeightMode('dry')}
                  >
                    Crudo / Seco
                  </button>
                </div>
              </div>

              <div className="search-wrap">
                <Search size={16} className="search-icon" />
                <input
                  type="text"
                  className="search-input"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar arroz, yuca, plátano, pan blanco..."
                  aria-label="Buscar alimento"
                />
                {search && (
                  <button
                    type="button"
                    className="search-clear"
                    onClick={() => setSearch('')}
                    aria-label="Limpiar búsqueda"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className="filter-pills">
                <button
                  type="button"
                  className={`filter-pill ${digestFilter === 'all' ? 'is-selected' : ''}`}
                  onClick={() => onChangeDigestFilter('all')}
                >
                  Todos ({FOODS.length})
                </button>
                <button
                  type="button"
                  className={`filter-pill pill-sky ${digestFilter === 'low_fiber' ? 'is-selected' : ''}`}
                  onClick={() =>
                    onChangeDigestFilter(digestFilter === 'low_fiber' ? 'all' : 'low_fiber')
                  }
                >
                  <Zap size={12} /> Baja fibra
                </button>
                <button
                  type="button"
                  className={`filter-pill pill-green ${digestFilter === 'high_fiber' ? 'is-selected' : ''}`}
                  onClick={() =>
                    onChangeDigestFilter(digestFilter === 'high_fiber' ? 'all' : 'high_fiber')
                  }
                >
                  <Leaf size={12} /> Alta fibra
                </button>
              </div>

              <div className="cat-scroll">
                {(Object.keys(CATEGORY_SHORT_LABELS) as Array<'all' | FoodCategory>).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`cat-chip ${category === cat ? 'is-selected' : ''}`}
                    onClick={() => setCategory(cat)}
                  >
                    {CATEGORY_SHORT_LABELS[cat]}
                  </button>
                ))}
              </div>
            </div>

            <div className="food-list">
              {filteredFoods.length === 0 ? (
                <div className="empty-state">
                  No hay alimentos que coincidan con ese filtro. Prueba a limpiar la búsqueda o
                  cambiar la categoría.
                </div>
              ) : (
                filteredFoods.map((food) => {
                  const effectiveMode: WeightMode =
                    food.dryNetCarbsPer100 !== undefined ? weightMode : 'cooked';
                  const effectiveRate = getEffectiveNetCarbsPer100(food, effectiveMode);
                  const stateLabel = getFoodStateLabel(food, effectiveMode);
                  const singleFoodAmount = amountForCarbGrams(food, targetCarbGrams, effectiveMode);

                  return (
                    <article key={food.id} className="food-card">
                      <div className="food-info">
                        <div className="meal-title-row">
                          <h4>{food.name}</h4>
                          {food.digestibility === 'low_fiber' && (
                            <span className="pill-tag tag-lowfiber">
                              <Zap size={10} /> Baja fibra
                            </span>
                          )}
                          {food.digestibility === 'high_fiber' && (
                            <span className="pill-tag tag-highfiber">
                              <Leaf size={10} /> Fibra
                            </span>
                          )}
                        </div>
                        <p className="food-meta">
                          <strong>{fmt(effectiveRate)} g CHO</strong> / 100 {food.unit} ({stateLabel}
                          ) · Fibra {fmt(food.fiberPer100)} g · {food.source}
                        </p>
                        <p className="food-serving">Ración habitual: {food.standardServing.label}</p>
                        {food.note && <p className="food-note">{food.note}</p>}
                      </div>

                      <div className="food-qty">
                        <span className="food-grams-big">
                          {singleFoodAmount} {food.unit}
                        </span>
                        <span className="food-qty-sub">alimento ({stateLabel})</span>
                        <span className="food-cho-ref">para {targetCarbGrams} g CHO</span>
                        <button
                          type="button"
                          className="add-food-btn"
                          onClick={() => handleAddIngredient(food)}
                        >
                          <Plus size={13} /> Añadir
                        </button>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
