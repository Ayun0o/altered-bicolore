import sys
from PIL import Image
out=sys.argv[1]; C=int(sys.argv[2]); w=int(sys.argv[3]); fs=sys.argv[4:]
ims=[Image.open(f).convert('RGB') for f in fs]; ims=[i.resize((w,int(i.height*w/i.width))) for i in ims]
R=(len(ims)+C-1)//C; H=max(i.height for i in ims)
o=Image.new('RGB',(C*(w+8)-8,R*(H+8)-8),(255,255,255))
for n,i in enumerate(ims): o.paste(i,((n%C)*(w+8),(n//C)*(H+8)))
o.save(out); print(out,o.size)
