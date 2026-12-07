# 🍅 pomodoro-dev-timer

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-2ea043?style=for-the-badge)

Dasturchilar uchun maxsus yaratilgan, hech qanday tashqi kutubxona yoki audio fayllarsiz ishlaydigan, **terminal uslubidagi** fokus (25/5/15) va unumdorlik veb-ilovasi.

---

## ✨ Asosiy imkoniyatlar

- **⏱️ Drift-Free Fokus Taymeri:** `Date.now()` vaqt belgilari asosida ishlaydi — brauzer tabini yashirib qo‘ysangiz yoki kompyuter kutish rejimiga o‘tsa ham taymer 1 soniyaga ham kechikmaydi.
- **🖥️ Gigant Zen Mode (`F` tugmasi):** Chalg‘ituvchi barcha panellarni yashirib, taymer raqamlarini monitor bo‘ylab gigant devor soati ko‘rinishiga keltiradi.
- **🎨 4 ta Dasturchi (IDE) Mavzusi:** Bir klik bilan rang sxemasini almashtirish va `LocalStorage` da saqlash:
  - *GitHub Dark* (standart)
  - *Dracula*
  - *Matrix*
  - *Monokai*
- **📊 Chuqur Statistika va Gamifikatsiya:**
  - **GitHub Contribution Heatmap:** Oxirgi 16 haftalik (112 kun) fokus faolligini 4 darajali yashil katakchalar ko‘rinishida aks ettiradi.
  - **7 Kunlik Ustunli Grafik:** Haftalik samaradorlik dinamikasi va hover tooltip ko‘rsatkichlari.
  - **Daily Streak (`🔥`):** Ketma-ket fokus qilingan kunlar hisoblagichi.
- **✅ Vazifalar va Git Commit Generator:**
  - Har bir vazifaga nechta `🍅` sessiya sarflanganini kuzatish.
  - Vazifa yonidagi `📋` tugmasi orqali tayyor conventional commit xabarini (`feat: vazifa nomi [50m focus]`) buferga nusxalash.
- **🌊 O‘rnatilgan Web Audio Sintezator:**
  - Tashqi MP3 fayllarsiz sintez qilingan yakuniy akkord signallari.
  - Diqqatni jamlash uchun o‘rnatilgan **Brown Noise** fon shovqini generatori.
- **💾 LocalStorage & JSON Backup:** Barcha ma’lumotlar brauzerda saqlanadi hamda `.json` fayl ko‘rinishida eksport/import qilinadi.
- **👁️ 20-20-20 Ko‘z Mashqi Eslatmasi:** Tanaffusga chiqqanda ko‘z va qomatni tiklash bo‘yicha avtomatik eslatma.

---

## ⌨️ Klaviatura Qisqa Tugmalari (Shortcuts)

Sichqonchaga tegmasdan ishlash uchun tezkor tugmalar:

| Tugma | Vazifasi |
| :--- | :--- |
| `Space` | Taymerni boshlash / Pauza qilish |
| `R` | Joriy taymerni qayta tiklash (Reset) |
| `F` | Gigant **Zen Mode** rejimini yoqish / o‘chirish |
| `Esc` | Zen Mode rejimidan chiqish |

---

## 📂 Loyiha Tuzilmasi

```text
pomodoro-dev-timer/
├── index.html      # Asosiy semantik tuzilma va modullar
├── style.css       # IDE temalar, Zen Mode, Heatmap va Responsive dizayn
├── app.js          # Drift-free taymer, Web Audio API va LocalStorage mantiqi
└── README.md       # Loyiha hujjati
