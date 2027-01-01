"""Reproducible extraction from the supplied transparent nine-frame GIF."""
from PIL import Image
import sys, json, math
from pathlib import Path
src=Image.open(sys.argv[1])
out=Path('public/kiti/eye-001');out.mkdir(parents=True,exist_ok=True)
W,H=384,256
frames=[]
for i in range(src.n_frames):
    src.seek(i)
    frame=src.convert('RGBA')
    crop=frame.crop(frame.getbbox())
    # Center every frame, normalize span without stretching the anatomy.
    ratio=362/crop.width
    crop=crop.resize((362,round(crop.height*ratio)),Image.Resampling.LANCZOS)
    canvas=Image.new('RGBA',(W,H))
    canvas.paste(crop,((W-crop.width)//2,(H-crop.height)//2))
    frames.append(canvas)
frames[0].save(out/'print.png')
def atlas(name, imgs, names):
    columns=3
    sheet=Image.new('RGBA',(W*columns,H*math.ceil(len(imgs)/columns)))
    entries={}
    for i,(frame,label) in enumerate(zip(imgs,names)):
        x,y=i%columns*W,i//columns*H
        sheet.paste(frame,(x,y))
        entries[label]={'frame':{'x':x,'y':y,'w':W,'h':H},'rotated':False,'trimmed':False,'spriteSourceSize':{'x':0,'y':0,'w':W,'h':H},'sourceSize':{'w':W,'h':H},'anchor':{'x':.5,'y':.5}}
    sheet.save(out/f'{name}.png',optimize=True)
    (out/f'{name}.json').write_text(json.dumps({'frames':entries,'animations':{name:names},'meta':{'image':f'{name}.png','size':{'w':sheet.width,'h':sheet.height},'scale':'1'}},indent=2))
atlas('blink',frames,[f'blink_{i}' for i in range(len(frames))])
# Gaze is derived from the exact reference image via local displacement;
# surrounding eyelids and outer alpha do not move.
base=frames[0]
# Pupil center in the stabilized reference, pixel coordinate.
cx,cy=192,119
looks=[]
for dy in [-1,0,1]:
    for dx in [-1,0,1]:
        if not(dx or dy):
            looks.append(base.copy());continue
        mesh=[]
        step=8
        def mapping(x,y):
            weight=math.exp(-((x-cx)/76)**4-((y-cy)/54)**4)
            return (x-dx*19*weight,y-dy*10*weight)
        for y in range(0,H,step):
            for x in range(0,W,step):
                x2,y2=min(W,x+step),min(H,y+step)
                quad=tuple(v for pt in [(x,y),(x,y2),(x2,y2),(x2,y)] for v in mapping(*pt))
                mesh.append(((x,y,x2,y2),quad))
        looks.append(base.transform((W,H),Image.Transform.MESH,mesh,Image.Resampling.BICUBIC))
atlas('look',looks,[f'look_{i}' for i in range(9)])
(out/'kiti.json').write_text(json.dumps({'id':'eye-001','name':'Œil noir & blanc','print':'print.png','anchor':[.5,.5],'dimensions':[W,H],'pupil':[cx,cy],'source':'User-supplied photorealistic 9-frame GIF','behaviors':{'Blink':{'atlas':'blink.json','frames':[0,1,2,3,4,5,6,7,8,0],'durationMs':1000},'Look':{'atlas':'look.json','mode':'pointer'},'Cry':{'mode':'procedural','base':'print.png'},'Love':{'mode':'procedural','base':'print.png'},'Sleep':{'atlas':'blink.json','close':[0,1,2,3,4],'hold':4,'open':[4,5,6,7,8,0]} }},indent=2))
