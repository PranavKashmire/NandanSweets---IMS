'use client';

import React, { useEffect } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Icons } from '@/components/Icons';
import { History, Home, LayoutDashboard, LogOut, Menu, Languages } from 'lucide-react';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { dataApi } from '@/lib/data';
import { format } from 'date-fns';

const navItems = {
  kiosk: [
    { href: '/kiosk', icon: Home, label: 'Sales' },
  ],
  factory: [
    { href: '/factory', icon: LayoutDashboard, label: 'Dashboard' },
    { href: '/factory/analytics', icon: History, label: 'Past Analytics' },
  ],
  owner: [
    { href: '/owner', icon: LayoutDashboard, label: 'Overview' },
  ],
};

function SidebarNav() {
  const { user } = useAuth();
  const pathname = usePathname();
  const [pendingOrders, setPendingOrders] = React.useState(0);

  useEffect(() => {
    const updateOrders = async () => {
      if(user?.role === 'factory') {
        const orders = await dataApi.getPurchaseOrders();
        setPendingOrders(orders.filter(o => o.status === 'requested').length);
      }
    }
    updateOrders();
    const unsubscribe = dataApi.subscribe(updateOrders);
    return () => unsubscribe();
  }, [user?.role]);

  if (!user) return null;

  const items = navItems[user.role];

  return (
    <nav className="flex flex-col gap-2 px-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex items-center gap-3 rounded-lg px-3 py-2 text-sidebar-foreground transition-all hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
              pathname === item.href && 'bg-sidebar-accent text-sidebar-accent-foreground'
            )}
          >
            <Icon className="h-4 w-4" />
            {item.label}
            {item.href === '/factory' && user.role === 'factory' && pendingOrders > 0 && (
              <Badge className="ml-auto">{pendingOrders}</Badge>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, logout, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/');
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading || !isAuthenticated || !user) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
      <div className="hidden border-r bg-sidebar md:block">
        <div className="flex h-full max-h-screen flex-col gap-2">
          <div className="flex h-14 items-center gap-2 border-b px-6">
            <Link href="/" className="flex items-center gap-2 font-semibold">
              <Icons.logo className="h-8 w-8 text-primary" />
              <span className="text-sidebar-foreground">Nandan's Suite</span>
            </Link>
          </div>
          <div className="flex-1 overflow-auto py-2">
            <SidebarNav />
          </div>
        </div>
      </div>
      <div className="flex flex-col">
        <header className="flex h-14 items-center gap-4 border-b bg-card px-4 lg:h-[60px] lg:px-6">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="shrink-0 md:hidden">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle navigation menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex flex-col bg-sidebar p-0 text-sidebar-foreground">
               <div className="flex h-14 items-center gap-2 border-b px-6">
                <Link href="/" className="flex items-center gap-2 font-semibold">
                  <Icons.logo className="h-8 w-8" />
                  <span className="text-sidebar-foreground">Nandan's Suite</span>
                </Link>
              </div>
              <div className="flex-1 overflow-auto py-2">
                <SidebarNav />
              </div>
            </SheetContent>
          </Sheet>
          <div className="w-full flex-1">
             <h1 className="font-semibold text-lg">Today's Dashboard ({format(new Date(), 'PPP')})</h1>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon">
                <Languages className="h-5 w-5" />
                <span className="sr-only">Change language</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>English</DropdownMenuItem>
              <DropdownMenuItem>Hindi</DropdownMenuItem>
              <DropdownMenuItem>Marathi</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="secondary" size="icon" className="rounded-full">
                <Avatar>
                   <AvatarImage src={`https://avatar.vercel.sh/${user?.email}.png`} alt={user?.name} />
                  <AvatarFallback>{user?.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <span className="sr-only">Toggle user menu</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>{user?.name}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={logout}>
                <LogOut className="mr-2 h-4 w-4" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
