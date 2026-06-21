'use client';

import { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/db';
import { TopHeader } from '@/components/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function TossPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  
  const [tossWinnerId, setTossWinnerId] = useState<string | null>(null);
  const [tossDecision, setTossDecision] = useState<'bat' | 'bowl' | null>(null);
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

  const handleProceed = async () => {
    if (!tossWinnerId || !tossDecision || !match) return;
    
    setIsLoading(true);
    
    try {
      await db.matches.update(id, {
        tossWinnerId,
        tossDecision,
        status: 'toss',
        updatedAt: new Date(),
      });
      
      router.push(`/matches/${id}/playing-xi`);
    } catch (error) {
      console.error('Failed to save toss:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (!match || !teamA || !teamB) {
    return (
      <div className="min-h-screen bg-background">
        <TopHeader title="Toss" showBack />
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  const tossWinner = tossWinnerId === teamA.id ? teamA : tossWinnerId === teamB.id ? teamB : null;

  return (
    <div className="min-h-screen bg-background pb-8">
      <TopHeader title="Toss" showBack />
      
      <main className="max-w-lg mx-auto p-4 space-y-6">
        {/* Toss Winner Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Who won the toss?</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <button
              onClick={() => setTossWinnerId(teamA.id)}
              className={cn(
                'w-full p-4 rounded-lg border-2 transition-all tap-target',
                'flex items-center gap-4',
                tossWinnerId === teamA.id
                  ? 'border-primary bg-primary/10'
                  : 'border-border hover:border-primary/50'
              )}
            >
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <span className="text-lg font-bold">{teamA.shortName?.substring(0, 2)}</span>
              </div>
              <div className="text-left">
                <p className="font-semibold">{teamA.name}</p>
                <p className="text-sm text-muted-foreground">{teamA.shortName}</p>
              </div>
            </button>
            
            <button
              onClick={() => setTossWinnerId(teamB.id)}
              className={cn(
                'w-full p-4 rounded-lg border-2 transition-all tap-target',
                'flex items-center gap-4',
                tossWinnerId === teamB.id
                  ? 'border-primary bg-primary/10'
                  : 'border-border hover:border-primary/50'
              )}
            >
              <div className="w-12 h-12 rounded-lg bg-accent/10 flex items-center justify-center">
                <span className="text-lg font-bold">{teamB.shortName?.substring(0, 2)}</span>
              </div>
              <div className="text-left">
                <p className="font-semibold">{teamB.name}</p>
                <p className="text-sm text-muted-foreground">{teamB.shortName}</p>
              </div>
            </button>
          </CardContent>
        </Card>
        
        {/* Toss Decision */}
        {tossWinnerId && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                {tossWinner?.shortName} elected to...
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => setTossDecision('bat')}
                  className={cn(
                    'p-6 rounded-lg border-2 transition-all tap-target',
                    'flex flex-col items-center gap-2',
                    tossDecision === 'bat'
                      ? 'border-primary bg-primary/10'
                      : 'border-border hover:border-primary/50'
                  )}
                >
                  <svg className="w-12 h-12 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M5 19L19 5M5 19l2-6M5 19l6-2" strokeLinecap="round" strokeLinejoin="round"/>
                    <circle cx="17" cy="7" r="3"/>
                  </svg>
                  <span className="font-semibold">Bat First</span>
                </button>
                
                <button
                  onClick={() => setTossDecision('bowl')}
                  className={cn(
                    'p-6 rounded-lg border-2 transition-all tap-target',
                    'flex flex-col items-center gap-2',
                    tossDecision === 'bowl'
                      ? 'border-primary bg-primary/10'
                      : 'border-border hover:border-primary/50'
                  )}
                >
                  <svg className="w-12 h-12 text-primary" viewBox="0 0 24 24" fill="currentColor">
                    <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="2"/>
                    <circle cx="12" cy="12" r="3"/>
                  </svg>
                  <span className="font-semibold">Bowl First</span>
                </button>
              </div>
            </CardContent>
          </Card>
        )}
        
        {/* Summary */}
        {tossWinnerId && tossDecision && (
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-4 text-center">
              <p className="text-lg">
                <strong>{tossWinner?.name}</strong> won the toss and elected to{' '}
                <strong>{tossDecision === 'bat' ? 'bat' : 'bowl'}</strong> first
              </p>
            </CardContent>
          </Card>
        )}
        
        <Button 
          className="w-full h-14" 
          size="lg" 
          disabled={!tossWinnerId || !tossDecision || isLoading}
          onClick={handleProceed}
        >
          {isLoading ? 'Saving...' : 'Select Playing XI'}
        </Button>
      </main>
    </div>
  );
}
