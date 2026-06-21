'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { v4 as uuid } from 'uuid';
import { db, type Team } from '@/lib/db';
import { TopHeader } from '@/components/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

function NewTeamContent() {
  const router = useRouter();
  const [tournamentId, setTournamentId] = useState('');
  
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    shortName: '',
  });

  useEffect(() => {
    setTournamentId(new URLSearchParams(window.location.search).get('tournamentId') || '');
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const team: Team = {
        id: uuid(),
        name: formData.name,
        shortName: formData.shortName.toUpperCase(),
        tournamentId: tournamentId || undefined,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      
      await db.teams.add(team);
      
      if (tournamentId) {
        router.push(`/tournaments/${tournamentId}`);
      } else {
        router.push(`/teams/${team.id}`);
      }
    } catch (error) {
      console.error('Failed to create team:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <TopHeader title="New Team" showBack />
      
      <main className="max-w-lg mx-auto p-4 pb-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Team Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Team Name</Label>
                <Input
                  id="name"
                  placeholder="e.g., Mumbai Indians"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="shortName">Short Name (3-4 letters)</Label>
                <Input
                  id="shortName"
                  placeholder="e.g., MI"
                  maxLength={4}
                  value={formData.shortName}
                  onChange={(e) => setFormData({ ...formData, shortName: e.target.value })}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Used in scoreboards and match displays
                </p>
              </div>
            </CardContent>
          </Card>
          
          <Button type="submit" className="w-full h-12" size="lg" disabled={isLoading}>
            {isLoading ? 'Creating...' : 'Create Team'}
          </Button>
        </form>
      </main>
    </div>
  );
}

export default function NewTeamPage() {
  return <NewTeamContent />;
}
