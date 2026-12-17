// Size numbers describe the individual in each math story, not a breed standard.
(() => {
"use strict";
const dogs=[["Chihuahua","Mexico",17,2,"Huge ears on a tiny head","bat","D58A4A","FFF7DD","blaze"],
["Maltese","Mediterranean",21,3,"A silky white coat","silk","F4EDE0","FFFFFF","tufts"],
["Yorkshire Terrier","Britain",20,3,"A blue and tan coat","silk","474350","E8A764","brows"],
["Pug","China",30,7,"A curly tail","fold","D7AD79","483735","mask"],
["Toy Poodle","France",24,2,"Tight springy curls","puff","B6693B","D78A53","curls"],
["Beagle","Britain",36,10,"Long soft ears","long","A95D32","FFF6E6","blaze"],
["English Cocker Spaniel","Britain",41,14,"Wavy ears like ribbons","long","D0984F","FFE7BC","curls"],
["Miniature Schnauzer","Germany",33,7,"A beard and bushy brows","fold","747A7C","E7E1CE","beard"],
["Basenji","Central Africa",42,10,"A voice like a yodel","prick","C46533","FFFCDB","blaze"],
["Bulldog","Britain",37,21,"A broad wrinkled face","rose","A76240","FFFCF2","mask"],
["Dalmatian","Croatia",54,26,"Spots appear as pups grow","long","F8F6EE","EEEADB","spots"],
["Labrador Retriever","Britain",60,32,"A thick tail like an otter","drop","45332E","6A4B3A","plain"],
["Golden Retriever","Britain",57,30,"A feathery golden tail","drop","E1A042","FFD388","feather"],
["Boxer","Germany",60,29,"A short coat and square jaw","fold","B55D37","392E2A","mask"],
["Pharaoh Hound","Malta",57,23,"Tall ears and amber eyes","bat","C66A31","F9BA75","plain"],
["Border Collie","Britain",52,18,"Watches sheep with a steady gaze","fold","31343B","FFFCF3","blaze"],
["Pembroke Welsh Corgi","Britain",28,12,"Short legs for herding cattle","bat","D57F34","FFF9ED","blaze"],
["Shetland Sheepdog","Britain",37,9,"A fluffy collar of fur","fold","A85B32","FEF4DD","mane"],
["Australian Shepherd","United States",50,24,"Can have two different eye colors","fold","84888B","F6EFDF","merle"],
["German Shepherd","Germany",60,32,"Pointed ears and a long stride","prick","A66931","343133","saddle"],
["Bernese Mountain Dog","Switzerland",65,44,"A black, rust and white coat","drop","302D32","FFF1DB","tri"],
["Siberian Husky","Siberia",55,22,"A sled dog with a thick coat","prick","5A6676","FFFFFA","snow"],
["Samoyed","Siberia",53,22,"Upturned lips look like a smile","prick","F7F0DC","FFFFFF","mane"],
["Great Dane","Germany",78,62,"Long legs and giant paws","rose","939DA2","48484D","plain"],
["Newfoundland","Canada",69,56,"Webbed feet help with swimming","drop","343139","524D51","mane"],
["Korean Jindo","South Korea",51,19,"Erect ears and a double coat","prick","EEDAB5","FFFBF3","cheek"],
["Shiba Inu","Japan",38,9,"A curled or curved tail","prick","E28035","FFF4D5","cheek"],
["Akita Inu","Japan",66,40,"A broad head and curled tail","prick","C38E55","FEF9EE","cheek"],
["Chow Chow","China",48,26,"A blue-black tongue","round","BA6435","DF9551","lion"],
["Dachshund","Germany",21,10,"A long body and short legs","long","432926","D6833D","brows"]];
const ears={
 bat:"M62 54 Q49 24 9 6 Q1 53 35 79Z",
 prick:"M70 45 Q55 17 31 4 Q20 34 29 73Z",
 drop:"M49 42 Q12 34 8 83 Q12 121 34 111 L53 67Z",
 long:"M53 42 Q14 27 8 96 Q5 140 37 131 Q49 115 48 67Z",
 silk:"M58 35 Q17 18 8 120 L17 115 14 129 Q38 132 53 105Z",
 puff:"M55 41 Q29 17 18 46 Q-4 54 8 78 Q-4 107 26 108 Q48 120 49 88Z",
 rose:"M55 45 Q44 5 15 29 L14 52 34 68Z",
 round:"M60 37 C28 -6 12 38 35 65Z",
 fold:"M63 42 Q39 8 12 39 L23 78 43 58Z"
};
const match=(s,...args)=>args.includes(s);
const P=(d,f,o=1)=>'<path d="'+d+'" fill="'+f+'" opacity="'+o+'"/>';
const E=(x,y,rx,ry,f,o=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+f+'" opacity="'+o+'"/>';
const mirror=s=>s+'<g transform="translate(180 0) scale(-1 1)">'+s+'</g>';
function shade(hex,t){
 return '#'+hex.slice(1).match(/../g).map(v=>Math.max(0,Math.min(255,parseInt(v,16)+t)).toString(16).padStart(2,'0')).join('');
}
let serial=0;
function art(i,body=false){
 const [,,,,,ear,b,c,mark]=dogs[i],f='#'+b,m='#'+c,dark=shade(f,-43),ink='#211e25',blond='#df9756';
 const short=match(i,3,9,13),fluffy=match(mark,'curls','mane','lion','feather','tufts','beard'),up=match(ear,'prick','bat','round');
 const id='fur'+(++serial),fur='url(#'+id+')';
 const edge=match(i,5,10,20)?ink:mark==='mask'?m:dark;
 const earOne=P(ears[ear],edge)+ (up?P(ear==='bat'?'M49 49 Q37 28 16 17 Q15 43 34 61Z':'M51 42 L34 16 Q29 35 35 55Z','#c88179',.77):P(ears[ear],'#fff',.045));
 let r='<svg viewBox="'+(body?'-18 -4 238 225':'0 0 180 160')+'" aria-hidden="true"><defs><radialGradient id="'+id+'" cx=".41" cy=".22" r=".82"><stop stop-color="'+shade(f,24)+'"/><stop offset=".6" stop-color="'+f+'"/><stop offset="1" stop-color="'+dark+'"/></radialGradient></defs>';
 if(body){
  r+=E(105,204,86,10,'#173535',.3)+'<g class="dg-tail">'+P("M131 155 C170 126 201 162 196 94 C229 123 194 183 150 183Z",dark)+P("M182 135 Q198 130 196 94 Q215 117 200 137Z",m)+'</g>';
  r+=E(118,167,62,36,fur)+E(80,159,46,46,fur)+P("M46 140 Q83 148 107 138 L79 184Z",m);
  for(const x of [145,106,48,76]) r+=P('M'+x+' 166 q-2 23 -8 31 q-10 15 20 11 q8 -1 6 -36Z',fur)+E(x+3,202,14,7,m);
  r+='<g class="dg-head" transform="translate(-10 15) scale(.99)">';
 }else r+=P('M29 170 Q33 115 90 116 Q148 115 151 170',fur)+P('M60 148 L90 169 120 148',m);
 r+=mirror(earOne);
 if(fluffy)for(let n=0;n<20;n++){const a=n*.31416;r+=E(90+53*Math.cos(a),84+53*Math.sin(a),mark==='lion'?22:13,18,fur)}
 r+=P('M90 26 C45 26 34 51 31 89 C26 123 56 144 90 145 C124 144 154 123 149 89 C146 51 135 26 90 26',fur);
 if(mark==='curls')for(let n=0;n<8;n++)r+=E(46+12*n,42-13*Math.sin(n*.45),15,15,fur);
 if(!up)r+=mirror(P('M52 38 Q25 29 17 55 L25 69 Q44 47 52 38',edge));
 if(match(mark,'blaze','mane','tri','merle','spots')&&i!==22)r+=P('M90 26 Q82 29 81 59 L68 107 109 107 96 59 Q94 29 90 26',m);
 if(match(mark,'cheek','snow','blaze','tri','mane','merle','feather')) r+=mirror(P('M32 89 Q42 104 68 95 Q79 88 90 85 L90 144 Q43 146 32 89',m));
 if(mark==='snow')r+=mirror(P('M90 83 Q70 49 43 59 Q33 81 56 90 L90 103Z',m));
 if(match(mark,'brows','tri','beard','cheek','merle','saddle'))r+=mirror(E(59,64,10,5,match(mark,'tri','merle')?blond:m));
 if(mark==='saddle')r+=P('M42 50 Q76 3 138 50 L111 45 90 82 69 45Z',m);
 if(match(mark,'spots','merle'))for(const [x,y,w] of [[65,38,8],[118,52,11],[44,99,6],[131,106,5],[81,53,4],[52,52,4],[98,72,5],[41,73,5]])r+=E(x,y,w,w*.88,ink,.92);
 if(mark==='mask')r+=mirror(E(60,80,18,15,'#49312d',.8));
 if(mark==='beard')r+=mirror(P('M36 76 Q46 48 81 58 L76 70 58 65Z',m));
 if(mark==='lion')r+=P('M43 80 Q80 59 136 80 L119 100 58 96Z',dark,.65);
 const ey=short?81:80,sz=match(i,0,3,1)?12:10;
 r+=mirror(E(61,ey+1,sz+3,sz+3,'#532919',.17)+E(61,ey,sz+1,sz+1,ink)+E(61,ey+1,sz-1,sz-1,i===21?'#8cd7ec':'#8e572d')+E(62,ey-1,sz-3,sz-2,'#191829')+E(58,ey-4,3.4,3.4,'white')+E(65,ey+3,1.4,1.4,'#fefdfb'));
 const muzzle=match(mark,'mask','saddle')?'#463535':match(i,11,23,24,28)?shade(f,12):mark==='brows'?blond:match(i,4,6,12)?shade(f,22):'#fff3dc';
 if(mark==='beard')r+=P('M48 104 Q90 76 132 104 L113 148 90 154 64 144Z',m);
 r+='<g transform="translate(0 '+(short?-6:i===29?6:0)+')">';
 r+=E(90,121,18,15,ink)+P('M80 125 Q90 120 100 125 L100 133 C100 145 80 145 80 133Z',i===28?'#856590':'#f27c80')+P('M90 124 l2 1 -2 9Z','#943249',.45);
 r+=mirror(E(78,111,19,15,muzzle)+E(69,111,1.4,1.4,'#704535',.45)+E(74,116,1,1,'#704535',.42));
 r+=P('M74 101 Q74 93 90 93 Q106 93 106 101 Q103 111 90 114 Q77 111 74 101',ink)+E(86,97,7,2.2,'#fff',.26)+'</g>';
 return r+(body?'</g>':'')+'</svg>';
}
window.ZBreeds={dogs,art};
})();