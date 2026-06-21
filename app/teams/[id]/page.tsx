'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLiveQuery } from 'dexie-react-hooks';
import { v4 as uuid } from 'uuid';
import { db, type Player } from '@/lib/db';
import { useApp } from '@/lib/context';
import { deleteTeamCascade } from '@/lib/delete-records';
import { TopHeader } from '@/components/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Users, 
  Plus, 
  User,
  Settings,
  Trash2,
  Star,
  Shield
} from 'lucide-react';

export default function TeamDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { currentUser } = useApp();
  const [isAddingPlayer, setIsAddingPlayer] = useState(false);
  const [playerForm, setPlayerForm] = useState({
    name: '',
    role: 'batsman' as Player['role'],
    battingStyle: 'right_handed' as Player['battingStyle'],
    bowlingStyle: 'none' as Player['bowlingStyle'],
    jerseyNumber: '',
  });
  
  const team = useLiveQuery(() => db.teams.get(id), [id]);
  const players = useLiveQuery(() => db.players.where('teamId').equals(id).toArray(), [id]);
  
  const canEdit = currentUser?.role !== 'viewer';

  const relatedMatchesCount = useLiveQuery(
    () => db.matches.filter((match) => match.teamAId === id || match.teamBId === id).count(),
    [id]
  );

  const handleAddPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const player: Player = {
      id: uuid(),
      name: playerForm.name,
      role: playerForm.role,
      battingStyle: playerForm.battingStyle,
      bowlingStyle: playerForm.bowlingStyle,
      jerseyNumber: playerForm.jerseyNumber ? parseInt(playerForm.jerseyNumber) : undefined,
      teamId: id,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    await db.players.add(player);
    setPlayerForm({
      name: '',
      role: 'batsman',
      battingStyle: 'right_handed',
      bowlingStyle: 'none',
      jerseyNumber: '',
    });
    setIsAddingPlayer(false);
  };

  const handleDeletePlayer = async (playerId: string) => {
    if (confirm('Are you sure you want to remove this player?')) {
      await db.players.delete(playerId);
    }
  };

  const handleSetCaptain = async (playerId: string) => {
    await db.teams.update(id, { captainId: playerId, updatedAt: new Date() });
  };

  const handleSetWicketkeeper = async (playerId: string) => {
    await db.teams.update(id, { wicketkeeperId: playerId, updatedAt: new Date() });
  };

  const handleDeleteTeam = async () => {
    if (!team) return;

    const message = `Delete ${team.name}? This will also delete ${players?.length || 0} players and ${relatedMatchesCount || 0} related matches.`;
    if (!confirm(message)) return;

    await deleteTeamCascade(id);
    router.push('/teams');
  };

  if (!team) {
    return (
      <div className="min-h-screen bg-background">
        <TopHeader title="Team" showBack />
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  const roleColors: Record<Player['role'], string> = {
    batsman: 'bg-blue-500/10 text-blue-500',
    bowler: 'bg-green-500/10 text-green-500',
    all_rounder: 'bg-purple-500/10 text-purple-500',
    wicketkeeper: 'bg-amber-500/10 text-amber-500',
  };

  return (
    <div className="min-h-screen bg-background pb-8">
      <TopHeader 
        title={team.name} 
        showBack 
        rightAction={
          canEdit ? (
            <div className="flex items-center gap-1">
              <Link href={`/teams/${id}/edit`} className="p-2 tap-target rounded-lg hover:bg-secondary" aria-label="Edit team">
                <Settings className="h-5 w-5" />
              </Link>
              <button
                type="button"
                onClick={handleDeleteTeam}
                className="p-2 tap-target rounded-lg text-destructive hover:bg-destructive/10"
                aria-label="Delete team"
              >
                <Trash2 className="h-5 w-5" />
              </button>
            </div>
          ) : undefined
        }
      />
      
      <main className="max-w-lg mx-auto">
        {/* Team Header */}
        <div className="p-4">
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl bg-primary/10 flex items-center justify-center">
                  {team.logo ? (
                    <img src={team.logo} alt="" className="w-10 h-10 object-contain" />
                  ) : (
                    <Users className="h-8 w-8 text-primary" />
                  )}
                </div>
                <div>
                  <h2 className="text-xl font-bold">{team.name}</h2>
                  <p className="text-muted-foreground">{team.shortName}</p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-primary/10">
                <div className="text-center">
                  <p className="text-2xl font-bold">{players?.length || 0}</p>
                  <p className="text-xs text-muted-foreground">Players</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold">
                    {players?.find(p => p.id === team.captainId)?.name?.split(' ')[0] || '-'}
                  </p>
                  <p className="text-xs text-muted-foreground">Captain</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Squad */}
        <div className="px-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold">Squad</h3>
            {canEdit && (
              <Dialog open={isAddingPlayer} onOpenChange={setIsAddingPlayer}>
                <DialogTrigger asChild>
                  <Button size="sm" variant="outline">
                    <Plus className="h-4 w-4 mr-1" />
                    Add Player
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Player</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleAddPlayer} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="playerName">Player Name</Label>
                      <Input
                        id="playerName"
                        placeholder="e.g., Virat Kohli"
                        value={playerForm.name}
                        onChange={(e) => setPlayerForm({ ...playerForm, name: e.target.value })}
                        required
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label>Role</Label>
                      <Select 
                        value={playerForm.role} 
                        onValueChange={(v) => setPlayerForm({ ...playerForm, role: v as Player['role'] })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="batsman">Batsman</SelectItem>
                          <SelectItem value="bowler">Bowler</SelectItem>
                          <SelectItem value="all_rounder">All-Rounder</SelectItem>
                          <SelectItem value="wicketkeeper">Wicketkeeper</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Batting Style</Label>
                        <Select 
                          value={playerForm.battingStyle} 
                          onValueChange={(v) => setPlayerForm({ ...playerForm, battingStyle: v as Player['battingStyle'] })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="right_handed">Right Handed</SelectItem>
                            <SelectItem value="left_handed">Left Handed</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div className="space-y-2">
                        <Label>Jersey #</Label>
                        <Input
                          type="number"
                          placeholder="18"
                          value={playerForm.jerseyNumber}
                          onChange={(e) => setPlayerForm({ ...playerForm, jerseyNumber: e.target.value })}
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label>Bowling Style</Label>
                      <Select 
                        value={playerForm.bowlingStyle} 
                        onValueChange={(v) => setPlayerForm({ ...playerForm, bowlingStyle: v as Player['bowlingStyle'] })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">None</SelectItem>
                          <SelectItem value="right_arm_fast">Right Arm Fast</SelectItem>
                          <SelectItem value="right_arm_medium">Right Arm Medium</SelectItem>
                          <SelectItem value="right_arm_off_spin">Right Arm Off Spin</SelectItem>
                          <SelectItem value="right_arm_leg_spin">Right Arm Leg Spin</SelectItem>
                          <SelectItem value="left_arm_fast">Left Arm Fast</SelectItem>
                          <SelectItem value="left_arm_medium">Left Arm Medium</SelectItem>
                          <SelectItem value="left_arm_orthodox">Left Arm Orthodox</SelectItem>
                          <SelectItem value="left_arm_chinaman">Left Arm Chinaman</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <Button type="submit" className="w-full">Add Player</Button>
                  </form>
                </DialogContent>
              </Dialog>
            )}
          </div>
          
          {players && players.length > 0 ? (
            <div className="space-y-2">
              {players.map((player) => (
                <Card key={player.id} className="bg-card">
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
                          {player.jerseyNumber ? (
                            <span className="text-sm font-bold">{player.jerseyNumber}</span>
                          ) : (
                            <User className="h-5 w-5 text-muted-foreground" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-medium">{player.name}</p>
                            {player.id === team.captainId && (
                              <Star className="h-3 w-3 text-amber-500 fill-amber-500" />
                            )}
                            {player.id === team.wicketkeeperId && (
                              <Shield className="h-3 w-3 text-blue-500" />
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary" className={roleColors[player.role]}>
                              {player.role.replace('_', ' ')}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {player.battingStyle === 'right_handed' ? 'RHB' : 'LHB'}
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      {canEdit && (
                        <div className="flex items-center gap-1">
                          <Button 
                            size="icon" 
                            variant="ghost" 
                            className="h-8 w-8"
                            onClick={() => handleSetCaptain(player.id)}
                            title="Set as Captain"
                          >
                            <Star className={`h-4 w-4 ${player.id === team.captainId ? 'text-amber-500 fill-amber-500' : ''}`} />
                          </Button>
                          <Button 
                            size="icon" 
                            variant="ghost" 
                            className="h-8 w-8"
                            onClick={() => handleSetWicketkeeper(player.id)}
                            title="Set as Wicketkeeper"
                          >
                            <Shield className={`h-4 w-4 ${player.id === team.wicketkeeperId ? 'text-blue-500' : ''}`} />
                          </Button>
                          <Button 
                            size="icon" 
                            variant="ghost" 
                            className="h-8 w-8 text-destructive"
                            onClick={() => handleDeletePlayer(player.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="bg-card">
              <CardContent className="p-8 text-center">
                <User className="h-12 w-12 mx-auto mb-3 text-muted-foreground" />
                <h3 className="font-semibold mb-1">No players yet</h3>
                <p className="text-sm text-muted-foreground">
                  Add players to build your squad
                </p>
                {canEdit && (
                  <Button className="mt-4" onClick={() => setIsAddingPlayer(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Player
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
