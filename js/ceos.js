// CEO classes. Each class hooks into the engine:
//   init(g), onQuarterStart(g), onEndQuarter(g), onAfterResults(g, hit), onLaunch(g, ok), onCard(g, id)
//   growthBonus(g) -> extra growth per quarter
//   targetClimb: how much higher Targets get each quarter, on top of the usual rise (0.05 = 5 points)
//   staffing: org: { slots, caps } (starting seats per unit and the most each unit can grow to),
//             recruitOdds(g) -> { legend, rare }, unitMult(g, unit), statMult(g, stat), onHire(g, e),
//             onStaffQuarter(g, scores), fastGrowth(g, e), noRaises, noPoaching, founderInProduct
//   flags: spendMult, launchBonus, repCap, vampire, contrarian, noMissPanic, maxStrikes, immuneTags, shrugOffChance
//   meter: { label } the CEO Meter, stored in g.s.c.meter (its color lives in art/<style>/theme.css)
//   abilities: [{ id, name, scene, phases: ['event'|'actions'], cooldown, desc(g), canUse(g) -> true|string, use(g) }]
//   events: class-only curveballs (same shape as content.js EVENTS)
import { fmt } from './engine.js';
import { companyName, vertical } from './content.js';
import { cull, isOut, removeStaff, burnOut, dismissed, unitScore, UNITS } from './staff.js';

const LIFESTYLE = [
  'Private jet "for recruiting"', 'Wellness retreat in Bali', 'Glass office with no doors',
  'Personal DJ for all-hands', 'Gold-plated standing desk', 'Company-owned surf break', 'Ayahuasca "leadership offsite"',
];
const YOUTH = [
  'Young-person blood transfusions', 'New Zealand bunker (phase 3)', 'Cryogenic pod upgrade',
  'Longevity startup (it\'s just a smoothie)', 'Seasteading feasibility study', 'Hyperbaric sleep chamber',
];

