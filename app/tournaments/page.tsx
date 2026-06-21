'use client';

import { useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Tournament } from '@/lib/db';
import { useApp } from '@/lib/context';
import { deleteTournamentCascade } from '@/lib/delete-records';
import { BottomNav, TopHeader, FloatingActionButton } from '@/components/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Trophy, MapPin, Calendar, ChevronRight, Plus, Trash2 } from 'lucide-react';

function TournamentCard({ tournament, canEdit }: { tournament: Tournament; canEdit: boolean }) {
  const teamsCount = useLiveQuery(() => db.teams.where('tournamentId').equals(tournament.id).count(), [tournament.id]);
  const matchesCount = useLiveQuery(() => db.matches.where('tournamentId').equals(tournament.id).count(), [tournament.id]);

  const statusColors = {
    upcoming: 'bg-blue-500/10 text-blue-500',
    ongoing: 'bg-green-500/10 text-green-500',
    completed: 'bg-muted text-muted-foreground',
  };

  const handleDelete = async (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();

    const message = `Delete ${tournament.name}? This will also delete ${teamsCount || 0} teams and ${matchesCount || 0} matches in this tournament.`;
    if (!confirm(message)) return;

    await deleteTournamentCascade(tournament.id);
  };

  return (
    <Link href={`/tournaments/${tournament.id}`}>
      <Card className="bg-card hover:bg-secondary/50 transition-colors cursor-pointer">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              {tournament.logo ? (
                <img src={tournament.logo} alt="" className="w-8 h-8 object-contain" />
              ) : (
                <Trophy className="h-6 w-6 text-primary" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold truncate">{tournament.name}</h3>
                <div className="flex items-center gap-1">
                  {canEdit && (
                    <button
                      type="button"
                      onClick={handleDelete}
                      className="p-2 tap-target rounded-lg text-destructive hover:bg-destructive/10"
                      aria-label={`Delete ${tournament.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                  <ChevronRight className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                </div>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="secondary" className={statusColors[tournament.status]}>
                  {tournament.status}
                </Badge>
                <Badge variant="outline">{tournament.format}</Badge>
              </div>
              <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {tournament.venue}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {new Date(tournament.startDate).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

export default function TournamentsPage() {
  const { currentUser } = useApp();
  const [activeTab, setActiveTab] = useState('all');
  
  const tournaments = useLiveQuery(async () => {
    const allTournaments = await db.tournaments.toArray();
    return allTournaments.sort(
      (a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
    );
  });

  const filteredTournaments = tournaments?.filter(t => {
    if (activeTab === 'all') return true;
    return t.status === activeTab;
  }) || [];

  const canCreate = currentUser?.role !== 'viewer';

  return (
    <div className="min-h-screen bg-background">
      <TopHeader
        title="Tournaments"
        rightAction={
          canCreate ? (
            <Link href="/tournaments/new" className="p-2 tap-target rounded-lg hover:bg-secondary" aria-label="Add tournament">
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
              <TabsTrigger value="ongoing">Live</TabsTrigger>
              <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
              <TabsTrigger value="completed">Done</TabsTrigger>
            </TabsList>
          </div>
          
          <TabsContent value={activeTab} className="mt-0">
            <div className="p-4 space-y-3">
              {filteredTournaments.length > 0 ? (
                filteredTournaments.map((tournament) => (
                  <TournamentCard key={tournament.id} tournament={tournament} canEdit={canCreate} />
                ))
              ) : (
                <Card className="bg-card">
                  <CardContent className="p-8 text-center">
                    <Trophy className="h-12 w-12 mx-auto mb-3 text-muted-foreground" />
                    <h3 className="font-semibold mb-1">No tournaments found</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      {activeTab === 'all' 
                        ? 'Create your first tournament to get started'
                        : `No ${activeTab} tournaments`}
                    </p>
                    {canCreate && activeTab === 'all' && (
                      <Link href="/tournaments/new">
                        <button className="inline-flex items-center gap-2 text-primary text-sm font-medium">
                          <Plus className="h-4 w-4" />
                          Create Tournament
                        </button>
                      </Link>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </main>
      
      {canCreate && <FloatingActionButton href="/tournaments/new" />}
      <BottomNav />
    </div>
  );
}
