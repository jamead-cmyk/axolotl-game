import sys; sys.path.insert(0,'.')
import numpy as np, cv2, json
from common import *
from shade import shade_masks
img,hsv=load('tails')
S=0.5
img=cv2.resize(img,None,fx=S,fy=S,interpolation=cv2.INTER_AREA); hsv=cv2.cvtColor(img,cv2.COLOR_BGR2HSV)
lab=np.load('out/tails_lab.npy'); lab=cv2.resize(lab.astype(np.float32),None,fx=S,fy=S,interpolation=cv2.INTER_NEAREST).astype(int)
def fillholes(m):
    m=m.astype(np.uint8); cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
    o=np.zeros_like(m); cv2.drawContours(o,cs,-1,1,-1); return o
ink=inkmask(hsv); lw=line_width(ink); print('lw',lw)
sat=hsv[...,1]>60
H,W=ink.shape
# work per tail in its half of the page; the divider line is around y=480 (half scale)
out={}
for name,(y0,y1),band in [('leaf',(60,470),[15]),('wavy',(560,1100),[71])]:
    box=np.zeros_like(ink,bool); box[y0:y1, 80:W-30]=True
    m=((ink>0)|sat)&box
    m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,disk(lw*1.2))
    m=fillholes(m)>0
    m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,disk(lw*0.6))>0
    # keep the biggest blob
    n,l,st,_=cv2.connectedComponentsWithStats(m.astype(np.uint8)); i=1+np.argmax(st[1:,4]); sil=l==i
    sil=cv2.erode(sil.astype(np.uint8),disk(lw*0.45))>0   # outline center
    b=np.isin(lab,band)
    bm=cv2.dilate(b.astype(np.uint8),disk(lw*0.5))>0
    bm=cv2.morphologyEx(bm.astype(np.uint8),cv2.MORPH_CLOSE,disk(lw*0.6))>0
    bm&=sil
    finsrc=sil&~(cv2.dilate(bm.astype(np.uint8),disk(lw))>0)&sat
    out[name]=(sil,bm,finsrc,b)
json_meta={}
els=[]
for name,(sil,bm,finsrc,b) in out.items():
    ys,xs=np.nonzero(sil)
    x0,x1=xs.min(),xs.max()
    # root edge = left end; centerline y = middle of the left quarter
    left=xs<x0+(x1-x0)*0.15
    cy=(ys[left].min()+ys[left].max())/2
    L=x1-x0
    K=100.0/L  # tail units: root at x=0, tip at x=100
    f=lambda p:((p[0]-x0)*K,(p[1]-cy)*K)
    for k,m,p in [(name,sil,'fin'),(name+'Band',bm,'body')]:
        ps=biggest(trace(m,alphamax=1.15,opttol=0.4,turd=30),1)
        els.append(f'<path id="tail-{k}" data-paint="{p}" d="{to_d(ps,f)}"/>')
        src=finsrc if p=='fin' else (b&bm)
        sm,_=shade_masks(img,src,'yellow')
        for nm,mm in sm.items():
            mm=cv2.morphologyEx(mm.astype(np.uint8),cv2.MORPH_OPEN,disk(3))>0
            ps=[q for q in trace(mm,alphamax=1.3,opttol=0.6,turd=60) if abs(area(q))>150]
            if ps: els.append(f'<path id="tail-{k}-{nm}" data-paint="{p}-{nm}" data-clip="tail-{k}" d="{to_d(ps,f)}"/>')
    hs=ys[left]
    json_meta[name]={'rootHalf':float((hs.max()-hs.min())/2*K),'top':float((ys.min()-cy)*K),'bottom':float((ys.max()-cy)*K)}
print(json_meta)
open('out/tails_paths.svg','w').write('\n'.join(els))
