import { Invoice, InvoiceItem, Customer, Supplier } from '@/lib/types';
import { formatCurrency } from './money';

export class PDFGenerator {
  /**
   * Generate invoice PDF content
   */
  static generateInvoicePDF(
    invoice: Invoice,
    items: InvoiceItem[],
    customer?: Customer,
    businessInfo?: {
      name: string;
      address: string;
      phone: string;
      email: string;
      gstNumber?: string;
    }
  ): string {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Invoice ${invoice.invoice_number}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            margin: 0;
            padding: 20px;
            font-size: 12px;
            line-height: 1.4;
          }
          .header {
            display: flex;
            justify-content: space-between;
            margin-bottom: 30px;
            border-bottom: 2px solid #333;
            padding-bottom: 20px;
          }
          .business-info h1 {
            margin: 0;
            color: #333;
            font-size: 24px;
          }
          .business-info p {
            margin: 5px 0;
            color: #666;
          }
          .invoice-info {
            text-align: right;
          }
          .invoice-info h2 {
            margin: 0;
            color: #333;
            font-size: 20px;
          }
          .invoice-info p {
            margin: 5px 0;
            color: #666;
          }
          .customer-info {
            margin-bottom: 30px;
          }
          .customer-info h3 {
            margin: 0 0 10px 0;
            color: #333;
            font-size: 16px;
          }
          .customer-info p {
            margin: 3px 0;
            color: #666;
          }
          .items-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 30px;
          }
          .items-table th,
          .items-table td {
            border: 1px solid #ddd;
            padding: 8px;
            text-align: left;
          }
          .items-table th {
            background-color: #f5f5f5;
            font-weight: bold;
            color: #333;
          }
          .items-table .text-right {
            text-align: right;
          }
          .items-table .text-center {
            text-align: center;
          }
          .totals {
            margin-left: auto;
            width: 300px;
          }
          .totals table {
            width: 100%;
            border-collapse: collapse;
          }
          .totals td {
            padding: 5px 10px;
            border-bottom: 1px solid #ddd;
          }
          .totals .label {
            text-align: left;
            font-weight: bold;
          }
          .totals .amount {
            text-align: right;
          }
          .totals .total-row {
            font-weight: bold;
            font-size: 14px;
            border-top: 2px solid #333;
            border-bottom: 2px solid #333;
          }
          .footer {
            margin-top: 50px;
            text-align: center;
            color: #666;
            font-size: 10px;
          }
          .payment-info {
            margin-top: 30px;
            padding: 15px;
            background-color: #f9f9f9;
            border-radius: 5px;
          }
          .payment-info h4 {
            margin: 0 0 10px 0;
            color: #333;
          }
          .payment-info p {
            margin: 3px 0;
            color: #666;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="business-info">
            <h1>${businessInfo?.name || 'SmallBiz ERP'}</h1>
            <p>${businessInfo?.address || ''}</p>
            <p>Phone: ${businessInfo?.phone || ''}</p>
            <p>Email: ${businessInfo?.email || ''}</p>
            ${businessInfo?.gstNumber ? `<p>GST: ${businessInfo.gstNumber}</p>` : ''}
          </div>
          <div class="invoice-info">
            <h2>INVOICE</h2>
            <p><strong>Invoice No:</strong> ${invoice.invoice_number}</p>
            <p><strong>Date:</strong> ${new Date(invoice.date).toLocaleDateString()}</p>
            <p><strong>Status:</strong> ${invoice.payment_status.toUpperCase()}</p>
          </div>
        </div>

        <div class="customer-info">
          <h3>Bill To:</h3>
          <p><strong>${customer?.name || invoice.customer_name || 'Walk-in Customer'}</strong></p>
          ${customer?.phone || invoice.customer_phone ? `<p>Phone: ${customer?.phone || invoice.customer_phone}</p>` : ''}
          ${customer?.email ? `<p>Email: ${customer.email}</p>` : ''}
          ${customer?.address ? `<p>Address: ${customer.address}</p>` : ''}
          ${customer?.gst_number ? `<p>GST: ${customer.gst_number}</p>` : ''}
        </div>

        <table class="items-table">
          <thead>
            <tr>
              <th>Sr.</th>
              <th>Product</th>
              <th>SKU</th>
              <th class="text-center">Qty</th>
              <th class="text-right">Rate</th>
              <th class="text-right">Discount</th>
              <th class="text-right">Tax</th>
              <th class="text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${items.map((item, index) => `
              <tr>
                <td>${index + 1}</td>
                <td>${item.product_name}</td>
                <td>${item.product_sku}</td>
                <td class="text-center">${item.quantity}</td>
                <td class="text-right">${formatCurrency(item.unit_price)}</td>
                <td class="text-right">${formatCurrency(item.discount_amount)}</td>
                <td class="text-right">${formatCurrency(item.tax_amount)}</td>
                <td class="text-right">${formatCurrency(item.total_amount)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="totals">
          <table>
            <tr>
              <td class="label">Subtotal:</td>
              <td class="amount">${formatCurrency(invoice.subtotal)}</td>
            </tr>
            ${invoice.discount_amount > 0 ? `
              <tr>
                <td class="label">Discount:</td>
                <td class="amount">-${formatCurrency(invoice.discount_amount)}</td>
              </tr>
            ` : ''}
            <tr>
              <td class="label">Tax:</td>
              <td class="amount">${formatCurrency(invoice.tax_amount)}</td>
            </tr>
            <tr class="total-row">
              <td class="label">Total:</td>
              <td class="amount">${formatCurrency(invoice.total_amount)}</td>
            </tr>
          </table>
        </div>

        ${invoice.payment_method ? `
          <div class="payment-info">
            <h4>Payment Information</h4>
            <p><strong>Method:</strong> ${invoice.payment_method.toUpperCase()}</p>
            <p><strong>Status:</strong> ${invoice.payment_status.toUpperCase()}</p>
          </div>
        ` : ''}

        ${invoice.notes ? `
          <div class="payment-info">
            <h4>Notes</h4>
            <p>${invoice.notes}</p>
          </div>
        ` : ''}

        <div class="footer">
          <p>Thank you for your business!</p>
          <p>Generated on ${new Date().toLocaleString()}</p>
        </div>
      </body>
      </html>
    `;

    return html;
  }

  /**
   * Generate purchase order PDF content
   */
  static generatePurchaseOrderPDF(
    orderList: any,
    items: any[],
    supplier: Supplier,
    businessInfo?: {
      name: string;
      address: string;
      phone: string;
      email: string;
      gstNumber?: string;
    }
  ): string {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Purchase Order ${orderList.id.slice(-8)}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            margin: 0;
            padding: 20px;
            font-size: 12px;
            line-height: 1.4;
          }
          .header {
            display: flex;
            justify-content: space-between;
            margin-bottom: 30px;
            border-bottom: 2px solid #333;
            padding-bottom: 20px;
          }
          .business-info h1 {
            margin: 0;
            color: #333;
            font-size: 24px;
          }
          .business-info p {
            margin: 5px 0;
            color: #666;
          }
          .order-info {
            text-align: right;
          }
          .order-info h2 {
            margin: 0;
            color: #333;
            font-size: 20px;
          }
          .order-info p {
            margin: 5px 0;
            color: #666;
          }
          .supplier-info {
            margin-bottom: 30px;
          }
          .supplier-info h3 {
            margin: 0 0 10px 0;
            color: #333;
            font-size: 16px;
          }
          .supplier-info p {
            margin: 3px 0;
            color: #666;
          }
          .items-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 30px;
          }
          .items-table th,
          .items-table td {
            border: 1px solid #ddd;
            padding: 8px;
            text-align: left;
          }
          .items-table th {
            background-color: #f5f5f5;
            font-weight: bold;
            color: #333;
          }
          .items-table .text-right {
            text-align: right;
          }
          .items-table .text-center {
            text-align: center;
          }
          .footer {
            margin-top: 50px;
            text-align: center;
            color: #666;
            font-size: 10px;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="business-info">
            <h1>${businessInfo?.name || 'SmallBiz ERP'}</h1>
            <p>${businessInfo?.address || ''}</p>
            <p>Phone: ${businessInfo?.phone || ''}</p>
            <p>Email: ${businessInfo?.email || ''}</p>
            ${businessInfo?.gstNumber ? `<p>GST: ${businessInfo.gstNumber}</p>` : ''}
          </div>
          <div class="order-info">
            <h2>PURCHASE ORDER</h2>
            <p><strong>Order No:</strong> ${orderList.id.slice(-8)}</p>
            <p><strong>Date:</strong> ${new Date(orderList.created_at).toLocaleDateString()}</p>
            <p><strong>Status:</strong> ${orderList.status.toUpperCase()}</p>
          </div>
        </div>

        <div class="supplier-info">
          <h3>Supplier:</h3>
          <p><strong>${supplier.name}</strong></p>
          ${supplier.contact_person ? `<p>Contact: ${supplier.contact_person}</p>` : ''}
          ${supplier.phone ? `<p>Phone: ${supplier.phone}</p>` : ''}
          ${supplier.email ? `<p>Email: ${supplier.email}</p>` : ''}
          ${supplier.address ? `<p>Address: ${supplier.address}</p>` : ''}
          ${supplier.gst_number ? `<p>GST: ${supplier.gst_number}</p>` : ''}
        </div>

        <table class="items-table">
          <thead>
            <tr>
              <th>Sr.</th>
              <th>Product</th>
              <th>SKU</th>
              <th class="text-center">Qty</th>
              <th class="text-right">Expected Rate</th>
            </tr>
          </thead>
          <tbody>
            ${items.map((item, index) => `
              <tr>
                <td>${index + 1}</td>
                <td>${item.product_name}</td>
                <td>${item.product_sku}</td>
                <td class="text-center">${item.quantity}</td>
                <td class="text-right">${item.expected_rate ? formatCurrency(item.expected_rate) : 'TBD'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        ${orderList.notes ? `
          <div style="margin-top: 30px; padding: 15px; background-color: #f9f9f9; border-radius: 5px;">
            <h4 style="margin: 0 0 10px 0; color: #333;">Notes</h4>
            <p style="margin: 3px 0; color: #666;">${orderList.notes}</p>
          </div>
        ` : ''}

        <div class="footer">
          <p>Please confirm this order and provide delivery details.</p>
          <p>Generated on ${new Date().toLocaleString()}</p>
        </div>
      </body>
      </html>
    `;

    return html;
  }

  /**
   * Generate sales report PDF content
   */
  static generateSalesReportPDF(
    reportData: any,
    fromDate: string,
    toDate: string,
    businessInfo?: {
      name: string;
      address: string;
      phone: string;
      email: string;
    }
  ): string {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Sales Report ${fromDate} to ${toDate}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            margin: 0;
            padding: 20px;
            font-size: 12px;
            line-height: 1.4;
          }
          .header {
            text-align: center;
            margin-bottom: 30px;
            border-bottom: 2px solid #333;
            padding-bottom: 20px;
          }
          .header h1 {
            margin: 0;
            color: #333;
            font-size: 24px;
          }
          .header p {
            margin: 5px 0;
            color: #666;
          }
          .summary {
            display: flex;
            justify-content: space-around;
            margin-bottom: 30px;
            padding: 20px;
            background-color: #f9f9f9;
            border-radius: 5px;
          }
          .summary-item {
            text-align: center;
          }
          .summary-item h3 {
            margin: 0;
            color: #333;
            font-size: 18px;
          }
          .summary-item p {
            margin: 5px 0;
            color: #666;
            font-size: 14px;
          }
          .chart-placeholder {
            text-align: center;
            margin: 30px 0;
            padding: 40px;
            background-color: #f5f5f5;
            border-radius: 5px;
            color: #666;
          }
          .footer {
            margin-top: 50px;
            text-align: center;
            color: #666;
            font-size: 10px;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Sales Report</h1>
          <p>${businessInfo?.name || 'SmallBiz ERP'}</p>
          <p>Period: ${new Date(fromDate).toLocaleDateString()} to ${new Date(toDate).toLocaleDateString()}</p>
        </div>

        <div class="summary">
          <div class="summary-item">
            <h3>${formatCurrency(reportData.totalSales)}</h3>
            <p>Total Sales</p>
          </div>
          <div class="summary-item">
            <h3>${reportData.totalInvoices}</h3>
            <p>Total Invoices</p>
          </div>
          <div class="summary-item">
            <h3>${formatCurrency(reportData.averageBillValue)}</h3>
            <p>Average Bill Value</p>
          </div>
          <div class="summary-item">
            <h3>${formatCurrency(reportData.totalTax)}</h3>
            <p>Total Tax</p>
          </div>
        </div>

        <div class="chart-placeholder">
          <h3>Daily Sales Chart</h3>
          <p>Chart visualization would be displayed here</p>
        </div>

        <div class="footer">
          <p>Report generated on ${new Date().toLocaleString()}</p>
        </div>
      </body>
      </html>
    `;

    return html;
  }

  /**
   * Convert HTML to PDF (placeholder - would use a library like Puppeteer in production)
   */
  static async htmlToPDF(html: string): Promise<Blob> {
    // In a real implementation, you would use Puppeteer or similar
    // For now, we'll return the HTML as a blob
    return new Blob([html], { type: 'text/html' });
  }

  /**
   * Download PDF file
   */
  static downloadPDF(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  /**
   * Share PDF via WhatsApp
   */
  static shareViaWhatsApp(blob: Blob, filename: string, message: string = ''): void {
    const url = URL.createObjectURL(blob);
    const whatsappMessage = `${message} ${url}`;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(whatsappMessage)}`;
    window.open(whatsappUrl, '_blank');
  }
}
