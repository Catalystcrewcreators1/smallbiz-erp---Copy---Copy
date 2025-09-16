import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { AppLayout } from '@/components/layout/AppLayout';
import { AuthPage } from '@/pages/AuthPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { POSPage } from '@/pages/POSPage';
import { InventoryPage } from '@/pages/InventoryPage';
import { OrdersPage } from '@/pages/OrdersPage';
import { LedgerPage } from '@/pages/LedgerPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { InvoicesPage } from '@/pages/InvoicesPage';
import { CustomersPage } from '@/pages/CustomersPage';
import { SuppliersPage } from '@/pages/SuppliersPage';
import { TasksPage } from '@/pages/TasksPage';
import { NotesPage } from '@/pages/NotesPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { initializeOfflineSupport } from '@/lib/utils/offline';

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 3,
    },
  },
});

// Initialize offline support
initializeOfflineSupport();

function App() {
  const RequireAuth = ({ children }: { children: JSX.Element }) => {
    const { user, loading } = useAuth();

    if (loading) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600 font-medium">Loading...</p>
          </div>
        </div>
      );
    }

    if (!user) {
      return <Navigate to="/auth" replace />;
    }

    return children;
  };

  // React Router Data Router with v7 future flags to silence warnings
  const router = createBrowserRouter([
    { path: '/auth', element: <AuthPage /> },
    {
      path: '/',
      element: (
        <RequireAuth>
          <AppLayout />
        </RequireAuth>
      ),
      children: [
        { index: true, element: <Navigate to="/dashboard" replace /> },
        { path: 'dashboard', element: <DashboardPage /> },
        { path: 'pos', element: <POSPage /> },
        { path: 'inventory', element: <InventoryPage /> },
        { path: 'orders', element: <OrdersPage /> },
        { path: 'ledger', element: <LedgerPage /> },
        { path: 'reports', element: <ReportsPage /> },
        { path: 'invoices', element: <InvoicesPage /> },
        { path: 'customers', element: <CustomersPage /> },
        { path: 'suppliers', element: <SuppliersPage /> },
        { path: 'tasks', element: <TasksPage /> },
        { path: 'notes', element: <NotesPage /> },
        { path: 'settings', element: <SettingsPage /> },
      ],
    },
    { path: '*', element: <Navigate to="/dashboard" replace /> },
  ]);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
          <Toaster position="top-right" />
          <RouterProvider
            router={router}
            future={{ v7_startTransition: true }}
          />
        </div>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;