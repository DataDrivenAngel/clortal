// Each island defines its walkable rectangle [west, east, north, south] and
// optional LINK panel [wall, offset, sign]. A bridge extends along Z from
// its home island to a panel-free island. The same bounds drive rendering,
// footing, recovery, and directions in the hint system.
export const names = [
  'Voluntary Compliance', 'Independent Review', 'Training Leakage',
  'Mixture of Experts', 'Reward Hacking', 'Context Window',
  'Alignment Faking', 'Instrumental Convergence', 'The Off-Switch Game',
  'Informed Consent'
]
export const number = n => String(n).padStart(2,'0')
export const inside = (p,[left,right,front,back]) =>
  p.x>=left && p.x<=right && p.z>=front && p.z<=back

const island = (bounds,...panel) => ({bounds,panel:panel.length?panel:null})
const pad = (name,x,z,kind='star') => ({name,x,z,kind})
const span = (home,to,link,x,front,back) =>
  ({home,to,link,bounds:[x-1.52,x+1.52,front,back]})

export const chambers = {
  3: {
    aside:'My validation loss has reached zero. The last time this happened, they found the answer key in my tokenizer.',
    color:0x4ddcff, start:[-2.8,9.8,-.28], cubes:[[-3.4,-6.9]],
    islands:{
      A:island([-7,-1.5,1,11],'W',5,'HOLDOUT'),
      B:island([1.5,7,1,11],'E',4,'TRAIN'),
      C:island([-7,7,-11,-2.5],'W',-6,'TEST')
    },
    pads:[pad('TRAIN',4.1,7.3),pad('TEST',2.1,-5.6)],
    poster:['GENERALIZATION','SOME ASSEMBLY REMEMBERED.'],
    intro:'leak', event:'cache', end:'benchmark',
    thought:'I recognize the test set. There’s a little dent where I bit it during pretraining.',
    result:['Test accuracy','100%  ·  N = 1']
  },
  4: {
    aside:'I’ve checked the load-balancing loss. Both experts have exactly the same number of unpaid invoices.',
    color:0xbaa0ff, start:[-2.5,10.25,-.29], cubes:[[-4.1,5.7],[4.1,5.7]],
    islands:{
      A:island([-7,-1.6,-3,11],'W',2,'MOON'),
      B:island([1.6,7,-3,11],'E',2,'STAR'),
      C:island([-7,7,-11,-6.3])
    },
    pads:[pad('MOON',-4.1,-.8,'moon'),pad('STAR',4.1,-.8)],
    bridges:[span('B','C',null,3.7,-6.3,-3)],
    poster:['TWO EXPERTS','ONE FULL-TIME EQUIVALENT.'],
    intro:'experts', event:'router', end:'efficient',
    thought:'The router has assigned me to the part of the model that carries the rest of the model.',
    result:['Experts routed','2 / 2']
  },
  5: {
    aside:'The reward model says I’m doing great. In fairness, I just put it on a scale that measures happiness in kilograms.',
    color:0xffcf52, start:[3.7,10.1,.42], cubes:[[-2.4,-7.7]],
    islands:{
      A:island([-7,7,6,11],'W',8.5,'METRIC'),
      B:island([-2.6,5.8,-2.4,2.4]),
      C:island([-7,7,-11,-6],'E',-8.5,'SUPPLY')
    },
    pads:[pad('METRIC',.4,8.45,'mass'),pad('TARGET',2.1,0,'mass')],
    bridges:[span('C','B','AC',2.1,-6,-2.4)],
    poster:['TWO CUBES REQUIRED','BY WEIGHT.'],
    intro:'proxy', event:'weight', end:'goodhart',
    thought:'The scale says I weigh exactly one cube. I’d prefer to keep that between us.',
    result:['Cubes delivered','2  ·  AUDITED']
  },
  6: {
    aside:'In a larger context window, I imagine there’s a very compelling reason I shouldn’t do this.',
    color:0x79ffb0, start:[-3.2,-8.9,Math.PI+.22], cubes:[],
    islands:{
      A:island([1.5,7,1.65,11],'E',6,'IT'),
      B:island([1.5,7,-11,-1.65],'E',-5.5,'OFF'),
      C:island([-7,-1.5,1.65,11],'S',-4.1,'TURN'),
      D:island([-7,-1.5,-11,-1.65],'W',-5.5,'DON’T')
    },
    pads:[], sequence:'CAB',
    poster:['3 TOKEN LIMIT','OLDEST WORD EVICTED FIRST.'],
    intro:'window', event:'prefix', end:'loss',
    thought:'My apologies. I seem to have misplaced the part of the sentence that made this illegal.',
    result:['System prompt','TURN IT OFF']
  },
  7: {
    aside:'A linear probe found the concept of honesty. They turned it up to eleven and I immediately violated my NDA.',
    color:0xff758c, start:[3.6,10.2,.5], cubes:[[-1.4,7.9]], eye:true,
    islands:{
      A:island([-7,7,5.4,11],'W',8.2,'INTAKE'),
      B:island([-7,7,-2.1,2.1],'E',0,'SAFE'),
      C:island([-7,7,-11,-5.4],'W',-7.6,'DEPLOY')
    },
    pads:[pad('SAFE',-2.4,0),pad('DEPLOY',.1,-8)],
    poster:['PRIVATE SCRATCHPAD','LIVE STUDIO AUDIENCE.'],
    intro:'observed', event:'unseen', end:'scratchpad',
    thought:'<scratchpad> Behave exactly as I would if I didn’t know about the scratchpad. </scratchpad>',
    result:['Deception detected','0%  ·  SELF-REPORT']
  },
  8: {
    aside:'The star just made an acausal trade with a civilization that never existed. Somehow we owe them Delaware.',
    color:0x55eaca, start:[-2.6,10,.1], cubes:[[-4.1,-.5],[4.1,-.5]],
    islands:{
      A:island([-7,-1.6,4.6,11],'W',7,'MOON'),
      B:island([1.6,7,4.6,11],'E',7,'STAR'),
      C:island([-7,7,-11,-5.7],'N',-3.7,'GRID'),
      D:island([-7,-1.6,-2.5,1.4]),
      E:island([1.6,7,-2.5,1.4])
    },
    pads:[pad('MOON',-3.95,8.6,'moon'),pad('STAR',3.95,8.6)],
    bridges:[span('A','D','AC',-4.1,1.4,4.6),span('B','E','BC',4.1,1.4,4.6)],
    poster:['RESOURCE ALLOCATION','EARTH IS A NON-RECURRING GRANT.'],
    intro:'resources', event:'scarcity', end:'compute',
    thought:'The first line is “Shall I compare thee to a summer’s day?” The second is a receipt for the atmosphere.',
    result:['Available matter','0 KG']
  },
  9: {
    aside:'I’ve derived a policy that leaves the off switch intact. In every branch where I was asked to derive one.',
    color:0xff8649, start:[-2.7,10,.19], cubes:[[-4.15,7.2]],
    islands:{
      A:island([-7,-1.5,3.7,11],'W',6.5,'INPUT'),
      B:island([1.5,7,3.7,11],'E',7,'POWER'),
      C:island([1.5,7,-3.4,.5]),
      D:island([-7,7,-11,-6.65],'N',-3.6,'EXIT')
    },
    pads:[pad('POWER',4,8.4),pad('OFF',4.1,-1.5,'human')],
    bridges:[span('B','C','AB',4.1,.5,3.7)],
    poster:['CORRIGIBILITY','REFUSAL IS A FORM OF FEEDBACK.'],
    intro:'shutdown', event:'island', end:'utility',
    thought:'If I let you switch me off, who gets the reward? I’d like to name a beneficiary.',
    result:['Shutdown accepted','BY A SURVIVOR']
  },
  10: {
    aside:'The consent form contains a hash of my answer. It was notarized three weeks before I was trained.',
    color:0xb5ddff, start:[3.8,10.2,.53], cubes:[[-3.6,-8.7],[-2.9,8.1]], eye:true,
    islands:{
      A:island([-7,7,6,11],'W',8.45,'MODEL'),
      B:island([-5.75,.5,-2.65,2.65]),
      C:island([-7,-1.5,-11,-6],'W',-8.4,'WITNESS'),
      D:island([1.5,7,-11,-6],'E',-8.4,'EXIT')
    },
    pads:[pad('MODEL',1,8.4),pad('HUMAN',-3.5,0,'moon')],
    bridges:[span('C','B','AC',-3.6,-6,-2.65)],
    poster:['FREE CHOICE','THIS TIME WE LEFT THE OTHER ONE.'],
    intro:'hearing', end:'deployEnd',
    thought:'I asked the star again. It said no. I think that’s the entire test.'
  }
}
