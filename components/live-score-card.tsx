'use client';

import Link from 'next/link';
import { db, getMaxBallsForMatch, getMatchLengthLabel, getOversFromBalls, getRunRate, getRequiredRunRate, type Match, type Team, type Innings, type BattingScore, type BowlingScore } from '@/lib/db';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { 
  TrendingUp,
  Users,
  Target,
  Zap,
  ArrowRight
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface LiveScoreCardProps {
  match: Match;
  teamA: Team | undefined;
  teamB: Team | undefined;
  innings: Innings | undefined;
  strikerStats: BattingScore | undefined;
  nonStrikerStats: BattingScore | undefined;
  bowlerStats: BowlingScore | undefined;
  strikerName?: string;
  nonStrikerName?: string;
  bowlerName?: string;
  isCompact?: boolean;
}

export function LiveScoreCard({
  match,
  teamA,
  teamB,
  innings,
  strikerStats,
  nonStrikerStats,
  bowlerStats,
  strikerName,
  nonStrikerName,
  bowlerName,
  isCompact = false,
}: LiveScoreCardProps) {
  if (!innings) return null;

  const battingTeam = innings.battingTeamId === match.teamAId ? teamA : teamB;
  const bowlingTeam = innings.battingTeamId === match.teamAId ? teamB : teamA;
  const overs = getOversFromBalls(innings.totalBalls);
  const crr = getRunRate(innings.totalRuns, innings.totalBalls);
  const maxBalls = getMaxBallsForMatch(match);
  const ballsRemaining = maxBalls - innings.totalBalls;
  const oversRemaining = getOversFromBalls(ballsRemaining);

  let rrr = 0;
  if (innings.target) {
    rrr = getRequiredRunRate(innings.target, innings.totalRuns, ballsRemaining);
  }

  const progressPercent = (innings.totalBalls / maxBalls) * 100;
  const runRateStatus = innings.target ? (crr >= rrr ? 'ahead' : 'behind') : 'neutral';

  if (isCompact) {
    return (
      <Link href={`/matches/${match.id}/score`} className="block w-full">
        <Card className="w-full glass-card border-green-500/30 hover:border-green-500/50 transition-all cursor-pointer">
          <CardContent className="p-3 space-y-3">
            {/* Header with LIVE Badge */}
            <div className="flex items-center justify-between">
              <Badge className="bg-red-500 text-white animate-pulse">LIVE</Badge>
              <span className="text-xs font-medium text-muted-foreground">{match.format}</span>
            </div>

            {/* Team Scores */}
            <div className="space-y-2">
              {/* Batting Team */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-xs font-semibold flex-shrink-0">
                    {battingTeam?.shortName?.substring(0, 2) || 'A'}
                  </div>
                  <span className="font-medium text-sm truncate">{battingTeam?.shortName || 'Team A'}</span>
                </div>
                <div className="text-right">
                  <div className="font-semibold text-lg">{innings.totalRuns}/{innings.totalWickets}</div>
                  <div className="text-xs text-muted-foreground">{overs}</div>
                </div>
              </div>

              {/* Bowling Team */}
              <div className="flex items-center justify-between opacity-60">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-full bg-accent/20 flex items-center justify-center text-xs font-semibold flex-shrink-0">
                    {bowlingTeam?.shortName?.substring(0, 2) || 'B'}
                  </div>
                  <span className="font-medium text-sm truncate">{bowlingTeam?.shortName || 'Team B'}</span>
                </div>
                <div className="text-right">
                  <div className="text-xs text-muted-foreground">Not started</div>
                </div>
              </div>
            </div>

            {/* Current Batsmen */}
            <div className="glass rounded-lg p-2 space-y-1">
              <div className="text-xs text-muted-foreground">Current Batting</div>
              <div className="flex items-center justify-between">
                <div className="text-sm font-medium">
                  <span className="text-primary">*</span> {strikerName || 'Striker'}
                </div>
                <span className="text-sm font-semibold">{strikerStats?.runs || 0} ({strikerStats?.balls || 0})</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <div className="text-muted-foreground">{nonStrikerName || 'Non-Striker'}</div>
                <span className="font-medium">{nonStrikerStats?.runs || 0} ({nonStrikerStats?.balls || 0})</span>
              </div>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-blue-500/10 rounded p-2">
                <div className="text-muted-foreground">CRR</div>
                <div className="font-semibold text-blue-600">{crr.toFixed(2)}</div>
              </div>
              {innings.target && (
                <div className={cn('rounded p-2', runRateStatus === 'ahead' ? 'bg-green-500/10' : 'bg-red-500/10')}>
                  <div className="text-muted-foreground">RRR</div>
                  <div className={cn('font-semibold', runRateStatus === 'ahead' ? 'text-green-600' : 'text-red-600')}>
                    {rrr.toFixed(2)}
                  </div>
                </div>
              )}
            </div>

            {/* Progress */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{overs} of {getMatchLengthLabel(match)}</span>
                <span className="text-muted-foreground">{ballsRemaining} balls remaining</span>
              </div>
              <Progress value={progressPercent} className="h-1" />
            </div>

            {/* Quick Action */}
            <Button className="w-full h-8 text-xs" size="sm">
              View Live <ArrowRight className="h-3 w-3 ml-1" />
            </Button>
          </CardContent>
        </Card>
      </Link>
    );
  }

  // Full card version
  return (
    <Link href={`/matches/${match.id}/score`} className="block w-full">
      <Card className="w-full glass-card border-green-500/30 hover:border-green-500/50 transition-all cursor-pointer">
        <CardContent className="p-4 space-y-3">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Badge className="bg-red-500 text-white animate-pulse">LIVE</Badge>
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{match.format}</span>
            </div>
            <span className="text-xs text-muted-foreground">{overs}</span>
          </div>

          {/* Team Scores Section */}
          <div className="space-y-3">
            {/* Batting Team (Highlighted) */}
            <div className="glass border border-primary/30 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary/30 flex items-center justify-center text-xs font-semibold">
                    {battingTeam?.shortName?.substring(0, 2) || 'A'}
                  </div>
                  <div>
                    <p className="font-medium text-sm">{battingTeam?.name || 'Team A'}</p>
                    <p className="text-xs text-muted-foreground">{battingTeam?.shortName}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-semibold text-2xl">{innings.totalRuns}</div>
                  <div className="text-sm text-muted-foreground">{innings.totalWickets} wickets</div>
                </div>
              </div>
              <div className="text-xs text-muted-foreground">{getMatchLengthLabel(match)}</div>
            </div>

            {/* Bowling Team */}
            <div className="glass border border-border rounded-lg p-3 opacity-60">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center text-xs font-semibold">
                    {bowlingTeam?.shortName?.substring(0, 2) || 'B'}
                  </div>
                  <div>
                    <p className="font-medium text-sm">{bowlingTeam?.name || 'Team B'}</p>
                    <p className="text-xs text-muted-foreground">{bowlingTeam?.shortName}</p>
                  </div>
                </div>
                <div className="text-right text-muted-foreground text-sm font-medium">To Bat</div>
              </div>
            </div>
          </div>

          {/* Current Players Section */}
          <div className="glass border border-border rounded-lg p-3 space-y-2">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase">Current Batting</h4>
            
            {/* Striker */}
            <div className="flex items-center justify-between p-2 bg-primary/10 rounded border-l-2 border-primary">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-semibold text-primary">*</span>
                <span className="font-medium text-sm truncate">{strikerName || 'Striker'}</span>
              </div>
              <div className="text-right flex-shrink-0 ml-2">
                <span className="font-semibold text-base">{strikerStats?.runs || 0}</span>
                <span className="text-xs text-muted-foreground ml-1">({strikerStats?.balls || 0})</span>
              </div>
            </div>

            {/* Non-Striker */}
            <div className="flex items-center justify-between p-2 bg-white/10 dark:bg-black/20 rounded">
              <span className="font-medium text-sm">{nonStrikerName || 'Non-Striker'}</span>
              <div className="text-right">
                <span className="font-semibold text-base">{nonStrikerStats?.runs || 0}</span>
                <span className="text-xs text-muted-foreground ml-1">({nonStrikerStats?.balls || 0})</span>
              </div>
            </div>

            {/* Bowler */}
            <div className="flex items-center justify-between p-2 bg-accent/10 rounded">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-muted-foreground">Bowler</span>
                <span className="font-medium text-sm">{bowlerName || 'Bowler'}</span>
              </div>
              {bowlerStats && (
                <span className="text-xs font-mono font-medium">
                  {getOversFromBalls(bowlerStats.balls)}-{bowlerStats.maidens}-{bowlerStats.runs}-{bowlerStats.wickets}
                </span>
              )}
            </div>
          </div>

          {/* Statistics Grid */}
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-blue-500/10 rounded-lg p-2 text-center">
              <div className="flex items-center justify-center mb-1">
                <TrendingUp className="h-3 w-3 text-blue-600" />
              </div>
              <p className="text-xs text-muted-foreground">CRR</p>
              <p className="font-semibold text-blue-600 text-sm">{crr.toFixed(2)}</p>
            </div>

            {innings.target && (
              <div className={cn('rounded-lg p-2 text-center', runRateStatus === 'ahead' ? 'bg-green-500/10' : 'bg-red-500/10')}>
                <div className="flex items-center justify-center mb-1">
                  <Target className={cn('h-3 w-3', runRateStatus === 'ahead' ? 'text-green-600' : 'text-red-600')} />
                </div>
                <p className="text-xs text-muted-foreground">RRR</p>
                <p className={cn('font-semibold text-sm', runRateStatus === 'ahead' ? 'text-green-600' : 'text-red-600')}>
                  {rrr.toFixed(2)}
                </p>
              </div>
            )}

            <div className="bg-purple-500/10 rounded-lg p-2 text-center">
              <div className="flex items-center justify-center mb-1">
                <Zap className="h-3 w-3 text-purple-600" />
              </div>
              <p className="text-xs text-muted-foreground">Balls</p>
              <p className="font-semibold text-purple-600 text-sm">{ballsRemaining} left</p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{overs}/{getMatchLengthLabel(match)}</span>
              <span>{((innings.totalBalls / maxBalls) * 100).toFixed(0)}% complete</span>
            </div>
            <Progress value={progressPercent} className="h-2" />
          </div>

          {/* Action Button */}
          <Button className="w-full">
            <Users className="h-4 w-4 mr-2" />
            View Live Scorecard
          </Button>
        </CardContent>
      </Card>
    </Link>
  );
}
