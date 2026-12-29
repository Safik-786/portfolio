"""Render loop-ready railway SFX from the credited, openly licensed recordings.

Supply original files named electric.ogg, wheel.ogg, horn-indian.mp3 and
passing-india.mp3 (see public/audio/intercity/README.md). Uses FFmpeg and
NumPy to select/edit recorded sound, not fabricate or substitute audio.
"""
from pathlib import Path
import argparse
import subprocess
import tempfile
import wave
import json
import hashlib
import numpy as np

parser=argparse.ArgumentParser()
parser.add_argument('--recordings',type=Path,required=True)
args=parser.parse_args()
root=Path(__file__).resolve().parents[1]/'public'/'audio'/'intercity'
root.mkdir(parents=True,exist_ok=True)
rate=32000
# Steady mid-journey clips selected by source description, RMS consistency
# and spectrum. Horn isolated to the actual tonal blast (not other traffic).
specs={
 'electric':dict(source='electric.ogg',start=83.0,end=99.6,highpass=38,lowpass=5500,crossfade=.8,rms=.135),
 'wheels':dict(source='wheel.ogg',start=45.0,end=63.0,highpass=45,lowpass=5900,crossfade=.7,rms=.135),
 'rolling':dict(source='passing-india.mp3',start=10.5,end=22.0,highpass=40,lowpass=1250,crossfade=.7,rms=.15),
 'horn':dict(source='horn-indian.mp3',start=2.38,end=6.20,highpass=85,lowpass=3500,crossfade=0,rms=.18)
}
def run(command):
 return subprocess.check_output(command)
metadata={}
for name,s in specs.items():
 source=args.recordings/s['source']
 raw=run(['ffmpeg','-nostdin','-v','error','-ss',str(s['start']),'-t',str(s['end']-s['start']),'-i',str(source),
          '-af',f"highpass=f={s['highpass']},lowpass=f={s['lowpass']}",'-ac','1','-ar',str(rate),'-f','f32le','-'])
 samples=np.frombuffer(raw,dtype='<f4').copy()
 if samples.size<rate or not np.all(np.isfinite(samples)):raise ValueError('Invalid recording '+name)
 samples-=np.mean(samples)
 loop=s['crossfade']>0
 if loop:
  # Overlap final N and initial N samples with smooth equal-power weights.
  # Start playback at N; the final sample of the overlap is N-1, so its
  # successor is the adjacent sample from the recording, not a cut/click.
  n=round(s['crossfade']*rate)
  theta=np.linspace(0,np.pi/2,n,dtype=np.float32)
  samples=np.concatenate([samples[n:-n],samples[-n:]*np.cos(theta)+samples[:n]*np.sin(theta)])
 else:
  n=round(.13*rate)
  samples[:n]*=np.linspace(0,1,n)
  samples[-n:]*=np.linspace(1,0,n)
 rms=float(np.sqrt(np.mean(samples*samples)));peak=float(np.max(np.abs(samples)))
 samples*=min(s['rms']/max(rms,.0001),.83/max(peak,.0001))
 peak=float(np.max(np.abs(samples)));rms=float(np.sqrt(np.mean(samples*samples)))
 with tempfile.TemporaryDirectory() as tmp:
  wav=Path(tmp)/'clip.wav'
  with wave.open(str(wav),'wb') as w:
   w.setnchannels(1);w.setsampwidth(2);w.setframerate(rate)
   w.writeframes((samples*32767).astype('<i2').tobytes())
  # Vorbis has no MP3 encoder priming; MP3 fallback supports older Safari.
  for fmt,codec,args2 in [('ogg','libvorbis',['-q:a','4']),('mp3','libmp3lame',['-b:a','64k','-write_xing','1'])]:
   subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(wav),'-c:a',codec,*args2,str(root/(name+'.'+fmt))],check=True)
 meta={**s,'loop':loop,'seconds':round(samples.size/rate,6),'sourceSha256':hashlib.sha256(source.read_bytes()).hexdigest(),
       'rms':round(rms,5),'peak':round(peak,5)}
 if loop:meta['seamDifference']=round(abs(float(samples[0])-float(samples[-1])),6)
 metadata[name]=meta
 print(name,meta['seconds'],'sec',meta['rms'],'RMS',meta['peak'],'peak',meta.get('seamDifference'))
(root/'timing.json').write_text(json.dumps(metadata,indent=2)+'\n')
