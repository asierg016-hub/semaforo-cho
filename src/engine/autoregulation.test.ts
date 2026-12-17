import { describe, expect, it } from 'vitest';
import { analyzeAutoregulation, FEELING_META, type CheckInEntry } from './autoregulation';

describe('Motor de Autoregulación Quincenal', () => {
  it('mantiene compatibilidad con claves guardadas y actualiza los textos visibles', () => {
    expect(FEELING_META.low.label).toBe('Me faltó energía');
    expect(FEELING_META.good.label).toBe('Rendí como esperaba');
    expect(FEELING_META.heavy.label).toBe('Terminé con margen');
  });

  it('pide dos semanas comparables si faltan datos de la semana previa', () => {
    const entries: CheckInEntry[] = [
      { id: '1', date: '2026-12-10', weightKg: 79.0, feeling: 'good' },
      { id: '2', date: '2026-12-11', weightKg: 78.8, feeling: 'good' },
    ];
    const report = analyzeAutoregulation(entries, 0);
    expect(report.status).toBe('collecting');
    expect(report.shouldChange).toBe(false);
  });

  it('NO sugiere recortar carbohidratos solo por marcar «Terminé con margen» con peso estable', () => {
    const entries: CheckInEntry[] = [
      { id: '1', date: '2026-12-01', weightKg: 79.0, feeling: 'heavy' },
      { id: '2', date: '2026-12-03', weightKg: 79.1, feeling: 'heavy' },
      { id: '3', date: '2026-12-09', weightKg: 79.1, feeling: 'heavy' },
      { id: '4', date: '2026-12-11', weightKg: 79.2, feeling: 'heavy' },
    ];
    const report = analyzeAutoregulation(entries, 0);
    expect(report.status).toBe('stable');
    expect(report.shouldChange).toBe(false);
    expect(report.recommendedAdjustment).toBe(0);
  });

  it('sugiere +15 g/día si el peso medio baja claramente entre semanas', () => {
    const entries: CheckInEntry[] = [
      { id: '1', date: '2026-12-01', weightKg: 79.4, feeling: 'good' },
      { id: '2', date: '2026-12-03', weightKg: 79.2, feeling: 'good' },
      { id: '3', date: '2026-12-09', weightKg: 78.8, feeling: 'good' },
      { id: '4', date: '2026-12-11', weightKg: 78.6, feeling: 'low' },
    ];
    const report = analyzeAutoregulation(entries, 0);
    expect(report.status).toBe('increase');
    expect(report.recommendedAdjustment).toBe(0.5);
    expect(report.recommendedDeltaGrams).toBe(15);
    expect(report.shouldChange).toBe(true);
  });

  it('sugiere -15 g/día solo si el peso medio sube >= 0,35 kg sin falta de energía', () => {
    const entries: CheckInEntry[] = [
      { id: '1', date: '2026-12-01', weightKg: 78.6, feeling: 'good' },
      { id: '2', date: '2026-12-03', weightKg: 78.8, feeling: 'good' },
      { id: '3', date: '2026-12-09', weightKg: 79.2, feeling: 'good' },
      { id: '4', date: '2026-12-11', weightKg: 79.3, feeling: 'heavy' },
    ];
    const report = analyzeAutoregulation(entries, 0);
    expect(report.status).toBe('decrease');
    expect(report.recommendedAdjustment).toBe(-0.5);
    expect(report.recommendedDeltaGrams).toBe(-15);
    expect(report.shouldChange).toBe(true);
  });

  it('mantiene el plan estable cuando el peso varía dentro de ±0,2 kg con buenas sensaciones', () => {
    const entries: CheckInEntry[] = [
      { id: '1', date: '2026-12-01', weightKg: 79.0, feeling: 'good' },
      { id: '2', date: '2026-12-03', weightKg: 79.1, feeling: 'good' },
      { id: '3', date: '2026-12-09', weightKg: 79.0, feeling: 'good' },
      { id: '4', date: '2026-12-11', weightKg: 79.2, feeling: 'good' },
    ];
    const report = analyzeAutoregulation(entries, 0);
    expect(report.status).toBe('stable');
    expect(report.shouldChange).toBe(false);
    expect(report.recommendedAdjustment).toBe(0);
  });
});
