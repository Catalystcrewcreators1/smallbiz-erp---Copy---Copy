import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  ShoppingCart, 
  Package, 
  TrendingUp, 
  AlertTriangle,
  Users,
  DollarSign,
  BarChart3,
  Plus,
  Store,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils/money';
import { supabase } from '@/lib/api/supabase';
import { InvoicesAPI } from '@/lib/api/invoices';
import { useAuth } from '@/contexts/AuthContext';

const quickActions = [
  {
    title: 'pos.newSale',
    description: 'pos.newSaleDesc',
    icon: ShoppingCart,
    href: '/pos',
    color: 'bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800',
  },
  {
    title: 'inventory.addProduct',
    description: 'inventory.addProductDesc',
    icon: Plus,
    href: '/inventory',
    color: 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800',
  },
  {
    title: 'reports.title',
    description: 'reports.viewAnalytics',
    icon: BarChart3,
    href: '/reports',
    color: 'bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800',
  },
];

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { profile } = useAuth();
  
  const [todaySales, setTodaySales] = useState<number>(0);
  const [totalProducts, setTotalProducts] = useState<number>(0);
  const [lowStockCount, setLowStockCount] = useState<number>(0);
  const [totalCustomers, setTotalCustomers] = useState<number>(0);
  const [pendingOrders, setPendingOrders] = useState<number>(0);
  const [lowStockProducts, setLowStockProducts] = useState<Array<{ name: string; currentStock: number; minStock: number }>>([]);
  const [recentTransactions, setRecentTransactions] = useState<Array<{ id: string; customer: string; amount: number; time: string }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setLoading(true);
        
        if (!profile?.tenant_id) {
          console.error('No tenant ID available');
          return;
        }

        // Today's sales summary
        const sales = await InvoicesAPI.getTodaySales();
        setTodaySales(sales.totalSales);

        // Products: fetch and compute counts/lists client-side
        const { data: productsData, error: prodErr } = await supabase
          .from('products')
          .select('name,current_stock,min_stock,tenant_id')
          .eq('tenant_id', profile.tenant_id);

        if (prodErr) throw prodErr;
        const allProducts = productsData || [];
        setTotalProducts(allProducts.length);

        const low = allProducts.filter((p: any) => p.current_stock <= p.min_stock);
        setLowStockCount(low.length);
        setLowStockProducts(
          low
            .sort((a: any, b: any) => a.current_stock - b.current_stock)
            .slice(0, 3)
            .map((p: any) => ({
              name: p.name,
              currentStock: p.current_stock,
              minStock: p.min_stock,
            }))
        );

        // Customers count
        const { count: customerCount, error: custErr } = await supabase
          .from('customers')
          .select('id', { count: 'exact', head: true })
          .eq('tenant_id', profile.tenant_id);
        
        if (custErr) throw custErr;
        setTotalCustomers(customerCount || 0);

        // Pending orders (not received)
        const { count: pendingOrdersCount, error: ordersErr } = await supabase
          .from('order_lists')
          .select('id', { count: 'exact', head: true })
          .eq('tenant_id', profile.tenant_id)
          .neq('status', 'received');
        
        if (ordersErr) throw ordersErr;
        setPendingOrders(pendingOrdersCount || 0);

        // Recent transactions (latest 5 invoices)
        const { data: invData, error: invErr } = await supabase
          .from('invoices')
          .select('id, customer_name, total_amount, created_at')
          .eq('tenant_id', profile.tenant_id)
          .order('created_at', { ascending: false })
          .limit(5);

        if (invErr) throw invErr;
        setRecentTransactions(
          (invData || []).map((inv: any) => ({
            id: inv.id,
            customer: inv.customer_name || t('common.unknown'),
            amount: inv.total_amount,
            time: new Date(inv.created_at).toLocaleTimeString(),
          }))
        );
      } catch (e) {
        console.error('Error loading dashboard data:', e);
      } finally {
        setLoading(false);
      }
    };

    if (profile?.tenant_id) {
      loadDashboardData();
    }
  }, [profile?.tenant_id, t]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{t('dashboard.title')}</h1>
          <p className="text-gray-600 mt-1">
            {t('dashboard.welcome')}, {profile?.name || 'User'}! {t('dashboard.overview')}
          </p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" size="sm" onClick={() => navigate('/reports')}>
            <BarChart3 className="h-4 w-4 mr-2" />
            {t('reports.title')}
          </Button>
          <Button size="sm" onClick={() => navigate('/pos')} className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800">
            <Plus className="h-4 w-4 mr-2" />
            {t('pos.newSale')}
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="hover:shadow-lg transition-shadow duration-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">{t('dashboard.totalSales')}</CardTitle>
            <div className="p-2 bg-green-100 rounded-lg">
              <DollarSign className="h-4 w-4 text-green-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{formatCurrency(todaySales)}</div>
            <div className="flex items-center text-xs text-green-600 mt-1">
              <ArrowUpRight className="h-3 w-3 mr-1" />
              +12% {t('common.fromYesterday')}
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow duration-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">{t('dashboard.totalProducts')}</CardTitle>
            <div className="p-2 bg-blue-100 rounded-lg">
              <Package className="h-4 w-4 text-blue-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{totalProducts}</div>
            <div className="flex items-center text-xs text-orange-600 mt-1">
              <AlertTriangle className="h-3 w-3 mr-1" />
              {lowStockCount} {t('inventory.lowStock')}
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow duration-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">{t('dashboard.totalCustomers')}</CardTitle>
            <div className="p-2 bg-purple-100 rounded-lg">
              <Users className="h-4 w-4 text-purple-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{totalCustomers}</div>
            <div className="flex items-center text-xs text-green-600 mt-1">
              <ArrowUpRight className="h-3 w-3 mr-1" />
              +2 {t('common.newThisWeek')}
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow duration-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">{t('dashboard.pendingOrders')}</CardTitle>
            <div className="p-2 bg-orange-100 rounded-lg">
              <TrendingUp className="h-4 w-4 text-orange-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{pendingOrders}</div>
            <div className="flex items-center text-xs text-orange-600 mt-1">
              <AlertTriangle className="h-3 w-3 mr-1" />
              {t('common.needAttention')}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Store className="h-5 w-5 text-blue-600" />
            <span>{t('dashboard.quickActions')}</span>
          </CardTitle>
          <CardDescription>{t('dashboard.quickActionsDesc')}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Button
                  key={action.title}
                  variant="outline"
                  className={`h-auto p-6 flex flex-col items-start space-y-3 ${action.color} text-white border-0 hover:shadow-lg transition-all duration-200`}
                  onClick={() => navigate(action.href)}
                >
                  <Icon className="h-8 w-8" />
                  <div className="text-left">
                    <div className="font-semibold text-lg">{t(action.title)}</div>
                    <div className="text-sm opacity-90">{t(action.description)}</div>
                  </div>
                </Button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low Stock Alert */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <AlertTriangle className="h-5 w-5 text-orange-500" />
              <span>{t('inventory.stockAlert')}</span>
              <Badge variant="destructive">{lowStockCount}</Badge>
            </CardTitle>
            <CardDescription>{t('inventory.productsNeedRestocking')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {lowStockProducts.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Package className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                  <p className="text-sm">{t('inventory.noLowStockItems')}</p>
                </div>
              ) : (
                lowStockProducts.map((product, index) => (
                  <div key={index} className="flex items-center justify-between p-4 bg-orange-50 rounded-lg border border-orange-200">
                    <div>
                      <div className="font-medium text-gray-900">{product.name}</div>
                      <div className="text-sm text-gray-600">
                        {t('inventory.current')}: {product.currentStock} | {t('inventory.min')}: {product.minStock}
                      </div>
                    </div>
                    <Button size="sm" variant="outline" className="border-orange-300 text-orange-700 hover:bg-orange-100">
                      {t('inventory.orderNow')}
                    </Button>
                  </div>
                ))
              )}
            </div>
            {lowStockProducts.length > 0 && (
              <Button variant="outline" className="w-full mt-4">
                {t('inventory.viewAllLowStockItems')}
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Recent Transactions */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <BarChart3 className="h-5 w-5 text-blue-500" />
              <span>{t('dashboard.recentTransactions')}</span>
            </CardTitle>
            <CardDescription>{t('dashboard.latestSalesToday')}</CardDescription>
          </CardHeader>
          <CardContent>
            {recentTransactions.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <ShoppingCart className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                <div className="text-sm mb-2">{t('dashboard.noTransactionsYet')}</div>
                <div className="text-xs text-gray-400 mb-4">{t('dashboard.createFirstSale')}</div>
                <Button size="sm" onClick={() => navigate('/pos')} className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800">
                  {t('invoices.createInvoice')}
                </Button>
              </div>
            ) : (
              <>
                <div className="space-y-3">
                  {recentTransactions.map((transaction) => (
                    <div key={transaction.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                      <div>
                        <div className="font-medium text-gray-900">{transaction.id}</div>
                        <div className="text-sm text-gray-600">{transaction.customer}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium text-gray-900">{formatCurrency(transaction.amount)}</div>
                        <div className="text-sm text-gray-600">{transaction.time}</div>
                      </div>
                    </div>
                  ))}
                </div>
                <Button variant="outline" className="w-full mt-4">
                  {t('dashboard.viewAllTransactions')}
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};