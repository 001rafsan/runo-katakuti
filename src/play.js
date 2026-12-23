// What RUNO Katakuti shows: everyone's mark, small boards won, where you may play, and what fades next in the moving game
import { SYM } from './engine.js';
import { COL } from './board.js';
const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]), CN = ['লাল', 'নীল', 'সবুজ', 'হলুদ'];
const BOARDN = ['ওপরে-বাঁয়ে', 'ওপরে-মাঝে', 'ওপরে-ডানে', 'মাঝে-বাঁয়ে', 'একদম মাঝে', 'মাঝে-ডানে', 'নিচে-বাঁয়ে', 'নিচে-মাঝে', 'নিচে-ডানে'];
export default {
  tapRolls: false,
  badge: (G, p) => G.ult ? bn(G.small.filter(v => v === p).length) : SYM[p],
  made: (G, p) => G.ult && G.small.filter(v => v === p).length > 0 && G.small.filter(v => v === p).length === Math.max(...[...Array(G.n).keys()].map(q => G.small.filter(v => v === q).length)),
  color: (G, p) => COL[p],
  status(G, p, me, on) { if (on && !G.over) return 'ভাবছে'; return `${SYM[p]} চিহ্ন`; },
  score(G, name, me) {
    let h = `তুমি ${CN[me]} (<b>${SYM[me]}</b>)`;
    if (G.ult) { h += ` · জেতা ছোট বোর্ড: ${[...Array(G.n).keys()].map(q => `${SYM[q]} ${bn(G.small.filter(v => v === q).length)}`).join(' · ')}`; if (!G.over) h += G.active < 0 ? '<br>যেকোনো খোলা ছোট বোর্ডে চাল দেওয়া যাবে' : `<br>খেলতে হবে ${BOARDN[G.active]}র ছোট বোর্ডে`; }
    else { h += ` · তিনটা এক লাইনে · প্রত্যেকের হাতে মাত্র ৩টা চিহ্ন · চাল ${bn(G.plies)}/${bn(G.cap)}`; if (!G.over && G.hist[G.turn].length >= 3) h += '<br>আবছা চিহ্নটা পরের চালেই মুছে যাবে'; if (G.n === 2 && G.plies === 0) h += '<br>প্রথম চালে মাঝের ঘর নেওয়া যায় না'; }
    if (!G.over && G.turn === me) h += '<br><b>তোমার চাল:</b> একটা ঘর ছোঁও';
    return h;
  },
  buttons: () => [],
  botWait: () => 550,
  why: () => 'এখন তোমার পালা নয়',
  async show(ctx, p, a, res) {
    const { sfx } = ctx; if (!res) return;
    sfx.tick();
    if (res.small != null) { sfx.special(); ctx.say(p, 'ছোট বোর্ডটা আমার!', 'joy'); }
    if (res.full != null) ctx.toast('একটা ছোট বোর্ড ভরে গেল, কেউ জিতল না');
    if (res.gone != null) sfx.whoosh?.();
    if (res.line) { sfx.win(); ctx.burst('কাটাকুটি!', COL[p]); }
    if (res.draw) ctx.toast('কেউ লাইন মেলাতে পারল না: ড্র');
    await ctx.sleep(60);
  },
  end(G) { const draw = G.winners.length === G.n, rows = [...Array(G.n).keys()].sort((a, b) => G.winners.includes(b) - G.winners.includes(a)).map(p => [p, draw ? 'ড্র' : G.winners.includes(p) ? 'জয়ী' : 'হার', G.ult ? `${SYM[p]} · ${bn(G.small.filter(v => v === p).length)}টা ছোট বোর্ড` : `${SYM[p]} চিহ্ন`]); return { title: draw ? 'ড্র!' : null, rows, goal: G.ult ? (G.line ? 'তিনটা ছোট বোর্ড এক লাইনে' : 'বেশি ছোট বোর্ড যার, জয় তার') : 'তিনটা চিহ্ন এক লাইনে' }; },
};
