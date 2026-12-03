"""Silent submission cut: original app captures and authored Korean captions."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'.media-deps'))
import imageio_ffmpeg
ffmpeg=imageio_ffmpeg.get_ffmpeg_exe()
scenes=json.loads((ROOT/'media/scenes.json').read_text(encoding='utf-8'))
font=ImageFont.truetype('C:/Windows/Fonts/malgun.ttf',34)
title_font=ImageFont.truetype('C:/Windows/Fonts/malgunbd.ttf',37)
small=ImageFont.truetype('C:/Windows/Fonts/malgun.ttf',23)
frames=ROOT/'media/frames';frames.mkdir(exist_ok=True)
clips=[];manifest=[];start=0.0
def wrapped(draw,text,width):
    lines=[];line=''
    for ch in text:
        if draw.textlength(line+ch,font=font)>width:lines.append(line);line=ch
        else:line+=ch
    if line:lines.append(line)
    return lines
durations=[14,14,16,14,14,14,20,26]
for i,scene in enumerate(scenes,1):
    base=Image.new('RGB',(1920,1080),'#10232d');draw=ImageDraw.Draw(base)
    draw.text((65,24),scene['title'],font=title_font,fill='#e9f2ef')
    draw.text((1660,32),f'{i:02d} / {len(scenes):02d}',font=small,fill='#c7f76e')
    screenshot=Image.open(ROOT/'evidence/screenshots'/scene['image']).convert('RGB')
    screenshot.thumbnail((1580,855),Image.Resampling.LANCZOS)
    base.paste(screenshot,((1920-screenshot.width)//2,91))
    lines=wrapped(draw,scene['narration'],1780)
    pages=[lines[n:n+2] for n in range(0,len(lines),2)]
    duration=durations[i-1]/len(pages)
    for j,page in enumerate(pages,1):
        canvas=base.copy();draw=ImageDraw.Draw(canvas)
        draw.rectangle((0,954,1920,1080),fill='#10232d')
        for n,line in enumerate(page):draw.text((70,965+n*47),line,font=font,fill='#e7f0e9')
        frame=frames/f'submission-{i:02d}-{j:02d}.png';canvas.save(frame)
        clip=ROOT/f'media/silent-clip-{i:02d}-{j:02d}.mp4'
        subprocess.run([ffmpeg,'-y','-loop','1','-framerate','24','-i',str(frame),'-t',str(duration),'-an','-c:v','libx264','-preset','fast','-tune','stillimage','-crf','22','-pix_fmt','yuv420p','-vf','setsar=1',str(clip)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
        clips.append(clip)
    manifest.append({'scene':i,'startSeconds':start,'durationSeconds':durations[i-1],'title':scene['title'],'sourceScreenshot':scene['image']})
    start+=durations[i-1];print(f'Encoded caption scene {i}',flush=True)
concat=ROOT/'media/concat.txt'
concat.write_text(''.join("file '"+str(p).replace('\\','/').replace("'","'\\''")+"'\n" for p in clips),encoding='utf-8')
output=ROOT/'media/Guardrail-demo-ko.mp4'
subprocess.run([ffmpeg,'-y','-f','concat','-safe','0','-i',str(concat),'-an','-c','copy','-movflags','+faststart',str(output)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
(ROOT/'media/video-manifest.json').write_text(json.dumps({'format':'Silent Korean-captioned walkthrough using original app screenshots; no audio, not continuous recording','estimatedDurationSeconds':start,'scenes':manifest},ensure_ascii=False,indent=2),encoding='utf-8')
print(str(output),flush=True)
