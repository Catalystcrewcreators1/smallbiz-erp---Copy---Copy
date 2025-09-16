import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { 
  ShoppingCart, 
  Package, 
  ShoppingBag, 
  BookOpen, 
  BarChart3, 
  Users,
  Settings,
  FileText,
  CheckSquare,
  FileText as InvoiceIcon,
  Store
} from 'lucide-react';

const navigationItems = [
  {
    name: 'pos',
    href: '/pos',
    icon: ShoppingCart,
  },
  {
    name: 'inventory',
    href: '/inventory',
    icon: Package,
  },
  {
    name: 'orders',
    href: '/orders',
    icon: ShoppingBag,
  },
  {
    name: 'invoices',
    href: '/invoices',
    icon: InvoiceIcon,
  },
  {
    name: 'ledger',
    href: '/ledger',
    icon: BookOpen,
  },
  {
    name: 'reports',
    href: '/reports',
    icon: BarChart3,
  },
];

const secondaryItems = [
  {
    name: 'customers',
    href: '/customers',
    icon: Users,
  },
  {
    name: 'suppliers',
    href: '/suppliers',
    icon: Users,
  },
  {
    name: 'tasks',
    href: '/tasks',
    icon: CheckSquare,
  },
  {
    name: 'notes',
    href: '/notes',
    icon: FileText,
  },
  {
    name: 'settings',
    href: '/settings',
    icon: Settings,
  },
];

export const Sidebar: React.FC = () => {
  const location = useLocation();
  const { t } = useTranslation();

  return (
    <div className="w-64 bg-white border-r border-gray-200 h-screen flex flex-col shadow-sm">
      {/* Logo */}
      <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-blue-600 to-blue-700">
        <div className="flex items-center space-x-3">
          <div className="bg-white p-2 rounded-lg">
            <Store className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">{t('app.name')}</h1>
            <p className="text-xs text-blue-100">{t('app.version')}</p>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 p-4 space-y-2">
        <div className="space-y-1">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
            {t('navigation.main')}
          </h3>
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname.startsWith(item.href);
            
            return (
              <Link key={item.name} to={item.href}>
                <Button
                  variant={isActive ? 'default' : 'ghost'}
                  className={`w-full justify-start transition-all duration-200 ${
                    isActive 
                      ? 'bg-blue-600 text-white shadow-md' 
                      : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100 hover:shadow-sm'
                  }`}
                >
                  <Icon className="mr-3 h-4 w-4" />
                  {t(`navigation.${item.name}`)}
                </Button>
              </Link>
            );
          })}
        </div>

        {/* Secondary Navigation */}
        <div className="space-y-1 pt-6">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
            {t('navigation.more')}
          </h3>
          {secondaryItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname.startsWith(item.href);
            
            return (
              <Link key={item.name} to={item.href}>
                <Button
                  variant={isActive ? 'default' : 'ghost'}
                  className={`w-full justify-start transition-all duration-200 ${
                    isActive 
                      ? 'bg-blue-600 text-white shadow-md' 
                      : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100 hover:shadow-sm'
                  }`}
                >
                  <Icon className="mr-3 h-4 w-4" />
                  {t(`navigation.${item.name}`)}
                </Button>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200 bg-gray-50">
        <div className="text-xs text-gray-500 text-center">
          <p className="font-semibold">{t('app.name')} v{t('app.version')}</p>
          <p className="mt-1">© 2024 {t('common.allRightsReserved')}</p>
        </div>
      </div>
    </div>
  );
};