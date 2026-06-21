'use client';

import { useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Match, type Team } from '@/lib/db';
import { useApp } from '@/lib/context';
import { deleteMatchCascade } from '@/lib/delete-records';
import { BottomNav, TopHeader, FloatingActionButton } from '@/components/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Play, Calendar, MapPin, ChevronRight, Plus, Trash2 } from 'lucide-react';

interface MatchWithTeams extends Match {
  teamA?: Team;
  teamB?: Team;
}

function MatchCard({ match, canEdit }: { match: MatchWithTeams; canEdit: boolean }) {
  const statusColors = {
    upcoming: 'bg-blue-500/10 text-blue-500',
    toss: 'bg-amber-500/10 text-amber-500',
    in_progress: 'bg-green-500/10 text-green-500',
    innings_break: 'bg-purple-500/10 text-purple-500',
    completed: 'bg-muted text-muted-foreground',
    abandoned: 'bg-destructive/10 text-destructive',
    no_result: 'bg-muted text-muted-foreground',
  };

  const getHref = () => {
    if (match.status === 'upcoming') return `/matches/${match.id}`;
    if (match.status === 'toss') return `/matches/${match.id}/toss`;
    if (match.status === 'in_progress' || match.status === 'innings_break') return `/matches/${match.id}/score`;
    return `/matches/${match.id}/scorecard`;
  };

  const handleDelete = async (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();

    const label = `${match.teamA?.shortName || 'Team A'} vs ${match.teamB?.shortName || 'Team B'}`;
    if (!confirm(`Delete ${label}? This will also delete innings, scorecards, balls, and playing XI data.`)) return;

    await deleteMatchCascade(match.id);
  };

  return (
    <Link href={getHref()}>
      <Card className="bg-card hover:bg-secondary/50 transition-colors cursor-pointer">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <Badge variant="secondary" className={statusColors[match.status]}>
              {match.status === 'in_progress' ? 'LIVE' : match.status.replace('_', ' ')}
            </Badge>
            <span className="text-xs text-muted-foreground">{match.format}</span>
          </div>
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex -space-x-2">
                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold border-2 border-card">
                  {match.teamA?.shortName?.substring(0, 2) || 'A'}
                </div>
                <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center text-xs font-bold border-2 border-card">
                  {match.teamB?.shortName?.substring(0, 2) || 'B'}
                </div>
              </div>
              <div>
                <p className="font-semibold">
                  {match.teamA?.shortName || 'TBA'} vs {match.teamB?.shortName || 'TBA'}
                </p>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {match.venue}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {canEdit && (
                <button
                  type="button"
                  onClick={handleDelete}
                  className="p-2 tap-target rounded-lg text-destructive hover:bg-destructive/10"
                  aria-label="Delete match"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </div>
          </div>
          
          <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
            <Calendar className="h-3 w-3" />
            {new Date(match.matchDate).toLocaleDateString('en-US', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </div>
          
          {match.resultText && (
            <p className="text-xs text-primary mt-2 font-medium">{match.resultText}</p>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}

export default function MatchesPage() {
  const { currentUser } = useApp();
  const [activeTab, setActiveTab] = useState('all');
  
  const matches = useLiveQuery(async () => {
    const allMatches = await db.matches.orderBy('matchDate').reverse().toArray();
    const matchesWithTeams: MatchWithTeams[] = await Promise.all(
      allMatches.map(async (match) => ({
        ...match,
        teamA: await db.teams.get(match.teamAId),
        teamB: await db.teams.get(match.teamBId),
      }))
    );
    return matchesWithTeams;
  });

  const filteredMatches = matches?.filter(m => {
    if (activeTab === 'all') return true;
    if (activeTab === 'live') return m.status === 'in_progress' || m.status === 'innings_break';
    if (activeTab === 'upcoming') return m.status === 'upcoming' || m.status === 'toss';
    if (activeTab === 'completed') return m.status === 'completed' || m.status === 'abandoned' || m.status === 'no_result';
    return true;
  }) || [];

  const canCreate = currentUser?.role !== 'viewer';

  return (
    <div className="min-h-screen bg-background">
      <TopHeader
        title="Matches"
        rightAction={
          canCreate ? (
            <Link href="/matches/new" className="p-2 tap-target rounded-lg hover:bg-secondary" aria-label="Add match">
              <Plus className="h-5 w-5" />
            </Link>
          ) : undefined
        }
      />
      
      <main className="max-w-lg mx-auto pb-20">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="px-4 pt-4 sticky top-14 bg-background z-30">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="live">Live</TabsTrigger>
              <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
              <TabsTrigger value="completed">Done</TabsTrigger>
            </TabsList>
          </div>
          
          <TabsContent value={activeTab} className="mt-0">
            <div className="p-4 space-y-3">
              {filteredMatches.length > 0 ? (
                filteredMatches.map((match) => (
                  <MatchCard key={match.id} match={match} canEdit={canCreate} />
                ))
              ) : (
                <Card className="bg-card">
                  <CardContent className="p-8 text-center">
                    <Play className="h-12 w-12 mx-auto mb-3 text-muted-foreground" />
                    <h3 className="font-semibold mb-1">No matches found</h3>
                    <p className="text-sm text-muted-foreground">
                      {activeTab === 'all' 
                        ? 'Create your first match to get started'
                        : `No ${activeTab} matches`}
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </main>
      
      {canCreate && <FloatingActionButton href="/matches/new" />}
      <BottomNav />
    </div>
  );
}
