"""Rebuilds game/fare-voice/*.wav and game/pickpocket-voice/*.wav with the same Kokoro voices as make_cast.py,
reading the lines straight from game/fares.js and game/pickpocket.js.
Run from the repo root: python3 make_voices.py <folder with the two Kokoro model files>"""
import sys,re,wave
import numpy as np
from kokoro_onnx import Kokoro
RIDERS=[('am_adam',1.14),('af_jessica',1.12),('af_sarah',1.0),('am_liam',.98),('am_echo',1.06)]
VINCE=('am_onyx',.98);STRANGER=('am_eric',1.08)
RATE=22050
d=sys.argv[1];k=Kokoro(d+'/kokoro-v1.0.onnx',d+'/voices-v1.0.bin')
def say(path,text,voice,speed):
    s,sr=k.create(text.replace('’',"'"),voice=voice,speed=speed,lang='en-us')
    loud=np.flatnonzero(np.abs(s)>.008);s=s[max(0,loud[0]-int(.03*sr)):loud[-1]+int(.12*sr)]
    n=int(len(s)*RATE/sr);s=np.interp(np.arange(n)*sr/RATE,np.arange(len(s)),s)
    rms=np.sqrt(np.mean(s[np.abs(s)>.02]**2));s=np.clip(s*min(.15/rms,1.1/np.abs(s).max()),-.97,.97)
    with wave.open(path,'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(RATE);w.writeframes((s*32767).astype('<i2').tobytes())
    print(path,round(n/RATE,2),flush=True)
fares=open('game/fares.js',encoding='utf8').read()
block=fares[fares.index('const fareDialogue=['):fares.index('];',fares.index('const fareDialogue=['))]
rows=[re.findall(r'"([^"]*)"',line) for line in block.splitlines()[1:]]
for rider,row in enumerate(r for r in rows if r):
    for event,text in enumerate(row[1:]):say(f'game/fare-voice/{rider}-{event}.wav',text,*RIDERS[rider])
pick=open('game/pickpocket.js',encoding='utf8').read()
block=pick[pick.index('const pickpocketLines={'):pick.index('};',pick.index('const pickpocketLines={'))]
for key,text in re.findall(r"(\w+):'([^']*)'",block):
    say(f'game/pickpocket-voice/{key}.wav',text,*(STRANGER if key in('hit','flee','call') else VINCE))
