# Repaints the blue door of the opening in Basque green: hue only, light and grain are kept.
import cv2,glob,sys,numpy as np
def green(f,q=None):
    a=cv2.imread(f);h=cv2.cvtColor(a,cv2.COLOR_BGR2HSV_FULL).astype(np.float32)
    k=np.clip(1-np.abs(h[...,0]-153)/34,0,1);k=np.clip(k*3,0,1)*np.clip(h[...,1]/60,0,1);k=cv2.GaussianBlur(k,(0,0),1.5)
    g=h.copy();g[...,0]=108;g[...,1]=np.clip(g[...,1]*.92,0,255);g=cv2.cvtColor(g.astype(np.uint8),cv2.COLOR_HSV2BGR_FULL)
    o=(a*(1-k[...,None])+g*k[...,None]).clip(0,255).astype(np.uint8);cv2.imwrite(f if q is None else q,o)
for f in glob.glob(sys.argv[1]+'/*.png'):green(f)
green(sys.argv[2],sys.argv[3])
