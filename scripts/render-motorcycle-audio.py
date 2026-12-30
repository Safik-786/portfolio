"""Original procedural engine foley; no copyrighted recording or music.
Combustion timing = RPM * cylinders / 120 for four-stroke engines.
Offline periodic convolution creates seamless low and high rev loop layers.
"""
import math,wave,pathlib
import numpy as np
from scipy.signal import butter,sosfilt
root=pathlib.Path(__file__).resolve().parents[1]/'src/three-world/assets/engine'
SR=24000;T=3;N=SR*T
profiles=[('ss1000',4,1500,6600,[(570,.35),(1150,.18),(2450,.14)],.56),('classic350',1,1200,3600,[(82,.63),(185,.20),(360,.09)],.86),('z900',4,1500,5400,[(190,.42),(540,.31),(1020,.13)],.72)]
for idx,(name,cyl,low,high,res,thump) in enumerate(profiles):
 for stage,rpm in [('idle',low),('rev',high)]:
  n=int(round(rpm*cyl*T/120));rng=np.random.default_rng(1000+idx)
  impulse=np.zeros(N)
  for j in range(n):
   at=round(j*N/n);amp=(.91+.09*math.cos(j*2*math.pi/max(1,cyl)))*(1+.025*rng.normal())
   impulse[at%N]+=amp
  t=np.arange(N)/SR
  # Sharp ignition pulse and resonating exhaust chamber harmonics.
  duration=.08 if cyl==1 else .022
  q=np.arange(round(SR*duration))/SR
  kernel=np.exp(-q*(50 if cyl==1 else 160))*np.sin(2*np.pi*(46 if cyl==1 else 130)*q)*thump
  for hz,a in res:kernel+=a*np.sin(2*np.pi*hz*q)*np.exp(-q*(70 if cyl==1 else 210))
  kernel+=.15*np.exp(-q*420)*np.sign(np.sin(2*np.pi*1300*q))
  h=np.zeros(N);h[:len(q)]=kernel
  sig=np.fft.irfft(np.fft.rfft(impulse)*np.fft.rfft(h),N)
  # Continuous mechanical broadband vibration, modulated by combustion cadence.
  noise=rng.standard_normal(N);noise=sosfilt(butter(2,[140,2800],fs=SR,btype='bandpass',output='sos'),noise)
  env=np.fft.irfft(np.fft.rfft(impulse)*np.fft.rfft(np.exp(-np.arange(N)/SR*(25 if cyl==1 else 80))),N)
  noise*=.045 if stage=='idle' else .11
  sig+=noise*np.minimum(2,env+.28)
  if cyl==4:sig+=.075*np.sin(2*np.pi*(rpm/60*2)*t)
  sig=np.tanh(sig*.72);sig-=sig.mean();sig*=.82/max(abs(sig))
  path=root/f'bike-{name}-{stage}.wav'
  with wave.open(str(path),'wb') as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(SR);f.writeframes(np.int16(sig*32767).tobytes())
