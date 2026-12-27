export async function getUserById(db, id) {
  return await db
    .prepare("SELECT * FROM users WHERE id = ?")
    .bind(id)
    .first();
}
export async function getUserByUsername(db, username) {
  return await db
    .prepare("SELECT * FROM users WHERE LOWER(username) = LOWER(?)")
    .bind(username)
    .first();
}
export async function getCompetition(db, id) {
  return await db
    .prepare(`
      SELECT *
      FROM competitions
      WHERE id = ?
    `)
    .bind(id)
    .first();
}


export async function getCompetitionsByOwner(db, ownerId) {
  const result = await db
    .prepare(`
      SELECT *
      FROM competitions
      WHERE owner_id = ?
      ORDER BY created_at DESC
    `)
    .bind(ownerId)
    .all();

  return result.results || [];
}

export async function createCompetition(
  db,
  competition
) {
  await db
    .prepare(`
      INSERT INTO competitions (
        id,
        name,
        owner_id,
        logo_url,
        logo_public_id,
        tournament_count,
        active_seasons,
        rules,
        rules_version,
        rules_updated_at,
        registration_fee,
        admin_fee,
        created_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .bind(
      competition.id,
      competition.name,
      competition.owner_id,
      competition.logo_url || null,
      competition.logo_public_id || null,
      competition.tournament_count ?? 0,
      competition.active_seasons ?? 0,
      competition.rules || null,
      competition.rules_version ?? 1,
      competition.rules_updated_at || null,
      competition.registration_fee ?? 0,
      competition.admin_fee ?? 0,
      competition.created_at,
      competition.updated_at || null
    )
    .run();
  return await getCompetition(
    db,
    competition.id
  );
}

export async function getTournamentForUser(
  db,
  id,
  userId
) {
  return await db
    .prepare(`
      SELECT t.*
      FROM tournaments t
      WHERE t.id = ?
      AND (
        t.admin_uid = ?
        OR EXISTS (
          SELECT 1
          FROM tournament_players tp
          WHERE tp.tournament_id = t.id
          AND tp.user_id = ?
        )
      )
    `)
    .bind(
      id,
      userId,
      userId
    )
    .first();
}

export async function getTournamentChampionProfilePic(
  db,
  tournamentId,
  championId
) {
  if (!tournamentId || !championId) return null;

  const result = await db
    .prepare(`
      SELECT u.profile_pic
      FROM tournament_players tp
      INNER JOIN users u
        ON u.id = tp.user_id
      WHERE tp.tournament_id = ?
      AND (
        tp.team_id = ?
        OR tp.user_id = ?
      )
      AND tp.status = 'accepted'
      LIMIT 1
    `)
    .bind(
      tournamentId,
      championId,
      championId
    )
    .first();

  return result?.profile_pic || null;
}


export async function getTournamentsByOwner(
  db,
  adminUid
) {
  const result = await db
    .prepare(`
      SELECT *
      FROM tournaments
      WHERE admin_uid = ?
      ORDER BY created_at DESC
    `)
    .bind(adminUid)
    .all();
  
  return result.results || [];
}

export async function getTournamentsByPlayer(
  db,
  userId
) {
  const result = await db
    .prepare(`
      SELECT DISTINCT t.*
      FROM tournaments t
      INNER JOIN tournament_players tp
        ON tp.tournament_id = t.id
      WHERE tp.user_id = ?
      ORDER BY t.created_at DESC
    `)
    .bind(userId)
    .all();
  
  return result.results || [];
}
export async function createTournament(
  db,
  tournament
) {
  await db
    .prepare(`
      INSERT INTO tournaments (
        id,
        competition_id,
        admin_uid,
        name,
        season,
        format,
        season_status,
        champion,
        champion_name,
        start_date,
        end_date,
        match_days,
        tournament_image,
        tournament_image_public_id,
        settings,
        access_type,
        is_public,
        created_at,
        updated_at
      )
      VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?, ?, ?
      )
    `)
    .bind(
      tournament.id,
      tournament.competition_id,
      tournament.admin_uid,
      tournament.name,
      tournament.season,
      tournament.format,
      tournament.season_status || "upcoming",
      tournament.champion || null,
      tournament.champion_name || null,
      tournament.start_date || null,
      tournament.end_date || null,
      tournament.match_days || "[]",
      tournament.tournament_image || null,
      tournament.tournament_image_public_id || null,
      tournament.settings || "{}",
      tournament.access_type || null,
      tournament.is_public ?? null,
      tournament.created_at,
      tournament.updated_at || null
    )
    .run();
  
  return await getTournament(
    db,
    tournament.id
  );
}

export async function updateTournament(
  db,
  id,
  updates,
  userId
) {
  const existing =
    await getTournamentForUser(
      db,
      id,
      userId
    );
  if (!existing) {
    return null;
  }
  const fields = [];
  const values = [];
  if (updates.name !== undefined) {
    fields.push("name = ?");
    values.push(updates.name);
  }
  if (
    updates.competition_id !== undefined
  ) {
    fields.push("competition_id = ?");
    values.push(updates.competition_id);
  }
  if (updates.season !== undefined) {
    fields.push("season = ?");
    values.push(updates.season);
  }
  if (updates.format !== undefined) {
    fields.push("format = ?");
    values.push(updates.format);
  }
  if (
    updates.season_status !== undefined
  ) {
    fields.push("season_status = ?");
    values.push(updates.season_status);
  }
  if (
    updates.registration_status !== undefined
  ) {
    fields.push("registration_status = ?");
    values.push(updates.registration_status);
  }
  if (updates.champion !== undefined) {
    fields.push("champion = ?");
    values.push(updates.champion);
  }
  if (
    updates.champion_name !== undefined
  ) {
    fields.push("champion_name = ?");
    values.push(updates.champion_name);
  }
  if (updates.completed_at !== undefined) {
    fields.push("completed_at = ?");
    values.push(updates.completed_at);
  }
  if (updates.start_date !== undefined) {
    fields.push("start_date = ?");
    values.push(updates.start_date);
  }
  if (updates.end_date !== undefined) {
    fields.push("end_date = ?");
    values.push(updates.end_date);
  }
  if (updates.match_days !== undefined) {
    fields.push("match_days = ?");
    values.push(
      typeof updates.match_days === "string" ?
      updates.match_days :
      JSON.stringify(updates.match_days)
    );
  }
  if (
    updates.tournament_image !== undefined
  ) {
    fields.push("tournament_image = ?");
    values.push(updates.tournament_image);
  }
  if (
    updates.tournament_image_public_id !== undefined
  ) {
    fields.push(
      "tournament_image_public_id = ?"
    );
    values.push(
      updates.tournament_image_public_id
    );
  }
  if (updates.settings !== undefined) {
    fields.push("settings = ?");
    values.push(
      typeof updates.settings === "string" ?
      updates.settings :
      JSON.stringify(updates.settings)
    );
  }
  if (updates.prize_money !== undefined) {
  fields.push("prize_money = ?");
  values.push(
    updates.prize_money === null ||
    updates.prize_money === "" ?
    null :
    typeof updates.prize_money === "string" ?
    updates.prize_money :
    JSON.stringify(updates.prize_money)
  );
}
  if (
    updates.access_type !== undefined
  ) {
    fields.push("access_type = ?");
    values.push(updates.access_type);
  }
  if (updates.is_public !== undefined) {
    fields.push("is_public = ?");
    values.push(
      updates.is_public ? 1 : 0
    );
  }
  if (!fields.length) {
    return existing;
  }
  fields.push("updated_at = ?");
  values.push(Date.now());
  values.push(id);
  await db
    .prepare(`
      UPDATE tournaments
      SET ${fields.join(", ")}
      WHERE id = ?
    `)
    .bind(...values)
    .run();
  return await getTournamentForUser(
    db,
    id,
    userId
  );
}
export async function deleteTournament(
  db,
  id
) {
  await db
    .prepare(`
      DELETE FROM matches
      WHERE tournament_id = ?
    `)
    .bind(id)
    .run();
  
  await db
    .prepare(`
      DELETE FROM tournament_players
      WHERE tournament_id = ?
    `)
    .bind(id)
    .run();
  
  await db
    .prepare(`
      DELETE FROM tournaments
      WHERE id = ?
    `)
    .bind(id)
    .run();
  
  return true;
}
export async function getMyTeams(
  db,
  userId
) {
  const result =
    await db
    .prepare(`
        SELECT
          id,
          owner_uid,
          name,
          logo,
          created_at,
          updated_at
        FROM teams
        WHERE owner_uid = ?
        ORDER BY created_at ASC
      `)
    .bind(userId)
    .all();
  
  return result.results || [];
}
export async function getTeam(
  db,
  id,
  userId
) {
  return await db
    .prepare(`
      SELECT *
      FROM teams
      WHERE id = ?
      AND owner_uid = ?
    `)
    .bind(
      id,
      userId
    )
    .first();
}
export async function getTeams(
  db,
  userId
) {
  const result =
    await db
    .prepare(`
        SELECT *
        FROM teams
        WHERE owner_uid = ?
        ORDER BY created_at ASC
      `)
    .bind(userId)
    .all();
  
  return result.results || [];
}
export async function getTeamOwnerContact(
  db,
  teamId
) {
  return await db
    .prepare(`
      SELECT
        t.id AS team_id,
        t.name AS team_name,
        u.username,
        u.phone
      FROM teams t
      LEFT JOIN users u
        ON u.id = t.owner_uid
      WHERE t.id = ?
      LIMIT 1
    `)
    .bind(teamId)
    .first();
}
export async function createTeam(
  db,
  team,
  userId,
  userRole
) {
  const countResult =
    await db
    .prepare(`
        SELECT COUNT(*) AS count
        FROM teams
        WHERE owner_uid = ?
      `)
    .bind(userId)
    .first();
  
  const teamCount =
    Number(countResult?.count) || 0;
  
  const maxTeams =
    userRole === "admin" ?
    20 :
    1;
  
  if (teamCount >= maxTeams) {
    return {
      success: false,
      message: userRole === "admin" ?
        "You can create a maximum of 20 teams." : "You can create only one team."
    };
  }
  
  const teamName =
    String(team.name || "").trim();
  
  if (!teamName) {
    return {
      success: false,
      message: "Team name is required."
    };
  }
  
  const existingTeam =
    await db
    .prepare(`
        SELECT id
        FROM teams
        WHERE LOWER(TRIM(name)) =
              LOWER(TRIM(?))
        LIMIT 1
      `)
    .bind(teamName)
    .first();
  
  if (existingTeam) {
    return {
      success: false,
      message: "A team with this name already exists."
    };
  }
  
  try {
    await db
      .prepare(`
        INSERT INTO teams (
          id,
          owner_uid,
          name,
          logo,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?)
      `)
      .bind(
        team.id,
        userId,
        teamName,
        team.logo || null,
        team.created_at,
        team.updated_at ||
        team.created_at
      )
      .run();
    
  } catch (error) {
    if (
      String(error.message || "")
      .toLowerCase()
      .includes("unique")
    ) {
      return {
        success: false,
        message: "A team with this name already exists."
      };
    }
    
    throw error;
  }
  
  const createdTeam =
    await db
    .prepare(`
        SELECT *
        FROM teams
        WHERE id = ?
        AND owner_uid = ?
      `)
    .bind(
      team.id,
      userId
    )
    .first();
  
  return {
    success: true,
    team: createdTeam
  };
}
export async function updateTeam(
  db,
  id,
  updates,
  userId
) {
  const team =
    await db
    .prepare(`
        SELECT *
        FROM teams
        WHERE id = ?
        AND owner_uid = ?
      `)
    .bind(
      id,
      userId
    )
    .first();
  
  if (!team) {
    return null;
  }
  
  const fields = [];
  const values = [];
  
  if (
    updates.name !== undefined
  ) {
    fields.push("name = ?");
    values.push(updates.name);
  }
  
  if (
    updates.logo !== undefined
  ) {
    fields.push("logo = ?");
    values.push(updates.logo);
  }
  
  if (
    updates.updated_at !== undefined
  ) {
    fields.push("updated_at = ?");
    values.push(updates.updated_at);
  }
  
  if (
    updates.last_edited_at !== undefined
  ) {
    fields.push("last_edited_at = ?");
    values.push(
      updates.last_edited_at
    );
  }
  
  if (!fields.length) {
    return team;
  }
  
  values.push(id);
  values.push(userId);
  
  await db
    .prepare(`
      UPDATE teams
      SET ${fields.join(", ")}
      WHERE id = ?
      AND owner_uid = ?
    `)
    .bind(...values)
    .run();
  
  return await getTeam(
    db,
    id,
    userId
  );
}
export async function deleteTeam(
  db,
  id,
  userId
) {
  const team =
    await db
    .prepare(`
        SELECT id
        FROM teams
        WHERE id = ?
        AND owner_uid = ?
      `)
    .bind(
      id,
      userId
    )
    .first();
  
  if (!team) {
    return {
      success: false,
      message: "Team not found or access denied."
    };
  }
  
  const participation =
    await db
    .prepare(`
        SELECT 1
        FROM tournament_players
        WHERE team_id = ?
        LIMIT 1
      `)
    .bind(id)
    .first();
  
  if (participation) {
    return {
      success: false,
      message: "This team cannot be deleted because it has participated in a tournament."
    };
  }
  
  await db
    .prepare(`
      DELETE FROM teams
      WHERE id = ?
      AND owner_uid = ?
    `)
    .bind(
      id,
      userId
    )
    .run();
  
  return {
    success: true,
    message: "Team deleted successfully."
  };
}

export async function getMatch(db, id) {
  return await db
    .prepare(`
      SELECT *
      FROM matches
      WHERE id = ?
    `)
    .bind(id)
    .first();
}

export async function getMatches(
  db,
  tournamentId
) {
  const result =
    await db
    .prepare(`
        SELECT *
        FROM matches
        WHERE tournament_id = ?
        ORDER BY created_at ASC
      `)
    .bind(tournamentId)
    .all();
  
  return result.results || [];
}
export async function createMatch(
  db,
  match
) {
  await db
    .prepare(`
      INSERT INTO matches (
        id,
        tournament_id,
        home_team_id,
        away_team_id,
        home_score,
        away_score,
        played,
        played_at,
        match_type,
        group_id,
        round,
        round_index,
        slot,
        winner_team_id,
        scheduled_at,
        created_at,
        updated_at,
        submission_status,
        leg,
        home_rating_change,
        away_rating_change
      )
      VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      )
    `)
    .bind(
      match.id,
      match.tournament_id,
      match.home_team_id || null,
      match.away_team_id || null,
      match.home_score ?? null,
      match.away_score ?? null,
      match.played ?? 0,
      match.played_at || null,
      match.match_type,
      match.group_id || null,
      match.round || null,
      match.round_index ?? null,
      match.slot ?? null,
      match.winner_team_id || null,
      match.scheduled_at || null,
      match.created_at,
      match.updated_at || null,
      match.submission_status || null,
      match.leg ?? 1,
      match.home_rating_change ?? 0,
      match.away_rating_change ?? 0
    )
    .run();
  
  return match;
}
export async function updateMatch(db, id, updates) {
  const fields = [];
  const values = [];
  if (updates.home_team_id !== undefined) {
    fields.push("home_team_id = ?");
    values.push(updates.home_team_id);
  }
  if (updates.away_team_id !== undefined) {
    fields.push("away_team_id = ?");
    values.push(updates.away_team_id);
  }
  if (updates.home_score !== undefined) {
    fields.push("home_score = ?");
    values.push(updates.home_score);
  }
  if (updates.away_score !== undefined) {
    fields.push("away_score = ?");
    values.push(updates.away_score);
  }
  if (updates.played !== undefined) {
    fields.push("played = ?");
    values.push(updates.played);
  }
  if (updates.played_at !== undefined) {
    fields.push("played_at = ?");
    values.push(updates.played_at);
  }
  if (updates.match_type !== undefined) {
    fields.push("match_type = ?");
    values.push(updates.match_type);
  }
  if (updates.group_id !== undefined) {
    fields.push("group_id = ?");
    values.push(updates.group_id);
  }
  if (updates.round !== undefined) {
    fields.push("round = ?");
    values.push(updates.round);
  }
  if (updates.round_index !== undefined) {
    fields.push("round_index = ?");
    values.push(updates.round_index);
  }
  if (updates.slot !== undefined) {
    fields.push("slot = ?");
    values.push(updates.slot);
  }
  if (updates.winner_team_id !== undefined) {
    fields.push("winner_team_id = ?");
    values.push(updates.winner_team_id);
  }
  if (updates.scheduled_at !== undefined) {
    fields.push("scheduled_at = ?");
    values.push(updates.scheduled_at);
  }
  if (!fields.length) {
    return await getMatch(db, id);
  }
  fields.push("updated_at = ?");
  values.push(Date.now());
  values.push(id);
  await db
    .prepare(`
      UPDATE matches
      SET ${fields.join(", ")}
      WHERE id = ?
    `)
    .bind(...values)
    .run();
  return await getMatch(db, id);
}
export async function deleteMatch(db, id) {
  await db
    .prepare(`
      DELETE FROM matches
      WHERE id = ?
    `)
    .bind(id)
    .run();
  return true;
}

export async function getTeamsByTournament(
  db,
  tournamentId
) {
  const result = await db
    .prepare(`
      SELECT id, name, logo
      FROM teams
      WHERE id IN (
        SELECT team_id
        FROM tournament_players
        WHERE tournament_id = ?
      )
      OR id IN (
        SELECT home_team_id
        FROM matches
        WHERE tournament_id = ?
      )
      OR id IN (
        SELECT away_team_id
        FROM matches
        WHERE tournament_id = ?
      )
      ORDER BY name ASC
    `)
    .bind(
      tournamentId,
      tournamentId,
      tournamentId
    )
    .all();
  return result.results || [];
}
export async function createMatchesBatch(
  db,
  matches
) {
  if (
    !Array.isArray(matches) ||
    !matches.length
  ) {
    return;
  }
  
  const statements =
    matches.map(match =>
      db
      .prepare(`
          INSERT INTO matches (
            id,
            tournament_id,
            home_team_id,
            away_team_id,
            home_score,
            away_score,
            played,
            played_at,
            match_type,
            group_id,
            round,
            round_index,
            slot,
            winner_team_id,
            scheduled_at,
            created_at,
            updated_at,
            submission_status,
            leg,
            home_rating_change,
            away_rating_change
          )
          VALUES (
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
          )
        `)
      .bind(
        match.id,
        match.tournament_id,
        match.home_team_id || null,
        match.away_team_id || null,
        match.home_score ?? null,
        match.away_score ?? null,
        match.played ?? 0,
        match.played_at || null,
        match.match_type,
        match.group_id || null,
        match.round || null,
        match.round_index ?? null,
        match.slot ?? null,
        match.winner_team_id || null,
        match.scheduled_at || null,
        match.created_at,
        match.updated_at || null,
        match.submission_status || null,
        match.leg ?? 1,
        match.home_rating_change ?? 0,
        match.away_rating_change ?? 0
      )
    );
  
  await db.batch(statements);
}


export async function getTournamentPlayer(
  db,
  tournamentId,
  userId,
  teamId
) {
  return await db
    .prepare(`
      SELECT
        tp.*,
        u.username,
        t.name AS team_name,
        t.logo AS team_logo
      FROM tournament_players tp
      LEFT JOIN users u
        ON u.id = tp.user_id
      LEFT JOIN teams t
        ON t.id = tp.team_id
      WHERE tp.tournament_id = ?
      AND tp.user_id = ?
      AND tp.team_id = ?
    `)
    .bind(
      tournamentId,
      userId,
      teamId
    )
    .first();
}

export async function getTournamentPlayers(
  db,
  tournamentId
) {
  const result = await db
    .prepare(`
      SELECT
        tp.*,
        u.username,
        t.name AS team_name,
        t.logo AS team_logo
      FROM tournament_players tp
      LEFT JOIN users u
        ON u.id = tp.user_id
      LEFT JOIN teams t
        ON t.id = tp.team_id
      WHERE tp.tournament_id = ?
      ORDER BY tp.joined_at ASC
    `)
    .bind(tournamentId)
    .all();

  return result.results || [];
}

export async function getTournamentPlayersByUser(
  db,
  tournamentId,
  userId
) {
  const result = await db
    .prepare(`
      SELECT
        tp.*,
        u.username,
        t.name AS team_name,
        t.logo AS team_logo
      FROM tournament_players tp
      LEFT JOIN users u
        ON u.id = tp.user_id
      LEFT JOIN teams t
        ON t.id = tp.team_id
      WHERE tp.tournament_id = ?
      AND tp.user_id = ?
      ORDER BY tp.joined_at ASC
    `)
    .bind(
      tournamentId,
      userId
    )
    .all();

  return result.results || [];
}

export async function updateTournamentPlayer(
  db,
  tournamentId,
  userId,
  updates
) {
  const fields = [];
  const values = [];
  
  if (updates.team_id !== undefined) {
    fields.push("team_id = ?");
    values.push(updates.team_id);
  }
  
  if (updates.status !== undefined) {
    fields.push("status = ?");
    values.push(updates.status);
  }
  
  if (
    updates.registration_status !== undefined
  ) {
    fields.push("registration_status = ?");
    values.push(
      updates.registration_status
    );
  }
  
  if (updates.joined_at !== undefined) {
    fields.push("joined_at = ?");
    values.push(updates.joined_at);
  }
  
  if (updates.responded_at !== undefined) {
    fields.push("responded_at = ?");
    values.push(updates.responded_at);
  }
  
  if (
    updates.has_new_invitation !== undefined
  ) {
    fields.push(
      "has_new_invitation = ?"
    );
    values.push(
      updates.has_new_invitation
    );
  }
  
  if (
    updates.invitation_count !== undefined
  ) {
    fields.push(
      "invitation_count = ?"
    );
    values.push(
      updates.invitation_count
    );
  }
  
  if (!fields.length) {
    return await getTournamentPlayer(
      db,
      tournamentId,
      userId
    );
  }
  
  values.push(tournamentId);
  values.push(userId);
  
  await db
    .prepare(`
      UPDATE tournament_players
      SET ${fields.join(", ")}
      WHERE tournament_id = ?
      AND user_id = ?
    `)
    .bind(...values)
    .run();
  
  return await getTournamentPlayer(
    db,
    tournamentId,
    userId
  );
}

export async function updateTournamentPlayerStats(
  db,
  tournamentId,
  teamId,
  stats
) {
  const fields = [];
  const values = [];
  
  if (stats.played !== undefined) {
    fields.push("played = ?");
    values.push(stats.played);
  }
  
  if (stats.wins !== undefined) {
    fields.push("wins = ?");
    values.push(stats.wins);
  }
  
  if (stats.draws !== undefined) {
    fields.push("draws = ?");
    values.push(stats.draws);
  }
  
  if (stats.losses !== undefined) {
    fields.push("losses = ?");
    values.push(stats.losses);
  }
  
  if (stats.gf !== undefined) {
    fields.push("gf = ?");
    values.push(stats.gf);
  }
  
  if (stats.ga !== undefined) {
    fields.push("ga = ?");
    values.push(stats.ga);
  }
  
  if (stats.points !== undefined) {
    fields.push("points = ?");
    values.push(stats.points);
  }
  
  if (!fields.length) {
    return null;
  }
  
  fields.push("updated_at = ?");
  values.push(Date.now());
  
  values.push(tournamentId);
  values.push(teamId);
  
  await db
    .prepare(`
      UPDATE tournament_players
      SET ${fields.join(", ")}
      WHERE tournament_id = ?
      AND team_id = ?
    `)
    .bind(...values)
    .run();
  
  return await db
    .prepare(`
      SELECT *
      FROM tournament_players
      WHERE tournament_id = ?
      AND team_id = ?
    `)
    .bind(
      tournamentId,
      teamId
    )
    .first();
}

export async function getTournamentPlayerByTeam(
  db,
  tournamentId,
  teamId
) {
  return await db
    .prepare(`
      SELECT *
      FROM tournament_players
      WHERE tournament_id = ?
      AND team_id = ?
    `)
    .bind(
      tournamentId,
      teamId
    )
    .first();
}

export async function updateMatchResultAtomic(
  db,
  matchId,
  matchUpdates,
  homeTeamId,
  awayTeamId,
  homeStats,
  awayStats,
  tournamentId,
  updatePlayerStats = true,
  matchType = "league"
) {
  const now = Date.now();
  const existingMatch = await db
    .prepare(`
      SELECT
        home_rating_change,
        away_rating_change,
        played
      FROM matches
      WHERE id = ?
      AND tournament_id = ?
    `)
    .bind(
      matchId,
      tournamentId
    )
    .first();
  const homePlayer = await db
    .prepare(`
      SELECT user_id
      FROM tournament_players
      WHERE tournament_id = ?
      AND team_id = ?
      LIMIT 1
    `)
    .bind(
      tournamentId,
      homeTeamId
    )
    .first();
  const awayPlayer = await db
    .prepare(`
      SELECT user_id
      FROM tournament_players
      WHERE tournament_id = ?
      AND team_id = ?
      LIMIT 1
    `)
    .bind(
      tournamentId,
      awayTeamId
    )
    .first();
  const statements = [];
  let homeRatingChange = 0;
  let awayRatingChange = 0;
  const canRate =
    matchType !== "friendly" &&
    matchUpdates.played &&
    homePlayer?.user_id &&
    awayPlayer?.user_id &&
    homePlayer.user_id !== awayPlayer.user_id;
  if (canRate) {
    const homeUser = await db
      .prepare(`
        SELECT rating
        FROM users
        WHERE id = ?
      `)
      .bind(
        homePlayer.user_id
      )
      .first();
    const awayUser = await db
      .prepare(`
        SELECT rating
        FROM users
        WHERE id = ?
      `)
      .bind(
        awayPlayer.user_id
      )
      .first();
    if (homeUser && awayUser) {
      let homeRating =
        homeUser.rating ?? 1500;
      let awayRating =
        awayUser.rating ?? 1500;
      if (existingMatch?.played) {
        homeRating -=
          existingMatch.home_rating_change || 0;
        awayRating -=
          existingMatch.away_rating_change || 0;
      }
      const elo =
        calculateElo(
          homeRating,
          awayRating,
          matchUpdates.home_score,
          matchUpdates.away_score
        );
      homeRatingChange =
        elo.homeChange;
      awayRatingChange =
        elo.awayChange;
      statements.push(
        db
        .prepare(`
          UPDATE users
          SET rating = ?
          WHERE id = ?
        `)
        .bind(
          homeRating + homeRatingChange,
          homePlayer.user_id
        ),
        db
        .prepare(`
          UPDATE users
          SET rating = ?
          WHERE id = ?
        `)
        .bind(
          awayRating + awayRatingChange,
          awayPlayer.user_id
        )
      );
    }
  }
  statements.push(
    db
    .prepare(`
      UPDATE matches
      SET
        home_score = ?,
        away_score = ?,
        played = ?,
        played_at = ?,
        winner_team_id = ?,
        stats = ?,
        home_rating_change = ?,
        away_rating_change = ?,
        updated_at = ?
      WHERE id = ?
      AND tournament_id = ?
    `)
    .bind(
      matchUpdates.home_score,
      matchUpdates.away_score,
      matchUpdates.played,
      matchUpdates.played_at,
      matchUpdates.winner_team_id,
      matchUpdates.stats || null,
      homeRatingChange,
      awayRatingChange,
      now,
      matchId,
      tournamentId
    )
  );
  if (
    updatePlayerStats &&
    homeStats &&
    awayStats
  ) {
    statements.push(
      db
      .prepare(`
        UPDATE tournament_players
        SET
          played = ?,
          wins = ?,
          draws = ?,
          losses = ?,
          gf = ?,
          ga = ?,
          points = ?
        WHERE tournament_id = ?
        AND team_id = ?
      `)
      .bind(
        homeStats.played,
        homeStats.wins,
        homeStats.draws,
        homeStats.losses,
        homeStats.gf,
        homeStats.ga,
        homeStats.points,
        tournamentId,
        homeTeamId
      ),
      db
      .prepare(`
        UPDATE tournament_players
        SET
          played = ?,
          wins = ?,
          draws = ?,
          losses = ?,
          gf = ?,
          ga = ?,
          points = ?
        WHERE tournament_id = ?
        AND team_id = ?
      `)
      .bind(
        awayStats.played,
        awayStats.wins,
        awayStats.draws,
        awayStats.losses,
        awayStats.gf,
        awayStats.ga,
        awayStats.points,
        tournamentId,
        awayTeamId
      )
    );
  }
  await db.batch(statements);
  const updatedMatch =
    await db
    .prepare(`
      SELECT *
      FROM matches
      WHERE id = ?
      AND tournament_id = ?
    `)
    .bind(
      matchId,
      tournamentId
    )
    .first();
  let updatedHomePlayer = null;
  let updatedAwayPlayer = null;
  if (updatePlayerStats) {
    [
      updatedHomePlayer,
      updatedAwayPlayer
    ] = await Promise.all([
      db
      .prepare(`
        SELECT
          tp.*,
          tm.name AS team_name,
          tm.logo AS team_logo
        FROM tournament_players tp
        INNER JOIN teams tm
          ON tm.id = tp.team_id
        WHERE tp.tournament_id = ?
        AND tp.team_id = ?
      `)
      .bind(
        tournamentId,
        homeTeamId
      )
      .first(),
      db
      .prepare(`
        SELECT
          tp.*,
          tm.name AS team_name,
          tm.logo AS team_logo
        FROM tournament_players tp
        INNER JOIN teams tm
          ON tm.id = tp.team_id
        WHERE tp.tournament_id = ?
        AND tp.team_id = ?
      `)
      .bind(
        tournamentId,
        awayTeamId
      )
      .first()
    ]);
  }
  return {
    match: updatedMatch,
    players: updatePlayerStats ? [
      updatedHomePlayer,
      updatedAwayPlayer
    ] : []
  };
}
export async function getTournament(
  db,
  tournamentId
) {
  return await db
    .prepare(`
      SELECT *
      FROM tournaments
      WHERE id = ?
      LIMIT 1
    `)
    .bind(tournamentId)
    .first();
}


export async function getMatchSubmission(
  db,
  tournamentId,
  submissionId
) {
  return await db.prepare(`
    SELECT
      ms.*,
      u.username AS submitter_username,
      t.name AS team_name,
      t.logo AS team_logo
    FROM match_submissions ms
    LEFT JOIN users u
      ON u.id = ms.submitted_by
    LEFT JOIN teams t
      ON t.id = ms.team_id
    WHERE ms.tournament_id = ?
    AND ms.id = ?
    LIMIT 1
  `).bind(
    tournamentId,
    submissionId
  ).first();
}

export async function getPlayerMatchSubmission(
  db,
  tournamentId,
  matchId,
  userId
) {
  return await db.prepare(`
    SELECT
      ms.*,
      u.username,
      t.name AS team_name,
      t.logo AS team_logo
    FROM match_submissions ms
    LEFT JOIN users u
      ON u.id = ms.submitted_by
    LEFT JOIN teams t
      ON t.id = ms.team_id
    WHERE ms.tournament_id = ?
    AND ms.match_id = ?
    AND ms.submitted_by = ?
    ORDER BY ms.created_at DESC
    LIMIT 1
  `).bind(
    tournamentId,
    matchId,
    userId
  ).first();
}
export async function getMatchSubmissions(
  db,
  tournamentId,
  matchId
) {
  const result =
    await db.prepare(`
      SELECT
        ms.*,
        u.username,
        t.name AS team_name,
        t.logo AS team_logo
      FROM match_submissions ms
      LEFT JOIN users u
        ON u.id = ms.submitted_by
      LEFT JOIN teams t
        ON t.id = ms.team_id
      WHERE ms.tournament_id = ?
      AND ms.match_id = ?
      ORDER BY ms.created_at DESC
    `).bind(
      tournamentId,
      matchId
    ).all();
  
  return result.results || [];
}
export async function getMatchSubmissionTeams(
  db,
  tournamentId,
  submissionId
) {
  return await db.prepare(`
    SELECT
      ms.id AS submission_id,
      ms.match_id,
      ms.tournament_id,
      ms.submitted_by,
      ms.home_goals,
      ms.away_goals,
      ms.team_id,
      ms.status,
      u.username AS submitter_username,
      ht.id AS home_team_id,
      ht.name AS home_team_name,
      at.id AS away_team_id,
      at.name AS away_team_name
    FROM match_submissions ms
    LEFT JOIN users u
      ON u.id = ms.submitted_by
    LEFT JOIN matches m
      ON m.id = ms.match_id
    LEFT JOIN teams ht
      ON ht.id = m.home_team_id
    LEFT JOIN teams at
      ON at.id = m.away_team_id
    WHERE ms.tournament_id = ?
      AND ms.id = ?
    LIMIT 1
  `).bind(
    tournamentId,
    submissionId
  ).first();
}

export async function createMatchSubmission(
  db,
  submission
) {
  await db.prepare(`
    INSERT INTO match_submissions (
      id,
      tournament_id,
      match_id,
      submitted_by,
      team_id,
      home_goals,
      away_goals,
      screenshot,
      screenshot_public_id,
      stats,
      status,
      created_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
  `).bind(
    submission.id,
    submission.tournament_id,
    submission.match_id,
    submission.submitted_by,
    submission.team_id,
    submission.home_goals,
    submission.away_goals,
    submission.screenshot || null,
    submission.screenshot_public_id || null,
    submission.stats || null,
    submission.created_at
  ).run();
  
  return await getMatchSubmission(
    db,
    submission.tournament_id,
    submission.id
  );
}

export async function getPendingMatchSubmission(
  db,
  tournamentId,
  matchId,
  userId
) {
  return await db.prepare(`
    SELECT id
    FROM match_submissions
    WHERE tournament_id = ?
    AND match_id = ?
    AND submitted_by = ?
    AND status = 'pending'
    LIMIT 1
  `).bind(
    tournamentId,
    matchId,
    userId
  ).first();
}

export async function updateMatchSubmission(
  db,
  tournamentId,
  submissionId,
  updates
) {
  const fields = [];
  const values = [];
  
  if (updates.status !== undefined) {
    fields.push("status = ?");
    values.push(updates.status);
  }
  
  if (updates.reviewed_at !== undefined) {
    fields.push("reviewed_at = ?");
    values.push(updates.reviewed_at);
  }
  
  if (updates.reviewed_by !== undefined) {
    fields.push("reviewed_by = ?");
    values.push(updates.reviewed_by);
  }
  
  if (updates.rejection_reason !== undefined) {
    fields.push("rejection_reason = ?");
    values.push(updates.rejection_reason);
  }
  
  if (!fields.length) {
    return await getMatchSubmission(
      db,
      tournamentId,
      submissionId
    );
  }
  
  values.push(
    tournamentId,
    submissionId
  );
  
  await db.prepare(`
    UPDATE match_submissions
    SET ${fields.join(", ")}
    WHERE tournament_id = ?
    AND id = ?
  `).bind(...values).run();
  
  return await getMatchSubmission(
    db,
    tournamentId,
    submissionId
  );
}

export async function getAllCompetitions(db) {
  const result = await db
    .prepare(`
      SELECT *
      FROM competitions
      ORDER BY created_at DESC
    `)
    .all();
  
  return result.results || [];
}

export async function getTournamentsByOwnerAndCompetition(
  db,
  adminUid,
  competitionId
) {
  const result = await db
    .prepare(`
      SELECT *
      FROM tournaments
      WHERE admin_uid = ?
      AND competition_id = ?
      ORDER BY created_at DESC
    `)
    .bind(
      adminUid,
      competitionId
    )
    .all();
  
  return result.results || [];
}

export async function getTournamentsByCompetition(
  db,
  competitionId
) {
  const result = await db
    .prepare(`
      SELECT *
      FROM tournaments
      WHERE competition_id = ?
      ORDER BY created_at DESC
    `)
    .bind(competitionId)
    .all();
  
  return result.results || [];
}


export async function createNotice(
  db,
  notice
) {
  await db.prepare(`
    INSERT INTO notices (
      id,
      title,
      content,
      category,
      images,
      published,
      expires_at,
      created_at,
      updated_at,
      created_by
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    notice.id,
    notice.title,
    notice.content,
    notice.category,
    JSON.stringify(notice.images || []),
    notice.published ? 1 : 0,
    notice.expires_at,
    notice.created_at,
    notice.updated_at,
    notice.created_by
  ).run();
  
  return notice;
}

