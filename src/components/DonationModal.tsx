import { useRef, useState } from 'react';
import { ExternalLink, HeartHandshake, X } from 'lucide-react';
import {
  DONATION_ORGANIZATIONS,
  DonationRecord,
  MIN_DONATION_COINS,
} from '../game/ecoEngine';

interface DonationModalProps {
  isOpen: boolean;
  coins: number;
  totalCoinsDonated: number;
  donations: DonationRecord[];
  onClose: () => void;
  onPledge: (orgId: string, amount: number) => {
    ok: boolean;
    record?: DonationRecord;
    error?: string;
  };
}

const PRESET_AMOUNTS = [25, 50, 100, 250];

export function DonationModal({
  isOpen,
  coins,
  totalCoinsDonated,
  donations,
  onClose,
  onPledge,
}: DonationModalProps) {
  const [selectedOrgId, setSelectedOrgId] = useState(DONATION_ORGANIZATIONS[0].id);
  const [pledgeAmount, setPledgeAmount] = useState<number>(50);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedRecord, setConfirmedRecord] = useState<DonationRecord | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  if (!isOpen) return null;

  const selectedOrg =
    DONATION_ORGANIZATIONS.find((o) => o.id === selectedOrgId) ?? DONATION_ORGANIZATIONS[0];

  const handleConfirmPledge = () => {
    setErrorMsg(null);
    const res = onPledge(selectedOrg.id, pledgeAmount);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Gagal memproses komitmen donasi.');
      return;
    }
    if (res.record) {
      setConfirmedRecord(res.record);
      scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-stone-950/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="donation-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-2xl border border-stone-700 bg-stone-900 text-stone-100 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-stone-800 px-6 py-5">
          <div>
            <h2 id="donation-modal-title" className="font-display text-2xl font-bold text-stone-50">
              Donasi Nyata Koin Hijau
            </h2>
            <p className="mt-1 text-sm text-stone-400">
              Ubah koin hasil membersihkan Seoul 11 menjadi komitmen dukungan langsung ke organisasi
              pembersihan sampah laut &amp; reboisasi resmi.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup portal donasi"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stone-700 bg-stone-800 text-stone-300 transition-colors hover:bg-stone-700 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div ref={scrollRef} className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Coin Summary Strip */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-stone-800 bg-stone-950/70 p-4">
              <p className="text-xs text-stone-400">Saldo Koin Hijau Tersedia</p>
              <p className="mt-1 font-mono-tabular text-2xl font-bold text-amber-300">
                {coins} Koin
              </p>
            </div>
            <div className="rounded-xl border border-stone-800 bg-stone-950/70 p-4">
              <p className="text-xs text-stone-400">Total Koin Sudah Disalurkan</p>
              <p className="mt-1 font-mono-tabular text-2xl font-bold text-emerald-400">
                {totalCoinsDonated} Koin
              </p>
            </div>
          </div>

          {confirmedRecord && (
            <div
              data-testid="donation-confirmed-banner"
              className="rounded-xl border border-emerald-500/70 bg-emerald-950/60 p-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-bold text-emerald-300">
                    Komitmen {confirmedRecord.coinsPledged} Koin Tercatat untuk{' '}
                    {confirmedRecord.orgName}
                  </p>
                  <p className="mt-1 text-xs text-stone-200">{confirmedRecord.impactSummary}</p>
                </div>
                <a
                  href={confirmedRecord.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-bold text-stone-950 transition-colors hover:bg-emerald-300 whitespace-nowrap"
                >
                  <span>Buka Situs Donasi Resmi</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            </div>
          )}

          {/* Choose Organization */}
          <div>
            <h3 className="text-sm font-semibold text-stone-200">
              1. Pilih Organisasi Lingkungan &amp; Sampah
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-2.5">
              {DONATION_ORGANIZATIONS.map((org) => {
                const isSelected = org.id === selectedOrg.id;
                return (
                  <div
                    key={org.id}
                    className={`flex flex-col justify-between gap-3 rounded-xl border p-4 transition-colors sm:flex-row sm:items-center ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-950/35'
                        : 'border-stone-800 bg-stone-950/50 hover:border-stone-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedOrgId(org.id);
                        setErrorMsg(null);
                      }}
                      className="flex-1 text-left"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-xs text-stone-400">
                        <span className="text-base font-bold text-stone-100">{org.name}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-400">{org.focus}</span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-stone-300">
                        {org.description}
                      </p>
                    </button>

                    <a
                      href={org.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-stone-700 bg-stone-800 px-3 py-2 text-xs font-semibold text-stone-200 transition-colors hover:bg-stone-700 hover:text-white whitespace-nowrap"
                    >
                      <span>Link Resmi</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Choose Coin Amount */}
          <div className="rounded-xl border border-stone-800 bg-stone-950/60 p-4">
            <h3 className="text-sm font-semibold text-stone-200">
              2. Pilih Jumlah Koin untuk Disalurkan (Minimal {MIN_DONATION_COINS} Koin)
            </h3>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {PRESET_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => {
                    setPledgeAmount(amt);
                    setErrorMsg(null);
                  }}
                  className={`rounded-lg border px-3.5 py-2 font-mono-tabular text-xs font-bold transition-colors ${
                    pledgeAmount === amt
                      ? 'border-emerald-400 bg-emerald-500 text-stone-950'
                      : 'border-stone-700 bg-stone-800 text-stone-200 hover:bg-stone-700'
                  }`}
                >
                  {amt} Koin
                </button>
              ))}
              {coins >= MIN_DONATION_COINS && (
                <button
                  type="button"
                  onClick={() => {
                    setPledgeAmount(coins);
                    setErrorMsg(null);
                  }}
                  className={`rounded-lg border px-3.5 py-2 font-mono-tabular text-xs font-bold transition-colors ${
                    pledgeAmount === coins
                      ? 'border-emerald-400 bg-emerald-500 text-stone-950'
                      : 'border-stone-700 bg-stone-800 text-stone-200 hover:bg-stone-700'
                  }`}
                >
                  Semua ({coins} Koin)
                </button>
              )}
            </div>

            <p className="mt-3 text-xs text-stone-300">
              {selectedOrg.coinToImpactLabel(pledgeAmount)}
            </p>

            {errorMsg && (
              <p className="mt-2 text-xs font-semibold text-rose-400" role="alert">
                {errorMsg}
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-stone-800 pt-4">
              <p className="max-w-md text-xs text-stone-400">
                Koin di aplikasi mencatat komitmen aksimu; transaksi donasi asli dilakukan langsung
                di situs resmi organisasi pilihanmu.
              </p>
              <button
                type="button"
                disabled={coins < MIN_DONATION_COINS}
                onClick={handleConfirmPledge}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-bold text-stone-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-stone-700 disabled:text-stone-400 whitespace-nowrap"
              >
                <HeartHandshake className="h-4 w-4" />
                <span>Tukar {pledgeAmount} Koin &amp; Catat Donasi</span>
              </button>
            </div>

            {confirmedRecord && (
              <div className="mt-4 flex flex-col gap-2.5 rounded-lg border border-emerald-500/50 bg-emerald-950/50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs font-semibold text-emerald-200">
                  Siap disalurkan ke {confirmedRecord.orgName} ({confirmedRecord.coinsPledged} Koin).
                </p>
                <a
                  href={confirmedRecord.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-400 px-3.5 py-2 text-xs font-bold text-stone-950 hover:bg-emerald-300 whitespace-nowrap"
                >
                  <span>Lanjut ke {confirmedRecord.orgName}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </div>

          {/* Pledge History */}
          {donations.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-stone-200">Riwayat Komitmen Donasi</h3>
              <div className="mt-2 divide-y divide-stone-800 rounded-xl border border-stone-800 bg-stone-950/50">
                {donations.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-stone-100">{item.orgName}</p>
                      <p className="text-stone-400">{item.impactSummary}</p>
                    </div>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-emerald-400 hover:underline whitespace-nowrap"
                    >
                      <span>Lanjutkan Donasi</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
