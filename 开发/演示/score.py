"""Render a 48 kHz stereo score and the captured Web Audio note envelopes.
Usage: python3 score.py /path/to/master.json   (requires NumPy)
"""
import sys, math, wave, json
from pathlib import Path
import numpy as np
from numpy import pi, sin, exp
src=Path(sys.argv[1])
edit=json.loads(src.read_text())
sr=48000
N=sr*50
rng=np.random.default_rng(66423)
music=np.zeros((2,N),np.float32)
fx=music.copy()
room=music.copy()

def time(dur):
    return np.arange(round(sr*dur),dtype=np.float64)/sr

def put(at,x,pan=0,send=.14,track=music):
    start=round(at*sr)
    n=min(len(x),N-start)
    if n<=0:return
    y=x[:n]
    for ch,p in enumerate([1-pan,1+pan]):
        a=y*math.sqrt(p*.5)
        track[ch,start:start+n]+=a
        if send:room[ch,start:start+n]+=a*send

def hz(m):return 440*2**((m-69)/12)
def buff(n,span):
    x=np.cumsum(n)
    x[span:]-=x[:-span].copy()
    return x/math.sqrt(span)
def noise(t,roll=1,cut=0):
    a=rng.standard_normal(len(t))
    if roll>1:a=buff(a,roll)
    if cut:a=a-buff(a,cut)/math.sqrt(cut)
    return a/(np.std(a)+1e-8)
def fade(t,attack,release):
    return np.minimum(1,np.minimum(t/attack,(t[-1]-t)/release))
def pluck(at,m,amp=.08,dur=.46,pan=0,kind='wood',send=.24):
    t=time(dur)
    f=hz(m)
    p=2*pi*f*(t+.00019*(1-exp(-100*t)))
    if kind=='wood':
        v=sin(p)+.42*sin(p*2.001)*exp(-15*t)+.24*sin(p*3.006)*exp(-24*t)+.15*sin(p*4.004)*exp(-45*t)
        v+=noise(t,6)*.042*exp(-95*t)
        v*=exp(-t*(4.0+1.3/dur))*fade(t,.003,.08)
    elif kind=='bell':
        v=sin(p)+.24*sin(p*2.003)*exp(-4*t)+.09*sin(p*3.985)*exp(-8*t)+.016*sin(p*5.2)*exp(-22*t)
        v*=exp(-t*4.3)*fade(t,.005,.08)
    elif kind=='key':
        v=sin(p+.44*exp(-12*t)*sin(2*p))+.54*sin(p*1.0036)+.32*sin(2*p)*exp(-5*t)
        v*=exp(-t*2.25)*fade(t,.009,dur*.46)
    elif kind=='mallet':
        v=sin(p)+.19*sin(p*3.99)*exp(-42*t)+.13*sin(p*2.95)*exp(-65*t)
        v*=exp(-t*6)*fade(t,.002,.07)
    elif kind=='chip':
        v=(sin(p)+.28*sin(3*p)+.145*sin(5*p)+.055*sin(7*p))
        v*=exp(-t*3.0)*fade(t,.005,.035)
    elif kind=='flute':
        p+=.012*2*pi*np.cumsum(sin(2*pi*t*5.7)*f*np.minimum(1,2.6*t))/sr
        v=sin(p)+.16*sin(p*2)+.046*sin(p*3)+.046*noise(t,7)
        v*=exp(-t*1.55)*fade(t,.048,dur*.53)
    elif kind=='bass':
        v=sin(p)+.43*sin(2.001*p)*exp(-3*t)+.17*sin(p*3.001)*exp(-8*t)+.075*sin(p*4)*exp(-13*t)
        v*=exp(-t*3.5)*fade(t,.006,.10)
    elif kind=='pad':
        v=sin(p)+.5*sin(p*1.004)+.37*sin(p*.995)+.22*sin(p*2)+.08*sin(p*3)
        v*=fade(t,.20,.46)*(.87+.12*sin(2*pi*1.5*t))
    put(at,amp*v,pan,send)

