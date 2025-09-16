import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { InvoicesAPI } from '@/lib/api/invoices';
import { InvoiceFormData } from '@/lib/types';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

export const useInvoices = (fromDate?: string, toDate?: string) => {
  const { profile } = useAuth();
  
  return useQuery({
    queryKey: ['invoices', fromDate, toDate, profile?.tenant_id],
    queryFn: () => InvoicesAPI.getInvoices(fromDate, toDate, profile?.tenant_id),
    enabled: !!profile?.tenant_id,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
};

export const useInvoice = (id: string) => {
  const { profile } = useAuth();
  
  return useQuery({
    queryKey: ['invoice', id, profile?.tenant_id],
    queryFn: () => InvoicesAPI.getInvoice(id, profile?.tenant_id),
    enabled: !!id && !!profile?.tenant_id,
  });
};

export const useTodaySales = () => {
  const { profile } = useAuth();
  
  return useQuery({
    queryKey: ['sales', 'today', profile?.tenant_id],
    queryFn: () => InvoicesAPI.getTodaySales(profile?.tenant_id),
    enabled: !!profile?.tenant_id,
    staleTime: 1000 * 60 * 1, // 1 minute
    refetchInterval: 1000 * 60 * 5, // Refetch every 5 minutes
  });
};

export const useSalesSummary = (fromDate: string, toDate: string) => {
  const { profile } = useAuth();
  
  return useQuery({
    queryKey: ['sales', 'summary', fromDate, toDate, profile?.tenant_id],
    queryFn: () => InvoicesAPI.getSalesSummary(fromDate, toDate, profile?.tenant_id),
    enabled: !!fromDate && !!toDate && !!profile?.tenant_id,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useTopSellingProducts = (limit: number = 10) => {
  const { profile } = useAuth();
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const today = new Date().toISOString().split('T')[0];

  return useQuery({
    queryKey: ['products', 'top-selling', limit, profile?.tenant_id],
    queryFn: () => InvoicesAPI.getTopSellingProducts(limit, profile?.tenant_id),
    enabled: !!profile?.tenant_id,
    staleTime: 1000 * 60 * 10, // 10 minutes
  });
};

export const useCreateInvoice = () => {
  const queryClient = useQueryClient();
  const { profile } = useAuth();

  return useMutation({
    mutationFn: (data: InvoiceFormData) => InvoicesAPI.createInvoice(data, profile?.tenant_id, profile?.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success('Invoice created successfully');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to create invoice');
    },
  });
};

export const useUpdatePaymentStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      status,
      method,
    }: {
      id: string;
      status: 'paid' | 'partial' | 'pending' | 'credit';
      method?: 'cash' | 'upi' | 'card' | 'bank';
    }) => InvoicesAPI.updatePaymentStatus(id, status, method),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      toast.success('Payment status updated');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update payment status');
    },
  });
};

export const useProcessReturn = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      invoiceId,
      items,
    }: {
      invoiceId: string;
      items: Array<{ product_id: string; quantity: number; reason: string }>;
    }) => InvoicesAPI.processReturn(invoiceId, items),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success('Return processed successfully');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to process return');
    },
  });
};