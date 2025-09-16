import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { formatCurrency } from '@/lib/utils/money';

const ledgerEntrySchema = z.object({
  party_type: z.enum(['customer', 'supplier']),
  party_id: z.string().min(1, 'Party is required'),
  party_name: z.string().min(1, 'Party name is required'),
  transaction_type: z.enum(['sale', 'purchase', 'payment', 'receipt', 'adjustment']),
  amount: z.number().min(0.01, 'Amount must be greater than 0'),
  reference_id: z.string().optional(),
  reference_type: z.string().optional(),
  notes: z.string().optional(),
});

interface LedgerEntryFormProps {
  initialData?: any;
  customers: any[];
  suppliers: any[];
  onSubmit: (data: any) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const LedgerEntryForm: React.FC<LedgerEntryFormProps> = ({
  initialData,
  customers,
  suppliers,
  onSubmit,
  onCancel,
  isLoading = false,
}) => {
  const [selectedPartyType, setSelectedPartyType] = useState<'customer' | 'supplier'>('customer');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(ledgerEntrySchema),
    defaultValues: {
      party_type: initialData?.party_type || 'customer',
      party_id: initialData?.party_id || '',
      party_name: initialData?.party_name || '',
      transaction_type: initialData?.transaction_type || 'sale',
      amount: initialData?.amount || 0,
      reference_id: initialData?.reference_id || '',
      reference_type: initialData?.reference_type || '',
      notes: initialData?.notes || '',
    },
  });

  const partyType = watch('party_type');
  const partyId = watch('party_id');
  const transactionType = watch('transaction_type');

  // Update party name when party is selected
  React.useEffect(() => {
    if (partyId && partyType) {
      const parties = partyType === 'customer' ? customers : suppliers;
      const party = parties.find(p => p.id === partyId);
      if (party) {
        setValue('party_name', party.name);
      }
    }
  }, [partyId, partyType, customers, suppliers, setValue]);

  const handleFormSubmit = (data: any) => {
    onSubmit(data);
  };

  const getAvailableTransactionTypes = (partyType: string) => {
    switch (partyType) {
      case 'customer':
        return [
          { value: 'sale', label: 'Sale' },
          { value: 'payment', label: 'Payment Received' },
          { value: 'adjustment', label: 'Adjustment' },
        ];
      case 'supplier':
        return [
          { value: 'purchase', label: 'Purchase' },
          { value: 'receipt', label: 'Payment Made' },
          { value: 'adjustment', label: 'Adjustment' },
        ];
      default:
        return [];
    }
  };

  const getReferenceTypeOptions = (transactionType: string) => {
    switch (transactionType) {
      case 'sale':
        return ['invoice', 'receipt', 'other'];
      case 'purchase':
        return ['purchase', 'bill', 'other'];
      case 'payment':
        return ['payment', 'receipt', 'other'];
      case 'receipt':
        return ['payment', 'voucher', 'other'];
      case 'adjustment':
        return ['adjustment', 'other'];
      default:
        return ['other'];
    }
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Party Information */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Party Information</h3>
          
          <div className="space-y-2">
            <Label>Party Type *</Label>
            <RadioGroup
              value={partyType}
              onValueChange={(value) => {
                setValue('party_type', value as 'customer' | 'supplier');
                setValue('party_id', '');
                setValue('party_name', '');
                setSelectedPartyType(value as 'customer' | 'supplier');
              }}
              className="flex space-x-4"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="customer" id="customer" />
                <Label htmlFor="customer">Customer</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="supplier" id="supplier" />
                <Label htmlFor="supplier">Supplier</Label>
              </div>
            </RadioGroup>
            {errors.party_type && (
              <p className="text-sm text-red-600">{errors.party_type.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="party_id">Select Party *</Label>
            <select
              id="party_id"
              {...register('party_id')}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            >
              <option value="">Select {partyType === 'customer' ? 'Customer' : 'Supplier'}</option>
              {(partyType === 'customer' ? customers : suppliers).map(party => (
                <option key={party.id} value={party.id}>
                  {party.name} {party.phone && `(${party.phone})`}
                </option>
              ))}
            </select>
            {errors.party_id && (
              <p className="text-sm text-red-600">{errors.party_id.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="transaction_type">Transaction Type *</Label>
            <select
              id="transaction_type"
              {...register('transaction_type')}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            >
              {getAvailableTransactionTypes(partyType).map(type => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
            {errors.transaction_type && (
              <p className="text-sm text-red-600">{errors.transaction_type.message}</p>
            )}
          </div>
        </div>

        {/* Transaction Details */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Transaction Details</h3>
          
          <div className="space-y-2">
            <Label htmlFor="amount">Amount (₹) *</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              {...register('amount', { valueAsNumber: true })}
              placeholder="0.00"
            />
            {errors.amount && (
              <p className="text-sm text-red-600">{errors.amount.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="reference_id">Reference ID</Label>
            <Input
              id="reference_id"
              {...register('reference_id')}
              placeholder="e.g., INV001, PAY001"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="reference_type">Reference Type</Label>
            <select
              id="reference_type"
              {...register('reference_type')}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            >
              <option value="">Select Type</option>
              {getReferenceTypeOptions(transactionType).map(type => (
                <option key={type} value={type}>
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              {...register('notes')}
              placeholder="Additional notes about this transaction"
              rows={3}
            />
          </div>
        </div>
      </div>

      {/* Transaction Summary */}
      <div className="border-t pt-4">
        <div className="bg-gray-50 p-4 rounded-lg">
          <h4 className="font-medium mb-2">Transaction Summary</h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-600">Party:</span>
              <span className="ml-2 font-medium">{watch('party_name') || 'Not selected'}</span>
            </div>
            <div>
              <span className="text-gray-600">Type:</span>
              <span className="ml-2 font-medium">
                {getAvailableTransactionTypes(partyType).find(t => t.value === transactionType)?.label || transactionType}
              </span>
            </div>
            <div>
              <span className="text-gray-600">Amount:</span>
              <span className="ml-2 font-medium">{formatCurrency(watch('amount') || 0)}</span>
            </div>
            <div>
              <span className="text-gray-600">Reference:</span>
              <span className="ml-2 font-medium">
                {watch('reference_id') ? `${watch('reference_type')} #${watch('reference_id')}` : 'None'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Form Actions */}
      <div className="flex justify-end space-x-3 pt-6 border-t">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Saving...' : 'Save Entry'}
        </Button>
      </div>
    </form>
  );
};
