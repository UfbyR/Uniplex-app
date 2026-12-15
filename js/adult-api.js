/* UNIPLEX AdultEmbed API client. Local catalogue stays separate and untouched. */
(function(){
  "use strict";
  const BASE="https://adultembed.com/api/v1";
  const CACHE="uniplex_adultembed_pages_v2";
  const TTL=6*60*60*1000;
  const PAGE_SIZE=100;
  const FALLBACK="images/default-img.png";
  const first=(o,keys,def="")=>{for(const k of keys){let v=o&&o[k];if(v!==undefined&&v!==null&&v!=="")return v;}return def;};
  const arr=v=>Array.isArray(v)?v:(v&&typeof v==="object"?Object.values(v):[]);
  function urlOf(v){if(typeof v==="string")return v;if(v&&typeof v==="object")return first(v,["url","src","large","medium","original","image"],"");return "";}
  function textList(v){return arr(v).map(x=>typeof x==="string"?x:String(first(x,["name","title","slug","label"],""))).filter(Boolean);}
  function rawItems(j){if(Array.isArray(j))return j;for(const k of ["results","videos","items","data"]){if(Array.isArray(j&&j[k]))return j[k];if(j&&j[k]&&Array.isArray(j[k].results))return j[k].results;if(j&&j[k]&&Array.isArray(j[k].data))return j[k].data;}return [];}
  function normalize(raw,type){
    const id=first(raw,["id","video_id","videoId"]);if(id==="")return null;
    const categories=arr(first(raw,["categories","category"],[]));
    const tags=arr(first(raw,["tags","genres"],[]));
    const performers=arr(first(raw,["performers","actors","cast","stars","actresses","talents"],[]));
    const categoryNames=textList(categories).concat(textList(tags));
    const categoryText=categoryNames.join(" ").toLowerCase();
    const isJav=/\b(jav|japanese|japan)\b/.test(categoryText);
    const thumb=urlOf(first(raw,["thumbnail","thumbnail_url","thumb_url","poster","poster_url","image","image_url","cover","cover_url","thumb","preview_image","preview_url","screenshot"],""))||FALLBACK;
    return {id:String(id),providerId:String(id),provider:"adultembed",type:type,title:String(first(raw,["title","name","slug"],"Untitled video")),slug:String(first(raw,["slug"],"")),thumbnail:thumb,duration:first(raw,["duration","duration_seconds","length"],""),description:String(first(raw,["description","summary","overview"],"")),studio:String(first(raw,["studio","maker","production"],"")),performers,cast:performers,genres:categoryNames,categoryNames,isJav,link:(type==="jav"?"AVs.html":"AAs.html")+"?id="+encodeURIComponent(id)+"&source=adultembed&type="+type,embedUrl:"https://adultembed.com/player/embed/"+encodeURIComponent(id)+"/"};
  }
  function cacheRead(){try{return JSON.parse(localStorage.getItem(CACHE)||"{}");}catch(e){return {};}}
  function cacheWrite(v){try{localStorage.setItem(CACHE,JSON.stringify(v));}catch(e){}}
  function isJav(raw){const c=textList(first(raw,["categories","category"],[])).concat(textList(first(raw,["tags","genres"],[]))).join(" ").toLowerCase();return /\b(jav|japanese|japan)\b/.test(c);}
  function pageUrl(type,page){let u=BASE+"/search?sort=newest&per_page="+PAGE_SIZE+"&page="+page+"&quality=all&orientation=all";if(type==="jav")u+="&categories=jav";return u;}
  async function fetchPage(type,page){
    const key=type+":"+page, cache=cacheRead(), saved=cache[key];
    if(saved&&Date.now()-saved.time<TTL)return saved.data;
    const res=await fetch(pageUrl(type,page),{method:"GET",mode:"cors",credentials:"omit",headers:{Accept:"application/json"}});
    if(!res.ok)throw new Error("AdultEmbed API HTTP "+res.status);
    const json=await res.json();
    let items=rawItems(json).map(x=>normalize(x,type)).filter(Boolean);
    // JAV endpoint is category-filtered. AAV is the general catalogue with JAV records excluded.
    if(type==="aav")items=items.filter(x=>!x.isJav);
    const seen=new Set();items=items.filter(x=>{if(seen.has(x.id))return false;seen.add(x.id);return true;});
    const meta=json.meta||json.pagination||json.paging||{};
    const next=first(json,["next"],first(json.links||{},["next"],null));
    const last=Number(first(meta,["last_page","total_pages","pages","lastPage"],0));
    const hasMore=!!next||(last?page<last:items.length>=PAGE_SIZE);
    const data={items,hasMore,next:typeof next==="string"?next:null};
    cache[key]={time:Date.now(),data};cacheWrite(cache);return data;
  }
  async function getDetails(id){
    const res=await fetch(BASE+"/videos/"+encodeURIComponent(id),{method:"GET",mode:"cors",credentials:"omit",headers:{Accept:"application/json"}});
    if(!res.ok)throw new Error("Video details HTTP "+res.status);
    const json=await res.json();let raw=json.video||(json.data&&(json.data.video||json.data))||json;
    if(raw.data&&typeof raw.data==="object"&&!raw.id)raw=raw.data;
    const item=normalize(raw,"jav")||{};
    return Object.assign({},item,raw,{id:String(first(raw,["id","video_id"],id)),providerId:String(first(raw,["id","video_id"],id)),thumbnail:urlOf(first(raw,["thumbnail","thumbnail_url","thumb_url","poster","poster_url","image","image_url","cover"],""))||FALLBACK,cast:first(raw,["performers","cast","actors","stars","actresses","talents"],[]),embedUrl:"https://adultembed.com/player/embed/"+encodeURIComponent(id)+"/"});
  }
  window.UniplexAdultAPI={getDetails,fetchPage,BASE};
})();
