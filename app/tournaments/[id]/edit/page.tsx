'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Tournament } from '@/lib/db';
import { TopHeader } from '@/components/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

function dateInputValue(value?: Date) {
  if (!value) return '';
  return new Date(value).toISOString().slice(0, 10);
}

export default function EditTournamentPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const tournament = useLiveQuery(() => db.tournaments.get(id), [id]);
  const [formData, setFormData] = useState({
    name: '',
    venue: '',
    startDate: '',
    endDate: '',
    format: 'T20' as Tournament['format'],
    customOvers: 20,
    numberOfTeams: 8,
    status: 'upcoming' as Tournament['status'],
  });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!tournament) return;
    setFormData({
      name: tournament.name,
      venue: tournament.venue,
      startDate: dateInputValue(tournament.startDate),
      endDate: dateInputValue(tournament.endDate),
      format: tournament.format,
      customOvers: tournament.customOvers || 20,
      numberOfTeams: tournament.numberOfTeams,
      status: tournament.status,
    });
  }, [tournament]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!tournament) return;

    setIsSaving(true);
    await db.tournaments.update(id, {
      name: formData.name.trim(),
      venue: formData.venue.trim(),
      startDate: new Date(formData.startDate),
      endDate: new Date(formData.endDate),
      format: formData.format,
      customOvers: formData.format === 'Custom' ? formData.customOvers : undefined,
      numberOfTeams: formData.numberOfTeams,
      status: formData.status,
      updatedAt: new Date(),
    });
    setIsSaving(false);
    router.push(`/tournaments/${id}`);
  };

  return (
    <div className="min-h-screen bg-background">
      <TopHeader title="Edit Tournament" showBack />

      <main className="max-w-lg mx-auto p-4 pb-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Tournament Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Tournament Name</Label>
                <Input id="name" value={formData.name} onChange={(event) => setFormData({ ...formData, name: event.target.value })} required />
              </div>

              <div className="space-y-2">
                <Label htmlFor="venue">Venue</Label>
                <Input id="venue" value={formData.venue} onChange={(event) => setFormData({ ...formData, venue: event.target.value })} required />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="startDate">Start Date</Label>
                  <Input id="startDate" type="date" value={formData.startDate} onChange={(event) => setFormData({ ...formData, startDate: event.target.value })} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="endDate">End Date</Label>
                  <Input id="endDate" type="date" value={formData.endDate} onChange={(event) => setFormData({ ...formData, endDate: event.target.value })} required />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Format</Label>
                  <Select value={formData.format} onValueChange={(value) => setFormData({ ...formData, format: value as Tournament['format'] })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="T20">T20</SelectItem>
                      <SelectItem value="ODI">ODI</SelectItem>
                      <SelectItem value="Test">Test</SelectItem>
                      <SelectItem value="The Hundred">The Hundred</SelectItem>
                      <SelectItem value="T10">T10</SelectItem>
                      <SelectItem value="Custom">Custom</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value as Tournament['status'] })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="upcoming">Upcoming</SelectItem>
                      <SelectItem value="ongoing">Ongoing</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="numberOfTeams">Number of Teams</Label>
                <Input
                  id="numberOfTeams"
                  type="number"
                  min="2"
                  value={formData.numberOfTeams}
                  onChange={(event) => setFormData({ ...formData, numberOfTeams: parseInt(event.target.value) || 2 })}
                  required
                />
              </div>
            </CardContent>
          </Card>

          <Button type="submit" className="w-full h-12" disabled={isSaving || !tournament}>
            {isSaving ? 'Saving...' : 'Save Tournament'}
          </Button>
        </form>
      </main>
    </div>
  );
}
