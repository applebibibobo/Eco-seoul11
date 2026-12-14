import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Coins,
  HeartHandshake,
  Pause,
  Recycle,
  RotateCcw,
  Sprout,
  Trees,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react';
import { DonationModal } from './components/DonationModal';
import { PauseModal, VictoryModal } from './components/GameModals';
import { WasteSortingModal } from './components/WasteSortingModal';
import {
  DonationRecord,
  EcoCityState,
  GameScreenState,
  LAKE_CENTER,
  MIN_DONATION_COINS,
  TARGET_TREE_COUNT,
  TREE_CATALOG,
  ToolMode,
  TreeSpecies,
  WORLD_WIDTH,
  applySortingReward,
  calculateAnnualCo2Kg,
  calculateEcoHealth,
  calculateWaterClarity,
  collectTrashAtPoint,
  createInitialCityState,
  getShorelineY,
  plantTreeInState,
  pledgeCoinsToOrganization,
  spawnNewTrashWave,
} from './game/ecoEngine';
import {
  SeoulCanvasEffects,
  renderSeoulWorld,
  screenToWorld,
} from './game/seoulCanvasRenderer';
import { soundFx } from './game/soundFx';

const STORAGE_KEY = 'seoul11_eco_state_v1';

function loadPersistedState(): EcoCityState {
  if (typeof window === 'undefined') return createInitialCityState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialCityState();
    const parsed = JSON.parse(raw) as EcoCityState;
    if (
      typeof parsed.coins === 'number' &&
      Array.isArray(parsed.trees) &&
      Array.isArray(parsed.trash)
    ) {
      return parsed;
    }
  } catch {
    // Fallback cleanly to fresh city state
  }
  return createInitialCityState();
}

function getInitialScreenState(): GameScreenState {
  if (typeof window === 'undefined') return 'title';
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1' ? 'playing' : 'title';
}

