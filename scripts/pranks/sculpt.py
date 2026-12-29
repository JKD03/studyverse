"""Rebuild the original skinned GLBs with Python, NumPy and scikit-image.
Run from the project root. All geometry, pigmentation and occlusion are generated here.
"""
from pathlib import Path
import json
import struct
import numpy as np
from numpy import abs, sin, cos, sqrt, exp
from skimage.measure import marching_cubes

# bounds, voxel spacing, head and spine rest transforms
shapes = {
    "cat": ([1.53, -3.75, 1.2, -1.6, 1.5], .046, [0,0,0], [0,-1.52,-.25]),
    "bunny": ([1.5,-3.3,1.2,-1.5,1.57], .044, [0,0,0], [0,-1.51,-.23]),
    "frog": ([1.49,-1.31,1.75,-1,1.44], .036, [0,.511,.169], [0,0,0]),
    "turtle": ([1.14,.23,2.3,-.2,1.96], .03, [0,1.32,.718], [0,.61,.49]),
    "duck": ([3,-.84,1.25,-.8,.8], .038, [.89,.18,0], [0,0,0]),
}

def blend(a,b,k):
    return np.minimum(a,b) - .25*k*np.maximum(0,1-abs(a-b)/k)**2

def ramp(a,b,x):
    p=np.clip((x-a)/(b-a),0,1)
    return p*p*(3-2*p)

def sculpt(kind,x,y,z):
    def mass(dx,dy,dz,w,h,d):
        return min(w,h,d)*(sqrt(((x-dx)/w)**2+((y-dy)/h)**2+((z-dz)/d)**2)-1)
    if kind == "duck":
        torso=mass(-.056,0,0,1.465,.555,.555)
        torso=blend(torso,mass(-1.06,.116,0,.715,.256,.41),.14)
        neck=mass(1.2,.244,0,.742,.311,.308)
        return blend(blend(torso,neck,.23),mass(1.87,.535,0,.473,.433,.427),.19)
    x=abs(x)
    if kind == "turtle":
        neck=mass(0,.958,.621,.446,.679,.394)
        head=mass(0,1.37,.702,.917,.747,.835)
        snout=mass(0,1.16,1.25,.69,.392,.505)
        jaw=mass(0,.995,1.17,.673,.27,.487)
        brow=mass(.46,1.65,1.25,.339,.184,.299)
        return blend(neck,blend(blend(head,brow,.104),blend(snout,jaw,.113),.15),.101)
    if kind == "frog":
        torso=mass(0,-.219,-.022,.882,.826,.821)
        head=mass(0,.547,.113,1.196,.586,.9)
        ridge=mass(.716,.951,.163,.463,.524,.56)
        chin=mass(0,.217,.428,1.081,.346,.699)
        return blend(torso,blend(blend(head,ridge,.168),chin,.192),.297)
    cat=kind=="cat"
    cranium=mass(0,.11,-.031,1.134 if cat else 1.004,.928,.96)
    cheek=mass(.6,-.227,.24,.59 if cat else .526,.511,.625)
    skull=blend(cranium,cheek,.19)
    bridge=mass(0,-.086,.768,.285,.478,.379)
    muzzle=mass(.199,-.329,.961,.324,.256,.297)
    chin=mass(0,-.5,.713,.468,.24,.409)
    jaw=blend(blend(bridge,muzzle,.063),chin,.083)
    skull=blend(skull,jaw,.155)
    # Recessed eye sockets with a rolled brow.
    skull=-blend(-skull,mass(.506,.103,.937,.292,.254,.207),.054)
    neck=mass(0,-.846,-.223,.717,.868,.646)
    chest=mass(0,-1.66,-.311,.913,1.097,.813)
    hips=mass(0,-2.451,-.46,1.093 if cat else .981,1.044 if cat else .631,.92)
    return blend(skull,blend(neck,blend(chest,hips,.31),.18),.126)

