import { useMemo, useState, type FormEvent } from 'react';
import { CalendarPlus, Check, Clock, Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTasks } from '@/hooks/useTasks';
import { useSchedules } from '@/hooks/useSchedules';
import { useEvents } from '@/hooks/useEvents';
import { useToast } from '@/components/ui/Toast';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { TimePicker } from '@/components/ui/TimePicker';
import { CATEGORY_OPTIONS, PRIORITY_OPTIONS, getCategoryMeta, getPriorityMeta } from '@/types/calendar';
import type { PriorityLevel, TaskItem, TaskStatus, TaskSubtask } from '@/types/database';
import { getTodayHoChiMinh, minutesToTime, timeToMinutes } from '@/utils/timezone';
import { Link } from 'react-router-dom';

const TASK_STATUS_META: Record<TaskStatus, { label: string; cls: string }> = {
  todo: { label: 'Todo', cls: 'bg-[#F7F8FA] text-[#7B8494] border border-[#E5E8EF] dark:bg-[#0F1722] dark:text-[#94A3B8] dark:border-[#2B3748]' },
  in_progress: { label: 'In Progress', cls: 'bg-[#EBF2FC] text-[#183153] dark:bg-[#4F83CC]/20 dark:text-[#93C5FD]' },
  completed: { label: 'Completed', cls: 'bg-[#EDF8F3] text-[#2E7D60] dark:bg-[#A8DCC8]/20 dark:text-[#A8DCC8]' },
  overdue: { label: 'Overdue', cls: 'bg-[#FDF2F2] text-[#C53030] dark:bg-[#E77979]/20 dark:text-[#FCA5A5]' },
};

