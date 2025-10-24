
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Package,
  PackageCheck,
  Truck,
  MoreHorizontal,
  PlusCircle,
  FileText,
  Boxes,
  ClipboardList,
  IndianRupee,
  ShoppingCart,
  Store,
  Trash2,
  Timer,
  TimerOff,
} from 'lucide-react';
import { dataApi } from '@/lib/data';
import type { Sweet, PurchaseOrder, Sale, User, Kiosk } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';
import { format, formatDistanceToNow, isToday } from 'date-fns';
import { useCollection, useFirestore, useMemoFirebase, errorEmitter, FirestorePermissionError } from '@/firebase';
import { collection, doc, updateDoc } from 'firebase/firestore';

const statusIcons = {
  requested: <ClipboardList className="h-4 w-4 text-muted-foreground" />,
  preparing: <Boxes className="h-4 w-4 text-blue-500" />,
  out_for_delivery: <Truck className="h-4 w-4 text-orange-500" />,
  delivered: <PackageCheck className="h-4 w-4 text-green-500" />,
  rejected: <PackageCheck className="h-4 w-4 text-red-500" />,
};

export default function FactoryDashboard() {
  const [sweets, setSweets] = useState<Sweet[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  
  const firestore = useFirestore();
  const kiosksCollectionRef = useMemoFirebase(() => firestore ? collection(firestore, 'kiosks') : null, [firestore]);
  const { data: kiosks } = useCollection<Kiosk>(kiosksCollectionRef);

  const [isEditDialogOpen, setEditDialogOpen] = useState(false);
  const [isAddDialogOpen, setAddDialogOpen] = useState(false);
  const [isEditOrderDialogOpen, setEditOrderDialogOpen] = useState(false);
  const [selectedSweet, setSelectedSweet] = useState<Sweet | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<PurchaseOrder | null>(null);
  const [newSweet, setNewSweet] = useState({ name: '', price: 0, quantity: 0 });
  const { toast } = useToast();

  const fetchData = async () => {
    const [sweetsData, poData, salesData] = await Promise.all([
      dataApi.getSweets(),
      dataApi.getPurchaseOrders(),
      dataApi.getSales(),
    ]);
    setSweets(sweetsData);
    setPurchaseOrders(poData.sort((a,b) => (new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())).sort((a,b) => (a.status === 'requested' ? -1 : 1)));
    setSales(salesData);
  };

  useEffect(() => {
    fetchData();
    const unsubscribe = dataApi.subscribe(fetchData);
    return () => unsubscribe();
  }, []);

  const handleUpdateStatus = async (orderId: string, status: PurchaseOrder['status']) => {
    if (!firestore) return;
    const orderDocRef = doc(firestore, 'purchaseOrders', orderId);
    const payload = { status };
    updateDoc(orderDocRef, payload)
      .then(() => {
        toast({
          title: 'Order Status Updated',
          description: `Order ${orderId} marked as ${status}.`,
        });
      })
      .catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
          path: orderDocRef.path,
          operation: 'update',
          requestResourceData: payload,
        });
        errorEmitter.emit('permission-error', permissionError);
      });
  };

  const handleEditSweet = (sweet: Sweet) => {
    setSelectedSweet(sweet);
    setEditDialogOpen(true);
  };
  
  const handleSaveSweet = async () => {
    if (selectedSweet) {
        await dataApi.updateSweet(selectedSweet);
        toast({ title: 'Success', description: `${selectedSweet.name} has been updated.`});
        setEditDialogOpen(false);
    }
  }

  const handleAddNewSweet = async () => {
    if (newSweet.name && newSweet.price > 0 && newSweet.quantity >= 0) {
        await dataApi.addSweet(newSweet);
        toast({ title: 'Success', description: `${newSweet.name} has been added.`});
        setAddDialogOpen(false);
        setNewSweet({ name: '', price: 0, quantity: 0 });
    } else {
        toast({ variant: 'destructive', title: 'Error', description: 'Please fill all fields correctly.'})
    }
  }

  const handleDeleteSweet = async () => {
    if (selectedSweet) {
      await dataApi.deleteSweet(selectedSweet.id);
      toast({ title: 'Success', description: `${selectedSweet.name} has been deleted.` });
      setEditDialogOpen(false);
    }
  };

  const handleEditOrder = (order: PurchaseOrder) => {
    setSelectedOrder(JSON.parse(JSON.stringify(order))); // Deep copy to avoid direct state mutation
    setEditOrderDialogOpen(true);
  };
  
  const handleSaveOrder = async () => {
      if (selectedOrder) {
          await dataApi.updatePurchaseOrder(selectedOrder);
          toast({ title: 'Success', description: `Purchase order ${selectedOrder.id} has been updated.`});
          setEditOrderDialogOpen(false);
          setSelectedOrder(null);
      }
  };
  
  const handleOrderItemChange = (index: number, field: 'quantity', value: number) => {
      if (selectedOrder) {
          const updatedItems = [...selectedOrder.items];
          updatedItems[index] = { ...updatedItems[index], [field]: value };
          setSelectedOrder({ ...selectedOrder, items: updatedItems });
      }
  };

  const handleRemoveOrderItem = (index: number) => {
    if(selectedOrder) {
        const updatedItems = selectedOrder.items.filter((_, i) => i !== index);
        setSelectedOrder({...selectedOrder, items: updatedItems});
    }
  }

  const handleAddOrderItem = () => {
    if(selectedOrder) {
        const firstAvailableSweet = sweets.find(s => !selectedOrder.items.some(i => i.sweetId === s.id));
        if(firstAvailableSweet) {
             const newItem = { sweetId: firstAvailableSweet.id, name: firstAvailableSweet.name, quantity: 10 };
             setSelectedOrder({...selectedOrder, items: [...selectedOrder.items, newItem]});
        } else {
            toast({variant: 'destructive', title: 'No more sweets to add', description: 'All available sweets are already in the order.'})
        }
    }
  }

  const overviewStats = useMemo(() => {
    const totalDispatched = purchaseOrders.filter(p => p.status === 'delivered').length;
    const pendingProduction = purchaseOrders.filter(p => p.status === 'preparing').length;
    const totalStock = sweets.reduce((sum, s) => sum + s.quantity, 0);
    const totalRevenue = sales.reduce((sum, s) => sum + s.totalPrice, 0);
    const totalOrders = sales.length;
    return { totalDispatched, pendingProduction, totalStock, totalRevenue, totalOrders };
  }, [purchaseOrders, sweets, sales]);

  const kioskRevenues = useMemo(() => {
    const revenues = new Map<string, number>();
    sales.forEach(sale => {
      const currentRevenue = revenues.get(sale.kioskId) || 0;
      revenues.set(sale.kioskId, currentRevenue + sale.totalPrice);
    });
    return revenues;
  }, [sales]);

  const getKioskName = (kioskId: string) => {
    if (!kiosks) return kioskId;
    const kiosk = kiosks.find(k => k.id === kioskId);
    return kiosk ? kiosk.name : kioskId;
  };

  const todaysPurchaseOrders = useMemo(() => {
    return purchaseOrders.filter(order => isToday(new Date(order.timestamp)));
  }, [purchaseOrders]);


  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold font-headline">Factory Manager Dashboard</h1>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-5">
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
            <CardTitle className="text-sm font-medium">Total Stock</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{overviewStats.totalStock} units</div>
            <p className="text-xs text-muted-foreground">Across all sweet types</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Production</CardTitle>
            <Boxes className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{overviewStats.pendingProduction} orders</div>
            <p className="text-xs text-muted-foreground">Currently in preparation</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Dispatches</CardTitle>
            <PackageCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{overviewStats.totalDispatched}</div>
            <p className="text-xs text-muted-foreground">Completed and delivered orders</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 grid-cols-1">
        <Card>
          <CardHeader>
            <CardTitle>Incoming Purchase Orders for Today</CardTitle>
            <CardDescription>
              Review and manage purchase orders from kiosks for the current day.
            </CardDescription>
          </CardHeader>
          <CardContent className="max-h-[400px] overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kiosk Name</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {todaysPurchaseOrders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">{getKioskName(order.kioskId)}</TableCell>
                    <TableCell>
                      {order.items.map((item) => (
                        <div key={item.sweetId}>
                          {item.name} (x{item.quantity})
                        </div>
                      ))}
                    </TableCell>
                    <TableCell>
                      <Badge variant={order.status === 'delivered' ? 'default' : 'secondary'} className="capitalize">
                         <div className="flex items-center gap-2">
                           {statusIcons[order.status]}
                           {order.status.replace('_', ' ')}
                         </div>
                      </Badge>
                    </TableCell>
                    <TableCell>
                        <div className="text-xs text-muted-foreground" title={format(new Date(order.timestamp), "PPpp")}>
                            {formatDistanceToNow(new Date(order.timestamp), { addSuffix: true })}
                        </div>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button aria-haspopup="true" size="icon" variant="ghost">
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Toggle menu</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleEditOrder(order)}>Edit Order</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleUpdateStatus(order.id, 'preparing')}>Mark as Preparing</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleUpdateStatus(order.id, 'out_for_delivery')}>Mark as Out for Delivery</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleUpdateStatus(order.id, 'delivered')}>Mark as Delivered</DropdownMenuItem>
                          <DropdownMenuItem className="text-red-600" onClick={() => handleUpdateStatus(order.id, 'rejected')}>Reject Order</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Inventory & Stock Control</CardTitle>
              <CardDescription>Manage your sweet inventory.</CardDescription>
            </div>
            <Dialog open={isAddDialogOpen} onOpenChange={setAddDialogOpen}>
                <DialogTrigger asChild>
                    <Button size="sm" className="gap-1">
                        <PlusCircle className="h-3.5 w-3.5" />
                        <span className="sr-only sm:not-sr-only">Add New</span>
                    </Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Add New Sweet</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="name" className="text-right">Name</Label>
                            <Input id="name" value={newSweet.name} onChange={(e) => setNewSweet({...newSweet, name: e.target.value})} className="col-span-3" />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="price" className="text-right">Price</Label>
                            <Input id="price" type="number" value={newSweet.price} onChange={(e) => setNewSweet({...newSweet, price: Number(e.target.value)})} className="col-span-3" />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="quantity" className="text-right">Quantity</Label>
                            <Input id="quantity" type="number" value={newSweet.quantity} onChange={(e) => setNewSweet({...newSweet, quantity: Number(e.target.value)})} className="col-span-3" />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button onClick={handleAddNewSweet}>Add Sweet</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent className="max-h-[400px] overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sweet</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sweets.map((sweet) => (
                  <TableRow key={sweet.id}>
                    <TableCell className="font-medium flex items-center gap-2">
                      <Image src={sweet.imageUrl} alt={sweet.name} width={40} height={30} className="rounded-md" data-ai-hint={sweet.imageHint}/>
                      {sweet.name}
                    </TableCell>
                    <TableCell>{sweet.quantity}</TableCell>
                    <TableCell>₹{sweet.price}</TableCell>
                    <TableCell>
                      <Badge variant={sweet.quantity > 50 ? "secondary" : sweet.quantity > 10 ? 'default' : 'destructive'}>
                        {sweet.quantity > 100 ? "Overstocked" : sweet.quantity > 10 ? "Healthy" : "Low Stock"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button variant="outline" size="sm" onClick={() => handleEditSweet(sweet)}>Edit</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

       <div className="grid gap-4 grid-cols-1">
        <Card>
          <CardHeader>
            <CardTitle>Todays reports</CardTitle>
            <CardDescription>Performance and timing for each kiosk.</CardDescription>
          </CardHeader>
          <CardContent className="max-h-[300px] overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kiosk</TableHead>
                  <TableHead>Revenue</TableHead>
                  <TableHead>Opened</TableHead>
                  <TableHead>Closed</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {kiosks && kiosks.map((kiosk) => (
                  <TableRow key={kiosk.id}>
                    <TableCell className="font-medium">{kiosk.name}</TableCell>
                    <TableCell>₹{(kioskRevenues.get(kiosk.id) || 0).toLocaleString()}</TableCell>
                    <TableCell>
                      {kiosk.openingTime ? (
                        <div className="flex items-center gap-2">
                           <Timer className="h-4 w-4 text-green-500" />
                           {format(new Date(kiosk.openingTime), 'p')}
                        </div>
                      ) : '-'}
                    </TableCell>
                     <TableCell>
                      {kiosk.closingTime ? (
                        <div className="flex items-center gap-2">
                           <TimerOff className="h-4 w-4 text-red-500" />
                           {format(new Date(kiosk.closingTime), 'p')}
                        </div>
                      ) : '-'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
       </div>

       <Dialog open={isEditDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Edit {selectedSweet?.name}</DialogTitle>
            </DialogHeader>
            {selectedSweet && (
                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="edit-name" className="text-right">Name</Label>
                        <Input id="edit-name" value={selectedSweet.name} onChange={(e) => setSelectedSweet({...selectedSweet, name: e.target.value})} className="col-span-3" />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="edit-price" className="text-right">Price</Label>
                        <Input id="edit-price" type="number" value={selectedSweet.price} onChange={(e) => setSelectedSweet({...selectedSweet, price: Number(e.target.value)})} className="col-span-3" />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="edit-quantity" className="text-right">Quantity</Label>
                        <Input id="edit-quantity" type="number" value={selectedSweet.quantity} onChange={(e) => setSelectedSweet({...selectedSweet, quantity: Number(e.target.value)})} className="col-span-3" />
                    </div>
                </div>
            )}
            <DialogFooter>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" className="mr-auto">Delete Item</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This action cannot be undone. This will permanently delete the
                      sweet and remove its data from your inventory.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDeleteSweet}>
                      Continue
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
              <Button onClick={handleSaveSweet}>Save Changes</Button>
            </DialogFooter>
        </DialogContent>
       </Dialog>
       
       <Dialog open={isEditOrderDialogOpen} onOpenChange={setEditOrderDialogOpen}>
            <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                    <DialogTitle>Edit Purchase Order</DialogTitle>
                    <DialogDescription>
                        Editing order ID: {selectedOrder?.id}
                    </DialogDescription>
                </DialogHeader>
                {selectedOrder && (
                    <div className="grid gap-4 py-4">
                        <div className="space-y-2">
                            {selectedOrder.items.map((item, index) => (
                                <div key={index} className="grid grid-cols-[1fr_100px_auto] items-center gap-2">
                                    <p>{item.name}</p>
                                    <Input
                                        type="number"
                                        value={item.quantity}
                                        onChange={(e) => handleOrderItemChange(index, 'quantity', Number(e.target.value))}
                                        className="w-full"
                                    />
                                    <Button variant="ghost" size="icon" onClick={() => handleRemoveOrderItem(index)}>
                                        <Trash2 className="h-4 w-4 text-destructive"/>
                                    </Button>
                                </div>
                            ))}
                        </div>
                         <Button variant="outline" size="sm" onClick={handleAddOrderItem} className="mt-2">
                            <PlusCircle className="mr-2 h-4 w-4" /> Add Item
                        </Button>
                    </div>
                )}
                <DialogFooter>
                    <Button variant="outline" onClick={() => setEditOrderDialogOpen(false)}>Cancel</Button>
                    <Button onClick={handleSaveOrder}>Save Changes</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    </div>
  );
}
