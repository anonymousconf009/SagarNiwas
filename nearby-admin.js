import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cfg = window.SUPABASE_CONFIG || {};
const form = document.querySelector("#food-form");
const list = document.querySelector("#food-admin-list");
if (cfg.url && cfg.anonKey && form && list) {
  const db = createClient(cfg.url,cfg.anonKey);
  const el = id => document.querySelector("#"+id);
  const esc = value => String(value ?? "").replace(/[&<>"\']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;", "\'":"&#39;"}[c]));
  const publicImage = path => db.storage.from("site-gallery").getPublicUrl(path).data.publicUrl;
  async function load() {
    const {data,error}=await db.from("nearby_places").select("*").order("display_order").order("name");
    if(error){list.textContent="Could not load nearby places: "+error.message;return;}
    list.innerHTML=data.map(p=>`<article class="food-admin-item">${p.image_path?`<img src="${esc(publicImage(p.image_path))}" alt="">`:""}<div class="food-admin-copy"><strong>${esc(p.name)}</strong><span>${esc(p.category||"Nearby recommendation")}${p.is_featured?" · Featured":""}</span><p>${esc(p.description)}</p></div><div class="food-admin-actions"><button type="button" class="admin-small-button" data-edit="${p.id}">Edit</button><button type="button" class="admin-small-button danger" data-delete="${p.id}" data-path="${esc(p.image_path||"")}">Delete</button></div></article>`).join("") || '<p class="admin-empty">No recommendations yet. Add the first local place above.</p>';
  }
  function clearForm(){form.reset();el("food-id").value="";form.querySelector('[type="submit"]').textContent="Save recommendation";}
  async function init(user){
    const {data,error}=await db.from("admin_users").select("user_id").eq("user_id",user.id).maybeSingle();
    if(!error&&data) await load();
  }
  const {data:{session}}=await db.auth.getSession();
  if(session) await init(session.user);
  db.auth.onAuthStateChange((event,session)=>{if(session) setTimeout(()=>init(session.user),0);});
  el("food-cancel").addEventListener("click",clearForm);
  form.addEventListener("submit",async event=>{
    event.preventDefault();const submit=form.querySelector('[type="submit"]');submit.disabled=true;
    try {
      const id=el("food-id").value;
      let imagePath=null;
      let previousImagePath=null;
      if(id){const old=await db.from("nearby_places").select("image_path").eq("id",id).single();if(old.error)throw old.error;imagePath=old.data.image_path;previousImagePath=old.data.image_path;}
      const image=el("food-image").files[0];
      if(image){if(!image.type.startsWith("image/")||image.size>12*1024*1024)throw new Error("Choose an image smaller than 12 MB.");const safe=image.name.toLowerCase().replace(/[^a-z0-9.-]+/g,"-");const path=`local-food/${crypto.randomUUID()}-${safe}`;const up=await db.storage.from("site-gallery").upload(path,image,{cacheControl:"3600",upsert:false});if(up.error)throw up.error;imagePath=path;}
      const row={name:el("food-name").value.trim(),category:el("food-category").value.trim(),description:el("food-description").value.trim(),address:el("food-address").value.trim(),map_url:el("food-map").value.trim(),website_url:el("food-website").value.trim(),phone:el("food-phone").value.trim(),price_range:el("food-price-range").value.trim(),opening_hours:el("food-hours").value.trim(),delivery_info:el("food-delivery").value.trim(),image_path:imagePath,is_featured:el("food-featured").checked};
      const result=id?await db.from("nearby_places").update(row).eq("id",id):await db.from("nearby_places").insert(row);
      if(result.error)throw result.error;
      if(image && previousImagePath && previousImagePath !== imagePath){
        const removed=await db.storage.from("site-gallery").remove([previousImagePath]);
        if(removed.error)throw removed.error;
      }
      clearForm();await load();
      const status=document.querySelector("#admin-message");if(status){status.textContent="Nearby recommendation saved.";status.className="admin-message success";}
    } catch(err){const status=document.querySelector("#admin-message");if(status){status.textContent=err.message;status.className="admin-message error";}}
    finally{submit.disabled=false;}
  });
  list.addEventListener("click",async event=>{
    const edit=event.target.closest("[data-edit]");const del=event.target.closest("[data-delete]");
    try {
      if(edit){const {data,error}=await db.from("nearby_places").select("*").eq("id",edit.dataset.edit).single();if(error)throw error;el("food-id").value=data.id;el("food-name").value=data.name||"";el("food-category").value=data.category||"";el("food-description").value=data.description||"";el("food-address").value=data.address||"";el("food-map").value=data.map_url||"";el("food-website").value=data.website_url||"";el("food-phone").value=data.phone||"";el("food-price-range").value=data.price_range||"";el("food-hours").value=data.opening_hours||"";el("food-delivery").value=data.delivery_info||"";el("food-featured").checked=!!data.is_featured;form.querySelector('[type="submit"]').textContent="Update recommendation";form.scrollIntoView({behavior:"smooth",block:"start"});}
      if(del&&confirm("Delete this nearby recommendation?")){const {error}=await db.from("nearby_places").delete().eq("id",del.dataset.delete);if(error)throw error;if(del.dataset.path)await db.storage.from("site-gallery").remove([del.dataset.path]);await load();}
    } catch(err){const status=document.querySelector("#admin-message");if(status){status.textContent=err.message;status.className="admin-message error";}}
  });
}