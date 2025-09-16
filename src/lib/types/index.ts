// Core types for SmallBiz ERP

export interface Tenant {
  id: string;
  name: string;
  gst_number?: string;
  address?: string;
  phone?: string;
  email?: string;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  user_id: string; // Clerk user ID
  tenant_id: string;
  role: 'owner' | 'manager' | 'cashier' | 'stockist' | 'auditor';
  name: string;
  email: string;
  phone?: string;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  tenant_id: string;
  sku: string;
  name: string;
  description?: string;
  category?: string;
  brand?: string;
  barcode?: string;
  unit: string;
  gst_rate: number; // in percentage
  mrp: number; // in paise
  selling_price: number; // in paise
  cost_price: number; // in paise
  min_stock: number;
  max_stock?: number;
  current_stock: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface StockLedger {
  id: string;
  tenant_id: string;
  product_id: string;
  transaction_type: 'sale' | 'purchase' | 'adjustment' | 'return' | 'opening';
  quantity: number; // positive for in, negative for out
  rate: number; // in paise
  reference_id?: string; // invoice_id, purchase_id, etc.
  reference_type?: string;
  notes?: string;
  created_at: string;
}

export interface Customer {
  id: string;
  tenant_id: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  gst_number?: string;
  credit_limit?: number; // in paise
  current_balance: number; // in paise, positive = owes us
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Supplier {
  id: string;
  tenant_id: string;
  name: string;
  contact_person?: string;
  phone?: string;
  email?: string;
  address?: string;
  gst_number?: string;
  payment_terms?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Invoice {
  id: string;
  tenant_id: string;
  invoice_number: string;
  customer_id?: string;
  customer_name?: string;
  customer_phone?: string;
  date: string;
  subtotal: number; // in paise
  discount_amount: number; // in paise
  discount_percentage: number;
  tax_amount: number; // in paise
  total_amount: number; // in paise
  payment_status: 'paid' | 'partial' | 'pending' | 'credit';
  payment_method?: 'cash' | 'upi' | 'card' | 'bank' | 'mixed';
  notes?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface InvoiceItem {
  id: string;
  invoice_id: string;
  product_id: string;
  product_name: string;
  product_sku: string;
  quantity: number;
  unit_price: number; // in paise
  discount_amount: number; // in paise
  discount_percentage: number;
  tax_amount: number; // in paise
  total_amount: number; // in paise
}

export interface Payment {
  id: string;
  invoice_id: string;
  amount: number; // in paise
  method: 'cash' | 'upi' | 'card' | 'bank';
  reference?: string; // UPI ref, card last 4 digits, etc.
  notes?: string;
  created_at: string;
}

export interface Purchase {
  id: string;
  tenant_id: string;
  purchase_number: string;
  supplier_id: string;
  supplier_name: string;
  date: string;
  subtotal: number; // in paise
  tax_amount: number; // in paise
  total_amount: number; // in paise
  payment_status: 'paid' | 'pending' | 'partial';
  notes?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface PurchaseItem {
  id: string;
  purchase_id: string;
  product_id: string;
  product_name: string;
  product_sku: string;
  quantity: number;
  unit_cost: number; // in paise
  tax_amount: number; // in paise
  total_amount: number; // in paise
}

export interface OrderList {
  id: string;
  tenant_id: string;
  supplier_id: string;
  supplier_name: string;
  status: 'draft' | 'sent' | 'confirmed' | 'received';
  notes?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface OrderListItem {
  id: string;
  order_list_id: string;
  product_id: string;
  product_name: string;
  product_sku: string;
  quantity: number;
  expected_rate?: number; // in paise
}

export interface LedgerEntry {
  id: string;
  tenant_id: string;
  party_type: 'customer' | 'supplier';
  party_id: string;
  party_name: string;
  transaction_type: 'sale' | 'purchase' | 'payment' | 'receipt' | 'adjustment';
  amount: number; // in paise, positive = credit, negative = debit
  reference_id?: string;
  reference_type?: string;
  notes?: string;
  created_at: string;
}

export interface CashbookEntry {
  id: string;
  tenant_id: string;
  date: string;
  transaction_type: 'sale' | 'purchase' | 'expense' | 'receipt' | 'payment' | 'opening' | 'closing';
  amount: number; // in paise
  method: 'cash' | 'upi' | 'card' | 'bank';
  reference_id?: string;
  reference_type?: string;
  description: string;
  created_by: string;
  created_at: string;
}

export interface Task {
  id: string;
  tenant_id: string;
  title: string;
  description?: string;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high';
  due_date?: string;
  assigned_to?: string;
  assigned_by: string;
  created_at: string;
  updated_at: string;
}

export interface Note {
  id: string;
  tenant_id: string;
  title: string;
  content: string;
  tags: string[];
  linked_entity_type?: 'product' | 'customer' | 'supplier' | 'invoice' | 'purchase';
  linked_entity_id?: string;
  is_pinned: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  tenant_id: string;
  table_name: string;
  record_id: string;
  action: 'create' | 'update' | 'delete';
  old_values?: Record<string, any>;
  new_values?: Record<string, any>;
  user_id: string;
  created_at: string;
}

// API Response types
export interface ApiResponse<T> {
  data: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  has_more: boolean;
}

// Form types
export interface ProductFormData {
  sku: string;
  name: string;
  description?: string;
  category?: string;
  brand?: string;
  barcode?: string;
  unit: string;
  gst_rate: number;
  mrp: number;
  selling_price: number;
  cost_price: number;
  min_stock: number;
  max_stock?: number;
  current_stock: number;
  is_active: boolean;
}

export interface InvoiceFormData {
  customer_id?: string;
  customer_name?: string;
  customer_phone?: string;
  items: InvoiceItemFormData[];
  discount_amount: number;
  discount_percentage: number;
  payment_method?: 'cash' | 'upi' | 'card' | 'bank' | 'mixed';
  notes?: string;
}

export interface InvoiceItemFormData {
  product_id: string;
  quantity: number;
  unit_price: number;
  discount_amount: number;
  discount_percentage: number;
}

// Utility types
export type PaymentMethod = 'cash' | 'upi' | 'card' | 'bank';
export type TransactionType = 'sale' | 'purchase' | 'adjustment' | 'return' | 'opening';
export type UserRole = 'owner' | 'manager' | 'cashier' | 'stockist' | 'auditor';
export type OrderStatus = 'draft' | 'sent' | 'confirmed' | 'received';
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';
export type TaskPriority = 'low' | 'medium' | 'high';
