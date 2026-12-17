import { describe, expect, it } from 'vitest';
import { FOODS } from '../data/foods';
import {
  amountForBlocks,
  amountForCarbGrams,
  blocksForAmount,
  BOWL_PRESETS,
  calculateBowlNutrition,
  calculateMealCombo,
  type MealComboItem,
} from './foodConverter';

describe('Conversor BEDCA/USDA, Combinador de Comidas y Mi Bowl', () => {
  it('contiene los 32 alimentos oficiales sin duplicados', () => {
    const ids = new Set(FOODS.map((f) => f.id));
    expect(ids.size).toBe(FOODS.length);
    expect(FOODS.length).toBe(32);
  });

  it('calcula equivalencias exactas en cocido y seco para objetivos en gramos de CHO', () => {
    const arroz = FOODS.find((f) => f.id === 'arroz-blanco')!;
    expect(amountForCarbGrams(arroz, 30, 'cooked')).toBe(108);
    expect(amountForCarbGrams(arroz, 30, 'dry')).toBe(38);
    expect(amountForCarbGrams(arroz, 120, 'cooked')).toBe(432);

    const sarraceno = FOODS.find((f) => f.id === 'trigo-sarraceno-veritas')!;
    expect(amountForBlocks(sarraceno, 1, 'dry')).toBe(48);
    expect(amountForBlocks(sarraceno, 1, 'cooked')).toBe(174);

    const yuca = FOODS.find((f) => f.id === 'yuca')!;
    expect(amountForBlocks(yuca, 1, 'cooked')).toBe(117);
    expect(amountForBlocks(yuca, 1, 'dry')).toBe(83);

    const naranja = FOODS.find((f) => f.id === 'naranja')!;
    expect(amountForCarbGrams(naranja, 15, 'cooked')).toBe(160);
    expect(amountForCarbGrams(naranja, 30, 'cooked')).toBe(319);

    const zanahoria = FOODS.find((f) => f.id === 'zanahoria')!;
    expect(amountForCarbGrams(zanahoria, 10, 'cooked')).toBe(147);
    expect(amountForCarbGrams(zanahoria, 30, 'cooked')).toBe(441);
  });

  it('caso de aceptación combinador: 200 g arroz cocido + 120 g plátano + 20 g pan blanco ≈ 90 g CHO y redondea solo al final', () => {
    const items: MealComboItem[] = [
      { id: '1', foodId: 'arroz-blanco', amount: 200, mode: 'cooked' },
      { id: '2', foodId: 'platano', amount: 120, mode: 'cooked' },
      { id: '3', foodId: 'pan-blanco', amount: 20, mode: 'cooked' },
    ];

    const result = calculateMealCombo(items);
    // 55.6 + 24.24 + 9.68 = 89.52 -> redondeo final 90 g CHO
    expect(result.rawNetCarbsGrams).toBeCloseTo(89.52, 2);
    expect(result.netCarbsGrams).toBe(90);

    // Modificar o retirar un ingrediente actualiza correctamente el total
    const withoutBread = calculateMealCombo(items.slice(0, 2));
    expect(withoutBread.netCarbsGrams).toBe(80); // 79.84 -> 80 g
  });

  it('conserva el estado propio de cada ingrediente ya añadido aunque cambie el selector global', () => {
    const mixed: MealComboItem[] = [
      { id: 'a', foodId: 'arroz-blanco', amount: 200, mode: 'cooked' }, // 55.6 g CHO
      { id: 'b', foodId: 'arroz-blanco', amount: 50, mode: 'dry' }, // 39.35 g CHO
    ];
    const res = calculateMealCombo(mixed);
    expect(res.items[0].stateLabel).toBe('cocido');
    expect(res.items[1].stateLabel).toBe('en seco/crudo');
    expect(res.netCarbsGrams).toBe(95); // 94.95 -> 95 g
  });

  it('convierte gramos a bloques de forma inversa consistente', () => {
    const avena = FOODS.find((f) => f.id === 'avena-copos')!;
    expect(blocksForAmount(avena, 52, 'cooked')).toBeCloseTo(1.01, 1);
  });

  it('reutiliza el combinador para Mi Bowl conservando CHO, proteína y fibra', () => {
    const greenBowl = calculateBowlNutrition(BOWL_PRESETS.green);
    const amberBowl = calculateBowlNutrition(BOWL_PRESETS.amber);
    const redBowl = calculateBowlNutrition(BOWL_PRESETS.red);

    expect(greenBowl.netCarbsGrams).toBeGreaterThanOrEqual(66);
    expect(greenBowl.netCarbsGrams).toBeLessThanOrEqual(76);

    expect(amberBowl.netCarbsGrams).toBeGreaterThanOrEqual(86);
    expect(amberBowl.netCarbsGrams).toBeLessThanOrEqual(94);
    expect(amberBowl.proteinGrams).toBeGreaterThanOrEqual(45);
    expect(amberBowl.fiberGrams).toBeGreaterThanOrEqual(11);

    expect(redBowl.netCarbsGrams).toBeGreaterThanOrEqual(125);
    expect(redBowl.netCarbsGrams).toBeLessThanOrEqual(136);
  });
});
