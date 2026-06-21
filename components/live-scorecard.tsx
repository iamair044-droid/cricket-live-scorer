'use client';

import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, getMaxBallsForMatch, getMatchLengthLabel, getOversFromBalls, getRunRate, getRequiredRunRate, getStrikeRate, getEconomy, type Ball, type Player } from '@/lib/db';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  BarChart3,
  TrendingUp,
  Users,
  Target,
  Clock,
  Zap,
  Trophy,
  FileText,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface LiveScorecardProps {
  matchId: string;
}

export function LiveScorecard({ matchId }: LiveScorecardProps) {
  const match = useLiveQuery(() => db.matches.get(matchId), [matchId]);
  const innings = useLiveQuery(() =>
    match ? db.innings
      .where('matchId')
      .equals(matchId)
      .and((i) => i.inningsNumber === match.currentInningsNumber)
      .first()
      : undefined,
    [match?.currentInningsNumber, matchId]
  );

  const battingTeam = useLiveQuery(() => innings?.battingTeamId ? db.teams.get(innings.battingTeamId) : undefined, [innings?.battingTeamId]);
  const bowlingTeam = useLiveQuery(() => innings?.bowlingTeamId ? db.teams.get(innings.bowlingTeamId) : undefined, [innings?.bowlingTeamId]);

  const battingPlayers = useLiveQuery(async () => {
    if (!innings?.battingTeamId) return [];
    return db.players.where('teamId').equals(innings.battingTeamId).toArray();
  }, [innings?.battingTeamId]);

  const bowlingPlayers = useLiveQuery(async () => {
    if (!innings?.bowlingTeamId) return [];
    return db.players.where('teamId').equals(innings.bowlingTeamId).toArray();
  }, [innings?.bowlingTeamId]);

  const battingPlayerMap = useMemo(() => {
    return new Map((battingPlayers || []).map((p) => [p.id, p]));
  }, [battingPlayers]);

  const bowlingPlayerMap = useMemo(() => {
    return new Map((bowlingPlayers || []).map((p) => [p.id, p]));
  }, [bowlingPlayers]);

  const battingScores = useLiveQuery(() =>
    innings ? db.battingScores.where('inningsId').equals(innings.id).toArray() : [],
    [innings?.id]
  );

  const bowlingScores = useLiveQuery(() =>
    innings ? db.bowlingScores.where('inningsId').equals(innings.id).toArray() : [],
    [innings?.id]
  );

  const recentBalls = useLiveQuery(() =>
    innings ? db.balls.where('inningsId').equals(innings.id).reverse().limit(24).toArray() : [],
    [innings?.id]
  );

  const strikerStats = battingScores?.find((bs) => bs.playerId === innings?.currentStrikerId);
  const nonStrikerStats = battingScores?.find((bs) => bs.playerId === innings?.currentNonStrikerId);
  const bowlerStats = bowlingScores?.find((bs) => bs.playerId === innings?.currentBowlerId);

  const strikerPlayer = useLiveQuery(() => innings?.currentStrikerId ? db.players.get(innings.currentStrikerId) : undefined, [innings?.currentStrikerId]);
  const nonStrikerPlayer = useLiveQuery(() => innings?.currentNonStrikerId ? db.players.get(innings.currentNonStrikerId) : undefined, [innings?.currentNonStrikerId]);
  const bowlerPlayer = useLiveQuery(() => innings?.currentBowlerId ? db.players.get(innings.currentBowlerId) : undefined, [innings?.currentBowlerId]);

  if (!match || !innings) return null;

  const overs = getOversFromBalls(innings.totalBalls);
  const maxBalls = getMaxBallsForMatch(match);
  const crr = getRunRate(innings.totalRuns, innings.totalBalls);
  const ballsRemaining = maxBalls - innings.totalBalls;
  const oversRemaining = getOversFromBalls(ballsRemaining);

  let rrr = 0;
  if (innings.target) {
    rrr = getRequiredRunRate(innings.target, innings.totalRuns, ballsRemaining);
  }

  const totalExtras = innings.extras.wides + innings.extras.noBalls + innings.extras.byes + innings.extras.legByes + innings.extras.penalties;

  return (
    <div className="w-full space-y-4">
      {/* Main Score Display */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Batting Team Score Card */}
        <Card className="bg-card border-green-500/20">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center font-semibold">
                  {battingTeam?.shortName?.substring(0, 2) || 'A'}
                </div>
                <div>
                  <CardTitle className="text-base">{battingTeam?.name || 'Team A'}</CardTitle>
                  <p className="text-xs text-muted-foreground">Batting</p>
                </div>
              </div>
              <Badge className="bg-green-500 text-white">LIVE</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {/* Score Summary */}
              <div className="bg-primary/10 rounded-lg p-3">
                <div className="flex items-baseline gap-2 mb-2">
                  <span className="text-3xl font-semibold">{innings.totalRuns}</span>
                  <span className="text-xl text-muted-foreground">/{innings.totalWickets}</span>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Overs</p>
                    <p className="font-semibold text-base">{overs}/{getMatchLengthLabel(match)}</p>
                  </div>
                  <div className="h-8 w-px bg-border" />
                  <div>
                    <p className="text-muted-foreground">Extras</p>
                    <p className="font-semibold text-base">{totalExtras}</p>
                  </div>
                </div>
              </div>

              {/* Statistics */}
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-blue-500/10 rounded-lg p-3">
                  <p className="text-xs text-muted-foreground mb-1">Current Rate</p>
                  <p className="text-lg font-semibold text-blue-600">{crr.toFixed(2)}</p>
                </div>
                {innings.target && (
                  <div className="bg-red-500/10 rounded-lg p-3">
                    <p className="text-xs text-muted-foreground mb-1">Required Rate</p>
                    <p className="text-lg font-semibold text-red-600">{rrr.toFixed(2)}</p>
                  </div>
                )}
              </div>

              {/* Target Info */}
              {innings.target && (
                <div className="bg-accent/10 rounded-lg p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">Target</p>
                      <p className="font-semibold">{innings.target}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Need</p>
                      <p className="font-semibold">{Math.max(0, innings.target - innings.totalRuns)}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Current Players Card */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="h-4 w-4" />
              Current Batting
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* Striker */}
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-primary">*</span>
                  <span className="font-medium text-sm">{strikerPlayer?.name || 'Striker'}</span>
                </div>
                <Badge variant="outline" className="font-mono">{strikerPlayer?.role || 'Batsman'}</Badge>
              </div>
              <div className="flex gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground text-xs">Runs</p>
                  <p className="font-semibold text-lg">{strikerStats?.runs || 0}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Balls</p>
                  <p className="font-semibold text-lg">{strikerStats?.balls || 0}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Strike Rate</p>
                  <p className="font-semibold text-lg">
                    {strikerStats ? getStrikeRate(strikerStats.runs, strikerStats.balls).toFixed(1) : '0'}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">4s/6s</p>
                  <p className="font-semibold text-lg">{strikerStats?.fours || 0}/{strikerStats?.sixes || 0}</p>
                </div>
              </div>
            </div>

            {/* Non-Striker */}
            <div className="bg-secondary/30 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-sm">{nonStrikerPlayer?.name || 'Non-Striker'}</span>
                <Badge variant="secondary" className="text-xs">At crease</Badge>
              </div>
              <div className="flex gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground text-xs">Runs</p>
                  <p className="font-semibold">{nonStrikerStats?.runs || 0}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Balls</p>
                  <p className="font-semibold">{nonStrikerStats?.balls || 0}</p>
                </div>
              </div>
            </div>

            {/* Bowler */}
            <div className="bg-accent/5 rounded-lg p-3 border border-accent/20">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-sm">{bowlerPlayer?.name || 'Bowler'}</span>
                <Badge variant="outline" className="text-xs font-mono">
                  {getOversFromBalls(bowlerStats?.balls || 0)}-{bowlerStats?.maidens || 0}-{bowlerStats?.runs || 0}-{bowlerStats?.wickets || 0}
                </Badge>
              </div>
              <div className="flex gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground text-xs">Economy</p>
                  <p className="font-semibold">{bowlerStats ? getEconomy(bowlerStats.runs, bowlerStats.balls).toFixed(2) : '0'}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Batting Statistics */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Batting Scorecard
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="w-full">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left p-2 font-semibold">Batter</th>
                  <th className="text-center p-2 font-semibold">R</th>
                  <th className="text-center p-2 font-semibold">B</th>
                  <th className="text-center p-2 font-semibold">4s</th>
                  <th className="text-center p-2 font-semibold">6s</th>
                  <th className="text-center p-2 font-semibold">SR</th>
                </tr>
              </thead>
              <tbody>
                {battingScores?.map((score, idx) => (
                  <tr key={score.id} className={cn('border-b border-border/50', idx % 2 === 0 && 'bg-muted/30')}>
                    <td className="p-2 font-medium">
                      <div className="flex items-center gap-1">
                        <span>{battingPlayerMap.get(score.playerId)?.name || 'Player'}</span>
                        {score.playerId === innings?.currentStrikerId && <span className="text-primary font-bold">*</span>}
                        {score.playerId === innings?.currentNonStrikerId && <span className="text-muted-foreground font-bold">^</span>}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {score.isOut ? `${score.dismissalText || score.dismissalType || 'out'}` : 'not out'}
                      </div>
                    </td>
                    <td className="text-center p-2 font-bold">{score.runs}</td>
                    <td className="text-center p-2">{score.balls}</td>
                    <td className="text-center p-2">{score.fours}</td>
                    <td className="text-center p-2">{score.sixes}</td>
                    <td className="text-center p-2">{score.strikeRate.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Bowling Statistics */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Trophy className="h-4 w-4" />
            Bowling Figures
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="w-full">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left p-2 font-semibold">Bowler</th>
                  <th className="text-center p-2 font-semibold">O</th>
                  <th className="text-center p-2 font-semibold">R</th>
                  <th className="text-center p-2 font-semibold">W</th>
                  <th className="text-center p-2 font-semibold">E</th>
                  <th className="text-center p-2 font-semibold">Dot</th>
                </tr>
              </thead>
              <tbody>
                {bowlingScores?.map((score, idx) => (
                  <tr key={score.id} className={cn('border-b border-border/50', idx % 2 === 0 && 'bg-muted/30')}>
                    <td className="p-2 font-medium">
                      <div className="flex items-center gap-1">
                        <span className="text-sm">{bowlingPlayerMap.get(score.playerId)?.name || 'Bowler'}</span>
                        {score.playerId === innings?.currentBowlerId && <span className="text-accent">🎯</span>}
                      </div>
                    </td>
                    <td className="text-center p-2">{getOversFromBalls(score.balls)}</td>
                    <td className="text-center p-2 font-bold">{score.runs}</td>
                    <td className="text-center p-2 font-bold text-red-600">{score.wickets}</td>
                    <td className="text-center p-2">{score.economy.toFixed(2)}</td>
                    <td className="text-center p-2 text-muted-foreground">{score.dotBalls}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Recent Overs */}
      {recentBalls && recentBalls.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Recent Overs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Array.from({ length: Math.ceil(recentBalls.length / 6) }).map((_, overIdx) => {
                const overNumber = Math.floor((innings.totalBalls - recentBalls.length) / 6) + overIdx;
                const ballsInOver = recentBalls.slice(overIdx * 6, (overIdx + 1) * 6).reverse();
                return (
                  <div key={`over-${overNumber}`} className="bg-muted/30 rounded-lg p-3">
                    <p className="text-xs font-semibold text-muted-foreground mb-2">Over {overNumber}</p>
                    <div className="flex gap-2 flex-wrap">
                      {ballsInOver.map((ball) => (
                        <div
                          key={ball.id}
                          className={cn(
                            'w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white',
                            ball.isWicket && 'bg-red-600',
                            ball.extras?.type === 'wide' && 'bg-amber-500',
                            ball.extras?.type === 'no_ball' && 'bg-orange-600',
                            ball.runs === 4 && !ball.isWicket && 'bg-blue-600',
                            ball.runs === 6 && !ball.isWicket && 'bg-purple-600',
                            ball.runs === 0 && !ball.isWicket && !ball.extras?.type && 'bg-gray-600',
                            ball.runs > 0 && ball.runs < 4 && !ball.isWicket && 'bg-green-600'
                          )}
                        >
                          {ball.isWicket ? 'W' : ball.extras?.type ? `${ball.extras.runs}${ball.extras.type[0].toUpperCase()}` : ball.runs}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