export async function getPublishedNotices(
  db,
  now
) {
  const result =
    await db.prepare(`
      SELECT *
      FROM notices
      WHERE published = 1
      AND (
        expires_at IS NULL
        OR expires_at > ?
      )
      ORDER BY created_at DESC
    `).bind(now).all();
  
  return (result.results || []).map(
    notice => ({
      ...notice,
      published: Number(notice.published) === 1,
      images: notice.images ?
        JSON.parse(notice.images) : []
    })
  );
}

export async function getNotice(
  db,
  id
) {
  const notice =
    await db.prepare(`
      SELECT *
      FROM notices
      WHERE id = ?
      LIMIT 1
    `).bind(id).first();
  
  if (!notice) return null;
  
  return {
    ...notice,
    published: Number(notice.published) === 1,
    images: notice.images ?
      JSON.parse(notice.images) : []
  };
}
export async function updateNotice(
  db,
  id,
  notice
) {
  await db.prepare(`
    UPDATE notices
    SET
      title = ?,
      content = ?,
      category = ?,
      images = ?,
      published = ?,
      expires_at = ?,
      updated_at = ?
    WHERE id = ?
  `).bind(
    notice.title,
    notice.content,
    notice.category,
    JSON.stringify(notice.images || []),
    notice.published ? 1 : 0,
    notice.expires_at,
    notice.updated_at,
    id
  ).run();
  
  return await getNotice(db, id);
}

