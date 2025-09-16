import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ProductsAPI } from '@/lib/api/products';
import { Product, ProductFormData } from '@/lib/types';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

export const useProducts = () => {
  const { profile } = useAuth();
  
  return useQuery({
    queryKey: ['products', profile?.tenant_id],
    queryFn: () => ProductsAPI.getProducts(profile?.tenant_id),
    enabled: !!profile?.tenant_id,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useProduct = (id: string) => {
  const { profile } = useAuth();
  
  return useQuery({
    queryKey: ['product', id, profile?.tenant_id],
    queryFn: () => ProductsAPI.getProduct(id, profile?.tenant_id),
    enabled: !!id && !!profile?.tenant_id,
  });
};

export const useLowStockProducts = () => {
  const { profile } = useAuth();
  
  return useQuery({
    queryKey: ['products', 'low-stock', profile?.tenant_id],
    queryFn: () => ProductsAPI.getLowStockProducts(profile?.tenant_id),
    enabled: !!profile?.tenant_id,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
};

export const useSearchProducts = (query: string) => {
  const { profile } = useAuth();
  
  return useQuery({
    queryKey: ['products', 'search', query, profile?.tenant_id],
    queryFn: () => ProductsAPI.searchProducts(query, profile?.tenant_id),
    enabled: query.length > 2 && !!profile?.tenant_id,
    staleTime: 1000 * 60 * 1, // 1 minute
  });
};

export const useCreateProduct = () => {
  const queryClient = useQueryClient();
  const { profile } = useAuth();

  return useMutation({
    mutationFn: (data: ProductFormData) => ProductsAPI.createProduct(data, profile?.tenant_id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success('Product created successfully');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to create product');
    },
  });
};

export const useUpdateProduct = () => {
  const queryClient = useQueryClient();
  const { profile } = useAuth();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<ProductFormData> }) =>
      ProductsAPI.updateProduct(id, data, profile?.tenant_id),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['product', id] });
      toast.success('Product updated successfully');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update product');
    },
  });
};

export const useDeleteProduct = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => ProductsAPI.deleteProduct(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success('Product deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to delete product');
    },
  });
};

export const useUpdateStock = () => {
  const queryClient = useQueryClient();
  const { profile } = useAuth();

  return useMutation({
    mutationFn: ({
      productId,
      quantity,
      transactionType,
      rate,
      referenceId,
      referenceType,
      notes,
    }: {
      productId: string;
      quantity: number;
      transactionType: 'sale' | 'purchase' | 'adjustment' | 'return' | 'opening';
      rate?: number;
      referenceId?: string;
      referenceType?: string;
      notes?: string;
    }) =>
      ProductsAPI.updateStock(
        productId,
        quantity,
        transactionType,
        rate,
        referenceId,
        referenceType,
        notes,
        profile?.tenant_id
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success('Stock updated successfully');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update stock');
    },
  });
};

export const useProductCategories = () => {
  const { profile } = useAuth();
  
  return useQuery({
    queryKey: ['products', 'categories', profile?.tenant_id],
    queryFn: () => ProductsAPI.getCategories(profile?.tenant_id),
    enabled: !!profile?.tenant_id,
    staleTime: 1000 * 60 * 10, // 10 minutes
  });
};