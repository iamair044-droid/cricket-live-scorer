'use client';

import { use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, getMatchLengthLabel } from '@/lib/db';
import { useApp } from '@/lib/context';
import { deleteMatchCascade } from '@/lib/delete-records';
import { TopHeader } from '@/components/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  MapPin, 
  Calendar, 
  Play,
  Users,
  Trash2,
  Edit
} from 'lucide-react';

export default function MatchDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { currentUser } = useApp();
  
  const match = useLiveQuery(() => db.matches.get(id), [id]);
  const teamA = useLiveQuery(() => {
    if (!match?.teamAId) return undefined;
    return db.teams.get(match.teamAId);
  }, [match?.teamAId]);
  const teamB = useLiveQuery(() => {
    if (!match?.teamBId) return undefined;
    return db.teams.get(match.teamBId);
  }, [match?.teamBId]);
  const playersA = useLiveQuery(() => {
    if (!match?.teamAId) return [];
    return db.players.where('teamId').equals(match.teamAId).toArray();
  }, [match?.teamAId]);
  const playersB = useLiveQuery(() => {
    if (!match?.teamBId) return [];
    return db.players.where('teamId').equals(match.teamBId).toArray();
  }, [match?.teamBId]);
  
  const canEdit = currentUser?.role !== 'viewer';

  const handleStartMatch = () => {
    router.push(`/matches/${id}/toss`);
  };

  const handleDeleteMatch = async () => {
    if (!confirm('Delete this match? This will also delete innings, scorecards, balls, and playing XI data.')) return;

    await deleteMatchCascade(id);
    router.push('/matches');
  };

  if (!match) {
    return (
      <div className="min-h-screen bg-background">
        <TopHeader title="Match" showBack />
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  const statusColors = {
    upcoming: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
    toss: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
    in_progress: 'bg-green-500/10 text-green-500 border-green-500/20',
    innings_break: 'bg-purple-500/10 text-purple-500 border-purple-500/20',
    completed: 'bg-muted text-muted-foreground border-border',
    abandoned: 'bg-destructive/10 text-destructive border-destructive/20',
    no_result: 'bg-muted text-muted-foreground border-border',
  };

  return (
    <div className="min-h-screen bg-background pb-8">
      <TopHeader 
        title="Match Details" 
        showBack 
        rightAction={
          canEdit ? (
            <button 
              onClick={handleDeleteMatch}
              className="p-2 tap-target rounded-lg hover:bg-secondary text-destructive"
              aria-label="Delete match"
            >
              <Trash2 className="h-5 w-5" />
            </button>
          ) : undefined
        }
      />
      
      <main className="max-w-lg mx-auto p-4">
        {/* Match Header */}
        <Card className="bg-primary/5 border-primary/20 mb-6">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-4">
              <Badge variant="outline" className={statusColors[match.status]}>
                {match.status.replace('_', ' ')}
              </Badge>
              <span className="text-sm text-muted-foreground">{match.format}</span>
            </div>
            
            {/* Teams */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex-1 text-center">
                <div className="w-16 h-16 mx-auto rounded-xl bg-primary/10 flex items-center justify-center mb-2">
                  {teamA?.logo ? (
                    <img src={teamA.logo} alt="" className="w-10 h-10 object-contain" />
                  ) : (
                    <span className="text-lg font-bold">{teamA?.shortName?.substring(0, 2) || 'A'}</span>
                  )}
                </div>
                <p className="font-semibold">{teamA?.name || 'Team A'}</p>
                <p className="text-xs text-muted-foreground">{playersA?.length || 0} players</p>
              </div>
              
              <div className="px-4">
                <span className="text-2xl font-bold text-muted-foreground">VS</span>
              </div>
              
              <div className="flex-1 text-center">
                <div className="w-16 h-16 mx-auto rounded-xl bg-accent/10 flex items-center justify-center mb-2">
                  {teamB?.logo ? (
                    <img src={teamB.logo} alt="" className="w-10 h-10 object-contain" />
                  ) : (
                    <span className="text-lg font-bold">{teamB?.shortName?.substring(0, 2) || 'B'}</span>
                  )}
                </div>
                <p className="font-semibold">{teamB?.name || 'Team B'}</p>
                <p className="text-xs text-muted-foreground">{playersB?.length || 0} players</p>
              </div>
            </div>
            
            {/* Match Info */}
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="h-4 w-4" />
                {match.venue}
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Calendar className="h-4 w-4" />
                {new Date(match.matchDate).toLocaleDateString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* Match Details */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <h3 className="font-semibold mb-3">Match Details</h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-muted-foreground">Overs</p>
                <p className="font-medium">{getMatchLengthLabel(match)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Powerplay</p>
                <p className="font-medium">{match.powerplayOvers} overs</p>
              </div>
              <div>
                <p className="text-muted-foreground">Ball Type</p>
                <p className="font-medium capitalize">{match.ballType}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Pitch</p>
                <p className="font-medium capitalize">{match.pitchType}</p>
              </div>
              {match.umpire1 && (
                <div>
                  <p className="text-muted-foreground">Umpire 1</p>
                  <p className="font-medium">{match.umpire1}</p>
                </div>
              )}
              {match.umpire2 && (
                <div>
                  <p className="text-muted-foreground">Umpire 2</p>
                  <p className="font-medium">{match.umpire2}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
        
        {/* Action Buttons */}
        {canEdit && match.status === 'upcoming' && (
          <div className="space-y-3">
            {/* Check if both teams have enough players */}
            {(playersA?.length || 0) < 2 || (playersB?.length || 0) < 2 ? (
              <Card className="bg-amber-500/10 border-amber-500/20">
                <CardContent className="p-4">
                  <p className="text-sm text-amber-500">
                    Both teams need at least 2 players to start the match. 
                    Add players to the teams first.
                  </p>
                  <div className="flex gap-3 mt-3">
                    <Button variant="outline" className="flex-1" size="sm" asChild>
                      <Link href={`/teams/${teamA?.id}`}>
                        <Users className="h-4 w-4 mr-2" />
                        {teamA?.shortName}
                      </Link>
                    </Button>
                    <Button variant="outline" className="flex-1" size="sm" asChild>
                      <Link href={`/teams/${teamB?.id}`}>
                        <Users className="h-4 w-4 mr-2" />
                        {teamB?.shortName}
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Button className="w-full h-14" size="lg" onClick={handleStartMatch}>
                <Play className="h-5 w-5 mr-2" />
                Start Match (Toss)
              </Button>
            )}
          </div>
        )}
        
        {match.status === 'in_progress' && (
          <Button className="w-full h-14" size="lg" asChild>
            <Link href={`/matches/${id}/score`}>
              <Play className="h-5 w-5 mr-2" />
              Continue Scoring
            </Link>
          </Button>
        )}
        
        {match.status === 'completed' && (
          <Button variant="outline" className="w-full h-14" size="lg" asChild>
            <Link href={`/matches/${id}/scorecard`}>
              View Scorecard
            </Link>
          </Button>
        )}
      </main>
    </div>
  );
}
