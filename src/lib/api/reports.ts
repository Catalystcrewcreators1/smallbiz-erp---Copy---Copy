import { supabase } from './supabase';
import { formatCurrency } from '@/lib/utils/money';

export class ReportsAPI {
  /**
   * Get sales summary for date range
   */
  static async getSalesSummary(fromDate: string, toDate: string): Promise<{
    totalSales: number;
    totalInvoices: number;
    totalTax: number;
    totalDiscount: number;
    averageBillValue: number;
    dailySales: Array<{ date: string; sales: number; invoices: number }>;
  }> {
    // Get overall summary
    const { data: summaryData, error: summaryError } = await supabase
      .from('invoices')
      .select('total_amount, tax_amount, discount_amount, date')
      .gte('date', fromDate)
      .lte('date', toDate)
      .eq('payment_status', 'paid');

    if (summaryError) throw summaryError;

    const totalSales = summaryData?.reduce((sum, inv) => sum + inv.total_amount, 0) || 0;
    const totalTax = summaryData?.reduce((sum, inv) => sum + inv.tax_amount, 0) || 0;
    const totalDiscount = summaryData?.reduce((sum, inv) => sum + inv.discount_amount, 0) || 0;
    const totalInvoices = summaryData?.length || 0;
    const averageBillValue = totalInvoices > 0 ? totalSales / totalInvoices : 0;

    // Get daily sales
    const dailySalesMap = new Map<string, { sales: number; invoices: number }>();
    
    summaryData?.forEach(invoice => {
      const date = invoice.date;
      if (!dailySalesMap.has(date)) {
        dailySalesMap.set(date, { sales: 0, invoices: 0 });
      }
      const dayData = dailySalesMap.get(date)!;
      dayData.sales += invoice.total_amount;
      dayData.invoices += 1;
    });

    const dailySales = Array.from(dailySalesMap.entries())
      .map(([date, data]) => ({ date, ...data }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return {
      totalSales,
      totalInvoices,
      totalTax,
      totalDiscount,
      averageBillValue,
      dailySales
    };
  }

  /**
   * Get top selling products
   */
  static async getTopSellingProducts(
    fromDate: string,
    toDate: string,
    limit: number = 10
  ): Promise<Array<{
    product_id: string;
    product_name: string;
    product_sku: string;
    total_quantity: number;
    total_amount: number;
    unit_price: number;
  }>> {
    const { data, error } = await supabase
      .from('invoice_items')
      .select(`
        product_id,
        product_name,
        product_sku,
        quantity,
        total_amount,
        unit_price,
        invoice_id,
        invoices!inner(date, payment_status)
      `)
      .eq('invoices.payment_status', 'paid')
      .gte('invoices.date', fromDate)
      .lte('invoices.date', toDate);

    if (error) throw error;

    // Group by product and calculate totals
    const productTotals = new Map<string, {
      product_id: string;
      product_name: string;
      product_sku: string;
      total_quantity: number;
      total_amount: number;
      unit_price: number;
    }>();
    
    data?.forEach(item => {
      const key = item.product_id;
      if (!productTotals.has(key)) {
        productTotals.set(key, {
          product_id: item.product_id,
          product_name: item.product_name,
          product_sku: item.product_sku,
          total_quantity: 0,
          total_amount: 0,
          unit_price: item.unit_price
        });
      }
      
      const product = productTotals.get(key)!;
      product.total_quantity += item.quantity;
      product.total_amount += item.total_amount;
    });

    return Array.from(productTotals.values())
      .sort((a, b) => b.total_quantity - a.total_quantity)
      .slice(0, limit);
  }

  /**
   * Get slow moving products
   */
  static async getSlowMovingProducts(
    fromDate: string,
    toDate: string,
    limit: number = 10
  ): Promise<Array<{
    product_id: string;
    product_name: string;
    product_sku: string;
    current_stock: number;
    total_quantity_sold: number;
    days_since_last_sale: number;
  }>> {
    // Get products with sales in the period
    const { data: salesData, error: salesError } = await supabase
      .from('invoice_items')
      .select(`
        product_id,
        product_name,
        product_sku,
        quantity,
        invoice_id,
        invoices!inner(date, payment_status)
      `)
      .eq('invoices.payment_status', 'paid')
      .gte('invoices.date', fromDate)
      .lte('invoices.date', toDate);

    if (salesError) throw salesError;

    // Get current stock for all products
    const { data: productsData, error: productsError } = await supabase
      .from('products')
      .select('id, name, sku, current_stock')
      .eq('is_active', true);

    if (productsError) throw productsError;

    // Group sales by product
    const productSales = new Map<string, {
      product_id: string;
      product_name: string;
      product_sku: string;
      total_quantity_sold: number;
      last_sale_date: string;
    }>();

    salesData?.forEach(item => {
      const key = item.product_id;
      if (!productSales.has(key)) {
        productSales.set(key, {
          product_id: item.product_id,
          product_name: item.product_name,
          product_sku: item.product_sku,
          total_quantity_sold: 0,
          last_sale_date: item.invoices.date
        });
      }
      
      const product = productSales.get(key)!;
      product.total_quantity_sold += item.quantity;
      if (item.invoices.date > product.last_sale_date) {
        product.last_sale_date = item.invoices.date;
      }
    });

    // Calculate slow moving products
    const slowMovingProducts = productsData?.map(product => {
      const sales = productSales.get(product.id);
      const total_quantity_sold = sales?.total_quantity_sold || 0;
      const last_sale_date = sales?.last_sale_date || fromDate;
      const days_since_last_sale = Math.floor(
        (new Date().getTime() - new Date(last_sale_date).getTime()) / (1000 * 60 * 60 * 24)
      );

      return {
        product_id: product.id,
        product_name: product.name,
        product_sku: product.sku,
        current_stock: product.current_stock,
        total_quantity_sold,
        days_since_last_sale
      };
    }).filter(product => product.current_stock > 0 && product.total_quantity_sold < 10) // Low sales threshold
      .sort((a, b) => b.days_since_last_sale - a.days_since_last_sale)
      .slice(0, limit);

    return slowMovingProducts || [];
  }

  /**
   * Get stock valuation report
   */
  static async getStockValuation(): Promise<{
    totalValue: number;
    totalProducts: number;
    products: Array<{
      product_id: string;
      product_name: string;
      product_sku: string;
      current_stock: number;
      cost_price: number;
      total_value: number;
    }>;
  }> {
    const { data, error } = await supabase
      .from('products')
      .select('id, name, sku, current_stock, cost_price')
      .eq('is_active', true)
      .gt('current_stock', 0);

    if (error) throw error;

    const products = data?.map(product => ({
      product_id: product.id,
      product_name: product.name,
      product_sku: product.sku,
      current_stock: product.current_stock,
      cost_price: product.cost_price,
      total_value: product.current_stock * product.cost_price
    })) || [];

    const totalValue = products.reduce((sum, product) => sum + product.total_value, 0);
    const totalProducts = products.length;

    return {
      totalValue,
      totalProducts,
      products: products.sort((a, b) => b.total_value - a.total_value)
    };
  }

  /**
   * Get P&L report
   */
  static async getProfitLossReport(fromDate: string, toDate: string): Promise<{
    revenue: number;
    costOfGoodsSold: number;
    grossProfit: number;
    expenses: number;
    netProfit: number;
    grossProfitMargin: number;
    netProfitMargin: number;
  }> {
    // Get sales revenue
    const { data: salesData, error: salesError } = await supabase
      .from('invoices')
      .select('subtotal, discount_amount')
      .gte('date', fromDate)
      .lte('date', toDate)
      .eq('payment_status', 'paid');

    if (salesError) throw salesError;

    const revenue = salesData?.reduce((sum, inv) => sum + inv.subtotal - inv.discount_amount, 0) || 0;

    // Get cost of goods sold (simplified - using average cost)
    const { data: cogsData, error: cogsError } = await supabase
      .from('invoice_items')
      .select(`
        quantity,
        invoice_id,
        invoices!inner(date, payment_status)
      `)
      .eq('invoices.payment_status', 'paid')
      .gte('invoices.date', fromDate)
      .lte('invoices.date', toDate);

    if (cogsError) throw cogsError;

    // For simplicity, we'll use a rough estimate of COGS (60% of revenue)
    // In a real implementation, you'd calculate actual cost based on inventory valuation
    const costOfGoodsSold = Math.round(revenue * 0.6);

    // Get expenses (from cashbook entries)
    const { data: expensesData, error: expensesError } = await supabase
      .from('cashbook_entries')
      .select('amount')
      .eq('transaction_type', 'expense')
      .gte('date', fromDate)
      .lte('date', toDate);

    if (expensesError) throw expensesError;

    const expenses = expensesData?.reduce((sum, exp) => sum + exp.amount, 0) || 0;

    const grossProfit = revenue - costOfGoodsSold;
    const netProfit = grossProfit - expenses;
    const grossProfitMargin = revenue > 0 ? (grossProfit / revenue) * 100 : 0;
    const netProfitMargin = revenue > 0 ? (netProfit / revenue) * 100 : 0;

    return {
      revenue,
      costOfGoodsSold,
      grossProfit,
      expenses,
      netProfit,
      grossProfitMargin,
      netProfitMargin
    };
  }

  /**
   * Get GST summary report
   */
  static async getGSTSummary(fromDate: string, toDate: string): Promise<{
    totalTaxableAmount: number;
    totalTaxAmount: number;
    gstBreakdown: Array<{
      gst_rate: number;
      taxable_amount: number;
      tax_amount: number;
    }>;
  }> {
    const { data, error } = await supabase
      .from('invoice_items')
      .select(`
        unit_price,
        quantity,
        discount_amount,
        tax_amount,
        invoice_id,
        invoices!inner(date, payment_status)
      `)
      .eq('invoices.payment_status', 'paid')
      .gte('invoices.date', fromDate)
      .lte('invoices.date', toDate);

    if (error) throw error;

    const gstBreakdown = new Map<number, { taxable_amount: number; tax_amount: number }>();

    data?.forEach(item => {
      const taxableAmount = (item.unit_price * item.quantity) - item.discount_amount;
      const gstRate = item.tax_amount > 0 ? Math.round((item.tax_amount / taxableAmount) * 100) : 0;
      
      if (!gstBreakdown.has(gstRate)) {
        gstBreakdown.set(gstRate, { taxable_amount: 0, tax_amount: 0 });
      }
      
      const breakdown = gstBreakdown.get(gstRate)!;
      breakdown.taxable_amount += taxableAmount;
      breakdown.tax_amount += item.tax_amount;
    });

    const totalTaxableAmount = Array.from(gstBreakdown.values())
      .reduce((sum, breakdown) => sum + breakdown.taxable_amount, 0);
    const totalTaxAmount = Array.from(gstBreakdown.values())
      .reduce((sum, breakdown) => sum + breakdown.tax_amount, 0);

    return {
      totalTaxableAmount,
      totalTaxAmount,
      gstBreakdown: Array.from(gstBreakdown.entries())
        .map(([gst_rate, data]) => ({ gst_rate, ...data }))
        .sort((a, b) => a.gst_rate - b.gst_rate)
    };
  }

  /**
   * Get customer analysis report
   */
  static async getCustomerAnalysis(fromDate: string, toDate: string): Promise<{
    totalCustomers: number;
    activeCustomers: number;
    topCustomers: Array<{
      customer_id: string;
      customer_name: string;
      total_purchases: number;
      total_amount: number;
      invoice_count: number;
    }>;
  }> {
    // Get customer stats
    const { data: customerStats, error: customerStatsError } = await supabase
      .from('customers')
      .select('id, name, is_active');

    if (customerStatsError) throw customerStatsError;

    const totalCustomers = customerStats?.length || 0;
    const activeCustomers = customerStats?.filter(c => c.is_active).length || 0;

    // Get top customers by sales
    const { data: topCustomersData, error: topCustomersError } = await supabase
      .from('invoices')
      .select(`
        customer_id,
        customer_name,
        total_amount,
        invoices!inner(date, payment_status)
      `)
      .eq('payment_status', 'paid')
      .gte('date', fromDate)
      .lte('date', toDate)
      .not('customer_id', 'is', null);

    if (topCustomersError) throw topCustomersError;

    const customerTotals = new Map<string, {
      customer_id: string;
      customer_name: string;
      total_purchases: number;
      total_amount: number;
      invoice_count: number;
    }>();

    topCustomersData?.forEach(invoice => {
      const key = invoice.customer_id;
      if (!customerTotals.has(key)) {
        customerTotals.set(key, {
          customer_id: invoice.customer_id,
          customer_name: invoice.customer_name || 'Unknown',
          total_purchases: 0,
          total_amount: 0,
          invoice_count: 0
        });
      }
      
      const customer = customerTotals.get(key)!;
      customer.total_purchases += invoice.total_amount;
      customer.total_amount += invoice.total_amount;
      customer.invoice_count += 1;
    });

    const topCustomers = Array.from(customerTotals.values())
      .sort((a, b) => b.total_amount - a.total_amount)
      .slice(0, 10);

    return {
      totalCustomers,
      activeCustomers,
      topCustomers
    };
  }

  /**
   * Export report to CSV
   */
  static async exportReportToCSV(
    reportType: 'sales' | 'products' | 'customers' | 'gst',
    fromDate: string,
    toDate: string
  ): Promise<string> {
    switch (reportType) {
      case 'sales':
        const salesSummary = await this.getSalesSummary(fromDate, toDate);
        return this.formatSalesReportCSV(salesSummary);
      
      case 'products':
        const topProducts = await this.getTopSellingProducts(fromDate, toDate);
        return this.formatProductsReportCSV(topProducts);
      
      case 'customers':
        const customerAnalysis = await this.getCustomerAnalysis(fromDate, toDate);
        return this.formatCustomersReportCSV(customerAnalysis);
      
      case 'gst':
        const gstSummary = await this.getGSTSummary(fromDate, toDate);
        return this.formatGSTReportCSV(gstSummary);
      
      default:
        throw new Error('Invalid report type');
    }
  }

  private static formatSalesReportCSV(data: any): string {
    const headers = ['Date', 'Sales', 'Invoices'];
    const csvRows = [
      headers.join(','),
      ...data.dailySales.map((day: any) => [
        day.date,
        day.sales / 100, // Convert paise to rupees
        day.invoices
      ].join(','))
    ];
    return csvRows.join('\n');
  }

  private static formatProductsReportCSV(data: any[]): string {
    const headers = ['Product Name', 'SKU', 'Quantity Sold', 'Total Amount'];
    const csvRows = [
      headers.join(','),
      ...data.map(product => [
        `"${product.product_name}"`,
        product.product_sku,
        product.total_quantity,
        product.total_amount / 100 // Convert paise to rupees
      ].join(','))
    ];
    return csvRows.join('\n');
  }

  private static formatCustomersReportCSV(data: any): string {
    const headers = ['Customer Name', 'Total Purchases', 'Invoice Count'];
    const csvRows = [
      headers.join(','),
      ...data.topCustomers.map((customer: any) => [
        `"${customer.customer_name}"`,
        customer.total_amount / 100, // Convert paise to rupees
        customer.invoice_count
      ].join(','))
    ];
    return csvRows.join('\n');
  }

  private static formatGSTReportCSV(data: any): string {
    const headers = ['GST Rate (%)', 'Taxable Amount', 'Tax Amount'];
    const csvRows = [
      headers.join(','),
      ...data.gstBreakdown.map((breakdown: any) => [
        breakdown.gst_rate,
        breakdown.taxable_amount / 100, // Convert paise to rupees
        breakdown.tax_amount / 100
      ].join(','))
    ];
    return csvRows.join('\n');
  }
}
