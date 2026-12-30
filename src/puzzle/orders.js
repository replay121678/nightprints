// Read left to right on the tray. Lowercase channels turn, uppercase are fixed.
// c curve, s straight, r ramp, b bridge. The digit is graph.js's initial rot.
// I V K are the three doors, i v k their destinations. The letter after each
// is its open edge. A dot leaves a town lot outside the channel network.
const channels = { c: 'curve', s: 'straight', r: 'ramp', b: 'bridge' };
const people = { i: 'indigo', v: 'vermilion', k: 'child' };

function order(number, title, line, rows, wishes) {
  const tiles = [], walkers = [];
  const grid = rows.map(row => row.split(/\s+/));
  grid.forEach((row, y) => row.forEach((token, x) => {
    if (token === '.') return;
    const [block, place] = token.split('@');
    const [symbol, dir] = block, code = symbol.toLowerCase();
    const locked = symbol !== code;
    const tile = { x, y, rot: 0, locked: true };
    if (place) tile.place = place;
    if (channels[code]) {
      Object.assign(tile, { type: channels[code], rot: Number(dir), locked });
    } else {
      const id = code === 'k' ? 'c' : code;
      if (locked) {
        const who = people[code], from = 'door-' + id;
        walkers.push({ who, from, to: number === 8 ? 'home' : 'home-' + id });
        Object.assign(tile, { type: 'source', id: from, outDir: dir, initialColor: who === 'child' ? 'clear' : who });
      } else {
        Object.assign(tile, { type: 'imprint', id: number === 8 ? 'home' : 'home-' + id, inDir: dir });
      }
    }
    tiles.push(tile);
  }));
  return { number, title, line, width: grid[0].length, height: grid.length, tiles, walkers, wishes };
}

export const ORDERS = [
  order(1,
    { en: 'A Way to the Well', ko: '우물 가는 길' },
    {
      en: 'The indigo shop wants a way to the well. Send Indigo, and the walk is printed. Tomorrow they take it.',
      ko: '쪽빛 가게가 우물까지 갈 길을 찍어 달란다. 쪽빛을 보내면 걸은 길이 종이에 남는다. 내일은 그 길로 걷는다.',
    }, [
      'IE C2 C1 iW@well',
      'C1 c3 c3 C2',
      'C0 s0 s0 C3',
    ], []),

  order(2,
    { en: 'The Other Shop', ko: '건너편 가게' },
    {
      en: 'Now the vermilion shop wants one too. On the same sheet, but never where the other one walks.',
      ko: '이번엔 주홍 가게란다. 같은 종이에 찍되, 저쪽이 걷는 데로는 싫다는구나.',
    }, [
      '.       C1 C2 vS@lantern .',
      'iE@well c2 c0 c3         c1',
      '.       C0 c0 c2         c2',
      'IE      s1 C3 C0         VW',
    ], [{ kind: 'apart' }]),

  order(3,
    { en: 'Over and Under', ko: '다리 위와 아래' },
    {
      en: 'Three months without a word. If they must cross, one goes over and one goes under.',
      ko: '석 달째 말을 안 한단다. 꼭 엇갈려야 하면 하나는 위로, 하나는 아래로 보내라.',
    }, [
      'IS      C1 c1 c1      c2 VS',
      'C0      s1 c2 c3      c0 C3',
      'C1      r0 b1 r1      c1 c1',
      'C0      c1 c3 s0      c1 c2',
      'vE@well c3 c2 C3@rice C0 iW@lantern',
    ], [{ kind: 'apart' }]),

  order(4,
    { en: 'One Bench', ko: '긴 의자 하나' },
    {
      en: 'The child asks if they could meet by accident. Once, at the bench.',
      ko: '꼬마가 묻는구나. 둘이 어쩌다 마주칠 수 없느냐고. 긴 의자에서, 딱 한 번만.',
    }, [
      'IE       s1 c2       C2 C1 VW',
      'C1@wall  S1 s0       c1 c3 c1',
      'C0@pines c0 s0@bench c1 c2 c3',
      'C1       c3 c3       c0 c0 C2',
      'vN@well  c3 s1       c2 c2 iN@lantern',
    ], [{ kind: 'meet', at: 'bench', times: 1 }]),

  order(5,
    { en: 'Two Excuses', ko: '핑계 둘' },
    {
      en: 'They quarreled again. One has to see to the jars, the other to the pines. So they say.',
      ko: '또 다퉜다는구나. 하나는 항아리를 보러 가고, 하나는 소나무를 보러 간단다. 말은 그렇다.',
    }, [
      'IE      C2 C1      c2       C1 VW',
      'c0      c3 c2@jars c1       c3 c2',
      'c0      s0 c2      c3       s0 c2',
      'c0      c0 c3      c0@pines c1 c3',
      'iE@rice C3 c0      c3       C0 vW@well',
    ], [
      { kind: 'apart' },
      { kind: 'pass', who: 'indigo', at: 'jars' },
      { kind: 'pass', who: 'vermilion', at: 'pines' },
    ]),

  order(6,
    { en: 'Three Steps', ko: '세 걸음' },
    {
      en: 'Neither said it, but both asked for the same three steps.',
      ko: '아무도 말은 안 했지만, 둘 다 같은 세 걸음을 넣어 달라는구나.',
    }, [
      'vS@well C1@wall c0 c1        c1 iS@lantern',
      'C0      c1      c3 c0        s0 C3',
      'c1      c0      c1 s0@stones c0 c2',
      'c0      c0      s0 c1        c2 c3',
      'IE      C3      c0 c2        C0 VW',
    ], [{ kind: 'together', steps: 3 }]),

  order(7,
    { en: 'The Letter', ko: '심부름' },
    {
      en: 'The child carries a letter. The two must not know that we know.',
      ko: '꼬마가 편지를 나른단다. 우리가 안다는 걸 둘이 알면 안 된다.',
    }, [
      'IE       C2 c0 s0 S1 VW',
      'c0       c0 c2 s1 c2 vS@jars',
      'c2       c1 c0 c1 c0 C3',
      'c0       c2 c0 s0 c1 C2',
      'iN@pines KN c0 c3 c3 kN@lantern',
    ], [
      { kind: 'meet', who: ['child', 'indigo'], times: 1 },
      { kind: 'meet', who: ['child', 'vermilion'], times: 1 },
      { kind: 'apart' },
    ]),

  order(8,
    { en: 'One Door', ko: '문 하나' },
    {
      en: 'They came in together. From the bench on, one road, and one door.',
      ko: '오늘은 둘이 같이 왔더구나. 긴 의자부터는 한 길, 문도 하나란다.',
    }, [
      'C1@rice c1 c1       iS@lantern C1@pines C2',
      'c1      c3 c0       c1         c3       S0',
      'c3      s1 c1@bench s1         c2       S0',
      'c0      c0 c0       c3         c1       C3@wall',
      'IE      C3 c1       c0         s1       VW',
    ], [{ kind: 'first', at: 'bench' }, { kind: 'home' }]),
];
