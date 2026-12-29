import sys, numpy as np, cv2, json
name=sys.argv[1]
img=cv2.imread(f'photos/{name}.jpg')
hsv=cv2.cvtColor(img,cv2.COLOR_BGR2HSV)
h,s,v=[hsv[...,i].astype(int) for i in range(3)]
ink=(v<95).astype(np.uint8)
ink=cv2.morphologyEx(ink,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
n,lab,st,cen=cv2.connectedComponentsWithStats((1-ink).astype(np.uint8),connectivity=4)
H,W=ink.shape
out=np.full((H,W,3),255,np.uint8)
rng=np.random.default_rng(1)
info=[]
for i in range(1,n):
    x,y,w,hh,a=st[i]
    if a<800: continue
    if x==0 or y==0 or x+w>=W or y+hh>=H: continue
    m=lab==i
    sat=s[m].mean(); hue=np.median(h[m])
    info.append((i,x,y,w,hh,a,round(sat),hue))
    out[m]=rng.integers(0,255,3)
    cv2.putText(out,str(i),(int(cen[i][0]),int(cen[i][1])),0,1.5,(0,0,0),3)
out[ink>0]=(0,0,0)
cv2.imwrite(f'out/{name}_reg.png',cv2.resize(out,None,fx=0.4,fy=0.4))
for r in info: print(r)
np.save(f'out/{name}_lab.npy',lab)
