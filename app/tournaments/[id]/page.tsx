'use client';

import { use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/db';
import { useApp } from '@/lib/context';
import { deleteTournamentCascade } from '@/lib/delete-records';
import { TopHeader } from '@/components/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Trophy, 
  MapPin, 
  Calendar, 
  Users, 
  Play,
  Plus,
  ChevronRight,
  Settings,
  Trash2
} from 'lucide-react';

export default function TournamentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { currentUser } = useApp();
  
  const tournament = useLiveQuery(() => db.tournaments.get(id), [id]);
  const teams = useLiveQuery(() => db.teams.where('tournamentId').equals(id).toArray(), [id]);
  const matches = useLiveQuery(async () => {
    const allMatches = await db.matches.where('tournamentId').equals(id).toArray();
    const matchesWithTeams = await Promise.all(
      allMatches.map(async (match) => ({
        ...match,
        teamA: await db.teams.get(match.teamAId),
        teamB: await db.teams.get(match.teamBId),
      }))
    );
    return matchesWithTeams;
  }, [id]);
  
  const pointsTable = useLiveQuery(() => 
    db.pointsTable.where('tournamentId').equals(id).sortBy('position'), 
    [id]
  );

  const canEdit = currentUser?.role !== 'viewer';

  const handleDeleteTournament = async () => {
    if (!tournament) return;

    const message = `Delete ${tournament.name}? This will also delete ${teams?.length || 0} teams and ${matches?.length || 0} matches in this tournament.`;
    if (!confirm(message)) return;

    await deleteTournamentCascade(id);
    router.push('/tournaments');
  };

  if (!tournament) {
    return (
      <div className="min-h-screen bg-background">
        <TopHeader title="Tournament" showBack />
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  const statusColors = {
    upcoming: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
    ongoing: 'bg-green-500/10 text-green-500 border-green-500/20',
    completed: 'bg-muted text-muted-foreground border-border',
  };

  return (
    <div className="min-h-screen bg-background pb-8">
      <TopHeader 
        title={tournament.name} 
        showBack 
        rightAction={
          canEdit ? (
            <div className="flex items-center gap-1">
              <Link href={`/tournaments/${id}/edit`} className="p-2 tap-target rounded-lg hover:bg-secondary" aria-label="Edit tournament">
                <Settings className="h-5 w-5" />
              </Link>
              <button
                type="button"
                onClick={handleDeleteTournament}
                className="p-2 tap-target rounded-lg text-destructive hover:bg-destructive/10"
                aria-label="Delete tournament"
              >
                <Trash2 className="h-5 w-5" />
              </button>
            </div>
          ) : undefined
        }
      />
      
      <main className="max-w-lg mx-auto">
        {/* Header Card */}
        <div className="p-4">
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-4">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Trophy className="h-8 w-8 text-primary" />
                </div>
                <div className="flex-1">
                  <Badge variant="outline" className={statusColors[tournament.status]}>
                    {tournament.status === 'ongoing' ? 'Live' : tournament.status}
                  </Badge>
                  <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-4 w-4" />
                      {tournament.venue}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 mt-1 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    {new Date(tournament.startDate).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })} - {new Date(tournament.endDate).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-primary/10">
                <div className="text-center">
                  <p className="text-2xl font-bold">{tournament.format}</p>
                  <p className="text-xs text-muted-foreground">Format</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold">{teams?.length || 0}</p>
                  <p className="text-xs text-muted-foreground">Teams</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold">{matches?.length || 0}</p>
                  <p className="text-xs text-muted-foreground">Matches</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Tabs */}
        <Tabs defaultValue="matches" className="w-full">
          <div className="px-4 sticky top-14 bg-background z-30">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="matches">Matches</TabsTrigger>
              <TabsTrigger value="teams">Teams</TabsTrigger>
              <TabsTrigger value="standings">Standings</TabsTrigger>
            </TabsList>
          </div>
          
          <TabsContent value="matches" className="mt-0 p-4 space-y-3">
            {canEdit && (
              <Button variant="outline" className="w-full h-12" asChild>
                <Link href={`/matches/new?tournamentId=${id}`}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Match
                </Link>
              </Button>
            )}
            
            {matches && matches.length > 0 ? (
              matches.map((match) => (
                <Link key={match.id} href={`/matches/${match.id}`}>
                  <Card className="bg-card hover:bg-secondary/50 transition-colors cursor-pointer">
                    <CardContent className="p-4">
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
                            <p className="text-xs text-muted-foreground">
                              {new Date(match.matchDate).toLocaleDateString('en-US', {
                                weekday: 'short',
                                month: 'short',
                                day: 'numeric',
                              })}
                            </p>
                          </div>
                        </div>
                        <Badge variant={match.status === 'completed' ? 'secondary' : 'default'}>
                          {match.status}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))
            ) : (
              <Card className="bg-card">
                <CardContent className="p-8 text-center">
                  <Play className="h-12 w-12 mx-auto mb-3 text-muted-foreground" />
                  <h3 className="font-semibold mb-1">No matches yet</h3>
                  <p className="text-sm text-muted-foreground">
                    Add matches to this tournament
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
          
          <TabsContent value="teams" className="mt-0 p-4 space-y-3">
            {canEdit && (
              <Button variant="outline" className="w-full h-12" asChild>
                <Link href={`/teams/new?tournamentId=${id}`}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Team
                </Link>
              </Button>
            )}
            
            {teams && teams.length > 0 ? (
              teams.map((team) => (
                <Link key={team.id} href={`/teams/${team.id}`}>
                  <Card className="bg-card hover:bg-secondary/50 transition-colors cursor-pointer">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                            {team.logo ? (
                              <img src={team.logo} alt="" className="w-6 h-6 object-contain" />
                            ) : (
                              <Users className="h-5 w-5 text-primary" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium">{team.name}</p>
                            <p className="text-xs text-muted-foreground">{team.shortName}</p>
                          </div>
                        </div>
                        <ChevronRight className="h-5 w-5 text-muted-foreground" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))
            ) : (
              <Card className="bg-card">
                <CardContent className="p-8 text-center">
                  <Users className="h-12 w-12 mx-auto mb-3 text-muted-foreground" />
                  <h3 className="font-semibold mb-1">No teams yet</h3>
                  <p className="text-sm text-muted-foreground">
                    Add teams to this tournament
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
          
          <TabsContent value="standings" className="mt-0 p-4">
            {pointsTable && pointsTable.length > 0 ? (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Points Table</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left p-3 font-medium">#</th>
                          <th className="text-left p-3 font-medium">Team</th>
                          <th className="text-center p-3 font-medium">P</th>
                          <th className="text-center p-3 font-medium">W</th>
                          <th className="text-center p-3 font-medium">L</th>
                          <th className="text-center p-3 font-medium">Pts</th>
                          <th className="text-center p-3 font-medium">NRR</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pointsTable.map((entry, index) => {
                          const team = teams?.find(t => t.id === entry.teamId);
                          return (
                            <tr key={entry.id} className="border-b border-border last:border-0">
                              <td className="p-3">{index + 1}</td>
                              <td className="p-3 font-medium">{team?.shortName || 'TBA'}</td>
                              <td className="text-center p-3">{entry.played}</td>
                              <td className="text-center p-3">{entry.won}</td>
                              <td className="text-center p-3">{entry.lost}</td>
                              <td className="text-center p-3 font-bold">{entry.points}</td>
                              <td className="text-center p-3">{entry.netRunRate.toFixed(3)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="bg-card">
                <CardContent className="p-8 text-center">
                  <Trophy className="h-12 w-12 mx-auto mb-3 text-muted-foreground" />
                  <h3 className="font-semibold mb-1">No standings yet</h3>
                  <p className="text-sm text-muted-foreground">
                    Standings will appear after matches are completed
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
