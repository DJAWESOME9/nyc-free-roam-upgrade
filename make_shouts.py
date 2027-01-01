"""Re-voices the police, bystander and driver shouts that were still synthetic-sounding takes (the later takes in
game/officer.wav, civilian.wav and driver.wav) with Kokoro. The first take of each cue, the original recording, is kept.
Run from the repo root: python3 make_shouts.py <folder with the two Kokoro model files>"""
import sys,wave
import numpy as np
from kokoro_onnx import Kokoro
d=sys.argv[1];k=Kokoro(d+'/kokoro-v1.0.onnx',d+'/voices-v1.0.bin')
def build(name,slot,lines):
    with wave.open(f'game/{name}.wav') as w:rate=w.getframerate();a=np.frombuffer(w.readframes(w.getnframes()),'<i2').astype(np.float32)/32768
    a=a.copy()
    loudness=lambda s:np.sqrt(np.mean(s[np.abs(s)>.02]**2))
    # Match how loud the kept takes are.
    target=loudness(a[:int(8 if name!='driver' else 4)*int(slot*rate)])
    for index,(text,voice,speed) in lines.items():
        while True:
            s,sr=k.create(text,voice=voice,speed=speed,lang='en-us')
            on=np.flatnonzero(np.abs(s)>.008);s=s[max(0,on[0]-int(.02*sr)):on[-1]+int(.08*sr)]
            if len(s)/sr<slot-.15:break
            speed+=.08
        s=np.interp(np.arange(int(len(s)*rate/sr))*sr/rate,np.arange(len(s)),s)
        s=np.clip(s*min(target/loudness(s),1.6/np.abs(s).max()),-.97,.97)
        i=int(round(index*slot*rate));a[i:i+int(slot*rate)]=0;a[i:i+len(s)]=s
        print(name,index,round(len(s)/rate,2),text,flush=True)
    with wave.open(f'game/{name}.wav','wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(rate);w.writeframes((a*32767).astype('<i2').tobytes())
cop=lambda t:(t,'am_fenrir',1.15)
officer=['Pull over!','Shut the engine off!','Hands! Hands where I can see them!',"Don't you run!",'Put it down, now!','Deploying taser!','Down on the ground, now!',"He's gone. Search the area.",
 'Pull to the side!','Stay right there!','Let me see those hands!','Get back here!','Lose the weapon!','Stand by to tase!','On your knees!','We lost him. Spread out.']
build('officer',3,{8+i:cop(t) for i,t in enumerate(officer)})
PEOPLE=['af_sarah','am_echo','af_jessica','am_liam','af_nova','am_eric','af_bella','am_adam']
people=['What the hell was that?','Somebody get help, please!','Move, move, move!','Run for it!','Watch it, pal!',"I saw that! I'm calling!",'Everybody get down!',"Let's get out of the street!",
 'No way, no way!','Call nine one one!','Stay away from me!','Go, go, go!','Are you out of your mind?',None,'Take cover!',"I'm not sticking around for this!",
 'Hey! Back up!','Whoa! Watch out!','Give me some room!']
build('civilian',3,{8+i:(t,PEOPLE[(i*3)%8],1.15) for i,t in enumerate(people) if t})
drivers={4:('Are you blind? Look at my car!','am_michael'),5:('I just paid that ding off!','af_kore'),6:("I'm calling nine one one!",'am_puck'),
 8:('Oh, come on, my bumper!','am_michael'),9:('Learn how to drive, buddy!','af_kore'),10:("You're going to pay for this!",'am_puck'),11:("My lawyer's going to love you.",'am_onyx')}
build('driver',3.75,{i:(t,v,1.08) for i,(t,v) in drivers.items()})
