import sys; sys.path.insert(0,'.')
import numpy as np, cv2, json
from common import *
img,hsv=load('front')
S=0.5
img=cv2.resize(img,None,fx=S,fy=S,interpolation=cv2.INTER_AREA); hsv=cv2.cvtColor(img,cv2.COLOR_BGR2HSV)
lab=np.load('out/front_lab.npy'); lab=cv2.resize(lab.astype(np.int32).astype(np.float32),None,fx=S,fy=S,interpolation=cv2.INTER_NEAREST).astype(int)
def fillholes(m):
    m=m.astype(np.uint8); cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
    o=np.zeros_like(m); cv2.drawContours(o,cs,-1,1,-1); return o
ink=inkmask(hsv)
lw=line_width(ink); print('line width',lw)
R={'head':[3],'gillL1':[4],'gillL2':[9],'gillL3':[11],'gillR1':[2],'gillR2':[6],'gillR3':[10],'body':[15],'armL':[17],'armR':[13],'shineL':[8],'shineR':[5]}
reg={k:np.isin(lab,v) for k,v in R.items()}
# silhouette = filled regions + ink, without fuzz
fills=np.zeros_like(ink,bool)
for k,v in reg.items(): fills|=v
sil=(fills|(ink>0)).astype(np.uint8)
sil=cv2.morphologyEx(sil,cv2.MORPH_OPEN,disk(lw*0.45))
sil[:, :]=sil
names=[k for k in R if not k.startswith('shine')]
parts={}
silc=cv2.morphologyEx((fills|(ink>0)).astype(np.uint8),cv2.MORPH_OPEN,disk(lw*0.3))>0
for k in names:
    m=(cv2.dilate(reg[k].astype(np.uint8),disk(lw*0.55))>0)&silc
    m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,disk(lw*0.6))>0
    m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,disk(lw*0.4))>0
    if k.startswith('gill') or k=='body' or k.startswith('arm'):
        hf=fillholes(reg['head'])>0
        ext=(cv2.dilate(reg[k].astype(np.uint8),disk(lw*3))>0)&(cv2.erode(hf.astype(np.uint8),disk(2))>0)
        m|=ext
    parts[k]=m
for k in ['shineL','shineR']:
    parts[k]=cv2.dilate(reg[k].astype(np.uint8),disk(1))>0
# eyes: thick ink blobs inside head
headfill=fillholes(reg['head'])
blobs=cv2.morphologyEx(ink,cv2.MORPH_OPEN,disk(lw*0.9))
n,l,st,_=cv2.connectedComponentsWithStats(blobs)
eyes=[]
for i in range(1,n):
    x,y,w,h,a=st[i]
    if a>400 and headfill[y+h//2,x+w//2]: eyes.append((x,(l==i)))
eyes.sort(key=lambda e:e[0])
for nm,(x,m) in zip(['eyeL','eyeR'],eyes):
    sh=parts['shineL' if nm=='eyeL' else 'shineR']
    m=((ink>0)|sh)&(cv2.dilate(m.astype(np.uint8),disk(lw*1.2))>0)
    m=fillholes(m)>0
    m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,disk(lw*0.55))>0
    m=fillholes(m)>0
    parts[nm]=m
# interior lines (smile, lashes): ink inside head interior, not eyes
inner=cv2.erode(headfill,disk(lw*1.2))>0
eyeall=parts['eyeL']|parts['eyeR']
lines=(ink>0)&inner&~(cv2.dilate(eyeall.astype(np.uint8),disk(2))>0)
np.save('out/front_lines.npy',lines)
np.savez_compressed('out/front_parts.npz',**parts,lw=lw)
# preview
vis=np.full(img.shape,255,np.uint8)
rng=np.random.default_rng(3)
for k,m in parts.items(): vis[m]=(vis[m]*0.3+rng.integers(60,255,3)*0.7).astype(np.uint8)
vis[lines]=(0,0,0)
cv2.imwrite('out/front_parts.png',vis)

# ---------- export ----------
from shade import shade_masks
def hexc(bgr): return '#%02x%02x%02x'%(int(bgr[2]),int(bgr[1]),int(bgr[0]))
headm=parts['head']
ys,xs=np.nonzero(fillholes(reg['head'])>0)
cx,cy=(xs.min()+xs.max())/2,(ys.min()+ys.max())/2
headw=xs.max()-xs.min()
K=116.0/headw
print('head center',cx,cy,'width',headw,'K',K)
f=lambda p:((p[0]-cx)*K,(p[1]-cy)*K)
colors={}
def med(m): return np.median(img[m],axis=0)
yellow=fillholes(reg['head'])>0
colors['body']=hexc(med(reg['head']))
gm=np.zeros_like(yellow)
for k in ['gillL1','gillL2','gillL3','gillR1','gillR2','gillR3']: gm|=reg[k]
H=hsv[...,0].astype(int)
colors['gill']=hexc(med(gm&((H>150)|(H<4))))
colors['gillWarm']=hexc(med(gm&(H>=8)&(H<=20)))
print(colors)
els=[]
order=['gillL3','gillR3','gillL2','gillR2','gillL1','gillR1','armL','armR','body','head','eyeL','eyeR','shineL','shineR']
paint={'head':'body','body':'body','armL':'body','armR':'body','eyeL':'eye','eyeR':'eye','shineL':'shine','shineR':'shine'}
def trc(m,**kw):
    return trace(m,**kw)
for k in order:
    m=parts[k]
    ps=biggest(trc(m,alphamax=1.15,opttol=0.4,turd=30),1)
    p=paint.get(k,'gill')
    els.append(f'<path id="{k}" data-paint="{p}" d="{to_d(ps,f)}"/>')
    # shading
    if k in paint and paint[k]!='body' : continue
    src=reg[k] if k in reg else m
    sm,_=shade_masks(img,src|(m&~(cv2.dilate(src.astype(np.uint8),disk(3))>0)&False),'yellow' if p=='body' else 'pink')
    for nm,mm in sm.items():
        mm=cv2.morphologyEx(mm.astype(np.uint8),cv2.MORPH_OPEN,disk(3))>0
        ps=[q for q in trc(mm,alphamax=1.3,opttol=0.6,turd=60) if abs(area(q))>150]
        if not ps: continue
        els.append(f'<path id="{k}-{nm}" data-paint="{p}-{nm}" data-clip="{k}" d="{to_d(ps,f)}"/>')
# lines: smile + lashes as centerline strokes
from skimage.morphology import skeletonize
lines=np.load('out/front_lines.npy')
n,l,st,_=cv2.connectedComponentsWithStats(lines.astype(np.uint8))
for i in range(1,n):
    x,y,w,h,a=st[i]
    if a<25: continue
    sk=skeletonize(l==i)
    pts=np.column_stack(np.nonzero(sk))[:, ::-1].astype(float)
    if len(pts)<3: continue
    # order points along the longest axis
    ax=0 if w>=h else 1
    pts=pts[np.argsort(pts[:,ax])]
    step=max(1,len(pts)//8); pts=pts[::step]
    q=[f(p) for p in pts]
    d='M'+' L'.join(f'{a:.1f} {b:.1f}' for a,b in q)
    kind='smile' if w>40 else 'lash'
    els.append(f'<path id="{kind}{i}" data-paint="ink-line" data-width="{max(1.0,lw*K*0.8):.2f}" d="{d}"/>')
open('out/front_paths.svg','w').write('\n'.join(els))
import json; json.dump({'colors':colors,'K':K,'lw':lw*K},open('out/front_meta.json','w'))
