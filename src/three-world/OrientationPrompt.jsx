import {X} from 'lucide-react'

// The illustration is the action: tap the phone to enter landscape.
// Both icon buttons retain explicit accessible names without visible copy.
export default function OrientationPrompt({onRotate,onDismiss,reduced=false}){
 return <div className="absolute inset-0 z-40 grid place-items-center bg-black/35 p-3" role="dialog" aria-modal="true" aria-label="Rotate your phone to landscape">
  <section className="relative rounded-2xl border border-white/20 bg-[#122a24]/95 p-3 shadow-2xl backdrop-blur-md">
   <button type="button" title="Continue in portrait" aria-label="Continue in portrait" onClick={onDismiss} className="absolute right-1.5 top-1.5 z-10 grid size-8 place-items-center rounded-full text-white/80 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#e9c78b]"><X size={17}/></button>
   <button type="button" title="Rotate to landscape" aria-label="Rotate to landscape" onClick={onRotate} className="block rounded-xl px-2 pt-3 focus-visible:outline-2 focus-visible:outline-[#e9c78b]">
    <svg width="118" height="100" viewBox="0 0 118 100" aria-hidden="true">
     <style>{`@keyframes odisha-phone-turn{0%,15%{transform:rotate(0deg)}45%,78%{transform:rotate(-90deg)}100%{transform:rotate(0deg)}}.odisha-phone-turn{transform-origin:59px 50px;animation:odisha-phone-turn 2.7s ease-in-out infinite}@media(prefers-reduced-motion:reduce){.odisha-phone-turn{animation:none;transform:rotate(-90deg)}}`}</style>
     <path d="M16 47a44 44 0 0 1 43-43m0 0-9 7m9-7-10-2" fill="none" stroke="#e9c78b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity=".85"/>
     <g className={reduced?'':'odisha-phone-turn'} transform={reduced?'rotate(-90 59 50)':undefined}>
      <rect x="40" y="17" width="38" height="66" rx="7" fill="#0a1d18" stroke="#e9c78b" strokeWidth="2.5"/>
      <rect x="44" y="23" width="30" height="54" rx="3" fill="#284e42"/>
      <path d="M44 60L54 48l6 5 9-11 5 8v27H44Z" fill="#7caa93" opacity=".75"/>
      <path d="M44 66h30v11H44Z" fill="#d7b87e" opacity=".8"/>
      <rect x="54" y="20" width="10" height="2" rx="1" fill="#e9c78b"/>
      <path d="M56 79h6" stroke="#e9c78b" strokeWidth="1.5" strokeLinecap="round"/>
     </g>
    </svg>
   </button>
  </section>
 </div>
}
