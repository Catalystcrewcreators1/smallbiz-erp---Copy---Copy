import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown,
  Download,
  Calendar,
  DollarSign,
  Package,
  Users,
  FileText,
  PieChart,
  Activity
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils/money';
import { useSalesSummary, useTopSellingProducts } from '@/hooks/useInvoices';
import { useTodaySales } from '@/hooks/useInvoices';
import { ReportsAPI } from '@/lib/api/reports';
import { PDFGenerator } from '@/lib/utils/pdf';
import { toast } from 'sonner';

export const ReportsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('sales');
  const [dateRange, setDateRange] = useState({
    from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    to: new Date().toISOString().split('T')[0],
  });
  const [showExportDialog, setShowExportDialog] = useState(false);

  // Data hooks
  const { data: todaySales } = useTodaySales();
  const { data: salesSummary, isLoading: salesLoading } = useSalesSummary(dateRange.from, dateRange.to);
  const { data: topProducts } = useTopSellingProducts(10);

  // Mock data for demonstration
  const [reportsData, setReportsData] = useState({
    stockValuation: {
      totalValue: 1250000,
      totalProducts: 45,
      products: [
        { name: 'Rice 1kg', stock: 100, value: 450000 },
        { name: 'Oil 1L', stock: 50, value: 600000 },
        { name: 'Sugar 500g', stock: 200, value: 200000 },
      ]
    },
    profitLoss: {
      revenue: 500000,
      costOfGoodsSold: 300000,
      grossProfit: 200000,
      expenses: 50000,
      netProfit: 150000,
      grossProfitMargin: 40,
      netProfitMargin: 30,
    },
    gstSummary: {
      totalTaxableAmount: 450000,
      totalTaxAmount: 81000,
      gstBreakdown: [
        { gst_rate: 5, taxable_amount: 200000, tax_amount: 10000 },
        { gst_rate: 12, taxable_amount: 150000, tax_amount: 18000 },
        { gst_rate: 18, taxable_amount: 100000, tax_amount: 18000 },
      ]
    },
    customerAnalysis: {
      totalCustomers: 45,
      activeCustomers: 38,
      topCustomers: [
        { name: 'John Doe', purchases: 75000, invoices: 12 },
        { name: 'Jane Smith', purchases: 65000, invoices: 8 },
        { name: 'Bob Johnson', purchases: 45000, invoices: 6 },
      ]
    }
  });

  // Handle date range change
  const handleDateRangeChange = (field: 'from' | 'to', value: string) => {
    setDateRange(prev => ({ ...prev, [field]: value }));
  };

  // Handle export report
  const handleExportReport = async (reportType: string) => {
    try {
      const csvData = await ReportsAPI.exportReportToCSV(
        reportType as any,
        dateRange.from,
        dateRange.to
      );
      
      const blob = new Blob([csvData], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${reportType}-report-${dateRange.from}-to-${dateRange.to}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      toast.success('Report exported successfully');
      setShowExportDialog(false);
    } catch (error) {
      toast.error('Failed to export report');
    }
  };

  // Handle PDF generation
  const handleGeneratePDF = async (reportType: string) => {
    try {
      let html = '';
      
      switch (reportType) {
        case 'sales':
          html = PDFGenerator.generateSalesReportPDF(
            salesSummary || { totalSales: 0, totalInvoices: 0, averageBillValue: 0, totalTax: 0, dailySales: [] },
            dateRange.from,
            dateRange.to
          );
          break;
        default:
          html = '<html><body><h1>Report not available</h1></body></html>';
      }
      
      const pdfBlob = await PDFGenerator.htmlToPDF(html);
      PDFGenerator.downloadPDF(pdfBlob, `${reportType}-report.pdf`);
      
      toast.success('PDF generated successfully');
    } catch (error) {
      toast.error('Failed to generate PDF');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports & Analytics</h1>
          <p className="text-gray-600">Business insights and performance metrics</p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" onClick={() => setShowExportDialog(true)}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Date Range Selector */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Calendar className="h-5 w-5" />
            <span>Report Period</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-4">
            <div>
              <label className="text-sm font-medium text-gray-600">From Date</label>
              <input
                type="date"
                value={dateRange.from}
                onChange={(e) => handleDateRangeChange('from', e.target.value)}
                className="ml-2 px-3 py-2 border border-gray-300 rounded-md text-sm"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600">To Date</label>
              <input
                type="date"
                value={dateRange.to}
                onChange={(e) => handleDateRangeChange('to', e.target.value)}
                className="ml-2 px-3 py-2 border border-gray-300 rounded-md text-sm"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Today's Summary */}
      {todaySales && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Today's Sales</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(todaySales.totalSales)}</div>
              <p className="text-xs text-muted-foreground">{todaySales.totalInvoices} invoices</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Average Bill</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(todaySales.averageBillValue)}</div>
              <p className="text-xs text-muted-foreground">Per transaction</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Top Product</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{topProducts?.[0]?.product_name || 'N/A'}</div>
              <p className="text-xs text-muted-foreground">Best seller</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Reports Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="sales">Sales</TabsTrigger>
          <TabsTrigger value="products">Products</TabsTrigger>
          <TabsTrigger value="customers">Customers</TabsTrigger>
          <TabsTrigger value="profit">P&L</TabsTrigger>
          <TabsTrigger value="gst">GST</TabsTrigger>
        </TabsList>

        <TabsContent value="sales" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Sales Summary</CardTitle>
              <CardDescription>Sales performance for the selected period</CardDescription>
            </CardHeader>
            <CardContent>
              {salesLoading ? (
                <div className="text-center py-8">Loading...</div>
              ) : salesSummary ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">
                        {formatCurrency(salesSummary.totalSales)}
                      </div>
                      <div className="text-sm text-gray-600">Total Sales</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">
                        {salesSummary.totalInvoices}
                      </div>
                      <div className="text-sm text-gray-600">Total Invoices</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-purple-600">
                        {formatCurrency(salesSummary.averageBillValue)}
                      </div>
                      <div className="text-sm text-gray-600">Average Bill</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-orange-600">
                        {formatCurrency(salesSummary.totalTax)}
                      </div>
                      <div className="text-sm text-gray-600">Total Tax</div>
                    </div>
                  </div>

                  {/* Daily Sales Chart Placeholder */}
                  <div className="bg-gray-50 p-8 rounded-lg text-center">
                    <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                    <p className="text-gray-600">Daily Sales Chart</p>
                    <p className="text-sm text-gray-500">Chart visualization would be displayed here</p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No sales data available</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="products" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Product Performance</CardTitle>
              <CardDescription>Top selling and slow moving products</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div>
                  <h4 className="font-medium mb-3">Top Selling Products</h4>
                  <div className="space-y-2">
                    {topProducts?.slice(0, 5).map((product, index) => (
                      <div key={product.product_id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center space-x-3">
                          <Badge variant="outline">#{index + 1}</Badge>
                          <div>
                            <div className="font-medium">{product.product_name}</div>
                            <div className="text-sm text-gray-600">{product.product_sku}</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium">{product.total_quantity} units</div>
                          <div className="text-sm text-gray-600">{formatCurrency(product.total_amount)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-3">Stock Valuation</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <div className="text-2xl font-bold">{reportsData.stockValuation.totalProducts}</div>
                      <div className="text-sm text-gray-600">Total Products</div>
                    </div>
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <div className="text-2xl font-bold">{formatCurrency(reportsData.stockValuation.totalValue)}</div>
                      <div className="text-sm text-gray-600">Total Value</div>
                    </div>
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <div className="text-2xl font-bold">{formatCurrency(reportsData.stockValuation.totalValue / reportsData.stockValuation.totalProducts)}</div>
                      <div className="text-sm text-gray-600">Avg Value per Product</div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="customers" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Customer Analysis</CardTitle>
              <CardDescription>Customer performance and insights</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <div className="text-2xl font-bold">{reportsData.customerAnalysis.totalCustomers}</div>
                    <div className="text-sm text-gray-600">Total Customers</div>
                  </div>
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <div className="text-2xl font-bold">{reportsData.customerAnalysis.activeCustomers}</div>
                    <div className="text-sm text-gray-600">Active Customers</div>
                  </div>
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <div className="text-2xl font-bold">
                      {Math.round((reportsData.customerAnalysis.activeCustomers / reportsData.customerAnalysis.totalCustomers) * 100)}%
                    </div>
                    <div className="text-sm text-gray-600">Active Rate</div>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-3">Top Customers</h4>
                  <div className="space-y-2">
                    {reportsData.customerAnalysis.topCustomers.map((customer, index) => (
                      <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center space-x-3">
                          <Badge variant="outline">#{index + 1}</Badge>
                          <div>
                            <div className="font-medium">{customer.name}</div>
                            <div className="text-sm text-gray-600">{customer.invoices} invoices</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium">{formatCurrency(customer.purchases)}</div>
                          <div className="text-sm text-gray-600">Total Purchases</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="profit" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Profit & Loss Statement</CardTitle>
              <CardDescription>Financial performance for the selected period</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                      <span className="font-medium">Revenue</span>
                      <span className="font-bold text-green-600">{formatCurrency(reportsData.profitLoss.revenue)}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
                      <span className="font-medium">Cost of Goods Sold</span>
                      <span className="font-bold text-red-600">{formatCurrency(reportsData.profitLoss.costOfGoodsSold)}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                      <span className="font-medium">Gross Profit</span>
                      <span className="font-bold text-blue-600">{formatCurrency(reportsData.profitLoss.grossProfit)}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-orange-50 rounded-lg">
                      <span className="font-medium">Expenses</span>
                      <span className="font-bold text-orange-600">{formatCurrency(reportsData.profitLoss.expenses)}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-purple-50 rounded-lg border-2 border-purple-200">
                      <span className="font-medium">Net Profit</span>
                      <span className="font-bold text-purple-600">{formatCurrency(reportsData.profitLoss.netProfit)}</span>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <div className="text-2xl font-bold text-green-600">{reportsData.profitLoss.grossProfitMargin}%</div>
                      <div className="text-sm text-gray-600">Gross Profit Margin</div>
                    </div>
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <div className="text-2xl font-bold text-blue-600">{reportsData.profitLoss.netProfitMargin}%</div>
                      <div className="text-sm text-gray-600">Net Profit Margin</div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="gst" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>GST Summary</CardTitle>
              <CardDescription>GST collection and breakdown</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <div className="text-2xl font-bold">{formatCurrency(reportsData.gstSummary.totalTaxableAmount)}</div>
                    <div className="text-sm text-gray-600">Total Taxable Amount</div>
                  </div>
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <div className="text-2xl font-bold">{formatCurrency(reportsData.gstSummary.totalTaxAmount)}</div>
                    <div className="text-sm text-gray-600">Total Tax Collected</div>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-3">GST Breakdown</h4>
                  <div className="space-y-2">
                    {reportsData.gstSummary.gstBreakdown.map((breakdown, index) => (
                      <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center space-x-3">
                          <Badge variant="outline">{breakdown.gst_rate}%</Badge>
                          <div>
                            <div className="font-medium">{formatCurrency(breakdown.taxable_amount)}</div>
                            <div className="text-sm text-gray-600">Taxable Amount</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium">{formatCurrency(breakdown.tax_amount)}</div>
                          <div className="text-sm text-gray-600">Tax Amount</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Export Dialog */}
      <Dialog open={showExportDialog} onOpenChange={setShowExportDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Export Report</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-600">Select Report Type</label>
              <div className="grid grid-cols-2 gap-2 mt-2">
                <Button
                  variant="outline"
                  onClick={() => handleExportReport('sales')}
                  className="justify-start"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Sales Report
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleExportReport('products')}
                  className="justify-start"
                >
                  <Package className="h-4 w-4 mr-2" />
                  Products Report
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleExportReport('customers')}
                  className="justify-start"
                >
                  <Users className="h-4 w-4 mr-2" />
                  Customers Report
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleExportReport('gst')}
                  className="justify-start"
                >
                  <Activity className="h-4 w-4 mr-2" />
                  GST Report
                </Button>
              </div>
            </div>
            
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setShowExportDialog(false)}>
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};