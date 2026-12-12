// Static geometry stays on the GPU. Only pose and camera parameters change per frame.
function frogGPU(gl) {
  const vertexSource=`
    precision highp float;
    attribute vec3 position, normal, pigment;
    attribute vec2 rig;
    uniform vec4 camera, pose, motion, limbs, tumble;
    varying mediump vec3 tint, direction;
    varying mediump float gloss;
    varying mediump vec3 local;
    mat2 rotate2(float angle){
      float c=cos(angle),s=sin(angle);
      return mat2(c,s,-s,c);
    }
    void main(){
      vec3 p=position, n=normal;
      float kind=rig.y, jump=camera.z;
      local=position;
      gloss=0.;
      if(kind<3.5){
        if(kind>0.5 && kind<2.5){
          p.y=3.796+(p.y-3.796)*pose.x;
          if(kind>1.5) p.x+=motion.y*.009;
          gloss=kind>1.5?1.:.32;
        }
        if(rig.x>0.){
          float side=sign(p.x);
          float reach=side<0.?limbs.x:limbs.y;
          float bend=side*clamp(.08+pose.w*.62+jump*.73+
            (side<0.?pose.z:0.)+.62*reach,.06,2.65);
          float shoulderWeight=1.-smoothstep(1.98,2.45,p.y);
          float angle=bend*clamp((2.45-p.y)/.74,0.,1.);
          vec2 offset=vec2(p.x-side*1.033,min(0.,p.y-1.71));
          p.xy=vec2(side*1.033,2.45)+rotate2(angle)*offset+
            (.74/bend)*vec2(1.-cos(angle),-sin(angle));
          n.xy=rotate2(angle)*n.xy;
          mat2 shoulder=rotate2(side*.62*max(reach,0.)*shoulderWeight);
          vec2 pivot=vec2(side*.99,2.34);
          p.xy=pivot+shoulder*(p.xy-pivot);
          n.xy=shoulder*n.xy;
          p.z+=rig.x*.13;
        }else if(p.y<1.1){
          float side=sign(p.x);
          vec2 hip=vec2(side*.42,1.1);
          float kick=side<0.?limbs.z:tumble.x;
          float angle=clamp(side*kick+.36*jump+.17*abs(limbs.w),-.23,1.37);
          mat2 knee=rotate2(side*angle*(1.-smoothstep(.55,1.1,p.y)));
          p.xy=hip+knee*(p.xy-hip);
          n.xy=knee*n.xy;
        }
        mat2 head=rotate2(pose.y*smoothstep(2.88,3.46,p.y));
        p.xy=head*(p.xy-vec2(0.,3.14))+vec2(0.,3.14);
        n.xy=head*n.xy;
      }else if(kind>4.5){
        float track=kind-5.;
        float a=motion.x*mix(.67,-.84,track)+rig.x+track*1.18;
        p+=vec3(1.88*cos(a),2.02+(.51-track*.34)*cos(a)+(.39-track*.71)*sin(a),1.52*sin(a));
        gloss=.52;
      }
      mat2 yaw=rotate2(-camera.x), roll=rotate2(camera.y);
      p.xz=yaw*p.xz; n.xz=yaw*n.xz;
      p.y=(p.y-2.06)*camera.w;
      p.xy=roll*p.xy; n.xy=roll*n.xy;
      if(kind<3.5){
        p.xy=rotate2(motion.z+motion.w)*p.xy+vec2(-.22*motion.z,.22*limbs.w+.20*tumble.y);
        n.xy=rotate2(motion.z+motion.w)*n.xy;
        p.xy*=1.-.054*abs(motion.z)-.055*abs(limbs.w)-.095*tumble.y;
      }
      p.y+=.32*jump-.04-.075*p.z;
      gl_Position=vec4(p.xy*(.408-.046*jump)-vec2(0.,.02),-.38*p.z,1.);
      // Keep both orbital paths and their satellites behind the silhouette.
      if(kind>3.5) gl_Position.z=.81-.07*p.z;
      direction=n;
      tint=pigment;
    }`
  const fragmentSource=`
    precision mediump float;
    varying mediump vec3 tint, direction;
    varying mediump float gloss;
    varying mediump vec3 local;
    void main(){
      vec3 n=normalize(direction);
      if(n.z<0.) n=-n;
      float diffuse=clamp(.51+.48*dot(n,vec3(-.42,.77,.48)),0.,1.);
      float edge=pow(1.-clamp(n.z,0.,1.),3.);
      vec3 base=tint*(vec3(.72,.58,.55)+vec3(.32,.46,.54)*diffuse);
      vec3 rim=vec3(1.,.88,.58)*edge*.145*(1.-gloss);
      float spec=max(0.,dot(n,normalize(vec3(-.36,.46,1.))));
      vec3 sheen=vec3(1.,.97,.86)*(.059*pow(spec,8.)+gloss*.82*pow(spec,84.));
      // Paint directly in rest coordinates so the smile follows the skin.
      float u=local.x/.156;
      float d=abs(local.y-3.591-.010*u*u);
      float lip=(1.-smoothstep(.005,.011,d+.006*u*u))*
        (1.-smoothstep(.89,1.,abs(u)))*step(.43,local.z);
      gl_FragColor=vec4(mix(base+rim+sheen,vec3(.235,.132,.064),lip),1.);
    }`
  const program=gl.createProgram()
  for(const [type,source] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)

  const {count,data}=window.milkMesh
  const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
  const source=new DataView(bytes.buffer)
  const vertices=[],indices=Array.from(new Uint16Array(bytes.buffer,count*14))
  for(let i=0;i<count;i++){
    const q=i*14
    for(let j=0;j<6;j+=2)vertices.push(source.getInt16(q+j,true)/7600)
    for(let j=6;j<9;j++)vertices.push(source.getInt8(q+j)/127)
    for(let j=9;j<13;j++)vertices.push(bytes[q+j]/255)
    vertices.push(bytes[q+13])
  }
  const {sin,cos,PI}=Math
  function surface(rows,cols,point,color,kind,phase=0){
    for(let j=0;j<=rows;j++)for(let i=0;i<cols;i++){
      const k=vertices.length/11
      vertices.push(...point(j/rows,i*2*PI/cols),...color,phase,kind)
      if(j){
        const next=i===cols-1?k+1-cols:k+1
        indices.push(k-cols,next-cols,k,k,next-cols,next)
      }
    }
  }
  for(const side of [-1,1]){
    surface(22,36,(t,p)=>{
      const a=cos(p)*sin(t*PI),b=cos(t*PI),c=sin(p)*sin(t*PI)
      return [.241*side+.061*a,3.791+.069*b,.451+.032*c-.018*side*a,a,b,c]
    },[.027,.047,.035],2)
  }
  for(let i=0;i<2;i++){
    surface(180,10,(t,p)=>{
      const a=t*2*PI,c=cos(a),s=sin(a),r=.0085
      return [(1.88+r*cos(p))*c,2.02+(.51-i*.34)*c+(.39-i*.71)*s+r*sin(p),
        (1.52+r*cos(p))*s,c*cos(p),sin(p),s*cos(p)]
    },[.13,.405,.295],4)
    for(let j=0;j<2;j++){
      surface(18,28,(t,p)=>{
        const a=cos(p)*sin(t*PI),b=cos(t*PI),c=sin(p)*sin(t*PI),r=j?.052:.098
        return [a*r,b*r,c*r,a,b,c]
      },i?[1,.74,.094]:[.51,.71,.48],5+i,j*PI)
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW)
  for(const [name,size,offset] of [['position',3,0],['normal',3,3],['pigment',3,6],['rig',2,9]]){
    const loc=gl.getAttribLocation(program,name)
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc,size,gl.FLOAT,false,44,offset*4)
  }
  gl.enable(gl.DEPTH_TEST)
  const [camera,pose,motion,limbs,tumble]=['camera','pose','motion','limbs','tumble'].map(key=>gl.getUniformLocation(program,key))
  const indexCount=indices.length
  const smooth=v=>{const x=Math.max(0,Math.min(1,v));return x*x*(3-2*x)}
  return (size,t,turn,tilt,jump,look,wave,think,cross,[body,head,left,right,legs,lift,other=legs,angle=0,air=0]=[0,0,0,0,0,0])=>{
    if(gl.canvas.width!==size){
      gl.canvas.width=gl.canvas.height=size
      gl.viewport(0,0,size,size)
    }
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.uniform4f(camera,turn,tilt,jump,1+.009*sin(t*2)-.045*jump)
    gl.uniform4f(pose,1-.95*smooth((sin(t*1.36)-.995)/.005),
      .024*sin(t*1.26)+think*.25-cross*.115-.07*look+head,
      wave*smooth((sin(t*1.18)+.12)*2.6)*(1.94+.21*sin(t*6)),cross)
    gl.uniform4f(motion,t,look,body,angle)
    gl.uniform4f(tumble,other,air,0,0)
    gl.uniform4f(limbs,left,right,legs,lift)
    gl.drawElements(gl.TRIANGLES,indexCount,gl.UNSIGNED_SHORT,0)
  }
}

