import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { OrdersAPI } from '@/lib/api/orders';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

export const useOrderLists = () => {
  const { profile } = useAuth();
  
  return useQuery({
    queryKey: ['order-lists', profile?.tenant_id],
    queryFn: () => OrdersAPI.getOrderLists(profile?.tenant_id),
    enabled: !!profile?.tenant_id,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
};

export const useOrderList = (id: string) => {
  return useQuery({
    queryKey: ['order-list', id],
    queryFn: () => OrdersAPI.getOrderList(id),
    enabled: !!id,
  });
};

export const useOrderListStats = () => {
  return useQuery({
    queryKey: ['order-lists', 'stats'],
    queryFn: OrdersAPI.getOrderListStats,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useCreateOrderList = () => {
  const queryClient = useQueryClient();
  const { profile } = useAuth();

  return useMutation({
    mutationFn: ({
      supplierId,
      supplierName,
      items,
      notes,
    }: {
      supplierId: string;
      supplierName: string;
      items: Array<{
        product_id: string;
        product_name: string;
        product_sku: string;
        quantity: number;
        expected_rate?: number;
      }>;
      notes?: string;
    }) => OrdersAPI.createOrderList(supplierId, supplierName, items, notes, profile?.tenant_id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order-lists'] });
      queryClient.invalidateQueries({ queryKey: ['order-lists', 'stats'] });
      toast.success('Order list created successfully');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to create order list');
    },
  });
};

export const useUpdateOrderListStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: 'draft' | 'sent' | 'confirmed' | 'received';
    }) => OrdersAPI.updateOrderListStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order-lists'] });
      queryClient.invalidateQueries({ queryKey: ['order-lists', 'stats'] });
      toast.success('Order status updated');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update order status');
    },
  });
};

export const useReceiveOrderList = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      orderListId,
      receivedItems,
    }: {
      orderListId: string;
      receivedItems: Array<{
        product_id: string;
        quantity: number;
        unit_cost: number;
        tax_amount: number;
      }>;
    }) => OrdersAPI.receiveOrderList(orderListId, receivedItems),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order-lists'] });
      queryClient.invalidateQueries({ queryKey: ['purchases'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success('Order received successfully');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to receive order');
    },
  });
};

export const usePurchases = (fromDate?: string, toDate?: string) => {
  return useQuery({
    queryKey: ['purchases', fromDate, toDate],
    queryFn: () => OrdersAPI.getPurchases(fromDate, toDate),
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
};

export const usePurchase = (id: string) => {
  return useQuery({
    queryKey: ['purchase', id],
    queryFn: () => OrdersAPI.getPurchase(id),
    enabled: !!id,
  });
};

export const useUpdatePurchasePaymentStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: 'paid' | 'pending' | 'partial';
    }) => OrdersAPI.updatePurchasePaymentStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchases'] });
      toast.success('Payment status updated');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update payment status');
    },
  });
};
