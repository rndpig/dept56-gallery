# edgeviews.sh FILE TAG : twelve looks at the outer edges
node cam2.mjs $1 $2 640x420 "-1.3,.6,-.35>-2.7,.3,-.35@50" "-1.6,.9,.45>-2.7,.25,-.4@50" "-.62,.75,-1.4>-.62,.1,-3.1@62" "1.0,.6,-1.5>.2,.1,-3.1@55" "1.6,.8,-1.0>1.9,.1,-2.8@62" "2.3,.9,-1.4>3.3,.8,-2.8@62" "2.0,.6,-.4>3.6,.05,-.4@70" "2.1,.9,.9>3.2,.7,2.4@66" "1.9,.8,.9>1.9,.3,2.6@66" "-.5,.9,1.6>1.0,.1,1.6@66" "-.3,1.2,-1.8>.5,-.1,-.2@62" "-2.2,2.6,.9>1.3,-.2,-.3@50" | grep -v 404
venv/Scripts/python - $2 <<'P'
import sys
from PIL import Image,ImageDraw
t=sys.argv[1];S=Image.new('RGB',(1920,1680));d=ImageDraw.Draw(S)
for i in range(12): S.paste(Image.open(f'out/view/{t}_{i}.jpg'),(i%3*640,i//3*420));d.text((i%3*640+6,i//3*420+4),str(i),fill='yellow',font_size=22)
S.save(f'out/view/edge_{t}.jpg',quality=88)
P
