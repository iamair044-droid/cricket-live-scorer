'use client';

import { use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/db';
import { BottomNav, TopHeader, SettingsButton } from '@/components/navigation';
import { LiveScorecard } from '@/components/live-scorecard';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Play } from 'lucide-react';

export default function LiveViewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  
  const match = useLiveQuery(() => db.matches.get(id), [id]);
  const innings = useLiveQuery(() =>
    match ? db.innings
      .where('matchId')
      .equals(id)
      .and((i) => i.inningsNumber === match.currentInningsNumber)
      .first()
      : undefined,
    [match?.currentInningsNumber, id]
  );

  const isLoading = !match;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (!match) {
    return (
      <div className="min-h-screen bg-background">
        <TopHeader title="Live Match" />
        <main className="max-w-lg mx-auto">
          <Card className="mt-8">
            <CardContent className="p-6 text-center space-y-4">
              <h2 className="text-lg font-semibold">Match not found</h2>
              <p className="text-muted-foreground">The match you're looking for doesn't exist.</p>
              <Button asChild className="w-full">
                <Link href="/matches">View All Matches</Link>
              </Button>
            </CardContent>
          </Card>
        </main>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <TopHeader 
        title={`Live Match`}
        showBack
        rightAction={<SettingsButton />}
      />
      <main className="max-w-lg mx-auto pb-20">
        <div className="p-4 space-y-4">
          {/* Live Match Info */}
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">{match.format} Match</h2>
            {match.status === 'in_progress' && (
              <Button size="sm" className="gap-2" asChild>
                <Link href={`/matches/${match.id}/score`}>
                  <Play className="h-4 w-4" />
                  Enter Scoring
                </Link>
              </Button>
            )}
          </div>

          {/* Live Scorecard Component */}
          <LiveScorecard matchId={id} />
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