export const CEOS = {
  // =====================================================================
  pivot: {
    id: 'pivot',
    name: 'The Pivot King',
    scene: 'A barefoot founder with flowing blond hair and a headset microphone',
    inspired: 'The serial-founder archetype',
    quote: '"We\'re not a real estate company. We\'re an energy company. We\'re not an energy company. We\'re a consciousness platform."',
    summary: 'Explosive early game powered by Hype. Every advantage comes with an invoice that arrives later.',
    difficulty: 'Fast start · brutal late game',
    meter: { label: 'Hype' },
    pros: [
      'Hype boosts growth. Charisma Raise prints cash based on Hype, not revenue.',
      'Pivot! wipes this quarter\'s morale and rep losses and resets Hype to 60.',
      'Sales-heavy org: starts with 3 Sales seats. Your Sales team scales with Hype (up to ×1.5).',
      'True Believers: anyone hired in the first 4 quarters works for equity (60% cheaper, forever), and great candidates show up far more often.',
      'Press Cycle Hijack buries any curveball.',
    ],
    cons: [
      'Due Diligence Clock: after each raise, you must raise again before a journalist sees your metrics. The clock gets shorter.',
      'Lifestyle Overhead: 4% of revenue goes to jets and glass offices. Can\'t be turned off.',
      'Hidden Whistleblower odds compound while Hype is high.',
      'Tiny back office: Legal starts with 1 seat and can never grow past 3.',
      'Hype under 30 for 2 quarters: most of your True Believers quit together. They had a group chat.',
      'Each Pivot shrinks your investor pool. After 3, the press applies a Credibility Discount.',
    ],
    init(g) {
      Object.assign(g.s.c, { meter: 70, pivots: 0, investorPool: 1, ddClock: null, whistle: 2, lowHype: 0, credibility: 4, flopped: false });
      g.s.cash = 14; // starts leaner, relies on raising
    },
    growthBonus: (g) => (g.s.c.meter - 50) / 800,
    org: { slots: { product: 2, sales: 3, ops: 2, legal: 1 }, caps: { legal: 3 } },
    unitMult: (g, u) => (u === 'sales' ? 0.8 + Math.max(0, g.s.c.meter) / 150 : 1),
    onHire(g, e) {
      if (g.s.quarter <= 4 && !e.tags.includes('believer')) e.tags.push('believer');
    },
    recruitOdds: (g) => (g.s.quarter <= 4 ? { legend: 0.15, rare: 0.4 } : { legend: 0.07, rare: 0.28 }),
    onLaunch(g, ok) {
      if (!ok) {
        g.s.c.flopped = true;
        g.log('Flop detected. This is the perfect moment to Pivot!', 'class');
      } else g.meter(10);
    },
    onCard(g, id) {
      if (['marketing', 'ai', 'expand'].includes(id)) g.meter(6);
    },
    onEndQuarter(g) {
      const s = g.s;
      const c = s.c;
      g.overhead(Math.round(s.revenue * 0.04 * 100) / 100, `Lifestyle: ${g.pick(LIFESTYLE)}`);

      // Due diligence clock
      if (c.ddClock !== null) {
        c.ddClock -= 1;
        if (c.ddClock <= 0) {
          c.ddClock = null;
          g.rep(-22);
          g.meter(-30);
          g.revPct(-0.1);
          g.log('THE DUE DILIGENCE CLOCK RAN OUT. A journalist got your internal metrics. The headline uses the word "mirage."', 'bad');
        } else if (c.ddClock === 1) {
          g.log('Your investors\' associates are asking for "the real numbers." Raise again soon.', 'class');
        }
      }

      // Whistleblower (hidden): compounds while hype outruns reality
      if (c.meter > 55) c.whistle = Math.min(45, c.whistle * 1.4);
      else c.whistle = Math.max(2, c.whistle * 0.75);
      if (g.chance(c.whistle / 100)) {
        g.rep(-25);
        g.meter(-40);
        g.revPct(-0.12);
        g.morale(-20);
        c.whistle = 2;
        g.log('A WHISTLEBLOWER goes public. Internal Slack screenshots are trending. You never saw the odds; they were not small.', 'bad');
      }

      // Late-stage talent magnet
      if (c.meter < 30) {
        c.lowHype += 1;
        if (c.lowHype >= 2) {
          c.lowHype = 0;
          const gone = cull(g, 0.7, { filter: (e) => e.tags.includes('believer') });
          g.morale(-20);
          if (gone.length) g.log(`Your True Believers leave together: ${gone.map((e) => e.name).join(', ')}. They had a group chat.`, 'bad');
          else g.log('The group chat is silent. There is nobody left to leave.', 'class');
        } else {
          g.log('Your early hires have noticed the Hype is gone. They are talking to each other.', 'class');
        }
      } else c.lowHype = 0;

      g.meter(g.has('hypeman') ? -4 : -9);
      c.flopped = false;
    },
    abilities: [
      {
        id: 'pivot', name: 'Pivot!', scene: 'An office chair spinning so fast that the logo on it has changed', phases: ['actions'], cooldown: 1,
        desc: (g) => {
          const c = g.s.c;
          const disc = c.pivots >= 3;
          return `Undo this quarter's morale/rep losses (−${Math.round(g.s.quarterLosses.morale)} morale, −${Math.round(g.s.quarterLosses.rep)} rep so far), rebrand, Hype → ${disc ? 40 : 60}. Revenue −5%. Investor pool shrinks 25%.${disc ? ' Credibility Discount: −8 rep.' : ''} Pivots: ${c.pivots}.`;
        },
        use(g) {
          const s = g.s;
          const c = s.c;
          const old = s.company;
          s.morale = Math.min(100, s.morale + s.quarterLosses.morale);
          s.rep = Math.min(100, s.rep + s.quarterLosses.rep);
          s.quarterLosses = { morale: 0, rep: 0 };
          c.pivots += 1;
          c.investorPool *= 0.75;
          g.revPct(-0.05);
          s.company = companyName(g);
          if (c.pivots > 3) {
            c.meter = Math.max(c.meter, 40);
            g.rep(-8);
            g.log(`PIVOT #${c.pivots}: ${old} is now ${s.company}, "a ${vertical(g)} company." Investors apply a Credibility Discount.`, 'class');
          } else {
            c.meter = Math.max(c.meter, 60);
            g.log(`PIVOT #${c.pivots}: ${old} is now ${s.company}, "a ${vertical(g)} company." The failure never happened.`, 'class');
          }
        },
      },
      {
        id: 'charisma', name: 'Charisma Raise', scene: 'A sunrise photo with a cheque sticking out from behind it', phases: ['actions'], cooldown: 2,
        desc: (g) => `Skip the financials slide. ${Math.round(charismaOdds(g) * 100)}% chance to raise ~${fmt(charismaAmount(g))} (cash, scales with Hype, shrinks as the company ages and with each pivot). Resets the Due Diligence Clock${g.s.c.ddClock ? ` (currently ${g.s.c.ddClock} quarter${g.s.c.ddClock > 1 ? 's' : ''} left)` : ''}.`,
        use(g) {
          const c = g.s.c;
          if (g.chance(charismaOdds(g))) {
            const amt = charismaAmount(g);
            g.cash(amt);
            g.meter(10);
            c.ddClock = Math.max(1, 4 - Math.floor(g.s.quarter / 4));
            c.whistle *= 1.2;
            g.log(`You replaced the financials slide with a sunrise photo and raised ${fmt(amt)}. Due Diligence Clock: ${c.ddClock} quarter${c.ddClock > 1 ? 's' : ''}.`, 'class');
          } else {
            g.meter(-15);
            g.log('An associate asks "but what is the revenue?" The room goes cold. No round. −15 Hype.', 'bad');
          }
        },
      },
      {
        id: 'hijack', name: 'Press Cycle Hijack', scene: 'A satellite dish wearing a press badge', phases: ['event'], cooldown: 1,
        desc: (g) => `Flood the zone with an "industry-changing" announcement and bury this curveball. +10 Hype. Credibility left: ${g.s.c.credibility}.`,
        canUse: (g) => g.s.c.credibility > 0 || 'The press stopped showing up.',
        use(g) {
          g.s.c.credibility -= 1;
          g.meter(10);
          g.s.announced = true;
          g.dismissEvent(`You announce a "partnership with the Moon." Nobody notices the curveball. (Credibility ${g.s.c.credibility} left)`);
        },
      },
    ],
    events: [
      {
        id: 'pk_demo', scene: 'A cardboard box on stage with a screen drawn on in marker', title: 'Investor Wants a Live Demo',
        text: 'A fund would like to see the product working, on a stage, tomorrow. The product is a cardboard box. Someone has drawn a screen on it.',
        choices: [
          { label: 'Draw a better screen', desc: '+15 Hype. Whistleblower odds ×1.8.', effect: (g) => { g.meter(15); g.s.c.whistle *= 1.8; } },
          { label: 'Open the box', desc: '−20 Hype, +6 rep.', effect: (g) => { g.meter(-20); g.rep(6); } },
        ],
      },
      {
        id: 'pk_mag', scene: 'A magazine cover of a turtleneck with a halo above it', title: 'Magazine Cover Offer',
        text: 'They want you in a turtleneck, looking at something slightly above the reader. The halo is included.',
        choices: [
          { label: 'Look slightly above the reader', desc: '+20 Hype, +4% whistleblower odds.', effect: (g) => { g.meter(20); g.s.c.whistle += 4; } },
          { label: 'Say it was a team effort', desc: '+5 rep, −5 Hype.', effect: (g) => { g.rep(5); g.meter(-5); } },
        ],
      },
    ],
  },

  // =====================================================================
  emperor: {
    id: 'emperor',
    name: 'The Legacy Emperor',
    scene: 'An old man in a crown, tiny round glasses and a purple robe',
    inspired: 'The founder who never left',
    quote: '"I built this company. I am this company. Anyone who disagrees is free to work somewhere that doesn\'t exist yet."',
    summary: 'Slow start, compounding Brand Loyalty, and the Founder Override button. Every use costs trust you cannot see.',
    difficulty: 'Slow start · compounds · one bad habit away from security escorting you out',
    meter: { label: 'Brand Loyalty' },
    pros: [
      'Founder Override: dismiss any curveball, or make your next risky Move succeed.',
      'Vision Coherence: Brand Loyalty climbs every quarter and adds growth. Launches succeed more often.',
      'Fear Premium: all one-off spending costs 25% less.',
      'Institutional Memory: immune to "rookie mistake" curveballs.',
      'The Founder works in Product for free, and Product is ×1.15. Product people are your apprentices: +1 stat every quarter.',
      'Fear Premium: nobody dares ask you for a raise.',
      'The Return Arc: if you\'re forced out and the company struggles without you, you come back to a hero\'s welcome. Once.',
    ],
    cons: [
      'Great Expectations: Targets are 50% higher. You did it before, so you can do it again.',
      'Every Override drains hidden Institutional Trust. At zero, the board removes you.',
      'Board Accumulation: hostile directors quietly join. At 5 of 9, you\'re out.',
      'Succession Void: while you\'re gone, nobody can make decisions and the company seizes up.',
      'Talent Ceiling: legends will never work for you, and rare candidates are scarce. Legal starts with a single seat.',
      'When you\'re ousted, you leave Product too.',
      'Iconoclast Tariff: flopped products become zombie projects that drain cash for 2 quarters.',
    ],
    spendMult: 0.75,
    launchBonus: 0.15,
    recruitOdds: () => ({ legend: 0, rare: 0.12 }),
    org: { slots: { product: 3, sales: 2, ops: 2, legal: 1 } },
    founderInProduct: true,
    unitMult: (g, u) => (u === 'product' ? 1.15 : 1),
    fastGrowth: (g, e) => e.unit === 'product',
    noRaises: true,
    immuneTags: ['rookie'],
    init(g) {
      Object.assign(g.s.c, { meter: 15, trust: 8, hostile: 2, ousted: 0, returned: false, struggledWhileOut: false, zombies: [], overrideArmed: false, overrides: 0 });
      g.s.growth = 0.02; // slow start
      g.s.targetMult = 1.5;
    },
    growthBonus: (g) => (g.s.c.ousted ? 0 : g.s.c.meter / 2200),
    onQuarterStart(g) {
      const c = g.s.c;
      if (c.ousted > 0) {
        g.s.lockedOut = true;
        g.log(`You are not CEO this quarter. The board "is exploring options." (${c.ousted} quarter${c.ousted > 1 ? 's' : ''} left in exile)`, 'bad');
      }
    },
    onLaunch(g, ok) {
      if (ok) g.meter(8);
      else {
        g.s.c.zombies.push(2);
        g.log('Iconoclast Tariff: you refuse to cancel the flop. It becomes a zombie project draining $1.5M/quarter for 2 quarters.', 'class');
      }
    },
    onEndQuarter(g) {
      const s = g.s;
      const c = s.c;
      // zombie projects
      c.zombies = c.zombies.map((z) => {
        g.overhead(1.5, 'Zombie project (you won\'t cancel it)');
        return z - 1;
      }).filter((z) => z > 0);

      if (c.ousted > 0) {
        const chaos = 0.04 + s.quarter * 0.01;
        g.revPct(-chaos);
        g.morale(-12);
        g.meter(-10);
        g.log(`Succession Void: nobody knows how to approve anything. Revenue −${Math.round(chaos * 100)}%.`, 'bad');
        return;
      }

      g.meter(5);
      // Board accumulation
      if (c.trust <= 6 && g.chance(0.25 + (6 - c.trust) * 0.08)) {
        c.hostile += 1;
        g.log('A new board member joins. You didn\'t pick them. They smile a lot.', 'class');
      }
      // Trust tells (you never see the number)
      if (c.trust <= 0 || c.hostile >= 5) {
        oust(g);
      } else if (c.trust <= 2) {
        g.log('The board met last night. You found out from the catering invoice.', 'class');
      } else if (c.trust <= 4) {
        g.log('A consultant has been hired. No one told you. They are interviewing your direct reports.', 'class');
      } else if (c.trust <= 6) {
        g.log('Executives have started replying to your emails with "Per my last email."', 'class');
      }
    },
    onAfterResults(g, hit) {
      const c = g.s.c;
      if (c.justOusted) { c.justOusted = false; return; }
      if (c.ousted > 0) {
        if (!hit) c.struggledWhileOut = true;
        c.ousted -= 1;
        if (c.ousted === 0) {
          if (!c.returned && c.struggledWhileOut) {
            c.returned = true;
            c.trust = 6;
            c.hostile = 2;
            g.morale(30);
            g.rep(20);
            g.revPct(0.12);
            g.meter(25);
            g.log('THE RETURN ARC: the company floundered without you. The board begs you to come back. Hero\'s welcome, stock pops, a documentary crew follows you in.', 'good');
          } else if (c.returned) {
            g.gameOver(false, 'Escorted from the building by security. There is no second Return Arc. Your assistant quietly updates the org chart.');
          } else {
            g.gameOver(false, 'The company did fine without you. The board makes the interim CEO permanent. Nobody calls.');
          }
        }
      }
    },
    abilities: [
      {
        id: 'override', name: 'Founder Override', scene: 'A finger the size of a person pointing at the word No, crossed out', phases: ['event', 'actions'], cooldown: 1,
        desc: (g) => g.s.phase === 'event'
          ? 'Overrule this curveball entirely. It simply doesn\'t happen. Costs hidden Institutional Trust.'
          : `${g.s.c.overrideArmed ? 'ARMED: your next risky Move is guaranteed to succeed.' : 'Arm it: your next risky Move (Launch, AI) is guaranteed to succeed.'} Costs hidden Institutional Trust.`,
        canUse: (g) => !g.s.c.overrideArmed || 'Already armed',
        use(g) {
          const c = g.s.c;
          c.trust -= 1;
          c.overrides += 1;
          if (g.chance(0.25)) {
            c.hostile += 1;
            g.log('The board noted the Override in the minutes. A new independent director is appointed.', 'class');
          }
          if (g.s.phase === 'event') g.dismissEvent('FOUNDER OVERRIDE. "We are not doing this." It doesn\'t happen.');
          else {
            c.overrideArmed = true;
            g.log('Founder Override armed. The next thing you try will work, because you said so.', 'class');
          }
        },
      },
    ],
    events: [
      {
        id: 'em_vp', scene: 'A small executive on a leash, looking at an open door', title: 'A VP Asks for Autonomy',
        text: 'A VP would like to own their roadmap. They have found the end of the leash and are looking at an open door.',
        choices: [
          { label: 'Unclip them', desc: '+2% growth, −8 Brand Loyalty.', effect: (g) => { g.growth(0.02); g.meter(-8); } },
          { label: 'Shorten the leash', desc: '+5 Brand Loyalty, −12 morale, costs Institutional Trust.', effect: (g) => { g.meter(5); g.morale(-12); g.s.c.trust -= 1; } },
        ],
      },
      {
        id: 'em_pet', scene: 'A very old dragon asleep on a pile of unsold gadgets', title: 'Your Pet Project Is Asleep',
        text: 'The dragon you designed in 2003 is asleep on a pile of unsold gadgets. It eats two million a year. Everyone tiptoes.',
        choices: [
          { label: 'Feed the dragon', desc: 'Spend $2M. 30%: +4% growth. 70%: nothing.', cost: 2, effect: (g) => { g.spend(2, 'Pet project'); if (g.consumeOverride() || g.chance(0.3)) { g.growth(0.04); g.log('It works. You were right. You will mention this forever.', 'good'); } else g.log('It was a bad idea in 2003 too.', 'bad'); } },
          { label: 'Let the dragon retire', desc: '−10 Brand Loyalty, but +1 Institutional Trust.', effect: (g) => { g.meter(-10); g.s.c.trust = Math.min(10, g.s.c.trust + 1); } },
        ],
      },
      {
        id: 'em_board', scene: 'A boardroom chair on a campaign poster, wearing a rosette', title: 'Board Election',
        text: 'Two board seats are up. One of the chairs is running a campaign. The chair is polling well.',
        choices: [
          { label: 'Campaign against the chair', desc: 'Spend $1.5M. Remove a hostile director.', cost: 1.5, effect: (g) => { g.spend(1.5, 'Proxy fight'); g.s.c.hostile = Math.max(0, g.s.c.hostile - 1); } },
          { label: 'Sit on it', desc: '50%: another hostile director joins.', effect: (g) => { if (g.chance(0.5)) { g.s.c.hostile += 1; g.log('Another hostile director is elected. You weren\'t paying attention.', 'bad'); } } },
        ],
      },
    ],
  },

  // =====================================================================
  technoking: {
    id: 'technoking',
    name: 'The Technoking',
    scene: 'A man in wraparound sunglasses with a rocket on his T-shirt',
    inspired: 'The erratic, chaos-driven CEO archetype',
    quote: '"I\'m not just running a company. I\'m saving humanity. Also, I just fired 40% of your department via tweet."',
    summary: 'High variance everything. Huge swings, a permanent target on your back, and a phone you shouldn\'t have at 2am.',
    difficulty: 'Chaos · coin flips · most fun to watch fail',
    meter: { label: 'Regulatory Heat' },
    pros: [
      'Post Something Unhinged: once a quarter, a shot at a huge revenue spike.',
      'First Principles: tear down a department. A strong Product team makes a massive cost cut likelier than massive damage.',
      'Cult of Personality: 30% of all reputation hits are shrugged off.',
      'Chaos Immunity: reputation drifts back toward neutral every quarter.',
      'Government Contract Magnet: random government money, despite everything.',
      'Hardcore Culture: Grind counts ×1.5 for everyone, and everyone improves every quarter they survive.',
      'Factory brain: starts with 3 Product and 3 Ops seats.',
      'All Press Is Press: Regulatory Heat boosts growth. The more trouble you\'re in, the faster you grow.',
    ],
    cons: [
      'Chronically Online: a 2am post can happen whether you like it or not.',
      'Priced for Mars: Targets are 30% higher. Investors have seen the rendering.',
      'Regulatory Heat builds every quarter. Above 40, legal fees climb fast. At 100: congressional hearing.',
      'Attention Economy: a quarter without an announcement costs revenue and morale.',
      'Mass Layoff Addiction: every 6 quarters you fire a quarter of your staff. Automatically.',
      'Burnout: each staffed person has a 6% chance a quarter to collapse and miss the next quarter.',
      'Lawyers hate you: Legal is ×0.6 and can never grow past 2 seats. Sales starts with 1.',
      'Messiah Complex: flopped launches become moonshots you can never cancel.',
    ],
    shrugOffChance: 0.3,
    org: { slots: { product: 3, sales: 1, ops: 3, legal: 1 }, caps: { legal: 2 } },
    statMult: (g, k) => (k === 'gri' ? 1.5 : 1),
    unitMult: (g, u) => (u === 'legal' ? 0.6 : 1),
    fastGrowth: () => true,
    onStaffQuarter(g) {
      g.s.staff.forEach((e) => {
        if (e.unit && !isOut(g, e) && g.chance(0.06)) {
          burnOut(g, e, `${e.name} collapsed after a 120-hour week. Burned out for next quarter.`);
        }
      });
    },
    init(g) {
      Object.assign(g.s.c, { meter: 35, layoffTimer: 6, moonshots: 0, postedThisQ: false });
      g.s.morale = 58;
      g.s.targetMult = 1.3;
    },
    growthBonus: (g) => g.s.c.meter / 2000,
    onQuarterStart(g) {
      const c = g.s.c;
      c.postedThisQ = false;
      const p = g.has('burner') ? 0.1 : 0.2;
      if (g.chance(p)) {
        g.log('2:14am. You are awake. You have your phone.', 'class');
        unhingedPost(g, true);
      }
    },
    onLaunch(g, ok) {
      if (!ok) {
        g.s.c.moonshots += 1;
        g.log('Messiah Complex: the failed product is now a "moonshot." You will fund it forever (+$0.8M/quarter).', 'class');
      }
    },
    onEndQuarter(g) {
      const s = g.s;
      const c = s.c;
      g.meter(3);
      if (c.meter > 40) g.overhead(Math.round((c.meter - 40) * 3) / 100, 'Legal fees (permanent aggro)');
      if (c.moonshots) g.overhead(c.moonshots * 0.8, `Moonshots (${c.moonshots}): tunnels, rockets, etc.`);

      if (!s.announced) {
        g.revPct(-0.02);
        g.morale(-5);
        g.log('Attention Economy: a whole quarter with no announcement. Stock dips, LinkedIn profiles get updated.', 'bad');
      }
      if (s.rep < 50) {
        s.rep = Math.min(50, s.rep + 8);
        g.log('Chaos Immunity: everything resets by Thursday. Reputation drifts back up.', 'class');
      }
      if (g.chance(0.4)) g.tempRev(Math.round(s.revenue * 0.2 * 10) / 10, 'Government contract (the irony)');

      c.layoffTimer -= 1;
      if (c.layoffTimer <= 0) {
        c.layoffTimer = 6;
        const gone = cull(g, 0.25);
        g.costsPct(-0.08);
        dismissed(g, gone, 25, { layoff: true });
        g.overhead(2, 'Layoff lawsuits');
        g.meter(10);
        g.log(`MASS LAYOFF ADDICTION: you fire a quarter of staff "for efficiency" (${gone.map((e) => e.name).join(', ')}). Morale obliterated, lawyers thrilled.`, 'bad');
      } else if (c.layoffTimer === 1) {
        g.log('You\'ve started using the word "hardcore" in meetings again. Layoffs are coming.', 'class');
      }

      if (c.meter >= 100) {
        g.overhead(5, 'Congressional hearing settlement');
        g.rep(-20);
        c.meter = 50;
        g.log('REGULATORY HEAT MAXED: congressional hearing. You wear a T-shirt. It goes poorly. $5M settlement.', 'bad');
      }
    },
    abilities: [
      {
        id: 'post', name: 'Post Something Unhinged', scene: 'A glowing phone on a nightstand at 2am', phases: ['actions'], cooldown: 1,
        desc: () => '50%: goes viral (+20% revenue this quarter). 30%: nobody cares. 20%: disaster (+15 Heat, −15 rep). Counts as an announcement.',
        canUse: (g) => !g.s.c.postedThisQ || 'You already posted this quarter (somehow)',
        use: (g) => unhingedPost(g, false),
      },
      {
        id: 'firstprinciples', name: 'First Principles', scene: 'An office building taken apart and laid out neatly on the lawn', phases: ['actions'], cooldown: 3,
        desc: (g) => {
          const p = Math.round(rebuildOdds(g) * 100);
          return `Dismantle a department and rebuild it. ${p}%: costs −22%, +2% growth. ${100 - p}%: revenue −12%, −15 morale. A stronger Product team improves the odds.`;
        },
        use(g) {
          if (g.chance(rebuildOdds(g))) {
            g.costsPct(-0.22);
            g.growth(0.02);
            g.log('First Principles: you rebuilt billing from scratch in a weekend. It actually works better.', 'good');
          } else {
            g.revPct(-0.12);
            g.morale(-15);
            g.log('First Principles: turns out that department was the one making money.', 'bad');
          }
        },
      },
      {
        id: 'hardcore', name: '"Hardcore" Edict', scene: 'A skull wearing a sweatband and a lanyard', phases: ['actions'], cooldown: 4,
        desc: () => 'Everyone signs a loyalty pledge or is fired. 50%: everyone gets +2 Grind, costs −10%. 50%: your best people quit, −30 morale.',
        use(g) {
          if (g.chance(0.5)) {
            g.s.staff.forEach((e) => { e.stats.gri = Math.min(10, e.stats.gri + 2); });
            g.costsPct(-0.1);
            g.log('The pledge works. The survivors ship like maniacs. +2 Grind for everyone.', 'good');
          } else {
            const gone = cull(g, 0.25, { best: true });
            g.morale(-30);
            g.log(`The pledge backfires. Your best people leave: ${gone.map((e) => e.name).join(', ')}.`, 'bad');
          }
        },
      },
    ],
    events: [
      {
        id: 'tk_grudge', scene: 'A toddler riding a rocket and shaking a fist at a newspaper', title: 'Grudge Mode',
        text: 'A columnist has called you "a toddler with a rocket." You have read it eleven times. Ignoring it is not on the list.',
        choices: [
          { label: 'Respond with a drawing', desc: '−8 rep, +5 Heat.', effect: (g) => { g.rep(-8); g.meter(5); } },
          { label: "Have the rocket's lawyer call", desc: 'Spend $1M, +10 Heat.', effect: (g) => { g.overhead(1, 'Defamation lawyers'); g.meter(10); } },
          { label: 'Propose a duel', desc: '+6 rep, −10 morale, +8 Heat.', effect: (g) => { g.rep(6); g.morale(-10); g.meter(8); } },
        ],
      },
      {
        id: 'tk_buy', scene: 'A blue bird in a shopping cart under the moon', title: 'It Is After Midnight',
        text: 'There is a social network in your shopping cart. You do not remember adding it. Board approval is not required after midnight.',
        choices: [
          { label: 'Check out', desc: 'Pay $12M cash. Revenue +10%, recurring costs +12%, +15 Heat.', cond: (g) => g.s.cash >= 12, effect: (g) => { g.cash(-12); g.revPct(0.1); g.costsPct(0.12); g.meter(15); g.s.announced = true; } },
          { label: 'Put the phone down', desc: '−5 morale. You text the team instead.', effect: (g) => g.morale(-5) },
        ],
      },
      {
        id: 'tk_bio', scene: 'A book with its mouth open, talking', title: 'Unauthorized Biography',
        text: 'The book about you has started talking. Chapter nine is called "The Thanksgiving Incident." It is in its third printing.',
        choices: [
          { label: 'Offer to sign copies', desc: '+8% revenue this quarter, −10 rep.', effect: (g) => { g.tempRevPct(0.08, 'Biography buzz'); g.rep(-10); g.s.announced = true; } },
          { label: 'Sue the book', desc: 'Spend $1.5M, +8 Heat, −5 rep.', effect: (g) => { g.overhead(1.5, 'Suing your biographer'); g.meter(8); g.rep(-5); } },
        ],
      },
    ],
  },

  // =====================================================================
  patriarch: {
    id: 'patriarch',
    name: 'The Contrarian Patriarch',
    scene: 'A pale man in a black cape with a red tie and small fangs',
    inspired: 'The secretive, ideologically-driven founder archetype',
    quote: '"Competition is for losers. Democracy is a distraction. Also, I funded your competitor\'s senator. Sleep tight."',
    summary: 'The long game. Passive market share, a shadow network of favors, and a public that will never, ever like you.',
    difficulty: 'Slow burn · forgiving · creepy',
    meter: { label: 'Influence' },
    pros: [
      'Monopoly Purist: market share grows on its own and keeps adding growth.',
      'Shadow Network: spend Influence to make a curveball disappear.',
      'Board Whisperer: spend Influence to quietly remove a competitor\'s CEO.',
      'Long Game: 4 board strikes instead of 3, and missed targets don\'t cause panic.',
      'Contrarian Alpha: unique "buy the dip" option in downturns.',
      'Cult Founder Energy: your staff are never poached. They would never.',
      'Shadow Legal: starts with 3 Legal seats, Legal is ×1.2, and your lawyers generate Influence.',
      'After 3 quarters 80% of staff become Devoted (+2 Integrity, +1 Grind).',
    ],
    cons: [
      'Unsettling Confidence: Targets climb an extra 5 points every quarter. Analysts feel you are holding something back.',
      'Weirdo Ceiling: reputation can never go above 60.',
      'Vampire Optics: marketing backfires when your face is in it.',
      'Youth Potion Spending: 4% of revenue goes to blood, bunkers and cryo pods.',
      'Libertarian Blind Spot: sometimes you turn down free money on principle.',
      'The Tell: once a year you say what you really think in an interview.',
      'Some long-timers get Disturbed instead and leave (−4 rep). Sales can never grow past 3 seats.',
    ],
    repCap: 60,
    vampire: true,
    contrarian: true,
    noMissPanic: true,
    noPoaching: true,
    maxStrikes: 4,
    org: { slots: { product: 2, sales: 1, ops: 2, legal: 3 }, caps: { sales: 3 } },
    unitMult: (g, u) => (u === 'legal' ? 1.2 : 1),
    onStaffQuarter(g, scores) {
      if (scores.legal) g.meter(Math.round(scores.legal / 12));
      [...g.s.staff].forEach((e) => {
        if (e.founder || e.tags.includes('judged') || (e.tenure || 0) < 2) return;
        e.tags.push('judged');
        if (e.trait === 'loyal' || g.chance(0.8)) {
          e.tags.push('devoted');
          e.stats.int = Math.min(10, e.stats.int + 2);
          e.stats.gri = Math.min(10, e.stats.gri + 1);
          g.log(`${e.name} has become Devoted. They now quote you in casual conversation. +2 INT, +1 GRI.`, 'class');
        } else {
          removeStaff(g, e);
          g.rep(-4);
          g.log(`${e.name} attended one too many dinners and is Disturbed. They leave and start a Substack about it.`, 'bad');
        }
      });
    },
    init(g) {
      Object.assign(g.s.c, { meter: 30, share: 10, tellTimer: 4 });
      g.s.rep = 40;
    },
    targetClimb: 0.05,
    growthBonus: (g) => (g.s.c.share - 10) / 600,
    onEndQuarter(g) {
      const s = g.s;
      const c = s.c;
      g.meter(5);
      c.share = Math.min(30, c.share + 1.2);
      g.overhead(Math.round(s.revenue * 0.04 * 100) / 100, `Youth potion: ${g.pick(YOUTH)}`);

      // Cult founder energy: morale polarises
      const before = s.morale;
      s.morale = Math.max(0, Math.min(100, s.morale + (s.morale >= 50 ? 6 : -6)));
      if (Math.abs(s.morale - before) > 0 && (s.morale >= 85 || s.morale <= 20)) {
        g.log(s.morale >= 50 ? 'Cult Founder Energy: your staff are... devoted. Unsettlingly so.' : 'Cult Founder Energy: the few who leave write VERY alarming Glassdoor reviews.', 'class');
      }

      if (g.chance(0.15)) {
        g.overhead(2, 'Libertarian Blind Spot');
        g.log('Libertarian Blind Spot: you turn down a $2M tax credit because "taxation is theft." Your CFO lies down on the floor.', 'bad');
      }

      c.tellTimer -= 1;
      if (c.tellTimer <= 0) {
        c.tellTimer = 4;
        g.rep(-15);
        g.meter(-10);
        g.log('THE TELL: in a podcast you casually explain why democracy is "a legacy system." Clips everywhere.', 'bad');
      }
    },
    abilities: [
      {
        id: 'shadow', name: 'Shadow Network', scene: "A spider's web with a tiny telephone at every corner", phases: ['event'], cooldown: 1,
        desc: () => 'Call in a favor. This curveball quietly goes away. Costs 25 Influence.',
        canUse: (g) => g.s.c.meter >= 25 || 'Need 25 Influence',
        use(g) {
          g.meter(-25);
          g.dismissEvent('A senator, a podcast host and a judge each receive a fruit basket. The problem goes away.');
        },
      },
      {
        id: 'whisper', name: 'Board Whisperer', scene: 'A key on a cushion next to an empty chair', phases: ['actions'], cooldown: 2,
        desc: () => 'Install an ally on a rival\'s board and remove their CEO. Revenue +6%, +4 market share. Costs 45 Influence.',
        canUse: (g) => g.s.c.meter >= 45 || 'Need 45 Influence',
        use(g) {
          g.meter(-45);
          g.revPct(0.06);
          g.s.c.share = Math.min(30, g.s.c.share + 4);
          g.log('Your rival\'s CEO "steps down to spend more time with family." Their customers drift to you.', 'class');
        },
      },
      {
        id: 'capture', name: 'Ideological Capture', scene: 'A library where every book has the same portrait on its spine', phases: ['actions'], cooldown: 2,
        desc: (g) => `Spend ${fmt(g.costOf(2))} funding think tanks. +0.4% growth forever, +10 Influence. Slow, but permanent. Every other quarter.`,
        canUse: (g) => g.canAfford(2) || 'Not enough cash',
        use(g) {
          g.spend(2, 'Think tank funding');
          g.growth(0.004);
          g.meter(10);
          g.log('A new academic chair is endowed in your name. The Overton window shifts a little.', 'class');
        },
      },
    ],
    events: [
      {
        id: 'pa_tour', scene: "A pale man in a cape holding a hot dog at arm's length", title: 'A Relatable Press Tour',
        text: 'PR would like you to be photographed eating a hot dog at a baseball game. You have asked which end is the front.',
        choices: [
          { label: 'Hold the hot dog', desc: '−12 rep.', effect: (g) => { g.rep(-12); g.log('You hold the hot dog like it is a foreign object. It becomes a meme.', 'bad'); } },
          { label: 'Decline from the shadows', desc: '+10 Influence.', effect: (g) => g.meter(10) },
        ],
      },
      {
        id: 'pa_rand', scene: 'A marble statue holding up a very heavy paperback', title: 'Ideology Creep',
        text: 'Every article about the company now mentions a very long novel. A statue in the lobby has started holding it up. We did not order the statue.',
        choices: [
          { label: 'Order more statues', desc: '+15 Influence, −1% growth.', effect: (g) => { g.meter(15); g.growth(-0.01); } },
          { label: 'Give the statue a different book', desc: 'Spend $1.5M.', effect: (g) => g.overhead(1.5, 'Narrative management') },
        ],
      },
    ],
  },
};