def drum(at,kind,vel=1,pan=0):
    if kind=='kick':
        t=time(.34)
        phase=2*pi*(54*t+2.35*(1-exp(-54*t)))
        v=(sin(phase)+.18*sin(phase*2)*exp(-31*t))*.33*exp(-15*t)
        v+=noise(t,4)*.033*exp(-146*t)
        send=.022
    elif kind=='rim':
        t=time(.18)
        v=.095*sin(2*pi*518*t)*exp(-36*t)+.08*sin(2*pi*846*t)*exp(-49*t)+.064*noise(t,5,13)*exp(-51*t)
        send=.2
    elif kind=='clap':
        t=time(.24)
        v=.049*noise(t,8,18)*sum(exp(-np.maximum(t-d,0)*q)*(t>d) for d,q in [(0,136),(.012,146),(.024,100),(.033,23)])
        v+=.032*noise(t,3,13)*exp(-30*t)
        v+=.054*sin(2*pi*(184*t+.69*(1-exp(-124*t))))*exp(-28*t)
        send=.3
    elif kind=='hat':
        t=time(.127)
        v=.019*noise(t,2,5)*exp(-51*t)
        send=.065
    elif kind=='sand':
        t=time(.168)
        v=.010*noise(t,3,5)*np.power(sin(pi*t/.168),2)
        send=.075
    put(at,vel*v*fade(t,.001,.022),pan,send)

