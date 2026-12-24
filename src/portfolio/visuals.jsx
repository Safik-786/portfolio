import { useRef, useState } from 'react'
import { useInView, useReducedMotion } from 'framer-motion'
import { ArrowRight, Braces, Database, Cloud, Monitor, Workflow } from 'lucide-react'

const C = { ink:'#183a30', muted:'#60756a', line:'#d8ded4', surface:'#fffdfa', paper:'#f4f0e5', mint:'#dcece0', green:'#176247', amber:'#e8bb70', blue:'#dfe8ec' }

function T({ x, y, children, size = 13, color = C.ink, weight = 400, anchor, ...props }) {
  return <text x={x} y={y} fontSize={size} fill={color} fontWeight={weight} textAnchor={anchor} {...props}>{children}</text>
}
function Box({ x, y, w, h, fill = C.surface, stroke = C.line, r = 7, ...props }) {
  return <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} stroke={stroke} {...props}/>
}
function Bar({ x, y, w, h = 6, fill = C.line, ...props }) {
  return <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={fill} {...props}/>
}
function Pill({ x, y, label, w = 58, fill = C.mint, color = C.green }) {
  return <g><Box x={x} y={y} w={w} h={20} r={4} fill={fill} stroke="none"/><T x={x+w/2} y={y+13.5} size={9} color={color} anchor="middle">{label}</T></g>
}
function WindowFrame({ name, sub, children }) {
  return <g>
    <Box x={27} y={27} w={586} h={346} r={12} fill="#263d2f" stroke="none" opacity=".065"/>
    <Box x={22} y={21} w={596} h={346} r={11}/>
    <path d="M22 60H618" stroke={C.line}/>
    <circle cx="39" cy="40" r="3" fill="#d8b79c"/><circle cx="50" cy="40" r="3" fill="#ddd1a8"/><circle cx="61" cy="40" r="3" fill="#a7c4ad"/>
    <T x={78} y={45} size={12} weight={500}>{name}</T><T x={598} y={45} size={10} color={C.muted} anchor="end">{sub}</T>
    {children}
  </g>
}
function Sidebar({ labels = ['Overview','Workspace','Activity'], active = 0 }) {
  return <g><path d="M142 60V367" stroke={C.line}/>{labels.map((name,i)=><g key={name}>{active===i&&<Box x={32} y={78+i*30} w={100} h={24} fill={C.mint} stroke="none" r={4}/>}<rect x={41} y={85+i*30} width="9" height="9" rx="2" fill="none" stroke={active===i?C.green:C.muted}/><T x={56} y={93+i*30} size={10} color={active===i?C.green:C.muted}>{name}</T></g>)}</g>
}
function Task({ x, y, title, tag, accent = C.mint, width=126, moving=false }) {
  return <g className={moving?'move-card':undefined}><Box x={x} y={y} w={width} h={53} r={5}/><T x={x+8} y={y+17} size={10} weight={500}>{title}</T><Pill x={x+8} y={y+25} label={tag} w={46} fill={accent}/><circle cx={x+width-12} cy={y+37} r={7} fill={C.blue}/></g>
}
function Mono() {
  return <WindowFrame name="monoscrum / Product workspace" sub="Team board">
    <Sidebar labels={['Overview','Projects','Tasks','Team']} active={2}/>
    <T x={157} y={86} weight={500} size={17}>Product sprint</T><T x={157} y={103} size={10} color={C.muted}>Design and engineering</T><Pill x={535} y={76} label="Live sync" w={65}/>
    {['To do','In progress','Done'].map((label,i)=><g key={label}><Box x={156+i*149} y={118} w={142} h={231} fill="#f5f6f1" stroke="none"/><T x={167+i*149} y={139} size={11} weight={500}>{label}</T><T x={286+i*149} y={139} size={10} color={C.muted} anchor="end">{i===2?'1':'2'}</T></g>)}
    <Task x={164} y={151} title="API contracts" tag="Backend"/><Task x={164} y={211} title="Design review" tag="Design" accent="#f1e5cf" moving/>
    <Task x={313} y={151} title="Task editor" tag="Feature"/><Task x={313} y={270} title="Live updates" tag="Feature"/>
    <Task x={462} y={151} title="Auth flow" tag="Done"/><circle cx="580" cy="326" r="4" fill={C.green} className="signal-dot"/><T x={572} y={330} size={9} anchor="end" color={C.muted}>Synced</T>
  </WindowFrame>
}
function DDocs() {
  return <WindowFrame name="ddocs / Team documents" sub="Shared workspace">
    <Sidebar labels={['Documents','Shared with me','Offline','Archive']} />
    <Box x={160} y={73} w={442} h={35} fill={C.paper} stroke="none"/>
    {['B','I','U','≡','↗'].map((s,i)=><T key={s} x={173+i*26} y={95} size={13}>{s}</T>)}<Pill x={523} y={80} w={70} label="Synced"/>
    <Box x={176} y={120} w={267} h={230} fill="#fff" />
    <T x={191} y={150} size={17} weight={500}>Product brief</T>
    <T x={191} y={174} size={10} color={C.muted}>Goals and implementation</T>
    {[212,228,244,274,290,306].map((y,i)=><Bar key={y} x={191} y={y} w={[228,194,210,220,171,201][i]} h={5}/>)}
    <Box x={185} y={225} w={133} h={13} fill="#cfe6d5" stroke="none" r={1} className="selection-glow"/>
    <g className="cursor-mark"><path d="m315 224 0 16 5-4 4 6 3-2-4-7 7-1Z" fill={C.green}/><Pill x={330} y={233} label="Editor" w={45}/></g>
    <Box x={454} y={120} w={148} h={230} fill={C.paper} stroke="none"/><T x={465} y={142} size={12} weight={500}>AI assistant</T><Box x={465} y={156} w={126} h={46} fill="white"/><T x={473} y={173} size={10}>Summarize this</T><T x={473} y={187} size={10}>document</T><Box x={465} y={211} w={126} h={73} fill={C.mint} stroke="none"/><T x={473} y={228} size={10}>Suggested summary</T><Bar x={473} y={239} w={105} fill="#9cb8a0"/><Bar x={473} y={251} w={81} fill="#9cb8a0"/><Bar x={473} y={263} w={96} fill="#9cb8a0"/>
  </WindowFrame>
}
function Care() {
  return <WindowFrame name="arogyam / Care workspace" sub="Sample data">
    <Sidebar labels={['Overview','Care plans','Schedule','Team']} active={1}/>
    <T x={158} y={86} size={16} weight={500}>Care overview</T><T x={158} y={103} size={10} color={C.muted}>Illustrative care schedule</T>
    {['Care tasks','Appointments','Reminders'].map((x,i)=><g key={x}><Box x={158+i*149} y={117} w={140} h={61} fill={i===0?C.mint:C.paper} stroke="none"/><T x={168+i*149} y={136} size={10}>{x}</T><T x={168+i*149} y={161} size={20} weight={500}>{['08','03','05'][i]}</T></g>)}
    <Box x={158} y={191} w={279} h={158}/><T x={169} y={211} size={12} weight={500}>Today's schedule</T>
    {['Morning wellness check','Care plan review','Medication reminder'].map((name,i)=><g key={name}><path d={'M169 '+(220+i*39)+'H426'} stroke={C.line}/><circle cx={179} cy={239+i*39} r="8" fill={i===0?C.mint:C.paper}/><path d={'m175 '+(239+i*39)+' 3 3 5-6'} stroke={i===0?C.green:'#a7b0a7'} fill="none" strokeWidth="1.6"/><T x={193} y={243+i*39} size={10}>{name}</T><Pill x={372} y={229+i*39} label={i===0?'Done':'Planned'} w={52} fill={i===0?C.mint:C.paper}/></g>)}
    <Box x={447} y={191} w={155} h={158} fill={C.paper} stroke="none"/><T x={461} y={212} size={12} weight={500}>Care activity</T>
    {[40,64,47,79,54,88].map((h,i)=><rect key={i} x={463+i*21} y={326-h} width={13} height={h} rx="3" fill={i===5?C.green:'#abc7ad'} className={i===5?'chart-bar':undefined}/>)}
    <T x={461} y={340} color={C.muted} size={9}>Recorded activity</T>
  </WindowFrame>
}
function Voice() {
  return <WindowFrame name="voice agent / Reminder workflow" sub="Illustrative flow">
    <T x={42} y={89} size={16} weight={500}>Scheduled reminder</T><T x={42} y={107} size={10} color={C.muted}>Medication schedule → Voice call → Outcome</T>
    <Box x={42} y={126} w={170} h={202} fill={C.paper} stroke="none"/><T x={55} y={148} size={12} weight={500}>Schedule queue</T>
    {['Morning reminder','Wellness check','Evening reminder'].map((label,i)=><g key={label}><Box x={54} y={159+i*50} w={145} h={40} fill="white"/><T x={63} y={175+i*50} size={10}>{label}</T><T x={63} y={190+i*50} size={9} color={C.muted}>{['08:00 · Due','12:00 · Planned','18:00 · Planned'][i]}</T></g>)}
    <path d="M212 218H244M411 218H444" stroke={C.green} strokeDasharray="4 4" strokeWidth="1.5"/>
    <Box x={244} y={126} w={167} h={202} fill={C.mint} stroke="none"/><circle cx="327" cy="173" r="23" fill="white"/><path d="M319 165q-4 2 2 12t14 4l-5-5-4 2-4-6 2-3Z" fill={C.green}/><T x={327} y={210} anchor="middle" weight={500} size={12}>Voice agent</T>
    {[14,28,20,48,34,56,24,44,18,32,16].map((h,i)=><rect key={i} x={271+i*10} y={251-h/2} width="5" height={h} rx="2.5" fill={C.green} className="wave-bar" style={{'--delay': i*75+'ms'}}/>)}<Pill x={286} y={289} w={84} label="Call workflow" fill="white"/>
    <Box x={444} y={126} w={157} h={202}/><T x={456} y={148} size={12} weight={500}>Outcome record</T><Pill x={456} y={161} label="Logged" w={67}/><Bar x={456} y={193} w={128}/><Bar x={456} y={207} w={96}/><Bar x={456} y={221} w={113}/>
    <Box x={456} y={251} w={132} h={50} fill={C.paper} stroke="none"/><T x={464} y={269} size={10}>Caregiver notification</T><T x={464} y={286} size={9} color={C.muted}>If escalation needed</T>
  </WindowFrame>
}
function Jobil() {
  return <WindowFrame name="jobil / Job discovery" sub="Example workflow">
    <Sidebar labels={['Discover','Pipeline','Campaigns','Activity']} />
    <T x={158} y={85} size={16} weight={500}>Career monitoring</T><Pill x={530} y={76} label="Monitoring" w={70}/>
    <Box x={158} y={104} w={444} h={34} fill={C.paper} stroke="none"/><T x={170} y={125} size={10} color={C.muted}>Search roles or companies</T>
    {['New roles','Reviewed','Outreach'].map((x,i)=><g key={x}><Box x={158+i*149} y={149} w={142} h={200} fill="#f5f6f1" stroke="none"/><T x={168+i*149} y={169} weight={500} size={11}>{x}</T></g>)}
    <Task x={166} y={180} title="Full-stack engineer" tag="New"/><Task x={166} y={240} title="React developer" tag="New" moving/>
    <Task x={315} y={180} title="Backend engineer" tag="Review"/><Task x={464} y={180} title="Software developer" tag="Email"/><path d="M291 335H565" stroke={C.green} strokeDasharray="4 4"/><circle cx="291" cy="335" r="4" fill={C.green} className="signal-dot"/>
  </WindowFrame>
}
function Willow(){
  return <WindowFrame name="willow / Cricket store" sub="Illustrative storefront">
    <T x={41} y={86} size={15} weight={500}>Equipment for the game.</T><T x={41} y={104} size={10} color={C.muted}>Cricket essentials</T>
    {['Willow bat','Match ball','Batting gloves'].map((p,i)=><g key={p}><Box x={41+i*123} y={120} w={115} h={176}/><Box x={50+i*123} y={129} w={97} h={95} fill={C.paper} stroke="none"/>
    {i===0?<g transform="translate(97 177) rotate(34)"><rect x="-8" y="-32" width="16" height="56" rx="4" fill="#d7ac6a" stroke="#ab8550"/><rect x="-4" y="23" width="8" height="24" rx="2" fill={C.green}/></g>:i===1?<g><circle cx="222" cy="177" r="24" fill="#a65b44"/><path d="M204 160Q232 179 238 191" fill="none" stroke="#f1d3b8" strokeDasharray="3 3" strokeWidth="2"/></g>:<g transform="translate(344 177)"><path d="M-18 15V-14q0-8 6-8t6 8v-11q0-7 6-7t6 7v11q0-6 6-6t6 7v12l6-6q5-3 8 1t-1 8L13 24Z" fill="#e3e8df" stroke="#85998a"/><path d="M-17 9H18M-7-14v20M5-14V6" stroke="#96aa99"/></g>}
    <T x={50+i*123} y={243} size={11}>{p}</T><Pill x={50+i*123} y={257} w={64} label="View item"/></g>)}
    <Box x={416} y={77} w={185} h={272} fill={C.mint} stroke="none"/><T x={429} y={98} size={13} weight={500}>Shopping bag</T><Box x={429} y={114} w={159} h={56} fill="white"/><T x={440} y={134} size={11}>Willow bat</T><T x={440} y={150} size={10} color={C.muted}>Quantity: 1</T><circle cx="576" cy="133" r="7" fill={C.green} className="signal-dot"/><path d="M429 190H588" stroke="#c0d0c2"/><T x={429} y={211} size={10}>Checkout options</T><Box x={429} y={222} w={159} h={30} fill="white"/><T x={509} y={241} size={11} anchor="middle">Stripe / Afterpay</T><Box x={429} y={270} w={159} h={35} fill={C.green} stroke="none"/><T x={509} y={291} size={11} anchor="middle" color="white">Checkout</T>
  </WindowFrame>
}
function Quick() {
  return <WindowFrame name="quickdesk / Support inbox" sub="Sample tickets">
    <Sidebar labels={['Inbox','Assigned','Knowledge','Activity']}/>
    <T x={157} y={85} size={15} weight={500}>Incoming tickets</T>
    {['Account access','Payment question','Password reset','Feature request'].map((v,i)=><g key={v}><Box x={157} y={100+i*50} w={192} h={43} fill={i===0?C.mint:C.surface}/><T x={167} y={117+i*50} size={11}>{v}</T><T x={167} y={132+i*50} size={9} color={C.muted}>Ticket {'#10'+(i+1)}</T><circle cx={335} cy={120+i*50} r="4" fill={i===0?C.green:'#b2c2ba'}/></g>)}
    <Box x={362} y={76} w={239} h={272}/><T x={376} y={100} size={14} weight={500}>Account access</T><T x={376} y={119} size={10} color={C.muted}>I need help accessing my account.</T><path d="M376 134H587" stroke={C.line}/><T x={376} y={154} size={10}>AI classification</T><Pill x={376} y={162} w={89} label="Account support"/><circle cx="480" cy="172" r="4" fill={C.green} className="signal-dot"/><T x={376} y={207} size={11} weight={500}>Suggested response</T><Box x={376} y={218} w={210} h={64} fill={C.paper} stroke="none"/><Bar x={387} y={230} w={183}/><Bar x={387} y={243} w={155}/><Bar x={387} y={256} w={172}/><Box x={376} y={298} w={94} h={28} fill={C.green} stroke="none"/><T x={423} y={316} size={10} color="white" anchor="middle">Review draft</T>
  </WindowFrame>
}
function Mental(){
  return <WindowFrame name="mental load / Family planning" sub="Example conversation">
    <Box x={44} y={78} w={225} h={270} fill={C.paper} stroke="none"/><T x={57} y={99} size={12} weight={500}>SMS assistant</T>
    <Box x={59} y={116} w={194} h={47}/><T x={69} y={134} size={10}>Add a family appointment</T><T x={69} y={148} size={10}>for Friday at 4pm.</T>
    <Box x={71} y={174} w={182} h={57} fill={C.mint} stroke="none"/><T x={81} y={192} size={10}>Added to the calendar.</T><T x={81} y={207} size={10}>I'll send a reminder.</T>
    <Box x={59} y={253} w={194} h={27} fill="white"/><T x={69} y={270} size={10} color={C.muted}>Message…</T>
    <path d="M269 212H302" stroke={C.green} strokeDasharray="4 4"/><circle cx="286" cy="212" r="4" fill={C.green} className="signal-dot"/>
    <Box x={302} y={78} w={298} h={270}/><T x={316} y={100} size={13} weight={500}>Family calendar</T>
    {['Mon','Tue','Wed','Thu','Fri'].map((d,i)=><g key={d}><T x={338+i*53} y={126} anchor="middle" size={9} color={C.muted}>{d}</T>{[0,1,2,3].map(j=><Box key={j} x={314+i*53} y={136+j*45} w={48} h={40} r={3} fill="#f5f6f1" stroke="none"/>)}</g>)}
    <Box x={526} y={226} w={48} h={40} fill={C.mint} stroke={C.green} className="selection-glow"/><T x={530} y={241} size={8} color={C.green}>4:00 PM</T><T x={530} y={253} size={8} color={C.green}>Appt.</T>
  </WindowFrame>
}
const scenes = { monoscrum:Mono, 'arogyam-gridtech':Care, ddocs:DDocs, 'arogyam-call-agent':Voice, jobil:Jobil, 'willow-sports':Willow, quickdesk:Quick, 'mental-load':Mental }
const colors = { monoscrum:'#e1e9de', 'arogyam-gridtech':'#e8ebd9', ddocs:'#e8e7df', 'arogyam-call-agent':'#dce8df', jobil:'#e9e4d5', 'willow-sports':'#efe0c7', quickdesk:'#dce5e5', 'mental-load':'#e5e9dc' }

