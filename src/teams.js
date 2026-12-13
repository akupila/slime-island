// The four slime-flavor teams, team points and daily quests.
import { CAPTAINS, MEMBERS } from './sprites.js';

export const TEAMS = {
  grape: { id: 'grape', name: 'GRAPE', color: '#9b5de5', light: '#e5d4ff', captain: 'GRAPEY' },
  lime: { id: 'lime', name: 'LIME', color: '#84cc16', light: '#ecfccb', captain: 'LIMO' },
  berry: { id: 'berry', name: 'BERRY', color: '#ff4d6d', light: '#ffd6de', captain: 'RAZZ' },
  lemon: { id: 'lemon', name: 'LEMON', color: '#fab005', light: '#fff3bf', captain: 'SUNNY' },
};
for (const t of Object.values(TEAMS)) {
  t.sprite = CAPTAINS[t.id];
  t.member = MEMBERS[t.id];
}

export const POINTS_FOR_WIN = 100;
export const POINTS_FOR_QUEST = 50;
const QUESTS_PER_DAY = 3;

// The other teams get points slowly while you play, so it's a real race!
const RIVALS = {
  grape: { start: 140, perMinute: 2.2 },
  lime: { start: 120, perMinute: 1.8 },
  berry: { start: 160, perMinute: 2.0 },
  lemon: { start: 130, perMinute: 2.4 },
};

export function teamScore(game, id) {
  if (id === game.team) return game.teamPoints;
  const r = RIVALS[id];
  return Math.floor(r.start + (game.playSeconds / 60) * r.perMinute);
}

// All teams, best score first
export function ranking(game) {
  return Object.values(TEAMS)
    .map((t) => ({ ...t, score: teamScore(game, t.id) }))
    .sort((a, b) => b.score - a.score);
}

// --- Daily quests (your captain gives you these) ---
const QUESTS = [
  { text: 'Win any sport!', event: 'win' },
  { text: 'Play RUNNING RACE.', event: 'play:race' },
  { text: 'Play ROCK JUMPING.', event: 'play:rocks' },
  { text: 'Play DANCING.', event: 'play:dance' },
  { text: 'Play SNOWBALL FIGHT on SNOWY ISLAND.', event: 'play:snow' },
  { text: 'Play LAVA DODGE on VOLCANO ISLAND.', event: 'play:lava' },
  { text: 'Play SURFING on TROPICAL ISLAND.', event: 'play:surf' },
  { text: 'Play BASKETBALL in BLOB CITY.', event: 'play:hoops' },
  { text: 'Play SKIING on MOUNTAIN ISLAND.', event: 'play:ski' },
  { text: 'Sail to VOLCANO ISLAND.', event: 'visit:volcano' },
  { text: 'Sail to SNOWY ISLAND.', event: 'visit:snowy' },
  { text: 'Sail to TROPICAL ISLAND.', event: 'visit:tropical' },
  { text: 'Sail to BLOB CITY.', event: 'visit:city' },
  { text: 'Sail to MOUNTAIN ISLAND.', event: 'visit:mountain' },
  { text: 'Help someone find something they lost!', event: 'help' },
  { text: 'Find a SECRET CAVE. They are hidden on every island!', event: 'cave' },
  { text: 'Visit the HAT SHOP in BLOB CITY.', event: 'enter:hats' },
  { text: 'Visit SENSEI in the DOJO.', event: 'enter:dojo' },
];

const today = () => new Date().toDateString();

// What your captain says. Returns { lines, onDone }.
export function captainTalk(game, team) {
  const name = TEAMS[team].name;
  if (team !== game.team) {
    const mine = TEAMS[game.team].name;
    return { lines: [`Team ${name} is the best! Team ${mine} doesn't stand a chance!`, 'Check the scoreboard. We are coming for you!'] };
  }
  if (game.questDay !== today()) {
    game.questDay = today();
    game.questsDone = 0;
  }
  const q = game.quest;
  if (q && q.done) {
    return {
      lines: ['You did it! QUEST COMPLETE!', `+${POINTS_FOR_QUEST} points for team ${name}!`],
      onDone: () => {
        game.quest = null;
        game.questsDone++;
        game.addPoints(POINTS_FOR_QUEST);
      },
    };
  }
  if (q) return { lines: [`Your quest: ${q.text}`, 'Come back to me when it is done!'] };
  if (game.questsDone >= QUESTS_PER_DAY) {
    return { lines: ['You did all the quests for today. Great job, teammate!', 'Come back tomorrow for new quests!'] };
  }
  const options = QUESTS.filter((x) => !game.lastQuest || x.event !== game.lastQuest);
  const pick = options[Math.floor(Math.random() * options.length)];
  return {
    lines: [`Hey teammate! Here is a quest for team ${name}:`, pick.text, `Do it and come back to me for ${POINTS_FOR_QUEST} points!`],
    onDone: () => {
      game.quest = { text: pick.text, event: pick.event, done: false };
      game.lastQuest = pick.event;
      game.save();
    },
  };
}

// Check if something that just happened finishes your quest
export function questCheck(game, event) {
  const q = game.quest;
  if (!q || q.done) return false;
  const match = q.event === event || (q.event === 'win' && event.startsWith('win:'));
  if (match) q.done = true;
  return match;
}
