# worst text contrast in each picture made with PROBE=1: python3 test/contrast.py folder [limit]
import sys,json,glob,re,numpy as np
from PIL import Image
d=sys.argv[1];lim=float(sys.argv[2]) if len(sys.argv)>2 else 4.5;tot=bad=0
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
L=lambda a:lin(np.asarray(a,float)/255)@np.array([.2126,.7152,.0722])
for f in sorted(glob.glob(d+'/*.json')):
    im=np.asarray(Image.open(f[:-5]+'.bg.png').convert('RGB'));out=[]
    for t in json.load(open(f)):
        if t['dis']:continue
        x,y,w,h=[int(round(v)) for v in t['r']];b=im[y:y+h,x:x+w].reshape(-1,3)
        n=[float(v) for v in re.findall(r'[\d.]+',t['c'])];a=n[3] if len(n)>3 else 1
        if not len(b) or a==0:continue
        lb=L(b);fg=L(np.array(n[:3]));q=np.percentile(lb,90 if fg>np.median(lb) else 10);fl=fg*a+q*(1-a)
        r=(max(fl,q)+.05)/(min(fl,q)+.05);tot+=1;need=3 if t['z']>=24 else lim
        if r<need:bad+=1;out.append(f"{r:.1f} {t['s']!r} {t['z']:.0f}px@{x},{y}")
    if out:print(f.split('/')[-1][:-5],'|','; '.join(sorted(out)[:9]))
print(tot,'texts,',bad,'below the limit')
