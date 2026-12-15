/* Merge local UNIPLEX videos and AdultEmbed results into ONE continuous grid. */
(async function(){
  "use strict";
  const type=document.body.dataset.adultType||((location.pathname.toLowerCase().includes("aav"))?"aav":"jav");
  const grid=document.getElementById(type==="jav"?"movieGrid":"grid");
  if(!grid)return;
  if(localStorage.getItem("javUnlocked")!=="true"){grid.innerHTML="<h1>Not Found</h1>";return;}
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  if(window.dataReady)try{await window.dataReady;}catch(e){}
  let local=(Array.isArray(window.movieArray)?window.movieArray:[]).filter(m=>String(m.type||"").toLowerCase().trim()===type);
  const localIds=new Set(local.map(m=>String(m.id||"").toLowerCase()));
  const localTitles=new Set(local.map(m=>String(m.title||"").toLowerCase().replace(/[^a-z0-9]+/g,"")));
  let apiItems=[],apiPage=1,apiHasMore=true,apiBusy=false,localIndex=0,apiIndex=0;
  const batchSize=20;
  function addUnique(items){for(const x of items){const title=String(x.title||"").toLowerCase().replace(/[^a-z0-9]+/g,"");if(localIds.has(String(x.id).toLowerCase())||localTitles.has(title))continue;if(apiItems.some(y=>y.id===x.id))continue;apiItems.push(x);}}
  function drawLocal(item){
    if(window.renderCard){renderCard(item,{mode:"grid",showInfo:true,showGenres:true,container:grid});return;}
    const el=document.createElement("a");el.className="movie-grid-card";el.href=item.link||"#";el.innerHTML=`<img src="${item.thumbnail||"images/default-img.png"}" alt=""><div class="movie-info"><div class="movie-title"></div></div>`;el.querySelector(".movie-title").textContent=item.title||"Untitled";grid.appendChild(el);
  }
  function drawApi(item){
    const el=document.createElement("a");el.className="card adult-api-card";el.href=item.link;
    const img=document.createElement("img");img.className="poster";img.loading="lazy";img.src=item.thumbnail;img.alt=item.title;img.onerror=function(){this.onerror=null;this.src="images/default-img.png";};
    const info=document.createElement("div");info.className="info";const title=document.createElement("div");title.className="title";title.textContent=item.title;const meta=document.createElement("div");meta.className="meta";meta.textContent=(item.performers||[]).map(p=>typeof p==="string"?p:(p.name||p.title||"")).filter(Boolean).slice(0,2).join(", ");info.append(title);if(meta.textContent)info.append(meta);el.append(img,info);grid.appendChild(el);
  }
  async function fetchNext(){if(apiBusy||!apiHasMore)return;apiBusy=true;try{const p=await window.UniplexAdultAPI.fetchPage(type,apiPage);addUnique(p.items);apiHasMore=p.hasMore;apiPage++;}catch(e){console.warn("AdultEmbed catalogue:",e);apiHasMore=false;const note=document.getElementById("adult-api-error");if(note)note.textContent="Online catalogue unavailable: "+e.message;}finally{apiBusy=false;}}
  async function fillBatch(){
    let drawn=0;
    while(drawn<batchSize){
      if(localIndex<local.length){drawLocal(local[localIndex++]);drawn++;continue;}
      if(apiIndex<apiItems.length){drawApi(apiItems[apiIndex++]);drawn++;continue;}
      if(apiHasMore){const before=apiItems.length;await fetchNext();if(apiItems.length===before&&!apiHasMore)break;continue;}
      break;
    }
    if(localIndex>=local.length&&apiIndex>=apiItems.length&&!apiHasMore){observer.disconnect();sentinel.remove();}
  }
  const sentinel=document.createElement("div");sentinel.style.cssText="height:2px;width:100%;";sentinel.id="adult-catalog-sentinel";grid.after(sentinel);
  const observer=new IntersectionObserver(async entries=>{if(entries.some(e=>e.isIntersecting)&&!apiBusy){observer.unobserve(sentinel);await fillBatch();if(document.contains(sentinel))observer.observe(sentinel);}}, {rootMargin:"500px 0px"});
  // Fetch the first API page before drawing so local and online entries flow together.
  await fetchNext();
  await fillBatch();
  if(document.contains(sentinel))observer.observe(sentinel);
})();
