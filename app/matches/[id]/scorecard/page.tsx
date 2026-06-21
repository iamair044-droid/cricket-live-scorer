'use client';

import { useParams } from 'next/navigation';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  db,
  getEconomy,
  getOversFromBalls,
  getRunRate,
  getStrikeRate,
  type BattingScore,
  type BowlingScore,
  type Innings,
  type Player,
  type Team,
} from '@/lib/db';
import { TopHeader } from '@/components/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Trophy } from 'lucide-react';

interface InningsScorecard {
  innings: Innings;
  battingTeam?: Team;
  bowlingTeam?: Team;
  batting: Array<BattingScore & { player?: Player }>;
  bowling: Array<BowlingScore & { player?: Player }>;
}

export default function MatchScorecardPage() {
  const params = useParams();
  const id = params.id as string;

  const match = useLiveQuery(() => db.matches.get(id), [id]);
  const scorecard = useLiveQuery(async () => {
    const inningsList = await db.innings.where('matchId').equals(id).toArray();
    inningsList.sort((a, b) => a.inningsNumber - b.inningsNumber);

    return Promise.all(
      inningsList.map(async (innings): Promise<InningsScorecard> => {
        const [battingTeam, bowlingTeam, battingRows, bowlingRows] = await Promise.all([
          db.teams.get(innings.battingTeamId),
          db.teams.get(innings.bowlingTeamId),
          db.battingScores.where('inningsId').equals(innings.id).toArray(),
          db.bowlingScores.where('inningsId').equals(innings.id).toArray(),
        ]);

        const batting = await Promise.all(
          battingRows
            .sort((a, b) => a.battingPosition - b.battingPosition)
            .map(async (row) => ({ ...row, player: await db.players.get(row.playerId) })),
        );

        const bowling = await Promise.all(
          bowlingRows
            .sort((a, b) => b.wickets - a.wickets || a.runs - b.runs)
            .map(async (row) => ({ ...row, player: await db.players.get(row.playerId) })),
        );

        return { innings, battingTeam, bowlingTeam, batting, bowling };
      }),
    );
  }, [id]);

  const firstTab = scorecard?.[0]?.innings.id || 'summary';

  return (
    <div className="min-h-screen bg-background">
      <TopHeader title="Scorecard" showBack />

      <main className="max-w-lg mx-auto p-4 pb-8 space-y-4">
        <Card className="bg-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm text-muted-foreground">{match?.format || 'Match'}</p>
                <h2 className="font-semibold">{match?.venue || 'Scorecard'}</h2>
              </div>
              <Badge variant="secondary">{match?.status?.replace('_', ' ') || 'loading'}</Badge>
            </div>
            {match?.resultText && (
              <p className="mt-3 text-sm font-medium text-primary">{match.resultText}</p>
            )}
          </CardContent>
        </Card>

        {!scorecard || scorecard.length === 0 ? (
          <Card className="bg-card">
            <CardContent className="p-8 text-center">
              <Trophy className="h-12 w-12 mx-auto mb-3 text-muted-foreground" />
              <h3 className="font-semibold mb-1">No score recorded yet</h3>
              <p className="text-sm text-muted-foreground">Start scoring this match to populate the scorecard.</p>
            </CardContent>
          </Card>
        ) : (
          <Tabs defaultValue={firstTab} className="w-full">
            <TabsList className="grid w-full" style={{ gridTemplateColumns: `repeat(${scorecard.length}, minmax(0, 1fr))` }}>
              {scorecard.map((item) => (
                <TabsTrigger key={item.innings.id} value={item.innings.id}>
                  Inn {item.innings.inningsNumber}
                </TabsTrigger>
              ))}
            </TabsList>

            {scorecard.map((item) => (
              <TabsContent key={item.innings.id} value={item.innings.id} className="space-y-4">
                <Card className="bg-card">
                  <CardHeader>
                    <CardTitle className="text-lg">{item.battingTeam?.name || 'Batting Team'}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center pb-4 border-b border-border">
                      <p className="text-4xl font-bold">
                        {item.innings.totalRuns}/{item.innings.totalWickets}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {getOversFromBalls(item.innings.totalBalls)} overs | RR {getRunRate(item.innings.totalRuns, item.innings.totalBalls)}
                      </p>
                      {item.innings.target && (
                        <p className="text-sm text-primary mt-1">Target {item.innings.target}</p>
                      )}
                    </div>

                    <div className="mt-4 space-y-3">
                      {item.batting.map((row) => (
                        <div key={row.id} className="grid grid-cols-[1fr_auto] gap-3">
                          <div className="min-w-0">
                            <p className="font-medium truncate">{row.player?.name || 'Player'}</p>
                            <p className="text-xs text-muted-foreground">
                              {row.isOut ? row.dismissalText || row.dismissalType || 'out' : 'not out'}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold">{row.runs} ({row.balls})</p>
                            <p className="text-xs text-muted-foreground">
                              {row.fours}x4 {row.sixes}x6 | SR {getStrikeRate(row.runs, row.balls)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-card">
                  <CardHeader>
                    <CardTitle className="text-lg">{item.bowlingTeam?.name || 'Bowling Team'} Bowling</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {item.bowling.length > 0 ? item.bowling.map((row) => (
                      <div key={row.id} className="grid grid-cols-[1fr_auto] gap-3">
                        <p className="font-medium truncate">{row.player?.name || 'Bowler'}</p>
                        <div className="text-right">
                          <p className="font-bold">
                            {getOversFromBalls(row.balls)}-{row.maidens}-{row.runs}-{row.wickets}
                          </p>
                          <p className="text-xs text-muted-foreground">Econ {getEconomy(row.runs, row.balls)}</p>
                        </div>
                      </div>
                    )) : (
                      <p className="text-sm text-muted-foreground text-center py-3">No bowling figures yet</p>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            ))}
          </Tabs>
        )}
      </main>
    </div>
  );
}