export async function getExpiredNotices(
  db,
  now
) {
  const result =
    await db.prepare(`
      SELECT *
      FROM notices
      WHERE expires_at IS NOT NULL
      AND expires_at <= ?
    `).bind(now).all();
  
  return (result.results || []).map(
    notice => ({
      ...notice,
      published: Number(notice.published) === 1,
      images: notice.images ?
        JSON.parse(notice.images) : []
    })
  );
}

export async function deleteNotice(
  db,
  id
) {
  await db.prepare(`
    DELETE FROM notices
    WHERE id = ?
  `).bind(id).run();
  
  return true;
}
export async function getNoticeChanges(
  db,
  since
) {
  const result =
    await db.prepare(`
      SELECT
        id,
        notice_id,
        action,
        created_at
      FROM notice_changes
      WHERE id > ?
      ORDER BY id ASC
    `).bind(
      since
    ).all();
  
  return result.results || [];
}
export async function getNoticesByIds(
  db,
  ids
) {
  if (!ids.length) {
    return [];
  }
  
  const placeholders =
    ids.map(() => "?").join(",");
  
  const result =
    await db.prepare(`
      SELECT *
      FROM notices
      WHERE id IN (${placeholders})
    `).bind(
      ...ids
    ).all();
  
  return (result.results || []).map(
    notice => ({
      ...notice,
      published: Number(notice.published) === 1,
      images: notice.images ?
        JSON.parse(notice.images) : []
    })
  );
}


