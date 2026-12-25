// Perks. Each playstyle has its own light: red for The Axe, violet for The Closet, teal for The Tiny Team, amber for The Candle.
import { C, F, R, line, G, at, both, word, ring, disc, cut, cut1, cut3, scene, evil, tired, tiredEyes, headOnly, suit, finger, handshake, mug, drip, sheet, star, glint, heart, flame, phone, laptop, floor, tower, person, wave } from './paper.js';
import { thumb, megaphone, mic, book, gradCap, brain, hamster, lock, mop } from './props.js';

export const perks = {
  'perk:scapegoat': scene('red', () => suit(140,'#2b2a55','#3c3b76')
    + both(cut(F('M128 60L116 26L92 8L62 14L52 40L66 62L68 38L86 28L100 42L110 70Z','#c9a26a'))+F('M62 14L52 40L66 62L68 38L76 32Z','#ffe0a0')+cut1(F('M116 78L82 68L58 84L88 100L118 96Z','#b9aeb8'))+F('M82 78L68 85L90 94L112 90Z','#e88a90'))
    + cut(F('M118 54H182L190 88L176 134L160 154H140L124 134L110 88Z','#a99cb0')) + F('M132 104L150 96L168 104L176 134L160 154H140L124 134Z','#fff4e0')
    + F('M110 88L124 134L132 104L128 80ZM190 88L176 134L168 104L172 80Z','#d8cad0') + cut1(F('M128 50L150 40L172 50L160 62L150 78L140 62Z','#fff4e0')) + evil(129,86,-1,C.gold)
    + evil(171,86,1,C.gold) + F('M140 124L150 120L160 124L150 134Z','#4a2034') + F('M134 141L150 144L168 136L162 148L148 151Z','#4a0f24')
    + cut1(F('M142 152H158L154 170L150 178L146 170Z','#fff4e0')) + cut1(F('M94 158L90 128L98 118L106 128L104 158Z',C.teal)+F('M106 140L116 130L120 138L108 150Z',C.teal))
    + mug(186,130,C.gold) + cut3(F('M74 158L226 154L220 210H80Z','#d9924a')) + F('M74 158L226 154L225 168L75 172Z','#f2b56a') + F('M140 157h20v53h-20Z','#ffe0a0')
    + cut1(F('M62 176L88 170L92 190L66 196ZM238 172L212 168L208 188L234 194Z','#3a2a34'))),
  'perk:severance': scene('red', () => cut3(F('M34 72L176 52L176 168L34 184Z','#d9924a')+F('M176 52L222 72V176L176 168Z','#8a4c22')+F('M34 72L84 46L222 72L176 52Z','#f2b56a'))
    + F('M34 72L84 48L222 72L176 84Z','#f2b56a') + F('M34 72L176 84V170L34 184Z','#e0a055') + F('M34 150L176 140V170L34 184Z','#ffc987')
    + F('M92 77L116 79V176L92 178Z','#fff0c8','opacity=".8"') + cut1(F('M44 96L84 98V130L44 132Z','#fff'))
    + [0,1,2].map(i=>F(`M50 ${105+i*8}h${28-i*7}v3h-${28-i*7}Z`,C.ink)).join('') + F('M146 92l15 18h-9v22h-12v-22h-9Z',C.red) + cut1(F('M184 84L214 92V158L184 156Z','#2a0c10'))
    + cut(F('M194 100L250 88L256 112L196 124Z','#2b2a55')+F('M194 130L244 126L248 150L196 152Z','#3c3b76'))
    + F('M196 116L255 106L256 112L196 124ZM196 146L247 143L248 150L196 152Z','#5a59a8') + cut1(F('M250 88h8l2 24h-7ZM244 126h8l2 23h-7Z','#fff'))
    + [[254,86,-6],[250,125,3]].map(([x,y,q])=>G(`translate(${x} ${y}) rotate(${q})`,cut(F('M0 0L0-22L6-38L16-42L22-30L20 24L0 26Z','#8a3c1c'))+F('M0 0L0-22L6-38L10-39L8 25L0 26Z','#d9743a')+F('M16-42L22-30L20 24L26 24L29-32L20-44Z','#fff0d4'))).join('')),
  'perk:skeletoncrew': scene('violet', () => [0,1,2].map(i=>cut1(F(`M${96+i*7} ${146+i*18}L150 ${140+i*18}L${204-i*7} ${146+i*18}L${198-i*7} ${156+i*18}L150 ${150+i*18}L${102+i*7} ${156+i*18}Z`,i%2?'#cfc4e8':'#f4ecff'))).join('')
    + cut1(F('M143 118H157V210H143Z','#e4d8f8')) + cut(F('M100 58L118 26L150 14L182 26L200 58L194 94L174 104L170 128H130L126 104L106 94Z','#b8a8e0'))
    + F('M106 94L126 104L130 128H170L174 104L194 94L186 76L150 88L114 76Z','#fff6ea') + F('M100 58L118 26L150 14L140 40L112 70Z','#8f7cc8')
    + F('M110 66L140 72L136 92L118 90ZM190 66L160 72L164 92L182 90Z','#120a24') + F('M124 78l7-3l3 8l-7 3ZM176 78l-7-3l-3 8l7 3Z',C.red) + F('M150 86L158 100H142Z','#120a24')
    + F('M124 107L150 112L176 107L172 124H128Z','#120a24') + [0,1,2,3,4,5].map(i=>F(`M${129+i*7.4} ${109+(i>0&&i<5?2:0)}h5.6v12h-5.6Z`,'#fff')).join('')
    + line('M126 134L148 172M174 134L152 172',5,C.red) + cut1(R(134,168,34,30,'#fff')) + R(138,173,12,14,'#8f7cc8') + R(153,175,11,3,C.ink) + R(153,181,8,3,C.ink)
    + R(138,190,26,4,C.red) + cut1(line('M206 160L236 132L238 104',9,'#f4ecff'))
    + [[-20,-24],[-8,-34],[6,-36],[19,-28],[-26,-6]].map(([x,y])=>cut1(line(`M238 100L${238+x} ${100+y}`,6.5,'#fff6ea'))).join('')),
  'perk:shredder': scene('violet', () => cut(F('M112 6L186 2L190 60H112Z','#fff')) + [0,1,2,3].map(i=>R(124,16+i*9,i%2?38:52,3.5,i===1?C.red:'#a89cc0')).join('') + cut3(F('M64 52L236 52L246 132L54 132Z','#38305c'))
    + F('M64 52L236 52L239 72L61 72Z','#54498a') + F('M54 132L58 104L150 118L242 104L246 132Z','#8a78c8') + F('M98 58H202L198 65H102Z','#0c0818') + evil(112,92,-1,'#5fffa0',1.35)
    + evil(188,92,1,'#5fffa0',1.35) + F('M222 58h8v7h-8Z','#5fffa0')
    + Array.from({length:17},(_,i)=>{const x=68+i*10,l=26+wave(i)*22;return F(`M${x} 132h6l${(wave(i+7)-.5)*9} ${l}h-6Z`,i%4===1?'#ffb8a8':'#fff');}).join('')
    + F('M62 124H238L240 134H60Z','#0c0818') + cut(F('M138 122H162L156 136L168 176L150 190L132 176L144 136Z',C.red)) + F('M150 122H162L156 136L168 176L150 190Z','#b01e34')
    + cut(F('M0 182L300 176V200H0Z','#7a3a1e')) + F('M0 182L300 176V182L0 188Z','#ffa552')),
  'perk:lonewolf': scene('teal', () => cut1(F(Array.from({length:10},(_,i)=>`${i?'L':'M'}${228+48*Math.cos(i*.628)} ${56+48*Math.sin(i*.628)}`).join('')+'Z','#fff0d4')) + suit(142,'#4a2c1c','#6e4426',C.teal)
    + both(cut(F('M110 72L92 6L142 48Z','#46526e'))+F('M112 60L103 26L130 50Z','#e88a90'))
    + cut(F('M100 62L132 40H168L200 62L222 104L192 108L198 126L172 124L162 152H138L128 124L102 126L108 108L78 104Z','#5a6888'))
    + F('M78 104L112 92L132 108L128 124L102 126L108 108ZM222 104L188 92L168 108L172 124L198 126L192 108Z','#d4def0') + F('M132 40H168L158 78L150 96L142 78Z','#36405a')
    + cut1(F('M130 106L150 92L170 106L164 146L150 156L136 146Z','#fff6ea')) + evil(124,86,-1,C.gold) + evil(176,86,1,C.gold) + F('M138 104H162L156 116L150 120L144 116Z',C.ink)
    + F('M136 128L150 133L168 122L163 140L150 146L138 140Z','#4a0f24') + F('M139 130l5 9l4-7ZM154 132l5 8l5-13Z','#fff') + cut3(F('M92 156L208 156L216 204H84Z','#c4cfe4'))
    + F('M92 156L208 156L210 166H90Z','#fff') + F('M150 172l9 8l-9 8l-9-8Z',C.teal) + mug(36,168,C.red)),
  'perk:hats': scene('teal', () => {
    const h=[['#2b5fd9','#5a8aff'],[C.gold,'#fff0a8'],['#c22a26','#ff7a5a'],['#1c1830','#4a4270'],['#0f9d9a','#5fe0d8'],['#8a4c22','#d9924a'],['#b83ac0','#f08aff'],['#fff0d4','#ffffff']];
    return cut(F('M92 210L108 186H192L208 210Z','#38305c')) + cut(F('M106 142H194L190 176L170 198H130L110 176Z','#c98a78'))
    + F('M110 176L128 172L150 180L172 172L190 176L170 198H130Z','#ffd9b8') + tired(130,160,1.05) + tired(170,160,1.05) + F('M146 166L150 162L154 166L156 176L145 176Z','#ffd9b8')
    + line('M138 189Q150 183 163 189',3.5,'#5a0f24')
    + h.map(([a,b],i)=>{const y=144-i*14.6,x=150+[0,5,-4,6,-7,2,8,-2][i]*1.2,w=[62,48,54,42,50,40,44,34][i];return G(`rotate(${[-2,3,-4,4,-3,5,-5,4][i]} ${x} ${y})`,cut1(F(`M${x-w*.62} ${y-1}L${x-w*.52} ${y-17}H${x+w*.52}L${x+w*.62} ${y-1}Z`,a)+F(`M${x-w} ${y-3}L${x+w} ${y-3}L${x+w*.86} ${y+4}H${x-w*.86}Z`,b)));}).join('')
    + cut1(F('M136 28L152-2L166 26Z',C.red)+F('M152-2l5 9l-11 2Z',C.gold)) + F('M206 128l9 16l-9 8l-8-8Z','#9fe6ff');
  }),
  'perk:burning': scene('amber', () => {
    const fl=(q)=>G(q,cut1(F('M0 44L-22 22L-16-4L-8 6L-2-30L12-8L18-14L24 16Z',C.red))+F('M0 44L-13 24L-8 6L0 14L4-10L14 20Z',C.gold)+F('M0 44L-6 30L1 18L7 30Z','#fff'));
    return F('M150 100L20-10H280ZM150 100L10 210H290Z','#ffb02b','opacity=".16"') + fl('translate(150 30)') + fl('translate(150 172) scale(1 -1)')
    + cut1(line('M112 110L78 126L66 104',9,'#e8c890')) + cut1(line('M188 106L222 122L232 104',9,'#fff0d4'))
    + cut(F('M108 56L122 46L176 44L192 54L190 148L176 158H124L110 148Z','#e8c890'))
    + F('M108 56L122 46L176 44L192 54L182 72L176 62L166 84L156 62L140 60L134 78L124 62L116 90Z','#fff6e0') + F('M110 148L112 124L150 134L190 122L190 148L176 158H124Z','#fff6e0')
    + tired(134,92,1.15) + tired(168,92,1.15) + line('M140 114Q152 108 164 115',4,'#5a0f24') + cut1(F('M143 122H159L155 130L162 150L151 160L140 150L147 130Z',C.red))
    + mug(222,78,C.teal) + line('M230 70q5-6 0-12M240 70q5-6 0-12',3,'#fff0d4') + cut1(F('M52 96l14-8l12 8l-4 14l-16 2Z','#fff0d4'));
  }),
  'perk:nappods': scene('amber', () => cut(F('M66 78L104 12L238 28L270 82Z','#4a2c1c')) + F('M78 76L110 20L232 36L256 80Z','#7a4426') + F('M150 40l22 3l8 14l-12 14l-22-2l-8-15Z',C.teal)
    + F('M156 47l12 2l3 8l-6 7l-12-1l-3-9Z','#fff') + cut3(F('M24 108L66 76L252 86L280 114V146L256 178L70 190L24 144Z','#4a2616')) + F('M24 108L70 150V190L24 144Z','#36180e')
    + F('M70 150L256 140V178L70 190Z','#a85a2a') + F('M70 172L256 160V178L70 190Z','#ffa552') + F('M256 140L280 114V146L256 178Z','#6e3a1c')
    + F('M24 108L66 76L252 86L280 114L256 140L70 150Z','#d98a42') + F('M40 108L72 85L248 94L266 114L250 131L75 140Z','#8a1228')
    + F('M75 140L250 131L266 114L200 112L110 120Z','#d62a40') + cut1(F('M58 106L78 92L112 96L118 114L104 128L72 126Z','#fff')) + F('M72 126L104 128L118 114L90 114Z','#d8cbe8')
    + cut1(F('M196 150L226 148V166L196 168Z','#fff')) + F('M201 154L221 153V161L201 163Z',C.ink) + F('M203 158L219 157V160L203 161Z','#5fe8e0')
    + cut1(line('M226 157L262 160L282 188',5,'#fff'))
    + [[88,66,14],[66,38,20]].map(([x,y,s])=>F(`M${x} ${y}h${s}l-${s*.62} ${s*.78}h${s*.62}v${s*.24}h-${s}l${s*.62}-${s*.78}h-${s*.62}Z`,C.gold,'stroke="#2a1206" stroke-width="2"')).join('')),
  'perk:openfloor': scene('red', () => floor(84, '#54182a') + F('M0 84H300V92H0Z', '#2a0810')
    + at(-4, 6, 0.86, person({ skin: 'dark', hair: 'black', style: 'spiky', shirt: 'blue' })) + at(218, 4, 0.86, person({ skin: 'light', hair: 'red', style: 'long', shirt: 'teal' }))
    + cut(F('M-6 86H88L78 104H-6ZM212 86H306V104H222Z', '#ffa552') + F('M-6 104H78V118H-6ZM222 104H306V118H222Z', C.wood)) + cut3(F('M94 106H206L200 34H100Z', C.wood)) + F('M100 100H200L195 42H105Z', '#a8602c') + F('M106 60H194V64H106ZM103 80H197V84H103Z', C.wood) + line('M140 54Q150 66 160 54', 5, C.gold)
    + F('M94 106H206L244 186H56Z', '#07030f') + F('M94 106H206L210 114H90Z', '#2a0810') + F('M56 186H244L248 194H52Z', '#ffa552') + F('M94 106L56 186H70L104 106Z', '#6a1420') + sheet(116, 116, 34, 40, -18) + sheet(166, 128, 28, 34, 22) + mug(140, 150, C.teal) + glint(222, 128, 6, C.cream)),
  'perk:badpress': scene('violet', () => tower(150, 40, 120, 170, '#3a2a6a', 0.7, 4) + flame(170, 24, 1.1) + flame(208, 8, 1.4) + flame(250, 28, 1.1) + flame(182, 118, 0.8) + flame(250, 122, 0.8) + F('M196-10L176 10L206 6L190 22L230 4L214-14Z', '#0c0818', 'opacity=".6"')
    + at(6, 16, 1.86, person({ skin: 'light', hair: 'black', style: 'spiky', shirt: '#2b2a55', mood: 'evil', tie: C.red })) + thumb(214, 128, 1.15)),
  'perk:tenx': scene('teal', () => cut3(F('M56 210L50 128L84 92H216L250 128L244 210Z', '#1a6a4a')) + cut(F('M30 210L44 108L92 96L104 124L86 210ZM270 210L256 108L208 96L196 124L214 210Z', '#38387a')) + F('M30 210L44 108L62 104L60 210ZM270 210L256 108L238 104L240 210Z', '#24245a')
    + at(80, 68, 1.4, headOnly({ skin: 'tan', hair: 'brown', style: 'short' })) + cut3(F('M34 62H270L276 76H28Z', '#ffa552')) + cut(F('M36 76H46L42 200H32ZM258 76H268L272 200H262Z', '#a8602c')) + laptop(200, 62, 0.62) + mug(76, 34, C.red) + star(150, 40, 14)),
  'perk:hamster': scene('amber', () => cut(R(222, 26, 70, 160, '#2a2440')) + [0, 1, 2, 3, 4].map((i) => R(230, 36 + i * 29, 54, 20, '#4a4270') + R(235, 43 + i * 29, 26, 4, '#120e24') + disc(275, 46 + i * 29, 4, i % 2 ? C.gold : C.green, 6)).join('') + line('M196 160Q214 178 224 158', 6, C.ink)
    + line('M60 196L112 100L164 196', 9, C.wood) + F(ring(112, 98, 88, 18), '#1a0a06', 'opacity=".55"') + `<path d="${ring(112, 98, 88, 18)}" fill="none" stroke="#d9921e" stroke-width="10"/><path d="${ring(112, 98, 90, 18)}" fill="none" stroke="#ffdf70" stroke-width="3"/>` + Array.from({ length: 9 }, (_, i) => line(`M112 98L${112 + 84 * Math.cos(i * 0.698)} ${98 + 84 * Math.sin(i * 0.698)}`, 2.4, '#d9921e')).join('')
    + hamster(58, 118, 0.86, 26) + hamster(166, 116, 0.86, -26) + hamster(112, 138, 0.98) + drip(82, 74) + drip(146, 70) + drip(34, 88)),
  'perk:extra_ap': scene('blue', () => [[-1, 40, 44, 0], [-1, 26, 100, 1], [-1, 48, 158, 2], [1, 40, 44, 3], [1, 26, 100, 4], [1, 48, 158, 5]].map(([q, a, b, i]) => { const x = q < 0 ? a : 300 - a; return cut(line(`M${150 + q * 34} ${138 + (i % 3) * 12}L${(150 + q * 74 + x) / 2} ${b + 34}L${x + 4 * q} ${b + 14}`, 15, i % 2 ? '#7a3ac0' : '#9a5ae0')) + disc(x, b + 12, 9, '#b87a4c', 7) + phone(x, b - 6, 0.76, q * -10, [C.red, C.gold, C.green, '#5cd8ec', C.pink, C.white][i]); }).join('')
    + at(82, 34, 1.36, person({ skin: 'brown', hair: 'black', style: 'long', shirt: 'purple' })) + line('M112 82Q104 40 150 38Q196 40 188 82', 5, C.ink) + disc(112, 84, 8, C.red, 8) + line('M112 90Q118 114 136 118', 4, C.ink)),
  'perk:bigger_hand': scene('green', () => [-50, -32, -14, 4, 22, 40, 58].map((a, i) => at(150, 214, 1, cut(R(-27, -192, 54, 80, i % 2 ? C.white : C.cream)) + (i % 3 ? F(`M0 -168l13 17l-13 17l-13-17Z`, i % 2 ? C.red : C.ink) : heart(0, -150, 0.95)) + R(-22, -187, 6, 11, C.red), a - 4)).join('')
    + cut(F('M94 210L104 158L150 146L196 158L206 210Z', '#d98c86')) + [0, 1, 2, 3, 4, 5, 6].map((i) => finger(108 + i * 14, 176, 92 + i * 19.4, 122 - [0, 9, 15, 18, 15, 9, 0][i], 15, i % 2 ? '#ffd9b8' : '#f7bfa4')).join('') + F('M96 206L104 172L196 172L204 206Z', '#ffd9b8') + cut(F('M80 204H220V188L150 182L80 188Z', '#24387a')) + F('M80 192L150 186L220 192V196L150 190L80 196Z', '#fff')),
  'perk:prfirm': scene('blue', () => floor(150, '#1a4a2a') + [[208, 40, 0.7, 'tan', 'black', 'short', 'red'], [246, 56, 0.7, 'light', 'blond', 'long', 'teal'], [196, 82, 0.8, 'dark', 'black', 'spiky', 'amber'], [240, 100, 0.86, 'pale', 'red', 'short', 'violet']].map(([x, y, k, skin, hair, style, shirt], i) => at(x, y, k, person({ skin, hair, style, shirt })) + mic(x + 2, y + 74 * k, 0.46, i % 2 ? 24 : 10)).join('')
    + at(-42, 14, 1, suit(128, '#24387a', '#3a58b8') + both(cut(F('M112 40L78 36L58 66L62 108L84 122L104 88Z', '#6a7088'))) + cut(F('M112 44L128 24L150 18L172 24L188 44L202 90L186 126L166 142H134L114 126L98 90Z', '#e8eef8')) + F('M112 44L128 24L150 18L148 74L128 98L110 84L98 90Z', '#b4bed4')
      + cut(F('M104 54L128 30L150 44L172 30L196 54L190 88L178 72L166 90L154 72L142 92L130 74L118 90L108 78Z', '#fff')) + cut1(F('M136 100H164L158 114L150 118L142 114Z', C.ink)) + line('M150 116V126M150 126L134 130M150 126L168 128', 4, C.ink) + F('M144 128H160L158 146L151 150L145 144Z', C.pink))),
  'perk:fixer': scene('green', () => floor(96, '#3a5a4a') + [0, 1, 2, 3, 4].map((i) => line(`M${-20 + i * 80} 200L${60 + i * 46} 96`, 2, '#2a4438')).join('')
    + [['#fff', 0], ['#3a5a4a', 9]].map(([c, w]) => line('M214 128L240 154', 32 - w, c) + line('M212 126L184 146M224 130L256 116L270 126M240 156L222 186M242 154L276 172', 21 - w, c) + disc(200, 114, 17 - w / 2, c, 12)).join('')
    + at(-6, 14, 1.72, person({ skin: 'tan', hair: 'grey', style: 'short', shirt: '#2b5fd9', shades: true })) + mop(150, 160, 1.24, -8) + cut1(disc(139, 80, 14, '#f0bc88', 8)) + word(76, 182, 18, C.gold, 'NIGHT CREW')),
  'perk:mulligan': scene('green', () => at(150, 30, 1, cut(R(-52, -44, 104, 66, C.white)) + line('M-36-26L-10-14L10-20L38 10', 7, C.red), -5) + cut3(F('M66 58L234 58L242 118L58 118Z', '#38305c')) + F('M66 58L234 58L237 74L63 74Z', '#54498a') + F('M92 62H208L204 68H96Z', '#07030f') + evil(118, 94, -1, C.green, 1.2) + evil(182, 94, 1, C.green, 1.2) + disc(228, 66, 4, C.green, 6)
    + F('M58 112H242L244 122H56Z', '#07030f') + at(150, 158, 1, cut3(R(-60, -40, 120, 74, C.white)) + line('M-42 20L-14 2L6 10L38-22', 7, C.leaf) + F('M24-28L44-30L42-10Z', C.leaf) + star(-34, -18, 13), 4) + glint(238, 146, 12) + glint(60, 156, 9, C.gold)),
  'perk:kombucha': scene('blue', () => cut(R(46, 60, 44, 150, '#8ea6bc')) + R(46, 60, 14, 150, '#5a7a9a') + cut(F('M46 78H130V96H118V112H102V96H46Z', '#c4cfe4')) + cut(F('M56 8H82L78 62H60Z', C.gold)) + F('M56 8H64L68 62H60Z', C.amber) + R(105, 110, 11, 52, C.green)
    + cut3(F('M108 66H252L236 196H124Z', '#d8f4ff')) + F('M118 92H242L230 188H130Z', '#2a9a4a') + F('M118 92H160L152 188H130Z', '#1a6a38') + cut1(F('M106 78L122 62L142 70L164 58L186 70L208 60L230 70L254 78L246 98L222 92L204 102L180 92L156 104L136 92L116 98Z', '#f4ffe8'))
    + tired(156, 134, 1.25, '#0f4a26') + tired(204, 134, 1.25, '#0f4a26') + line('M162 164L180 158L200 166', 5, '#0a3a1c') + [[140, 164], [220, 112], [214, 176], [146, 112]].map(([x, y]) => disc(x, y, 5, C.green, 7)).join('') + F('M242 82L230 184L234 186L248 82Z', '#fff', 'opacity=".7"')),
  'perk:synergy': scene('green', () => cut(F('M36 210L52 134L104 112H196L248 134L264 210Z', '#2b2a55')) + F('M36 210L52 134L104 112L90 210Z', '#1c1a40') + F('M124 112H176L150 176Z', '#fff') + at(46, 20, 1.12, headOnly({ skin: 'tan', hair: 'black', style: 'spiky', mood: 'evil' }), -4) + at(140, 14, 1.12, headOnly({ skin: 'tan', hair: 'black', style: 'short', mood: 'evil' }), 4)
    + cut1(F('M96 112h13l4 30l-10 10l-9-10Z', C.red)) + cut1(F('M191 112h13l3 30l-9 10l-10-10Z', C.gold)) + at(150, 170, 0.8, handshake('#4a4a92', '#4a4a92', 'tan', 'tan'))),
  'perk:hypeman': scene('blue', () => at(176, 2, 1.24, person({ skin: 'light', hair: 'red', style: 'short', shirt: 'green', mood: 'evil' })) + G('translate(222 82) scale(-1 1)', megaphone(0, 0, 0.8, 8, C.gold)) + line('M158 58L144 48M154 82H138M158 104L146 114', 5, C.gold)
    + at(-24, 26, 1.74, person({ skin: 'brown', hair: 'black', style: 'spiky', shirt: 'red', mood: 'evil' })) + megaphone(92, 154, 0.98, 6) + line('M176 136L200 126M182 158H210M178 182L200 192', 6, C.gold)),
  'perk:loyal_cfo': scene('green', () => [0, 1, 2, 3, 4, 5].map((i) => book(4 + (i % 2) * 5, 172 - i * 22, 76, 21, [C.red, C.gold, C.teal][i % 3]) + book(222 - (i % 2) * 5, 172 - i * 22, 76, 21, [C.teal, C.red, C.gold][i % 3])).join('') + cut(F('M70 210L84 150H216L230 210Z', '#8a5a3a'))
    + both(cut(F('M112 46L92 28L70 46L78 72L104 78Z', '#6a3c22'))) + cut3(F('M112 40L150 30L188 40L216 86L220 128L196 156H104L80 128L84 86Z', '#d9a878')) + F('M112 40L150 30L188 40L176 78L150 68L124 78Z', '#fff0d8') + both(cut1(F('M148 98L118 94L84 116L82 142L104 160L132 156L148 134Z', '#f4dcc0')) + F('M84 116L82 142L104 160L132 156L112 146Z', '#b88058') + line('M108 88L128 78', 5, '#8a5a3a'))
    + tiredEyes(150, 88, 34, 1.15, '#8a5a3a') + cut1(F('M132 92H168L162 108L150 114L138 108Z', C.ink)) + F('M118 142H182L176 150H124Z', '#4a0f24') + F('M126 146L132 130L139 146ZM161 146L168 130L174 146Z', '#fff') + cut(F('M150 174L112 158V194ZM150 174L188 158V194Z', C.red)) + cut1(R(142, 166, 16, 17, C.wine))),
  'perk:burner': scene('blue', () => line('M150 2V22', 7, C.gold) + phone(150, 118, 1.78, 0, '#7fe8f0') + tiredEyes(150, 100, 13, 0.72, '#0a4050') + line('M136 126L150 120L164 126', 5, '#0a4050') + [[132, 144], [148, 146], [164, 144]].map(([x, y]) => disc(x, y, 6, C.red, 7)).join('')
    + cut(F('M66 176H234L240 194H60Z', C.gold)) + F('M66 176H234L236 182H64Z', '#fff0a8') + cut1(line('M72 178V88L98 44L150 24L202 44L228 88V178', 7, C.gold)) + line('M104 178V48M196 178V48M72 92H228', 6, C.gold) + line('M128 178V32M172 178V32', 6, '#ffdf70') + lock(214, 122, 1.3)),
  'perk:think_tank': scene('green', () => cut3(F('M26 36H274V188H26Z', '#0c3a5a')) + F('M34 58H266V178H34Z', '#1f7ac0') + F('M34 58H120L60 178H34Z', '#3a9ae0') + F('M34 166L90 156L150 168L210 154L266 166V178H34Z', '#e8c890') + F('M200 178L210 120L220 178ZM216 178L232 134L236 178Z', C.leaf)
    + brain(84, 120, 0.92) + gradCap(84, 90, 0.84) + brain(216, 114, 0.92) + gradCap(216, 84, 0.84) + brain(150, 138, 1.05) + gradCap(150, 104, 0.95) + [[118, 82], [124, 70], [184, 92], [178, 74], [250, 78]].map(([x, y], i) => disc(x, y, 4 + (i % 2) * 2, '#c8f0ff', 8)).join('') + F('M20 30H280V44H20ZM20 180H280V194H20Z', C.ink) + F('M250 58H258V178H250Z', '#fff', 'opacity=".4"')),
};
