import { useState, type FormEvent } from 'react';
import { Edit3, Plus, Tag, Trash2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useCategories } from '@/hooks/useCategories';
import { categoryService } from '@/services/categoryService';
import { DEFAULT_CATEGORIES } from '@/types/calendar';
import type { CategoryItem } from '@/types/database';
import { useToast } from '@/components/ui/Toast';
import { PrimaryButton } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

const COLOR_OPTIONS = ['#183153', '#4F83CC', '#2E7D60', '#D97706', '#7C3AED', '#E77979', '#7B8494'];

export function CategoriesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { customCategories, loading, refreshCategories } = useCategories();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryItem | null>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState('#183153');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setColor('#183153');
    setDescription('');
    setModalOpen(true);
  };

  const openEdit = (cat: CategoryItem) => {
    setEditing(cat);
    setName(cat.name);
    setColor(cat.color);
    setDescription(cat.description ?? '');
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!name.trim()) {
      showToast('Vui lòng nhập tên danh mục.', 'error');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await categoryService.updateCategory(editing.id, user.id, {
          name: name.trim(),
          color,
          description: description.trim() || null,
        });
        showToast('Đã cập nhật danh mục.', 'success');
      } else {
        await categoryService.createCategory(user.id, {
          name: name.trim(),
          icon: 'tag',
          color,
          description: description.trim(),
        });
        showToast('Đã tạo danh mục mới.', 'success');
      }
      await refreshCategories();
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể lưu danh mục.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: CategoryItem) => {
    if (!user) return;
    if (!window.confirm(`Xóa danh mục "${cat.name}"? Các sự kiện liên quan sẽ được giữ nguyên và chuyển về "Khác".`)) {
      return;
    }
    try {
      await categoryService.deleteCategorySafe(cat.id, cat.name, user.id);
      await refreshCategories();
      showToast('Đã xóa danh mục an toàn.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xóa danh mục.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-3 border-b border-[#E5E8EF] pb-5 dark:border-[#2B3748] sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-[24px] font-semibold tracking-tight text-[#202B3C] dark:text-[#F1F5F9]">
            Danh mục hoạt động
          </h1>
          <p className="mt-0.5 text-[13px] text-[#7B8494] dark:text-[#94A3B8]">
            Quản lý các nhóm màu sắc phân loại sự kiện và công việc.
          </p>
        </div>

        {user && (
          <PrimaryButton type="button" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            <span>Tạo danh mục</span>
          </PrimaryButton>
        )}
      </header>

      {/* Custom Categories */}
      {user && (
        <section className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#7B8494] dark:text-[#94A3B8]">
            Danh mục của bạn ({customCategories.length})
          </h2>

          {loading ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-24 animate-pulse rounded-xl border border-[#E5E8EF] bg-white dark:border-[#2B3748] dark:bg-[#172130]" />
              ))}
            </div>
          ) : customCategories.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D1D6E0] bg-white p-6 text-center text-xs text-[#7B8494] dark:border-[#2B3748] dark:bg-[#172130] dark:text-[#94A3B8]">
              Bạn chưa tạo danh mục riêng nào. Có thể sử dụng 9 danh mục mặc định bên dưới hoặc bấm &ldquo;Tạo danh mục&rdquo;.
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {customCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[#E5E8EF] bg-white p-4 dark:border-[#2B3748] dark:bg-[#172130]"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white"
                      style={{ backgroundColor: cat.color }}
                    >
                      <Tag className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[#202B3C] dark:text-[#F1F5F9]">
                        {cat.name}
                      </p>
                      <p className="mt-0.5 text-xs text-[#7B8494] dark:text-[#94A3B8]">
                        {cat.description || 'Danh mục tùy chỉnh'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(cat)}
                      className="rounded-lg p-1.5 text-[#7B8494] hover:bg-[#F7F8FA] hover:text-[#202B3C] dark:hover:bg-[#1F2C3F]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(cat)}
                      className="rounded-lg p-1.5 text-[#7B8494] hover:text-[#E77979]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Default Categories */}
      <section className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#7B8494] dark:text-[#94A3B8]">
          Danh mục mặc định hệ thống
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {DEFAULT_CATEGORIES.map((cat) => (
            <div
              key={cat.value}
              className="flex items-start gap-3 rounded-xl border border-[#E5E8EF] bg-white p-4 dark:border-[#2B3748] dark:bg-[#172130]"
            >
              <span
                className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white"
                style={{ backgroundColor: cat.color }}
              >
                <Tag className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#202B3C] dark:text-[#F1F5F9]">
                  {cat.label}
                </p>
                <p className="mt-0.5 text-xs text-[#7B8494] dark:text-[#94A3B8]">
                  {cat.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Chỉnh sửa danh mục' : 'Tạo danh mục mới'}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#202B3C] dark:text-[#F1F5F9]">
              Tên danh mục *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ví dụ: Freelance, Ngoại ngữ..."
              className="w-full rounded-lg border border-[#E5E8EF] bg-white px-3 py-2 text-sm text-[#202B3C] outline-none focus:border-[#4F83CC] dark:border-[#2B3748] dark:bg-[#0F1722] dark:text-[#F1F5F9]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#202B3C] dark:text-[#F1F5F9]">
              Màu sắc
            </label>
            <div className="flex flex-wrap gap-2">
              {COLOR_OPTIONS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`h-7 w-7 rounded-full ${
                    color === c ? 'ring-2 ring-[#183153] ring-offset-2 dark:ring-[#4F83CC]' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#202B3C] dark:text-[#F1F5F9]">
              Mô tả
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-[#E5E8EF] bg-white px-3 py-2 text-sm text-[#202B3C] outline-none focus:border-[#4F83CC] dark:border-[#2B3748] dark:bg-[#0F1722] dark:text-[#F1F5F9]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-[#E5E8EF] px-4 py-2 text-xs font-medium text-[#7B8494] dark:border-[#2B3748]"
            >
              Hủy
            </button>
            <PrimaryButton type="submit" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Lưu danh mục'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
