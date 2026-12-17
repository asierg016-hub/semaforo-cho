import { roundHalf } from './periodization';

// Valores internos preservados para 100 % compatibilidad con registros guardados
export type EnergyFeeling = 'low' | 'good' | 'heavy';

export interface CheckInEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  feeling: EnergyFeeling;
}

export type AutoregStatus = 'collecting' | 'increase' | 'decrease' | 'stable';

export interface AutoregReport {
  status: AutoregStatus;
  recentCount: number;
  recentAvgKg: number | null;
  prevAvgKg: number | null;
  weeklyDeltaKg: number | null;
  lowEnergyRatio: number;
  recommendedAdjustment: number; // en unidades internas (-1..+1 = -30..+30 g/día)
  recommendedDeltaGrams: number; // ej. +15, 0, -15
  shouldChange: boolean;
  headline: string;
  detail: string;
}

export const FEELING_META: Record<
  EnergyFeeling,
  { label: string; shortLabel: string; description: string }
> = {
  low: {
    label: 'Me faltó energía',
    shortLabel: 'Faltó energía',
    description: 'Sensación de cansancio durante la sesión o hambre persistente al final del día',
  },
  good: {
    label: 'Rendí como esperaba',
    shortLabel: 'Como esperaba',
    description: 'Buen ritmo de entrenamiento y recuperación acorde al plan',
  },
  heavy: {
    label: 'Terminé con margen',
    shortLabel: 'Con margen',
    description: 'Acabaste la sesión con buenas sensaciones y energía disponible',
  },
};

function parseDateMs(isoDate: string): number {
  const [y, m, d] = isoDate.split('-').map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
}

function clampAdjustment(val: number): number {
  return Math.max(-1, Math.min(1, roundHalf(val)));
}

/**
 * Analiza la tendencia de peso medio semanal (últimos 7 días vs 7 días previos)
 * junto con las sensaciones. Una sesión terminada con margen nunca dispara
 * por sí sola una reducción: el ajuste requiere tendencia de peso sostenida
 * y la decisión final siempre queda en manos del usuario.
 */
