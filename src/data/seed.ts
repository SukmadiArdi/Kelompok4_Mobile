import { Experience, HiddenGem, ArtisanProduct } from '../types';

/**
 * Pre-seeded fallback catalog data untuk mode offline / clean clone tanpa .env.
 * Ketika Supabase Cloud terkonfigurasi, aplikasi tetap memprioritaskan data live dari Supabase.
 */

export const SEED_EXPERIENCES: Experience[] = [
  {
    "id": "exp-1",
    "title": "Membatik Canting Klasik & Pewarnaan Alami Sogan",
    "category": "Workshop Seni",
    "location": "Desa Wisata Giriloyo, Imogiri",
    "city": "Bantul",
    "province": "D.I. Yogyakarta",
    "price": 185000,
    "duration": "3.5 Jam",
    "rating": 4.9,
    "reviewCount": 142,
    "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e1/Proses_Nembok%2C_Salah_Satu_Tahapan_Membatik_Tulis.jpg/960px-Proses_Nembok%2C_Salah_Satu_Tahapan_Membatik_Tulis.jpg",
    "images": [
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e1/Proses_Nembok%2C_Salah_Satu_Tahapan_Membatik_Tulis.jpg/960px-Proses_Nembok%2C_Salah_Satu_Tahapan_Membatik_Tulis.jpg"
    ],
    "guide": {
      "id": "guide-1",
      "bio": "Pewaris generasi ke-3 pembatik keraton Imogiri. Berpengalaman 25 tahun melestarikan motif klasik dengan pewarna kulit kayu mahoni dan tingi.",
      "name": "Ibu Siti Mulyani",
      "badge": "Master Canting Giriloyo",
      "avatar": "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&auto=format&fit=crop&q=80",
      "rating": 4.95,
      "verified": true,
      "languages": [
        "Indonesia",
        "Jawa Alus",
        "Inggris Dasar"
      ],
      "tripsCount": 320
    },
    "highlights": [
      "Belajar menggambar motif klasik menggunakan canting tembaga asli",
      "Proses pencelupan warna alami dari rebusan kulit kayu mahoni & tingi",
      "Kain batik sutra ukuran 50x50 cm hasil karya dibawa pulang",
      "Minum teh poci gula batu & jajanan pasar khas desa"
    ],
    "included": [
      "Alat canting & lilin malam",
      "Kain mori premium",
      "Pewarna alami",
      "Snack & Teh Poci",
      "Sertifikat keikutsertaan"
    ],
    "schedule": [
      {
        "time": "09:00",
        "activity": "Penyambutan, perkenalan filosofi motif batik Yogyakarta"
      },
      {
        "time": "09:30",
        "activity": "Latihan teknik memegang canting dan melukis pola di atas kain mori"
      },
      {
        "time": "11:00",
        "activity": "Proses pewarnaan dingin alami dan proses lorot lilin"
      },
      {
        "time": "12:00",
        "activity": "Penjemuran kain, evaluasi karya, santap kudapan tradisional"
      }
    ],
    "availableSlots": [
      "09:00 WIB",
      "13:30 WIB"
    ],
    "description": "Rasakan kedamaian batin lewat meditasi canting di bawah keteduhan bukit Imogiri. Bersama Ibu Siti, Anda akan diajak menyelami filosofi mendalam di balik setiap guratan motif batik Yogyakarta sambil mencium harum khas lilin malam alami.",
    "maxParticipants": 8,
    "transportEstimate": 85000,
    "transportLabel": "Estimasi transport lokal PP (Kota Yogyakarta ↔ Imogiri/Bantul)",
    "additionalEstimate": 35000,
    "additionalLabel": "Estimasi parkir, retribusi desa & kuliner lokal",
    "craftProductIds": [
      "prod-7",
      "prod-2",
      "prod-6"
    ]
  },
  {
    "id": "exp-2",
    "title": "Upacara Suci & Rahasia Tari Kecak Tebing Sunset",
    "category": "Wisata Adat",
    "location": "Desa Adat Pecatu, Uluwatu",
    "city": "Badung",
    "province": "Bali",
    "price": 260000,
    "duration": "4 Jam",
    "rating": 4.95,
    "reviewCount": 218,
    "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/25/Kecak_Dance_1.jpg/960px-Kecak_Dance_1.jpg",
    "images": [
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/25/Kecak_Dance_1.jpg/960px-Kecak_Dance_1.jpg"
    ],
    "guide": {
      "id": "guide-2",
      "bio": "Penari Kecak sejak usia 14 tahun dan pemandu budaya bersertifikasi kehormatan Desa Adat.",
      "name": "Bli Wayan Suardana",
      "badge": "Tetua Sanggar Seni Pecatu",
      "avatar": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80",
      "rating": 4.98,
      "verified": true,
      "languages": [
        "Indonesia",
        "Bali",
        "Inggris"
      ],
      "tripsCount": 450
    },
    "highlights": [
      "Akses VIP ke lingkaran latihan penari sebelum pentas utama",
      "Prosesi canang sari & blessing air suci oleh tetua adat",
      "Menyaksikan sunset spektakuler 70 meter di atas Samudra Hindia",
      "Sesi foto eksklusif bersama tokoh Hanoman & Rahwana"
    ],
    "included": [
      "Tiket masuk area privat tebing",
      "Selendang kamen upacara",
      "Canang persembahan",
      "Tempat duduk baris terdepan",
      "Air kelapa muda segar"
    ],
    "schedule": [
      {
        "time": "16:00",
        "activity": "Pertemuan di wantilan desa, pemakaian kamen dan pengantar makna epos Ramayana"
      },
      {
        "time": "16:45",
        "activity": "Menyaksikan prosesi persiapan spiritual para penari"
      },
      {
        "time": "17:30",
        "activity": "Menempati kursi VIP menyambut matahari terbenam"
      },
      {
        "time": "18:00",
        "activity": "Pementasan Kecak & atraksi api sakral"
      },
      {
        "time": "19:15",
        "activity": "Diskusi budaya santai dan foto bersama penari"
      }
    ],
    "availableSlots": [
      "16:00 WITA"
    ],
    "description": "Bukan sekadar menonton pertunjukan turis biasa. Bersama Bli Wayan, masuki ruang sakral persiapan doa para penari Kecak dan nikmati magisnya harmoni suara puluhan pria di bibir tebing samudera.",
    "maxParticipants": 12,
    "transportEstimate": 135000,
    "transportLabel": "Estimasi transport lokal PP (Denpasar/Kuta ↔ Uluwatu)",
    "additionalEstimate": 50000,
    "additionalLabel": "Estimasi retribusi kawasan & makan/minum lokal",
    "craftProductIds": [
      "prod-8",
      "prod-4"
    ]
  },
  {
    "id": "exp-3",
    "title": "Kelas Rahasia Rendang Warisan Bundo & Rempah Dapur",
    "category": "Kuliner Tradisi",
    "location": "Nagari Koto Nan Ampek",
    "city": "Payakumbuh",
    "province": "Sumatera Barat",
    "price": 210000,
    "duration": "4.5 Jam",
    "rating": 4.88,
    "reviewCount": 96,
    "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/70/Rendang_daging_sapi_asli_Padang.JPG/960px-Rendang_daging_sapi_asli_Padang.JPG",
    "images": [
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/70/Rendang_daging_sapi_asli_Padang.JPG/960px-Rendang_daging_sapi_asli_Padang.JPG"
    ],
    "guide": {
      "id": "guide-3",
      "bio": "Pelestari resep rendang kayu bakar khas Luhak Limopuluah dengan 16 racikan rempah murni.",
      "name": "Uni Rosmawati",
      "badge": "Pakar Masakan Minang Tradisional",
      "avatar": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80",
      "rating": 4.92,
      "verified": true,
      "languages": [
        "Indonesia",
        "Minang"
      ],
      "tripsCount": 180
    },
    "highlights": [
      "Menumbuk langsung bumbu dengan batu lado tradisional",
      "Memasak gulai santan hingga menjadi kalio lalu rendang hitam pekat",
      "Menggunakan kayu bakar pohon karet untuk aroma smoky otentik",
      "Makan bajamba bersama keluarga di Rumah Gadang"
    ],
    "included": [
      "Semua bahan daging segar & rempah",
      "Makan siang bajamba komplit",
      "1 toples rendang 250gr bawa pulang",
      "Buku resep rahasia bundo"
    ],
    "schedule": [
      {
        "time": "08:30",
        "activity": "Belanja rempah segar dan santan peras kental di pasar nagari"
      },
      {
        "time": "09:30",
        "activity": "Meracik bumbu lado, laos, jahe, ketumbar sangrai"
      },
      {
        "time": "10:30",
        "activity": "Mengaduk kuali kancah di atas perapian kayu bakar"
      },
      {
        "time": "12:30",
        "activity": "Makan bajamba khas Minangkabau di serambi Rumah Gadang"
      }
    ],
    "availableSlots": [
      "08:30 WIB"
    ],
    "description": "Ketahui rahasia mengapa rendang dinobatkan sebagai salah satu hidangan terlezat di dunia. Belajar langsung teknik mengaduk santan hingga karamelisasi sempurna tanpa membuat daging hancur.",
    "maxParticipants": 6,
    "transportEstimate": 115000,
    "transportLabel": "Estimasi transport antar-nagari PP (Payakumbuh ↔ Koto Nan Ampek)",
    "additionalEstimate": 40000,
    "additionalLabel": "Estimasi parkir, retribusi nagari & jajanan lokal",
    "craftProductIds": [
      "prod-9",
      "prod-10"
    ]
  },
  {
    "id": "exp-4",
    "title": "Menyusuri Lembah Harau & Panjat Tebing Karst Hijau",
    "category": "Alam & Petualangan",
    "location": "Lembah Harau, Lima Puluh Kota",
    "city": "Payakumbuh",
    "province": "Sumatera Barat",
    "price": 320000,
    "duration": "5 Jam",
    "rating": 4.91,
    "reviewCount": 84,
    "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b9/Lembah_Harau_Lima_Puluh_Kota%2C_Sumatra_Barat.jpg/960px-Lembah_Harau_Lima_Puluh_Kota%2C_Sumatra_Barat.jpg",
    "images": [
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b9/Lembah_Harau_Lima_Puluh_Kota%2C_Sumatra_Barat.jpg/960px-Lembah_Harau_Lima_Puluh_Kota%2C_Sumatra_Barat.jpg"
    ],
    "guide": {
      "id": "guide-4",
      "bio": "Pegiat konservasi tebing granit Harau dan pemandu alam liar dengan dedikasi keselamatan tinggi.",
      "name": "Uda Fajar Harau",
      "badge": "Guide Karst Berlisensi APGI",
      "avatar": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80",
      "rating": 4.96,
      "verified": true,
      "languages": [
        "Indonesia",
        "Inggris",
        "Minang"
      ],
      "tripsCount": 290
    },
    "highlights": [
      "Trekking di antara dinding granit tegak setinggi 100-300 meter",
      "Mandi di bawah percikan air terjun tersembunyi Sarasah Aie Luluih",
      "Piknik kopi kawa daun di hamparan sawah hijau berlatar ngarai",
      "Eksplorasi gua stalaktit kelelawar alami"
    ],
    "included": [
      "Perlengkapan keamanan trekking & helm",
      "Kopi kawa daun & ketan srikaya",
      "Makan siang nasi kapau",
      "Dokumentasi foto aksi"
    ],
    "schedule": [
      {
        "time": "07:30",
        "activity": "Briefing rute dan pemanasan di kaki bukit Harau"
      },
      {
        "time": "08:15",
        "activity": "Trekking jalur pematang sawah menuju ngarai tersembunyi"
      },
      {
        "time": "10:00",
        "activity": "Menikmati kesegaran air terjun Sarasah"
      },
      {
        "time": "11:30",
        "activity": "Santap siang lokal di gubuk tepi sawah"
      }
    ],
    "availableSlots": [
      "07:30 WIB"
    ],
    "description": "Yosemite-nya Indonesia! Saksikan kemegahan monolit granit purba yang menjulang megah menembus awan dan nikmati hangatnya keramahan petani lokal.",
    "maxParticipants": 10,
    "transportEstimate": 125000,
    "transportLabel": "Estimasi transport antar-nagari PP (Payakumbuh ↔ Lembah Harau)",
    "additionalEstimate": 40000,
    "additionalLabel": "Estimasi retribusi wisata Harau, parkir & kopi kawa",
    "craftProductIds": [
      "prod-10",
      "prod-9"
    ]
  },
  {
    "id": "exp-5",
    "title": "Anyaman Daun Lontar & Seduh Kopi Tradisi Rote",
    "category": "Workshop Seni",
    "location": "Desa Ba'a, Pulau Rote",
    "city": "Rote Ndao",
    "province": "Nusa Tenggara Timur",
    "price": 175000,
    "duration": "3 Jam",
    "rating": 4.87,
    "reviewCount": 52,
    "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/55/A_Rotenese_lady_was_selling_Tuak_Manta%2C_or_well_known_as_Nira_Lontar._She_used_two_containers_made_of_Lontar_palm_leaves._Rotenese_called_it_Haik.jpg/960px-A_Rotenese_lady_was_selling_Tuak_Manta%2C_or_well_known_as_Nira_Lontar._She_used_two_containers_made_of_Lontar_palm_leaves._Rotenese_called_it_Haik.jpg",
    "images": [
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/55/A_Rotenese_lady_was_selling_Tuak_Manta%2C_or_well_known_as_Nira_Lontar._She_used_two_containers_made_of_Lontar_palm_leaves._Rotenese_called_it_Haik.jpg/960px-A_Rotenese_lady_was_selling_Tuak_Manta%2C_or_well_known_as_Nira_Lontar._She_used_two_containers_made_of_Lontar_palm_leaves._Rotenese_called_it_Haik.jpg"
    ],
    "guide": {
      "id": "guide-5",
      "bio": "Ketua kelompok perempuan perajin anyaman lontar yang memasok pasar kreatif Kupang sejak 2005.",
      "name": "Mama Yustina Ndolu",
      "badge": "Perajin Lontar Desa Ba'a",
      "avatar": "https://images.unsplash.com/photo-1580489944861-546523032283?w=200&auto=format&fit=crop&q=80",
      "rating": 4.9,
      "verified": true,
      "languages": [
        "Indonesia",
        "Rote"
      ],
      "tripsCount": 120
    },
    "highlights": [
      "Memetik dan mengolah daun lontar segar langsung dari kebun",
      "Teknik anyaman tikar bi 'u khas Rote Ndao",
      "Seduh kopi Flores using manual grind traditional style",
      "Berjalan kaki menyusuri pantai pasir putih Nemberala yang sunyi"
    ],
    "included": [
      "Bahan anyaman lontar",
      "Set kopi tubruk & kue jawada",
      "Hasil anyaman dibawa pulang",
      "Pemanduan warga desa"
    ],
    "schedule": [
      {
        "time": "09:00",
        "activity": "Perkenalan jenis daun lontar dan alat press tradisional"
      },
      {
        "time": "09:45",
        "activity": "Praktik anyaman dasar motif bi'u"
      },
      {
        "time": "11:15",
        "activity": "Sesi seduh kopi dan cerita nelayan Rote"
      }
    ],
    "availableSlots": [
      "09:00 WITA",
      "14:00 WITA"
    ],
    "description": "Hidup lambat ala pulau paling selatan Indonesia. Belajar kesabaran lewat helai demi helai daun lontar sambil menyeruput kopi hitam di beranda rumah panggung khas Rote.",
    "maxParticipants": 8,
    "transportEstimate": 165000,
    "transportLabel": "Estimasi sewa kendaraan/transport lokal PP Pulau Rote",
    "additionalEstimate": 45000,
    "additionalLabel": "Estimasi retribusi desa adat & konsumsi perjalanan",
    "craftProductIds": [
      "prod-11",
      "prod-1"
    ]
  },
  {
    "id": "exp-6",
    "title": "Sunrise Borobudur & Jalan Sunyi Desa Punthuk",
    "category": "Wisata Adat",
    "location": "Bukit Punthuk Setumbu, Magelang",
    "city": "Magelang",
    "province": "Jawa Tengah",
    "price": 295000,
    "duration": "5 Jam",
    "rating": 4.93,
    "reviewCount": 175,
    "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/88/Borobudur_Sunrise_and_Volcano_View.jpg/960px-Borobudur_Sunrise_and_Volcano_View.jpg",
    "images": [
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/88/Borobudur_Sunrise_and_Volcano_View.jpg/960px-Borobudur_Sunrise_and_Volcano_View.jpg"
    ],
    "guide": {
      "id": "guide-6",
      "bio": "Peneliti mandiri relief Karmavibhangga dan pemandu sunrise resmi kawasan borobudur utara.",
      "name": "Mas Sutopo Wiyono",
      "badge": "Juru Kunci Cagar Budaya",
      "avatar": "https://images.unsplash.com/photo-1506794778802-2e11cbc0d312?w=200&auto=format&fit=crop&q=80",
      "rating": 4.94,
      "verified": true,
      "languages": [
        "Indonesia",
        "Jawa",
        "Inggris"
      ],
      "tripsCount": 380
    },
    "highlights": [
      "Fenomena siluet Candi Borobudur berkabut dari puncak Punthuk",
      "Trekking subuh melewati jalan setapak persawah desa Punthuk",
      "Sarapan nasi jagung & sayur lombok khas Magelang",
      "Sesi fotografi golden hour bersama komunitas kamera lokal"
    ],
    "included": [
      "Tiket bukit Punthuk Setumbu",
      "Transportasi jeep desa",
      "Sarapan tradisional",
      "Peminjaman tripod foto"
    ],
    "schedule": [
      {
        "time": "04:30",
        "activity": "Penjemputan di homestay, trekking gelap menuju puncak"
      },
      {
        "time": "05:30",
        "activity": "Menunggu matahari terbit menyelimuti Merapi-Merbabu"
      },
      {
        "time": "06:45",
        "activity": "Tur turun melalui kampung tua Candi Asri"
      },
      {
        "time": "08:00",
        "activity": "Sarapan bersama keluarga inang di saung sawah"
      }
    ],
    "availableSlots": [
      "04:30 WIB"
    ],
    "description": "Bangun sebelum azan subuh demi satu momen abadi: siluet stupa purba diselimuti kabut lembah ketika fajar menyentuh wajah Mount Merapi. Perjalanan kontemplatif yang mengubah cara Anda memandang candi.",
    "maxParticipants": 10,
    "transportEstimate": 110000,
    "transportLabel": "Estimasi transport lokal PP (Magelang/Yogyakarta ↔ Borobudur)",
    "additionalEstimate": 40000,
    "additionalLabel": "Estimasi parkir, retribusi desa & sarapan tambahan",
    "craftProductIds": [
      "prod-12",
      "prod-5"
    ]
  }
];

