import { requestMessage } from '../services/outcomes';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Sun, Moon } from 'lucide-react';
import CloudWasteLogo from '../components/common/CloudWasteLogo';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import { useAuth } from '../context/useAuth';
import { useTheme } from '../context/useTheme';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { register } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (Array.from(password).length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError('Password must be at least 8 characters and include a letter and a number.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (!password.isWellFormed() || new TextEncoder().encode(password).length > 72) {
      setError('Use at most 72 UTF-8 bytes. Longer legacy passwords require account recovery.');
      return;
    }
    setSubmitting(true);
    try {
      await register({ name: name.trim(), email: email.trim(), password });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(
        requestMessage(err, 'Registration failed. Please check your input.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B111C] flex flex-col items-center justify-center p-4 relative">
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        className="absolute top-4 right-4 p-2 rounded-md bg-[#151F2E] border border-[#263345] text-[#94A3B8] hover:text-[#E8EDF5] cursor-pointer"
      >
        {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>
      <div className="mb-6">
        <Link to="/" aria-label="CloudWaste home">
          <CloudWasteLogo />
        </Link>
      </div>

      <div className="w-full max-w-md bg-[#151F2E] border border-[#263345] rounded-lg p-6">
        <div className="mb-5">
          <h1 className="text-lg font-semibold text-[#E8EDF5]">Create CloudWaste account</h1>
          <p className="text-xs text-[#94A3B8] mt-1">
            Set up your workspace to analyze cloud utilization and cost waste.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-md bg-rose-500/10 border border-rose-500/40 px-3 py-2 text-xs text-rose-300"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Input
            id="register-name"
            label="Full name"
            type="text"
            autoComplete="name"
            placeholder="Alex Rivera"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <Input
            id="register-email"
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="alex@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <Input
            id="register-password"
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="••••••••"
            helperText="Minimum 8 characters, at least 1 letter and 1 number (max 72 UTF-8 bytes)."
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="text-[#94A3B8] hover:text-[#E8EDF5] p-1 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            }
          />

          <Input
            id="register-confirm"
            label="Confirm password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Re-enter password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />

          <Button type="submit" variant="primary" className="w-full" loading={submitting}>
            Create Account
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-[#94A3B8]">
          Already have an account?{' '}
          <Link to="/login" className="text-[#56C7DF] hover:underline font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
