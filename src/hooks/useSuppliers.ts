import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { SuppliersAPI } from '@/lib/api/suppliers';
import { Supplier } from '@/lib/types';
import { toast } from 'sonner';

export const useSuppliers = () => {
  return useQuery({
    queryKey: ['suppliers'],
    queryFn: SuppliersAPI.getSuppliers,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useSupplier = (id: string) => {
  return useQuery({
    queryKey: ['supplier', id],
    queryFn: () => SuppliersAPI.getSupplier(id),
    enabled: !!id,
  });
};

export const useSearchSuppliers = (query: string) => {
  return useQuery({
    queryKey: ['suppliers', 'search', query],
    queryFn: () => SuppliersAPI.searchSuppliers(query),
    enabled: query.length > 2,
    staleTime: 1000 * 60 * 1, // 1 minute
  });
};

export const useCreateSupplier = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Omit<Supplier, 'id' | 'created_at' | 'updated_at'>) =>
      SuppliersAPI.createSupplier(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      toast.success('Supplier created successfully');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to create supplier');
    },
  });
};

export const useUpdateSupplier = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Supplier> }) =>
      SuppliersAPI.updateSupplier(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      queryClient.invalidateQueries({ queryKey: ['supplier', id] });
      toast.success('Supplier updated successfully');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update supplier');
    },
  });
};

export const useDeleteSupplier = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => SuppliersAPI.deleteSupplier(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      toast.success('Supplier deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to delete supplier');
    },
  });
};

export const useSupplierStats = () => {
  return useQuery({
    queryKey: ['suppliers', 'stats'],
    queryFn: SuppliersAPI.getSupplierStats,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};
