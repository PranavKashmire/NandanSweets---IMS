
'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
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
} from "@/components/ui/alert-dialog"
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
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
  Clock,
  Camera,
  Timer,
  TimerOff,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { dataApi } from '@/lib/data';
import type { Sweet, CartItem, Sale, PurchaseOrder, Kiosk } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { format, isToday } from 'date-fns';
import { useDoc, useFirestore, useMemoFirebase, errorEmitter, FirestorePermissionError } from '@/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { useAuth } from '@/hooks/use-auth';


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
        return [...prevCart, { ...prevCart, ...sweet, orderQuantity: 1 }];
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
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item Name</TableHead>
                  <TableHead className="text-center">In Stock</TableHead>
                  <TableHead className="text-right">Add Item</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sweets.map((sweet) => (
                  <TableRow key={sweet.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-3">
                        <Image
                          src={sweet.imageUrl}
                          alt={sweet.name}
                          width={64}
                          height={48}
                          className="rounded-md object-cover"
                          data-ai-hint={sweet.imageHint}
                        />
                        <div>
                          <p className="font-semibold">{sweet.name}</p>
                          <p className="text-sm text-muted-foreground">₹{sweet.price}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant={sweet.quantity > 10 ? 'default' : 'destructive'}>
                        {sweet.quantity > 0 ? `${sweet.quantity}` : 'Out'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" onClick={() => addToCart(sweet)} disabled={sweet.quantity === 0}>
                        <PlusCircle className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <div className="lg:sticky lg:top-4">
        <Card>
          <CardHeader>
            <CardTitle>Current Order</CardTitle>
            <CardDescription>Items added to the cart.</CardDescription>
          </CardHeader>
          <CardContent className="max-h-[50vh] overflow-y-auto">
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
                <div className="overflow-x-auto">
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
                                    <TableCell className="font-medium flex items-center gap-2 whitespace-nowrap">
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
                </div>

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
                 <div className="overflow-x-auto">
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
                                    <TableCell className="whitespace-nowrap">{order.items.map(i => `${i.name} (x${i.quantity})`).join(', ')}</TableCell>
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
                </div>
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
                 <div className="overflow-x-auto">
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
                                    <TableCell className="whitespace-nowrap">{format(new Date(sale.timestamp), "PPp")}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                 </div>
            </CardContent>
        </Card>
    )
}

function TimeClockTab({ kioskData, onDataChange }: { kioskData: Kiosk | null; onDataChange: () => void; }) {
    const { user } = useAuth();
    const { toast } = useToast();
    const firestore = useFirestore();
    const [isCameraOpen, setCameraOpen] = useState(false);
    const [cameraType, setCameraType] = useState<'open' | 'close' | null>(null);
    const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    const [isConfirmCloseOpen, setConfirmCloseOpen] = useState(false);
    const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);

    useEffect(() => {
        if (isCameraOpen) {
            const getCameraPermission = async () => {
                try {
                    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
                    setHasCameraPermission(true);
                    if (videoRef.current) {
                        videoRef.current.srcObject = stream;
                    }
                } catch (error) {
                    console.error('Error accessing camera:', error);
                    setHasCameraPermission(false);
                    toast({
                        variant: 'destructive',
                        title: 'Camera Access Denied',
                        description: 'Please enable camera permissions in your browser settings to use this feature.',
                    });
                    setCameraOpen(false);
                }
            };
            getCameraPermission();
        } else {
            if (videoRef.current && videoRef.current.srcObject) {
                const stream = videoRef.current.srcObject as MediaStream;
                stream.getTracks().forEach(track => track.stop());
                videoRef.current.srcObject = null;
            }
        }
    }, [isCameraOpen, toast]);

    const handleTimeUpdate = (photoUrl: string, type: 'open' | 'close') => {
        if (!user || !firestore) return;
        
        const currentTime = new Date().toISOString();
        const kioskDocRef = doc(firestore, 'kiosks', user.id);
        
        const isOpening = type === 'open';
        const timeKey = isOpening ? 'openingTime' : 'closingTime';
        const photoKey = isOpening ? 'openingPhoto' : 'closingPhoto';

        const updatePayload = {
            [timeKey]: currentTime,
            [photoKey]: photoUrl,
        };
        
        updateDoc(kioskDocRef, updatePayload)
          .then(() => {
            toast({
                title: `Clocked ${type === 'open' ? 'In' : 'Out'}`,
                description: `Time recorded at ${format(new Date(currentTime), 'pp')}`,
            });
            setCameraOpen(false);
            onDataChange();
          })
          .catch(async (serverError) => {
            const permissionError = new FirestorePermissionError({
              path: kioskDocRef.path,
              operation: 'update',
              requestResourceData: updatePayload,
            });
            errorEmitter.emit('permission-error', permissionError);
          });
    };

    const handleCapture = () => {
        if (!videoRef.current || !canvasRef.current || !cameraType) return;
        
        const video = videoRef.current;
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const context = canvas.getContext('2d');

        if (context) {
            context.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
            const photoUrl = canvas.toDataURL('image/jpeg');
            
            if (cameraType === 'open') {
                handleTimeUpdate(photoUrl, 'open');
            } else {
                setCapturedPhoto(photoUrl);
                setConfirmCloseOpen(true);
            }
        }
    };
    
    const confirmCloseShop = () => {
        if (capturedPhoto) {
            handleTimeUpdate(capturedPhoto, 'close');
        }
        setConfirmCloseOpen(false);
        setCapturedPhoto(null);
    };

    const openCamera = (type: 'open' | 'close') => {
        setCameraType(type);
        setCameraOpen(true);
    };

    const showOpeningTime = kioskData?.openingTime && isToday(new Date(kioskData.openingTime));
    const showClosingTime = kioskData?.closingTime && isToday(new Date(kioskData.closingTime));

    return (
        <>
            <div className="grid gap-6 md:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><Timer /> Shop Opening Time</CardTitle>
                        <CardDescription>Clock in by taking a picture of the shop front.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {showOpeningTime ? (
                            <div className="space-y-4">
                                <p className="text-2xl font-bold">{format(new Date(kioskData.openingTime!), 'pp')}</p>
                                {kioskData.openingPhoto && <Image src={kioskData.openingPhoto} alt="Shop opening" width={400} height={300} className="rounded-md border aspect-video object-cover" />}
                            </div>
                        ) : (
                           <p className="text-muted-foreground">Not clocked in yet today.</p>
                        )}
                    </CardContent>
                    <CardFooter>
                        <Button onClick={() => openCamera('open')}><Camera className="mr-2 h-4 w-4"/> Clock In</Button>
                    </CardFooter>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><TimerOff /> Shop Closing Time</CardTitle>
                        <CardDescription>Clock out by taking a picture of the closed shop.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {showClosingTime ? (
                            <div className="space-y-4">
                                <p className="text-2xl font-bold">{format(new Date(kioskData.closingTime!), 'pp')}</p>
                                {kioskData.closingPhoto && <Image src={kioskData.closingPhoto} alt="Shop closing" width={400} height={300} className="rounded-md border aspect-video object-cover" />}
                            </div>
                        ) : (
                             <p className="text-muted-foreground">Not clocked out yet today.</p>
                        )}
                    </CardContent>
                     <CardFooter>
                        <Button onClick={() => openCamera('close')} variant="destructive"><Camera className="mr-2 h-4 w-4"/> Clock Out</Button>
                    </CardFooter>
                </Card>
            </div>
            <Dialog open={isCameraOpen} onOpenChange={setCameraOpen}>
                <DialogContent className="max-w-3xl">
                    <DialogHeader>
                        <DialogTitle>Capture {cameraType === 'open' ? 'Opening' : 'Closing'} Photo</DialogTitle>
                    </DialogHeader>
                    <div className="relative">
                        <video ref={videoRef} className="w-full aspect-video rounded-md bg-black" autoPlay muted />
                        {hasCameraPermission === false && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-md">
                                <Alert variant="destructive" className="w-auto">
                                    <AlertTitle>Camera Access Required</AlertTitle>
                                    <AlertDescription>
                                        Please allow camera access to use this feature.
                                    </AlertDescription>
                                </Alert>
                            </div>
                        )}
                        <canvas ref={canvasRef} className="hidden" />
                    </div>
                    <DialogFooter>
                        <Button onClick={handleCapture} disabled={hasCameraPermission === false}>Capture and Submit</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

             <AlertDialog open={isConfirmCloseOpen} onOpenChange={setConfirmCloseOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                    <AlertDialogTitle>Confirm Shop close</AlertDialogTitle>
                    <AlertDialogDescription>
                        Are you sure you want to clock out for the day? This action cannot be undone.
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogCancel onClick={() => setCapturedPhoto(null)}>No</AlertDialogCancel>
                    <AlertDialogAction onClick={confirmCloseShop}>Yes</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

export default function KioskPage() {
  const { user } = useAuth();
  const firestore = useFirestore();

  const [sweets, setSweets] = useState<Sweet[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  
  const kioskDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'kiosks', user.id);
  }, [firestore, user]);
  
  const [kioskData, setKioskData] = useState<Kiosk | null>(null);
  const { data: initialKioskData, isLoading: isKioskDataLoading } = useDoc<Kiosk>(kioskDocRef);

  useEffect(() => {
    if(initialKioskData) {
      setKioskData(initialKioskData);
    }
  }, [initialKioskData]);

  const forceRefreshKioskData = useCallback(async () => {
    if (kioskDocRef) {
      const latestDocSnap = await getDoc(kioskDocRef);
      if (latestDocSnap.exists()) {
        setKioskData(latestDocSnap.data() as Kiosk);
      }
    }
  }, [kioskDocRef]);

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
        forceRefreshKioskData();
        const unsubscribe = dataApi.subscribe(fetchData);
        return () => unsubscribe();
    }
  }, [fetchData, user, forceRefreshKioskData]);
  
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
  
  const showOpeningTime = kioskData?.openingTime && isToday(new Date(kioskData.openingTime));
  const showClosingTime = kioskData?.closingTime && isToday(new Date(kioskData.closingTime));

  if (!user || isKioskDataLoading) {
    return (
        <div className="flex h-screen items-center justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold font-headline">Kiosk Dashboard</h1>
      <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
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
                <CardTitle className="text-sm font-medium">Orders Completed</CardTitle>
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
        <Card>
           <div className="grid grid-cols-2 h-full">
             <div className="p-4 flex flex-col justify-center">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 p-0">
                    <CardTitle className="text-sm font-medium">Opening Time</CardTitle>
                    <Timer className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent className="p-0 pt-2">
                    <div className="text-2xl font-bold">
                        {showOpeningTime ? format(new Date(kioskData!.openingTime!), 'p') : 'N/A'}
                    </div>
                </CardContent>
            </div>
            <div className="p-4 border-l flex flex-col justify-center">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 p-0">
                    <CardTitle className="text-sm font-medium">Closing Time</CardTitle>
                    <TimerOff className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent className="p-0 pt-2">
                    <div className="text-lg font-bold">
                        {showClosingTime 
                            ? format(new Date(kioskData!.closingTime!), 'p') 
                            : showOpeningTime ? 'Not Closed' : 'N/A'}
                    </div>
                </CardContent>
            </div>
           </div>
        </Card>
      </div>

      <Tabs defaultValue="sales" className="w-full">
        <div className="overflow-x-auto pb-2">
          <TabsList className="inline-grid w-full sm:w-auto grid-cols-2 sm:grid-cols-5 h-auto sm:h-10">
            <TabsTrigger value="sales" className="h-10"><ShoppingCart className="h-4 w-4 mr-2"/>Sales</TabsTrigger>
            <TabsTrigger value="clock-in-out" className="h-10"><Clock className="h-4 w-4 mr-2"/>Clock In/Out</TabsTrigger>
            <TabsTrigger value="inventory" className="h-10"><Package className="h-4 w-4 mr-2"/>Inventory</TabsTrigger>
            <TabsTrigger value="orders" className="h-10"><Truck className="h-4 w-4 mr-2"/>Deliveries</TabsTrigger>
            <TabsTrigger value="recent-sales" className="h-10"><History className="h-4 w-4 mr-2"/>Recent Sales</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="sales">
          <SalesTab sweets={sweets} onDataChange={fetchData}/>
        </TabsContent>
         <TabsContent value="clock-in-out">
          <TimeClockTab kioskData={kioskData} onDataChange={forceRefreshKioskData} />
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

    

    

    

    