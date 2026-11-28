const $=id=>document.getElementById(id), c=$('c'), ctx=c.getContext('2d');const backgrounds = ["./fundo-0.png", "./fundo-1.png", "./fundo-2.png"];let product=null;const sx=1080/928,sy=1920/1648;function money(v){v=v.trim().replace(/R\$|\s/g,'');if(!/^\d+(?:\.\d{3})*(?:,\d{1,2})?$/.test(v))throw Error('Informe valores válidos, como 1.899,00.');let n=Number(v.replace(/\./g,'').replace(',','.'));return n.toLocaleString('pt-BR',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2})}function fit(t,x,y,max,size,color){ctx.font='900 '+size+'px Arial';while(ctx.measureText(t).width>max&&size>12)ctx.font='900 '+(--size)+'px Arial';ctx.fillStyle=color;ctx.fillText(t,x,y);return ctx.measureText(t).width}function draw(base,d,p){ctx.setTransform(sx,0,0,sy,0,0);ctx.clearRect(0,0,928,1648);ctx.drawImage(base,0,0,928,1648);if(product){let k=Math.min(850/product.width,735/product.height),w=product.width*k,h=product.height*k;ctx.save();ctx.shadowColor='rgba(50,35,25,.22)';ctx.shadowBlur=20;ctx.shadowOffsetY=12;ctx.drawImage(product,(928-w)/2,1480-h,w,h);ctx.restore()}if(d){let w=fit('R$ '+d,183,382,300,62,'#505050');ctx.strokeStyle='#a95c38';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(185,402);ctx.lineTo(185+w,335);ctx.stroke()}if(p){ctx.save();ctx.translate(185,641);ctx.rotate(-.16);fit('R$ '+p,0,0,590,125,'#783600');ctx.restore()}ctx.setTransform(1,0,0,1,0,0)}
function preview(){const v=$('cut'),g=v.getContext('2d');g.clearRect(0,0,v.width,v.height);if(!product)return;const k=Math.min(v.width/product.width,v.height/product.height);g.drawImage(product,(v.width-product.width*k)/2,(v.height-product.height*k)/2,product.width*k,product.height*k);$('cutinfo').textContent='Sensibilidade: '+$('tol').value+' · Confira as bordas.'}
function progress(n,t){$('progress').value=n;$('pct').textContent=n+'% · '+t}
let paths = [];
let points = [];
const editor = $('outline');
function paintEditor() {
  if (!original || !$('manual').open) return;
  editor.width = original.width;
  editor.height = original.height;
  const g = editor.getContext('2d');
  g.drawImage(paths.length ? product : original, 0, 0, editor.width, editor.height);
  if (!points.length) return;
  g.strokeStyle = '#f06';
  g.fillStyle = '#fff';
  g.lineWidth = editor.width / 160;
  g.beginPath();
  for (const [x,y] of points) g.lineTo(x * editor.width, y * editor.height);
  g.stroke();
  for (const [x,y] of points) {
    g.beginPath();
    g.arc(x * editor.width, y * editor.height, editor.width / 125, 0, Math.PI * 2);
    g.fill(); g.stroke();
  }
}
$('manual').ontoggle = paintEditor;
editor.onclick = event => {
  if (!original || running) return;
  const rect = editor.getBoundingClientRect();
  points.push([(event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height]);
  paintEditor();
};
for (const id of ['keep','erase']) $(id).onclick = () => {
  if (running || points.length < 3) {status.textContent = 'Marque pelo menos três pontos.'; return;}
  paths.push({points, mode: id === 'keep' ? 'destination-in' : 'destination-out'});
  points = [];
  updateCut(); paintEditor();
};
$('undo').onclick = () => {
  if (running) return;
  if (points.length) points.pop(); else paths.pop();
  updateCut(); paintEditor();
};
function recut(){try{
 if(!original)return;
 const k=Math.min(1,1000/Math.max(original.width,original.height)), w=Math.max(1,Math.round(original.width*k)),h=Math.max(1,Math.round(original.height*k));
 const a=document.createElement('canvas');a.width=w;a.height=h;const g=a.getContext('2d');g.drawImage(original,0,0,w,h);
 if (paths.length) {
   for (const path of paths) {
     g.globalCompositeOperation = path.mode;
     g.beginPath();
     for (const [x,y] of path.points) g.lineTo(x*w,y*h);
     g.closePath(); g.fill();
   }
   g.globalCompositeOperation = 'source-over';
   product = a; preview(); status.textContent = 'Contorno aplicado.'; return;
 }
 if($('auto').checked){
 const im=g.getImageData(0,0,w,h),d=im.data,N=w*h,seen=new Uint8Array(N),q=new Int32Array(N);let head=0,tail=0;
 const corners=[0,w-1,(h-1)*w,h*w-1].map(i=>[d[4*i],d[4*i+1],d[4*i+2]]);
 let clear = 0, uniform = 0, samples = 0;
 for (let i=0;i<100;i++) {
   const x=Math.round(i*(w-1)/99), y=Math.round(i*(h-1)/99);
   for (const pos of [x,(h-1)*w+x,y*w,y*w+w-1]) {
     const j=pos*4;
     if (d[j+3]<12) clear++;
     if (Math.hypot(d[j]-corners[0][0],d[j+1]-corners[0][1],d[j+2]-corners[0][2])<54) uniform++;
     samples++;
   }
 }
 if (clear/samples>.12 || uniform/samples<.76) {
   product=original; preview();
   $('cutinfo').textContent=clear/samples>.12 ? 'Transparência original preservada.' : 'Fundo variado. Use Recortar pelo contorno para isolar o conjunto.';
   status.textContent=$('cutinfo').textContent; return;
 }
 const tol=Number($('tol').value);
 function add(i){if(seen[i])return;seen[i]=1;let j=i*4;if(d[j+3]<10||corners.some(c=>(d[j]-c[0])**2+(d[j+1]-c[1])**2+(d[j+2]-c[2])**2<=tol*tol)){q[tail++]=i;d[j+3]=0}}
 for(let x=0;x<w;x++){add(x);add((h-1)*w+x)}for(let y=0;y<h;y++){add(y*w);add(y*w+w-1)}
 while(head<tail){let i=q[head++],x=i%w;if(x)add(i-1);if(x<w-1)add(i+1);if(i>=w)add(i-w);if(i<N-w)add(i+w)}
 if(tail>N*.96){product=original;preview();$('status').textContent='Recorte inseguro: foto original mantida. Reduza a sensibilidade.';return}
 g.putImageData(im,0,0);$('status').textContent='Recorte local aplicado. Confira se o móvel está completo.';
 }else {$('status').textContent='Foto original mantida.';}
 product=a;preview();
}catch(e){product=original;preview();$('status').textContent='Recorte indisponível: '+e.message;}}

const status = $('status');
const names = ['Original', 'Areia clara', 'Taupe suave'];
const scenes = [];
let selected = 0;
let original = null;
let photoVersion = 0;
let timer;
let running = false;
let png = null;
let pngURL = null;

function invalidate() {
  png = null;
  if (pngURL) URL.revokeObjectURL(pngURL);
  pngURL = null;
  $('open-png').hidden = true;
  $('open-png').removeAttribute('href');
  $('save').disabled = true;
  progress(0, 'Aguardando geração');
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });
}

