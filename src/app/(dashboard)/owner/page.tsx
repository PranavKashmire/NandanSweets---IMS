
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  IndianRupee,
  ShoppingCart,
  Package,
  Sparkles,
  ClipboardList,
} from 'lucide-react';
import { dataApi } from '@/lib/data';
import type { Sweet, Sale, PurchaseOrder } from '@/lib/types';
import { generateBusinessInsights } from '@/ai/flows/generate-business-insights';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { format, subDays } from 'date-fns';

function GenAIReport() {
  const [request, setRequest] = useState('');
  const [report, setReport] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleGenerate = async () => {
    if (!request) return;
    setIsLoading(true);
    setReport('');
    try {
      const result = await generateBusinessInsights({ request });
      setReport(result.report);
    } catch (error) {
      console.error(error);
      setReport('Sorry, I was unable to generate the report.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          Business Performance Analytics
        </CardTitle>
        <CardDescription>
          Use AI to generate custom reports and charts. Ask for things like "top 5 sweets by revenue" or "weekly sales trend".
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Textarea
          placeholder="Enter your request for a business insight report..."
          value={request}
          onChange={(e) => setRequest(e.target.value)}
        />
        <Button onClick={handleGenerate} disabled={isLoading}>
          {isLoading ? 'Generating...' : 'Generate Report'}
        </Button>
        {report && (
          <Card className="bg-muted/50">
            <CardHeader>
              <CardTitle>Generated Insights</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="whitespace-pre-wrap font-sans text-sm">{report}</pre>
            </CardContent>
          </Card>
        )}
      </CardContent>
    </Card>
  );
}


export default function OwnerDashboard() {
  const [sweets, setSweets] = useState<Sweet[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);

  const fetchData = async () => {
    const [sweetsData, salesData, poData] = await Promise.all([
      dataApi.getSweets(),
      dataApi.getSales(),
      dataApi.getPurchaseOrders(),
    ]);
    setSweets(sweetsData);
    setSales(salesData);
    setPurchaseOrders(poData);
  };

  useEffect(() => {
    fetchData();
    const unsubscribe = dataApi.subscribe(fetchData);
    return () => unsubscribe();
  }, []);

  const overviewStats = useMemo(() => {
    const totalRevenue = sales.reduce((sum, s) => sum + s.totalPrice, 0);
    const totalOrders = sales.length;
    const activeDeliveries = purchaseOrders.filter(
      (p) => p.status === 'preparing' || p.status === 'out_for_delivery'
    ).length;
    const lowStockAlerts = sweets.filter((s) => s.quantity < 10).length;
    return { totalRevenue, totalOrders, activeDeliveries, lowStockAlerts };
  }, [sales, purchaseOrders, sweets]);

  const salesByDay = useMemo(() => {
    const last7Days = Array.from({ length: 7 }, (_, i) => subDays(new Date(), i)).reverse();
    return last7Days.map(day => {
        const dayStr = format(day, 'yyyy-MM-dd');
        const total = sales
            .filter(s => format(new Date(s.timestamp), 'yyyy-MM-dd') === dayStr)
            .reduce((sum, s) => sum + s.totalPrice, 0);
        return { date: format(day, 'MMM d'), total };
    });
  }, [sales]);

  const topSweets = useMemo(() => {
    const sweetSales = new Map<string, { name: string; quantity: number; revenue: number }>();
    sales.forEach(sale => {
      sale.items.forEach(item => {
        const existing = sweetSales.get(item.id) || { name: item.name, quantity: 0, revenue: 0 };
        existing.quantity += item.orderQuantity;
        existing.revenue += item.orderQuantity * item.price;
        sweetSales.set(item.id, existing);
      });
    });
    return Array.from(sweetSales.values()).sort((a,b) => b.revenue - a.revenue).slice(0, 5);
  }, [sales]);

  const chartConfig = {
      total: { label: 'Revenue', color: 'hsl(var(--primary))' },
  };

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold font-headline">Shop Owner Dashboard</h1>
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <IndianRupee className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{overviewStats.totalRevenue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">All-time revenue</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{overviewStats.totalOrders}</div>
            <p className="text-xs text-muted-foreground">Across all kiosks</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Deliveries</CardTitle>
            <ClipboardList className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{overviewStats.activeDeliveries}</div>
            <p className="text-xs text-muted-foreground">Orders being processed</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Alerts</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{overviewStats.lowStockAlerts}</div>
            <p className="text-xs text-muted-foreground">Items needing restock</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 grid-cols-1 lg:grid-cols-7">
        <Card className="lg:col-span-4">
            <CardHeader>
                <CardTitle>Weekly Revenue</CardTitle>
            </CardHeader>
            <CardContent>
                 <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
                    <BarChart accessibilityLayer data={salesByDay}>
                        <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} fontSize={12} />
                        <YAxis tickLine={false} axisLine={false} tickMargin={8} fontSize={12} tickFormatter={(value) => `₹${value}`} />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Bar dataKey="total" fill="var(--color-total)" radius={4} />
                    </BarChart>
                </ChartContainer>
            </CardContent>
        </Card>
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Top 5 Sweets by Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Sweet</TableHead>
                        <TableHead className="text-right">Revenue</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {topSweets.map(sweet => (
                        <TableRow key={sweet.name}>
                            <TableCell className="font-medium">{sweet.name}</TableCell>
                            <TableCell className="text-right">₹{sweet.revenue.toLocaleString()}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
       <div className="grid gap-6 grid-cols-1 lg:grid-cols-7">
         <Card className="lg:col-span-4">
            <CardHeader>
              <CardTitle>Combined Inventory Insights</CardTitle>
            </CardHeader>
            <CardContent className="max-h-[300px] overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Sweet</TableHead>
                    <TableHead className="text-right">Total Stock</TableHead>
                    <TableHead className="text-right">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sweets.map((sweet) => (
                    <TableRow key={sweet.id}>
                      <TableCell>{sweet.name}</TableCell>
                      <TableCell className="text-right">{sweet.quantity}</TableCell>
                      <TableCell className="text-right">
                        <Badge variant={sweet.quantity > 50 ? "secondary" : sweet.quantity > 10 ? 'default' : 'destructive'}>
                          {sweet.quantity > 100 ? "Overstocked" : sweet.quantity > 10 ? "Healthy" : "Low Stock"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
          <div className="lg:col-span-3">
            <GenAIReport />
          </div>
       </div>

    </div>
  );
}
