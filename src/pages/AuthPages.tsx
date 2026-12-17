import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { AuthSplitLayout } from '../components/AuthSplitLayout';
import { MagneticButton } from '../components/MagneticButton';
import { signInSession } from '../lib/data/reels';

export function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('maya@northlight.studio');
  const [password, setPassword] = useState('••••••••••••');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await signInSession(email.trim(), email.split('@')[0]);
      navigate('/studio');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout title="Sign in to Studio" subtitle="Access your reels, templates, and render queue.">
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <p role="alert" className="rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 px-4 py-2.5 text-xs text-[#EF4444]">
            {error}
          </p>
        )}

        <div className="space-y-2">
          <label htmlFor="login-email" className="block text-xs font-medium text-[#A1A1AA]">
            Work email
          </label>
          <input
            id="login-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-white/[0.11] bg-[#0B0B0D] px-4 py-2.5 text-sm text-[#FAFAFA] focus:border-[#D4FF38]/60 focus:outline-none"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className="block text-xs font-medium text-[#A1A1AA]">
              Password
            </label>
            <Link to="/forgot-password" className="text-xs text-[#D4FF38] hover:underline">
              Forgot password?
            </Link>
          </div>
          <input
            id="login-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-white/[0.11] bg-[#0B0B0D] px-4 py-2.5 text-sm text-[#FAFAFA] focus:border-[#D4FF38]/60 focus:outline-none"
          />
        </div>

        <MagneticButton type="submit" disabled={submitting} className="w-full justify-center py-3">
          {submitting ? 'Signing in…' : 'Continue to Studio'}
        </MagneticButton>

        <p className="text-center text-xs text-[#A1A1AA]">
          New to ReelForge?{' '}
          <Link to="/signup" className="font-semibold text-[#FAFAFA] hover:text-[#D4FF38]">
            Create an account
          </Link>
        </p>
      </form>
    </AuthSplitLayout>
  );
}

export function SignupPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await signInSession(email.trim(), name.trim() || email.split('@')[0]);
      navigate('/studio/create');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create workspace.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout
      title="Create your workspace"
      subtitle="Start with 30 monthly render credits and full JSON timeline inspection."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <p role="alert" className="rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 px-4 py-2.5 text-xs text-[#EF4444]">
            {error}
          </p>
        )}
        <div className="space-y-2">
          <label htmlFor="signup-name" className="block text-xs font-medium text-[#A1A1AA]">
            Full name
          </label>
          <input
            id="signup-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Maya Chen"
            className="w-full rounded-lg border border-white/[0.11] bg-[#0B0B0D] px-4 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#52525B] focus:border-[#D4FF38]/60 focus:outline-none"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="signup-email" className="block text-xs font-medium text-[#A1A1AA]">
            Work email
          </label>
          <input
            id="signup-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="maya@company.com"
            className="w-full rounded-lg border border-white/[0.11] bg-[#0B0B0D] px-4 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#52525B] focus:border-[#D4FF38]/60 focus:outline-none"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="signup-password" className="block text-xs font-medium text-[#A1A1AA]">
            Password
          </label>
          <input
            id="signup-password"
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            className="w-full rounded-lg border border-white/[0.11] bg-[#0B0B0D] px-4 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#52525B] focus:border-[#D4FF38]/60 focus:outline-none"
          />
        </div>

        <MagneticButton type="submit" disabled={submitting} className="w-full justify-center py-3">
          {submitting ? 'Creating Workspace…' : 'Create Free Workspace'}
        </MagneticButton>

        <p className="text-center text-xs text-[#A1A1AA]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#FAFAFA] hover:text-[#D4FF38]">
            Sign in
          </Link>
        </p>
      </form>
    </AuthSplitLayout>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.includes('@')) setSent(true);
  };

  return (
    <AuthSplitLayout
      title="Reset your password"
      subtitle="Enter the email attached to your ReelForge account."
    >
      {sent ? (
        <div className="rounded-xl border border-[#22C55E]/40 bg-[#22C55E]/10 p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#22C55E] text-sm font-semibold">
            <CheckCircle2 className="h-4 w-4" />
            <span>Reset link prepared</span>
          </div>
          <p className="text-sm text-[#A1A1AA]">
            If an account exists for <strong className="text-[#FAFAFA]">{email}</strong>, a reset
            link has been dispatched.
          </p>
          <Link
            to="/reset-password"
            className="inline-block text-xs font-semibold text-[#D4FF38] hover:underline"
          >
            Preview reset password screen →
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <label htmlFor="forgot-email" className="block text-xs font-medium text-[#A1A1AA]">
              Account email
            </label>
            <input
              id="forgot-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@studio.com"
              className="w-full rounded-lg border border-white/[0.11] bg-[#0B0B0D] px-4 py-2.5 text-sm text-[#FAFAFA] focus:border-[#D4FF38]/60 focus:outline-none"
            />
          </div>
          <MagneticButton type="submit" className="w-full justify-center py-3">
            Send Reset Link
          </MagneticButton>
          <p className="text-center text-xs text-[#A1A1AA]">
            <Link to="/login" className="hover:text-[#FAFAFA]">
              Back to Sign In
            </Link>
          </p>
        </form>
      )}
    </AuthSplitLayout>
  );
}

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    navigate('/login');
  };

  return (
    <AuthSplitLayout title="Choose a new password" subtitle="Set a new password for your workspace.">
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <p role="alert" className="rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 px-4 py-2.5 text-xs text-[#EF4444]">
            {error}
          </p>
        )}
        <div className="space-y-2">
          <label htmlFor="new-pass" className="block text-xs font-medium text-[#A1A1AA]">
            New password
          </label>
          <input
            id="new-pass"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-white/[0.11] bg-[#0B0B0D] px-4 py-2.5 text-sm text-[#FAFAFA] focus:border-[#D4FF38]/60 focus:outline-none"
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="confirm-pass" className="block text-xs font-medium text-[#A1A1AA]">
            Confirm password
          </label>
          <input
            id="confirm-pass"
            type="password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="w-full rounded-lg border border-white/[0.11] bg-[#0B0B0D] px-4 py-2.5 text-sm text-[#FAFAFA] focus:border-[#D4FF38]/60 focus:outline-none"
          />
        </div>
        <MagneticButton type="submit" className="w-full justify-center py-3">
          Update Password
        </MagneticButton>
      </form>
    </AuthSplitLayout>
  );
}

export function AuthCallbackPage() {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate('/studio');
    }, 900);
    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#050505] px-6 text-center space-y-4">
      <div className="h-10 w-10 rounded-lg border-2 border-[#D4FF38] border-t-transparent animate-spin" />
      <h1 className="font-display text-2xl font-bold text-[#FAFAFA]">Completing sign-in</h1>
      <p className="text-sm text-[#A1A1AA]">Redirecting to your ReelForge Studio workspace…</p>
    </div>
  );
}
