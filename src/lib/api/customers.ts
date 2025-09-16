import { supabase } from './supabase';
import { Customer } from '@/lib/types';
import { executeWithOfflineSupport } from '@/lib/utils/offline';

export class CustomersAPI {
  /**
   * Get all customers for the current tenant
   */
  static async getCustomers(): Promise<Customer[]> {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .order('name');

    if (error) throw error;
    return data || [];
  }

  /**
   * Get customer by ID
   */
  static async getCustomer(id: string): Promise<Customer | null> {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    return data;
  }

  /**
   * Search customers by name or phone
   */
  static async searchCustomers(query: string): Promise<Customer[]> {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .or(`name.ilike.%${query}%,phone.ilike.%${query}%`)
      .eq('is_active', true)
      .order('name');

    if (error) throw error;
    return data || [];
  }

  /**
   * Create new customer
   */
  static async createCustomer(customerData: Omit<Customer, 'id' | 'created_at' | 'updated_at'>): Promise<Customer> {
    return executeWithOfflineSupport(
      async () => {
        const { data, error } = await supabase
          .from('customers')
          .insert(customerData)
          .select()
          .single();

        if (error) throw error;
        return data;
      },
      'create_customer',
      customerData
    );
  }

  /**
   * Update customer
   */
  static async updateCustomer(id: string, customerData: Partial<Customer>): Promise<Customer> {
    return executeWithOfflineSupport(
      async () => {
        const { data, error } = await supabase
          .from('customers')
          .update(customerData)
          .eq('id', id)
          .select()
          .single();

        if (error) throw error;
        return data;
      },
      'update_customer',
      { id, ...customerData }
    );
  }

  /**
   * Delete customer
   */
  static async deleteCustomer(id: string): Promise<void> {
    const { error } = await supabase
      .from('customers')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }

  /**
   * Get customer ledger entries
   */
  static async getCustomerLedger(customerId: string): Promise<any[]> {
    const { data, error } = await supabase
      .from('ledger_entries')
      .select('*')
      .eq('party_type', 'customer')
      .eq('party_id', customerId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  /**
   * Add ledger entry for customer
   */
  static async addLedgerEntry(
    customerId: string,
    customerName: string,
    transactionType: 'sale' | 'payment' | 'receipt' | 'adjustment',
    amount: number,
    referenceId?: string,
    referenceType?: string,
    notes?: string
  ): Promise<void> {
    const { error } = await supabase
      .from('ledger_entries')
      .insert({
        party_type: 'customer',
        party_id: customerId,
        party_name: customerName,
        transaction_type: transactionType,
        amount,
        reference_id: referenceId,
        reference_type: referenceType,
        notes
      });

    if (error) throw error;

    // Update customer balance
    const { error: updateError } = await supabase
      .from('customers')
      .update({
        current_balance: supabase.sql`current_balance + ${amount}`
      })
      .eq('id', customerId);

    if (updateError) throw updateError;
  }

  /**
   * Get customers with outstanding balances
   */
  static async getCustomersWithBalance(): Promise<Customer[]> {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .gt('current_balance', 0)
      .eq('is_active', true)
      .order('current_balance', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  /**
   * Get customer statistics
   */
  static async getCustomerStats(): Promise<{
    totalCustomers: number;
    activeCustomers: number;
    customersWithBalance: number;
    totalOutstanding: number;
  }> {
    const { data, error } = await supabase
      .from('customers')
      .select('is_active, current_balance');

    if (error) throw error;

    const totalCustomers = data?.length || 0;
    const activeCustomers = data?.filter(c => c.is_active).length || 0;
    const customersWithBalance = data?.filter(c => c.current_balance > 0).length || 0;
    const totalOutstanding = data?.reduce((sum, c) => sum + c.current_balance, 0) || 0;

    return {
      totalCustomers,
      activeCustomers,
      customersWithBalance,
      totalOutstanding
    };
  }

  /**
   * Export customers to CSV
   */
  static async exportCustomers(): Promise<string> {
    const customers = await this.getCustomers();
    
    const headers = [
      'Name', 'Phone', 'Email', 'Address', 'GST Number',
      'Credit Limit', 'Current Balance', 'Active'
    ];

    const csvRows = [
      headers.join(','),
      ...customers.map(customer => [
        `"${customer.name}"`,
        customer.phone || '',
        customer.email || '',
        `"${customer.address || ''}"`,
        customer.gst_number || '',
        customer.credit_limit ? customer.credit_limit / 100 : '',
        customer.current_balance / 100, // Convert paise to rupees
        customer.is_active ? 'Yes' : 'No'
      ].join(','))
    ];

    return csvRows.join('\n');
  }
}
