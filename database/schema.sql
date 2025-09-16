-- =====================================================
-- SMALLBIZ ERP - COMPLETE DATABASE SCHEMA
-- Supabase Compatible & Idempotent
-- =====================================================
-- Clean up existing objects first
do $$ 
BEGIN
    -- Drop all triggers
    DROP TRIGGER IF EXISTS update_products_updated_at ON products;
    DROP TRIGGER IF EXISTS update_customers_updated_at ON customers;
    DROP TRIGGER IF EXISTS update_suppliers_updated_at ON suppliers;
    DROP TRIGGER IF EXISTS update_orders_updated_at ON orders;
    DROP TRIGGER IF EXISTS update_order_items_updated_at ON order_items;
    DROP TRIGGER IF EXISTS update_invoices_updated_at ON invoices;
    DROP TRIGGER IF EXISTS update_invoice_items_updated_at ON invoice_items;
    DROP TRIGGER IF EXISTS update_ledger_entries_updated_at ON ledger_entries;
    DROP TRIGGER IF EXISTS update_notes_updated_at ON notes;
    DROP TRIGGER IF EXISTS update_tasks_updated_at ON tasks;
    DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
    DROP TRIGGER IF EXISTS update_tenants_updated_at ON tenants;
    
    -- Drop all functions
    DROP FUNCTION IF EXISTS get_current_profile();
    DROP FUNCTION IF EXISTS get_current_tenant_id();
    DROP FUNCTION IF EXISTS user_has_role(TEXT);
    DROP FUNCTION IF EXISTS handle_new_user();
    DROP FUNCTION IF EXISTS update_updated_at_column();
    
    -- Drop all policies
    DROP POLICY IF EXISTS "tenants_all_access" ON tenants;
    DROP POLICY IF EXISTS "profiles_all_access" ON profiles;
    DROP POLICY IF EXISTS "products_tenant_isolation" ON products;
    DROP POLICY IF EXISTS "customers_tenant_isolation" ON customers;
    DROP POLICY IF EXISTS "suppliers_tenant_isolation" ON suppliers;
    DROP POLICY IF EXISTS "orders_tenant_isolation" ON orders;
    DROP POLICY IF EXISTS "order_items_tenant_isolation" ON order_items;
    DROP POLICY IF EXISTS "invoices_tenant_isolation" ON invoices;
    DROP POLICY IF EXISTS "invoice_items_tenant_isolation" ON invoice_items;
    DROP POLICY IF EXISTS "ledger_entries_tenant_isolation" ON ledger_entries;
    DROP POLICY IF EXISTS "notes_tenant_isolation" ON notes;
    DROP POLICY IF EXISTS "tasks_tenant_isolation" ON tasks;
    DROP POLICY IF EXISTS "audit_logs_tenant_isolation" ON audit_logs;
    
    -- Drop all tables
    DROP TABLE IF EXISTS audit_logs CASCADE;
    DROP TABLE IF EXISTS tasks CASCADE;
    DROP TABLE IF EXISTS notes CASCADE;
    DROP TABLE IF EXISTS ledger_entries CASCADE;
    DROP TABLE IF EXISTS invoice_items CASCADE;
    DROP TABLE IF EXISTS invoices CASCADE;
    DROP TABLE IF EXISTS order_items CASCADE;
    DROP TABLE IF EXISTS orders CASCADE;
    DROP TABLE IF EXISTS suppliers CASCADE;
    DROP TABLE IF EXISTS customers CASCADE;
    DROP TABLE IF EXISTS products CASCADE;
    DROP TABLE IF EXISTS profiles CASCADE;
    DROP TABLE IF EXISTS tenants CASCADE;
    
    -- Drop all types
    DROP TYPE IF EXISTS user_role CASCADE;
    DROP TYPE IF EXISTS order_status CASCADE;
    DROP TYPE IF EXISTS invoice_status CASCADE;
    DROP TYPE IF EXISTS ledger_entry_type CASCADE;
    DROP TYPE IF EXISTS task_status CASCADE;
    DROP TYPE IF EXISTS task_priority CASCADE;
    
