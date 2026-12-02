(async function(){
function press(code){document.dispatchEvent(new KeyboardEvent('keydown',{keyCode:code,bubbles:true}));}
function check(condition,message){if(!condition)throw Error(message);}
var original=document.activeElement,rows=Array.from(document.querySelectorAll('.shelf'));
try{
 check(rows.length>1,'Colecciones cargadas');
 rows.forEach(function(row){check(row.querySelector('.episode'),'Fila sin tarjetas: '+row.id);row.querySelector('.episode').focus({preventScroll:true});});
 rows[0].querySelector('.episode').focus({preventScroll:true});
 for(var row=0;row<rows.length;row++){
  check(+document.activeElement.dataset.row===row,'Fila '+row);
  press(39);check(+document.activeElement.dataset.index===Math.min(1,rows[row].querySelectorAll('.episode').length-1),'Derecha '+row);
  if(row<rows.length-1)press(40);
 }
 press(40);check(+document.activeElement.dataset.row===rows.length-1,'Límite inferior');
 for(var row=rows.length-2;row>=0;row--){press(38);check(+document.activeElement.dataset.row===row,'Subir '+row);check(+document.activeElement.dataset.index===Math.min(1,rows[row].querySelectorAll('.episode').length-1),'Recuerda tarjeta '+row);}
 press(38);check(document.activeElement.dataset.season,'Temporadas');press(40);check(document.activeElement===rows[0].querySelector('[data-index="1"]'),'Bajar desde temporada');
 var favorites=document.querySelectorAll('.ranked-card .episode');
 if(favorites.length){favorites[Math.min(10,favorites.length-1)].focus({preventScroll:true});await new Promise(r=>setTimeout(r,600));check(document.activeElement.getBoundingClientRect().left>70,'Ranking visible');}
 check(document.querySelectorAll('.details').length===1,'Información única');
 return 'OK: '+rows.length+' filas dinámicas, flechas, límites, memoria, temporadas y detalles';
}finally{if(original&&original.isConnected)original.focus({preventScroll:true});}
})();
