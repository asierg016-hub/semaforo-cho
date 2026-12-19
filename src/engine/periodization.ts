export type SessionLevel = 'green' | 'amber_light' | 'amber' | 'red';

export type TrafficColor = 'green' | 'amber' | 'red';

export type TimeSlot = 'early_morning' | 'mid_morning' | 'afternoon';

export type BreakfastMode = 'bowl' | 'normal';

// Legacy field preserved for backward compatibility with existing saved schedules
export type OptionalPreAction = 'take' | 'omit' | 'move_post' | 'move_lunch' | 'move_dinner';

export type PreDiffDisposition = 'discount' | 'move_post' | 'move_lunch' | 'move_dinner';

export interface PreWorkoutOverride {
  takenGrams: number;
  disposition: PreDiffDisposition;
}

export interface AfternoonOverride {
  takenGrams: number;
}

export type MealSlotId = 'pre' | 'post' | 'lunch' | 'afternoon' | 'dinner';

export interface DaySchedule {
  dayIndex: number; // 0 = Lunes ... 6 = Domingo
  label: string;
  shortLabel: string;
  level: SessionLevel;
  timeSlot: TimeSlot;
  breakfastMode?: BreakfastMode;
  optionalPreAction?: OptionalPreAction; // compatibilidad con datos anteriores
  preWorkoutOverride?: PreWorkoutOverride;
  afternoonOverride?: AfternoonOverride;
  note: string;
}

export interface UserProfile {
  weightKg: number;
  masterAdjustmentBlocks: number; // -1, -0.5, 0, +0.5, +1 (pasos de 15 g)
  blockGrams: number; // 30 g CHO netos por unidad interna
}

export interface MealTarget {
  id: MealSlotId;
  title: string;
  subtitle: string;
  blocks: number;
  grams: number;
  lowFiberRecommended: boolean;
  optional: boolean;
  preparesEarlyTomorrow?: boolean;
  badge?: string;
}

export interface FatGuidance {
  level: 'generous' | 'moderate' | 'light';
  color: TrafficColor;
  label: string;
  portions: string;
  detail: string;
}

export interface PreWorkoutState {
  available: boolean;
  suggestedGrams: number;
  takenGrams: number;
  diffGrams: number; // suggestedGrams - takenGrams (>= 0)
  disposition: PreDiffDisposition;
  isCustomized: boolean;
  summaryText: string;
}

export interface AfternoonState {
  available: boolean;
  suggestedGrams: number;
  takenGrams: number;
  customGrams: number | null;
  maxGrams: number;
  deltaGrams: number; // takenGrams - suggestedGrams
  lunchDeltaGrams: number;
  dinnerDeltaGrams: number;
  isCustomized: boolean;
  summaryText: string;
}

export interface DayPlan {
  dayIndex: number;
  label: string;
  shortLabel: string;
  today: DaySchedule;
  tomorrow: DaySchedule;
  usesBowl: boolean;
  dayColor: TrafficColor;
  dinnerColor: TrafficColor;
  dinnerDiffersFromDay: boolean;
  dinnerPreparesEarlyTomorrow: boolean;
  preWorkout: PreWorkoutState;
  afternoon: AfternoonState;
  /** Campos de conveniencia conservados para compatibilidad */
  optionalPreAvailable: boolean;
  optionalPreAction: OptionalPreAction;
  optionalPreBaseGrams: number;
  streakCount: number;
  streakBonusApplied: boolean;
  recoveryFloorApplied: boolean;
  meals: MealTarget[];
  activeMeals: MealTarget[];
  totalBlocks: number;
  totalGrams: number;
  gramsPerKg: number;
  proteinGrams: number;
  fatGuidance: FatGuidance;
  insights: string[];
}

export interface WeekPlan {
  days: DayPlan[];
  totalBlocks: number;
  avgBlocks: number;
  avgGrams: number;
  avgGramsPerKg: number;
  colorCounts: Record<TrafficColor, number>;
}

export const TRAFFIC_LOAD_LABEL: Record<TrafficColor, string> = {
  green: 'Carga baja',
  amber: 'Carga media',
  red: 'Carga alta',
};

export const SESSION_LEVEL_META: Record<
  SessionLevel,
  {
    color: TrafficColor;
    loadLabel: string;
    name: string;
    shortName: string;
    description: string;
    examples: string;
  }
