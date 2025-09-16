import { supabase } from './supabase';
import { OrderList, OrderListItem, Purchase, PurchaseItem } from '@/lib/types';
import { executeWithOfflineSupport } from '@/lib/utils/offline';

export class OrdersAPI {
  /**
   * Get all order lists for the current tenant
   */
  static async getOrderLists(tenantId?: string): Promise<OrderList[]> {
    if (!tenantId) return [];
    
    const { data, error } = await supabase
      .from('order_lists')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  /**
   * Get order list by ID with items
   */
  static async getOrderList(id: string): Promise<{ orderList: OrderList; items: OrderListItem[] } | null> {
    const { data: orderList, error: orderListError } = await supabase
      .from('order_lists')
      .select('*')
      .eq('id', id)
      .single();

    if (orderListError) throw orderListError;

    const { data: items, error: itemsError } = await supabase
      .from('order_list_items')
      .select('*')
      .eq('order_list_id', id);

    if (itemsError) throw itemsError;

    return { orderList, items: items || [] };
  }

  /**
   * Create new order list
   */
  static async createOrderList(
    supplierId: string,
    supplierName: string,
    items: Array<{
      product_id: string;
      product_name: string;
      product_sku: string;
      quantity: number;
      expected_rate?: number;
    }>,
    notes?: string,
    tenantId?: string
  ): Promise<OrderList> {
    return executeWithOfflineSupport(
      async () => {
        // Create order list
        const { data: orderList, error: orderListError } = await supabase
          .from('order_lists')
          .insert({
            supplier_id: supplierId,
            supplier_name: supplierName,
            status: 'draft',
            notes,
            tenant_id: tenantId,
            created_by: 'current-user-id' // TODO: Get from auth context
          })
          .select()
          .single();

        if (orderListError) throw orderListError;

        // Create order list items
        const itemsWithOrderId = items.map(item => ({
          ...item,
          order_list_id: orderList.id
        }));

        const { error: itemsError } = await supabase
          .from('order_list_items')
          .insert(itemsWithOrderId);

        if (itemsError) throw itemsError;

        return orderList;
      },
      'create_order_list',
      { supplierId, supplierName, items, notes }
    );
  }

  /**
   * Update order list status
   */
  static async updateOrderListStatus(
    id: string,
    status: 'draft' | 'sent' | 'confirmed' | 'received'
  ): Promise<void> {
    const { error } = await supabase
      .from('order_lists')
      .update({ status })
      .eq('id', id);

    if (error) throw error;
  }

  /**
   * Send order list (mark as sent)
   */
  static async sendOrderList(id: string): Promise<void> {
    await this.updateOrderListStatus(id, 'sent');
  }

  /**
   * Confirm order list (mark as confirmed)
   */
  static async confirmOrderList(id: string): Promise<void> {
    await this.updateOrderListStatus(id, 'confirmed');
  }

  /**
   * Receive order list and create purchase
   */
  static async receiveOrderList(
    orderListId: string,
    receivedItems: Array<{
      product_id: string;
      quantity: number;
      unit_cost: number;
      tax_amount: number;
    }>
  ): Promise<Purchase> {
    return executeWithOfflineSupport(
      async () => {
        // Get order list details
        const orderListData = await this.getOrderList(orderListId);
        if (!orderListData) throw new Error('Order list not found');
        const { orderList } = orderListData;

        // Generate purchase number
        const purchaseNumber = await this.generatePurchaseNumber();

        // Calculate totals
        const subtotal = receivedItems.reduce((sum, item) => sum + (item.quantity * item.unit_cost), 0);
        const taxAmount = receivedItems.reduce((sum, item) => sum + item.tax_amount, 0);
        const totalAmount = subtotal + taxAmount;

        // Create purchase
        const { data: purchase, error: purchaseError } = await supabase
          .from('purchases')
          .insert({
            purchase_number: purchaseNumber,
            supplier_id: orderList.supplier_id,
            supplier_name: orderList.supplier_name,
            date: new Date().toISOString().split('T')[0],
            subtotal,
            tax_amount: taxAmount,
            total_amount: totalAmount,
            payment_status: 'pending',
            notes: `Received from order list ${orderList.id}`,
            created_by: 'current-user-id' // TODO: Get from auth context
          })
          .select()
          .single();

        if (purchaseError) throw purchaseError;

        // Create purchase items
        const purchaseItems = receivedItems.map(item => ({
          purchase_id: purchase.id,
          product_id: item.product_id,
          product_name: '', // TODO: Get from product
          product_sku: '', // TODO: Get from product
          quantity: item.quantity,
          unit_cost: item.unit_cost,
          tax_amount: item.tax_amount,
          total_amount: (item.quantity * item.unit_cost) + item.tax_amount
        }));

        const { error: itemsError } = await supabase
          .from('purchase_items')
          .insert(purchaseItems);

        if (itemsError) throw itemsError;

        // Update stock for each item
        for (const item of receivedItems) {
          await supabase.rpc('update_product_stock', {
            p_product_id: item.product_id,
            p_quantity: item.quantity, // Positive for purchase
            p_transaction_type: 'purchase',
            p_rate: item.unit_cost,
            p_reference_id: purchase.id,
            p_reference_type: 'purchase',
            p_notes: `Purchase - ${purchaseNumber}`
          });
        }

        // Update order list status
        await this.updateOrderListStatus(orderListId, 'received');

        return purchase;
      },
      'receive_order_list',
      { orderListId, receivedItems }
    );
  }

  /**
   * Generate unique purchase number
   */
  static async generatePurchaseNumber(): Promise<string> {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    
    const prefix = `PUR${year}${month}${day}`;
    
    // Get the last purchase number for today
    const { data, error } = await supabase
      .from('purchases')
      .select('purchase_number')
      .like('purchase_number', `${prefix}%`)
      .order('purchase_number', { ascending: false })
      .limit(1);

    if (error) throw error;

    if (data && data.length > 0) {
      const lastNumber = data[0].purchase_number;
      const lastSequence = parseInt(lastNumber.slice(-4)) || 0;
      return `${prefix}${String(lastSequence + 1).padStart(4, '0')}`;
    }

    return `${prefix}0001`;
  }

  /**
   * Get purchases
   */
  static async getPurchases(fromDate?: string, toDate?: string): Promise<Purchase[]> {
    let query = supabase
      .from('purchases')
      .select('*')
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
   * Get purchase by ID with items
   */
  static async getPurchase(id: string): Promise<{ purchase: Purchase; items: PurchaseItem[] } | null> {
    const { data: purchase, error: purchaseError } = await supabase
      .from('purchases')
      .select('*')
      .eq('id', id)
      .single();

    if (purchaseError) throw purchaseError;

    const { data: items, error: itemsError } = await supabase
      .from('purchase_items')
      .select('*')
      .eq('purchase_id', id);

    if (itemsError) throw itemsError;

    return { purchase, items: items || [] };
  }

  /**
   * Update purchase payment status
   */
  static async updatePurchasePaymentStatus(
    id: string,
    status: 'paid' | 'pending' | 'partial'
  ): Promise<void> {
    const { error } = await supabase
      .from('purchases')
      .update({ payment_status: status })
      .eq('id', id);

    if (error) throw error;
  }

  /**
   * Get order list statistics
   */
  static async getOrderListStats(): Promise<{
    totalOrders: number;
    draftOrders: number;
    sentOrders: number;
    confirmedOrders: number;
    receivedOrders: number;
  }> {
    const { data, error } = await supabase
      .from('order_lists')
      .select('status');

    if (error) throw error;

    const totalOrders = data?.length || 0;
    const draftOrders = data?.filter(o => o.status === 'draft').length || 0;
    const sentOrders = data?.filter(o => o.status === 'sent').length || 0;
    const confirmedOrders = data?.filter(o => o.status === 'confirmed').length || 0;
    const receivedOrders = data?.filter(o => o.status === 'received').length || 0;

    return {
      totalOrders,
      draftOrders,
      sentOrders,
      confirmedOrders,
      receivedOrders
    };
  }

  /**
   * Export order lists to CSV
   */
  static async exportOrderLists(): Promise<string> {
    const orderLists = await this.getOrderLists();
    
    const headers = [
      'Order Number', 'Supplier', 'Status', 'Created Date', 'Notes'
    ];

    const csvRows = [
      headers.join(','),
      ...orderLists.map(orderList => [
        orderList.id.slice(-8), // Use last 8 chars of ID as order number
        `"${orderList.supplier_name}"`,
        orderList.status,
        orderList.created_at.split('T')[0],
        `"${orderList.notes || ''}"`
      ].join(','))
    ];

    return csvRows.join('\n');
  }
}