// Orthographic renderer for the adapted milk frog mesh and particle orbits.
function milkFrog(canvas) {
  const ctx = canvas.getContext('2d')
  const {sin, cos, sqrt, PI, min, max, floor} = Math
  const tau = PI*2
  const mix = (a,b,t) => a+(b-a)*t
  const clamp = x => min(1,max(0,x))
  const smooth = x => clamp(x)**2*(3-2*clamp(x))
  let n, frame, depth, pixels, scale, yaw, roll, lift, squash

  function triangle(a,b,c) {
    const dx=b[0]-a[0], dy=b[1]-a[1], ex=c[0]-a[0], ey=c[1]-a[1]
    const det=dx*ey-ex*dy
    if(Math.abs(det)<.001) return
    const left=max(0,Math.ceil(min(a[0],b[0],c[0])))
    const right=min(n-1,floor(max(a[0],b[0],c[0])))
    const end=min(n-1,floor(max(a[1],b[1],c[1])))
    for(let y=max(0,Math.ceil(min(a[1],b[1],c[1])));y<=end;y++){
      let u=((left-a[0])*ey-(y-a[1])*ex)/det
      let v=((y-a[1])*dx-(left-a[0])*dy)/det
      for(let x=left,k=y*n+x;x<=right;x++,k++,u+=ey/det,v-=dy/det){
        const w=1-u-v
        if(u<-.00001||v<-.00001||w<-.00001)continue
        const z=w*a[2]+u*b[2]+v*c[2]
        if(z<=depth[k])continue
        depth[k]=z
        const i=k*4
        pixels[i]=w*a[3]+u*b[3]+v*c[3]
        pixels[i+1]=w*a[4]+u*b[4]+v*c[4]
        pixels[i+2]=w*a[5]+u*b[5]+v*c[5]
        if(a.length===8&&b.length===8&&c.length===8){
          const mx=(w*a[6]+u*b[6]+v*c[6])/.156
          const dy=Math.abs(w*a[7]+u*b[7]+v*c[7]-3.591-.010*mx*mx)
          if(Math.abs(mx)<1&&dy<.009-.006*mx*mx){
            pixels[i]=60;pixels[i+1]=34;pixels[i+2]=16
          }
        }
        pixels[i+3]=255
      }
    }
  }

  function vertex(x,y,z,nx,ny,nz,color,shade=1) {
    const s=sin(yaw), c=cos(yaw), r=sin(roll), q=cos(roll)
    const X=c*x+s*z, Y=(y-2.06)*squash, Z=c*z-s*x
    const A=c*nx+s*nz, B=q*ny+r*A, C=c*nz-s*nx
    const light=clamp(.51+.48*(.48*C+.77*B-.42*(q*A-r*ny)))
    const rim=(1-Math.abs(C))**3*.18
    const glow=light**4*18+rim*42
    return [n/2+scale*(q*X-r*Y), n*.51-scale*(q*Y+r*X-lift-.075*Z), Z,
      (color[0]*(.72+.32*light+rim)+glow*.52)*shade,
      (color[1]*(.58+.46*light+rim)+glow*.75)*shade,
      (color[2]*(.55+.54*light+rim)+glow)*shade]
  }

  function surface(rows,cols,point) {
    let last
    for(let j=0;j<=rows;j++){
      const ring=[]
      for(let i=0;i<cols;i++) ring.push(point(j/rows, i*tau/cols))
      if(last) for(let i=0;i<cols;i++){
        const k=(i+1)%cols
        triangle(last[i],last[k],ring[i])
        triangle(ring[i],last[k],ring[k])
      }
      last=ring
    }
  }
  function ball(x,y,z,w,h,d,color,angle=0){
    const a=cos(angle), b=sin(angle)
    surface(n<260?8:12,n<260?12:20,(t,p)=>{
      const u=cos(p)*sin(t*PI),v=cos(t*PI),l=sin(p)*sin(t*PI)
      return vertex(x+a*u*w-b*v*h,y+b*u*w+a*v*h,z+l*d,a*u-b*v,b*u+a*v,l,color)
    })
  }

  // Cubic splines carry the centre, radius and colour along each limb.
  function sample(path,t) {
    const f=clamp(t)*(path.length-1), i=min(path.length-2,floor(f)), u=f-i
    const a=path[max(0,i-1)],b=path[i],c=path[i+1],d=path[min(i+2,path.length-1)]
    return b.map((x,k)=>x+.5*u*(c[k]-a[k]+u*(2*a[k]-5*x+4*c[k]-d[k]+u*(3*(x-c[k])+d[k]-a[k]))))
  }
  function tube(path,color,steps=22,sides=16){
    let ax=0,ay=0,az=1
    const rings=[]
    for(let i=0;i<=steps;i++){
      const t=i/steps, a=sample(path,t-.001), b=sample(path,t+.001)
      const [x,y,z,w]=sample(path,t)
      const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
      const len=Math.hypot(dx,dy,dz)||1
      if(Math.abs((dx*ax+dy*ay+dz*az)/len)>.999){ax=1;ay=az=0}
      let bx=dy*az-dz*ay,by=dz*ax-dx*az,bz=dx*ay-dy*ax
      const norm=Math.hypot(bx,by,bz)||1
      bx/=norm;by/=norm;bz/=norm
      ax=(by*dz-bz*dy)/len;ay=(bz*dx-bx*dz)/len;az=(bx*dy-by*dx)/len
      const col=typeof color==='function'?color(t):color
      rings.push([x,y,z,w,ax,ay,az,bx,by,bz,col])
    }
    surface(steps,sides,(t,p)=>{
      const [x,y,z,w,a,b,c,d,e,f,col]=rings[Math.round(t*steps)]
      const u=a*cos(p)+d*sin(p),v=b*cos(p)+e*sin(p),l=c*cos(p)+f*sin(p)
      return vertex(x+w*u,y+w*v,z+w*l,u,v,l,col)
    })
  }

  // Packed GLB adaptation: XYZ (i16), normal (i8), baked RGB, arm weight, eye mask.
  const {count,data}=window.milkMesh
  const bytes=Uint8Array.from(atob(data),ch=>ch.charCodeAt(0))
  const view=new DataView(bytes.buffer)
  const mesh=Array.from({length:count},(_,i)=>{
    const q=i*14
    const pos=j=>view.getInt16(q+j,true)/7600
    const normal=j=>view.getInt8(q+j)/127
    const y=pos(2)
    return {x:pos(0),y,z:pos(4),a:normal(6),b:normal(7),c:normal(8),
      color:bytes.subarray(q+9,q+12),arm:bytes[q+12]/255,eye:bytes[q+13],
      head:smooth((y-2.88)/.58)}
  })
  const faces=new Uint16Array(bytes.buffer,count*14)
  const points=new Array(count)
  let headTilt=0
  function head(x,y,z,a,b,c,color,weight=1){
    const angle=headTilt*weight, s=sin(angle), q=cos(angle)
    return vertex(q*x-s*(y-3.14),3.14+s*x+q*(y-3.14),z,q*a-s*b,s*a+q*b,c,color)
  }
  function character(t,look,wave,think,cross,jump,doll){
    headTilt=doll[1]+.024*sin(t*1.26)+think*.25-cross*.115-.07*look
    const blink=1-.95*smooth((sin(t*1.36)-.995)/.005)
    const greeting=wave*smooth((sin(t*1.18)+.12)*2.6)
    for(let i=0;i<count;i++){
      let {x,y,z,a,b,c,color,arm,eye,head:weight}=mesh[i]
      if(eye)y=3.796+(y-3.796)*blink
      if(arm){
        const sign=Math.sign(x)
        const bend=sign*max(.06,doll[sign<0?2:3]+.08+cross*.62+jump*.73+
          (sign<0?greeting*(1.94+.21*sin(t*6)):0))
        // Integrate the bending angle along a circular arc to preserve arm volume.
        const length=.74, u=clamp((2.45-y)/length), angle=bend*u
        const s=sin(angle),q=cos(angle),dx=x-sign*1.033,dy=min(0,y-2.45+length)
        const radius=length/(bend||1e-9)
        x=sign*1.033+q*dx-s*dy+radius*(1-q)
        y=2.45+s*dx+q*dy-(bend?radius*s:length*u)
        z+=arm*.13
        const na=q*a-s*b
        b=s*a+q*b;a=na
      }else if(y<1.1){
        const side=Math.sign(x),hip=side*.42
        const kick=side<0?doll[4]:doll[6]||0
        const angle=side*max(-.23,min(1.37,side*kick+.36*jump))*(1-smooth((y-.55)/.55))
        const dx=x-hip,dy=y-1.1
        x=hip+dx*cos(angle)-dy*sin(angle)
        y=1.1+dx*sin(angle)+dy*cos(angle)
      }
      const mouth=y>3.47&&y<3.72&&z>.38&&Math.abs(x)<.3
      points[i]=weight?head(x,y,z,a,b,c,color,weight):vertex(x,y,z,a,b,c,color)
      if(mouth)points[i].push(x,y)
    }
    for(let i=0;i<faces.length;i+=3)triangle(points[faces[i]],points[faces[i+1]],points[faces[i+2]])
    // Keep the gaze almost stationary. Only a tiny response to pointer movement.
    for(const sign of [-1,1]){
      const x=.241*sign+.009*look
      surface(14,24,(t,p)=>{
        const a=cos(p)*sin(t*PI),b=cos(t*PI),c=sin(p)*sin(t*PI)
        return head(x+.061*a,3.796+blink*(.069*b-.005),.451+.032*c-.018*sign*a,a,b,c,[7,12,9])
      })
    }
  }
  function orbit(t,i){
    const path=[]
    const point=p=>[1.88*cos(p),2.02+(.51-i*.34)*cos(p)+(.39-i*.71)*sin(p),1.52*sin(p),.0075]
    for(let j=0;j<=40;j++)path.push(point(tau*j/40))
    tube(path,[34,103,75],120,6)
    for(let j=0;j<2;j++){
      const [x,y,z]=point(t*(i?-.84:.67)+PI*j+i*1.18)
      const r=j?.052:.098
      ball(x,y,z,r,r,r,i?[255,189,24]:[130,181,122])
    }
  }
  return function render(size,t,turn,tilt,jump,look,wave,think,cross,doll=[0,0,0,0,0,0]){
    if(n!==size){
      n=canvas.width=canvas.height=size
      frame=ctx.createImageData(n,n);pixels=frame.data;depth=new Float32Array(n*n)
    }
    pixels.fill(0);depth.fill(-Infinity)
    yaw=turn;roll=tilt;lift=.04-.32*jump;squash=1+.009*sin(t*2)-.045*jump
    scale=n*(.204-.023*jump)
    orbit(t,0);orbit(t,1)
    depth.fill(-Infinity)
    roll+=doll[0]+(doll[7]||0);lift-=.16*doll[5]+.2*(doll[8]||0)
    scale*=1-.12*(doll[8]||0)
    character(t,look,wave,think,cross,jump,doll)
    ctx.putImageData(frame,0,0)
    ctx.save()
    ctx.globalCompositeOperation='destination-over'
    ctx.translate(n*.5,n*.948);ctx.scale(n*.275,n*.032)
    const shadow=ctx.createRadialGradient(0,0,0,0,0,1)
    shadow.addColorStop(0,'rgba(91,58,10,'+(.27-.2*jump)+')')
    shadow.addColorStop(1,'rgba(91,58,10,0)')
    ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);ctx.restore()
  }
}

