import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { 
  ShoppingCart, 
  Package, 
  ShoppingBag, 
  BookOpen, 
  BarChart3, 
  MoreHorizontal,
  Scan,
  Plus
} from 'lucide-react';

const navigationItems = [
  {
    name: 'POS',
    href: '/pos',
    icon: ShoppingCart,
  },
  {
    name: 'Inventory',
    href: '/inventory',
    icon: Package,
  },
  {
    name: 'Orders',
    href: '/orders',
    icon: ShoppingBag,
  },
  {
    name: 'Ledger',
    href: '/ledger',
    icon: BookOpen,
  },
  {
    name: 'Reports',
    href: '/reports',
    icon: BarChart3,
  },
  {
    name: 'More',
    href: '/more',
    icon: MoreHorizontal,
  },
];

export const BottomNavigation: React.FC = () => {
  const location = useLocation();
  const [showScanner, setShowScanner] = useState(false);

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-2 py-1">
      <div className="flex items-center justify-between">
        {/* Navigation Items */}
        <div className="flex items-center space-x-1 flex-1">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname.startsWith(item.href);
            
            return (
              <Link key={item.name} to={item.href} className="flex-1">
                <Button
                  variant={isActive ? 'default' : 'ghost'}
                  size="sm"
                  className={`w-full flex flex-col items-center space-y-1 h-12 ${
                    isActive 
                      ? 'bg-blue-600 text-white' 
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="text-xs font-medium">{item.name}</span>
                </Button>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Floating Action Buttons */}
      <div className="absolute right-4 top-0 transform -translate-y-1/2 flex flex-col space-y-2">
        <Button
          size="sm"
          className="h-10 w-10 rounded-full bg-green-600 hover:bg-green-700 text-white shadow-lg"
          title="Scan Barcode"
          onClick={() => {
            if (location.pathname === '/pos') {
              // Trigger scanner in POS page
              const event = new CustomEvent('openScanner');
              window.dispatchEvent(event);
            } else {
              // Navigate to POS and open scanner
              window.location.href = '/pos';
            }
          }}
        >
          <Scan className="h-5 w-5" />
        </Button>
        <Button
          size="sm"
          className="h-10 w-10 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg"
          title="Quick Add"
        >
          <Plus className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
};
