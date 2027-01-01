"""Rebuilds game/fare-voice/*.wav, game/pickpocket-voice/*.wav and the street chatter sprite game/walker-voices.wav with the same Kokoro voices as make_cast.py,
reading the lines straight from game/fares.js and game/pickpocket.js.
Run from the repo root: python3 make_voices.py <folder with the two Kokoro model files> [walkers]"""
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
ONLY=sys.argv[2] if len(sys.argv)>2 else ''
fares=open('game/fares.js',encoding='utf8').read()
block=fares[fares.index('const fareDialogue=['):fares.index('];',fares.index('const fareDialogue=['))]
rows=[re.findall(r'"([^"]*)"',line) for line in block.splitlines()[1:]]
for rider,row in enumerate(r for r in rows if r and ONLY!='walkers'):
    for event,text in enumerate(row[1:]):say(f'game/fare-voice/{rider}-{event}.wav',text,*RIDERS[rider])
pick=open('game/pickpocket.js',encoding='utf8').read()
block=pick[pick.index('const pickpocketLines={'):pick.index('};',pick.index('const pickpocketLines={'))]
for key,text in ([] if ONLY=='walkers' else re.findall(r"(\w+):'([^']*)'",block)):
    say(f'game/pickpocket-voice/{key}.wav',text,*(STRANGER if key in('hit','flee','call') else VINCE))

# Street chatter: one sprite laid out as sound.js walkerLine() expects. Four voices; each has
# ten bump lines in 3 second slots, then from 120s eight conversation lines in 2.6 second slots.
WALKERS=['am_puck','af_heart','am_michael','af_kore']
chat=open('game/chatter.js',encoding='utf8').read().replace('\r','')
def quoted(name):
    block=chat[chat.index('const '+name+'=['):];block=block[:re.search(r'\n\s*\];',block).start()]
    return [a or b for a,b in re.findall(r"'([^']*)'|\"([^\"]*)\"",block)]
bumps,talk=quoted('bumpLines'),quoted('exchanges')
assert len(bumps)==10 and len(talk)==8
sprite=np.zeros(int(round(203.2*RATE)),dtype=np.float32)
def put(at,slot,text,voice):
    speed=1.05
    while True:
        s,sr=k.create(text.replace('\u2019',"'"),voice=voice,speed=speed,lang='en-us')
        loud=np.flatnonzero(np.abs(s)>.008);s=s[max(0,loud[0]-int(.03*sr)):loud[-1]+int(.08*sr)]
        if len(s)/sr<slot-.06:break
        speed+=.08
    n=int(len(s)*RATE/sr);s=np.interp(np.arange(n)*sr/RATE,np.arange(len(s)),s)
    rms=np.sqrt(np.mean(s[np.abs(s)>.02]**2));s=np.clip(s*min(.15/rms,1.1/np.abs(s).max()),-.97,.97)
    i=int(round(at*RATE));sprite[i:i+n]=s
for take,voice in enumerate(WALKERS):
    for cue,text in enumerate(bumps):put((take*10+cue)*3,3,text,voice)
    for cue,text in enumerate(talk):put(120+(take*8+cue)*2.6,2.6,text,voice)
    print('walker',voice,flush=True)
with wave.open('game/walker-voices.wav','wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(16000)  ;w.writeframes((np.interp(np.arange(int(round(203.2*16000)))*RATE/16000,np.arange(len(sprite)),sprite)*32767).astype('<i2').tobytes())
