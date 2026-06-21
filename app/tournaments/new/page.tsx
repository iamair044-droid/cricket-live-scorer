'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { v4 as uuid } from 'uuid';
import { db, type Tournament } from '@/lib/db';
import { useApp } from '@/lib/context';
import { TopHeader } from '@/components/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from 'lucide-react';

export default function NewTournamentPage() {
  const router = useRouter();
  const { currentUser } = useApp();
  const [isLoading, setIsLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    venue: '',
    startDate: '',
    endDate: '',
    format: 'T20' as Tournament['format'],
    customOvers: 20,
    numberOfTeams: 8,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    
    setIsLoading(true);
    
    try {
      const tournament: Tournament = {
        id: uuid(),
        name: formData.name,
        venue: formData.venue,
        startDate: new Date(formData.startDate),
        endDate: new Date(formData.endDate),
        format: formData.format,
        customOvers: formData.format === 'Custom' ? formData.customOvers : undefined,
        numberOfTeams: formData.numberOfTeams,
        status: 'upcoming',
        createdBy: currentUser.id,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      
      await db.tournaments.add(tournament);
      router.push(`/tournaments/${tournament.id}`);
    } catch (error) {
      console.error('Failed to create tournament:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatOvers: Record<Tournament['format'], number> = {
    T20: 20,
    ODI: 50,
    Test: 90,
    'The Hundred': 100,
    T10: 10,
    Custom: formData.customOvers,
  };

  return (
    <div className="min-h-screen bg-background">
      <TopHeader title="New Tournament" showBack />
      
      <main className="max-w-lg mx-auto p-4 pb-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Tournament Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Tournament Name</Label>
                <Input
                  id="name"
                  placeholder="e.g., Summer Cricket League 2024"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="venue">Venue</Label>
                <Input
                  id="venue"
                  placeholder="e.g., City Sports Ground"
                  value={formData.venue}
                  onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                  required
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="startDate">Start Date</Label>
                  <div className="relative">
                    <Input
                      id="startDate"
                      type="date"
                      value={formData.startDate}
                      onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="endDate">End Date</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    required
                  />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Format & Teams</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Match Format</Label>
                <Select 
                  value={formData.format} 
                  onValueChange={(v) => setFormData({ ...formData, format: v as Tournament['format'] })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="T20">T20 (20 overs)</SelectItem>
                    <SelectItem value="ODI">ODI (50 overs)</SelectItem>
                    <SelectItem value="Test">Test (90 overs/day)</SelectItem>
                    <SelectItem value="The Hundred">The Hundred (100 balls)</SelectItem>
                    <SelectItem value="T10">T10 (10 overs)</SelectItem>
                    <SelectItem value="Custom">Custom</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              {formData.format === 'Custom' && (
                <div className="space-y-2">
                  <Label htmlFor="customOvers">Overs per innings</Label>
                  <Input
                    id="customOvers"
                    type="number"
                    min="1"
                    max="100"
                    value={formData.customOvers}
                    onChange={(e) => setFormData({ ...formData, customOvers: parseInt(e.target.value) || 20 })}
                    required
                  />
                </div>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="numberOfTeams">Number of Teams</Label>
                <Select 
                  value={formData.numberOfTeams.toString()} 
                  onValueChange={(v) => setFormData({ ...formData, numberOfTeams: parseInt(v) })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[2, 4, 6, 8, 10, 12, 16].map((num) => (
                      <SelectItem key={num} value={num.toString()}>
                        {num} Teams
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="p-3 rounded-lg bg-secondary/50">
                <p className="text-sm text-muted-foreground">
                  <strong>{formatOvers[formData.format]}</strong> overs per innings with{' '}
                  <strong>{formData.numberOfTeams}</strong> teams participating
                </p>
              </div>
            </CardContent>
          </Card>
          
          <Button type="submit" className="w-full h-12" size="lg" disabled={isLoading}>
            {isLoading ? 'Creating...' : 'Create Tournament'}
          </Button>
        </form>
      </main>
    </div>
  );
}
