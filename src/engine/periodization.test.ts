import { describe, expect, it } from 'vitest';
import {
  calculateWeekPlan,
  computeGlycolyticStreak,
  DEFAULT_PROFILE,
  DEFAULT_WEEK,
  getNextMealIdForNow,
  type AfternoonOverride,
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

  it('permite elegir manualmente los CHO de la merienda cuando está activa y reparte el resto entre comida y cena', () => {
    const applyThuAfternoon = (override?: AfternoonOverride) => {
      const nextWeek: DaySchedule[] = DEFAULT_WEEK.map((d) =>
        d.dayIndex === 3 ? { ...d, afternoonOverride: override } : d
      );
      return calculateWeekPlan(nextWeek, DEFAULT_PROFILE).days[3];
    };

    // Base jueves HYROX: total 480 g (pre 45, post 120, comida 165, merienda 60, cena 90)
    const base = applyThuAfternoon(undefined);
    expect(base.totalGrams).toBe(480);
    expect(base.afternoon.available).toBe(true);
    expect(base.afternoon.suggestedGrams).toBe(60);
    expect(base.afternoon.isCustomized).toBe(false);
    expect(base.meals.find((m) => m.id === 'lunch')!.grams).toBe(165);
    expect(base.meals.find((m) => m.id === 'afternoon')!.grams).toBe(60);
    expect(base.meals.find((m) => m.id === 'dinner')!.grams).toBe(90);

    // Reducir merienda a 30 g -> total intacto (480 g), resto (285 g) repartido en proporción 165:90 (184 g y 101 g)
    const less = applyThuAfternoon({ takenGrams: 30 });
    expect(less.totalGrams).toBe(480);
    expect(less.afternoon.isCustomized).toBe(true);
    expect(less.meals.find((m) => m.id === 'pre')!.grams).toBe(45);
    expect(less.meals.find((m) => m.id === 'post')!.grams).toBe(120);
    expect(less.meals.find((m) => m.id === 'afternoon')!.grams).toBe(30);
    expect(less.meals.find((m) => m.id === 'lunch')!.grams).toBe(184);
    expect(less.meals.find((m) => m.id === 'dinner')!.grams).toBe(101);
    expect(less.activeMeals.reduce((acc, m) => acc + m.grams, 0)).toBe(480);

    // Subir merienda a 90 g -> total intacto (480 g), resto (225 g) repartido en proporción 165:90 (146 g y 79 g)
    const more = applyThuAfternoon({ takenGrams: 90 });
    expect(more.totalGrams).toBe(480);
    expect(more.meals.find((m) => m.id === 'afternoon')!.grams).toBe(90);
    expect(more.meals.find((m) => m.id === 'lunch')!.grams).toBe(146);
    expect(more.meals.find((m) => m.id === 'dinner')!.grams).toBe(79);
    expect(more.activeMeals.reduce((acc, m) => acc + m.grams, 0)).toBe(480);

    // Merienda a 0 g -> total intacto (480 g), 4 tomas activas, control sigue disponible
    const zero = applyThuAfternoon({ takenGrams: 0 });
    expect(zero.totalGrams).toBe(480);
    expect(zero.afternoon.available).toBe(true);
    expect(zero.activeMeals.length).toBe(4);
    expect(zero.meals.find((m) => m.id === 'lunch')!.grams).toBe(204);
    expect(zero.meals.find((m) => m.id === 'dinner')!.grams).toBe(111);

    // Introducir el mismo valor sugerido (60 g) mantiene el cálculo anterior intacto
    const same = applyThuAfternoon({ takenGrams: 60 });
    expect(same.totalGrams).toBe(480);
    expect(same.afternoon.isCustomized).toBe(false);
    expect(same.meals.find((m) => m.id === 'lunch')!.grams).toBe(165);
    expect(same.meals.find((m) => m.id === 'dinner')!.grams).toBe(90);
  });

  it('mantiene el cálculo intacto en días sin merienda visible y conserva proporción en miércoles con racha', () => {
    // Miércoles (racha 3 días, merienda sugerida 15 g, comida 135 g, cena 120 g, total 390 g)
    const wedCustomWeek: DaySchedule[] = DEFAULT_WEEK.map((d) =>
      d.dayIndex === 2 ? { ...d, afternoonOverride: { takenGrams: 45 } } : d
    );
    const wed = calculateWeekPlan(wedCustomWeek, DEFAULT_PROFILE).days[2];
    expect(wed.afternoon.available).toBe(true);
    expect(wed.totalGrams).toBe(390);
    expect(wed.meals.find((m) => m.id === 'afternoon')!.grams).toBe(45);
    expect(wed.meals.find((m) => m.id === 'lunch')!.grams).toBe(119);
    expect(wed.meals.find((m) => m.id === 'dinner')!.grams).toBe(106);

    // Lunes y sábado (sin merienda visible): ignora cualquier override residual y mantiene el cálculo intacto
    const nonActiveWeek: DaySchedule[] = DEFAULT_WEEK.map((d) =>
      d.dayIndex === 0 || d.dayIndex === 5
        ? { ...d, afternoonOverride: { takenGrams: 50 } }
        : d
    );
    const plan = calculateWeekPlan(nonActiveWeek, DEFAULT_PROFILE);
    expect(plan.days[0].afternoon.available).toBe(false);
    expect(plan.days[0].totalGrams).toBe(360);
    expect(plan.days[0].meals.find((m) => m.id === 'lunch')!.grams).toBe(135);
    expect(plan.days[0].meals.find((m) => m.id === 'dinner')!.grams).toBe(105);

    expect(plan.days[5].afternoon.available).toBe(false);
    expect(plan.days[5].totalGrams).toBe(240);
  });
});
