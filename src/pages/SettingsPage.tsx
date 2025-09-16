import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { LanguageSwitcher } from '@/components/ui/language-switcher';
import { Settings, User, Store, Bell, Shield, Download, Image as ImageIcon, Globe } from 'lucide-react';
import { supabase } from '@/lib/api/supabase';
import { toast } from 'sonner';
import { uploadTenantLogo, getTenantLogoUrl } from '@/lib/api/storage';
import { useAuth } from '@/contexts/AuthContext';

type Tenant = {
  id: string;
  name: string;
  gst_number?: string | null;
  address?: string | null;
  phone?: string | null;
};

type UserSettings = {
  user_id: string;
  low_stock_alerts: boolean;
  payment_reminders: boolean;
};

export const SettingsPage: React.FC = () => {
  const { t } = useTranslation();
  const { user, profile, updateProfile } = useAuth();
  
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [form, setForm] = useState({ name: '', gst_number: '', address: '', phone: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; phone?: string; gst_number?: string }>({});
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  const appVersion = useMemo(() => import.meta.env.VITE_APP_VERSION || '1.0.0', []);

  // User profile edit dialog state
  const [userOpen, setUserOpen] = useState(false);
  const [userForm, setUserForm] = useState<{ name: string; phone: string }>({ name: '', phone: '' });
  const [savingUser, setSavingUser] = useState(false);

  // Load tenant and settings
  useEffect(() => {
    const load = async () => {
      try {
        if (profile?.tenant_id) {
          const { data, error } = await supabase
            .from('tenants')
            .select('id,name,gst_number,address,phone')
            .eq('id', profile.tenant_id)
            .single();
          if (!error && data) {
            setTenant(data as Tenant);
            setForm({
              name: data.name || '',
              gst_number: data.gst_number || '',
              address: data.address || '',
              phone: data.phone || '',
            });
            setLogoUrl(getTenantLogoUrl(data.id) || null);
          }
        }

        if (profile?.id) {
          const { data: us, error: usErr } = await supabase
            .from('user_settings')
            .select('user_id,low_stock_alerts,payment_reminders')
            .eq('user_id', profile.id)
            .single();
          if (!usErr && us) {
            setSettings(us as UserSettings);
          } else {
            // Initialize defaults (and try to insert row)
            const defaults: UserSettings = {
              user_id: profile.id,
              low_stock_alerts: false,
              payment_reminders: false,
            };
            setSettings(defaults);
            const { error: insErr } = await supabase.from('user_settings').insert(defaults);
            // Ignore unique violation (already exists)
            if (insErr && insErr.code !== '23505') {
              console.warn('Failed to initialize user_settings:', insErr);
            }
          }

          // Load profile to prefill user dialog
          setUserForm({
            name: profile.name || '',
            phone: profile.phone || '',
          });
        }
      } catch (e) {
        console.error(e);
      }
    };
    load();
  }, [profile]);

  const saveProfile = async () => {
    // Validate
    const newErr: { name?: string; phone?: string; gst_number?: string } = {};
    if (!form.name.trim()) newErr.name = t('settings.storeNameRequired');
    if (form.phone && !/^\d{10}$/.test(form.phone)) newErr.phone = t('settings.phoneMustBe10Digits');
    if (form.gst_number && !/^[0-9A-Z]{15}$/.test(form.gst_number)) newErr.gst_number = t('settings.gstMustBe15Chars');
    setErrors(newErr);
    if (Object.keys(newErr).length) return;

    try {
      setSavingProfile(true);
      const payload = {
        name: form.name.trim() || tenant?.name || t('settings.myStore'),
        gst_number: form.gst_number || null,
        address: form.address || null,
        phone: form.phone || null,
      } as const;

      if (tenant) {
        const { error } = await supabase
          .from('tenants')
          .update(payload)
          .eq('id', tenant.id);
        if (error) throw error;
        toast.success(t('settings.businessProfileUpdated'));
        setTenant({ ...tenant, ...payload });
      } else {
        // No tenant yet: create one
        const { data: created, error: insErr } = await supabase
          .from('tenants')
          .insert(payload)
          .select()
          .single();
        if (insErr) throw insErr;
        setTenant(created as Tenant);
        toast.success(t('settings.businessProfileCreated'));
      }
      setProfileOpen(false);
    } catch (e: any) {
      toast.error(e?.message || t('settings.failedToSaveProfile'));
    } finally {
      setSavingProfile(false);
    }
  };

  const updateUserSetting = async (key: keyof Omit<UserSettings, 'user_id'>, value: boolean) => {
    if (!settings) return;
    try {
      setSavingSettings(true);
      setSettings({ ...settings, [key]: value });
      const { error } = await supabase
        .from('user_settings')
        .update({ [key]: value })
        .eq('user_id', settings.user_id);
      if (error) throw error;
      toast.success(t('settings.settingsSaved'));
    } catch (e: any) {
      toast.error(e?.message || t('settings.failedToSaveSettings'));
    } finally {
      setSavingSettings(false);
    }
  };

  const exportData = async () => {
    try {
      if (!profile?.tenant_id) {
        toast.error(t('settings.noTenantId'));
        return;
      }
      
      const tables = ['products', 'customers', 'invoices', 'invoice_items'];
      const payload: Record<string, any[]> = {};
      for (const t of tables) {
        const { data } = await supabase.from(t).select('*').eq('tenant_id', profile.tenant_id);
        payload[t] = data || [];
      }
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'smallbiz-erp-export.json';
      a.click();
      URL.revokeObjectURL(url);
      toast.success(t('settings.dataExported'));
    } catch (e: any) {
      toast.error(e?.message || t('settings.exportFailed'));
    }
  };

  const saveUserProfile = async () => {
    try {
      if (!userForm.name.trim()) {
        toast.error(t('settings.nameRequired'));
        return;
      }
      if (userForm.phone && !/^\d{10}$/.test(userForm.phone)) {
        toast.error(t('settings.phoneMustBe10Digits'));
        return;
      }
      
      setSavingUser(true);
      const { error } = await updateProfile({
        name: userForm.name.trim(),
        phone: userForm.phone || null,
      });
      
      if (error) throw error;
      toast.success(t('settings.profileUpdated'));
      setUserOpen(false);
    } catch (e: any) {
      toast.error(e?.message || t('settings.failedToUpdateProfile'));
    } finally {
      setSavingUser(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{t('settings.title')}</h1>
          <p className="text-gray-600 mt-1">{t('settings.configureBusinessSettings')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border border-border/80 hover:shadow-sm transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Store className="h-5 w-5" />
              <span>{t('settings.businessProfile')}</span>
            </CardTitle>
            <CardDescription>{t('settings.manageBusinessInfo')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-sm">
              <div className="font-medium">{t('settings.businessName')}</div>
              <div className="text-gray-600">{tenant?.name || t('settings.myStore')}</div>
            </div>
            <div className="text-sm">
              <div className="font-medium">{t('settings.gstNumber')}</div>
              <div className="text-gray-600">{tenant?.gst_number || t('settings.notSet')}</div>
            </div>
            <div className="text-sm">
              <div className="font-medium mb-1">{t('settings.logo')}</div>
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded border bg-white flex items-center justify-center overflow-hidden">
                  {logoUrl ? (
                    <img src={logoUrl} alt="logo" className="object-contain h-full w-full" />
                  ) : (
                    <ImageIcon className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
                <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      if (!tenant?.id) {
                        toast.error(t('settings.saveProfileFirst'));
                        return;
                      }
                      try {
                        setUploadingLogo(true);
                        const url = await uploadTenantLogo(tenant.id, file);
                        setLogoUrl(url);
                        toast.success(t('settings.logoUploaded'));
                      } catch (err: any) {
                        toast.error(err?.message || t('settings.logoUploadFailed'));
                      } finally {
                        setUploadingLogo(false);
                      }
                    }}
                  />
                  <span className="underline">{uploadingLogo ? t('settings.uploading') : t('settings.uploadLogo')}</span>
                </label>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => setProfileOpen(true)}>
              {t('settings.editProfile')}
            </Button>
          </CardContent>
        </Card>

        <Card className="border border-border/80 hover:shadow-sm transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <User className="h-5 w-5" />
              <span>{t('settings.userSettings')}</span>
            </CardTitle>
            <CardDescription>{t('settings.manageAccountSettings')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-sm">
              <div className="font-medium">{t('settings.role')}</div>
              <div className="text-gray-600">{profile?.role || '—'}</div>
            </div>
            <div className="text-sm">
              <div className="font-medium">{t('settings.email')}</div>
              <div className="text-gray-600">{user?.email || '—'}</div>
            </div>
            <Button variant="outline" size="sm" onClick={() => setUserOpen(true)}>
              {t('settings.editProfile')}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Bell className="h-5 w-5" />
              <span>{t('settings.notifications')}</span>
            </CardTitle>
            <CardDescription>{t('settings.configureNotificationPreferences')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm">{t('settings.lowStockAlerts')}</span>
                <Switch
                  checked={!!settings?.low_stock_alerts}
                  onCheckedChange={(v) => updateUserSetting('low_stock_alerts', v)}
                  disabled={savingSettings}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">{t('settings.paymentReminders')}</span>
                <Switch
                  checked={!!settings?.payment_reminders}
                  onCheckedChange={(v) => updateUserSetting('payment_reminders', v)}
                  disabled={savingSettings}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Globe className="h-5 w-5" />
              <span>{t('settings.language')}</span>
            </CardTitle>
            <CardDescription>{t('settings.selectLanguage')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <LanguageSwitcher />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Shield className="h-5 w-5" />
              <span>{t('settings.security')}</span>
            </CardTitle>
            <CardDescription>{t('settings.manageSecuritySettings')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <Button variant="outline" size="sm" className="w-full" onClick={() => window.open('https://supabase.com/dashboard', '_blank')}>
                {t('settings.changePassword')}
              </Button>
              <Button variant="outline" size="sm" className="w-full" onClick={() => window.open('https://supabase.com/dashboard', '_blank')}>
                {t('settings.twoFactorAuth')}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Download className="h-5 w-5" />
              <span>{t('settings.dataBackup')}</span>
            </CardTitle>
            <CardDescription>{t('settings.manageDataBackups')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <Button variant="outline" size="sm" className="w-full" onClick={exportData}>
                {t('settings.exportData')}
              </Button>
              <Button variant="outline" size="sm" className="w-full">
                {t('settings.importData')}
              </Button>
              <Button variant="outline" size="sm" className="w-full">
                {t('settings.backupSettings')}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Settings className="h-5 w-5" />
              <span>{t('settings.system')}</span>
            </CardTitle>
            <CardDescription>{t('settings.systemConfiguration')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="text-sm">
                <div className="font-medium">{t('settings.version')}</div>
                <div className="text-gray-600">{appVersion}</div>
              </div>
              <div className="text-sm">
                <div className="font-medium">{t('settings.lastUpdated')}</div>
                <div className="text-gray-600">{t('settings.today')}</div>
              </div>
              <Button variant="outline" size="sm" className="w-full">
                {t('settings.checkUpdates')}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Edit Business Profile Dialog */}
      <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
        <DialogContent className="max-w-xl p-6 sm:rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-xl">{t('settings.editBusinessProfile')}</DialogTitle>
            <DialogDescription>{t('settings.updateStoreDetails')}</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <div className="text-sm font-medium mb-1">{t('settings.storeName')}</div>
              <Input placeholder={t('settings.storeNamePlaceholder')} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              {errors.name && <div className="text-xs text-red-600 mt-1">{errors.name}</div>}
            </div>
            <div>
              <div className="text-sm font-medium mb-1">{t('settings.gstNumber')}</div>
              <Input placeholder={t('settings.optional')} value={form.gst_number} onChange={(e) => setForm({ ...form, gst_number: e.target.value.toUpperCase() })} />
              {errors.gst_number && <div className="text-xs text-red-600 mt-1">{errors.gst_number}</div>}
            </div>
            <div>
              <div className="text-sm font-medium mb-1">{t('settings.phone')}</div>
              <Input placeholder={t('settings.phonePlaceholder')} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/[^0-9]/g, '') })} />
              {errors.phone && <div className="text-xs text-red-600 mt-1">{errors.phone}</div>}
            </div>
            <div className="sm:col-span-2">
              <div className="text-sm font-medium mb-1">{t('settings.address')}</div>
              <Textarea placeholder={t('settings.addressPlaceholder')} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
          </div>
          <DialogFooter className="mt-2">
            <Button variant="outline" onClick={() => setProfileOpen(false)}>{t('common.cancel')}</Button>
            <Button onClick={saveProfile} disabled={savingProfile}>{savingProfile ? t('settings.saving') : t('common.save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit User Profile Dialog */}
      <Dialog open={userOpen} onOpenChange={setUserOpen}>
        <DialogContent className="max-w-md p-6 sm:rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-xl">{t('settings.editUserProfile')}</DialogTitle>
            <DialogDescription>{t('settings.updateDisplayNamePhone')}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <div className="text-sm font-medium mb-1">{t('settings.name')}</div>
              <Input
                value={userForm.name}
                onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                placeholder={t('settings.yourName')}
              />
            </div>
            <div>
              <div className="text-sm font-medium mb-1">{t('settings.phone')}</div>
              <Input
                value={userForm.phone}
                onChange={(e) => setUserForm({ ...userForm, phone: e.target.value.replace(/[^0-9]/g, '') })}
                placeholder={t('settings.phonePlaceholder')}
              />
              {userForm.phone && !/^\d{10}$/.test(userForm.phone) && (
                <div className="text-xs text-red-600 mt-1">{t('settings.phoneMustBe10Digits')}</div>
              )}
            </div>
          </div>
          <DialogFooter className="mt-2">
            <Button variant="outline" onClick={() => setUserOpen(false)}>{t('common.cancel')}</Button>
            <Button onClick={saveUserProfile} disabled={savingUser}>
              {savingUser ? t('settings.saving') : t('common.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};