EXCEPTION WHEN OTHERS THEN
    -- Ignore errors during cleanup
    NULL;
END $$;

-- =====================================================
-- CREATE TYPES
-- =====================================================
do $$ 
BEGIN
    CREATE TYPE user_role AS ENUM ('owner', 'admin', 'manager', 'employee', 'viewer');
EXCEPTION WHEN duplicate_object THEN
    NULL;
END $$;

do $$ 
BEGIN
    CREATE TYPE order_status AS ENUM ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled');
EXCEPTION WHEN duplicate_object THEN
    NULL;
END $$;

do $$ 
BEGIN
    CREATE TYPE invoice_status AS ENUM ('draft', 'sent', 'paid', 'overdue', 'cancelled');
EXCEPTION WHEN duplicate_object THEN
    NULL;
END $$;

do $$ 
BEGIN
    CREATE TYPE ledger_entry_type AS ENUM ('income', 'expense', 'transfer', 'adjustment');
EXCEPTION WHEN duplicate_object THEN
    NULL;
END $$;

do $$ 
BEGIN
    CREATE TYPE task_status AS ENUM ('pending', 'in_progress', 'completed', 'cancelled');
EXCEPTION WHEN duplicate_object THEN
    NULL;
END $$;

do $$ 
BEGIN
    CREATE TYPE task_priority AS ENUM ('low', 'medium', 'high', 'urgent');
EXCEPTION WHEN duplicate_object THEN
    NULL;
END $$;

-- =====================================================
-- GRANT PERMISSIONS
-- =====================================================
do $$ 
BEGIN
    GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;
    GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, anon, authenticated, service_role;
    GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, anon, authenticated, service_role;
    GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO postgres, anon, authenticated, service_role;
EXCEPTION WHEN insufficient_privilege THEN
    NULL;
END $$;

-- =====================================================
-- CREATE TABLES
-- =====================================================
-- Tenants table
create table if not exists tenants (
  id UUID primary key default gen_random_uuid (),
  name VARCHAR(255) not null,
  domain VARCHAR(255) unique,
  settings JSONB default '{}',
  created_at timestamp with time zone default NOW(),
  updated_at timestamp with time zone default NOW()
);

-- Profiles table
create table if not exists profiles (
  id UUID primary key default gen_random_uuid (),
  user_id UUID not null references auth.users (id) on delete CASCADE,
  tenant_id UUID not null references tenants (id) on delete CASCADE,
  name VARCHAR(255) not null,
  email VARCHAR(255) not null,
  role user_role default 'owner',
  avatar_url TEXT,
  settings JSONB default '{}',
  created_at timestamp with time zone default NOW(),
  updated_at timestamp with time zone default NOW(),
  unique (user_id, tenant_id)
);

-- Products table
create table if not exists products (
  id UUID primary key default gen_random_uuid (),
  tenant_id UUID not null references tenants (id) on delete CASCADE,
  name VARCHAR(255) not null,
  description TEXT,
  sku VARCHAR(100) unique,
  barcode VARCHAR(100) unique,
  category VARCHAR(100),
  price DECIMAL(10, 2) not null default 0,
  cost DECIMAL(10, 2) not null default 0,
  stock_quantity INTEGER not null default 0,
  min_stock_level INTEGER default 0,
  max_stock_level INTEGER,
  unit VARCHAR(50) default 'pcs',
  gst_rate DECIMAL(5, 2) default 0,
  hsn_code VARCHAR(20),
  is_active BOOLEAN default true,
  image_url TEXT,
  created_at timestamp with time zone default NOW(),
  updated_at timestamp with time zone default NOW()
);

-- Customers table
create table if not exists customers (
  id UUID primary key default gen_random_uuid (),
  tenant_id UUID not null references tenants (id) on delete CASCADE,
  name VARCHAR(255) not null,
  email VARCHAR(255),
  phone VARCHAR(20),
  address TEXT,
  city VARCHAR(100),
  state VARCHAR(100),
  pincode VARCHAR(10),
  country VARCHAR(100) default 'India',
  gst_number VARCHAR(15),
  credit_limit DECIMAL(10, 2) default 0,
  outstanding_balance DECIMAL(10, 2) default 0,
  is_active BOOLEAN default true,
  notes TEXT,
  created_at timestamp with time zone default NOW(),
  updated_at timestamp with time zone default NOW()
);

