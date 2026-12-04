'use strict';
const $ = (query,root=document)=>root.querySelector(query);
const $$ = (query,root=document)=>[...root.querySelectorAll(query)];
const names = {home:'学习总览',plan:'30 天计划',course:'七章课程',practice:'章末练习',errors:'错题本',formulas:'公式知识库','formula-library':'公式速览',exam:'模拟考试',settings:'数据与设置'};
const paths = {
 home:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',plan:'M4 6h16v15H4z M8 3v6 M16 3v6 M4 11h16 M8 15h2 M14 15h2',
 course:'M3 5c4-1 7 0 9 2v14c-2-2-5-3-9-2z M21 5c-4-1-7 0-9 2v14c2-2 5-3 9-2z',practice:'M4 4h16v17H4z M8 8h8 M8 12h8 M8 16h5',
 errors:'M6 3h13v18H6z M3 7h5 M3 12h5 M3 17h5 M11 10l4 4 M15 10l-4 4',formulas:'M18 4H6l7 8-7 8h12',exam:'M7 4H5v17h14V4h-2 M9 3h6v4H9z M8 12h8 M8 16h6',settings:'M4 7h16 M4 12h16 M4 17h16 M8 5v4 M15 10v4 M10 15v4',
 moon:'M20 15a8 8 0 0 1-11-11A9 9 0 1 0 20 15z',sun:'M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8 M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2',
 menu:'M4 6h16 M4 12h16 M4 18h16',clock:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18 M12 7v5l3 2',flame:'M12 22c-5 0-8-3-8-7 0-4 3-6 5-9 0 3 2 4 3 4 2-3 3-5 2-8 4 4 6 8 6 12 0 5-3 8-8 8z',
 wave:'M3 17C7 17 7 7 12 7s5 10 9 10 M3 20h18',slope:'M3 19h18 M6 21V4 M5 17L19 6 M6 16q3 4 12-10',trend:'M3 19h18 M4 17l6-7 4 3 6-8 M16 5h4v4',
 integral:'M16 4c-4-4-5 1-5 4v9c0 3-2 5-5 3',area:'M4 4v16h16 M5 19c6-1 6-10 14-12v12',layers:'M3 8l9-5 9 5-9 5z M3 12l9 5 9-5 M3 16l9 5 9-5',branch:'M5 5v14 M5 8h8l6-4 M5 14h8l6 5 M17 4h2v2 M17 19h2v-2',check:'m5 12 4 4L19 6',star:'m12 3 2.7 5.5 6 .9-4.3 4.3 1 6-5.4-2.8-5.4 2.8 1-6L2.3 9.4l6-.9z',close:'M6 6l12 12 M18 6 6 18'
};
const icon = key=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[key]||paths.course}"/></svg>`;
const esc = x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const math = (tex,display=false)=>{
  try {return `<span class="${display?'math-display':'math-inline'}">${katex.renderToString(tex,{displayMode:display,throwOnError:true,strict:'ignore'})}</span>`;}
  catch {return `<code class="math-fallback">${esc(tex)}</code>`;}
};
const rich = x=>String(x??'').split(/\$(.+?)\$/g).map((p,i)=>i%2?math(p):esc(p)).join('');
const key='calculus-final-v1';
const empty=()=>({version:1,theme:'light',mastery:{},daily:{},targets:[60,90,30],answers:{},wrong:{},favorites:[],custom:[],exams:[],active:null,formulaStudy:freshFormulaState()});
let storageProblem=false;
let state=empty();
function save() {
  try {localStorage.setItem(key,JSON.stringify(state));storageProblem=false;return true;}
  catch {storageProblem=true;toast('浏览器存储失败，请导出备份并释放空间。');return false;}
}
function course(){
  const c=chapters[Number(route[1])-1];
  if(!c)return heading('七章课程','从函数与极限开始，逐步建立导数、积分和微分方程的基础。')+chapterCards();
  const l=byLesson[route[2]]?.chapter===c.id?byLesson[route[2]]:null;
  const p=progressLs(c.lessons);
  const toc=`<aside class="panel"><h2>本章目录</h2><p class="meta spaced">${p.done}/${p.total} 已掌握</p>${bar(p.done,p.total)}<div class="course-list">${c.lessons.map((x,i)=>`<a href="#course/${c.id}/${x.id}" ${x.id===l?.id?'aria-current="true"':''}><span>${i+1}. ${x.title}</span><span class="meta">${state.mastery[x.id]===2?'✓':state.mastery[x.id]===1?'在学':''}</span></a>`).join('')}<a href="#practice/${c.id}"><strong>总习题${numeral[c.id-1]}</strong></a></div></aside>`;
  if(!l)return heading(c.title,c.subtitle,`<a href="#course">七章课程</a> · 第${numeral[c.id-1]}章`)+
    `<div class="course-layout">${toc}<section class="panel"><h2>本章学习目标</h2><p class="spaced">${c.subtitle}。按照目录先读公式的条件，再用例题和自测检验能否独立应用。</p><div class="actions spaced">${nav(p.done===p.total?'重温本章':'开始学习',`course/${c.id}/${(c.lessons.find(x=>state.mastery[x.id]!==2)||c.lessons[0]).id}`,'primary')}${nav(`总习题${numeral[c.id-1]}`,`practice/${c.id}`)}</div></section></div>`;
  const i=c.lessons.indexOf(l);
  const plots={'1-3':'limit','2-1':'derivative','5-1':'integral','7-2':'ode'};
  const exampleSteps=stepCounts[l.id]||0;
  const q=quickChecks.find(x=>x.lesson===l.id);
  const extra=exampleVariants[l.id];
  return heading(l.title,'',`<a href="#course/${c.id}">第${numeral[c.id-1]}章 ${c.title}</a> · 第 ${i+1} 节`)+
    `<div class="course-layout">${toc}<div class="stack lesson-body"><section class="panel"><div class="section-head"><h2>知识点是什么</h2><span class="pill ${state.mastery[l.id]===2?'good':''}">${lessonStatuses[state.mastery[l.id]||0]}</span></div><p>${rich(l.what)}</p><p><strong>为什么要学</strong> ${rich(l.why)}</p><div class="actions status-buttons">${lessonStatuses.map((s,n)=>`<button class="btn" type="button" data-act="mastery" data-arg="${l.id}/${n}" aria-pressed="${(state.mastery[l.id]||0)===n}">${s}</button>`).join('')}</div></section>
    <section class="panel"><h2>核心公式</h2><div class="formula-box">${math(l.formula,true)}</div><p>${rich(l.conditions)}</p><h3 class="spaced">解题步骤</h3><ol>${l.steps.map(s=>`<li>${rich(s)}</li>`).join('')}</ol><div class="tip"><strong>易错点</strong> ${rich(l.mistake)}</div></section>
    ${plots[l.id]?plotCard(plots[l.id]):''}
    <section class="panel"><div class="section-head"><h2>典型例题与逐步演示</h2><span class="pill">${original}</span></div><details><summary>热身例题</summary><p class="spaced">${rich(extra[0])}</p><p class="tip">${rich(extra[1])}</p></details><h3 class="spaced">标准例题</h3><p class="spaced">${rich(l.example)}</p><div class="steps" aria-live="polite">${l.solution.slice(0,exampleSteps).map((s,j)=>`<div class="step"><strong>${j+1}.</strong> ${rich(s)}</div>`).join('')}</div><div class="actions">${btn(exampleSteps===0?'显示第一步':'下一步','step',l.id,'primary').replace('data-act',exampleSteps>=l.solution.length?'disabled data-act':'data-act')}${btn('重置步骤','stepReset',l.id)}<span class="meta">${exampleSteps}/${l.solution.length} 步</span></div></section>
    ${questionCard(q,'课后自测')}
    <div class="actions">${i>0?nav('上一节',`course/${c.id}/${c.lessons[i-1].id}`):''}${i<c.lessons.length-1?nav('下一节',`course/${c.id}/${c.lessons[i+1].id}`,'primary'):nav('进入总习题',`practice/${c.id}`,'primary')}</div></div></div>`;
}
function plotCard(kind){
  const data={
    limit:['极限互动演示',String.raw`$f(x)=(x^2-4)/(x-2)$，移动 $x$，观察空心点两边的输出。`,
      [['x','趋近位置 x',1,3,.01,1.5]]],
    derivative:['切线与割线互动演示',String.raw`$f(x)=x^2$。拖动切点与增量，比较割线斜率 $2a+h$ 和切线斜率 $2a$。`,
      [['a','切点 a',-1.4,1.4,.1,.7],['h','增量 h',-.8,.8,.02,.6]]],
    integral:['定积分面积与黎曼和',String.raw`$f(x)=x^2+0.3$。调整积分区间和矩形数，比较右端点和与确切面积。`,
      [['a','下限 a',0,2,.1,0],['b','上限 b',0,2,.1,1.8],['n','矩形数量',2,40,1,8]]],
    ode:['初值与解曲线',String.raw`$y'=-2y,\ y(0)=y_0$。改变初始值，观察 $y=y_0e^{-2x}$ 的变化。`,
      [['y','初值 y₀',-4,4,.1,3],['x','观察时刻 x',0,2.5,.05,.5]]]
  }[kind];
  return `<section class="panel" data-plot="${kind}"><h2>${data[0]}</h2><p>${rich(data[1])}</p><div class="plot-root"></div><div class="form-grid">${data[2].map(([id,title,min,max,step,v])=>field(`${title} <output data-out="${id}">${v}</output>`,`<input type="range" data-input="${id}" min="${min}" max="${max}" step="${step}" value="${v}">`)).join('')}</div><p class="tip plot-info" aria-live="polite"></p></section>`;
}
function updatePlot(el,event){
  const kind=el.dataset.plot;
  const inputs=Object.fromEntries($$('[data-input]',el).map(x=>[x.dataset.input,x]));
  if(kind==='integral'&&Number(inputs.a.value)>Number(inputs.b.value)){
    if(event?.dataset.input==='a')inputs.b.value=inputs.a.value; else inputs.a.value=inputs.b.value;
  }
  const values=Object.fromEntries(Object.entries(inputs).map(([k,obj])=>[k,Number(obj.value)]));
  Object.entries(values).forEach(([k,v])=>$(`[data-out="${k}"]`,el).textContent=v);
  const range={limit:[1,3,2.8,5.2],derivative:[-2.1,2.1,-1,5],integral:[0,2.15,0,4.8],ode:[0,2.65,-4.5,4.5]}[kind];
  const [lo,hi,bot,top]=range;
  const X=x=>45+(x-lo)/(hi-lo)*518;
  const Y=y=>223-(y-bot)/(top-bot)*191;
  const graph=(f,a=lo,b=hi)=>Array.from({length:81},(_,i)=>{
    const x=a+(b-a)*i/80;return `${i?'L':'M'}${X(x).toFixed(2)} ${Y(f(x)).toFixed(2)}`;
  }).join('');
  const curve=(d,color='#657af2',more='')=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="2.7" ${more}/>`;
  const dot=(x,y,hollow=false)=>`<circle cx="${X(x)}" cy="${Y(y)}" r="${hollow?6:5}" fill="${hollow?'var(--panel)':'#657af2'}" stroke="${hollow?'#657af2':'var(--panel)'}" stroke-width="2"/>`;
  const decimals=n=>Number(n.toFixed(4)).toString();
  const label=(x,y,text)=>`<text class="chart-text" x="${x}" y="${y}">${text}</text>`;
  const grid=Array.from({length:6},(_,i)=>{const y=bot+(top-bot)*i/5;return `<path d="M45 ${Y(y)}H563" stroke="var(--line)"/>${label(5,Y(y)+4,decimals(y))}`;}).join('')+
    Array.from({length:6},(_,i)=>{const x=lo+(hi-lo)*i/5;return `<path d="M${X(x)} 32V223" stroke="var(--line)"/>${label(X(x)-7,244,Number(x.toFixed(2)))}`;}).join('');
  let drawing='',message='';
  if(kind==='limit'){
    drawing=curve(graph(x=>x+2))+dot(2,4,true);
    if(values.x!==2)drawing+=dot(values.x,values.x+2);
    message=values.x===2?'x = 2 时原函数无定义，曲线空洞处的极限是 4。':`x = ${values.x}，f(x) = ${decimals(values.x+2)}。从${values.x<2?'左':'右'}侧趋近 2 时，输出趋近 4。`;
  }else if(kind==='derivative'){
    const {a,h}=values, f=x=>x*x;
    drawing=curve(graph(f))+curve(graph(x=>a*a+2*a*(x-a)),'#1b9f7d')+dot(a,a*a);
    if(h!==0)drawing+=curve(graph(x=>a*a+(2*a+h)*(x-a)),'#df8552','stroke-dasharray="6 4"')+dot(a+h,f(a+h));
    message=`切线斜率 ${decimals(2*a)}（绿线） · ${h===0?'h = 0，割线两点重合，差商无定义':`割线斜率 ${decimals(2*a+h)}（橙色虚线）`}`;
  }else if(kind==='integral'){
    const {a,b,n}=values,f=x=>x*x+.3, dx=(b-a)/n;
    const shape=graph(f,a,b)+`L${X(b)} ${Y(0)}H${X(a)}Z`;
    drawing=`<path d="${shape}" fill="#627af935"/>`+Array.from({length:n},(_,i)=>{
      const height=f(a+(i+1)*dx);
      return `<rect x="${X(a+i*dx)}" y="${Y(height)}" width="${X(a+dx)-X(a)}" height="${Y(0)-Y(height)}" stroke="#7081e0" stroke-width="1" fill="#6073d215"/>`;
    }).join('')+curve(graph(f));
    const sum=Array.from({length:n},(_,i)=>f(a+(i+1)*dx)*dx).reduce((x,y)=>x+y,0), exact=(b**3-a**3)/3+.3*(b-a);
    message=`[${a}, ${b}] · 右端点和 ${decimals(sum)} · 确切面积 ${decimals(exact)} · 差 ${decimals(sum-exact)}`;
  }else{
    const f=x=>values.y*Math.exp(-2*x);
    drawing=curve(graph(f))+dot(0,values.y)+dot(values.x,f(values.x));
    message=`y(0) = ${values.y}，y(${values.x}) ≈ ${decimals(f(values.x))}。初值决定整个解曲线。`;
  }
  const id='clip-'+(el.dataset.plotId||kind);
  $('.plot-root',el).innerHTML=`<svg class="plot" role="img" aria-label="${esc(message)}" viewBox="0 0 585 255"><defs><clipPath id="${id}"><rect x="45" y="32" width="518" height="191"/></clipPath></defs>${grid}<g clip-path="url(#${id})">${bot<=0&&top>=0?`<path d="M45 ${Y(0)}H563" stroke="var(--dim)"/>`:''}${drawing}</g>${label(564,243,'x')}${label(32,23,'y')}</svg>`;
  $('.plot-info',el).textContent=message;
}
const exampleVariants = Object.fromEntries(String.raw`
1-1|求 $1/(x-1)$ 的定义域。|分母不能为零，所以 $x\ne1$。
1-2|猜测 $a_n=1/n$ 的极限。|$n$ 越大，$1/n$ 越小且为正，趋于 $0$。
1-3|求 $\lim_{x\to2}(x+1)$。|多项式连续，可代入得 $3$。
1-4|$x\to0$ 时，$3x$ 是无穷小吗？|是，$3x$ 连续且趋于 $0$。
1-5|$\lim_{x\to1}(x^2+x)$ 等于多少？|两项各趋于 $1$，和为 $2$。
1-6|$\lim_{x\to0}\sin(2x)/(2x)$？|令 $u=2x$，直接得到 $1$。
1-7|$x\to0$ 时比较 $x^2$ 与 $x$。|比值 $x^2/x=x\to0$，前者为高阶无穷小。
1-8|$x^2$ 在 $0$ 连续吗？|极限和该点函数值均为零，所以连续。
1-9|$\lim_{x\to0} e^{2x}$？|内层趋于 $0$，指数连续，结果为 $1$。
1-10|函数 $f(x)=x$ 在 $[1,3]$ 是否达到最大值？|达到，在右端点取得 $3$。
2-1|常函数 $y=7$ 的导数？|任何增量下差商都为零，故导数为零。
2-2|求 $(x^3)'$。|用幂函数法则得到 $3x^2$。
2-3|求 $(3x^2)''$。|先得 $6x$，再求导得到 $6$。
2-4|$x=2t,y=5t$ 的斜率？|用 $y'(t)/x'(t)=5/2$。
2-5|$y=6x$，$dx=0.1$ 时求 $dy$。|乘以固定斜率得 $0.6$。
3-1|$f(x)=4x$ 在 $[0,1]$ 哪些点满足拉格朗日结论？|任意内部点，导数恒等于割线斜率 $4$。
3-2|$\lim_{x\to0}\sin x/x$ 可否用洛必达？|可，原式为 $0/0$，求导比趋于 $1$。
3-3|$1+3x+x^2$ 的零点一阶泰勒多项式？|取常数项和一次项，得到 $1+3x$。
3-4|$2x+1$ 在实数范围是否递增？|导数恒为正，所以严格递增。
3-5|$x^2$ 的极小值？|原点左减右增，极小值为 $0$。
3-6|$1/x$ 的两条渐近线？|在零点附近无界，无穷远趋零，渐近线为 $x=0,y=0$。
3-7|直线 $y=3x$ 的曲率？|二阶导数为零，所以曲率为零。
3-8|对 $f(x)=x-5$ 从 $0$ 做一次牛顿迭代。|导数为 $1$，更新为 $0-(-5)/1=5$。
4-1|求 $\int 2x\,dx$。|$x^2$ 求导为 $2x$，结果为 $x^2+C$。
4-2|求 $\int 3(3x+1)^2dx$。|设 $u=3x+1$，得到 $(3x+1)^3/3+C$。
4-3|求 $\int x\cos x\,dx$。|取 $u=x,dv=\cos x\,dx$，得 $x\sin x+\cos x+C$。
4-4|化简 $x/(x+1)$ 以便积分。|多项式除法得 $1-1/(x+1)$。
4-5|求 $\int dx/(x^2+1)$。|表项中 $a=1$，得 $\arctan x+C$。
5-1|求 $\int_0^2 3\,dx$。|矩形宽 $2$ 高 $3$，结果为 $6$。
5-2|求 $\int_0^2 x\,dx$。|以 $x^2/2$ 为原函数，计算两端点的差为 $2$。
5-3|求 $\int_0^1 2x(x^2+1)\,dx$。|代换 $u=x^2+1$，在 $[1,2]$ 积分 $u$ 得 $3/2$。
5-4|$\int_0^1 x^{-1/2}dx$ 收敛吗？|从 $\varepsilon$ 积分得到 $2-2\sqrt{\varepsilon}$，极限为 $2$。
5-5|$\Gamma(1)$ 的值？|计算 $\int_0^\infty e^{-t}dt=1$。
6-1|长度 $6$ 的杆线密度恒为 $2$，总质量？|取 $dm=2dx$ 并积分，得 $12$。
6-2|$y=2$ 在 $[0,3]$ 与横轴围成多大区域？|积 $\int_0^3 2dx=6$。
6-3|恒力 $5$ 牛沿运动方向作用，物体位移 $3$ 米，做功？|积 $\int_0^3 5dx=15$ 焦耳。
7-1|$y'-x=0$ 有几阶？|最高导数为 $y'$，是一阶。
7-2|解 $y'=x$。|对 $x$ 积分得 $y=x^2/2+C$。
7-3|对 $y'=1+y/x$ 应选哪个变量替换？|设 $u=y/x$，得到 $xu'=1$。
7-4|解 $y'+y=0$。|乘 $e^x$ 得 $(e^xy)'=0$，所以 $y=Ce^{-x}$。
7-5|解 $y''=0$。|先积成 $y'=C_1$，再积得 $y=C_1x+C_2$。
7-6|齐次方程 $y''-y=0$ 已知两解，能线性叠加吗？|能，线性算子作用于其线性组合仍为零。
7-7|$y''-y=0$ 的特征根是什么？|特征方程为 $r^2-1=0$，根为 $\pm1$。
7-8|$y''+y=5$ 的一个常数特解？|用 $y=A$，得 $A=5$。
7-9|$x^2y''=0$ 在 $x>0$ 的解？|约去非零 $x^2$，积分两次得 $y=C_1+C_2x$。
7-10|$u'=2u,v'=-v$ 如何求解？|已解耦，分别积分得 $u=C_1e^{2x},v=C_2e^{-x}$。
`.trim().split('\n').map(s=>{const [id,q,a]=splitFields(s);return [id,[q,a]];}));
const answerDefault=()=>({text:'',reveal:false,correct:null,mastery:0,cause:''});
const cleanAnswer=s=>String(s).normalize('NFKC').replace(/\\(?:left|right)/g,'').replaceAll('$','').replace(/[−–]/g,'-').replace(/[\s，。]/g,'').replace(/[{}]/g,'').toLowerCase();
function comparable(s){
  const x=cleanAnswer(s);
  const m=x.match(/^([-+]?\d+(?:\.\d+)?)\/([-+]?\d+(?:\.\d+)?)$/);
  if(m&&+m[2]!==0)return +m[1]/+m[2];
  return /^[-+]?\d+(?:\.\d+)?$/.test(x)?Number(x):null;
}
function choiceCheck(q,s){
  if(!String(s).trim())return false;
  const signature=cleanAnswer(s);
  if(signature===cleanAnswer(q.answer))return true;
  if(q.id==='d20'&&['e^3-1','exp(3)-1','e**3-1'].includes(signature))return true;
  const a=comparable(s), b=comparable(q.answer);
  return a!==null&&b!==null&&Math.abs(a-b)<1e-10*Math.max(1,Math.abs(b));
}
function questionCard(q,title=''){
  const a=state.answers[q.id]||answerDefault();
  const solution=a.reveal?`<div class="feedback ${a.correct===true?'good':a.correct===false?'bad':''}"><strong>${a.correct===true?'已标为正确':a.correct===false?'已记入错题本':'参考答案'}</strong><div>${q.answer?rich(q.answer):'请对照教材或课程笔记。'}</div>${q.solution.length?`<ol>${q.solution.map(s=>`<li>${rich(s)}</li>`).join('')}</ol>`:''}</div>
    <form data-form="judge" data-id="${q.id}" class="stack spaced">${field('错误原因（判错时保存）',`<select name="cause" required>${opts(causes,a.cause||causes[0])}</select>`)}<div class="actions"><button class="btn" type="submit" name="verdict" value="right">判为正确</button><button class="btn" type="submit" name="verdict" value="wrong">判为错误并收录</button>${btn('重做','redo',q.id)}</div></form>`:'';
  return `<article class="panel practice" id="question-${q.id}"><div class="section-head"><div><h2>${title||q.type+'题'}</h2><span class="meta">第${numeral[q.chapter-1]}章 · ${esc(byLesson[q.lesson]?.title)}${q.ref?' · '+esc(q.ref):''}</span></div><div class="row"><span class="pill">${esc(q.difficulty)}</span><span class="pill">${esc(q.source)}</span></div></div><p>${rich(q.prompt)}</p>${q.image?`<img class="question-image" src="${esc(q.image)}" alt="学生录入的教材题照片">`:''}
    <form data-form="answer" data-id="${q.id}" class="stack spaced">${field('我的作答',area('answer',a.text,`maxlength="10000" data-draft="${q.id}"`))}<div class="actions">${submit(a.reveal?'保存作答':'保存并对答案','subtle')}</div></form>${solution}<div class="spaced">${field('题目掌握状态',`<select data-mastery-q="${q.id}">${opts(lessonStatuses.map((s,i)=>[i,s]),a.mastery)}</select>`)}</div></article>`;
}
function practice(){
  const c=chapters[Number(route[1])-1], f=filters.practice;
  const id=route[2]&&question(route[2])?.chapter===c?.id?route[2]:'';
  const qList=questions().filter(q=>(!c||q.chapter===c.id)&&(!f.level||q.difficulty===f.level)&&(!f.source||(f.source==='custom')===q.id.startsWith('u-')));
  const shown=id?[question(id)]:c?qList:qList.filter(q=>q.type!=='自测'||q.id.startsWith('u-'));
  const scope=c?'总习题'+numeral[c.id-1]:'章末练习';
  if(!c&&!id)return heading(scope,'七章原创分层训练。可以录入自己持有的教材题目或题照。')+`<div class="actions" style="margin-bottom:16px">${btn('录入教材题','custom','1','primary')}${nav('浏览混合题单','practice/all')}</div>`+
    (route[1]==='all'?`<div class="stack">${shown.map(q=>questionCard(q)).join('')||emptyCard('当前没有题目。')}</div>`:`<div class="chapter-grid">${chapters.map(ch=>`<a class="chapter-card" href="#practice/${ch.id}"><span class="tile-icon" style="width:35px">${icon(chapterIcons[ch.id-1])}</span><h3>总习题${numeral[ch.id-1]}</h3><p class="meta">${ch.title} · ${questions().filter(q=>q.chapter===ch.id).length} 题</p></a>`).join('')}</div>`);
  return heading(scope,`${c.title} · 章末训练`, `<a href="#practice">章末练习</a>${id?` · <a href="#practice/${c.id}">返回总习题</a>`:''}`)+
    `<section class="panel section-head"><div><h2>${id?'查看题目':'题单筛选'}</h2><p class="meta spaced">内置习题为 AI 原创同类型练习题。教材题以自己的录入资料为准。</p></div>${btn('录入教材题','custom',c.id,'subtle')}</section>
    ${id?'':`<section class="panel form-grid" style="margin-bottom:15px">${field('难度',`<select data-filter="practice/level">${opts([['','全部难度'],...levels],f.level||'')}</select>`)}${field('来源',`<select data-filter="practice/source">${opts([['','全部来源'],['ai','AI 原创'],['custom','我的教材题']],f.source||'')}</select>`)}</section>`}
    <div class="stack">${shown.map(q=>questionCard(q,q.type==='自测'?(q.id.startsWith('u-')?'我的教材题':'基础训练'):'')).join('')||emptyCard('当前筛选下没有题目。')}</div>`;
}
function errors(){
  const f=filters.errors, all=Object.entries(state.wrong).filter(([id])=>question(id));
  const result=all.filter(([id,w])=>{
    const q=question(id);
    return (!f.chapter||q.chapter===+f.chapter)&&(!f.level||q.difficulty===f.level)&&(!f.cause||w.cause===f.cause)&&(!f.status||(f.status==='yes')===w.mastered)&&(!f.due||(!w.mastered&&w.due<=studyDate()));
  }).sort((a,b)=>Number(a[1].mastered)-Number(b[1].mastered)||a[1].due.localeCompare(b[1].due));
  return heading('错题本',`共 ${all.length} 题 · ${all.filter(([,w])=>!w.mastered&&w.due<=studyDate()).length} 题待复习`) +
    `<div class="stack"><section class="panel form-grid">${field('章节',`<select data-filter="errors/chapter">${chOpts(f.chapter||'')}</select>`)}${field('难度',`<select data-filter="errors/level">${opts([['','全部难度'],...levels],f.level||'')}</select>`)}${field('错误类型',`<select data-filter="errors/cause">${opts([['','全部错因'],...causes],f.cause||'')}</select>`)}${field('掌握状态',`<select data-filter="errors/status">${opts([['','全部'],['no','待掌握'],['yes','已掌握']],f.status||'')}</select>`)}${field('复习时间',`<select data-filter="errors/due">${opts([['','全部日期'],['due','今日及以前到期']],f.due||'')}</select>`)}</section>
    ${result.length?result.map(([id,w])=>{
      const q=question(id);
      return `<article class="panel"><div class="section-head"><div><h2>第${numeral[q.chapter-1]}章 · ${esc(byLesson[q.lesson]?.title)}</h2><span class="meta">${q.difficulty} · ${esc(q.source)}</span></div><span class="pill ${w.mastered?'good':'bad'}">${w.mastered?'已掌握':'待掌握'}</span></div>
        <p>${rich(q.prompt)}</p>${q.image?`<img class="question-image" src="${esc(q.image)}" alt="教材题照片">`:''}<p class="spaced"><strong>我的错误答案</strong> ${rich(w.text||'未作答')}</p><p class="spaced"><strong>正确答案</strong> ${rich(q.answer||'请核对教材')}</p><details class="spaced"><summary>正确解题过程</summary><ol>${q.solution.map(x=>`<li>${rich(x)}</li>`).join('')||'<li>请核对教材解析。</li>'}</ol></details>
        <form class="stack spaced" data-form="wrong" data-id="${id}"><div class="form-grid">${field('错误原因',`<select name="cause">${opts(causes,w.cause)}</select>`)}${field('下次复习日期',`<input type="date" name="due" value="${esc(w.due)}" required>`)}${field('掌握状态',`<select name="mastered">${opts([['no','待掌握'],['yes','已掌握']],w.mastered?'yes':'no')}</select>`)}</div><div class="actions">${submit('保存复盘','subtle')}${btn('重做此题','errorRedo',id)}</div></form></article>`;
    }).join(''):emptyCard(all.length?'当前筛选下没有错题。':'在自测或章末训练中判错，或提交有失分的模拟卷，即可加入错题本。')}</div>`;
}
function formulas(){
  const f=filters.formulas;
  return heading('公式知识库','按章节搜索公式、使用条件和典型题型。')+
    `<div class="stack"><section class="panel"><div class="form-grid">${field('搜索公式',`<input type="search" data-filter="formulas/search" placeholder="如：洛必达、换元、曲率" value="${esc(f.search||'')}">`)}${field('章节',`<select data-filter="formulas/chapter">${chOpts(f.chapter||'')}</select>`)}${field('显示范围',`<select data-filter="formulas/scope">${opts([['','全部公式'],['stars','我的收藏']],f.scope||'')}</select>`)}</div><div class="actions spaced">${btn(f.fast?'退出考前速查':'考前速查','fast','','subtle')}</div></section><div id="formula-result" class="stack">${formulaResults()}</div></div>`;
}
function formulaResults(){
  const f=filters.formulas, term=(f.search||'').trim().toLowerCase();
  const list=lessons.filter(l=>(!f.chapter||l.chapter===+f.chapter)&&(!f.scope||state.favorites.includes(l.id))&&(!term||`${l.title} ${l.formula} ${l.conditions} ${l.example} ${l.why}`.toLowerCase().includes(term)));
  return list.length?list.map(l=>{
    const selected=state.favorites.includes(l.id);
    return `<article class="panel"><div class="section-head"><div><h2>${l.title}</h2><span class="meta">第${numeral[l.chapter-1]}章</span></div><button type="button" class="btn ${selected?'subtle':''}" aria-pressed="${selected}" data-act="favorite" data-arg="${l.id}">${icon('star')}${selected?'已收藏':'收藏'}</button></div>
      <div class="formula-box">${math(l.formula,true)}</div><p><strong>符号与条件</strong> ${rich(l.conditions)}</p>
      ${f.fast?'':`<p class="spaced"><strong>适用题型</strong> ${rich(l.why)}</p><p class="spaced"><strong>典型例题</strong> ${rich(l.example)}</p><p class="tip"><strong>易错提醒</strong> ${rich(l.mistake)}</p><div class="spaced">${nav('查看例题过程',`course/${l.chapter}/${l.id}`)}</div>`}</article>`;
  }).join(''):emptyCard('没有符合条件的公式。');
}
const examTypes=['选择','填空','计算','综合'];
function examQuestions(e){return e.items.map(id=>drills.find(q=>q.id===id));}
function questionPoints(e,i){return Math.floor(e.total/14)+(i<e.total%14?1:0);}
function rubricPoints(e,i,step,count){
  const max=questionPoints(e,i);
  return Math.floor((step+1)*max/count)-Math.floor(step*max/count);
}
function grade(e,q,i){
  const response=e.responses[q.id]||'';
  if(q.options||q.type==='填空')return choiceCheck(q,response)?questionPoints(e,i):0;
  if(!response.trim())return 0;
  const marks=e.marks[q.id];
  return marks?marks.reduce((sum,v,j)=>sum+(v?rubricPoints(e,i,j,marks.length):0),0):null;
}
function exam(){
  const e=state.active;
  if(e){
    const list=examQuestions(e);
    return heading('模拟考试',`原创模拟卷 ${e.form==='b'?'B':'A'} · ${e.total} 分 · ${list.length} 题`)+
    `<div class="stack"><div class="panel section-head exam-clock"><div><h2 id="exam-clock" role="timer" aria-label="剩余考试时间">倒计时</h2><p class="meta spaced">改动自动保存，到时自动交卷。</p></div>${btn('交卷','submitExam','','primary')}</div>
    ${list.map((q,i)=>`<article class="panel"><div class="section-head"><h2>${i+1}. ${q.type}题</h2><span class="pill">${questionPoints(e,i)} 分</span></div><p>${rich(q.prompt)}</p><div class="stack spaced">${q.options?q.options.map((o,j)=>`<label class="option"><input type="radio" name="${q.id}" value="${esc(o)}" data-exam-answer="${q.id}" ${e.responses[q.id]===o?'checked':''}><span>${'ABCD'[j]}. ${rich(o)}</span></label>`).join(''):field('我的作答',q.type==='填空'?`<input type="text" data-exam-answer="${q.id}" maxlength="10000" value="${esc(e.responses[q.id]||'')}" placeholder="可输入数字、分数或表达式">`:area(q.id,e.responses[q.id]||'',`maxlength="10000" data-exam-answer="${q.id}" placeholder="写下关键步骤和结果"`))}</div></article>`).join('')}</div>`;
  }
  const previous=state.exams.find(e=>e.id===route[1]);
  if(previous)return examReport(previous);
  return heading('模拟考试','两套 AI 原创模拟卷覆盖七章。题型与计分为本平台练习设置，学校考试范围以老师通知为准。')+
    `<div class="stack"><form class="panel stack" data-form="startExam"><h2>配置模拟卷</h2><div class="form-grid">${field('试卷',`<select name="form">${opts([['a','原创模拟卷 A'],['b','原创模拟卷 B']],'a')}</select>`)}${field('考试时长（分钟）','<input type="number" name="duration" min="1" max="300" value="120" required>')}${field('考试总分','<input type="number" name="total" min="14" max="1000" value="100" required>')}</div><p class="meta">每套 14 题，每章 2 题，含选择、填空、计算和综合四类。分值均分，余数从首题起逐题加一。</p><div>${submit('开始考试')}</div></form>
    <section class="panel"><h2>历史成绩</h2>${state.exams.length?`<div class="course-list">${state.exams.map(e=>{
      const scores=examQuestions(e).map((q,i)=>grade(e,q,i));
      return `<a href="#exam/${e.id}"><span>${dateLabel(studyDate(new Date(e.start)))} · 模拟卷 ${e.form==='b'?'B':'A'}</span><span>${scores.reduce((n,s)=>n+(s||0),0)} / ${e.total}${scores.includes(null)?' · 待自评':''}</span></a>`;
    }).join('')}</div>`:'<p class="muted spaced">首次交卷后会在这里显示成绩。</p>'}</section></div>`;
}
function examReport(e){
  const list=examQuestions(e);
  const scores=list.map((q,i)=>grade(e,q,i));
  const sum=scores.reduce((n,s)=>n+(s||0),0);
  const waiting=scores.filter(x=>x===null).length;
  const chapterStats=chapters.map(ch=>{
    let total=0,done=0,pending=0;
    list.forEach((q,i)=>{if(q.chapter!==ch.id)return;total+=questionPoints(e,i);done+=scores[i]||0;pending+=Number(scores[i]===null);});
    return {ch,total,done,pending};
  }).sort((a,b)=>a.done/a.total-b.done/b.total);
  return heading('成绩分析',`原创模拟卷 ${e.form==='b'?'B':'A'} · ${dateLabel(studyDate(new Date(e.start)))} · ${e.automatic?'到时自动交卷':'已交卷'}`, '<a href="#exam">模拟考试</a>')+
    `<div class="stack"><div class="panel"><div class="section-head"><h2>${waiting?'当前已确认得分':'本次总分'}</h2>${nav('回到考试首页','exam')}</div><div class="stat-value">${sum}<small>/ ${e.total} 分</small></div>${bar(sum,e.total,'试卷得分')}<p class="meta spaced">${waiting?`还有 ${waiting} 道主观题待自评。客观题和空白题已判分。`:'所有题目均已判分。'}</p></div>
    <section class="panel"><h2>章节薄弱项</h2><p class="meta spaced">从已确认得分率较低的章开始复习。含待评题的章节会随自评更新。</p>${chapterStats.map(({ch,total,done,pending})=>`<div class="spaced"><div class="row between"><a href="#course/${ch.id}">${ch.title}</a><span class="meta">${done}/${total} 分${pending?' · 待自评':''}</span></div>${bar(done,total,ch.title+'得分')}</div>`).join('')}</section>
    ${list.map((q,i)=>{
      const score=scores[i], subject=!q.options&&q.type!=='填空';
      return `<article class="panel" id="report-${q.id}"><div class="section-head"><h2>${i+1}. ${q.type}题 · 第${numeral[q.chapter-1]}章</h2><span class="pill ${score===questionPoints(e,i)?'good':score===0?'bad':''}">${score===null?'待自评':score+' / '+questionPoints(e,i)+' 分'}</span></div><p>${rich(q.prompt)}</p><p class="spaced"><strong>我的答案</strong> ${rich(e.responses[q.id]||'未作答')}</p><p class="spaced"><strong>参考答案</strong> ${rich(q.answer)}</p>
        ${subject&&e.responses[q.id]?.trim()?`<form class="stack spaced" data-form="score" data-id="${q.id}" data-exam="${e.id}"><h3>按步骤自评</h3>${q.solution.map((s,j)=>`<label class="option"><input type="checkbox" name="step${j}" ${e.marks[q.id]?.[j]?'checked':''}><span>${rich(s)} <strong>（${rubricPoints(e,i,j,q.solution.length)} 分）</strong></span></label>`).join('')}<div>${submit('保存本题自评','subtle')}</div></form>`:`<ol>${q.solution.map((s,j)=>`<li>${rich(s)}${subject?`（${rubricPoints(e,i,j,q.solution.length)} 分）`:''}</li>`).join('')}</ol>`}</article>`;
    }).join('')}</div>`;
}
function markWrong(q,text,cause='概念不理解'){
  const prev=state.wrong[q.id];
  state.wrong[q.id]={text,cause:prev&&!prev.mastered?prev.cause:cause,due:shift(studyDate(),1),mastered:false};
}
function finishExam(automatic=false){
  const e=state.active;if(!e)return;
  e.automatic=automatic;
  examQuestions(e).forEach((q,i)=>{const n=grade(e,q,i);if(n!==null&&n<questionPoints(e,i))markWrong(q,e.responses[q.id]||'',e.responses[q.id]?'计算错误':'审题错误');});
  state.exams.unshift(e);state.active=null;
  save();closeDialog();location.hash='exam/'+e.id;
  toast(automatic?'考试时间到，试卷已自动提交。':'交卷成功，成绩分析已生成。');
}
function tick(){
  const clock=$('#countdown');
  if(clock){
    const left=Math.max(0,Math.ceil((Date.parse('2027-01-03T00:00:00+08:00')-Date.now())/1000));
    if(left===0)clock.textContent=studyDate()==='2027-01-03'?'今天是考试日':'考试日期已过';
    else{
      const time=[Math.floor(left/86400),Math.floor(left/3600)%24,Math.floor(left/60)%60,left%60];
      clock.innerHTML=time.map((n,i)=>`<strong>${i?String(n).padStart(2,'0'):n}</strong><span>${['天','小时','分','秒'][i]}</span>`).join('');
    }
  }
  if(state.active){
    const left=Math.max(0,Math.ceil((state.active.end-Date.now())/1000));
    if(!left){finishExam(true);return;}
    const elem=$('#exam-clock');
    if(elem)elem.textContent=`剩余 ${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`;
  }
}
function settings(){
  return heading('数据与设置','学习状态、作答、错题、收藏和成绩保存在当前浏览器。')+
    `<div class="stack"><section class="panel"><h2>学习目标</h2><p class="spaced">知识学习 ${state.targets[0]} 分钟 · 习题训练 ${state.targets[1]} 分钟 · 错题复盘 ${state.targets[2]} 分钟</p><div class="actions spaced">${btn('调整目标','targets','','subtle')}</div></section>
    <section class="panel"><h2>导出与备份</h2><p class="spaced muted">CSV 便于查看每天的用时和任务。JSON 包含完整学习记录，可在另一台设备恢复。</p><div class="actions spaced">${btn('导出学习记录 CSV','csv')}${btn('下载完整备份 JSON','backup','', 'subtle')}</div></section>
    <section class="panel"><h2>恢复备份</h2><p class="spaced muted">只读取本网站生成的 JSON 文件。确认后会替换当前浏览器的学习记录。旧版备份会保留已有的公式学习记录。</p><form class="stack spaced" data-form="prepareRestore">${field('选择 JSON 备份','<input name="backup" type="file" accept=".json,application/json" required>')}<div>${submit('检查备份并继续')}</div></form></section>${formulaSettings()}</div>`;
}
function download(filename,content,type){
  const url=URL.createObjectURL(new Blob([content],{type}));
  const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function downloadCsv(){
  const all=[['日期','学习分钟数','知识学习完成','习题训练完成','错题复盘完成']];
  Object.entries(state.daily).sort(([a],[b])=>a.localeCompare(b)).forEach(([date,v])=>all.push([date,v.minutes,...v.tasks.map(x=>x?'是':'否')]));
  download('高数学习记录-'+studyDate()+'.csv','\ufeff'+all.map(row=>row.join(',')).join('\r\n'),'text/csv;charset=utf-8');
}
let pendingRestore=null;
let pendingFormulaRestore=null;
let preserveFormulaOnRestore=false;
function targetsDialog(){
  dialog('调整每日目标',`<form class="stack" data-form="targets"><div class="form-grid">${['知识学习','习题训练','错题复盘'].map((s,i)=>field(s+'（分钟）',`<input type="number" name="t${i}" min="0" max="720" required value="${state.targets[i]}">`)).join('')}</div><div>${submit('保存目标')}</div></form>`);
}
function logDay(d){
  dialog('记录学习时长',`<form class="stack" data-form="log" data-date="${d}"><p class="meta">${d} · 填写当天累计学习分钟数。</p>${field('实际用时（分钟）',`<input type="number" name="minutes" value="${dayInfo(d).minutes}" min="0" max="1440" required>`)}<div>${submit('保存时长')}</div></form>`);
}
function customDialog(c){
  const lOpts=(c)=>opts(chapters[c-1].lessons.map(l=>[l.id,l.title]),chapters[c-1].lessons[0].id);
  dialog('录入教材题',`<form class="stack" data-form="custom"><p class="meta">可填写题目文字或附一张自己的教材照片。支持用 $…$ 标记 LaTeX。</p><div class="form-grid">${field('所属章节',`<select name="chapter" data-custom-chapter>${chOpts(c,false)}</select>`)}${field('考查知识点',`<select name="lesson">${lOpts(c)}</select>`)}${field('难度',`<select name="difficulty">${opts(levels,'标准')}</select>`)}</div>${field('教材位置（可选）','<input name="ref" maxlength="120" placeholder="例如第 34 页，按教材实际标注填写">')}${field('题目',area('prompt','','maxlength="10000"'))}${field('教材照片（PNG、JPG 或 WebP，最大 800 KB）','<input name="photo" type="file" accept="image/png,image/jpeg,image/webp">')}${field('正确答案',area('answer','','maxlength="10000"'))}${field('解题过程',area('solution','','maxlength="10000"'))}<div>${submit('保存教材题')}</div></form>`);
}
function resetQuestion(id){
  const a=state.answers[id]||answerDefault();
  state.answers[id]={...answerDefault(),mastery:a.mastery===2?1:a.mastery};
  save();
}
function openQuestion(id){
  const q=question(id);if(!q)return;
  location.hash=`practice/${q.chapter}/${id}`;rerender();
}
document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-act]');if(!b)return;
  const {act,arg}=b.dataset;
  switch(act){
    case 'theme': state.theme=state.theme==='light'?'dark':'light';save();rerender();break;
    case 'menu': {
      const open=$('#sidebar').classList.toggle('open');b.setAttribute('aria-expanded',open);if(open)$('nav a',$('#sidebar')).focus();break;
    }
    case 'close': closeDialog();break;
    case 'log': logDay(arg);break;
    case 'targets': targetsDialog();break;
    case 'mastery': {
      const [id,n]=arg.split('/');state.mastery[id]=+n;save();rerender();break;
    }
    case 'step':
    case 'stepReset': {
      stepCounts[arg]=act==='step'?Math.min((stepCounts[arg]||0)+1,byLesson[arg].solution.length):0;
      rerender();
      const anchor=stepCounts[arg]===byLesson[arg].solution.length?'stepReset':act;
      $(`[data-act="${anchor}"][data-arg="${arg}"]`)?.focus({preventScroll:true});
      break;
    }
    case 'favorite': {
      state.favorites=state.favorites.includes(arg)?state.favorites.filter(id=>id!==arg):[...state.favorites,arg];save();
      $('#formula-result').innerHTML=formulaResults();
      $(`[data-act="favorite"][data-arg="${arg}"]`)?.focus({preventScroll:true});break;
    }
    case 'fast': filters.formulas.fast=!filters.formulas.fast;rerender();break;
    case 'redo': {
      resetQuestion(arg);rerender();$(`[data-draft="${arg}"]`)?.focus();break;
    }
    case 'errorRedo': resetQuestion(arg);openQuestion(arg);break;
    case 'custom': customDialog(+arg||1);break;
    case 'submitExam': dialog('确认交卷',`<p class="muted">已作答 ${Object.values(state.active.responses).filter(v=>v.trim()).length} / 14 题。交卷后可查看答案和解析。</p><div class="actions spaced">${btn('继续作答','close')}${btn('确认交卷','confirmExam','','primary')}</div>`);break;
    case 'confirmExam': finishExam();break;
    case 'csv': downloadCsv();break;
    case 'backup': download('高数学习备份-'+studyDate()+'.json',JSON.stringify(state,null,2),'application/json');break;
    case 'confirmRestore': {
      if(!pendingRestore&&!pendingFormulaRestore)break;
      const restored=pendingFormulaRestore?{...state,formulaStudy:pendingFormulaRestore}:preserveFormulaOnRestore?{...pendingRestore,formulaStudy:state.formulaStudy}:pendingRestore;
      try {localStorage.setItem(key,JSON.stringify(restored));state=restored;storageProblem=false;pendingRestore=null;pendingFormulaRestore=null;closeDialog();rerender();toast('学习记录已恢复。');}
      catch {toast('当前浏览器空间不足，备份未替换现有记录。');}
      break;
    }
  }
});
document.addEventListener('input',ev=>{
  const t=ev.target;
  if(t.dataset.input&&t.closest('[data-plot]'))updatePlot(t.closest('[data-plot]'),t);
  if(t.dataset.filter==='formulas/search'){
    filters.formulas.search=t.value;$('#formula-result').innerHTML=formulaResults();
  }
  if(t.dataset.draft){
    const id=t.dataset.draft,a=state.answers[id]||answerDefault();a.text=t.value;state.answers[id]=a;save();
  }
  if(t.dataset.examAnswer&&state.active){
    if(Date.now()>=state.active.end){finishExam(true);return;}
    state.active.responses[t.dataset.examAnswer]=t.value;save();
  }
});
document.addEventListener('change',ev=>{
  const t=ev.target;
  if(t.dataset.task!==undefined){
    const d=t.dataset.date, v=dayInfo(d);v.tasks[+t.dataset.task]=t.checked;state.daily[d]=v;save();rerender();
    $(`[data-task="${t.dataset.task}"][data-date="${d}"]`)?.focus({preventScroll:true});
  }
  if(t.dataset.filter&&t.type!=='search'){
    const [page,k]=t.dataset.filter.split('/');filters[page][k]=t.value;rerender();
    $(`[data-filter="${t.dataset.filter}"]`)?.focus({preventScroll:true});
  }
  if(t.dataset.masteryQ){
    const q=question(t.dataset.masteryQ), a=state.answers[q.id]||answerDefault();a.mastery=+t.value;state.answers[q.id]=a;
    if(state.wrong[q.id])state.wrong[q.id].mastered=a.mastery===2;
    save();toast('题目掌握状态已保存。');
  }
  if(t.dataset.customChapter!==undefined){
    const c=chapters[+t.value-1];
    $('[name="lesson"]',t.form).innerHTML=opts(c.lessons.map(l=>[l.id,l.title]),c.lessons[0].id);
  }
});
function readImage(file){
  return new Promise((resolve,reject)=>{
    const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file);
  });
}
function newId(){
  return crypto.randomUUID?.()||'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{
    const n=crypto.getRandomValues(new Uint8Array(1))[0]%16;
    return (c==='x'?n:(n&3)|8).toString(16);
  });
}
document.addEventListener('submit',async ev=>{
  const f=ev.target, kind=f.dataset.form;if(!kind)return;
  ev.preventDefault();
  const fd=new FormData(f), str=k=>String(fd.get(k)||'').trim();
  const id=f.dataset.id;
  switch(kind){
    case 'targets':
      state.targets=[0,1,2].map(i=>Number(fd.get('t'+i)));save();closeDialog();rerender();break;
    case 'log': {
      const d=f.dataset.date,v=dayInfo(d);v.minutes=Number(fd.get('minutes'));state.daily[d]=v;
      const ok=save();closeDialog();rerender();if(ok)toast('学习时长已保存。');break;
    }
    case 'answer': {
      const q=question(id), a=state.answers[id]||answerDefault();
      if(!str('answer')){toast('先写下你的作答，再对照答案。');return;}
      if(!a.reveal||a.judgedText!==str('answer'))a.correct=null;
      a.text=str('answer');a.reveal=true;if(!a.mastery)a.mastery=1;state.answers[id]=a;save();rerender();break;
    }
    case 'judge': {
      const q=question(id), a=state.answers[id], right=ev.submitter.value==='right';
      if(!a?.text.trim()){toast('请先填写作答。');return;}
      a.correct=right;a.judgedText=a.text;a.mastery=right?2:1;a.cause=right?'':str('cause');
      if(!right){
        const prev=state.wrong[id];
        state.wrong[id]={text:a.text,cause:a.cause,due:shift(studyDate(),1),mastered:false,...(prev&&!prev.mastered?{due:prev.due}:{})};
      }else if(state.wrong[id])state.wrong[id].mastered=true;
      save();rerender();break;
    }
    case 'wrong': {
      const w=state.wrong[id];w.cause=str('cause');w.due=str('due');w.mastered=str('mastered')==='yes';
      if(state.answers[id])state.answers[id].mastery=w.mastered?2:1;
      if(save())toast('错题复盘已保存。');rerender();break;
    }
    case 'custom': {
      const file=fd.get('photo'), prompt=str('prompt');
      if(!prompt&&!file.size){toast('请填写题目文字或选择一张教材照片。');return;}
      if(file.size&&(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>800000)){toast('请选择 800 KB 以内的 PNG、JPG 或 WebP 图片。');return;}
      if(state.custom.length>=150){toast('当前浏览器最多保存 150 道自录题。');return;}
      const submitter=ev.submitter;if(submitter)submitter.disabled=true;
      try{
        const solution=str('solution').split(/\n+/).filter(Boolean);
        const q={id:'u-'+newId(),chapter:+str('chapter'),lesson:str('lesson'),difficulty:str('difficulty'),prompt:prompt||'请查看题照。',image:file.size?await readImage(file):'',ref:str('ref'),answer:str('answer'),solution,type:'自测',source:'学生录入 · 教材题'};
        state.custom.push(q);
        if(!save()){state.custom.pop();return;}
        closeDialog();openQuestion(q.id);toast('教材题已保存。');
      }catch{toast('读取题照失败，请重选文件。');}finally{if(submitter)submitter.disabled=false;}
      break;
    }
    case 'startExam': {
      if(state.active)return;
      if(!window.confirm('现在开始计时？提交后可以查看成绩和解析。'))return;
      const form=str('form'), flip=form==='b'?1:0, selections=[];
      chapters.forEach((c,i)=>{
        const pick=(i+flip)%2;
        const objective=drills.find(q=>q.chapter===c.id&&q.type===examTypes[pick]);
        const subjective=drills.find(q=>q.chapter===c.id&&q.type===examTypes[2+pick]);
        selections.push(objective,subjective);
      });
      selections.sort((a,b)=>examTypes.indexOf(a.type)-examTypes.indexOf(b.type)||a.chapter-b.chapter);
      const start=Date.now();
      state.active={id:newId(),form,items:selections.map(q=>q.id),total:+str('total'),start,end:start+60000*Number(str('duration')),responses:{},marks:{}};
      save();location.hash='exam';rerender();window.scrollTo(0,0);break;
    }
    case 'score': {
      const e=state.exams.find(e=>e.id===f.dataset.exam), q=question(id), i=e.items.indexOf(id);
      e.marks[id]=q.solution.map((_,j)=>fd.has('step'+j));
      if(grade(e,q,i)<questionPoints(e,i))markWrong(q,e.responses[id]||'','解题方法错误');
      else if(state.wrong[id]?.text===e.responses[id])state.wrong[id].mastered=true;
      save();rerender();toast('本题评分已保存。');break;
    }
    case 'prepareRestore': {
      const file=fd.get('backup');
      pendingFormulaRestore=null;
      try{
        if(file.size>5500000)throw Error('备份文件过大');
        const data=JSON.parse(await file.text());
        pendingRestore=restore(data);
        preserveFormulaOnRestore=!Object.hasOwn(data,'formulaStudy');
        dialog('确认恢复备份',`<p class="muted">备份含 ${Object.keys(pendingRestore.daily).length} 天学习记录、${Object.keys(pendingRestore.wrong).length} 道错题及 ${pendingRestore.exams.length} 次考试。恢复会替换当前浏览器记录。</p><div class="actions spaced">${btn('取消','close')}${btn('恢复此备份','confirmRestore','','primary')}</div>`);
      }catch{pendingRestore=null;toast('无法读取该文件，请选择本网站导出的有效 JSON 备份。');}break;
    }
    case 'prepareFormulaRestore': {
      const file=fd.get('backup');
      pendingRestore=null;
      try{
        if(file.size>5500000)throw Error('备份文件过大');
        const data=JSON.parse(await file.text());
        assert(plain(data)&&data.version===1&&data.kind==='calculus-formula-study');
        const imported=restoreFormulaState(data.formulaStudy);
        pendingFormulaRestore=imported;
        dialog('确认恢复公式学习记录',`<p class="muted">备份含 ${Object.keys(imported.records).length} 张公式的学习记录。恢复会替换当前的公式收藏和复习记录，保留其他学习数据。</p><div class="actions spaced">${btn('取消','close')}${btn('恢复此备份','confirmRestore','','primary')}</div>`);
      }catch{pendingFormulaRestore=null;toast('无法读取该文件，请选择公式学习 JSON 备份。');}
      break;
    }
  }
});

window.addEventListener('hashchange',()=>draw());
window.addEventListener('storage',ev=>{
  if(ev.key===key&&ev.newValue)try{state=restore(JSON.parse(ev.newValue));rerender();}catch{toast('另一个标签页的学习记录无法读取。');}
});
const isoDate=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x));
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function assert(ok){if(!ok)throw Error('备份格式不符合要求');}
const causes=['概念不理解','公式记错','计算错误','解题方法错误','审题错误'];
const levels=['基础','标准','综合'];
function restore(s){
  assert(plain(s)&&s.version===1&&['light','dark'].includes(s.theme));
  const ret=empty();
  ret.theme=s.theme;
  assert(Array.isArray(s.targets)&&s.targets.length===3&&s.targets.every(n=>Number.isInteger(n)&&n>=0&&n<=720)); ret.targets=s.targets;
  for(const field of ['mastery','daily','answers','wrong'])assert(plain(s[field]));
  for(const [id,v] of Object.entries(s.mastery))if(byLesson[id]&&Number.isInteger(v)&&v>=0&&v<=2)ret.mastery[id]=v;
  for(const [d,v] of Object.entries(s.daily)){
    assert(isoDate(d)&&plain(v)&&Array.isArray(v.tasks)&&v.tasks.length===3&&v.tasks.every(x=>typeof x==='boolean')&&Number.isInteger(v.minutes)&&v.minutes>=0&&v.minutes<=1440);
    ret.daily[d]={tasks:v.tasks,minutes:v.minutes};
  }
  assert(Array.isArray(s.custom)&&s.custom.length<=150&&Array.isArray(s.favorites)&&Array.isArray(s.exams));
  ret.favorites=[...new Set(s.favorites.filter(id=>typeof id==='string'&&byLesson[id]))];
  ret.custom=s.custom.map(q=>{
    assert(plain(q)&&typeof q.id==='string'&&/^u-[a-f\d-]{36}$/.test(q.id)&&chapters[q.chapter-1]&&byLesson[q.lesson]?.chapter===q.chapter&&levels.includes(q.difficulty));
    assert([q.prompt,q.answer,q.ref].every(x=>typeof x==='string'&&x.length<=10000)&&Array.isArray(q.solution)&&q.solution.every(x=>typeof x==='string'&&x.length<=10000));
    assert(!q.image||(typeof q.image==='string'&&q.image.length<=1100000&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(q.image)));
    return {...q,type:'自测',source:'学生录入 · 教材题'};
  });
  const valid = new Set([...quickChecks,...drills,...ret.custom].map(q=>q.id));
  for(const [id,v] of Object.entries(s.answers)){
    if(!valid.has(id))continue;
    assert(plain(v)&&typeof v.text==='string'&&typeof v.reveal==='boolean'&&[null,true,false].includes(v.correct)&&[0,1,2].includes(v.mastery)&&typeof v.cause==='string');
    ret.answers[id]=v;
  }
  for(const [id,v] of Object.entries(s.wrong)){
    if(!valid.has(id))continue;
    assert(plain(v)&&typeof v.text==='string'&&typeof v.cause==='string'&&isoDate(v.due)&&typeof v.mastered==='boolean');
    ret.wrong[id]=v;
  }
  const examIds=new Set(drills.map(d=>d.id));
  function checkExam(e){
    assert(plain(e)&&typeof e.id==='string'&&Number.isFinite(e.end)&&Number.isFinite(e.start)&&Number.isInteger(e.total)&&e.total>=14&&e.total<=1000);
    assert(Array.isArray(e.items)&&e.items.length===14&&new Set(e.items).size===14&&e.items.every(id=>examIds.has(id))&&plain(e.responses)&&plain(e.marks));
    for(const [id,v] of Object.entries(e.responses))assert(e.items.includes(id)&&typeof v==='string'&&v.length<=10000);
    for(const [id,v] of Object.entries(e.marks))assert(e.items.includes(id)&&Array.isArray(v)&&v.every(x=>typeof x==='boolean')&&v.length===drills.find(d=>d.id===id).solution.length);
    return e;
  }
  ret.exams=s.exams.map(checkExam);ret.active=s.active?checkExam(s.active):null;
  if(Object.hasOwn(s,'formulaStudy'))ret.formulaStudy=restoreFormulaState(s.formulaStudy);
  return ret;
}
const studyDate=(time=new Date())=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(time);
const shift=(date,n)=>new Date(Date.parse(date+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
const dayInfo=d=>state.daily[d]||{tasks:[false,false,false],minutes:0};
const currentPlan=()=>plan.find(p=>p.date===studyDate());
const lessonStatuses=['未学','学习中','已掌握'];
const progressLs=ls=>({done:ls.filter(l=>state.mastery[l.id]===2).length,total:ls.length});
const bar=(n,max=100,label='进度')=>`<progress class="progress" max="${Math.max(1,max)}" value="${Math.min(Math.max(n,0),Math.max(1,max))}" aria-label="${esc(label)}"></progress>`;
const fmt=n=>`${Number(n).toLocaleString('zh-CN')}`;
const hour=n=>n>=60?`${Math.floor(n/60)} 小时 ${n%60} 分钟`:`${n} 分钟`;
const dateLabel=d=>d.slice(5).replace('-',' 月 ')+' 日';
const opts=(options,selected)=>options.map(o=>{
  const [value,label]=Array.isArray(o)?o:[o,o];
  return `<option value="${esc(value)}"${String(value)===String(selected)?' selected':''}>${esc(label)}</option>`;
}).join('');
const chOpts=(selected,all=true)=>opts([...(all?[['','全部章节']]:[]),...chapters.map(c=>[c.id,`第${numeral[c.id-1]}章 ${c.title}`])],selected);
const btn=(s,act,arg='',cls='')=>`<button type="button" class="btn ${cls}" data-act="${act}" data-arg="${esc(arg)}">${s}</button>`;
const nav=(s,hash,cls='')=>`<a class="btn ${cls}" href="#${hash}">${s}</a>`;
const field=(label,control)=>`<label class="field"><span>${label}</span>${control}</label>`;
const submit=(s,cls='primary')=>`<button class="btn ${cls}" type="submit">${s}</button>`;
const area=(name,value='',attrs='')=>`<textarea name="${name}" ${attrs}>${esc(value)}</textarea>`;
const heading=(title,sub='',over='')=>`<div class="page-head">${over?`<div class="meta">${over}</div>`:''}<h1>${title}</h1>${sub?`<p>${sub}</p>`:''}</div>`;
const emptyCard=s=>`<div class="panel muted">${s}</div>`;
const questions=()=>[...quickChecks,...drills,...state.custom];
const question=id=>questions().find(q=>q.id===id);
let route=[], filters={errors:{},formulas:{},practice:{}}, stepCounts={}, toastTimer;
let lastHash='';
function toast(s){const node=$('#notice');node.textContent=s;node.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.hidden=true,4400);}
function dialog(title,html){
  const d=$('#dialog');
  d.innerHTML=`<div class="section-head"><h2 id="dialog-title">${title}</h2>${btn(icon('close')+'<span class="sr-only">关闭</span>','close','','icon-only')}</div>${html}`;
  d.setAttribute('aria-labelledby','dialog-title');
  if(!d.open)d.showModal();
}
function closeDialog(){if($('#dialog').open)$('#dialog').close();}
function rerender(){draw(false);}
function draw(go=true) {
  const hash=location.hash.slice(1);
  syncFormulaRoute(hash,lastHash);
  route=hash.split('/');
  const page=Object.hasOwn(names,route[0])?route[0]:'home';
  document.documentElement.dataset.theme=state.theme;
  const navItem=k=>`<a href="#${k}" ${page===k?'aria-current="page"':''}>${icon(k==='formula-library'?'formulas':k)}${names[k]}</a>`;
  $('#sidebar').classList.remove('open');
  $('#sidebar').innerHTML=`<a class="brand" href="#home"><span class="brand-symbol" aria-hidden="true">∫</span><span><strong>高数期末速通</strong><small>30 天学习计划</small></span></a>
  <div class="nav-label">学习</div><nav aria-label="学习导航" class="nav">${['home','plan','course','practice'].map(navItem).join('')}</nav>
  <div class="nav-label">复习与测评</div><nav aria-label="复习导航" class="nav">${['errors','formulas','formula-library','exam'].map(navItem).join('')}</nav>
  <div class="sidebar-bottom"><nav aria-label="设置" class="nav">${navItem('settings')}</nav><div class="local-note">${storageProblem?'请检查本机存储':'学习记录保存在本机'}</div></div>`;
  $('#bar').innerHTML=`<div class="row">${btn(icon('menu')+'<span class="sr-only">菜单</span>','menu','','icon-only mobile-menu')}<span class="topbar-label">${names[page]}</span></div><div class="header-actions"><span class="meta topdate">${studyDate().replaceAll('-',' / ')}</span>${btn(icon(state.theme==='light'?'moon':'sun')+`<span class="sr-only">切换${state.theme==='light'?'深色':'浅色'}模式</span>`,'theme','','icon-only')}</div>`;
  const views={home,planView,course,practice,errors,formulas,'formula-library':formulaLibraryView,exam,settings};
  const view=page==='plan'?'planView':page;
  $('#main').innerHTML=views[view]()+`<footer>同济大学数学科学学院编《高等数学》第八版·上册 · ISBN 978-7-04-058981-8</footer>`;
  if(go&&hash!==lastHash){window.scrollTo(0,0);$('#main').focus({preventScroll:true});}
  lastHash=hash;
  $$('[data-plot]').forEach(el=>updatePlot(el));
  tick();
}
function streak(){
  let d=studyDate();const active=v=>v.minutes>0||v.tasks.some(Boolean);
  if(!active(dayInfo(d)))d=shift(d,-1);
  let n=0;while(active(dayInfo(d))){n++;d=shift(d,-1);}
  return n;
}
function chapterCards(){
  return `<div class="chapter-grid">${chapters.map(c=>{
    const p=progressLs(c.lessons);
    return `<a class="chapter-card" href="#course/${c.id}"><div class="row between"><span class="tile-icon">${icon(chapterIcons[c.id-1])}</span><span class="meta">第${numeral[c.id-1]}章</span></div><h3>${c.title}</h3><div class="meta">${p.done}/${p.total} 知识点 · ${c.dates}</div>${bar(p.done,p.total,c.title+'进度')}</a>`;
  }).join('')}</div>`;
}
function heroArt(){
  return `<svg class="hero-art" viewBox="0 0 540 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#52699d" opacity=".27"/></pattern><clipPath id="art-clip"><path d="M115 0H540V250H0Z"/></clipPath></defs><g clip-path="url(#art-clip)"><path fill="url(#grid)" d="M0 0h540v250H0z"/><path d="M40 187h500M274 12v220" stroke="#8094cd" opacity=".51"/><path d="M32 220C121 211 156 108 222 91c45-11 81 65 125 58 69-11 105-76 185-98" stroke="#a3b7ff" stroke-width="2.7" fill="none"/><path d="M32 220C121 211 156 108 222 91c45-11 81 65 125 58 69-11 105-76 185-98v136H32Z" fill="#879df8" opacity=".12"/><path d="M224 91v96m123-38v38m112-103v103" stroke="#aabafc" opacity=".5" stroke-dasharray="4 5"/><circle cx="224" cy="91" r="4" fill="#b6c4ff"/><circle cx="347" cy="149" r="4" fill="#b6c4ff"/><circle cx="459" cy="84" r="4" fill="#b6c4ff"/><text x="284" y="32" fill="#c6d3fa" font-size="20" font-family="Georgia" font-style="italic">y</text><text x="507" y="207" fill="#c6d3fa" font-size="20" font-family="Georgia" font-style="italic">x</text><text x="393" y="32" fill="#c6d3fa" font-size="17" font-family="Georgia" font-style="italic">f(x)</text></g></svg>`;
}
function taskList(d){
  const data=dayInfo(d), entry=plan.find(p=>p.date===d);
  const taskTitle=[entry?.title||'自主知识学习','习题训练','错题复盘'];
  const links=[entry?.chapter?`course/${entry.chapter}/${entry.first}`:'formulas',entry?.chapter?`practice/${entry.chapter}`:(entry?.i===27?'exam':'practice'),'errors'];
  return taskTitle.map((t,i)=>`<div class="taskline"><input type="checkbox" aria-label="完成${esc(t)}" data-task="${i}" data-date="${d}" ${data.tasks[i]?'checked':''}><a href="#${links[i]}">${esc(t)}</a><span class="meta">${state.targets[i]} 分钟</span></div>`).join('');
}
function home(){
  const today=studyDate(), p=currentPlan(), daily=dayInfo(today), totals=progressLs(lessons), done=chapters.filter(c=>progressLs(c.lessons).done===c.lessons.length).length;
  const minutes=Object.values(state.daily).reduce((n,d)=>n+d.minutes,0);
  const goal=state.targets.reduce((a,b)=>a+b,0);
  const week=Array.from({length:7},(_,i)=>shift(today,i-6));
  const cap=Math.max(1,goal,...week.map(d=>dayInfo(d).minutes));
  const stat=(i,title,value,sub)=>`<div class="stat"><div class="stat-label">${icon(i)}${title}</div><div class="stat-value">${value}</div>${sub}</div>`;
  return `<section class="hero">${heroArt()}<div class="hero-copy"><div class="hero-kicker">${icon('plan')} 期末考试 · 2027 年 1 月 3 日</div><h1>高数期末作战指挥中心</h1><p>同济高数第八版上册 · 七章知识重建与训练</p><div class="countdown" id="countdown" aria-label="考试倒计时"></div><p class="hero-note">按北京时间考试日 00:00 计</p></div></section>
  <div class="stats">${stat('home','总学习进度',`${Math.round(100*totals.done/totals.total)}%`,bar(totals.done,totals.total,'总学习进度'))}${stat('clock','累计学习时长',`${fmt(minutes)}<small>分钟</small>`,'<span class="meta">已登记的学习时长</span>')}${stat('course','已完成章节',`${done}<small>/ 7 章</small>`,`<span class="meta">已掌握 ${totals.done} / ${totals.total} 知识点</span>`)}${stat('flame','连续学习',`${streak()}<small>天</small>`,'<span class="meta">按有学习记录的日期统计</span>')}</div>
  <div class="home-main"><section class="panel"><div class="section-head"><div><h2>今日学习</h2><div class="meta">${p?`第 ${p.i+1} 天 · ${dateLabel(today)}`:dateLabel(today)}</div></div><span class="pill">${daily.tasks.filter(Boolean).length} / 3 已完成</span></div>${taskList(today)}<div class="tip"><strong>学习建议</strong> ${p?.tip||'按章节回顾薄弱内容，保持错题复盘习惯。'}</div></section>
  <section class="panel"><div class="section-head"><h2>学习时长</h2>${btn('记录时长','log',today,'subtle')}</div><div class="time-sum"><strong>${daily.minutes}</strong><span class="muted small">/ ${goal} 分钟目标</span></div>${bar(daily.minutes,goal,'今日学习时长')}<div class="chart" role="img" aria-label="${week.map(d=>dateLabel(d)+' '+dayInfo(d).minutes+'分钟').join('，')}">${week.map(d=>`<div class="chart-cell"><div class="chart-slot" title="${dateLabel(d)} ${dayInfo(d).minutes} 分钟"><span style="height:${100*dayInfo(d).minutes/cap}%"></span></div><span>${d.slice(8)}</span></div>`).join('')}</div></section></div>
  ${formulaDashboard()}
  <section class="spaced"><div class="section-head"><h2>七章学习进度</h2><a class="small" href="#course">查看课程目录</a></div>${chapterCards()}</section>`;
}
function planView(){
  const today=studyDate();
  const entry=plan.find(p=>p.date===route[1]);
  if(entry)return heading(esc(entry.title),`第 ${entry.i+1} 天 · ${dateLabel(entry.date)}`,`<a href="#plan">30 天计划</a>`)+
    `<div class="stack"><section class="panel"><div class="section-head"><h2>学习任务</h2>${btn('记录时长','log',entry.date,'subtle')}</div>${taskList(entry.date)}<div class="tip">${entry.tip}</div><p class="meta spaced">实际学习 ${dayInfo(entry.date).minutes} 分钟</p></section>
    <section class="panel"><h2>当天课程与训练</h2><div class="actions spaced">${entry.lessons.map(l=>nav(esc(l.title),`course/${l.chapter}/${l.id}`)).join('')}${nav(entry.chapter?'章末练习':'综合复习',entry.chapter?`practice/${entry.chapter}`:'practice','subtle')}${entry.chapter?'':nav('模拟考试','exam','subtle')}</div></section></div>`;
  return heading('30 天学习计划','2026 年 12 月 4 日至 2027 年 1 月 2 日')+
    `<div class="panel section-head"><div><h2>每日用时</h2><p class="muted small spaced">知识学习 ${state.targets[0]} 分钟 · 习题训练 ${state.targets[1]} 分钟 · 错题复盘 ${state.targets[2]} 分钟</p></div>${btn('调整目标','targets','','subtle')}</div><div class="stack">${plan.map(p=>`<article class="panel plan-row"><span class="plan-date">${dateLabel(p.date)}</span><div><h3>${p.title} ${p.date===today?'<span class="pill">今日</span>':''}</h3><div class="meta">第 ${p.i+1} 天 · ${dayInfo(p.date).tasks.filter(Boolean).length}/3 任务完成 · ${dayInfo(p.date).minutes} 分钟</div></div><div class="actions">${nav('查看当天',`plan/${p.date}`)}</div></article>`).join('')}</div>`;
}
try {const saved=localStorage.getItem(key);if(saved)state=restore(JSON.parse(saved));}catch{storageProblem=true;}
draw();
setInterval(tick,1000);