export default function App() {
  const [cityState, setCityState] = useState<EcoCityState>(() => loadPersistedState());
  const [screenState, setScreenState] = useState<GameScreenState>(() => getInitialScreenState());
  const [toolMode, setToolMode] = useState<ToolMode>('clean');
  const [selectedSpecies, setSelectedSpecies] = useState<TreeSpecies>('pine');
  const [muted, setMuted] = useState(false);
  const [sortingOpen, setSortingOpen] = useState(false);
  const [donationOpen, setDonationOpen] = useState(false);
  const [actionHint, setActionHint] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const cityStateRef = useRef<EcoCityState>(cityState);
  const screenStateRef = useRef<GameScreenState>(screenState);
  const toolModeRef = useRef<ToolMode>(toolMode);
  const selectedSpeciesRef = useRef<TreeSpecies>(selectedSpecies);
  const pointerWorldRef = useRef<{ x: number; y: number } | null>(null);
  const isPointerDownRef = useRef(false);
  const effectsRef = useRef<SeoulCanvasEffects>(new SeoulCanvasEffects());
  const waveCounterRef = useRef(1);

  useEffect(() => {
    cityStateRef.current = cityState;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cityState));
    } catch {
      // Ignore storage quota errors
    }
  }, [cityState]);

  useEffect(() => {
    screenStateRef.current = screenState;
    document.body.dataset.state = screenState;
  }, [screenState]);

  useEffect(() => {
    toolModeRef.current = toolMode;
  }, [toolMode]);

  useEffect(() => {
    selectedSpeciesRef.current = selectedSpecies;
  }, [selectedSpecies]);

  const startGame = useCallback(() => {
    document.body.dataset.state = 'playing';
    setScreenState('playing');
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    canvasRef.current?.focus();
  }, []);

  const handleResetCity = useCallback(() => {
    const fresh = createInitialCityState();
    cityStateRef.current = fresh;
    setCityState(fresh);
    setActionHint(null);
    setScreenState('playing');
    document.body.dataset.state = 'playing';
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundFx.muted = next;
      return next;
    });
  }, []);

  // Keyboard bindings (Start, Tools, Pause, Mute)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screenStateRef.current === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startGame();
        }
        return;
      }

      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        if (sortingOpen) {
          setSortingOpen(false);
          return;
        }
        if (donationOpen) {
          setDonationOpen(false);
          return;
        }
        if (screenStateRef.current === 'playing') {
          setScreenState('paused');
        } else if (screenStateRef.current === 'paused') {
          setScreenState('playing');
        }
        return;
      }

      if (sortingOpen || donationOpen || screenStateRef.current !== 'playing') return;

      if (e.key === '1') {
        setToolMode('clean');
      } else if (e.key === '2') {
        setToolMode('plant');
      } else if (e.key.toLowerCase() === 'm') {
        toggleMute();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [donationOpen, sortingOpen, startGame, toggleMute]);

  // Isolated 60Hz Canvas2D render & ambient physics loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = mountRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isHeadless = /HeadlessChrome/i.test(navigator.userAgent);

    const resizeCanvas = () => {
      const rect = container.getBoundingClientRect();
      const dpr = isHeadless ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();
    const ro = new ResizeObserver(resizeCanvas);
    ro.observe(container);

    let rafId = 0;
    let timerId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const frame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      const currentScreen = screenStateRef.current;
      if (currentScreen !== 'paused') {
        elapsed += dt;
        effectsRef.current.update(dt);

        // Gently bob/drift trash inside lake & ocean bounds without mutating React state
        const trash = cityStateRef.current.trash;
        for (let i = 0; i < trash.length; i++) {
          const item = trash[i];
          item.x += item.vx * dt;
          item.y += item.vy * dt;

          if (item.zone === 'lake') {
            const dx = (item.x - LAKE_CENTER.x) / (LAKE_CENTER.rx * 0.84);
            const dy = (item.y - LAKE_CENTER.y) / (LAKE_CENTER.ry * 0.8);
            if (dx * dx + dy * dy > 1) {
              item.vx *= -1;
              item.vy *= -1;
              item.x = Math.max(
                LAKE_CENTER.x - LAKE_CENTER.rx * 0.78,
                Math.min(LAKE_CENTER.x + LAKE_CENTER.rx * 0.78, item.x)
              );
              item.y = Math.max(
                LAKE_CENTER.y - LAKE_CENTER.ry * 0.74,
                Math.min(LAKE_CENTER.y + LAKE_CENTER.ry * 0.74, item.y)
              );
            }
          } else {
            if (item.x < 44 || item.x > WORLD_WIDTH - 44) {
              item.vx *= -1;
              item.x = Math.max(44, Math.min(WORLD_WIDTH - 44, item.x));
            }
            const minOceanY = getShorelineY(item.x) + 18;
            if (item.y < minOceanY || item.y > 534) {
              item.vy *= -1;
              item.y = Math.max(minOceanY, Math.min(534, item.y));
            }
          }
        }
      }

      const rect = container.getBoundingClientRect();
      renderSeoulWorld({
        ctx,
        width: rect.width,
        height: rect.height,
        time: elapsed,
        state: cityStateRef.current,
        screenState: currentScreen,
        toolMode: toolModeRef.current,
        selectedSpecies: selectedSpeciesRef.current,
        pointerWorld: pointerWorldRef.current,
        effects: effectsRef.current,
      });

      if (isHeadless) {
        timerId = window.setTimeout(() => {
          rafId = window.requestAnimationFrame(frame);
        }, 220);
      } else {
        rafId = window.requestAnimationFrame(frame);
      }
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      ro.disconnect();
    };
  }, []);

  const checkVictoryTrigger = useCallback((nextState: EcoCityState) => {
    if (!nextState.hasCelebratedFullRestore && calculateEcoHealth(nextState) >= 100) {
      soundFx.playVictoryFanfare();
      const celebrated: EcoCityState = {
        ...nextState,
        hasCelebratedFullRestore: true,
      };
      cityStateRef.current = celebrated;
      setCityState(celebrated);
      setScreenState('gameover');
    }
  }, []);

  const handleWorldAction = useCallback(
    (worldX: number, worldY: number, isDrag = false) => {
      if (screenStateRef.current !== 'playing') return;

      if (toolModeRef.current === 'clean') {
        const res = collectTrashAtPoint(cityStateRef.current, worldX, worldY, 34);
        if (res.collected) {
          soundFx.playTrashPickup();
          effectsRef.current.spawnRipple(res.collected.x, res.collected.y, '#7dd3fc', 38);
          effectsRef.current.spawnBurst(res.collected.x, res.collected.y, '#bae6fd', 12);
          effectsRef.current.spawnPopup(
            res.collected.x,
            res.collected.y,
            `+${res.collected.coins} Koin`,
            '#fde047'
          );
          setActionHint(null);
          cityStateRef.current = res.nextState;
          setCityState(res.nextState);
          checkVictoryTrigger(res.nextState);
        } else if (!isDrag) {
          effectsRef.current.spawnRipple(worldX, worldY, 'rgba(186, 230, 253, 0.45)', 22);
        }
      } else if (!isDrag) {
        const res = plantTreeInState(
          cityStateRef.current,
          worldX,
          worldY,
          selectedSpeciesRef.current
        );
        if (res.planted) {
          soundFx.playPlantTree();
          effectsRef.current.spawnBurst(res.planted.x, res.planted.y - 10, '#4ade80', 14);
          effectsRef.current.spawnPopup(
            res.planted.x,
            res.planted.y - 24,
            `+${res.nextState.coins - cityStateRef.current.coins} Koin`,
            '#86efac'
          );
          setActionHint(null);
          cityStateRef.current = res.nextState;
          setCityState(res.nextState);
          checkVictoryTrigger(res.nextState);
        } else if (res.error) {
          soundFx.playSoftError();
          setActionHint(res.error);
        }
      }
    },
    [checkVictoryTrigger]
  );

  const updatePointerWorld = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const world = screenToWorld(clientX, clientY, rect);
    pointerWorldRef.current = world;
    return world;
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    isPointerDownRef.current = true;
    const world = updatePointerWorld(e.clientX, e.clientY);
    if (world) {
      handleWorldAction(world.x, world.y, false);
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const world = updatePointerWorld(e.clientX, e.clientY);
    if (world && isPointerDownRef.current && toolModeRef.current === 'clean') {
      handleWorldAction(world.x, world.y, true);
    }
  };

  const handleCanvasPointerUp = () => {
    isPointerDownRef.current = false;
  };

  const handleSortingComplete = (correctCount: number, totalItems: number) => {
    const res = applySortingReward(cityStateRef.current, correctCount, totalItems);
    cityStateRef.current = res.nextState;
    setCityState(res.nextState);
    if (res.coinsAwarded > 0) {
      soundFx.playVictoryFanfare();
    }
  };

  const handlePledge = (
    orgId: string,
    amount: number
  ): { ok: boolean; record?: DonationRecord; error?: string } => {
    const res = pledgeCoinsToOrganization(cityStateRef.current, orgId, amount);
    if (!res.record) {
      soundFx.playSoftError();
      return { ok: false, error: res.error };
    }
    soundFx.playVictoryFanfare();
    cityStateRef.current = res.nextState;
    setCityState(res.nextState);
    return { ok: true, record: res.record };
  };

  const handleSpawnWave = () => {
    waveCounterRef.current += 1;
    const next = spawnNewTrashWave(cityStateRef.current, waveCounterRef.current);
    cityStateRef.current = next;
    setCityState(next);
    soundFx.playTrashPickup();
  };

  const ecoHealth = calculateEcoHealth(cityState);
  const waterClarity = calculateWaterClarity(cityState.trash.length);
  const annualCo2 = calculateAnnualCo2Kg(cityState.trees);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-stone-950 select-none">
      {/* Isolated Canvas2D World Mount */}
      <div ref={mountRef} className="absolute inset-0">
        <canvas
          ref={canvasRef}
          data-testid="seoul-world-canvas"
          tabIndex={0}
          aria-label="Peta interaktif pemulihan kota Seoul 11, danau pusat, dan teluk selatan"
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerUp}
          onPointerLeave={() => {
            isPointerDownRef.current = false;
            pointerWorldRef.current = null;
          }}
          className={`h-full w-full outline-none ${
            screenState === 'playing' ? 'cursor-crosshair' : 'cursor-default'
          }`}
        />
      </div>

      {/* TITLE SCREEN OVERLAY */}
      {screenState === 'title' && (
        <div className="absolute inset-0 z-20 flex flex-col justify-between bg-gradient-to-r from-stone-950/90 via-stone-950/55 to-transparent p-6 sm:p-12">
          <div className="max-w-xl pt-4 sm:pt-10">
            {/* Custom Inline SVG Emblem Lockup */}
            <svg
              viewBox="0 0 360 74"
              className="h-14 w-auto sm:h-16"
              role="img"
              aria-label="Seoul 11"
            >
              <rect x="2" y="10" width="54" height="54" rx="12" fill="#10b981" fillOpacity="0.18" stroke="#34d399" strokeWidth="2.5" />
              <path
                d="M29 50V27M29 27C23 27 18 22 18 16C24 16 29 21 29 27ZM29 33C35 33 40 28 40 22C34 22 29 27 29 33Z"
                stroke="#34d399"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              <text
                x="72"
                y="49"
                fill="#fafaf9"
                fontFamily="Bricolage Grotesque, sans-serif"
                fontSize="42"
                fontWeight="800"
                letterSpacing="-1"
              >
                SEOUL 11
              </text>
            </svg>

            <h1 className="mt-4 font-display text-3xl font-bold leading-tight text-stone-50 sm:text-5xl text-balance">
              Pulihkan Kota Terbakar &amp; Lautan Penuh Limbah
            </h1>

            <p className="mt-4 max-w-lg text-sm leading-relaxed text-stone-300 sm:text-base">
              Seoul 11 kehilangan warna hijaunya, dan danau serta teluknya dipenuhi sampah. Angkat
              limbah dari perairan, tanam pohon sebanyak-banyaknya, kumpulkan Koin Hijau, dan
              salurkan menjadi donasi nyata untuk bumi.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                data-start="true"
                onClick={startGame}
                className="rounded-xl bg-emerald-500 px-7 py-3.5 text-base font-bold text-stone-950 shadow-lg transition-transform duration-150 hover:bg-emerald-400 active:scale-[0.98] whitespace-nowrap"
              >
                Mulai Pulihkan Kota
              </button>

              {cityState.totalCoinsEarned > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    startGame();
                    setDonationOpen(true);
                  }}
                  className="rounded-xl border border-stone-600 bg-stone-900/90 px-5 py-3.5 text-sm font-semibold text-stone-100 transition-colors hover:bg-stone-800 whitespace-nowrap"
                >
                  Lihat Donasi ({cityState.coins} Koin)
                </button>
              )}
            </div>
          </div>

          <p className="text-xs text-stone-300/90">
            Klik atau seret sampah di danau &amp; laut · Klik lahan darat untuk tanam pohon · Enter / Spasi Mulai
          </p>
        </div>
      )}

      {/* PLAYING HUD */}
      {screenState !== 'title' && (
        <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-2.5 sm:p-5">
          {/* Top Perimeter Clusters */}
          <div className="flex flex-wrap items-start justify-between gap-2 sm:gap-3">
            {/* Top-Left: Eco Restoration Telemetry */}
            <section
              aria-label="Status pemulihan Seoul 11"
              className="pointer-events-auto w-full rounded-xl border border-stone-700/80 bg-stone-950/90 px-3 py-2 shadow-lg sm:w-auto sm:min-w-[300px] sm:max-w-xs sm:px-4 sm:py-3"
            >
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-xs font-semibold text-stone-400">
                  Pemulihan Seoul 11
                </span>
                <span
                  data-testid="eco-health-value"
                  className="font-mono-tabular text-xl font-bold text-emerald-400 hud-text-stroke sm:text-2xl"
                >
                  {ecoHealth}%
                </span>
              </div>

              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-stone-800 sm:mt-2 sm:h-2">
                <div
                  className="h-full rounded-full bg-emerald-400 transition-[width] duration-200"
                  style={{ width: `${ecoHealth}%` }}
                />
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-stone-300 font-mono-tabular sm:mt-2.5 sm:text-xs">
                <span data-testid="trash-remaining-stat">
                  Sampah: {cityState.trash.length}
                </span>
                <span aria-hidden="true" className="text-stone-600">
                  ·
                </span>
                <span data-testid="trees-planted-stat">
                  Pohon: {cityState.trees.length}/{TARGET_TREE_COUNT}+
                </span>
                <span aria-hidden="true" className="text-stone-600">
                  ·
                </span>
                <span>Air: {waterClarity}%</span>
                <span aria-hidden="true" className="hidden text-stone-600 sm:inline">
                  ·
                </span>
                <span className="hidden sm:inline">{annualCo2} kg CO₂/thn</span>
              </div>
            </section>

            {/* Top-Right: Coin Wallet & Utility Controls */}
            <div className="pointer-events-auto flex items-center gap-2 sm:gap-2.5">
              <div
                aria-label="Koin Hijau terkumpul"
                className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-stone-950/90 px-3 py-2 shadow-lg sm:gap-2.5 sm:px-4 sm:py-2.5"
              >
                <Coins className="h-4 w-4 text-amber-300 sm:h-5 sm:w-5" />
                <div>
                  <p className="text-[10px] leading-none text-stone-400 sm:text-[11px]">Koin Hijau</p>
                  <p
                    data-testid="coins-balance"
                    className="mt-0.5 font-mono-tabular text-base font-bold leading-none text-amber-300 sm:text-xl"
                  >
                    {cityState.coins}
                  </p>
                </div>
              </div>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  toggleMute();
                }}
                aria-label={muted ? 'Aktifkan suara [M]' : 'Matikan suara [M]'}
                title={muted ? 'Aktifkan suara (M)' : 'Matikan suara (M)'}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-700/80 bg-stone-950/90 text-stone-200 transition-colors hover:bg-stone-800 sm:h-11 sm:w-11"
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setScreenState('paused');
                }}
                aria-label="Jeda permainan [P]"
                title="Jeda (P)"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-700/80 bg-stone-950/90 text-stone-200 transition-colors hover:bg-stone-800 sm:h-11 sm:w-11"
              >
                <Pause className="h-4 w-4" />
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleResetCity();
                }}
                aria-label="Mulai ulang kota"
                title="Mulai Ulang"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-700/80 bg-stone-950/90 text-stone-200 transition-colors hover:bg-stone-800 sm:h-11 sm:w-11"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Bottom Unified Perimeter Dock + Waste Awareness Strip */}
          <div className="flex flex-col items-center gap-2">
            {/* Live Waste Awareness Strip */}
            <div
              data-testid="awareness-fact"
              className="pointer-events-auto hidden max-w-3xl rounded-xl border border-stone-700/80 bg-stone-950/90 px-4 py-2 text-center text-xs text-stone-200 shadow-lg sm:block"
            >
              {actionHint ? (
                <span className="font-semibold text-amber-300">{actionHint}</span>
              ) : (
                <span>{cityState.latestFact}</span>
              )}
            </div>

            {/* Unified Action Dock */}
            <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-stone-700/80 bg-stone-950/95 p-1.5 shadow-2xl sm:gap-2 sm:p-2">
              {/* Primary Mode 1: Clean Ocean & Lake */}
              <button
                type="button"
                onClick={() => {
                  setToolMode('clean');
                  setActionHint(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm ${
                  toolMode === 'clean'
                    ? 'bg-sky-500 text-stone-950'
                    : 'bg-stone-900 text-stone-200 hover:bg-stone-800'
                }`}
              >
                <Waves className="h-4 w-4" />
                <span>Ambil Sampah [1]</span>
              </button>

              {/* Primary Mode 2: Plant Trees */}
              <button
                type="button"
                onClick={() => {
                  setToolMode('plant');
                  setActionHint(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm ${
                  toolMode === 'plant'
                    ? 'bg-emerald-500 text-stone-950'
                    : 'bg-stone-900 text-stone-200 hover:bg-stone-800'
                }`}
              >
                <Trees className="h-4 w-4" />
                <span>Tanam Pohon [2]</span>
              </button>

              {/* Species Selector (only when planting) */}
              {toolMode === 'plant' && (
                <div className="flex flex-wrap items-center gap-1 rounded-xl border border-stone-800 bg-stone-900 p-1">
                  {(Object.keys(TREE_CATALOG) as TreeSpecies[]).map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setSelectedSpecies(sp)}
                      title={TREE_CATALOG[sp].role}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap sm:px-2.5 sm:py-1.5 sm:text-xs ${
                        selectedSpecies === sp
                          ? 'bg-emerald-400/20 text-emerald-300 ring-1 ring-emerald-400/60'
                          : 'text-stone-400 hover:text-stone-200'
                      }`}
                    >
                      <Sprout className="h-3.5 w-3.5" />
                      <span>{TREE_CATALOG[sp].name}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Bonus Mini-Game: Waste Sorting */}
              <button
                type="button"
                onClick={() => setSortingOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-900 px-3 py-2 text-xs font-semibold text-stone-100 transition-colors hover:bg-stone-800 whitespace-nowrap shrink-0 sm:gap-2 sm:px-3.5 sm:py-2.5 sm:text-sm"
              >
                <Recycle className="h-4 w-4 text-emerald-400" />
                <span>Pilah Limbah</span>
              </button>

              {/* Spawn more trash waves when water is clean/low so player can keep farming coins */}
              {cityState.trash.length <= 4 && (
                <button
                  type="button"
                  onClick={handleSpawnWave}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-600/50 bg-sky-950/60 px-3 py-2 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-900/70 whitespace-nowrap shrink-0 sm:gap-2 sm:px-3.5 sm:py-2.5 sm:text-sm"
                >
                  <Waves className="h-4 w-4" />
                  <span>Gelombang Sampah Baru</span>
                </button>
              )}

              {/* Real Donation Portal Trigger */}
              <button
                type="button"
                onClick={() => setDonationOpen(true)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm ${
                  cityState.coins >= MIN_DONATION_COINS
                    ? 'bg-amber-400 text-stone-950 hover:bg-amber-300'
                    : 'border border-stone-700 bg-stone-900 text-stone-200 hover:bg-stone-800'
                }`}
              >
                <HeartHandshake className="h-4 w-4" />
                <span>Donasi Koin</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODALS */}
      <WasteSortingModal
        isOpen={sortingOpen}
        onClose={() => setSortingOpen(false)}
        onComplete={handleSortingComplete}
      />

      <DonationModal
        isOpen={donationOpen}
        coins={cityState.coins}
        totalCoinsDonated={cityState.totalCoinsDonated}
        donations={cityState.donations}
        onClose={() => setDonationOpen(false)}
        onPledge={handlePledge}
      />

      <PauseModal
        isOpen={screenState === 'paused'}
        onResume={() => setScreenState('playing')}
        onRestart={handleResetCity}
        onReturnTitle={() => setScreenState('title')}
      />

      <VictoryModal
        isOpen={screenState === 'gameover'}
        treesPlanted={cityState.trees.length}
        trashCleaned={cityState.trashCleanedCount}
        coins={cityState.coins}
        onContinuePlaying={() => setScreenState('playing')}
        onOpenDonate={() => {
          setScreenState('playing');
          setDonationOpen(true);
        }}
      />
    </main>
  );
}
