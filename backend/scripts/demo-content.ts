import type { ReframeInput } from '../src/journal/validation';

export const AUTUMN_GRATITUDES = [
  'Crunching through a whole street of orange leaves on the way to work.',
  'The first cup of hot apple cider of the season.',
  'Mum called just to ask how my week was going.',
  'Golden hour light through the kitchen window while I cooked.',
  'Finding my favourite wool scarf in the back of the closet.',
  'A slow Sunday morning with pancakes and nowhere to be.',
  'The maple outside my window finally turned bright red.',
  'Pumpkin soup that actually turned out like the recipe photo.',
  'A long walk in the park with the leaves still falling.',
  'My neighbour shared the last tomatoes from her garden.',
  'Rain on the roof while I read under a blanket.',
  'Clocks went back: an extra hour of sleep!',
  'Carving a lopsided pumpkin and laughing about it.',
  'Warm socks straight out of the dryer.',
];

export const WINTER_GRATITUDES = [
  'The first snow of the year, big soft flakes, while I had my coffee.',
  'Hot chocolate with too many marshmallows.',
  'The heater clicking on when I got home cold and wet.',
  'Fairy lights going up in the window across the street.',
  'A snowy walk with the dog, who tried to eat every snowflake.',
  'Wrapping up in the big quilt Grandma made.',
  'Soup simmering all afternoon and the whole flat smelling of it.',
  'Seeing my breath on the morning walk, and the sky so clear.',
  'Writing the first holiday card of the year.',
  'Baking gingerbread and eating the broken ones.',
];

export const ANY_SEASON_GRATITUDES = [
  'A friend sent me a funny picture of her cat wearing a tiny hat.',
  'My coworker covered for me when I was running late.',
  'Finishing the book I’ve been reading for weeks.',
  'A good, honest talk with my sister on the phone.',
  'The barista remembered my order.',
  'Getting eight full hours of sleep.',
  'Clean sheets on the bed tonight.',
  'A message from an old friend out of nowhere.',
  'Finally fixing the squeaky door that’s bugged me for months.',
  'Laughing until I cried at dinner with friends.',
  'My plants are actually alive and growing a new leaf.',
  'A quiet lunch break in the sun on a bench.',
  'The bus came just as I reached the stop.',
  'Someone held the door and smiled on a grey day.',
  'Trying a new recipe and it was delicious.',
  'My body felt strong on today’s run.',
  'A whole evening with no screens, just music.',
  'My manager thanked me for the extra effort on the report.',
  'Fresh bread from the bakery down the road.',
  'Being able to help a friend move into her new place.',
  'A really good cup of tea at exactly the right moment.',
  'Getting through my whole to-do list before 5pm.',
];

export const THANKSGIVING_GRATITUDES = [
  'Thanksgiving dinner with the whole family around one (too small) table.',
  'Dad’s famous stuffing, and everyone fighting over the crispy bits.',
  'Going around the table saying what we’re thankful for. I got a little teary.',
  'A long walk after dinner with my cousins, everyone too full to talk.',
];

interface ReframeDemo {
  situation: string;
  emotions: ReframeInput['emotions'];
  thought: string;
  reframe: string;
  traps: NonNullable<ReframeInput['thinkingTraps']>;
  reflection?: string;
  answer?: string;
}

