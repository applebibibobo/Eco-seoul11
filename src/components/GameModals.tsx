import { HeartHandshake, Play, RotateCcw, Sparkles } from 'lucide-react';

interface PauseModalProps {
  isOpen: boolean;
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export function PauseModal({
  isOpen,
  onResume,
  onRestart,
  onReturnTitle,
}: PauseModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-stone-950/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-stone-700 bg-stone-900 p-6 text-stone-100 shadow-2xl">
        <h2 id="pause-modal-title" className="font-display text-2xl font-bold text-white">
          Permainan Dijeda
        </h2>
        <p className="mt-1 text-sm text-stone-400">
          Progres pemulihan Seoul 11 tersimpan otomatis di perangkat ini.
        </p>

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={onResume}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-bold text-stone-950 transition-colors hover:bg-emerald-400"
          >
            <Play className="h-4 w-4" />
            <span>Lanjutkan</span>
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-stone-700 bg-stone-800 px-5 py-2.5 text-sm font-semibold text-stone-200 transition-colors hover:bg-stone-700"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Mulai Ulang Kota</span>
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="rounded-lg border border-stone-800 bg-stone-950 px-5 py-2.5 text-sm font-medium text-stone-400 transition-colors hover:text-stone-200"
          >
            Kembali ke Layar Awal
          </button>
        </div>
      </div>
    </div>
  );
}

interface VictoryModalProps {
  isOpen: boolean;
  treesPlanted: number;
  trashCleaned: number;
  coins: number;
  onContinuePlaying: () => void;
  onOpenDonate: () => void;
}

export function VictoryModal({
  isOpen,
  treesPlanted,
  trashCleaned,
  coins,
  onContinuePlaying,
  onOpenDonate,
}: VictoryModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-stone-950/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-emerald-600/60 bg-stone-900 p-6 text-stone-100 shadow-2xl">
        <div className="flex items-center gap-2 text-emerald-400">
          <Sparkles className="h-5 w-5" />
          <span className="text-xs font-semibold">Seoul 11 Pulih 100%</span>
        </div>
        <h2 id="victory-modal-title" className="mt-2 font-display text-3xl font-bold text-white">
          Kota Kembali Hijau &amp; Jernih
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-stone-300">
          Danau dan Teluk Seoul 11 bersih dari limbah, dan pepohonan baru telah memulihkan udara
          kota. Sekarang kamu bisa menyalurkan Koin Hijau ke donasi lingkungan nyata atau terus
          menanam pohon lebih banyak lagi.
        </p>

        <div className="mt-5 grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-stone-800 bg-stone-950/70 p-3">
            <p className="text-xs text-stone-400">Pohon</p>
            <p className="mt-1 font-mono-tabular text-xl font-bold text-emerald-400">
              {treesPlanted}
            </p>
          </div>
          <div className="rounded-xl border border-stone-800 bg-stone-950/70 p-3">
            <p className="text-xs text-stone-400">Sampah</p>
            <p className="mt-1 font-mono-tabular text-xl font-bold text-sky-400">
              {trashCleaned}
            </p>
          </div>
          <div className="rounded-xl border border-stone-800 bg-stone-950/70 p-3">
            <p className="text-xs text-stone-400">Koin Hijau</p>
            <p className="mt-1 font-mono-tabular text-xl font-bold text-amber-300">{coins}</p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onContinuePlaying}
            className="rounded-lg border border-stone-700 bg-stone-800 px-4 py-2.5 text-sm font-semibold text-stone-200 transition-colors hover:bg-stone-700"
          >
            Terus Tanam &amp; Bersihkan
          </button>
          <button
            type="button"
            data-start="true"
            onClick={onOpenDonate}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-bold text-stone-950 transition-colors hover:bg-emerald-400"
          >
            <HeartHandshake className="h-4 w-4" />
            <span>Donasikan Koin Sekarang</span>
          </button>
        </div>
      </div>
    </div>
  );
}
