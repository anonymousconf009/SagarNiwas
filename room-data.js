import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const config = window.SUPABASE_CONFIG || {};
const grid = document.querySelector(".room-choice-grid");

function showConnectionNote(message) {
  const note = document.querySelector(".room-chooser .fine-print");
  if (note) note.textContent = message;
}

function availabilityLabel(value) {
  return ({
    available: ["Available", "available"],
    booked: ["Booked", "booked"],
    unavailable: ["Unavailable", "unavailable"],
    unconfirmed: ["Check availability", "pending"]
  })[value] || ["Check availability", "pending"];
}

async function loadRooms() {
  if (!config.url || !config.anonKey) {
    showConnectionNote("Room photos, prices and live availability will appear here once the secure admin system is connected and the room details have been added.");
    return;
  }

  const supabase = createClient(config.url, config.anonKey);
  const { data: rooms, error } = await supabase
    .from("rooms")
    .select("id, room_number, title, description, price_per_night, currency, availability, room_photos(storage_path, display_order)")
    .order("room_number");

  if (error) {
    console.error("Could not load room information:", error.message);
    showConnectionNote("Room information is temporarily unavailable. Please contact the property to confirm current rates and availability.");
    return;
  }

  if (!rooms?.length) return;
  grid.innerHTML = "";

  for (const room of rooms) {
    const card = document.createElement("article");
    card.className = "room-choice";
    card.dataset.status = room.availability || "unconfirmed";
    card.dataset.roomNumber = String(room.room_number).padStart(2,"0");
    card.dataset.price = room.price_per_night == null ? "" : String(room.price_per_night);
    const photos = (room.room_photos || []).sort((a,b) => a.display_order - b.display_order);
    const [statusText, statusClass] = availabilityLabel(room.availability);
    const photoArea = document.createElement("div");
    photoArea.className = "room-choice-photo room-choice-photo-live";

    if (photos.length) {
      const photoGrid = document.createElement("div");
      photoGrid.className = "room-photo-thumbnails";
      photos.slice(0,3).forEach(photo => {
        const img = document.createElement("img");
        img.src = supabase.storage.from("room-photos").getPublicUrl(photo.storage_path).data.publicUrl;
        img.alt = room.title || `Room ${room.room_number}`;
        img.loading = "lazy";
        photoGrid.append(img);
      });
      photoArea.append(photoGrid);
      if (photos.length > 3) {
        const count = document.createElement("span");
        count.className = "photo-count";
        count.textContent = `+${photos.length - 3} photos`;
        photoArea.append(count);
      }
    } else {
      const placeholder = document.createElement("small");
      placeholder.textContent = "ROOM PHOTOS COMING SOON";
      photoArea.append(placeholder);
    }

    const info = document.createElement("div");
    info.className = "room-choice-info";
    const top = document.createElement("div");
    const heading = document.createElement("h3");
    heading.textContent = room.title || `Room ${String(room.room_number).padStart(2,"0")}`;
    const status = document.createElement("span");
    status.className = `availability ${statusClass}`;
    status.textContent = statusText;
    top.append(heading,status);
    const description = document.createElement("p");
    description.textContent = room.description || "Contact the property for room details.";
    const price = document.createElement("p");
    price.className = "room-price";
    price.textContent = room.price_per_night == null
      ? "Price: please enquire"
      : `₹${Number(room.price_per_night).toLocaleString("en-IN")} / night`;
    const link = document.createElement("a");
    link.className = "text-link";
    link.href = "#booking-enquiry";
    link.textContent = "Enquire about this room ↗";
    info.append(top,description,price,link);
    card.append(photoArea,info);
    grid.append(card);
  }
  const foodGrid = document.querySelector(".food-grid");
  const { data: places, error: placesError } = await supabase.from("nearby_places")
    .select("id,name,category,description,address,map_url,website_url,phone,price_range,opening_hours,delivery_info,image_path,is_featured")
    .order("display_order").order("name");
  if (!placesError && foodGrid) {
    foodGrid.innerHTML = "";
    if (!places?.length) {
      const empty = document.createElement("p");
      empty.className = "fine-print";
      empty.textContent = "Nearby recommendations are being updated. Please ask the property for local suggestions.";
      foodGrid.append(empty);
    }
    (places || []).forEach(place => {
      const card = document.createElement("article");
      card.className = `food-card${place.is_featured ? " food-feature" : ""}`;
      if (place.image_path) {
        const image = document.createElement("img"); image.className = "food-card-image";
        image.src = supabase.storage.from("site-gallery").getPublicUrl(place.image_path).data.publicUrl;
        image.alt = place.name; image.loading = "lazy"; card.append(image);
      }
      const category = document.createElement("span"); category.className = "food-type";
      category.textContent = place.category || "NEARBY RECOMMENDATION";
      const heading = document.createElement("h3"); heading.textContent = place.name;
      const description = document.createElement("p"); description.textContent = place.description;
      card.append(category,heading,description);
      if (place.address) { const address = document.createElement("p"); address.className = "food-address"; address.textContent = place.address; card.append(address); }
      const meta = [place.price_range,place.opening_hours,place.delivery_info].filter(Boolean);
      if (meta.length) { const details = document.createElement("p"); details.className = "food-meta"; details.textContent = meta.join(" · "); card.append(details); }
      if (place.map_url) { const map = document.createElement("a"); map.href = place.map_url; map.target = "_blank"; map.rel = "noopener"; map.textContent = "View on Google Maps ↗"; card.append(map); }
      if (place.website_url) { const site = document.createElement("a"); site.href = place.website_url; site.target = "_blank"; site.rel = "noopener"; site.textContent = "Website / menu ↗"; card.append(site); }
      if (place.phone) { const phone = document.createElement("a"); phone.href = "tel:"+place.phone.replace(/[^+0-9]/g,""); phone.textContent = "Call "+place.phone; card.append(phone); }
      foodGrid.append(card);
    });
  }
  const gallery = document.querySelector(".gallery-grid");
  const { data: galleryPhotos, error: galleryError } = await supabase
    .from("site_photos")
    .select("storage_path,caption,display_order")
    .order("display_order");
  if (!galleryError && gallery) {
    gallery.innerHTML = "";
    if (!galleryPhotos?.length) {
      const empty = document.createElement("p");
      empty.className = "fine-print";
      empty.textContent = "Property photos will be added here soon.";
      gallery.append(empty);
    }
    (galleryPhotos || []).forEach(photo => {
      const img = document.createElement("img");
      img.src = supabase.storage.from("site-gallery").getPublicUrl(photo.storage_path).data.publicUrl;
      img.alt = photo.caption || "Sagar Niwas Homestay gallery photograph";
      img.loading = "lazy";
      gallery.append(img);
    });
  }

}

