'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function FactoryAnalyticsPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold font-headline">Past Analytics</h1>
      <Card>
        <CardHeader>
          <CardTitle>Analytics Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <p>This is the placeholder page for Past Analytics. You can build out your analytics components here.</p>
        </CardContent>
      </Card>
    </div>
  );
}