export async function getHallOfFame(db) {
  const result =
    await db.prepare(`
      SELECT
        id,
        categories,
        updated_at
      FROM hall_of_fame
      WHERE id = 1
      LIMIT 1
    `).first();
  
  if (!result) {
    return {
      categories: [],
      updated_at: null
    };
  }
  
  return {
    categories: result.categories ?
      JSON.parse(result.categories) : [],
    updated_at: result.updated_at
  };
}
export async function updateHallOfFame(
  db,
  categories,
  updatedAt
) {
  await db.prepare(`
    INSERT INTO hall_of_fame (
      id,
      categories,
      updated_at
    )
    VALUES (1, ?, ?)
    ON CONFLICT(id)
    DO UPDATE SET
      categories = excluded.categories,
      updated_at = excluded.updated_at
  `).bind(
    JSON.stringify(categories),
    updatedAt
  ).run();
  
  return await getHallOfFame(db);
}
export async function getHallOfFameChanges(
  db,
  since
) {
  const result =
    await db.prepare(`
      SELECT
        id,
        updated_at
      FROM hall_of_fame_changes
      WHERE id > ?
      ORDER BY id ASC
    `).bind(
      since
    ).all();
  
  return result.results || [];
}

export async function getUserProfile(
  db,
  userId
) {
  const [
    user,
    teams
  ] = await Promise.all([
    db
      .prepare(`
        SELECT
          username,
          phone,
          profile_pic,
          payout_account_name,
          payout_account_number,
          payout_bank_name
        FROM users
        WHERE id = ?
        LIMIT 1
      `)
      .bind(userId)
      .first(),
    db
      .prepare(`
        SELECT
          id,
          name,
          logo
        FROM teams
        WHERE owner_uid = ?
        ORDER BY created_at ASC
      `)
      .bind(userId)
      .all()
  ]);

  if (!user) {
    return null;
  }

  return {
    username: user.username,
    phone: user.phone || "",
    profile_pic: user.profile_pic || null,
    payout_account_name:
      user.payout_account_name || "",
    payout_account_number:
      user.payout_account_number || "",
    payout_bank_name:
      user.payout_bank_name || "",
    teams: teams.results || []
  };
}

