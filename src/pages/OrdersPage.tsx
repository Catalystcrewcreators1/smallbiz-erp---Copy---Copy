import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { 
  ShoppingBag, 
  Plus, 
  Eye, 
  Edit, 
  Trash2, 
  Send,
  CheckCircle,
  Package,
  Truck,
  Calendar
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils/money';
import { useOrderLists, useOrderListStats } from '@/hooks/useOrders';
import { useSuppliers } from '@/hooks/useSuppliers';
import { useLowStockProducts } from '@/hooks/useProducts';
import { OrderListForm } from '@/components/forms/OrderListForm';
import { PDFGenerator } from '@/lib/utils/pdf';
import { toast } from 'sonner';

export const OrdersPage: React.FC = () => {
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [editingOrder, setEditingOrder] = useState<any>(null);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);

  // Data hooks
  const { data: orderLists = [], isLoading: ordersLoading } = useOrderLists();
  const { data: orderStats } = useOrderListStats();
  const { data: suppliers = [] } = useSuppliers();
  const { data: lowStockProducts = [] } = useLowStockProducts();

  // Handle create order from low stock
  const handleCreateFromLowStock = () => {
    if (lowStockProducts.length === 0) {
      toast.error('No low stock products found');
      return;
    }
    setShowOrderForm(true);
  };

  // Handle edit order
  const handleEditOrder = (order: any) => {
    setEditingOrder(order);
    setShowOrderForm(true);
  };

  // Handle view order
  const handleViewOrder = (order: any) => {
    setSelectedOrder(order);
  };

  // Handle send order
  const handleSendOrder = async (orderId: string) => {
    try {
      // TODO: Implement send order functionality
      toast.success('Order sent successfully');
    } catch (error) {
      toast.error('Failed to send order');
    }
  };

  // Handle receive order
  const handleReceiveOrder = async (orderId: string) => {
    try {
      // TODO: Implement receive order functionality
      toast.success('Order received successfully');
    } catch (error) {
      toast.error('Failed to receive order');
    }
  };

  // Get status badge
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'draft':
        return <Badge variant="secondary">Draft</Badge>;
      case 'sent':
        return <Badge variant="default">Sent</Badge>;
      case 'confirmed':
        return <Badge variant="default" className="bg-blue-100 text-blue-800">Confirmed</Badge>;
      case 'received':
        return <Badge variant="default" className="bg-green-100 text-green-800">Received</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Purchase Orders</h1>
          <p className="text-gray-600">Manage supplier orders and purchases</p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" onClick={handleCreateFromLowStock}>
            <Package className="h-4 w-4 mr-2" />
            From Low Stock
          </Button>
          <Button onClick={() => setShowOrderForm(true)}>
            <Plus className="h-4 w-4 mr-2" />
            New Order
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      {orderStats && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
              <ShoppingBag className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{orderStats.totalOrders}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Draft</CardTitle>
              <Edit className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{orderStats.draftOrders}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Sent</CardTitle>
              <Send className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{orderStats.sentOrders}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Confirmed</CardTitle>
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{orderStats.confirmedOrders}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Received</CardTitle>
              <Truck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{orderStats.receivedOrders}</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Orders List */}
      <Card>
        <CardHeader>
          <CardTitle>Purchase Orders ({orderLists.length})</CardTitle>
          <CardDescription>Manage your supplier orders</CardDescription>
        </CardHeader>
        <CardContent>
          {orderLists.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <ShoppingBag className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No orders yet</p>
              <p className="text-sm">Create your first purchase order</p>
            </div>
          ) : (
            <div className="space-y-4">
              {orderLists.map((order) => (
                <div key={order.id} className="border rounded-lg p-4 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3">
                        <div>
                          <div className="font-medium">Order #{order.id.slice(-8)}</div>
                          <div className="text-sm text-gray-600">{order.supplier_name}</div>
                        </div>
                        {getStatusBadge(order.status)}
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-4 text-sm">
                      <div className="text-center">
                        <div className="font-medium">
                          <Calendar className="h-4 w-4 inline mr-1" />
                          {new Date(order.created_at).toLocaleDateString()}
                        </div>
                        <div className="text-gray-600">Created</div>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleViewOrder(order)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      {order.status === 'draft' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditOrder(order)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      )}
                      {order.status === 'draft' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleSendOrder(order.id)}
                          className="text-blue-600 hover:text-blue-700"
                        >
                          <Send className="h-4 w-4" />
                        </Button>
                      )}
                      {order.status === 'confirmed' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleReceiveOrder(order.id)}
                          className="text-green-600 hover:text-green-700"
                        >
                          <Truck className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                  
                  {order.notes && (
                    <div className="mt-3 text-sm text-gray-600">
                      <strong>Notes:</strong> {order.notes}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Order Form Dialog */}
      <Dialog open={showOrderForm} onOpenChange={setShowOrderForm}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingOrder ? 'Edit Order' : 'Create New Order'}
            </DialogTitle>
          </DialogHeader>
          <OrderListForm
            initialData={editingOrder}
            suppliers={suppliers}
            lowStockProducts={lowStockProducts}
            onSubmit={(data) => {
              // TODO: Implement order creation/update
              setShowOrderForm(false);
              setEditingOrder(null);
            }}
            onCancel={() => {
              setShowOrderForm(false);
              setEditingOrder(null);
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Order Details Dialog */}
      <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Order Details</DialogTitle>
          </DialogHeader>
          {selectedOrder && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-600">Order Number</label>
                  <p className="text-sm">#{selectedOrder.id.slice(-8)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Status</label>
                  <div className="mt-1">{getStatusBadge(selectedOrder.status)}</div>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Supplier</label>
                  <p className="text-sm">{selectedOrder.supplier_name}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Created Date</label>
                  <p className="text-sm">{new Date(selectedOrder.created_at).toLocaleDateString()}</p>
                </div>
              </div>
              
              {selectedOrder.notes && (
                <div>
                  <label className="text-sm font-medium text-gray-600">Notes</label>
                  <p className="text-sm mt-1">{selectedOrder.notes}</p>
                </div>
              )}
              
              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setSelectedOrder(null)}>
                  Close
                </Button>
                {selectedOrder.status === 'draft' && (
                  <Button onClick={() => handleSendOrder(selectedOrder.id)}>
                    Send Order
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
