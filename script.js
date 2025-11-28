// GANTI DENGAN URL VERCEL ANDA YANG TELAH DI-DEPLOY!
const VERCEL_API_BASE_URL = 'GANTI_DENGAN_URL_VERCEL_ANDA'; 

const map = L.map('map').setView([-6.9175, 107.6191], 13); // Contoh: Bandung
const markerLayer = L.layerGroup().addTo(map); // Layer untuk marker dari DB

const form = document.getElementById('markerForm');
const latInput = document.getElementById('lat');
const lonInput = document.getElementById('lon');
const messageElement = document.getElementById('message');

let tempMarker = null; // Marker sementara untuk lokasi klik

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).addTo(map);

// 1. Fungsi Mengambil Data dari API Vercel
async function loadMarkers() {
    markerLayer.clearLayers(); // Hapus marker lama sebelum memuat yang baru
    try {
        const response = await fetch(`${VERCEL_API_BASE_URL}/api/markers`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        
        data.forEach(markerData => {
            // MongoDB GeoJSON menyimpan [Lon, Lat]. Leaflet menggunakan [Lat, Lon]
            const lon = markerData.location.coordinates[0]; 
            const lat = markerData.location.coordinates[1]; 

            L.marker([lat, lon]) 
              .addTo(markerLayer)
              .bindPopup(`<b>${markerData.name}</b><br>${markerData.description}`);
        });

    } catch (error) {
        console.error('Gagal memuat marker dari Vercel API:', error);
        messageElement.textContent = 'Error: Gagal memuat data awal.';
    }
}

// 2. Ambil Koordinat dari Klik Peta
map.on('click', function(e) {
    const lat = e.latlng.lat.toFixed(4);
    const lon = e.latlng.lng.toFixed(4);

    latInput.value = lat;
    lonInput.value = lon;
    
    // Posisikan/pindahkan marker sementara
    if (tempMarker) {
        tempMarker.setLatLng([lat, lon]);
    } else {
        tempMarker = L.marker([lat, lon], { opacity: 0.7, draggable: true }).addTo(map)
            .bindPopup("Lokasi yang Anda pilih.").openPopup();
    }
    
    // Gulir ke formulir agar pengguna bisa langsung mengisi
    document.getElementById('input-sidebar').scrollIntoView({ behavior: 'smooth' });
});

// 3. Kirim Data Formulir ke Vercel API (Metode POST)
form.addEventListener('submit', async function(e) {
    e.preventDefault();

    const newMarkerData = {
        name: document.getElementById('name').value,
        description: document.getElementById('description').value,
        lat: latInput.value,
        lon: lonInput.value
    };

    messageElement.textContent = 'Menyimpan data...';
    
    try {
        const response = await fetch(`${VERCEL_API_BASE_URL}/api/add-marker`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(newMarkerData)
        });

        const result = await response.json();

        if (response.ok) {
            messageElement.textContent = `Berhasil disimpan!`;
            form.reset(); 
            latInput.value = '';
            lonInput.value = '';
            if (tempMarker) {
                map.removeLayer(tempMarker); 
                tempMarker = null;
            }
            loadMarkers(); // Muat ulang marker
        } else {
            messageElement.textContent = `Gagal: ${result.message || 'Kesalahan server.'}`;
        }
    } catch (error) {
        messageElement.textContent = 'Gagal terhubung ke server API.';
        console.error('Fetch Error:', error);
    }
});

// Panggil fungsi saat halaman dimuat
loadMarkers();