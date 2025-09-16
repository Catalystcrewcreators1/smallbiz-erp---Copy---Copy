import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Plus, Minus, Trash2, Package } from 'lucide-react';
import { formatCurrency } from '@/lib/utils/money';

const orderListSchema = z.object({
  supplier_id: z.string().min(1, 'Supplier is required'),
  supplier_name: z.string().min(1, 'Supplier name is required'),
  notes: z.string().optional(),
  items: z.array(z.object({
    product_id: z.string(),
    product_name: z.string(),
    product_sku: z.string(),
    quantity: z.number().min(1),
    expected_rate: z.number().min(0).optional(),
  })).min(1, 'At least one item is required'),
});

interface OrderListFormProps {
  initialData?: any;
  suppliers: any[];
  lowStockProducts: any[];
  onSubmit: (data: any) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const OrderListForm: React.FC<OrderListFormProps> = ({
  initialData,
  suppliers,
  lowStockProducts,
  onSubmit,
  onCancel,
  isLoading = false,
}) => {
  const [selectedSupplier, setSelectedSupplier] = useState<any>(null);
  const [orderItems, setOrderItems] = useState<any[]>(
    initialData?.items || lowStockProducts.map(product => ({
      product_id: product.id,
      product_name: product.name,
      product_sku: product.sku,
      quantity: product.min_stock - product.current_stock,
      expected_rate: product.cost_price,
    }))
  );

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(orderListSchema),
    defaultValues: {
      supplier_id: initialData?.supplier_id || '',
      supplier_name: initialData?.supplier_name || '',
      notes: initialData?.notes || '',
      items: orderItems,
    },
  });

  const supplierId = watch('supplier_id');

  // Update supplier name when supplier is selected
  React.useEffect(() => {
    if (supplierId) {
      const supplier = suppliers.find(s => s.id === supplierId);
      if (supplier) {
        setValue('supplier_name', supplier.name);
        setSelectedSupplier(supplier);
      }
    }
  }, [supplierId, suppliers, setValue]);

  const handleFormSubmit = (data: any) => {
    onSubmit({
      ...data,
      items: orderItems,
    });
  };

  const addProduct = (product: any) => {
    const existingItem = orderItems.find(item => item.product_id === product.id);
    if (existingItem) {
      setOrderItems(items =>
        items.map(item =>
          item.product_id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      setOrderItems(items => [
        ...items,
        {
          product_id: product.id,
          product_name: product.name,
          product_sku: product.sku,
          quantity: 1,
          expected_rate: product.cost_price,
        },
      ]);
    }
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeProduct(productId);
    } else {
      setOrderItems(items =>
        items.map(item =>
          item.product_id === productId
            ? { ...item, quantity }
            : item
        )
      );
    }
  };

  const removeProduct = (productId: string) => {
    setOrderItems(items => items.filter(item => item.product_id !== productId));
  };

  const updateExpectedRate = (productId: string, rate: number) => {
    setOrderItems(items =>
      items.map(item =>
        item.product_id === productId
          ? { ...item, expected_rate: rate }
          : item
      )
    );
  };

  const totalAmount = orderItems.reduce(
    (sum, item) => sum + (item.quantity * (item.expected_rate || 0)),
    0
  );

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Supplier Selection */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Supplier Information</h3>
          
          <div className="space-y-2">
            <Label htmlFor="supplier_id">Supplier *</Label>
            <select
              id="supplier_id"
              {...register('supplier_id')}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            >
              <option value="">Select Supplier</option>
              {suppliers.map(supplier => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </option>
              ))}
            </select>
            {errors.supplier_id && (
              <p className="text-sm text-red-600">{errors.supplier_id.message}</p>
            )}
          </div>

          {selectedSupplier && (
            <div className="p-3 bg-gray-50 rounded-lg">
              <div className="text-sm">
                <div><strong>Contact:</strong> {selectedSupplier.contact_person}</div>
                <div><strong>Phone:</strong> {selectedSupplier.phone}</div>
                <div><strong>Email:</strong> {selectedSupplier.email}</div>
                {selectedSupplier.payment_terms && (
                  <div><strong>Payment Terms:</strong> {selectedSupplier.payment_terms}</div>
                )}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              {...register('notes')}
              placeholder="Additional notes for the order"
              rows={3}
            />
          </div>
        </div>

        {/* Order Items */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Order Items</h3>
            <Badge variant="outline">{orderItems.length} items</Badge>
          </div>

          <div className="space-y-3 max-h-64 overflow-y-auto">
            {orderItems.map((item) => (
              <div key={item.product_id} className="border rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <div className="font-medium">{item.product_name}</div>
                    <div className="text-sm text-gray-600">{item.product_sku}</div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeProduct(item.product_id)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label className="text-xs">Quantity</Label>
                    <div className="flex items-center space-x-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => updateQuantity(item.product_id, item.quantity - 1)}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <Input
                        type="number"
                        value={item.quantity}
                        onChange={(e) => updateQuantity(item.product_id, parseInt(e.target.value) || 0)}
                        className="text-center"
                        min="1"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => updateQuantity(item.product_id, item.quantity + 1)}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                  
                  <div>
                    <Label className="text-xs">Expected Rate (₹)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={item.expected_rate || ''}
                      onChange={(e) => updateExpectedRate(item.product_id, parseFloat(e.target.value) || 0)}
                      placeholder="0.00"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Add Products */}
          <div className="space-y-2">
            <Label>Add Products</Label>
            <div className="max-h-32 overflow-y-auto space-y-1">
              {lowStockProducts
                .filter(product => !orderItems.find(item => item.product_id === product.id))
                .map(product => (
                  <div key={product.id} className="flex items-center justify-between p-2 border rounded">
                    <div className="flex-1">
                      <div className="text-sm font-medium">{product.name}</div>
                      <div className="text-xs text-gray-600">
                        {product.sku} • Stock: {product.current_stock}/{product.min_stock}
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => addProduct(product)}
                    >
                      <Plus className="h-3 w-3 mr-1" />
                      Add
                    </Button>
                  </div>
                ))}
            </div>
          </div>

          {/* Total */}
          <div className="border-t pt-3">
            <div className="flex justify-between items-center">
              <span className="font-medium">Total Amount:</span>
              <span className="text-lg font-bold">{formatCurrency(totalAmount)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Form Actions */}
      <div className="flex justify-end space-x-3 pt-6 border-t">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading || orderItems.length === 0}>
          {isLoading ? 'Saving...' : 'Save Order'}
        </Button>
      </div>
    </form>
  );
};