export function ProjectVisual({ project }) {
  const ref = useRef(null)
  const inView = useInView(ref, { amount: .2 })
  const reduced = useReducedMotion()
  const Scene= scenes[project.slug] || Mono
  return <div ref={ref} className={'project-visual '+(inView&&!reduced?'is-animating':'')} style={{background:colors[project.slug] || C.paper}}>
    <svg viewBox="0 0 640 390" aria-hidden="true" focusable="false"><Scene/></svg>
    <span className="visual-caption">Illustrative product preview</span>
  </div>
}

const stages=[
  { icon:Monitor, label:'Interface', desc:'React & Next.js', detail:'An intuitive, component-driven interface sends a request.' },
  { icon:Braces, label:'API', desc:'Node.js & Python', detail:'The application service validates and processes the request.' },
  { icon:Database, label:'Data', desc:'SQL, MongoDB & Redis', detail:'The data layer retrieves or persists the required information.' },
  { icon:Workflow, label:'AI workflow', desc:'LLM integration', detail:'Contextual AI assists when the task needs intelligent processing.' },
  { icon:Cloud, label:'Deployment', desc:'Docker & cloud', detail:'The application is packaged and deployed for reliable delivery.' },
]
export function HeroDiagram() {
  const [active,setActive]=useState(0)
  const ref=useRef(null)
  const visible=useInView(ref,{amount:.2})
  const reduce=useReducedMotion()
  const positions=[[121,116],[327,116],[533,116],[327,256],[533,256]]
  return <div ref={ref} className={'hero-diagram '+(visible&&!reduce?'is-animating':'')}>
    <div className="diagram-header"><span><i/> SYSTEM OVERVIEW</span><span>Illustrative architecture</span></div>
    <svg viewBox="0 0 650 345" className="system-svg" aria-hidden="true">
      <defs><pattern id="system-grid" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#aabca5" opacity=".55"/></pattern></defs>
      <rect width="650" height="345" fill="url(#system-grid)"/>
      <path d="M205 116H243M411 116H449M327 157V215M533 157V215M411 256H449" stroke="#89a38e" strokeWidth="1.5" fill="none" strokeDasharray="4 4"/>
      <path d="M205 116H243M411 116H449M327 157V215M533 157V215M411 256H449" stroke="#22835a" strokeWidth="2" strokeLinecap="round" fill="none" className="data-path"/>
      {positions.map(([x,y],i)=>{const stage=stages[i];return <g key={stage.label}>
        <Box x={x-84} y={y-41} w={168} h={82} fill={i===active?'#fffdfa':'#edf2e8'} stroke={i===active?'#247552':'#bdccbc'} r={8} strokeWidth={i===active?2:1}/>
        <rect x={x-72} y={y-26} width="35" height="35" rx="7" fill={i===active?C.green:'#d5e4d5'}/>
        <foreignObject x={x-65} y={y-19} width="21" height="21"><stage.icon size={21} color={i===active?'white':C.green} strokeWidth={1.5}/></foreignObject>
        <T x={x-26} y={y-10} size={14} weight={500}>{stage.label}</T><T x={x-26} y={y+8} size={10} color={C.muted}>{stage.desc}</T>
        <circle cx={x-68} cy={y+26} r="3" fill={i===active?C.green:'#9fae9f'}/><T x={x-60} y={y+29} size={9} color={C.muted}>{i===active?'Selected':'Connected'}</T>
      </g>})}
      <g transform="translate(36 216)"><Box x={0} y={0} w={169} h={82} fill="#fffdfa"/><T x={12} y={20} size={10} color={C.muted}>REQUEST / RESPONSE</T><Bar x={12} y={34} w={100} fill="#a5c2a8"/><Bar x={12} y={47} w={135} fill="#d9e3d6"/><Bar x={12} y={60} w={80} fill="#c6d7c2"/></g>
    </svg>
    <div className="diagram-controls" aria-label="Explore architecture stages">{stages.map((s,i)=><button key={s.label} type="button" aria-pressed={active===i} onClick={()=>setActive(i)}>{s.label}</button>)}</div>
    <div className="diagram-explanation" aria-live="polite"><ArrowRight size={16}/>{stages[active].detail}</div>
  </div>
}
const architectureDetails = {
  "monoscrum": [
    "The React workspace displays boards and task editing.",
    "The Express API handles application requests and business logic.",
    "MongoDB stores application data; Redis supports caching.",
    "WebSocket events update connected collaboration clients."
  ],
  "arogyam-gridtech": [
    "The Next.js workspace organizes care workflows.",
    "The layered API separates interface and service responsibilities.",
    "Authentication and role-based access control restrict workflows.",
    "Care records support planning and coordination."
  ],
  "ddocs": [
    "TipTap provides a rich-text editing interface.",
    "Dexie stores changes locally for offline-first use.",
    "Socket.IO enables shared editing and synchronization.",
    "LangChain supports contextual document assistance."
  ],
  "arogyam-call-agent": [
    "Scheduled medication information determines reminder timing.",
    "The Python service orchestrates the call workflow.",
    "Exotel handles telephony and Sarvam AI supports voice interaction.",
    "Call outcomes are logged back to the care platform."
  ],
  "jobil": [
    "Career pages are the sources of potential openings.",
    "Scheduled cron jobs monitor those sources.",
    "MongoDB stores job information.",
    "Campaign management organizes outreach and engagement."
  ],
  "willow-sports": [
    "React presents products and checkout flows.",
    "The commerce API handles storefront business logic.",
    "Stripe and Afterpay are integrated payment options.",
    "Twilio and Brevo support customer notifications."
  ],
  "quickdesk": [
    "The support interface displays incoming tickets.",
    "NestJS serves ticket-related application workflows.",
    "Local embeddings support semantic retrieval.",
    "Model APIs help generate response suggestions for review."
  ],
  "mental-load": [
    "Families interact through SMS messages.",
    "Twilio handles bidirectional messaging.",
    "Claude AI supports contextual interpretation and planning.",
    "Calendar and reminder workflows coordinate family tasks."
  ]
};
export function Architecture({ nodes, slug }){
 const [active,setActive]=useState(0)
 return <div className="architecture-flow">{nodes.map((node,i)=><div key={node} className="architecture-unit"><button className={active===i?'selected':''} aria-pressed={active===i} onClick={()=>setActive(i)}><span>0{i+1}</span>{node}</button>{i!==nodes.length-1&&<ArrowRight size={20} className="architecture-arrow"/>}</div>)}<p aria-live="polite" className="architecture-detail">{architectureDetails[slug]?.[active] || nodes[active]}</p></div>
}