function charismaOdds(g) {
  return Math.min(0.95, 0.35 + g.s.c.meter / 140);
}
function charismaAmount(g) {
  const s = g.s;
  const age = Math.max(0.3, 1 - (s.quarter - 1) * 0.07);
  return Math.round((6 + s.c.meter * 0.22) * s.c.investorPool * age * 10) / 10;
}

/** First Principles works if your Product team can actually rebuild what you tore down. */
function rebuildOdds(g) {
  return Math.max(0.1, Math.min(0.9, unitScore(g, 'product') / 60));
}

function unhingedPost(g, forced) {
  const s = g.s;
  s.c.postedThisQ = true;
  s.announced = true;
  const roll = g.rand();
  const viral = forced ? 0.35 : 0.5;
  const meh = forced ? 0.35 : 0.3;
  if (roll < viral) {
    g.tempRevPct(0.2, 'Viral post');
    g.rep(4);
    g.log(`${forced ? 'The 2am post' : 'Your post'} goes mega-viral. The stock does a backflip. +20% revenue this quarter.`, 'good');
  } else if (roll < viral + meh) {
    g.rep(-3);
    g.log(`${forced ? 'The 2am post' : 'Your post'} is just a picture of a frog. 4 million likes, no business impact.`, 'info');
  } else {
    g.meter(15);
    g.rep(-15);
    g.log(`${forced ? 'The 2am post' : 'Your post'} triggers an SEC inquiry AND an advertiser boycott. Impressive range.`, 'bad');
    const victim = forced && g.s.staff.filter((e) => !e.founder && e.trait !== 'loyal');
    if (victim && victim.length) {
      const e = g.pick(victim);
      removeStaff(g, e);
      dismissed(g, [e]);
      g.log(`In the same thread you fire ${e.name} for "disloyalty." They found out from the replies.`, 'bad');
    }
  }
}

function oust(g) {
  const c = g.s.c;
  c.ousted = 2;
  c.justOusted = true;
  const founder = g.s.staff.find((e) => e.founder);
  if (founder) founder.outUntil = g.s.quarter + 2;
  c.struggledWhileOut = false;
  c.overrideArmed = false;
  g.log('FORCED REMOVAL: the board convened without you. Security has your badge. You are out for 2 quarters. The company has no one who knows how to decide anything.', 'bad');
}
