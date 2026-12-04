const recallLabels=['完全不会','有点印象','基本掌握','熟练掌握'];
const reviewIntervals=[1,3,7,14];
const lastExamStudyDay='2027-01-02';
const freshFormulaState=()=>({favorites:[],records:{},days:{}});
const formulaModes={lookup:'公式速查',recite:'公式背诵',write:'公式默写',type:'题型反查',cram:'考前速记'};
const formulaViewState={chapter:'',search:'',type:'',scope:'',source:'',limit:18,revealed:new Set(),writing:new Map()};
function clearFormulaFilters(){
  Object.assign(formulaViewState,{chapter:'',search:'',type:'',scope:'',source:'',limit:18});
}
function syncFormulaRoute(hash,prev){
  if(hash===prev||!/^formula-library(?:\/|$)/.test(hash))return;
  formulaViewState.revealed.clear();
  if(!/^formula-library(?:\/|$)/.test(prev)||/^formula-library\/(?:chapter\/|due$)/.test(hash))clearFormulaFilters();
}
const blankFormulaRecord=()=>({level:null,anchor:null,last:null,due:null,stage:0,attempts:0,mistakes:0});
const validFormulaDay=day=>isoDate(day)&&new Date(day+'T00:00:00Z').toISOString().slice(0,10)===day;
function restoreFormulaState(source){
  const result=freshFormulaState();
  assert(plain(source)&&Array.isArray(source.favorites)&&plain(source.records)&&plain(source.days));
  result.favorites=[...new Set(source.favorites.filter(id=>formulaById.has(id)))];
  for(const [id,r] of Object.entries(source.records)){
    if(!formulaById.has(id))continue;
    assert(plain(r)&&recallLabels[r.level]&&Number.isInteger(r.level)&&Number.isSafeInteger(r.attempts)&&r.attempts>0
      &&Number.isSafeInteger(r.mistakes)&&r.mistakes>=0&&r.mistakes<=r.attempts
      &&[0,1,2,3,4].includes(r.stage)&&validFormulaDay(r.anchor)&&validFormulaDay(r.last)
      &&(r.due===null||validFormulaDay(r.due)));
    const {level,anchor,last,due,stage,attempts,mistakes}=r;
    result.records[id]={level,anchor,last,due,stage,attempts,mistakes};
  }
  for(const [day,ids] of Object.entries(source.days)){
    assert(validFormulaDay(day)&&Array.isArray(ids));
    const checked=[...new Set(ids.filter(id=>formulaById.has(id)))];
    if(checked.length)result.days[day]=checked;
  }
  return result;
}
function nextFormulaRecord(previous,level,today,mistake=false){
  const prev=previous||blankFormulaRecord();
  const weak=level<=1;
  const anchor=weak||!prev.anchor?today:prev.anchor;
  const advance=!!prev.last&&prev.last<today&&prev.due&&prev.due<=today;
  const stage=weak?0:Math.min(reviewIntervals.length,prev.stage+(advance?1:0));
  let due=null;
  if(stage<reviewIntervals.length){
    const interval=reviewIntervals[stage];
    const target=shift(anchor,interval);
    const earliest=shift(today,1);
    due=target<earliest?earliest:target;
    if(mistake)due=today;
    else if(today<=lastExamStudyDay&&due>lastExamStudyDay){
      due=today===lastExamStudyDay&&!weak?null:lastExamStudyDay;
    }
  }
  return {level,anchor,last:today,due,stage,attempts:prev.attempts+1,mistakes:prev.mistakes+Number(mistake)};
}
function formulaStudy(id,level,mistake=false){
  const today=studyDate(), store=state.formulaStudy;
  const oldRecord=store.records[id];
  const oldDay=store.days[today];
  const record=nextFormulaRecord(oldRecord,level,today,mistake);
  store.records[id]=record;
  store.days[today]=[...new Set([...(oldDay||[]),id])];
  if(!save()){
    if(oldRecord)store.records[id]=oldRecord;else delete store.records[id];
    if(oldDay)store.days[today]=oldDay;else delete store.days[today];
    return false;
  }
  toast(mistake?'已加入今日待复习。':(record.due?`已保存 · 下次复习 ${dateLabel(record.due)}`:'已保存掌握状态。'));
  return true;
}
const formulaRecord=id=>state.formulaStudy.records[id];
const formulaMastered=id=>(formulaRecord(id)?.level??-1)>=2;
const formulaDue=(id,today=studyDate())=>{
  const date=formulaRecord(id)?.due;
  return !!date&&date<=today;
};
function formulaMetrics(){
  const today=studyDate();
  const mastered=formulaLibrary.filter(f=>formulaMastered(f.id)).length;
  const total=formulaLibrary.length;
  const due=formulaLibrary.filter(f=>formulaDue(f.id,today)).length;
  const weak=formulaLibrary.filter(f=>formulaRecord(f.id)&&!formulaMastered(f.id)).sort((a,b)=>{
    const first=formulaRecord(a.id),second=formulaRecord(b.id);
    return (first.level-second.level)||(second.mistakes-first.mistakes)||(Number(formulaDue(b.id,today))-Number(formulaDue(a.id,today)))||first.last.localeCompare(second.last);
  });
  return {today,total,mastered,due,weak};
}
function formulaDashboard(){
  const {today,total,mastered,due,weak}=formulaMetrics();
  const percent=Math.round(100*mastered/total);
  const metrics=[['公式总数',total],['已掌握',mastered],['未掌握',total-mastered],['今日待复习',due],['公式掌握率',percent+'%']];
  const recent=Array.from({length:7},(_,i)=>shift(today,i-6)).map(date=>({date,count:state.formulaStudy.days[date]?.length||0}));
  const scale=Math.max(1,...recent.map(d=>d.count));
  return `<section class="formula-dashboard spaced" aria-labelledby="formula-dashboard-title">
  <div class="section-head"><h2 id="formula-dashboard-title">公式学习</h2><div class="actions">${nav('公式速查','formula-library/lookup','subtle')}${nav('今日待复习','formula-library/due')}</div></div>
  <div class="formula-metrics">${metrics.map(([label,value])=>`<div class="stat"><div class="stat-label">${label}</div><div class="stat-value">${value}</div></div>`).join('')}</div>
  <div class="formula-report-grid spaced">
    <section class="panel"><h3>七章公式掌握率</h3><div class="formula-chapter-bars">${chapters.map(c=>{
      const available=formulaLibrary.filter(f=>f.chapter===c.id);
      const done=available.filter(f=>formulaMastered(f.id)).length;
      const rate=Math.round(100*done/available.length);
      return `<div class="formula-bar-row"><a href="#formula-library/chapter/${c.id}" title="${c.title}">第${numeral[c.id-1]}章</a>${bar(done,available.length,c.title+'公式掌握率')}<span>${rate}%</span></div>`;
    }).join('')}</div></section>
    <section class="panel"><h3>每日公式学习趋势</h3><p class="meta spaced">近 7 天 · 每天有记录的不同公式数</p><div class="formula-day-chart" role="img" aria-label="${recent.map(x=>`${x.date} 学习 ${x.count} 个公式`).join('，')}">${recent.map(x=>`<div class="formula-day"><strong>${x.count}</strong><span class="formula-day-track"><i style="height:${Math.round(x.count/scale*100)}%"></i></span><span>${x.date.slice(5).replace('-','/')}</span></div>`).join('')}</div></section>
    <section class="panel"><h3>薄弱公式排行</h3>${weak.length?`<ol class="formula-weak">${weak.slice(0,5).map(f=>`<li><a href="#formula-library/lookup/${f.id}">${f.name}</a><span class="meta">错 ${formulaRecord(f.id).mistakes} 次</span></li>`).join('')}</ol>`:'<p class="meta spaced">背诵或默写自评后，这里会列出已练习的薄弱公式。</p>'}</section>
  </div></section>`;
}
function formulaRoute(){
  const [,tab,arg]=route;
  if(tab==='due')return {mode:'recite',due:true};
  if(tab==='chapter'&&chapters[Number(arg)-1])return {mode:'lookup',chapter:arg};
  return {mode:Object.hasOwn(formulaModes,tab||'')?tab:'lookup',id:formulaById.has(arg)?arg:''};
}
function searchableFormula(input){
  return input.normalize('NFKC').toLowerCase().replace(/[\s，、,；;]+/g,' ').trim();
}
function visibleFormulas(config=formulaRoute()){
  const {mode,due,id}=config;
  if(id)return [formulaById.get(id)];
  const view=formulaViewState;
  const chapter=config.chapter||view.chapter;
  const search=searchableFormula(view.search);
  const searchType=formulaTypes.find(([,label])=>searchableFormula(label)===search)?.[0];
  const tokens=search.split(' ').filter(Boolean);
  const today=studyDate();
  return formulaLibrary.filter(f=>{
    const rec=formulaRecord(f.id);
    if(chapter&&f.chapter!==Number(chapter))return false;
    if(view.source&&f.type!==view.source)return false;
    if(view.scope==='favorites'&&!state.formulaStudy.favorites.includes(f.id))return false;
    if(view.scope==='weak'&&(!rec||formulaMastered(f.id)))return false;
    if((due||view.scope==='due')&&!formulaDue(f.id,today))return false;
    if(['type','lookup'].includes(mode)&&view.type&&!f.types.includes(view.type))return false;
    if(mode==='cram'&&!f.core&&!f.frequent&&formulaMastered(f.id))return false;
    const terms=searchableFormula(`${f.name} ${chapters[f.chapter-1].title} ${f.tex} ${f.symbols} ${f.condition} ${f.warning} ${f.example} ${f.types.map(t=>formulaTypeLabels[t]).join(' ')}`);
    return !tokens.length||(searchType&&f.types.includes(searchType))||tokens.every(t=>terms.includes(t));
  });
}
function formulaLibraryView(){
  const config=formulaRoute(), {mode,id,due}=config;
  const view=formulaViewState;
  const modes=Object.entries(formulaModes).map(([key,label])=>`<a class="btn ${mode===key&&!due?'primary':''}" href="#formula-library/${key}" ${mode===key&&!due?'aria-current="page"':''}>${label}</a>`).join('');
  const typeOptions=formulaTypes.map(([key,label])=>[key,label]);
  const lessonsNote='教材章节、教材选学与基础补充已在卡片标注。';
  return heading(due?'今日待复习':'公式速览',`同济第八版上册 · ${formulaLibrary.length} 张公式卡`)+
    `<div id="formula-library-root" class="stack"><nav class="actions formula-mode-nav" aria-label="公式学习模式">${modes}${nav('今日待复习','formula-library/due',due?'primary':'')}</nav>
      ${id?`<div class="actions">${nav('查看全部公式','formula-library/lookup')}</div>`:`<section class="panel formula-controls"><div class="form-grid">
      ${field('搜索公式',`<input data-f-filter="search" type="search" value="${esc(view.search)}" placeholder="例如求极限、换元、曲率">`)}
      ${field('章节',`<select data-f-filter="chapter">${chOpts(view.chapter||config.chapter||'')}</select>`)}
      ${field('学习筛选',`<select data-f-filter="scope">${opts([['','全部'],['favorites','已收藏'],['due','今日到期'],['weak','已练习的薄弱公式']],view.scope)}</select>`)}
      ${field('教材归类',`<select data-f-filter="source">${opts([['','全部归类'],'教材章节','教材选学','基础补充'],view.source)}</select>`)}
      ${['lookup','type'].includes(mode)?field('选择题型',`<select data-f-filter="type">${opts([['','全部题型'],...typeOptions],view.type)}</select>`):''}</div>
      <div class="actions spaced">${mode==='cram'?formulaAction('打印 A4 汇总','print','','subtle'):''}${formulaAction('清空筛选','clear')}</div>
      ${mode==='cram'?`<p class="meta spaced">显示核心、常错或未掌握的公式。打印将包含当前筛选的所有公式。</p>`:''}
      ${due?`<p class="meta spaced">默认在初学后的第 1、3、7、14 天复习。默写判错当天入队；考前的任务最迟排到 1 月 2 日。</p>`:`<p class="meta spaced">${lessonsNote} <a href="https://xuanshu.hep.com.cn/front/book/findBookDetail?bookId=62cdab46938b7cc2960eedb1" target="_blank" rel="noopener">核对教材目录</a></p>`}</section>`}
      <div id="formula-search-results" class="stack">${formulaResultsView()}</div></div>`;
}
const formulaAction=(label,action,id='',css='')=>`<button type="button" class="btn ${css}" data-f-action="${action}" data-f-id="${esc(id)}">${label}</button>`;
function formulaResultsView(){
  const config=formulaRoute();
  const items=visibleFormulas(config);
  const topic=config.mode==='type'&&formulaTypes.find(x=>x[0]===formulaViewState.type);
  const slice=items.slice(0,formulaViewState.limit);
  return `${topic?`<div class="tip"><strong>${topic[1]}</strong> ${topic[2]}</div>`:''}
    <p class="meta" role="status">${items.length} 张公式卡${items.length>slice.length?` · 当前显示 ${slice.length} 张`:''}</p>
    ${slice.length?slice.map(f=>formulaCard(f,config.mode)).join(''):emptyCard(config.due?'按当前筛选，今天没有到期公式。':'没有符合筛选条件的公式。')}
    ${items.length>slice.length?`<div class="actions">${formulaAction('加载更多','more','','subtle')}</div>`:''}`;
}
function formulaRatingButtons(f,selected,action='rate'){
  return `<div class="actions formula-ratings" aria-label="掌握程度">${recallLabels.map((label,i)=>`<button type="button" class="btn" data-f-action="${action}" data-f-id="${f.id}" data-f-level="${i}" aria-pressed="${selected===i}">${label}</button>`).join('')}</div>`;
}
function formulaCard(f,mode){
  const rec=formulaRecord(f.id), favorite=state.formulaStudy.favorites.includes(f.id);
  const tag=`第${numeral[f.chapter-1]}章 · ${f.type}`;
  const formula=`<div class="formula-box formula-swipe">${math(f.tex,true)}</div>`;
  const status=`<p class="meta formula-card-status">${rec?recallLabels[rec.level]:'尚未评估'}${rec?.due?` · 下次复习 ${dateLabel(rec.due)}`:''}</p>`;
  const star=`<button type="button" class="btn" data-f-action="favorite" data-f-id="${f.id}" aria-pressed="${favorite}" aria-label="${favorite?'取消收藏':'收藏'} ${f.name}">${icon('star')}${favorite?'已收藏':'收藏'}</button>`;
  const head=`<div class="row between formula-card-heading"><div><p class="meta">${tag}</p><h2>${f.name}</h2></div>${star}</div>`;
  let body='';
  if(mode==='recite'){
    const revealed=formulaViewState.revealed.has(f.id);
    body=revealed?`${formula}<p class="formula-condition">${rich(f.condition)}</p>${status}${formulaRatingButtons(f,rec?.level)}<div class="actions spaced">${formulaAction('隐藏答案','hide',f.id)}</div>`:
      `<div class="actions spaced">${formulaAction('显示答案','reveal',f.id,'subtle')}</div>`;
  }else if(mode==='write'){
    const attempt=formulaViewState.writing.get(f.id);
    const label=f.writing?'填写方框内的内容':'写出公式，可用普通数学记号或 LaTeX';
    const answer=f.writing?.[1];
    body=`${f.writing?`<div class="formula-box formula-swipe">${math(f.writing[0],true)}</div>`:''}
      <form class="stack spaced" data-f-write="${f.id}">${field(label,area('answer',attempt?.text||'','maxlength="1200" autocapitalize="off" spellcheck="false" required'))}
      <div>${submit('对照参考答案','subtle')}</div></form>
      ${attempt?`<div class="feedback ${attempt.result==='correct'?'good':attempt.result==='wrong'?'bad':''}">
       <strong>${attempt.message}</strong>${answer?`<div class="formula-box formula-swipe">${math(answer,true)}</div>`:formula}${rich(f.condition)}</div>
       <div class="actions spaced">${formulaAction('判为正确','write-right',f.id)}${formulaAction('判为错误并加入复习','write-wrong',f.id)}</div>${status}`:''}`;
  }else{
    body=`${formula}<p class="formula-condition">${rich(f.condition)}</p>${mode==='type'?`<p class="meta spaced">适用题型 · ${f.types.map(id=>formulaTypeLabels[id]).join('、')}</p>`:''}
      <details data-f-detail="${f.id}"><summary>查看符号、例题和掌握状态</summary><div class="formula-detail-body stack"></div></details>`;
  }
  return `<article id="formula-card-${f.id}" class="panel formula-card" data-f-card="${f.id}">${head}${body}</article>`;
}
function formulaDetails(f){
  const rec=formulaRecord(f.id);
  const practiceId=quickChecks.find(q=>q.lesson===f.lesson)?.id;
  const length=f.steps.length;
  const demonstration=f.demo?libraryPlot(f.demo):'';
  return `<p><strong>符号含义</strong> ${rich(f.symbols)}</p><p><strong>适用题型</strong> ${f.types.map(id=>formulaTypeLabels[id]).join('、')}</p>
    <div><h3>例题</h3><p class="spaced">${rich(f.example)}</p>
    <div class="formula-step-output spaced" data-f-steps="${f.id}" data-step="0" aria-live="polite"><p class="meta">可先计算，再逐步核对。</p></div>
    <div class="actions spaced"><button type="button" class="btn" data-f-action="previous" data-f-id="${f.id}" disabled>上一步</button>
    ${formulaAction('下一步','next',f.id,'subtle')}<span class="meta formula-step-count">0 / ${length} 步</span></div></div>
    ${demonstration}<div class="tip"><strong>常见错误</strong> ${rich(f.warning)}</div>
    <div><h3>掌握状态</h3><p class="meta spaced formula-card-status">${rec?recallLabels[rec.level]:'尚未评估'}${rec?.due?` · 下次复习 ${dateLabel(rec.due)}`:''}</p>
    ${formulaRatingButtons(f,rec?.level)}</div>
    <div class="actions">${nav('关联课程',`course/${f.chapter}/${f.lesson}`)}${nav('关联练习',`practice/${f.chapter}${practiceId?'/'+practiceId:''}`)}</div>`;
}
function libraryPlot(kind){
  if(['limit','derivative','integral','ode'].includes(kind))return plotCard(kind);
  const metadata={
    taylor:['泰勒多项式逼近',String.raw`改变阶数，比较 $e^x$ 与 $P_n(x)=\sum_{k=0}^n x^k/k!$。`,[['n','近似阶数',0,8,1,2],['x','比较位置',-2,2,.1,1.5]]],
    monotonic:['原函数与导函数联动',String.raw`蓝线是 $f(x)=x^3-3x$，绿线是 $f'(x)=3x^2-3$。拖动同一个 $x$ 观察斜率与极值。`,[['x','观察点 x',-2,2,.05,1]]],
    rotation:['旋转区域与圆盘截面',String.raw`把 $0\le y\le x,\ 0\le x\le b$ 绕横轴旋转。左图为平面区域，右图为同一位置的圆盘截面。`,[['b','区域上限 b',.5,3,.1,2],['ratio','截面位置（区间百分比）',0,100,1,60]]]
  }[kind];
  return `<section class="panel formula-demo" data-f-plot="${kind}"><h3>${metadata[0]}</h3><p class="meta spaced">${rich(metadata[1])}</p><div class="formula-demo-figure"></div><div class="form-grid">${metadata[2].map(([id,label,min,max,step,value])=>field(label,`<input type="range" min="${min}" max="${max}" step="${step}" value="${value}" data-f-range="${id}">`)).join('')}</div><p class="tip" role="status"></p></section>`;
}
function updateLibraryPlot(el){
  const kind=el.dataset.fPlot;
  const v=Object.fromEntries($$('[data-f-range]',el).map(x=>[x.dataset.fRange,+x.value]));
  const plot=$('.formula-demo-figure',el);
  const note=$('[role=status]',el);
  const number=n=>Number(n.toFixed(4)).toString();
  const line=(x1,y1,x2,y2,color='var(--line)',extra='')=>`<path d="M${x1} ${y1}L${x2} ${y2}" fill="none" stroke="${color}" ${extra}/>`;
  const label=(x,y,s)=>`<text x="${x}" y="${y}" class="chart-text">${s}</text>`;
  const dot=(x,y,color)=>`<circle cx="${x}" cy="${y}" r="5" fill="${color}" stroke="var(--panel)" stroke-width="1.5"/>`;
  const whole=(shape,info)=>`<svg class="plot" role="img" aria-label="${esc(info)}" viewBox="0 0 565 245">${shape}</svg>`;
  if(kind==='rotation'){
    const {b,ratio}=v,x=b*ratio/100, rx=48*x, X=t=>42+t*88, Y=t=>176-t*44;
    const area=`<path d="M42 176 L${X(b)} ${Y(b)} V176Z" fill="#687ef550" stroke="#657af2" stroke-width="2"/>`;
    const slice=line(X(x),Y(x),X(x),176,'#d67642','stroke-width="3"')+dot(X(x),Y(x),'#d67642');
    const shape=line(34,176,316,176,'var(--dim)')+line(42,30,42,184,'var(--dim)')+area+slice+
      label(307,195,'x')+label(22,38,'y')+label(55,217,'截面位置 x = '+number(x))+
      `<ellipse cx="442" cy="123" rx="${Math.min(100,rx)}" ry="${Math.min(72,rx*.67)}" fill="#687ef550" stroke="#657af2" stroke-width="2"/>`+
      dot(442,123,'#657af2')+line(442,123,442+Math.min(100,rx),123,'#d67642','stroke-width="2"')+label(378,217,'截面半径 r = '+number(x));
    const info=`b = ${number(b)} · 截面位置 x = ${number(x)} · 圆盘面积 ${number(Math.PI*x*x)} · 总体积 ${number(Math.PI*b**3/3)}`;
    plot.innerHTML=whole(shape,info);note.textContent=info;
    return;
  }
  const range=kind==='taylor'?[-2,2,-1.1,8]:[-2,2,-3,9.5];
  const [lo,hi,bottom,top]=range;
  const X=x=>42+(x-lo)/(hi-lo)*489;
  const Y=y=>207-(y-bottom)/(top-bottom)*179;
  const curve=(fn,color,extra='')=>{
    const path=Array.from({length:101},(_,i)=>{
      const x=lo+(hi-lo)*i/100;return `${i?'L':'M'}${X(x).toFixed(2)} ${Y(fn(x)).toFixed(2)}`;
    }).join('');
    return `<path d="${path}" stroke="${color}" fill="none" stroke-width="2.8" ${extra}/>`;
  };
  let shape=Array.from({length:9},(_,i)=>line(X(i/2-2),28,X(i/2-2),207)).join('')+
    Array.from({length:6},(_,i)=>line(42,28+i*35.8,531,28+i*35.8)).join('')+
    line(42,Y(0),531,Y(0),'var(--dim)')+line(X(0),28,X(0),207,'var(--dim)')+
    [-2,-1,0,1,2].map(x=>label(X(x)-5,227,x)).join('')+label(539,222,'x');
  let info;
  if(kind==='taylor'){
    const poly=x=>{
      let term=1,sum=1;
      for(let i=1;i<=v.n;i++){term*=x/i;sum+=term;}
      return sum;
    };
    const exact=Math.exp(v.x),estimate=poly(v.x);
    shape+=curve(Math.exp,'#657af2')+curve(poly,'#d67642','stroke-dasharray="7 4"')+
      line(X(v.x),28,X(v.x),207,'var(--dim)','stroke-dasharray="3 4"')+dot(X(v.x),Y(exact),'#657af2')+dot(X(v.x),Y(estimate),'#d67642');
    info=`x = ${v.x} · ${v.n} 阶近似（橙色） ${number(estimate)} · eˣ（蓝色） ${number(exact)} · 绝对误差 ${number(Math.abs(exact-estimate))}`;
  }else{
    const f=x=>x**3-3*x,g=x=>3*x*x-3, slope=g(v.x);
    shape+=curve(f,'#657af2')+curve(g,'#23937a','stroke-dasharray="7 4"')+
      line(X(v.x),28,X(v.x),207,'var(--dim)','stroke-dasharray="3 4"')+dot(X(v.x),Y(f(v.x)),'#657af2')+dot(X(v.x),Y(slope),'#23937a');
    info=`x = ${v.x} · f(x) = ${number(f(v.x))} · f′(x) = ${number(slope)} · ${slope===0?'驻点':slope>0?'局部递增':'局部递减'}`;
  }
  plot.innerHTML=whole(shape,info);note.textContent=info;
}
function rerenderFormulaResults(){
  const target=$('#formula-search-results');
  if(target)target.innerHTML=formulaResultsView();
}
function showFormulaCard(id,focusAction){
  const selected=$(`#formula-card-${id}`);
  if(!selected)return;
  selected.outerHTML=formulaCard(formulaById.get(id),formulaRoute().mode);
  $(`#formula-card-${id} [data-f-action="${focusAction}"]`)?.focus({preventScroll:true});
}
function printFormulas(){
  const selected=visibleFormulas();
  if(!selected.length){toast('当前筛选没有可打印的公式。');return;}
  let sheet=$('#formula-print-sheet');
  if(!sheet){
    sheet=document.createElement('section');
    sheet.id='formula-print-sheet';
    document.body.append(sheet);
  }
  sheet.innerHTML=`<h1>高数期末公式汇总</h1><p>同济高等数学第八版上册 · ${selected.length} 张公式卡</p>`+
    chapters.filter(c=>selected.some(f=>f.chapter===c.id)).map(c=>`<section><h2>第${numeral[c.id-1]}章 ${c.title}</h2>${selected.filter(f=>f.chapter===c.id).map(f=>
      `<article><h3>${f.name} <span>${f.type}</span></h3>${math(f.tex,true)}<p>${rich(f.condition)}</p></article>`).join('')}</section>`).join('');
  document.body.classList.add('formula-printing');
  window.print();
}
window.addEventListener('afterprint',()=>document.body.classList.remove('formula-printing'));
function writeFormulaResult(f,text){
  const reference=f.writing?.[1]||f.tex;
  const illustrative=message=>({text,result:'manual',message});
  // Treat only a plain numeric blank as auto-gradable and leave alternative notation for self-assessment.
  if(f.writing&&/^\d+$/.test(reference)&&/^[+-]?\d+(?:\.\d+)?$/.test(text)){
    return Number(text)===Number(reference)?{text,result:'correct',message:'数值正确。'}:{text,result:'wrong',message:'数值有误，已安排复习。'};
  }
  const canonical=s=>s.trim().replace(/^\$([\s\S]*)\$$/,'$1');
  if(canonical(text)===canonical(reference))return illustrative('写法与参考答案一致，可记录掌握状态。');
  return illustrative('请对照参考答案自评。不同写法可能等价。');
}
function updateFormulaCardStatus(host,id){
  const rec=formulaRecord(id);
  const node=$('.formula-card-status',host);
  if(node)node.textContent=`${recallLabels[rec.level]}${rec.due?' · 下次复习 '+dateLabel(rec.due):''}`;
  $$('[data-f-level]',host).forEach(button=>button.setAttribute('aria-pressed',Number(button.dataset.fLevel)===rec.level));
}
document.addEventListener('toggle',ev=>{
  const details=ev.target;
  const id=details.dataset?.fDetail;
  if(!id||!details.open)return;
  const target=$('.formula-detail-body',details);
  if(target.hasChildNodes())return;
  target.innerHTML=formulaDetails(formulaById.get(id));
  for(const el of $$('[data-plot]',target)){
    el.dataset.plotId=id;
    updatePlot(el);
  }
  $$('[data-f-plot]',target).forEach(updateLibraryPlot);
},true);
document.addEventListener('input',ev=>{
  const t=ev.target;
  if(t.dataset.fRange)updateLibraryPlot(t.closest('[data-f-plot]'));
  if(t.dataset.fFilter==='search'){
    formulaViewState.search=t.value;
    formulaViewState.limit=18;
    rerenderFormulaResults();
  }
});
document.addEventListener('change',ev=>{
  const t=ev.target;
  const name=t.dataset.fFilter;
  if(!name||name==='search')return;
  formulaViewState[name]=t.value;
  formulaViewState.limit=18;
  if(name==='chapter'&&formulaRoute().chapter){
    location.hash=t.value?`formula-library/chapter/${t.value}`:'formula-library/lookup';
    return;
  }
  rerenderFormulaResults();
});
document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-f-action]');
  if(!b)return;
  const {fAction:action,fId:id}=b.dataset, f=formulaById.get(id), view=formulaViewState;
  if(action==='clear'){
    clearFormulaFilters();
    if(formulaRoute().chapter)location.hash='formula-library/lookup';
    else rerender();
    return;
  }
  if(action==='more'){
    const previous=view.limit;
    view.limit+=18;
    rerenderFormulaResults();
    const card=$$('.formula-card')[previous];
    if(card){card.scrollIntoView({block:'nearest'});$('button',card)?.focus({preventScroll:true});}
    return;
  }
  if(action==='print'){printFormulas();return;}
  if(action==='export'){
    download('高数公式学习备份-'+studyDate()+'.json',JSON.stringify({kind:'calculus-formula-study',version:1,formulaStudy:state.formulaStudy},null,2),'application/json');
    return;
  }
  if(!f)return;
  const host=b.closest('[data-f-card]');
  if(action==='favorite'){
    const existing=state.formulaStudy.favorites;
    const shouldAdd=!existing.includes(id);
    state.formulaStudy.favorites=shouldAdd?[...existing,id]:existing.filter(x=>x!==id);
    if(!save()){state.formulaStudy.favorites=existing;return;}
    b.setAttribute('aria-pressed',shouldAdd);
    b.setAttribute('aria-label',`${shouldAdd?'取消收藏':'收藏'} ${f.name}`);
    b.innerHTML=icon('star')+(shouldAdd?'已收藏':'收藏');
    if(!shouldAdd&&view.scope==='favorites')rerenderFormulaResults();
    return;
  }
  if(action==='reveal'||action==='hide'){
    if(action==='reveal')view.revealed.add(id);else view.revealed.delete(id);
    showFormulaCard(id,action==='reveal'?'rate':'reveal');
    return;
  }
  if(action==='rate'){
    if(!formulaStudy(id,Number(b.dataset.fLevel)))return;
    updateFormulaCardStatus(host,id);
    return;
  }
  if(action==='write-right'||action==='write-wrong'){
    const last=view.writing.get(id);
    const wrong=action==='write-wrong';
    const result=wrong?'wrong':'correct';
    if(!last||last.saved===result)return;
    if(!formulaStudy(id,wrong?0:2,wrong))return;
    view.writing.set(id,{...last,result,saved:result,message:wrong?'已自评为错误，已安排复习。':'已记录为正确。'});
    showFormulaCard(id,action);
    return;
  }
  if(action==='next'||action==='previous'){
    const out=$(`[data-f-steps="${id}"]`,host);
    const next=Math.max(0,Math.min(f.steps.length,Number(out.dataset.step)+(action==='next'?1:-1)));
    out.dataset.step=next;
    out.innerHTML=next?f.steps.slice(0,next).map((s,i)=>`<p class="step">${i+1}. ${rich(s)}</p>`).join(''):'<p class="meta">可先计算，再逐步核对。</p>';
    $('.formula-step-count',host).textContent=`${next} / ${f.steps.length} 步`;
    const prevButton=$('[data-f-action=previous]',host), nextButton=$('[data-f-action=next]',host);
    prevButton.disabled=next===0;
    nextButton.disabled=next===f.steps.length;
    if(b.disabled)(b===prevButton?nextButton:prevButton).focus({preventScroll:true});
  }
});
document.addEventListener('submit',ev=>{
  const form=ev.target, id=form.dataset.fWrite;
  if(!id)return;
  ev.preventDefault();
  const text=String(new FormData(form).get('answer')||'').trim();
  if(!text){toast('先写下你记得的公式。');return;}
  const previous=formulaViewState.writing.get(id);
  const result=writeFormulaResult(formulaById.get(id),text);
  if(previous?.text===text&&previous.saved)return;
  if(result.result!=='manual'){
    if(!formulaStudy(id,result.result==='wrong'?0:2,result.result==='wrong'))return;
    result.saved=result.result;
  }
  formulaViewState.writing.set(id,result);
  showFormulaCard(id,'write-right');
});
function formulaSettings(){
  return `<section class="panel"><h2>公式学习备份</h2><p class="muted spaced">此备份只包含公式收藏、掌握记录和复习日期。可单独恢复，也包含在完整备份中。</p>
   <div class="actions spaced">${formulaAction('下载公式学习 JSON','export','','subtle')}</div>
   <form class="stack spaced" data-form="prepareFormulaRestore">${field('选择公式学习备份','<input type="file" name="backup" accept=".json,application/json" required>')}
   <div>${submit('检查公式备份','subtle')}</div></form></section>`;
}