export function TasksPage() {
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();
  const { tasks, loading, createTask, updateTask, deleteTask } = useTasks();
  const { schedules } = useSchedules();
  const { createEvent } = useEvents();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'deadline' | 'priority' | 'newest'>('deadline');

  // Task Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState('');
  const [priority, setPriority] = useState<PriorityLevel>('medium');
  const [category, setCategory] = useState('work');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [estimatedMinutes, setEstimatedMinutes] = useState(30);
  const [subtasks, setSubtasks] = useState<TaskSubtask[]>([]);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [saving, setSaving] = useState(false);

  // Convert to Event Modal
  const [convertTarget, setConvertTarget] = useState<TaskItem | null>(null);
  const [convertScheduleId, setConvertScheduleId] = useState('');
  const [convertDate, setConvertDate] = useState(getTodayHoChiMinh());
  const [convertStart, setConvertStart] = useState('09:00');
  const [converting, setConverting] = useState(false);

  const editableSchedules = useMemo(
    () => (user ? schedules.filter((s) => isAdmin || s.user_id === user.id) : []),
    [schedules, user, isAdmin]
  );

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const priorityRank = { high: 3, medium: 2, low: 1 };
    return tasks
      .filter((t) => {
        if (statusFilter !== 'all' && t.status !== statusFilter) return false;
        if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
        if (q && !`${t.title} ${t.description ?? ''}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'priority') return priorityRank[b.priority] - priorityRank[a.priority];
        if (sortBy === 'deadline') {
          if (!a.deadline) return 1;
          if (!b.deadline) return -1;
          return a.deadline.localeCompare(b.deadline);
        }
        return b.created_at.localeCompare(a.created_at);
      });
  }, [tasks, search, statusFilter, priorityFilter, sortBy]);

  const openCreate = () => {
    setEditingTask(null);
    setTitle('');
    setDescription('');
    setDeadline('');
    setPriority('medium');
    setCategory('work');
    setStatus('todo');
    setEstimatedMinutes(30);
    setSubtasks([]);
    setNewSubtaskTitle('');
    setModalOpen(true);
  };

  const openEdit = (t: TaskItem) => {
    setEditingTask(t);
    setTitle(t.title);
    setDescription(t.description ?? '');
    setDeadline(t.deadline ?? '');
    setPriority(t.priority);
    setCategory(t.category);
    setStatus(t.status);
    setEstimatedMinutes(t.estimated_minutes || 30);
    setSubtasks(Array.isArray(t.subtasks) ? t.subtasks : []);
    setNewSubtaskTitle('');
    setModalOpen(true);
  };

  const handleAddSubtask = () => {
    if (!newSubtaskTitle.trim()) return;
    setSubtasks((prev) => [
      ...prev,
      { id: `${Date.now()}`, title: newSubtaskTitle.trim(), done: false },
    ]);
    setNewSubtaskTitle('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('Vui lòng nhập tên công việc.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description,
        deadline,
        priority,
        category,
        status,
        estimated_minutes: estimatedMinutes,
        subtasks,
      };
      if (editingTask) {
        await updateTask(editingTask.id, payload);
        showToast('Đã cập nhật công việc.', 'success');
      } else {
        await createTask(payload);
        showToast('Đã tạo công việc mới.', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể lưu công việc.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConvertToEvent = async (e: FormEvent) => {
    e.preventDefault();
    if (!convertTarget) return;
    const schedId = convertScheduleId || editableSchedules[0]?.id;
    if (!schedId) {
      showToast('Vui lòng tạo ít nhất 1 kế hoạch trước khi chuyển thành sự kiện.', 'error');
      return;
    }
    setConverting(true);
    try {
      const startMin = timeToMinutes(convertStart);
      const endTime = minutesToTime(Math.min(23 * 60 + 59, startMin + (convertTarget.estimated_minutes || 30)));
      const catMeta = getCategoryMeta(convertTarget.category);
      const created = await createEvent({
        schedule_id: schedId,
        title: convertTarget.title,
        description: convertTarget.description ?? '',
        event_date: convertDate,
        start_time: convertStart,
        end_time: endTime,
        location: '',
        google_maps_url: '',
        category: convertTarget.category,
        color: catMeta.color,
        image_url: '',
        status: convertTarget.status === 'completed' ? 'completed' : 'pending',
        visibility: 'private',
        priority: convertTarget.priority,
        is_all_day: false,
      });
      await updateTask(convertTarget.id, { linked_event_id: created.id });
      showToast('Đã chuyển công việc thành sự kiện trên Lịch!', 'success');
      setConvertTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể chuyển thành sự kiện.', 'error');
    } finally {
      setConverting(false);
    }
  };

  if (!user) {
    return (
      <div className="rounded-xl border border-[#E5E8EF] bg-white p-12 text-center dark:border-[#2B3748] dark:bg-[#172130]">
        <h1 className="font-display text-lg font-semibold text-[#202B3C] dark:text-[#F1F5F9]">
          Quản lý công việc (Tasks)
        </h1>
        <p className="mt-1 text-xs text-[#7B8494] dark:text-[#94A3B8]">
          Vui lòng đăng nhập để tạo và theo dõi danh sách công việc cá nhân của bạn.
        </p>
        <Link to="/login" className="mt-4 inline-block">
          <PrimaryButton type="button">Đăng nhập</PrimaryButton>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-col justify-between gap-3 border-b border-[#E5E8EF] pb-5 dark:border-[#2B3748] sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-[24px] font-semibold tracking-tight text-[#202B3C] dark:text-[#F1F5F9]">
            Tasks
          </h1>
          <p className="mt-0.5 text-[13px] text-[#7B8494] dark:text-[#94A3B8]">
            Quản lý deadline, danh sách việc con và chuyển thành sự kiện lịch.
          </p>
        </div>
        <PrimaryButton type="button" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          <span>Tạo công việc</span>
        </PrimaryButton>
      </header>

      {/* Toolbar */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8494]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm công việc..."
            className="w-full rounded-lg border border-[#E5E8EF] bg-white py-2 pl-9 pr-3 text-xs text-[#202B3C] outline-none focus:border-[#4F83CC] dark:border-[#2B3748] dark:bg-[#172130] dark:text-[#F1F5F9]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-[#E5E8EF] bg-white px-3 py-2 text-xs text-[#202B3C] outline-none dark:border-[#2B3748] dark:bg-[#172130] dark:text-[#F1F5F9]"
          >
            <option value="all">Mọi trạng thái</option>
            <option value="todo">Todo</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="overdue">Overdue</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-lg border border-[#E5E8EF] bg-white px-3 py-2 text-xs text-[#202B3C] outline-none dark:border-[#2B3748] dark:bg-[#172130] dark:text-[#F1F5F9]"
          >
            <option value="all">Mọi độ ưu tiên</option>
            {PRIORITY_OPTIONS.map((p) => (
              <option key={p.value} value={p.value}>
                Ưu tiên: {p.label}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'deadline' | 'priority' | 'newest')}
            className="rounded-lg border border-[#E5E8EF] bg-white px-3 py-2 text-xs text-[#202B3C] outline-none dark:border-[#2B3748] dark:bg-[#172130] dark:text-[#F1F5F9]"
          >
            <option value="deadline">Sắp xếp: Deadline</option>
            <option value="priority">Sắp xếp: Độ ưu tiên</option>
            <option value="newest">Sắp xếp: Mới nhất</option>
          </select>
        </div>
      </div>

      {/* Task List */}
      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl border border-[#E5E8EF] bg-white dark:border-[#2B3748] dark:bg-[#172130]" />
          ))}
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#D1D6E0] bg-white p-12 text-center dark:border-[#2B3748] dark:bg-[#172130]">
          <p className="text-sm font-semibold text-[#202B3C] dark:text-[#F1F5F9]">
            Chưa có công việc nào
          </p>
          <p className="mt-1 text-xs text-[#7B8494] dark:text-[#94A3B8]">
            Bấm &ldquo;Tạo công việc&rdquo; để bắt đầu quản lý deadline và việc cần làm.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#E5E8EF] rounded-xl border border-[#E5E8EF] bg-white dark:divide-[#2B3748] dark:border-[#2B3748] dark:bg-[#172130]">
          {filteredTasks.map((task) => {
            const isDone = task.status === 'completed';
            const statusMeta = TASK_STATUS_META[task.status];
            const prioMeta = getPriorityMeta(task.priority);
            const catMeta = getCategoryMeta(task.category);
            const doneSubs = (task.subtasks ?? []).filter((s) => s.done).length;

            return (
              <div
                key={task.id}
                className="flex flex-col justify-between gap-3 p-4 transition-colors hover:bg-[#F7F8FA]/60 dark:hover:bg-[#1F2C3F]/40 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      updateTask(task.id, { status: isDone ? 'todo' : 'completed' })
                    }
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                      isDone
                        ? 'border-[#2E7D60] bg-[#2E7D60] text-white'
                        : 'border-[#D1D6E0] bg-white text-transparent hover:border-[#183153] dark:border-[#2B3748] dark:bg-[#0F1722]'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                  </button>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p
                        className={`text-sm font-semibold text-[#202B3C] dark:text-[#F1F5F9] ${
                          isDone ? 'line-through opacity-55' : ''
                        }`}
                      >
                        {task.title}
                      </p>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusMeta.cls}`}>
                        {statusMeta.label}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${prioMeta.badgeClass}`}>
                        {prioMeta.label}
                      </span>
                    </div>

                    <div className="tabular-nums mt-1 flex flex-wrap items-center gap-3 text-xs text-[#7B8494] dark:text-[#94A3B8]">
                      <span>{catMeta.label}</span>
                      {task.deadline && <span>Deadline: {task.deadline}</span>}
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {task.estimated_minutes} phút
                      </span>
                      {task.subtasks?.length > 0 && (
                        <span>
                          Việc con: {doneSubs}/{task.subtasks.length}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <SecondaryButton
                    type="button"
                    onClick={() => {
                      setConvertTarget(task);
                      setConvertScheduleId(editableSchedules[0]?.id || '');
                      setConvertDate(task.deadline || getTodayHoChiMinh());
                    }}
                    className="px-2.5 py-1.5 text-[11px]"
                    title="Chuyển thành sự kiện trên Lịch"
                  >
                    <CalendarPlus className="h-3.5 w-3.5 text-[#4F83CC]" />
                    <span>Đưa vào Lịch</span>
                  </SecondaryButton>

                  <button
                    type="button"
                    onClick={() => openEdit(task)}
                    className="rounded-lg p-1.5 text-[#7B8494] hover:bg-[#F7F8FA] hover:text-[#202B3C] dark:hover:bg-[#1F2C3F]"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Xóa công việc "${task.title}"?`)) {
                        deleteTask(task.id);
                      }
                    }}
                    className="rounded-lg p-1.5 text-[#7B8494] hover:text-[#E77979]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Task Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTask ? 'Chỉnh sửa công việc' : 'Tạo công việc mới'}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#202B3C] dark:text-[#F1F5F9]">
              Tên công việc *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Hoàn thành báo cáo tuần..."
              className="w-full rounded-lg border border-[#E5E8EF] bg-white px-3 py-2 text-sm text-[#202B3C] outline-none focus:border-[#4F83CC] dark:border-[#2B3748] dark:bg-[#0F1722] dark:text-[#F1F5F9]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#202B3C] dark:text-[#F1F5F9]">
                Deadline
              </label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full rounded-lg border border-[#E5E8EF] bg-white px-3 py-2 text-xs text-[#202B3C] outline-none dark:border-[#2B3748] dark:bg-[#0F1722] dark:text-[#F1F5F9]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#202B3C] dark:text-[#F1F5F9]">
                Thời gian dự kiến (phút)
              </label>
              <input
                type="number"
                min={5}
                step={5}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(Number(e.target.value) || 30)}
                className="w-full rounded-lg border border-[#E5E8EF] bg-white px-3 py-2 text-xs text-[#202B3C] outline-none dark:border-[#2B3748] dark:bg-[#0F1722] dark:text-[#F1F5F9]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#202B3C] dark:text-[#F1F5F9]">
                Độ ưu tiên
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                className="w-full rounded-lg border border-[#E5E8EF] bg-white px-3 py-2 text-xs text-[#202B3C] outline-none dark:border-[#2B3748] dark:bg-[#0F1722] dark:text-[#F1F5F9]"
              >
                {PRIORITY_OPTIONS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#202B3C] dark:text-[#F1F5F9]">
                Danh mục
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-[#E5E8EF] bg-white px-3 py-2 text-xs text-[#202B3C] outline-none dark:border-[#2B3748] dark:bg-[#0F1722] dark:text-[#F1F5F9]"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2">
              <label className="mb-1 block text-xs font-medium text-[#202B3C] dark:text-[#F1F5F9]">
                Trạng thái
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full rounded-lg border border-[#E5E8EF] bg-white px-3 py-2 text-xs text-[#202B3C] outline-none dark:border-[#2B3748] dark:bg-[#0F1722] dark:text-[#F1F5F9]"
              >
                <option value="todo">Todo</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#202B3C] dark:text-[#F1F5F9]">
              Mô tả
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-[#E5E8EF] bg-white px-3 py-2 text-sm text-[#202B3C] outline-none dark:border-[#2B3748] dark:bg-[#0F1722] dark:text-[#F1F5F9]"
            />
          </div>

          {/* Subtasks Checklist */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#202B3C] dark:text-[#F1F5F9]">
              Danh sách công việc con
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newSubtaskTitle}
                onChange={(e) => setNewSubtaskTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubtask();
                  }
                }}
                placeholder="Nhập việc con rồi nhấn Thêm..."
                className="flex-1 rounded-lg border border-[#E5E8EF] bg-white px-3 py-1.5 text-xs text-[#202B3C] outline-none dark:border-[#2B3748] dark:bg-[#0F1722] dark:text-[#F1F5F9]"
              />
              <SecondaryButton type="button" onClick={handleAddSubtask}>
                Thêm
              </SecondaryButton>
            </div>
            {subtasks.length > 0 && (
              <div className="mt-2 space-y-1.5">
                {subtasks.map((st) => (
                  <div
                    key={st.id}
                    className="flex items-center justify-between rounded-lg border border-[#E5E8EF] bg-[#F7F8FA] px-3 py-1.5 text-xs dark:border-[#2B3748] dark:bg-[#0F1722]"
                  >
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={st.done}
                        onChange={() =>
                          setSubtasks((prev) =>
                            prev.map((x) => (x.id === st.id ? { ...x, done: !x.done } : x))
                          )
                        }
                      />
                      <span className={st.done ? 'line-through opacity-60' : ''}>{st.title}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setSubtasks((prev) => prev.filter((x) => x.id !== st.id))}
                      className="text-[#7B8494] hover:text-[#E77979]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-[#E5E8EF] px-4 py-2 text-xs font-medium text-[#7B8494]"
            >
              Hủy
            </button>
            <PrimaryButton type="submit" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Lưu công việc'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Convert Task to Calendar Event Modal */}
      <Modal
        open={Boolean(convertTarget)}
        onClose={() => setConvertTarget(null)}
        title="Chuyển công việc thành sự kiện"
        subtitle={convertTarget?.title}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleConvertToEvent} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#202B3C] dark:text-[#F1F5F9]">
              Chọn kế hoạch lưu sự kiện
            </label>
            <select
              value={convertScheduleId}
              onChange={(e) => setConvertScheduleId(e.target.value)}
              className="w-full rounded-lg border border-[#E5E8EF] bg-white px-3 py-2 text-xs text-[#202B3C] dark:border-[#2B3748] dark:bg-[#0F1722] dark:text-[#F1F5F9]"
            >
              {editableSchedules.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#202B3C] dark:text-[#F1F5F9]">
                Ngày
              </label>
              <input
                type="date"
                value={convertDate}
                onChange={(e) => setConvertDate(e.target.value)}
                className="w-full rounded-lg border border-[#E5E8EF] bg-white px-3 py-2 text-xs text-[#202B3C] dark:border-[#2B3748] dark:bg-[#0F1722] dark:text-[#F1F5F9]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#202B3C] dark:text-[#F1F5F9]">
                Giờ bắt đầu
              </label>
              <TimePicker value={convertStart} onChange={setConvertStart} />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setConvertTarget(null)}
              className="rounded-lg border border-[#E5E8EF] px-4 py-2 text-xs font-medium text-[#7B8494]"
            >
              Hủy
            </button>
            <PrimaryButton type="submit" disabled={converting}>
              {converting ? 'Đang tạo...' : 'Đưa vào Lịch'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
