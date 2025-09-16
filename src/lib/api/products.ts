import { supabase } from './supabase';
import { Product, ProductFormData } from '@/lib/types';
import { executeWithOfflineSupport } from '@/lib/utils/offline';
// Note: These functions now expect tenantId to be passed as parameters

export class ProductsAPI {
  /**
   * Get all products for the current tenant
   */
  static async getProducts(tenantId?: string): Promise<Product[]> {
    if (!tenantId) return [];
    
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('name');

    if (error) throw error;
    return data || [];
  }

  /**
   * Get product by ID
   */
  static async getProduct(id: string): Promise<Product | null> {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .single();
    if (error) throw error;
    return data;
  }

  /**
   * Get products with low stock
   */
  static async getLowStockProducts(tenantId?: string): Promise<Product[]> {
    if (!tenantId) return [];
    
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .filter('current_stock', 'lte', 'min_stock')
      .eq('is_active', true)
      .eq('tenant_id', tenantId)
      .order('current_stock');

    if (error) throw error;
    return data || [];
  }

  /**
   * Search products by name or SKU
   */
  static async searchProducts(query: string, tenantId?: string): Promise<Product[]> {
    if (!tenantId) return [];
    
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .or(`name.ilike.%${query}%,sku.ilike.%${query}%`)
      .eq('is_active', true)
      .eq('tenant_id', tenantId)
      .order('name');

    if (error) throw error;
    return data || [];
  }

  /**
   * Create new product
   */
  static async createProduct(productData: ProductFormData, tenantId?: string): Promise<Product> {
    if (!tenantId) {
      throw new Error('Tenant is not set. Please sign in again.');
    }
    
    return executeWithOfflineSupport(
      async () => {
        const { data, error } = await supabase
          .from('products')
          .insert({ ...productData, tenant_id: tenantId })
          .select()
          .single();

        if (error) throw error;
        return data;
      },
      'create_product',
      productData
    );
  }

  /**
   * Update product
   */
  static async updateProduct(id: string, productData: Partial<ProductFormData>): Promise<Product> {
    return executeWithOfflineSupport(
      async () => {
        const { data, error } = await supabase
          .from('products')
          .update(productData)
          .eq('id', id)
          .single();

        if (error) throw error;
        return data;
      },
      'update_product',
      { id, ...productData }
    );
  }

  /**
   * Delete product
   */
  static async deleteProduct(id: string): Promise<void> {
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }

  /**
   * Update product stock
   */
  static async updateStock(
    productId: string,
    quantity: number,
    transactionType: 'sale' | 'purchase' | 'adjustment' | 'return' | 'opening',
    rate: number = 0,
    referenceId?: string,
    referenceType?: string,
    notes?: string,
    tenantId?: string
  ): Promise<void> {
    if (!tenantId) {
      throw new Error('Tenant is not set. Please sign in again.');
    }
    
    return executeWithOfflineSupport(
      async () => {
        // Call the database function to update stock
        const { error } = await supabase.rpc('update_product_stock', {
          p_product_id: productId,
          p_quantity: quantity,
          p_transaction_type: transactionType,
          p_rate: rate,
          p_reference_id: referenceId,
          p_reference_type: referenceType,
          p_notes: notes
        });

        if (error) throw error;
      },
      'update_stock',
      {
        product_id: productId,
        quantity,
        transaction_type: transactionType,
        rate,
        reference_id: referenceId,
        reference_type: referenceType,
        notes
      }
    );
  }

  /**
   * Get product categories
   */
  static async getCategories(tenantId?: string): Promise<string[]> {
    if (!tenantId) return [];
    
    const { data, error } = await supabase
      .from('products')
      .select('category')
      .not('category', 'is', null)
      .eq('is_active', true)
      .eq('tenant_id', tenantId);

    if (error) throw error;
    
    const categories = [...new Set(data?.map(p => p.category).filter(Boolean))];
    return categories.sort();
  }

  /**
   * Bulk import products
   */
  static async bulkImportProducts(products: ProductFormData[]): Promise<Product[]> {
    const { data, error } = await supabase
      .from('products')
      .insert(products)
      .select();

    if (error) throw error;
    return data || [];
  }

  /**
   * Export products to CSV format
   */
  static async exportProducts(tenantId?: string): Promise<string> {
    const products = await this.getProducts(tenantId);
    
    const headers = [
      'SKU', 'Name', 'Description', 'Category', 'Brand', 'Barcode',
      'Unit', 'GST Rate', 'MRP', 'Selling Price', 'Cost Price',
      'Min Stock', 'Max Stock', 'Current Stock', 'Active'
    ];

    const csvRows = [
      headers.join(','),
      ...products.map(product => [
        product.sku,
        `"${product.name}"`,
        `"${product.description || ''}"`,
        `"${product.category || ''}"`,
        `"${product.brand || ''}"`,
        product.barcode || '',
        product.unit,
        product.gst_rate,
        product.mrp / 100, // Convert paise to rupees
        product.selling_price / 100,
        product.cost_price / 100,
        product.min_stock,
        product.max_stock || '',
        product.current_stock,
        product.is_active ? 'Yes' : 'No'
      ].join(','))
    ];

    return csvRows.join('\n');
  }
}