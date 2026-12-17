import { useState, type FormEvent } from 'react';
import { format, parseISO } from 'date-fns';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { useToast } from '@/components/ui/Toast';
import { supabase } from '@/services/supabase';
import { toVietnameseError } from '@/utils/errorMessages';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Button';

export function ProfilePage() {
  const { user, profile, refreshProfile, updatePassword, signOut } = useAuth();
  const { t } = useTranslation();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(profile?.full_name ?? user?.user_metadata?.full_name ?? '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const displayName =
    profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User';

  const createdAtLabel = user?.created_at
    ? format(parseISO(user.created_at), 'dd/MM/yyyy')
    : '—';

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!fullName.trim()) {
      showToast('Full name cannot be empty.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      const { error } = await supabase
        .from('users')
        .update({ full_name: fullName.trim() })
        .eq('id', user.id);
      if (error) throw new Error(toVietnameseError(error, 'Không thể cập nhật thông tin cá nhân.'));
      await refreshProfile();
      showToast('Profile updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast('Password must be at least 6 characters.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('Passwords do not match.', 'error');
      return;
    }
    setSavingPassword(true);
    try {
      await updatePassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      showToast('Password updated successfully.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update password.', 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-8">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 border-b border-[#E4E5DC] pb-6 dark:border-[#303C34] sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          {profile?.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt={displayName}
              className="h-14 w-14 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#DDE8DC] font-display text-lg font-semibold text-[#183D32] dark:bg-[#233029] dark:text-[#78A98C]">
              {displayName.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="font-display text-[24px] font-semibold tracking-tight text-[#202720] dark:text-[#F0F2ED]">
              {displayName}
            </h1>
            <p className="text-[13px] text-[#747D73] dark:text-[#A3AEA5]">{user?.email}</p>
          </div>
        </div>

        <SecondaryButton type="button" onClick={() => signOut()}>
          {t('signOut')}
        </SecondaryButton>
      </header>

      {/* Personal Details */}
      <section className="rounded-[12px] border border-[#E4E5DC] bg-white p-6 dark:border-[#303C34] dark:bg-[#1B2520]">
        <h2 className="font-display text-[17px] font-semibold text-[#202720] dark:text-[#F0F2ED]">
          {t('personalDetails')}
        </h2>
        <p className="mt-0.5 text-xs text-[#747D73] dark:text-[#A3AEA5]">
          {t('personalDetailsDesc')}
        </p>

        <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#202720] dark:text-[#F0F2ED]">
                {t('fullName')}
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-[9px] border border-[#E4E5DC] bg-white px-3.5 py-2 text-[13px] text-[#202720] outline-none focus:border-[#3F745B] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#F0F2ED] dark:focus:border-[#78A98C]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#202720] dark:text-[#F0F2ED]">
                {t('emailAddress')}
              </label>
              <input
                type="email"
                disabled
                value={user?.email ?? ''}
                className="w-full rounded-[9px] border border-[#E4E5DC] bg-[#F6F5EF] px-3.5 py-2 text-[13px] text-[#747D73] dark:border-[#303C34] dark:bg-[#121915]/60 dark:text-[#A3AEA5]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E5DC] pt-4 dark:border-[#303C34]">
            <div className="tabular-nums text-xs text-[#747D73] dark:text-[#A3AEA5]">
              {t('accountCreated')}: <span className="font-medium text-[#202720] dark:text-[#F0F2ED]">{createdAtLabel}</span>
            </div>
            <PrimaryButton type="submit" disabled={savingProfile}>
              {savingProfile ? t('saving') : t('saveProfile')}
            </PrimaryButton>
          </div>
        </form>
      </section>

      {/* Security / Change Password */}
      <section className="rounded-[12px] border border-[#E4E5DC] bg-white p-6 dark:border-[#303C34] dark:bg-[#1B2520]">
        <h2 className="font-display text-[17px] font-semibold text-[#202720] dark:text-[#F0F2ED]">
          {t('changePassword')}
        </h2>
        <p className="mt-0.5 text-xs text-[#747D73] dark:text-[#A3AEA5]">
          {t('changePasswordDesc')}
        </p>

        <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#202720] dark:text-[#F0F2ED]">
                {t('newPassword')}
              </label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-[9px] border border-[#E4E5DC] bg-white py-2 pl-3.5 pr-10 text-[13px] text-[#202720] outline-none focus:border-[#3F745B] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#F0F2ED] dark:focus:border-[#78A98C]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9A9F97] hover:text-[#202720] dark:hover:text-[#F0F2ED]"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#202720] dark:text-[#F0F2ED]">
                {t('confirmPassword')}
              </label>
              <input
                type={showPass ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-[9px] border border-[#E4E5DC] bg-white px-3.5 py-2 text-[13px] text-[#202720] outline-none focus:border-[#3F745B] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#F0F2ED] dark:focus:border-[#78A98C]"
              />
            </div>
          </div>

          <div className="flex justify-end border-t border-[#E4E5DC] pt-4 dark:border-[#303C34]">
            <PrimaryButton type="submit" disabled={savingPassword}>
              {savingPassword ? t('saving') : t('updatePassword')}
            </PrimaryButton>
          </div>
        </form>
      </section>
    </div>
  );
}
