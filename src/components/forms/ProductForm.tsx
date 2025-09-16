import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';

const productSchema = z.object({
  name: z.string().min(1, 'Product name is required'),
  sku: z.string().min(1, 'SKU is required'),
  description: z.string().optional(),
  category: z.string().optional(),
  brand: z.string().optional(),
  barcode: z.string().optional(),
  unit: z.string().min(1, 'Unit is required'),
  gst_rate: z.number().min(0).max(100),
  mrp: z.number().min(0),
  selling_price: z.number().min(0),
  cost_price: z.number().min(0),
  min_stock: z.number().min(0),
  max_stock: z.number().min(0).optional(),
  current_stock: z.number().min(0),
  is_active: z.boolean(),
});

interface ProductFormProps {
  initialData?: any;
  onSubmit: (data: any) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const ProductForm: React.FC<ProductFormProps> = ({
  initialData,
  onSubmit,
  onCancel,
  isLoading = false,
}) => {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: initialData?.name || '',
      sku: initialData?.sku || '',
      description: initialData?.description || '',
      category: initialData?.category || '',
      brand: initialData?.brand || '',
      barcode: initialData?.barcode || '',
      unit: initialData?.unit || 'pcs',
      gst_rate: initialData?.gst_rate || 18,
      mrp: initialData?.mrp || 0,
      selling_price: initialData?.selling_price || 0,
      cost_price: initialData?.cost_price || 0,
      min_stock: initialData?.min_stock || 0,
      max_stock: initialData?.max_stock || 0,
      current_stock: initialData?.current_stock || 0,
      is_active: initialData?.is_active ?? true,
    },
  });

  const isActive = watch('is_active');

  const handleFormSubmit = (data: any) => {
    // Convert prices to paise (multiply by 100)
    const formattedData = {
      ...data,
      mrp: Math.round(data.mrp * 100),
      selling_price: Math.round(data.selling_price * 100),
      cost_price: Math.round(data.cost_price * 100),
    };
    onSubmit(formattedData);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Basic Information */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Basic Information</h3>
          
          <div className="space-y-2">
            <Label htmlFor="name">Product Name *</Label>
            <Input
              id="name"
              {...register('name')}
              placeholder="Enter product name"
            />
            {errors.name && (
              <p className="text-sm text-red-600">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="sku">SKU *</Label>
            <Input
              id="sku"
              {...register('sku')}
              placeholder="Enter SKU"
            />
            {errors.sku && (
              <p className="text-sm text-red-600">{errors.sku.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              {...register('description')}
              placeholder="Enter product description"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Input
                id="category"
                {...register('category')}
                placeholder="Enter category"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="brand">Brand</Label>
              <Input
                id="brand"
                {...register('brand')}
                placeholder="Enter brand"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="barcode">Barcode</Label>
            <Input
              id="barcode"
              {...register('barcode')}
              placeholder="Enter barcode"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="unit">Unit *</Label>
            <select
              id="unit"
              {...register('unit')}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            >
              <option value="pcs">Pieces</option>
              <option value="kg">Kilogram</option>
              <option value="g">Gram</option>
              <option value="l">Liter</option>
              <option value="ml">Milliliter</option>
              <option value="m">Meter</option>
              <option value="cm">Centimeter</option>
              <option value="box">Box</option>
              <option value="pack">Pack</option>
            </select>
            {errors.unit && (
              <p className="text-sm text-red-600">{errors.unit.message}</p>
            )}
          </div>
        </div>

        {/* Pricing & Stock */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Pricing & Stock</h3>
          
          <div className="space-y-2">
            <Label htmlFor="mrp">MRP (₹)</Label>
            <Input
              id="mrp"
              type="number"
              step="0.01"
              {...register('mrp', { valueAsNumber: true })}
              placeholder="0.00"
            />
            {errors.mrp && (
              <p className="text-sm text-red-600">{errors.mrp.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="selling_price">Selling Price (₹) *</Label>
            <Input
              id="selling_price"
              type="number"
              step="0.01"
              {...register('selling_price', { valueAsNumber: true })}
              placeholder="0.00"
            />
            {errors.selling_price && (
              <p className="text-sm text-red-600">{errors.selling_price.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="cost_price">Cost Price (₹) *</Label>
            <Input
              id="cost_price"
              type="number"
              step="0.01"
              {...register('cost_price', { valueAsNumber: true })}
              placeholder="0.00"
            />
            {errors.cost_price && (
              <p className="text-sm text-red-600">{errors.cost_price.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="gst_rate">GST Rate (%)</Label>
            <Input
              id="gst_rate"
              type="number"
              step="0.01"
              min="0"
              max="100"
              {...register('gst_rate', { valueAsNumber: true })}
              placeholder="18"
            />
            {errors.gst_rate && (
              <p className="text-sm text-red-600">{errors.gst_rate.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="min_stock">Min Stock</Label>
              <Input
                id="min_stock"
                type="number"
                {...register('min_stock', { valueAsNumber: true })}
                placeholder="0"
              />
              {errors.min_stock && (
                <p className="text-sm text-red-600">{errors.min_stock.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="max_stock">Max Stock</Label>
              <Input
                id="max_stock"
                type="number"
                {...register('max_stock', { valueAsNumber: true })}
                placeholder="0"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="current_stock">Current Stock</Label>
            <Input
              id="current_stock"
              type="number"
              {...register('current_stock', { valueAsNumber: true })}
              placeholder="0"
            />
            {errors.current_stock && (
              <p className="text-sm text-red-600">{errors.current_stock.message}</p>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="is_active"
              checked={isActive}
              onCheckedChange={(checked) => setValue('is_active', checked)}
            />
            <Label htmlFor="is_active">Active</Label>
          </div>
        </div>
      </div>

      {/* Form Actions */}
      <div className="flex justify-end space-x-3 pt-6 border-t">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Saving...' : 'Save Product'}
        </Button>
      </div>
    </form>
  );
};