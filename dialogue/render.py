"""Render the stock Kokoro v1.0 voice mix. Pass the folder holding the ONNX model and voice bank."""
import json, sys, subprocess
from pathlib import Path
import numpy as np
from kokoro_onnx import Kokoro
here=Path(__file__).parent
model=Path(sys.argv[1])
bank=model/'voices-v1.0.bin'
k=Kokoro(str(model/'kokoro-v1.0.int8.onnx'), str(bank))
voices=np.load(bank)
speaker=.57*voices['am_michael']+.43*voices['am_puck']
for name, text in json.loads((here/'lines.json').read_text()).items():
    if "--missing" in sys.argv and (here/(name+".mp3")).exists(): continue
    parts=[]
    for section in text.replace('’',"'").replace('Today we','Today, we').split('|'):
        if parts: parts.append(np.zeros(int(sr*.62)))
        samples,sr=k.create(section,speaker,speed=1.015 if parts else 1.04,sentence_pause=.29,clause_pause=.115)
        parts.append(samples)
    audio=np.concatenate(parts)
    print(name,len(audio)/sr,flush=True)
    effects='highpass=f=160,lowpass=f=5900,equalizer=f=1650:width_type=o:width=1.4:g=2.5,aecho=0.9:0.86:37|83|123:0.13|0.065|0.035,loudnorm=I=-17:TP=-2:LRA=7'
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(sr),'-ac','1','-i','pipe:0','-af',effects,'-ar','24000','-b:a','72k',str(here/(name+'.mp3'))],input=audio.astype('<f4').tobytes(),check=True)
