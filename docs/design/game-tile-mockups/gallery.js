const btns=document.querySelectorAll("[data-skin-btn]");
function setSkin(s){document.querySelectorAll(".stage").forEach(e=>e.setAttribute("data-skin",s));btns.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.skinBtn===s)));}
btns.forEach(b=>b.addEventListener("click",()=>setSkin(b.dataset.skinBtn)));setSkin("dark");
