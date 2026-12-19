import { useEffect, useMemo, useState } from 'react';
import { Activity, CalendarDays, Sun, Utensils } from 'lucide-react';
import { registerSW } from 'virtual:pwa-register';
import {
  calculateWeekPlan,
  DEFAULT_PROFILE,
  DEFAULT_WEEK,
  type AfternoonOverride,
  type DayPlan,
  type DaySchedule,
  type MealTarget,
  type PreWorkoutOverride,
  type UserProfile,
} from './engine/periodization';
import {
  BOWL_PRESETS,
  type BowlRecipe,
  type MealComboItem,
  type SavedMealPlate,
  type SavedPlatesMap,
} from './engine/foodConverter';
import { type CheckInEntry } from './engine/autoregulation';
import { type Digestibility } from './data/foods';
import { useLocalStorage } from './hooks/useLocalStorage';
import { TodayView } from './components/TodayView';
import { WeekPlannerView } from './components/WeekPlannerView';
import {
  FoodsView,
  type FoodsSubTab,
  type ResolvedMealContext,
  type StoredMealContext,
} from './components/FoodsView';
import { AutoregView } from './components/AutoregView';

type TabId = 'today' | 'week' | 'foods' | 'autoreg';

const EMPTY_PLATE: SavedMealPlate = {
  items: [],
  customTargetGrams: null,
};

function getCurrentMondayBasedDayIndex(): number {
  const jsDay = new Date().getDay(); // 0=Dom, 1=Lun ... 6=Sáb
  return jsDay === 0 ? 6 : jsDay - 1;
}

