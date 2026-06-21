'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/db';
import { TopHeader } from '@/components/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function EditTeamPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const team = useLiveQuery(() => db.teams.get(id), [id]);
  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!team) return;
    setName(team.name);
    setShortName(team.shortName);
  }, [team]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!team || !name.trim() || !shortName.trim()) return;

    setIsSaving(true);
    await db.teams.update(id, {
      name: name.trim(),
      shortName: shortName.trim().toUpperCase(),
      updatedAt: new Date(),
    });
    setIsSaving(false);
    router.push(`/teams/${id}`);
  };

  return (
    <div className="min-h-screen bg-background">
      <TopHeader title="Edit Team" showBack />

      <main className="max-w-lg mx-auto p-4 pb-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Team Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="teamName">Team Name</Label>
                <Input
                  id="teamName"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="teamShortName">Short Name</Label>
                <Input
                  id="teamShortName"
                  value={shortName}
                  maxLength={4}
                  onChange={(event) => setShortName(event.target.value)}
                  required
                />
              </div>
            </CardContent>
          </Card>

          <Button type="submit" className="w-full h-12" disabled={isSaving || !team}>
            {isSaving ? 'Saving...' : 'Save Team'}
          </Button>
        </form>
      </main>
    </div>
  );
}
