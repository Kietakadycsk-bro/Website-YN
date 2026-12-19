import { supabase } from './supabase';
import type { CategoryItem } from '@/types/database';
import { toVietnameseError } from '@/utils/errorMessages';

export const categoryService = {
  async listCategories(ownerId: string): Promise<CategoryItem[]> {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('owner_id', ownerId)
      .order('created_at', { ascending: true });

    if (error) return [];
    return (data ?? []) as CategoryItem[];
  },

  async createCategory(
    ownerId: string,
    input: { name: string; icon: string; color: string; description?: string }
  ): Promise<CategoryItem> {
    const { data, error } = await supabase
      .from('categories')
      .insert({
        owner_id: ownerId,
        name: input.name.trim(),
        icon: input.icon || 'tag',
        color: input.color || '#183153',
        description: input.description?.trim() || null,
      })
      .select()
      .single();

    if (error) throw new Error(toVietnameseError(error, 'Không thể tạo danh mục.'));
    return data as CategoryItem;
  },

  async updateCategory(
    id: string,
    ownerId: string,
    input: { name?: string; icon?: string; color?: string; description?: string | null }
  ): Promise<CategoryItem> {
    const { data, error } = await supabase
      .from('categories')
      .update(input)
      .eq('id', id)
      .eq('owner_id', ownerId)
      .select()
      .single();

    if (error) throw new Error(toVietnameseError(error, 'Không thể cập nhật danh mục.'));
    return data as CategoryItem;
  },

  async deleteCategorySafe(id: string, categoryName: string, ownerId: string): Promise<void> {
    // Reassign related events safely to 'other' before deleting category
    const { data: schedules } = await supabase
      .from('schedules')
      .select('id')
      .eq('user_id', ownerId);

    const scheduleIds = (schedules ?? []).map((s) => s.id);
    if (scheduleIds.length > 0) {
      await supabase
        .from('events')
        .update({ category: 'other' })
        .in('schedule_id', scheduleIds)
        .eq('category', categoryName);
    }

    const { error } = await supabase
      .from('categories')
      .delete()
      .eq('id', id)
      .eq('owner_id', ownerId);

    if (error) throw new Error(toVietnameseError(error, 'Không thể xóa danh mục.'));
  },
};
