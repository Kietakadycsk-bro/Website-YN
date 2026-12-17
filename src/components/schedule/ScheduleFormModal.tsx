import { useEffect, useState, type FormEvent } from 'react';
import { Globe, Lock } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import type { Schedule, ScheduleVisibility } from '@/types/database';
import { slugifyTitle } from '@/utils/validation';

interface ScheduleFormModalProps {
  open: boolean;
  onClose: () => void;
  editingSchedule?: Schedule | null;
  onSubmit: (values: {
    title: string;
    description: string;
    slug: string;
    visibility: ScheduleVisibility;
  }) => Promise<void>;
}

export function ScheduleFormModal({
  open,
  onClose,
  editingSchedule,
  onSubmit,
}: ScheduleFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [slug, setSlug] = useState('');
  const [visibility, setVisibility] = useState<ScheduleVisibility>('private');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingSchedule) {
      setTitle(editingSchedule.title);
      setDescription(editingSchedule.description ?? '');
      setSlug(editingSchedule.slug);
      setVisibility(editingSchedule.visibility);
    } else {
      setTitle('');
      setDescription('');
      setSlug('');
      setVisibility('private');
    }
  }, [open, editingSchedule]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!editingSchedule && (!slug || slug === slugifyTitle(title))) {
      setSlug(slugifyTitle(val));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!title.trim()) {
      setError('Vui lòng nhập tên lịch trình.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        slug: slugifyTitle(slug || title),
        visibility,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu lịch trình.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingSchedule ? 'Chỉnh sửa lịch trình' : 'Tạo lịch trình mới'}
      subtitle={
        editingSchedule
          ? 'Chỉ người tạo lịch trình này hoặc Admin mới có quyền chỉnh sửa.'
          : 'Mỗi lịch trình có thể lưu trữ nhiều sự kiện và chia sẻ công khai qua link riêng.'
      }
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#202720] dark:text-[#F0F2ED]">
            Tên lịch trình <span className="text-[#B85D55]">*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="Ví dụ: Kế hoạch tuần, Lịch làm việc..."
            className="w-full rounded-[9px] border border-[#E4E5DC] bg-white px-3.5 py-2.5 text-sm text-[#202720] outline-none transition focus:border-[#3F745B] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#F0F2ED]"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#202720] dark:text-[#F0F2ED]">
            Đường dẫn công khai (Slug)
          </label>
          <div className="flex items-center overflow-hidden rounded-[9px] border border-[#E4E5DC] bg-[#F6F5EF] dark:border-[#303C34] dark:bg-[#121915]">
            <span className="border-r border-[#E4E5DC] px-3 py-2.5 text-xs text-[#747D73] dark:border-[#303C34] dark:text-[#A3AEA5]">
              /schedule/
            </span>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(slugifyTitle(e.target.value))}
              placeholder="ke-hoach-tuan"
              className="w-full bg-transparent px-3 py-2.5 text-sm text-[#202720] outline-none dark:text-[#F0F2ED]"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#202720] dark:text-[#F0F2ED]">
            Mô tả
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ghi chú ngắn về mục tiêu hoặc nội dung lịch trình..."
            className="w-full rounded-[9px] border border-[#E4E5DC] bg-white px-3.5 py-2.5 text-sm text-[#202720] outline-none transition focus:border-[#3F745B] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#F0F2ED]"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#202720] dark:text-[#F0F2ED]">
            Quyền riêng tư
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setVisibility('private')}
              className={`flex items-center gap-2.5 rounded-[9px] border p-3 text-left transition ${
                visibility === 'private'
                  ? 'border-[#3F745B] bg-[#DDE8DC]/40 text-[#183D32] dark:border-[#78A98C] dark:bg-[#233029] dark:text-[#78A98C]'
                  : 'border-[#E4E5DC] text-[#747D73] hover:bg-[#F6F5EF] dark:border-[#303C34] dark:text-[#A3AEA5]'
              }`}
            >
              <Lock className="h-4 w-4 shrink-0" />
              <div>
                <p className="text-xs font-semibold">Riêng tư</p>
                <p className="text-[11px] opacity-75">Chỉ mình bạn xem</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setVisibility('public')}
              className={`flex items-center gap-2.5 rounded-[9px] border p-3 text-left transition ${
                visibility === 'public'
                  ? 'border-[#3F745B] bg-[#DDE8DC]/40 text-[#183D32] dark:border-[#78A98C] dark:bg-[#233029] dark:text-[#78A98C]'
                  : 'border-[#E4E5DC] text-[#747D73] hover:bg-[#F6F5EF] dark:border-[#303C34] dark:text-[#A3AEA5]'
              }`}
            >
              <Globe className="h-4 w-4 shrink-0" />
              <div>
                <p className="text-xs font-semibold">Công khai</p>
                <p className="text-[11px] opacity-75">Ai có link đều xem được</p>
              </div>
            </button>
          </div>
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-[9px] border border-[#E4E5DC] px-4 py-2 text-xs font-medium text-[#747D73] transition hover:bg-[#F0F1E9] dark:border-[#303C34] dark:text-[#A3AEA5] dark:hover:bg-[#233029]"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-[9px] bg-[#183D32] px-5 py-2 text-xs font-medium text-white transition hover:bg-[#244F40] disabled:opacity-60 dark:bg-[#78A98C] dark:text-[#121915]"
          >
            {submitting
              ? 'Đang lưu...'
              : editingSchedule
                ? 'Lưu thay đổi'
                : 'Tạo lịch trình'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
