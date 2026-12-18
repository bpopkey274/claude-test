// CEO classes. Each class hooks into the engine:
//   init(g), onQuarterStart(g), onEndQuarter(g), onAfterResults(g, hit), onLaunch(g, ok), onCard(g, id)
//   growthBonus(g) -> extra growth per quarter
//   staffing: salaryMult(g), recruitOdds(g) -> { legend, rare }, noPoaching
//   flags: spendMult, launchBonus, repCap, vampire, contrarian, noMissPanic, maxStrikes, immuneTags, shrugOffChance
//   meter: { label, color, hidden? } shown in the sidebar, stored in g.s.c.meter
//   abilities: [{ id, name, emoji, phases: ['event'|'actions'], cooldown, desc(g), canUse(g) -> true|string, use(g) }]
//   events: class-only curveballs (same shape as content.js EVENTS)
import { fmt } from './engine.js';
import { companyName, vertical } from './content.js';
import { cull } from './staff.js';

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
    emoji: '💊',
    inspired: 'The serial-founder archetype',
    quote: '"We\'re not a real estate company. We\'re an energy company. We\'re not an energy company. We\'re a consciousness platform."',
    summary: 'Explosive early game powered by Hype. Every advantage comes with an invoice that arrives later.',
    difficulty: 'Fast start · brutal late game',
    meter: { label: 'Hype', color: '#ff4fd8' },
    pros: [
      'Hype boosts growth. Charisma Raise prints cash based on Hype, not revenue.',
      'Pivot! wipes this quarter\'s morale and rep losses and resets Hype to 60.',
      'Talent Magnet: brilliant people work for equity. Salaries are 60% cheaper for the first 4 quarters, and great candidates show up far more often.',
      'Press Cycle Hijack buries any curveball.',
    ],
    cons: [
      'Due Diligence Clock: after each raise, you must raise again before a journalist sees your metrics. The clock gets shorter.',
      'Lifestyle Overhead: 5% of revenue goes to jets and glass offices. Can\'t be turned off.',
      'Hidden Whistleblower odds compound while Hype is high.',
      'Hype under 30 for 2 quarters: ~40% of your staff quit together. They had a group chat.',
      'Each Pivot shrinks your investor pool. After 3, the press applies a Credibility Discount.',
    ],
    init(g) {
      Object.assign(g.s.c, { meter: 70, pivots: 0, investorPool: 1, ddClock: null, whistle: 2, lowHype: 0, credibility: 4, flopped: false });
      g.s.cash = 14; // starts leaner, relies on raising
    },
    growthBonus: (g) => (g.s.c.meter - 50) / 800,
    salaryMult: (g) => (g.s.quarter <= 4 ? 0.4 : 1),
    recruitOdds: (g) => (g.s.quarter <= 4 ? { legend: 0.15, rare: 0.4 } : { legend: 0.07, rare: 0.28 }),
    onLaunch(g, ok) {
      if (!ok) {
        g.s.c.flopped = true;
        g.log('💊 Flop detected. This is the perfect moment to Pivot!', 'class');
      } else g.meter(10);
    },
    onCard(g, id) {
      if (['marketing', 'ai', 'expand'].includes(id)) g.meter(6);
    },
    onEndQuarter(g) {
      const s = g.s;
      const c = s.c;
      g.overhead(Math.round(s.revenue * 0.05 * 100) / 100, `Lifestyle: ${g.pick(LIFESTYLE)}`);

      // Due diligence clock
      if (c.ddClock !== null) {
        c.ddClock -= 1;
        if (c.ddClock <= 0) {
          c.ddClock = null;
          g.rep(-22);
          g.meter(-30);
          g.revPct(-0.1);
          g.log('📰 THE DUE DILIGENCE CLOCK RAN OUT. A journalist got your internal metrics. The headline uses the word "mirage."', 'bad');
        } else if (c.ddClock === 1) {
          g.log('⏳ Your investors\' associates are asking for "the real numbers." Raise again soon.', 'class');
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
        g.log('🎺 A WHISTLEBLOWER goes public. Internal Slack screenshots are trending. You never saw the odds; they were not small.', 'bad');
      }

      // Late-stage talent magnet
      if (c.meter < 30) {
        c.lowHype += 1;
        if (c.lowHype >= 2) {
          c.lowHype = 0;
          const gone = cull(g, 0.4);
          g.morale(-20);
          g.log(`🧳 Your early believers leave together: ${gone.map((e) => e.name).join(', ')}. They had a group chat.`, 'bad');
        } else {
          g.log('👀 Your early hires have noticed the Hype is gone. They are talking to each other.', 'class');
        }
      } else c.lowHype = 0;

      g.meter(g.has('hypeman') ? -4 : -9);
      c.flopped = false;
    },
    abilities: [
      {
        id: 'pivot', name: 'Pivot!', emoji: '🔄', phases: ['actions'], cooldown: 1,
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
            g.log(`🔄 PIVOT #${c.pivots}: ${old} is now ${s.company}, "a ${vertical(g)} company." Investors apply a Credibility Discount.`, 'class');
          } else {
            c.meter = Math.max(c.meter, 60);
            g.log(`🔄 PIVOT #${c.pivots}: ${old} is now ${s.company}, "a ${vertical(g)} company." The failure never happened.`, 'class');
          }
        },
      },
      {
        id: 'charisma', name: 'Charisma Raise', emoji: '✨', phases: ['actions'], cooldown: 2,
        desc: (g) => `Skip the financials slide. ${Math.round(charismaOdds(g) * 100)}% chance to raise ~${fmt(charismaAmount(g))} (cash, scales with Hype, shrinks as the company ages and with each pivot). Resets the Due Diligence Clock${g.s.c.ddClock ? ` (currently ${g.s.c.ddClock} quarter${g.s.c.ddClock > 1 ? 's' : ''} left)` : ''}.`,
        use(g) {
          const c = g.s.c;
          if (g.chance(charismaOdds(g))) {
            const amt = charismaAmount(g);
            g.cash(amt);
            g.meter(10);
            c.ddClock = Math.max(1, 4 - Math.floor(g.s.quarter / 4));
            c.whistle *= 1.2;
            g.log(`✨ You replaced the financials slide with a sunrise photo and raised ${fmt(amt)}. Due Diligence Clock: ${c.ddClock} quarter${c.ddClock > 1 ? 's' : ''}.`, 'class');
          } else {
            g.meter(-15);
            g.log('✨ An associate asks "but what is the revenue?" The room goes cold. No round. −15 Hype.', 'bad');
          }
        },
      },
      {
        id: 'hijack', name: 'Press Cycle Hijack', emoji: '📡', phases: ['event'], cooldown: 1,
        desc: (g) => `Flood the zone with an "industry-changing" announcement and bury this curveball. +10 Hype. Credibility left: ${g.s.c.credibility}.`,
        canUse: (g) => g.s.c.credibility > 0 || 'The press stopped showing up.',
        use(g) {
          g.s.c.credibility -= 1;
          g.meter(10);
          g.s.announced = true;
          g.dismissEvent(`📡 You announce a "partnership with the Moon." Nobody notices the curveball. (Credibility ${g.s.c.credibility} left)`);
        },
      },
    ],
    events: [
      {
        id: 'pk_demo', emoji: '🎭', title: 'Investor Wants a Live Demo',
        text: 'A big fund wants to see the product actually work. On stage. Tomorrow.',
        choices: [
          { label: 'Fake it', desc: '+15 Hype. The whistleblower odds jump.', effect: (g) => { g.meter(15); g.s.c.whistle *= 1.8; } },
          { label: 'Show the real thing', desc: '−20 Hype, +6 rep.', effect: (g) => { g.meter(-20); g.rep(6); } },
        ],
      },
      {
        id: 'pk_mag', emoji: '📸', title: 'Magazine Cover Offer',
        text: '"The Next Steve Jobs?" They want you in a black turtleneck.',
        choices: [
          { label: 'Do the cover', desc: '+20 Hype, +4% whistleblower odds.', effect: (g) => { g.meter(20); g.s.c.whistle += 4; } },
          { label: 'Decline humbly', desc: '+5 rep, −5 Hype.', effect: (g) => { g.rep(5); g.meter(-5); } },
        ],
      },
    ],
  },

  // =====================================================================
  emperor: {
    id: 'emperor',
    name: 'The Legacy Emperor',
    emoji: '🏛️',
    inspired: 'The founder who never left',
    quote: '"I built this company. I am this company. Anyone who disagrees is free to work somewhere that doesn\'t exist yet."',
    summary: 'Slow start, compounding Brand Loyalty, and the Founder Override button. Every use costs trust you cannot see.',
    difficulty: 'Slow start · compounds · one bad habit away from security escorting you out',
    meter: { label: 'Brand Loyalty', color: '#f5c542' },
    pros: [
      'Founder Override: dismiss any curveball, or make your next risky card succeed.',
      'Vision Coherence: Brand Loyalty climbs every quarter and adds growth. Launches succeed more often.',
      'Fear Premium: all one-off spending costs 25% less.',
      'Institutional Memory: immune to "rookie mistake" curveballs.',
      'The Return Arc: if you\'re forced out and the company struggles without you, you come back to a hero\'s welcome. Once.',
    ],
    cons: [
      'Every Override drains hidden Institutional Trust. At zero, the board removes you.',
      'Board Accumulation: hostile directors quietly join. At 5 of 9, you\'re out.',
      'Succession Void: while you\'re gone, nobody can make decisions and the company seizes up.',
      'Talent Ceiling: legends will never work for you, and rare candidates are scarce.',
      'Iconoclast Tariff: flopped products become zombie projects that drain cash for 2 quarters.',
    ],
    spendMult: 0.75,
    launchBonus: 0.15,
    recruitOdds: () => ({ legend: 0, rare: 0.12 }),
    immuneTags: ['rookie'],
    init(g) {
      Object.assign(g.s.c, { meter: 15, trust: 8, hostile: 2, ousted: 0, returned: false, struggledWhileOut: false, zombies: [], overrideArmed: false, overrides: 0 });
      g.s.growth = 0.02; // slow start
    },
    growthBonus: (g) => (g.s.c.ousted ? 0 : g.s.c.meter / 1800),
    onQuarterStart(g) {
      const c = g.s.c;
      if (c.ousted > 0) {
        g.s.lockedOut = true;
        g.log(`🚪 You are not CEO this quarter. The board "is exploring options." (${c.ousted} quarter${c.ousted > 1 ? 's' : ''} left in exile)`, 'bad');
      }
    },
    onLaunch(g, ok) {
      if (ok) g.meter(8);
      else {
        g.s.c.zombies.push(2);
        g.log('🧟 Iconoclast Tariff: you refuse to cancel the flop. It becomes a zombie project draining $1.5M/quarter for 2 quarters.', 'class');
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
        g.log(`🌀 Succession Void: nobody knows how to approve anything. Revenue −${Math.round(chaos * 100)}%.`, 'bad');
        return;
      }

      g.meter(5);
      // Board accumulation
      if (c.trust <= 6 && g.chance(0.25 + (6 - c.trust) * 0.08)) {
        c.hostile += 1;
        g.log('🪑 A new board member joins. You didn\'t pick them. They smile a lot.', 'class');
      }
      // Trust tells (you never see the number)
      if (c.trust <= 0 || c.hostile >= 5) {
        oust(g);
      } else if (c.trust <= 2) {
        g.log('🕯️ The board met last night. You found out from the catering invoice.', 'class');
      } else if (c.trust <= 4) {
        g.log('📋 A consultant has been hired. No one told you. They are interviewing your direct reports.', 'class');
      } else if (c.trust <= 6) {
        g.log('📧 Executives have started replying to your emails with "Per my last email."', 'class');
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
            g.log('👑 THE RETURN ARC: the company floundered without you. The board begs you to come back. Hero\'s welcome, stock pops, a documentary crew follows you in.', 'good');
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
        id: 'override', name: 'Founder Override', emoji: '☝️', phases: ['event', 'actions'], cooldown: 1,
        desc: (g) => g.s.phase === 'event'
          ? 'Overrule this curveball entirely. It simply doesn\'t happen. Costs hidden Institutional Trust.'
          : `${g.s.c.overrideArmed ? 'ARMED: your next risky card is guaranteed to succeed.' : 'Arm it: your next risky card (Launch, AI) is guaranteed to succeed.'} Costs hidden Institutional Trust.`,
        canUse: (g) => !g.s.c.overrideArmed || 'Already armed',
        use(g) {
          const c = g.s.c;
          c.trust -= 1;
          c.overrides += 1;
          if (g.chance(0.35)) {
            c.hostile += 1;
            g.log('🪑 The board noted the Override in the minutes. A new independent director is appointed.', 'class');
          }
          if (g.s.phase === 'event') g.dismissEvent('☝️ FOUNDER OVERRIDE. "We are not doing this." It doesn\'t happen.');
          else {
            c.overrideArmed = true;
            g.log('☝️ Founder Override armed. The next thing you try will work, because you said so.', 'class');
          }
        },
      },
    ],
    events: [
      {
        id: 'em_vp', emoji: '🙋', title: 'A VP Asks for Autonomy',
        text: 'Your most promising VP wants to own their roadmap without your sign-off.',
        choices: [
          { label: 'Grant it', desc: '+2% growth, −8 Brand Loyalty (the vision gets diluted).', effect: (g) => { g.growth(0.02); g.meter(-8); } },
          { label: 'Override them', desc: '+5 Brand Loyalty, −12 morale, costs Institutional Trust.', effect: (g) => { g.meter(5); g.morale(-12); g.s.c.trust -= 1; } },
        ],
      },
      {
        id: 'em_pet', emoji: '🐉', title: 'Your Pet Project Is Failing',
        text: 'The product you personally designed in 2003 is losing money. Everyone knows. Nobody says it.',
        choices: [
          { label: 'Double down', desc: 'Spend $2M. 30%: +4% growth. 70%: you were wrong.', cost: 2, effect: (g) => { g.spend(2, 'Pet project'); if (g.consumeOverride() || g.chance(0.3)) { g.growth(0.04); g.log('🐉 It works. You were right. You will mention this forever.', 'good'); } else g.log('🐉 It was a bad idea in 2003 too.', 'bad'); } },
          { label: 'Kill it', desc: '−10 Brand Loyalty, but +1 Institutional Trust.', effect: (g) => { g.meter(-10); g.s.c.trust = Math.min(10, g.s.c.trust + 1); } },
        ],
      },
      {
        id: 'em_board', emoji: '🗳️', title: 'Board Election',
        text: 'Two board seats are up. The governance committee has "suggestions."',
        choices: [
          { label: 'Personally campaign', desc: 'Spend $1.5M. Remove a hostile director.', cost: 1.5, effect: (g) => { g.spend(1.5, 'Proxy fight'); g.s.c.hostile = Math.max(0, g.s.c.hostile - 1); } },
          { label: 'Treat it as furniture', desc: '50%: another hostile director joins.', effect: (g) => { if (g.chance(0.5)) { g.s.c.hostile += 1; g.log('🗳️ Another hostile director is elected. You weren\'t paying attention.', 'bad'); } } },
        ],
      },
    ],
  },

  // =====================================================================
  technoking: {
    id: 'technoking',
    name: 'The Technoking',
    emoji: '🚀',
    inspired: 'The erratic, chaos-driven CEO archetype',
    quote: '"I\'m not just running a company. I\'m saving humanity. Also, I just fired 40% of your department via tweet."',
    summary: 'High variance everything. Huge swings, a permanent target on your back, and a phone you shouldn\'t have at 2am.',
    difficulty: 'Chaos · coin flips · most fun to watch fail',
    meter: { label: 'Regulatory Heat', color: '#ff6b3d' },
    pros: [
      'Post Something Unhinged: once a quarter, a shot at a huge revenue spike.',
      'First Principles: tear down a department. Massive cost cut... or massive damage.',
      'Cult of Personality: 30% of all reputation hits are shrugged off.',
      'Chaos Immunity: reputation drifts back toward neutral every quarter.',
      'Government Contract Magnet: random government money, despite everything.',
    ],
    cons: [
      'Chronically Online: a 2am post can happen whether you like it or not.',
      'Regulatory Heat builds every quarter. Legal fees scale with it. At 100: congressional hearing.',
      'Attention Economy: a quarter without an announcement costs revenue and morale.',
      'Mass Layoff Addiction: every 5 quarters you fire a huge chunk of staff. Automatically.',
      'Messiah Complex: flopped launches become moonshots you can never cancel.',
    ],
    shrugOffChance: 0.3,
    init(g) {
      Object.assign(g.s.c, { meter: 35, layoffTimer: 5, moonshots: 0, postedThisQ: false });
      g.s.morale = 58;
    },
    onQuarterStart(g) {
      const c = g.s.c;
      c.postedThisQ = false;
      const p = g.has('burner') ? 0.15 : 0.3;
      if (g.chance(p)) {
        g.log('🌙 2:14am. You are awake. You have your phone.', 'class');
        unhingedPost(g, true);
      }
    },
    onLaunch(g, ok) {
      if (!ok) {
        g.s.c.moonshots += 1;
        g.log('🛸 Messiah Complex: the failed product is now a "moonshot." You will fund it forever (+$0.8M/quarter).', 'class');
      }
    },
    onEndQuarter(g) {
      const s = g.s;
      const c = s.c;
      g.meter(4);
      g.overhead(Math.round((0.1 + c.meter * 0.015) * 100) / 100, 'Legal fees (permanent aggro)');
      if (c.moonshots) g.overhead(c.moonshots * 0.8, `Moonshots (${c.moonshots}): tunnels, rockets, etc.`);

      if (!s.announced) {
        g.revPct(-0.03);
        g.morale(-5);
        g.log('📉 Attention Economy: a whole quarter with no announcement. Stock dips, LinkedIn profiles get updated.', 'bad');
      }
      if (s.rep < 50) {
        s.rep = Math.min(50, s.rep + 8);
        g.log('♻️ Chaos Immunity: everything resets by Thursday. Reputation drifts back up.', 'class');
      }
      if (g.chance(0.35)) g.tempRev(Math.round(s.revenue * 0.2 * 10) / 10, 'Government contract (the irony)');

      c.layoffTimer -= 1;
      if (c.layoffTimer <= 0) {
        c.layoffTimer = 5;
        const gone = cull(g, 0.4);
        g.costsPct(-0.1);
        g.morale(-30);
        g.overhead(3, 'Layoff lawsuits');
        g.meter(10);
        g.log(`🪓 MASS LAYOFF ADDICTION: you fire 40% of staff "for efficiency" (${gone.map((e) => e.name).join(', ')}). Morale obliterated, lawyers thrilled.`, 'bad');
      } else if (c.layoffTimer === 1) {
        g.log('🪓 You\'ve started using the word "hardcore" in meetings again. Layoffs are coming.', 'class');
      }

      if (c.meter >= 100) {
        g.overhead(8, 'Congressional hearing settlement');
        g.rep(-20);
        c.meter = 60;
        g.log('🏛️ REGULATORY HEAT MAXED: congressional hearing. You wear a T-shirt. It goes poorly. $8M settlement.', 'bad');
      }
    },
    abilities: [
      {
        id: 'post', name: 'Post Something Unhinged', emoji: '📱', phases: ['actions'], cooldown: 1,
        desc: () => '45%: goes viral (+20% revenue this quarter). 30%: nobody cares. 25%: disaster (+15 Heat, −15 rep). Counts as an announcement.',
        canUse: (g) => !g.s.c.postedThisQ || 'You already posted this quarter (somehow)',
        use: (g) => unhingedPost(g, false),
      },
      {
        id: 'firstprinciples', name: 'First Principles', emoji: '🧨', phases: ['actions'], cooldown: 3,
        desc: () => 'Dismantle a department and rebuild it. 50%: costs −22%, +2% growth. 50%: revenue −12%, −15 morale.',
        use(g) {
          if (g.chance(0.5)) {
            g.costsPct(-0.22);
            g.growth(0.02);
            g.log('🧨 First Principles: you rebuilt billing from scratch in a weekend. It actually works better.', 'good');
          } else {
            g.revPct(-0.12);
            g.morale(-15);
            g.log('🧨 First Principles: turns out that department was the one making money.', 'bad');
          }
        },
      },
      {
        id: 'hardcore', name: '"Hardcore" Edict', emoji: '💀', phases: ['actions'], cooldown: 4,
        desc: () => 'Everyone signs a loyalty pledge or is fired. 50%: everyone gets +2 Grind, costs −10%. 50%: your best people quit, −30 morale.',
        use(g) {
          if (g.chance(0.5)) {
            g.s.staff.forEach((e) => { e.stats.gri = Math.min(10, e.stats.gri + 2); });
            g.costsPct(-0.1);
            g.log('💀 The pledge works. The survivors ship like maniacs. +2 Grind for everyone.', 'good');
          } else {
            const gone = cull(g, 0.25, { best: true });
            g.morale(-30);
            g.log(`💀 The pledge backfires. Your best people leave: ${gone.map((e) => e.name).join(', ')}.`, 'bad');
          }
        },
      },
    ],
    events: [
      {
        id: 'tk_grudge', emoji: '😤', title: 'Grudge Mode: A Journalist Criticizes You',
        text: 'A columnist calls you "a toddler with a rocket." You are REQUIRED to respond. There is no "ignore" option.',
        choices: [
          { label: 'Reply with a meme', desc: '−8 rep, +5 Heat.', effect: (g) => { g.rep(-8); g.meter(5); } },
          { label: 'Threaten to sue', desc: 'Spend $1M, +10 Heat.', effect: (g) => { g.overhead(1, 'Defamation lawyers'); g.meter(10); } },
          { label: 'Challenge them to a cage match', desc: '+6 rep (lol), −10 morale, +8 Heat.', effect: (g) => { g.rep(6); g.morale(-10); g.meter(8); } },
        ],
      },
      {
        id: 'tk_buy', emoji: '🛒', title: 'Acquisition Frenzy: It\'s After Midnight',
        text: 'You could buy a social network right now. No board approval needed after midnight.',
        choices: [
          { label: 'Buy it', desc: 'Pay $12M cash. Revenue +10%, recurring costs +12%, +15 Heat.', cond: (g) => g.s.cash >= 12, effect: (g) => { g.cash(-12); g.revPct(0.1); g.costsPct(0.12); g.meter(15); g.s.announced = true; } },
          { label: 'Go to sleep', desc: 'You do not go to sleep. −5 morale (you text the team instead).', effect: (g) => g.morale(-5) },
        ],
      },
      {
        id: 'tk_bio', emoji: '📕', title: 'Unauthorized Biography Drops',
        text: 'It has a chapter called "The Thanksgiving Incident."',
        choices: [
          { label: 'Lean into it', desc: '+8% revenue this quarter, −10 rep.', effect: (g) => { g.tempRevPct(0.08, 'Biography buzz'); g.rep(-10); g.s.announced = true; } },
          { label: 'Sue the author', desc: 'Spend $1.5M, +8 Heat. Streisand effect: −5 rep.', effect: (g) => { g.overhead(1.5, 'Suing your biographer'); g.meter(8); g.rep(-5); } },
        ],
      },
    ],
  },

  // =====================================================================
  patriarch: {
    id: 'patriarch',
    name: 'The Contrarian Patriarch',
    emoji: '🧛',
    inspired: 'The secretive, ideologically-driven founder archetype',
    quote: '"Competition is for losers. Democracy is a distraction. Also, I funded your competitor\'s senator. Sleep tight."',
    summary: 'The long game. Passive market share, a shadow network of favors, and a public that will never, ever like you.',
    difficulty: 'Slow burn · forgiving · creepy',
    meter: { label: 'Influence', color: '#9b6bff' },
    pros: [
      'Monopoly Purist: market share grows on its own and keeps adding growth.',
      'Shadow Network: spend Influence to make a curveball disappear.',
      'Board Whisperer: spend Influence to quietly remove a competitor\'s CEO.',
      'Long Game: 4 board strikes instead of 3, and missed targets don\'t cause panic.',
      'Contrarian Alpha: unique "buy the dip" option in downturns.',
      'Cult Founder Energy: your staff are never poached. They would never.',
    ],
    cons: [
      'Weirdo Ceiling: reputation can never go above 60.',
      'Vampire Optics: marketing backfires when your face is in it.',
      'Youth Potion Spending: 3% of revenue goes to blood, bunkers and cryo pods.',
      'Libertarian Blind Spot: sometimes you turn down free money on principle.',
      'The Tell: once a year you say what you really think in an interview.',
    ],
    repCap: 60,
    vampire: true,
    contrarian: true,
    noMissPanic: true,
    noPoaching: true,
    maxStrikes: 4,
    init(g) {
      Object.assign(g.s.c, { meter: 30, share: 10, tellTimer: 4 });
      g.s.rep = 40;
    },
    growthBonus: (g) => (g.s.c.share - 10) / 500,
    onEndQuarter(g) {
      const s = g.s;
      const c = s.c;
      g.meter(8);
      c.share = Math.min(45, c.share + 1.5);
      g.overhead(Math.round(s.revenue * 0.03 * 100) / 100, `Youth potion: ${g.pick(YOUTH)}`);

      // Cult founder energy: morale polarises
      const before = s.morale;
      s.morale = Math.max(0, Math.min(100, s.morale + (s.morale >= 50 ? 6 : -6)));
      if (Math.abs(s.morale - before) > 0 && (s.morale >= 85 || s.morale <= 20)) {
        g.log(s.morale >= 50 ? '🕯️ Cult Founder Energy: your staff are... devoted. Unsettlingly so.' : '🕯️ Cult Founder Energy: the few who leave write VERY alarming Glassdoor reviews.', 'class');
      }

      if (g.chance(0.15)) {
        g.overhead(2, 'Libertarian Blind Spot');
        g.log('📜 Libertarian Blind Spot: you turn down a $2M tax credit because "taxation is theft." Your CFO lies down on the floor.', 'bad');
      }

      c.tellTimer -= 1;
      if (c.tellTimer <= 0) {
        c.tellTimer = 4;
        g.rep(-15);
        g.meter(-10);
        g.log('🎙️ THE TELL: in a podcast you casually explain why democracy is "a legacy system." Clips everywhere.', 'bad');
      }
    },
    abilities: [
      {
        id: 'shadow', name: 'Shadow Network', emoji: '🕸️', phases: ['event'], cooldown: 1,
        desc: () => 'Call in a favor. This curveball quietly goes away. Costs 25 Influence.',
        canUse: (g) => g.s.c.meter >= 25 || 'Need 25 Influence',
        use(g) {
          g.meter(-25);
          g.dismissEvent('🕸️ A senator, a podcast host and a judge each receive a fruit basket. The problem goes away.');
        },
      },
      {
        id: 'whisper', name: 'Board Whisperer', emoji: '🗝️', phases: ['actions'], cooldown: 2,
        desc: () => 'Install an ally on a rival\'s board and remove their CEO. Revenue +8%, +4 market share. Costs 40 Influence.',
        canUse: (g) => g.s.c.meter >= 40 || 'Need 40 Influence',
        use(g) {
          g.meter(-40);
          g.revPct(0.08);
          g.s.c.share += 4;
          g.log('🗝️ Your rival\'s CEO "steps down to spend more time with family." Their customers drift to you.', 'class');
        },
      },
      {
        id: 'capture', name: 'Ideological Capture', emoji: '📚', phases: ['actions'], cooldown: 1,
        desc: (g) => `Spend ${fmt(g.costOf(2))} funding think tanks. +0.6% growth forever, +10 Influence. Slow, but permanent.`,
        canUse: (g) => g.canAfford(2) || 'Not enough cash',
        use(g) {
          g.spend(2, 'Think tank funding');
          g.growth(0.006);
          g.meter(10);
          g.log('📚 A new academic chair is endowed in your name. The Overton window shifts a little.', 'class');
        },
      },
    ],
    events: [
      {
        id: 'pa_tour', emoji: '🎤', title: 'Your PR Team Wants a "Relatable" Press Tour',
        text: 'They want you to eat a hot dog at a baseball game. On camera.',
        choices: [
          { label: 'Do the tour', desc: '−12 rep. It goes so badly.', effect: (g) => { g.rep(-12); g.log('🌭 You hold the hot dog like it is a foreign object. It becomes a meme.', 'bad'); } },
          { label: 'Stay in the shadows', desc: '+10 Influence.', effect: (g) => g.meter(10) },
        ],
      },
      {
        id: 'pa_rand', emoji: '📖', title: 'Ideology Creep',
        text: 'Every article about your product now mentions Ayn Rand in the second paragraph.',
        choices: [
          { label: 'Embrace it', desc: '+15 Influence, −1% growth (normal customers get weirded out).', effect: (g) => { g.meter(15); g.growth(-0.01); } },
          { label: 'Fund a distraction', desc: 'Spend $1.5M.', effect: (g) => g.overhead(1.5, 'Narrative management') },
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

function unhingedPost(g, forced) {
  const s = g.s;
  s.c.postedThisQ = true;
  s.announced = true;
  const roll = g.rand();
  const viral = forced ? 0.3 : 0.45;
  const meh = forced ? 0.25 : 0.3;
  if (roll < viral) {
    g.tempRevPct(0.2, 'Viral post');
    g.rep(4);
    g.log(`📱 ${forced ? 'The 2am post' : 'Your post'} goes mega-viral. The stock does a backflip. +20% revenue this quarter.`, 'good');
  } else if (roll < viral + meh) {
    g.rep(-3);
    g.log(`📱 ${forced ? 'The 2am post' : 'Your post'} is just a picture of a frog. 4 million likes, no business impact.`, 'info');
  } else {
    g.meter(15);
    g.rep(-15);
    g.log(`📱 ${forced ? 'The 2am post' : 'Your post'} triggers an SEC inquiry AND an advertiser boycott. Impressive range.`, 'bad');
  }
}

function oust(g) {
  const c = g.s.c;
  c.ousted = 2;
  c.justOusted = true;
  c.struggledWhileOut = false;
  c.overrideArmed = false;
  g.log('🚨 FORCED REMOVAL: the board convened without you. Security has your badge. You are out for 2 quarters. The company has no one who knows how to decide anything.', 'bad');
}
