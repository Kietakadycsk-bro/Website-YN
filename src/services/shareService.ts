import { supabase } from './supabase';
import type { CalendarEvent, ShareLink, ShareScope } from '@/types/database';
import { toVietnameseError } from '@/utils/errorMessages';

function generateSecureToken(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export interface CreateShareLinkInput {
  title: string;
  schedule_id: string | null;
  scope: ShareScope;
  start_date?: string | null;
  end_date?: string | null;
  categories?: string[];
  expires_at?: string | null;
}

export interface SharedSchedulePayload {
  title: string;
  scope: ShareScope;
  start_date: string | null;
  end_date: string | null;
  expires_at: string | null;
  events: CalendarEvent[];
}

export const shareService = {
  async listShareLinks(ownerId: string): Promise<ShareLink[]> {
    const { data, error } = await supabase
      .from('share_links')
      .select('*')
      .eq('owner_id', ownerId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(toVietnameseError(error, 'Không thể tải danh sách liên kết chia sẻ.'));
    return (data ?? []) as ShareLink[];
  },

  async createShareLink(ownerId: string, input: CreateShareLinkInput): Promise<ShareLink> {
    const token = generateSecureToken();
    const { data, error } = await supabase
      .from('share_links')
      .insert({
        owner_id: ownerId,
        schedule_id: input.schedule_id || null,
        token,
        title: input.title.trim() || 'Lịch trình chia sẻ',
        scope: input.scope,
        start_date: input.scope === 'range' ? input.start_date || null : null,
        end_date: input.scope === 'range' ? input.end_date || null : null,
        categories: input.scope === 'categories' ? input.categories ?? [] : [],
        expires_at: input.expires_at ? new Date(input.expires_at).toISOString() : null,
        is_active: true,
      })
      .select()
      .single();

    if (error) throw new Error(toVietnameseError(error, 'Không thể tạo liên kết chia sẻ.'));
    return data as ShareLink;
  },

  async revokeShareLink(id: string, ownerId: string): Promise<void> {
    const { error } = await supabase
      .from('share_links')
      .update({
        is_active: false,
        revoked_at: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('owner_id', ownerId);

    if (error) throw new Error(toVietnameseError(error, 'Không thể thu hồi liên kết chia sẻ.'));
  },

  async deleteShareLink(id: string, ownerId: string): Promise<void> {
    const { error } = await supabase
      .from('share_links')
      .delete()
      .eq('id', id)
      .eq('owner_id', ownerId);

    if (error) throw new Error(toVietnameseError(error, 'Không thể xóa liên kết chia sẻ.'));
  },

  async getSharedScheduleByToken(token: string): Promise<SharedSchedulePayload | null> {
    const { data, error } = await supabase.rpc('get_shared_schedule_by_token', {
      p_token: token,
    });

    if (error) {
      throw new Error(toVietnameseError(error, 'Không thể tải lịch trình được chia sẻ.'));
    }
    if (!data) return null;

    const payload = data as unknown as SharedSchedulePayload;
    return {
      ...payload,
      events: Array.isArray(payload.events) ? payload.events : [],
    };
  },
};
