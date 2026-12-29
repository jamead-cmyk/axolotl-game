import sys; sys.path.insert(0,'.')
import numpy as np, cv2, json
from common import *
from shade import shade_masks
from skimage.morphology import skeletonize
NAME=sys.argv[1] if len(sys.argv)>1 else 'side'
img,hsv=load('side')
S=0.5
img=cv2.resize(img,None,fx=S,fy=S,interpolation=cv2.INTER_AREA); hsv=cv2.cvtColor(img,cv2.COLOR_BGR2HSV)
lab=np.load('out/side_lab.npy'); lab=cv2.resize(lab.astype(np.float32),None,fx=S,fy=S,interpolation=cv2.INTER_NEAREST).astype(int)
def fillholes(m):
    m=m.astype(np.uint8); cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
    o=np.zeros_like(m); cv2.drawContours(o,cs,-1,1,-1); return o
ink=inkmask(hsv)
lw=line_width(ink); print('lw',lw)
R={'head':[44],'body':[102],'tuft1':[47],'tuft2':[50],'tuft3':[54],'gill1':[93],'gill2':[92],'gill3':[84],
   'legF1':[109],'legF2':[123],'legB1':[143],'legB2':[148],'tail':[153,154],'tailBand':[154]}
reg={k:np.isin(lab,v) for k,v in R.items()}
fills=np.zeros(ink.shape,bool)
for v in reg.values(): fills|=v
silc=cv2.morphologyEx((fills|(ink>0)).astype(np.uint8),cv2.MORPH_OPEN,disk(lw*0.3))>0
parts={}
for k in R:
    src=reg[k]
    if k=='tailBand':
        m=(cv2.dilate(src.astype(np.uint8),disk(lw*0.5))>0)
    else:
        m=(cv2.dilate(src.astype(np.uint8),disk(lw*0.55))>0)&silc
    m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,disk(lw*0.6))>0
    m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,disk(lw*0.4))>0
    parts[k]=m
# body extends under head; legs/gills/tail extend under body
hb=fillholes(reg['head'])>0
parts['body']|=(cv2.dilate(reg['body'].astype(np.uint8),disk(lw*4))>0)&(cv2.erode(hb.astype(np.uint8),disk(lw))>0)
bb=fillholes(reg['body'])>0
for k in ['legF1','legF2','legB1','legB2','tail','gill1','gill2','gill3']:
    parts[k]|=(cv2.dilate(reg[k].astype(np.uint8),disk(lw*2.5))>0)&(cv2.erode((bb|hb).astype(np.uint8),disk(lw))>0)
# eye
blobs=cv2.morphologyEx(ink,cv2.MORPH_OPEN,disk(lw*0.9))
n,l,st,_=cv2.connectedComponentsWithStats(blobs)
eye=None
for i in range(1,n):
    x,y,w,h,a=st[i]
    if a>150 and hb[y+h//2,x+w//2]: eye=(l==i)
shine=np.zeros_like(eye)
nn,ll,st2,_=cv2.connectedComponentsWithStats((~(ink>0)).astype(np.uint8)&(cv2.dilate(eye.astype(np.uint8),disk(lw*1.5))))
for i in range(1,nn):
    if st2[i][4]<400 and fillholes(eye|(ll==i))[ll==i].all(): shine|=ll==i
m=((ink>0)|shine)&(cv2.dilate(eye.astype(np.uint8),disk(lw*1.0))>0)
m=fillholes(m)>0; m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,disk(lw*0.5))>0; parts['eye']=fillholes(m)>0
parts['shine']=cv2.dilate(shine.astype(np.uint8),disk(1))>0
inner=cv2.erode(hb.astype(np.uint8),disk(lw*1.3))>0
lines=(ink>0)&inner&~(cv2.dilate(parts['eye'].astype(np.uint8),disk(3))>0)
# axis: principal direction of head+body+tail
core=parts['head']|parts['body']|parts['tail']
ys,xs=np.nonzero(core)
pts=np.column_stack([xs,ys]).astype(float); c=pts.mean(0)
u,sv,vt=np.linalg.svd(pts-c,full_matrices=False); ax=vt[0]
if ax[1]>0: ax=-ax   # point toward the head (up)
ang=np.arctan2(ax[1],ax[0]); print('axis angle deg',np.degrees(ang))
# frame: along = projection on ax (head positive) -> game x ; across = perpendicular, legs side -> game +y
perp=np.array([-ax[1],ax[0]])
# legs are at smaller x (left): make perp point toward legs
legc=np.column_stack(np.nonzero(parts['legF1']))[:, ::-1].mean(0)
if np.dot(legc-c,perp)<0: perp=-perp
along=(pts-c)@ax; snout=along.max(); tip=along.min()
K=246.0/(snout-tip)
print('K',K,'len',snout-tip)
# game frame: snout at x=244, centerline y=64
def f(p):
    d=np.array(p)-c
    return (244+(d@ax-snout)*K, 66+(d@perp)*K)
