import { createClient } from '@supabase/supabase-js';

// Supabase configuration
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'your-anon-key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

// Database types (generated from Supabase)
export type Database = {
  public: {
    Tables: {
      tenants: {
        Row: {
          id: string;
          name: string;
          gst_number: string | null;
          address: string | null;
          phone: string | null;
          email: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          gst_number?: string | null;
          address?: string | null;
          phone?: string | null;
          email?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          gst_number?: string | null;
          address?: string | null;
          phone?: string | null;
          email?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      profiles: {
        Row: {
          id: string;
          user_id: string;
          tenant_id: string;
          role: 'owner' | 'manager' | 'cashier' | 'stockist' | 'auditor';
          name: string;
          email: string;
          phone: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          tenant_id: string;
          role: 'owner' | 'manager' | 'cashier' | 'stockist' | 'auditor';
          name: string;
          email: string;
          phone?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          tenant_id?: string;
          role?: 'owner' | 'manager' | 'cashier' | 'stockist' | 'auditor';
          name?: string;
          email?: string;
          phone?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      products: {
        Row: {
          id: string;
          tenant_id: string;
          sku: string;
          name: string;
          description: string | null;
          category: string | null;
          brand: string | null;
          barcode: string | null;
          unit: string;
          gst_rate: number;
          mrp: number;
          selling_price: number;
          cost_price: number;
          min_stock: number;
          max_stock: number | null;
          current_stock: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          sku: string;
          name: string;
          description?: string | null;
          category?: string | null;
          brand?: string | null;
          barcode?: string | null;
          unit: string;
          gst_rate: number;
          mrp: number;
          selling_price: number;
          cost_price: number;
          min_stock: number;
          max_stock?: number | null;
          current_stock: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          sku?: string;
          name?: string;
          description?: string | null;
          category?: string | null;
          brand?: string | null;
          barcode?: string | null;
          unit?: string;
          gst_rate?: number;
          mrp?: number;
          selling_price?: number;
          cost_price?: number;
          min_stock?: number;
          max_stock?: number | null;
          current_stock?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      stock_ledger: {
        Row: {
          id: string;
          tenant_id: string;
          product_id: string;
          transaction_type: 'sale' | 'purchase' | 'adjustment' | 'return' | 'opening';
          quantity: number;
          rate: number;
          reference_id: string | null;
          reference_type: string | null;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          product_id: string;
          transaction_type: 'sale' | 'purchase' | 'adjustment' | 'return' | 'opening';
          quantity: number;
          rate: number;
          reference_id?: string | null;
          reference_type?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          product_id?: string;
          transaction_type?: 'sale' | 'purchase' | 'adjustment' | 'return' | 'opening';
          quantity?: number;
          rate?: number;
          reference_id?: string | null;
          reference_type?: string | null;
          notes?: string | null;
          created_at?: string;
        };
      };
      customers: {
        Row: {
          id: string;
          tenant_id: string;
          name: string;
          phone: string | null;
          email: string | null;
          address: string | null;
          gst_number: string | null;
          credit_limit: number | null;
          current_balance: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          name: string;
          phone?: string | null;
          email?: string | null;
          address?: string | null;
          gst_number?: string | null;
          credit_limit?: number | null;
          current_balance?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          name?: string;
          phone?: string | null;
          email?: string | null;
          address?: string | null;
          gst_number?: string | null;
          credit_limit?: number | null;
          current_balance?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      suppliers: {
        Row: {
          id: string;
          tenant_id: string;
          name: string;
          contact_person: string | null;
          phone: string | null;
          email: string | null;
          address: string | null;
          gst_number: string | null;
          payment_terms: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          name: string;
          contact_person?: string | null;
          phone?: string | null;
          email?: string | null;
          address?: string | null;
          gst_number?: string | null;
          payment_terms?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          name?: string;
          contact_person?: string | null;
          phone?: string | null;
          email?: string | null;
          address?: string | null;
          gst_number?: string | null;
          payment_terms?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      invoices: {
        Row: {
          id: string;
          tenant_id: string;
          invoice_number: string;
          customer_id: string | null;
          customer_name: string | null;
          customer_phone: string | null;
          date: string;
          subtotal: number;
          discount_amount: number;
          discount_percentage: number;
          tax_amount: number;
          total_amount: number;
          payment_status: 'paid' | 'partial' | 'pending' | 'credit';
          payment_method: string | null;
          notes: string | null;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          invoice_number: string;
          customer_id?: string | null;
          customer_name?: string | null;
          customer_phone?: string | null;
          date: string;
          subtotal: number;
          discount_amount: number;
          discount_percentage: number;
          tax_amount: number;
          total_amount: number;
          payment_status: 'paid' | 'partial' | 'pending' | 'credit';
          payment_method?: string | null;
          notes?: string | null;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          invoice_number?: string;
          customer_id?: string | null;
          customer_name?: string | null;
          customer_phone?: string | null;
          date?: string;
          subtotal?: number;
          discount_amount?: number;
          discount_percentage?: number;
          tax_amount?: number;
          total_amount?: number;
          payment_status?: 'paid' | 'partial' | 'pending' | 'credit';
          payment_method?: string | null;
          notes?: string | null;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      invoice_items: {
        Row: {
          id: string;
          invoice_id: string;
          product_id: string;
          product_name: string;
          product_sku: string;
          quantity: number;
          unit_price: number;
          discount_amount: number;
          discount_percentage: number;
          tax_amount: number;
          total_amount: number;
        };
        Insert: {
          id?: string;
          invoice_id: string;
          product_id: string;
          product_name: string;
          product_sku: string;
          quantity: number;
          unit_price: number;
          discount_amount: number;
          discount_percentage: number;
          tax_amount: number;
          total_amount: number;
        };
        Update: {
          id?: string;
          invoice_id?: string;
          product_id?: string;
          product_name?: string;
          product_sku?: string;
          quantity?: number;
          unit_price?: number;
          discount_amount?: number;
          discount_percentage?: number;
          tax_amount?: number;
          total_amount?: number;
        };
      };
      purchases: {
        Row: {
          id: string;
          tenant_id: string;
          purchase_number: string;
          supplier_id: string;
          supplier_name: string;
          date: string;
          subtotal: number;
          tax_amount: number;
          total_amount: number;
          payment_status: 'paid' | 'pending' | 'partial';
          notes: string | null;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          purchase_number: string;
          supplier_id: string;
          supplier_name: string;
          date: string;
          subtotal: number;
          tax_amount: number;
          total_amount: number;
          payment_status: 'paid' | 'pending' | 'partial';
          notes?: string | null;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          purchase_number?: string;
          supplier_id?: string;
          supplier_name?: string;
          date?: string;
          subtotal?: number;
          tax_amount?: number;
          total_amount?: number;
          payment_status?: 'paid' | 'pending' | 'partial';
          notes?: string | null;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      purchase_items: {
        Row: {
          id: string;
          purchase_id: string;
          product_id: string;
          product_name: string;
          product_sku: string;
          quantity: number;
          unit_cost: number;
          tax_amount: number;
          total_amount: number;
        };
        Insert: {
          id?: string;
          purchase_id: string;
          product_id: string;
          product_name: string;
          product_sku: string;
          quantity: number;
          unit_cost: number;
          tax_amount: number;
          total_amount: number;
        };
        Update: {
          id?: string;
          purchase_id?: string;
          product_id?: string;
          product_name?: string;
          product_sku?: string;
          quantity?: number;
          unit_cost?: number;
          tax_amount?: number;
          total_amount?: number;
        };
      };
      order_lists: {
        Row: {
          id: string;
          tenant_id: string;
          supplier_id: string;
          supplier_name: string;
          status: 'draft' | 'sent' | 'confirmed' | 'received';
          notes: string | null;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          supplier_id: string;
          supplier_name: string;
          status?: 'draft' | 'sent' | 'confirmed' | 'received';
          notes?: string | null;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          supplier_id?: string;
          supplier_name?: string;
          status?: 'draft' | 'sent' | 'confirmed' | 'received';
          notes?: string | null;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      order_list_items: {
        Row: {
          id: string;
          order_list_id: string;
          product_id: string;
          product_name: string;
          product_sku: string;
          quantity: number;
          expected_rate: number | null;
        };
        Insert: {
          id?: string;
          order_list_id: string;
          product_id: string;
          product_name: string;
          product_sku: string;
          quantity: number;
          expected_rate?: number | null;
        };
        Update: {
          id?: string;
          order_list_id?: string;
          product_id?: string;
          product_name?: string;
          product_sku?: string;
          quantity?: number;
          expected_rate?: number | null;
        };
      };
      ledger_entries: {
        Row: {
          id: string;
          tenant_id: string;
          party_type: 'customer' | 'supplier';
          party_id: string;
          party_name: string;
          transaction_type: 'sale' | 'purchase' | 'payment' | 'receipt' | 'adjustment';
          amount: number;
          reference_id: string | null;
          reference_type: string | null;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          party_type: 'customer' | 'supplier';
          party_id: string;
          party_name: string;
          transaction_type: 'sale' | 'purchase' | 'payment' | 'receipt' | 'adjustment';
          amount: number;
          reference_id?: string | null;
          reference_type?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          party_type?: 'customer' | 'supplier';
          party_id?: string;
          party_name?: string;
          transaction_type?: 'sale' | 'purchase' | 'payment' | 'receipt' | 'adjustment';
          amount?: number;
          reference_id?: string | null;
          reference_type?: string | null;
          notes?: string | null;
          created_at?: string;
        };
      };
      cashbook_entries: {
        Row: {
          id: string;
          tenant_id: string;
          date: string;
          transaction_type: 'sale' | 'purchase' | 'expense' | 'receipt' | 'payment' | 'opening' | 'closing';
          amount: number;
          method: 'cash' | 'upi' | 'card' | 'bank';
          reference_id: string | null;
          reference_type: string | null;
          description: string;
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          date: string;
          transaction_type: 'sale' | 'purchase' | 'expense' | 'receipt' | 'payment' | 'opening' | 'closing';
          amount: number;
          method: 'cash' | 'upi' | 'card' | 'bank';
          reference_id?: string | null;
          reference_type?: string | null;
          description: string;
          created_by: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          date?: string;
          transaction_type?: 'sale' | 'purchase' | 'expense' | 'receipt' | 'payment' | 'opening' | 'closing';
          amount?: number;
          method?: 'cash' | 'upi' | 'card' | 'bank';
          reference_id?: string | null;
          reference_type?: string | null;
          description?: string;
          created_by?: string;
          created_at?: string;
        };
      };
      tasks: {
        Row: {
          id: string;
          tenant_id: string;
          title: string;
          description: string | null;
          status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
          priority: 'low' | 'medium' | 'high';
          due_date: string | null;
          assigned_to: string | null;
          assigned_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          title: string;
          description?: string | null;
          status?: 'pending' | 'in_progress' | 'completed' | 'cancelled';
          priority: 'low' | 'medium' | 'high';
          due_date?: string | null;
          assigned_to?: string | null;
          assigned_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          title?: string;
          description?: string | null;
          status?: 'pending' | 'in_progress' | 'completed' | 'cancelled';
          priority?: 'low' | 'medium' | 'high';
          due_date?: string | null;
          assigned_to?: string | null;
          assigned_by?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      notes: {
        Row: {
          id: string;
          tenant_id: string;
          title: string;
          content: string;
          tags: string[];
          linked_entity_type: string | null;
          linked_entity_id: string | null;
          is_pinned: boolean;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          title: string;
          content: string;
          tags?: string[];
          linked_entity_type?: string | null;
          linked_entity_id?: string | null;
          is_pinned?: boolean;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          title?: string;
          content?: string;
          tags?: string[];
          linked_entity_type?: string | null;
          linked_entity_id?: string | null;
          is_pinned?: boolean;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      audit_logs: {
        Row: {
          id: string;
          tenant_id: string;
          table_name: string;
          record_id: string;
          action: 'create' | 'update' | 'delete';
          old_values: Record<string, any> | null;
          new_values: Record<string, any> | null;
          user_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          table_name: string;
          record_id: string;
          action: 'create' | 'update' | 'delete';
          old_values?: Record<string, any> | null;
          new_values?: Record<string, any> | null;
          user_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          table_name?: string;
          record_id?: string;
          action?: 'create' | 'update' | 'delete';
          old_values?: Record<string, any> | null;
          new_values?: Record<string, any> | null;
          user_id?: string;
          created_at?: string;
        };
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
  };
};