export async function updateUserProfile(
  db,
  userId,
  updates
) {
  const user = await getUserById(
    db,
    userId
  );

  if (!user) {
    return null;
  }

  const fields = [];
  const values = [];

  if (updates.username !== undefined) {
    const username =
      String(updates.username || "").trim();

    if (!username) {
      return {
        success: false,
        message: "Username is required."
      };
    }

    const existingUser = await db
      .prepare(`
        SELECT id
        FROM users
        WHERE LOWER(username) = LOWER(?)
          AND id != ?
        LIMIT 1
      `)
      .bind(username, userId)
      .first();

    if (existingUser) {
      return {
        success: false,
        message: "Username is already taken."
      };
    }

    fields.push("username = ?");
    values.push(username);
  }

  if (updates.phone !== undefined) {
    const phone =
      String(updates.phone || "").trim();

    fields.push("phone = ?");
    values.push(phone || null);
  }

  const payoutFields = [
    "payout_account_name",
    "payout_account_number",
    "payout_bank_name"
  ];

  for (const field of payoutFields) {
    if (updates[field] !== undefined) {
      const value =
        String(updates[field] || "").trim();

      if (value.length > 100) {
        return {
          success: false,
          message: `${field.replaceAll("_", " ")} cannot exceed 100 characters.`
        };
      }

      fields.push(`${field} = ?`);
      values.push(value || null);
    }
  }

  if (
    updates.payout_account_number !== undefined
  ) {
    const accountNumber =
      String(
        updates.payout_account_number || ""
      ).trim();

    if (
      accountNumber &&
      !/^\d{10}$/.test(accountNumber)
    ) {
      return {
        success: false,
        message: "Bank account number must contain exactly 10 digits."
      };
    }
  }

  if (updates.profile_pic !== undefined) {
    fields.push("profile_pic = ?");
    values.push(updates.profile_pic || null);
  }

  if (
    updates.profile_pic_public_id !== undefined
  ) {
    fields.push("profile_pic_public_id = ?");
    values.push(
      updates.profile_pic_public_id || null
    );
  }

  if (!fields.length) {
    return {
      success: true,
      user
    };
  }

  values.push(userId);

  await db
    .prepare(`
      UPDATE users
      SET ${fields.join(", ")}
      WHERE id = ?
    `)
    .bind(...values)
    .run();

  const updatedUser = await getUserById(
    db,
    userId
  );

  return {
    success: true,
    user: updatedUser
  };
}
export async function createGroupsBatch(
  db,
  groups
) {
  if (!groups?.length) {
    return;
  }
  
  const statements = groups.map(group =>
    db.prepare(`
      INSERT INTO groups (
        id,
        tournament_id,
        name,
        created_at
      )
      VALUES (?, ?, ?, ?)
    `).bind(
      group.id,
      group.tournament_id,
      group.name,
      group.created_at
    )
  );
  
  await db.batch(statements);
}
export async function deleteTournamentCupData(
  db,
  tournamentId
) {
  await db.batch([
    db.prepare(`
      DELETE FROM matches
      WHERE tournament_id = ?
      AND match_type IN (
        'group',
        'knockout',
        'third_place',
        'final'
      )
    `).bind(tournamentId),
    
    db.prepare(`
      DELETE FROM groups
      WHERE tournament_id = ?
    `).bind(tournamentId)
  ]);
}


