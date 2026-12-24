# Aurelia Health Clinic website

Static HTML, CSS and JavaScript. No build step. Deploy the folder to Vercel.

## Before launch

1. **Bookings:** set `CLINIC_WHATSAPP` at the top of `script.js`. Until then the form tells patients nothing was sent.
2. **Domain:** replace `YOUR-DOMAIN.com` in `index.html`, `privacy.html`, `robots.txt` and `sitemap.xml`.
3. **Contact details:** replace the phone (`+91 40 1234 5678` and `+914012345678`), the email (`care@aureliahealthclinic.example`) and the address in `index.html` and `privacy.html`.
4. **Doctors:** replace names, qualifications, days and photos in `index.html`. `data-days` on each doctor's button controls bookable days (1 = Monday, 6 = Saturday).
5. **Clinic to confirm:** opening hours, prices, package contents, and lab report times.
6. **Privacy policy:** `privacy.html` is a draft. Have a lawyer check it against the DPDP Act, including how long records are kept.
7. **Go live:** remove "Illustrative demo website." from the footer, then delete the `noindex` line in `index.html` and `privacy.html`. Google will not list the site until that line is gone.

## If you add a staff dashboard

Never insert patient input with `innerHTML`. Use `textContent`.
