export const WORLD_WIDTH = 1000;
export const WORLD_HEIGHT = 625;
export const INITIAL_TRASH_COUNT = 24;
export const TARGET_TREE_COUNT = 20;
export const MIN_DONATION_COINS = 25;

export type GameScreenState = 'title' | 'playing' | 'paused' | 'gameover';
export type ToolMode = 'clean' | 'plant';
export type TreeSpecies = 'pine' | 'oak' | 'sakura' | 'mangrove';
export type TrashKind =
  | 'plastic_bottle'
  | 'plastic_bag'
  | 'tire'
  | 'oil_drum'
  | 'ghost_net'
  | 'ewaste';

export type WasteCategory = 'plastik' | 'organik' | 'b3_logam';

export interface TrashItem {
  id: string;
  kind: TrashKind;
  zone: 'lake' | 'ocean';
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  bobPhase: number;
  coins: number;
  label: string;
  awarenessFact: string;
}

export interface PlantedTree {
  id: string;
  species: TreeSpecies;
  x: number;
  y: number;
  plantedAt: number;
  scale: number;
  swayPhase: number;
  co2KgPerYear: number;
}

export interface DonationOrganization {
  id: string;
  name: string;
  focus: string;
  description: string;
  url: string;
  category: 'ocean' | 'forest' | 'river';
  coinToImpactLabel: (coins: number) => string;
}

export interface DonationRecord {
  id: string;
  orgId: string;
  orgName: string;
  url: string;
  coinsPledged: number;
  impactSummary: string;
  createdAt: string;
}

export interface SortingItem {
  id: string;
  name: string;
  category: WasteCategory;
  decompositionTime: string;
  tip: string;
}

export interface EcoCityState {
  coins: number;
  totalCoinsEarned: number;
  totalCoinsDonated: number;
  trashCleanedCount: number;
  trees: PlantedTree[];
  trash: TrashItem[];
  donations: DonationRecord[];
  latestFact: string;
  hasCelebratedFullRestore: boolean;
}

export const TREE_CATALOG: Record<
  TreeSpecies,
  {
    name: string;
    role: string;
    rewardCoins: number;
    co2KgPerYear: number;
    canopyColor: string;
    highlightColor: string;
  }
> = {
  pine: {
    name: 'Pinus Kota',
    role: 'Tahan asap & tanah terbakar',
    rewardCoins: 20,
    co2KgPerYear: 18,
    canopyColor: '#1f6f4a',
    highlightColor: '#34a86e',
  },
  oak: {
    name: 'Ek Rimbun',
    role: 'Peneduh luas & penyaring udara',
    rewardCoins: 25,
    co2KgPerYear: 24,
    canopyColor: '#2d7a47',
    highlightColor: '#4eb369',
  },
  sakura: {
    name: 'Sakura Seoul',
    role: 'Pemulih taman & penyerbuk alami',
    rewardCoins: 25,
    co2KgPerYear: 15,
    canopyColor: '#d96b8f',
    highlightColor: '#f59eb8',
  },
  mangrove: {
    name: 'Bakau Pesisir',
    role: 'Penahan abrasi & penyaring air',
    rewardCoins: 30,
    co2KgPerYear: 28,
    canopyColor: '#155e4b',
    highlightColor: '#299679',
  },
};

export const TRASH_CATALOG: Record<
  TrashKind,
  {
    label: string;
    coins: number;
    awarenessFact: string;
  }
> = {
  plastic_bottle: {
    label: 'Botol Plastik PET',
    coins: 15,
    awarenessFact:
      'Satu botol plastik butuh sekitar 450 tahun untuk terurai dan pecah menjadi mikroplastik di lautan.',
  },
  plastic_bag: {
    label: 'Kantong Plastik',
    coins: 12,
    awarenessFact:
      'Kantong plastik tipis sering dikira ubur-ubur oleh penyu dan ikan laut sehingga membahayakan rantai makanan.',
  },
  tire: {
    label: 'Ban Karet Bekas',
    coins: 25,
    awarenessFact:
      'Ban bekas yang terendam melepas logam berat dan mikroplastik karet ke dasar danau serta pesisir.',
  },
  oil_drum: {
    label: 'Drum Limbah Kimia',
    coins: 35,
    awarenessFact:
      'Satu liter limbah minyak atau kimia dapat mencemari hingga ribuan liter air bersih di danau kota.',
  },
  ghost_net: {
    label: 'Jaring Nelayan Terbengkalai',
    coins: 22,
    awarenessFact:
      'Jaring nilon bekas terus menjebak biota laut selama puluhan tahun jika tidak diangkat dari perairan.',
  },
  ewaste: {
    label: 'Limbah Elektronik',
    coins: 30,
    awarenessFact:
      'Baterai dan komponen elektronik mengandung timbal serta merkuri yang harus dipilah sebagai limbah B3.',
  },
};

