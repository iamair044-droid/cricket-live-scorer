'use client';

import { useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Team } from '@/lib/db';
import { useApp } from '@/lib/context';
import { deleteTeamCascade } from '@/lib/delete-records';
import { BottomNav, TopHeader, FloatingActionButton } from '@/components/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Users, Search, ChevronRight, Plus, Trash2 } from 'lucide-react';

function TeamCard({ team, canEdit }: { team: Team; canEdit: boolean }) {
  const playersCount = useLiveQuery(() => 
    db.players.where('teamId').equals(team.id).count(),
    [team.id]
  );
  const matchesCount = useLiveQuery(
    () => db.matches.filter((match) => match.teamAId === team.id || match.teamBId === team.id).count(),
    [team.id]
  );

  const handleDelete = async (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();

    const message = `Delete ${team.name}? This will also delete ${playersCount || 0} players and ${matchesCount || 0} related matches.`;
    if (!confirm(message)) return;

    await deleteTeamCascade(team.id);
  };

  return (
    <Link href={`/teams/${team.id}`}>
      <Card className="bg-card hover:bg-secondary/50 transition-colors cursor-pointer">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                {team.logo ? (
                  <img src={team.logo} alt="" className="w-8 h-8 object-contain" />
                ) : (
                  <Users className="h-6 w-6 text-primary" />
                )}
              </div>
              <div>
                <h3 className="font-semibold">{team.name}</h3>
                <p className="text-sm text-muted-foreground">
                  {team.shortName} | {playersCount || 0} players
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {canEdit && (
                <button
                  type="button"
                  onClick={handleDelete}
                  className="p-2 tap-target rounded-lg text-destructive hover:bg-destructive/10"
                  aria-label={`Delete ${team.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

export default function TeamsPage() {
  const { currentUser } = useApp();
  const [search, setSearch] = useState('');
  
  const teams = useLiveQuery(() => db.teams.toArray());

  const filteredTeams = teams?.filter(team => 
    team.name.toLowerCase().includes(search.toLowerCase()) ||
    team.shortName.toLowerCase().includes(search.toLowerCase())
  ) || [];

  const canCreate = currentUser?.role !== 'viewer';

  return (
    <div className="min-h-screen bg-background">
      <TopHeader
        title="Teams"
        rightAction={
          canCreate ? (
            <Link href="/teams/new" className="p-2 tap-target rounded-lg hover:bg-secondary" aria-label="Add team">
              <Plus className="h-5 w-5" />
            </Link>
          ) : undefined
        }
      />
      
      <main className="max-w-lg mx-auto pb-20">
        {/* Search */}
        <div className="p-4 sticky top-14 bg-background z-30">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search teams..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        
        {/* Teams List */}
        <div className="px-4 space-y-3">
          {filteredTeams.length > 0 ? (
            filteredTeams.map((team) => (
              <TeamCard key={team.id} team={team} canEdit={canCreate} />
            ))
          ) : (
            <Card className="bg-card">
              <CardContent className="p-8 text-center">
                <Users className="h-12 w-12 mx-auto mb-3 text-muted-foreground" />
                <h3 className="font-semibold mb-1">
                  {search ? 'No teams found' : 'No teams yet'}
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  {search 
                    ? 'Try a different search term'
                    : 'Create your first team to get started'}
                </p>
                {canCreate && !search && (
                  <Button asChild>
                    <Link href="/teams/new">
                      <Plus className="h-4 w-4 mr-2" />
                      Create Team
                    </Link>
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </main>
      
      {canCreate && <FloatingActionButton href="/teams/new" />}
      <BottomNav />
    </div>
  );
}
