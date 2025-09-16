import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CustomersAPI } from '@/lib/api/customers';
import { Customer } from '@/lib/types';
import { toast } from 'sonner';

export const useCustomers = () => {
  return useQuery({
    queryKey: ['customers'],
    queryFn: CustomersAPI.getCustomers,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useCustomer = (id: string) => {
  return useQuery({
    queryKey: ['customer', id],
    queryFn: () => CustomersAPI.getCustomer(id),
    enabled: !!id,
  });
};

export const useSearchCustomers = (query: string) => {
  return useQuery({
    queryKey: ['customers', 'search', query],
    queryFn: () => CustomersAPI.searchCustomers(query),
    enabled: query.length > 2,
    staleTime: 1000 * 60 * 1, // 1 minute
  });
};

export const useCreateCustomer = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Omit<Customer, 'id' | 'created_at' | 'updated_at'>) =>
      CustomersAPI.createCustomer(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      toast.success('Customer created successfully');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to create customer');
    },
  });
};

export const useUpdateCustomer = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Customer> }) =>
      CustomersAPI.updateCustomer(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['customer', id] });
      toast.success('Customer updated successfully');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update customer');
    },
  });
};

export const useDeleteCustomer = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => CustomersAPI.deleteCustomer(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      toast.success('Customer deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to delete customer');
    },
  });
};

export const useCustomerStats = () => {
  return useQuery({
    queryKey: ['customers', 'stats'],
    queryFn: CustomersAPI.getCustomerStats,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useCustomersWithBalance = () => {
  return useQuery({
    queryKey: ['customers', 'with-balance'],
    queryFn: CustomersAPI.getCustomersWithBalance,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
};
