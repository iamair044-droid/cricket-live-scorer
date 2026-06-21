'use client';

import { useState } from 'react';
import type { Ball, Player } from '@/lib/db';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface OverHistoryProps {
  balls: Ball[];
  battingPlayers: Map<string, Player>;
  bowlingPlayers: Map<string, Player>;
  totalBalls: number;
}

export function OverHistory({ balls, battingPlayers, bowlingPlayers, totalBalls }: OverHistoryProps) {
  const currentOverNumber = Math.floor(totalBalls / 6);
  const [expandedOvers, setExpandedOvers] = useState<Set<number>>(new Set([currentOverNumber]));
  const [selectedBall, setSelectedBall] = useState<Ball | null>(null);

  // Group balls by over
  const overMap = new Map<number, Ball[]>();
  const sortedBalls = [...balls].sort((a, b) => {
    if (a.overNumber !== b.overNumber) return a.overNumber - b.overNumber;
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });

  sortedBalls.forEach(ball => {
    const overs = overMap.get(ball.overNumber) || [];
    overs.push(ball);
    overMap.set(ball.overNumber, overs);
  });

  // Get unique over numbers and sort them in descending order (latest first)
  const overNumbers = Array.from(overMap.keys()).sort((a, b) => b - a);

  const toggleOver = (overNumber: number) => {
    const newSet = new Set(expandedOvers);
    if (newSet.has(overNumber)) {
      newSet.delete(overNumber);
    } else {
      newSet.add(overNumber);
    }
    setExpandedOvers(newSet);
  };

  const getBallColor = (ball: Ball): string => {
    if (ball.isWicket) return 'bg-destructive/20 text-destructive';
    if (ball.extras?.type === 'wide') return 'bg-amber-500/20 text-amber-600';
    if (ball.extras?.type === 'no_ball') return 'bg-red-500/20 text-red-600';
    if (ball.extras?.type === 'bye') return 'bg-blue-500/20 text-blue-600';
    if (ball.extras?.type === 'leg_bye') return 'bg-cyan-500/20 text-cyan-600';
    if (ball.runs === 4) return 'bg-blue-500/20 text-blue-600';
    if (ball.runs === 6) return 'bg-purple-500/20 text-purple-600';
    if (ball.runs === 0) return 'bg-muted text-muted-foreground';
    return 'bg-green-500/20 text-green-600';
  };

  const getBallLabel = (ball: Ball): string => {
    if (ball.isWicket) return 'W';
    if (ball.extras?.type) {
      const extraSymbols = {
        wide: 'Wd',
        no_ball: 'Nb',
        bye: 'B',
        leg_bye: 'Lb',
        penalty: 'P',
      };
      return `${ball.extras.runs}${extraSymbols[ball.extras.type]}`;
    }
    return String(ball.runs);
  };

  const getOverSummary = (overNumber: number): { runs: number; wickets: number } => {
    const overBalls = overMap.get(overNumber) || [];
    return {
      runs: overBalls.reduce((sum, b) => sum + b.totalRuns, 0),
      wickets: overBalls.filter(b => b.isWicket).length,
    };
  };

  const getBowlerName = (ball: Ball): string => {
    const bowler = bowlingPlayers.get(ball.bowlerId);
    return bowler?.name || 'Unknown';
  };

  const getBatsmanName = (ball: Ball): string => {
    const batsman = battingPlayers.get(ball.batsmanId);
    return batsman?.name || 'Unknown';
  };

  const getFielderName = (fielderId: string): string => {
    return battingPlayers.get(fielderId)?.name || bowlingPlayers.get(fielderId)?.name || 'Unknown';
  };

  if (overNumbers.length === 0) {
    return (
      <div className="p-4 text-center text-muted-foreground">
        <p>No balls bowled yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {overNumbers.map(overNumber => {
        const isExpanded = expandedOvers.has(overNumber);
        const summary = getOverSummary(overNumber);
        const overBalls = overMap.get(overNumber) || [];

        return (
          <div key={overNumber} className="border border-border rounded-lg overflow-hidden">
            {/* Over Header */}
            <button
              onClick={() => toggleOver(overNumber)}
              className="w-full flex items-center justify-between p-3 hover:bg-secondary/50 transition-colors"
            >
              <div className="flex items-center gap-3 flex-1">
                <span className="font-bold">Over {overNumber + 1}</span>
                <span className="text-xs text-muted-foreground">
                  {getBowlerName(overBalls[0])}
                </span>
                <div className="flex gap-2">
                  <Badge variant="outline" className="text-xs">
                    {overBalls.filter((ball) => ball.isLegal).length} legal
                  </Badge>
                  {summary.runs > 0 && (
                    <Badge variant="secondary" className="text-xs">
                      {summary.runs} runs
                    </Badge>
                  )}
                  {summary.wickets > 0 && (
                    <Badge variant="destructive" className="text-xs">
                      {summary.wickets} wicket{summary.wickets > 1 ? 's' : ''}
                    </Badge>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {isExpanded ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </div>
            </button>

            {/* Expanded Content */}
            {isExpanded && (
              <div className="border-t border-border p-3 bg-secondary/10">
                <div className="space-y-2">
                  {/* Ball Summary Bar */}
                  <div className="flex gap-1 flex-wrap">
                    {overBalls.map((ball, idx) => (
                      <button
                        key={`${ball.id}-${idx}`}
                        onClick={() => setSelectedBall(ball)}
                        className={cn(
                          'w-8 h-8 rounded flex items-center justify-center text-xs font-bold cursor-pointer',
                          'transition-all hover:scale-110 tap-target',
                          getBallColor(ball)
                        )}
                        title={`Ball ${idx + 1}`}
                      >
                        {getBallLabel(ball)}
                      </button>
                    ))}
                  </div>

                  {/* Detailed Balls List */}
                  <div className="mt-3 space-y-2 border-t border-border/50 pt-3">
                    {overBalls.map((ball, idx) => (
                      <div
                        key={`${ball.id}-detail-${idx}`}
                        onClick={() => setSelectedBall(ball)}
                        className={cn(
                          'p-2 rounded cursor-pointer transition-colors',
                          'hover:bg-secondary/50 border border-transparent',
                          'tap-target'
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="text-xs text-muted-foreground">
                              Ball {idx + 1}
                            </p>
                            <p className="text-sm font-medium truncate">
                              {getBatsmanName(ball)} vs {getBowlerName(ball)}
                            </p>
                            {ball.isWicket && ball.wicket && (
                              <p className="text-xs text-destructive font-semibold mt-1">
                                WICKET ({ball.wicket.type.replace(/_/g, ' ')})
                              </p>
                            )}
                            {ball.commentary && (
                              <p className="text-xs text-muted-foreground mt-1 italic">
                                {ball.commentary}
                              </p>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            <Badge
                              variant="secondary"
                              className={cn(getBallColor(ball))}
                            >
                              {getBallLabel(ball)}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {/* Ball Details Modal */}
      <Dialog open={!!selectedBall} onOpenChange={() => setSelectedBall(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Ball Details</DialogTitle>
          </DialogHeader>

          {selectedBall && (
            <div className="space-y-4">
              {/* Header Info */}
              <div className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
                <div>
                  <p className="text-sm text-muted-foreground">Over {selectedBall.overNumber + 1}</p>
                  <p className="text-lg font-bold">Ball {selectedBall.ballNumber}</p>
                </div>
                <Badge
                  variant="secondary"
                  className={cn('text-lg p-2 h-auto', getBallColor(selectedBall))}
                >
                  {getBallLabel(selectedBall)}
                </Badge>
              </div>

              {/* Players */}
              <div className="space-y-2">
                <div>
                  <p className="text-xs text-muted-foreground">Batsman</p>
                  <p className="font-medium">{getBatsmanName(selectedBall)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Bowler</p>
                  <p className="font-medium">{getBowlerName(selectedBall)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Non-Striker</p>
                  <p className="font-medium">
                    {battingPlayers.get(selectedBall.nonStrikerId)?.name || 'Unknown'}
                  </p>
                </div>
              </div>

              {/* Ball Result */}
              <div className="space-y-2 border-t border-border pt-3">
                <h4 className="font-semibold text-sm">Result</h4>
                {selectedBall.isWicket ? (
                  <div className="p-2 rounded bg-destructive/10 border border-destructive/20">
                    <p className="text-sm font-bold text-destructive">WICKET</p>
                    <p className="text-sm mt-1">
                      Type:{' '}
                      <span className="font-medium">
                        {selectedBall.wicket?.type.replace(/_/g, ' ') || 'Unknown'}
                      </span>
                    </p>
                    {selectedBall.wicket?.fielderId && (
                      <p className="text-sm">
                        Fielder:{' '}
                        <span className="font-medium">
                          {getFielderName(selectedBall.wicket.fielderId)}
                        </span>
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-1">
                    <p className="text-sm">
                      Runs:{' '}
                      <span className="font-bold text-lg">
                        {selectedBall.runs}
                      </span>
                    </p>
                    {selectedBall.extras?.type && (
                      <p className="text-sm">
                        Extra:{' '}
                        <span className="font-medium">
                          {selectedBall.extras.type.replace(/_/g, ' ')} (+
                          {selectedBall.extras.runs})
                        </span>
                      </p>
                    )}
                    <p className="text-sm">
                      Total Runs:{' '}
                      <span className="font-bold">
                        {selectedBall.totalRuns}
                      </span>
                    </p>
                  </div>
                )}
                {selectedBall.isFreeHit && (
                  <Badge className="bg-amber-500 text-white">Free Hit</Badge>
                )}
              </div>

              {/* Commentary */}
              {selectedBall.commentary && (
                <div className="p-2 rounded bg-secondary/50 text-sm italic">
                  {selectedBall.commentary}
                </div>
              )}

              {/* Close Button */}
              <Button
                variant="outline"
                className="w-full"
                onClick={() => setSelectedBall(null)}
              >
                Close
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
