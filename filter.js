const f=document.getElementById('filter'),g=document.getElementById('grid');f.hidden=false;
f.onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k;
for(const x of f.children)x.setAttribute('aria-pressed',x===b);
for(const c of g.children)c.hidden=!!k&&c.dataset.c!==k};
