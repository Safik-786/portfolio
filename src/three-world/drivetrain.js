// Vehicle-specific game drivetrain tuning, modeled on automatic transmissions.
// Ratios are illustrative gameplay values, not certified manufacturer specs.
export const DRIVETRAINS=[
 {name:'BMW',idle:780,redline:6700,shiftRpm:6200,radius:.37,final:2.90,ratios:[4.70,3.12,2.14,1.66,1.28,1,.82,.64],maxSpeed:43,accel:5.2},
 {name:'Lamborghini',idle:900,redline:8500,shiftRpm:8050,radius:.36,final:4.16,ratios:[3.10,2.08,1.49,1.15,.93,.77,.63],maxSpeed:49,accel:6.2},
 {name:'G-Wagon',idle:655,redline:6100,shiftRpm:5650,radius:.43,final:3.37,ratios:[4.85,3.18,2.25,1.67,1.27,1,.86,.72,.60],maxSpeed:38,accel:3.8},
 {name:'Audi',idle:850,redline:8200,shiftRpm:7750,radius:.37,final:4.05,ratios:[3.18,2.12,1.50,1.16,.94,.78,.64],maxSpeed:47,accel:5.8},
 {name:'Phantom',idle:630,redline:5650,shiftRpm:5150,radius:.40,final:2.81,ratios:[4.70,3.10,2.13,1.67,1.29,1,.84,.67],maxSpeed:40,accel:3.6},
 {name:'BMW S1000RR',idle:1300,redline:14000,shiftRpm:12600,radius:.333,final:2.65,primary:1.65,ratios:[2.66,2.09,1.73,1.50,1.35,1.24],maxSpeed:62,accel:8.4},
 {name:'Royal Enfield Classic 350',idle:1050,redline:6100,shiftRpm:5200,radius:.333,final:2.80,primary:1.70,ratios:[3.91,2.53,1.79,1.39,1.13],maxSpeed:28,accel:3.4},
 {name:'Kawasaki Z900',idle:1100,redline:11000,shiftRpm:10000,radius:.333,final:3.12,primary:1.63,ratios:[2.69,2.06,1.65,1.41,1.22,1.03],maxSpeed:55,accel:6.6}
]
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export const driveProfile=index=>DRIVETRAINS[index]??DRIVETRAINS[0]
export function coupledRpm(profile,speed,gear){
 return Math.abs(speed)*60/(Math.PI*2*profile.radius)*profile.final*(profile.primary??1)*profile.ratios[clamp(gear-1,0,profile.ratios.length-1)]
}
export function engineRpm(profile,speed,gear,throttle){
 const load=clamp(throttle,0,1),coupled=coupledRpm(profile,speed,gear)
 // Torque-converter slip at launch, diminishing as the car gains speed.
 const slip=gear===1?load*(profile.redline>10000?1050:380)*Math.max(0,1-Math.abs(speed)/7):0
 return clamp(Math.max(profile.idle+load*170,coupled+slip),profile.idle,profile.redline)
}
export function advanceTransmission(car,throttle,dt){
 const p=driveProfile(car.index),speed=Math.max(0,car.speed),load=clamp(throttle,0,1)
 car.shiftLock=Math.max(0,(car.shiftLock??0)-dt);car.shiftHold=Math.max(0,(car.shiftHold??0)-dt)
 const previous=clamp(car.lastGear??1,1,p.ratios.length)
 let gear=previous
 const rpm=engineRpm(p,car.speed,gear,load)
 // At part throttle, shift earlier for normal driving. Full throttle
 // stays in the gear until near redline rather than using a timer.
 const upshift=p.shiftRpm*(.67+.33*load)
 if(car.speed<=.2){gear=1;car.shiftHold=0;car.shiftLock=0}
 else if(car.shiftLock<=0){
  if(gear<p.ratios.length&&rpm>=upshift)gear++
  else if(gear>1&&coupledRpm(p,speed,gear)<p.idle+(load>.55?1450:950))gear--
 }
 if(gear!==previous&&speed>1){
  car.shiftHold=car.kind==='motorcycle'?.19:.42;car.shiftLock=car.kind==='motorcycle'?.75:1.8
  // Exhaust flashes only on a high-load, high-RPM shift, never during
  // steady throttle, idle, gear hunting, or a gentle coasting downshift.
  if(car.kind!=='motorcycle'&&load>.65&&gear>previous&&rpm>=p.shiftRpm*.90){
   car.flame=.24;car.burstId=(car.burstId??0)+1
  }
 }
 car.lastGear=gear
 const target=car.kind==='motorcycle'&&car.speed<0?p.idle:engineRpm(p,car.speed,gear,load)
 const blend=1-Math.exp(-dt*(gear===previous?7.5:13))
 car.rpm=(car.rpm??p.idle)+(target-(car.rpm??p.idle))*blend
 return car
}
