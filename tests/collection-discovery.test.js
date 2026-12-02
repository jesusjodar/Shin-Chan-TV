const assert=require('node:assert'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../app/app.js'),'utf8');
const part=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);assert(i>=0&&j>i);return source.slice(i,j);};
function node(tag){return {tag,children:[],parentNode:null,hidden:false,dataset:{},style:{},classList:{toggle(){}},
 appendChild(child){child.parentNode=this;this.children.push(child);return child;},contains(child){return this===child||this.children.some(x=>x.contains?x.contains(child):x===child);},remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(x=>x!==this);this.parentNode=null;},
 setAttribute(){},querySelector(selector){return selector==='.carousel'?this.children.find(x=>x.className==='carousel')||null:null;},
 get textContent(){return this._text||'';},set textContent(value){this._text=value;this.children=[];}};}
const host=node('main'),episodeSection=node('section'),episodeCarousel=node('div'),dotNav=node('nav');
episodeSection.id='shelf-episodes';episodeSection.appendChild(episodeCarousel);host.appendChild(episodeSection);
const nodes={'shelves':host,'shelf-episodes':episodeSection,'rowDots':dotNav};
const pending=[],loads=[],context={collectionsLoading:false,collectionsRetry:null,activeRow:0,focusedId:1,episodes:[{id:1}],rowDots:null,
 shelves:[{id:'episodes',title:'Todos los episodios',items:[],index:0,element:episodeSection,carousel:episodeCarousel}],
 document:{activeElement:{},getElementById:id=>nodes[id]||null,createElement:node,querySelector:()=>null,querySelectorAll:()=>[]},
 $:id=>nodes[id]||null,api:(path,done)=>{assert.equal(path,'/collections');pending.push(done);},
 button:(label,fn)=>{const b=node('button');b.textContent=label;b.onclick=fn;return b;},
 releaseShapes(){},
 loadCollection:s=>loads.push(s.id),alignRow(){},paintTitleWords(){},focusEpisode(){},refreshRowDots(){
  context.rowDots=[];dotNav.textContent='';context.shelves.forEach(()=>{const d=node('span');context.rowDots.push(d);dotNav.appendChild(d);});
 }};
vm.createContext(context);
vm.runInContext(part('function showCollectionsRetry(err){','function initShelves(){'),context);
context.discoverCollections();pending.shift()(new Error('offline'));
assert(context.collectionsRetry,'A failed discovery must expose retry');
const retryButton=context.collectionsRetry.carousel.children[0];assert.equal(typeof retryButton.onclick,'function');
retryButton.onclick();assert.equal(pending.length,1,'Retry sends a new discovery request');
pending.shift()(null,[{id:'navidad',title:'Navidad'},{id:'custom/path',title:'Nueva colección'}]);
assert.deepEqual(context.shelves.map(s=>s.id),['episodes','navidad','custom/path']);
assert.deepEqual(loads,['navidad','custom/path']);assert.equal(context.rowDots.length,3);
assert.equal(context.collectionsRetry,null);
console.log('OK: failed collection discovery retries and creates arbitrary remote shelves without blocking episodes.');
