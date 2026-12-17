import { supabase } from './supabase';
import { toVietnameseError } from '@/utils/errorMessages';

export const storageService = {
  async uploadEventImage(userId: string, file: File): Promise<string> {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const fileName = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from('schedule-media')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) throw new Error(toVietnameseError(uploadError, 'Không thể tải ảnh lên.'));

    const { data } = supabase.storage.from('schedule-media').getPublicUrl(fileName);
    return data.publicUrl;
  },
};