export const SEED_HIDDEN_GEMS: HiddenGem[] = [
  {
    "id": "gem-29",
    "name": "Air Terjun Sekumpul: Kembar Tujuh Buleleng",
    "category": "Air Terjun",
    "region": "Bali & Lombok",
    "location": "Desa Sekumpul, Sawan",
    "city": "Buleleng",
    "province": "Bali",
    "difficulty": "Sedang",
    "bestTime": "08:00 - 11:00 WITA (Pelangi kabut air terjun)",
    "activities": [
      "Trekking",
      "Berenang",
      "Fotografi"
    ],
    "tips": [
      "Siapkan tenaga untuk menuruni dan menaiki ratusan anak tangga hijau"
    ],
    "etiquette": [
      "Gunakan jasa pemandu lokal desa Sekumpul untuk mendukung warga"
    ],
    "mapCoords": {
      "lat": -8.1714,
      "lng": 115.1856,
      "xPercent": 51,
      "yPercent": 64
    },
    "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/28/Air_Terjun_Sekumpul.jpg/960px-Air_Terjun_Sekumpul.jpg",
    "gallery": [
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/28/Air_Terjun_Sekumpul.jpg/960px-Air_Terjun_Sekumpul.jpg"
    ],
    "likesCount": 790,
    "reviewsCount": 122,
    "rating": 4.94,
    "contributor": {
      "date": "10 Juli 2026",
      "name": "Nanda Putri",
      "badge": "Heritage Seeker",
      "avatar": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80"
    },
    "description": "Gugusan tujuh air terjun megah setinggi 80 meter yang tersembunyi di tengah lembah tropis rimbun Bali Utara.",
    "reviews": [],
    "ticketPrice": 20000,
    "ticketPriceLabel": "Rp 20.000 (View Point) / Rp 150.000 (Trekking + Guide)",
    "ticketPriceNote": "Tarif resmi pos sentral Desa Sekumpul: View Point saja Rp 10.000–Rp 20.000/orang; Medium Trekking turun ke air terjun utama (wajib guide resmi) Rp 150.000/orang; Long Trekking Rp 250.000/orang.",
    "ticketPurchaseMethod": "Loket Sentral Resmi Desa Sekumpul (On the Spot)",
    "ticketPurchaseSteps": [
      "Menuju langsung ke loket sentral resmi pengelola wisata di Desa Sekumpul, Sawan (hindari pos tak resmi di luar jalur utama).",
      "Pilih paket resmi sesuai kebutuhan: View Point (melihat dari atas) atau Medium/Long Trekking (turun ke dasar air terjun dengan pemandu wajib).",
      "Bayar tiket resmi di loket dan ikuti jalur bersama pemandu berlisensi desa."
    ],
    "ticketOpenHours": "08:00 – 17:00 WITA",
    "ticketBookingUrl": null
  },
  {
    "id": "gem-19",
    "name": "Desa Adat Sade: Kampung Tradisional Suku Sasak",
    "category": "Kampung Adat",
    "region": "Bali & Lombok",
    "location": "Desa Rembitan, Pujut",
    "city": "Lombok Tengah",
    "province": "Nusa Tenggara Barat",
    "difficulty": "Mudah",
    "bestTime": "09:00 - 15:00 WITA (Melihat tenun ikat & Tari Peresean)",
    "activities": [
      "Wisata Budaya",
      "Fotografi",
      "Ramah Keluarga"
    ],
    "tips": [
      "Dukung warga lokal dengan membeli kain tenun songket asli langsung dari penenunnya"
    ],
    "etiquette": [
      "Ikuti pemandu lokal desa Sade agar memahami filosofi rumah Bale Tani"
    ],
    "mapCoords": {
      "lat": -8.8394,
      "lng": 116.2921,
      "xPercent": 54,
      "yPercent": 67
    },
    "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d3/Sade%2C_Lombok.jpg/960px-Sade%2C_Lombok.jpg",
    "gallery": [
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d3/Sade%2C_Lombok.jpg/960px-Sade%2C_Lombok.jpg"
    ],
    "likesCount": 734,
    "reviewsCount": 118,
    "rating": 4.93,
    "contributor": {
      "date": "30 Juni 2026",
      "name": "Nanda Putri",
      "badge": "Heritage Seeker",
      "avatar": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80"
    },
    "description": "Dusun adat ikonik suku Sasak yang masih menjaga rumah beratap alang-alang, lantai tanah liat, tradisi tenun ikat, dan pertunjukan budaya.",
    "reviews": [],
    "ticketPrice": 0,
    "ticketPriceLabel": "Gratis / Donasi Sukarela",
    "ticketPriceNote": "Tidak ada tiket masuk paten; pengunjung memberikan donasi sukarela di buku tamu (umumnya Rp 5.000–Rp 20.000) dan menggunakan pemandu lokal kampung dengan tip sukarela/kesepakatan (~Rp 50.000–Rp 75.000/grup).",
    "ticketPurchaseMethod": "Datang Langsung ke Gerbang Utama Desa",
    "ticketPurchaseSteps": [
      "Datang langsung ke gerbang utama Desa Adat Sade di Desa Rembitan, Pujut.",
      "Bayar parkir kendaraan resmi dan isi buku tamu di pos pintu masuk.",
      "Berikan donasi sukarela perawatan desa lalu berkeliling bersama pemandu lokal warga Sasak yang bertugas di gerbang."
    ],
    "ticketOpenHours": "08:00 – 18:00 WITA",
    "ticketBookingUrl": null
  },
  {
    "id": "gem-20",
    "name": "Pantai Tanjung Tinggi: Batu Granit Raksasa Belitung",
    "category": "Pantai",
    "region": "Sumatera",
    "location": "Kecamatan Sijuk",
    "city": "Belitung",
    "province": "Kepulauan Bangka Belitung",
    "difficulty": "Mudah",
    "bestTime": "16:30 - 18:15 WIB (Sunset di antara formasi granit)",
    "activities": [
      "Cocok Sunset",
      "Cocok Snorkeling",
      "Fotografi"
    ],
    "tips": [
      "Air laut sangat tenang dan dangkal sehingga aman untuk berenang"
    ],
    "etiquette": [
      "Tidak mencoret atau merusak batuan granit purba"
    ],
    "mapCoords": {
      "lat": -2.5514,
      "lng": 107.7114,
      "xPercent": 28,
      "yPercent": 50
    },
    "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/26/Tanjung_Tinggi_Beach%2C_Bangka-Belitung_Province%2C_Indonesia.jpg/960px-Tanjung_Tinggi_Beach%2C_Bangka-Belitung_Province%2C_Indonesia.jpg",
    "gallery": [
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/26/Tanjung_Tinggi_Beach%2C_Bangka-Belitung_Province%2C_Indonesia.jpg/960px-Tanjung_Tinggi_Beach%2C_Bangka-Belitung_Province%2C_Indonesia.jpg"
    ],
    "likesCount": 672,
    "reviewsCount": 95,
    "rating": 4.91,
    "contributor": {
      "date": "1 Juli 2026",
      "name": "Fajar Minang",
      "badge": "Sumatera Trail Scout",
      "avatar": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80"
    },
    "description": "Pantai pasir putih jernih yang diapit ratusan bongkahan batu granit raksasa nan ikonik — lokasi syuting Laskar Pelangi.",
    "reviews": [],
    "ticketPrice": 0,
    "ticketPriceLabel": "Gratis (Bayar Parkir Saja)",
    "ticketPriceNote": "Tiket masuk kawasan Pantai Tanjung Tinggi gratis. Hanya dikenakan retribusi parkir kendaraan: motor Rp 2.000, mobil Rp 5.000.",
    "ticketPurchaseMethod": "Gratis — Langsung Datang ke Lokasi",
    "ticketPurchaseSteps": [
      "Tidak perlu membeli tiket masuk atau melakukan pemesanan online.",
      "Datang langsung ke kawasan Pantai Tanjung Tinggi, Kecamatan Sijuk, Belitung.",
      "Bayar retribusi parkir kendaraan secara tunai kepada petugas parkir di lokasi."
    ],
    "ticketOpenHours": "Buka 24 Jam",
    "ticketBookingUrl": null
  },
  {
    "id": "gem-11",
    "name": "Gunung Prau: Golden Sunrise Dataran Tinggi Dieng",
    "category": "Pegunungan",
    "region": "Jawa",
    "location": "Basecamp Patak Banteng, Dieng",
    "city": "Wonosobo",
    "province": "Jawa Tengah",
    "difficulty": "Sedang",
    "bestTime": "05:00 - 07:00 WIB (Sunrise 5 puncak gunung Jawa)",
    "activities": [
      "Cocok Sunrise",
      "Cocok Camp",
      "Trekking"
    ],
    "tips": [
      "Ramah pendaki pemula (estimasi naik 2,5 - 3 jam via Patak Banteng)"
    ],
    "etiquette": [
      "Dilarang memetik bunga daisy liar di bukit puncak Prau"
    ],
    "mapCoords": {
      "lat": -7.1872,
      "lng": 109.9225,
      "xPercent": 39,
      "yPercent": 58
    },
    "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/ff/Pagi_Hari_Di_Gunung_Prau.jpg/960px-Pagi_Hari_Di_Gunung_Prau.jpg",
    "gallery": [
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/ff/Pagi_Hari_Di_Gunung_Prau.jpg/960px-Pagi_Hari_Di_Gunung_Prau.jpg"
    ],
    "likesCount": 780,
    "reviewsCount": 124,
    "rating": 4.95,
    "contributor": {
      "date": "21 Juni 2026",
      "name": "Dimas Setiawan",
      "badge": "Landscape Hunter",
      "avatar": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80"
    },
    "description": "Puncak 2.590 mdpl dengan padang camping luas dan panorama langsung Gunung Sindoro, Sumbing, Merbabu, dan Merapi.",
    "reviews": [],
    "ticketPrice": 25000,
    "ticketPriceLabel": "Rp 25.000 – Rp 35.000 / orang",
    "ticketPriceNote": "Tarif registrasi pendakian/SIMAKSI Gunung Prau via Basecamp Patak Banteng sekitar Rp 25.000–Rp 35.000/orang. Parkir motor ~Rp 10.000/malam, mobil ~Rp 20.000/malam.",
    "ticketPurchaseMethod": "Registrasi Langsung di Basecamp Patak Banteng",
    "ticketPurchaseSteps": [
      "Datang langsung ke Basecamp Pendakian Gunung Prau via Patak Banteng, Dieng, Wonosobo.",
      "Serahkan identitas asli (KTP/SIM/Paspor) di meja registrasi dan isi formulir pendakian.",
      "Bayar biaya SIMAKSI/registrasi serta parkir secara tunai di loket basecamp.",
      "Ikuti briefing singkat dan pemeriksaan logistik (larangan tisu basah/sampah sekali pakai) sebelum mulai mendaki."
    ],
    "ticketOpenHours": "06:00 – 22:00 WIB (Basecamp)",
    "ticketBookingUrl": null
  },
  {
    "id": "gem-13",
    "name": "Bukit Pergasingan: Panorama Rinjani & Sembalun",
    "category": "Bukit",
    "region": "Bali & Lombok",
    "location": "Desa Sembalun Lawang",
    "city": "Lombok Timur",
    "province": "Nusa Tenggara Barat",
    "difficulty": "Sedang",
    "bestTime": "05:30 - 08:00 WITA (Sunrise & petak sawah Sembalun)",
    "activities": [
      "Cocok Sunrise",
      "Cocok Sunset",
      "Cocok Camp"
    ],
    "tips": [
      "Waktu pendakian sekitar 2-3 jam menuju punggungan camping"
    ],
    "etiquette": [
      "Pastikan api kompor portable benar-benar padam agar rumput savana aman"
    ],
    "mapCoords": {
      "lat": -8.3536,
      "lng": 116.5356,
      "xPercent": 55,
      "yPercent": 65
    },
    "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/ba/Bukit_Pergasingan_Sembalun.jpg/960px-Bukit_Pergasingan_Sembalun.jpg",
    "gallery": [
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/ba/Bukit_Pergasingan_Sembalun.jpg/960px-Bukit_Pergasingan_Sembalun.jpg"
    ],
    "likesCount": 564,
    "reviewsCount": 73,
    "rating": 4.92,
    "contributor": {
      "date": "24 Juni 2026",
      "name": "Nanda Putri",
      "badge": "Heritage Seeker",
      "avatar": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80"
    },
    "description": "Bukit 1.700 mdpl favorit camping untuk memandang gagahnya Gunung Rinjani dan hamparan petak sawah Sembalun.",
    "reviews": [],
    "ticketPrice": 15000,
    "ticketPriceLabel": "Rp 10.000 – Rp 25.000 / orang",
    "ticketPriceNote": "Tiket retribusi pendakian Bukit Pergasingan berkisar Rp 10.000–Rp 25.000/orang (tergantung aktivitas tektok atau camping). Parkir kendaraan Rp 5.000–Rp 10.000.",
    "ticketPurchaseMethod": "Pos Registrasi Kaki Bukit (On the Spot)",
    "ticketPurchaseSteps": [
      "Datang langsung ke pos pendaftaran di kaki Bukit Pergasingan, Desa Sembalun Lawang.",
      "Lapor rencana kunjungan (day hike atau camping) dan catat data diri pada buku registrasi.",
      "Bayar tiket retribusi masuk dan parkir secara tunai di pos sebelum memulai pendakian."
    ],
    "ticketOpenHours": "05:00 – 18:00 WITA",
    "ticketBookingUrl": null
  },
  {
    "id": "gem-14",
    "name": "Lembah Harau: Tebing Granit & Sawah Hijau",
    "category": "Hutan & Lembah",
    "region": "Sumatera",
    "location": "Kecamatan Harau",
    "city": "Lima Puluh Kota",
    "province": "Sumatera Barat",
    "difficulty": "Mudah",
    "bestTime": "07:00 - 10:30 WIB (Kabut tipis menyelimuti tebing granit)",
    "activities": [
      "Cocok Camp",
      "Fotografi",
      "Ramah Keluarga"
    ],
    "tips": [
      "Sewa sepeda untuk menyusuri jalan persawahan di kaki tebing"
    ],
    "etiquette": [
      "Hargai lahan sawah dan kebun warga lokal saat berfoto"
    ],
    "mapCoords": {
      "lat": -0.1056,
      "lng": 100.6656,
      "xPercent": 19,
      "yPercent": 42
    },
    "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b0/Harau_Valley.jpg/960px-Harau_Valley.jpg",
    "gallery": [
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b0/Harau_Valley.jpg/960px-Harau_Valley.jpg"
    ],
    "likesCount": 640,
    "reviewsCount": 89,
    "rating": 4.91,
    "contributor": {
      "date": "25 Juni 2026",
      "name": "Fajar Minang",
      "badge": "Sumatera Trail Scout",
      "avatar": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80"
    },
    "description": "Lembah subur yang dikelilingi dinding tebing granit setinggi 100-200 meter, air terjun alami, dan sawah hijau khas Ranah Minang.",
    "reviews": [],
    "ticketPrice": 0,
    "ticketPriceLabel": "Gratis (Kawasan Alam)",
    "ticketPriceNote": "Masuk ke kawasan lembah alam utama Harau gratis (parkir Rp 2.000–Rp 5.000). Jika masuk ke wahana rekreasi buatan di dalam lembah (mis. Harau Dream Park), tiket terpisah Rp 20.000–Rp 40.000.",
    "ticketPurchaseMethod": "Gratis / Loket Wahana On the Spot (Tunai)",
    "ticketPurchaseSteps": [
      "Datang langsung ke kawasan Lembah Harau, Lima Puluh Kota tanpa perlu reservasi online.",
      "Untuk menikmati lembah, sawah, dan tebing granit utama tidak dipungut tiket masuk (cukup bayar parkir).",
      "Jika ingin mengunjungi spot wahana buatan di dalam lembah, beli tiket langsung di loket masing-masing wahana secara tunai."
    ],
    "ticketOpenHours": "07:00 – 18:00 WIB",
    "ticketBookingUrl": null
  },
  {
    "id": "gem-18",
    "name": "Desa Adat Wae Rebo: Negeri di Atas Awan",
    "category": "Kampung Adat",
    "region": "Nusa Tenggara",
    "location": "Satar Lenda, Satar Mese Barat",
    "city": "Manggarai",
    "province": "Nusa Tenggara Timur",
    "difficulty": "Menantang",
    "bestTime": "06:00 - 08:30 WITA (Kabut melingkari rumah Mbaru Niang)",
    "activities": [
      "Cocok Sunrise",
      "Wisata Budaya",
      "Trekking"
    ],
    "tips": [
      "Trekking sekitar 3 jam dari Desa Denge; disarankan menginap semalam"
    ],
    "etiquette": [
      "Wajib mengikuti upacara penyambutan Waelu'u sebelum memotret area desa"
    ],
    "mapCoords": {
      "lat": -8.7689,
      "lng": 120.2839,
      "xPercent": 63,
      "yPercent": 67
    },
    "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d5/Wae_Rebo_di_Pagi_Hari.jpg/960px-Wae_Rebo_di_Pagi_Hari.jpg",
    "gallery": [
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d5/Wae_Rebo_di_Pagi_Hari.jpg/960px-Wae_Rebo_di_Pagi_Hari.jpg"
    ],
    "likesCount": 756,
    "reviewsCount": 103,
    "rating": 4.95,
    "contributor": {
      "date": "29 Juni 2026",
      "name": "Rian Nusantara",
      "badge": "Penjelajah Nusantara",
      "avatar": "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80"
    },
    "description": "Desa adat kuno di ketinggian 1.200 mdpl dengan tujuh rumah kerucut ikonik Mbaru Niang yang dikelilingi pegunungan hijau Flores.",
    "reviews": [],
    "ticketPrice": 200000,
    "ticketPriceLabel": "Rp 200.000 (Day Visit) / Rp 325.000+ (Menginap)",
    "ticketPriceNote": "Kontribusi adat resmi di pos Desa Denge/Wae Rebo: kunjungan harian (tanpa menginap) Rp 200.000–Rp 250.000/orang; menginap di Mbaru Niang Rp 325.000–Rp 500.000/orang/malam (termasuk ritual Waelu & makan).",
    "ticketPurchaseMethod": "Pos Pendaftaran Desa Denge / Lembaga Adat Wae Rebo",
    "ticketPurchaseSteps": [
      "Datang ke pos pendaftaran/basecamp Desa Denge sebelum memulai pendakian ke Wae Rebo.",
      "Lapor jumlah pengunjung (day visit atau menginap) dan koordinasikan pemandu lokal dari pos Denge.",
      "Setibanya di gerbang kampung Wae Rebo, bunyikan kentongan dan ikuti ritual penyambutan adat Waelu bersama tetua adat.",
      "Bayarkan kontribusi adat/paket menginap secara tunai sesuai ketentuan resmi pengelola adat setempat."
    ],
    "ticketOpenHours": "07:00 – 15:00 WITA (Start trekking Denge)",
    "ticketBookingUrl": null
  },
  {
    "id": "gem-25",
    "name": "Gunung Latimojong: Puncak Rante Mario",
    "category": "Pegunungan",
    "region": "Sulawesi",
    "location": "Desa Karangan, Baraka",
    "city": "Enrekang",
    "province": "Sulawesi Selatan",
    "difficulty": "Menantang",
    "bestTime": "05:30 - 07:30 WITA (Sunrise tertinggi di Sulawesi)",
    "activities": [
      "Cocok Sunrise",
      "Cocok Camp",
      "Trekking"
    ],
    "tips": [
      "Bawa jas hujan dan jaket windproof untuk bermalam di Pos 5 atau Pos 7"
    ],
    "etiquette": [
      "Jaga kelestarian flora endemik pegunungan Sulawesi"
    ],
    "mapCoords": {
      "lat": -3.3853,
      "lng": 120.0242,
      "xPercent": 66,
      "yPercent": 49
    },
    "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/05/Misty_Morning_Mount_Latimojong.jpg/960px-Misty_Morning_Mount_Latimojong.jpg",
    "gallery": [
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/05/Misty_Morning_Mount_Latimojong.jpg/960px-Misty_Morning_Mount_Latimojong.jpg"
    ],
    "likesCount": 530,
    "reviewsCount": 68,
    "rating": 4.92,
    "contributor": {
      "date": "6 Juli 2026",
      "name": "Grace Tandililing",
      "badge": "Sulawesi Explorer",
      "avatar": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80"
    },
    "description": "Atap Pulau Sulawesi setinggi 3.478 mdpl (Seven Summits Indonesia) dengan hutan lumut mistis dan aliran sungai gunung yang jernih.",
    "reviews": [],
    "ticketPrice": 15000,
    "ticketPriceLabel": "Rp 15.000 – Rp 35.000 / orang (SIMAKSI)",
    "ticketPriceNote": "Biaya registrasi/SIMAKSI mandiri di Basecamp Dusun Karangan berkisar Rp 15.000–Rp 35.000/orang. Transportasi 4x4/ojek dari Baraka ke Dusun Karangan serta pemandu lokal dibayar terpisah.",
    "ticketPurchaseMethod": "Pos Perizinan Basecamp Dusun Karangan (On the Spot)",
    "ticketPurchaseSteps": [
      "Menuju Basecamp Pendakian Gunung Latimojong di Dusun Karangan, Kecamatan Baraka, Enrekang.",
      "Serahkan KTP/identitas diri dan daftarkan seluruh anggota tim pada pos perizinan basecamp.",
      "Bayar biaya registrasi/SIMAKSI secara tunai dan laporkan rencana jadwal turun kepada petugas pos."
    ],
    "ticketOpenHours": "06:00 – 18:00 WITA",
    "ticketBookingUrl": null
  },
  {
    "id": "gem-5",
    "name": "Lembah Ollon: Savana Pegunungan Toraja",
    "category": "Hutan & Lembah",
    "region": "Sulawesi",
    "location": "Kecamatan Bonggakaradeng",
    "city": "Tana Toraja",
    "province": "Sulawesi Selatan",
    "difficulty": "Menantang",
    "bestTime": "06:00 - 10:00 WITA (Kabut savana & Sunrise)",
    "activities": [
      "Cocok Camp",
      "Cocok Sunrise",
      "Fotografi"
    ],
    "tips": [
      "Gunakan kendaraan 4WD atau motor trail karena medan berbatu",
      "Bawa tenda untuk bermalam dan melihat langit bintang Milky Way"
    ],
    "etiquette": [
      "Tidak mengganggu kawanan kuda liar dan kerbau yang merumput"
    ],
    "mapCoords": {
      "lat": -3.1234,
      "lng": 119.8211,
      "xPercent": 65,
      "yPercent": 46
    },
    "image": "https://upload.wikimedia.org/wikipedia/commons/0/09/Bukit_Ollon_Teletubis.jpg",
    "gallery": [
      "https://upload.wikimedia.org/wikipedia/commons/0/09/Bukit_Ollon_Teletubis.jpg"
    ],
    "likesCount": 715,
    "reviewsCount": 92,
    "rating": 4.96,
    "contributor": {
      "date": "5 Juni 2026",
      "name": "Grace Tandililing",
      "badge": "Toraja Explorer",
      "avatar": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80"
    },
    "description": "Hamparan bukit savana hijau bergelombang yang dibelah aliran sungai jernih dengan latar puncak pegunungan Toraja.",
    "reviews": [],
    "ticketPrice": 5000,
    "ticketPriceLabel": "Rp 5.000 / orang",
    "ticketPriceNote": "Retribusi kebersihan/masuk lokal sekitar Rp 5.000/orang. Jika tidak membawa kendaraan 4WD/trail, tersedia sewa ojek lokal dari titik parkir luar.",
    "ticketPurchaseMethod": "Pos Retribusi Warga Lokal (Tunai)",
    "ticketPurchaseSteps": [
      "Datang langsung ke pos penjagaan masuk kawasan Lembah Ollon di Kecamatan Bonggakaradeng.",
      "Bayar retribusi lokal secara tunai di pos warga setempat.",
      "Siapkan uang tunai tambahan jika menggunakan jasa ojek lokal menuju lembah."
    ],
    "ticketOpenHours": "06:00 – 18:00 WITA",
    "ticketBookingUrl": null
  },
  {
    "id": "gem-1",
    "name": "Air Terjun Tanggedu: Canyon Zamrud Sumba",
    "category": "Air Terjun",
    "region": "Nusa Tenggara",
    "location": "Desa Tanggedu, Kanatang",
    "city": "Sumba Timur",
    "province": "Nusa Tenggara Timur",
    "difficulty": "Menantang",
    "bestTime": "08:00 - 11:00 WITA (Air sangat jernih toska)",
    "activities": [
      "Berenang",
      "Trekking",
      "Fotografi"
    ],
    "tips": [
      "Gunakan sandal gunung anti-slip karena batu tebing licin",
      "Bawa kantong tahan air (dry bag) untuk gawai & kamera"
    ],
    "etiquette": [
      "Wajib didampingi pemandu desa setempat dan bawa pulang semua sampah"
    ],
    "mapCoords": {
      "lat": -9.5123,
      "lng": 120.0894,
      "xPercent": 62,
      "yPercent": 70
    },
    "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5c/Air_Terjun_Tanggedu%2C_Sumba_Timur.jpg/960px-Air_Terjun_Tanggedu%2C_Sumba_Timur.jpg",
    "gallery": [
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5c/Air_Terjun_Tanggedu%2C_Sumba_Timur.jpg/960px-Air_Terjun_Tanggedu%2C_Sumba_Timur.jpg"
    ],
    "likesCount": 528,
    "reviewsCount": 67,
    "rating": 4.93,
    "contributor": {
      "date": "12 Mei 2026",
      "name": "Rian Nusantara",
      "badge": "Penjelajah Sumba",
      "avatar": "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80"
    },
    "description": "Tersembunyi di balik perbukitan savana Sumba Timur, Air Terjun Tanggedu membelah formasi tebing kapur purba dengan kolam air zamrud toska.",
    "reviews": [
      {
        "id": "rev-1",
        "date": "2 minggu lalu",
        "user": "Alifia Zahra",
        "avatar": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&auto=format&fit=crop&q=80",
        "rating": 5,
        "comment": "Trek jalannya lumayan bikin ngos-ngosan sekitar 45 menit melewati savana, tapi begitu lihat airnya yang sebiru safir dan celah tebingnya, semua lelah langsung hilang seketika!"
      },
      {
        "id": "rev-2",
        "date": "1 bulan lalu",
        "user": "Bayu Pratama",
        "avatar": "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=200&auto=format&fit=crop&q=80",
        "rating": 5,
        "comment": "Pemandu lokal dari desa Tanggedu sangat ramah dan sigap menolong saat menuruni tebing batu. Pengalaman tak terlupakan di Sumba!"
      }
    ],
    "ticketPrice": 10000,
    "ticketPriceLabel": "Rp 5.000 – Rp 10.000 / orang",
    "ticketPriceNote": "Retribusi masuk warga lokal sekitar Rp 5.000–Rp 10.000/orang. Parkir motor/mobil dan jasa pemandu pemuda desa dibayar terpisah.",
    "ticketPurchaseMethod": "Loket / Pos Retribusi di Lokasi (Tunai)",
    "ticketPurchaseSteps": [
      "Datang langsung ke area parkir/pos penjagaan warga di Desa Tanggedu, Kanatang.",
      "Bayar retribusi masuk dan parkir secara tunai kepada petugas pos setempat.",
      "Koordinasikan pendampingan pemandu lokal desa di pos sebelum mulai berjalan menuju air terjun."
    ],
    "ticketOpenHours": "07:00 – 17:00 WITA",
    "ticketBookingUrl": null
  }
];