loadRooms();

const statusFilter = document.querySelector("#room-status-filter");
const priceFilter = document.querySelector("#room-price-filter");
const roomGrid = document.querySelector(".room-choice-grid");
function applyRoomFilters() {
  if (!roomGrid) return;
  const status = statusFilter?.value || "all";
  const maxPrice = priceFilter?.value ? Number(priceFilter.value) : null;
  roomGrid.querySelectorAll(".room-choice").forEach(card => {
    const cardStatus = card.dataset.status || "unconfirmed";
    const price = card.dataset.price || "";
    const statusMatch = status === "all" || cardStatus === status;
    const priceMatch = maxPrice === null || (price !== "" && Number(price) <= maxPrice);
    card.hidden = !(statusMatch && priceMatch);
  });
}
statusFilter?.addEventListener("change",applyRoomFilters);
priceFilter?.addEventListener("input",applyRoomFilters);
document.querySelector("#room-filter-reset")?.addEventListener("click",() => {
  if(statusFilter) statusFilter.value="all";
  if(priceFilter) priceFilter.value="";
  applyRoomFilters();
});

document.querySelector(".room-choice-grid")?.addEventListener("click",event => {
  const link=event.target.closest('a[href="#booking-enquiry"]');
  if(!link) return;
  const room=link.closest(".room-choice");
  const number=room?.dataset.roomNumber;
  const select=document.querySelector("#enquiry-room");
  if(number && select) select.value="Room "+String(number).padStart(2,"0");
});

const enquiryForm = document.querySelector("#stay-enquiry-form");
if (enquiryForm) {
  const checkin = document.querySelector("#enquiry-checkin");
  const checkout = document.querySelector("#enquiry-checkout");
  const today = new Date();
  const dateValue = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
  checkin.min = dateValue(today); checkout.min = dateValue(today);
  checkin.addEventListener("change",() => { checkout.min = checkin.value || dateValue(today); if(checkout.value && checkout.value <= checkin.value) checkout.value = ""; });
  enquiryForm.addEventListener("submit",event => {
    event.preventDefault();
    if(!checkin.value || !checkout.value || checkout.value <= checkin.value) { checkout.setCustomValidity("Choose a check-out date after check-in."); checkout.reportValidity(); checkout.setCustomValidity(""); return; }
    const date = value => new Date(value+"T12:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});
    const msg = ["Hello Sagar Niwas, I would like to enquire about a stay.","Check-in: "+date(checkin.value),"Check-out: "+date(checkout.value),"Guests: "+document.querySelector("#enquiry-guests").value,"Preferred room: "+document.querySelector("#enquiry-room").value,document.querySelector("#enquiry-notes").value.trim(),"Please confirm availability, total price and booking terms. Thank you."].filter(Boolean).join(String.fromCharCode(10));
    window.open("https://wa.me/919873161610?text="+encodeURIComponent(msg),"_blank","noopener");
  });
}