export const DONATION_ORGANIZATIONS: DonationOrganization[] = [
  {
    id: 'sungai-watch',
    name: 'Sungai Watch',
    focus: 'Pembersihan Sungai & Pesisir',
    description:
      'Memasang penghalang sampah di sungai dan membersihkan limbah plastik sebelum mengalir ke lautan.',
    url: 'https://sungaiwatch.com/donate/',
    category: 'river',
    coinToImpactLabel: (coins) =>
      `Komitmen ${coins} Koin · Setara fokus bersih ~${Math.max(1, Math.round(coins / 25))} kg limbah sungai`,
  },
  {
    id: 'the-ocean-cleanup',
    name: 'The Ocean Cleanup',
    focus: 'Teknologi Pembersihan Laut & Sungai',
    description:
      'Mengangkat plastik dari zona akumulasi samudra dan muara sungai tercemar di seluruh dunia.',
    url: 'https://theoceancleanup.com/donate/',
    category: 'ocean',
    coinToImpactLabel: (coins) =>
      `Komitmen ${coins} Koin · Dukung intersepsi ~${Math.max(1, Math.round(coins / 20))} m² area plastik laut`,
  },
  {
    id: 'one-tree-planted',
    name: 'One Tree Planted',
    focus: 'Reboisasi Lahan Terbakar',
    description:
      'Menanam kembali hutan yang rusak akibat kebakaran dan memulihkan daerah tangkapan air.',
    url: 'https://onetreeplanted.org/pages/plant-trees',
    category: 'forest',
    coinToImpactLabel: (coins) =>
      `Komitmen ${coins} Koin · Dukung pemulihan ~${Math.max(1, Math.round(coins / 50))} bibit pohon baru`,
  },
  {
    id: 'team-seas',
    name: 'Team Seas',
    focus: 'Aksi Global Bersih Pantai & Danau',
    description:
      'Menggerakkan komunitas dan kapal pembersih untuk mengangkat sampah dari pantai, danau, dan samudra.',
    url: 'https://teamseas.org/',
    category: 'ocean',
    coinToImpactLabel: (coins) =>
      `Komitmen ${coins} Koin · Setara pengangkatan ~${Math.max(1, Math.round(coins / 25))} pon sampah laut`,
  },
  {
    id: 'wwf-indonesia',
    name: 'WWF Indonesia',
    focus: 'Konservasi Hutan & Ekosistem Laut',
    description:
      'Melindungi hutan hujan, kawasan pesisir, dan edukasi pengelolaan limbah berkelanjutan.',
    url: 'https://www.wwf.id/id/donasi',
    category: 'forest',
    coinToImpactLabel: (coins) =>
      `Komitmen ${coins} Koin · Dukung program konservasi & edukasi lingkungan`,
  },
];

export const SORTING_POOL: Omit<SortingItem, 'id'>[] = [
  {
    name: 'Botol Air Mineral PET',
    category: 'plastik',
    decompositionTime: '~450 tahun',
    tip: 'Bilas, remukkan, lalu masukkan ke tempat daur ulang plastik.',
  },
  {
    name: 'Kantong Belanja HDPE',
    category: 'plastik',
    decompositionTime: '20–100 tahun',
    tip: 'Kurangi pemakaian sekali pakai dengan tas kain lipat.',
  },
  {
    name: 'Sedotan & Tutup Gelas',
    category: 'plastik',
    decompositionTime: '~200 tahun',
    tip: 'Plastik kecil mudah terbawa angin ke saluran air dan berakhir di laut.',
  },
  {
    name: 'Sisa Sayur & Kulit Buah',
    category: 'organik',
    decompositionTime: '2–6 minggu',
    tip: 'Dapat diolah menjadi kompos penyubur pohon di lahan kritis.',
  },
  {
    name: 'Daun Kering & Ranting',
    category: 'organik',
    decompositionTime: '1–3 bulan',
    tip: 'Jangan dibakar—jadikan mulsa atau kompos untuk menjaga kelembapan tanah.',
  },
  {
    name: 'Ampas Kopi & Teh',
    category: 'organik',
    decompositionTime: '3–6 minggu',
    tip: 'Kaya nitrogen alami untuk membantu pertumbuhan bibit pohon baru.',
  },
  {
    name: 'Baterai Bekas & Ponsel Rusak',
    category: 'b3_logam',
    decompositionTime: '>100 tahun (beracun)',
    tip: 'Mengandung logam berat; wajib dipisah ke dropbox limbah B3/e-waste.',
  },
  {
    name: 'Kaleng Cat & Oli Bekas',
    category: 'b3_logam',
    decompositionTime: '50–200 tahun',
    tip: 'Sisa bahan kimia tidak boleh dibuang ke selokan karena langsung menuju danau.',
  },
  {
    name: 'Kaleng Minuman Aluminium',
    category: 'b3_logam',
    decompositionTime: '80–200 tahun',
    tip: 'Aluminium bisa didaur ulang berulang kali dan menghemat 95% energi peleburan.',
  },
];

