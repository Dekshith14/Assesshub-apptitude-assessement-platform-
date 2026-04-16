import { useState } from 'react';
import { useSearchParams, useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { authAPI } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, CheckCircle2, XCircle, ClipboardCheck, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import PasswordValidator from '@/components/auth/PasswordValidator';
import { useToast } from '@/hooks/use-toast';

export default function ResetPassword() {
    const [searchParams] = useSearchParams();
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const token = searchParams.get('token');
    const navigate = useNavigate();
    const { toast } = useToast();
    const { user, signOut } = useAuth();
    const location = useLocation();
    const isFirstLogin = location.state?.isFirstLogin || !!sessionStorage.getItem('auth_token');

    const isPasswordValid =
        password.length >= 8 &&
        /[A-Z]/.test(password) &&
        /[a-z]/.test(password) &&
        /[0-9]/.test(password) &&
        /[!@#$%^&*(),.?":{}|<>]/.test(password);

    const handleReset = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setIsLoading(true);
        try {
            if (token) {
                await authAPI.resetPassword(token, password);
            } else if (isFirstLogin) {
                await authAPI.changePassword(password);
                // If it was first login, we might want to refresh the user state or just sign out and back in
                // to ensure all permissions are correctly loaded.
            } else {
                throw new Error('Missing reset token or authentication.');
            }

            setIsSuccess(true);
            toast({
                title: 'Success',
                description: 'Your password has been updated successfully.',
            });

            // If it was a first login change, we should probably sign out to force a fresh login with the new password
            if (isFirstLogin) {
                signOut();
            }
        } catch (error: any) {
            setError(error.response?.data?.message || error.message || 'Failed to update password.');
        } finally {
            setIsLoading(false);
        }
    };

    if (isSuccess) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-accent/20 px-4">
                <Card className="w-full max-w-md border-border/50 shadow-xl overflow-hidden animate-in zoom-in-95 duration-300">
                    <div className="bg-success h-2 w-full" />
                    <CardHeader className="text-center pt-8">
                        <div className="mx-auto mb-4">
                            <CheckCircle2 className="w-12 h-12 text-success" />
                        </div>
                        <CardTitle className="text-2xl font-bold">Password Reset!</CardTitle>
                        <CardDescription className="text-base mt-2">
                            Your password has been updated. You can now log in with your new credentials.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="pb-8">
                        <Button asChild className="w-full h-11 text-base font-bold">
                            <Link to="/auth">Sign In Now</Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-accent/20 px-4">
            <div className="w-full max-w-md animate-fade-in py-12">
                <div className="flex flex-col items-center mb-8">
                    <img src="/logo.png" alt="XeSkillz" className="w-14 h-14 rounded-xl mb-4 shadow-lg shadow-primary/25" />
                    <h1 className="text-2xl font-bold text-gradient">XeSkillz</h1>
                </div>

                <Card className="border-border/50 shadow-xl overflow-hidden">
                    <div className="bg-primary/10 h-2 w-full" />
                    <CardHeader>
                        <CardTitle className="text-2xl font-bold">Set New Password</CardTitle>
                        <CardDescription>
                            Create a secure password for your account.
                        </CardDescription>
                    </CardHeader>

                    <CardContent>
                        {error && (
                            <div className="bg-destructive/10 border border-destructive/20 p-4 rounded-xl flex gap-3 text-destructive mb-6 animate-in slide-in-from-top-2">
                                <AlertCircle className="w-5 h-5 shrink-0" />
                                <p className="text-sm font-medium">{error}</p>
                            </div>
                        )}

                        <form onSubmit={handleReset} className="space-y-5">
                            <div className="space-y-2">
                                <Label htmlFor="new-password" title="password" className="text-sm font-bold uppercase tracking-wider text-muted-foreground ml-1">New Password</Label>
                                <div className="relative">
                                    <Input
                                        id="new-password"
                                        type={showPassword ? 'text' : 'password'}
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className={cn(
                                            "pr-12 h-12 bg-muted/20 border-border/50 focus:bg-background transition-all duration-300",
                                            error && "border-destructive focus-visible:ring-destructive"
                                        )}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full hover:bg-muted text-muted-foreground transition-colors"
                                    >
                                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>

                                <PasswordValidator password={password} />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="confirm-password" title="password" className="text-sm font-bold uppercase tracking-wider text-muted-foreground ml-1">Confirm New Password</Label>
                                <Input
                                    id="confirm-password"
                                    type="password"
                                    placeholder="••••••••"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    className="h-12 bg-muted/20 border-border/50 focus:bg-background transition-all duration-300"
                                />
                            </div>

                            <Button
                                type="submit"
                                className="w-full h-12 text-base font-bold shadow-lg shadow-primary/20"
                                disabled={isLoading || !isPasswordValid || password !== confirmPassword}
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                        Updating Password...
                                    </>
                                ) : (
                                    'Reset Password'
                                )}
                            </Button>

                            <Button asChild variant="ghost" className="w-full">
                                <Link to="/auth">Back to Login</Link>
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
