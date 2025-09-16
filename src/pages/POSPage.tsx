import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { 
  Search, 
  Plus, 
  Minus, 
  Trash2, 
  ShoppingCart,
  CreditCard,
  Smartphone,
  Banknote,
  Percent,
  Calculator,
  Scan,
  User
} from 'lucide-react';
import { formatCurrency, calculateLineItemTotal } from '@/lib/utils/money';
import { useProducts, useSearchProducts } from '@/hooks/useProducts';
import { useCreateInvoice } from '@/hooks/useInvoices';
import { useCustomers } from '@/hooks/useCustomers';
import { pdf } from '@react-pdf/renderer';
import { InvoiceDoc } from '@/lib/pdf/InvoiceDoc';
import { uploadInvoicePDF, getTenantLogoUrl } from '@/lib/api/storage';
import { useAuth } from '@/contexts/AuthContext';
import { openWhatsApp } from '@/lib/utils/share';
import { BarcodeScanner } from '@/lib/utils/barcode';
import { toast } from 'sonner';

interface CartItem {
  id: string;
  productId: string;
  name: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  discountPercentage: number;
  gstRate: number;
}

export const POSPage = () => {
  const { profile } = useAuth();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [invoiceDiscount, setInvoiceDiscount] = useState(0);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [showCalculator, setShowCalculator] = useState(false);
  const [calcDisplay, setCalcDisplay] = useState('');
  const [lastInvoiceLink, setLastInvoiceLink] = useState<string | null>(null);
  const [lastInvoiceNumber, setLastInvoiceNumber] = useState<string | null>(null);

  // Data hooks
  const { data: products = [], isLoading: productsLoading } = useProducts();
  const { data: searchResults = [], isLoading: searchLoading } = useSearchProducts(searchQuery);
  const { data: customers = [] } = useCustomers();
  const createInvoiceMutation = useCreateInvoice();

  // Use search results if query exists, otherwise use all products
  const filteredProducts = searchQuery.length > 2 ? searchResults : products;

  // Add product to cart
  const addToCart = (product: any) => {
    // Check if product has sufficient stock
    if (product.current_stock <= 0) {
      toast.error('Product is out of stock');
      return;
    }

    const existingItem = cart.find(item => item.productId === product.id);
    
    if (existingItem) {
      // Check if adding one more would exceed stock
      if (existingItem.quantity >= product.current_stock) {
        toast.error('Insufficient stock');
        return;
      }
      updateQuantity(existingItem.id, existingItem.quantity + 1);
    } else {
      const newItem: CartItem = {
        id: Date.now().toString(),
        productId: product.id,
        name: product.name,
        sku: product.sku,
        quantity: 1,
        unitPrice: product.selling_price,
        discountPercentage: 0,
        gstRate: product.gst_rate,
      };
      setCart([...cart, newItem]);
    }
  };

  // Update quantity
  const updateQuantity = (itemId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(itemId);
      return;
    }
    
    setCart(cart.map(item =>
      item.id === itemId ? { ...item, quantity: newQuantity } : item
    ));
  };

  // Remove from cart
  const removeFromCart = (itemId: string) => {
    setCart(cart.filter(item => item.id !== itemId));
  };

  // Update discount for item
  const updateItemDiscount = (itemId: string, discountPercentage: number) => {
    setCart(cart.map(item =>
      item.id === itemId ? { ...item, discountPercentage } : item
    ));
  };

  // Calculate totals
  const calculateTotals = () => {
    let subtotal = 0;
    let totalDiscount = 0;
    let totalTax = 0;

    cart.forEach(item => {
      const lineTotal = calculateLineItemTotal(
        item.quantity,
        item.unitPrice,
        item.discountPercentage,
        item.gstRate
      );
      
      subtotal += lineTotal.subtotal;
      totalDiscount += lineTotal.discountAmount;
      totalTax += lineTotal.taxAmount;
    });

    const invoiceDiscountAmount = (subtotal * invoiceDiscount) / 100;
    const finalSubtotal = subtotal - invoiceDiscountAmount;
    const total = finalSubtotal + totalTax;

    return {
      subtotal,
      invoiceDiscountAmount,
      totalDiscount,
      totalTax,
      total,
    };
  };

  const totals = calculateTotals();

  // Listen for scanner trigger from bottom navigation
  useEffect(() => {
    const handleOpenScanner = () => setShowScanner(true);
    window.addEventListener('openScanner', handleOpenScanner);
    return () => window.removeEventListener('openScanner', handleOpenScanner);
  }, []);

  // Handle barcode scan
  const handleBarcodeScan = (code: string) => {
    const product = products.find((p: any) => p.barcode === code);
    if (product) {
      addToCart(product);
      toast.success(`Added ${product.name} to cart`);
    } else {
      toast.error('Product not found');
    }
    setShowScanner(false);
  };

  // Process payment
  const processPayment = async (method: 'cash' | 'upi' | 'card' | 'bank') => {
    if (cart.length === 0) {
      toast.error('Cart is empty');
      return;
    }

    setIsProcessingPayment(true);

    try {
      // Prepare invoice data
      const invoiceData = {
        customer_id: customerId || undefined,
        customer_name: customerName || undefined,
        customer_phone: customerPhone || undefined,
        items: cart.map(item => ({
          product_id: item.productId,
          quantity: item.quantity,
          unit_price: item.unitPrice,
          discount_amount: calculateLineItemTotal(
            item.quantity,
            item.unitPrice,
            item.discountPercentage,
            item.gstRate
          ).discountAmount,
          discount_percentage: item.discountPercentage,
        })),
        discount_amount: totals.invoiceDiscountAmount,
        discount_percentage: invoiceDiscount,
        payment_method: method,
        notes: '',
      };

      // Create invoice
      const invoice = await createInvoiceMutation.mutateAsync(invoiceData);

      // Build InvoiceItem array compatible with PDF
      const pdfItems = cart.map(item => ({
        id: item.id,
        invoice_id: invoice.id,
        product_id: item.productId,
        product_name: item.name,
        product_sku: item.sku,
        quantity: item.quantity,
        unit_price: item.unitPrice,
        discount_amount: calculateLineItemTotal(
          item.quantity,
          item.unitPrice,
          item.discountPercentage,
          item.gstRate
        ).discountAmount,
        discount_percentage: item.discountPercentage,
        tax_amount: calculateLineItemTotal(
          item.quantity,
          item.unitPrice,
          item.discountPercentage,
          item.gstRate
        ).taxAmount,
        total_amount: calculateLineItemTotal(
          item.quantity,
          item.unitPrice,
          item.discountPercentage,
          item.gstRate
        ).total,
      }));

      // Generate production PDF using react-pdf (include business logo if available)
      const tenantId = profile?.tenant_id;
      const logoUrl = tenantId ? getTenantLogoUrl(tenantId) : null;
      const doc = (
        <InvoiceDoc
          invoice={invoice}
          items={pdfItems as any}
          customer={customerId ? customers.find((c: any) => c.id === customerId) : undefined}
          business={{ logoUrl: logoUrl || undefined }}
        />
      );
      const pdfBlob = await pdf(doc).toBlob();

      // Upload to Supabase Storage and get signed URL
      if (!tenantId) throw new Error('Missing tenant. Please re-login.');
      const signedUrl = await uploadInvoicePDF(tenantId, invoice.id, pdfBlob, `invoice-${invoice.invoice_number}.pdf`);

      // Save for persistent Share/Download panel
      setLastInvoiceLink(signedUrl);
      setLastInvoiceNumber(invoice.invoice_number);

      // Offer to share now
      const wantShare = window.confirm('Invoice created. Share via WhatsApp now?');
      if (wantShare) {
        const msg = `Invoice ${invoice.invoice_number}\nTotal: ${formatCurrency(invoice.total_amount)}\n${signedUrl}`;
        openWhatsApp(msg);
      }

      // Clear cart after successful payment
      setCart([]);
      setCustomerName('');
      setCustomerPhone('');
      setCustomerId(null);
      setInvoiceDiscount(0);
      setSearchQuery('');

      toast.success(`Payment processed successfully! Invoice: ${invoice.invoice_number}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to process payment');
    } finally {
      setIsProcessingPayment(false);
    }
  };

  return (
    <div className="space-y-6">
      {lastInvoiceLink && lastInvoiceNumber && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded flex items-center justify-between">
          <div className="text-sm">Invoice <strong>{lastInvoiceNumber}</strong> ready.</div>
          <div className="space-x-2">
            <Button variant="outline" size="sm" onClick={() => window.open(lastInvoiceLink!, '_blank')}>Download</Button>
            <Button size="sm" onClick={() => openWhatsApp(`Invoice ${lastInvoiceNumber}\n${lastInvoiceLink}`)}>Share</Button>
            <Button variant="ghost" size="sm" onClick={() => { setLastInvoiceLink(null); setLastInvoiceNumber(null); }}>Dismiss</Button>
          </div>
        </div>
      )}
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Point of Sale</h1>
          <p className="text-gray-600">Process sales and manage transactions</p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" size="sm" onClick={() => setShowCalculator(true)}>
            <Calculator className="h-4 w-4 mr-2" />
            Calculator
          </Button>
          <Button size="sm">
            <ShoppingCart className="h-4 w-4 mr-2" />
            Recent Sales
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Product Search & Selection */}
        <div className="lg:col-span-2 space-y-4">
          {/* Search */}
          <Card>
            <CardHeader>
              <CardTitle>Search Products</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search by name or SKU..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </CardContent>
          </Card>

          {/* Products Grid */}
          <Card>
            <CardHeader>
              <CardTitle>Products</CardTitle>
              <CardDescription>Click to add to cart</CardDescription>
            </CardHeader>
            <CardContent>
              {(productsLoading || searchLoading) ? (
                <div className="text-center py-8 text-gray-500">Loading products...</div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {filteredProducts.map((product: any) => (
                    <Button
                      key={product.id}
                      variant="outline"
                      className="h-auto p-4 flex flex-col items-start space-y-2 hover:bg-blue-50"
                      onClick={() => addToCart(product)}
                    >
                      <div className="font-medium text-sm">{product.name}</div>
                      <div className="text-xs text-gray-600">{product.sku}</div>
                      <div className="text-sm font-semibold text-blue-600">
                        {formatCurrency(product.selling_price)}
                      </div>
                    </Button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Cart & Checkout */}
        <div className="space-y-4">
          {/* Customer Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <User className="h-4 w-4" />
                <span>Customer Information</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <label className="text-sm font-medium">Select Customer</label>
                <select
                  value={customerId || ''}
                  onChange={(e) => {
                    const selectedCustomer = customers.find((c: any) => c.id === e.target.value);
                    setCustomerId(e.target.value || null);
                    setCustomerName(selectedCustomer?.name || '');
                    setCustomerPhone(selectedCustomer?.phone || '');
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                >
                  <option value="">Walk-in Customer</option>
                  {customers.map((customer: any) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name} {customer.phone && `(${customer.phone})`}
                    </option>
                  ))}
                </select>
              </div>
              <Input
                placeholder="Customer Name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
              <Input
                placeholder="Phone Number"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
              />
            </CardContent>
          </Card>

          {/* Cart Items */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Cart ({cart.length})</span>
                {cart.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setCart([])}
                    className="text-red-600 hover:text-red-700"
                  >
                    Clear All
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {cart.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <ShoppingCart className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>Cart is empty</p>
                  <p className="text-sm">Add products to get started</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => {
                    const lineTotal = calculateLineItemTotal(
                      item.quantity,
                      item.unitPrice,
                      item.discountPercentage,
                      item.gstRate
                    );
                    
                    return (
                      <div key={item.id} className="border rounded-lg p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="font-medium text-sm">{item.name}</div>
                            <div className="text-xs text-gray-600">{item.sku}</div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeFromCart(item.id)}
                            className="text-red-600 hover:text-red-700 p-1"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="text-sm font-medium w-8 text-center">
                            {item.quantity}
                          </span>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                        
                        <div className="flex items-center space-x-2">
                          <Input
                            type="number"
                            placeholder="Discount %"
                            value={item.discountPercentage}
                            onChange={(e) => updateItemDiscount(item.id, parseFloat(e.target.value) || 0)}
                            className="text-xs h-8"
                          />
                          <span className="text-xs text-gray-600">%</span>
                        </div>
                        
                        <div className="text-right">
                          <div className="text-sm font-semibold">
                            {formatCurrency(lineTotal.total)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Invoice Discount */}
          {cart.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Percent className="h-4 w-4" />
                  <span>Invoice Discount</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-2">
                  <Input
                    type="number"
                    placeholder="Discount %"
                    value={invoiceDiscount}
                    onChange={(e) => setInvoiceDiscount(parseFloat(e.target.value) || 0)}
                  />
                  <span className="text-sm text-gray-600">%</span>
                </div>
                {invoiceDiscount > 0 && (
                  <div className="mt-2 text-sm text-gray-600">
                    Discount: {formatCurrency(totals.invoiceDiscountAmount)}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Totals & Payment */}
          {cart.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Payment Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>{formatCurrency(totals.subtotal)}</span>
                  </div>
                  {totals.invoiceDiscountAmount > 0 && (
                    <div className="flex justify-between text-red-600">
                      <span>Invoice Discount:</span>
                      <span>-{formatCurrency(totals.invoiceDiscountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Tax:</span>
                    <span>{formatCurrency(totals.totalTax)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-lg border-t pt-2">
                    <span>Total:</span>
                    <span>{formatCurrency(totals.total)}</span>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    onClick={() => processPayment('cash')}
                    className="bg-green-600 hover:bg-green-700"
                    disabled={isProcessingPayment}
                  >
                    <Banknote className="h-4 w-4 mr-2" />
                    Cash
                  </Button>
                  <Button
                    onClick={() => processPayment('upi')}
                    className="bg-blue-600 hover:bg-blue-700"
                    disabled={isProcessingPayment}
                  >
                    <Smartphone className="h-4 w-4 mr-2" />
                    UPI
                  </Button>
                  <Button
                    onClick={() => processPayment('card')}
                    variant="outline"
                    disabled={isProcessingPayment}
                  >
                    <CreditCard className="h-4 w-4 mr-2" />
                    Card
                  </Button>
                  <Button
                    onClick={() => processPayment('bank')}
                    variant="outline"
                    disabled={isProcessingPayment}
                  >
                    <Banknote className="h-4 w-4 mr-2" />
                    Bank
                  </Button>
                </div>
                
                {isProcessingPayment && (
                  <div className="text-center text-sm text-gray-600">
                    Processing payment...
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Barcode Scanner Dialog */}
      <Dialog open={showScanner} onOpenChange={setShowScanner}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <Scan className="h-5 w-5" />
              <span>Scan Barcode</span>
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div id="barcode-scanner" className="w-full h-64 bg-gray-100 rounded-lg flex items-center justify-center">
              <div className="text-center text-gray-600">
                <Scan className="h-12 w-12 mx-auto mb-2" />
                <p>Camera will start here</p>
                <p className="text-sm">Point camera at barcode</p>
              </div>
            </div>
            <div className="flex space-x-2">
              <Button
                onClick={() => {
                  BarcodeScanner.startScanning(
                    handleBarcodeScan,
                    (error) => toast.error(error)
                  );
                }}
                className="flex-1"
              >
                Start Scanning
              </Button>
              <Button
                onClick={() => {
                  BarcodeScanner.stopScanning();
                  setShowScanner(false);
                }}
                variant="outline"
                className="flex-1"
              >
                Stop
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Calculator Dialog */}
      <Dialog open={showCalculator} onOpenChange={setShowCalculator}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Calculator</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <input
              className="w-full px-3 py-2 border rounded-md text-right text-lg"
              value={calcDisplay}
              onChange={(e) => {
                const v = e.target.value;
                // Allow only numbers, operators and dots/parentheses
                if (/^[0-9+\-*/().\s]*$/.test(v)) setCalcDisplay(v);
              }}
              placeholder="0"
            />
            <div className="grid grid-cols-4 gap-2">
              {['7','8','9','/','4','5','6','*','1','2','3','-','0','.','=','+'].map((k) => (
                <Button key={k} variant={k==='=' ? 'default' : 'outline'} onClick={() => {
                  if (k === '=') {
                    try {
                      const expr = calcDisplay.trim();
                      if (!expr) return;
                      if (!/^[0-9+\-*/().\s]+$/.test(expr)) throw new Error('Invalid');
                      // Evaluate safely by restricting characters
                      // eslint-disable-next-line no-new-func
                      const result = Function(`"use strict"; return (${expr})`)();
                      setCalcDisplay(String(result));
                    } catch {
                      setCalcDisplay('Error');
                    }
                  } else {
                    setCalcDisplay((d) => (d === 'Error' ? k : d + k));
                  }
                }}>{k}</Button>
              ))}
              <Button variant="destructive" className="col-span-2" onClick={() => setCalcDisplay('')}>C</Button>
              <Button variant="outline" className="col-span-2" onClick={() => setShowCalculator(false)}>Close</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
