'use client';

import Link from 'next/link';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, getOversFromBalls, getRunRate, type Match, type Team, type Innings } from '@/lib/db';
import { useApp } from '@/lib/context';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { LiveScoreCard } from '@/components/live-score-card';
import { 
  Trophy, 
  Users, 
  Calendar,
  MapPin,
  ChevronRight,
  Play,
  Clock,
  CheckCircle2,
  UserPlus,
  ClipboardList
} from 'lucide-react';

interface MatchWithDetails extends Match {
  teamA?: Team;
  teamB?: Team;
  currentInnings?: Innings;
}

function MatchCard({ match, status }: { match: MatchWithDetails; status: 'upcoming' | 'completed' }) {
  const href = status === 'completed' 
    ? `/matches/${match.id}/scorecard` 
    : `/matches/${match.id}`;
  
  return (
    <Link href={href}>
      <Card className="glass-card hover:bg-white/20 dark:hover:bg-black/30 transition-colors cursor-pointer">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <Badge variant={status === 'upcoming' ? 'secondary' : 'outline'}>
              {status === 'upcoming' ? 'Upcoming' : 'Completed'}
            </Badge>
            <span className="text-xs text-muted-foreground">{match.format}</span>
          </div>
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex -space-x-2">
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold border-2 border-card">
                  {match.teamA?.shortName?.substring(0, 2) || 'A'}
                </div>
                <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center text-xs font-bold border-2 border-card">
                  {match.teamB?.shortName?.substring(0, 2) || 'B'}
                </div>
              </div>
              <div>
                <p className="font-medium text-sm">
                  {match.teamA?.shortName || 'TBA'} vs {match.teamB?.shortName || 'TBA'}
                </p>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {match.venue}
                </p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-muted-foreground" />
          </div>
          
          {status === 'completed' && match.resultText && (
            <p className="text-xs text-primary mt-2 font-medium">{match.resultText}</p>
          )}
          
          {status === 'upcoming' && (
            <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {new Date(match.matchDate).toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}

function QuickStats() {
  const tournaments = useLiveQuery(() => db.tournaments.count());
  const teams = useLiveQuery(() => db.teams.count());
  const matches = useLiveQuery(() => db.matches.count());
  
  const stats = [
    { label: 'Tournaments', value: tournaments || 0, icon: Trophy, href: '/tournaments' },
    { label: 'Teams', value: teams || 0, icon: Users, href: '/teams' },
    { label: 'Matches', value: matches || 0, icon: Play, href: '/matches' },
  ];
  
  return (
    <div className="grid grid-cols-3 gap-3">
      {stats.map((stat) => (
        <Link key={stat.label} href={stat.href}>
          <Card className="glass-card hover:bg-white/20 dark:hover:bg-black/30 transition-colors cursor-pointer">
            <CardContent className="p-3 text-center">
              <stat.icon className="h-5 w-5 mx-auto mb-1 text-primary" />
              <p className="text-2xl font-bold">{stat.value}</p>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}

export function Dashboard() {
  const { currentUser, setCurrentUser } = useApp();
  
  const matches = useLiveQuery(async () => {
    const allMatches = await db.matches.toArray();
    const matchesWithDetails: any[] = [];
    
    for (const match of allMatches) {
      const teamA = await db.teams.get(match.teamAId);
      const teamB = await db.teams.get(match.teamBId);
      const currentInnings = await db.innings
        .where('matchId')
        .equals(match.id)
        .and((i) => !i.isCompleted)
        .first();
      
      let strikerStats, nonStrikerStats, bowlerStats, strikerPlayer, nonStrikerPlayer, bowlerPlayer;
      
      if (currentInnings) {
        [strikerStats, nonStrikerStats, bowlerStats, strikerPlayer, nonStrikerPlayer, bowlerPlayer] = await Promise.all([
          currentInnings.currentStrikerId ? db.battingScores.where('inningsId').equals(currentInnings.id).and((bs) => bs.playerId === currentInnings.currentStrikerId).first() : undefined,
          currentInnings.currentNonStrikerId ? db.battingScores.where('inningsId').equals(currentInnings.id).and((bs) => bs.playerId === currentInnings.currentNonStrikerId).first() : undefined,
          currentInnings.currentBowlerId ? db.bowlingScores.where('inningsId').equals(currentInnings.id).and((bs) => bs.playerId === currentInnings.currentBowlerId).first() : undefined,
          currentInnings.currentStrikerId ? db.players.get(currentInnings.currentStrikerId) : undefined,
          currentInnings.currentNonStrikerId ? db.players.get(currentInnings.currentNonStrikerId) : undefined,
          currentInnings.currentBowlerId ? db.players.get(currentInnings.currentBowlerId) : undefined,
        ]);
      }
      
      matchesWithDetails.push({
        ...match,
        teamA,
        teamB,
        currentInnings,
        strikerStats,
        nonStrikerStats,
        bowlerStats,
        strikerPlayer,
        nonStrikerPlayer,
        bowlerPlayer,
      });
    }
    
    return matchesWithDetails;
  });
  
  const liveMatches = matches?.filter(m => m.status === 'in_progress') || [];
  const upcomingMatches = matches?.filter(m => m.status === 'upcoming').slice(0, 5) || [];
  const completedMatches = matches?.filter(m => m.status === 'completed').slice(0, 5) || [];
  
  const canCreateMatch = currentUser?.role !== 'viewer';
  const hasNoSetup = (matches?.length || 0) === 0;

  const enableScoringMode = async () => {
    let scorer = await db.users.get('default-scorer');

    if (!scorer) {
      scorer = {
        id: 'default-scorer',
        email: 'scorer@local',
        name: 'Scorer',
        role: 'scorer',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      await db.users.put(scorer);
    }

    await setCurrentUser(scorer);
  };

  return (
    <div className="pb-20 space-y-6">
      {/* Welcome Section */}
      <div className="px-4 pt-4">
        <h2 className="text-xl font-semibold">
          Hello, {currentUser?.name || 'Guest'}
        </h2>
        <p className="text-muted-foreground text-sm">
          {currentUser?.role === 'viewer' 
            ? 'Watch live matches and view scorecards'
            : 'Manage your cricket matches and tournaments'}
        </p>
      </div>

      {currentUser?.role === 'viewer' && (
        <div className="px-4">
          <Card className="glass-card border-primary/30 bg-primary/10">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 rounded-lg bg-primary/10 p-2 text-primary">
                  <ClipboardList className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold">Record scores from this device</h3>
                  <p className="text-sm text-muted-foreground">
                    Switch to scorer mode to create teams, start a match, and enter every ball.
                  </p>
                </div>
              </div>
              <Button className="w-full h-11" onClick={enableScoringMode}>
                Enable scoring mode
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
      
      {/* Quick Stats */}
      <div className="px-4">
        <QuickStats />
      </div>
      
      {/* Quick Actions */}
      {canCreateMatch && (
        <div className="px-4">
          <div className="grid grid-cols-3 gap-3">
            <Link href="/matches/new">
              <Button className="w-full h-12 px-2" size="lg">
                <Play className="h-4 w-4 mr-1" />
                Match
              </Button>
            </Link>
            <Link href="/teams/new">
              <Button variant="outline" className="w-full h-12 px-2" size="lg">
                <UserPlus className="h-4 w-4 mr-1" />
                Team
              </Button>
            </Link>
            <Link href="/tournaments/new">
              <Button variant="outline" className="w-full h-12 px-2" size="lg">
                <Trophy className="h-4 w-4 mr-1" />
                Series
              </Button>
            </Link>
          </div>
        </div>
      )}

      {canCreateMatch && hasNoSetup && (
        <div className="px-4">
          <Card className="glass-card">
            <CardContent className="p-4 space-y-4">
              <div>
                <h3 className="font-semibold">Start ball-by-ball scoring</h3>
                <p className="text-sm text-muted-foreground">
                  Create two teams, add players, create a match, then tap Start Match to open the scoring screen.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Link href="/teams/new">
                  <Button variant="outline" className="w-full h-11">
                    <UserPlus className="h-4 w-4 mr-2" />
                    Add Team
                  </Button>
                </Link>
                <Link href="/matches/new">
                  <Button className="w-full h-11">
                    <Play className="h-4 w-4 mr-2" />
                    New Match
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
      
      {/* Live Matches */}
      {liveMatches.length > 0 && (
        <div className="space-y-3">
          <div className="px-4 flex items-center justify-between">
            <h3 className="font-semibold flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-destructive live-indicator animate-pulse" />
              Live Matches
            </h3>
            {liveMatches.length > 1 && (
              <Link href="/matches?status=live" className="text-sm text-primary hover:underline">
                View all
              </Link>
            )}
          </div>
          <ScrollArea className="w-full">
            <div className="flex gap-4 px-4 pb-4">
              {liveMatches.map((match) => (
                <div key={match.id} className="min-w-[350px]">
                  <LiveScoreCard
                    match={match}
                    teamA={match.teamA}
                    teamB={match.teamB}
                    innings={match.currentInnings}
                    strikerStats={match.strikerStats}
                    nonStrikerStats={match.nonStrikerStats}
                    bowlerStats={match.bowlerStats}
                    strikerName={match.strikerPlayer?.name}
                    nonStrikerName={match.nonStrikerPlayer?.name}
                    bowlerName={match.bowlerPlayer?.name}
                    isCompact
                  />
                </div>
              ))}
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </div>
      )}
      
      {/* Upcoming Matches */}
      <div className="px-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            Upcoming Matches
          </h3>
          <Link href="/matches?status=upcoming" className="text-sm text-primary">
            View all
          </Link>
        </div>
        {upcomingMatches.length > 0 ? (
          <div className="space-y-3">
            {upcomingMatches.map((match) => (
              <MatchCard key={match.id} match={match} status="upcoming" />
            ))}
          </div>
          ) : (
            <Card className="glass-card">
              <CardContent className="p-6 text-center">
              <Calendar className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-muted-foreground text-sm">No upcoming matches</p>
              {canCreateMatch && (
                <Link href="/matches/new">
                  <Button variant="link" className="mt-2">
                    Create your first match
                  </Button>
                </Link>
              )}
            </CardContent>
          </Card>
        )}
      </div>
      
      {/* Recent Results */}
      <div className="px-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
            Recent Results
          </h3>
          <Link href="/matches?status=completed" className="text-sm text-primary">
            View all
          </Link>
        </div>
        {completedMatches.length > 0 ? (
          <div className="space-y-3">
            {completedMatches.map((match) => (
              <MatchCard key={match.id} match={match} status="completed" />
            ))}
          </div>
          ) : (
            <Card className="glass-card">
              <CardContent className="p-6 text-center">
              <CheckCircle2 className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-muted-foreground text-sm">No completed matches yet</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
