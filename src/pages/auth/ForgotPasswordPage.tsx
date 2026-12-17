import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/Toast';
import { PrimaryButton } from '@/components/ui/Button';

export function ForgotPasswordPage() {
  const { sendPasswordReset } = useAuth();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      showToast('Please enter your email address.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await sendPasswordReset(email.trim());
      setSent(true);
      showToast('Password reset link sent to your email.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to send reset link.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F6F5EF] px-4 py-12 dark:bg-[#121915]">
      <div className="w-full max-w-[400px] rounded-[14px] border border-[#E4E5DC] bg-white p-8 dark:border-[#303C34] dark:bg-[#1B2520]">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#747D73] hover:text-[#202720] dark:text-[#A3AEA5] dark:hover:text-[#F0F2ED]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
        </Link>

        <h1 className="font-display mt-5 text-[22px] font-semibold tracking-tight text-[#202720] dark:text-[#F0F2ED]">
          Reset your password
        </h1>
        <p className="mt-1 text-[13px] text-[#747D73] dark:text-[#A3AEA5]">
          Enter your email and we&apos;ll send you a recovery link.
        </p>

        {sent ? (
          <div className="mt-6 rounded-[9px] border border-[#477A5C]/30 bg-[#EBF2EE] p-4 text-xs leading-relaxed text-[#183D32] dark:bg-[#233029] dark:text-[#78A98C]">
            Check your inbox for a password reset link. Click the link to set a new password.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#202720] dark:text-[#F0F2ED]">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-[9px] border border-[#E4E5DC] bg-white px-3.5 py-2.5 text-[13px] text-[#202720] outline-none transition-colors focus:border-[#3F745B] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#F0F2ED] dark:focus:border-[#78A98C]"
              />
            </div>

            <PrimaryButton type="submit" disabled={submitting} className="w-full py-2.5">
              {submitting ? 'Sending...' : 'Send Reset Link'}
            </PrimaryButton>
          </form>
        )}
      </div>
    </div>
  );
}