export async function getPushSubscription(
  db,
  userId
) {
  return await db
    .prepare(`
      SELECT
        user_id,
        endpoint,
        p256dh,
        auth,
        created_at,
        updated_at
      FROM push_subscriptions
      WHERE user_id = ?
      LIMIT 1
    `)
    .bind(userId)
    .first();
}

export async function savePushSubscription(
  db,
  userId,
  subscription
) {
  const now = Date.now();
  
  await db
    .prepare(`
      INSERT INTO push_subscriptions (
        user_id,
        endpoint,
        p256dh,
        auth,
        created_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id)
      DO UPDATE SET
        endpoint = excluded.endpoint,
        p256dh = excluded.p256dh,
        auth = excluded.auth,
        updated_at = excluded.updated_at
    `)
    .bind(
      userId,
      subscription.endpoint,
      subscription.keys.p256dh,
      subscription.keys.auth,
      now,
      now
    )
    .run();
  
  return await getPushSubscription(
    db,
    userId
  );
}

export async function deletePushSubscription(
  db,
  userId
) {
  await db
    .prepare(`
      DELETE FROM push_subscriptions
      WHERE user_id = ?
    `)
    .bind(userId)
    .run();
  
  return true;
}




export async function createTournamentPlayersBatch(
  db,
  players
) {
  if (
    !Array.isArray(players) ||
    !players.length
  ) {
    return [];
  }
  
  const statements =
    players.map(player =>
      db
      .prepare(`
          INSERT INTO tournament_players (
            id,
            tournament_id,
            user_id,
            team_id,
            status,
            invited_at,
            joined_at,
            responded_at,
            has_new_invitation,
            invitation_count,
            played,
            wins,
            draws,
            losses,
            gf,
            ga,
            points
          )
          VALUES (
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?, ?, ?
          )
        `)
      .bind(
        player.id,
        player.tournament_id,
        player.user_id,
        player.team_id,
        player.status || "accepted",
        player.invited_at || null,
        player.joined_at || null,
        player.responded_at || null,
        player.has_new_invitation ?? 0,
        player.invitation_count ?? 1,
        0,
        0,
        0,
        0,
        0,
        0,
        0
      )
    );
  
  await db.batch(statements);
  
  return players;
}

export async function importTournamentPlayers(
  db,
  sourceTournamentId,
  newTournamentId,
  selectedTeamIds = null
) {
  const sourcePlayers =
    await getTournamentPlayers(
      db,
      sourceTournamentId
    );

  if (!sourcePlayers.length) {
    return [];
  }

  let playersToConsider = sourcePlayers;

  if (selectedTeamIds !== null) {
    const selectedIds = new Set(
      selectedTeamIds.map(id => String(id))
    );

    const availableIds = new Set(
      sourcePlayers.map(player => String(player.team_id))
    );

    const invalidIds = [...selectedIds].filter(
      id => !availableIds.has(id)
    );

    if (invalidIds.length) {
      throw new Error(
        "One or more selected teams are not registered in the source tournament."
      );
    }

    playersToConsider = sourcePlayers.filter(
      player => selectedIds.has(String(player.team_id))
    );
  }

  const existingPlayers =
    await getTournamentPlayers(
      db,
      newTournamentId
    );

  const existingTeamIds = new Set(
    existingPlayers.map(
      player => String(player.team_id)
    )
  );

  const playersToImport =
    playersToConsider.filter(
      player =>
        !existingTeamIds.has(
          String(player.team_id)
        )
    );

  if (!playersToImport.length) {
    return [];
  }

  const now = Date.now();

  const newPlayers = playersToImport.map(
    player => ({
      id: crypto.randomUUID(),
      tournament_id: newTournamentId,
      user_id: player.user_id,
      team_id: player.team_id,
      status: "accepted",
      invited_at: null,
      joined_at: now,
      responded_at: now,
      has_new_invitation: 0,
      invitation_count: 1
    })
  );

  await createTournamentPlayersBatch(
    db,
    newPlayers
  );

  return await getTournamentPlayers(
    db,
    newTournamentId
  );
}


export function calculateElo(
  homeRating,
  awayRating,
  homeScore,
  awayScore
) {
  const K = 32;
  
  const expectedHome =
    1 /
    (
      1 +
      Math.pow(
        10,
        (awayRating - homeRating) / 400
      )
    );
  
  const expectedAway =
    1 - expectedHome;
  
  let actualHome;
  let actualAway;
  
  if (homeScore > awayScore) {
    actualHome = 1;
    actualAway = 0;
  } else if (homeScore < awayScore) {
    actualHome = 0;
    actualAway = 1;
  } else {
    actualHome = 0.5;
    actualAway = 0.5;
  }
  
  const homeChange =
    Math.round(
      K * (actualHome - expectedHome)
    );
  
  const awayChange =
    Math.round(
      K * (actualAway - expectedAway)
    );
  
  return {
    homeChange,
    awayChange
  };
}

export async function getExpiredMatchSubmissions(
  db
) {
  const cutoff =
    Date.now() -
    (30 * 24 * 60 * 60 * 1000);
  
  const result =
    await db
    .prepare(`
      SELECT
        ms.id,
        ms.screenshot_public_id
      FROM match_submissions ms
      INNER JOIN tournaments t
        ON t.id = ms.tournament_id
      WHERE t.season_status = 'completed'
      AND t.completed_at IS NOT NULL
      AND t.completed_at <= ?
    `)
    .bind(cutoff)
    .all();
  
  return result.results || [];
}


export async function deleteMatchSubmission(
  db,
  submissionId
) {
  await db
    .prepare(`
      DELETE FROM match_submissions
      WHERE id = ?
    `)
    .bind(submissionId)
    .run();
}


export async function getTournamentRuleAcceptance(
  db,
  tournamentId,
  userId
) {
  return await db
    .prepare(`
      SELECT
        tournament_id,
        user_id,
        rules_version,
        accepted_at
      FROM tournament_rule_acceptances
      WHERE tournament_id = ?
      AND user_id = ?
    `)
    .bind(
      tournamentId,
      userId
    )
    .first();
}

export async function saveTournamentRuleAcceptance(
  db,
  tournamentId,
  userId,
  rulesVersion
) {
  const acceptedAt = Date.now();
  
  await db
    .prepare(`
      INSERT INTO tournament_rule_acceptances (
        tournament_id,
        user_id,
        rules_version,
        accepted_at
      )
      VALUES (?, ?, ?, ?)
      ON CONFLICT (
        tournament_id,
        user_id
      )
      DO UPDATE SET
        rules_version = excluded.rules_version,
        accepted_at = excluded.accepted_at
    `)
    .bind(
      tournamentId,
      userId,
      rulesVersion,
      acceptedAt
    )
    .run();
  
  return await getTournamentRuleAcceptance(
    db,
    tournamentId,
    userId
  );
}