-- Suppliers table
create table if not exists suppliers (
  id UUID primary key default gen_random_uuid (),
  tenant_id UUID not null references tenants (id) on delete CASCADE,
  name VARCHAR(255) not null,
  email VARCHAR(255),
  phone VARCHAR(20),
  address TEXT,
  city VARCHAR(100),
  state VARCHAR(100),
  pincode VARCHAR(10),
  country VARCHAR(100) default 'India',
  gst_number VARCHAR(15),
  credit_limit DECIMAL(10, 2) default 0,
  outstanding_balance DECIMAL(10, 2) default 0,
  is_active BOOLEAN default true,
  notes TEXT,
  created_at timestamp with time zone default NOW(),
  updated_at timestamp with time zone default NOW()
);

-- Orders table
create table if not exists orders (
  id UUID primary key default gen_random_uuid (),
  tenant_id UUID not null references tenants (id) on delete CASCADE,
  order_number VARCHAR(50) not null,
  customer_id UUID references customers (id) on delete set null,
  supplier_id UUID references suppliers (id) on delete set null,
  order_date DATE not null default CURRENT_DATE,
  expected_delivery_date DATE,
  status order_status default 'pending',
  subtotal DECIMAL(10, 2) not null default 0,
  tax_amount DECIMAL(10, 2) not null default 0,
  total_amount DECIMAL(10, 2) not null default 0,
  notes TEXT,
  created_at timestamp with time zone default NOW(),
  updated_at timestamp with time zone default NOW(),
  unique (tenant_id, order_number)
);

-- Order Items table
create table if not exists order_items (
  id UUID primary key default gen_random_uuid (),
  tenant_id UUID not null references tenants (id) on delete CASCADE,
  order_id UUID not null references orders (id) on delete CASCADE,
  product_id UUID not null references products (id) on delete CASCADE,
  quantity INTEGER not null,
  unit_price DECIMAL(10, 2) not null,
  total_price DECIMAL(10, 2) not null,
  created_at timestamp with time zone default NOW(),
  updated_at timestamp with time zone default NOW()
);

-- Invoices table
create table if not exists invoices (
  id UUID primary key default gen_random_uuid (),
  tenant_id UUID not null references tenants (id) on delete CASCADE,
  invoice_number VARCHAR(50) not null,
  customer_id UUID references customers (id) on delete set null,
  invoice_date DATE not null default CURRENT_DATE,
  due_date DATE not null,
  status invoice_status default 'draft',
  subtotal DECIMAL(10, 2) not null default 0,
  tax_amount DECIMAL(10, 2) not null default 0,
  total_amount DECIMAL(10, 2) not null default 0,
  paid_amount DECIMAL(10, 2) not null default 0,
  notes TEXT,
  created_at timestamp with time zone default NOW(),
  updated_at timestamp with time zone default NOW(),
  unique (tenant_id, invoice_number)
);

-- Invoice Items table
create table if not exists invoice_items (
  id UUID primary key default gen_random_uuid (),
  tenant_id UUID not null references tenants (id) on delete CASCADE,
  invoice_id UUID not null references invoices (id) on delete CASCADE,
  product_id UUID references products (id) on delete set null,
  description TEXT not null,
  quantity INTEGER not null,
  unit_price DECIMAL(10, 2) not null,
  gst_rate DECIMAL(5, 2) default 0,
  total_price DECIMAL(10, 2) not null,
  created_at timestamp with time zone default NOW(),
  updated_at timestamp with time zone default NOW()
);

-- Ledger Entries table
create table if not exists ledger_entries (
  id UUID primary key default gen_random_uuid (),
  tenant_id UUID not null references tenants (id) on delete CASCADE,
  entry_type ledger_entry_type not null,
  amount DECIMAL(10, 2) not null,
  description TEXT not null,
  reference_id UUID,
  reference_type VARCHAR(50),
  date DATE not null default CURRENT_DATE,
  created_at timestamp with time zone default NOW(),
  updated_at timestamp with time zone default NOW()
);

