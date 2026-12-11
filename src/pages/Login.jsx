import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Button from '../components/Button';
import Input from '../components/Input';
import Label from '../components/Label';
import ErrorMessage from '../components/ErrorMessage';
import useAuth from '../hooks/useAuth';
import PasswordInput from '../components/PasswordInput';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn, isAuthenticated, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const destination = location.state?.from || '/dashboard';

  if (!loading && isAuthenticated) {
    return <Navigate to={destination} replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await signIn(email.trim(), password);
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      <Navbar />
      <main className="max-w-md mx-auto px-4 py-16">
        <form onSubmit={handleSubmit} className="border border-line rounded-[6px] bg-white/70 p-6 sm:p-8 shadow-xs">
          <p className="text-xs font-mono uppercase tracking-wider text-brand">Welcome back</p>
          <h1 className="mt-2 font-serif text-3xl font-bold">Sign in</h1>
          <div className="mt-6 space-y-5">
            <div>
              <Label htmlFor="login-email">Email</Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="login-password">Password</Label>
              <PasswordInput
               id="login-password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={8}
                />
            </div>
            <ErrorMessage>{error}</ErrorMessage>
            <Button type="submit" disabled={submitting} className="w-full justify-center">
              {submitting ? 'Signing in...' : 'Sign in'}
            </Button>
          </div>
          <p className="mt-5 text-sm text-muted text-center">
            Need an account?{' '}
            <Link to="/register" state={location.state} className="font-medium text-brand hover:underline">
              Create one
            </Link>
          </p>
        </form>
      </main>
    </div>
  );
}