// Shade a tapered ellipsoid once, then share the texture across the whole flock.
function eggTexture(size){
  const pixels=new Uint8ClampedArray(size*size*4)
  const {sqrt,abs,hypot,max,min}=Math
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=(i+.5)*2/size-1,y=1-(j+.5)*2/size
    const w=.84-.17*y,z2=1-y*y-x*x/(w*w)
    if(z2<0)continue
    let z=sqrt(z2),nx=x/(w*w),ny=y+.17*x*x/(w*w*w)
    let r=255,g=202,b=76,shine=1
    const u=(abs(x)-.27)/.105,v=(y-.55)/.115
    if(u*u+v*v<1){
      nx=u*Math.sign(x);ny=v;z=sqrt(1-u*u-v*v)
      r=141;g=175;b=78
      if(hypot(u+.09,v+.06)<.56){
        r=8;g=17;b=13;shine=9
        nx=(u+.09)*1.78*Math.sign(x);ny=(v+.06)*1.78
        z=sqrt(max(0,1-nx*nx-ny*ny))
      }
    }else if(abs(x)<.18&&abs(y-.377-.74*x*x)<.012*(1-(x/.18)**2)){
      r=72;g=35;b=13;shine=0
    }
    const len=hypot(nx,ny,z)
    const light=max(0,min(1,.52+.48*(-.44*nx+.71*ny+.55*z)/len))
    const spec=shine*22*max(0,(-.32*nx+.48*ny+.817*z)/len)**(shine>1?22:5)
    const k=(j*size+i)*4
    pixels[k]=r*(.68+.36*light)+spec
    pixels[k+1]=g*(.53+.52*light)+spec
    pixels[k+2]=b*(.38+.69*light)+spec
    pixels[k+3]=255
  }
  return pixels
}

