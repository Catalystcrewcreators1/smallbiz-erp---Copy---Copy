import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Eye, EyeOff, Mail, Lock, User, Store, Github, Chrome } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export const AuthPage: React.FC = () => {
  const { user, loading, signIn, signUp, resetPassword } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  
  const [isSignUp, setIsSignUp] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isResetPassword, setIsResetPassword] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [acceptTerms, setAcceptTerms] = useState(false);

  // Password strength calculation
  const getPasswordStrength = (password: string) => {
    if (password.length === 0) return { strength: 0, label: '', color: '' };
    if (password.length < 6) return { strength: 1, label: 'Weak', color: 'bg-red-500' };
    if (password.length < 8) return { strength: 2, label: 'Fair', color: 'bg-yellow-500' };
    if (password.length >= 8 && /[A-Z]/.test(password) && /[0-9]/.test(password)) {
      return { strength: 4, label: 'Strong', color: 'bg-green-500' };
    }
    return { strength: 3, label: 'Good', color: 'bg-blue-500' };
  };

  const passwordStrength = getPasswordStrength(formData.password);

  useEffect(() => {
    if (user && !loading) {
      navigate('/dashboard');
    }
  }, [user, loading, navigate]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
          case '1':
            e.preventDefault();
            setIsSignUp(false);
            setIsResetPassword(false);
            resetForm();
            break;
          case '2':
            e.preventDefault();
            setIsSignUp(true);
            setIsResetPassword(false);
            resetForm();
            break;
          case '3':
            e.preventDefault();
            setIsResetPassword(true);
            setIsSignUp(false);
            resetForm();
            break;
          case 'd':
            e.preventDefault();
            handleDemoLogin();
            break;
        }
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <div className="bg-blue-600 p-3 rounded-full animate-pulse">
              <Store className="h-8 w-8 text-white" />
            </div>
          </div>
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 font-medium">{t('auth.loading')}</p>
          <p className="mt-2 text-sm text-gray-500">{t('auth.loadingSubtext')}</p>
        </div>
      </div>
    );
  }

  if (user) {
    return null; // Will redirect
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError(null);
  };

  const handleInputBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    
    // Basic validation on blur
    if (name === 'email' && value && !/\S+@\S+\.\S+/.test(value)) {
      setError(t('auth.invalidEmail'));
    } else if (name === 'password' && value && value.length < 6) {
      setError(t('auth.passwordTooShort'));
    } else if (name === 'confirmPassword' && value && formData.password !== value) {
      setError(t('auth.passwordsDoNotMatch'));
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Prevent form submission on Enter key in input fields
    if (e.key === 'Enter' && e.currentTarget.type !== 'submit') {
      e.preventDefault();
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const { error } = await signIn(formData.email, formData.password);
      
      if (error) {
        setError(error.message);
      } else {
        setSuccess(t('auth.signInSuccess'));
        // Redirect will happen automatically via useEffect
      }
    } catch (err: any) {
      setError(err.message || t('auth.signInError'));
    }
    
    setIsLoading(false);
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setSuccess(null);

    // Validation
    if (formData.password !== formData.confirmPassword) {
      setError(t('auth.passwordsDoNotMatch'));
      setIsLoading(false);
      return;
    }

    if (formData.password.length < 6) {
      setError(t('auth.passwordTooShort'));
      setIsLoading(false);
      return;
    }

    if (!formData.name.trim()) {
      setError(t('auth.nameRequired'));
      setIsLoading(false);
      return;
    }

    if (!acceptTerms) {
      setError(t('auth.acceptTermsRequired'));
      setIsLoading(false);
      return;
    }

    try {
      const { error } = await signUp(formData.email, formData.password, formData.name);
      
      if (error) {
        setError(error.message);
      } else {
        setSuccess(t('auth.signUpSuccess'));
        // Auto switch to sign in after successful signup
        setTimeout(() => {
          setIsSignUp(false);
          resetForm();
        }, 2000);
      }
    } catch (err: any) {
      setError(err.message || t('auth.signUpError'));
    }
    
    setIsLoading(false);
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setSuccess(null);

    if (!formData.email.trim()) {
      setError(t('auth.emailRequired'));
      setIsLoading(false);
      return;
    }

    try {
      const { error } = await resetPassword(formData.email);
      
      if (error) {
        setError(error.message);
      } else {
        setSuccess(t('auth.resetPasswordSuccess'));
        // Auto switch to sign in after successful reset
        setTimeout(() => {
          setIsResetPassword(false);
          resetForm();
        }, 3000);
      }
    } catch (err: any) {
      setError(err.message || t('auth.resetPasswordError'));
    }
    
    setIsLoading(false);
  };

  const handleDemoLogin = async () => {
    setIsLoading(true);
    setError(null);
    setSuccess(null);

    try {
      // Set demo credentials in form
      setFormData({
        name: '',
        email: 'demo@smallbiz.com',
        password: 'demo123',
        confirmPassword: '',
      });

      const { error } = await signIn('demo@smallbiz.com', 'demo123');
      
      if (error) {
        setError(error.message);
      } else {
        setSuccess(t('auth.demoLoginSuccess'));
      }
    } catch (err: any) {
      setError(err.message || t('auth.demoLoginError'));
    }
    
    setIsLoading(false);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    });
    setError(null);
    setSuccess(null);
    setAcceptTerms(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <div className="bg-blue-600 p-3 rounded-full">
              <Store className="h-8 w-8 text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">{t('app.name')}</h1>
          <p className="mt-2 text-sm text-gray-600">
            {t('auth.subtitle')}
          </p>
        </div>

        {/* Auth Forms */}
        <Card className="shadow-xl border-0">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl text-center">{t('auth.welcome')}</CardTitle>
            <CardDescription className="text-center">
              {t('auth.description')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs 
              value={isResetPassword ? 'reset' : (isSignUp ? 'signup' : 'signin')} 
              onValueChange={(value) => {
                if (value === 'reset') {
                  setIsResetPassword(true);
                  setIsSignUp(false);
                } else {
                  setIsResetPassword(false);
                  setIsSignUp(value === 'signup');
                }
                resetForm();
                setError(null);
                setSuccess(null);
              }}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="signin">{t('auth.signIn')}</TabsTrigger>
                <TabsTrigger value="signup">{t('auth.signUp')}</TabsTrigger>
                <TabsTrigger value="reset">{t('auth.resetPassword')}</TabsTrigger>
              </TabsList>
              
              <TabsContent value="signin" className="space-y-4">
                <form onSubmit={handleSignIn} className="space-y-4" autoComplete="off">
                  <div className="space-y-2">
                    <Label htmlFor="email">{t('auth.email')}</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        required
                        value={formData.email}
                        onChange={handleInputChange}
                        onBlur={handleInputBlur}
                        onKeyPress={handleKeyPress}
                        className="pl-10"
                        placeholder={t('auth.emailPlaceholder')}
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="password">{t('auth.password')}</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={formData.password}
                        onChange={handleInputChange}
                        onBlur={handleInputBlur}
                        onKeyPress={handleKeyPress}
                        className="pl-10 pr-10"
                        placeholder={t('auth.passwordPlaceholder')}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4 text-gray-400" />
                        ) : (
                          <Eye className="h-4 w-4 text-gray-400" />
                        )}
                      </Button>
                    </div>
                  </div>

                  {(error || success) && (
                    <Alert variant={error ? "destructive" : "default"}>
                      <AlertDescription>{error || success}</AlertDescription>
                    </Alert>
                  )}

                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <input
                        id="remember"
                        type="checkbox"
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      <Label htmlFor="remember" className="text-sm text-gray-600">
                        {t('auth.rememberMe')}
                      </Label>
                    </div>
                    <Button
                      type="button"
                      variant="link"
                      className="text-sm text-blue-600 hover:text-blue-500 p-0 h-auto"
                      onClick={() => {
                        setIsResetPassword(true);
                        setIsSignUp(false);
                        resetForm();
                      }}
                    >
                      {t('auth.forgotPassword')}
                    </Button>
                  </div>

                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {t('auth.signIn')}
                  </Button>
                </form>

                {/* Social Login */}
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white px-2 text-gray-500">{t('auth.orContinueWith')}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    disabled={isLoading}
                  >
                    <Github className="mr-2 h-4 w-4" />
                    GitHub
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    disabled={isLoading}
                  >
                    <Chrome className="mr-2 h-4 w-4" />
                    Google
                  </Button>
                </div>

                {/* Demo Login */}
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white px-2 text-gray-500">{t('auth.orTryDemo')}</span>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  onClick={handleDemoLogin}
                  disabled={isLoading}
                >
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {t('auth.tryDemo')}
                </Button>
              </TabsContent>
              
              <TabsContent value="signup" className="space-y-4">
                <form onSubmit={handleSignUp} className="space-y-4" autoComplete="off">
                  <div className="space-y-2">
                    <Label htmlFor="name">{t('auth.name')}</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="name"
                        name="name"
                        type="text"
                        required
                        value={formData.name}
                        onChange={handleInputChange}
                        onBlur={handleInputBlur}
                        onKeyPress={handleKeyPress}
                        className="pl-10"
                        placeholder={t('auth.namePlaceholder')}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">{t('auth.email')}</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        required
                        value={formData.email}
                        onChange={handleInputChange}
                        onBlur={handleInputBlur}
                        onKeyPress={handleKeyPress}
                        className="pl-10"
                        placeholder={t('auth.emailPlaceholder')}
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="password">{t('auth.password')}</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={formData.password}
                        onChange={handleInputChange}
                        onBlur={handleInputBlur}
                        onKeyPress={handleKeyPress}
                        className="pl-10 pr-10"
                        placeholder={t('auth.passwordPlaceholder')}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4 text-gray-400" />
                        ) : (
                          <Eye className="h-4 w-4 text-gray-400" />
                        )}
                      </Button>
                    </div>
                  </div>

                  {/* Password Strength Indicator */}
                  {formData.password && (
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <div className="flex-1 bg-gray-200 rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full transition-all duration-300 ${passwordStrength.color}`}
                            style={{ width: `${(passwordStrength.strength / 4) * 100}%` }}
                          ></div>
                        </div>
                        <span className="text-xs text-gray-600">{passwordStrength.label}</span>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">{t('auth.confirmPassword')}</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="confirmPassword"
                        name="confirmPassword"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={formData.confirmPassword}
                        onChange={handleInputChange}
                        onBlur={handleInputBlur}
                        onKeyPress={handleKeyPress}
                        className="pl-10"
                        placeholder={t('auth.confirmPasswordPlaceholder')}
                      />
                    </div>
                  </div>

                  {(error || success) && (
                    <Alert variant={error ? "destructive" : "default"}>
                      <AlertDescription>{error || success}</AlertDescription>
                    </Alert>
                  )}

                  <div className="flex items-center space-x-2">
                    <input
                      id="terms"
                      type="checkbox"
                      checked={acceptTerms}
                      onChange={(e) => setAcceptTerms(e.target.checked)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <Label htmlFor="terms" className="text-sm text-gray-600">
                      {t('auth.acceptTerms')}
                    </Label>
                  </div>

                  <Button type="submit" className="w-full" disabled={isLoading || !acceptTerms}>
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {t('auth.signUp')}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="reset" className="space-y-4">
                <form onSubmit={handleResetPassword} className="space-y-4" autoComplete="off">
                  <div className="space-y-2">
                    <Label htmlFor="email">{t('auth.email')}</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        required
                        value={formData.email}
                        onChange={handleInputChange}
                        onBlur={handleInputBlur}
                        onKeyPress={handleKeyPress}
                        className="pl-10"
                        placeholder={t('auth.emailPlaceholder')}
                      />
                    </div>
                  </div>

                  {(error || success) && (
                    <Alert variant={error ? "destructive" : "default"}>
                      <AlertDescription>{error || success}</AlertDescription>
                    </Alert>
                  )}

                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {t('auth.sendResetLink')}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Features */}
        <div className="text-center">
          <p className="text-sm text-gray-600 mb-4">{t('auth.features.title')}</p>
          <div className="grid grid-cols-2 gap-4 text-xs text-gray-500">
            <div className="flex items-center justify-center space-x-1">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span>{t('auth.features.pos')}</span>
            </div>
            <div className="flex items-center justify-center space-x-1">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span>{t('auth.features.inventory')}</span>
            </div>
            <div className="flex items-center justify-center space-x-1">
              <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
              <span>{t('auth.features.reports')}</span>
            </div>
            <div className="flex items-center justify-center space-x-1">
              <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
              <span>{t('auth.features.multilingual')}</span>
            </div>
          </div>
        </div>

        {/* Keyboard Shortcuts Info */}
        <div className="text-center">
          <p className="text-xs text-gray-400 mb-2">{t('auth.keyboardShortcuts.title')}</p>
          <div className="flex justify-center space-x-4 text-xs text-gray-400">
            <span><kbd className="px-1 py-0.5 bg-gray-100 rounded text-xs">Ctrl+1</kbd> {t('auth.keyboardShortcuts.signIn')}</span>
            <span><kbd className="px-1 py-0.5 bg-gray-100 rounded text-xs">Ctrl+2</kbd> {t('auth.keyboardShortcuts.signUp')}</span>
            <span><kbd className="px-1 py-0.5 bg-gray-100 rounded text-xs">Ctrl+D</kbd> {t('auth.keyboardShortcuts.demo')}</span>
          </div>
        </div>
      </div>
    </div>
  );
};