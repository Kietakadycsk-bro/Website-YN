import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Ban,
  Calendar as CalendarIcon,
  Check,
  Copy,
  ExternalLink,
  Link2,
  Plus,
  QrCode,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '@/contexts/AuthContext';
import { useSchedules } from '@/hooks/useSchedules';
import { useCategories } from '@/hooks/useCategories';
import { shareService } from '@/services/shareService';
import { CATEGORY_OPTIONS } from '@/types/calendar';
import type { ShareLink, ShareScope } from '@/types/database';
import { Modal } from '@/components/ui/Modal';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { ScheduleFormModal } from '@/components/schedule/ScheduleFormModal';

export function SharedSchedulePage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { schedules, createSchedule } = useSchedules();
  const { customCategories } = useCategories();

  const allCategoryOptions = [
    ...CATEGORY_OPTIONS.map((c) => ({ slug: c.value, name: c.label, color: c.color })),
    ...customCategories.map((c) => ({ slug: c.name, name: c.name, color: c.color })),
  ];

  const [links, setLinks] = useState<ShareLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [qrLink, setQrLink] = useState<ShareLink | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState('Lịch trình của tôi');
  const [scheduleId, setScheduleId] = useState<string>('');
  const [scope, setScope] = useState<ShareScope>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [expiresAt, setExpiresAt] = useState('');

  const fetchLinks = useCallback(async () => {
    if (!user) {
      setLinks([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await shareService.listShareLinks(user.id);
      setLinks(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tải liên kết chia sẻ.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    fetchLinks();
  }, [fetchLinks]);

  const getPublicUrl = (token: string) => `${window.location.origin}/share/${token}`;

  const handleCopy = async (link: ShareLink) => {
    try {
      await navigator.clipboard.writeText(getPublicUrl(link.token));
      setCopiedId(link.id);
      showToast('Đã sao chép liên kết chia sẻ.', 'success');
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      showToast('Không thể sao chép liên kết.', 'error');
    }
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (scope === 'range' && (!startDate || !endDate || endDate < startDate)) {
      showToast('Vui lòng chọn khoảng thời gian hợp lệ.', 'error');
      return;
    }
    if (scope === 'categories' && selectedCategories.length === 0) {
      showToast('Vui lòng chọn ít nhất 1 danh mục.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const created = await shareService.createShareLink(user.id, {
        title,
        schedule_id: scheduleId || null,
        scope,
        start_date: startDate || null,
        end_date: endDate || null,
        categories: selectedCategories,
        expires_at: expiresAt ? `${expiresAt}T23:59:59+07:00` : null,
      });
      setLinks((prev) => [created, ...prev]);
      setCreateOpen(false);
      showToast('Đã tạo liên kết chia sẻ bảo mật.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tạo liên kết chia sẻ.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevoke = async (link: ShareLink) => {
    if (!user) return;
    try {
      await shareService.revokeShareLink(link.id, user.id);
      setLinks((prev) =>
        prev.map((l) =>
          l.id === link.id ? { ...l, is_active: false, revoked_at: new Date().toISOString() } : l
        )
      );
      showToast('Đã thu hồi liên kết chia sẻ.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể thu hồi liên kết.', 'error');
    }
  };

  const handleDelete = async (link: ShareLink) => {
    if (!user) return;
    try {
      await shareService.deleteShareLink(link.id, user.id);
      setLinks((prev) => prev.filter((l) => l.id !== link.id));
      showToast('Đã xóa liên kết chia sẻ.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xóa liên kết.', 'error');
    }
  };

  const toggleCategory = (slug: string) => {
    setSelectedCategories((prev) =>
      prev.includes(slug) ? prev.filter((c) => c !== slug) : [...prev, slug]
    );
  };

  const scopeLabel = (link: ShareLink) => {
    if (link.scope === 'all') return 'Toàn bộ lịch trình';
    if (link.scope === 'range') return `${link.start_date} → ${link.end_date}`;
    return `${link.categories.length} danh mục`;
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col justify-between gap-4 border-b border-[#E2E6EE] pb-5 dark:border-[#243247] sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#4F83CC]">
            CHIA SẺ CÔNG KHAI
          </p>
          <h1 className="font-display mt-1 text-[28px] font-semibold leading-tight text-[#202B3C] dark:text-[#EEF2F7]">
            Shared Schedule
          </h1>
          <p className="mt-1 text-sm text-[#7B8494] dark:text-[#94A3B8]">
            Tạo đường dẫn xem lịch chỉ đọc cho người khác mà không cần đăng nhập.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SecondaryButton type="button" onClick={() => setScheduleModalOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>Tạo kế hoạch</span>
          </SecondaryButton>
          <PrimaryButton type="button" onClick={() => setCreateOpen(true)}>
            <Link2 className="h-4 w-4" />
            <span>Tạo liên kết chia sẻ</span>
          </PrimaryButton>
        </div>
      </header>

      {/* Security notice */}
      <div className="flex items-start gap-3 rounded-[12px] border border-[#A8DCC8] bg-[#A8DCC8]/15 px-4 py-3 text-xs text-[#202B3C] dark:border-[#243247] dark:bg-[#162030] dark:text-[#EEF2F7]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#183153] dark:text-[#A8DCC8]" />
        <p>
          Mặc định mọi lịch trình đều ở chế độ <strong>Riêng tư</strong>. Liên kết chia sẻ sử dụng mã ngẫu nhiên bảo mật, chỉ hiển thị phạm vi sự kiện bạn cho phép và ẩn toàn bộ email/thông tin cá nhân.
        </p>
      </div>

      {/* Active & Revoked Share Links */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-[#202B3C] dark:text-[#EEF2F7]">
          Liên kết đã tạo ({links.length})
        </h2>

        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-20 animate-pulse rounded-[12px] border border-[#E2E6EE] bg-white dark:border-[#243247] dark:bg-[#162030]"
              />
            ))}
          </div>
        ) : links.length === 0 ? (
          <div className="rounded-[12px] border border-dashed border-[#D1D7E2] bg-white p-10 text-center dark:border-[#243247] dark:bg-[#162030]">
            <Link2 className="mx-auto h-7 w-7 text-[#7B8494]" />
            <p className="mt-3 text-sm font-semibold text-[#202B3C] dark:text-[#EEF2F7]">
              Chưa có liên kết chia sẻ nào
            </p>
            <p className="mt-1 text-xs text-[#7B8494]">
              Tạo liên kết đầu tiên để gửi lịch trình cho đồng nghiệp, bạn bè hoặc gia đình.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E2E6EE] rounded-[12px] border border-[#E2E6EE] bg-white dark:divide-[#243247] dark:border-[#243247] dark:bg-[#162030]">
            {links.map((link) => {
              const isExpired = link.expires_at ? new Date(link.expires_at) < new Date() : false;
              const isUsable = link.is_active && !isExpired;
              return (
                <div
                  key={link.id}
                  className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-[#202B3C] dark:text-[#EEF2F7]">
                        {link.title}
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                          isUsable
                            ? 'bg-[#A8DCC8]/40 text-[#183153] dark:bg-[#1F4A3D] dark:text-[#A8DCC8]'
                            : 'bg-[#E77979]/20 text-[#9F2D2D] dark:bg-[#3A1E24] dark:text-[#F4A1A1]'
                        }`}
                      >
                        {!link.is_active ? 'Đã thu hồi' : isExpired ? 'Đã hết hạn' : 'Đang hoạt động'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#7B8494]">
                      Phạm vi: <strong className="font-medium text-[#202B3C] dark:text-[#EEF2F7]">{scopeLabel(link)}</strong>
                      {link.expires_at && (
                        <> · Hết hạn: {new Date(link.expires_at).toLocaleDateString('vi-VN')}</>
                      )}
                    </p>
                    <p className="mt-1 truncate font-mono text-[11px] text-[#4F83CC]">
                      {getPublicUrl(link.token)}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {isUsable && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleCopy(link)}
                          className="inline-flex items-center gap-1 rounded-[8px] border border-[#E2E6EE] px-2.5 py-1.5 text-xs font-medium text-[#202B3C] hover:bg-[#F7F8FA] dark:border-[#243247] dark:text-[#EEF2F7] dark:hover:bg-[#1E2B40]"
                        >
                          {copiedId === link.id ? <Check className="h-3.5 w-3.5 text-[#183153]" /> : <Copy className="h-3.5 w-3.5" />}
                          <span>{copiedId === link.id ? 'Đã chép' : 'Sao chép'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setQrLink(link)}
                          className="inline-flex items-center gap-1 rounded-[8px] border border-[#E2E6EE] px-2.5 py-1.5 text-xs font-medium text-[#202B3C] hover:bg-[#F7F8FA] dark:border-[#243247] dark:text-[#EEF2F7] dark:hover:bg-[#1E2B40]"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          <span>QR</span>
                        </button>
                        <a
                          href={getPublicUrl(link.token)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-[8px] border border-[#E2E6EE] px-2.5 py-1.5 text-xs font-medium text-[#4F83CC] hover:bg-[#F7F8FA] dark:border-[#243247] dark:hover:bg-[#1E2B40]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>Xem</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => handleRevoke(link)}
                          className="inline-flex items-center gap-1 rounded-[8px] border border-[#F3B66D]/60 px-2.5 py-1.5 text-xs font-medium text-[#8C5A18] hover:bg-[#F3B66D]/15 dark:text-[#F3B66D]"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          <span>Thu hồi</span>
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(link)}
                      className="inline-flex items-center gap-1 rounded-[8px] border border-[#E77979]/40 px-2.5 py-1.5 text-xs font-medium text-[#E77979] hover:bg-[#E77979]/10"
                      title="Xóa liên kết"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Plans overview */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#202B3C] dark:text-[#EEF2F7]">
            Kế hoạch của bạn ({schedules.length})
          </h2>
          <Link to="/schedules" className="text-xs font-medium text-[#4F83CC] hover:underline">
            Quản lý chi tiết →
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {schedules.map((sch) => (
            <Link
              key={sch.id}
              to={`/schedules/${sch.id}`}
              className="rounded-[12px] border border-[#E2E6EE] bg-white p-4 transition hover:border-[#4F83CC] dark:border-[#243247] dark:bg-[#162030]"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-semibold text-[#202B3C] dark:text-[#EEF2F7]">
                  {sch.title}
                </p>
                <CalendarIcon className="h-4 w-4 shrink-0 text-[#4F83CC]" />
              </div>
              {sch.description && (
                <p className="mt-1 line-clamp-2 text-xs text-[#7B8494]">{sch.description}</p>
              )}
              <p className="mt-2 text-[11px] font-medium text-[#4F83CC]">
                {sch.visibility === 'public' ? 'Công khai' : 'Riêng tư'} · /{sch.slug}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Create Share Link Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Tạo liên kết chia sẻ">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#202B3C] dark:text-[#EEF2F7]">
              Tiêu đề lịch chia sẻ
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Lịch học & làm việc tháng 12"
              className="w-full rounded-[9px] border border-[#E2E6EE] bg-white px-3 py-2 text-sm text-[#202B3C] outline-none focus:border-[#183153] dark:border-[#243247] dark:bg-[#0D1521] dark:text-[#EEF2F7]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#202B3C] dark:text-[#EEF2F7]">
              Kế hoạch áp dụng
            </label>
            <select
              value={scheduleId}
              onChange={(e) => setScheduleId(e.target.value)}
              className="w-full rounded-[9px] border border-[#E2E6EE] bg-white px-3 py-2 text-sm text-[#202B3C] outline-none focus:border-[#183153] dark:border-[#243247] dark:bg-[#0D1521] dark:text-[#EEF2F7]"
            >
              <option value="">Tất cả kế hoạch của tôi</option>
              {schedules.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#202B3C] dark:text-[#EEF2F7]">
              Phạm vi chia sẻ
            </label>
            <select
              value={scope}
              onChange={(e) => setScope(e.target.value as ShareScope)}
              className="w-full rounded-[9px] border border-[#E2E6EE] bg-white px-3 py-2 text-sm text-[#202B3C] outline-none focus:border-[#183153] dark:border-[#243247] dark:bg-[#0D1521] dark:text-[#EEF2F7]"
            >
              <option value="all">Toàn bộ lịch trình</option>
              <option value="range">Một khoảng thời gian</option>
              <option value="categories">Theo danh mục đã chọn</option>
            </select>
          </div>

          {scope === 'range' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#202B3C] dark:text-[#EEF2F7]">
                  Từ ngày
                </label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-[9px] border border-[#E2E6EE] bg-white px-3 py-2 text-xs text-[#202B3C] outline-none dark:border-[#243247] dark:bg-[#0D1521] dark:text-[#EEF2F7]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#202B3C] dark:text-[#EEF2F7]">
                  Đến ngày
                </label>
                <input
                  type="date"
                  required
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-[9px] border border-[#E2E6EE] bg-white px-3 py-2 text-xs text-[#202B3C] outline-none dark:border-[#243247] dark:bg-[#0D1521] dark:text-[#EEF2F7]"
                />
              </div>
            </div>
          )}

          {scope === 'categories' && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#202B3C] dark:text-[#EEF2F7]">
                Chọn danh mục được phép xem
              </label>
              <div className="flex flex-wrap gap-1.5">
                {allCategoryOptions.map((cat) => {
                  const active = selectedCategories.includes(cat.slug);
                  return (
                    <button
                      key={cat.slug}
                      type="button"
                      onClick={() => toggleCategory(cat.slug)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                        active
                          ? 'border-[#183153] bg-[#183153] text-white dark:border-[#4F83CC] dark:bg-[#4F83CC]'
                          : 'border-[#E2E6EE] bg-white text-[#202B3C] dark:border-[#243247] dark:bg-[#0D1521] dark:text-[#EEF2F7]'
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span>{cat.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-[#202B3C] dark:text-[#EEF2F7]">
              Ngày hết hạn (tùy chọn)
            </label>
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="w-full rounded-[9px] border border-[#E2E6EE] bg-white px-3 py-2 text-xs text-[#202B3C] outline-none dark:border-[#243247] dark:bg-[#0D1521] dark:text-[#EEF2F7]"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E2E6EE] pt-4 dark:border-[#243247]">
            <SecondaryButton type="button" onClick={() => setCreateOpen(false)}>
              Hủy
            </SecondaryButton>
            <PrimaryButton type="submit" disabled={submitting}>
              {submitting ? 'Đang tạo...' : 'Tạo liên kết'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* QR Code Modal */}
      <Modal
        open={Boolean(qrLink)}
        onClose={() => setQrLink(null)}
        title={qrLink?.title || 'Mã QR chia sẻ'}
      >
        {qrLink && (
          <div className="flex flex-col items-center gap-4 py-4 text-center">
            <div className="rounded-2xl border border-[#E2E6EE] bg-white p-4">
              <QRCodeSVG value={getPublicUrl(qrLink.token)} size={180} />
            </div>
            <p className="max-w-xs break-all font-mono text-[11px] text-[#4F83CC]">
              {getPublicUrl(qrLink.token)}
            </p>
            <PrimaryButton type="button" onClick={() => handleCopy(qrLink)}>
              Sao chép đường dẫn
            </PrimaryButton>
          </div>
        )}
      </Modal>

      <ScheduleFormModal
        open={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        onSubmit={async (values) => {
          await createSchedule(values);
          showToast('Đã tạo kế hoạch mới.', 'success');
        }}
      />
    </div>
  );
}
