"""Rebuilds game/cast.wav and the clip table in game/cast.js with Kokoro-82M voices (Apache 2.0).
pip install kokoro-onnx soundfile; download kokoro-v1.0.onnx and voices-v1.0.bin from
github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0). Run from the repo root:
python3 make_cast.py <folder with the two model files>
A new radio line: add "WHO|exact text" to LINES (end the key with * to match by how it starts)."""
import sys,json,re,wave
import numpy as np
from kokoro_onnx import Kokoro
VOICE={'VINCE':('am_onyx',.98),'DEZ':('am_puck',1.08),'ROSA':('af_bella',1.0),'YOU':('am_michael',1.04),
 'KINGS':('am_fenrir',1.1),'ALARM':('bf_emma',1.0),'SENTINEL DRIVER':('am_eric',1.15),'NYX':('af_nova',1.05),
 'BIG TONY':('bm_george',1.05),'LATE BANKER':('am_adam',1.14),'NERVOUS TOURIST':('af_jessica',1.12),
 'NIGHT NURSE':('af_sarah',1.0),'GUY WITH A BAG':('am_liam',.98),'DEZ’S COUSIN':('am_echo',1.06)}
# Things the player mutters.
REACT={
 'carjack':["Sorry. Need it more than you do.","I'll bring it back. Probably.","Out of the car. Thank you!","Nice ride. It's mine now.","Nothing personal.","Keys in, seat warm. Perfect."],
 'crash':["Ow. That's coming out of somebody's pay.","Who put that there?","That'll buff out.","Okay. My fault.","Come on!","Not the paint!"],
 'wanted':["Oh, great. Cops.","Here they come.","Time to disappear.","They saw that? Really?","Okay, drive. Just drive.","Sirens. Wonderful."],
 'escaped':["Lost them.","That was way too close.","Clean getaway.","See you later, officers.","And just like that, nobody.","Okay. Breathe."],
 'hurt':["Ah! That hurt.","Hey!","I felt that one.","Not good. Not good.","Watch it!"],
 'passed':["Easy money.","Now that's how you do it.","Done. Pay me.","Too easy.","Another one down.","I could get used to this."],
 'failed':["Well. That went badly.","Let's pretend that didn't happen.","Again. From the top.","Vince is going to love this.","Not my best work.","I'll get it next time."]}
EXTRA=["VINCE|Try the practice latch beside me. Find the click, then hit Set.",
 "VINCE|Follow the moving zone and hold Turn. Let go any time you need to line up again.",
 "VINCE|Keep it. Look for high-security rooms in the Heists directory.",
 "VINCE|That’s it. Keep the starter lockpick. Try it on a staff door.",
 "VINCE|I need any car at *","VINCE|Meet me at *","VINCE|I have a new tool for you. Meet me at *"]
# Lines that carry a number or a place name are spoken without it.
SPOKEN={"DEZ|One lap. You’ve got *":"One lap. Beat the clock. It starts when you roll.",
 "DEZ|Car’s at the curb. You’ve got *":"Car's at the curb. One lap, and the clock starts when you roll.",
 "VINCE|I need an SUV at *":"I need an S.U.V. Check your map. Scratches come out of your pay.",
 "VINCE|I need a sedan at *":"I need a sedan. Check your map. Scratches come out of your pay.",
 "VINCE|I need any car at *":"I need a car. Any car. Check your map. Scratches come out of your pay.",
 "VINCE|Got a big one for you.*":"Got a big one for you. Go look at the vault.",
 "VINCE|Meet me at *":"Meet me. It's on your map. I have something for those staff doors.",
 "VINCE|I have a new tool for you. Meet me at *":"I have a new tool for you. Come find me."}
RATE=22050
def main():
    d=sys.argv[1];k=Kokoro(d+'/kokoro-v1.0.onnx',d+'/voices-v1.0.bin')
    js=open('game/cast.js',encoding='utf8').read()
    start=js.index('const lines=');lines=js[start:js.index('};',start)+2]
    keys=[json.loads('"'+m+'"') for m in re.findall(r'"((?:[^"\\]|\\.)*\|(?:[^"\\]|\\.)*)":\[',lines)]
    keys+=[x for x in EXTRA if x not in keys]
    audio=[];at=[0]
    def add(who,text):
        voice,speed=VOICE[who]
        s,sr=k.create(text.replace('’',"'"),voice=voice,speed=speed,lang='en-gb' if voice[0]=='b' else 'en-us')
        loud=np.flatnonzero(np.abs(s)>.008);s=s[max(0,loud[0]-int(.03*sr)):loud[-1]+int(.12*sr)]
        n=int(len(s)*RATE/sr);s=np.interp(np.arange(n)*sr/RATE,np.arange(len(s)),s)
        rms=np.sqrt(np.mean(s[np.abs(s)>.02]**2));s=np.clip(s*min(.15/rms,1.1/np.abs(s).max()),-.97,.97)
        clip=[round(at[0]/RATE,4),round(len(s)/RATE,4)]
        gap=np.zeros(int(.25*RATE));audio.extend([s,gap]);at[0]+=len(s)+len(gap);return clip
    table={}
    for key in keys:
        who,text=key.split('|',1);table[key]=add(who,SPOKEN.get(key,text.rstrip('*')))
    react={kind:[add('YOU',t) for t in texts] for kind,texts in REACT.items()}
    body='const lines={\n'+',\n'.join('    '+json.dumps(a,ensure_ascii=False)+':'+json.dumps(b,separators=(',',':')) for a,b in table.items())+'\n  };'
    js=js.replace(lines,body)
    js,n=re.subn(r'const reactions=\{.*?\};',lambda m:'const reactions='+json.dumps(react,separators=(',',':'))+';',js,flags=re.S);assert n==1
    open('game/cast.js','w',encoding='utf8').write(js)
    pcm=(np.concatenate(audio)*32767).astype('<i2').tobytes()
    with wave.open('game/cast.wav','wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(RATE);w.writeframes(pcm)
    print(len(table),'lines',sum(map(len,react.values())),'reactions',round(at[0]/RATE,1),'s')
main()