export async function getRegisteredSquad(
  db,
  userId
) {
  return await db
    .prepare(`
      SELECT
        rs.*,
        u.username
      FROM registered_squads rs
      JOIN users u ON u.id = rs.user_id
      WHERE rs.user_id = ?
    `)
    .bind(userId)
    .first();
}

export async function getSquadChangeRequest(
  db,
  requestId
) {
  return await db
    .prepare(`
      SELECT
        scr.*,
        u.username
      FROM squad_change_requests scr
      JOIN users u ON u.id = scr.user_id
      WHERE scr.id = ?
    `)
    .bind(requestId)
    .first();
}

export async function getPendingSquadChangeRequest(
  db,
  userId
) {
  return await db
    .prepare(`
      SELECT *
      FROM squad_change_requests
      WHERE user_id = ?
      AND status = 'pending'
      LIMIT 1
    `)
    .bind(userId)
    .first();
}

export async function createRegisteredSquad(
  db,
  squad
) {
  await db
    .prepare(`
      INSERT INTO registered_squads (
        id,
        user_id,
        image_url,
        image_public_id
      )
      VALUES (?, ?, ?, ?)
    `)
    .bind(
      squad.id,
      squad.user_id,
      squad.image_url,
      squad.image_public_id
    )
    .run();
  
  return await getRegisteredSquad(
    db,
    squad.user_id
  );
}

export async function createSquadChangeRequest(
  db,
  request
) {
  await db
    .prepare(`
      INSERT INTO squad_change_requests (
        id,
        user_id,
        image_url,
        image_public_id,
        status
      )
      VALUES (?, ?, ?, ?, 'pending')
    `)
    .bind(
      request.id,
      request.user_id,
      request.image_url,
      request.image_public_id
    )
    .run();
  
  return await getSquadChangeRequest(
    db,
    request.id
  );
}

export async function getPendingSquadChangeRequests(db) {
  const result = await db
    .prepare(`
      SELECT
        scr.*,
        u.username,
        rs.image_url AS current_image_url
      FROM squad_change_requests scr
      JOIN users u ON u.id = scr.user_id
      LEFT JOIN registered_squads rs
        ON rs.user_id = scr.user_id
      WHERE scr.status = 'pending'
      ORDER BY scr.created_at ASC
    `)
    .all();
  
  return result.results || [];
}

export async function getSquadChangeEligibility(
  db,
  userId
) {
  const squad = await getRegisteredSquad(
    db,
    userId
  );
  
  if (!squad) {
    return {
      eligible: false,
      reason: "no_registered_squad"
    };
  }
  
  const pending =
    await getPendingSquadChangeRequest(
      db,
      userId
    );
  
  if (pending) {
    return {
      eligible: false,
      reason: "pending_request"
    };
  }
  
  const cooldown =
    7 * 24 * 60 * 60 * 1000;
  
  const nextEligibleAt =
    Number(squad.updated_at) + cooldown;
  
  if (Date.now() < nextEligibleAt) {
    return {
      eligible: false,
      reason: "cooldown",
      nextEligibleAt
    };
  }
  
  return {
    eligible: true,
    nextEligibleAt
  };
}

export async function reviewSquadChangeRequest(
  db,
  requestId,
  adminId,
  decision,
  rejectionReason = null
) {
  if (
    decision !== "approve" &&
    decision !== "reject"
  ) {
    return {
      success: false,
      message: "Invalid review decision."
    };
  }
  const request = await getSquadChangeRequest(
    db,
    requestId
  );
  if (!request) {
    return {
      success: false,
      message: "Squad change request not found."
    };
  }
  if (request.status !== "pending") {
    return {
      success: false,
      message: "This request has already been reviewed."
    };
  }
  const now = Date.now();
  if (decision === "reject") {
    const result = await db.prepare(`
      UPDATE squad_change_requests
      SET
        status = 'rejected',
        reviewed_by = ?,
        reviewed_at = ?,
        rejection_reason = ?
      WHERE id = ?
      AND status = 'pending'
    `).bind(
      adminId,
      now,
      rejectionReason,
      requestId
    ).run();
    if (result.meta.changes !== 1) {
      return {
        success: false,
        message: "The request was already reviewed or could not be rejected."
      };
    }
    return {
      success: true,
      request: await getSquadChangeRequest(
        db,
        requestId
      )
    };
  }
  const result = await db.batch([
    db.prepare(`
      UPDATE squad_change_requests
      SET
        status = 'approved',
        reviewed_by = ?,
        reviewed_at = ?
      WHERE id = ?
      AND status = 'pending'
      AND EXISTS (
        SELECT 1
        FROM registered_squads
        WHERE user_id = squad_change_requests.user_id
      )
    `).bind(
      adminId,
      now,
      requestId
    ),
    db.prepare(`
      UPDATE registered_squads
      SET
        image_url = ?,
        image_public_id = ?,
        updated_at = ?
      WHERE user_id = ?
      AND EXISTS (
        SELECT 1
        FROM squad_change_requests
        WHERE id = ?
        AND status = 'approved'
        AND reviewed_by = ?
        AND reviewed_at = ?
      )
    `).bind(
      request.image_url,
      request.image_public_id,
      now,
      request.user_id,
      requestId,
      adminId,
      now
    )
  ]);
  const approvalChanges =
    result[0]?.meta?.changes ?? 0;
  const squadChanges =
    result[1]?.meta?.changes ?? 0;
  if (
    approvalChanges !== 1 ||
    squadChanges !== 1
  ) {
    return {
      success: false,
      message: "The request could not be approved. Please refresh and try again."
    };
  }
  return {
    success: true,
    request: await getSquadChangeRequest(
      db,
      requestId
    )
  };
}

export async function getUserRegisteredSquad(
  db,
  userId
) {
  return await db.prepare(`
    SELECT
      rs.user_id,
      rs.image_url,
      rs.created_at,
      rs.updated_at,
      u.username
    FROM registered_squads rs
    JOIN users u ON u.id = rs.user_id
    WHERE rs.user_id = ?
  `).bind(userId).first();
}



export async function getGlobalRankings(
  db,
  limit = 100
) {
  const safeLimit = Math.min(
    Math.max(
      parseInt(limit, 10) || 100,
      1
    ),
    100
  );
  
  const result = await db
    .prepare(`
WITH all_stats AS (
SELECT
user_id,
played,
wins,
draws,
losses,
gf,
ga
FROM tournament_players
WHERE status = ‘accepted’

    UNION ALL
    SELECT
      user_id,
      played,
      wins,
      draws,
      losses,
      gf,
      ga
    FROM tournament_player_knockout
  ),
  career AS (
    SELECT
      user_id,
      SUM(played) AS played,
      SUM(wins) AS wins,
      SUM(draws) AS draws,
      SUM(losses) AS losses,
      SUM(gf) AS goals_for,
      SUM(ga) AS goals_against
    FROM all_stats
    GROUP BY user_id
  )
  SELECT
    u.id,
    u.username,
    u.rating,
    COALESCE(c.played, 0) AS played,
    COALESCE(c.wins, 0) AS wins,
    COALESCE(c.draws, 0) AS draws,
    COALESCE(c.losses, 0) AS losses,
    COALESCE(c.goals_for, 0) AS goals_for,
    COALESCE(c.goals_against, 0)
      AS goals_against,
    COALESCE(c.goals_for, 0)
      - COALESCE(c.goals_against, 0)
      AS goal_difference,
    ROUND(
      100.0 * COALESCE(c.wins, 0)
      / NULLIF(c.played, 0),
      2
    ) AS win_percentage
  FROM users u
  LEFT JOIN career c
    ON c.user_id = u.id
  WHERE u.is_test_account = 0
  ORDER BY
    u.rating DESC,
    COALESCE(c.wins, 0) DESC,
    (
      COALESCE(c.goals_for, 0)
      - COALESCE(c.goals_against, 0)
    ) DESC,
    COALESCE(c.goals_for, 0) DESC,
    u.username COLLATE NOCASE ASC
  LIMIT ?
`)
    .bind(safeLimit)
    .all();
  
  return result.results || [];
}