> = {
  green: {
    color: 'green',
    loadLabel: 'Carga baja',
    name: 'Carga baja · Descanso',
    shortName: 'Baja',
    description: 'Día sin entrenamiento o actividad ligera.',
    examples: 'Descanso total, paseo o movilidad',
  },
  amber_light: {
    color: 'amber',
    loadLabel: 'Carga media',
    name: 'Carga media · Suave',
    shortName: 'Media suave',
    description: 'Sesión aeróbica suave o técnica con demanda moderada. Permite entrenar en ayunas.',
    examples: 'Carrera Z2 ≤60 min, clase con predominio de técnica y WOD corto',
  },
  amber: {
    color: 'amber',
    loadLabel: 'Carga media',
    name: 'Carga media · Estándar',
    shortName: 'Media',
    description: 'Sesión habitual de CrossFit, intervalos moderados o rodaje más largo.',
    examples: 'CrossFit 60 min, carrera de intervalos moderados, Z2 de 65–75 min',
  },
  red: {
    color: 'red',
    loadLabel: 'Carga alta',
    name: 'Carga alta · Exigente',
    shortName: 'Alta',
    description: 'Sesión larga o muy demandante. Sube la pauta del día y la cena previa si entrenas temprano.',
    examples: 'Simulación HYROX sostenida, tirada >75 min, series muy exigentes o doble sesión',
  },
};

export const TIME_SLOT_META: Record<TimeSlot, { label: string; shortLabel: string }> = {
  early_morning: { label: 'Mañana temprano (6:30–9:00)', shortLabel: 'Mañana' },
  mid_morning: { label: 'Media mañana (10:00–12:30)', shortLabel: 'Media mañana' },
  afternoon: { label: 'Tarde (17:00–20:30)', shortLabel: 'Tarde' },
};

export const DEFAULT_PROFILE: UserProfile = {
  weightKg: 79,
  masterAdjustmentBlocks: 0,
  blockGrams: 30,
};

export const DEFAULT_WEEK: DaySchedule[] = [
  { dayIndex: 0, label: 'Lunes', shortLabel: 'Lun', level: 'amber', timeSlot: 'early_morning', breakfastMode: 'bowl', note: 'CrossFit' },
  { dayIndex: 1, label: 'Martes', shortLabel: 'Mar', level: 'amber', timeSlot: 'early_morning', breakfastMode: 'bowl', note: 'Intervalos moderados' },
  { dayIndex: 2, label: 'Miércoles', shortLabel: 'Mié', level: 'amber', timeSlot: 'early_morning', breakfastMode: 'bowl', note: 'CrossFit' },
  { dayIndex: 3, label: 'Jueves', shortLabel: 'Jue', level: 'red', timeSlot: 'early_morning', breakfastMode: 'bowl', note: 'Específico HYROX' },
  { dayIndex: 4, label: 'Viernes', shortLabel: 'Vie', level: 'amber_light', timeSlot: 'early_morning', breakfastMode: 'normal', note: 'Carrera Zona 2 · 55 min' },
  { dayIndex: 5, label: 'Sábado', shortLabel: 'Sáb', level: 'green', timeSlot: 'early_morning', breakfastMode: 'normal', note: 'Descanso' },
  { dayIndex: 6, label: 'Domingo', shortLabel: 'Dom', level: 'green', timeSlot: 'early_morning', breakfastMode: 'normal', note: 'Descanso' },
];

const REFERENCE_WEIGHT_KG = 78.5;

export function roundHalf(value: number): number {
  return Math.round(value * 2) / 2;
}

export function levelToColor(level: SessionLevel): TrafficColor {
  return SESSION_LEVEL_META[level].color;
}

function isDemandingDay(level: SessionLevel): boolean {
  return level === 'amber' || level === 'red';
}

