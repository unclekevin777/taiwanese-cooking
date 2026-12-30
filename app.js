// 台菜食堂：搜尋、份量換算、購物清單、計時器
function fmtNum(n){ if(n===0) return ''; var r=Math.round(n*10)/10; return (r%1===0)? String(r): String(r); }
function scaleAmount(amount, servings){ return amount * servings / 2; }
var ALIAS={'雞蛋':'蛋','鴨蛋':'蛋'};
function termIn(name, term){
  if(term==='雞肉') return /雞肉|雞腿|雞塊|全雞|雞胸|雞翅|土雞|仿土雞/.test(name);
  if(term==='豬肉') return /豬|排骨|五花|梅花|絞肉|大腸|豬腳/.test(name);
  if(term==='牛肉') return /牛/.test(name);
  return name.indexOf(ALIAS[term]||term)>=0;
}
function recipeMatches(r, q){
  if(!q) return true;
  q=q.trim().toLowerCase(); if(!q) return true;
  if(r.name.toLowerCase().indexOf(q)>=0) return true;
  if(r.category.indexOf(q)>=0) return true;
  for(var i=0;i<r.ingredients.length;i++){ if(termIn(r.ingredients[i].name,q)) return true; }
  return false;
}
function filterByIngredients(list, input){
  var terms=input.split(/[\s,，、]+/).filter(function(s){return s.trim();});
  if(!terms.length) return list.slice();
  return list.filter(function(r){
    return terms.every(function(t){
      return r.ingredients.some(function(g){ return termIn(g.name,t); }) || termIn(r.name,t);
    });
  });
}
var cart=[];
try{ cart=JSON.parse(localStorage.getItem('tw-cooking-cart')||'[]'); }catch(e){ cart=[]; }
function saveCart(){ try{ localStorage.setItem('tw-cooking-cart', JSON.stringify(cart)); }catch(e){} }
function addToCart(items){
  items.forEach(function(it){ if(cart.indexOf(it)<0) cart.push(it); });
  saveCart(); renderCart();
}
function renderCart(){
  var box=document.getElementById('cartlist'); if(!box) return;
  if(!cart.length){ box.innerHTML='<li>清單是空的，在食譜食材旁按「加入購物清單」。</li>'; return; }
  box.innerHTML=cart.map(function(it,i){
    return '<li>'+it+' <button class="addbtn" onclick="removeCart('+i+')">移除</button></li>';
  }).join('');
}
function removeCart(i){ cart.splice(i,1); saveCart(); renderCart(); }
function clearCart(){ cart=[]; saveCart(); renderCart(); }
function copyCart(){
  var text='購物清單\n'+cart.join('\n');
  function done(){ alert('已複製購物清單'); }
  if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(text).then(done, function(){ fallbackCopy(text); done(); }); }
  else { fallbackCopy(text); done(); }
}
function fallbackCopy(text){
  var ta=document.createElement('textarea'); ta.value=text; document.body.appendChild(ta);
  ta.select(); try{ document.execCommand('copy'); }catch(e){} document.body.removeChild(ta);
}
var timerInt=null;
function startTimer(min, label){
  var bar=document.getElementById('timerbar'); if(!bar) return;
  var remain=Math.round(min*60);
  if(timerInt) clearInterval(timerInt);
  bar.style.display='block';
  function tick(){
    var m=Math.floor(remain/60), s=remain%60;
    bar.textContent='⏱ '+label+'：'+m+':'+(s<10?'0':'')+s+(remain>0?'':' 時間到！');
    if(remain<=0){ clearInterval(timerInt); timerInt=null;
      try{ var ctx=new (window.AudioContext||window.webkitAudioContext)(); var o=ctx.createOscillator(); o.connect(ctx.destination); o.frequency.value=880; o.start(); o.stop(ctx.currentTime+0.6); }catch(e){}
      setTimeout(function(){ bar.style.display='none'; }, 8000);
    }
    remain--;
  }
  tick(); timerInt=setInterval(tick,1000);
}
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;'); }
function recipeCard(r){
  return '<div class="card"><h3><a href="'+r.page+'#'+r.id+'">'+esc(r.name)+'</a></h3>'+
    '<div class="meta"><span class="tag">'+esc(r.category)+'</span>'+esc(r.difficulty)+'・約 '+r.timeMin+' 分鐘</div>'+
    '<p>'+esc(r.intro)+'</p></div>';
}
function recipeBlock(r){
  var ings=r.ingredients.map(function(g){
    var amt=g.unit==='少許' ? '少許' : fmtNum(g.amount)+' '+g.unit;
    return '<li><span>'+esc(g.name)+'</span><span data-amt="'+g.amount+'" data-unit="'+esc(g.unit)+'">'+amt+'</span></li>';
  }).join('');
  var steps=r.steps.map(function(s,i){
    var t=s.timerMin ? ' <button class="timerbtn" onclick="startTimer('+s.timerMin+',\''+esc(r.name)+' 第'+(i+1)+'步\')">⏱ '+s.timerMin+' 分鐘</button>' : '';
    return '<li>'+esc(s.text)+t+'</li>';
  }).join('');
  return '<article class="recipe" id="'+r.id+'"><h2>'+esc(r.name)+'</h2>'+
    '<div class="meta"><span class="tag">'+esc(r.category)+'</span>難度：'+esc(r.difficulty)+'・時間：約 '+r.timeMin+' 分鐘</div>'+
    '<p>'+esc(r.intro)+'</p>'+
    '<div class="servbtns">份量：'+[2,4,6].map(function(n){
      return '<button data-serv="'+n+'" class="'+(n===2?'on':'')+'" onclick="setServings(this,\''+r.id+'\','+n+')">'+n+' 人份</button>';
    }).join('')+'</div>'+
    '<h3>食材</h3><ul class="ing">'+ings+'</ul>'+
    '<button class="addbtn" onclick="addRecipeToCart(\''+r.id+'\')">把食材加入購物清單</button>'+
    '<h3>步驟</h3><ol class="steps">'+steps+'</ol>'+
    '<div class="tips"><strong>小撇步</strong><ul>'+r.tips.map(function(t){return '<li>'+esc(t)+'</li>';}).join('')+'</ul></div>'+
    '<div class="fails"><strong>常見失敗原因</strong><ul>'+r.failures.map(function(t){return '<li>'+esc(t)+'</li>';}).join('')+'</ul></div>'+
    '</article>';
}
function setServings(btn, id, n){
  var art=document.getElementById(id); if(!art) return;
  art.querySelectorAll('.servbtns button').forEach(function(b){ b.classList.toggle('on', b===btn); });
  art.querySelectorAll('[data-amt]').forEach(function(el){
    var amt=parseFloat(el.getAttribute('data-amt')), unit=el.getAttribute('data-unit');
    el.textContent = unit==='少許' ? '少許' : fmtNum(scaleAmount(amt,n))+' '+unit;
  });
  art.setAttribute('data-servings', n);
}
function addRecipeToCart(id){
  var r=RECIPES.filter(function(x){return x.id===id;})[0]; if(!r) return;
  var art=document.getElementById(id);
  var n=art? parseInt(art.getAttribute('data-servings')||'2',10):2;
  addToCart(r.ingredients.map(function(g){
    return r.name+'（'+n+'人份）：'+g.name+' '+(g.unit==='少許'?'少許':fmtNum(scaleAmount(g.amount,n))+' '+g.unit);
  }));
  alert('已加入購物清單：'+r.name);
}
function renderList(elId, list){
  var el=document.getElementById(elId); if(!el) return;
  el.innerHTML=list.length? list.map(recipeCard).join('') : '<p>找不到符合的菜，換個關鍵字試試。</p>';
}
function todayPick(){
  var d=new Date(); var idx=(d.getFullYear()*372+(d.getMonth()+1)*31+d.getDate())%RECIPES.length;
  return RECIPES[idx];
}
if(typeof module!=='undefined' && module.exports){
  module.exports={fmtNum:fmtNum, scaleAmount:scaleAmount, recipeMatches:recipeMatches, filterByIngredients:filterByIngredients};
}
