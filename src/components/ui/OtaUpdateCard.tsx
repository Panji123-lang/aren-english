import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Cloud,
  Laptop,
  Loader2,
  RefreshCw,
  Smartphone,
  WifiOff,
} from 'lucide-react';
import { useArenStore } from '../../store/useArenStore';
import { triggerLightHaptic } from '../../services/nativeSystem';
import { staggerItem } from '../../styles/motionTokens';

interface FlutterOtaWindow extends Window {
  flutter_inappwebview?: {
    callHandler: (name: string, ...args: unknown[]) => Promise<unknown>;
  };
}

interface OtaConfigResponse {
  otaUrl?: string;
  activeUrl?: string;
  isLive?: boolean;
}

const HTTP_LOCAL = 'http' + '://127.0.0.1:5173';

export function OtaUpdateCard() {
  const { themeMode } = useArenStore();
  const isNight = themeMode === 'night';

  const [inApk, setInApk] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [activeUrl, setActiveUrl] = useState('');
  const [isLive, setIsLive] = useState(false);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  useEffect(() => {
    const win = window as FlutterOtaWindow;
    if (!win.flutter_inappwebview?.callHandler) return;
    setInApk(true);
    void win.flutter_inappwebview
      .callHandler('getOtaConfig')
      .then((res) => {
        const cfg = (res || {}) as OtaConfigResponse;
        setUrlInput(cfg.otaUrl || '');
        setActiveUrl(cfg.activeUrl || '');
        setIsLive(Boolean(cfg.isLive));
      })
      .catch(() => {});
  }, []);

  const applyUrl = async (target: string) => {
    const win = window as FlutterOtaWindow;
    if (!win.flutter_inappwebview?.callHandler) return;
    void triggerLightHaptic();
    setSaving(true);
    setNotice(null);
    try {
      const res = (await win.flutter_inappwebview.callHandler(
        'setOtaUrl',
        target.trim()
      )) as { ok?: boolean; error?: string; mode?: string };

      if (!res?.ok) {
        setNotice({
          ok: false,
          text: res?.error || 'URL tidak dapat dijangkau.',
        });
      } else {
        setUrlInput(target.trim());
        setNotice({
          ok: true,
          text:
            res.mode === 'offline'
              ? 'Beralih ke Mode Offline APK...'
              : 'Berhasil! Memuat versi terbaru...',
        });
      }
    } catch {
      setNotice({ ok: false, text: 'Gagal menyimpan pengaturan OTA.' });
    } finally {
      setSaving(false);
    }
  };

  const handleForceRefresh = async () => {
    const win = window as FlutterOtaWindow;
    if (!win.flutter_inappwebview?.callHandler) return;
    void triggerLightHaptic();
    setRefreshing(true);
    try {
      await win.flutter_inappwebview.callHandler('forceRefreshOta');
    } finally {
      setRefreshing(false);
    }
  };

  if (!inApk) return null;

  const isTermuxDev = activeUrl.includes('127.0.0.1:5173');

  return (
    <motion.section
      variants={staggerItem}
      className={[
        'clay-card p-5',
        isNight
          ? 'border-violet-500/45 bg-[#1B1936] text-white'
          : 'border-violet-200 bg-white text-[#2B2533]',
      ].join(' ')}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-white">
            <Cloud className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-display text-base font-black">
              Auto-Update (OTA)
            </h2>
            <p className="text-[11px] opacity-75">
              Update UI otomatis tanpa download APK ulang
            </p>
          </div>
        </div>

        <span
          className={[
            'rounded-full px-2.5 py-1 text-[10px] font-black',
            isTermuxDev
              ? 'bg-amber-500/20 text-amber-500'
              : isLive
                ? 'bg-emerald-500/20 text-emerald-500'
                : 'bg-slate-500/20 text-slate-400',
          ].join(' ')}
        >
          {isTermuxDev ? 'Termux 0 KB' : isLive ? 'Live OTA' : 'Offline APK'}
        </span>
      </div>

      <label
        className="mt-3 block text-[11px] font-extrabold opacity-80"
        htmlFor="ota-url-input"
      >
        URL Web Vercel / Dev Termux
      </label>
      <input
        id="ota-url-input"
        type="url"
        value={urlInput}
        onChange={(e) => setUrlInput(e.target.value)}
        placeholder="https://aren-english.vercel.app"
        className={[
          'mt-1 min-h-11 w-full rounded-2xl border-2 px-3.5 text-xs font-bold outline-none focus:border-violet-500',
          isNight
            ? 'border-indigo-700 bg-slate-900/70 text-white'
            : 'border-slate-200 bg-slate-50 text-[#2B2533]',
        ].join(' ')}
      />

      <div className="mt-2.5 grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={saving}
          onClick={() => void applyUrl(urlInput)}
          className="btn-tactile flex min-h-11 items-center justify-center gap-1.5 rounded-2xl border-2 border-violet-800 bg-violet-600 font-display text-xs font-black text-white disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Cloud className="h-4 w-4" />
          )}
          <span>Simpan OTA</span>
        </button>

        <button
          type="button"
          disabled={refreshing || !isLive}
          onClick={() => void handleForceRefresh()}
          className={[
            'btn-tactile flex min-h-11 items-center justify-center gap-1.5 rounded-2xl border-2 font-display text-xs font-black disabled:opacity-45',
            isNight
              ? 'border-indigo-700 bg-slate-900/70 text-cyan-300'
              : 'border-violet-200 bg-violet-50 text-violet-700',
          ].join(' ')}
        >
          {refreshing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          <span>Cek Update</span>
        </button>
      </div>

      {/* Tombol Pintas Mode Termux 0 KB & Mode Offline */}
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={saving}
          onClick={() => void applyUrl(HTTP_LOCAL)}
          className={[
            'btn-tactile flex min-h-10 items-center justify-center gap-1.5 rounded-xl border-2 text-[11px] font-black',
            isNight
              ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
              : 'border-amber-300 bg-amber-50 text-amber-800',
          ].join(' ')}
        >
          <Laptop className="h-3.5 w-3.5" />
          <span>Termux (0 KB)</span>
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={() => void applyUrl('')}
          className={[
            'btn-tactile flex min-h-10 items-center justify-center gap-1.5 rounded-xl border-2 text-[11px] font-black',
            isNight
              ? 'border-slate-700 bg-slate-900/60 text-slate-300'
              : 'border-slate-200 bg-slate-100 text-slate-700',
          ].join(' ')}
        >
          <Smartphone className="h-3.5 w-3.5" />
          <span>Offline APK</span>
        </button>
      </div>

      {notice ? (
        <div
          className={[
            'mt-3 flex items-start gap-2 rounded-2xl border p-3 text-xs font-bold',
            notice.ok
              ? 'border-emerald-400 bg-emerald-500/15 text-emerald-500'
              : 'border-rose-400 bg-rose-500/15 text-rose-500',
          ].join(' ')}
        >
          {!notice.ok ? <WifiOff className="mt-0.5 h-4 w-4 shrink-0" /> : null}
          <span>{notice.text}</span>
        </div>
      ) : null}
    </motion.section>
  );
}
