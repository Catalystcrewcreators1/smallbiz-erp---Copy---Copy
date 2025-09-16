import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useInvoices } from '@/hooks/useInvoices';
import { formatCurrency } from '@/lib/utils/money';
import { useAuth } from '@/contexts/AuthContext';
import { getInvoiceSignedUrl } from '@/lib/api/storage';
import { openWhatsApp } from '@/lib/utils/share';

export const InvoicesPage: React.FC = () => {
  const { profile } = useAuth();
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const { data: invoices = [], isLoading } = useInvoices(fromDate || undefined, toDate || undefined);

  const handleDownload = async (invoiceId: string) => {
    try {
      const tenantId = profile?.tenant_id;
      if (!tenantId) throw new Error('Missing tenant');
      const url = await getInvoiceSignedUrl(tenantId, invoiceId);
      window.open(url, '_blank');
    } catch (e) {
      console.error(e);
      alert('Failed to download invoice');
    }
  };

  const handleShare = async (invoice: any) => {
    try {
      const tenantId = getCurrentTenantId();
      if (!tenantId) throw new Error('Missing tenant');
      const url = await getInvoiceSignedUrl(tenantId, invoice.id);
      openWhatsApp(`Invoice ${invoice.invoice_number}\nTotal: ${formatCurrency(invoice.total_amount)}\n${url}`);
    } catch (e) {
      console.error(e);
      alert('Failed to share invoice');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Invoices</h1>
          <p className="text-gray-600">View, download and share invoices</p>
        </div>
        <div className="flex gap-2">
          <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="px-3 py-2 border rounded" />
          <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="px-3 py-2 border rounded" />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Invoices</CardTitle>
          <CardDescription>Download and share invoices with customers</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-gray-500">Loading...</div>
          ) : invoices.length === 0 ? (
            <div className="text-center py-8 text-gray-500">No invoices found</div>
          ) : (
            <div className="space-y-3">
              {invoices.map((inv: any) => (
                <div key={inv.id} className="border rounded p-3 flex items-center justify-between">
                  <div>
                    <div className="font-medium">{inv.invoice_number}</div>
                    <div className="text-xs text-gray-600">{inv.date} • {inv.customer_name || 'Walk-in Customer'}</div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-sm font-semibold">{formatCurrency(inv.total_amount)}</div>
                    <div className="space-x-2">
                      <Button variant="outline" size="sm" onClick={() => handleDownload(inv.id)}>Download</Button>
                      <Button size="sm" onClick={() => handleShare(inv)}>Share</Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default InvoicesPage;
