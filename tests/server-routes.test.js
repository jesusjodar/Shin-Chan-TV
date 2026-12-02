'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
process.env.SHINCHAN_TEST='1';const svc=require('../service/server'),base=path.join(__dirname,'fixtures');delete process.env.SHINCHAN_TEST;
const fixture={
  '/':fs.readFileSync(base+'/home-current.html','utf8'),
  '/movies':fs.readFileSync(base+'/movies-current.html','utf8'),
  '/api/favorites/ranking?limit=9':fs.readFileSync(base+'/ranking-current.json','utf8'),
  '/navidad':fs.readFileSync(base+'/navidad-current.html','utf8'),
  '/seasons':fs.readFileSync(base+'/seasons-current.html','utf8'),
  '/seasons/1':fs.readFileSync(base+'/season-current.html','utf8'),
  '/seasons/1/1':fs.readFileSync(base+'/episode-current.html','utf8'),
  '/seasons/7/302':fs.readFileSync(base+'/episode-7-302.html','utf8')
};
function request(port,path){return new Promise((resolve,reject)=>http.get({hostname:'127.0.0.1',port,path:path+'?token='+svc.token},res=>{let body='';res.setEncoding('utf8');res.on('data',chunk=>body+=chunk);res.on('end',()=>resolve({status:res.statusCode,body:JSON.parse(body)}));}).on('error',reject));}
async function run(){
  svc.setPageLoaderForTests((url,done)=>Object.prototype.hasOwnProperty.call(fixture,url)?done(null,fixture[url]):done(new Error('missing fixture '+url)));
  await new Promise(resolve=>svc.server.listen(0,'127.0.0.1',resolve));
  const port=svc.server.address().port;
  try {
    const collections=await request(port,'/collections');assert.equal(collections.status,200);assert.deepEqual(collections.body.map(c=>c.id),['movies','favorites','navidad','especiales','viajes','terror']);
    const movies=await request(port,'/collection/movies');assert.equal(movies.status,200);assert.equal(movies.body.length,33);
    const favorites=await request(port,'/collection/favorites');assert.equal(favorites.status,200);assert.equal(favorites.body[0].description,'La casa se nos cae a cachos · Epílogo');
    const christmas=await request(port,'/collection/navidad');assert.equal(christmas.status,200);assert.equal(christmas.body.length,9);
    const seasons=await request(port,'/seasons');assert.equal(seasons.status,200);assert.equal(seasons.body.length,27);
    const episodes=await request(port,'/episodes/1');assert.equal(episodes.status,200);assert.equal(episodes.body.length,33);
    const resolved=await request(port,'/resolve/1/1');assert.equal(resolved.status,200);assert.equal(resolved.body.url,'/video/1/1');
    const resolved7302=await request(port,'/resolve/7/302');assert.equal(resolved7302.status,200);assert.equal(resolved7302.body.url,'/video/7/302');
    const unknown=await request(port,'/collection/not-a-current-collection');assert.equal(unknown.status,404);
  } finally {await new Promise((resolve,reject)=>svc.server.close(err=>err?reject(err):resolve()));}
  console.log('OK: /collections and /collection routes serve dynamic movies/favorites/categories and reject missing IDs.');
}
run().catch(error=>{console.error(error);process.exitCode=1;});