export async function deductTournamentPlayerPoints(
  db,
  {
    tournamentId,
    userId,
    teamId,
    points,
    reason,
    adminId
  }
) {
  if (
    !tournamentId ||
    !userId ||
    !teamId ||
    !adminId
  ) {
    throw new Error(
      "Missing required disciplinary action information."
    );
  }
  
  const pointsToDeduct = Number(points);
  
  if (
    !Number.isSafeInteger(pointsToDeduct) ||
    pointsToDeduct <= 0
  ) {
    throw new Error(
      "Points deduction must be a positive whole number."
    );
  }
  
  const cleanReason =
    typeof reason === "string" ?
    reason.trim() :
    "";
  
  if (!cleanReason) {
    throw new Error(
      "A reason for the deduction is required."
    );
  }
  
  const player = await db.prepare(`
    SELECT tournament_id, user_id, team_id
    FROM tournament_players
    WHERE tournament_id = ?
      AND user_id = ?
      AND team_id = ?
  `).bind(
    tournamentId,
    userId,
    teamId
  ).first();
  
  if (!player) {
    throw new Error(
      "Player is not registered in this tournament."
    );
  }
  
  const actionId = crypto.randomUUID();
  const issuedAt = Date.now();
  
  const result = await db.batch([
    db.prepare(`
      INSERT INTO disciplinary_actions (
        id,
        tournament_id,
        user_id,
        team_id,
        points_deducted,
        reason,
        status,
        issued_by,
        issued_at
      )
      SELECT
        ?, ?, ?, ?, ?, ?,
        'active',
        ?, ?
      WHERE EXISTS (
        SELECT 1
        FROM tournament_players
        WHERE tournament_id = ?
          AND user_id = ?
          AND team_id = ?
      )
    `).bind(
      actionId,
      tournamentId,
      userId,
      teamId,
      pointsToDeduct,
      cleanReason,
      adminId,
      issuedAt,
      tournamentId,
      userId,
      teamId
    ),
    
    db.prepare(`
      UPDATE tournament_players
      SET
        points = points - ?,
        has_point_deduction = 1,
        updated_at = ?
      WHERE tournament_id = ?
        AND user_id = ?
        AND team_id = ?
        AND EXISTS (
          SELECT 1
          FROM disciplinary_actions
          WHERE id = ?
            AND status = 'active'
        )
    `).bind(
      pointsToDeduct,
      issuedAt,
      tournamentId,
      userId,
      teamId,
      actionId
    )
  ]);
  
  const action = await db.prepare(`
    SELECT *
    FROM disciplinary_actions
    WHERE id = ?
      AND tournament_id = ?
      AND status = 'active'
  `).bind(
    actionId,
    tournamentId
  ).first();
  
  if (!action) {
    throw new Error(
      "Failed to record the disciplinary action."
    );
  }
  
  if (
    result[0]?.meta?.changes !== 1 ||
    result[1]?.meta?.changes !== 1
  ) {
    throw new Error(
      "The disciplinary action could not be applied correctly."
    );
  }
  
  return {
    success: true,
    action
  };
}

export async function reverseTournamentPlayerDeduction(
  db,
  {
    actionId,
    adminId,
    reversalReason
  }
) {
  if (!actionId || !adminId) {
    throw new Error(
      "Action ID and administrator ID are required."
    );
  }
  
  const cleanReason =
    typeof reversalReason === "string" ?
    reversalReason.trim() :
    "";
  
  if (!cleanReason) {
    throw new Error(
      "A reason for reversing the deduction is required."
    );
  }
  
  const action = await db.prepare(`
    SELECT *
    FROM disciplinary_actions
    WHERE id = ?
  `).bind(actionId).first();
  
  if (!action) {
    throw new Error(
      "Disciplinary action not found."
    );
  }
  
  if (action.status !== "active") {
    throw new Error(
      "This disciplinary action has already been reversed."
    );
  }
  
  const player = await db.prepare(`
    SELECT tournament_id, user_id, team_id
    FROM tournament_players
    WHERE tournament_id = ?
      AND user_id = ?
      AND team_id = ?
  `).bind(
    action.tournament_id,
    action.user_id,
    action.team_id
  ).first();
  
  if (!player) {
    throw new Error(
      "The affected player is no longer registered in this tournament."
    );
  }
  
  const reversedAt = Date.now();
  const reversalToken = crypto.randomUUID();
  
  const result = await db.batch([
    db.prepare(`
      UPDATE disciplinary_actions
      SET
        status = 'reversed',
        reversed_by = ?,
        reversed_at = ?,
        reversal_reason = ?,
        reversal_token = ?
      WHERE id = ?
        AND status = 'active'
        AND tournament_id = ?
    `).bind(
      adminId,
      reversedAt,
      cleanReason,
      reversalToken,
      actionId,
      action.tournament_id
    ),
    
    db.prepare(`
      UPDATE tournament_players
      SET
        points = points + (
          SELECT points_deducted
          FROM disciplinary_actions
          WHERE id = ?
            AND status = 'reversed'
            AND reversal_token = ?
        ),
        has_point_deduction = CASE
          WHEN EXISTS (
            SELECT 1
            FROM disciplinary_actions da
            WHERE da.tournament_id =
              tournament_players.tournament_id
              AND da.user_id =
                tournament_players.user_id
              AND da.team_id =
                tournament_players.team_id
              AND da.status = 'active'
          )
          THEN 1
          ELSE 0
        END,
        updated_at = ?
      WHERE tournament_id = ?
        AND user_id = ?
        AND team_id = ?
        AND EXISTS (
          SELECT 1
          FROM disciplinary_actions da
          WHERE da.id = ?
            AND da.status = 'reversed'
            AND da.reversal_token = ?
            AND da.tournament_id =
              tournament_players.tournament_id
            AND da.user_id =
              tournament_players.user_id
            AND da.team_id =
              tournament_players.team_id
        )
    `).bind(
      actionId,
      reversalToken,
      reversedAt,
      action.tournament_id,
      action.user_id,
      action.team_id,
      actionId,
      reversalToken
    )
  ]);
  
  if (
    result[0]?.meta?.changes !== 1 ||
    result[1]?.meta?.changes !== 1
  ) {
    throw new Error(
      "The deduction could not be reversed correctly."
    );
  }
  
  const reversedAction = await db.prepare(`
    SELECT *
    FROM disciplinary_actions
    WHERE id = ?
      AND reversal_token = ?
      AND status = 'reversed'
  `).bind(
    actionId,
    reversalToken
  ).first();
  
  if (!reversedAction) {
    throw new Error(
      "Failed to verify the reversed disciplinary action."
    );
  }
  
  return {
    success: true,
    action: reversedAction
  };
}


export async function getTournamentDisciplinaryActions(
  db,
  tournamentId
) {
  const result = await db.prepare(`
    SELECT
      da.id,
      da.tournament_id,
      da.user_id,
      da.team_id,
      da.points_deducted,
      da.reason,
      da.status,
      da.issued_by,
      da.issued_at,
      da.reversed_by,
      da.reversed_at,
      da.reversal_reason,
      tp.points AS current_points,
      tp.has_point_deduction,
      t.name AS team_name,
      t.logo AS team_logo,
      u.username,
      issuer.username AS issued_by_username,
      reverser.username AS reversed_by_username
    FROM disciplinary_actions da
    LEFT JOIN tournament_players tp
      ON tp.tournament_id = da.tournament_id
      AND tp.user_id = da.user_id
      AND tp.team_id = da.team_id
    LEFT JOIN teams t
      ON t.id = da.team_id
    LEFT JOIN users u
      ON u.id = da.user_id
    LEFT JOIN users issuer
      ON issuer.id = da.issued_by
    LEFT JOIN users reverser
      ON reverser.id = da.reversed_by
    WHERE da.tournament_id = ?
    ORDER BY da.issued_at DESC
  `).bind(
    tournamentId
  ).all();
  
  return result.results || [];
}

export async function getTournamentStatisticsMatches(
  db,
  tournamentId
) {
  const result = await db
    .prepare(`
      SELECT
        m.id,
        m.tournament_id,
        m.home_team_id,
        m.away_team_id,
        m.home_score,
        m.away_score,
        m.match_type,
        m.round,
        m.round_index,
        m.group_id,
        m.played,
        m.played_at,
        m.stats,
        ht.name AS home_team_name,
        ht.logo AS home_team_logo,
        hu.id AS home_user_id,
        hu.username AS home_username,
        hu.profile_pic AS home_profile_pic,
        at.name AS away_team_name,
        at.logo AS away_team_logo,
        au.id AS away_user_id,
        au.username AS away_username,
        au.profile_pic AS away_profile_pic
      FROM matches m
      LEFT JOIN teams ht
        ON ht.id = m.home_team_id
      LEFT JOIN users hu
        ON hu.id = ht.owner_uid
      LEFT JOIN teams at
        ON at.id = m.away_team_id
      LEFT JOIN users au
        ON au.id = at.owner_uid
      WHERE m.tournament_id = ?
        AND m.played = 1
      ORDER BY m.played_at ASC
    `)
    .bind(tournamentId)
    .all();
  
  return result.results || [];
}