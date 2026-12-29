import { motion } from 'framer-motion';

/** Shared, photo-led classic portfolio hero. Copy stays accessible and the
 * image stacks first on smaller screens, matching the home/projects pages. */
export default function EditorialHero({lead,accent,eyebrow,description,image,alt,children}){
  return (
    <section className="relative overflow-hidden rounded-3xl bg-[#F8E7C9]/95 px-4 py-5 sm:px-8 lg:px-12 lg:py-5">
      <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-12 lg:gap-8">
        <motion.div initial={{opacity:0,x:-12}} animate={{opacity:1,x:0}} transition={{duration:.45,ease:'easeOut'}}
          className="order-2 space-y-4 text-left lg:order-1 lg:col-span-6 lg:space-y-5">
          {eyebrow&&<p className="text-[11px] font-semibold uppercase tracking-[.19em] text-[#3d5a50]">{eyebrow}</p>}
          <h1 className="font-cursive-lead text-3xl font-normal leading-[1.30] text-[#132a22] sm:text-4xl lg:text-[3.15rem]">
            {lead}{' '}<span className="font-cursive-role inline text-[#0a3d2e] decoration-amber-400 decoration-2 underline underline-offset-8">{accent}</span>
          </h1>
          {description&&<p className="hidden max-w-xl text-sm leading-relaxed text-[#3d5a50] md:block sm:text-base">{description}</p>}
          <div className="flex flex-wrap items-center gap-3 pt-2">{children}</div>
        </motion.div>
        <motion.div initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{duration:.55,ease:'easeOut'}}
          className="order-1 flex items-center justify-center lg:order-2 lg:col-span-6">
          <div className="relative flex w-full max-w-[560px] justify-center">
            <div aria-hidden="true" className="pointer-events-none absolute bottom-2 h-6 w-4/5 rounded-full bg-[#0a3d2e]/15 blur-xl"/>
            <img src={image} alt={alt} loading="eager" fetchPriority="high" decoding="async"
              className="relative z-10 block h-auto w-full select-none object-contain drop-shadow-lg"/>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
