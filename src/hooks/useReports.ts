import { useQuery } from '@tanstack/react-query';
import { ReportsAPI } from '@/lib/api/reports';

export const useSalesSummary = (fromDate: string, toDate: string) => {
  return useQuery({
    queryKey: ['reports', 'sales-summary', fromDate, toDate],
    queryFn: () => ReportsAPI.getSalesSummary(fromDate, toDate),
    enabled: !!fromDate && !!toDate,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useTopSellingProducts = (fromDate: string, toDate: string, limit: number = 10) => {
  return useQuery({
    queryKey: ['reports', 'top-products', fromDate, toDate, limit],
    queryFn: () => ReportsAPI.getTopSellingProducts(fromDate, toDate, limit),
    enabled: !!fromDate && !!toDate,
    staleTime: 1000 * 60 * 10, // 10 minutes
  });
};

export const useSlowMovingProducts = (fromDate: string, toDate: string, limit: number = 10) => {
  return useQuery({
    queryKey: ['reports', 'slow-products', fromDate, toDate, limit],
    queryFn: () => ReportsAPI.getSlowMovingProducts(fromDate, toDate, limit),
    enabled: !!fromDate && !!toDate,
    staleTime: 1000 * 60 * 10, // 10 minutes
  });
};

export const useStockValuation = () => {
  return useQuery({
    queryKey: ['reports', 'stock-valuation'],
    queryFn: ReportsAPI.getStockValuation,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useProfitLossReport = (fromDate: string, toDate: string) => {
  return useQuery({
    queryKey: ['reports', 'profit-loss', fromDate, toDate],
    queryFn: () => ReportsAPI.getProfitLossReport(fromDate, toDate),
    enabled: !!fromDate && !!toDate,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useGSTSummary = (fromDate: string, toDate: string) => {
  return useQuery({
    queryKey: ['reports', 'gst-summary', fromDate, toDate],
    queryFn: () => ReportsAPI.getGSTSummary(fromDate, toDate),
    enabled: !!fromDate && !!toDate,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useCustomerAnalysis = (fromDate: string, toDate: string) => {
  return useQuery({
    queryKey: ['reports', 'customer-analysis', fromDate, toDate],
    queryFn: () => ReportsAPI.getCustomerAnalysis(fromDate, toDate),
    enabled: !!fromDate && !!toDate,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};