function scene(index) {
  if (!scenes[index]) {
    scenes[index] = loadImage(backgrounds[index]).catch(() => {
      scenes[index] = null;
      throw new Error('Falha ao carregar o cenário. Tente novamente.');
    });
  }
  return scenes[index];
}

async function selectScene(index) {
  selected = index;
  invalidate();
  const buttons = Array.from($('fundos').children);
  buttons.forEach((button, i) => {
    button.style.borderColor = i === index ? '#704324' : '#ddd';
    button.setAttribute('aria-pressed', String(i === index));
  });
  try {
    const image = await scene(index);
    if (selected === index && !running && !png) draw(image);
  } catch (error) {
    if (selected === index) status.textContent = error.message;
  }
}

backgrounds.forEach((url, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.style.cssText = 'color:#403630;border:2px solid #ddd;margin:0;font-size:12px;flex:1;min-width:0';
  const thumbnail = document.createElement('img');
  thumbnail.alt = '';
  thumbnail.src = url;
  thumbnail.style.cssText = 'width:100%;display:block';
  button.append(thumbnail, document.createTextNode(names[index]));
  button.onclick = () => selectScene(index);
  $('fundos').append(button);
});

function updateCut() {
  clearTimeout(timer);
  invalidate();
  recut();
}

$('retry').onclick = updateCut;
$('auto').onchange = updateCut;
$('tol').oninput = () => {
  clearTimeout(timer);
  invalidate();
  if (!original) return;
  $('cutinfo').textContent = 'Sensibilidade: ' + $('tol').value + ' · Atualizando…';
  timer = setTimeout(recut, 80);
};

