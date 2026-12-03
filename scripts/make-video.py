"""Build a narrated walkthrough from actual browser captures, not a live recording."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import json, subprocess, sys, wave, math
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'.media-deps'))
import imageio_ffmpeg
ffmpeg=imageio_ffmpeg.get_ffmpeg_exe()
scenes=json.loads((ROOT/'media/scenes.json').read_text(encoding='utf-8'))
font_path='C:/Windows/Fonts/malgun.ttf'
font_bold='C:/Windows/Fonts/malgunbd.ttf'
font=ImageFont.truetype(font_path,33)
title_font=ImageFont.truetype(font_bold,37)
small=ImageFont.truetype(font_path,23)
frames=ROOT/'media/frames';frames.mkdir(exist_ok=True)
clips=[];manifest=[];start=0
def wrapped(draw,text,used_font,width):
    lines=[];line=''
    for ch in text:
        if draw.textlength(line+ch,font=used_font)>width:
            lines.append(line);line=ch
        else:line+=ch
    if line:lines.append(line)
    return lines
for i,scene in enumerate(scenes,1):
    canvas=Image.new('RGB',(1920,1080),'#10232d');draw=ImageDraw.Draw(canvas)
    draw.text((65,24),scene['title'],font=title_font,fill='#e9f2ef')
    draw.text((1680,32),f'{i:02d} / {len(scenes):02d}',font=small,fill='#c7f76e')
    screenshot=Image.open(ROOT/'evidence/screenshots'/scene['image']).convert('RGB')
    screenshot.thumbnail((1580,885),Image.Resampling.LANCZOS)
    x=(1920-screenshot.width)//2;y=91
    canvas.paste(screenshot,(x,y))
    draw.rectangle((0,973,1920,1080),fill='#10232d')
    lines=wrapped(draw,scene['caption'],font,1780)
    for j,line in enumerate(lines):draw.text((70,984+j*43),line,font=font,fill='#d7e8e1')
    frame=frames/f'{i:02d}.png';canvas.save(frame)
    audio=ROOT/f'media/narration-{i:02d}.wav'
    with wave.open(str(audio),'rb') as wav: duration=wav.getnframes()/wav.getframerate()+1.3
    clip=ROOT/f'media/clip-{i:02d}.mp4'
    subprocess.run([ffmpeg,'-y','-loop','1','-framerate','24','-i',str(frame),'-i',str(audio),'-t',str(duration),'-c:v','libx264','-preset','fast','-tune','stillimage','-crf','22','-pix_fmt','yuv420p','-vf','setsar=1','-c:a','aac','-b:a','128k','-af','apad',str(clip)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
    clips.append(clip)
    manifest.append({'scene':i,'startSeconds':round(start,3),'durationSeconds':round(duration,3),'title':scene['title'],'sourceScreenshot':scene['image']})
    start+=duration
    print(f'Encoded scene {i}: {duration:.1f}s',flush=True)
concat=ROOT/'media/concat.txt'
concat.write_text(''.join("file '"+str(p).replace('\\','/').replace("'","'\\''")+"'\n" for p in clips),encoding='utf-8')
output=ROOT/'media/Guardrail-demo-ko.mp4'
subprocess.run([ffmpeg,'-y','-f','concat','-safe','0','-i',str(concat),'-c','copy','-movflags','+faststart',str(output)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
(ROOT/'media/video-manifest.json').write_text(json.dumps({'format':'Narrated walkthrough using actual app screenshots; edited stills, not continuous screen recording','estimatedDurationSeconds':round(start,3),'scenes':manifest},ensure_ascii=False,indent=2),encoding='utf-8')
print(str(output),flush=True)
