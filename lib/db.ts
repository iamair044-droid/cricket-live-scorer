import Dexie, { type EntityTable } from 'dexie';

// Types
export interface User {
  id: string;
  email: string;
  name: string;
  role: 'super_admin' | 'tournament_admin' | 'scorer' | 'team_manager' | 'viewer';
  createdAt: Date;
  updatedAt: Date;
}

export interface Tournament {
  id: string;
  name: string;
  logo?: string;
  venue: string;
  startDate: Date;
  endDate: Date;
  format: 'T20' | 'ODI' | 'Test' | 'The Hundred' | 'T10' | 'Custom';
  customOvers?: number;
  numberOfTeams: number;
  status: 'upcoming' | 'ongoing' | 'completed';
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Team {
  id: string;
  name: string;
  shortName: string;
  logo?: string;
  tournamentId?: string;
  captainId?: string;
  viceCaptainId?: string;
  wicketkeeperId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Player {
  id: string;
  name: string;
  photo?: string;
  role: 'batsman' | 'bowler' | 'all_rounder' | 'wicketkeeper';
  battingStyle: 'right_handed' | 'left_handed';
  bowlingStyle: 'right_arm_fast' | 'right_arm_medium' | 'right_arm_off_spin' | 'right_arm_leg_spin' | 'left_arm_fast' | 'left_arm_medium' | 'left_arm_orthodox' | 'left_arm_chinaman' | 'none';
  jerseyNumber?: number;
  teamId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Match {
  id: string;
  tournamentId?: string;
  teamAId: string;
  teamBId: string;
  venue: string;
  matchDate: Date;
  format: 'T20' | 'ODI' | 'Test' | 'The Hundred' | 'T10' | 'Custom';
  totalOvers: number;
  powerplayOvers: number;
  ballType: 'red' | 'white' | 'pink';
  pitchType: 'batting' | 'bowling' | 'balanced';
  umpire1?: string;
  umpire2?: string;
  scorerId?: string;
  tossWinnerId?: string;
  tossDecision?: 'bat' | 'bowl';
  status: 'upcoming' | 'toss' | 'in_progress' | 'innings_break' | 'completed' | 'abandoned' | 'no_result';
  currentInningsNumber: number;
  resultText?: string;
  playerOfTheMatch?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface PlayingXI {
  id: string;
  matchId: string;
  teamId: string;
  playerId: string;
  isPlaying: boolean;
  isSubstitute: boolean;
  battingOrder?: number;
}

export interface Innings {
  id: string;
  matchId: string;
  battingTeamId: string;
  bowlingTeamId: string;
  inningsNumber: number;
  totalRuns: number;
  totalWickets: number;
  totalBalls: number;
  extras: {
    wides: number;
    noBalls: number;
    byes: number;
    legByes: number;
    penalties: number;
  };
  target?: number;
  isCompleted: boolean;
  currentStrikerId?: string;
  currentNonStrikerId?: string;
  currentBowlerId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export type WicketType = 
  | 'bowled'
  | 'caught'
  | 'caught_behind'
  | 'lbw'
  | 'run_out'
  | 'stumped'
  | 'hit_wicket'
  | 'retired_hurt'
  | 'obstructing_field'
  | 'timed_out'
  | 'handled_ball'
  | 'hit_ball_twice';

export interface Ball {
  id: string;
  inningsId: string;
  overNumber: number;
  ballNumber: number;
  batsmanId: string;
  bowlerId: string;
  nonStrikerId: string;
  runs: number;
  extras: {
    type?: 'wide' | 'no_ball' | 'bye' | 'leg_bye' | 'penalty';
    runs: number;
  };
  isWicket: boolean;
  wicket?: {
    type: WicketType;
    dismissedPlayerId: string;
    fielderId?: string;
    bowlerCredit: boolean;
  };
  isFreeHit: boolean;
  isLegal: boolean;
  totalRuns: number;
  commentary?: string;
  createdAt: Date;
}

export interface BattingScore {
  id: string;
  inningsId: string;
  playerId: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  isOut: boolean;
  dismissalType?: WicketType;
  dismissalText?: string;
  bowlerId?: string;
  fielderId?: string;
  battingPosition: number;
}

export interface BowlingScore {
  id: string;
  inningsId: string;
  playerId: string;
  overs: number;
  balls: number;
  maidens: number;
  runs: number;
  wickets: number;
  economy: number;
  wides: number;
  noBalls: number;
  dotBalls: number;
}

export interface Partnership {
  id: string;
  inningsId: string;
  batsman1Id: string;
  batsman2Id: string;
  runs: number;
  balls: number;
  wicketNumber: number;
  isActive: boolean;
}

export interface PointsTable {
  id: string;
  tournamentId: string;
  teamId: string;
  played: number;
  won: number;
  lost: number;
  tied: number;
  noResult: number;
  points: number;
  netRunRate: number;
  position: number;
}

export interface Commentary {
  id: string;
  inningsId: string;
  ballId: string;
  text: string;
  isEdited: boolean;
  createdAt: Date;
}

export interface AppSettings {
  id: string;
  currentUserId?: string;
  theme: 'light' | 'dark' | 'system';
  defaultOvers: number;
  defaultPowerplay: number;
  playersPerSide: number;
  wideRuns: number;
  noBallRuns: number;
  enableSuperOver: boolean;
  enableDLS: boolean;
}

// Database class
class CricketDatabase extends Dexie {
  users!: EntityTable<User, 'id'>;
  tournaments!: EntityTable<Tournament, 'id'>;
  teams!: EntityTable<Team, 'id'>;
  players!: EntityTable<Player, 'id'>;
  matches!: EntityTable<Match, 'id'>;
  playingXI!: EntityTable<PlayingXI, 'id'>;
  innings!: EntityTable<Innings, 'id'>;
  balls!: EntityTable<Ball, 'id'>;
  battingScores!: EntityTable<BattingScore, 'id'>;
  bowlingScores!: EntityTable<BowlingScore, 'id'>;
  partnerships!: EntityTable<Partnership, 'id'>;
  pointsTable!: EntityTable<PointsTable, 'id'>;
  commentary!: EntityTable<Commentary, 'id'>;
  settings!: EntityTable<AppSettings, 'id'>;

  constructor() {
    super('CricketLiveScorer');
    
    this.version(1).stores({
      users: 'id, email, role',
      tournaments: 'id, status, createdBy',
      teams: 'id, tournamentId, name',
      players: 'id, teamId, name',
      matches: 'id, tournamentId, teamAId, teamBId, status, matchDate',
      playingXI: 'id, matchId, teamId, playerId',
      innings: 'id, matchId, battingTeamId, inningsNumber',
      balls: 'id, inningsId, [overNumber+ballNumber]',
      battingScores: 'id, inningsId, playerId',
      bowlingScores: 'id, inningsId, playerId',
      partnerships: 'id, inningsId, wicketNumber',
      pointsTable: 'id, tournamentId, teamId',
      commentary: 'id, inningsId, ballId',
      settings: 'id',
    });

    this.version(2).stores({
      users: 'id, email, role',
      tournaments: 'id, status, createdBy, startDate',
      teams: 'id, tournamentId, name',
      players: 'id, teamId, name',
      matches: 'id, tournamentId, teamAId, teamBId, status, matchDate',
      playingXI: 'id, matchId, teamId, playerId',
      innings: 'id, matchId, battingTeamId, inningsNumber',
      balls: 'id, inningsId, [overNumber+ballNumber]',
      battingScores: 'id, inningsId, playerId',
      bowlingScores: 'id, inningsId, playerId',
      partnerships: 'id, inningsId, wicketNumber',
      pointsTable: 'id, tournamentId, teamId',
      commentary: 'id, inningsId, ballId',
      settings: 'id',
    });

    this.version(3).stores({
      users: 'id, email, role',
      tournaments: 'id, status, createdBy, startDate',
      teams: 'id, tournamentId, name',
      players: 'id, teamId, name',
      matches: 'id, tournamentId, teamAId, teamBId, status, matchDate',
      playingXI: 'id, matchId, teamId, playerId',
      innings: 'id, matchId, battingTeamId, inningsNumber',
      balls: 'id, inningsId, [overNumber+ballNumber]',
      battingScores: 'id, inningsId, playerId',
      bowlingScores: 'id, inningsId, playerId',
      partnerships: 'id, inningsId, wicketNumber',
      pointsTable: 'id, tournamentId, teamId',
      commentary: 'id, inningsId, ballId',
      settings: 'id',
    });
  }
}

export const db = new CricketDatabase();

// Initialize default settings
export async function initializeSettings(): Promise<AppSettings> {
  const existing = await db.settings.get('default');
  let defaultUser = await db.users.where('email').equals('scorer@local').first();

  if (!defaultUser) {
    defaultUser = {
      id: 'default-scorer',
      email: 'scorer@local',
      name: 'Scorer',
      role: 'scorer',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    await db.users.put(defaultUser);
  }

  if (existing) {
    if (!existing.currentUserId) {
      await db.settings.update('default', { currentUserId: defaultUser.id });
      return { ...existing, currentUserId: defaultUser.id };
    }

    const selectedUser = await db.users.get(existing.currentUserId);
    if (!selectedUser) {
      await db.settings.update('default', { currentUserId: defaultUser.id });
      return { ...existing, currentUserId: defaultUser.id };
    }

    return existing;
  }
  
  const defaultSettings: AppSettings = {
    id: 'default',
    currentUserId: defaultUser.id,
    theme: 'dark',
    defaultOvers: 20,
    defaultPowerplay: 6,
    playersPerSide: 11,
    wideRuns: 1,
    noBallRuns: 1,
    enableSuperOver: true,
    enableDLS: false,
  };
  
  await db.settings.add(defaultSettings);
  return defaultSettings;
}

// Helper functions
export function getOversFromBalls(balls: number): string {
  const overs = Math.floor(balls / 6);
  const remainingBalls = balls % 6;
  return `${overs}.${remainingBalls}`;
}

export function getMaxBallsForMatch(match: Pick<Match, 'format' | 'totalOvers'>): number {
  return match.format === 'The Hundred' ? 100 : match.totalOvers * 6;
}

export function getMatchLengthLabel(match: Pick<Match, 'format' | 'totalOvers'>): string {
  return match.format === 'The Hundred' ? '100 balls' : `${match.totalOvers} overs`;
}

export function getRunRate(runs: number, balls: number): number {
  if (balls === 0) return 0;
  return Number(((runs * 6) / balls).toFixed(2));
}

export function getRequiredRunRate(target: number, currentRuns: number, ballsRemaining: number): number {
  if (ballsRemaining <= 0) return 0;
  const runsNeeded = target - currentRuns;
  return Number(((runsNeeded * 6) / ballsRemaining).toFixed(2));
}

export function getStrikeRate(runs: number, balls: number): number {
  if (balls === 0) return 0;
  return Number(((runs * 100) / balls).toFixed(2));
}

export function getEconomy(runs: number, balls: number): number {
  if (balls === 0) return 0;
  return Number(((runs * 6) / balls).toFixed(2));
}

export function generateCommentary(
  overNumber: number,
  ballNumber: number,
  bowlerName: string,
  batsmanName: string,
  runs: number,
  extras?: { type?: string; runs: number },
  wicket?: { type: WicketType; dismissedPlayerName: string }
): string {
  const overBall = `${overNumber}.${ballNumber}`;
  
  if (wicket) {
    const wicketTexts: Record<WicketType, string> = {
      bowled: `OUT! ${bowlerName} bowls ${wicket.dismissedPlayerName}! The stumps are shattered!`,
      caught: `OUT! ${wicket.dismissedPlayerName} is caught! Excellent catch!`,
      caught_behind: `OUT! ${wicket.dismissedPlayerName} edges one to the keeper!`,
      lbw: `OUT! LBW! ${wicket.dismissedPlayerName} is trapped in front!`,
      run_out: `OUT! ${wicket.dismissedPlayerName} is run out! Direct hit!`,
      stumped: `OUT! ${wicket.dismissedPlayerName} is stumped! Quick work by the keeper!`,
      hit_wicket: `OUT! ${wicket.dismissedPlayerName} has hit his own wicket!`,
      retired_hurt: `${wicket.dismissedPlayerName} retires hurt and leaves the field.`,
      obstructing_field: `OUT! ${wicket.dismissedPlayerName} is out for obstructing the field!`,
      timed_out: `OUT! ${wicket.dismissedPlayerName} is timed out!`,
      handled_ball: `OUT! ${wicket.dismissedPlayerName} handled the ball!`,
      hit_ball_twice: `OUT! ${wicket.dismissedPlayerName} hit the ball twice!`,
    };
    return `${overBall}, ${bowlerName} to ${batsmanName}, ${wicketTexts[wicket.type]}`;
  }
  
  if (extras?.type === 'wide') {
    return `${overBall}, ${bowlerName} to ${batsmanName}, Wide ball, ${extras.runs} run${extras.runs > 1 ? 's' : ''} added.`;
  }
  
  if (extras?.type === 'no_ball') {
    return `${overBall}, ${bowlerName} to ${batsmanName}, No ball! Free hit coming up. ${runs} run${runs !== 1 ? 's' : ''}.`;
  }
  
  if (extras?.type === 'bye') {
    return `${overBall}, ${bowlerName} to ${batsmanName}, Bye, ${extras.runs} run${extras.runs > 1 ? 's' : ''}.`;
  }
  
  if (extras?.type === 'leg_bye') {
    return `${overBall}, ${bowlerName} to ${batsmanName}, Leg bye, ${extras.runs} run${extras.runs > 1 ? 's' : ''}.`;
  }
  
  const runTexts: Record<number, string> = {
    0: 'No run. Dot ball.',
    1: 'Single taken.',
    2: 'Quick running, two runs.',
    3: 'Three runs, good running between the wickets.',
    4: 'FOUR! Brilliant shot to the boundary!',
    5: 'Five runs, includes an overthrow.',
    6: 'SIX! Massive hit into the crowd!',
  };
  
  return `${overBall}, ${bowlerName} to ${batsmanName}, ${runTexts[runs] || `${runs} runs.`}`;
}

export async function exportDatabase(): Promise<string> {
  const data: Record<string, any[]> = {};
  const tables = db.tables.map(t => t.name);
  for (const tableName of tables) {
    const table = (db as any)[tableName];
    if (table) {
      data[tableName] = await table.toArray();
    }
  }
  return JSON.stringify(data, null, 2);
}

export async function importDatabase(jsonData: string): Promise<void> {
  const data = JSON.parse(jsonData);
  const dateFields = new Set([
    'createdAt',
    'updatedAt',
    'matchDate',
    'startDate',
    'endDate',
  ]);

  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear();
    }
    for (const [tableName, records] of Object.entries(data)) {
      const table = (db as any)[tableName];
      if (table && Array.isArray(records)) {
        const parsedRecords = records.map((record: any) => {
          const newRecord = { ...record };
          for (const key of Object.keys(newRecord)) {
            const val = newRecord[key];
            if (dateFields.has(key) && typeof val === 'string') {
              newRecord[key] = new Date(val);
            }
          }
          return newRecord;
        });
        await table.bulkPut(parsedRecords);
      }
    }
  });
}

