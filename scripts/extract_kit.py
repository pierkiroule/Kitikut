"""Extract the original photocopy asset sheet. No synthetic repainting."""
from PIL import Image
from pathlib import Path
import sys
src=Image.open(sys.argv[1]).convert('RGBA')
w,h=src.size
out=Path('public/kiti/uncertainty')
out.mkdir(parents=True,exist_ok=True)
names=['compass','cloud','door','thread','boat','butterfly','sprout','hand','stone','feather','hourglass','star']
for i,name in enumerate(names):
  row,col=divmod(i,4)
  part=src.crop((round(col*w/4),round(row*h/3),round((col+1)*w/4),round((row+1)*h/3)))
  bounds=part.getchannel('A').point(lambda a:255 if a>35 else 0).getbbox()
  if not bounds: raise ValueError(name)
  part=part.crop(bounds)
  part.thumbnail((360,360),Image.Resampling.LANCZOS)
  part.save(out/(name+'.png'),optimize=True)
  print(name,part.size,part.getchannel('A').getextrema())
