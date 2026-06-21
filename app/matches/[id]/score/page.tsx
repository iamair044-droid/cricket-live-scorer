'use client';

import { use, useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useLiveQuery } from 'dexie-react-hooks';
import { v4 as uuid } from 'uuid';
import { 
  db, 
  type Ball, 
  type WicketType,
  type BattingScore,
  type BowlingScore,
  type Partnership,
  type Player,
  getMaxBallsForMatch,
  getOversFromBalls, 
  getRunRate, 
  getRequiredRunRate,
  getStrikeRate,
  getEconomy,
  generateCommentary
} from '@/lib/db';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { OverHistory } from '@/components/over-history';
import { cn } from '@/lib/utils';
import { 
  RotateCcw, 
  Settings, 
  ChevronRight,
  AlertCircle,
  User,
  ArrowLeft,
  Eye
} from 'lucide-react';

export default function LiveScoringPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  
  // State for scoring
  const [pendingRuns, setPendingRuns] = useState<number | null>(null);
  const [pendingExtras, setPendingExtras] = useState<{ type: 'wide' | 'no_ball' | 'bye' | 'leg_bye'; runs: number } | null>(null);
  const [showWicketModal, setShowWicketModal] = useState(false);
  const [showBatsmanModal, setShowBatsmanModal] = useState(false);
  const [showBowlerModal, setShowBowlerModal] = useState(false);
  const [showExtrasModal, setShowExtrasModal] = useState(false);
  const [extraType, setExtraType] = useState<'wide' | 'no_ball' | 'bye' | 'leg_bye' | null>(null);
  const [wicketData, setWicketData] = useState<{
    type: WicketType;
    dismissedPlayerId: string;
    fielderId?: string;
    bowlerCredit: boolean;
  } | null>(null);
  const [isFreeHit, setIsFreeHit] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Data queries
  const match = useLiveQuery(() => db.matches.get(id), [id]);
  const innings = useLiveQuery(() => 
    match ? db.innings.where('matchId').equals(id).and(i => i.inningsNumber === match.currentInningsNumber).first() : undefined,
    [match?.currentInningsNumber, id]
  );
  const battingTeam = useLiveQuery(() => {
    if (!innings?.battingTeamId) return undefined;
    return db.teams.get(innings.battingTeamId);
  }, [innings?.battingTeamId]);
  const bowlingTeam = useLiveQuery(() => {
    if (!innings?.bowlingTeamId) return undefined;
    return db.teams.get(innings.bowlingTeamId);
  }, [innings?.bowlingTeamId]);
  
  const playingXI = useLiveQuery(() => db.playingXI.where('matchId').equals(id).toArray(), [id]);
  const battingPlayers = useLiveQuery(async () => {
    if (!innings || !playingXI) return [];
    const battingXI = playingXI.filter(p => p.teamId === innings.battingTeamId && p.isPlaying);
    const players = await Promise.all(battingXI.map(xi => db.players.get(xi.playerId)));
    return players.filter(Boolean) as Player[];
  }, [innings?.battingTeamId, playingXI]);
  
  const bowlingPlayers = useLiveQuery(async () => {
    if (!innings || !playingXI) return [];
    const bowlingXI = playingXI.filter(p => p.teamId === innings.bowlingTeamId && p.isPlaying);
    const players = await Promise.all(bowlingXI.map(xi => db.players.get(xi.playerId)));
    return players.filter(Boolean) as Player[];
  }, [innings?.bowlingTeamId, playingXI]);
  
  const battingScores = useLiveQuery(() => 
    innings ? db.battingScores.where('inningsId').equals(innings.id).toArray() : [],
    [innings?.id]
  );
  
  const bowlingScores = useLiveQuery(() => 
    innings ? db.bowlingScores.where('inningsId').equals(innings.id).toArray() : [],
    [innings?.id]
  );
  
  const recentBalls = useLiveQuery(() =>
    innings ? db.balls.where('inningsId').equals(innings.id).reverse().limit(36).toArray() : [],
    [innings?.id]
  );

  const inningsBalls = useLiveQuery(async () => {
    if (!innings) return [];
    const balls = await db.balls.where('inningsId').equals(innings.id).toArray();
    return balls.sort((a, b) => {
      const createdDiff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      if (createdDiff !== 0) return createdDiff;
      return a.id.localeCompare(b.id);
    });
  }, [innings?.id]);
  
  const currentPartnership = useLiveQuery(() =>
    innings ? db.partnerships.where('inningsId').equals(innings.id).and(p => p.isActive).first() : undefined,
    [innings?.id]
  );
  
  // Get current batsmen and bowler
  const striker = battingScores?.find(bs => bs.playerId === innings?.currentStrikerId);
  const nonStriker = battingScores?.find(bs => bs.playerId === innings?.currentNonStrikerId);
  const currentBowler = bowlingScores?.find(bs => bs.playerId === innings?.currentBowlerId);
  
  const strikerPlayer = battingPlayers?.find(p => p.id === innings?.currentStrikerId);
  const nonStrikerPlayer = battingPlayers?.find(p => p.id === innings?.currentNonStrikerId);
  const bowlerPlayer = bowlingPlayers?.find(p => p.id === innings?.currentBowlerId);

  const battingPlayerMap = useMemo(() => {
    return new Map((battingPlayers || []).map((player) => [player.id, player]));
  }, [battingPlayers]);

  const bowlingPlayerMap = useMemo(() => {
    return new Map((bowlingPlayers || []).map((player) => [player.id, player]));
  }, [bowlingPlayers]);

  // Calculate current over balls
  const currentOverBalls = recentBalls?.filter(b => {
    const currentOver = Math.floor((innings?.totalBalls || 0) / 6);
    return b.overNumber === currentOver;
  }) || [];

  // Get last 6 legal balls for display
  const thisOverDisplay = currentOverBalls.slice(0, 6);
  
  // Check if we need to select batsmen/bowler
  useEffect(() => {
    if (innings && battingScores && bowlingScores && !isProcessing) {
      if (!innings.currentStrikerId || !innings.currentNonStrikerId) {
        setShowBatsmanModal(true);
      } else if (!innings.currentBowlerId) {
        setShowBowlerModal(true);
      }
    }
  }, [innings, battingScores, bowlingScores, isProcessing]);

  // Handle run scoring
  const handleRun = async (runs: number) => {
    if (!innings || !striker || !nonStriker || !currentBowler || isProcessing) return;
    
    setIsProcessing(true);
    
    try {
      const overNumber = Math.floor(innings.totalBalls / 6);
      const ballNumber = (innings.totalBalls % 6) + 1;
      
      // Create ball record
      const ball: Ball = {
        id: uuid(),
        inningsId: innings.id,
        overNumber,
        ballNumber,
        batsmanId: innings.currentStrikerId!,
        bowlerId: innings.currentBowlerId!,
        nonStrikerId: innings.currentNonStrikerId!,
        runs,
        extras: { runs: 0 },
        isWicket: false,
        isFreeHit,
        isLegal: true,
        totalRuns: runs,
        commentary: generateCommentary(overNumber, ballNumber, bowlerPlayer?.name || '', strikerPlayer?.name || '', runs),
        createdAt: new Date(),
      };
      
      await db.balls.add(ball);
      
      // Update batting score
      await db.battingScores.update(striker.id, {
        runs: striker.runs + runs,
        balls: striker.balls + 1,
        fours: runs === 4 ? striker.fours + 1 : striker.fours,
        sixes: runs === 6 ? striker.sixes + 1 : striker.sixes,
        strikeRate: getStrikeRate(striker.runs + runs, striker.balls + 1),
      });
      
      // Update bowling score
      await db.bowlingScores.update(currentBowler.id, {
        balls: currentBowler.balls + 1,
        overs: (currentBowler.balls + 1) / 6,
        runs: currentBowler.runs + runs,
        economy: getEconomy(currentBowler.runs + runs, currentBowler.balls + 1),
        dotBalls: runs === 0 ? currentBowler.dotBalls + 1 : currentBowler.dotBalls,
      });
      
      // Update partnership
      if (currentPartnership) {
        await db.partnerships.update(currentPartnership.id, {
          runs: currentPartnership.runs + runs,
          balls: currentPartnership.balls + 1,
        });
      }
      
      // Update innings
      const newTotalBalls = innings.totalBalls + 1;
      const shouldRotateStrike = runs % 2 === 1;
      const isEndOfOver = newTotalBalls % 6 === 0;
      
      let newStrikerId = innings.currentStrikerId;
      let newNonStrikerId = innings.currentNonStrikerId;
      
      if (shouldRotateStrike) {
        newStrikerId = innings.currentNonStrikerId;
        newNonStrikerId = innings.currentStrikerId;
      }
      
      const maxBalls = getMaxBallsForMatch(match!);
      const newTotalRuns = innings.totalRuns + runs;
      const isTargetReached = Boolean(innings.target && newTotalRuns >= innings.target);
      const isInningsComplete = newTotalBalls >= maxBalls || innings.totalWickets >= 10 || isTargetReached;
      
      await db.innings.update(innings.id, {
        totalRuns: newTotalRuns,
        totalBalls: newTotalBalls,
        currentStrikerId: isEndOfOver ? newNonStrikerId : newStrikerId,
        currentNonStrikerId: isEndOfOver ? newStrikerId : newNonStrikerId,
        currentBowlerId: isEndOfOver ? undefined : innings.currentBowlerId,
        isCompleted: isInningsComplete,
        updatedAt: new Date(),
      });
      
      setIsFreeHit(false);
      
      // Check for end of over
      if (isEndOfOver && !isInningsComplete) {
        setShowBowlerModal(true);
      }
      
      // Check for innings complete
      if (isInningsComplete) {
        await handleInningsComplete({
          ...innings,
          totalRuns: newTotalRuns,
          totalBalls: newTotalBalls,
          isCompleted: true,
        });
      }
    } catch (error) {
      console.error('Error recording ball:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle extras
  const handleExtras = async (type: 'wide' | 'no_ball' | 'bye' | 'leg_bye', extraRuns: number, batRuns: number = 0) => {
    if (!innings || !striker || !currentBowler || isProcessing) return;
    
    setIsProcessing(true);
    
    try {
      const overNumber = Math.floor(innings.totalBalls / 6);
      const ballNumber = (innings.totalBalls % 6) + 1;
      const isLegal = type !== 'wide' && type !== 'no_ball';
      const totalRunsFromBall = extraRuns + batRuns;
      const battingRuns = type === 'no_ball' ? batRuns : 0;
      const bowlerChargedRuns =
        type === 'wide' || type === 'no_ball' ? totalRunsFromBall : batRuns;
      
      // Create ball record
      const ball: Ball = {
        id: uuid(),
        inningsId: innings.id,
        overNumber,
        ballNumber: isLegal ? ballNumber : ballNumber,
        batsmanId: innings.currentStrikerId!,
        bowlerId: innings.currentBowlerId!,
        nonStrikerId: innings.currentNonStrikerId!,
        runs: batRuns,
        extras: { type, runs: extraRuns },
        isWicket: false,
        isFreeHit,
        isLegal,
        totalRuns: totalRunsFromBall,
        commentary: generateCommentary(overNumber, ballNumber, bowlerPlayer?.name || '', strikerPlayer?.name || '', batRuns, { type, runs: extraRuns }),
        createdAt: new Date(),
      };
      
      await db.balls.add(ball);
      
      if (isLegal || battingRuns > 0) {
        const newBatterRuns = striker.runs + battingRuns;
        const newBatterBalls = striker.balls + (isLegal ? 1 : 0);
        await db.battingScores.update(striker.id, {
          runs: newBatterRuns,
          balls: newBatterBalls,
          fours: battingRuns === 4 ? striker.fours + 1 : striker.fours,
          sixes: battingRuns === 6 ? striker.sixes + 1 : striker.sixes,
          strikeRate: getStrikeRate(newBatterRuns, newBatterBalls),
        });
      }
      
      // Update bowling score
      const newBowlerBalls = isLegal ? currentBowler.balls + 1 : currentBowler.balls;
      await db.bowlingScores.update(currentBowler.id, {
        balls: newBowlerBalls,
        overs: newBowlerBalls / 6,
        runs: currentBowler.runs + bowlerChargedRuns,
        wides: type === 'wide' ? currentBowler.wides + extraRuns : currentBowler.wides,
        noBalls: type === 'no_ball' ? currentBowler.noBalls + 1 : currentBowler.noBalls,
        economy: getEconomy(currentBowler.runs + bowlerChargedRuns, newBowlerBalls),
      });
      
      // Update extras in innings
      const newExtras = { ...innings.extras };
      if (type === 'wide') newExtras.wides += extraRuns;
      if (type === 'no_ball') newExtras.noBalls += extraRuns;
      if (type === 'bye') newExtras.byes += extraRuns;
      if (type === 'leg_bye') newExtras.legByes += extraRuns;
      
      // Update innings
      const newTotalBalls = isLegal ? innings.totalBalls + 1 : innings.totalBalls;
      const newTotalRuns = innings.totalRuns + totalRunsFromBall;
      const shouldRotateStrike = totalRunsFromBall % 2 === 1;
      const isEndOfOver = newTotalBalls % 6 === 0 && isLegal;
      const maxBalls = getMaxBallsForMatch(match!);
      const isTargetReached = Boolean(innings.target && newTotalRuns >= innings.target);
      const isInningsComplete = newTotalBalls >= maxBalls || innings.totalWickets >= 10 || isTargetReached;
      
      let newStrikerId = innings.currentStrikerId;
      let newNonStrikerId = innings.currentNonStrikerId;
      
      if (shouldRotateStrike) {
        newStrikerId = innings.currentNonStrikerId;
        newNonStrikerId = innings.currentStrikerId;
      }
      
      await db.innings.update(innings.id, {
        totalRuns: newTotalRuns,
        totalBalls: newTotalBalls,
        extras: newExtras,
        currentStrikerId: isEndOfOver ? newNonStrikerId : newStrikerId,
        currentNonStrikerId: isEndOfOver ? newStrikerId : newNonStrikerId,
        currentBowlerId: isEndOfOver ? undefined : innings.currentBowlerId,
        isCompleted: isInningsComplete,
        updatedAt: new Date(),
      });
      
      // Set free hit for no ball
      if (type === 'no_ball') {
        setIsFreeHit(true);
      } else {
        setIsFreeHit(false);
      }
      
      // Check for end of over
      if (isEndOfOver && !isInningsComplete) {
        setShowBowlerModal(true);
      }

      if (isInningsComplete) {
        await handleInningsComplete({
          ...innings,
          totalRuns: newTotalRuns,
          totalBalls: newTotalBalls,
          extras: newExtras,
          isCompleted: true,
        });
      }
      
      setShowExtrasModal(false);
      setExtraType(null);
    } catch (error) {
      console.error('Error recording extras:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle wicket
  const handleWicket = async (
    type: WicketType,
    dismissedPlayerId: string,
    fielderId?: string,
    bowlerCredit: boolean = true
  ) => {
    if (!innings || !striker || !currentBowler || isProcessing) return;
    
    setIsProcessing(true);
    
    try {
      const overNumber = Math.floor(innings.totalBalls / 6);
      const ballNumber = (innings.totalBalls % 6) + 1;
      const dismissedPlayer = battingPlayers?.find(p => p.id === dismissedPlayerId);
      
      // Create ball record
      const ball: Ball = {
        id: uuid(),
        inningsId: innings.id,
        overNumber,
        ballNumber,
        batsmanId: innings.currentStrikerId!,
        bowlerId: innings.currentBowlerId!,
        nonStrikerId: innings.currentNonStrikerId!,
        runs: 0,
        extras: { runs: 0 },
        isWicket: true,
        wicket: {
          type,
          dismissedPlayerId,
          fielderId,
          bowlerCredit,
        },
        isFreeHit: false,
        isLegal: true,
        totalRuns: 0,
        commentary: generateCommentary(overNumber, ballNumber, bowlerPlayer?.name || '', strikerPlayer?.name || '', 0, undefined, { type, dismissedPlayerName: dismissedPlayer?.name || '' }),
        createdAt: new Date(),
      };
      
      await db.balls.add(ball);
      
      // Update dismissed batsman's score
      const dismissedScore = battingScores?.find(bs => bs.playerId === dismissedPlayerId);
      if (dismissedScore) {
        await db.battingScores.update(dismissedScore.id, {
          isOut: true,
          dismissalType: type,
          dismissalText: `${type.replace('_', ' ')}`,
          bowlerId: bowlerCredit ? innings.currentBowlerId : undefined,
          fielderId,
          balls: dismissedScore.playerId === innings.currentStrikerId ? dismissedScore.balls + 1 : dismissedScore.balls,
        });
      }
      
      // Update bowling score
      await db.bowlingScores.update(currentBowler.id, {
        balls: currentBowler.balls + 1,
        overs: (currentBowler.balls + 1) / 6,
        wickets: bowlerCredit ? currentBowler.wickets + 1 : currentBowler.wickets,
        dotBalls: currentBowler.dotBalls + 1,
        economy: getEconomy(currentBowler.runs, currentBowler.balls + 1),
      });
      
      // End current partnership
      if (currentPartnership) {
        await db.partnerships.update(currentPartnership.id, {
          isActive: false,
          balls: currentPartnership.balls + 1,
        });
      }
      
      // Update innings
      const newTotalBalls = innings.totalBalls + 1;
      const newWickets = innings.totalWickets + 1;
      const isEndOfOver = newTotalBalls % 6 === 0;
      const maxBalls = getMaxBallsForMatch(match!);
      const isInningsComplete = newTotalBalls >= maxBalls || newWickets >= 10;
      
      // Determine new striker (non-striker becomes striker if striker was out)
      let newStrikerId = innings.currentStrikerId;
      let newNonStrikerId = innings.currentNonStrikerId;
      
      if (dismissedPlayerId === innings.currentStrikerId) {
        newStrikerId = undefined;
      } else {
        newNonStrikerId = undefined;
      }
      
      await db.innings.update(innings.id, {
        totalBalls: newTotalBalls,
        totalWickets: newWickets,
        currentStrikerId: isEndOfOver ? newNonStrikerId : newStrikerId,
        currentNonStrikerId: isEndOfOver ? newStrikerId : newNonStrikerId,
        currentBowlerId: isEndOfOver ? undefined : innings.currentBowlerId,
        isCompleted: isInningsComplete,
        updatedAt: new Date(),
      });
      
      setShowWicketModal(false);
      setWicketData(null);
      setIsFreeHit(false);
      
      if (isInningsComplete) {
        await handleInningsComplete({
          ...innings,
          totalBalls: newTotalBalls,
          totalWickets: newWickets,
          isCompleted: true,
        });
      } else {
        // Need to select new batsman
        setShowBatsmanModal(true);
      }
      
      if (isEndOfOver && !isInningsComplete) {
        setShowBowlerModal(true);
      }
    } catch (error) {
      console.error('Error recording wicket:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle innings complete
  const handleInningsComplete = async (completedInnings = innings) => {
    if (!match || !completedInnings) return;
    
    if (completedInnings.inningsNumber === 1) {
      // Create second innings
      const secondInnings = {
        id: uuid(),
        matchId: id,
        battingTeamId: completedInnings.bowlingTeamId,
        bowlingTeamId: completedInnings.battingTeamId,
        inningsNumber: 2,
        totalRuns: 0,
        totalWickets: 0,
        totalBalls: 0,
        extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalties: 0 },
        target: completedInnings.totalRuns + 1,
        isCompleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      
      await db.innings.add(secondInnings);
      await db.matches.update(id, {
        status: 'innings_break',
        currentInningsNumber: 2,
        updatedAt: new Date(),
      });
      
      router.push(`/matches/${id}/innings-break`);
    } else {
      // Match complete
      const firstInnings = await db.innings.where('matchId').equals(id).and(i => i.inningsNumber === 1).first();
      
      let resultText = '';
      if (completedInnings.totalRuns >= completedInnings.target!) {
        const wicketsRemaining = 10 - completedInnings.totalWickets;
        resultText = `${battingTeam?.name} won by ${wicketsRemaining} wicket${wicketsRemaining !== 1 ? 's' : ''}`;
      } else if (completedInnings.totalRuns === completedInnings.target! - 1) {
        resultText = 'Match Tied';
      } else {
        const runsDiff = completedInnings.target! - 1 - completedInnings.totalRuns;
        resultText = `${bowlingTeam?.name} won by ${runsDiff} run${runsDiff !== 1 ? 's' : ''}`;
      }
      
      await db.matches.update(id, {
        status: 'completed',
        resultText,
        updatedAt: new Date(),
      });
      
      router.push(`/matches/${id}`);
    }
  };

  // Select batsman
  const handleSelectBatsman = async (playerId: string, position: 'striker' | 'non_striker') => {
    if (!innings) return;
    
    // Check if batting score exists for this player
    let battingScore = battingScores?.find(bs => bs.playerId === playerId);
    
    if (!battingScore) {
      // Create new batting score
      const newBattingScore: BattingScore = {
        id: uuid(),
        inningsId: innings.id,
        playerId,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        strikeRate: 0,
        isOut: false,
        battingPosition: (battingScores?.length || 0) + 1,
      };
      
      await db.battingScores.add(newBattingScore);
    }
    
    // Update innings
    if (position === 'striker') {
      await db.innings.update(innings.id, {
        currentStrikerId: playerId,
        updatedAt: new Date(),
      });
    } else {
      await db.innings.update(innings.id, {
        currentNonStrikerId: playerId,
        updatedAt: new Date(),
      });
    }
    
    // Create partnership if both batsmen are set
    const currentStriker = position === 'striker' ? playerId : innings.currentStrikerId;
    const currentNonStriker = position === 'non_striker' ? playerId : innings.currentNonStrikerId;
    
    if (currentStriker && currentNonStriker && !currentPartnership) {
      const partnership: Partnership = {
        id: uuid(),
        inningsId: innings.id,
        batsman1Id: currentStriker,
        batsman2Id: currentNonStriker,
        runs: 0,
        balls: 0,
        wicketNumber: innings.totalWickets + 1,
        isActive: true,
      };
      
      await db.partnerships.add(partnership);
    }
    
    // Close modal if both batsmen are set
    if (currentStriker && currentNonStriker) {
      setShowBatsmanModal(false);
    }
  };

  // Select bowler
  const handleSelectBowler = async (playerId: string) => {
    if (!innings) return;
    
    // Check if bowling score exists
    let bowlingScore = bowlingScores?.find(bs => bs.playerId === playerId);
    
    if (!bowlingScore) {
      const newBowlingScore: BowlingScore = {
        id: uuid(),
        inningsId: innings.id,
        playerId,
        overs: 0,
        balls: 0,
        maidens: 0,
        runs: 0,
        wickets: 0,
        economy: 0,
        wides: 0,
        noBalls: 0,
        dotBalls: 0,
      };
      
      await db.bowlingScores.add(newBowlingScore);
    }
    
    await db.innings.update(innings.id, {
      currentBowlerId: playerId,
      updatedAt: new Date(),
    });
    
    // Resume match if it was in innings break
    if (match?.status === 'innings_break') {
      await db.matches.update(id, {
        status: 'in_progress',
        updatedAt: new Date(),
      });
    }
    
    setShowBowlerModal(false);
  };

  // Undo last ball
  const handleUndo = async () => {
    if (!innings || !recentBalls || recentBalls.length === 0) return;
    
    const lastBall = recentBalls[0];
    setIsProcessing(true);
    
    try {
      await db.transaction('rw', [
        db.balls,
        db.innings,
        db.battingScores,
        db.bowlingScores,
        db.partnerships,
        db.matches
      ], async () => {
        // 1. Revert batting score of the batsman
        const batsmanScore = await db.battingScores
          .where('inningsId').equals(innings.id)
          .and(bs => bs.playerId === lastBall.batsmanId).first();
          
        if (batsmanScore) {
          const batRuns = lastBall.extras?.type === 'no_ball' ? lastBall.runs : (lastBall.extras?.type ? 0 : lastBall.runs);
          const isLegal = lastBall.isLegal;
          const newRuns = batsmanScore.runs - batRuns;
          const newBalls = batsmanScore.balls - (isLegal ? 1 : 0);
          
          await db.battingScores.update(batsmanScore.id, {
            runs: Math.max(0, newRuns),
            balls: Math.max(0, newBalls),
            fours: (batRuns === 4) ? Math.max(0, batsmanScore.fours - 1) : batsmanScore.fours,
            sixes: (batRuns === 6) ? Math.max(0, batsmanScore.sixes - 1) : batsmanScore.sixes,
            strikeRate: getStrikeRate(Math.max(0, newRuns), Math.max(0, newBalls))
          });
        }
        
        // 2. Revert wicket details if it was a wicket
        if (lastBall.isWicket && lastBall.wicket) {
          const dismissedPlayerId = lastBall.wicket.dismissedPlayerId;
          const dismissedScore = await db.battingScores
            .where('inningsId').equals(innings.id)
            .and(bs => bs.playerId === dismissedPlayerId).first();
            
          if (dismissedScore) {
            await db.battingScores.update(dismissedScore.id, {
              isOut: false,
              dismissalType: undefined,
              dismissalText: undefined,
              bowlerId: undefined,
              fielderId: undefined
            });
          }
        }
        
        // 3. Revert bowling score
        const bowlerScore = await db.bowlingScores
          .where('inningsId').equals(innings.id)
          .and(bs => bs.playerId === lastBall.bowlerId).first();
          
        if (bowlerScore) {
          const bowlerChargedRuns = (lastBall.extras?.type === 'wide' || lastBall.extras?.type === 'no_ball') ? lastBall.totalRuns : lastBall.runs;
          const newBalls = bowlerScore.balls - (lastBall.isLegal ? 1 : 0);
          const newRuns = bowlerScore.runs - bowlerChargedRuns;
          const newWickets = bowlerScore.wickets - (lastBall.isWicket && lastBall.wicket?.bowlerCredit ? 1 : 0);
          const newDotBalls = bowlerScore.dotBalls - (((lastBall.totalRuns === 0 && !lastBall.extras?.type) || lastBall.isWicket) ? 1 : 0);
          
          await db.bowlingScores.update(bowlerScore.id, {
            balls: Math.max(0, newBalls),
            overs: Math.max(0, newBalls) / 6,
            runs: Math.max(0, newRuns),
            wickets: Math.max(0, newWickets),
            dotBalls: Math.max(0, newDotBalls),
            wides: lastBall.extras?.type === 'wide' ? Math.max(0, bowlerScore.wides - lastBall.extras.runs) : bowlerScore.wides,
            noBalls: lastBall.extras?.type === 'no_ball' ? Math.max(0, bowlerScore.noBalls - 1) : bowlerScore.noBalls,
            economy: getEconomy(Math.max(0, newRuns), Math.max(0, newBalls))
          });
        }
        
        // 4. Revert partnership
        if (lastBall.isWicket) {
          // If a new partnership was created for the next wicket, delete it
          const nextPartnership = await db.partnerships
            .where('inningsId').equals(innings.id)
            .and(p => p.wicketNumber === innings.totalWickets + 1).first();
          if (nextPartnership) {
            await db.partnerships.delete(nextPartnership.id);
          }
          
          // Re-activate the previous partnership
          const prevPartnership = await db.partnerships
            .where('inningsId').equals(innings.id)
            .and(p => p.wicketNumber === innings.totalWickets).first();
          if (prevPartnership) {
            await db.partnerships.update(prevPartnership.id, {
              isActive: true,
              balls: Math.max(0, prevPartnership.balls - 1)
            });
          }
        } else {
          // Subtract runs/balls from active partnership
          const activePartnership = await db.partnerships
            .where('inningsId').equals(innings.id)
            .and(p => p.isActive).first();
          if (activePartnership) {
            await db.partnerships.update(activePartnership.id, {
              runs: Math.max(0, activePartnership.runs - lastBall.totalRuns),
              balls: Math.max(0, activePartnership.balls - (lastBall.isLegal ? 1 : 0))
            });
          }
        }
        
        // 5. Revert innings state
        const newTotalRuns = innings.totalRuns - lastBall.totalRuns;
        const newTotalBalls = lastBall.isLegal ? innings.totalBalls - 1 : innings.totalBalls;
        const newTotalWickets = lastBall.isWicket ? innings.totalWickets - 1 : innings.totalWickets;
        
        const newExtras = { ...innings.extras };
        if (lastBall.extras?.type === 'wide') newExtras.wides = Math.max(0, newExtras.wides - lastBall.extras.runs);
        if (lastBall.extras?.type === 'no_ball') newExtras.noBalls = Math.max(0, newExtras.noBalls - lastBall.extras.runs);
        if (lastBall.extras?.type === 'bye') newExtras.byes = Math.max(0, newExtras.byes - lastBall.extras.runs);
        if (lastBall.extras?.type === 'leg_bye') newExtras.legByes = Math.max(0, newExtras.legByes - lastBall.extras.runs);
        
        await db.innings.update(innings.id, {
          totalRuns: Math.max(0, newTotalRuns),
          totalBalls: Math.max(0, newTotalBalls),
          totalWickets: Math.max(0, newTotalWickets),
          extras: newExtras,
          currentStrikerId: lastBall.batsmanId,
          currentNonStrikerId: lastBall.nonStrikerId,
          currentBowlerId: lastBall.bowlerId,
          isCompleted: false, // Re-open the innings
          updatedAt: new Date()
        });
        
        // 6. Delete the ball
        await db.balls.delete(lastBall.id);
        
        // 7. If match status was completed or innings_break, set it back to in_progress
        if (match && (match.status === 'completed' || match.status === 'innings_break')) {
          await db.matches.update(match.id, {
            status: 'in_progress',
            resultText: undefined,
            updatedAt: new Date()
          });
        }
      });
    } catch (error) {
      console.error('Error undoing last ball:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  if (!match || !innings || !battingTeam || !bowlingTeam) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  // Get available batsmen (not yet batting or not out)
  const availableBatsmen = battingPlayers?.filter(p => {
    const score = battingScores?.find(bs => bs.playerId === p.id);
    if (!score) return true; // Not yet batted
    return !score.isOut && p.id !== innings.currentStrikerId && p.id !== innings.currentNonStrikerId;
  }) || [];

  // Get available bowlers (can't bowl consecutive overs)
  const lastBowlerId = recentBalls?.find(b => b.isLegal)?.bowlerId;
  const availableBowlers = bowlingPlayers?.filter(p => p.id !== lastBowlerId) || [];

  const target = innings.target;
  const runsNeeded = target ? target - innings.totalRuns : 0;
  const ballsRemaining = getMaxBallsForMatch(match) - innings.totalBalls;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="bg-card border-b border-border p-3 safe-area-top sticky top-0 z-40">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <Button variant="ghost" size="icon" onClick={() => router.back()} className="hover:bg-secondary">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <div className="flex items-center gap-2 justify-center">
              <Badge variant="destructive" className="live-indicator text-xs">LIVE</Badge>
              {isFreeHit && <Badge className="bg-amber-500 text-xs">FREE HIT</Badge>}
            </div>
            <p className="text-sm text-muted-foreground mt-1 text-center">
              {battingTeam.shortName} vs {bowlingTeam.shortName}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" onClick={() => router.push(`/live/${id}`)} title="View Scorecard" className="hover:bg-secondary">
              <Eye className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => router.push(`/matches/${id}`)} title="Match Details" className="hover:bg-secondary">
              <Settings className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>
      
      {/* Score Display */}
      <div className="bg-primary/10 p-4">
        <div className="max-w-lg mx-auto">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-3xl font-bold">
                {innings.totalRuns}/{innings.totalWickets}
              </h2>
              <p className="text-muted-foreground">
                {getOversFromBalls(innings.totalBalls)} overs
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">CRR</p>
              <p className="text-xl font-bold">{getRunRate(innings.totalRuns, innings.totalBalls)}</p>
            </div>
          </div>
          
          {target && (
            <div className="mt-2 p-2 rounded bg-background/50">
              <p className="text-sm">
                Need <strong>{runsNeeded}</strong> runs from <strong>{ballsRemaining}</strong> balls
                <span className="text-muted-foreground ml-2">
                  RRR: {getRequiredRunRate(target, innings.totalRuns, ballsRemaining)}
                </span>
              </p>
            </div>
          )}
        </div>
      </div>
      
      {/* Batsmen Info */}
      <div className="p-4 border-b border-border">
        <div className="max-w-lg mx-auto space-y-2">
          {/* Striker */}
          <div className={cn(
            'flex items-center justify-between p-2 rounded',
            'bg-primary/5 border-l-4 border-primary'
          )}>
            <div className="flex items-center gap-2">
              <span className="text-xs text-primary font-medium">*</span>
              <span className="font-medium">{strikerPlayer?.name || 'Select Striker'}</span>
            </div>
            <div className="text-right">
              <span className="font-bold">{striker?.runs || 0}</span>
              <span className="text-muted-foreground text-sm ml-1">({striker?.balls || 0})</span>
            </div>
          </div>
          
          {/* Non-Striker */}
          <div className="flex items-center justify-between p-2 rounded bg-secondary/30">
            <span className="font-medium">{nonStrikerPlayer?.name || 'Select Non-Striker'}</span>
            <div className="text-right">
              <span className="font-bold">{nonStriker?.runs || 0}</span>
              <span className="text-muted-foreground text-sm ml-1">({nonStriker?.balls || 0})</span>
            </div>
          </div>
        </div>
      </div>
      
      {/* Current Bowler */}
      <div className="px-4 py-2 border-b border-border">
        <div className="max-w-lg mx-auto flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Bowler: <strong className="text-foreground">{bowlerPlayer?.name || 'Select'}</strong></span>
          <span className="font-mono">
            {currentBowler ? `${getOversFromBalls(currentBowler.balls)}-${currentBowler.maidens}-${currentBowler.runs}-${currentBowler.wickets}` : '0-0-0-0'}
          </span>
        </div>
      </div>
      
      {/* This Over */}
      <div className="px-4 py-3 border-b border-border">
        <div className="max-w-lg mx-auto">
          <p className="text-xs text-muted-foreground mb-2">This Over</p>
          <div className="flex gap-2 flex-wrap">
            {thisOverDisplay.length > 0 ? (
              thisOverDisplay.map((ball, i) => (
                <div
                  key={ball.id}
                  className={cn(
                    'w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold',
                    ball.isWicket && 'bg-destructive text-destructive-foreground',
                    ball.extras?.type === 'wide' && 'bg-amber-500 text-white',
                    ball.extras?.type === 'no_ball' && 'bg-red-500 text-white',
                    ball.runs === 4 && !ball.isWicket && 'bg-blue-500 text-white',
                    ball.runs === 6 && !ball.isWicket && 'bg-purple-500 text-white',
                    ball.runs === 0 && !ball.isWicket && !ball.extras?.type && 'bg-muted text-muted-foreground',
                    ball.runs > 0 && ball.runs < 4 && !ball.isWicket && 'bg-secondary text-foreground'
                  )}
                >
                  {ball.isWicket ? 'W' : ball.extras?.type ? `${ball.extras.runs}${ball.extras.type[0].toUpperCase()}` : ball.runs}
                </div>
              ))
            ) : (
              <span className="text-muted-foreground text-sm">New over</span>
            )}
          </div>
        </div>
      </div>

      {/* Over History */}
      <div className="px-4 py-3 border-b border-border">
        <div className="max-w-lg mx-auto">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Over History</p>
            <span className="text-xs text-muted-foreground">{inningsBalls?.length || 0} balls</span>
          </div>
          <OverHistory
            balls={inningsBalls || []}
            battingPlayers={battingPlayerMap}
            bowlingPlayers={bowlingPlayerMap}
            totalBalls={innings.totalBalls}
          />
        </div>
      </div>
      
      {/* Partnership */}
      {currentPartnership && (
        <div className="px-4 py-2 border-b border-border">
          <div className="max-w-lg mx-auto flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Partnership</span>
            <span className="font-medium">{currentPartnership.runs} ({currentPartnership.balls})</span>
          </div>
        </div>
      )}
      
      {/* Scoring Buttons */}
      <div className="flex-1 p-4">
        <div className="max-w-lg mx-auto space-y-4">
          {/* Run Buttons */}
          <div className="grid grid-cols-7 gap-2">
            {[0, 1, 2, 3, 4, 5, 6].map((run) => (
              <button
                key={run}
                onClick={() => handleRun(run)}
                disabled={isProcessing || !striker || !currentBowler}
                className={cn(
                  'h-14 rounded-lg font-bold text-xl transition-all score-btn tap-target',
                  'flex items-center justify-center',
                  run === 4 && 'bg-blue-500 text-white hover:bg-blue-600',
                  run === 6 && 'bg-purple-500 text-white hover:bg-purple-600',
                  run === 0 && 'bg-muted text-muted-foreground hover:bg-muted/80',
                  run > 0 && run < 4 && 'bg-secondary text-foreground hover:bg-secondary/80',
                  run === 5 && 'bg-secondary text-foreground hover:bg-secondary/80',
                  'disabled:opacity-50'
                )}
              >
                {run}
              </button>
            ))}
          </div>
          
          {/* Extra Buttons */}
          <div className="grid grid-cols-4 gap-2">
            <button
              onClick={() => { setExtraType('wide'); setShowExtrasModal(true); }}
              disabled={isProcessing}
              className="h-12 rounded-lg bg-amber-500/20 text-amber-500 font-medium text-sm score-btn tap-target hover:bg-amber-500/30 disabled:opacity-50"
            >
              Wide
            </button>
            <button
              onClick={() => { setExtraType('no_ball'); setShowExtrasModal(true); }}
              disabled={isProcessing}
              className="h-12 rounded-lg bg-red-500/20 text-red-500 font-medium text-sm score-btn tap-target hover:bg-red-500/30 disabled:opacity-50"
            >
              No Ball
            </button>
            <button
              onClick={() => { setExtraType('bye'); setShowExtrasModal(true); }}
              disabled={isProcessing}
              className="h-12 rounded-lg bg-secondary text-foreground font-medium text-sm score-btn tap-target hover:bg-secondary/80 disabled:opacity-50"
            >
              Bye
            </button>
            <button
              onClick={() => { setExtraType('leg_bye'); setShowExtrasModal(true); }}
              disabled={isProcessing}
              className="h-12 rounded-lg bg-secondary text-foreground font-medium text-sm score-btn tap-target hover:bg-secondary/80 disabled:opacity-50"
            >
              Leg Bye
            </button>
          </div>
          
          {/* Wicket & Action Buttons */}
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => setShowWicketModal(true)}
              disabled={isProcessing || isFreeHit}
              className={cn(
                'h-14 rounded-lg bg-destructive text-destructive-foreground font-bold text-lg score-btn tap-target hover:bg-destructive/90 disabled:opacity-50',
                isFreeHit && 'bg-muted text-muted-foreground'
              )}
            >
              WICKET
            </button>
            <button
              onClick={handleUndo}
              disabled={isProcessing || !recentBalls?.length}
              className="h-14 rounded-lg bg-secondary text-foreground font-medium score-btn tap-target hover:bg-secondary/80 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <RotateCcw className="h-4 w-4" />
              Undo
            </button>
            <button
              onClick={() => setShowBowlerModal(true)}
              disabled={isProcessing}
              className="h-14 rounded-lg bg-secondary text-foreground font-medium score-btn tap-target hover:bg-secondary/80 disabled:opacity-50"
            >
              Change Bowler
            </button>
          </div>
        </div>
      </div>
      
      {/* Batsman Selection Modal */}
      <Dialog open={showBatsmanModal} onOpenChange={setShowBatsmanModal}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {!innings.currentStrikerId ? 'Select Opening Batsmen' : 'Select New Batsman'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-2 max-h-[60vh] overflow-y-auto">
            {!innings.currentStrikerId && (
              <p className="text-sm text-muted-foreground mb-2">Select Striker</p>
            )}
            {availableBatsmen.map((player) => (
              <button
                key={player.id}
                onClick={() => handleSelectBatsman(
                  player.id, 
                  !innings.currentStrikerId ? 'striker' : (!innings.currentNonStrikerId ? 'non_striker' : 'striker')
                )}
                className="w-full p-3 rounded-lg border border-border hover:bg-secondary/50 transition-colors flex items-center gap-3 tap-target"
              >
                <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
                  {player.jerseyNumber ? (
                    <span className="text-sm font-bold">{player.jerseyNumber}</span>
                  ) : (
                    <User className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
                <div className="text-left">
                  <p className="font-medium">{player.name}</p>
                  <p className="text-xs text-muted-foreground capitalize">{player.role.replace('_', ' ')}</p>
                </div>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
      
      {/* Bowler Selection Modal */}
      <Dialog open={showBowlerModal} onOpenChange={setShowBowlerModal}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Select Bowler</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 max-h-[60vh] overflow-y-auto">
            {availableBowlers.map((player) => {
              const score = bowlingScores?.find(bs => bs.playerId === player.id);
              return (
                <button
                  key={player.id}
                  onClick={() => handleSelectBowler(player.id)}
                  className="w-full p-3 rounded-lg border border-border hover:bg-secondary/50 transition-colors flex items-center justify-between tap-target"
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
                      <p className="text-xs text-muted-foreground capitalize">
                        {player.bowlingStyle?.replace(/_/g, ' ') || 'Unknown'}
                      </p>
                    </div>
                  </div>
                  {score && (
                    <span className="text-sm font-mono text-muted-foreground">
                      {getOversFromBalls(score.balls)}-{score.wickets}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
      
      {/* Extras Modal */}
      <Dialog open={showExtrasModal} onOpenChange={setShowExtrasModal}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="capitalize">{extraType?.replace('_', ' ')}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-4 gap-2">
            {[1, 2, 3, 4, 5].map((runs) => (
              <button
                key={runs}
                onClick={() => extraType && handleExtras(extraType, runs)}
                className="h-14 rounded-lg bg-secondary text-foreground font-bold text-xl score-btn tap-target hover:bg-secondary/80"
              >
                {runs}
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
      
      {/* Wicket Modal */}
      <Dialog open={showWicketModal} onOpenChange={setShowWicketModal}>
        <DialogContent className="max-w-sm max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Wicket Type</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            {[
              'bowled', 'caught', 'caught_behind', 'lbw', 'run_out', 
              'stumped', 'hit_wicket', 'retired_hurt'
            ].map((type) => (
              <button
                key={type}
                onClick={() => {
                  // For simplicity, dismiss the striker with bowler credit for most dismissals
                  const bowlerCredit = !['run_out', 'retired_hurt'].includes(type);
                  handleWicket(type as WicketType, innings.currentStrikerId!, undefined, bowlerCredit);
                }}
                className="w-full p-3 rounded-lg border border-border hover:bg-secondary/50 transition-colors text-left capitalize tap-target"
              >
                {type.replace('_', ' ')}
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
