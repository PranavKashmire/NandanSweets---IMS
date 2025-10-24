'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

export default function FactoryAnalyticsPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold font-headline">Past Analytics</h1>
      <Card>
        <CardHeader>
          <CardTitle>Analytics Overview</CardTitle>
          <CardDescription>
            This is where past analytics and reports for the factory will be displayed.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p>Analytics components will be added here soon.</p>
        </CardContent>
      </Card>
    </div>
  );
}
