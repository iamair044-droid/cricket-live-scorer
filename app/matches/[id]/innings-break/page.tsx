'use client';

import { useParams, useRouter } from 'next/navigation';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, getOversFromBalls, getRunRate } from '@/lib/db';
import { TopHeader } from '@/components/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Coffee, Play } from 'lucide-react';

export default function InningsBreakPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const match = useLiveQuery(() => db.matches.get(id), [id]);
  const firstInnings = useLiveQuery(
    () => db.innings.where('matchId').equals(id).and((innings) => innings.inningsNumber === 1).first(),
    [id],
  );
  const battingTeam = useLiveQuery(
    () => firstInnings?.battingTeamId ? db.teams.get(firstInnings.battingTeamId) : undefined,
    [firstInnings?.battingTeamId],
  );
  const bowlingTeam = useLiveQuery(
    () => firstInnings?.bowlingTeamId ? db.teams.get(firstInnings.bowlingTeamId) : undefined,
    [firstInnings?.bowlingTeamId],
  );

  const target = firstInnings ? firstInnings.totalRuns + 1 : 0;

  return (
    <div className="min-h-screen bg-background">
      <TopHeader title="Innings Break" showBack />

      <main className="max-w-lg mx-auto p-4 pb-8 space-y-4">
        <Card className="bg-card">
          <CardHeader className="text-center">
            <Coffee className="h-10 w-10 mx-auto text-primary" />
            <CardTitle>First Innings Complete</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-center">
            <div>
              <p className="text-sm text-muted-foreground">{battingTeam?.name || 'Batting team'}</p>
              <p className="text-4xl font-bold">
                {firstInnings?.totalRuns || 0}/{firstInnings?.totalWickets || 0}
              </p>
              <p className="text-sm text-muted-foreground">
                {getOversFromBalls(firstInnings?.totalBalls || 0)} overs | RR {getRunRate(firstInnings?.totalRuns || 0, firstInnings?.totalBalls || 0)}
              </p>
            </div>

            <div className="rounded-lg bg-secondary p-4">
              <p className="text-sm text-muted-foreground">{bowlingTeam?.name || 'Second batting team'} need</p>
              <p className="text-3xl font-bold">{target}</p>
              <p className="text-sm text-muted-foreground">runs to win</p>
            </div>

            <Badge variant="outline">{match?.format || 'Match'} chase</Badge>
          </CardContent>
        </Card>

        <Button className="w-full h-12" size="lg" onClick={() => router.push(`/matches/${id}/score`)}>
          <Play className="h-4 w-4 mr-2" />
          Start Chase
        </Button>
      </main>
    </div>
  );
}
