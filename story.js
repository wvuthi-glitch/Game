'use strict';
// Who each character is: [name shown, look, what they say]. A string is one speech; \n starts a new page.
const yes = async (t, who) => (await ask(t, ['Yes', 'No'], who)) === 0;
const PEOPLE = {
  king: ['King Aldren', 'king', async () => {
    const w = 'King Aldren';
    if (S.f.won) return say(`The sun rises again because of you, ${S.name}. This castle will always be your home.`, w);
    if (!S.f.met) {
      await say(`Welcome, ${S.name}. Thank you for coming so quickly.\nLast night the Shadow King, Malgrath, broke into this castle. He stole the Dawnstone, the gem that holds back the dark.\nAnd he took my daughter, Princess Liora.\nYou are young. But you are the last of the Dawn Knight's family, and it was the Dawn Knight who beat the darkness long ago.`, w);
      while (!await yes('Will you help us?', w)) await say('I understand. It is a heavy thing to ask. But every hour the shadows grow longer...', w);
      S.gold += 120; S.f.met = 1; Sound.fx('chest');
      await say('Thank you! Take these 120 gold coins.\nFollow the road southwest to the town of Brookhollow. Buy a better weapon there, and a Leather Vest if you can.', w);
      await say('From our gate you can see Malgrath\'s fortress, Gloomspire. It is so close! But the water around it swallows every boat.\nThe old songs speak of a Moonbridge. Find out how to raise it.', w);
      return;
    }
    const need = S.lv < MAX_LEVEL ? `You need ${LEVELS[S.lv + 1].xp - S.xp} more experience to reach level ${S.lv + 1}.` : 'You are as strong as any knight who ever lived!';
    await say(S.f.liora ? `You brought Liora home. I will never forget it.\n${need}` : S.f.dragon ? 'My scouts say the dragon has fallen! Please, hurry back to Liora.' : `Be brave, ${S.name}. Any news of Liora?\n${need}`, w);
    if (await yes('Shall I write your deeds in the royal book?', w)) { autosave(); await say('It is written. Your adventure is saved.', w); }
  }],
  wizard: ['Court Wizard', 'wizard', async () => {
    const w = 'Court Wizard', go = PLACES.filter(p => S.f['v_' + p.id]).map(p => [p.n, ...p.to]);
    if (S.f.bridge) go.push(['Moonbridge', 'world', BRIDGE_CALL.x, BRIDGE_CALL.y]);
    if (!go.length) return say('I am learning a spell that sends people to places they have already visited.\nExplore the world, then come back to me!', w);
    const i = await ask('I can send you to any place you have visited. Where to?', [...go.map(g => g[0]), 'Stay here'], w);
    if (i < 0 || i >= go.length) return say('Come back whenever your feet are tired.', w);
    await say('Hold on to your boots!', w); Sound.fx('magic'); await warp(go[i][1], go[i][2], go[i][3], 'up');
  }],
  liora: ['Princess Liora', 'liora', async () => {
    const w = 'Princess Liora';
    if (S.f.won) return say('Want to race me to the harbour? No magic allowed!', w);
    await say(S.f.crest && S.f.flute && S.f.ember ? 'You have all three relics! Go to the north shore of the desert, west of Emberfall, and look toward Gloomspire.' : 'I heard Malgrath talking. The Moonbridge needs three relics: the Knight\'s Crest, the Tide Flute and the Ember Stone.\nHe is afraid of them. That is a good sign!', w);
    note('c4');
  }],
  maid: ['Maid', 'maid', 'This is Princess Liora\'s room. She has read every book on that shelf twice.\nThe wizard across the hall says she knows more about the Moonbridge than he does.'],
  page: ['Page', 'boy', 'Press Menu at any time and choose Quest. It tells you what to do next.\nIf you get lost, look at the Map there too!'],
  guardA: ['Guard', 'guard', 'When a monster has you worried, Run is a smart choice. Even knights do it.'],
  guardB: ['Guard', 'guard', 'If you ever fall in battle, we will carry you home. You keep all your gold and experience.'],
  gateA: ['Gate Guard', 'guard', 'Brookhollow is southwest along the road. Monsters get tougher the farther you go from the castle.'],
  gateB: ['Gate Guard', 'guard', 'See that black tower over the water? That is Gloomspire. It gives me the shivers.'],
  priest: ['Priest', 'priest', async () => { await say('Rest a moment, child.', 'Priest'); healAll(); Sound.fx('heal'); await say('Your HP and MP are full again. Come back any time. There is no charge.', 'Priest'); }],
  b_elder: ['Elder Maren', 'elder', async () => {
    const w = 'Elder Maren'; note('c1');
    if (S.f.crest) return say('That is the Knight\'s Crest! I never thought I would see it.\nFor the other relics, go to Saltmere. Take the north road from the castle, then cross the bridge to the east.', w);
    await say('The Dawn Knight carried three relics across the Moonbridge. When peace came, they were hidden far apart.\nThe Knight\'s Crest lies at the bottom of Whispering Cave, northwest of here. Something made of stone guards it.\nIt is pitch dark inside. Take a torch! And do not go before level 4.', w);
  }],
  b_girl: ['Girl', 'girl', 'The weapon shop has a sword sign. The item shop has a red bottle. The inn has a bed.\nI painted the bed one!'],
  b_man: ['Farmer', 'man', 'Two or three Healing Herbs in your bag can turn a lost fight into a win.'],
  b_boy: ['Boy', 'boy', 'A ghost called a Spook lives in the woods. It threw blue fire at me. I ran so fast I lost a shoe!'],
  s_scholar: ['Scholar Wynn', 'elder', async () => {
    const w = 'Scholar Wynn'; note('c2');
    if (S.f.flute) return say('You solved it! Now the sea will listen to you.\nThe last relic, the Ember Stone, is in the desert across the sea.', w);
    await say('You seek the Tide Flute? I have the old verse here. Listen closely.\n"Where the land reaches north, one stone stands alone.\n"Four steps from the stone to the morning sun. Then two steps more to the midday sun.\n"Look down, and the tide will sing."', w);
    await say('I have been puzzling over it for forty years. My knees are too old for digging!', w);
  }],
  s_man: ['Fisherman', 'man2', 'Need to open a locked door? The shop with the key sign sells Magic Keys. Each key works once.'],
  s_woman: ['Weaver', 'woman', async () => { await say('A green dragon called Verdrake lives in Drake\'s Hollow. Cross the south bridge and follow the road.\nMy cousin heard a girl singing in there. Who would sing in a dragon\'s cave?', 'Weaver'); await say('There is a locked gate inside, so take two Magic Keys. You will want level 8, too.', 'Weaver'); }],
  s_boy: ['Boy', 'boy', 'Grandpa taught me sailor facts. The sun rises in the east. At midday it is in the south. It sets in the west.\nSo you are never lost if you can see the sun!'],
  captain: ['Captain Brask', 'sailor', async () => {
    const w = 'Captain Brask';
    if (!S.f.liora) return say(S.f.dragon ? 'The dragon is beaten? Ha! Bring the princess home first, then we sail.' : 'I sail to the desert town of Emberfall. But not now!\nThe dragon Verdrake burns every ship it sees. Until somebody deals with it, I stay right here.', w);
    if (await yes('The sea is safe again, thanks to you! Shall we sail to Emberfall?', w)) { await say('Anchors up!', w); await warp('ember', 20, 17, 'left'); }
  }],
  captain2: ['Captain Brask', 'sailor', async () => { if (await yes('Shall we sail back to Saltmere?', 'Captain Brask')) await warp('salt', 13, 4, 'down'); }],
  e_sage: ['Sage Idris', 'desert', async () => {
    const w = 'Sage Idris'; note('c3');
    if (S.f.ember) return say('The Sphinx liked you. It hardly ever likes anyone.\nNow follow the road west, then north to the shore. Hold up the relics and look at Gloomspire.', w);
    await say('The Ember Stone is in the Sun Shrine, southwest of town. Follow the road.\nA Sphinx guards it. It does not fight. It asks three riddles, and it only respects a clever mind.', w);
  }],
  e_man: ['Trader', 'desert', 'People here say a promise is worth more than gold. You can give it away and still have to keep it.'],
  e_woman: ['Map Maker', 'woman2', 'I draw maps all day. Cities with no people! Rivers with no water! I love my job.'],
  e_girl: ['Girl', 'girl', 'Flame Imps are hot, so fire spells hardly hurt them. Use your sword!'],
  sphinx: ['Sphinx', 'sphinx', async () => {
    const w = 'Sphinx';
    if (S.f.ember) return say('A clever mind. I will be telling this story for a thousand years.', w);
    if (!await yes('I keep the Ember Stone. Answer three riddles and it is yours. Are you ready?', w)) return say('I have waited nine hundred years. I can wait a little longer.', w);
    const R = [['I have cities, but no houses. I have forests, but no trees. I have rivers, but no water. What am I?', ['A dream', 'A map', 'A desert', 'A painting'], 1],
      ['The more of them you take, the more you leave behind. What are they?', ['Coins', 'Cookies', 'Footsteps', 'Breaths'], 2],
      ['You can give me to a friend, and still you must keep me. What am I?', ['A gift', 'A secret door', 'A pet', 'A promise'], 3]];
    for (const [q, a, r] of R) while (true) {
      const i = await ask(q, a, w); if (i === r) { Sound.fx('heal'); await say(['Correct.', 'Well done.', 'You are wise.'][R.findIndex(x => x[0] === q)], w); break; }
      Sound.fx('no'); if (i < 0) return say('Come back when you have thought about it.', w); await say('No. Think about it once more.', w);
    }
    await say('Take the Ember Stone. It has been cold for so long. In your hand, it glows.', w); await relic('ember');
  }],
  guardian: ['Stone Guardian', 'golem', async () => {
    await say('WHO... WAKES... ME?\nONLY... THE BRAVE... MAY HOLD... THE CREST.', 'Stone Guardian');
    if (!await yes('(Fight the Stone Guardian?)')) return;
    if (await battle('guardian') === 'win') { S.f.guardian = 1; await say('YOU... ARE... BRAVE. TAKE... IT.', 'Stone Guardian'); autosave(); }
  }],
  verdrake: ['Verdrake', 'verdrake', async () => {
    await say('Sssso. Another tiny knight. Malgrath promised me ships to burn if I kept one little princess.\nI like my job. Do not make me late for lunch.', 'Verdrake');
    if (!await yes('(Fight Verdrake?)')) return;
    if (await battle('verdrake') === 'win') { S.f.dragon = 1; await say('Enough! You win! I am moving to a quieter cave...', 'Verdrake'); autosave(); }
  }],
  lioraCell: ['Princess Liora', 'liora', async () => {
    const w = 'Princess Liora';
    await say(`Somebody beat Verdrake? And it was you?\nI am Liora. I have been singing for days so that someone would hear me. You must be ${S.name}!`, w);
    while (!await yes('Will you take me home?', w)) await say('Very funny. I will ask again.', w);
    await say('Hold my hand. I know the Homeward spell!', w); S.f.liora = 1; healAll(); await warp('castle', 11, 3, 'up');
    await say(`Liora! My brave girl!\n${S.name}, the whole realm thanks you. Please accept 500 gold.`, 'King Aldren'); S.gold += 500; Sound.fx('chest');
    await say('Father, we are not finished. I heard Malgrath talking in his sleep about the Moonbridge.\nIt needs three relics: the Knight\'s Crest, the Tide Flute and the Ember Stone.', w); note('c4');
    await say('Now that the dragon is gone, the ship at Saltmere can sail to the desert again. Try there next!', w); autosave();
  }],
  moonwell: ['Moonwell', 'well', async () => { healAll(); Sound.fx('heal'); await say('The water shines like the moon. Your HP and MP are full!'); }],
  malgrath: ['Malgrath', 'shade', async () => {
    const w = 'Malgrath';
    if (S.f.won) return say('Only an empty cloak is left.');
    await say(`So, ${S.name}. You crossed my water, climbed my tower and woke me from my nap.\nI could use someone like you.`, w);
    while (await yes('Join me! No more lessons. No more bedtimes. Nobody will ever tell you what to do. Well?', w)) {
      await fade(1); await say(`${S.name} sat down on the second throne.\nThere were no lessons. There were no bedtimes.\nThere was also no sunshine, no birthday cake and nobody to play with. Forever is a very long time.`); await say('...Wait. Was that really your answer?'); await fade(0);
    }
    await say('Then you will be a very small shadow on my very large floor!', w); healAll();
    if (await battle('malgrath') !== 'win') return;
    await say('Ha... ha ha ha! Did you think THIS was my true shape?', w);
    healAll(); Sound.fx('heal'); await say('The three relics shine. Far away, Liora is singing. Your HP and MP are full!');
    if (await battle('dragon') === 'win') await ending();
  }],
};
async function ending() {
  Sound.song('end'); S.f.won = 1; await say('The Shadow Dragon breaks apart like smoke in the wind.\nOn the floor lies a small, warm light. It is the Dawnstone.'); Sound.fx('relic');
  await say(`${S.name} lifts it up. For the first time in many days, the sun rises over Eldermoor.`);
  healAll(); await warp('castle', 11, 3, 'up', 'end');
  await say('Listen to the bells! The whole realm is awake and dancing!', 'King Aldren');
  await say(`You did not just beat the dark, ${S.name}. You kept your promise.\nMy grandmother told me the Dawn Knight was not the strongest in the land. Just the one who kept going.`, 'Princess Liora');
  await say(`Then let the royal book say: here stands Sir ${S.name}, the new Dawn Knight!`, 'King Aldren');
  autosave(); await credits();
}
const RELICS = {
  crest: ["Knight's Crest", 'A silver badge with a rising sun. The first relic.'], flute: ['Tide Flute', 'It sounds like the sea. The second relic.'],
  ember: ['Ember Stone', 'Warm, and as red as a sunset. The third relic.'], sword: ['Dawnblade', 'The sword of the Dawn Knight.'],
};
const CLUES = {
  c1: 'Elder Maren: The Knight\'s Crest is at the bottom of Whispering Cave, in the northwest. Take a torch.',
  c2: 'Scholar Wynn: "Where the land reaches north, one stone stands alone. Four steps from the stone to the morning sun. Then two steps more to the midday sun. Look down, and the tide will sing."',
  c3: 'Sage Idris: The Ember Stone is in the Sun Shrine, southwest of Emberfall. The Sphinx asks three riddles.',
  c4: 'Princess Liora: The Moonbridge needs three relics: the Knight\'s Crest, the Tide Flute and the Ember Stone.',
};
function goal() {
  const f = S.f;
  if (f.won) return 'The realm is safe! Explore as long as you like.';
  if (!f.met) return 'Talk to the king.';
  if (!f.v_brook) return 'Follow the road southwest to Brookhollow. Talk to people and buy better gear.';
  if (!f.crest) return S.lv < 4 ? 'Grow to level 4 near Brookhollow. Then look for the Knight\'s Crest in Whispering Cave, in the northwest.' : 'Find the Knight\'s Crest in Whispering Cave, in the northwest. Bring a torch and herbs.';
  if (!f.v_salt) return 'Take the north road from the castle, then cross the bridge east to Saltmere.';
  if (!f.flute && !f.c2) return 'Talk to the people of Saltmere. Somebody knows about the Tide Flute.';
  if (!f.dragon) return (f.flute ? '' : 'Solve the verse about the Tide Flute.\n') + 'When you reach level 8, face the dragon in Drake\'s Hollow, southeast of Saltmere. Take two Magic Keys.';
  if (!f.liora) return 'The dragon is beaten! Find Princess Liora behind it.';
  if (!f.v_ember) return 'Sail from the dock in Saltmere to the desert town of Emberfall.';
  if (!f.flute) return 'Solve the verse about the Tide Flute, in the north near Saltmere.';
  if (!f.ember) return 'Find the Ember Stone in the Sun Shrine, southwest of Emberfall.';
  if (!f.bridge) return 'Take the three relics to the north shore of the desert, west of Emberfall. Face Gloomspire and press A.';
  if (!f.sword) return 'Enter Gloomspire. The Dawn Knight\'s sword is somewhere inside.';
  return 'Climb to the top of Gloomspire and face Malgrath. Level 13 is a good idea.';
}
