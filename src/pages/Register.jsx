import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Button from '../components/Button';
import Input from '../components/Input';
import Label from '../components/Label';
import ErrorMessage from '../components/ErrorMessage';
import useAuth from '../hooks/useAuth';

export default function Register() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signUp, isAuthenticated, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const destination = location.state?.from || '/dashboard';

  if (!loading && isAuthenticated) {
    return <Navigate to={destination} replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await signUp(email.trim(), password);
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      <Navbar />
      <main className="max-w-md mx-auto px-4 py-16">
        <form onSubmit={handleSubmit} className="border border-line rounded-[6px] bg-white/70 p-6 sm:p-8 shadow-xs">
          <p className="text-xs font-mono uppercase tracking-wider text-brand">Start creating</p>
          <h1 className="mt-2 font-serif text-3xl font-bold">Create account</h1>
          <div className="mt-6 space-y-5">
            <div>
              <Label htmlFor="register-email">Email</Label>
              <Input
                id="register-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="register-password">Password</Label>
              <Input
                id="register-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={6}
              />
            </div>
            <div>
              <Label htmlFor="register-confirm">Confirm password</Label>
              <Input
                id="register-confirm"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
                minLength={6}
              />
            </div>
            <ErrorMessage>{error}</ErrorMessage>
            <Button type="submit" disabled={submitting} className="w-full justify-center">
              {submitting ? 'Creating...' : 'Create account'}
            </Button>
          </div>
          <p className="mt-5 text-sm text-muted text-center">
            Already have an account?{' '}
            <Link to="/login" state={location.state} className="font-medium text-brand hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      </main>
    </div>
  );
}
