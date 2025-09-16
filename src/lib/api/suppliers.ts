import { supabase } from './supabase';
import { Supplier } from '@/lib/types';
import { executeWithOfflineSupport } from '@/lib/utils/offline';

export class SuppliersAPI {
  /**
   * Get all suppliers for the current tenant
   */
  static async getSuppliers(): Promise<Supplier[]> {
    const { data, error } = await supabase
      .from('suppliers')
      .select('*')
      .order('name');

    if (error) throw error;
    return data || [];
  }

  /**
   * Get supplier by ID
   */
  static async getSupplier(id: string): Promise<Supplier | null> {
    const { data, error } = await supabase
      .from('suppliers')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    return data;
  }

  /**
   * Search suppliers by name or contact person
   */
  static async searchSuppliers(query: string): Promise<Supplier[]> {
    const { data, error } = await supabase
      .from('suppliers')
      .select('*')
      .or(`name.ilike.%${query}%,contact_person.ilike.%${query}%`)
      .eq('is_active', true)
      .order('name');

    if (error) throw error;
    return data || [];
  }

  /**
   * Create new supplier
   */
  static async createSupplier(supplierData: Omit<Supplier, 'id' | 'created_at' | 'updated_at'>): Promise<Supplier> {
    return executeWithOfflineSupport(
      async () => {
        const { data, error } = await supabase
          .from('suppliers')
          .insert(supplierData)
          .select()
          .single();

        if (error) throw error;
        return data;
      },
      'create_supplier',
      supplierData
    );
  }

  /**
   * Update supplier
   */
  static async updateSupplier(id: string, supplierData: Partial<Supplier>): Promise<Supplier> {
    return executeWithOfflineSupport(
      async () => {
        const { data, error } = await supabase
          .from('suppliers')
          .update(supplierData)
          .eq('id', id)
          .select()
          .single();

        if (error) throw error;
        return data;
      },
      'update_supplier',
      { id, ...supplierData }
    );
  }

  /**
   * Delete supplier
   */
  static async deleteSupplier(id: string): Promise<void> {
    const { error } = await supabase
      .from('suppliers')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }

  /**
   * Get supplier ledger entries
   */
  static async getSupplierLedger(supplierId: string): Promise<any[]> {
    const { data, error } = await supabase
      .from('ledger_entries')
      .select('*')
      .eq('party_type', 'supplier')
      .eq('party_id', supplierId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  /**
   * Add ledger entry for supplier
   */
  static async addLedgerEntry(
    supplierId: string,
    supplierName: string,
    transactionType: 'purchase' | 'payment' | 'receipt' | 'adjustment',
    amount: number,
    referenceId?: string,
    referenceType?: string,
    notes?: string
  ): Promise<void> {
    const { error } = await supabase
      .from('ledger_entries')
      .insert({
        party_type: 'supplier',
        party_id: supplierId,
        party_name: supplierName,
        transaction_type: transactionType,
        amount,
        reference_id: referenceId,
        reference_type: referenceType,
        notes
      });

    if (error) throw error;
  }

  /**
   * Get supplier statistics
   */
  static async getSupplierStats(): Promise<{
    totalSuppliers: number;
    activeSuppliers: number;
  }> {
    const { data, error } = await supabase
      .from('suppliers')
      .select('is_active');

    if (error) throw error;

    const totalSuppliers = data?.length || 0;
    const activeSuppliers = data?.filter(s => s.is_active).length || 0;

    return {
      totalSuppliers,
      activeSuppliers
    };
  }

  /**
   * Export suppliers to CSV
   */
  static async exportSuppliers(): Promise<string> {
    const suppliers = await this.getSuppliers();
    
    const headers = [
      'Name', 'Contact Person', 'Phone', 'Email', 'Address',
      'GST Number', 'Payment Terms', 'Active'
    ];

    const csvRows = [
      headers.join(','),
      ...suppliers.map(supplier => [
        `"${supplier.name}"`,
        `"${supplier.contact_person || ''}"`,
        supplier.phone || '',
        supplier.email || '',
        `"${supplier.address || ''}"`,
        supplier.gst_number || '',
        `"${supplier.payment_terms || ''}"`,
        supplier.is_active ? 'Yes' : 'No'
      ].join(','))
    ];

    return csvRows.join('\n');
  }
}