export function computeGlycolyticStreak(week: DaySchedule[], dayIndex: number): number {
  if (!isDemandingDay(week[dayIndex].level)) return 0;
  let streak = 0;
  for (let offset = 0; offset < 7; offset++) {
    const idx = (dayIndex - offset + 7) % 7;
    if (isDemandingDay(week[idx].level)) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

export function computeFatGuidance(totalGrams: number): FatGuidance {
  if (totalGrams <= 285) {
    return {
      level: 'generous',
      color: 'green',
      label: 'Grasas más generosas',
      portions: '3–4 raciones/día',
      detail: 'Aceite de oliva, frutos secos, aguacate, huevos o pescado azul para mantener la saciedad.',
    };
  }
  if (totalGrams <= 405) {
    return {
      level: 'moderate',
      color: 'amber',
      label: 'Grasas moderadas',
      portions: '2–3 raciones/día',
      detail: 'Aceite habitual de cocinado más un acompañamiento ligero (aguacate o frutos secos).',
    };
  }
  return {
    level: 'light',
    color: 'red',
    label: 'Grasas más contenidas',
    portions: '1–2 raciones/día',
    detail: 'Modera las grasas añadidas para hacer más cómoda la digestión de los carbohidratos.',
  };
}

function getEarlyTomorrowDinnerBase(tomorrowLevel: SessionLevel): {
  blocks: number;
  lowFiber: boolean;
  color: TrafficColor;
} {
  switch (tomorrowLevel) {
    case 'green':
      return { blocks: 2.0, lowFiber: false, color: 'green' };
    case 'amber_light':
      return { blocks: 2.5, lowFiber: false, color: 'amber' };
    case 'amber':
      return { blocks: 3.5, lowFiber: false, color: 'amber' };
    case 'red':
      return { blocks: 4.0, lowFiber: true, color: 'red' };
  }
}

function getAfternoonPostTrainingDinner(todayLevel: SessionLevel): {
  blocks: number;
  lowFiber: boolean;
  color: TrafficColor;
} {
  switch (todayLevel) {
    case 'green':
      return { blocks: 2.0, lowFiber: false, color: 'green' };
    case 'amber_light':
      return { blocks: 2.5, lowFiber: false, color: 'amber' };
    case 'amber':
      return { blocks: 3.0, lowFiber: false, color: 'amber' };
    case 'red':
      return { blocks: 4.0, lowFiber: false, color: 'red' };
  }
}

function getNonEarlyTomorrowDinner(
  todayLevel: SessionLevel,
  tomorrow: DaySchedule
): {
  blocks: number;
  color: TrafficColor;
  reason: string;
} {
  if (tomorrow.level === 'green') {
    if (todayLevel === 'red') {
      return {
        blocks: 3.0,
        color: 'amber',
        reason: 'Recuperación tras la carga alta de hoy (mañana descansas)',
      };
    }
    if (todayLevel === 'amber') {
      return {
        blocks: 2.5,
        color: 'amber',
        reason: 'Recuperación moderada tras el entreno de hoy; mañana descansas',
      };
    }
    return {
      blocks: 2.0,
      color: 'green',
      reason: 'Mañana descansas: cena más ligera en carbohidratos',
    };
  }

  const slotText = TIME_SLOT_META[tomorrow.timeSlot].shortLabel.toLowerCase();
  if (tomorrow.level === 'red') {
    return {
      blocks: 3.0,
      color: 'amber',
      reason: `Mañana entrenas por la ${slotText}: cena moderada sin precarga nocturna`,
    };
  }
  if (todayLevel === 'red') {
    return {
      blocks: 3.0,
      color: 'amber',
      reason: `Recuperación tras la carga alta de hoy (mañana entrenas en ${slotText})`,
    };
  }
  if (todayLevel === 'amber') {
    return {
      blocks: 2.5,
      color: 'amber',
      reason: `Recuperación moderada de hoy; mañana cargas antes de entrenar (${slotText})`,
    };
  }
  return {
    blocks: 2.0,
    color: 'green',
    reason: `Mañana entrenas en ${slotText}: repartirás la carga durante la jornada de mañana`,
  };
}

function resolvePreWorkoutOverride(
  today: DaySchedule,
  suggestedGrams: number
): PreWorkoutOverride | null {
  if (today.preWorkoutOverride) {
    const clamped = Math.max(
      0,
      Math.min(suggestedGrams, Math.round(today.preWorkoutOverride.takenGrams))
    );
    return {
      takenGrams: clamped,
      disposition: today.preWorkoutOverride.disposition,
    };
  }
  // Compatibilidad con registros antiguos de optionalPreAction
  if (today.optionalPreAction && today.optionalPreAction !== 'take') {
    const map: Record<Exclude<OptionalPreAction, 'take'>, PreDiffDisposition> = {
      omit: 'discount',
      move_post: 'move_post',
      move_lunch: 'move_lunch',
      move_dinner: 'move_dinner',
    };
    return {
      takenGrams: 0,
      disposition: map[today.optionalPreAction],
    };
  }
  return null;
}

export function formatPreWorkoutSummary(
  suggestedGrams: number,
  takenGrams: number,
  disposition: PreDiffDisposition
): string {
  const diff = Math.max(0, suggestedGrams - takenGrams);
  if (diff === 0) {
    return `Preentreno: ${suggestedGrams} g (sugerido)`;
  }

  const targetText =
    disposition === 'discount'
      ? `${diff} g descontados`
      : disposition === 'move_post'
        ? `${diff} g trasladados al desayuno`
        : disposition === 'move_lunch'
          ? `${diff} g trasladados a la comida`
          : `${diff} g trasladados a la cena`;

  if (takenGrams === 0) {
    return `En ayunas · ${targetText}`;
  }
  return `Preentreno: ${takenGrams} g · ${targetText}`;
}

function resolveAfternoonOverride(today: DaySchedule, maxGrams: number): number | null {
  if (
    today.afternoonOverride &&
    typeof today.afternoonOverride.takenGrams === 'number' &&
    Number.isFinite(today.afternoonOverride.takenGrams)
  ) {
    return Math.max(0, Math.min(maxGrams, Math.round(today.afternoonOverride.takenGrams)));
  }
  return null;
}

function formatSignedGrams(delta: number): string {
  if (delta > 0) return `+${delta} g`;
  if (delta < 0) return `−${Math.abs(delta)} g`;
  return '0 g';
}

export function formatAfternoonSummary(
  suggestedGrams: number,
  takenGrams: number,
  isCustomized: boolean,
  lunchDeltaGrams: number,
  dinnerDeltaGrams: number
): string {
  if (!isCustomized) {
    return `Merienda: ${suggestedGrams} g (sugerido)`;
  }

  const redistText = `Comida ${formatSignedGrams(lunchDeltaGrams)}, Cena ${formatSignedGrams(dinnerDeltaGrams)}`;
  if (takenGrams === 0) {
    return `Sin merienda (0 g) · ${redistText}`;
  }
  return `Merienda: ${takenGrams} g · ${redistText}`;
}

export function calculateDayPlan(
  week: DaySchedule[],
  dayIndex: number,
  profile: UserProfile = DEFAULT_PROFILE
): DayPlan {
  const today = week[dayIndex];
  const yesterday = week[(dayIndex + 6) % 7];
  const tomorrow = week[(dayIndex + 1) % 7];
  const blockGrams = profile.blockGrams || 30;
  const dayColor = levelToColor(today.level);
  const streakCount = computeGlycolyticStreak(week, dayIndex);
  const insights: string[] = [];

  let preBlocks = 0;
  let postBlocks = 0;
  let lunchBlocks = 0;
  let afternoonBlocks = 0;
  let dinnerBlocks = 0;

  let preLowFiber = false;
  let preOptional = false;
  let afternoonLowFiber = false;
  let dinnerLowFiber = false;
  let dinnerColor: TrafficColor = dayColor;
  let recoveryFloorApplied = false;
  let streakBonusApplied = false;

  const effectiveBreakfastMode: BreakfastMode =
    today.breakfastMode ?? (today.dayIndex >= 5 || today.level === 'green' ? 'normal' : 'bowl');
  const usesBowl = effectiveBreakfastMode === 'bowl';

  let preTitle = 'Preentreno (35–45 min)';
  let preSubtitle = 'Toma ligera antes de empezar + agua con sal y café si te apetece';
  let postTitle = usesBowl ? 'Postentreno (Bowl)' : 'Postentreno (Desayuno)';
  let postSubtitle = usesBowl
    ? 'Tu bowl habitual tras entrenar'
    : 'Desayuno normal tras entrenar (toca para montar la comida)';
  let lunchTitle = 'Comida';
  let lunchSubtitle = 'Proteína, verdura y acompañamiento de carbohidratos';
  let afternoonTitle = 'Merienda';
  let afternoonSubtitle = 'Apoyo en días exigentes o varios días seguidos de entreno';
  let dinnerTitle = 'Cena';
  let dinnerSubtitle = '';

  // 1. Reparto diurno según nivel de carga y franja horaria de HOY
  if (today.level === 'green') {
    preBlocks = 0;
    postTitle = usesBowl ? 'Desayuno (Bowl)' : 'Desayuno';
    postSubtitle = usesBowl
      ? 'Día de descanso: versión más ligera de tu bowl'
      : 'Día de descanso: desayuno normal';
    postBlocks = 2.5; // 75 g
    lunchBlocks = 3.5; // 105 g
    afternoonBlocks = 0;
  } else if (today.timeSlot === 'early_morning') {
    switch (today.level) {
      case 'amber_light':
        preBlocks = 0.5; // 15 g
        preOptional = true;
        preLowFiber = true;
        preSubtitle = 'Sugerencia en sesión suave: puedes ajustarla o entrenar en ayunas';
        postBlocks = 3.0; // 90 g
        postSubtitle = usesBowl
          ? 'Tu bowl base tras entrenar (75 g avena + fruta + kéfir)'
          : 'Desayuno normal tras entrenar (toca para montar opciones)';
        lunchBlocks = 3.5; // 105 g
        afternoonBlocks = 0;
        break;
      case 'amber':
        preBlocks = 1.0; // 30 g
        preLowFiber = true;
        preSubtitle = 'Toma rápida antes de entrenar (ej. tostada pan blanco con miel o fruta)';
        postBlocks = 3.0; // 90 g
        postSubtitle = usesBowl
          ? 'Tu bowl base tras entrenar (75 g avena + fruta + kéfir)'
          : 'Desayuno normal tras entrenar (toca para montar opciones)';
        lunchBlocks = 4.5; // 135 g
        afternoonBlocks = 0;
        break;
      case 'red':
        preBlocks = 1.5; // 45 g
        preLowFiber = true;
        preSubtitle = 'Toma rápida y baja en fibra antes de la sesión + agua con sal';
        postBlocks = 4.0; // 120 g
        postSubtitle = usesBowl
          ? 'Bowl ampliado (95 g avena + miel + tostada o ½ plátano)'
          : 'Desayuno amplio tras la sesión exigente';
        lunchBlocks = 5.0; // 150 g
        afternoonBlocks = 2.0; // 60 g
        afternoonSubtitle = 'Reparte carbohidratos por la tarde para no cargar toda la cena';
        break;
    }
  } else if (today.timeSlot === 'mid_morning') {
    preBlocks = 0;
    postTitle = usesBowl ? 'Desayuno previo (Bowl)' : 'Desayuno previo (90 min antes)';
    lunchTitle = 'Comida postentreno';
    switch (today.level) {
      case 'amber_light':
        postBlocks = 3.0; // 90 g
        postSubtitle = 'Desayuno completo antes de entrenar';
        lunchBlocks = 4.0; // 120 g
        afternoonBlocks = 0;
        break;
      case 'amber':
        postBlocks = 3.5; // 105 g
        postSubtitle = 'Desayuno principal previo al entrenamiento';
        lunchBlocks = 5.0; // 150 g
        afternoonBlocks = 0;
        break;
      case 'red':
        postBlocks = 4.5; // 135 g
        postSubtitle = 'Desayuno amplio y ligero en grasa/fibra antes de entrenar';
        lunchBlocks = 6.0; // 180 g
        afternoonBlocks = 2.0; // 60 g
        afternoonSubtitle = 'Apoyo de recuperación por la tarde';
        break;
    }
  } else {
    preBlocks = 0;
    postTitle = usesBowl ? 'Desayuno (Bowl)' : 'Desayuno';
    postSubtitle = 'Desayuno normal para la mañana';
    lunchTitle = 'Comida (previa al entreno)';
    afternoonTitle = 'Preentreno tarde (60–90 min antes)';
    afternoonLowFiber = true;
    switch (today.level) {
      case 'amber_light':
        postBlocks = 2.5; // 75 g
        lunchBlocks = 3.5; // 105 g
        afternoonBlocks = 1.0; // 30 g
        afternoonSubtitle = 'Toma ligera y fácil de digerir antes de entrenar';
        break;
      case 'amber':
        postBlocks = 3.0; // 90 g
        lunchBlocks = 4.0; // 120 g
        afternoonBlocks = 1.5; // 45 g
        afternoonSubtitle = 'Toma fácil de digerir antes de la sesión de tarde';
        break;
      case 'red':
        postBlocks = 3.5; // 105 g
        lunchBlocks = 5.5; // 165 g
        afternoonBlocks = 2.5; // 75 g
        afternoonSubtitle = 'Toma previa rápida y baja en fibra + agua con sal';
        break;
    }
  }

  // 2. Cena — prepara mañana si mañana entrenas temprano (motivo mencionado UNA sola vez)
  const tomorrowIsEarlySession = tomorrow.level !== 'green' && tomorrow.timeSlot === 'early_morning';
  let dinnerPreparesEarlyTomorrow = false;
  const tomorrowSessionName =
    tomorrow.note.trim() || SESSION_LEVEL_META[tomorrow.level].loadLabel.toLowerCase();

  if (today.timeSlot === 'afternoon' && today.level !== 'green') {
    const todayRec = getAfternoonPostTrainingDinner(today.level);
    const tomorrowPrep = tomorrowIsEarlySession
      ? getEarlyTomorrowDinnerBase(tomorrow.level)
      : { blocks: 0, lowFiber: false, color: todayRec.color };

    dinnerBlocks = Math.max(todayRec.blocks, tomorrowPrep.blocks);
    dinnerLowFiber = tomorrowPrep.lowFiber;
    dinnerColor = tomorrowPrep.blocks > todayRec.blocks ? tomorrowPrep.color : todayRec.color;
    dinnerPreparesEarlyTomorrow = tomorrowIsEarlySession && tomorrowPrep.blocks >= todayRec.blocks;
    dinnerTitle = 'Cena postentreno';
    dinnerSubtitle = tomorrowIsEarlySession
      ? `Recupera hoy y prepara ${tomorrowSessionName} mañana temprano`
      : 'Comida principal de recuperación tras el entreno de la tarde';
  } else if (tomorrowIsEarlySession) {
    const prep = getEarlyTomorrowDinnerBase(tomorrow.level);
    dinnerBlocks = prep.blocks;
    dinnerLowFiber = prep.lowFiber;
    dinnerColor = prep.color;
    dinnerPreparesEarlyTomorrow = true;
    dinnerTitle = 'Cena';
    dinnerSubtitle = `Mañana tienes ${tomorrowSessionName} temprano`;

    if (today.level === 'red' && dinnerBlocks < 3.0) {
      dinnerBlocks = 3.0;
      dinnerColor = 'amber';
      recoveryFloorApplied = true;
      dinnerSubtitle = `Recuperación tras la carga alta de hoy · mañana tienes ${tomorrowSessionName} temprano`;
    }
  } else {
    const nonEarly = getNonEarlyTomorrowDinner(today.level, tomorrow);
    dinnerBlocks = nonEarly.blocks;
    dinnerColor = nonEarly.color;
    dinnerTitle = 'Cena';
    dinnerSubtitle = nonEarly.reason;
    if (today.level === 'red' && tomorrow.level !== 'red') {
      recoveryFloorApplied = true;
    }
  }

  // 3. Regla de transición tras un día de carga alta
  if (yesterday.level === 'red' && today.level === 'amber_light') {
    lunchBlocks += 0.5;
    insights.push(
      `El día anterior (${yesterday.shortLabel}) tiene carga alta. La plantilla añade 15 g orientativos a la comida.`
    );
  }

  // 4. Regla de ≥3 días exigentes seguidos
  if (streakCount >= 3 && isDemandingDay(today.level)) {
    streakBonusApplied = true;
    if (today.level === 'amber') {
      afternoonBlocks += 0.5;
      afternoonSubtitle = `Has marcado ${streakCount} sesiones exigentes seguidas (+15 g orientativos)`;
      insights.push(
        `Has marcado ${streakCount} sesiones exigentes seguidas. La plantilla añade 15 g a la merienda (orientación ajustable).`
      );
    } else {
      lunchBlocks += 0.5;
      insights.push(
        `Has marcado ${streakCount} sesiones exigentes seguidas. La plantilla añade 15 g a la comida (orientación ajustable).`
      );
    }
  }

  // 5. Escalado suave por peso (respecto a 78,5 kg) + Ajuste quincenal del usuario
  const baseTotalBeforePreAdjust =
    preBlocks + postBlocks + lunchBlocks + afternoonBlocks + dinnerBlocks;
  const weightDeltaBlocks = roundHalf(
    baseTotalBeforePreAdjust * (profile.weightKg / REFERENCE_WEIGHT_KG - 1)
  );
  const totalAdjustment = roundHalf(weightDeltaBlocks + profile.masterAdjustmentBlocks);

  if (totalAdjustment !== 0) {
    const lunchDelta =
      Math.abs(totalAdjustment) >= 1 ? roundHalf(totalAdjustment / 2) : totalAdjustment;
    const secondaryDelta = roundHalf(totalAdjustment - lunchDelta);

    lunchBlocks = Math.max(1.5, roundHalf(lunchBlocks + lunchDelta));
    if (secondaryDelta !== 0) {
      dinnerBlocks = Math.max(1.5, roundHalf(dinnerBlocks + secondaryDelta));
    }
  }

  // Convertimos a gramos exactos por comida ANTES de aplicar el ajuste personalizado de preentreno
  let preGrams = Math.round(preBlocks * blockGrams);
  let postGrams = Math.round(postBlocks * blockGrams);
  let lunchGrams = Math.round(lunchBlocks * blockGrams);
  let afternoonGrams = Math.round(afternoonBlocks * blockGrams);
  let dinnerGrams = Math.round(dinnerBlocks * blockGrams);

  // 6. Ajuste flexible de preentreno en TODAS las sesiones que lo incluyen (preGrams > 0)
  const preAvailable = preGrams > 0;
  const preSuggestedGrams = preGrams;
  const resolvedOverride = preAvailable
    ? resolvePreWorkoutOverride(today, preSuggestedGrams)
    : null;
  const preTakenGrams = resolvedOverride ? resolvedOverride.takenGrams : preSuggestedGrams;
  const preDisposition: PreDiffDisposition = resolvedOverride
    ? resolvedOverride.disposition
    : 'discount';
  const preDiffGrams = Math.max(0, preSuggestedGrams - preTakenGrams);

  if (preAvailable && preDiffGrams > 0) {
    preGrams = preTakenGrams;
    if (preDisposition === 'move_post') {
      postGrams += preDiffGrams;
      postSubtitle = `${postSubtitle} (+${preDiffGrams} g del preentreno)`;
    } else if (preDisposition === 'move_lunch') {
      lunchGrams += preDiffGrams;
      lunchSubtitle = `${lunchSubtitle} (+${preDiffGrams} g del preentreno)`;
    } else if (preDisposition === 'move_dinner') {
      dinnerGrams += preDiffGrams;
      dinnerSubtitle = `${dinnerSubtitle} (+${preDiffGrams} g del preentreno)`;
    }
  }

  const preWorkout: PreWorkoutState = {
    available: preAvailable,
    suggestedGrams: preSuggestedGrams,
    takenGrams: preTakenGrams,
    diffGrams: preDiffGrams,
    disposition: preDisposition,
    isCustomized: preAvailable && preDiffGrams > 0,
    summaryText: preAvailable
      ? formatPreWorkoutSummary(preSuggestedGrams, preTakenGrams, preDisposition)
      : '',
  };

  // 7. Ajuste manual de merienda cuando está activa o visible (afternoonGrams > 0)
  // Mantiene el total diario calculado, resta la merienda elegida y reparte el resto
  // entre comida y cena respetando la proporción de reparto actual de la app.
  const afternoonAvailable = afternoonGrams > 0;
  const afternoonSuggestedGrams = afternoonGrams;
  const dailyTotalBeforeAfternoon =
    preGrams + postGrams + lunchGrams + afternoonSuggestedGrams + dinnerGrams;
  const fixedMorningGrams = preGrams + postGrams;
  const afternoonMaxGrams = afternoonAvailable
    ? Math.max(afternoonSuggestedGrams, dailyTotalBeforeAfternoon - fixedMorningGrams)
    : 0;

  const resolvedAfternoonCustomGrams = afternoonAvailable
    ? resolveAfternoonOverride(today, afternoonMaxGrams)
    : null;
  const afternoonTakenGrams =
    resolvedAfternoonCustomGrams !== null ? resolvedAfternoonCustomGrams : afternoonSuggestedGrams;
  const afternoonIsCustomized =
    afternoonAvailable &&
    resolvedAfternoonCustomGrams !== null &&
    afternoonTakenGrams !== afternoonSuggestedGrams;

  let afternoonLunchDeltaGrams = 0;
  let afternoonDinnerDeltaGrams = 0;

  if (afternoonIsCustomized) {
    const baseLunch = lunchGrams;
    const baseDinner = dinnerGrams;
    const baseLunchAndDinner = baseLunch + baseDinner;
    const remainingForLunchAndDinner = Math.max(
      0,
      dailyTotalBeforeAfternoon - fixedMorningGrams - afternoonTakenGrams
    );

    const nextLunchGrams =
      baseLunchAndDinner > 0
        ? Math.round((remainingForLunchAndDinner * baseLunch) / baseLunchAndDinner)
        : Math.round(remainingForLunchAndDinner / 2);
    const nextDinnerGrams = remainingForLunchAndDinner - nextLunchGrams;

    afternoonLunchDeltaGrams = nextLunchGrams - baseLunch;
    afternoonDinnerDeltaGrams = nextDinnerGrams - baseDinner;

    afternoonGrams = afternoonTakenGrams;
    lunchGrams = nextLunchGrams;
    dinnerGrams = nextDinnerGrams;

    if (afternoonLunchDeltaGrams !== 0) {
      lunchSubtitle = `${lunchSubtitle} (${formatSignedGrams(afternoonLunchDeltaGrams)} por merienda)`;
    }
    if (afternoonDinnerDeltaGrams !== 0) {
      dinnerSubtitle = `${dinnerSubtitle} (${formatSignedGrams(afternoonDinnerDeltaGrams)} por merienda)`;
    }
  }

  const afternoon: AfternoonState = {
    available: afternoonAvailable,
    suggestedGrams: afternoonSuggestedGrams,
    takenGrams: afternoonTakenGrams,
    customGrams: resolvedAfternoonCustomGrams,
    maxGrams: afternoonMaxGrams,
    deltaGrams: afternoonTakenGrams - afternoonSuggestedGrams,
    lunchDeltaGrams: afternoonLunchDeltaGrams,
    dinnerDeltaGrams: afternoonDinnerDeltaGrams,
    isCustomized: afternoonIsCustomized,
    summaryText: afternoonAvailable
      ? formatAfternoonSummary(
          afternoonSuggestedGrams,
          afternoonTakenGrams,
          afternoonIsCustomized,
          afternoonLunchDeltaGrams,
          afternoonDinnerDeltaGrams
        )
      : '',
  };

  // Orientación para sesiones movidas a la tarde (sin repetir el motivo de la cena temprana)
  if (today.level === 'red' && today.timeSlot === 'afternoon') {
    insights.push(
      'Al entrenar carga alta por la tarde, la carga previa se reparte entre desayuno, comida y merienda, y la cena asume la recuperación principal.'
    );
  }

  const meals: MealTarget[] = [
    {
      id: 'pre',
      title: preTitle,
      subtitle: preSubtitle,
      blocks: Number((preGrams / blockGrams).toFixed(2)),
      grams: preGrams,
      lowFiberRecommended: preLowFiber,
      optional: preOptional,
      badge: preLowFiber ? 'Baja fibra' : undefined,
    },
    {
      id: 'post',
      title: postTitle,
      subtitle: postSubtitle,
      blocks: Number((postGrams / blockGrams).toFixed(2)),
      grams: postGrams,
      lowFiberRecommended: today.timeSlot === 'mid_morning' && today.level === 'red',
      optional: false,
      badge: today.timeSlot === 'mid_morning' && today.level === 'red' ? 'Baja fibra' : undefined,
    },
    {
      id: 'lunch',
      title: lunchTitle,
      subtitle: lunchSubtitle,
      blocks: Number((lunchGrams / blockGrams).toFixed(2)),
      grams: lunchGrams,
      lowFiberRecommended: false,
      optional: false,
    },
    {
      id: 'afternoon',
      title: afternoonTitle,
      subtitle: afternoonSubtitle,
      blocks: Number((afternoonGrams / blockGrams).toFixed(2)),
      grams: afternoonGrams,
      lowFiberRecommended: afternoonLowFiber,
      optional: afternoonGrams === 0,
      badge: afternoonLowFiber
        ? 'Baja fibra'
        : afternoonIsCustomized
          ? 'Manual'
          : streakBonusApplied && today.level === 'amber'
            ? `+15 g (${streakCount} días)`
            : undefined,
    },
    {
      id: 'dinner',
      title: dinnerTitle,
      subtitle: dinnerSubtitle,
      blocks: Number((dinnerGrams / blockGrams).toFixed(2)),
      grams: dinnerGrams,
      lowFiberRecommended: dinnerLowFiber,
      optional: false,
      preparesEarlyTomorrow: dinnerPreparesEarlyTomorrow,
      badge: dinnerLowFiber ? 'Baja fibra' : undefined,
    },
  ];

  const activeMeals = meals.filter((m) => m.grams > 0);
  const totalGrams = activeMeals.reduce((acc, m) => acc + m.grams, 0);
  const totalBlocks = Number((totalGrams / blockGrams).toFixed(2));
  const gramsPerKg = Number((totalGrams / profile.weightKg).toFixed(1));
  const proteinGrams = Math.round(profile.weightKg * 1.9);
  const fatGuidance = computeFatGuidance(totalGrams);

  const legacyAction: OptionalPreAction =
    !preAvailable || preDiffGrams === 0
      ? 'take'
      : preDisposition === 'discount'
        ? 'omit'
        : preDisposition;

  return {
    dayIndex,
    label: today.label,
    shortLabel: today.shortLabel,
    today,
    tomorrow,
    usesBowl,
    dayColor,
    dinnerColor,
    dinnerDiffersFromDay: dayColor !== dinnerColor,
    dinnerPreparesEarlyTomorrow,
    preWorkout,
    afternoon,
    optionalPreAvailable: preAvailable,
    optionalPreAction: legacyAction,
    optionalPreBaseGrams: preSuggestedGrams,
    streakCount,
    streakBonusApplied,
    recoveryFloorApplied,
    meals,
    activeMeals,
    totalBlocks,
    totalGrams,
    gramsPerKg,
    proteinGrams,
    fatGuidance,
    insights,
  };
}

export function getNextMealIdForNow(day: DayPlan, hourFloat: number): MealSlotId | null {
  if (day.activeMeals.length === 0) return null;
  if (hourFloat >= 23) return null;

  const has = (id: MealSlotId) => day.activeMeals.some((m) => m.id === id);

  let preferred: MealSlotId;
  if (day.today.level === 'green') {
    if (hourFloat < 11) preferred = 'post';
    else if (hourFloat < 16) preferred = 'lunch';
    else if (hourFloat < 19.5 && has('afternoon')) preferred = 'afternoon';
    else preferred = 'dinner';
  } else if (day.today.timeSlot === 'early_morning') {
    if (hourFloat < 7 && has('pre')) preferred = 'pre';
    else if (hourFloat < 11) preferred = 'post';
    else if (hourFloat < 16) preferred = 'lunch';
    else if (hourFloat < 19.5 && has('afternoon')) preferred = 'afternoon';
    else preferred = 'dinner';
  } else if (day.today.timeSlot === 'mid_morning') {
    if (hourFloat < 11) preferred = 'post';
    else if (hourFloat < 16) preferred = 'lunch';
    else if (hourFloat < 19.5 && has('afternoon')) preferred = 'afternoon';
    else preferred = 'dinner';
  } else {
    if (hourFloat < 11) preferred = 'post';
    else if (hourFloat < 16) preferred = 'lunch';
    else if (hourFloat < 19 && has('afternoon')) preferred = 'afternoon';
    else preferred = 'dinner';
  }

  if (has(preferred)) return preferred;
  const order: MealSlotId[] = ['pre', 'post', 'lunch', 'afternoon', 'dinner'];
  const startIdx = order.indexOf(preferred);
  for (let i = startIdx; i < order.length; i++) {
    if (has(order[i])) return order[i];
  }
  return day.activeMeals[day.activeMeals.length - 1].id;
}

export function calculateWeekPlan(
  week: DaySchedule[],
  profile: UserProfile = DEFAULT_PROFILE
): WeekPlan {
  const days = week.map((_, idx) => calculateDayPlan(week, idx, profile));
  const totalGramsSum = days.reduce((acc, d) => acc + d.totalGrams, 0);
  const totalBlocks = Number((totalGramsSum / (profile.blockGrams || 30)).toFixed(1));
  const avgBlocks = Number((totalBlocks / 7).toFixed(1));
  const avgGrams = Math.round(totalGramsSum / 7);
  const avgGramsPerKg = Number((avgGrams / profile.weightKg).toFixed(1));

  const colorCounts: Record<TrafficColor, number> = { green: 0, amber: 0, red: 0 };
  for (const d of days) {
    colorCounts[d.dayColor]++;
  }

  return {
    days,
    totalBlocks,
    avgBlocks,
    avgGrams,
    avgGramsPerKg,
    colorCounts,
  };
}
