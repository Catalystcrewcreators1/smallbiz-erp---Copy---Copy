import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  BookOpen, 
  Plus, 
  Eye, 
  Edit, 
  Trash2,
  Users,
  Building2,
  TrendingUp,
  TrendingDown,
  Calendar,
  Filter,
  Download
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils/money';
import { useCustomers, useCustomersWithBalance } from '@/hooks/useCustomers';
import { useSuppliers } from '@/hooks/useSuppliers';
import { LedgerEntryForm } from '@/components/forms/LedgerEntryForm';
import { toast } from 'sonner';

export const LedgerPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('customers');
  const [showEntryForm, setShowEntryForm] = useState(false);
  const [editingEntry, setEditingEntry] = useState<any>(null);
  const [selectedParty, setSelectedParty] = useState<any>(null);

  // Data hooks
  const { data: customers = [] } = useCustomers();
  const { data: customersWithBalance = [] } = useCustomersWithBalance();
  const { data: suppliers = [] } = useSuppliers();

  // Mock ledger entries - in real app, these would come from API
  const [ledgerEntries, setLedgerEntries] = useState([
    {
      id: '1',
      party_type: 'customer',
      party_id: '1',
      party_name: 'John Doe',
      transaction_type: 'sale',
      amount: 50000,
      reference_id: 'INV001',
      reference_type: 'invoice',
      notes: 'Sale transaction',
      created_at: new Date().toISOString(),
    },
    {
      id: '2',
      party_type: 'customer',
      party_id: '1',
      party_name: 'John Doe',
      transaction_type: 'payment',
      amount: 30000,
      reference_id: 'PAY001',
      reference_type: 'payment',
      notes: 'Partial payment received',
      created_at: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: '3',
      party_type: 'supplier',
      party_id: '1',
      party_name: 'ABC Suppliers',
      transaction_type: 'purchase',
      amount: 25000,
      reference_id: 'PUR001',
      reference_type: 'purchase',
      notes: 'Purchase transaction',
      created_at: new Date(Date.now() - 172800000).toISOString(),
    },
  ]);

  // Handle create entry
  const handleCreateEntry = () => {
    setEditingEntry(null);
    setShowEntryForm(true);
  };

  // Handle edit entry
  const handleEditEntry = (entry: any) => {
    setEditingEntry(entry);
    setShowEntryForm(true);
  };

  // Handle view party details
  const handleViewParty = (party: any) => {
    setSelectedParty(party);
  };

  // Get party balance
  const getPartyBalance = (partyId: string, partyType: string) => {
    const entries = ledgerEntries.filter(
      entry => entry.party_id === partyId && entry.party_type === partyType
    );
    
    return entries.reduce((balance, entry) => {
      if (entry.transaction_type === 'sale' || entry.transaction_type === 'purchase') {
        return balance + entry.amount;
      } else if (entry.transaction_type === 'payment' || entry.transaction_type === 'receipt') {
        return balance - entry.amount;
      }
      return balance;
    }, 0);
  };

  // Get transaction type badge
  const getTransactionTypeBadge = (type: string) => {
    switch (type) {
      case 'sale':
        return <Badge variant="default" className="bg-green-100 text-green-800">Sale</Badge>;
      case 'purchase':
        return <Badge variant="default" className="bg-blue-100 text-blue-800">Purchase</Badge>;
      case 'payment':
        return <Badge variant="default" className="bg-purple-100 text-purple-800">Payment</Badge>;
      case 'receipt':
        return <Badge variant="default" className="bg-orange-100 text-orange-800">Receipt</Badge>;
      case 'adjustment':
        return <Badge variant="secondary">Adjustment</Badge>;
      default:
        return <Badge variant="secondary">{type}</Badge>;
    }
  };

  // Get amount color
  const getAmountColor = (type: string, amount: number) => {
    if (type === 'sale' || type === 'purchase') {
      return 'text-green-600';
    } else if (type === 'payment' || type === 'receipt') {
      return 'text-red-600';
    }
    return 'text-gray-600';
  };

  // Filter entries by party type
  const customerEntries = ledgerEntries.filter(entry => entry.party_type === 'customer');
  const supplierEntries = ledgerEntries.filter(entry => entry.party_type === 'supplier');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Ledger & Cashbook</h1>
          <p className="text-gray-600">Manage customer and supplier accounts</p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button onClick={handleCreateEntry}>
            <Plus className="h-4 w-4 mr-2" />
            New Entry
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Customers</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{customers.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Customers with Balance</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{customersWithBalance.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Suppliers</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{suppliers.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Entries</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{ledgerEntries.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Ledger Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="customers">Customer Ledger</TabsTrigger>
          <TabsTrigger value="suppliers">Supplier Ledger</TabsTrigger>
        </TabsList>

        <TabsContent value="customers" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Customer Accounts</CardTitle>
              <CardDescription>Customer ledger entries and balances</CardDescription>
            </CardHeader>
            <CardContent>
              {customers.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No customers yet</p>
                  <p className="text-sm">Add customers to see ledger entries</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {customers.map((customer) => {
                    const balance = getPartyBalance(customer.id, 'customer');
                    const customerEntryCount = customerEntries.filter(
                      entry => entry.party_id === customer.id
                    ).length;

                    return (
                      <div key={customer.id} className="border rounded-lg p-4 hover:bg-gray-50">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3">
                              <div>
                                <div className="font-medium">{customer.name}</div>
                                <div className="text-sm text-gray-600">
                                  {customer.phone} • {customerEntryCount} transactions
                                </div>
                              </div>
                              <Badge variant={balance > 0 ? 'destructive' : 'default'}>
                                {balance > 0 ? 'Outstanding' : 'Settled'}
                              </Badge>
                            </div>
                          </div>
                          
                          <div className="flex items-center space-x-4 text-sm">
                            <div className="text-center">
                              <div className={`font-medium ${balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                                {formatCurrency(Math.abs(balance))}
                              </div>
                              <div className="text-gray-600">Balance</div>
                            </div>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleViewParty(customer)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleCreateEntry()}
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="suppliers" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Supplier Accounts</CardTitle>
              <CardDescription>Supplier ledger entries and balances</CardDescription>
            </CardHeader>
            <CardContent>
              {suppliers.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Building2 className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No suppliers yet</p>
                  <p className="text-sm">Add suppliers to see ledger entries</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {suppliers.map((supplier) => {
                    const balance = getPartyBalance(supplier.id, 'supplier');
                    const supplierEntryCount = supplierEntries.filter(
                      entry => entry.party_id === supplier.id
                    ).length;

                    return (
                      <div key={supplier.id} className="border rounded-lg p-4 hover:bg-gray-50">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3">
                              <div>
                                <div className="font-medium">{supplier.name}</div>
                                <div className="text-sm text-gray-600">
                                  {supplier.contact_person} • {supplierEntryCount} transactions
                                </div>
                              </div>
                              <Badge variant={balance > 0 ? 'destructive' : 'default'}>
                                {balance > 0 ? 'Outstanding' : 'Settled'}
                              </Badge>
                            </div>
                          </div>
                          
                          <div className="flex items-center space-x-4 text-sm">
                            <div className="text-center">
                              <div className={`font-medium ${balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                                {formatCurrency(Math.abs(balance))}
                              </div>
                              <div className="text-gray-600">Balance</div>
                            </div>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleViewParty(supplier)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleCreateEntry()}
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Recent Transactions */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
          <CardDescription>Latest ledger entries across all accounts</CardDescription>
        </CardHeader>
        <CardContent>
          {ledgerEntries.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <BookOpen className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No transactions yet</p>
              <p className="text-sm">Transactions will appear here</p>
            </div>
          ) : (
            <div className="space-y-3">
              {ledgerEntries.slice(0, 10).map((entry) => (
                <div key={entry.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div>
                      <div className="font-medium">{entry.party_name}</div>
                      <div className="text-sm text-gray-600">
                        {entry.reference_type} #{entry.reference_id}
                      </div>
                    </div>
                    {getTransactionTypeBadge(entry.transaction_type)}
                  </div>
                  
                  <div className="flex items-center space-x-4 text-sm">
                    <div className="text-center">
                      <div className={`font-medium ${getAmountColor(entry.transaction_type, entry.amount)}`}>
                        {formatCurrency(entry.amount)}
                      </div>
                      <div className="text-gray-600">Amount</div>
                    </div>
                    <div className="text-center">
                      <div className="font-medium">
                        <Calendar className="h-4 w-4 inline mr-1" />
                        {new Date(entry.created_at).toLocaleDateString()}
                      </div>
                      <div className="text-gray-600">Date</div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditEntry(entry)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Ledger Entry Form Dialog */}
      <Dialog open={showEntryForm} onOpenChange={setShowEntryForm}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingEntry ? 'Edit Ledger Entry' : 'New Ledger Entry'}
            </DialogTitle>
          </DialogHeader>
          <LedgerEntryForm
            initialData={editingEntry}
            customers={customers}
            suppliers={suppliers}
            onSubmit={(data) => {
              // TODO: Implement ledger entry creation/update
              setShowEntryForm(false);
              setEditingEntry(null);
            }}
            onCancel={() => {
              setShowEntryForm(false);
              setEditingEntry(null);
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Party Details Dialog */}
      <Dialog open={!!selectedParty} onOpenChange={() => setSelectedParty(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Party Details</DialogTitle>
          </DialogHeader>
          {selectedParty && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-600">Name</label>
                  <p className="text-sm">{selectedParty.name}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Phone</label>
                  <p className="text-sm">{selectedParty.phone || 'N/A'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Email</label>
                  <p className="text-sm">{selectedParty.email || 'N/A'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Address</label>
                  <p className="text-sm">{selectedParty.address || 'N/A'}</p>
                </div>
              </div>
              
              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setSelectedParty(null)}>
                  Close
                </Button>
                <Button onClick={() => {
                  setSelectedParty(null);
                  handleCreateEntry();
                }}>
                  Add Transaction
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};