$('file').onchange = async () => {
  const file = $('file').files[0];
  if (!file) return;
  const version = ++photoVersion;
  clearTimeout(timer);
  original = product = null; paths = []; points = []; editor.width = 1; editor.height = 1;
  $('go').disabled = $('retry').disabled = true;
  invalidate();
  preview();
  $('cutinfo').textContent = 'Carregando foto…';
  status.textContent = 'Carregando foto…';
  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    if (version !== photoVersion) return;
    const ratio = Math.min(1, 1400 / Math.max(image.naturalWidth, image.naturalHeight));
    const photo = document.createElement('canvas');
    photo.width = Math.max(1, Math.round(image.naturalWidth * ratio));
    photo.height = Math.max(1, Math.round(image.naturalHeight * ratio));
    photo.getContext('2d').drawImage(image, 0, 0, photo.width, photo.height);
    original = photo;
    recut(); paintEditor();
    $('go').disabled = $('retry').disabled = false;
  } catch {
    if (version !== photoVersion) return;
    $('cutinfo').textContent = 'Anexe outra foto para conferir o recorte.';
    status.textContent = 'Não foi possível abrir esta foto. Use JPG ou PNG.';
  } finally {
    URL.revokeObjectURL(url);
    if (version === photoVersion) $('file').value = '';
  }
};

for (const id of ['de', 'por']) $(id).oninput = invalidate;

const tick = () => new Promise(resolve => setTimeout(resolve, 40));
$('go').onclick = async () => {
  if (running || !original) return;
  running = true;
  const controls = ['file', 'auto', 'tol', 'retry', 'de', 'por', 'go'].map($)
    .concat(Array.from($('fundos').children));
  controls.forEach(control => control.disabled = true);
  invalidate();
  clearTimeout(timer);
  try {
    progress(10, 'Validando dados');
    await tick();
    if (points.length) throw new Error('Finalize ou desfaça o contorno antes de gerar.');
    const prices = [money($('de').value), money($('por').value)];
    progress(30, 'Preparando recorte');
    await tick();
    recut();
    const background = await scene(selected);
    progress(55, 'Compondo arte');
    await tick();
    draw(background, ...prices);
    progress(80, 'Preparando PNG');
    await tick();
    png = await new Promise(resolve => c.toBlob(resolve, 'image/png'));
    if (!png || !png.size) throw new Error('Falha ao criar o PNG. Tente gerar novamente.');
    pngURL = URL.createObjectURL(png);
    $('open-png').href = pngURL;
    $('open-png').hidden = false;
    $('save').disabled = false;
    progress(100, 'Arte pronta');
    status.textContent = 'Arte gerada. Confira antes de salvar.';
  } catch (error) {
    progress(0, 'Geração interrompida');
    status.textContent = error.message || 'Erro na geração.';
  } finally {
    running = false;
    controls.forEach(control => control.disabled = false);
  }
};

$('save').onclick = async () => {
  if (!pngURL) return;
  const file = new File([png], 'Casa-Vanda-oferta.png', {type: 'image/png'});
  const shareData = {files: [file]};
  if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
    try {
      await navigator.share(shareData);
    } catch (error) {
      if (error.name !== 'AbortError') status.textContent = 'Toque em Abrir PNG para salvar a imagem.';
    }
    return;
  }
  const link = document.createElement('a');
  link.href = pngURL;
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
};

selectScene(0);
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(error => console.warn('Modo offline indisponível', error));
}