# A little C-major toybox tune. Notes are on a grid of eighth notes with
# occasional sixteenth-note pickups. The recurring E-G-A-G phrase is answered
# by a lower phrase and re-orchestrated as the game changes worlds.
harmonies={
    'C': (36,[55,60,64,69]), 'G':(43,[55,59,62,65]),'A':(45,[55,60,64,69]),
    'F':(41,[53,57,60,64]),'e':(40,[55,59,62,67]),'D':(38,[53,57,60,64]),
    'g':(43,[55,60,62,65]),'c':(36,[52,55,60,62]),
}
changes='CGCAFGAFDGCA'+ 'DGC' + 'AFDGCA' + 'FgGC'
assert len(changes)==25
melodies=[
    [(0,67),(1,72),(1.5,76),(2,79,1.3),(4,81),(5,79,1.4),(7,76)],
    [(0,74,1.9),(2.5,71),(3,67,2),(6,62),(7,64)],
    [(0,64,1.3),(1.5,67),(2,69),(3,67,2),(5,64),(6,62),(7,60)],
    [(0,64,2.4),(3,60),(4,64),(5.5,67),(6,69,1.5)],
    [(0,65,1.4),(1.5,69),(2,72,1.5),(4,69),(5,67),(6,64,2)],
    [(0,62,1.6),(2,67),(3,71),(4,69,2),(6,67,1.4)],
    [(0,76,1.45),(1.5,79),(2,81),(3,79,1.7),(5,76),(6,74),(7,72)],
    [(0,69,1.6),(2,72),(3,76,1.4),(5.5,72),(6,69),(7,65)],
    [(0,65),(1,69),(2,72,1.2),(3.5,74),(4,72),(5,69),(6,65),(7,62)],
    [(0,67),(1,71),(2,74),(3,76),(4,74,1.55),(6,71,1.5)],
    [(0,72,2.8),(3,67,1.3),(5,64,2.3)],
    [(0,64),(1.5,67),(2,69,2.4),(5,67),(6,64),(7,60)],
    [(0,65,2.5),(3,69,2),(5.5,67),(6,65,1.5)],
    [(0,62,2.1),(2.5,67,1.4),(4,71,1.8),(6,69),(7,67)],
    [(0,64,1.5),(1.5,67),(2,69),(3,67,2),(6,60,1.5)],
    [(0,60),(1,64),(2,69),(3,72,2),(5.5,69),(6,67),(7,64)],
    [(0,65,1.5),(2,64),(3,60),(4,57,2),(6,60),(7,65)],
    [(0,62,1.5),(1.5,64),(2,69,2.6),(5,72),(6,74,1.4)],
    [(0,79,1.8),(2,76),(3,74,1.8),(5,72),(6,67,1.4)],
    [(0,64),(1.5,67),(2,69),(3,67,1.7),(5,64),(6,62),(7,60)],
    [(0,64,2),(2,60),(3,64),(4,69,1.5),(6,67),(7,64)],
    [(0,65),(1,69),(2,72,1.4),(3.5,74),(4,76),(5,72),(6,69,1.6)],
    [(0,67,2),(2,65),(3,62),(4,60,1.7),(6,62,1.6)],
    [(0,59),(1,62),(2,67,1.75),(4,71,2.7)],
    [(0,72,3.5),(3,67),(4,72),(4.5,76),(5,79,2)]
]
assert len(melodies)==25
for bar,key in enumerate(changes):
    T=bar*2
    bass,voicing=harmonies[key]
    chip=bar in [8,9]
    soft=bar in [0,1,5,10,12,13,17,18,23,24]
    dance=bar in [2,3,4,6,7,8,9,14,15,16,19,20,21,22]
    for j,pitch in enumerate(voicing):
        pluck(T+.017*j,pitch,.014 if dance else .017,2.28,[-.59,.42,-.37,.55][j],'pad',.33)
    basewalk=[(0,0,.49),(3,7,.28),(4,0,.45),(6,12,.24),(7,7,.22)]
    if soft:basewalk=[(0,0,.76),(4,7,.67)]
    if bar in (0,24):basewalk=[(0,0,1.45)]
    for i,d,L in basewalk:
        pitch=bass+d
        if pitch>54:pitch-=12
        pluck(T+.25*i+.007,pitch,.18*(.75 if soft else 1)*(.77 if i%4 else 1),L,0,'bass',.035)
    if bar in (10,12,13,17,18):
        for j,pick in enumerate([0,1,2,3,0,2,1,3]):
            pluck(T+.25*j+.022,voicing[pick],.062,.65,-.42 if j%2 else .36,'wood',.41)
    elif bar not in (0,23,24):
        for i in ([1,5] if soft else [1,3,5,7]):
            for j,pitch in enumerate(voicing[1:]):
                v=(.047 if i%4==1 else .034)*rng.uniform(.88,1.06)
                pluck(T+i*.25+.014+.010*j,pitch,v,.21 if i!=3 else .15,-.48,'wood',.23)
                pluck(T+i*.25+.032+.007*j,pitch,.48*v,.29,.63,'key',.1)
    if chip:
        for i in range(16):
            pluck(T+.125*i,voicing[[0,2,1,3][i%4]]+12,.025,.119,.44 if i%2 else -.44,'chip',.125)
    if bar in (6,7,14,15,16,19,20,21,22):
        for i in [0,2,3,4.5,5,7]:
            pitch=voicing[int((i*5)%4)]
            pluck(T+.25*i+.017,pitch+12,.035,.35,.5,'mallet',.26)
    lead='chip' if chip else 'flute' if bar in (17,18) else 'bell' if bar in (0,24) else 'key' if soft else 'mallet'
    for j,note in enumerate(melodies[bar]):
        pos,n=note[:2]
        t=T+pos*.25+(.012 if pos%2==1 else 0)
        length=(note[2] if len(note)>2 else 1)*.25
        duration=length*(1.17 if lead=='flute' else .91 if chip else 1.36)+(.46 if lead=='bell' else .025)
        level={'chip':.085,'flute':.121,'mallet':.159,'bell':.095,'key':.086}[lead]
        level*=1 if pos%2==0 else .83
        pluck(t,n,level,duration,.065,lead,.32)
        if not chip:
            pluck(t+.006,n+12,.019 if n>=72 else .036,.47,-.19,'bell',.4)
            if lead=='mallet':pluck(t+.012,n,.053,.33+length*.45,.21,'key',.19)
        if bar in [0,2,6,12,15,19,21]:
            pluck(t+.374,n,.026,.215,-.52,'mallet',.18)
    if dance or bar in (1,5,11,18,23):
        klist=([0,3,4,6.5] if bar in [6,8,9,15,19,20,21,22] else [0,4])
        for p in klist:drum(T+p*.25,'kick',(.83 if p%4==0 else .53)*(.67 if soft else 1))
        for p in [2,6]:
            if bar==23 and p==6:continue
            drum(T+p*.25+.01,'rim',.51,-.19)
            if dance:drum(T+p*.25+.006,'clap',.66,.14)
        for i in range(8):
            if bar==23 and i>3:break
            drum(T+i*.25+rng.uniform(.001,.009),'hat',(.87 if i%2 else .48)*(.65 if soft else 1),.34)
            if dance:drum(T+i*.25+.073,'sand',rng.uniform(.45,.9),-.39)
    elif bar in [10,12,13,17]:
        for i in [1,3,5,7]:drum(T+i*.25,'sand',.71,-.2)
    if bar in [3,7,13,18,21]:
        for i in range(3):drum(T+1.625+i*.125,'rim',.22+.08*i,-.43+i*.36)
for i,n in enumerate([48,55,60,64,67,72]):
    pluck(48+.020*i,n,.064,.96,-.65+.20*i,'key',.44)

