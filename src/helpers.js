// People who lost something. Find their lost thing (it's on ANOTHER island) and bring it back!
//
// game.items[itemId] is:
//   (nothing) = still lost
//   'found'   = you picked it up
//   'done'    = you gave it back
import { PAGE, PIP, CRUMB, HAL, SHELLY } from './sprites.js';
import { CX, CY } from './islands.js';

export const POINTS_FOR_HELP = 50;

export const HELPERS = [
  {
    name: 'PROFESSOR PAGE', sprite: PAGE, island: 'slime', x: CX - 150, y: CY - 190,
    item: { id: 'book', name: 'OLD BOOK', island: 'mountain' },
    ask: ['Oh dear, oh dear! I lost my favorite OLD BOOK!', 'I was reading it on a trip to the MOUNTAINS...', 'Could you help me find it?'],
    happy: ['My OLD BOOK! You found it!', 'Now I can finish the last chapter. Thank you SO much!'],
    thanks: 'The book had a happy ending! Thanks again!',
  },
  {
    name: 'PIP', sprite: PIP, hat: 'cap', island: 'city', x: CX - 60, y: CY - 60,
    item: { id: 'ball', name: 'RED BALL', island: 'slime' },
    ask: ['I kicked my RED BALL super hard...', 'It flew all the way over the sea to SLIME ISLAND!', 'Can you find it for me? Pleeease?'],
    happy: ['MY BALL!!! YOU FOUND IT!', 'You are the best! Wanna play catch sometime?'],
    thanks: 'I am being careful with my ball now. Mostly.',
  },
  {
    name: 'CHEF CRUMB', sprite: CRUMB, hat: 'chef', island: 'volcano', x: CX, y: CY + 130,
    item: { id: 'coconut', name: 'COCONUT', island: 'tropical' },
    ask: ['Welcome to my lava kitchen!', 'I want to make my famous LAVA-ROASTED COCONUT...', 'But I have no coconut! They grow on TROPICAL ISLAND. Can you get me one?'],
    happy: ['A COCONUT! Perfect!', 'Mmm, it smells delicious already. Thank you, friend!'],
    thanks: 'The roasted coconut was a big hit! Thank you!',
  },
  {
    name: 'HIKER HAL', sprite: HAL, island: 'mountain', x: CX - 60, y: CY + 120,
    item: { id: 'map', name: 'TRAIL MAP', island: 'snowy' },
    ask: ['Hi there! I am HIKER HAL.', 'A big gust of wind blew my TRAIL MAP away!', 'I think it landed on SNOWY ISLAND. Brrr! Could you find it?'],
    happy: ['My TRAIL MAP! Now I can climb the tallest peak!', 'Thank you, adventurer!'],
    thanks: 'The view from the top is amazing! Thanks to you!',
  },
  {
    name: 'SHELLY', sprite: SHELLY, island: 'tropical', x: CX + 120, y: CY + 60,
    item: { id: 'glasses', name: 'SUNGLASSES', island: 'volcano' },
    ask: ['Hey! Have you seen my SUNGLASSES?', 'I went to see the volcano and they slipped off!', 'Without them the sun is soooo bright. Can you find them?'],
    happy: ['My SUNGLASSES! Ahh, much better.', 'Thank you! You are a lifesaver!'],
    thanks: 'Looking cool and feeling cool. Thanks!',
  },
];

export const helpedCount = (game) => Object.values(game.items).filter((v) => v === 'done').length;

// What a helper says when you talk to them
export function helperTalk(game, h) {
  const state = game.items[h.item.id];
  if (state === 'done') return { lines: [h.thanks] };
  if (state === 'found') {
    return {
      lines: [...h.happy, `+${POINTS_FOR_HELP} points for your team!`],
      onDone: () => {
        game.items[h.item.id] = 'done';
        game.addPoints(POINTS_FOR_HELP);
        game.note('help');
        if (helpedCount(game) === HELPERS.length) game.toast('YOU HELPED EVERYONE! NEW HAT AT THE HAT SHOP!');
        game.save();
      },
    };
  }
  return { lines: h.ask };
}
