# SmallBiz ERP - Complete Business Management Solution

A comprehensive ERP system built for small businesses with React, TypeScript, Supabase, and Clerk authentication.

## 🚀 Features

### Core Modules
- **Point of Sale (POS)** - Fast billing with search/scan, discounts, GST, and multiple payment methods
- **Inventory Management** - Product catalog, stock tracking, low-stock alerts, and barcode support
- **Purchase Orders** - Supplier management, order lists, and GRN processing
- **Ledger & Cashbook** - Customer/supplier accounts, payment tracking, and cash flow management
- **Reports & Analytics** - Sales summaries, stock valuation, P&L, and GST reports
- **Tasks & Notes** - Daily task management and important information storage

### Key Features
- 🔐 **Secure Authentication** - Clerk integration with email/OTP and social login
- 📱 **Mobile-First Design** - Responsive UI optimized for mobile devices
- 🔄 **Offline Support** - Works offline with local caching and sync when online
- 💰 **Multi-Currency Support** - All amounts handled in paise for precision
- 🏷️ **GST Compliance** - Built-in GST calculations and reporting
- 📊 **Real-time Updates** - Live data synchronization with Supabase
- 🎨 **Modern UI** - Beautiful interface with shadcn/ui components
- 🌐 **PWA Ready** - Install as a native app on any device

## 🛠️ Tech Stack

### Frontend
- **React 19** - Latest React with modern features
- **TypeScript** - Type-safe development
- **Vite** - Fast build tool and dev server
- **Tailwind CSS** - Utility-first CSS framework
- **shadcn/ui** - High-quality React components
- **React Router** - Client-side routing
- **TanStack Query** - Data fetching and caching

### Backend & Database
- **Supabase** - Backend-as-a-Service with PostgreSQL
- **Row Level Security (RLS)** - Multi-tenant data isolation
- **Edge Functions** - Serverless functions for complex operations
- **Realtime** - Live data synchronization

### Authentication & Security
- **Clerk** - Modern authentication with multiple providers
- **JWT Tokens** - Secure session management
- **Row Level Security** - Database-level access control

### Additional Tools
- **localforage** - Offline data storage
- **react-pdf** - PDF generation for invoices
- **quagga/jsbarcode** - Barcode scanning and generation
- **PWA** - Progressive Web App capabilities

## 📦 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd smallbiz-erp
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp env.example .env.local
   ```
   
   Update the following variables in `.env.local`:
   ```env
   VITE_SUPABASE_URL=your-supabase-url
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   VITE_CLERK_PUBLISHABLE_KEY=your-clerk-publishable-key
   ```

4. **Set up Supabase**
   - Create a new Supabase project
   - Run the database migrations (see Database Setup section)
   - Enable Row Level Security on all tables

5. **Set up Clerk**
   - Create a Clerk application
   - Configure authentication providers
   - Set up webhooks for user synchronization

6. **Start the development server**
   ```bash
   npm run dev
   ```

## 🗄️ Database Setup

The application uses Supabase with PostgreSQL. Here's the core schema:

### Key Tables
- `tenants` - Business/organization information
- `profiles` - User profiles linked to Clerk authentication
- `products` - Product catalog with inventory tracking
- `stock_ledger` - Stock movement history
- `invoices` & `invoice_items` - Sales transactions
- `purchases` & `purchase_items` - Purchase transactions
- `customers` & `suppliers` - Party management
- `ledger_entries` - Account ledger
- `cashbook_entries` - Cash flow tracking
- `tasks` & `notes` - Productivity tools

### Row Level Security (RLS)
All tables implement RLS policies to ensure data isolation between tenants:

```sql
-- Example RLS policy
CREATE POLICY "tenant_isolation" ON products
FOR ALL USING (
  tenant_id = (SELECT tenant_id FROM profiles WHERE id = auth.uid())
);
```

## 🏗️ Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── ui/             # shadcn/ui components
│   ├── layout/         # Layout components
│   ├── forms/          # Form components
│   └── modals/         # Modal components
├── pages/              # Page components
├── hooks/              # Custom React hooks
├── lib/                # Utilities and configurations
│   ├── api/           # API clients (Supabase, Clerk)
│   ├── types/         # TypeScript type definitions
│   └── utils/         # Utility functions
├── store/              # State management
└── contexts/           # React contexts
```

## 🚀 Deployment

### Vercel (Recommended)
1. Connect your GitHub repository to Vercel
2. Set environment variables in Vercel dashboard
3. Deploy automatically on push to main branch

### Manual Deployment
1. Build the application:
   ```bash
   npm run build
   ```
2. Deploy the `dist` folder to your hosting provider

## 📱 PWA Features

The application is configured as a Progressive Web App with:
- **Offline Support** - Core functionality works without internet
- **App Installation** - Install on mobile devices and desktops
- **Push Notifications** - Real-time updates (optional)
- **Background Sync** - Data synchronization when connection is restored

## 🔧 Configuration

### Environment Variables
- `VITE_SUPABASE_URL` - Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY` - Supabase anonymous key
- `VITE_CLERK_PUBLISHABLE_KEY` - Clerk publishable key
- `VITE_APP_NAME` - Application name
- `VITE_APP_VERSION` - Application version

### Customization
- **Themes** - Modify Tailwind CSS configuration
- **Components** - Customize shadcn/ui components
- **Business Logic** - Extend API functions in `src/lib/api/`

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/new-feature`
3. Commit changes: `git commit -am 'Add new feature'`
4. Push to branch: `git push origin feature/new-feature`
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Create an issue on GitHub
- Check the documentation
- Contact the development team

## 🗺️ Roadmap

### Phase 1 (Current)
- ✅ Basic POS functionality
- ✅ Inventory management
- ✅ User authentication
- ✅ Basic reporting

### Phase 2 (Upcoming)
- 🔄 Advanced reporting
- 🔄 Multi-location support
- 🔄 Advanced inventory features
- 🔄 Integration with external services

### Phase 3 (Future)
- 📋 Advanced analytics
- 📋 Multi-currency support
- 📋 Advanced workflow automation
- 📋 Mobile app development

---

**SmallBiz ERP** - Empowering small businesses with modern technology.