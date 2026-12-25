// Maps Postgres exception codes raised by our SECURITY DEFINER functions
// to player-facing messages. Shared across all RPC server actions.
const MESSAGES: Record<string, string> = {
  // join / cancel / manager
  NOT_AUTHED: "Please log in again.",
  NOT_PREMIUM: "Go Premium to do that.",
  NO_MATCH: "This match no longer exists.",
  OWN_MATCH: "You can’t join your own match.",
  NOT_OPEN: "This match isn’t open for joining.",
  STARTED: "This match has already kicked off.",
  ALREADY_IN: "You’re already in this match.",
  DECLINED: "The organizer declined your request for this match.",
  NEED_DETAILS: "Add your name and WhatsApp number first.",
  BAD_NAME: "Add your first name (up to 40 letters).",
  BAD_PHONE: "That WhatsApp number doesn’t look right.",
  NO_CONSENT: "Tick the box so the organiser can add you.",
  NO_TOKEN: "You need an available token. Top up in your wallet.",
  NOT_IN: "You’re not in this match.",
  NOT_ORGANIZER: "Only the organiser can do that. Check which account you’re logged in with.",
  NO_REQUEST: "That request is no longer pending.",
  MATCH_FULL: "The squad is already full.",
  NOT_CANCELLABLE: "This match can no longer be cancelled.",
  TOO_LATE: "Too close to kickoff to delete — message your players via the WhatsApp group instead.",
  // attendance
  TOO_EARLY: "Attendance opens at kickoff.",
  WINDOW_CLOSED: "Attendance is closed for this match.",
  NOT_CONFIRMED: "You need to be an accepted player to check in.",
  NO_GEO: "This venue has no GPS pin — use the 4-digit match code instead.",
  TOO_FAR: "You’re not at the venue yet (must be within 200m).",
  CODE_NOT_SET: "The organizer hasn’t shared a code yet.",
  CODE_EXPIRED: "That match code has expired.",
  BAD_CODE: "That code doesn’t match. Double-check with the organizer.",
  NOT_ENDED: "This match hasn’t ended yet.",
  // motm
  SELF_VOTE: "You can’t vote for yourself.",
  NOT_COMPLETED: "Voting opens once the match is completed.",
  NOT_ATTENDEE: "Only players who showed up can vote.",
  BAD_VOTEE: "You can only vote for someone who attended.",
  ALREADY_VOTED: "You’ve already voted in this match.",
  // S6 social
  NOT_PLAYED_WITH: "You can add someone as a regular once you’ve played a game together.",
  SELF: "That’s you.",
  TOO_MANY: "You’ve got 200 regulars already. Remove some first.",
  NOT_NEW: "This tag is for your first game. You’ve played on 5sFindr before.",
  // S6 part 2: The Drop + Sessions
  NOT_DROPPED: "This game opens at the Drop. Come back then.",
  NOT_EARNED: "Session spots go first to players who’ve earned them. Any left open to everyone 48 hours before kickoff.",
  NOT_CAPTAIN: "Sessions are run by Area Captains: run a weekly game (3 played games with 4+ players) in that area.",
  BAD_AREA: "Pick one of the three areas.",
  TOO_SOON: "Post a Session at least 3 days ahead, so players can claim spots.",
  TOO_FAR_AHEAD: "Post a Session at most 60 days ahead.",
  ONE_A_MONTH: "You’ve already got a Session that month. One a month.",
  BAD_VENUE: "Add the venue (up to 80 characters).",
  // tournaments
  NO_TOURNAMENT: "This tournament no longer exists.",
  TOURNAMENT_OFF: "This tournament was cancelled.",
  TOURNAMENT_FULL: "All the team spots are taken.",
  TOURNAMENT_LIMIT: "That’s 10 tournaments in a day. Try again tomorrow.",
  GUEST_ORGANISER: "Sign in with your email to run a tournament.",
  BAD_START: "Pick a start time in the future, within the next year.",
  BAD_TEAM_NAME: "Give the team a name (up to 30 characters).",
  TEAM_NAME_TAKEN: "Another team already has that name. Pick a different one.",
  ALREADY_ENTERED: "You’ve already entered a team.",
  ENTRIES_CLOSED: "Entries are closed: the fixtures are made.",
  FIXTURES_SET: "The fixtures are already made. Clear them first to change that.",
  BELOW_TEAMS: "More teams than that have entered. Remove some first.",
  TEAMS_CHANGED: "A team just came in or dropped out. Refresh and try again.",
  NOT_YOUR_TEAM: "Only the captain or the organiser can change that team.",
  BAD_SCORE: "Enter both scores (0 to 99).",
  NEED_PENS: "Level knockout game: pick who won on penalties.",
  LATER_GAME_PLAYED: "A later game that depends on this one already has a score. Clear that score first.",
  EARLIER_GAME_OPEN: "Enter the scores of the earlier games first.",
};

export function friendlyRpcError(message: string | undefined): string {
  const code = message?.match(/[A-Z_]{4,}/)?.[0];
  return (code && MESSAGES[code]) || "Something went wrong — please try again.";
}
