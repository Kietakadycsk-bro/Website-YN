import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { isSupabaseConfigured } from '@/services/supabase';
import { categoryService } from '@/services/categoryService';
import type { CategoryItem } from '@/types/database';

export function useCategories() {
  const { user } = useAuth();
  const [customCategories, setCustomCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCategories = useCallback(async () => {
    if (!user || !isSupabaseConfigured) {
      setCustomCategories([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await categoryService.listCategories(user.id);
      setCustomCategories(data);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  return {
    customCategories,
    loading,
    refreshCategories: fetchCategories,
  };
}
