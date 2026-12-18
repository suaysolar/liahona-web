/* PROJECT LIAHONA — Scripture Study Engine (schema v2)
   One shared module for the Android WebView, the web build and the Node build scripts.
   It holds: the study schema, genre profiles for every book, passage parsing, the generation
   prompt, the validator (checks quotes and verse references against the real scripture text),
   the legacy (v1) adapter and the renderer for Quick, Deep and Interactive study.
   Scripture text is never stored here or in study files: studies only point to verses. */
(function(root,factory){const E=factory();if(typeof module==='object'&&module.exports)module.exports=E;else root.StudyEngine=E})(typeof self!=='undefined'?self:this,function(){
'use strict';
const VERSION=2;
const DISCLAIMER='Study aid: This explanation is intended to support personal scripture study. It is not official Church commentary or a substitute for the scriptures and official Church teachings.';

/* ---------- labels ---------- */
const LABELS={
  scripture:['Scripture text','What the passage explicitly says'],
  church:['Church teaching','What an official Church source teaches'],
  connection:['Scriptural connection','What other scriptures help explain'],
  insight:['Study insight','A reasoned explanation or interpretation'],
  application:['Personal application','A practical way to live the teaching']};
const PCLASS={explicit:['A','Explicit teaching','Directly stated in the passage'],inference:['B','Scriptural inference','A reasonable conclusion supported by the passage'],connection:['C','Doctrinal connection','Supported by other scriptures or established Church teachings']};
const CTX_LABEL={established:'Established',scholarly:'Scholarly view',uncertain:'Uncertain'};
const RELATION={reinforces:'Reinforces',expands:'Expands',contrasts:'Contrasts',fulfills:'Fulfills',parallels:'Parallels'};
const QTYPE={understanding:'Understand',reflection:'Reflect',application:'Apply'};

/* ---------- sections and modes ---------- */
const SECTIONS=[
  ['chapter_overview','Overview',['quick','deep']],
  ['story_or_explanation','The chapter explained',['quick','deep']],
  ['historical_context','Historical and scriptural context',['deep']],
  ['chapter_outline','Outline',['deep']],
  ['important_verses','Important verses',['deep']],
  ['key_words','Key words and meanings',['deep']],
  ['deeper_understanding','Understanding the teachings',['deep']],
  ['principles_and_doctrines','Principles and doctrines',['quick','deep']],
  ['teachings_about_jesus_christ','What this teaches about Jesus Christ',['deep']],
  ['scripture_connections','Connections to other scriptures',['deep']],
  ['modern_applications','In today’s life',['deep']],
  ['reflection_questions','Questions to ponder',['deep','interactive']],
  ['personal_challenge','Personal challenge',['deep','interactive']],
  ['knowledge_check','Knowledge check',['interactive']],
  ['chapter_summary','Summary',['quick','deep']],
  ['source_references','Sources',['deep']]];
const MODES=[['quick','Quick study','Overview, the chapter, key principles and summary'],['deep','Deep study','Every section, with context, verses and connections'],['interactive','Interactive','Ponder, a challenge and a knowledge check']];

/* ---------- genre profiles ---------- */
const WORK_EMPHASIS={
  ot:'Old Testament: emphasize historical background, covenants, law, prophetic messages, symbolism and the relationship to Jesus Christ, without forcing Christ into passages that do not support it.',
  nt:'New Testament: emphasize the life and ministry of Jesus Christ, His parables, apostolic teaching, the early Church and Christian discipleship.',
  bofm:'Book of Mormon: emphasize prophetic teaching, covenants, the plan of salvation, faith in Jesus Christ, repentance and the testimonies of its prophets.',
  'dc-testament':'Doctrine and Covenants: emphasize the revelation’s historical circumstances, who received it, instructions given, priesthood, covenants, Church organization, commandments and doctrinal development.',
  pgp:'Pearl of Great Price: emphasize restored revelation, its relationship to the Bible, covenants, the plan of salvation and the Restoration.'};
const GENRES={
  narrative:['Narrative','Tell the events in order as a story. Explain what people said and did and why it matters.'],
  sermon:['Sermon','Organize by teaching. Explain each teaching, how it builds on the last, and what the speaker is asking listeners to do.'],
  parable:['Parables','For each parable explain the story, its symbols, the audience it answers, its central teaching and possible applications. Note when an interpretation is a study insight rather than stated.'],
  poetry:['Poetry','Explain imagery, parallelism (lines that repeat or answer each other), symbolism and emotion. Do not flatten the poem into a list of facts.'],
  wisdom:['Wisdom','Explain each saying in plain words, the life situation it addresses, and that proverbs describe general patterns rather than guarantees.'],
  prophecy:['Prophecy','Explain the historical setting and first audience, the message, and any fulfillment only where scripture or Church teaching establishes it. Separate established fulfillment from interpretation.'],
  vision:['Vision','Explain the imagery in order, any interpretation the scriptures themselves give, and the limits of interpretation where none is given.'],
  revelation:['Revelation','Explain the historical circumstances, who received it, the instructions given and their doctrinal significance.'],
  letter:['Letter','Explain the author, the intended audience, the problem being addressed and the steps of the author’s argument.'],
  law:['Law','Explain each law’s purpose and context, what it taught Israel, and its relevance today, without treating every ancient practice as a current commandment.'],
  genealogy:['Genealogy','Explain the historical and covenant significance of the family line and any notable people, without inventing details about them.'],
  discourse:['Discourse','Follow the speaker’s line of thought, the questions or situation that prompted it, and the doctrine taught.'],
  doctrine:['Doctrinal statement','Explain each statement of belief, the scriptures behind it, and what it means for discipleship.']};
const BOOK_GENRE={gen:'narrative',ex:'narrative',lev:'law',num:'narrative',deut:'discourse',josh:'narrative',judg:'narrative',ruth:'narrative','1-sam':'narrative','2-sam':'narrative','1-kgs':'narrative','2-kgs':'narrative','1-chr':'narrative','2-chr':'narrative',ezra:'narrative',neh:'narrative',esth:'narrative',job:'poetry',ps:'poetry',prov:'wisdom',eccl:'wisdom',song:'poetry',isa:'prophecy',jer:'prophecy',lam:'poetry',ezek:'prophecy',dan:'narrative',hosea:'prophecy',joel:'prophecy',amos:'prophecy',obad:'prophecy',jonah:'narrative',micah:'prophecy',nahum:'prophecy',hab:'prophecy',zeph:'prophecy',hag:'prophecy',zech:'prophecy',mal:'prophecy',
  matt:'narrative',mark:'narrative',luke:'narrative',john:'narrative',acts:'narrative',rom:'letter','1-cor':'letter','2-cor':'letter',gal:'letter',eph:'letter',philip:'letter',col:'letter','1-thes':'letter','2-thes':'letter','1-tim':'letter','2-tim':'letter',titus:'letter',philem:'letter',heb:'letter',james:'letter','1-pet':'letter','2-pet':'letter','1-jn':'letter','2-jn':'letter','3-jn':'letter',jude:'letter',rev:'vision',
  '1-ne':'narrative','2-ne':'discourse',jacob:'discourse',enos:'narrative',jarom:'narrative',omni:'narrative','w-of-m':'narrative',mosiah:'narrative',alma:'narrative',hel:'narrative','3-ne':'narrative','4-ne':'narrative',morm:'narrative',ether:'narrative',moro:'discourse',
  dc:'revelation',od:'revelation',moses:'narrative',abr:'narrative','js-m':'prophecy','js-h':'narrative','a-of-f':'doctrine'};
// chapter overrides: [book, from, to, genre]
const CH_GENRE=[['gen',5,5,'genealogy'],['gen',10,11,'genealogy'],['gen',36,36,'genealogy'],['gen',46,46,'genealogy'],['gen',49,49,'prophecy'],['ex',15,15,'poetry'],['ex',20,23,'law'],['ex',25,31,'law'],['num',1,4,'genealogy'],['num',26,26,'genealogy'],['num',28,30,'law'],['num',33,33,'genealogy'],['deut',12,26,'law'],['deut',32,33,'poetry'],['judg',5,5,'poetry'],['2-sam',22,22,'poetry'],['1-chr',1,9,'genealogy'],['ezra',2,2,'genealogy'],['neh',7,7,'genealogy'],['job',1,2,'narrative'],['job',42,42,'narrative'],['isa',36,39,'narrative'],['jer',37,45,'narrative'],['jer',52,52,'narrative'],['ezek',1,1,'vision'],['ezek',8,11,'vision'],['ezek',37,37,'vision'],['ezek',40,48,'vision'],['dan',7,12,'vision'],['jonah',2,2,'poetry'],['hab',3,3,'poetry'],['zech',1,6,'vision'],
  ['matt',5,7,'sermon'],['matt',13,13,'parable'],['matt',18,18,'discourse'],['matt',20,20,'parable'],['matt',23,23,'sermon'],['matt',24,24,'prophecy'],['matt',25,25,'parable'],['mark',4,4,'parable'],['mark',13,13,'prophecy'],['luke',6,6,'sermon'],['luke',8,8,'parable'],['luke',14,16,'parable'],['luke',18,18,'parable'],['luke',21,21,'prophecy'],['john',6,6,'discourse'],['john',10,10,'discourse'],['john',14,17,'discourse'],
  ['1-ne',1,7,'narrative'],['1-ne',8,8,'vision'],['1-ne',10,10,'prophecy'],['1-ne',11,14,'vision'],['1-ne',20,21,'prophecy'],['1-ne',22,22,'discourse'],['2-ne',1,1,'discourse'],['2-ne',4,4,'poetry'],['2-ne',5,5,'narrative'],['2-ne',7,8,'prophecy'],['2-ne',12,24,'prophecy'],['2-ne',25,30,'prophecy'],['jacob',5,5,'parable'],['jacob',7,7,'narrative'],['mosiah',2,5,'sermon'],['mosiah',12,16,'sermon'],['alma',5,5,'sermon'],['alma',7,7,'sermon'],['alma',12,13,'sermon'],['alma',32,34,'sermon'],['alma',36,42,'discourse'],['hel',13,15,'prophecy'],['3-ne',12,14,'sermon'],['3-ne',15,16,'discourse'],['3-ne',20,26,'prophecy'],['3-ne',27,27,'discourse'],['morm',7,9,'discourse'],['ether',12,12,'discourse'],['moro',7,7,'sermon'],['moro',8,9,'letter'],['moro',10,10,'discourse'],
  ['dc',76,76,'vision'],['dc',110,110,'vision'],['dc',121,123,'letter'],['dc',127,128,'letter'],['dc',135,135,'narrative'],['dc',137,138,'vision'],['moses',1,1,'vision'],['abr',3,3,'vision']];
// sermon-in-chapter notes where a chapter mixes forms; used only as a hint in the prompt
const NOTES={'luke.15':'Three parables answer one complaint (verses 1–2).','1-ne.8':'Lehi’s dream; 1 Nephi 11–15 gives the inspired interpretation, which may be used as a scriptural connection.','3-ne.11':'The risen Savior appears; this begins His ministry among the Nephites (3 Nephi 11–28).','dc.121':'Excerpts from a letter Joseph Smith wrote from Liberty Jail, March 1839.','ps.23':'A psalm of David according to its heading.'};
function genreOf(b,c,work){let g=BOOK_GENRE[b]||(work==='dc-testament'?'revelation':'narrative');for(const[x,a,z,gg]of CH_GENRE)if(x===b&&c>=a&&c<=z)g=gg;return g}
function profile(b,c,work){const g=genreOf(b,c,work);return{genre:g,genreName:GENRES[g][0],guidance:GENRES[g][1],emphasis:WORK_EMPHASIS[work]||'',note:NOTES[b+'.'+c]||''}}

/* ---------- passages and references ---------- */
// passage: {b, c1, v1, c2, v2}; v1/v2 = 0 means whole chapters; c1 only = one chapter; c1=0 = whole book
function parsePassage(arg,books){
  if(books[arg])return{b:arg,c1:0,c2:0,v1:0,v2:0};
  const m=String(arg).match(/^(.+?)-(\d+)(?:~(\d+))?(?:-(\d+)(?:-(\d+))?)?$/);if(!m||!books[m[1]])return null;
  const b=m[1],B=books[b],c1=+m[2],c2=m[3]?+m[3]:c1;if(c1<1||c2<c1||c2>B.ch.length)return null;
  let v1=m[4]?+m[4]:0,v2=m[5]?+m[5]:v1;if(c2!==c1){v1=0;v2=0}
  if(v1){const n=B.ch[c1-1];if(v1<1||v1>n)return null;v2=Math.min(Math.max(v2,v1),n);if(v1===1&&v2===n){v1=0;v2=0}}
  return{b,c1,c2,v1,v2}}
const passageArg=p=>p.c1?`${p.b}-${p.c1}${p.c2!==p.c1?'~'+p.c2:''}${p.v1?'-'+p.v1+(p.v2!==p.v1?'-'+p.v2:''):''}`:p.b;
function scopeOf(p){return!p.c1?'book':p.c2!==p.c1?'chapters':p.v1?'verses':'chapter'}
function bookName(b,books){return b==='dc'?'D&C':b==='ps'?'Psalm':books[b].name}
function chWord(b){return b==='dc'?'Section':'Chapter'}
function passageLabel(p,books){const n=bookName(p.b,books);if(!p.c1)return books[p.b].name;if(p.c2!==p.c1)return`${n} ${p.c1}–${p.c2}`;return p.v1?`${n} ${p.c1}:${p.v1}${p.v2!==p.v1?'–'+p.v2:''}`:`${n} ${p.c1}`}
// a ref inside a study: "5", "5-9" (in the study's chapter), "3.5-9" (chapter.verse), or "book.c.v[-v2]" / "book.c"
function parseRef(ref,ctx,books){
  const s=String(ref).trim().replace(/[–—]/g,'-');let m;
  if((m=s.match(/^(\d+)(?:-(\d+))?$/)))return{b:ctx.b,c:ctx.c,v1:+m[1],v2:m[2]?+m[2]:+m[1],local:true};
  if((m=s.match(/^(\d+)\.(\d+)(?:-(\d+))?$/)))return{b:ctx.b,c:+m[1],v1:+m[2],v2:m[3]?+m[3]:+m[2],local:true};
  if((m=s.match(/^([a-z0-9-]+?)\.(\d+)(?:\.(\d+)(?:-(\d+))?)?$/))&&books[m[1]])return{b:m[1],c:+m[2],v1:m[3]?+m[3]:0,v2:m[4]?+m[4]:(m[3]?+m[3]:0),local:false};
  return null}
function refLabel(r,books,short){if(!r)return'';const n=bookName(r.b,books);if(short&&r.local)return r.v1?(r.v2!==r.v1?`vv. ${r.v1}–${r.v2}`:`v. ${r.v1}`):'';return r.v1?`${n} ${r.c}:${r.v1}${r.v2!==r.v1?'–'+r.v2:''}`:`${n} ${r.c}`}
function refOk(r,books){if(!r||!books[r.b])return false;const B=books[r.b];if(r.c<1||r.c>B.ch.length)return false;if(!r.v1)return true;return r.v1>=1&&r.v2>=r.v1&&r.v2<=B.ch[r.c-1]}

/* ---------- quotation check ---------- */
const norm=s=>String(s).toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9' ]+/g,' ').replace(/\s+/g,' ').trim();
function quoteOk(quote,text){const t=norm(text);let at=0;for(const seg of String(quote).split(/\.\.\.|…/).map(norm).filter(Boolean)){const i=t.indexOf(seg,at);if(i<0)return false;at=i+seg.length}return true}

/* ---------- legacy v1 adapter ---------- */
function fromLegacy(r,ctx){if(!r)return null;if(r.schema>=2)return r;
  const out={schema:VERSION,book:ctx.b,chapter:ctx.c,passage_range:`${ctx.b}.${ctx.c}`,standard_work:ctx.work,genre:genreOf(ctx.b,ctx.c,ctx.work),meta:{origin:r.at?'generated-v1':'legacy',level:'quick'}};
  if(r.meaning)out.chapter_overview=r.meaning;
  if(r.story&&r.story.length)out.story_or_explanation={format:'narrative',retold:true,sections:[{paragraphs:r.story}]};// the short notes retell the chapter in plain modern words, so quoted speech is often paraphrased
  if(r.context)out.historical_context=[{label:'scripture',text:r.context}];
  if(r.outline&&r.outline.length)out.chapter_outline=r.outline.map(o=>{const m=String(o).match(/^\s*(?:vv?\.?\s*)?(\d+(?:\s*[–-]\s*\d+)?)\s*[:.)—–-]\s*(.+)$/);return m?{verses:m[1].replace(/\s/g,'').replace('–','-'),subject:m[2]}:{subject:String(o)}});
  if(r.key_terms&&r.key_terms.length)out.key_words=r.key_terms.map(t=>({term:t.term,in_passage:t.note}));
  if(r.principles&&r.principles.length)out.principles_and_doctrines=r.principles.map(p=>({text:p.text}));// short notes were not classified verse by verse, so no A/B/C label is claimed
  if(r.today&&r.today.length)out.modern_applications=r.today.map(t=>({text:t}));
  if(r.questions&&r.questions.length)out.reflection_questions=r.questions.map(q=>({q}));
  if(r.uncertainty)out.uncertainty=r.uncertainty;
  out.content_disclaimer=DISCLAIMER;return out}

/* ---------- validator ---------- */
// env: {books:{id:{ch:[verse counts],work,name}}, verses:(b,c)=>[text...] | null}
function wordCount(s){return String(s||'').trim().split(/\s+/).filter(Boolean).length}
function validate(st,env,opt={}){
  const E=[],W=[],books=env.books;const err=(p,m)=>E.push(p+': '+m),warn=(p,m)=>W.push(p+': '+m);
  if(!st||typeof st!=='object')return{ok:false,errors:['study: not an object'],warnings:[]};
  if(st.schema!==VERSION)err('schema','must be '+VERSION);
  const b=st.book,c=+st.chapter;if(!books[b])err('book','unknown book id '+b);else if(!(c>=1&&c<=books[b].ch.length))err('chapter','out of range');
  if(E.length)return{ok:false,errors:E,warnings:W};
  const ctx={b,c};const nV=books[b].ch[c-1];
  let lo=1,hi=nV;const pr=String(st.passage_range||'').match(/^[a-z0-9-]+\.(\d+)(?:\.(\d+)-(\d+))?$/);
  if(!pr||+pr[1]!==c)err('passage_range','must look like "'+b+'.'+c+'" or "'+b+'.'+c+'.1-10"');else if(pr[2]){lo=+pr[2];hi=+pr[3];if(lo<1||hi>nV||hi<lo)err('passage_range','verses out of range')}
  const work=books[b].work;if(st.standard_work&&st.standard_work!==work)err('standard_work','should be '+work);
  const verses=env.verses?env.verses(b,c):null;
  const text=(r)=>{if(!r)return null;if(r.b===b&&r.c===c&&verses)return verses.slice(r.v1-1,r.v2).join(' ');if(env.verses){const vs=env.verses(r.b,r.c);return vs?vs.slice(r.v1-1,r.v2).join(' '):null}return null};
  // a local ref must exist and sit inside the selected passage
  const local=(p,ref,{need=true}={})=>{if(ref==null||ref===''){if(need)err(p,'missing verse reference');return null}const r=parseRef(ref,ctx,books);
    if(!r){err(p,'cannot read reference "'+ref+'"');return null}
    if(!r.local||r.b!==b||r.c!==c){err(p,'"'+ref+'" is outside '+b+' '+c+' (cross-references belong in scripture_connections)');return null}
    if(!refOk(r,books)){err(p,'"'+ref+'" has verses that do not exist');return null}
    if(r.v1<lo||r.v2>hi){err(p,'"'+ref+'" is outside the selected verses '+lo+'-'+hi);return null}return r};
  const arr=(k)=>{const a=st[k];if(a==null)return[];if(!Array.isArray(a)){err(k,'must be a list');return[]}return a};
  const req=(p,o,keys)=>keys.forEach(k=>{if(o[k]==null||String(o[k]).trim()==='')err(p,'missing '+k)});
  // core sections
  for(const k of['chapter_overview','story_or_explanation','principles_and_doctrines','chapter_summary'])if(st[k]==null)err(k,'required section is missing');
  if(st.chapter_overview){const n=wordCount(st.chapter_overview);if(n<40||n>150)warn('chapter_overview',n+' words (aim for 60–120)')}
  const se=st.story_or_explanation;if(se){if(!GENRES[se.format]&&se.format!=='teachings')warn('story_or_explanation.format','unknown format '+se.format);
    if(!Array.isArray(se.sections)||!se.sections.length)err('story_or_explanation','needs sections');else se.sections.forEach((s,i)=>{const p='story_or_explanation.sections['+i+']';if(!Array.isArray(s.paragraphs)||!s.paragraphs.length)err(p,'needs paragraphs');if(s.verses)local(p,s.verses)})}
  arr('historical_context').forEach((h,i)=>{const p='historical_context['+i+']';req(p,h,['text']);if(h.label&&!CTX_LABEL[h.label]&&!LABELS[h.label])err(p,'label must be established, scholarly, uncertain or a content label')});
  // outline: ordered, in range, no overlaps; gaps are warnings
  let last=lo-1;arr('chapter_outline').forEach((o,i)=>{const p='chapter_outline['+i+']';req(p,o,['verses','subject','explanation']);const r=local(p,o.verses);if(!r)return;if(r.v1<=last)err(p,'overlaps or is out of order');else if(r.v1>last+1)warn(p,'verses '+(last+1)+'-'+(r.v1-1)+' are not covered');last=r.v2});
  if(st.chapter_outline&&st.chapter_outline.length&&last<hi)warn('chapter_outline','verses '+(last+1)+'-'+hi+' are not covered');
  arr('important_verses').forEach((v,i)=>{const p='important_verses['+i+']';req(p,v,['ref','why','takeaway']);const r=local(p,v.ref);
    if(r&&v.quote){const t=text(r);if(t!=null&&!quoteOk(v.quote,t))err(p,'quote does not match the scripture text of '+refLabel(r,books))}});
  if(st.important_verses&&(st.important_verses.length<2||st.important_verses.length>8))warn('important_verses',st.important_verses.length+' verses (aim for 3–5)');
  arr('key_words').forEach((k,i)=>{const p='key_words['+i+']';req(p,k,['term','definition','in_passage']);
    if(verses&&k.term&&!opt.skipTermCheck){const t=verses.slice(lo-1,hi).join(' ');if(!quoteOk(k.term,t))warn(p,'term "'+k.term+'" does not appear in the passage text')}});
  arr('deeper_understanding').forEach((d,i)=>{const p='deeper_understanding['+i+']';req(p,d,['ref','teaching','means','why']);local(p,d.ref)});
  arr('principles_and_doctrines').forEach((x,i)=>{const p='principles_and_doctrines['+i+']';req(p,x,['title','text','class']);if(x.class&&!PCLASS[x.class])err(p,'class must be explicit, inference or connection');
    const refs=x.refs||[];if(!refs.length&&x.class!=='connection')err(p,'needs supporting verse references');
    refs.forEach(rf=>{const r=parseRef(rf,ctx,books);if(r&&!r.local){if(x.class!=='connection')err(p,'only doctrinal connections may cite other chapters ('+rf+')');else if(!refOk(r,books))err(p,'reference "'+rf+'" does not exist')}else local(p,rf)})});
  arr('teachings_about_jesus_christ').forEach((x,i)=>{const p='teachings_about_jesus_christ['+i+']';req(p,x,['text','label']);if(x.label&&!LABELS[x.label])err(p,'unknown label '+x.label);
    (x.refs||[]).forEach(rf=>{const r=parseRef(rf,ctx,books);if(r&&!r.local){if(x.label==='scripture')err(p,'scripture-text claims must cite this passage');if(!refOk(r,books))err(p,'reference "'+rf+'" does not exist')}else local(p,rf)})});
  arr('scripture_connections').forEach((x,i)=>{const p='scripture_connections['+i+']';req(p,x,['ref','relation','text']);if(x.relation&&!RELATION[x.relation])err(p,'relation must be one of '+Object.keys(RELATION).join(', '));
    const r=parseRef(x.ref,ctx,books);if(!r||r.local)err(p,'needs a full reference like "john.1.1-3"');else if(!refOk(r,books))err(p,'"'+x.ref+'" does not exist');else if(r.b===b&&r.c===c)err(p,'points back into the same chapter');
    if(r&&x.quote){const t=text(r);if(t!=null&&!quoteOk(x.quote,t))err(p,'quote does not match '+refLabel(r,books))}});
  arr('modern_applications').forEach((x,i)=>{const p='modern_applications['+i+']';if(!x.text)req(p,x,['situation','connection','response'])});
  arr('reflection_questions').forEach((x,i)=>{const p='reflection_questions['+i+']';req(p,x,['q']);if(x.type&&!QTYPE[x.type])err(p,'type must be understanding, reflection or application')});
  if(st.personal_challenge)req('personal_challenge',st.personal_challenge,['today','why','reflection']);
  arr('knowledge_check').forEach((q,i)=>{const p='knowledge_check['+i+']';req(p,q,['type','q','explain','ref']);
    if(q.type==='tf'){if(typeof q.answer!=='boolean')err(p,'true/false answer must be true or false')}
    else{if(!Array.isArray(q.options)||q.options.length<2||q.options.length>5)err(p,'needs 2–5 options');else if(!(Number.isInteger(q.answer)&&q.answer>=0&&q.answer<q.options.length))err(p,'answer must be the index of the correct option');
      else if(new Set(q.options.map(norm)).size!==q.options.length)err(p,'options repeat')}
    local(p,q.ref)});
  const sm=st.chapter_summary;if(sm){if(typeof sm==='string')warn('chapter_summary','use the structured form');else{req('chapter_summary',sm,['central','lesson','christ','remember']);const n=wordCount([sm.central,sm.lesson,sm.christ].join(' '));if(n>110)warn('chapter_summary',n+' words (aim for 40–80)')}}
  arr('source_references').forEach((x,i)=>{const p='source_references['+i+']';req(p,x,['title','kind']);if(x.ref){const r=parseRef(x.ref,ctx,books);if(!r||!refOk(r,books))err(p,'reference does not exist')}});
  if(st.content_disclaimer!==DISCLAIMER)err('content_disclaimer','must be the standard disclaimer');
  return{ok:!E.length,errors:E,warnings:W}}

/* Runtime clean-up for generated studies: remove anything that failed a hard check
   (bad quotes become paraphrase notes, out-of-range items are dropped) and report what changed. */
function clean(st,env){const removed=[];const v=validate(st,env);if(v.ok)return{study:st,removed,warnings:v.warnings};
  const bad=new Set(v.errors.map(e=>e.split(':')[0]));
  const filt=(k)=>{if(!Array.isArray(st[k]))return;st[k]=st[k].filter((x,i)=>{const p=k+'['+i+']';if(bad.has(p)){if(k==='important_verses'&&x.quote&&v.errors.some(e=>e.startsWith(p)&&/quote/.test(e))&&!v.errors.some(e=>e.startsWith(p)&&!/quote/.test(e))){delete x.quote;removed.push(p+' quote');return true}removed.push(p);return false}return true})};
  ['historical_context','chapter_outline','important_verses','key_words','deeper_understanding','principles_and_doctrines','teachings_about_jesus_christ','scripture_connections','modern_applications','reflection_questions','knowledge_check','source_references'].forEach(filt);
  if(st.story_or_explanation&&Array.isArray(st.story_or_explanation.sections))st.story_or_explanation.sections.forEach((s,i)=>{if(bad.has('story_or_explanation.sections['+i+']'))delete s.verses});
  st.content_disclaimer=DISCLAIMER;const v2=validate(st,env);return{study:st,removed,warnings:v2.warnings,errors:v2.errors}}

/* ---------- generation prompt ---------- */
const SCHEMA_SPEC=`{
 "schema": 2, "book": "<book id>", "chapter": <number>, "passage_range": "<book>.<chapter>" or "<book>.<chapter>.<v1>-<v2>",
 "standard_work": "<work id>", "genre": "<genre id>", "chapter_title": "short title",
 "chapter_overview": "60-120 words: what it is about, central message, major themes, why it matters",
 "story_or_explanation": {"format": "<genre id>", "sections": [{"heading": "optional subheading", "verses": "1-5", "paragraphs": ["short paragraphs covering every major event or teaching in order"]}]},
 "historical_context": [{"label": "established|scholarly|uncertain", "text": "only context that helps explain the passage"}],
 "chapter_outline": [{"verses": "1-5", "subject": "", "explanation": "", "key": "important teaching or event"}],
 "important_verses": [{"ref": "26", "quote": "exact words copied from the verse, or omit", "why": "", "takeaway": "one memorable lesson", "deeper": "doctrine, symbolism or implication"}],
 "key_words": [{"term": "word exactly as in the text", "definition": "simple definition", "in_passage": "meaning here", "background": "historical or original-language note only if reliable, else omit"}],
 "deeper_understanding": [{"ref": "48", "teaching": "", "means": "", "not_mean": "a common misreading, only if real", "why": ""}],
 "principles_and_doctrines": [{"title": "", "text": "1-2 paragraphs", "refs": ["3-12"], "significance": "", "class": "explicit|inference|connection"}],
 "teachings_about_jesus_christ": [{"text": "", "refs": ["10-11"], "label": "scripture|church|connection|insight"}],
 "scripture_connections": [{"ref": "john.10.11-14", "relation": "reinforces|expands|contrasts|fulfills|parallels", "text": "how they relate"}],
 "modern_applications": [{"situation": "", "connection": "", "response": ""}],
 "reflection_questions": [{"q": "", "type": "understanding|reflection|application"}],
 "personal_challenge": {"today": "one specific, achievable, safe action", "why": "", "reflection": "one short question"},
 "knowledge_check": [{"type": "mc|tf|scenario", "q": "", "options": ["..."], "answer": <index, or true/false for tf>, "explain": "", "ref": "5"}],
 "chapter_summary": {"central": "", "lesson": "", "christ": "", "remember": "one sentence"},
 "source_references": [{"title": "only sources given to you below", "kind": "church|manual|scripture", "ref": "optional book.c.v"}],
 "content_disclaimer": "${DISCLAIMER}"
}`;
function buildPrompt(ctx){
  // ctx: {b, c, work, bookName, label, verses:[text], v1, v2, head (official chapter summary), sources:[strings], scope}
  const P=profile(ctx.b,ctx.c,ctx.work);const lo=ctx.v1||1,hi=ctx.v2||ctx.verses.length;
  const text=ctx.verses.slice(lo-1,hi).map((t,i)=>(lo+i)+' '+t).join('\n');
  return`You are the study engine of PROJECT LIAHONA, a Latter-day Saint scripture study app. Write a study of ${ctx.label} that helps readers UNDERSTAND what it says, see its CONTEXT, DISCOVER its teachings, recognize what it teaches about JESUS CHRIST, and APPLY it. Simple language, deep understanding: clear conversational English, explain hard ideas instead of removing them, short paragraphs, no preaching, no generic spiritual filler, no repetition.

PASSAGE: ${ctx.label} (${ctx.bookName}, ${P.genreName.toLowerCase()})
${ctx.scope==='verses'?`Only verses ${lo}-${hi} are selected. Stay inside them; the rest of the chapter is context only.\n`:''}${ctx.head?`Official chapter heading (Church edition): ${ctx.head}\n`:''}
ADAPT TO THE SCRIPTURE
- ${P.emphasis}
- Genre "${P.genre}": ${P.guidance}${P.note?`\n- Note: ${P.note}`:''}
- Leave out a section (omit the key or use an empty list) when the passage does not warrant it. Never pad a section.

ACCURACY RULES (mandatory)
1. Scripture comes first. Never contradict the passage. Never invent events, dates, places, customs, authorship, doctrines or quotations.
2. Quotes: the "quote" fields must be copied exactly from the verse text below (King James / Latter-day Saint edition wording). If unsure, omit the quote and paraphrase in the other fields. A validator will reject any quote that does not match.
3. References: local references are verse numbers in this chapter ("5" or "5-9") and must fall inside the passage. Cross-references use "bookid.chapter.verse" ids from this list only: ${ctx.bookIds||'gen, ex, ps, isa, matt, luke, john, rom, heb, 1-ne, 2-ne, mosiah, alma, 3-ne, moro, dc, moses'}. Only cite a cross-reference you are certain says what you claim.
4. Labels: "scripture" = what the passage explicitly says; "church" = what an official Church source teaches (only when you are certain such teaching exists; do not quote it); "connection" = what other scriptures explain; "insight" = a reasoned interpretation. Principles: "explicit" only if directly stated; "inference" for reasonable conclusions; "connection" for doctrine supported elsewhere.
5. History: say "uncertain" or "scholarly" when it is not established.
6. Original languages: include Hebrew or Greek only when reliable and relevant; never present one possible meaning as the only meaning; never invent etymologies.
7. Christ: make the Christ section genuinely Christ-centered, but do not force a Christological reading the text does not support.
8. Knowledge check answers must be established by the passage; test understanding, not trivia.
9. Never present this study as official Church commentary or revelation. source_references may list only the sources given below, or be empty.
10. Applications: realistic situations (family, friends, school, work, struggles, service, forgiveness, Church), no assumptions about the reader, no shallow motivational advice.

Before answering, check: accurate to the passage, all major events/teachings covered, verse ranges correct, quotes exact, history supported, doctrine separated from interpretation, cross-references relevant, answers correct, stays inside the passage. Revise anything that fails.
${ctx.sources&&ctx.sources.length?`\nSources the app knows cite this passage (titles only; you have not read them, so do not describe their content):\n${ctx.sources.map(s=>'- '+s).join('\n')}\n`:''}
PASSAGE TEXT
${text}

Return JSON only, matching this shape:
${SCHEMA_SPEC.replace('<book id>',ctx.b).replace('<work id>',ctx.work).replace(/<genre id>/g,P.genre)}`}

/* ---------- renderer ---------- */
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
// light inline formatting: **bold** only
const fmt=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
function render(st,o){
  // o: {books, mode, ic, done:{qk:{i:choice}}, sourcesHtml, extraHtml:{section:html}}
  const books=o.books,mode=o.mode||'deep',ic=o.ic||(()=>''),ctx={b:st.book,c:+st.chapter};
  const R=(ref,short)=>{const r=parseRef(ref,ctx,books);if(!r||!refOk(r,books))return esc(ref);return`<a class="sref" href="#read-${r.b}-${r.c}${r.v1?'-'+r.v1:''}">${esc(refLabel(r,books,short))}</a>`};
  const refs=(a,short)=>Array.isArray(a)&&a.length?`<span class="srefs">${a.map(x=>R(x,short)).join(', ')}</span>`:'';
  const tag=k=>LABELS[k]?`<span class="stag st-${k}" title="${esc(LABELS[k][1])}">${esc(LABELS[k][0])}</span>`:'';
  const show=k=>{const s=SECTIONS.find(x=>x[0]===k);return s&&s[2].includes(mode)};
  const has=k=>{const v=st[k];return v!=null&&(!Array.isArray(v)||v.length)&&(typeof v!=='object'||Array.isArray(v)||Object.keys(v).length)};
  const open=k=>mode!=='deep'||['chapter_overview','story_or_explanation','principles_and_doctrines','chapter_summary','knowledge_check'].includes(k);
  const sec=(k,body,cls='')=>{const t=SECTIONS.find(x=>x[0]===k)[1];return`<details class="ss ss-${k} ${cls}" ${open(k)?'open':''}><summary><span>${esc(t)}</span>${ic('next')}</summary><div class="ssb">${body}</div></details>`};
  const quick=mode==='quick',legacy=st.meta&&st.meta.level==='quick';
  const out=[];
  const B={
    chapter_overview:()=>`<p class="lead">${fmt(st.chapter_overview)}</p>`,
    story_or_explanation:()=>{const se=st.story_or_explanation;return (se.retold?'<p class="small muted sretold">Retold in plain words. Words in quotation marks may be paraphrased, so read the chapter for the exact wording.</p>':'')+se.sections.map(s=>`${s.heading||s.verses?`<h4 class="ssh">${esc(s.heading||'')}${s.verses?` <span class="vr">${R(s.verses,true)}</span>`:''}</h4>`:''}${s.paragraphs.map(p=>`<p>${fmt(p)}</p>`).join('')}`).join('')},
    historical_context:()=>st.historical_context.map(h=>`<div class="sctx"><p>${h.label&&CTX_LABEL[h.label]?`<span class="stag st-${h.label}">${CTX_LABEL[h.label]}</span> `:''}${fmt(h.text)}</p></div>`).join(''),
    chapter_outline:()=>`<ol class="soutline">${st.chapter_outline.map(x=>`<li><span class="vr">${x.verses?R(x.verses,true):''}</span><div><b>${esc(x.subject)}</b>${x.explanation?`<p>${fmt(x.explanation)}</p>`:''}${x.key?`<p class="small key">${ic('spark')} ${fmt(x.key)}</p>`:''}</div></li>`).join('')}</ol>`,
    important_verses:()=>st.important_verses.map(v=>`<div class="siv"><p class="ivref">${R(v.ref)}</p>${v.quote?`<blockquote class="ivq">“${esc(v.quote)}” ${tag('scripture')}</blockquote>`:''}<dl><dt>Why it matters</dt><dd>${fmt(v.why)}</dd><dt>Key takeaway</dt><dd><b>${fmt(v.takeaway)}</b></dd>${v.deeper?`<dt>Deeper understanding</dt><dd>${fmt(v.deeper)}</dd>`:''}</dl></div>`).join(''),
    key_words:()=>`<dl class="skw">${st.key_words.map(k=>`<dt>${esc(k.term)}</dt><dd>${k.definition?`<p><span class="muted">Meaning:</span> ${fmt(k.definition)}</p>`:''}${k.in_passage?`<p><span class="muted">${k.definition?'Here:':''}</span> ${fmt(k.in_passage)}</p>`:''}${k.background?`<p class="small">${fmt(k.background)}</p>`:''}</dd>`).join('')}</dl>`,
    deeper_understanding:()=>st.deeper_understanding.map(d=>`<div class="sdu"><p class="ivref">${R(d.ref)} · <b>${esc(d.teaching)}</b></p><dl><dt>What it means</dt><dd>${fmt(d.means)}</dd>${d.not_mean?`<dt>What it does not necessarily mean</dt><dd>${fmt(d.not_mean)}</dd>`:''}<dt>Why it matters</dt><dd>${fmt(d.why)}</dd></dl></div>`).join(''),
    principles_and_doctrines:()=>`<div class="sprin">${st.principles_and_doctrines.map(p=>{const c=PCLASS[p.class];return`<div class="spr"><p class="sprt">${c?`<span class="pcls pc-${p.class}" title="${esc(c[2])}">${c[0]}</span>`:''}<b>${esc(p.title||'')}</b>${p.title?'':fmt(p.text)}</p>${p.title?`<p>${fmt(p.text)}</p>`:''}${!quick&&p.significance?`<p class="small">${fmt(p.significance)}</p>`:''}${c||(p.refs&&p.refs.length)?`<p class="small muted">${c?esc(c[1]):''}${c&&p.refs&&p.refs.length?' · ':''}${refs(p.refs,true)}</p>`:''}</div>`}).join('')}</div>`,
    teachings_about_jesus_christ:()=>st.teachings_about_jesus_christ.map(x=>`<div class="sjc"><p>${tag(x.label)} ${fmt(x.text)} ${refs(x.refs,true)}</p></div>`).join(''),
    scripture_connections:()=>st.scripture_connections.map(x=>`<div class="scx"><p class="ivref">${R(x.ref)} <span class="rel">${esc(RELATION[x.relation]||'')}</span></p>${x.quote?`<blockquote class="ivq">“${esc(x.quote)}”</blockquote>`:''}<p>${fmt(x.text)}</p></div>`).join(''),
    modern_applications:()=>st.modern_applications.map(x=>x.text?`<div class="sapp"><p>${fmt(x.text)}</p></div>`:`<div class="sapp"><dl><dt>Situation</dt><dd>${fmt(x.situation)}</dd><dt>Scripture connection</dt><dd>${fmt(x.connection)}</dd><dt>Practical response</dt><dd>${fmt(x.response)}</dd></dl></div>`).join('')+`<p class="tiny muted">${tag('application')} Ideas for living the teachings. Your own circumstances and the Spirit’s guidance come first.</p>`,
    reflection_questions:()=>`<ol class="sq">${st.reflection_questions.map((q,i)=>`<li>${q.type?`<span class="qt">${QTYPE[q.type]}</span> `:''}${fmt(q.q)}${o.onPonder?` <button class="chip sm" data-ponder="${i}">${ic('pen')} Write</button>`:''}</li>`).join('')}</ol>`,
    personal_challenge:()=>{const c=st.personal_challenge;return`<div class="schal"><p class="kicker">Today’s challenge</p><p class="ct">${fmt(c.today)}</p><p class="small"><b>Why it matters.</b> ${fmt(c.why)}</p><p class="small"><b>Afterward, reflect:</b> ${fmt(c.reflection)}</p>${o.onChallenge?`<button class="btn sm" id="schal-done">${ic('check')} ${o.challengeDone?'Done · add another thought':'I did it'}</button>`:''}</div>`},
    knowledge_check:()=>`<div class="skc">${st.knowledge_check.map((q,i)=>{const opts=q.type==='tf'?['True','False']:q.options;const ans=q.type==='tf'?(q.answer?0:1):q.answer;const pick=o.done&&o.done[i];
      return`<div class="kq" data-i="${i}" data-a="${ans}"${pick!=null?` data-lock="1" data-ok="${pick===ans?1:0}"`:''}><p class="kqn">Question ${i+1} of ${st.knowledge_check.length}${q.type==='scenario'?' · Scenario':q.type==='tf'?' · True or false':''}</p><p class="kqt">${fmt(q.q)}</p>${opts.map((x,j)=>`<button class="opt${pick!=null?(j===ans?' ok':j===pick?' no':''):''}" data-j="${j}" ${pick!=null?'disabled':''}><span class="lt">${'ABCDE'[j]}</span><span>${esc(x)}</span></button>`).join('')}<div class="kfb" ${pick!=null?'':'hidden'}><p><b>${pick===ans?'Correct.':'The answer is '+esc(opts[ans])+'.'}</b> ${fmt(q.explain)} ${R(q.ref)}</p></div></div>`}).join('')}<p class="kscore small muted" aria-live="polite"></p></div>`,
    chapter_summary:()=>{const s=st.chapter_summary;if(typeof s==='string')return`<p>${fmt(s)}</p>`;return`<div class="ssum"><p>${fmt(s.central)}</p><p>${fmt(s.lesson)}</p><p>${fmt(s.christ)}</p><p class="remember">“${esc(s.remember)}”</p></div>`},
    source_references:()=>`<ul class="ssrc">${st.source_references.map(x=>`<li>${esc(x.title)}${x.ref?' · '+R(x.ref):''}${x.url?` <a href="${esc(x.url)}" target="_blank" rel="noopener">${ic('ext')}</a>`:''}</li>`).join('')}</ul>`};
  for(const[k]of SECTIONS){if(!show(k))continue;const extra=o.extraHtml&&o.extraHtml[k];if(!has(k)&&!extra)continue;let body=has(k)?B[k]():'';if(extra)body+=extra;out.push(sec(k,body))}
  if(st.uncertainty)out.push(`<p class="tiny muted">${esc(st.uncertainty)}</p>`);
  if(!out.length)out.push(`<p class="small muted">${mode==='interactive'?'There are no interactive activities for this passage yet.':'Nothing to show in this mode yet.'}</p>`);
  return`<div class="study-body mode-${mode}${legacy?' is-legacy':''}">${out.join('')}<p class="sdisc">${esc(DISCLAIMER)}</p></div>`}
// interactive behavior; hooks: {onAnswer(i,correct), onComplete(score,total), onChallenge(), onPonder(i)}
function bind(root,h={}){
  root.querySelectorAll('.kq').forEach(q=>q.querySelectorAll('.opt').forEach(btn=>btn.onclick=()=>{if(q.dataset.lock)return;q.dataset.lock=1;const a=+q.dataset.a,j=+btn.dataset.j,ok=a===j;q.dataset.ok=ok?1:0;
    q.querySelectorAll('.opt').forEach(x=>{x.disabled=true;if(+x.dataset.j===a)x.classList.add('ok')});if(!ok)btn.classList.add('no');
    const fb=q.querySelector('.kfb');fb.hidden=false;const b=fb.querySelector('b');if(b)b.textContent=ok?'Correct.':'Not quite. The answer is '+q.querySelectorAll('.opt')[a].querySelector('span:last-child').textContent+'.';
    h.onAnswer&&h.onAnswer(+q.dataset.i,ok,j);const all=[...root.querySelectorAll('.kq')];if(all.every(x=>x.dataset.lock)){const sc=all.filter(x=>x.dataset.ok==='1').length;const k=root.querySelector('.kscore');if(k)k.textContent=`You answered ${sc} of ${all.length} correctly.`;h.onComplete&&h.onComplete(sc,all.length)}}));
  const cd=root.querySelector('#schal-done');if(cd&&h.onChallenge)cd.onclick=()=>h.onChallenge();
  root.querySelectorAll('[data-ponder]').forEach(b=>b.onclick=()=>h.onPonder&&h.onPonder(+b.dataset.ponder))}

return{VERSION,DISCLAIMER,LABELS,PCLASS,SECTIONS,MODES,GENRES,WORK_EMPHASIS,genreOf,profile,parsePassage,passageArg,passageLabel,scopeOf,chWord,parseRef,refLabel,refOk,quoteOk,fromLegacy,validate,clean,buildPrompt,render,bind}});