def pigments(kind,xyz):
    x,y,z=xyz.T
    def paint(base,top,w):
        return np.asarray(base)+(np.asarray(top)-base)*w[:,None]
    if kind=="duck":
        head=ramp(1.324,1.459,x)
        chest=ramp(.27,.62,x+.24*y)
        c=paint([.76,.718,.66],[.349,.086,.037],chest)
        c=paint(c,[.014,.216,.124],head)
        c=paint(c,[1,.992,.917],ramp(.076,.046,abs(x-1.382+.195*(y-.26))))
        return c*(.949+.032*sin(73*x+7*sin(9*y+7*z)))[:,None],ramp(.78,1.53,x)
    x=abs(x)
    if kind=="frog":
        c=paint([.179,.415,.035],[.472,.724,.102],ramp(.8,.242,y)+.096*sin(x*8))
        spots=sin(23*x+sin(y*9))*sin(y*18+z*5)+.34*cos(44*x+4*y)
        c=paint(c,[.082,.223,.034],ramp(.62,1.12,spots)*.67)
        return paint(c,[.983,.856,.51],ramp(.33,.19,y-.16*x*x)*ramp(-.23,.409,z)),ramp(-.22,.49,y)
    if kind=="turtle":
        c=paint([.27,.315,.088],[.61,.655,.206],ramp(1.96,.944,y))
        c=paint(c,[.989,.771,.367],ramp(1.139,.963,y-.063*x*x)*ramp(1.15,1.44,z))
        return c*.71,ramp(.565,1.141,y)
    cat=kind=="cat"
    c=paint([.786,.324,.079] if cat else [.655,.49,.356],[.945,.684,.398] if cat else [1,.89,.769],ramp(.43,.93,z))
    wobble=.022*cos(31*y+3*z)+.009*sin(47*x)
    if cat:
        stripes=x*(1.32-.58*y)+.041*sin(7*y+4*x)
        crown=ramp(.23+.51*x,.67+.3*x,y)*ramp(.03,.88,cos(21*stripes))
        cheeks=ramp(.531,.101,abs(y+.182))*ramp(.534,.88,x)*ramp(-.14,.779,cos(y*24-6*x))
        c=paint(c,[.198,.044,.015],np.maximum(crown,cheeks)*.94)
    light=ramp(.057,-.044,y+.126+.58*x*x+wobble)*ramp(.57,.88,z)
    bib=ramp(.12,-.11,x-.426+.159*sin(3*y)+wobble)*ramp(-.19,.36,z)*ramp(-.31,-.748,y)
    c=paint(c,[1,.914,.753] if cat else [1,.965,.868],np.maximum(light,bib))
    d=sqrt(((x-.51)/.32)**2+((y-.108)/.279)**2)
    c=paint(c,[.085,.031,.012],ramp(1.188,.825,d)*ramp(.279,.592,z))
    return c,ramp(-1.177,-.6,y-.197*np.maximum(0,.21-z))

def bake(kind):
    (w,y0,y1,z0,z1),step,head,chest=shapes[kind]
    grid=np.ogrid[-w:w:step,y0:y1:step,z0:z1:step]
    volume=sculpt(kind,*grid)
    pts,idx,_,_=marching_cubes(volume,0,spacing=(step,)*3,allow_degenerate=False)
    pts+=np.array([-w,y0,z0])
    f=lambda p: sculpt(kind,*p.T)
    normals=np.stack([f(pts+d)-f(pts-d) for d in np.eye(3)*.007],1)
    normals/=np.linalg.norm(normals,axis=1,keepdims=True)
    a,b,c=pts[idx].transpose(1,0,2)
    if (np.cross(b-a,c-a)*normals[idx[:,0]]).sum()<0:
        idx=idx[:,::-1]
    colors,neck=pigments(kind,pts)
    # Ambient occlusion from signed distance along the surface normal.
    occ=sum(np.maximum(0,1-f(pts+normals*r)/r)*w for r,w in [(.06,.21),(.142,.344),(.36,.38)])
    colors*=np.maximum(.36,1-occ[:,None])
    spine=ramp(-2.88,-1.29,pts[:,1]) if kind in ("cat","bunny") else np.ones(len(pts))
    weights=np.stack([1-spine,spine*(1-neck),neck,neck*0],1)
    u,v,z=pts.T
    uv=np.stack([.5+.411*u+.13*z,.5-.411*v+.179*z],1)
    export(kind,pts,normals,colors,uv,idx,weights,chest,head)