-- Notes table
create table if not exists notes (
  id UUID primary key default gen_random_uuid (),
  tenant_id UUID not null references tenants (id) on delete CASCADE,
  title VARCHAR(255) not null,
  content TEXT not null,
  tags text[],
  is_important BOOLEAN default false,
  created_at timestamp with time zone default NOW(),
  updated_at timestamp with time zone default NOW()
);

-- Tasks table
create table if not exists tasks (
  id UUID primary key default gen_random_uuid (),
  tenant_id UUID not null references tenants (id) on delete CASCADE,
  title VARCHAR(255) not null,
  description TEXT,
  status task_status default 'pending',
  priority task_priority default 'medium',
  due_date DATE,
  assigned_to UUID references profiles (id) on delete set null,
  created_by UUID not null references profiles (id) on delete CASCADE,
  created_at timestamp with time zone default NOW(),
  updated_at timestamp with time zone default NOW()
);

-- Audit Logs table
create table if not exists audit_logs (
  id UUID primary key default gen_random_uuid (),
  tenant_id UUID not null references tenants (id) on delete CASCADE,
  profile_id UUID not null references profiles (id) on delete CASCADE,
  table_name VARCHAR(100) not null,
  record_id UUID not null,
  action VARCHAR(20) not null,
  old_values JSONB,
  new_values JSONB,
  created_at timestamp with time zone default NOW()
);

-- =====================================================
-- CREATE INDEXES
-- =====================================================
do $$ 
BEGIN
    CREATE INDEX IF NOT EXISTS idx_products_tenant_id ON products(tenant_id);
    CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
    CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode);
    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
    CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);
    CREATE INDEX IF NOT EXISTS idx_customers_tenant_id ON customers(tenant_id);
    CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email);
    CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);
    CREATE INDEX IF NOT EXISTS idx_suppliers_tenant_id ON suppliers(tenant_id);
    CREATE INDEX IF NOT EXISTS idx_orders_tenant_id ON orders(tenant_id);
    CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON orders(customer_id);
    CREATE INDEX IF NOT EXISTS idx_orders_supplier_id ON orders(supplier_id);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
    CREATE INDEX IF NOT EXISTS idx_order_items_tenant_id ON order_items(tenant_id);
    CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
    CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON order_items(product_id);
    CREATE INDEX IF NOT EXISTS idx_invoices_tenant_id ON invoices(tenant_id);
    CREATE INDEX IF NOT EXISTS idx_invoices_customer_id ON invoices(customer_id);
    CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
    CREATE INDEX IF NOT EXISTS idx_invoice_items_tenant_id ON invoice_items(tenant_id);
    CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice_id ON invoice_items(invoice_id);
    CREATE INDEX IF NOT EXISTS idx_ledger_entries_tenant_id ON ledger_entries(tenant_id);
    CREATE INDEX IF NOT EXISTS idx_ledger_entries_type ON ledger_entries(entry_type);
    CREATE INDEX IF NOT EXISTS idx_ledger_entries_date ON ledger_entries(date);
    CREATE INDEX IF NOT EXISTS idx_notes_tenant_id ON notes(tenant_id);
    CREATE INDEX IF NOT EXISTS idx_tasks_tenant_id ON tasks(tenant_id);
    CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
    CREATE INDEX IF NOT EXISTS idx_tasks_priority ON tasks(priority);
    CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON tasks(assigned_to);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant_id ON audit_logs(tenant_id);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_table_name ON audit_logs(table_name);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_record_id ON audit_logs(record_id);
    CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON profiles(user_id);
    CREATE INDEX IF NOT EXISTS idx_profiles_tenant_id ON profiles(tenant_id);
EXCEPTION WHEN undefined_column THEN
    NULL;
END $$;