function eggStorm(){
  const {random,min,max,abs,PI,sin,cos,hypot}=Math
  const canvas=document.createElement('canvas'),sprite=document.createElement('canvas')
  canvas.setAttribute('aria-hidden','true')
  canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:6'
  const ctx=canvas.getContext('2d')
  sprite.width=sprite.height=224
  sprite.getContext('2d').putImageData(new ImageData(eggTexture(224),224),0,0)
  const eggs=[],pops=[]
  let width,height,ratio,budget=0,last=-Infinity,previous=0
  function resize(){
    width=innerWidth;height=innerHeight
    ratio=min(2,devicePixelRatio,Math.sqrt(3600000/(width*height)))
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio)
    ctx.setTransform(ratio,0,0,ratio,0,0)
  }
  function spawn(delta){
    const now=performance.now()
    if(!canvas.isConnected){resize();document.body.append(canvas);previous=now}
    const small=width<700
    const cap=small?14:30
    if(now-last>380)budget=small?3:5
    budget+=min(abs(delta),height)/(small?45:30)
    last=now
    const count=min(cap-eggs.length,Math.floor(budget))
    budget%=1
    for(let i=0;i<count;i++){
      const r=(small?15:21)*(1+random()*.93)
      const side=random()<.5?-1:1
      const speed=min(width*1.12,1220)*(.58+random()*.56)
      const x=r+random()*(width-2*r)
      const y=delta>0?height-r:r
      eggs.push({x,y,r,vx:side*speed,vy:-Math.sign(delta)*height*(.98+random()*.85),
        angle:random()-.5,spin:side*(2+random()*6),age:0,life:1.45+random()*1.17,squash:0})
    }
  }
  function step(dt){
    for(const e of eggs){
      e.age+=dt;e.vy+=height*1.36*dt
      e.x+=e.vx*dt;e.y+=e.vy*dt;e.angle+=e.spin*dt
      e.squash*=Math.exp(-14*dt)
      const r=e.r*.94
      if(e.x<r||e.x>width-r){
        e.x=max(r,min(width-r,e.x))
        e.vx=(e.x===r?1:-1)*abs(e.vx)*.97
        e.spin=-e.spin;e.squash=.22
      }
      if(e.y<r||e.y>height-r){
        e.y=max(r,min(height-r,e.y))
        e.vy=(e.y===r?1:-1)*max(height*.84,abs(e.vy)*.9)
        e.spin=e.vx/105;e.squash=.24
      }
    }
    // Resolve overlap and exchange momentum along the collision normal.
    for(let i=0;i<eggs.length;i++)for(let j=0;j<i;j++){
      const a=eggs[i],b=eggs[j],dx=b.x-a.x,dy=b.y-a.y
      const gap=(a.r+b.r)*.89
      if(dx*dx+dy*dy>=gap*gap)continue
      const d=hypot(dx,dy),nx=d?dx/d:1,ny=d?dy/d:0
      const push=(gap-d)*.5
      a.x-=push*nx;a.y-=push*ny;b.x+=push*nx;b.y+=push*ny
      const impact=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny
      if(impact<=0)continue
      const impulse=1.94*impact/(a.r*a.r+b.r*b.r)
      const va=impulse*b.r*b.r,vb=impulse*a.r*a.r
      a.vx-=va*nx;a.vy-=va*ny;b.vx+=vb*nx;b.vy+=vb*ny
      a.squash=b.squash=.16
      const spin=a.spin;a.spin=-b.spin;b.spin=-spin
    }
  }
  function paint(now){
    if(!canvas.isConnected)return
    if(width!==innerWidth||height!==innerHeight)resize()
    const dt=max(0,min(.08,(now-previous)/1000))
    previous=now
    const steps=Math.ceil(dt*120)
    for(let i=0;i<steps;i++)step(dt/steps)
    ctx.clearRect(0,0,width,height)
    for(let i=eggs.length-1;i>=0;i--){
      const e=eggs[i],left=e.life-e.age
      if(left<=0){
        pops.push({x:e.x,y:e.y,r:e.r,angle:e.angle,age:0})
        eggs.splice(i,1);continue
      }
      const r=e.r*min(1,e.age*10)*(1+.24*max(0,1-left*9))
      ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.angle)
      ctx.scale(1+e.squash,1-e.squash)
      ctx.drawImage(sprite,-r,-r,2*r,2*r)
      ctx.restore()
    }
    for(let i=pops.length-1;i>=0;i--){
      const p=pops[i],t=(p.age+=dt)/.44
      if(t>=1){pops.splice(i,1);continue}
      ctx.save();ctx.translate(p.x,p.y)
      ctx.globalAlpha=1-t
      ctx.strokeStyle='#f9b636';ctx.lineWidth=3*(1-t)
      ctx.beginPath();ctx.arc(0,0,p.r*(.85+1.55*t),0,2*PI);ctx.stroke()
      for(let j=0;j<16;j++){
        const angle=p.angle+j*PI/8
        const d=p.r*(.6+(1-(1-t)**3)*(1.4+j%3*.83))
        const r=p.r*(1-t)*.21
        ctx.fillStyle=['#ffb520','#ffe279','#85ad62','#ffcd39'][j%4]
        ctx.beginPath()
        const x=d*cos(angle),y=d*sin(angle)+t*t*32
        if(j%2)ctx.arc(x,y,r*.72,0,2*PI)
        else for(let k=0;k<8;k++){
          const a=k*PI/4+t*2,s=k%2?r*.4:r*1.6
          ctx.lineTo(x+s*cos(a),y+s*sin(a))
        }
        ctx.fill()
      }
      ctx.restore()
    }
    if(!eggs.length&&!pops.length)clear()
  }
  function clear(){
    eggs.length=pops.length=0;last=-Infinity;budget=0
    canvas.remove()
  }
  return {spawn,paint,clear}
}