def export(kind,pts,normals,colors,uv,indices,weights,chest,head):
    blob=bytearray()
    views,acc=[],[]
    def buf(values,t,shape,normalized=False):
        arr=np.array(values,dtype={5126:'<f4',5123:'<u2',5121:'u1'}[t])
        n=len(acc)
        views.append(dict(buffer=0,byteOffset=len(blob),byteLength=arr.nbytes))
        info=dict(bufferView=n,componentType=t,count=len(arr),type=shape)
        if normalized: info["normalized"]=True
        if n==0 or shape=="SCALAR" and t==5126:
            info.update(min=arr.min(axis=0).reshape(-1).tolist(),max=arr.max(axis=0).reshape(-1).tolist())
        acc.append(info)
        blob.extend(arr.tobytes())
        blob.extend(bytes(-len(blob)%4))
        return n
    def rgb(a): return (np.clip(a,0,1)*255).round()
    attrs=dict(POSITION=buf(pts,5126,"VEC3"),NORMAL=buf(normals,5126,"VEC3"),
               TEXCOORD_0=buf(uv,5126,"VEC2"),COLOR_0=buf(rgb(np.column_stack((colors,np.ones(len(colors))))),5121,"VEC4",True),
               JOINTS_0=buf(np.tile([0,1,2,0],(len(pts),1)),5121,"VEC4"),
               WEIGHTS_0=buf(rgb(weights),5121,"VEC4",True))
    assert len(pts)<65535
    faces=buf(indices.ravel(),5123,"SCALAR")
    inv=np.tile(np.eye(4),(3,1,1))
    inv[1:,3,:3]=-np.array([chest,head])
    skin=dict(joints=[0,1,2],skeleton=0,inverseBindMatrices=buf(inv,5126,"MAT4"))
    cycle=np.linspace(0,1,13)
    breath=(1-cos(2*np.pi*cycle))*.5
    scales=1+breath[:,None]*[.028,.015,.034]
    anim=dict(name="Breathe",samplers=[dict(input=buf(cycle,5126,"SCALAR"),output=buf(scales,5126,"VEC3"))],
              channels=[dict(sampler=0,target=dict(node=1,path="scale"))])
    nodes=[dict(name="Hips",children=[1]),dict(name="Spine",translation=chest,children=[2]),
           dict(name="Head",translation=(np.array(head)-chest).tolist()),dict(name="Coat",mesh=0,skin=0)]
    gltf=dict(asset=dict(version="2.0"),nodes=nodes,scene=0,scenes=[dict(nodes=[0,3])],skins=[skin],
              meshes=[dict(primitives=[dict(attributes=attrs,indices=faces)])],animations=[anim],
              accessors=acc,bufferViews=views,buffers=[dict(byteLength=len(blob))])
    raw=json.dumps(gltf,separators=(',',':')).encode()
    raw+=b' '*(-len(raw)%4)
    out=struct.pack('<4s4I',b'glTF',2,28+len(raw)+len(blob),len(raw),0x4e4f534a)+raw
    out+=struct.pack('<I4s',len(blob),b'BIN\0')+blob
    Path(f'public/pranks/{kind}.glb').write_bytes(out)
    print(kind,len(pts),len(out))

for name in shapes:
    bake(name)
