import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
import * as icons from 'simple-icons'
import subset from 'subset-font'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read = file=>JSON.parse(fs.readFileSync(file))
const c=read('config.json')
const font=fs.readFileSync('../node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2')
const range=n=>Array.from({length:n},(_,i)=>i)
const date=d=>new Date(d+'T00:00:00Z')
const fmt=d=>date(d).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const live=fs.existsSync('data/github.json') && read('data/github.json')
const sample=live?.username!==c.username
function example(){
  const days=range(365).map(i=>({date:new Date(Date.UTC(2025,0,i+1)).toISOString().slice(0,10),
    contributionCount:i%13<4?0:(i*17%9)+1}))
  return {days,total:days.reduce((s,d)=>s+d.contributionCount,0),commits:384,prs:18,issues:9,stars:42,repos:12,
    languages:{Python:55,JavaScript:26,HTML:10,CSS:6,Shell:3}}
}
const data=sample?example():live
const [left,top,width]=c.crop
const pixels=await sharp(c.photo).extract({left,top,width,height:width}).resize(40,40).greyscale().raw().toBuffer()
function inside(x,y){
  let on=false
  c.silhouette?.forEach(([a,b],i,p)=>{
    const [u,v]=p[(i+1)%p.length]
    if((b>y)!==(v>y) && x<(u-a)*(y-b)/(v-b)+a) on=!on
  })
  return !c.silhouette || on
}
const alphabet='A:14,17,17,31,17,17,17 B:30,17,17,30,17,17,30 C:15,16,16,16,16,16,15 D:30,17,17,17,17,17,30 E:31,16,16,30,16,16,31 F:31,16,16,30,16,16,16 G:15,16,16,23,17,17,15 H:17,17,17,31,17,17,17 I:31,4,4,4,4,4,31 J:31,2,2,2,2,18,12 K:17,18,20,24,20,18,17 L:16,16,16,16,16,16,31 M:17,27,21,21,17,17,17 N:17,25,25,21,19,19,17 O:14,17,17,17,17,17,14 P:30,17,17,30,16,16,16 Q:14,17,17,17,21,18,13 R:30,17,17,30,20,18,17 S:15,16,16,14,1,1,30 T:31,4,4,4,4,4,4 U:17,17,17,17,17,17,14 V:17,17,17,17,17,10,4 W:17,17,17,21,21,21,10 X:17,17,10,4,10,17,17 Y:17,17,10,4,4,4,4 Z:31,1,2,4,8,16,31'
const letters=Object.fromEntries(alphabet.split(' ').map(s=>s.split(':')))
const logos=Object.fromEntries(Object.values(icons).map(i=>[i.slug,i.path]))
const lines={'VS Code':'M17 2L2 16L5 19L17 9V2L22 4V20L17 22V15L5 5L2 8L17 22',
LinkedIn:'M3 8V21H6V8ZM3 3H6V5H3ZM10 21V8H13V10Q21 4 21 14V21H18V14Q18 9 13 13V21Z',
Email:'M2 5H22V19H2ZM2 6L12 14L22 6'}
const rows=[]
fs.mkdirSync('cards',{recursive:true})
const used=new Set()
for(const theme of ['dark','light']){
 const dark=theme==='dark'
 const [bg,edge,ink,muted,...s]=(dark?'#140A0B #2E1A1C #FBF3EC #A98F8B #24100F #5A0D12 #9A1218 #E1141A #FF5A5E':'#FBF3EC #EAD3CC #1E0B0C #7A5E5A #F1E2DD #F7C6BF #F08A80 #E1141A #9A0B10').split(' ')
 const accent=s[4]
 let body='',chars='',css=''
 const add=str=>body+=str
 function box(x,y,w,h,color,r=3,extra=''){
   add('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+color+'" '+extra+'/>')
 }
 function txt(x,y,t,size=24,color=ink,anchor='start'){
   chars+=t
   add('<text x="'+x+'" y="'+y+'" fill="'+color+'" font-size="'+size+'" text-anchor="'+anchor+'">'+esc(t)+'</text>')
 }
 function group(delay,draw,kind='pop'){
   // Negative offsets keep the final state visible until the next build.
   add('<g style="animation-name:'+kind+';animation-delay:'+(delay-12).toFixed(3)+'s">')
   draw()
   add('</g>')
 }
 function icon(name,x,y,w,color){
   const slug=name==='Colab'?'googlecolab':name.toLowerCase().replace(/[^a-z0-9]/g,'')
   const path=logos[slug]
   add('<path transform="translate('+x+' '+y+') scale('+w/24+')" '+(path?'fill="'+color+'"':'fill="none" stroke="'+color+'" stroke-width="1.8" stroke-linejoin="round"')+' d="'+(path||lines[name]||'M3 3H21V21H3ZM7 12H17M12 7V17')+'"/>')
 }
 function title(name,detail='',w=1280){
   for(const i of range(4)) box(36+i%2*14,30+Math.floor(i/2)*14,11,11,s[[2,4,3,1][i]],2)
   txt(78,53,name,29)
   txt(w-36,51,detail,19,muted,'end')
 }
 async function save(id,w,h,alt,url='',pct=100){
   const face=(await subset(font,[...new Set(chars)].join(''),{targetFormat:'woff2'})).toString('base64')
   const frame=(name,prop)=>'@keyframes '+name+'{0%,1%,99%,100%{opacity:0;transform:'+prop+'}5%,81%{opacity:1;transform:none}85%,98%{opacity:0;transform:'+prop+'}}'
   const style='@font-face{font-family:JB;src:url(data:font/woff2;base64,'+face+') format("woff2")}text{font-family:JB,monospace}g{transform-box:fill-box;transform-origin:center;animation-duration:12s;animation-iteration-count:infinite}'+frame('pop','scale(.25)')+frame('flip','scaleX(.02)')+frame('drop','translateY(-36px)')+frame('fade','translateY(5px)')+css+'@media(prefers-reduced-motion:reduce){*{animation:none!important}}'
   const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'"><title>'+esc(alt)+'</title><style>'+style+'</style><rect x="1" y="1" width="'+(w-2)+'" height="'+(h-2)+'" rx="24" fill="'+bg+'" stroke="'+edge+'" stroke-width="2"/>'+body+'</svg>\n'
   const file=id+'-'+theme+'.svg'
   used.add(file)
   fs.writeFileSync('cards/'+file,svg)
   if(dark){
     if(!rows.length || rows.at(-1).reduce((n,a)=>n+a.pct,0)+pct>100) rows.push([])
     rows.at(-1).push({id,alt,url,pct})
   }
   body=chars=css=''
 }
 const shades=(dark?'#630e15 #851018 #ad151e #e93639 #ff5a5e #ff827e #ffb2aa':'#520609 #78090e #9a0b10 #cb161c #ec4e4a #f58e83 #ffc0b6').split(' ')
 for(const i of range(1600)){
   const x=i%40,y=Math.floor(i/40),a=40+x*8.6,b=39+y*8.6
   const cell=color=>box(a.toFixed(1),b.toFixed(1),7.45,7.45,color,1.5)
   cell(s[0])
   if(inside((x+.5)*width/40,(y+.5)*width/40))
     group((x+y)*.018,()=>cell(shades[Math.min(6,Math.max(0,Math.floor((pixels[i]-9)/23)))]))
 }
 txt(438,72,c.fullName,27)
 txt(1235,72,'@'+c.username,23,accent,'end')
 const name=c.name.toUpperCase(),cols=name.length*6-1,pitch=Math.min(26,800/cols)
 css='@keyframes scatter{0%,5%{opacity:1}12%,94%{opacity:0}100%{opacity:1}}.noise{opacity:0;animation:scatter 12s infinite}@keyframes shine{0%,19%,29%,100%{opacity:0}23%{opacity:.72}}.beam{opacity:0;animation:shine 12s infinite}'
 for(const x of range(Math.floor(805/pitch))) for(const y of range(7)){
   const a=438+x*pitch,b=191+(y-3.5)*pitch,cell=(col,extra)=>box(a,b,pitch*.86,pitch*.86,col,pitch*.15,extra)
   const rand=(x*997+y*41+x*y*23)%17
   cell(s[rand<10?0:1])
   if(rand>10)cell(s[2],'class="noise" style="animation-delay:'+(.036*x)+'s"')
   if((letters[name[Math.floor(x/6)]]?.split(',')[y]||0)&(16>>(x%6))){
     group(.48+1.35*x/cols,()=>cell(y<2?s[4]:s[3]))
     cell(ink,'class="beam" style="animation-delay:'+(.036*x)+'s"')
   }
 }
 group(.8,()=>txt(438,335,c.role,29),'fade')
 group(1,()=>{box(439,361,14,14,accent);txt(467,376,c.location,23,muted)},'fade')
 await save('header',1280,420,c.fullName+' · '+c.role+' · '+c.location)
 title('About','git log --graph')
 c.about.forEach(([d,msg],i)=>{
   const y=107+i*57
   if(i)group(i*.34-.13,()=>box(47,y-57,4,57,s[2]))
   group(i*.34,()=>{
     box(39,y-10,20,20,i?s[2]:accent,4)
     txt(82,y+8,createHash('sha1').update(msg).digest('hex').slice(0,7),22,accent)
     if(!i)txt(208,y+8,'(HEAD -> main)',20,accent)
     txt(i?208:397,y+8,msg,Math.min(23,Math.floor((i?832:646)/(.61*msg.length))))
     txt(1240,y+8,d,21,muted,'end')
   },'fade')
 })
 await save('about',1280,139+57*(c.about.length-1)+20,'About · '+c.about.map(a=>a[1]).join(' · '))
 title('Stack','tools & libraries')
 c.stack.forEach((name,i)=>group(.105*i,()=>{
   const x=36+i%8*153,y=82+Math.floor(i/8)*153
   box(x,y,137,137,s[0],14)
   icon(name,x+43,y+23,51,accent)
   txt(x+68.5,y+111,name,Math.min(20,195/name.length),ink,'middle')
 },'flip'))
 await save('stack',1280,100+153*Math.ceil(c.stack.length/8),c.stack.join(', '))

 const label=sample?'Sample data':''
 title('Stats',label||'public activity',630)
 const metrics={Commits:data.commits,PRs:data.prs,Issues:data.issues,Stars:data.stars,Repos:data.repos}
 const max=Math.max(1,...Object.values(metrics))
 Object.entries(metrics).forEach(([key,n],i)=>{
   const x=83+i*116,h=n?Math.max(1,Math.round(10*Math.log1p(n)/Math.log1p(max))):0
   for(const j of range(10))for(const k of range(4)){
     const cell=color=>box(x-39+k*20,304-20*j,17,17,color)
     cell(s[0])
     if(j<h)group(.17*i+j*.098+k*.02,()=>cell(s[2+Math.floor(j*3/h)]),'drop')
   }
   group(.17*i+h*.098,()=>txt(x,311-h*20,n,26,ink,'middle'),'fade')
   txt(x,357,key,21,muted,'middle')
 })
 txt(315,397,'Commits · last year  /  Other counts · total',18,muted,'middle')
 await save('stats',630,426,(label||'GitHub')+' · '+Object.entries(metrics).map(a=>a.join(' ')).join(', '),'',49)
 title('Languages',label||'by code size',630)
 const langs=Object.entries(data.languages).filter(a=>a[1]>0).sort((a,b)=>b[1]-a[1])
 if(langs.length>6)langs.push(['Other',langs.splice(5).reduce((n,a)=>n+a[1],0)])
 const bytes=langs.reduce((n,a)=>n+a[1],0)
 const colors=[accent,s[3],dark?'#ff9690':'#ef6863',dark?'#ad3940':'#c05b49',muted,ink]
 let offset=0,start=0
 if(!bytes)txt(35,218,'No public language data',24,muted)
 langs.forEach(([lang,n],i)=>{
   offset+=n
   const end=Math.round(offset*100/bytes)
   for(let j=start;j<end;j++){
     const cell=color=>box(35+j%10*29,105+Math.floor(j/10)*29,25,25,color,4)
     cell(s[0])
     group(j*.018,()=>cell(colors[i]))
   }
   const y=250+(i-(langs.length-1)/2)*47
   const pct=end-start
   group(i*.17,()=>{
     box(351,y-16,18,18,colors[i])
     txt(382,y,lang,Math.min(21,240/lang.length))
     txt(596,y,pct+'%',21,muted,'end')
   },'fade')
   start=end
 })
 await save('languages',630,426,(label||'Language share')+' · '+langs.map(a=>a[0]).join(', '),'',49)
 const days=data.days
 let current=0,best=0,last=-1
 days.forEach(({contributionCount:n},i)=>{
   current=n?current+1:0
   if(current>best){best=current;last=i}
 })
 if(!days.at(-1).contributionCount){
   for(let i=days.length-2;i>=0&&days[i].contributionCount;i--)current++
 }
 title('Contribution streak',label||days[0].date+' / '+days.at(-1).date)
 const pad=date(days[0].date).getUTCDay(),peak=Math.max(1,...days.map(d=>d.contributionCount))
 const step=Math.min(16,852/Math.ceil((days.length+pad)/7))
 days.forEach(({date:d,contributionCount:n},i)=>{
   const col=Math.floor((i+pad)/7),x=37+col*step,y=126+(i+pad)%7*step
   if(d.endsWith('-01')&&col<51)txt(x,108,fmt(d).split(' ')[0],17,muted)
   const cell=color=>box(x,y,step-2.4,step-2.4,color,2)
   cell(s[0])
   if(n)group(col*.019,()=>cell(s[1+Math.round(2*Math.sqrt(n/peak))]))
   if(i<=last&&i>last-best)group(1.28+.83*(i-last+best)/best,()=>cell(accent))
 })
 const span=(end,n)=>n?fmt(days[end-n+1].date)+' - '+fmt(days[end].date):'No active days'
 box(37,263,15,15,accent)
 txt(65,277,'Longest streak',19,muted)
 txt(670,277,'Less',18,muted,'end')
 txt(792,277,'More',18,muted)
 s.forEach((color,i)=>box(685+i*19,262,15,15,color))
 const end=days.length-(days.at(-1).contributionCount?1:2)
 ;[['Contributions',data.total,days[0].date+' - '+days.at(-1).date],['Current',current,span(end,current)],['Longest',best,span(last,best)]].forEach(([k,n,d],i)=>{
   const y=102+i*74
   group(i*.42,()=>{
     txt(932,y,k,22)
     txt(1240,y,n+(i?' days':''),24,accent,'end')
     txt(932,y+27,d,18,muted)
   },'fade')
 })
 await save('streak',1280,316,(label||'Last year')+' · '+data.total+' contributions · current '+current+' days · longest '+best+' days')
 title('Selected projects')
 for(const i of range(12))group(i*.1,()=>box(1004+i*20,35,15,15,s[1+i%4]))
 await save('projects',1280,84,'Selected projects')
 for(const [i,p] of c.projects.entries()){
   group(0,()=>{
     txt(34,59,p.name,32)
     add('<path d="M560 58l25-25m-21 0h21v21" stroke="'+accent+'" stroke-width="4" fill="none"/>')
   },'fade')
   const lines=['']
   for(const word of p.description.split(' ')){
     if(lines.at(-1).length+word.length>39)lines.push('')
     lines[lines.length-1]=(lines.at(-1)+' '+word).trim()
   }
   lines.forEach((l,j)=>group(.27+j*.24,()=>txt(34,109+j*32,l,22,muted),'fade'))
   group(1,()=>{
     box(35,223,17,17,p.language==='Python'?'#3572A5':'#f1e05a',9)
     txt(65,239,p.language,21)
   })
   let x=596
   for(const [j,tag] of [...p.tags].reverse().entries()){
     const w=tag.length*12+28
     x-=w
     group(1.2+.2*j,()=>{box(x,211,w,40,s[0],8);txt(x+w/2,238,tag,19,accent,'middle')})
     x-=10
   }
   await save('project-'+(i+1),630,274,p.name+' · '+p.description,p.url,49)
 }
 for(const [name,url] of Object.entries(c.links)){
   group(.25,()=>{icon(name,48,31,40,accent);txt(112,61,name,28)},'flip')
   await save(name.toLowerCase(),294,102,name,url,23)
 }
 group(0,()=>txt(36,64,'$ git push origin main',23),'fade')
 for(const i of range(26)){
   const cell=color=>box(379+i*20,47,16,16,color)
   cell(s[0])
   group(i*.066,()=>cell(s[1+Math.floor(i/7)]))
 }
 group(1.85,()=>txt(1240,64,'Everything up-to-date',23,accent,'end'),'fade')
 await save('footer',1280,110,'git push origin main · Everything up-to-date')
}
for(const f of fs.readdirSync('cards'))if(/-(dark|light)\.svg$/.test(f)&&!used.has(f))fs.unlinkSync('cards/'+f)
function markup(mode){
 return rows.map(row=>'<p align="center">\n'+row.map(({id,alt,url,pct})=>{
   const src='profile/cards/'+id+'-'
   const img='<img width="'+pct+'%" alt="'+esc(alt)+'" src="'+src+(mode||'light')+'.svg">'
   const card=mode?img:'<picture><source media="(prefers-color-scheme: dark)" srcset="'+src+'dark.svg">'+img+'</picture>'
   return url?'<a href="'+esc(url)+'">'+card+'</a>':card
 }).join('\n')+'\n</p>').join('\n\n')
}
fs.writeFileSync('../README.md',markup()+'\n')
fs.writeFileSync('../preview.html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Profile preview</title><style>body{margin:0;font:16px monospace}section{padding:24px 1%}main{max-width:896px;margin:auto}img{vertical-align:middle}p{margin:10px 0}#dark{background:#0d1117;color:white}a{color:inherit}</style>'+['dark','light'].map((m,i)=>'<section id="'+m+'"><main>'+m+' · <a href="#'+(i?'dark':'light')+'">switch theme</a>'+markup(m)+'</main></section>').join(''))
console.log(used.size+' cards rendered · '+(sample?'Sample data':'GitHub data'))