export const DEMO_REFRAMES: ReframeDemo[] = [
  {
    situation: 'My presentation got cut short and my manager left the meeting early.',
    emotions: ['anxious', 'disappointed'],
    thought: 'Everyone thinks I’m boring and I wasted their time.',
    reframe:
      'Meetings run over all the time. I can ask my manager for five minutes to finish the key points.',
    traps: ['mind-reading', 'catastrophising'],
    reflection:
      'That sounds deflating, especially after preparing. It might be mind reading: assuming you know why your manager left. What else could explain it?',
    answer: 'Maybe she had another meeting. She did nod at my numbers.',
  },
  {
    situation: 'A friend didn’t reply to my message for two days.',
    emotions: ['hurt', 'lonely'],
    thought: 'She doesn’t care about our friendship anymore.',
    reframe:
      'She’s been really busy with her new job. One slow reply doesn’t erase years of friendship.',
    traps: ['mind-reading', 'overgeneralising'],
  },
  {
    situation: 'I forgot to call the dentist back, again.',
    emotions: ['frustrated', 'guilty'],
    thought: 'I can’t keep track of anything. I’m hopeless.',
    reframe: 'I forgot one call in a busy week. I’ll set a reminder and call first thing tomorrow.',
    traps: ['labelling', 'all-or-nothing'],
    reflection:
      'It’s frustrating when something slips twice. Calling yourself hopeless might be labelling: one missed call becoming a verdict. How much else did you keep track of this week?',
  },
  {
    situation: 'Got some critical feedback on my code review.',
    emotions: ['ashamed', 'anxious'],
    thought: 'They must think I’m not good enough for this job.',
    reframe: 'Feedback is how everyone on the team improves. Most comments were small and fixable.',
    traps: ['mind-reading', 'discounting-positives'],
  },
  {
    situation: 'Snapped at my partner when I got home tired.',
    emotions: ['guilty', 'tired'],
    thought: 'I’m a terrible partner.',
    reframe: 'I was exhausted and I apologised. Next time I’ll say I need ten quiet minutes first.',
    traps: ['labelling', 'personalising'],
    reflection:
      'It makes sense you feel bad. You care about them. “Terrible partner” might be labelling one tired moment. What would you say if they had snapped after a long day?',
    answer: 'I’d tell them it’s okay and to rest.',
  },
  {
    situation: 'The weekend plans with friends got cancelled last minute.',
    emotions: ['disappointed', 'lonely'],
    thought: 'Nobody really wants to hang out with me.',
    reframe:
      'It was cancelled because two people got sick. I can suggest a new date and enjoy a quiet Saturday.',
    traps: ['overgeneralising', 'personalising'],
  },
  {
    situation: 'My to-do list keeps growing and I didn’t finish half of it today.',
    emotions: ['overwhelmed', 'anxious'],
    thought: 'I should be able to handle all of this.',
    reframe: 'It’s a lot for one person. I’ll pick the three things that matter most tomorrow.',
    traps: ['should-statements', 'all-or-nothing'],
  },
  {
    situation: 'I didn’t go to the gym all week.',
    emotions: ['disappointed', 'guilty'],
    thought: 'I always give up on everything.',
    reframe:
      'I walked a lot this week and slept better. I can go once next week and build from there.',
    traps: ['overgeneralising', 'discounting-positives'],
    reflection:
      'Missing a week can feel like proof of something bigger. “Always” might be overgeneralising. When have you kept going with something?',
    answer: 'I’ve kept journaling for a month now.',
  },
  {
    situation: 'Waiting to hear back about the apartment application.',
    emotions: ['anxious', 'scared'],
    thought: 'They’ll definitely pick someone else.',
    reframe:
      'I don’t know yet. My application was solid, and if not this one, there will be others.',
    traps: ['fortune-telling', 'catastrophising'],
  },
  {
    situation: 'Spilled coffee on my shirt right before a video call.',
    emotions: ['frustrated', 'ashamed'],
    thought: 'Today is ruined.',
    reframe: 'It was a rough five minutes, not a ruined day. Nobody even noticed on camera.',
    traps: ['catastrophising', 'mental-filter'],
  },
  {
    situation: 'My sister and I argued about holiday plans.',
    emotions: ['angry', 'hurt'],
    thought: 'She never listens to what I want.',
    reframe: 'We both want the holidays to be nice. I’ll tell her calmly what matters most to me.',
    traps: ['overgeneralising', 'blaming'],
  },
  {
    situation: 'Felt awkward and quiet at a work social.',
    emotions: ['anxious', 'lonely'],
    thought: 'Everyone noticed how weird I was.',
    reframe:
      'Most people were busy with their own conversations. I had one good chat, and that counts.',
    traps: ['mind-reading', 'discounting-positives'],
    reflection:
      'Social events can be draining. It might be mind reading to assume everyone noticed. Was there a moment that felt okay?',
    answer: 'The chat with Sam about hiking was nice.',
  },
  {
    situation: 'The grey, dark afternoons are getting to me.',
    emotions: ['sad', 'tired'],
    thought: 'Winter is going to be miserable.',
    reframe: 'Short days are hard for me. A morning walk and a lamp by my desk helped last year.',
    traps: ['fortune-telling', 'emotional-reasoning'],
  },
  {
    situation: 'I made a mistake in an email to a client.',
    emotions: ['ashamed', 'anxious'],
    thought: 'I’m going to get in trouble for this.',
    reframe: 'It was a small typo and I sent a quick correction. Clients understand that happens.',
    traps: ['catastrophising', 'fortune-telling'],
  },
];
