import { FOODS, type FoodItem } from '../data/foods';
import { type TrafficColor } from './periodization';

export type WeightMode = 'cooked' | 'dry';

export function getEffectiveNetCarbsPer100(food: FoodItem, mode: WeightMode): number {
  if (mode === 'dry' && food.dryNetCarbsPer100 !== undefined) {
    return food.dryNetCarbsPer100;
  }
  return food.netCarbsPer100;
}

export function getFoodStateLabel(food: FoodItem, mode: WeightMode): string {
  if (food.dryNetCarbsPer100 !== undefined) {
    return mode === 'dry' ? 'en seco/crudo' : 'cocido';
  }
  if (food.unit === 'ml') return 'líquido';
  return 'listo';
}

/**
 * Calcula los gramos/ml exactos de alimento necesarios para un objetivo en gramos de CHO netos.
 * Redondea únicamente al devolver el resultado final para mostrarlo.
 */
export function amountForCarbGrams(
  food: FoodItem,
  targetCarbGrams: number,
  mode: WeightMode = 'cooked'
): number {
  const carbsPer100 = getEffectiveNetCarbsPer100(food, mode);
  if (carbsPer100 <= 0 || targetCarbGrams <= 0) return 0;
  return Math.round((targetCarbGrams / carbsPer100) * 100);
}

/**
 * Compatibilidad con cálculos internos en bloques (1 bloque = 30 g CHO netos).
 */
export function amountForBlocks(
  food: FoodItem,
  blocks: number,
  mode: WeightMode = 'cooked',
  blockGrams = 30
): number {
  return amountForCarbGrams(food, blocks * blockGrams, mode);
}

export function blocksForAmount(
  food: FoodItem,
  amount: number,
  mode: WeightMode = 'cooked',
  blockGrams = 30
): number {
  const carbsPer100 = getEffectiveNetCarbsPer100(food, mode);
  const netCarbs = (amount * carbsPer100) / 100;
  return Number((netCarbs / blockGrams).toFixed(2));
}

export function rawNetCarbsForAmount(
  food: FoodItem,
  amount: number,
  mode: WeightMode = 'cooked'
): number {
  const carbsPer100 = getEffectiveNetCarbsPer100(food, mode);
  return (amount * carbsPer100) / 100;
}

export function netCarbsForAmount(
  food: FoodItem,
  amount: number,
  mode: WeightMode = 'cooked'
): number {
  return Math.round(rawNetCarbsForAmount(food, amount, mode));
}

// --- Combinador unificado de comidas (reutilizado también por Mi Bowl) ---

export interface MealComboItem {
  id: string;
  foodId: string;
  amount: number; // gramos o ml de alimento (bloqueado en su propio estado mode)
  unit?: 'g' | 'ml';
  mode: WeightMode;
  customLabel?: string;
  /** Solo para ingredientes fuera de FOODS (ej. proteína en polvo del bowl) */
  customRates?: {
    netCarbsPer100: number;
    fiberPer100: number;
    proteinPer100: number;
    unit: 'g' | 'ml';
    stateLabel: string;
  };
}

export interface SavedMealPlate {
  items: MealComboItem[];
  /** null = sigue el objetivo del plan; número = objetivo elegido manualmente para esta combinación */
  customTargetGrams: number | null;
}

export type SavedPlatesMap = Record<string, SavedMealPlate>;

export interface MealComboItemSummary {
  id: string;
  foodId: string;
  label: string;
  amount: number;
  unit: 'g' | 'ml';
  stateLabel: string;
  mode: WeightMode;
  rawCarbsGrams: number;
  carbsGrams: number;
  rawFiberGrams: number;
  rawProteinGrams: number;
}

export interface MealComboNutrition {
  items: MealComboItemSummary[];
  rawNetCarbsGrams: number;
  netCarbsGrams: number; // redondeado solo al final para mostrar
  fiberGrams: number;
  proteinGrams: number;
}

const FOOD_MAP = new Map<string, FoodItem>(FOODS.map((f) => [f.id, f]));

