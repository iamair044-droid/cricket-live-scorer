'use client';

import { useLiveQuery } from 'dexie-react-hooks';
import { db, getEconomy, getStrikeRate, type Player } from '@/lib/db';
import { BottomNav, TopHeader } from '@/components/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BarChart3, Flame, Shield, Trophy, Users, Play } from 'lucide-react';

interface BattingLeader {
  player: Player;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
}

interface BowlingLeader {
  player: Player;
  wickets: number;
  runs: number;
  balls: number;
}

function EmptyStats() {
  return (
    <Card className="bg-card">
      <CardContent className="p-8 text-center">
        <BarChart3 className="h-12 w-12 mx-auto mb-3 text-muted-foreground" />
        <h3 className="font-semibold mb-1">No player stats yet</h3>
        <p className="text-sm text-muted-foreground">
          Add teams, add players, create a match, then score balls to build batting and bowling numbers.
        </p>
      </CardContent>
    </Card>
  );
}

export default function StatsPage() {
  const summary = useLiveQuery(async () => {
    const [tournaments, teams, matches, players] = await Promise.all([
      db.tournaments.count(),
      db.teams.count(),
      db.matches.count(),
      db.players.count(),
    ]);

    return { tournaments, teams, matches, players };
  });

  const leaders = useLiveQuery(async () => {
    const [battingScores, bowlingScores] = await Promise.all([
      db.battingScores.toArray(),
      db.bowlingScores.toArray(),
    ]);

    const battingByPlayer = new Map<string, BattingLeader>();
    for (const score of battingScores) {
      const player = await db.players.get(score.playerId);
      if (!player) continue;

      const current = battingByPlayer.get(score.playerId) || {
        player,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
      };

      current.runs += score.runs;
      current.balls += score.balls;
      current.fours += score.fours;
      current.sixes += score.sixes;
      battingByPlayer.set(score.playerId, current);
    }

    const bowlingByPlayer = new Map<string, BowlingLeader>();
    for (const score of bowlingScores) {
      const player = await db.players.get(score.playerId);
      if (!player) continue;

      const current = bowlingByPlayer.get(score.playerId) || {
        player,
        wickets: 0,
        runs: 0,
        balls: 0,
      };

      current.wickets += score.wickets;
      current.runs += score.runs;
      current.balls += score.balls;
      bowlingByPlayer.set(score.playerId, current);
    }

    return {
      batting: Array.from(battingByPlayer.values())
        .sort((a, b) => b.runs - a.runs || b.sixes - a.sixes)
        .slice(0, 10),
      bowling: Array.from(bowlingByPlayer.values())
        .sort((a, b) => b.wickets - a.wickets || a.runs - b.runs)
        .slice(0, 10),
    };
  });

  const overview = [
    { label: 'Tournaments', value: summary?.tournaments || 0, icon: Trophy },
    { label: 'Teams', value: summary?.teams || 0, icon: Users },
    { label: 'Players', value: summary?.players || 0, icon: Shield },
    { label: 'Matches', value: summary?.matches || 0, icon: Play },
  ];

  const hasStats = Boolean((leaders?.batting.length || 0) + (leaders?.bowling.length || 0));

  return (
    <div className="min-h-screen bg-background">
      <TopHeader title="Stats" />

      <main className="max-w-lg mx-auto p-4 pb-24 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {overview.map((item) => (
            <Card key={item.label} className="bg-card">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-2xl font-bold">{item.value}</p>
                    <p className="text-xs text-muted-foreground">{item.label}</p>
                  </div>
                  <item.icon className="h-5 w-5 text-primary" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {!hasStats ? (
          <EmptyStats />
        ) : (
          <>
            <Card className="bg-card">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Flame className="h-5 w-5 text-primary" />
                  Batting Leaders
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {leaders?.batting.map((leader, index) => (
                  <div key={leader.player.id} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Badge variant="outline" className="w-8 justify-center">{index + 1}</Badge>
                      <div className="min-w-0">
                        <p className="font-medium truncate">{leader.player.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {leader.fours} fours | {leader.sixes} sixes
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">{leader.runs}</p>
                      <p className="text-xs text-muted-foreground">
                        {leader.balls} balls | SR {getStrikeRate(leader.runs, leader.balls)}
                      </p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="bg-card">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Shield className="h-5 w-5 text-primary" />
                  Bowling Leaders
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {leaders?.bowling.map((leader, index) => (
                  <div key={leader.player.id} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Badge variant="outline" className="w-8 justify-center">{index + 1}</Badge>
                      <div className="min-w-0">
                        <p className="font-medium truncate">{leader.player.name}</p>
                        <p className="text-xs text-muted-foreground">{leader.balls} balls bowled</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">{leader.wickets} wkts</p>
                      <p className="text-xs text-muted-foreground">
                        {leader.runs} runs | Econ {getEconomy(leader.runs, leader.balls)}
                      </p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
