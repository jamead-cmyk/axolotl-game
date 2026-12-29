import numpy as np, cv2, potrace

def load(name):
    img=cv2.imread(f'photos/{name}.jpg')
    hsv=cv2.cvtColor(img,cv2.COLOR_BGR2HSV)
    return img,hsv

def inkmask(hsv):
    v=hsv[...,2].astype(int)
    ink=(v<95).astype(np.uint8)
    return cv2.morphologyEx(ink,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))

def line_width(ink):
    d=cv2.distanceTransform(ink,cv2.DIST_L2,5)
    # local maxima along strokes
    m=(d==cv2.dilate(d,np.ones((5,5))))&(d>2)
    return float(np.median(d[m])*2)

def disk(r):
    r=max(1,int(round(r)))
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))

def trace(mask, alphamax=1.1, opttol=0.3, turd=20, step=1.0):
    """mask: bool array. returns list of closed paths, each list of cubic segs [(p0,c1,c2,p3)...] in mask coords"""
    bm=potrace.Bitmap(~mask.astype(bool))
    plist=bm.trace(turdsize=turd, turnpolicy=potrace.POTRACE_TURNPOLICY_MINORITY, alphamax=alphamax, opticurve=True, opttolerance=opttol)
    out=[]
    for curve in plist:
        segs=[]
        p=np.array([curve.start_point.x,curve.start_point.y],float)
        for seg in curve.segments:
            if seg.is_corner:
                c=np.array([seg.c.x,seg.c.y],float); e=np.array([seg.end_point.x,seg.end_point.y],float)
                segs.append((p,p+(c-p)/3*2,c,c)); segs.append((c,c,c+(e-c)/3,e))
                # simpler: two lines as cubics
                segs[-2]=(p,p+(c-p)/3,p+(c-p)*2/3,c); segs[-1]=(c,c+(e-c)/3,c+(e-c)*2/3,e)
                p=e
            else:
                c1=np.array([seg.c1.x,seg.c1.y],float); c2=np.array([seg.c2.x,seg.c2.y],float); e=np.array([seg.end_point.x,seg.end_point.y],float)
                segs.append((p,c1,c2,e)); p=e
        out.append(segs)
    return out

def area(segs):
    pts=np.array([s[0] for s in segs]); x,y=pts[:,0],pts[:,1]
    return 0.5*np.sum(x*np.roll(y,-1)-np.roll(x,-1)*y)

def to_d(paths, f, nd=1):
    """f maps point (x,y)->(x,y). returns svg path d with M/C/Z only"""
    parts=[]
    for segs in paths:
        p0=f(segs[0][0]); s=[f'M{p0[0]:.{nd}f} {p0[1]:.{nd}f}']
        for (_,c1,c2,e) in segs:
            a,b,c=f(c1),f(c2),f(e)
            s.append(f'C{a[0]:.{nd}f} {a[1]:.{nd}f} {b[0]:.{nd}f} {b[1]:.{nd}f} {c[0]:.{nd}f} {c[1]:.{nd}f}')
        s.append('Z'); parts.append(''.join(s))
    return ''.join(parts)

def biggest(paths, k=1):
    return sorted(paths,key=lambda s:-abs(area(s)))[:k]

def skeleton_polylines(mask):
    from skimage.morphology import skeletonize
    sk=skeletonize(mask>0)
    ys,xs=np.nonzero(sk)
    return sk