/**
 * Calcula los totales de una comida combinada sumando valores sin redondear
 * y redondeando únicamente al final para presentación.
 * Cada ingrediente conserva su propio estado (crudo/cocido) sin reinterpretarse.
 */
export function calculateMealCombo(
  items: MealComboItem[],
  foodList: FoodItem[] = FOODS
): MealComboNutrition {
  const lookup = foodList === FOODS ? FOOD_MAP : new Map(foodList.map((f) => [f.id, f]));

  let rawCarbsTotal = 0;
  let rawFiberTotal = 0;
  let rawProteinTotal = 0;

  const summaries: MealComboItemSummary[] = [];

  for (const item of items) {
    const safeAmount = Math.max(0, Number.isFinite(item.amount) ? item.amount : 0);

    if (item.customRates) {
      const c = (safeAmount * item.customRates.netCarbsPer100) / 100;
      const f = (safeAmount * item.customRates.fiberPer100) / 100;
      const p = (safeAmount * item.customRates.proteinPer100) / 100;
      rawCarbsTotal += c;
      rawFiberTotal += f;
      rawProteinTotal += p;
      summaries.push({
        id: item.id,
        foodId: item.foodId,
        label: item.customLabel ?? item.foodId,
        amount: safeAmount,
        unit: item.customRates.unit,
        stateLabel: item.customRates.stateLabel,
        mode: item.mode,
        rawCarbsGrams: c,
        carbsGrams: Math.round(c),
        rawFiberGrams: f,
        rawProteinGrams: p,
      });
      continue;
    }

    const food = lookup.get(item.foodId);
    if (!food) continue;

    const carbRate = getEffectiveNetCarbsPer100(food, item.mode);
    // Si el alimento está en modo seco, escalar fibra/proteína proporcionalmente al ratio de concentración
    const dryScale =
      item.mode === 'dry' && food.dryNetCarbsPer100 && food.netCarbsPer100 > 0
        ? food.dryNetCarbsPer100 / food.netCarbsPer100
        : 1;

    const c = (safeAmount * carbRate) / 100;
    const f = (safeAmount * food.fiberPer100 * dryScale) / 100;
    const p = (safeAmount * (food.proteinPer100 ?? 0) * dryScale) / 100;

    rawCarbsTotal += c;
    rawFiberTotal += f;
    rawProteinTotal += p;

    summaries.push({
      id: item.id,
      foodId: item.foodId,
      label: item.customLabel ?? food.name,
      amount: safeAmount,
      unit: food.unit,
      stateLabel: getFoodStateLabel(food, item.mode),
      mode: item.mode,
      rawCarbsGrams: c,
      carbsGrams: Math.round(c),
      rawFiberGrams: f,
      rawProteinGrams: p,
    });
  }

  return {
    items: summaries,
    rawNetCarbsGrams: rawCarbsTotal,
    netCarbsGrams: Math.round(rawCarbsTotal),
    fiberGrams: Number(rawFiberTotal.toFixed(1)),
    proteinGrams: Math.round(rawProteinTotal),
  };
}

// --- Calibrador de Mi Bowl (reutiliza calculateMealCombo) ---

export interface BowlRecipe {
  oatsGrams: number;
  bananaUnits: number;
  blueberriesGrams: number;
  dairyType: 'kefir' | 'milk';
  dairyMl: number;
  honeyGrams: number;
  proteinPowderGrams: number;
  extraToastSlices: number;
}

export interface BowlNutrition {
  netCarbsGrams: number;
  blocks: number;
  fiberGrams: number;
  proteinGrams: number;
  breakdown: { label: string; carbsGrams: number; blocks: number }[];
}

