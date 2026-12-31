# Turns the original scans into the film's black and white prints. python3 photos.py <folder of originals>. Where each one came from: assets/history/SOURCES.md
import sys,os
from PIL import Image,ImageOps
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/history')
# name: file, crop as parts of the picture (left, top, right, bottom), black and white cut
P={'drais':('drais',(0,0,1,1),.5),'rover':('rover',(0,0,1,1),.5),'tour':('tour',(0,0,1,1),.5),'abreast':('CHSDM-02C7C8319AFF2-000001',(.025,.03,.975,.955),.5),'steam':('NMAH-MAH-43953A',(.03,.03,.97,.97),.5),'wheel':('SAAM-2026.27.24_1',(.235,.185,.795,.775),.5),'eight':('NASM-SI-98-15440',(0,.12,1,.95),.3)}
for n,(f,c,k) in P.items():
    a=Image.open(os.path.join(sys.argv[1],f+'.jpg')).convert('L');w,h=a.size;a=a.crop((int(c[0]*w),int(c[1]*h),int(c[2]*w),int(c[3]*h)));a.thumbnail((1200,800),Image.LANCZOS);a=ImageOps.autocontrast(a,cutoff=k);a.save(f'{OUT}/{n}.webp',quality=52,method=6);print(n,a.size,os.path.getsize(f'{OUT}/{n}.webp'))
