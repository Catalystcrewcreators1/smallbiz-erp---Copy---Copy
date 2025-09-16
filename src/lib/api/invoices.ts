import { supabase } from './supabase';
import { Invoice, InvoiceItem, InvoiceFormData } from '@/lib/types';
import { calculateInvoiceTotals, calculateLineItemTotal } from '@/lib/utils/money';

export class InvoicesAPI {
  /**
   * Get all invoices for the current tenant
   */
  static async getInvoices(fromDate?: string, toDate?: string, tenantId?: string): Promise<Invoice[]> {
    if (!tenantId) return [];
    
    let query = supabase
      .from('invoices')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false });

    if (fromDate) {
      query = query.gte('date', fromDate);
    }
    if (toDate) {
      query = query.lte('date', toDate);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }

  /**
   * Get invoice by ID with items
   */
  static async getInvoice(id: string, tenantId?: string): Promise<{ invoice: Invoice; items: InvoiceItem[] } | null> {
    if (!tenantId) return null;
    
    const { data: invoice, error: invoiceError } = await supabase
      .from('invoices')
      .select('*')
      .eq('id', id)
      .eq('tenant_id', tenantId)
      .single();

    if (invoiceError) throw invoiceError;

    const { data: items, error: itemsError } = await supabase
      .from('invoice_items')
      .select('*')
      .eq('invoice_id', id);

    if (itemsError) throw itemsError;

    return { invoice, items: items || [] };
  }

  /**
   * Create a new invoice
   */
  static async createInvoice(data: InvoiceFormData, tenantId?: string, profileId?: string): Promise<Invoice> {
    if (!tenantId || !profileId) throw new Error('Missing tenant or profile ID');

    // Calculate totals by getting product GST rates
    const itemsWithGst = await Promise.all(data.items.map(async (item) => {
      const { data: product } = await supabase
        .from('products')
        .select('gst_rate')
        .eq('id', item.product_id)
        .single();
      
      return {
        quantity: item.quantity,
        unitPrice: item.unit_price,
        discountPercentage: item.discount_percentage,
        gstRate: product?.gst_rate || 0,
      };
    }));
    
    const totals = calculateInvoiceTotals(itemsWithGst);
    
    const invoiceData = {
      tenant_id: tenantId,
      invoice_number: `INV-${Date.now()}`,
      customer_id: data.customer_id || null,
      customer_name: data.customer_name || null,
      customer_phone: data.customer_phone || null,
      date: new Date().toISOString().split('T')[0],
      subtotal: totals.subtotal,
      discount_amount: data.discount_amount,
      discount_percentage: data.discount_percentage,
      tax_amount: totals.totalTax,
      total_amount: totals.total,
      payment_status: 'pending' as const,
      payment_method: data.payment_method || null,
      notes: data.notes || null,
      created_by: profileId,
    };

    const { data: invoice, error: invoiceError } = await supabase
      .from('invoices')
      .insert(invoiceData)
      .select()
      .single();

    if (invoiceError) throw invoiceError;

    // Insert invoice items - we need to get product details and calculate totals
    const items = await Promise.all(data.items.map(async (item) => {
      // Get product details
      const { data: product } = await supabase
        .from('products')
        .select('name, sku, gst_rate')
        .eq('id', item.product_id)
        .single();

      // Calculate line item totals
      const lineTotal = calculateLineItemTotal(
        item.quantity,
        item.unit_price,
        item.discount_percentage,
        product?.gst_rate || 0
      );

      return {
        invoice_id: invoice.id,
        product_id: item.product_id,
        product_name: product?.name || '',
        product_sku: product?.sku || '',
        quantity: item.quantity,
        unit_price: item.unit_price,
        discount_amount: lineTotal.discountAmount,
        discount_percentage: item.discount_percentage,
        tax_amount: lineTotal.taxAmount,
        total_amount: lineTotal.total,
      };
    }));

    const { error: itemsError } = await supabase
      .from('invoice_items')
      .insert(items);

    if (itemsError) throw itemsError;

    return invoice;
  }

  /**
   * Update payment status
   */
  static async updatePaymentStatus(
    id: string, 
    status: 'paid' | 'partial' | 'pending' | 'credit',
    method?: 'cash' | 'upi' | 'card' | 'bank'
  ): Promise<void> {
    const updateData: any = { payment_status: status };
    if (method) updateData.payment_method = method;

    const { error } = await supabase
      .from('invoices')
      .update(updateData)
      .eq('id', id);

    if (error) throw error;
  }

  /**
   * Process return
   */
  static async processReturn(
    _invoiceId: string, 
    _items: Array<{ product_id: string; quantity: number; reason: string }>
  ): Promise<void> {
    // This would need to be implemented based on your business logic
    // For now, just throw an error indicating it's not implemented
    throw new Error('Return processing not implemented yet');
  }

  /**
   * Get today's sales summary
   */
  static async getTodaySales(tenantId?: string): Promise<{ totalSales: number; totalInvoices: number }> {
    if (!tenantId) return { totalSales: 0, totalInvoices: 0 };

    const today = new Date().toISOString().split('T')[0];
    
    const { data, error } = await supabase
      .from('invoices')
      .select('total_amount')
      .eq('tenant_id', tenantId)
      .eq('date', today);

    if (error) throw error;

    const totalSales = data?.reduce((sum, invoice) => sum + invoice.total_amount, 0) || 0;
    const totalInvoices = data?.length || 0;

    return { totalSales, totalInvoices };
  }

  /**
   * Get sales summary for date range
   */
  static async getSalesSummary(fromDate: string, toDate: string, tenantId?: string): Promise<{
    totalSales: number;
    totalInvoices: number;
    averageOrderValue: number;
  }> {
    if (!tenantId) return { totalSales: 0, totalInvoices: 0, averageOrderValue: 0 };

    const { data, error } = await supabase
      .from('invoices')
      .select('total_amount')
      .eq('tenant_id', tenantId)
      .gte('date', fromDate)
      .lte('date', toDate);

    if (error) throw error;

    const totalSales = data?.reduce((sum, invoice) => sum + invoice.total_amount, 0) || 0;
    const totalInvoices = data?.length || 0;
    const averageOrderValue = totalInvoices > 0 ? totalSales / totalInvoices : 0;

    return { totalSales, totalInvoices, averageOrderValue };
  }

  /**
   * Get top selling products
   */
  static async getTopSellingProducts(limit: number = 10, tenantId?: string): Promise<Array<{
    product_id: string;
    product_name: string;
    total_quantity: number;
    total_revenue: number;
  }>> {
    if (!tenantId) return [];

    const { data, error } = await supabase
      .from('invoice_items')
      .select(`
        product_id,
        product_name,
        quantity,
        total_amount,
        invoices!inner(tenant_id)
      `)
      .eq('invoices.tenant_id', tenantId);

    if (error) throw error;

    // Group by product and calculate totals
    const productMap = new Map();
    
    data?.forEach(item => {
      const key = item.product_id;
      if (!productMap.has(key)) {
        productMap.set(key, {
          product_id: item.product_id,
          product_name: item.product_name,
          total_quantity: 0,
          total_revenue: 0,
        });
      }
      
      const product = productMap.get(key);
      product.total_quantity += item.quantity;
      product.total_revenue += item.total_amount;
    });

    return Array.from(productMap.values())
      .sort((a, b) => b.total_quantity - a.total_quantity)
      .slice(0, limit);
  }
}