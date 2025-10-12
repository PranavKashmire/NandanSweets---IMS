'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  PlusCircle,
  MinusCircle,
  XCircle,
  ShoppingCart,
  Package,
  History,
  Truck,
  IndianRupee,
  ClipboardList,
  Boxes,
  PackageCheck,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { dataApi } from '@/lib/data';
import type { Sweet, CartItem, Sale, PurchaseOrder } from '@/lib/types';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

const statusIcons = {
  requested: <ClipboardList className="h-4 w-4 text-muted-foreground" />,
  preparing: <Boxes className="h-4 w-4 text-blue-500" />,
  out_for_delivery: <Truck className="h-4 w-4 text-orange-500" />,
  delivered: <PackageCheck className="h-4 w-4 text-green-500" />,
  rejected: <PackageCheck className="h-4 w-4 text-red-500" />,
};

function SalesTab({ sweets, onDataChange }: { sweets: Sweet[], onDataChange: () => void }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const { user } = useAuth();
  const { toast } = useToast();

  const addToCart = (sweet: Sweet) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find((item) => item.id === sweet.id);
      if (existingItem) {
        if (existingItem.orderQuantity < sweet.quantity) {
          return prevCart.map((item) =>
            item.id === sweet.id ? { ...item, orderQuantity: item.orderQuantity + 1 } : item
          );
        } else {
            toast({ variant: "destructive", title: "Out of stock", description: `Only ${sweet.quantity} units of ${sweet.name} available.` });
            return prevCart;
        }
      }
      if (sweet.quantity > 0) {
        return [...prevCart, { ...sweet, orderQuantity: 1 }];
      } else {
        toast({ variant: "destructive", title: "Out of stock", description: `${sweet.name} is currently unavailable.` });
        return prevCart;
      }
    });
  };

  const updateQuantity = (sweetId: string, amount: number) => {
    setCart((prevCart) => {
      return prevCart
        .map((item) => {
          if (item.id === sweetId) {
            const newQuantity = item.orderQuantity + amount;
            const stock = sweets.find(s => s.id === sweetId)?.quantity ?? 0;
            if (newQuantity > stock) {
                toast({ variant: "destructive", title: "Out of stock", description: `Only ${stock} units available.`});
                return { ...item, orderQuantity: stock };
            }
            return { ...item, orderQuantity: newQuantity };
          }
          return item;
        })
        .filter((item) => item.orderQuantity > 0);
    });
  };

  const removeFromCart = (sweetId: string) => {
    setCart((prevCart) => prevCart.filter((item) => item.id !== sweetId));
  };

  const total = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.price * item.orderQuantity, 0);
  }, [cart]);

  const completeOrder = async (paymentMode: 'cash' | 'upi') => {
    if (!user || cart.length === 0) return;
    const sale: Omit<Sale, 'id' | 'timestamp'> = {
      kioskId: user.id,
      items: cart,
      totalPrice: total,
      paymentMode,
    };
    await dataApi.addSale(sale);
    toast({
      title: 'Order Completed!',
      description: `Sale of ₹${total} recorded.`,
    });
    setCart([]);
    onDataChange();
  };

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle>Sweets Menu</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sweets.map((sweet) => (
              <Card key={sweet.id} className="overflow-hidden">
                <Image
                  src={sweet.imageUrl}
                  alt={sweet.name}
                  width={400}
                  height={300}
                  className="w-full h-32 object-cover"
                  data-ai-hint={sweet.imageHint}
                />
                <CardHeader>
                  <CardTitle className="text-lg">{sweet.name}</CardTitle>
                  <CardDescription>
                    <Badge variant={sweet.quantity > 10 ? 'default' : 'destructive'} className="my-1">
                      {sweet.quantity > 0 ? `${sweet.quantity} in stock` : 'Out of stock'}
                    </Badge>
                  </CardDescription>
                </CardHeader>
                <CardFooter className="flex justify-between items-center">
                  <span className="font-bold text-lg">₹{sweet.price}</span>
                  <Button size="sm" onClick={() => addToCart(sweet)} disabled={sweet.quantity === 0}>
                    <PlusCircle className="h-4 w-4 mr-2" /> Add
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </CardContent>
        </Card>
      </div>

      <div>
        <Card className="sticky top-20">
          <CardHeader>
            <CardTitle>Current Order</CardTitle>
            <CardDescription>Items added to the cart.</CardDescription>
          </CardHeader>
          <CardContent className="max-h-80 overflow-y-auto">
            {cart.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">
                <ShoppingCart className="mx-auto h-12 w-12" />
                <p>Your cart is empty</p>
              </div>
            ) : (
              <div className="space-y-4">
                {cart.map((item) => (
                  <div key={item.id} className="flex items-center gap-4">
                    <Image src={item.imageUrl} alt={item.name} width={64} height={48} className="rounded-md" data-ai-hint={item.imageHint}/>
                    <div className="flex-grow">
                      <p className="font-medium">{item.name}</p>
                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => updateQuantity(item.id, -1)}>
                          <MinusCircle className="h-4 w-4" />
                        </Button>
                        <span>{item.orderQuantity}</span>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => updateQuantity(item.id, 1)}>
                          <PlusCircle className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <div className="text-right">
                       <p className="font-semibold">₹{item.price * item.orderQuantity}</p>
                       <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => removeFromCart(item.id)}>
                            <XCircle className="h-4 w-4" />
                       </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
          {cart.length > 0 && (
            <CardFooter className="flex flex-col gap-4">
              <Separator />
              <div className="w-full flex justify-between font-bold text-xl">
                <span>Total</span>
                <span>₹{total}</span>
              </div>
              <div className="w-full grid grid-cols-2 gap-2">
                <Button onClick={() => completeOrder('cash')}>Pay with Cash</Button>
                <Button onClick={() => completeOrder('upi')}>Pay with UPI</Button>
              </div>
              <Button variant="outline" className="w-full" onClick={() => setCart([])}>
                Cancel Order
              </Button>
            </CardFooter>
          )}
        </Card>
      </div>
    </div>
  );
}

function InventoryTab({ sweets }: { sweets: Sweet[] }) {
    const lowStockItems = useMemo(() => sweets.filter(s => s.quantity < 10), [sweets]);
    return (
        <Card>
            <CardHeader>
                <CardTitle>Live Inventory</CardTitle>
                <CardDescription>Current stock of all sweets.</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Sweet</TableHead>
                            <TableHead className="text-right">Quantity</TableHead>
                            <TableHead className="text-right">Status</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {sweets.map(sweet => (
                            <TableRow key={sweet.id}>
                                <TableCell className="font-medium flex items-center gap-2">
                                     <Image src={sweet.imageUrl} alt={sweet.name} width={40} height={30} className="rounded-md" data-ai-hint={sweet.imageHint}/>
                                     {sweet.name}
                                </TableCell>
                                <TableCell className="text-right">{sweet.quantity}</TableCell>
                                <TableCell className="text-right">
                                     <Badge variant={sweet.quantity > 10 ? "secondary" : "destructive"}>
                                        {sweet.quantity > 10 ? 'In Stock' : 'Low Stock'}
                                     </Badge>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>

                {lowStockItems.length > 0 && (
                    <div className="mt-6">
                        <h3 className="text-lg font-semibold text-destructive">Low Stock Warning!</h3>
                        <p className="text-muted-foreground">The following items are running low. A purchase order may have been created automatically.</p>
                        <ul className="list-disc list-inside mt-2">
                            {lowStockItems.map(item => <li key={item.id}>{item.name} ({item.quantity} left)</li>)}
                        </ul>
                    </div>
                )}
            </CardContent>
        </Card>
    )
}

function OrdersTab({ purchaseOrders }: { purchaseOrders: PurchaseOrder[] }) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Purchase Orders & Deliveries</CardTitle>
                <CardDescription>Track your orders from the factory.</CardDescription>
            </CardHeader>
            <CardContent>
                 <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Order ID</TableHead>
                            <TableHead>Items</TableHead>
                            <TableHead>Status</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {purchaseOrders.map(order => (
                            <TableRow key={order.id}>
                                <TableCell className="font-mono text-xs">{order.id}</TableCell>
                                <TableCell>{order.items.map(i => `${i.name} (x${i.quantity})`).join(', ')}</TableCell>
                                <TableCell>
                                     <Badge variant={order.status === 'delivered' ? 'default' : 'secondary'} className="capitalize">
                                        <div className="flex items-center gap-2">
                                            {statusIcons[order.status]}
                                            {order.status.replace('_', ' ')}
                                        </div>
                                     </Badge>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}

function RecentSalesTab({ sales }: { sales: Sale[] }) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Recent Sales</CardTitle>
                <CardDescription>History of your last few sales.</CardDescription>
            </CardHeader>
            <CardContent>
                 <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Order ID</TableHead>
                            <TableHead>Items</TableHead>
                            <TableHead>Total</TableHead>
                            <TableHead>Date</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {sales.slice(0, 10).map(sale => (
                            <TableRow key={sale.id}>
                                <TableCell className="font-mono text-xs">{sale.id}</TableCell>
                                <TableCell>{sale.items.length} items</TableCell>
                                <TableCell>₹{sale.totalPrice}</TableCell>
                                <TableCell>{format(new Date(sale.timestamp), "PPp")}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    )
}

export default function KioskPage() {
  const { user } = useAuth();
  const [sweets, setSweets] = useState<Sweet[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  
  const fetchData = useCallback(async () => {
    if (!user) return;
    const [sweetsData, salesData, poData] = await Promise.all([
      dataApi.getSweets(),
      dataApi.getSales(),
      dataApi.getPurchaseOrders(),
    ]);
    setSweets(sweetsData);
    setSales(salesData.filter(s => s.kioskId === user.id));
    setPurchaseOrders(poData.filter(po => po.kioskId === user.id));
  }, [user]);

  useEffect(() => {
    if (user) {
        fetchData();
        const unsubscribe = dataApi.subscribe(fetchData);
        return () => unsubscribe();
    }
  }, [fetchData, user]);
  
  const todayStats = useMemo(() => {
    const today = new Date().toDateString();
    const todaysSales = sales.filter(s => new Date(s.timestamp).toDateString() === today);
    const totalSales = todaysSales.reduce((sum, s) => sum + s.totalPrice, 0);
    const lowStockCount = sweets.filter(s => s.quantity < 10).length;
    return {
        totalSales,
        ordersCompleted: todaysSales.length,
        lowStockItems: lowStockCount,
    }
  }, [sales, sweets]);

  if (!user) {
    return null; // Or a loading spinner
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold font-headline">Kiosk Dashboard</h1>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Today&apos;s Revenue</CardTitle>
                <IndianRupee className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">₹{todayStats.totalSales}</div>
            </CardContent>
        </Card>
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Orders Completed Today</CardTitle>
                <ShoppingCart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{todayStats.ordersCompleted}</div>
            </CardContent>
        </Card>
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{todayStats.lowStockItems}</div>
            </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="sales">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="sales"><ShoppingCart className="h-4 w-4 mr-2"/>Sales System</TabsTrigger>
          <TabsTrigger value="inventory"><Package className="h-4 w-4 mr-2"/>Inventory</TabsTrigger>
          <TabsTrigger value="orders"><Truck className="h-4 w-4 mr-2"/>Deliveries</TabsTrigger>
          <TabsTrigger value="recent-sales"><History className="h-4 w-4 mr-2"/>Recent Sales</TabsTrigger>
        </TabsList>
        <TabsContent value="sales">
          <SalesTab sweets={sweets} onDataChange={fetchData}/>
        </TabsContent>
        <TabsContent value="inventory">
          <InventoryTab sweets={sweets}/>
        </TabsContent>
        <TabsContent value="orders">
          <OrdersTab purchaseOrders={purchaseOrders} />
        </TabsContent>
        <TabsContent value="recent-sales">
          <RecentSalesTab sales={sales} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