export const SEED_ARTISAN_PRODUCTS: ArtisanProduct[] = [
  {
    "id": "prod-1",
    "name": "Kain Tenun Ikat Pewarna Alami Motif Kuda Sumba",
    "category": "Wastra & Batik",
    "price": 850000,
    "originalPrice": 1050000,
    "rating": 4.97,
    "salesCount": 48,
    "stock": 5,
    "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c7/Tenun_Ikat_Sumba.jpg/960px-Tenun_Ikat_Sumba.jpg",
    "images": [
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c7/Tenun_Ikat_Sumba.jpg/960px-Tenun_Ikat_Sumba.jpg"
    ],
    "artisan": {
      "id": "art-1",
      "city": "Sumba Timur",
      "name": "Mama Maria Kahi",
      "craft": "Master Tenun Tradisi Sumba",
      "quote": "\"Setiap helai benang mengikat kisah bumi dan kehormatan para leluhur.\"",
      "story": "Menenun bukan sekadar pekerjaan merangkai benang, melainkan doa yang dipanjatkan bagi para leluhur Marapu. Membutuhkan waktu 4 hingga 6 bulan untuk menghasilkan satu lembar kain tenun dengan pewarna akar mengkudu dan daun nila murni.",
      "avatar": "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&auto=format&fit=crop&q=80",
      "village": "Kampung Raja Prailiu",
      "province": "Nusa Tenggara Timur",
      "verified": true,
      "bannerImage": "https://images.unsplash.com/photo-1606744824163-985d376605aa?w=800&auto=format&fit=crop&q=80",
      "yearsExperience": 32
    },
    "philosophy": "Motif Kuda (Njara) melambangkan kejantanan, kepemimpinan, dan kebebasan jiwa ksatria Sumba. Pewarnaan merah kecokelatan didapatkan dari rebusan akar mengkudu yang diawetkan bersama minyak kemiri alami.",
    "materials": [
      "100% Benang Katun Pintal Tangan",
      "Pewarna Akar Mengkudu (Kombu)",
      "Pewarna Daun Nila (Wora)",
      "Minyak Kemiri"
    ],
    "dimensions": "220 cm x 95 cm",
    "weight": "650 gram"
  },
  {
    "id": "prod-2",
    "name": "Teko Gerabah Terakota Bakar Sekam Kasongan",
    "category": "Gerabah & Keramik",
    "price": 165000,
    "rating": 4.89,
    "salesCount": 132,
    "stock": 14,
    "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fd/Gerabah_dari_Kasongan.jpg/960px-Gerabah_dari_Kasongan.jpg",
    "images": [
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fd/Gerabah_dari_Kasongan.jpg/960px-Gerabah_dari_Kasongan.jpg"
    ],
    "artisan": {
      "id": "art-2",
      "city": "Bantul",
      "name": "Mas Joko Susilo",
      "craft": "Pematung Tanah Liat Studio Kasongan",
      "quote": "\"Tanah liat mengajarkan kerendahan hati: dari lumpur menjadi bejana kehidupan.\"",
      "story": "Melanjutkan studio gerabah keluarga yang berdiri sejak 1978. Joko menggabungkan teknik putar manual tanah lempung sungai Opak dengan teknik pembakaran asap sekam padi untuk menghasilkan rona kehitaman alami yang rustic.",
      "avatar": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80",
      "village": "Desa Wisata Kasongan",
      "province": "D.I. Yogyakarta",
      "verified": true,
      "bannerImage": "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?w=800&auto=format&fit=crop&q=80",
      "yearsExperience": 18
    },
    "philosophy": "Bentuk teko yang membulat melambangkan kehangatan rahim pertiwi dan kelimpahan rezeki. Hasil seduhan teh poci menggunakan teko tanah liat terbukti mengeluarkan aroma tanah alami yang menenangkan.",
    "materials": [
      "Tanah Lempung Endapan Bantul",
      "Pasir Halus Silika",
      "Abu Sekam Padi Alami"
    ],
    "dimensions": "Tinggi 18 cm, Diameter 14 cm, Kapasitas 850 ml",
    "weight": "900 gram"
  },
  {
    "id": "prod-3",
    "name": "Tas Ransel Etnik Anjat Anyaman Rotan Dayak Kenyah",
    "category": "Anyaman Bambu",
    "price": 340000,
    "originalPrice": 420000,
    "rating": 4.92,
    "salesCount": 75,
    "stock": 8,
    "image": "https://upload.wikimedia.org/wikipedia/commons/8/89/COLLECTIE_TROPENMUSEUM_Gevlochten_draagmand_TMnr_5181-9.jpg",
    "images": [
      "https://upload.wikimedia.org/wikipedia/commons/8/89/COLLECTIE_TROPENMUSEUM_Gevlochten_draagmand_TMnr_5181-9.jpg"
    ],
    "artisan": {
      "id": "art-3",
      "city": "Kutai Barat",
      "name": "Ibu Liling Bua",
      "craft": "Penganyam Rotan Hutan Dayak",
      "quote": "\"Menjaga hutan adalah menjaga jemari kami tetap menganyam.\"",
      "story": "Bahan rotan diambil langsung dari pedalaman hutan Kalimantan secara berkelanjutan. Dianyam dengan ketelitian tinggi dan tali penopang dari serat kulit kayu kapur.",
      "avatar": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80",
      "village": "Desa Pampang",
      "province": "Kalimantan Timur",
      "verified": true,
      "bannerImage": "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=800&auto=format&fit=crop&q=80",
      "yearsExperience": 24
    },
    "philosophy": "Anyaman Anjat adalah tas sakral masyarakat Dayak yang digunakan dalam penjelajahan hutan. Sangat ringan namun memiliki daya tahan puluhan tahun terhadap cuaca tropis.",
    "materials": [
      "Rotan Sego Pilihan",
      "Pewarna Daun Kalawit Hitam",
      "Tali Kulit Kayu"
    ],
    "dimensions": "Tinggi 36 cm, Diameter 22 cm",
    "weight": "380 gram"
  },
  {
    "id": "prod-4",
    "name": "Patung Garudeya Kayu Cendana Wangi Bali",
    "category": "Ukiran Kayu",
    "price": 680000,
    "rating": 4.98,
    "salesCount": 29,
    "stock": 4,
    "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/51/Garuda_statue_near_Sanur_Beach%2C_Bali.jpg/960px-Garuda_statue_near_Sanur_Beach%2C_Bali.jpg",
    "images": [
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/51/Garuda_statue_near_Sanur_Beach%2C_Bali.jpg/960px-Garuda_statue_near_Sanur_Beach%2C_Bali.jpg"
    ],
    "artisan": {
      "id": "art-4",
      "city": "Gianyar",
      "name": "I Nyoman Sujana",
      "craft": "Pematung Legendaris Desa Mas",
      "quote": "\"Kayu cendana menyimpan wewangian surga yang hidup selamanya.\"",
      "story": "Keluarga Sujana telah mengukir kayu di Ubud selama 4 dekade. Mengkhususkan diri pada figur mitologi pewayangan dengan detail bulu dan anatomi yang sangat presisi.",
      "avatar": "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&auto=format&fit=crop&q=80",
      "village": "Desa Mas, Ubud",
      "province": "Bali",
      "verified": true,
      "bannerImage": "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=800&auto=format&fit=crop&q=80",
      "yearsExperience": 28
    },
    "philosophy": "Garuda melambangkan kesetiaan tanpa batas dan pengorbanan demi membebaskan sang ibu dari perbudakan. Membawa energi perlindungan dan keteguhan hati bagi pemiliknya.",
    "materials": [
      "Kayu Cendana Wangi Asli NTT",
      "Lilin Lebah Alami (Beeswax Polish)"
    ],
    "dimensions": "Tinggi 24 cm, Lebar 16 cm",
    "weight": "520 gram"
  },
  {
    "id": "prod-5",
    "name": "Selendang Sutra Batik Tulis Motif Parang Barong",
    "category": "Wastra & Batik",
    "price": 495000,
    "rating": 4.91,
    "salesCount": 62,
    "stock": 7,
    "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f5/Batik_pedalaman_-_parang_klithik.JPG/960px-Batik_pedalaman_-_parang_klithik.JPG",
    "images": [
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f5/Batik_pedalaman_-_parang_klithik.JPG/960px-Batik_pedalaman_-_parang_klithik.JPG"
    ],
    "artisan": {
      "id": "art-5",
      "city": "Surakarta",
      "name": "Sanggar Danar Arum",
      "craft": "Kolektif Pembatik Tulis Keraton Solo",
      "quote": "\"Garis miring parang adalah ombak yang pantang menyerah menghantam karang.\"",
      "story": "Kolektif 15 ibu pembatik Laweyan yang melestarikan pakem motif keraton klasik dengan sentuhan kain sutra crepe modern yang jatuh anggun.",
      "avatar": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
      "village": "Kampung Batik Laweyan",
      "province": "Jawa Tengah",
      "verified": true,
      "bannerImage": "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&auto=format&fit=crop&q=80",
      "yearsExperience": 20
    },
    "philosophy": "Parang Barong adalah motif sakral lambang ketajaman budi pekerti, kewibawaan, dan kepemimpinan yang adil luhur.",
    "materials": [
      "100% Kain Sutra Crepe Halus",
      "Malam Tawon Madu",
      "Pewarna Tumbuhan Sogan"
    ],
    "dimensions": "200 cm x 60 cm",
    "weight": "180 gram"
  },
  {
    "id": "prod-6",
    "name": "Cangkir Keramik Glasir Abu Vulkanik Merapi",
    "category": "Gerabah & Keramik",
    "price": 125000,
    "rating": 4.88,
    "salesCount": 189,
    "stock": 22,
    "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ad/Ru%C4%8Dno_izra%C4%91ene_kerami%C4%8De_%C5%A1olje_i_tanjiri.jpg/960px-Ru%C4%8Dno_izra%C4%91ene_kerami%C4%8De_%C5%A1olje_i_tanjiri.jpg",
    "images": [
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ad/Ru%C4%8Dno_izra%C4%91ene_kerami%C4%8De_%C5%A1olje_i_tanjiri.jpg/960px-Ru%C4%8Dno_izra%C4%91ene_kerami%C4%8De_%C5%A1olje_i_tanjiri.jpg"
    ],
    "artisan": {
      "id": "art-6",
      "city": "Sleman",
      "name": "Studio Arga Merapi",
      "craft": "Pengrajin Keramik Alam Lereng Merapi",
      "quote": "\"Dari panas magma Merapi terlahir cangkir kopi yang meneduhkan pagi.\"",
      "story": "Mengolah berkah endapan abu vulkanik erupsi Gunung Merapi menjadi formula glasir keramik unik bersuhu 1250 derajat Celcius dengan tekstur rintik alami.",
      "avatar": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80",
      "village": "Pakem, Sleman",
      "province": "D.I. Yogyakarta",
      "verified": true,
      "bannerImage": "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=800&auto=format&fit=crop&q=80",
      "yearsExperience": 12
    },
    "philosophy": "Menghadirkan harmoni kekuatan gunung api dan ketenangan ritual minum kopi pagi. Setiap cangkir memiliki gradasi warna unik yang tidak pernah identik.",
    "materials": [
      "Tanah Lempung Stoneware Food-Grade",
      "Glasir Alami Campuran Abu Vulkanik Merapi"
    ],
    "dimensions": "Tinggi 8.5 cm, Diameter 8 cm, Kapasitas 260 ml",
    "weight": "280 gram"
  },
  {
    "id": "prod-7",
    "name": "Selendang Batik Tulis Sogan Giriloyo",
    "category": "Wastra & Batik",
    "price": 275000,
    "originalPrice": 320000,
    "rating": 4.95,
    "salesCount": 64,
    "stock": 12,
    "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/53/Batik_clothes_hung_to_dry%2C_Kauman%2C_Surakarta.jpg/960px-Batik_clothes_hung_to_dry%2C_Kauman%2C_Surakarta.jpg",
    "images": [
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/53/Batik_clothes_hung_to_dry%2C_Kauman%2C_Surakarta.jpg/960px-Batik_clothes_hung_to_dry%2C_Kauman%2C_Surakarta.jpg"
    ],
    "artisan": {
      "id": "art-7",
      "city": "Bantul",
      "name": "Ibu Siti Mulyani",
      "craft": "Pembatik Tulis Giriloyo",
      "quote": "Setiap goresan canting adalah doa kesabaran.",
      "story": "Pewaris generasi ke-3 pembatik keraton Imogiri yang melestarikan pewarna alami.",
      "avatar": "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&auto=format&fit=crop&q=80",
      "village": "Desa Wisata Giriloyo",
      "province": "D.I. Yogyakarta",
      "verified": true,
      "bannerImage": "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=800&auto=format&fit=crop&q=80",
      "yearsExperience": 25
    },
    "philosophy": "Batik tulis sogan melambangkan kesederhanaan, keteduhan jiwa, dan keluhuran budi khas keraton Yogyakarta.",
    "materials": [
      "Kain Mori Primissima",
      "Lilin Malam Alami",
      "Pewarna Kulit Kayu Mahoni & Tingi"
    ],
    "dimensions": "200 cm x 55 cm",
    "weight": "260 gram"
  },
  {
    "id": "prod-8",
    "name": "Kain Tenun Endek & Udeng Khas Pecatu",
    "category": "Wastra & Batik",
    "price": 310000,
    "originalPrice": 360000,
    "rating": 4.92,
    "salesCount": 51,
    "stock": 9,
    "image": "https://upload.wikimedia.org/wikipedia/commons/9/9c/Balinese_endek_selendand%2C_Silk_Ikat_of_the_warp._Collection_of_Balique_Arts_of_Indonesia..jpg",
    "images": [
      "https://upload.wikimedia.org/wikipedia/commons/9/9c/Balinese_endek_selendand%2C_Silk_Ikat_of_the_warp._Collection_of_Balique_Arts_of_Indonesia..jpg"
    ],
    "artisan": {
      "id": "art-8",
      "city": "Badung",
      "name": "Ibu Ni Luh Sari",
      "craft": "Penenun Endek Pecatu",
      "quote": "Keindahan tenun lahir dari ketenangan hati.",
      "story": "Menenun kain endek secara tradisional dengan alat tenun bukan mesin (ATBM) di kawasan Uluwatu.",
      "avatar": "https://images.unsplash.com/photo-1580489944861-546523032283?w=200&auto=format&fit=crop&q=80",
      "village": "Desa Adat Pecatu",
      "province": "Bali",
      "verified": true,
      "bannerImage": "https://images.unsplash.com/photo-1606744824163-985d376605aa?w=800&auto=format&fit=crop&q=80",
      "yearsExperience": 18
    },
    "philosophy": "Motif geometris endek mencerminkan keharmonisan Tri Hita Karana masyarakat adat Bali.",
    "materials": [
      "Benang Katun Bali",
      "Pewarna Alami Tradisional"
    ],
    "dimensions": "210 cm x 105 cm",
    "weight": "420 gram"
  },
  {
    "id": "prod-9",
    "name": "Selendang Tenun Songket Pandai Sikek",
    "category": "Wastra & Batik",
    "price": 390000,
    "originalPrice": 450000,
    "rating": 4.96,
    "salesCount": 39,
    "stock": 7,
    "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/05/Tenun_Pandai_Sikek.jpg/960px-Tenun_Pandai_Sikek.jpg",
    "images": [
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/05/Tenun_Pandai_Sikek.jpg/960px-Tenun_Pandai_Sikek.jpg"
    ],
    "artisan": {
      "id": "art-9",
      "city": "Payakumbuh",
      "name": "Uni Ratna Dewi",
      "craft": "Master Songket Minang",
      "quote": "Alam takambang jadi guru, tenun menjadi kisahnya.",
      "story": "Kelompok tenun perempuan Minangkabau yang menjaga motif warisan Luhak Limopuluah.",
      "avatar": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80",
      "village": "Nagari Koto Nan Ampek",
      "province": "Sumatera Barat",
      "verified": true,
      "bannerImage": "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&auto=format&fit=crop&q=80",
      "yearsExperience": 22
    },
    "philosophy": "Motif pucuk rabuang (tunas bambu) melambangkan kegunaan dan kebermanfaatan sepanjang hidup.",
    "materials": [
      "Benang Katun Halus",
      "Benang Makau Emas"
    ],
    "dimensions": "195 cm x 50 cm",
    "weight": "310 gram"
  },
  {
    "id": "prod-10",
    "name": "Tas & Tudung Saji Anyaman Pandan Harau",
    "category": "Anyaman Bambu",
    "price": 145000,
    "originalPrice": 175000,
    "rating": 4.89,
    "salesCount": 72,
    "stock": 18,
    "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8d/Collectie_Wereldmuseum%2C_TM-1374-23%2C_Tas%2C_%27Tas_met_hengsel_voor_het_bewaren_van_tabak%2C_gevlochten_van_repen_pandanblad%27%2C_voor_1940.jpg/960px-Collectie_Wereldmuseum%2C_TM-1374-23%2C_Tas%2C_%27Tas_met_hengsel_voor_het_bewaren_van_tabak%2C_gevlochten_van_repen_pandanblad%27%2C_voor_1940.jpg",
    "images": [
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8d/Collectie_Wereldmuseum%2C_TM-1374-23%2C_Tas%2C_%27Tas_met_hengsel_voor_het_bewaren_van_tabak%2C_gevlochten_van_repen_pandanblad%27%2C_voor_1940.jpg/960px-Collectie_Wereldmuseum%2C_TM-1374-23%2C_Tas%2C_%27Tas_met_hengsel_voor_het_bewaren_van_tabak%2C_gevlochten_van_repen_pandanblad%27%2C_voor_1940.jpg"
    ],
    "artisan": {
      "id": "art-10",
      "city": "Payakumbuh",
      "name": "Uni Rahma",
      "craft": "Perajin Anyaman Pandan",
      "quote": "Dari alam Harau kembali memperindah keseharian.",
      "story": "Mengolah pandan lokal di kaki tebing karst Harau menjadi kriya fungsional ramah lingkungan.",
      "avatar": "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&auto=format&fit=crop&q=80",
      "village": "Lembah Harau",
      "province": "Sumatera Barat",
      "verified": true,
      "bannerImage": "https://images.unsplash.com/photo-1590402494682-cd3fb53b1f70?w=800&auto=format&fit=crop&q=80",
      "yearsExperience": 15
    },
    "philosophy": "Anyaman rapat melambangkan persatuan dan gotong royong masyarakat nagari.",
    "materials": [
      "Daun Pandan Duri Kering",
      "Pewarna Alami Gambir & Kunyit"
    ],
    "dimensions": "34 cm x 26 cm x 12 cm",
    "weight": "320 gram"
  },
  {
    "id": "prod-11",
    "name": "Topi Ti'i Langga & Tas Anyaman Lontar Rote",
    "category": "Anyaman Bambu",
    "price": 195000,
    "originalPrice": 230000,
    "rating": 4.91,
    "salesCount": 44,
    "stock": 14,
    "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/30/Tii_Langga.jpg/960px-Tii_Langga.jpg",
    "images": [
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/30/Tii_Langga.jpg/960px-Tii_Langga.jpg"
    ],
    "artisan": {
      "id": "art-11",
      "city": "Rote Ndao",
      "name": "Mama Yustina Ndolu",
      "craft": "Perajin Lontar Desa Ba'a",
      "quote": "Pohon lontar adalah pohon kehidupan orang Rote.",
      "story": "Ketua kelompok perempuan perajin anyaman lontar Pulau Rote sejak 2005.",
      "avatar": "https://images.unsplash.com/photo-1580489944861-546523032283?w=200&auto=format&fit=crop&q=80",
      "village": "Desa Ba'a",
      "province": "Nusa Tenggara Timur",
      "verified": true,
      "bannerImage": "https://images.unsplash.com/photo-1590402494682-cd3fb53b1f70?w=800&auto=format&fit=crop&q=80",
      "yearsExperience": 21
    },
    "philosophy": "Cula pada topi Ti'i Langga melambangkan kewibawaan, keteguhan, dan kebanggaan masyarakat Rote Ndao.",
    "materials": [
      "100% Daun Lontar Muda Kering",
      "Serat Tali Alami"
    ],
    "dimensions": "Diameter 38 cm",
    "weight": "280 gram"
  },
  {
    "id": "prod-12",
    "name": "Miniatur Stupa Batu Andesit Borobudur",
    "category": "Ukiran Kayu",
    "price": 215000,
    "originalPrice": 260000,
    "rating": 4.93,
    "salesCount": 58,
    "stock": 11,
    "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ae/Borobudur-Temple-Park_Indonesia_Stupas-of-Borobudur-04.jpg/960px-Borobudur-Temple-Park_Indonesia_Stupas-of-Borobudur-04.jpg",
    "images": [
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ae/Borobudur-Temple-Park_Indonesia_Stupas-of-Borobudur-04.jpg/960px-Borobudur-Temple-Park_Indonesia_Stupas-of-Borobudur-04.jpg"
    ],
    "artisan": {
      "id": "art-12",
      "city": "Magelang",
      "name": "Pak Slamet Pahat",
      "craft": "Pemahat Batu Borobudur",
      "quote": "Setiap ketukan pahat menghidupkan sejarah batu Merapi.",
      "story": "Meneruskan tradisi pahat batu andesit kawasan Borobudur secara turun-temurun.",
      "avatar": "https://images.unsplash.com/photo-1506794778802-2e11cbc0d312?w=200&auto=format&fit=crop&q=80",
      "village": "Desa Wanurejo",
      "province": "Jawa Tengah",
      "verified": true,
      "bannerImage": "https://images.unsplash.com/photo-1596402184320-417446d49264?w=800&auto=format&fit=crop&q=80",
      "yearsExperience": 28
    },
    "philosophy": "Stupa mencerminkan ketenangan batin dan warisan keagungan arsitektur Jawa kuno.",
    "materials": [
      "Batu Andesit Merapi Asli",
      "Finishing Halus Alami"
    ],
    "dimensions": "14 cm x 14 cm x 20 cm",
    "weight": "950 gram"
  }
];
