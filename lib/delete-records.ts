import { db } from '@/lib/db';

export async function deleteMatchCascade(matchId: string) {
  const innings = await db.innings.where('matchId').equals(matchId).toArray();
  const inningsIds = innings.map((item) => item.id);

  await db.transaction(
    'rw',
    [
      db.matches,
      db.playingXI,
      db.innings,
      db.balls,
      db.battingScores,
      db.bowlingScores,
      db.partnerships,
      db.commentary,
    ],
    async () => {
      await db.playingXI.where('matchId').equals(matchId).delete();

      await Promise.all(
        inningsIds.map((inningsId) =>
          Promise.all([
            db.balls.where('inningsId').equals(inningsId).delete(),
            db.battingScores.where('inningsId').equals(inningsId).delete(),
            db.bowlingScores.where('inningsId').equals(inningsId).delete(),
            db.partnerships.where('inningsId').equals(inningsId).delete(),
            db.commentary.where('inningsId').equals(inningsId).delete(),
          ])
        )
      );

      await db.innings.where('matchId').equals(matchId).delete();
      await db.matches.delete(matchId);
    }
  );
}

export async function deleteTeamCascade(teamId: string) {
  const matches = await db.matches
    .filter((match) => match.teamAId === teamId || match.teamBId === teamId)
    .toArray();

  for (const match of matches) {
    await deleteMatchCascade(match.id);
  }

  await db.transaction('rw', db.teams, db.players, db.playingXI, db.pointsTable, async () => {
    await db.players.where('teamId').equals(teamId).delete();
    await db.playingXI.where('teamId').equals(teamId).delete();
    await db.pointsTable.where('teamId').equals(teamId).delete();
    await db.teams.delete(teamId);
  });
}

export async function deleteTournamentCascade(tournamentId: string) {
  const matches = await db.matches.where('tournamentId').equals(tournamentId).toArray();
  const teams = await db.teams.where('tournamentId').equals(tournamentId).toArray();

  for (const match of matches) {
    await deleteMatchCascade(match.id);
  }

  for (const team of teams) {
    await deleteTeamCascade(team.id);
  }

  await db.transaction('rw', db.tournaments, db.pointsTable, async () => {
    await db.pointsTable.where('tournamentId').equals(tournamentId).delete();
    await db.tournaments.delete(tournamentId);
  });
}