// Deterministic geometry helpers for Seoul 11
export const LAKE_CENTER = { x: 285, y: 285, rx: 122, ry: 48 };

export function getShorelineY(x: number): number {
  return 424 + Math.sin(x * 0.0085) * 14 + Math.cos(x * 0.021) * 6;
}

export function isInsideLake(x: number, y: number): boolean {
  const dx = (x - LAKE_CENTER.x) / LAKE_CENTER.rx;
  const dy = (y - LAKE_CENTER.y) / LAKE_CENTER.ry;
  return dx * dx + dy * dy <= 1.0;
}

export function isInsideCanal(x: number, y: number): boolean {
  const canalCenterX = 355 + Math.sin(y * 0.04) * 10;
  return y >= 312 && y <= getShorelineY(canalCenterX) + 8 && Math.abs(x - canalCenterX) <= 22;
}

export function isInsideOcean(x: number, y: number): boolean {
  return y >= getShorelineY(x);
}

export function isWaterPoint(x: number, y: number): boolean {
  return isInsideLake(x, y) || isInsideCanal(x, y) || isInsideOcean(x, y);
}

export interface BuildingFootprint {
  x: number;
  y: number;
  w: number;
  h: number;
  floors: number;
  hasTowerSpire?: boolean;
}

export const CITY_BUILDINGS: BuildingFootprint[] = [
  { x: 58, y: 128, w: 62, h: 92, floors: 6 },
  { x: 132, y: 102, w: 54, h: 118, floors: 8 },
  { x: 204, y: 138, w: 68, h: 76, floors: 5 },
  { x: 424, y: 92, w: 46, h: 134, floors: 9, hasTowerSpire: true },
  { x: 486, y: 118, w: 72, h: 108, floors: 7 },
  { x: 576, y: 104, w: 58, h: 124, floors: 8 },
  { x: 652, y: 134, w: 76, h: 94, floors: 6 },
  { x: 748, y: 110, w: 64, h: 120, floors: 8 },
  { x: 830, y: 126, w: 62, h: 102, floors: 7 },
  { x: 906, y: 140, w: 56, h: 88, floors: 5 },
];

export function isInsideBuildingBase(x: number, y: number): boolean {
  return CITY_BUILDINGS.some((b) => {
    const baseY = b.y + b.h;
    return x >= b.x - 10 && x <= b.x + b.w + 10 && y >= baseY - 24 && y <= baseY + 14;
  });
}

export function canPlantTreeAt(
  x: number,
  y: number,
  existingTrees: PlantedTree[]
): { ok: boolean; reason?: string } {
  if (x < 28 || x > WORLD_WIDTH - 28 || y < 192 || y > WORLD_HEIGHT - 20) {
    return { ok: false, reason: 'Area di luar zona lahan kota.' };
  }
  if (isWaterPoint(x, y)) {
    return { ok: false, reason: 'Pilih area daratan di sekitar kota atau tepi pantai.' };
  }
  if (isInsideBuildingBase(x, y)) {
    return { ok: false, reason: 'Terlalu dekat dengan bangunan kota.' };
  }
  const tooClose = existingTrees.some((tree) => {
    const dx = tree.x - x;
    const dy = tree.y - y;
    return Math.hypot(dx, dy) < 24;
  });
  if (tooClose) {
    return { ok: false, reason: 'Beri sedikit jarak dari pohon lain agar tumbuh sehat.' };
  }
  return { ok: true };
}

