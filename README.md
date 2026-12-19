# PolyRace (versi dipisah)
- `index.html` : markup saja (ringan). `css/style.css` : tampilan.
- `js/` : kode game. Urutan muat ada di index.html (jangan diubah). `liveries.js` = livery (data tim/sponsor + pelukis tekstur).
- `models/` : model 3D per mobil. `<mobil>.car.bin` (detail penuh), `<mobil>.ai.bin` (ringan, untuk AI), `cars.json` (daftar mobil).
- `textures/<mobil>/` : tekstur model sebagai gambar biasa (bisa diganti).
Semua file < 3 MB. Harus dibuka lewat http(s) (GitHub Pages / `python -m http.server`), bukan klik dua kali file://.
