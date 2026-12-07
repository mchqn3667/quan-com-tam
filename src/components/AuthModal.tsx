import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  CloudOff,
  LogIn,
  LogOut,
  RefreshCw,
  Store,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import {
  fetchCloudSave,
  isSupabaseConfigured,
  pickNewestSave,
  supabase,
  upsertCloudProgress,
} from '../lib/supabase';
import { useGameStore } from '../store/useGameStore';
import { buildSavePayload } from '../utils/saveSystem';
import { BottomSheetModal } from './BottomSheetModal';
import { CatPreviewCanvas } from './CatPreviewCanvas';

interface AuthModalProps {
  onClose: () => void;
  zIndexClass?: string;
}

export function AuthModal({ onClose, zIndexClass = 'z-50' }: AuthModalProps) {
  const shopName = useGameStore((s) => s.shopName);
  const cloudUser = useGameStore((s) => s.cloudUser);
  const cloudSyncStatus = useGameStore((s) => s.cloudSyncStatus);
  const ownerCatSkinId = useGameStore((s) => s.ownerCatSkinId);
  const ownerLevel = useGameStore((s) => s.ownerLevel);
  const day = useGameStore((s) => s.day);

  const setShopName = useGameStore((s) => s.setShopName);
  const setCloudUser = useGameStore((s) => s.setCloudUser);
  const enterGuestMode = useGameStore((s) => s.enterGuestMode);
  const loadFromSave = useGameStore((s) => s.loadFromSave);
  const syncCloudNow = useGameStore((s) => s.syncCloudNow);

  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [nameInput, setNameInput] = useState(shopName);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{
    tone: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  const handleGuestPlay = () => {
    enterGuestMode(nameInput);
    onClose();
  };

  const handleSaveShopNameOnly = () => {
    setShopName(nameInput);
    setStatus({ tone: 'success', text: 'Đã cập nhật tên quán!' });
  };

  const handleLogout = async () => {
    setBusy(true);
    try {
      await supabase?.auth.signOut();
    } catch {
      // Ignore network sign-out failure
    }
    setCloudUser(null);
    setBusy(false);
    setStatus({ tone: 'info', text: 'Đã chuyển về Chế độ Khách.' });
  };

  const handleManualSync = async () => {
    setBusy(true);
    const ok = await syncCloudNow();
    setBusy(false);
    setStatus(
      ok
        ? { tone: 'success', text: 'Đã đồng bộ Cloud & Bảng xếp hạng!' }
        : { tone: 'error', text: 'Chưa thể đồng bộ Cloud. Tiến độ vẫn lưu trên máy.' },
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !isSupabaseConfigured) {
      setStatus({
        tone: 'info',
        text: 'Chưa cấu hình khóa Supabase — hãy bấm "Chơi Khách ngay" (tự lưu trên máy).',
      });
      return;
    }

    const cleanEmail = email.trim();
    const cleanName = nameInput.trim().slice(0, 40) || 'Cơm Tấm Sài Gòn';
    if (!cleanEmail || password.length < 6) {
      setStatus({
        tone: 'error',
        text: 'Nhập email hợp lệ và mật khẩu tối thiểu 6 ký tự.',
      });
      return;
    }

    setBusy(true);
    setStatus(null);

    try {
      if (tab === 'register') {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { shop_name: cleanName },
          },
        });
        if (error) {
          setStatus({ tone: 'error', text: error.message });
          setBusy(false);
          return;
        }

        const user = data.user;
        if (!user) {
          setStatus({ tone: 'error', text: 'Không thể tạo tài khoản.' });
          setBusy(false);
          return;
        }

        const summary = {
          id: user.id,
          email: user.email ?? cleanEmail,
          shopName: cleanName,
        };
        setShopName(cleanName);

        if (data.session) {
          setCloudUser(summary);
          const currentPayload = buildSavePayload(useGameStore.getState());
          const upRes = await upsertCloudProgress(summary, currentPayload);
          setStatus({
            tone: 'success',
            text: upRes.ok
              ? 'Đăng ký & đẩy tiến trình Khách lên Cloud thành công!'
              : 'Đã tạo tài khoản (tiến độ lưu cục bộ, chờ bảng Cloud).',
          });
        } else {
          setStatus({
            tone: 'info',
            text: 'Đã đăng ký! Kiểm tra email xác nhận rồi đăng nhập để đồng bộ.',
          });
        }
        setBusy(false);
        return;
      }

      // Login flow: sync newest save between Cloud and Local device
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error || !data.user) {
        setStatus({
          tone: 'error',
          text: error?.message ?? 'Sai email hoặc mật khẩu.',
        });
        setBusy(false);
        return;
      }

      const metaShopName =
        typeof data.user.user_metadata?.shop_name === 'string'
          ? data.user.user_metadata.shop_name
          : null;
      const cloudRes = await fetchCloudSave(data.user.id);
      const localSave = buildSavePayload(useGameStore.getState());
      const winner = pickNewestSave(localSave, cloudRes.save);

      const resolvedName =
        (winner === 'cloud'
          ? cloudRes.shopName ?? metaShopName ?? shopName
          : shopName || cloudRes.shopName || metaShopName) || 'Cơm Tấm Sài Gòn';

      const summary = {
        id: data.user.id,
        email: data.user.email ?? cleanEmail,
        shopName: resolvedName,
      };

      if (winner === 'cloud' && cloudRes.save) {
        loadFromSave({ ...cloudRes.save, shopName: resolvedName });
        setCloudUser(summary);
        await upsertCloudProgress(
          summary,
          buildSavePayload(useGameStore.getState()),
        );
        setStatus({
          tone: 'success',
          text: `Đã tải bản lưu Cloud mới nhất (Ngày ${cloudRes.save.day})!`,
        });
      } else {
        setShopName(resolvedName);
        setCloudUser(summary);
        await upsertCloudProgress(
          summary,
          buildSavePayload(useGameStore.getState()),
        );
        setStatus({
          tone: 'success',
          text: `Đã đăng nhập & đẩy tiến độ máy (Ngày ${localSave.day}) lên Cloud!`,
        });
      }
    } catch (err) {
      setStatus({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Lỗi kết nối tài khoản.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheetModal
      maxWidthClass="md:max-w-md"
      zIndexClass={zIndexClass}
      ariaLabel="Tài khoản & Cloud Save"
      header={
        <div className="flex items-center justify-between gap-2 border-b border-[#D6CCB9] bg-[#231D18] px-4 py-3 text-[#F6F1E7]">
          <div className="flex items-center gap-2 min-w-0">
            {isSupabaseConfigured ? (
              <Cloud className="h-5 w-5 shrink-0 text-[#38BDF8]" />
            ) : (
              <CloudOff className="h-5 w-5 shrink-0 text-[#FBBF24]" />
            )}
            <h2 className="truncate font-display text-base font-bold sm:text-lg">
              Tài Khoản & Cloud
            </h2>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                cloudUser
                  ? 'bg-[#065F46] text-[#A7F3D0]'
                  : 'bg-[#3A3129] text-[#FDE68A]'
              }`}
            >
              {cloudUser ? 'Cloud' : 'Khách'}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng tài khoản"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#D6CBB8] hover:bg-[#352E28] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      }
      bodyClassName="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5"
      footer={
        !cloudUser ? (
          <button
            type="button"
            onClick={handleGuestPlay}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#D4841A] bg-[#FFFBEB] px-4 text-sm font-extrabold text-[#92400E] hover:bg-[#FEF3C7]"
          >
            <UserCheck className="h-4 w-4" />
            <span>Chơi Khách ngay</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#27211D] px-4 text-sm font-bold text-white hover:bg-[#3A3129]"
          >
            Đóng
          </button>
        )
      }
    >
      {/* Shop Preview Banner */}
      <div className="flex items-center gap-3 rounded-xl border border-[#E5DCCB] bg-white p-3">
        <CatPreviewCanvas
          skinId={ownerCatSkinId}
          roleVariant="owner"
          size={52}
          animated
          expression="happy"
        />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-extrabold text-[#231C16]">
            {shopName}
          </div>
          <div className="mt-0.5 font-mono-num text-xs font-semibold text-[#65594C]">
            Ngày {day} · LV.{ownerLevel} ·{' '}
            {cloudUser
              ? cloudSyncStatus === 'syncing'
                ? 'Đang lưu...'
                : 'Đã kết nối Cloud'
              : 'Lưu trên máy'}
          </div>
        </div>
      </div>

      {status && (
        <div
          role="status"
          className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold ${
            status.tone === 'success'
              ? 'border-[#86EFAC] bg-[#ECFDF5] text-[#065F46]'
              : status.tone === 'error'
                ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]'
                : 'border-[#FCD34D] bg-[#FFFBEB] text-[#92400E]'
          }`}
        >
          {status.tone === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{status.text}</span>
        </div>
      )}

      {cloudUser ? (
        <div className="space-y-3">
          <div className="rounded-xl border border-[#D6CCB9] bg-white p-3.5 space-y-2.5">
            <div className="text-xs font-semibold text-[#65594C]">
              Email: <strong className="text-[#231C16]">{cloudUser.email}</strong>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#4A4036]">
                Tên quán hiển thị Xếp hạng
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={40}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="min-h-[42px] flex-1 rounded-lg border border-[#D6CCB9] bg-[#FAF7F2] px-3 text-sm font-semibold text-[#231C16] focus:border-[#C84B24] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSaveShopNameOnly}
                  className="min-h-[42px] rounded-lg bg-[#1F5E55] px-3 text-xs font-bold text-white hover:bg-[#164740]"
                >
                  Lưu tên
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={handleManualSync}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#0284C7] px-3 text-xs font-bold text-white hover:bg-[#0369A1] disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} />
              <span>Đồng bộ ngay</span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={handleLogout}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-3 text-xs font-bold text-[#B91C1C] hover:bg-[#FEE2E2] disabled:opacity-50"
            >
              <LogOut className="h-4 w-4" />
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {!isSupabaseConfigured && (
            <div className="rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-3 py-2 text-xs font-medium text-[#92400E]">
              Chế độ Khách Offline đang bật (chưa có biến môi trường Supabase). Bạn vẫn đặt Tên quán và chơi đầy đủ trên máy!
            </div>
          )}

          {/* 2 Auth Tabs: Login / Register */}
          <div
            role="tablist"
            className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#D6CCB9] bg-[#EFE9DC] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'login'}
              onClick={() => setTab('login')}
              className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-colors ${
                tab === 'login'
                  ? 'bg-[#27211D] text-white'
                  : 'text-[#574C40] hover:bg-white/60'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Đăng nhập</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'register'}
              onClick={() => setTab('register')}
              className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-colors ${
                tab === 'register'
                  ? 'bg-[#C84B24] text-white'
                  : 'text-[#574C40] hover:bg-white/60'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Đăng ký</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-2.5">
            {(tab === 'register' || !isSupabaseConfigured) && (
              <div>
                <label className="mb-1 flex items-center gap-1 text-xs font-bold text-[#4A4036]">
                  <Store className="h-3.5 w-3.5 text-[#C84B24]" />
                  <span>Tên quán</span>
                </label>
                <input
                  type="text"
                  maxLength={40}
                  placeholder="VD: Cơm Tấm Mèo Mập Q3"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#D6CCB9] bg-white px-3 text-sm font-semibold text-[#231C16] focus:border-[#C84B24] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-bold text-[#4A4036]">
                Email
              </label>
              <input
                type="email"
                autoComplete="email"
                placeholder="chuquan@saigon.vn"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#D6CCB9] bg-white px-3 text-sm text-[#231C16] focus:border-[#C84B24] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#4A4036]">
                Mật khẩu
              </label>
              <input
                type="password"
                autoComplete={tab === 'register' ? 'new-password' : 'current-password'}
                placeholder="Tối thiểu 6 ký tự"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#D6CCB9] bg-white px-3 text-sm text-[#231C16] focus:border-[#C84B24] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={busy || !isSupabaseConfigured}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#1F5E55] px-4 text-sm font-extrabold text-white hover:bg-[#164740] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {tab === 'login' ? (
                <>
                  <LogIn className="h-4 w-4" />
                  <span>{busy ? 'Đang đồng bộ...' : 'Đăng nhập & Đồng bộ'}</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  <span>{busy ? 'Đang lưu Cloud...' : 'Đăng ký & Lưu tiến trình'}</span>
                </>
              )}
            </button>
          </form>
        </div>
      )}
    </BottomSheetModal>
  );
}