els=[]
paint={'head':'body','body':'body','tail':'fin','tailBand':'body','eye':'eye','shine':'shine'}
for k in parts:
    p=paint.get(k, 'body' if k.startswith('leg') else 'gill')
    ps=biggest(trace(parts[k],alphamax=1.15,opttol=0.4,turd=20),1)
    els.append(f'<path id="{k}" data-paint="{p}" d="{to_d(ps,f)}"/>')
    if p in ('eye','shine'): continue
    src=reg[k] if k in reg else parts[k]
    if k=='tail': src=reg['tail']&~(cv2.dilate(reg['tailBand'].astype(np.uint8),disk(lw))>0)
    if src.sum()<200: continue
    sm,_=shade_masks(img,src,'yellow' if p in('body','fin') else 'pink')
    for nm,mm in sm.items():
        mm=cv2.morphologyEx(mm.astype(np.uint8),cv2.MORPH_OPEN,disk(2))>0
        ps=[q for q in trace(mm,alphamax=1.3,opttol=0.6,turd=40) if abs(area(q))>100]
        if ps: els.append(f'<path id="{k}-{nm}" data-paint="{p}-{nm}" data-clip="{k}" d="{to_d(ps,f)}"/>')
n,l,st,_=cv2.connectedComponentsWithStats(lines.astype(np.uint8))
for i in range(1,n):
    x,y,w,h,a=st[i]
    if a<25: continue
    sk=skeletonize(l==i); q=np.column_stack(np.nonzero(sk))[:, ::-1].astype(float)
    q=q[np.argsort(q[:,0 if w>=h else 1])]; q=q[::max(1,len(q)//8)]
    q=[f(p) for p in q]
    els.append(f'<path id="mouth{i}" data-paint="ink-line" data-width="{lw*K*0.8:.2f}" d="M'+' L'.join(f'{a:.1f} {b:.1f}' for a,b in q)+'"/>')
open('out/side_paths.svg','w').write('\n'.join(els))
# root points of gills / legs / tail in game frame, for animation pivots
def endpoint(m, toward):
    ys,xs=np.nonzero(m); P=np.array([f((x,y)) for x,y in zip(xs[::7],ys[::7])])
    return P
meta={'K':K,'lw':lw*K}
for k in ['gill1','gill2','gill3','tuft1','tuft2','tuft3','legF1','legF2','legB1','legB2','tail']:
    P=endpoint(reg[k],None); meta[k]={'min':P.min(0).round(1).tolist(),'max':P.max(0).round(1).tolist(),'mean':P.mean(0).round(1).tolist()}
json.dump(meta,open('out/side_meta.json','w'),indent=0)
print(json.dumps(meta))
vis=np.full(img.shape,255,np.uint8); rng=np.random.default_rng(3)
for k,mm in parts.items(): vis[mm]=(vis[mm]*0.3+rng.integers(60,255,3)*0.7).astype(np.uint8)
vis[lines]=0
cv2.imwrite('out/side_parts.png',vis)