export function App() {
  const currentDayIndex = useMemo(() => getCurrentMondayBasedDayIndex(), []);
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(currentDayIndex);

  // Claves existentes preservadas + nuevas claves para platos por día/comida y contexto activo
  const [week, setWeek] = useLocalStorage<DaySchedule[]>('semaforo_cho_week_v1', DEFAULT_WEEK);
  const [profile, setProfile] = useLocalStorage<UserProfile>(
    'semaforo_cho_profile_v1',
    DEFAULT_PROFILE
  );
  const [bowlRecipe, setBowlRecipe] = useLocalStorage<BowlRecipe>(
    'semaforo_cho_bowl_v1',
    BOWL_PRESETS.amber
  );
  const [checkIns, setCheckIns] = useLocalStorage<CheckInEntry[]>('semaforo_cho_checkins_v1', []);
  const [savedPlates, setSavedPlates] = useLocalStorage<SavedPlatesMap>(
    'semaforo_cho_plates_v1',
    {}
  );
  const [storedContext, setStoredContext] = useLocalStorage<StoredMealContext | null>(
    'semaforo_cho_foods_ctx_v1',
    null
  );

  // Estado de vista en Alimentos
  const [foodsSubTab, setFoodsSubTab] = useState<FoodsSubTab>('converter');
  const [digestFilter, setDigestFilter] = useState<'all' | Digestibility>('all');
  const [offlineReady, setOfflineReady] = useState<boolean>(false);

  useEffect(() => {
    const updateSW = registerSW({
      immediate: true,
      onOfflineReady() {
        setOfflineReady(true);
      },
      onNeedRefresh() {
        void updateSW(true);
      },
    });
  }, []);

  const weekPlan = useMemo(() => calculateWeekPlan(week, profile), [week, profile]);
  const activeDay = weekPlan.days[selectedDayIndex];
  const adjustmentGrams = Math.round(profile.masterAdjustmentBlocks * (profile.blockGrams || 30));

  // Resolver el contexto activo de Alimentos directamente desde el plan vivo
  const resolvedContext: ResolvedMealContext | null = useMemo(() => {
    if (!storedContext) return null;
    const dayPlan = weekPlan.days[storedContext.dayIndex];
    if (!dayPlan) return null;
    const meal = dayPlan.meals.find((m) => m.id === storedContext.mealId);
    if (!meal) return null;
    return {
      ...storedContext,
      dayLabel: dayPlan.label,
      mealLabel: meal.title,
      planTargetGrams: meal.grams,
      dayPlan,
    };
  }, [storedContext, weekPlan]);

  const activePlateKey = resolvedContext
    ? `${resolvedContext.dayIndex}:${resolvedContext.mealId}`
    : 'free';

  const activePlate: SavedMealPlate = savedPlates[activePlateKey] ?? EMPTY_PLATE;
  const planTargetGrams = resolvedContext ? resolvedContext.planTargetGrams : null;
  const effectiveTargetCarbGrams =
    activePlate.customTargetGrams ?? (planTargetGrams !== null && planTargetGrams > 0 ? planTargetGrams : 90);

  const updateActivePlate = (updater: (current: SavedMealPlate) => SavedMealPlate) => {
    setSavedPlates((prev) => {
      const current = prev[activePlateKey] ?? EMPTY_PLATE;
      return {
        ...prev,
        [activePlateKey]: updater(current),
      };
    });
  };

  const handleChangeComboItems = (items: MealComboItem[]) => {
    updateActivePlate((current) => ({ ...current, items }));
  };

  const handleClearCurrentPlate = () => {
    updateActivePlate((current) => ({ ...current, items: [] }));
  };

  const handleChangeTargetCarbGrams = (grams: number) => {
    updateActivePlate((current) => ({
      ...current,
      customTargetGrams: planTargetGrams !== null && grams === planTargetGrams ? null : grams,
    }));
  };

  const handleRestorePlanTarget = () => {
    updateActivePlate((current) => ({ ...current, customTargetGrams: null }));
  };

  const handleUpdateDay = (dayIndex: number, patch: Partial<DaySchedule>) => {
    setWeek((prev) => prev.map((d) => (d.dayIndex === dayIndex ? { ...d, ...patch } : d)));
  };

  const handleChangePreWorkout = (
    dayIndex: number,
    override: PreWorkoutOverride | undefined
  ) => {
    setWeek((prev) =>
      prev.map((d) =>
        d.dayIndex === dayIndex
          ? { ...d, preWorkoutOverride: override, optionalPreAction: undefined }
          : d
      )
    );
  };

  const handleChangeAfternoon = (
    dayIndex: number,
    override: AfternoonOverride | undefined
  ) => {
    setWeek((prev) =>
      prev.map((d) => (d.dayIndex === dayIndex ? { ...d, afternoonOverride: override } : d))
    );
  };

  const handleUpdateProfile = (patch: Partial<UserProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  };

  const handleResetWeek = () => {
    setWeek(DEFAULT_WEEK);
    setProfile(DEFAULT_PROFILE);
  };

  const handleJumpToDay = (dayIndex: number) => {
    setSelectedDayIndex(dayIndex);
    setActiveTab('today');
  };

  const handleOpenMealInFoods = (meal: MealTarget, day: DayPlan) => {
    // Siempre vinculamos el contexto a esa comida para ambas subpestañas (Montar comida y Mi bowl)
    setStoredContext({
      dayIndex: day.dayIndex,
      mealId: meal.id,
      lowFiberOnly: meal.lowFiberRecommended,
    });
    setDigestFilter(meal.lowFiberRecommended ? 'low_fiber' : 'all');
    setFoodsSubTab(meal.id === 'post' && day.usesBowl ? 'bowl' : 'converter');
    setActiveTab('foods');
  };

  const handleAddOrUpdateCheckIn = (entry: CheckInEntry) => {
    setCheckIns((prev) => {
      const exists = prev.some((e) => e.date === entry.date);
      return exists ? prev.map((e) => (e.date === entry.date ? entry : e)) : [...prev, entry];
    });
  };

  const handleDeleteCheckIn = (id: string) => {
    setCheckIns((prev) => prev.filter((e) => e.id !== id));
  };

  const handleExportBackup = () => {
    const payload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      week,
      profile,
      bowlRecipe,
      checkIns,
      savedPlates,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `semaforo-cho-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (jsonText: string): { ok: boolean; message: string } => {
    try {
      const parsed = JSON.parse(jsonText) as {
        week?: DaySchedule[];
        profile?: UserProfile;
        bowlRecipe?: BowlRecipe;
        checkIns?: CheckInEntry[];
        savedPlates?: SavedPlatesMap;
      };
      if (!Array.isArray(parsed.week) || parsed.week.length !== 7 || !parsed.profile) {
        return { ok: false, message: 'El archivo no tiene un formato válido de Semáforo CHO.' };
      }
      setWeek(parsed.week);
      setProfile(parsed.profile);
      if (parsed.bowlRecipe) setBowlRecipe(parsed.bowlRecipe);
      if (Array.isArray(parsed.checkIns)) setCheckIns(parsed.checkIns);
      if (parsed.savedPlates && typeof parsed.savedPlates === 'object') {
        setSavedPlates(parsed.savedPlates);
      }
      return { ok: true, message: 'Copia de seguridad restaurada correctamente.' };
    } catch {
      return { ok: false, message: 'No se pudo leer el archivo JSON.' };
    }
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <h1 className="brand-title">Semáforo CHO</h1>
          <span className="brand-sub">Planificador de carbohidratos</span>
        </div>

        <nav className="desktop-nav" aria-label="Navegación principal escritorio">
          <button
            type="button"
            className={`desktop-nav-btn ${activeTab === 'today' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('today')}
          >
            <Sun size={16} />
            <span>Hoy</span>
          </button>
          <button
            type="button"
            className={`desktop-nav-btn ${activeTab === 'week' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('week')}
          >
            <CalendarDays size={16} />
            <span>Semana</span>
          </button>
          <button
            type="button"
            className={`desktop-nav-btn ${activeTab === 'foods' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('foods')}
          >
            <Utensils size={16} />
            <span>Alimentos</span>
          </button>
          <button
            type="button"
            className={`desktop-nav-btn ${activeTab === 'autoreg' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('autoreg')}
          >
            <Activity size={16} />
            <span>Ajuste</span>
          </button>
        </nav>

        <div className="header-pill">
          <span>{profile.weightKg} kg</span>
          {adjustmentGrams !== 0 && (
            <span className="adj-pill">
              {adjustmentGrams > 0 ? `+${adjustmentGrams} g` : `−${Math.abs(adjustmentGrams)} g`}
            </span>
          )}
        </div>
      </header>

      <main className="app-content">
        {activeTab === 'today' && (
          <TodayView
            weekPlan={weekPlan}
            selectedDayIndex={selectedDayIndex}
            currentDayIndex={currentDayIndex}
            onSelectDay={setSelectedDayIndex}
            onOpenMealInFoods={handleOpenMealInFoods}
            onChangePreWorkout={handleChangePreWorkout}
            onChangeAfternoon={handleChangeAfternoon}
          />
        )}

        {activeTab === 'week' && (
          <WeekPlannerView
            week={week}
            weekPlan={weekPlan}
            onUpdateDay={handleUpdateDay}
            onResetWeek={handleResetWeek}
            onJumpToDay={handleJumpToDay}
          />
        )}

        {activeTab === 'foods' && (
          <FoodsView
            subTab={foodsSubTab}
            onChangeSubTab={setFoodsSubTab}
            targetCarbGrams={effectiveTargetCarbGrams}
            planTargetGrams={planTargetGrams}
            onChangeTargetCarbGrams={handleChangeTargetCarbGrams}
            onRestorePlanTarget={handleRestorePlanTarget}
            digestFilter={digestFilter}
            onChangeDigestFilter={setDigestFilter}
            context={resolvedContext}
            onClearContext={() => setStoredContext(null)}
            comboItems={activePlate.items}
            onChangeComboItems={handleChangeComboItems}
            onClearCurrentPlate={handleClearCurrentPlate}
            bowlRecipe={bowlRecipe}
            onChangeBowlRecipe={setBowlRecipe}
            activeDay={activeDay}
          />
        )}

        {activeTab === 'autoreg' && (
          <AutoregView
            profile={profile}
            entries={checkIns}
            onAddOrUpdateEntry={handleAddOrUpdateCheckIn}
            onDeleteEntry={handleDeleteCheckIn}
            onUpdateProfile={handleUpdateProfile}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            offlineReady={offlineReady}
          />
        )}
      </main>

      <nav className="bottom-nav bottom-nav-4" aria-label="Navegación principal móvil">
        <button
          type="button"
          className={`nav-btn ${activeTab === 'today' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('today')}
        >
          <Sun size={20} />
          <span>Hoy</span>
        </button>
        <button
          type="button"
          className={`nav-btn ${activeTab === 'week' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('week')}
        >
          <CalendarDays size={20} />
          <span>Semana</span>
        </button>
        <button
          type="button"
          className={`nav-btn ${activeTab === 'foods' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('foods')}
        >
          <Utensils size={20} />
          <span>Alimentos</span>
        </button>
        <button
          type="button"
          className={`nav-btn ${activeTab === 'autoreg' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('autoreg')}
        >
          <Activity size={20} />
          <span>Ajuste</span>
        </button>
      </nav>
    </div>
  );
}
export default App;
