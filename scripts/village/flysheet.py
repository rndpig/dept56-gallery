import sys,glob
from PIL import Image,ImageDraw
F=sorted(glob.glob(f'out/fly/{sys.argv[1]}*.jpg'));c=int(sys.argv[2]);a=Image.open(F[0]);S=Image.new('RGB',(c*a.width,-(-len(F)//c)*a.height));d=ImageDraw.Draw(S)
for i,f in enumerate(F): S.paste(Image.open(f),(i%c*a.width,i//c*a.height));d.text((i%c*a.width+6,i//c*a.height+4),str(i),fill='yellow',font_size=22)
S.save(f'out/fly/sheet_{sys.argv[1]}.jpg',quality=86);print(S.size)
