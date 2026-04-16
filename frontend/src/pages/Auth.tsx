import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Eye, EyeOff, Mail, AlertCircle, Info } from 'lucide-react';
import { authAPI } from '@/lib/api';
import { cn } from '@/lib/utils';

export default function Auth() {
  const [isLoading, setIsLoading] = useState(false);
  const [identifier, setIdentifier] = useState(''); // Email or Employee ID
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ identifier?: string; password?: string }>({});
  const [isForgotPassword, setIsForgotPassword] = useState(false);

  const { signIn, user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    // Force light theme
    document.documentElement.classList.remove('dark');
    document.documentElement.classList.add('light');
    localStorage.setItem('theme', 'light');

    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  const validateForm = () => {
    const newErrors: { identifier?: string; password?: string } = {};
    if (!identifier) newErrors.identifier = 'Employee ID or Email is required';
    if (!password && !isForgotPassword) newErrors.password = 'Password is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setErrors({});
    setIsLoading(true);

    try {
      const result = await signIn(identifier, password);

      if (result.forcePasswordReset) {
        setIsLoading(false);
        toast({
          title: 'Password change required',
          description: 'You must change your password before continuing.',
        });
        navigate('/reset-password', { state: { email: identifier, isFirstLogin: true } });
        return;
      }

      if (result.error) {
        toast({
          title: 'Sign in failed',
          description: result.error.response?.data?.message || 'Invalid credentials. Please try again.',
          variant: 'destructive',
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier) {
      setErrors({ identifier: 'Email is required to reset password' });
      return;
    }

    setIsLoading(true);
    try {
      await authAPI.forgotPassword(identifier);
      toast({
        title: 'Reset link sent',
        description: 'If an account exists, a reset link has been sent to your email.',
      });
      setIsForgotPassword(false);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to send reset link.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC] relative overflow-hidden px-4 selection:bg-[#2563EB]/10">
      {/* Background Decor */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#2563EB]/5 rounded-full blur-3xl opacity-50" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#2563EB]/5 rounded-full blur-3xl opacity-50" />

      {/* Brand Header */}
      <div className="flex flex-col items-center mb-8 z-10 animate-in fade-in zoom-in duration-700">
        <div className="mb-4">
          <img src="/logo.png" alt="XeSkillz" className="w-16 h-16 rounded-xl shadow-lg border border-slate-100" />
        </div>
        <h1 className="text-3xl font-black tracking-tight text-[#0F172A]">XeSkillz</h1>
        <p className="text-slate-500 text-sm font-bold uppercase tracking-wider mt-1 opacity-70">Recruiter Access</p>
      </div>

      <Card className="w-full max-w-md border-slate-200 shadow-[0_20px_50px_rgba(0,0,0,0.08)] overflow-hidden z-10 animate-in slide-in-from-bottom-8 duration-500 bg-white">
        <div className="bg-[#2563EB] h-1.5 w-full opacity-80" />
        <CardContent className="pt-8 px-8 pb-10">
          <form onSubmit={isForgotPassword ? handleForgotPassword : handleSignIn} className="space-y-6">
            <div className="mb-8">
              <CardTitle className="text-2xl font-black text-[#0F172A]">
                {isForgotPassword ? 'Reset Password' : 'Welcome Back'}
              </CardTitle>
              <CardDescription className="text-slate-500 text-base font-semibold mt-2">
                {isForgotPassword
                  ? 'Enter your email to receive a reset link'
                  : 'Manage your assessments and talent pool'}
              </CardDescription>
            </div>

            {/* Email/ID Field */}
            <div className="space-y-2">
              <Label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">
                {isForgotPassword ? 'Email Address' : 'Employee ID / Email'}
              </Label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  id="identifier"
                  placeholder={isForgotPassword ? "you@company.com" : "Enter your ID or email"}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className={cn(
                    "pl-12 h-13 bg-slate-50 border-slate-200 text-[#0F172A] font-medium focus:bg-white focus:border-[#2563EB] transition-all duration-300",
                    errors.identifier && "border-destructive focus-visible:ring-destructive"
                  )}
                />
              </div>
              {errors.identifier && (
                <p className="text-xs font-bold text-destructive mt-1.5 ml-1 flex items-center gap-1.5 animate-in fade-in">
                  <AlertCircle className="w-3.5 h-3.5" /> {errors.identifier}
                </p>
              )}
            </div>

            {/* Password Field */}
            {!isForgotPassword && (
              <div className="space-y-2">
                <Label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Password</Label>
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={cn(
                      "px-4 h-13 bg-slate-50 border-slate-200 text-[#0F172A] font-medium focus:bg-white focus:border-[#2563EB] transition-all duration-300",
                      errors.password && "border-destructive focus-visible:ring-destructive"
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-lg hover:bg-slate-100 text-slate-400 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs font-bold text-destructive mt-1.5 ml-1 flex items-center gap-1.5 animate-in fade-in">
                    <AlertCircle className="w-3.5 h-3.5" /> {errors.password}
                  </p>
                )}

                <div className="flex flex-col gap-4 mt-4">
                  <div className="flex items-start gap-3 text-slate-600 text-[13px] font-semibold bg-slate-50 p-4 rounded-xl border border-slate-100">
                    <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#2563EB]" />
                    <span>Access requires verified recruiter credentials.</span>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setIsForgotPassword(true)}
                      className="text-xs font-extrabold text-[#2563EB] hover:text-[#1D4ED8] transition-colors"
                    >
                      Forgot Your Password?
                    </button>
                  </div>
                </div>
              </div>
            )}

            {isForgotPassword && (
              <div className="flex justify-start">
                <button
                  type="button"
                  onClick={() => setIsForgotPassword(false)}
                  className="text-xs font-extrabold text-[#2563EB] hover:text-[#1D4ED8] transition-colors"
                >
                  &larr; Back to Sign In
                </button>
              </div>
            )}

            <Button
              type="submit"
              className="w-full h-13 text-base font-black bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-xl shadow-[#2563EB]/20 transition-all hover:scale-[1.01] active:scale-[0.99]"
              disabled={isLoading}
            >
              {isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin mr-2" />
              ) : (
                isForgotPassword ? 'Send Reset Link' : 'Sign in to Dashboard'
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="mt-12 text-slate-400 text-[10px] font-black tracking-[0.3em] uppercase">
        XeSkillz • Secure Corporate Gateway
      </div>
    </div>
  );
}