// Theme controls
{
  const mode=document.querySelector('#mode')
  const lab=document.querySelector('#lab')
  const frog=document.querySelector('#frog')
  let draw,storm,lastScroll=0
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const mobile=matchMedia('(max-width:760px)')
  const sections=Array.from(document.querySelectorAll('section'))
  const {min,max,sin,cos,PI}=Math
  const clamp=x=>max(0,min(1,x))
  const smooth=x=>clamp(x)**2*(3-2*clamp(x))
  const mix=(a,b,x)=>a+(b-a)*x
  let active=false, ticket=0, previous=0, start=0, flip=-3000, look=0, target=0
  let dirty=true, layout, stage=0

  let accelerated=false
  function setupRenderer(){
    const canvas=frog.querySelector('canvas')
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true})
    if(gl){
      try{
        draw=frogGPU(gl)
        accelerated=true
        frog.classList.add('gpu')
        canvas.addEventListener('webglcontextlost',event=>{
          event.preventDefault()
          cancelAnimationFrame(ticket);ticket=0
        },{once:true})
        canvas.addEventListener('webglcontextrestored',setupRenderer,{once:true})
        dirty=true;request()
        return
      }catch(error){
        console.warn('Naiwa GPU initialization failed',error)
        canvas.replaceWith(canvas.cloneNode(false))
      }
    }
    accelerated=false
    frog.classList.remove('gpu')
    draw=milkFrog(frog.querySelector('canvas'))
    dirty=true;request()
  }

  // Exact critically damped response, independent of display refresh rate.
  const springs=Array.from({length:5},()=>({value:0,velocity:0}))
  function follow(index,goal,dt,rate,reset){
    const state=springs[index]
    const delta=state.value-goal
    const decay=Math.exp(-rate*dt)
    const step=(state.velocity+rate*delta)*dt
    state.value=goal+(delta+step)*decay
    state.velocity=(state.velocity-rate*step)*decay
    if(reset||(Math.abs(state.value-goal)<.0001&&Math.abs(state.velocity)<.002)){
      state.value=goal;state.velocity=0
    }
    return state.value
  }

  // Coupled angular springs. Body acceleration drives the heavier head and loose limbs.
  const joints=Array.from({length:7},()=>({angle:0,speed:0}))
  let toss=null
  let grab=null, dragged=false, lastSpin=0, lastHop=0
  function release(){
    if(!grab)return
    const {id}=grab
    grab=null
    frog.classList.remove('held')
    if(frog.hasPointerCapture(id))frog.releasePointerCapture(id)
  }
  frog.onpointerdown=e=>{
    if(!active||reduced.matches||!e.isPrimary||e.button!==0)return
    const box=frog.getBoundingClientRect()
    dragged=false
    grab={time:e.timeStamp??performance.now(),lastX:0,lastY:0,path:0,id:e.pointerId,x:e.clientX,y:e.clientY,width:box.width,lean:0,lift:0}
    frog.setPointerCapture(e.pointerId)
  }
  frog.onpointermove=e=>{
    if(!grab||e.pointerId!==grab.id)return
    const dx=e.clientX-grab.x,dy=e.clientY-grab.y
    if(!dragged&&Math.hypot(dx,dy)<5)return
    dragged=true
    frog.classList.add('held')
    const now=e.timeStamp??performance.now()
    const vx=dx-grab.lastX,vy=dy-grab.lastY
    const distance=Math.hypot(vx,vy)/grab.width
    const speed=distance*1000/max(6,now-grab.time)
    grab.time=now;grab.lastX=dx;grab.lastY=dy
    grab.lean=-1.33*Math.tanh(5*dx/grab.width)
    grab.lift=.92*Math.tanh(-5*dy/grab.width)
    // Measure a fast stroke in canvas widths, independent of pointer event frequency.
    grab.path=speed>1.15?grab.path+distance:0
    if(!toss&&grab.path>.155){
      const direction=Math.sign(Math.abs(vx)>=Math.abs(vy)?-vx:vy)||1
      toss={age:0,direction,duration:max(.52,.91-.065*speed)}
      grab.path=0
      joints[2].speed+=15+direction*6
      joints[3].speed+=15-direction*6
      joints[4].speed-=13-direction*5
      joints[6].speed+=13+direction*5
    }
  }
  frog.onpointerup=frog.onpointercancel=frog.onlostpointercapture=e=>{
    if(e.pointerId===grab?.id)release()
  }
  window.addEventListener('blur',release)

  function simulate(dt,spin,hop,reset){
    const [body,head,left,right,legs,lift,other]=joints
    if(reset){
      for(const j of joints)j.angle=j.speed=0
      lastSpin=spin;lastHop=hop
      toss=null
    }
    const limit=(x,m)=>max(-m,min(m,x))
    const twist=limit((spin-lastSpin)/max(.001,dt),16)
    const bounce=limit((hop-lastHop)/max(.001,dt),6)
    lastSpin=spin;lastHop=hop
    let angle=0,air=0
    if(toss){
      toss.age+=dt
      const progress=clamp(toss.age/toss.duration)
      angle=toss.direction*2*PI*smooth(progress)
      air=sin(progress*PI)
      if(progress===1)toss=null
    }
    const steps=Math.max(1,Math.ceil(dt*120)),h=dt/steps
    function integrate(j,goal,k,d,bound){
      j.speed+=(k*(goal-j.angle)-d*j.speed)*h
      j.angle+=j.speed*h
      if(Math.abs(j.angle)>bound){
        j.angle=limit(j.angle,bound)
        j.speed*=-.26
      }
    }
    for(let i=0;i<steps;i++){
      integrate(body,grab?.lean??-.014*twist,grab?255:94,grab?16:5.6,1.52)
      integrate(lift,grab?.lift??0,144,7,1.03)
      const swing=body.speed+.36*twist
      integrate(head,-.41*body.angle-.062*swing,106,6,.49)
      const flail=.06*Math.abs(bounce+lift.speed)+.48*Math.abs(body.angle)+.038*Math.abs(twist)
      // Stagger the arms and legs through the turn, then let the springs settle.
      const kick=air*sin(2*angle)
      integrate(left,flail+.16*swing+1.46*air+kick,105,5,2.13)
      integrate(right,flail-.16*swing+1.46*air-kick,83,4.7,2.13)
      const split=.52*flail+.95*air
      const trail=-.61*body.angle-.088*swing+.82*kick
      integrate(legs,trail-split,91,5,1.31)
      integrate(other,trail+split,73,4.8,1.31)
    }
    return [...joints.map(j=>j.angle),angle,air]
  }

  function measure(){
    const box=lab.getBoundingClientRect()
    const icon=mode.querySelector('svg').getBoundingClientRect()
    const edge=document.body.getBoundingClientRect().right
    const margin=edge-sections[0].getBoundingClientRect().right
    const small=mobile.matches
    const size=small?56:min(innerHeight*.45,margin+innerWidth-edge-8,355)
    layout={bottom:max(1,document.documentElement.scrollHeight-innerHeight),x:box.left,y:box.top+scrollY,w:box.width,size,small,
      dx:small?icon.left+icon.width/2-size/2:edge-margin+4+(innerWidth-edge+margin-size-8)/2,
      dy:small?icon.top+icon.height/2-size/2:innerHeight*.49-size/2,
      stops:sections.map(el=>el.getBoundingClientRect().top+scrollY)}
    dirty=false
  }

  function burst(){
    if(reduced.matches)return
    const rect=frog.getBoundingClientRect()
    const x=rect.left+rect.width/2,y=rect.top+rect.height*.46
    for(let i=0;i<18;i++){
      const item=document.createElement('span')
      item.className='spark'
      item.ariaHidden='true'
      item.textContent=['✦','ψ','✧','ℏ','★','φ'][i%6]
      if(i%3===0)item.style.color='#359874'
      document.body.append(item)
      const a=i*PI/9,d=(.5+Math.random()*.35)*rect.width
      const motion=item.animate([
        {transform:'translate('+x+'px,'+y+'px) scale(0)'},
        {opacity:1,offset:.45},
        {transform:'translate('+(x+d*cos(a))+'px,'+(y+d*sin(a))+'px) rotate(210deg)',opacity:0}
      ],{duration:680+Math.random()*420,easing:'cubic-bezier(.13,.67,.41,1)'})
      motion.onfinish=()=>item.remove()
    }
  }

  function request(){
    if(active&&!ticket&&!document.hidden)ticket=requestAnimationFrame(tick)
  }
  function tick(now){
    ticket=0
    if(!active)return
    const still=reduced.matches
    if(!still)request()
    if(frog.disabled!==still)frog.disabled=still
    if(still)release()
    const moving=grab||toss||now-start<1000||now-flip<1150||Math.abs(target-look)>.05||scrollY!==layout?.scroll
    if(!accelerated&&!dirty&&!still&&now-previous<(moving?32:64))return
    const reset=still||!previous
    const dt=min(.05,max(0,now-previous)/1000)
    previous=now
    if(dirty)measure()
    layout.scroll=scrollY
    const {x,y,w,size,small,dx,dy,stops}=layout
    const scroll=max(0,scrollY)
    const bottom=layout.bottom
    const dock=smooth((scroll-(small?35:8))/(small?w*.7:w*.79))
    const travel=follow(0,dock,dt,16,reset)
    const width=mix(w,size,dock)
    if(layout.dock!==dock){
      layout.dock=dock
      const left=mix(x,dx,dock),top=mix(y-scroll,dy,dock)
      frog.classList.toggle('docked',dock>0)
      frog.classList.toggle('mini',small&&dock===1)
      frog.style.setProperty('--size',width+'px')
      frog.style.transform=dock?'translate3d('+left+'px,'+top+'px,0)':''
    }
    const t=still?4:(now-start)/1000
    const enter=still?1:smooth(t/.85)
    const click=still?0:smooth((now-flip)/1060)
    const positions=stops.slice(1).map((pos,i)=>{
      const end=min(pos-innerHeight*.32,bottom-(2-i)*min(200,bottom*.1))
      return follow(i+1,smooth((scroll-end+min(260,bottom*.115))/min(260,bottom*.115)),dt,15,reset)
    })
    const [talk,review,teach]=positions
    const chapter=positions.filter(p=>p===1).length
    if(chapter>stage&&dock===1&&!small)burst()
    stage=chapter
    const hop=still?0:max(sin(PI*click),sin(PI*travel),sin(PI*talk),sin(PI*review),sin(PI*teach),sin(PI*enter))
    look=still?0:follow(4,target,dt,14,reset)
    const turn=-.23+.14*look+.045*sin(t*1.35)+.24*(talk-review)
    const spin=still?0:2*PI*(enter+travel+talk-review+click)
    const tilt=still?0:.023*sin(2*t)+.14*(travel-talk)+2*PI*(teach-click)
    const wave=1-travel+teach, think=travel-talk, cross=talk-review
    // Hold the backing buffer steady while CSS scales the canvas during docking.
    const resolution=accelerated
      ? Math.ceil(min(1280,(dock===1?size:w)*max(1.65,min(devicePixelRatio,2.5))))
      : Math.round(min(608,max(144,width*min(devicePixelRatio,1.6)))/16)*16
    if(accelerated&&layout.hop!==hop){
      layout.hop=hop
      frog.style.setProperty('--shadow',String(.27-.2*hop))
    }
    const doll=simulate(dt,spin,hop,reset)
    draw(resolution,t,turn+spin,tilt,hop,look,wave,think,cross,doll)
    if(still)storm?.clear()
    else storm?.paint(now)
  }

  // Load only on first activation. A classic script also works for local file previews.
  mode.onclick=()=>{
    if(!window.milkMesh){
      const script=document.createElement('script')
      script.src='images/milk-frog.js?v=4'
      mode.disabled=true
      mode.setAttribute('aria-busy','true')
      script.onload=script.onerror=()=>{
        mode.disabled=false
        mode.removeAttribute('aria-busy')
        if(window.milkMesh)mode.click()
        else mode.title='Could not load the frog. Click to retry.'
      }
      document.head.append(script)
      return
    }
    release();dragged=false
    active=!active
    document.body.classList.toggle('milk',active)
    mode.setAttribute('aria-pressed',String(active))
    mode.querySelector('span').textContent=active?'Minimal mode':'Naiwa'
    mode.title=active?'Back to minimal mode':'Naiwa'
    lab.hidden=!active
    if(active){
      if(!draw)setupRenderer()
      lastScroll=scrollY
      previous=0
      start=performance.now();dirty=true;stage=3;flip=-3000
      request()
    }else{
      cancelAnimationFrame(ticket);ticket=0
      storm?.clear()
      document.querySelectorAll('.spark').forEach(el=>el.remove())
    }
  }
  frog.onclick=e=>{
    if(dragged&&e?.detail!==0){dragged=false;return}
    if(reduced.matches)return
    if(performance.now()-flip<1060)return
    flip=performance.now()
    burst()
  }
  window.addEventListener('pointermove',e=>{target=2*e.clientX/innerWidth-1})
  window.addEventListener('scroll',()=>{
    const delta=scrollY-lastScroll
    lastScroll=scrollY
    if(active&&!reduced.matches&&!document.hidden&&delta){
      storm??=eggStorm()
      storm.spawn(delta)
    }
    request()
  },{passive:true})
  window.addEventListener('resize',()=>{dirty=true;request()})
  new ResizeObserver(()=>{dirty=true;request()}).observe(document.body)
  document.addEventListener('visibilitychange',request)
  reduced.addEventListener('change',()=>{dirty=true;request()})
}
