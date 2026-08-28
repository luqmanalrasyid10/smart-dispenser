const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Variable Status Hardware & Metrik System (Mulai dari 0)
let systemMetrics = {
  totalTrx: 0,
  totalRevenue: 0,
  stokAirMl: 19000 // Dimulai dari 19 Liter (19.000 ml)
};

let telemetryData = {
  kode: 'DSP001',
  lokasi: 'Lobby Lt. 1',
  status: 'ONLINE',
  pompa: 'OFF',
  valve: 'CLOSED',
  jenisAir: 'Normal',
  targetVolume: 500,
  volumeKeluar: 0,
  flowRate: 0.0,
  suhu: 27.3,
  timestamp: '--:--:--'
};

let isDispensing = false;

// Broadcast data telemetry & metrik setiap 500ms
setInterval(() => {
  io.emit('telemetry_update', {
    ...telemetryData,
    metrics: systemMetrics
  });
}, 500);

// Endpoint Simulasi QRIS
app.post('/api/payment/simulate-qris', (req, res) => {
  if (isDispensing) {
    return res.status(400).json({ success: false, message: 'Dispenser sedang digunakan!' });
  }

  if (systemMetrics.stokAirMl < 500) {
    return res.status(400).json({ success: false, message: 'Stok air di tangki habis!' });
  }

  isDispensing = true;
  telemetryData.pompa = 'ON';
  telemetryData.valve = 'OPEN';
  telemetryData.volumeKeluar = 0;
  telemetryData.flowRate = 1.5;
  
  const now = new Date();
  telemetryData.timestamp = now.toTimeString().split(' ')[0];

  // Simulasi proses pengisian air 500ml berangsur-angsur
  const interval = setInterval(() => {
    if (telemetryData.volumeKeluar < telemetryData.targetVolume) {
      telemetryData.volumeKeluar += 50;
    } else {
      clearInterval(interval);
      telemetryData.pompa = 'OFF';
      telemetryData.valve = 'CLOSED';
      telemetryData.flowRate = 0.0;
      isDispensing = false;

      // Update Metrik saat transaksi selesai
      systemMetrics.totalTrx += 1;
      systemMetrics.totalRevenue += 2000;
      systemMetrics.stokAirMl -= telemetryData.targetVolume; // Berkurang dari 19 Liter

      // Kirim Notifikasi Sukses
      io.emit('notification', {
        type: 'SUCCESS',
        message: `Pengisian 500ml selesai di ${telemetryData.kode}`,
        time: telemetryData.timestamp,
        nominal: 2000
      });
    }
  }, 300);

  res.json({ success: true, message: 'Pembayaran QRIS Berhasil! Memulai pengisian air...' });
});

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`Server simulasi berjalan di http://localhost:${PORT}`);
});
module.exports = app;