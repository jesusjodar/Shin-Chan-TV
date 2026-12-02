'use strict';
function payloads(html) {
  var result = [], re = /self\.__next_f\.push\((\[1,.*?\])\)<\/script>/g, m;
  while ((m = re.exec(html))) { try { result.push(JSON.parse(m[1])[1]); } catch (_) {} }
  if (!result.length) throw new Error('La web no ha enviado el catálogo.');
  return result.join('');
}
function seasons(html) {
  var text;try{text=payloads(html);}catch(_){text=html;}var re = /(?:"href":"|href=")\/seasons\/(\d+)(?:"|\?)/g, m, ids = [];
  while ((m = re.exec(text))) if (ids.indexOf(+m[1]) < 0) ids.push(+m[1]);
  if (!ids.length) throw new Error('No se encontraron temporadas.');
  return ids.sort(function(a,b){ return a-b; });
}
function walk(value, fn, records, seen) {
  seen = seen || {};
  if (typeof value === 'string' && records) {
    var reference = /^\$L?([a-f0-9]+)$/.exec(value);
    if (reference && !seen[reference[1]]) {seen[reference[1]]=true; walk(records[reference[1]], fn, records, seen);}
    return;
  }
  if (!value || typeof value !== 'object') return;
  fn(value);
  Object.keys(value).forEach(function(k){ walk(value[k], fn, records, seen); });
}
function episodes(html, season) {
  var results = [], seen = {}, records = {};
  var text;try{text=payloads(html);}catch(_){return htmlEpisodes(html,season);}
  text.split('\n').forEach(function(line){
    var colon=line.indexOf(':');
    try {records[line.slice(0,colon)] = JSON.parse(line.slice(colon+1));} catch (_) {}
  });
  text.split('\n').forEach(function(line){
    var colon = line.indexOf(':'), tree;
    try { tree = JSON.parse(line.slice(colon + 1)); } catch (_) { return; }
    walk(tree, function(v){
      if (!Array.isArray(v) || !v[3] || typeof v[3].href !== 'string') return;
      var match = new RegExp('^/seasons/' + season + '/(\\d+)$').exec(v[3].href);
      if (!match || seen[match[1]]) return;
      var titles = [], thumbnail = '';
      walk(v[3].children, function(n){
        if (Array.isArray(n) && n[1] === 'li' && n[3] && typeof n[3].children === 'string') titles.push(n[3].children);
        if (n.src && /^\/thumbnails\//.test(n.src)) thumbnail = n.src;
      }, records);
      if (!titles.length) return;
      seen[match[1]] = true;
      results.push({season:season,id:+match[1],title:titles.join(' · '),headline:titles[0],description:titles.slice(1).join(' · '),thumbnail:thumbnail});
    }, records);
  });
  if (!results.length) return htmlEpisodes(html,season);
  return results.sort(function(a,b){return a.id-b.id;});
}
function video(html, season, episodeId) {
  var page=/https:\/\/shinchaneros\.tv\/seasons\/(\d+)\/(\d+)/.exec(html);
  if(Number.isInteger(season)&&Number.isInteger(episodeId)) {
    if(page&&(+page[1]!==season||+page[2]!==episodeId))throw new Error('La página no corresponde al episodio solicitado.');
    function matches(link){
      var m=typeof link==='string'&&/^https:\/\/play\.shinchaneros\.tv\/(\d+)x(\d+)\.mp4$/.exec(link);
      return m&&+m[1]===season&&+m[2]===episodeId;
    }
    var data=records(html),selectedUrl=null;
    Object.keys(data).forEach(function(k){walk(data[k],function(v){
      if(v.id===episodeId&&matches(v.videoUrl))selectedUrl=v.videoUrl;
    },data);});
    if(selectedUrl)return selectedUrl;
    var selected=/<source\b[^>]*\bsrc="(https:\/\/play\.shinchaneros\.tv\/[^"\s]+\.mp4)"/.exec(html);
    if(selected&&matches(selected[1]))return selected[1];
    throw new Error('No se encontró el vídeo del episodio solicitado.');
  }
  var source=/<source\b[^>]*\bsrc="(https:\/\/play\.shinchaneros\.tv\/[^"\s]+\.mp4)"/.exec(html);
  if(source)return source[1];
  var match = /"(?:videoUrl|src)":"(https:\/\/play\.shinchaneros\.tv\/[^"\s]+\.mp4)"/.exec(payloads(html));
  if (!match) throw new Error('Este episodio no tiene un enlace MP4 disponible.');
  return match[1];
}
function records(html) {
  var result={};payloads(html).split('\n').forEach(function(line){var colon=line.indexOf(':');try{result[line.slice(0,colon)]=JSON.parse(line.slice(colon+1));}catch(_) {}});return result;
}
function movies(html) {
  var modern=movieCards(html), all=movieListData(html,modern);if(all.length)return all;if(modern.length)return modern;
  var data=records(html),result=[],seen={};
  Object.keys(data).forEach(function(k){walk(data[k],function(v){
    if(!Array.isArray(v)||!v[3]||typeof v[3].href!=='string')return;
    var match=/^\/movies\/([a-z0-9-]+)$/.exec(v[3].href);if(!match||seen[match[1]])return;
    var title='',poster='';walk(v[3].children,function(n){
      if(n.src&&/^\/posters\/[a-z0-9-]+\.webp$/.test(n.src))poster=n.src;
      if(Array.isArray(n)&&n[1]==='p'&&n[3]&&typeof n[3].children==='string')title=n[3].children;
    },data);
    if(!title||!poster)return;seen[match[1]]=true;
    result.push({kind:'movie',slug:match[1],title:title,headline:title,description:'',thumbnail:poster});
  },data);});
  if(!result.length)throw new Error('No se encontraron películas.');return result.reverse();
}
function item(season,id,titles,thumbnail) {
  if(!Number.isInteger(season)||season<1||!Number.isInteger(id)||id<1||!Array.isArray(titles)||!titles.length||!titles.every(function(t){return typeof t==='string';})||!/^\/thumbnails\/\d+x\d+\.webp$/.test(thumbnail))throw new Error('Datos de episodio inválidos.');
  return {season:season,id:id,title:titles.join(' · '),headline:titles[0],description:titles.slice(1).join(' · '),thumbnail:thumbnail};
}
function favorites(text) {
  var data=JSON.parse(text);if(!Array.isArray(data.ranking))throw new Error('El ranking no está disponible.');
  return data.ranking.map(function(e,i){var result=item(e.seasonId,e.episodeId,e.titles,e.thumbnail);
    if(!Number.isInteger(e.favoriteCount)||e.favoriteCount<0)throw new Error('Recuento de favoritos inválido.');
    result.rank=i+1;result.likes=e.favoriteCount;return result;
  });
}
function description(html) {
  var match=/"name":"description","content":("(?:[^"\\]|\\.)*")/.exec(payloads(html));return match?JSON.parse(match[1]):'';
}
function decodeEntities(text) { return text.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>'); }
// Enumerate categories from the site's navigation cards; never keep category names in the service.
function collections(html) {
  var result=[], sections=html.match(/<section\b[^>]*class="[^"]*\bsection\b[^>]*>[\s\S]*?<\/section>/g)||[];
  sections.forEach(function(block){
    var heading=/<h2\b[^>]*class="[^"]*\bsection__title\b[^>]*>([\s\S]*?)<\/h2>/.exec(block);
    var title=heading&&decodeEntities(heading[1].replace(/<span\b[^>]*class="[^"]*\bstamp\b[^>]*>[\s\S]*?<\/span>/g,'').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim());
    if(!title)return;
    if(/href="\/movies"/.test(block))result.push({id:'movies',title:title});
    else if(/href="\/favoritos"/.test(block))result.push({id:'favorites',title:title});
    var re=/<a\b([^>]*\bhref="\/([a-z0-9-]+)"[^>]*)>([\s\S]*?)<\/a>/g,m;
    while((m=re.exec(block))){
      if (!/class="[^"]*\bspecial\b/.test(m[1])) continue;
      var cardTitle=/<span\b[^>]*class="[^"]*\bspecial__title\b[^>]*>([^<]+)<\/span>/.exec(m[3]);
      if(cardTitle)result.push({id:m[2],title:decodeEntities(cardTitle[1].trim())});
    }
  });
  if(!result.length) throw new Error('No se encontraron colecciones en la portada.');
  return result;
}
function collectionItems(html) {
  var result=[], seen={}, re=/<a\b([^>]*\bhref="\/seasons\/(\d+)\/(\d+)"[^>]*)>([\s\S]*?)<\/a>/g,m;
  while((m=re.exec(html))) {
    var season=+m[2], id=+m[3], key=season+'/'+id;
    if(seen[key]) continue;
    var label=/\baria-label="([^"]+)"/.exec(m[1]), title=label&&decodeEntities(label[1]).replace(/^Ver\s+/,'');
    title=title&&title.indexOf(':')>=0?title.slice(title.indexOf(':')+1).trim():title;
    var image=/srcSet="([^"]+)"/.exec(m[4]), thumb='';
    if(image) { var encoded=/url=([^&]+)/.exec(image[1]); if(encoded) { try { thumb=decodeURIComponent(encoded[1]); } catch(_) {} } }
    if(!title||!/^\/thumbnails\/\d+x\d+\.webp$/.test(thumb)) continue;
    seen[key]=true;result.push({season:season,id:id,title:title,headline:title,description:'',thumbnail:thumb});
  }
  if(!result.length) throw new Error('Esta colección no contiene episodios.');
  return result;
}
function thumbFrom(attrs) {var m=/srcSet="([^"]+)"/.exec(attrs),encoded=m&&/url=([^&]+)/.exec(m[1]);if(!encoded)return '';try{return decodeURIComponent(encoded[1]);}catch(_){return ''}}
function htmlEpisodes(html,season) {
  var result=[],seen={},re=new RegExp('<a\\b([^>]*\\bhref="/seasons/'+season+'/(\\d+)"[^>]*)>([\\s\\S]*?)</a>','g'),m;
  while((m=re.exec(html))){var id=+m[2],label=/aria-label="([^"]+)"/.exec(m[1]),alt=/alt="([^"]+)"/.exec(m[3]);var raw=label?label[1]:alt&&alt[1],title=raw&&decodeEntities(raw).replace(/^(?:Reproducir|Ver)\s+/,'');
    title=title&&title.indexOf(':')>=0?title.slice(title.indexOf(':')+1).trim():title;
    var thumb=thumbFrom(m[3]);if(seen[id]||!title||!/^\/thumbnails\/\d+x\d+\.webp$/.test(thumb))continue;
    seen[id]=true;result.push({season:season,id:id,title:title,headline:title,description:'',thumbnail:thumb});}
  if(!result.length)throw new Error('No se encontraron episodios.');return result.sort(function(a,b){return a.id-b.id;});
}
function movieCards(html) {
  var result=[],seen={},re=/<a\b([^>]*\bhref="\/movies\/([a-z0-9-]+)"[^>]*)>([\s\S]*?)<\/a>/g,m;
  while((m=re.exec(html))){var slug=m[2],label=/aria-label="([^"]+)"/.exec(m[1]),name=/<span\b[^>]*class="[^"]*\bfilm__title\b[^>]*>([^<]+)<\/span>/.exec(m[3]);
    var title=name?decodeEntities(name[1].trim()):label&&decodeEntities(label[1]).replace(/^Ver\s+/,'').replace(/^Shin Chan:\s*/,'').replace(/\s*\(\d{4}\)$/,'');
    var poster=thumbFrom(m[3]).replace('/thumbnails/','/posters/');
    if(seen[slug]||!title||!/^\/posters\/[a-z0-9-]+\.webp$/.test(poster))continue;
    seen[slug]=true;result.push({kind:'movie',slug:slug,title:title,headline:title,description:'',thumbnail:poster});}
  return result;
}
function movieListData(html,cards) {
  var text;try{text=payloads(html);}catch(_){return [];}var marker='"itemListElement":[',at=text.indexOf(marker);if(at<0)return [];
  var start=at+marker.length-1,depth=0,inString=false,escaped=false,end=-1;
  for(var i=start;i<text.length;i++){var ch=text[i];if(inString){if(escaped)escaped=false;else if(ch==='\\')escaped=true;else if(ch==='"')inString=false;continue;}if(ch==='"'){inString=true;continue;}if(ch==='[')depth++;else if(ch===']'&&--depth===0){end=i+1;break;}}
  if(end<0)return [];
  var rows;try{rows=JSON.parse(text.slice(start,end));}catch(_){return [];}if(!Array.isArray(rows))return [];
  var bySlug={};cards.forEach(function(c){bySlug[c.slug]=c;});var result=[];
  rows.slice().reverse().forEach(function(row){var slug=(row.url||'').match(/^https:\/\/shinchaneros\.tv\/movies\/([a-z0-9-]+)$/);if(!slug)return;slug=slug[1];var card=bySlug[slug],title=card&&card.title;
    if(!title&&typeof row.name==='string')title=decodeEntities(row.name.replace(/^Shin Chan(?::|\s)+/i,''));
    var poster=card&&card.thumbnail||'/posters/'+slug+'.webp';if(!title)return;
    result.push({kind:'movie',slug:slug,title:title,headline:title,description:'',thumbnail:poster});});
  return result;
}
module.exports = {seasons:seasons,episodes:episodes,video:video,movies:movies,favorites:favorites,description:description,collections:collections,collectionItems:collectionItems};
