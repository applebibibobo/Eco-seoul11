import { useState } from 'react';
import { CheckCircle2, Leaf, Recycle, ShieldAlert, X } from 'lucide-react';
import { SortingItem, WasteCategory, createSortingDeck } from '../game/ecoEngine';
import { soundFx } from '../game/soundFx';

interface WasteSortingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: (correctCount: number, totalItems: number) => void;
}

const BIN_OPTIONS: {
  id: WasteCategory;
  title: string;
  subtitle: string;
  accentClass: string;
}[] = [
  {
    id: 'plastik',
    title: 'Plastik & Kemasan',
    subtitle: 'Botol PET, kresek, sedotan',
    accentClass: 'border-sky-500/60 bg-sky-950/60 hover:bg-sky-900/80 text-sky-100',
  },
  {
    id: 'organik',
    title: 'Organik & Kompos',
    subtitle: 'Sisa buah, daun, ampas kopi',
    accentClass: 'border-emerald-500/60 bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-100',
  },
  {
    id: 'b3_logam',
    title: 'Logam & Limbah B3',
    subtitle: 'Baterai, kaleng, sisa kimia',
    accentClass: 'border-amber-500/60 bg-amber-950/60 hover:bg-amber-900/80 text-amber-100',
  },
];

export function WasteSortingModal({ isOpen, onClose, onComplete }: WasteSortingModalProps) {
  const [seed, setSeed] = useState(1);
  const [deck, setDeck] = useState<SortingItem[]>(() => createSortingDeck(1));
  const [index, setIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    item: SortingItem;
  } | null>(null);
  const [finished, setFinished] = useState(false);

  if (!isOpen) return null;

  const currentItem = deck[index];

  const handleResetRound = () => {
    const nextSeed = seed + 1;
    setSeed(nextSeed);
    setDeck(createSortingDeck(nextSeed));
    setIndex(0);
    setCorrectCount(0);
    setFeedback(null);
    setFinished(false);
  };

  const handlePickBin = (chosen: WasteCategory) => {
    if (feedback || finished || !currentItem) return;
    const isCorrect = chosen === currentItem.category;
    if (isCorrect) {
      soundFx.playSortSuccess();
      setCorrectCount((c) => c + 1);
    } else {
      soundFx.playSoftError();
    }
    setFeedback({ isCorrect, item: currentItem });
  };

  const handleNext = () => {
    if (!feedback) return;
    const nextIdx = index + 1;
    if (nextIdx >= deck.length) {
      setFinished(true);
      onComplete(correctCount, deck.length);
    } else {
      setIndex(nextIdx);
      setFeedback(null);
    }
  };

  const handleClose = () => {
    handleResetRound();
    onClose();
  };

  const potentialCoins = correctCount * 20 + (correctCount === deck.length ? 40 : 0);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-stone-950/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sorting-modal-title"
    >
      <div className="w-full max-w-xl rounded-2xl border border-stone-700 bg-stone-900 p-6 text-stone-100 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-stone-800 pb-4">
          <div>
            <h2 id="sorting-modal-title" className="font-display text-2xl font-bold text-stone-50">
              Mini-Game Pilah Limbah
            </h2>
            <p className="mt-1 text-sm text-stone-400">
              Pilih tempat pemilahan yang tepat untuk mengubah sampah Seoul 11 menjadi Koin Hijau.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup mini-game pilah limbah"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stone-700 bg-stone-800 text-stone-300 transition-colors hover:bg-stone-700 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {finished ? (
          <div className="mt-6 space-y-5">
            <div className="rounded-xl border border-emerald-700/50 bg-emerald-950/40 p-5 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
              <p className="mt-3 font-display text-2xl font-bold text-white">
                Pemilahan Selesai
              </p>
              <p className="mt-1 text-sm text-stone-300">
                Kamu memilah benar{' '}
                <span className="font-mono-tabular font-bold text-emerald-300">
                  {correctCount}/{deck.length}
                </span>{' '}
                jenis limbah dan meraih{' '}
                <span className="font-mono-tabular font-bold text-amber-300">
                  +{potentialCoins} Koin Hijau
                </span>
                .
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleResetRound}
                className="rounded-lg border border-stone-700 bg-stone-800 px-4 py-2.5 text-sm font-semibold text-stone-200 transition-colors hover:bg-stone-700"
              >
                Main Lagi
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-stone-950 transition-colors hover:bg-emerald-400"
              >
                Kembali ke Seoul 11
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            <div className="flex items-center justify-between text-xs text-stone-400">
              <span className="font-mono-tabular">
                Limbah {index + 1} / {deck.length}
              </span>
              <span className="font-mono-tabular text-emerald-400">
                Skor Benar: {correctCount} · +{correctCount * 20} Koin
              </span>
            </div>

            <div className="rounded-xl border border-stone-700/80 bg-stone-950/80 p-5">
              <p className="text-xs font-medium text-stone-400">Item ditemukan di perairan</p>
              <h3 className="mt-1 font-display text-xl font-bold text-stone-50">
                {currentItem.name}
              </h3>
              <p className="mt-1 text-xs text-stone-400">
                Waktu urai alami: {currentItem.decompositionTime}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {BIN_OPTIONS.map((bin) => {
                const Icon =
                  bin.id === 'plastik' ? Recycle : bin.id === 'organik' ? Leaf : ShieldAlert;
                return (
                  <button
                    key={bin.id}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => handlePickBin(bin.id)}
                    className={`flex flex-col items-start rounded-xl border p-4 text-left transition-colors disabled:opacity-60 ${bin.accentClass}`}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="mt-2.5 text-sm font-bold">{bin.title}</span>
                    <span className="mt-1 text-xs opacity-80">{bin.subtitle}</span>
                  </button>
                );
              })}
            </div>

            {feedback && (
              <div
                className={`rounded-xl border p-4 ${
                  feedback.isCorrect
                    ? 'border-emerald-700/70 bg-emerald-950/50 text-emerald-100'
                    : 'border-rose-700/70 bg-rose-950/50 text-rose-100'
                }`}
              >
                <p className="text-sm font-bold">
                  {feedback.isCorrect
                    ? 'Tepat! +20 Koin Hijau'
                    : `Kurang tepat — masuk ke kategori ${
                        BIN_OPTIONS.find((b) => b.id === feedback.item.category)?.title
                      }`}
                </p>
                <p className="mt-1 text-xs leading-relaxed opacity-90">{feedback.item.tip}</p>
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={handleNext}
                    className="rounded-lg bg-stone-100 px-4 py-2 text-xs font-bold text-stone-950 transition-colors hover:bg-white"
                  >
                    {index + 1 >= deck.length ? 'Lihat Hasil & Ambil Koin' : 'Limbah Berikutnya'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
