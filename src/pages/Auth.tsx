import { useState, useEffect } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { z } from 'zod';
import { useAuth } from '@/hooks/useAuth';
import { ApiError } from '@/lib/apiClient';
import type { PersonaOption } from '@/services/authService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plug, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const emailSchema = z.string().trim().email({ message: 'Invalid email address' }).max(255);
const passwordSchema = z
  .string()
  .min(8, { message: 'Password must be at least 8 characters' })
  .max(72, { message: 'Password must be less than 72 characters' });

function apiErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    return err.details[0]?.message ?? err.message;
  }
  return 'Something went wrong. Try again.';
}

export default function Auth() {
  const navigate = useNavigate();
  const { user, loading: authLoading, login, signup } = useAuth();
  const [tab, setTab] = useState<'login' | 'signup'>('login');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Set when /login comes back with meta.step === "select_persona" -- the
  // account has more than one eligible persona and none was specified.
  const [personas, setPersonas] = useState<PersonaOption[] | null>(null);
  // Set when signup succeeds but RM_AUTH.SIGNUP_EMAIL_VERIFICATION_ENABLED
  // is on -- the account exists but can't log in until it's verified.
  const [verifyEmailSent, setVerifyEmailSent] = useState(false);

  useEffect(() => {
    if (user) navigate('/', { replace: true });
  }, [user, navigate]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (user) return <Navigate to="/" replace />;

  const validate = (): boolean => {
    const emailResult = emailSchema.safeParse(email);
    if (!emailResult.success) {
      toast.error(emailResult.error.issues[0].message);
      return false;
    }
    const passwordResult = passwordSchema.safeParse(password);
    if (!passwordResult.success) {
      toast.error(passwordResult.error.issues[0].message);
      return false;
    }
    return true;
  };

  const doLogin = async (personaId?: number) => {
    setSubmitting(true);
    try {
      const result = await login(email, password, personaId);
      if (result.step === 'select_persona') {
        setPersonas(result.personas);
        return;
      }
      toast.success('Welcome back!');
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    doLogin();
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const result = await signup(email, password);
      if (result.step === 'verify_email') {
        setVerifyEmailSent(true);
        toast.success('Check your email to verify your account');
        return;
      }
      toast.success('Account created!');
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-2 mb-6">
          <div className="p-2 rounded-lg gradient-primary">
            <Plug className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="text-xl font-bold tracking-tight text-foreground">RipenMango</span>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">
              {personas
                ? 'Choose a persona'
                : verifyEmailSent
                ? 'Verify your email'
                : tab === 'login'
                ? 'Welcome back'
                : 'Create your account'}
            </CardTitle>
            <CardDescription className="text-xs">
              {personas
                ? 'Your account has multiple personas -- pick one to continue'
                : verifyEmailSent
                ? "We've sent a verification link to your email"
                : tab === 'login'
                ? 'Sign in to manage your connections'
                : 'Start connecting your tools in seconds'}
            </CardDescription>
          </CardHeader>

          <CardContent>
            {personas ? (
              <div className="space-y-2">
                {personas.map((p) => (
                  <Button
                    key={p.id}
                    variant="outline"
                    className="w-full justify-start"
                    disabled={submitting}
                    onClick={() => doLogin(p.id)}
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                    {p.name}
                  </Button>
                ))}
                <Button
                  variant="ghost"
                  className="w-full text-xs text-muted-foreground"
                  disabled={submitting}
                  onClick={() => setPersonas(null)}
                >
                  Back
                </Button>
              </div>
            ) : verifyEmailSent ? (
              <div className="space-y-3 text-center">
                <p className="text-sm text-muted-foreground">
                  Click the link we emailed to <span className="font-medium text-foreground">{email}</span>, then
                  come back and sign in.
                </p>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    setVerifyEmailSent(false);
                    setTab('login');
                  }}
                >
                  Back to sign in
                </Button>
              </div>
            ) : (
              <Tabs value={tab} onValueChange={(v) => setTab(v as 'login' | 'signup')}>
                <TabsList className="grid w-full grid-cols-2 mb-4">
                  <TabsTrigger value="login">Sign In</TabsTrigger>
                  <TabsTrigger value="signup">Sign Up</TabsTrigger>
                </TabsList>

                <TabsContent value="login">
                  <form onSubmit={handleLogin} className="space-y-3">
                    <div>
                      <Label htmlFor="login-email" className="text-xs">Email</Label>
                      <Input
                        id="login-email" type="email" autoComplete="email" required
                        value={email} onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com" className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="login-password" className="text-xs">Password</Label>
                      <Input
                        id="login-password" type="password" autoComplete="current-password" required
                        value={password} onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••" className="mt-1"
                      />
                    </div>
                    <Button type="submit" className="w-full" disabled={submitting}>
                      {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Sign In'}
                    </Button>
                  </form>
                </TabsContent>

                <TabsContent value="signup">
                  <form onSubmit={handleSignup} className="space-y-3">
                    <div>
                      <Label htmlFor="signup-email" className="text-xs">Email</Label>
                      <Input
                        id="signup-email" type="email" autoComplete="email" required
                        value={email} onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com" className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="signup-password" className="text-xs">Password</Label>
                      <Input
                        id="signup-password" type="password" autoComplete="new-password" required
                        value={password} onChange={(e) => setPassword(e.target.value)}
                        placeholder="At least 8 characters" className="mt-1"
                      />
                      <p className="text-[10px] text-muted-foreground mt-1">
                        Minimum 8 characters. Common passwords are blocked.
                      </p>
                    </div>
                    <Button type="submit" className="w-full" disabled={submitting}>
                      {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create Account'}
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            )}
          </CardContent>
        </Card>

        <p className="text-center text-[10px] text-muted-foreground mt-4">
          By continuing you agree to our terms of service
        </p>
      </div>
    </div>
  );
}
