# Sagar Niwas Homestay website

Responsive static website for Sagar Niwas Homestay, Sarai Jullena, New Friends Colony, New Delhi.

## Supabase room and admin system

The website includes a private admin dashboard at `/admin.html`. It is designed to manage 17 separate rooms, room photos, nightly prices, availability, and the property photo gallery.

### One-time Supabase setup

1. Create or open a Supabase project.
2. In **Project Settings → API**, copy the **Project URL** and the **publishable key** (or legacy anon key). Never use the `service_role` key in browser code.
3. Put those two public values in `supabase-config.js` as `url` and `anonKey`.
4. Open **SQL Editor** in Supabase and run the complete `supabase-schema.sql` file.
5. In **Authentication → Users**, create the administrator account using the intended admin email and a strong password.
6. Copy that user's UUID from the Users page. In SQL Editor, run the following statement after replacing the UUID:
   ```sql
   insert into public.admin_users (user_id)
   values ('PASTE-AUTH-USER-UUID-HERE');
   ```
   Only UUIDs explicitly inserted into `admin_users` are authorised to manage rooms and photos.
7. Visit `/admin.html`, sign in with that admin account, and manage the 17 rooms.

### Security notes

- Row Level Security is enabled for the room and photo tables.
- Public visitors can read the room details and public photo records only.
- Only users registered in `admin_users` can change room data or upload/delete images.
- The two Storage buckets are public for image viewing, but Storage writes are restricted to authorised admins.
- The browser config contains only the project URL and publishable/anon key. Never paste a `service_role` key into this repository.
- Do not add an admin signup form to the public website. Create admin users through the Supabase dashboard, then explicitly allowlist their UUID.

## Preview and deployment

Open `index.html` in a browser for a local preview. The site uses Google Fonts and remotely hosted property photographs.

For GitHub Pages, open **Settings → Pages** and select **Deploy from a branch**, branch `main`, folder `/ (root)`, then save.

## Content verification

Room-specific photos, prices and availability should be entered by the property administrator. The public site does not invent prices or mark rooms available before the property confirms them. Confirm room details, amenities and accessibility arrangements directly with the property.


## Managing local recommendations

The admin dashboard includes a **Local food & nearby places** editor. An authorised administrator can add, edit and delete restaurants, cafés and other nearby recommendations, including descriptions, categories, addresses, Google Maps links, website/menu links, optional photos and a featured flag. Public visitors see the saved recommendations in the Food nearby section.

After this feature is added, run the updated `supabase-schema.sql` in the Supabase SQL Editor once to create the `nearby_places` table and its row-level security policies. Existing room and gallery data is preserved by the `IF NOT EXISTS` statements. Keep the Supabase service-role key private; the site uses only the publishable/anon key.


## Guest enquiries and room discovery

The room chooser includes availability and maximum nightly price filters. Each room enquiry opens the shared stay enquiry form with the selected room pre-filled. Guests enter check-in/check-out dates, party size and optional requirements; the form opens a prepared WhatsApp message to the property. This is an enquiry only, not an instant reservation or payment, and the property must confirm availability, price and terms.

The nearby places editor supports category, description, address, Google Maps URL, website/menu URL, phone, indicative price range, opening hours, delivery/takeaway information, photo and featured status. After updating the SQL file, run the complete updated `supabase-schema.sql` in Supabase SQL Editor; it includes safe `ADD COLUMN IF NOT EXISTS` statements for the new optional fields.

## Not yet enabled

Online payment, confirmed online bookings, date-by-date inventory blocking, a reservation calendar and stored enquiry inbox are not enabled. These require a connected and tested backend and property-approved booking/payment policies. Do not advertise a room as confirmed based only on a WhatsApp enquiry.


## Design credit

The visual refinement pass takes inspiration from [unslop by Damir Sokolovsky](https://github.com/heydamir/unslop), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The implementation is adapted for Sagar Niwas and retains its warm neighbourhood-homestay identity.
