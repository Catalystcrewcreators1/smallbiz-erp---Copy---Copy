// React-PDF invoice document component
import React from 'react';
import { Document, Page, Text, View, StyleSheet, Image } from '@react-pdf/renderer';
import { formatCurrency } from '@/lib/utils/money';
import type { Invoice, InvoiceItem, Customer } from '@/lib/types';

const styles = StyleSheet.create({
  page: { padding: 24, fontSize: 10 },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, borderBottomWidth: 1, paddingBottom: 8 },
  h1: { fontSize: 16, marginBottom: 2 },
  h2: { fontSize: 14 },
  section: { marginTop: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  // React-PDF types don't include 'table' for display. Use default (flex) with widths/borders.
  table: { width: 'auto', marginTop: 8 },
  tableRow: { flexDirection: 'row' },
  tableCol: { width: '12.5%', padding: 4, borderWidth: 1 },
  tableHeader: { fontWeight: 700 },
  small: { fontSize: 9 },
});

export interface InvoiceDocProps {
  invoice: Invoice;
  items: InvoiceItem[];
  customer?: Customer;
  business?: { name?: string; address?: string; phone?: string; email?: string; gstNumber?: string; logoUrl?: string };
}

export const InvoiceDoc: React.FC<InvoiceDocProps> = ({ invoice, items, customer, business }) => (
  <Document>
    <Page size="A4" style={styles.page}>
      <View style={styles.header}>
        <View>
          <Text style={styles.h1}>{business?.name || 'SmallBiz ERP'}</Text>
          {business?.address ? <Text>{business.address}</Text> : null}
          {business?.phone ? <Text>Phone: {business.phone}</Text> : null}
          {business?.email ? <Text>Email: {business.email}</Text> : null}
          {business?.gstNumber ? <Text>GST: {business.gstNumber}</Text> : null}
        </View>
        <View>
          {business?.logoUrl ? (
            <Image src={business.logoUrl} style={{ width: 80, height: 80, marginBottom: 6, alignSelf: 'flex-end' }} />
          ) : null}
          <Text style={styles.h2}>INVOICE</Text>
          <Text>Invoice No: {invoice.invoice_number}</Text>
          <Text>Date: {new Date(invoice.date).toLocaleDateString()}</Text>
          <Text>Status: {invoice.payment_status.toUpperCase()}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.h2}>Bill To</Text>
        <Text>{customer?.name || invoice.customer_name || 'Walk-in Customer'}</Text>
        {customer?.phone || invoice.customer_phone ? (
          <Text>Phone: {customer?.phone || invoice.customer_phone}</Text>
        ) : null}
        {customer?.email ? <Text>Email: {customer.email}</Text> : null}
      </View>

      <View style={styles.section}>
        <View style={[styles.table, styles.tableHeader]}> 
          <View style={styles.tableRow}>
            <View style={styles.tableCol}><Text>Sr</Text></View>
            <View style={[styles.tableCol, { width: '25%' }]}><Text>Product</Text></View>
            <View style={styles.tableCol}><Text>SKU</Text></View>
            <View style={styles.tableCol}><Text>Qty</Text></View>
            <View style={styles.tableCol}><Text>Rate</Text></View>
            <View style={styles.tableCol}><Text>Discount</Text></View>
            <View style={styles.tableCol}><Text>Tax</Text></View>
            <View style={styles.tableCol}><Text>Amount</Text></View>
          </View>
        </View>
        {items.map((it, idx) => (
          <View style={styles.tableRow} key={idx}>
            <View style={styles.tableCol}><Text>{idx + 1}</Text></View>
            <View style={[styles.tableCol, { width: '25%' }]}><Text>{it.product_name}</Text></View>
            <View style={styles.tableCol}><Text>{it.product_sku}</Text></View>
            <View style={styles.tableCol}><Text>{it.quantity}</Text></View>
            <View style={styles.tableCol}><Text>{formatCurrency(it.unit_price)}</Text></View>
            <View style={styles.tableCol}><Text>{formatCurrency(it.discount_amount)}</Text></View>
            <View style={styles.tableCol}><Text>{formatCurrency(it.tax_amount)}</Text></View>
            <View style={styles.tableCol}><Text>{formatCurrency(it.total_amount)}</Text></View>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <View style={styles.row}><Text>Subtotal</Text><Text>{formatCurrency(invoice.subtotal)}</Text></View>
        {invoice.discount_amount > 0 ? (
          <View style={styles.row}><Text>Discount</Text><Text>-{formatCurrency(invoice.discount_amount)}</Text></View>
        ) : null}
        <View style={[styles.row, styles.small]}><Text>Tax</Text><Text>{formatCurrency(invoice.tax_amount)}</Text></View>
        <View style={[styles.row, { fontWeight: 700 }]}><Text>Total</Text><Text>{formatCurrency(invoice.total_amount)}</Text></View>
      </View>

      <View style={[styles.section, styles.small]}>
        <Text>Thank you for your business!</Text>
      </View>
    </Page>
  </Document>
);

export default InvoiceDoc;