-- =====================================================
-- CREATE FUNCTIONS
-- =====================================================
-- Function to update updated_at column
create or replace function update_updated_at_column () RETURNS TRIGGER as $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to get current profile
create or replace function get_current_profile () RETURNS UUID as $$
DECLARE
    profile_id UUID;
BEGIN
    SELECT id INTO profile_id
    FROM profiles
    WHERE user_id = auth.uid()
    LIMIT 1;
    
    RETURN profile_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get current tenant ID
create or replace function get_current_tenant_id () RETURNS UUID as $$
DECLARE
    tenant_id UUID;
BEGIN
    SELECT p.tenant_id INTO tenant_id
    FROM profiles p
    WHERE p.user_id = auth.uid()
    LIMIT 1;
    
    RETURN tenant_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check user role
create or replace function user_has_role (required_role TEXT) RETURNS BOOLEAN as $$
DECLARE
    user_role TEXT;
BEGIN
    SELECT p.role::TEXT INTO user_role
    FROM profiles p
    WHERE p.user_id = auth.uid()
    LIMIT 1;
    
    RETURN user_role = required_role;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to handle new user creation
create or replace function handle_new_user () RETURNS TRIGGER as $$
DECLARE
    new_tenant_id UUID;
    new_profile_id UUID;
BEGIN
    -- Create a new tenant for the user
    INSERT INTO tenants (name, domain)
    VALUES (COALESCE(NEW.raw_user_meta_data->>'name', 'My Business'), NULL)
    RETURNING id INTO new_tenant_id;
    
    -- Create a profile for the user
    INSERT INTO profiles (user_id, tenant_id, name, email, role)
    VALUES (
        NEW.id,
        new_tenant_id,
        COALESCE(NEW.raw_user_meta_data->>'name', 'User'),
        NEW.email,
        'owner'
    )
    RETURNING id INTO new_profile_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- CREATE TRIGGERS
-- =====================================================
-- Updated_at triggers
do $$ 
BEGIN
    CREATE TRIGGER update_products_updated_at
        BEFORE UPDATE ON products
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
        
    CREATE TRIGGER update_customers_updated_at
        BEFORE UPDATE ON customers
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
        
    CREATE TRIGGER update_suppliers_updated_at
        BEFORE UPDATE ON suppliers
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
        
    CREATE TRIGGER update_orders_updated_at
        BEFORE UPDATE ON orders
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
        
    CREATE TRIGGER update_order_items_updated_at
        BEFORE UPDATE ON order_items
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
        
    CREATE TRIGGER update_invoices_updated_at
        BEFORE UPDATE ON invoices
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
        
    CREATE TRIGGER update_invoice_items_updated_at
        BEFORE UPDATE ON invoice_items
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
        
    CREATE TRIGGER update_ledger_entries_updated_at
        BEFORE UPDATE ON ledger_entries
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
        
    CREATE TRIGGER update_notes_updated_at
        BEFORE UPDATE ON notes
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
        
    CREATE TRIGGER update_tasks_updated_at
        BEFORE UPDATE ON tasks
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
        
    CREATE TRIGGER update_profiles_updated_at
        BEFORE UPDATE ON profiles
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
        
    CREATE TRIGGER update_tenants_updated_at
        BEFORE UPDATE ON tenants
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
EXCEPTION WHEN duplicate_object THEN
    NULL;
END $$;

-- New user trigger (to be created manually in Supabase dashboard)
-- This is commented out as it requires superuser privileges
/*
do $$ 
BEGIN
    CREATE TRIGGER on_auth_user_created
        AFTER INSERT ON auth.users
        FOR EACH ROW
        EXECUTE FUNCTION handle_new_user();
EXCEPTION WHEN duplicate_object THEN
    NULL;
END $$;
*/

-- =====================================================
-- ENABLE ROW LEVEL SECURITY
-- =====================================================
alter table tenants ENABLE row LEVEL SECURITY;

alter table profiles ENABLE row LEVEL SECURITY;

alter table products ENABLE row LEVEL SECURITY;

alter table customers ENABLE row LEVEL SECURITY;

alter table suppliers ENABLE row LEVEL SECURITY;

