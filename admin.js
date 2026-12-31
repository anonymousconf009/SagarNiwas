import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cfg = window.SUPABASE_CONFIG || {};
const loginPanel = document.querySelector("#login-panel");
const dashboard = document.querySelector("#dashboard");
const loginMessage = document.querySelector("#login-message");
const adminMessage = document.querySelector("#admin-message");
const roomList = document.querySelector("#room-editor-list");
const galleryList = document.querySelector("#gallery-list");
let supabase = null;

function message(el, text, kind = "") {
  el.textContent = text;
  el.className = `admin-message ${kind}`.trim();
}
function escapeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function publicImage(bucket, path) {
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

async function ensureAdmin(user) {
  const { data, error } = await supabase.from("admin_users").select("user_id").eq("user_id", user.id).maybeSingle();
  if (error || !data) throw new Error("This account is not authorised as a Sagar Niwas administrator.");
}

let roomsCache = [];
let selectedRoomId = "";

function renderSelectedRoom() {
  const room = roomsCache.find(item => String(item.id) === String(selectedRoomId)) || roomsCache[0];
  if (!room) {
    roomList.innerHTML = '<p class="admin-empty">No rooms were found.</p>';
    return;
  }
  selectedRoomId = String(room.id);
  const photos = (room.room_photos || []).sort((a,b) => a.display_order - b.display_order);
  roomList.innerHTML = `
    <label class="room-picker-label" for="room-selector">Choose a room</label>
    <select id="room-selector" aria-label="Choose room to manage">
      ${roomsCache.map(item => `<option value="${escapeText(item.id)}" ${String(item.id)===selectedRoomId?"selected":""}>Room ${String(item.room_number).padStart(2,"0")}</option>`).join("")}
    </select>
    <article class="room-editor room-editor-single">
      <div>
        <h3>Room ${String(room.room_number).padStart(2,"0")}</h3>
        <label class="upload-label">Upload room photos<input type="file" accept="image/*" multiple data-upload-room="${escapeText(room.id)}"></label>
        <div class="room-admin-photos">${photos.map(p => `<div class="room-admin-photo"><img src="${escapeText(publicImage("room-photos",p.storage_path))}" alt=""><button type="button" data-delete-photo="${escapeText(p.id)}" data-path="${escapeText(p.storage_path)}" aria-label="Delete photo">×</button></div>`).join("") || '<span class="admin-empty">No photos uploaded yet.</span>'}</div>
      </div>
      <div>
        <div class="room-editor-fields">
          <label>Room name<input data-field="title" value="${escapeText(room.title)}"></label>
          <label>Price per night (₹)<input data-field="price_per_night" type="number" min="0" step="0.01" value="${room.price_per_night ?? ""}" placeholder="Not set"></label>
          <label>Availability<select data-field="availability">
            <option value="unconfirmed" ${room.availability==="unconfirmed"?"selected":""}>Check availability</option>
            <option value="available" ${room.availability==="available"?"selected":""}>Available</option>
            <option value="booked" ${room.availability==="booked"?"selected":""}>Booked</option>
            <option value="unavailable" ${room.availability==="unavailable"?"selected":""}>Unavailable</option>
          </select></label>
        </div>
        <div class="room-editor-actions"><button type="button" class="admin-small-button" data-save-room="${escapeText(room.id)}">Save room details</button></div>
      </div>
    </article>`;
}

async function loadRooms() {
  const { data, error } = await supabase.from("rooms")
    .select("id,room_number,title,description,price_per_night,availability,room_photos(id,storage_path,display_order)")
    .order("room_number");
  if (error) throw error;
  roomsCache = data || [];
  document.querySelector("#room-count").textContent = `${roomsCache.length} / 17 rooms`;
  if (!roomsCache.some(room => String(room.id) === selectedRoomId)) {
    selectedRoomId = String(roomsCache[0]?.id || "");
  }
  renderSelectedRoom();
}

async function loadGallery() {
  const { data, error } = await supabase.from("site_photos").select("id,storage_path,caption").order("display_order");
  if (error) throw error;
  galleryList.innerHTML = data.map(photo => `<div class="gallery-admin-item"><img src="${escapeText(publicImage("site-gallery",photo.storage_path))}" alt="${escapeText(photo.caption)}"><button class="admin-small-button" type="button" data-delete-gallery="${photo.id}" data-path="${escapeText(photo.storage_path)}">Remove</button></div>`).join("") || '<span class="admin-empty">No gallery photos uploaded.</span>';
}

async function uploadFiles(files, bucket, prefix, insertRow) {
  for (const file of files) {
    if (!file.type.startsWith("image/")) throw new Error("Please upload image files only.");
    if (file.size > 12 * 1024 * 1024) throw new Error("Each image must be smaller than 12 MB.");
    const safeName = file.name.toLowerCase().replace(/[^a-z0-9.-]+/g,"-");
    const path = `${prefix}/${crypto.randomUUID()}-${safeName}`;
    const { error: uploadError } = await supabase.storage.from(bucket).upload(path,file,{cacheControl:"3600",upsert:false});
    if (uploadError) throw uploadError;
    const { error: rowError } = await insertRow(path);
    if (rowError) {
      await supabase.storage.from(bucket).remove([path]);
      throw rowError;
    }
  }
}

async function startDashboard(user) {
  await ensureAdmin(user);
  loginPanel.hidden = true;
  dashboard.hidden = false;
  await Promise.all([loadRooms(),loadGallery()]);
}

if (!cfg.url || !cfg.anonKey) {
  message(loginMessage,"Supabase is not connected yet. Add the project URL and publishable/anon key to supabase-config.js after connecting your project.","error");
} else {
  supabase = createClient(cfg.url,cfg.anonKey);
  const { data: { session } } = await supabase.auth.getSession();
  if (session) {
    try { await startDashboard(session.user); }
    catch (err) { message(loginMessage,err.message,"error"); await supabase.auth.signOut(); }
  }
}

document.querySelector("#login-form").addEventListener("submit",async event => {
  event.preventDefault();
  if (!supabase) return;
  message(loginMessage,"Signing in…");
  const email = document.querySelector("#email").value.trim();
  const password = document.querySelector("#password").value;
  const { data,error } = await supabase.auth.signInWithPassword({email,password});
  if (error) return message(loginMessage,error.message,"error");
  try { await startDashboard(data.user); }
  catch (err) { await supabase.auth.signOut(); message(loginMessage,err.message,"error"); }
});

document.querySelector("#logout").addEventListener("click",async () => {
  await supabase.auth.signOut();
  dashboard.hidden = true;
  loginPanel.hidden = false;
  document.querySelector("#password").value = "";
  message(loginMessage,"You have signed out.");
});

roomList.addEventListener("change", event => {
  if (event.target.id === "room-selector") {
    selectedRoomId = event.target.value;
    renderSelectedRoom();
    return;
  }
  const input = event.target.closest("[data-upload-room]");
  if (!input?.files?.length) return;
  (async () => {
    try {
      const roomId = input.dataset.uploadRoom;
      await uploadFiles([...input.files],"room-photos",`room-${roomId}`,path =>
        supabase.from("room_photos").insert({room_id:roomId,storage_path:path}));
      await loadRooms();
      message(adminMessage,"Room photos uploaded.","success");
    } catch (err) { message(adminMessage,err.message,"error"); }
  })();
});

roomList.addEventListener("click",async event => {
  const saveButton = event.target.closest("[data-save-room]");
  const deleteButton = event.target.closest("[data-delete-photo]");
  try {
    if (saveButton) {
      const card = saveButton.closest(".room-editor");
      const value = field => card.querySelector(`[data-field="${field}"]`).value;
      const price = value("price_per_night");
      const { error } = await supabase.from("rooms").update({
        title:value("title").trim(),
        price_per_night:price === "" ? null : Number(price),
        availability:value("availability"),
        updated_at:new Date().toISOString()
      }).eq("id",saveButton.dataset.saveRoom);
      if (error) throw error;
      message(adminMessage,"Room details saved.","success");
    }
    if (deleteButton && confirm("Delete this room photo?")) {
      const { error: rowError } = await supabase.from("room_photos").delete().eq("id",deleteButton.dataset.deletePhoto);
      if (rowError) throw rowError;
      const { error: storageError } = await supabase.storage.from("room-photos").remove([deleteButton.dataset.path]);
      if (storageError) throw storageError;
      await loadRooms();
      message(adminMessage,"Room photo removed.","success");
    }
  } catch (err) { message(adminMessage,err.message,"error"); }
});


document.querySelector("#gallery-upload").addEventListener("change",async event => {
  if (!event.target.files?.length) return;
  try {
    await uploadFiles([...event.target.files],"site-gallery","gallery",path =>
      supabase.from("site_photos").insert({storage_path:path}));
    await loadGallery();
    message(adminMessage,"Gallery photos uploaded.","success");
  } catch (err) { message(adminMessage,err.message,"error"); }
  event.target.value = "";
});

galleryList.addEventListener("click",async event => {
  const button = event.target.closest("[data-delete-gallery]");
  if (!button || !confirm("Remove this gallery photo?")) return;
  try {
    const { error } = await supabase.from("site_photos").delete().eq("id",button.dataset.deleteGallery);
    if (error) throw error;
    const { error: storageError } = await supabase.storage.from("site-gallery").remove([button.dataset.path]);
    if (storageError) throw storageError;
    await loadGallery();
    message(adminMessage,"Gallery photo removed.","success");
  } catch (err) { message(adminMessage,err.message,"error"); }
});
