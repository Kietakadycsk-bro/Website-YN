import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/Toast';
import { PrimaryButton } from '@/components/ui/Button';

export function ResetPasswordPage() {
  const { updatePassword } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      showToast('Password must be at least 6 characters.', 'error');
      return;
    }
    if (password !== confirm) {
      showToast('Passwords do not match.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await updatePassword(password);
      showToast('Password updated. Please sign in.', 'success');
      navigate('/login');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to reset password.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F6F5EF] px-4 py-12 dark:bg-[#121915]">
      <div className="w-full max-w-[400px] rounded-[14px] border border-[#E4E5DC] bg-white p-8 dark:border-[#303C34] dark:bg-[#1B2520]">
        <h1 className="font-display text-[22px] font-semibold tracking-tight text-[#202720] dark:text-[#F0F2ED]">
          Set new password
        </h1>
        <p className="mt-1 text-[13px] text-[#747D73] dark:text-[#A3AEA5]">
          Choose a new password for your ChronoLux account.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#202720] dark:text-[#F0F2ED]">
              New Password
            </label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-[9px] border border-[#E4E5DC] bg-white py-2.5 pl-3.5 pr-10 text-[13px] text-[#202720] outline-none focus:border-[#3F745B] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#F0F2ED]"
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
              Confirm Password
            </label>
            <input
              type={showPass ? 'text' : 'password'}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-[9px] border border-[#E4E5DC] bg-white px-3.5 py-2.5 text-[13px] text-[#202720] outline-none focus:border-[#3F745B] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#F0F2ED]"
            />
          </div>

          <PrimaryButton type="submit" disabled={submitting} className="w-full py-2.5">
            {submitting ? 'Updating...' : 'Update Password'}
          </PrimaryButton>
        </form>
      </div>
    </div>
  );
}
