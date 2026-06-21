'use client';

import { use, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useLiveQuery } from 'dexie-react-hooks';
import { v4 as uuid } from 'uuid';
import { db, type PlayingXI, type Innings } from '@/lib/db';
import { TopHeader } from '@/components/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { Check, User } from 'lucide-react';

export default function PlayingXIPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  
  const [selectedTeamA, setSelectedTeamA] = useState<Set<string>>(new Set());
  const [selectedTeamB, setSelectedTeamB] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState('teamA');
  const [isLoading, setIsLoading] = useState(false);
  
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

  // Auto-select all players if <= 11
  useEffect(() => {
    if (playersA && playersA.length > 0 && selectedTeamA.size === 0) {
      if (playersA.length <= 11) {
        setSelectedTeamA(new Set(playersA.map(p => p.id)));
      }
    }
  }, [playersA]);

  useEffect(() => {
    if (playersB && playersB.length > 0 && selectedTeamB.size === 0) {
      if (playersB.length <= 11) {
        setSelectedTeamB(new Set(playersB.map(p => p.id)));
      }
    }
  }, [playersB]);

  const togglePlayer = (playerId: string, team: 'A' | 'B') => {
    if (team === 'A') {
      const newSet = new Set(selectedTeamA);
      if (newSet.has(playerId)) {
        newSet.delete(playerId);
      } else if (newSet.size < 11) {
        newSet.add(playerId);
      }
      setSelectedTeamA(newSet);
    } else {
      const newSet = new Set(selectedTeamB);
      if (newSet.has(playerId)) {
        newSet.delete(playerId);
      } else if (newSet.size < 11) {
        newSet.add(playerId);
      }
      setSelectedTeamB(newSet);
    }
  };

  const handleStartMatch = async () => {
    if (!match || selectedTeamA.size < 2 || selectedTeamB.size < 2) return;
    
    setIsLoading(true);
    
    try {
      // Save Playing XI for both teams
      const playingXIEntries: PlayingXI[] = [];
      
      let battingOrder = 1;
      for (const playerId of selectedTeamA) {
        playingXIEntries.push({
          id: uuid(),
          matchId: id,
          teamId: match.teamAId,
          playerId,
          isPlaying: true,
          isSubstitute: false,
          battingOrder: battingOrder++,
        });
      }
      
      battingOrder = 1;
      for (const playerId of selectedTeamB) {
        playingXIEntries.push({
          id: uuid(),
          matchId: id,
          teamId: match.teamBId,
          playerId,
          isPlaying: true,
          isSubstitute: false,
          battingOrder: battingOrder++,
        });
      }
      
      await db.playingXI.bulkAdd(playingXIEntries);
      
      // Determine batting team based on toss
      const battingTeamId = match.tossDecision === 'bat' 
        ? match.tossWinnerId 
        : (match.tossWinnerId === match.teamAId ? match.teamBId : match.teamAId);
      const bowlingTeamId = battingTeamId === match.teamAId ? match.teamBId : match.teamAId;
      
      // Create first innings
      const innings: Innings = {
        id: uuid(),
        matchId: id,
        battingTeamId: battingTeamId!,
        bowlingTeamId: bowlingTeamId!,
        inningsNumber: 1,
        totalRuns: 0,
        totalWickets: 0,
        totalBalls: 0,
        extras: {
          wides: 0,
          noBalls: 0,
          byes: 0,
          legByes: 0,
          penalties: 0,
        },
        isCompleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      
      await db.innings.add(innings);
      
      // Update match status
      await db.matches.update(id, {
        status: 'in_progress',
        currentInningsNumber: 1,
        updatedAt: new Date(),
      });
      
      router.push(`/matches/${id}/score`);
    } catch (error) {
      console.error('Failed to start match:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (!match || !teamA || !teamB) {
    return (
      <div className="min-h-screen bg-background">
        <TopHeader title="Playing XI" showBack />
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  const roleColors: Record<string, string> = {
    batsman: 'bg-blue-500/10 text-blue-500',
    bowler: 'bg-green-500/10 text-green-500',
    all_rounder: 'bg-purple-500/10 text-purple-500',
    wicketkeeper: 'bg-amber-500/10 text-amber-500',
  };

  const canProceed = selectedTeamA.size >= 2 && selectedTeamB.size >= 2;

  return (
    <div className="min-h-screen bg-background pb-24">
      <TopHeader title="Select Playing XI" showBack />
      
      <main className="max-w-lg mx-auto">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="px-4 pt-4 sticky top-14 bg-background z-30">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="teamA" className="relative">
                {teamA.shortName}
                <Badge className="ml-2 h-5 px-1.5" variant={selectedTeamA.size >= 2 ? 'default' : 'secondary'}>
                  {selectedTeamA.size}
                </Badge>
              </TabsTrigger>
              <TabsTrigger value="teamB" className="relative">
                {teamB.shortName}
                <Badge className="ml-2 h-5 px-1.5" variant={selectedTeamB.size >= 2 ? 'default' : 'secondary'}>
                  {selectedTeamB.size}
                </Badge>
              </TabsTrigger>
            </TabsList>
          </div>
          
          <TabsContent value="teamA" className="mt-0 p-4 space-y-2">
            <p className="text-sm text-muted-foreground mb-3">
              Select players for {teamA.name} ({selectedTeamA.size}/11)
            </p>
            {playersA?.map((player) => (
              <button
                key={player.id}
                onClick={() => togglePlayer(player.id, 'A')}
                className={cn(
                  'w-full p-3 rounded-lg border-2 transition-all',
                  'flex items-center justify-between tap-target',
                  selectedTeamA.has(player.id)
                    ? 'border-primary bg-primary/10'
                    : 'border-border hover:border-primary/50'
                )}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
                    {player.jerseyNumber ? (
                      <span className="text-sm font-bold">{player.jerseyNumber}</span>
                    ) : (
                      <User className="h-5 w-5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="text-left">
                    <p className="font-medium">{player.name}</p>
                    <Badge variant="secondary" className={roleColors[player.role]}>
                      {player.role.replace('_', ' ')}
                    </Badge>
                  </div>
                </div>
                {selectedTeamA.has(player.id) && (
                  <Check className="h-5 w-5 text-primary" />
                )}
              </button>
            ))}
          </TabsContent>
          
          <TabsContent value="teamB" className="mt-0 p-4 space-y-2">
            <p className="text-sm text-muted-foreground mb-3">
              Select players for {teamB.name} ({selectedTeamB.size}/11)
            </p>
            {playersB?.map((player) => (
              <button
                key={player.id}
                onClick={() => togglePlayer(player.id, 'B')}
                className={cn(
                  'w-full p-3 rounded-lg border-2 transition-all',
                  'flex items-center justify-between tap-target',
                  selectedTeamB.has(player.id)
                    ? 'border-primary bg-primary/10'
                    : 'border-border hover:border-primary/50'
                )}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
                    {player.jerseyNumber ? (
                      <span className="text-sm font-bold">{player.jerseyNumber}</span>
                    ) : (
                      <User className="h-5 w-5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="text-left">
                    <p className="font-medium">{player.name}</p>
                    <Badge variant="secondary" className={roleColors[player.role]}>
                      {player.role.replace('_', ' ')}
                    </Badge>
                  </div>
                </div>
                {selectedTeamB.has(player.id) && (
                  <Check className="h-5 w-5 text-primary" />
                )}
              </button>
            ))}
          </TabsContent>
        </Tabs>
        
        {/* Fixed Bottom Button */}
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-background border-t border-border safe-area-bottom">
          <div className="max-w-lg mx-auto">
            <Button 
              className="w-full h-14" 
              size="lg" 
              disabled={!canProceed || isLoading}
              onClick={handleStartMatch}
            >
              {isLoading ? 'Starting Match...' : 'Start Match'}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
