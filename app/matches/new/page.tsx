'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { v4 as uuid } from 'uuid';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Match, type Tournament, type User } from '@/lib/db';
import { useApp } from '@/lib/context';
import { TopHeader } from '@/components/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

function getTodayInputValue() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function getCurrentTimeInputValue() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function NewMatchContent() {
  const router = useRouter();
  const { currentUser, settings } = useApp();
  
  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState(1);
  
  const tournaments = useLiveQuery(() => db.tournaments.toArray());
  const teams = useLiveQuery(() => db.teams.toArray());
  
  const [formData, setFormData] = useState({
    tournamentId: '',
    teamAId: '',
    teamBId: '',
    venue: '',
    matchDate: getTodayInputValue(),
    matchTime: getCurrentTimeInputValue(),
    format: 'T20' as Match['format'],
    totalOvers: settings?.defaultOvers || 20,
    powerplayOvers: settings?.defaultPowerplay || 6,
    ballType: 'white' as Match['ballType'],
    pitchType: 'balanced' as Match['pitchType'],
    umpire1: '',
    umpire2: '',
  });

  useEffect(() => {
    const tournamentId = new URLSearchParams(window.location.search).get('tournamentId') || '';
    if (tournamentId) {
      setFormData((prev) => ({ ...prev, tournamentId }));
    }
  }, []);

  useEffect(() => {
    if (settings) {
      setFormData(prev => ({
        ...prev,
        totalOvers: settings.defaultOvers,
        powerplayOvers: settings.defaultPowerplay,
      }));
    }
  }, [settings]);

  const handleFormatChange = (format: Match['format']) => {
    const oversMap: Record<Match['format'], number> = {
      T20: 20,
      ODI: 50,
      Test: 90,
      'The Hundred': 100,
      T10: 10,
      Custom: formData.totalOvers,
    };
    
    const powerplayMap: Record<Match['format'], number> = {
      T20: 6,
      ODI: 10,
      Test: 0,
      'The Hundred': 25,
      T10: 2,
      Custom: formData.powerplayOvers,
    };
    
    setFormData({
      ...formData,
      format,
      totalOvers: oversMap[format],
      powerplayOvers: powerplayMap[format],
    });
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    
    try {
      let scorer: User | null = currentUser;
      if (!scorer) {
        scorer = await db.users.get('default-scorer') ?? null;
      }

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

      const matchDateTime = new Date(`${formData.matchDate}T${formData.matchTime}`);
      
      const match: Match = {
        id: uuid(),
        tournamentId: formData.tournamentId || undefined,
        teamAId: formData.teamAId,
        teamBId: formData.teamBId,
        venue: formData.venue,
        matchDate: matchDateTime,
        format: formData.format,
        totalOvers: formData.totalOvers,
        powerplayOvers: formData.powerplayOvers,
        ballType: formData.ballType,
        pitchType: formData.pitchType,
        umpire1: formData.umpire1 || undefined,
        umpire2: formData.umpire2 || undefined,
        scorerId: scorer.id,
        status: 'upcoming',
        currentInningsNumber: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      
      await db.matches.add(match);
      router.push(`/matches/${match.id}`);
    } catch (error) {
      console.error('Failed to create match:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const selectedTeamA = teams?.find(t => t.id === formData.teamAId);
  const selectedTeamB = teams?.find(t => t.id === formData.teamBId);

  const canProceedStep1 = Boolean(
    formData.teamAId &&
    formData.teamBId &&
    formData.teamAId !== formData.teamBId &&
    formData.venue.trim() &&
    formData.matchDate &&
    formData.matchTime
  );
  const canProceedStep2 = formData.format && formData.totalOvers > 0;

  const step1MissingItems = [
    !formData.teamAId ? 'select Team A' : '',
    !formData.teamBId ? 'select Team B' : '',
    formData.teamAId && formData.teamBId && formData.teamAId === formData.teamBId ? 'choose two different teams' : '',
    !formData.venue.trim() ? 'enter venue' : '',
    !formData.matchDate ? 'select date' : '',
    !formData.matchTime ? 'select time' : '',
  ].filter(Boolean);

  const selectTeam = (slot: 'A' | 'B', teamId: string) => {
    setFormData((prev) => {
      if (slot === 'A') {
        return {
          ...prev,
          teamAId: teamId,
          teamBId: prev.teamBId === teamId ? '' : prev.teamBId,
        };
      }

      return {
        ...prev,
        teamBId: teamId,
        teamAId: prev.teamAId === teamId ? '' : prev.teamAId,
      };
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <TopHeader title="New Match" showBack />
      
      <main className="max-w-lg mx-auto p-4 pb-8">
        {/* Progress Indicator */}
        <div className="flex items-center justify-center gap-2 mb-6">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`w-3 h-3 rounded-full transition-colors ${
                s <= step ? 'bg-primary' : 'bg-muted'
              }`}
            />
          ))}
        </div>

        {teams && teams.length < 2 && (
          <Card className="mb-6">
            <CardContent className="p-6 text-center space-y-3">
              <CardTitle className="text-lg">Create teams first</CardTitle>
              <p className="text-sm text-muted-foreground">
                A match needs two teams. Create teams, open each team, then add players before starting the toss.
              </p>
              <Button className="w-full" asChild>
                <Link href="/teams/new">Create Team</Link>
              </Button>
            </CardContent>
          </Card>
        )}
        
        {step === 1 && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Select Teams</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {tournaments && tournaments.length > 0 && (
                  <div className="space-y-2">
                    <Label>Tournament (Optional)</Label>
                    <Select 
                      value={formData.tournamentId || 'none'} 
                      onValueChange={(v) => setFormData({ ...formData, tournamentId: v === 'none' ? '' : v })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select tournament" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No tournament</SelectItem>
                        {tournaments.map((t) => (
                          <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                
                <div className="space-y-3">
                  <Label>Tap a team for Team A</Label>
                  <div className="grid gap-2">
                    {teams?.map((team) => {
                      const isSelected = formData.teamAId === team.id;
                      const isUsedByOtherSide = formData.teamBId === team.id;

                      return (
                        <button
                          key={team.id}
                          type="button"
                          disabled={isUsedByOtherSide}
                          onClick={() => selectTeam('A', team.id)}
                          className={`flex min-h-12 items-center justify-between rounded-lg border px-3 text-left transition-colors ${
                            isSelected
                              ? 'border-primary bg-primary/15 text-foreground'
                              : 'border-border bg-background hover:bg-secondary'
                          } ${isUsedByOtherSide ? 'opacity-45' : ''}`}
                        >
                          <span>
                            <span className="block font-medium">{team.name}</span>
                            <span className="text-xs text-muted-foreground">{team.shortName}</span>
                          </span>
                          {isSelected && <CheckCircle2 className="h-5 w-5 text-primary" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-lg border border-border bg-secondary/40 p-3 text-center text-sm">
                  <span className="font-semibold">{selectedTeamA?.shortName || 'Team A'}</span>
                  <span className="px-3 text-muted-foreground">vs</span>
                  <span className="font-semibold">{selectedTeamB?.shortName || 'Team B'}</span>
                </div>

                <div className="space-y-3">
                  <Label>Tap a team for Team B</Label>
                  <div className="grid gap-2">
                    {teams?.map((team) => {
                      const isSelected = formData.teamBId === team.id;
                      const isUsedByOtherSide = formData.teamAId === team.id;

                      return (
                        <button
                          key={team.id}
                          type="button"
                          disabled={isUsedByOtherSide}
                          onClick={() => selectTeam('B', team.id)}
                          className={`flex min-h-12 items-center justify-between rounded-lg border px-3 text-left transition-colors ${
                            isSelected
                              ? 'border-primary bg-primary/15 text-foreground'
                              : 'border-border bg-background hover:bg-secondary'
                          } ${isUsedByOtherSide ? 'opacity-45' : ''}`}
                        >
                          <span>
                            <span className="block font-medium">{team.name}</span>
                            <span className="text-xs text-muted-foreground">{team.shortName}</span>
                          </span>
                          {isSelected && <CheckCircle2 className="h-5 w-5 text-primary" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Match Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="venue">Venue</Label>
                  <Input
                    id="venue"
                    placeholder="e.g., Wankhede Stadium"
                    value={formData.venue}
                    onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                    required
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="matchDate">Date</Label>
                    <Input
                      id="matchDate"
                      type="date"
                      value={formData.matchDate}
                      onChange={(e) => setFormData({ ...formData, matchDate: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="matchTime">Time</Label>
                    <Input
                      id="matchTime"
                      type="time"
                      value={formData.matchTime}
                      onChange={(e) => setFormData({ ...formData, matchTime: e.target.value })}
                      required
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {!canProceedStep1 && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>To continue, {step1MissingItems.join(', ')}.</span>
              </div>
            )}
            
            <Button 
              className="w-full h-12" 
              size="lg" 
              disabled={!canProceedStep1}
              onClick={() => setStep(2)}
            >
              {canProceedStep1 ? 'Continue' : 'Complete match details'}
            </Button>
          </div>
        )}
        
        {step === 2 && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Match Format</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Format</Label>
                  <Select 
                    value={formData.format} 
                    onValueChange={(v) => handleFormatChange(v as Match['format'])}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="T20">T20 (20 overs)</SelectItem>
                      <SelectItem value="ODI">ODI (50 overs)</SelectItem>
                      <SelectItem value="Test">Test</SelectItem>
                      <SelectItem value="The Hundred">The Hundred (100 balls)</SelectItem>
                      <SelectItem value="T10">T10 (10 overs)</SelectItem>
                      <SelectItem value="Custom">Custom</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="totalOvers">Overs</Label>
                    <Input
                      id="totalOvers"
                      type="number"
                      min="1"
                      value={formData.totalOvers}
                      onChange={(e) => setFormData({ ...formData, totalOvers: parseInt(e.target.value) || 20 })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="powerplayOvers">Powerplay</Label>
                    <Input
                      id="powerplayOvers"
                      type="number"
                      min="0"
                      value={formData.powerplayOvers}
                      onChange={(e) => setFormData({ ...formData, powerplayOvers: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Conditions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Ball Type</Label>
                    <Select 
                      value={formData.ballType} 
                      onValueChange={(v) => setFormData({ ...formData, ballType: v as Match['ballType'] })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="white">White</SelectItem>
                        <SelectItem value="red">Red</SelectItem>
                        <SelectItem value="pink">Pink</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Pitch Type</Label>
                    <Select 
                      value={formData.pitchType} 
                      onValueChange={(v) => setFormData({ ...formData, pitchType: v as Match['pitchType'] })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="batting">Batting</SelectItem>
                        <SelectItem value="bowling">Bowling</SelectItem>
                        <SelectItem value="balanced">Balanced</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <div className="flex gap-3">
              <Button 
                variant="outline"
                className="flex-1 h-12" 
                size="lg" 
                onClick={() => setStep(1)}
              >
                Back
              </Button>
              <Button 
                className="flex-1 h-12" 
                size="lg" 
                disabled={!canProceedStep2}
                onClick={() => setStep(3)}
              >
                Continue
              </Button>
            </div>
          </div>
        )}
        
        {step === 3 && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Officials (Optional)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="umpire1">Umpire 1</Label>
                  <Input
                    id="umpire1"
                    placeholder="Enter umpire name"
                    value={formData.umpire1}
                    onChange={(e) => setFormData({ ...formData, umpire1: e.target.value })}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="umpire2">Umpire 2</Label>
                  <Input
                    id="umpire2"
                    placeholder="Enter umpire name"
                    value={formData.umpire2}
                    onChange={(e) => setFormData({ ...formData, umpire2: e.target.value })}
                  />
                </div>
              </CardContent>
            </Card>
            
            {/* Summary */}
            <Card className="bg-primary/5 border-primary/20">
              <CardHeader>
                <CardTitle className="text-lg">Match Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Teams</span>
                  <span className="font-medium">{selectedTeamA?.shortName} vs {selectedTeamB?.shortName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Venue</span>
                  <span className="font-medium">{formData.venue}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Date & Time</span>
                  <span className="font-medium">
                    {formData.matchDate} at {formData.matchTime}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Format</span>
                  <span className="font-medium">
                    {formData.format} ({formData.format === 'The Hundred' ? '100 balls' : `${formData.totalOvers} overs`})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Powerplay</span>
                  <span className="font-medium">{formData.powerplayOvers} overs</span>
                </div>
              </CardContent>
            </Card>
            
            <div className="flex gap-3">
              <Button 
                variant="outline"
                className="flex-1 h-12" 
                size="lg" 
                onClick={() => setStep(2)}
              >
                Back
              </Button>
              <Button 
                className="flex-1 h-12" 
                size="lg" 
                onClick={handleSubmit}
                disabled={isLoading}
              >
                {isLoading ? 'Creating...' : 'Create Match'}
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function NewMatchPage() {
  return <NewMatchContent />;
}