# Recorded note events. The same oscillator pitches, end glides, rise time
# and exponential gain falloff as the game's Web Audio synthesizer.
for at,m,dur,vol,kind,end,name,skin in edit['notes']:
    t=time(dur);attack=min(dur*.23,.009)
    ramp=np.clip(t/(dur*.78),0,1)
    phi=2*pi*hz(m)*np.cumsum(2**(end*ramp/12))/sr
    amp=np.where(t<attack,.0001+(vol-.0001)*t/attack,vol*(.0001/vol)**((t-attack)/(dur-attack)))
    x=sin(phi) if kind=='sine' else np.arcsin(sin(phi))*2/pi
    factor={'move':.38,'rotate':.47,'hold':.64,'clear':.57,'party':.58,'charged':.52,
            'spell':.49,'skin':.65,'start':.72,'level':.52,'perfect':.88,'pet':.83,'land':.79}.get(name,.66)
    pan=0.09*math.sin(at*7) if name!='land' else 0
    put(at,amp*x*factor,pan,.19,fx)
def bubble(t,f,v,p,d=.11,up=1.5):
    q=time(d)
    phi=2*pi*f*(q+(up-1)*q**3/(3*d*d))
    put(t,(sin(phi)+.14*sin(2*phi))*v*np.sin(pi*q/d)**1.5,p,.28,fx)
def breath(at,d,v,p,roll):
    t=time(d)
    put(at,v*np.sin(pi*t/d)**2*noise(t,roll,roll*6),p,.32,fx)
for start in [.09,48.4]:
    for i,n in enumerate([60,64,67,69,72,76]):
        bubble(start+.113*i,hz(n),.056,-.45+.18*i,.092,1.72)
for t in [1.44,9.74,11.76,15.76,20.53,23.83,25.8,30.01,33.8,37.8,41.8,47.51]:
    breath(t,.35,.006,.40,21)
    breath(t+.075,.21,.004,-.4,9)
for t in [1.5,47.57]:
    for k,n in enumerate([67,72,76,79,84]):
        pluck(t+.066*k,n,.044,.405,.5-.21*k,'bell',.46)
for start in [4.65,23.20]:
    for i,n in enumerate([55,60,64,67,69,72,76,79]):
        pluck(start+i*(.103 if start<10 else .081),n,.066,.18,-.31+.086*i,'mallet',.15)
for t in [26.21,38.24]:
    for k in range(9):
        bubble(t+k*.117,rng.choice([328,392,524,659,784,988]),rng.uniform(.022,.050),.65-.16*k,rng.uniform(.057,.118),1.74)
for t in [31.75,32.50,33.25]:
    for i,f in enumerate([492,659,784]):
        bubble(t+i*.039,f,.043,(t-32.5)*.56,.095,1.45)
for i,p in enumerate([86,84,81,79,76,74,72,69,67,64,62]):
    pluck(34.27+i*.067,p,.051,.52,(i%4-1.5)*.39,'bell',.54)
for i in range(8):
    breath(42.1+.14*i,.115,.02,-.6+.17*i,29)
for start,n in [(42.2,72),(42.475,76)]:
    t=time(.235)
    phase=2*pi*hz(n)*(t-.00084*(1-exp(-56*t)))
    put(start,.06*sin(pi*t/.235)**.64*(sin(phase)+.12*sin(phase*2)),.21,.47,fx)
# A short, stereo room tail and an off-centre echo leave the UI sounds clear.
mix=music+fx
for ch in range(2):
    ir_t=time(.88)
    tail=rng.normal(size=len(ir_t))
    tail[:1540]=0
    tail=buff(tail,8)*exp(-ir_t*7.4)
    tail/=np.linalg.norm(tail)
    rev=np.fft.irfft(np.fft.rfft(room[ch]+.19*room[1-ch],n=N+len(tail))*np.fft.rfft(tail,n=N+len(tail)),n=N+len(tail))
    mix[ch,:]+=.72*rev[:N]
    for sec,val in [(.034,.19),(.052,.21),(.125,.15),(.25,.18),(.375,.28)]:
        delay=int(sr*(sec+.004*ch))
        mix[ch,delay:]+=room[1-ch,:-delay]*val
mix-=mix.mean(axis=1)[:,None]
mix=np.tanh(1.28*mix)/np.tanh(1.28)
mix[:,:1440]*=np.linspace(0,1,1440)
mix[:,-21600:]*=np.cos(np.linspace(0,pi/2,21600))**2
print('peak, rms:',np.max(abs(mix)),np.mean(mix**2)**.5)
with wave.open(str(src.with_suffix('.wav')),'wb') as stream:
    stream.setparams((2,2,sr,N,'NONE','NONE'))
    stream.writeframes((np.clip(mix.T,-1,1)*32767).astype('<i2').tobytes())
