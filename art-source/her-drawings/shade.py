import numpy as np, cv2
def shade_masks(img, region, kind, sigma=9):
    lab=cv2.cvtColor(img,cv2.COLOR_BGR2LAB).astype(np.float32)
    hsv=cv2.cvtColor(img,cv2.COLOR_BGR2HSV).astype(np.float32)
    m=region.astype(np.uint8)
    core=cv2.erode(m,np.ones((5,5),np.uint8))>0
    if core.sum()<100: return {},None
    def nblur(x,s=sigma):
        w=cv2.GaussianBlur(core.astype(np.float32),(0,0),s)
        return cv2.GaussianBlur(np.where(core,x,0).astype(np.float32),(0,0),s)/np.maximum(w,1e-3)
    L=lab[...,0]; A=lab[...,1]
    if kind=='yellow':
        metric=nblur(L-1.2*A)        # lower = darker / more orange
        d_th,l_th=np.percentile(metric[core],[22,90])
        dark=(metric<d_th)&core; light=(metric>l_th)&core
    else:
        H=hsv[...,0]; Hs=np.where(H>150,H-180,H)
        warm=nblur(Hs); Lb=nblur(L)
        w_th=np.percentile(warm[core],62); l_th=np.percentile(Lb[core],90)
        dark=(warm>w_th)&core; light=(Lb>l_th)&core&~dark
    out={}
    amin=core.sum()*0.04
    for nm,mm in (('dark',dark),('light',light)):
        mm=cv2.morphologyEx(mm.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
        n,l,st,_=cv2.connectedComponentsWithStats(mm)
        keep=np.zeros_like(core)
        for i in range(1,n):
            if st[i][4]>=amin: keep|=l==i
        if keep.any(): out[nm]=keep
    return out,None
