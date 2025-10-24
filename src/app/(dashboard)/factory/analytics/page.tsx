'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Calendar as CalendarIcon, Timer, TimerOff } from 'lucide-react';
import { format, isSameDay } from 'date-fns';
import { cn } from '@/lib/utils';
import { dataApi } from '@/lib/data';
import type { Sale, Kiosk } from '@/lib/types';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';


export default function FactoryAnalyticsPage() {
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [sales, setSales] = useState<Sale[]>([]);
  
  const firestore = useFirestore();
  const kiosksCollectionRef = useMemoFirebase(() => firestore ? collection(firestore, 'kiosks') : null, [firestore]);
  const { data: kiosks } = useCollection<Kiosk>(kiosksCollectionRef);


  const fetchData = async () => {
    const [salesData] = await Promise.all([
      dataApi.getSales(),
    ]);
    setSales(salesData);
  };

  useEffect(() => {
    fetchData();
    const unsubscribe = dataApi.subscribe(fetchData);
    return () => unsubscribe();
  }, []);

  const dailyReport = useMemo(() => {
    if (!date || !kiosks) return [];

    return kiosks.map(kiosk => {
      const kioskSalesOnDate = sales.filter(sale => 
        sale.kioskId === kiosk.id && sale.timestamp && isSameDay(new Date(sale.timestamp), date)
      );

      const totalRevenue = kioskSalesOnDate.reduce((sum, sale) => sum + sale.totalPrice, 0);

      const openingTime = kiosk.openingTime && isSameDay(new Date(kiosk.openingTime), date)
        ? format(new Date(kiosk.openingTime), 'p')
        : null;
      
      const closingTime = kiosk.closingTime && isSameDay(new Date(kiosk.closingTime), date)
        ? format(new Date(kiosk.closingTime), 'p')
        : null;

      return {
        id: kiosk.id,
        name: kiosk.name,
        totalRevenue,
        openingTime,
        closingTime,
      };
    });
  }, [date, kiosks, sales]);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold font-headline">Past Analytics</h1>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>Select a Date</CardTitle>
            </CardHeader>
            <CardContent>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !date && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4 flex-shrink-0" />
                    <span className="truncate">
                      {date ? format(date, "PPP") : <span>Pick a date</span>}
                    </span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={date}
                    onSelect={setDate}
                    initialFocus
                    disabled={(d) => d > new Date() || d < new Date("1900-01-01")}
                  />
                </PopoverContent>
              </Popover>
            </CardContent>
          </Card>
        </div>
        <div className="lg:col-span-3">
          <Card>
            <CardHeader>
              <CardTitle>Daily Report for {date ? format(date, 'PPP') : '...'}</CardTitle>
              <CardDescription>
                An overview of kiosk performance for the selected date.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Kiosk Name</TableHead>
                      <TableHead>Total Revenue</TableHead>
                      <TableHead>Opening Time</TableHead>
                      <TableHead>Closing Time</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dailyReport.length > 0 ? dailyReport.map((report) => (
                      <TableRow key={report.id}>
                        <TableCell className="font-medium">{report.name}</TableCell>
                        <TableCell>₹{report.totalRevenue.toLocaleString()}</TableCell>
                        <TableCell>
                          {report.openingTime ? (
                            <div className="flex items-center gap-2">
                              <Timer className="h-4 w-4 text-green-500" />
                              {report.openingTime}
                            </div>
                          ) : (
                            'Not Opened'
                          )}
                        </TableCell>
                        <TableCell>
                          {report.closingTime ? (
                            <div className="flex items-center gap-2">
                              <TimerOff className="h-4 w-4 text-red-500" />
                              {report.closingTime}
                            </div>
                          ) : (
                            report.openingTime ? 'Not Closed' : 'Not Opened'
                          )}
                        </TableCell>
                      </TableRow>
                    )) : (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground">
                          No data available for this date.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
