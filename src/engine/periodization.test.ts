import { describe, expect, it } from 'vitest';
import {
  calculateWeekPlan,
  computeGlycolyticStreak,
  DEFAULT_PROFILE,
  DEFAULT_WEEK,
  getNextMealIdForNow,
  type DaySchedule,
  type PreWorkoutOverride,
} from './periodization';

describe('Motor de Periodización Semáforo CHO', () => {
  it('calcula correctamente la semana de ejemplo (79 kg, ajuste 0) sin repeticiones en la cena', () => {
    const plan = calculateWeekPlan(DEFAULT_WEEK, DEFAULT_PROFILE);

    expect(plan.days[0].totalGrams).toBe(360);
    expect(plan.days[1].totalGrams).toBe(360);

    // Miércoles: 390 g, cena 120 g con título simple «Cena», motivo único y sin badge repetitivo
    const wed = plan.days[2];
    expect(wed.totalGrams).toBe(390);
    const wedDinner = wed.meals.find((m) => m.id === 'dinner')!;
    expect(wedDinner.title).toBe('Cena');
    expect(wedDinner.grams).toBe(120);
    expect(wedDinner.subtitle).toBe('Mañana tienes Específico HYROX temprano');
    expect(wedDinner.badge).toBe('Baja fibra');
    expect(wed.insights.some((t) => t.toLowerCase().includes('cena'))).toBe(false);

    // Jueves: HYROX mañana -> 480 g con 45 g sugeridos de preentreno
    const thu = plan.days[3];
    expect(thu.totalGrams).toBe(480);
    expect(thu.preWorkout.available).toBe(true);
    expect(thu.preWorkout.suggestedGrams).toBe(45);
    expect(thu.preWorkout.takenGrams).toBe(45);

    // Viernes: 285 g con 15 g sugeridos de preentreno
    expect(plan.days[4].totalGrams).toBe(285);
    expect(plan.days[4].preWorkout.suggestedGrams).toBe(15);

    // Sábado: Descanso -> 240 g, 3 tomas, sin preentreno
    expect(plan.days[5].totalGrams).toBe(240);
    expect(plan.days[5].preWorkout.available).toBe(false);

    // Domingo: Descanso -> 285 g, cena 105 g prepara lunes CrossFit sin etiquetas repetidas
    const sun = plan.days[6];
    expect(sun.totalGrams).toBe(285);
    const sunDinner = sun.meals.find((m) => m.id === 'dinner')!;
    expect(sunDinner.title).toBe('Cena');
    expect(sunDinner.grams).toBe(105);
    expect(sunDinner.subtitle).toBe('Mañana tienes CrossFit temprano');
    expect(sunDinner.badge).toBeUndefined();
  });

  it('permite ajustar el preentreno en HYROX (480 g, 45 g previstos -> tomar 15 g: descontar = 450 g, desayuno = 480 g)', () => {
    const applyThuOverride = (override?: PreWorkoutOverride) => {
      const nextWeek: DaySchedule[] = DEFAULT_WEEK.map((d) =>
        d.dayIndex === 3 ? { ...d, preWorkoutOverride: override } : d
      );
      return calculateWeekPlan(nextWeek, DEFAULT_PROFILE).days[3];
    };

    // Sugerido: 480 g (pre 45, post 120)
    const base = applyThuOverride(undefined);
    expect(base.totalGrams).toBe(480);
    expect(base.meals.find((m) => m.id === 'pre')!.grams).toBe(45);
    expect(base.meals.find((m) => m.id === 'post')!.grams).toBe(120);

    // Tomar 15 g y descontar 30 g -> 450 g
    const discounted = applyThuOverride({ takenGrams: 15, disposition: 'discount' });
    expect(discounted.totalGrams).toBe(450);
    expect(discounted.meals.find((m) => m.id === 'pre')!.grams).toBe(15);
    expect(discounted.meals.find((m) => m.id === 'post')!.grams).toBe(120);
    expect(discounted.preWorkout.summaryText).toBe('Preentreno: 15 g · 30 g descontados');
    expect(discounted.activeMeals.reduce((a, m) => a + m.grams, 0)).toBe(450);

    // Tomar 15 g y trasladar 30 g al desayuno -> 480 g (desayuno 150 g)
    const movedPost = applyThuOverride({ takenGrams: 15, disposition: 'move_post' });
    expect(movedPost.totalGrams).toBe(480);
    expect(movedPost.meals.find((m) => m.id === 'pre')!.grams).toBe(15);
    expect(movedPost.meals.find((m) => m.id === 'post')!.grams).toBe(150);
    expect(movedPost.preWorkout.summaryText).toBe(
      'Preentreno: 15 g · 30 g trasladados al desayuno'
    );
    expect(movedPost.activeMeals.reduce((a, m) => a + m.grams, 0)).toBe(480);

    // Tomar 0 g (en ayunas) y descontar 45 g -> 435 g, 4 tomas activas
    const fasting = applyThuOverride({ takenGrams: 0, disposition: 'discount' });
    expect(fasting.totalGrams).toBe(435);
    expect(fasting.activeMeals.length).toBe(4);
    expect(fasting.preWorkout.summaryText).toBe('En ayunas · 45 g descontados');

    // Alternar de vuelta a descontar 15 g y luego a sugerido produce exactamente las mismas cifras
    expect(applyThuOverride({ takenGrams: 15, disposition: 'discount' }).totalGrams).toBe(450);
    expect(applyThuOverride({ takenGrams: 45, disposition: 'discount' }).totalGrams).toBe(480);
  });

  it('permite ajustar preentreno en CrossFit (30 g), intervalos (30 g) y Z2 suave (15 g)', () => {
    const plan = calculateWeekPlan(DEFAULT_WEEK, DEFAULT_PROFILE);
    expect(plan.days[0].preWorkout.available).toBe(true); // CrossFit lunes
    expect(plan.days[0].preWorkout.suggestedGrams).toBe(30);
    expect(plan.days[1].preWorkout.available).toBe(true); // Intervalos martes
    expect(plan.days[1].preWorkout.suggestedGrams).toBe(30);
    expect(plan.days[4].preWorkout.available).toBe(true); // Z2 viernes
    expect(plan.days[4].preWorkout.suggestedGrams).toBe(15);

    // Lunes CrossFit: tomar 10 g y trasladar 20 g a comida -> mantiene 360 g
    const monCustom: DaySchedule[] = DEFAULT_WEEK.map((d) =>
      d.dayIndex === 0
        ? { ...d, preWorkoutOverride: { takenGrams: 10, disposition: 'move_lunch' } }
        : d
    );
    const monDay = calculateWeekPlan(monCustom, DEFAULT_PROFILE).days[0];
    expect(monDay.totalGrams).toBe(360);
    expect(monDay.meals.find((m) => m.id === 'pre')!.grams).toBe(10);
    expect(monDay.meals.find((m) => m.id === 'lunch')!.grams).toBe(155);
  });

  it('mantiene compatibilidad con optionalPreAction antiguo en viernes (285 -> 270 -> 285 g)', () => {
    const omitWeek: DaySchedule[] = DEFAULT_WEEK.map((d) =>
      d.dayIndex === 4 ? { ...d, optionalPreAction: 'omit' } : d
    );
    const friOmit = calculateWeekPlan(omitWeek, DEFAULT_PROFILE).days[4];
    expect(friOmit.totalGrams).toBe(270);
    expect(friOmit.preWorkout.summaryText).toBe('En ayunas · 15 g descontados');
    expect(friOmit.activeMeals.length).toBe(3);

    const moveWeek: DaySchedule[] = DEFAULT_WEEK.map((d) =>
      d.dayIndex === 4 ? { ...d, optionalPreAction: 'move_post' } : d
    );
    const friMove = calculateWeekPlan(moveWeek, DEFAULT_PROFILE).days[4];
    expect(friMove.totalGrams).toBe(285);
    expect(friMove.meals.find((m) => m.id === 'post')!.grams).toBe(105);
  });

  it('mueve HYROX de jueves mañana a tarde preservando coherencia (Mié 360 g, Jue 480 g)', () => {
    const afternoonWeek: DaySchedule[] = DEFAULT_WEEK.map((d) =>
      d.dayIndex === 3 ? { ...d, timeSlot: 'afternoon' } : d
    );
    const plan = calculateWeekPlan(afternoonWeek, DEFAULT_PROFILE);
    expect(plan.days[2].totalGrams).toBe(360);
    expect(plan.days[3].totalGrams).toBe(480);
    expect(plan.days[3].preWorkout.available).toBe(false);
  });

  it('identifica próxima comida y racha circular correctamente', () => {
    const plan = calculateWeekPlan(DEFAULT_WEEK, DEFAULT_PROFILE);
    expect(getNextMealIdForNow(plan.days[3], 6.25)).toBe('pre');
    expect(getNextMealIdForNow(plan.days[0], 17.5)).toBe('dinner');

    const wrapWeek: DaySchedule[] = DEFAULT_WEEK.map((d) =>
      d.dayIndex === 6 ? { ...d, level: 'amber' } : d
    );
    expect(computeGlycolyticStreak(wrapWeek, 0)).toBe(2);
    expect(computeGlycolyticStreak(wrapWeek, 1)).toBe(3);
  });
});
