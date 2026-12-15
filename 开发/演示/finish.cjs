'use strict';
// Build a QuickTime- and browser-compatible MP4, with seekable chapters.
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path');
const {strict:assert}=require('node:assert');
const dir=path.resolve(process.argv[2]||'../output/intro');
const film=path.resolve(process.argv[3]||'../../团子方块-实机演示.mp4');
const file=n=>path.join(dir,'master.'+n);
const report=JSON.parse(fs.readFileSync(file('json'),'utf8'));
assert.equal(report.checks.length,60);
assert.equal(report.beats.at(-1)[1],'perfect');
assert.equal(report.finalScore,5684);
assert(!fs.existsSync(film),'Choose a new output filename.');
const chapters=[
  [0,'团子方块'],[3400,'经典模式 · 拼出四消'],[10000,'团子衣橱 · 3D 软糖'],
  [16000,'像素星夜 · 暂存与交换'],[20250,'现代模式 · 选择魔法'],
  [26000,'泡泡海湾 · 鲸鲸开饭'],[30250,'毛线森林 · 樱桃派对'],
  [34000,'竹影小筑 · 流星糖雨'],[38000,'布丁乐园 · 彩虹泡泡'],
  [42000,'莓莓原野 · 极光列车与全清']
];
const markers=[';FFMETADATA1','title=团子方块 · 实机演示','artist=团子方块','comment=经典模式与现代模式，六套皮肤，五种星愿魔法实机片段。'];
for(let i=0;i<chapters.length;i++){
  const [time,title]=chapters[i];
  markers.push('[CHAPTER]','TIMEBASE=1/1000','START='+time,'END='+(chapters[i+1]?.[0]??50000),'title='+title);
}
fs.writeFileSync(file('ffmeta'),markers.join('\n')+'\n');
const ff=process.env.FFMPEG||'ffmpeg';
execFileSync(ff,['-hide_banner','-loglevel','error','-n','-nostdin','-i',file('mp4'),'-i',file('wav'),'-f','ffmetadata','-i',file('ffmeta'),
 '-map','0:v:0','-map','1:a:0','-map_metadata','2','-map_chapters','2',
 '-c:v','copy','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0',
 '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
 '-af','volume=1.1dB','-c:a','aac','-b:a','224k','-ar','48000','-ac','2','-metadata:s:a:0','language=zho',
 '-movflags','+faststart+write_colr',film],{stdio:'inherit'});
const probe=JSON.parse(execFileSync(process.env.FFPROBE||'ffprobe',['-v','error','-show_format','-show_chapters','-show_streams','-of','json',film]));
const [v,a]=probe.streams;
assert.equal(v.width,1920);assert.equal(v.height,1080);assert.equal(v.avg_frame_rate,'60/1');
assert.equal(Number(v.nb_frames),3000);assert.equal(v.pix_fmt,'yuv420p');
assert.equal(v.codec_name,'h264');assert.equal(a.codec_name,'aac');
assert.equal(Number(a.sample_rate),48000);assert.equal(a.channels,2);
assert.equal(Number(v.duration),50);assert(Math.abs(Number(a.duration)-50)<.025);
assert.equal(probe.chapters.length,chapters.length);
for(const [i,c] of probe.chapters.entries()) {
  assert.equal(c.tags.title,chapters[i][1]);assert(Math.abs(c.start_time*1000-chapters[i][0])<1);
}
const contents=fs.readFileSync(film);
assert(contents.indexOf('moov')>0&&contents.indexOf('moov')<contents.indexOf('mdat'));
execFileSync(ff,['-loglevel','error','-xerror','-nostdin','-i',film,'-map','0:v:0','-map','0:a:0','-f','null','-'],{stdio:'inherit'});
console.log('Verified 3000 frames, 50 seconds, 10 chapters, stereo, fast-start.',film,contents.length);