export function analyzeAutoregulation(
  entries: CheckInEntry[],
  currentAdjustment: number,
  blockGrams = 30
): AutoregReport {
  const toGrams = (adj: number) => Math.round(adj * blockGrams);

  if (entries.length === 0) {
    return {
      status: 'collecting',
      recentCount: 0,
      recentAvgKg: null,
      prevAvgKg: null,
      weeklyDeltaKg: null,
      lowEnergyRatio: 0,
      recommendedAdjustment: currentAdjustment,
      recommendedDeltaGrams: 0,
      shouldChange: false,
      headline: 'Sin registros todavía',
      detail:
        'Anota tu peso en ayunas y cómo te sentiste 3–4 mañanas por semana. Al comparar dos semanas podrás valorar si conviene ajustar la pauta diaria.',
    };
  }

  const sorted = [...entries].sort((a, b) => parseDateMs(a.date) - parseDateMs(b.date));
  const latestMs = parseDateMs(sorted[sorted.length - 1].date);
  const DAY_MS = 24 * 60 * 60 * 1000;

  const recent = sorted.filter((e) => {
    const diffDays = (latestMs - parseDateMs(e.date)) / DAY_MS;
    return diffDays >= 0 && diffDays < 7;
  });

  const previous = sorted.filter((e) => {
    const diffDays = (latestMs - parseDateMs(e.date)) / DAY_MS;
    return diffDays >= 7 && diffDays < 14;
  });

  const avg = (list: CheckInEntry[]) =>
    Number((list.reduce((acc, e) => acc + e.weightKg, 0) / list.length).toFixed(2));

  const recentAvgKg = recent.length > 0 ? avg(recent) : null;
  const prevAvgKg = previous.length > 0 ? avg(previous) : null;
  const weeklyDeltaKg =
    recentAvgKg !== null && prevAvgKg !== null
      ? Number((recentAvgKg - prevAvgKg).toFixed(2))
      : null;

  const lowEnergyCount = recent.filter((e) => e.feeling === 'low').length;
  const lowEnergyRatio = recent.length > 0 ? lowEnergyCount / recent.length : 0;

  // Sin dos semanas comparables, no proponemos cambios bruscos: informamos claramente.
  if (weeklyDeltaKg === null || recent.length < 2 || previous.length < 2) {
    const fatigueHint =
      recent.length >= 3 && lowEnergyRatio >= 0.6
        ? ` Has marcado «Me faltó energía» en ${lowEnergyCount} de los últimos ${recent.length} registros; si se repite la próxima semana, puedes valorar subir +15 g/día.`
        : '';
    return {
      status: 'collecting',
      recentCount: recent.length,
      recentAvgKg,
      prevAvgKg,
      weeklyDeltaKg,
      lowEnergyRatio,
      recommendedAdjustment: currentAdjustment,
      recommendedDeltaGrams: 0,
      shouldChange: false,
      headline: 'Recopilando dos semanas comparables',
      detail: `Necesitas al menos 2 registros esta semana y 2 la anterior para separar una tendencia real de las variaciones diarias de agua.${fatigueHint}`,
    };
  }

  // Tendencia de peso a la baja (sola si es clara >= 0,35 kg, o moderada >= 0,20 kg acompañada de falta de energía)
  if (weeklyDeltaKg <= -0.35 || (weeklyDeltaKg <= -0.2 && lowEnergyRatio >= 0.4)) {
    const rec = clampAdjustment(currentAdjustment + 0.5);
    const deltaG = toGrams(rec - currentAdjustment);
    return {
      status: 'increase',
      recentCount: recent.length,
      recentAvgKg,
      prevAvgKg,
      weeklyDeltaKg,
      lowEnergyRatio,
      recommendedAdjustment: rec,
      recommendedDeltaGrams: deltaG,
      shouldChange: rec !== currentAdjustment,
      headline: 'Peso medio a la baja · Orientación: +15 g/día',
      detail: `Tu media semanal ha bajado ${Math.abs(weeklyDeltaKg).toFixed(2).replace('.', ',')} kg${
        lowEnergyCount > 0 ? ` y has marcado falta de energía en ${lowEnergyCount} registro(s)` : ''
      }. Si quieres mantener peso y rendimiento, puedes probar a sumar +15 g/día.`,
    };
  }

  // Tendencia de peso claramente al alza (>= 0,35 kg) sin falta de energía
  // Nota: «Terminé con margen» NUNCA dispara por sí sola una reducción sin subida real de peso.
  if (weeklyDeltaKg >= 0.35 && lowEnergyRatio < 0.35) {
    const rec = clampAdjustment(currentAdjustment - 0.5);
    const deltaG = toGrams(rec - currentAdjustment);
    return {
      status: 'decrease',
      recentCount: recent.length,
      recentAvgKg,
      prevAvgKg,
      weeklyDeltaKg,
      lowEnergyRatio,
      recommendedAdjustment: rec,
      recommendedDeltaGrams: deltaG,
      shouldChange: rec !== currentAdjustment,
      headline: 'Peso medio al alza · Orientación: −15 g/día',
      detail: `Tu media semanal ha subido +${weeklyDeltaKg.toFixed(2).replace('.', ',')} kg sin señales de falta de energía. Si no buscas subir de peso, puedes valorar recortar −15 g/día.`,
    };
  }

  // Peso estable, pero con falta de energía repetida -> avisar con opción voluntaria (+15 g)
  if (recent.length >= 3 && lowEnergyRatio >= 0.6) {
    const rec = clampAdjustment(currentAdjustment + 0.5);
    const deltaG = toGrams(rec - currentAdjustment);
    return {
      status: 'increase',
      recentCount: recent.length,
      recentAvgKg,
      prevAvgKg,
      weeklyDeltaKg,
      lowEnergyRatio,
      recommendedAdjustment: rec,
      recommendedDeltaGrams: deltaG,
      shouldChange: rec !== currentAdjustment,
      headline: 'Peso estable con falta de energía · Valora +15 g/día',
      detail: `Tu peso medio se mantiene estable (${weeklyDeltaKg >= 0 ? '+' : ''}${weeklyDeltaKg.toFixed(2).replace('.', ',')} kg), pero has marcado «Me faltó energía» en ${lowEnergyCount} de ${recent.length} registros. Valora si añadir +15 g/día te ayuda a entrenar mejor.`,
    };
  }

  return {
    status: 'stable',
    recentCount: recent.length,
    recentAvgKg,
    prevAvgKg,
    weeklyDeltaKg,
    lowEnergyRatio,
    recommendedAdjustment: currentAdjustment,
    recommendedDeltaGrams: 0,
    shouldChange: false,
    headline: 'Peso y sensaciones estables',
    detail: `Tu media semanal varía ${weeklyDeltaKg >= 0 ? '+' : ''}${weeklyDeltaKg.toFixed(2).replace('.', ',')} kg y tus sensaciones son buenas. No hace falta cambiar la pauta actual.`,
  };
}