function seededUnit(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function generateTrashWave(count: number = INITIAL_TRASH_COUNT, seedOffset = 1): TrashItem[] {
  const kinds: TrashKind[] = [
    'plastic_bottle',
    'plastic_bag',
    'tire',
    'oil_drum',
    'ghost_net',
    'ewaste',
  ];
  const items: TrashItem[] = [];
  const lakeTarget = Math.round(count * 0.42);

  for (let i = 0; i < count; i++) {
    const s = seedOffset * 100 + i + 1;
    const kind = kinds[i % kinds.length];
    const meta = TRASH_CATALOG[kind];
    const isLake = i < lakeTarget;

    let x = 0;
    let y = 0;
    if (isLake) {
      const angle = seededUnit(s * 1.7) * Math.PI * 2;
      const r = 0.2 + seededUnit(s * 2.3) * 0.68;
      x = LAKE_CENTER.x + Math.cos(angle) * LAKE_CENTER.rx * r;
      y = LAKE_CENTER.y + Math.sin(angle) * LAKE_CENTER.ry * r;
    } else {
      x = 55 + seededUnit(s * 3.1) * (WORLD_WIDTH - 110);
      const shore = getShorelineY(x);
      const maxOceanY = 532;
      y = shore + 22 + seededUnit(s * 4.7) * Math.max(30, maxOceanY - shore - 22);
    }

    items.push({
      id: `trash-${seedOffset}-${i}`,
      kind,
      zone: isLake ? 'lake' : 'ocean',
      x,
      y,
      vx: (seededUnit(s * 5.9) - 0.5) * 8,
      vy: (seededUnit(s * 6.1) - 0.5) * 3,
      rotation: (seededUnit(s * 7.3) - 0.5) * 0.9,
      bobPhase: seededUnit(s * 8.9) * Math.PI * 2,
      coins: meta.coins,
      label: meta.label,
      awarenessFact: meta.awarenessFact,
    });
  }

  return items;
}

export function createInitialCityState(): EcoCityState {
  return {
    coins: 0,
    totalCoinsEarned: 0,
    totalCoinsDonated: 0,
    trashCleanedCount: 0,
    trees: [],
    trash: generateTrashWave(INITIAL_TRASH_COUNT, 1),
    donations: [],
    latestFact:
      'Seoul 11 tertutup abu dan perairannya penuh limbah. Mulai bersihkan danau & laut atau tanam pohon pertama!',
    hasCelebratedFullRestore: false,
  };
}

export function calculateEcoHealth(state: Pick<EcoCityState, 'trash' | 'trees'>): number {
  const remainingRatio = Math.min(1, state.trash.length / INITIAL_TRASH_COUNT);
  const waterCleanRatio = Math.max(0, 1 - remainingRatio);
  const forestRatio = Math.min(1, state.trees.length / TARGET_TREE_COUNT);
  const raw = waterCleanRatio * 55 + forestRatio * 45;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

export function calculateWaterClarity(trashCount: number): number {
  const remainingRatio = Math.min(1, trashCount / INITIAL_TRASH_COUNT);
  return Math.max(0, Math.min(100, Math.round((1 - remainingRatio) * 100)));
}

export function calculateAnnualCo2Kg(trees: PlantedTree[]): number {
  return trees.reduce((sum, t) => sum + t.co2KgPerYear, 0);
}

export function collectTrashAtPoint(
  state: EcoCityState,
  worldX: number,
  worldY: number,
  pickupRadius = 32
): {
  nextState: EcoCityState;
  collected: TrashItem | null;
} {
  let closestIdx = -1;
  let closestDist = pickupRadius;

  for (let i = 0; i < state.trash.length; i++) {
    const item = state.trash[i];
    const dist = Math.hypot(item.x - worldX, item.y - worldY);
    if (dist <= closestDist) {
      closestDist = dist;
      closestIdx = i;
    }
  }

  if (closestIdx === -1) {
    return { nextState: state, collected: null };
  }

  const collected = state.trash[closestIdx];
  const nextTrash = state.trash.filter((_, idx) => idx !== closestIdx);

  return {
    collected,
    nextState: {
      ...state,
      coins: state.coins + collected.coins,
      totalCoinsEarned: state.totalCoinsEarned + collected.coins,
      trashCleanedCount: state.trashCleanedCount + 1,
      trash: nextTrash,
      latestFact: `${collected.label}: ${collected.awarenessFact}`,
    },
  };
}

export function plantTreeInState(
  state: EcoCityState,
  worldX: number,
  worldY: number,
  species: TreeSpecies,
  nowMs = Date.now()
): {
  nextState: EcoCityState;
  planted: PlantedTree | null;
  error?: string;
} {
  const check = canPlantTreeAt(worldX, worldY, state.trees);
  if (!check.ok) {
    return { nextState: state, planted: null, error: check.reason };
  }

  const spec = TREE_CATALOG[species];
  const nearWater =
    isWaterPoint(worldX, worldY + 26) ||
    isWaterPoint(worldX, worldY - 26) ||
    isWaterPoint(worldX + 26, worldY) ||
    isWaterPoint(worldX - 26, worldY);

  const bonus = species === 'mangrove' && nearWater ? 10 : 0;
  const reward = spec.rewardCoins + bonus;

  const tree: PlantedTree = {
    id: `tree-${nowMs}-${state.trees.length + 1}`,
    species,
    x: worldX,
    y: worldY,
    plantedAt: nowMs,
    scale: 0.9 + ((state.trees.length % 5) * 0.05),
    swayPhase: (state.trees.length * 1.37) % (Math.PI * 2),
    co2KgPerYear: spec.co2KgPerYear,
  };

  const bonusNote =
    bonus > 0
      ? ' (+10 Koin bonus pesisir! Bakau efektif menyaring limbah air di tepian.)'
      : '';

  return {
    planted: tree,
    nextState: {
      ...state,
      coins: state.coins + reward,
      totalCoinsEarned: state.totalCoinsEarned + reward,
      trees: [...state.trees, tree],
      latestFact: `${spec.name} ditanam di Seoul 11! Menyerap ~${spec.co2KgPerYear} kg CO₂/tahun${bonusNote}`,
    },
  };
}

export function applySortingReward(
  state: EcoCityState,
  correctCount: number,
  totalItems: number
): { nextState: EcoCityState; coinsAwarded: number } {
  const coinsAwarded = correctCount * 20 + (correctCount === totalItems ? 40 : 0);
  return {
    coinsAwarded,
    nextState: {
      ...state,
      coins: state.coins + coinsAwarded,
      totalCoinsEarned: state.totalCoinsEarned + coinsAwarded,
      latestFact: `Pilah Limbah selesai (${correctCount}/${totalItems} benar) · +${coinsAwarded} Koin Hijau ditambahkan ke dompet aksimu!`,
    },
  };
}

export function pledgeCoinsToOrganization(
  state: EcoCityState,
  orgId: string,
  amount: number,
  nowIso = new Date().toISOString()
): {
  nextState: EcoCityState;
  record: DonationRecord | null;
  error?: string;
} {
  const org = DONATION_ORGANIZATIONS.find((o) => o.id === orgId);
  if (!org) {
    return { nextState: state, record: null, error: 'Organisasi tujuan tidak ditemukan.' };
  }
  const cleanAmount = Math.floor(amount);
  if (!Number.isFinite(cleanAmount) || cleanAmount < MIN_DONATION_COINS) {
    return {
      nextState: state,
      record: null,
      error: `Minimal donasi adalah ${MIN_DONATION_COINS} Koin Hijau.`,
    };
  }
  if (cleanAmount > state.coins) {
    return {
      nextState: state,
      record: null,
      error: 'Koin Hijau kamu belum cukup untuk jumlah tersebut.',
    };
  }

  const record: DonationRecord = {
    id: `don-${Date.now()}-${state.donations.length + 1}`,
    orgId: org.id,
    orgName: org.name,
    url: org.url,
    coinsPledged: cleanAmount,
    impactSummary: org.coinToImpactLabel(cleanAmount),
    createdAt: nowIso,
  };

  return {
    record,
    nextState: {
      ...state,
      coins: state.coins - cleanAmount,
      totalCoinsDonated: state.totalCoinsDonated + cleanAmount,
      donations: [record, ...state.donations],
      latestFact: `Komitmen ${cleanAmount} Koin disalurkan menuju ${org.name}. Lanjutkan aksi nyatamu melalui tautan resmi!`,
    },
  };
}

export function spawnNewTrashWave(state: EcoCityState, waveIndex: number): EcoCityState {
  const extra = generateTrashWave(12, waveIndex + 10);
  return {
    ...state,
    trash: [...state.trash, ...extra],
    latestFact:
      'Gelombang pasang membawa sampah baru ke Teluk Seoul 11! Ayo bersihkan lagi untuk menambah Koin Hijau.',
  };
}

export function createSortingDeck(seed = 1): SortingItem[] {
  const items = SORTING_POOL.map((item, idx) => ({
    ...item,
    id: `sort-${seed}-${idx}`,
  }));
  // Deterministic Fisher-Yates shuffle
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(seededUnit(seed * 31 + i) * (i + 1));
    const temp = items[i];
    items[i] = items[j];
    items[j] = temp;
  }
  return items;
}