alter table orders ENABLE row LEVEL SECURITY;

alter table order_items ENABLE row LEVEL SECURITY;

alter table invoices ENABLE row LEVEL SECURITY;

alter table invoice_items ENABLE row LEVEL SECURITY;

alter table ledger_entries ENABLE row LEVEL SECURITY;

alter table notes ENABLE row LEVEL SECURITY;

alter table tasks ENABLE row LEVEL SECURITY;

alter table audit_logs ENABLE row LEVEL SECURITY;

-- =====================================================
-- CREATE RLS POLICIES
-- =====================================================
-- Tenants policies
create policy "tenants_all_access" on tenants for all to authenticated using (true)
with
  check (true);

-- Profiles policies
create policy "profiles_all_access" on profiles for all to authenticated using (true)
with
  check (true);

-- Products policies
create policy "products_tenant_isolation" on products for all to authenticated using (tenant_id = get_current_tenant_id ())
with
  check (tenant_id = get_current_tenant_id ());

-- Customers policies
create policy "customers_tenant_isolation" on customers for all to authenticated using (tenant_id = get_current_tenant_id ())
with
  check (tenant_id = get_current_tenant_id ());

-- Suppliers policies
create policy "suppliers_tenant_isolation" on suppliers for all to authenticated using (tenant_id = get_current_tenant_id ())
with
  check (tenant_id = get_current_tenant_id ());

-- Orders policies
create policy "orders_tenant_isolation" on orders for all to authenticated using (tenant_id = get_current_tenant_id ())
with
  check (tenant_id = get_current_tenant_id ());

-- Order Items policies
create policy "order_items_tenant_isolation" on order_items for all to authenticated using (tenant_id = get_current_tenant_id ())
with
  check (tenant_id = get_current_tenant_id ());

-- Invoices policies
create policy "invoices_tenant_isolation" on invoices for all to authenticated using (tenant_id = get_current_tenant_id ())
with
  check (tenant_id = get_current_tenant_id ());

-- Invoice Items policies
create policy "invoice_items_tenant_isolation" on invoice_items for all to authenticated using (tenant_id = get_current_tenant_id ())
with
  check (tenant_id = get_current_tenant_id ());

-- Ledger Entries policies
create policy "ledger_entries_tenant_isolation" on ledger_entries for all to authenticated using (tenant_id = get_current_tenant_id ())
with
  check (tenant_id = get_current_tenant_id ());

-- Notes policies
create policy "notes_tenant_isolation" on notes for all to authenticated using (tenant_id = get_current_tenant_id ())
with
  check (tenant_id = get_current_tenant_id ());

-- Tasks policies
create policy "tasks_tenant_isolation" on tasks for all to authenticated using (tenant_id = get_current_tenant_id ())
with
  check (tenant_id = get_current_tenant_id ());

-- Audit Logs policies
create policy "audit_logs_tenant_isolation" on audit_logs for all to authenticated using (tenant_id = get_current_tenant_id ())
with
  check (tenant_id = get_current_tenant_id ());

-- =====================================================
-- FINAL PERMISSIONS GRANT
-- =====================================================
do $$ 
BEGIN
    GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;
    GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, anon, authenticated, service_role;
    GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, anon, authenticated, service_role;
    GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO postgres, anon, authenticated, service_role;
EXCEPTION WHEN insufficient_privilege THEN
    NULL;
END $$;

-- =====================================================
-- SCHEMA COMPLETED
-- =====================================================
-- Insert a sample tenant for testing
insert into
  tenants (id, name, domain)
values
  (
    '00000000-0000-0000-0000-000000000001',
    'Demo Business',
    'demo.smallbiz.com'
  )
on conflict (id) do nothing;

-- Success message
do $$ 
BEGIN
    RAISE NOTICE 'SmallBiz ERP Database Schema Successfully Created!';
    RAISE NOTICE 'All tables, indexes, triggers, and policies are ready.';
    RAISE NOTICE 'Row Level Security is enabled for multi-tenancy.';
    RAISE NOTICE 'New user signup will require manual trigger setup in Supabase dashboard.';
END $$;