export const BOWL_PRESETS: Record<TrafficColor, BowlRecipe> = {
  green: {
    oatsGrams: 40,
    bananaUnits: 1,
    blueberriesGrams: 75,
    dairyType: 'kefir',
    dairyMl: 240,
    honeyGrams: 0,
    proteinPowderGrams: 35,
    extraToastSlices: 0,
  },
  amber: {
    oatsGrams: 75,
    bananaUnits: 1,
    blueberriesGrams: 75,
    dairyType: 'kefir',
    dairyMl: 240,
    honeyGrams: 0,
    proteinPowderGrams: 35,
    extraToastSlices: 0,
  },
  red: {
    oatsGrams: 95,
    bananaUnits: 1,
    blueberriesGrams: 75,
    dairyType: 'kefir',
    dairyMl: 240,
    honeyGrams: 20,
    proteinPowderGrams: 35,
    extraToastSlices: 1,
  },
};

export function bowlRecipeToComboItems(recipe: BowlRecipe): MealComboItem[] {
  const items: MealComboItem[] = [];
  if (recipe.oatsGrams > 0) {
    items.push({
      id: 'bowl-oats',
      foodId: 'avena-copos',
      amount: recipe.oatsGrams,
      mode: 'cooked',
      customLabel: `Avena (${recipe.oatsGrams} g)`,
    });
  }
  if (recipe.bananaUnits > 0) {
    items.push({
      id: 'bowl-banana',
      foodId: 'platano',
      amount: Math.round(recipe.bananaUnits * 120),
      mode: 'cooked',
      customLabel: `Plátano (${recipe.bananaUnits.toString().replace('.', ',')} ud · ${Math.round(recipe.bananaUnits * 120)} g)`,
    });
  }
  if (recipe.blueberriesGrams > 0) {
    items.push({
      id: 'bowl-berries',
      foodId: 'arandanos',
      amount: recipe.blueberriesGrams,
      mode: 'cooked',
      customLabel: `Arándanos (${recipe.blueberriesGrams} g)`,
    });
  }
  if (recipe.dairyMl > 0) {
    const dairyId = recipe.dairyType === 'kefir' ? 'kefir-natural' : 'leche-entera';
    items.push({
      id: 'bowl-dairy',
      foodId: dairyId,
      amount: recipe.dairyMl,
      mode: 'cooked',
      customLabel: `${recipe.dairyType === 'kefir' ? 'Kéfir' : 'Leche entera'} (${recipe.dairyMl} ml)`,
    });
  }
  if (recipe.honeyGrams > 0) {
    items.push({
      id: 'bowl-honey',
      foodId: 'miel',
      amount: recipe.honeyGrams,
      mode: 'cooked',
      customLabel: `Miel (${recipe.honeyGrams} g)`,
    });
  }
  if (recipe.extraToastSlices > 0) {
    items.push({
      id: 'bowl-toast',
      foodId: 'pan-blanco',
      amount: recipe.extraToastSlices * 30,
      mode: 'cooked',
      customLabel: `Pan blanco extra (${recipe.extraToastSlices} reb. · ${recipe.extraToastSlices * 30} g)`,
    });
  }
  if (recipe.proteinPowderGrams > 0) {
    items.push({
      id: 'bowl-protein',
      foodId: 'proteina-polvo',
      amount: recipe.proteinPowderGrams,
      mode: 'cooked',
      customLabel: `Proteína en polvo (${recipe.proteinPowderGrams} g)`,
      customRates: {
        netCarbsPer100: 5.0,
        fiberPer100: 0,
        proteinPer100: 78.0,
        unit: 'g',
        stateLabel: 'polvo',
      },
    });
  }
  return items;
}

export function calculateBowlNutrition(recipe: BowlRecipe, blockGrams = 30): BowlNutrition {
  const combo = calculateMealCombo(bowlRecipeToComboItems(recipe));
  return {
    netCarbsGrams: combo.netCarbsGrams,
    blocks: Number((combo.rawNetCarbsGrams / blockGrams).toFixed(1)),
    fiberGrams: combo.fiberGrams,
    proteinGrams: combo.proteinGrams,
    breakdown: combo.items
      .filter((item) => item.foodId !== 'proteina-polvo')
      .map((item) => ({
        label: item.label,
        carbsGrams: item.carbsGrams,
        blocks: Number((item.rawCarbsGrams / blockGrams).toFixed(2)),
      })),
  };
}
