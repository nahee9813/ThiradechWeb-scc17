// config.js — การตั้งค่าเชื่อมต่อ Supabase (School's Data base)
const SUPABASE_URL = "https://vrvprexjwrwckyujmcph.supabase.co";
const SUPABASE_KEY = "sb_publishable_dX1ZkCwfQopO3qGTpaDNfQ_3GQZ_GD_";

// รายการธีมสภาพแวดล้อมในร้านค้า
const ENVIRONMENT_THEMES = [
  {
    id: "default",
    name: "อากาศจริงอัตโนมัติ",
    desc: "เปลี่ยนสีพื้นหลังตามสภาพอากาศจริงและกลางวัน/กลางคืน",
    icon: "🌤️",
    price: 0,
    preview: "linear-gradient(135deg, #0ea5e9, #2563eb)"
  },
  {
    id: "cc17",
    name: "ClickCamp 17 ราตรีทองคำ",
    desc: "โทนค่ายวิศวะคอมฯ มหิดล พร้อมเจ้านกแดง & ไข่ทองคำ",
    icon: "🥚",
    price: 0,
    preview: "linear-gradient(135deg, #3b1d6e, #f59e0b)"
  },
  {
    id: "rainforest",
    name: "ป่าฝน (Rainforest)",
    desc: "สีเขียวมรกตชุ่มฉ่ำ สดชื่นเหมือนอยู่ในป่าฝนเขตร้อน",
    icon: "🌧️",
    price: 30,
    preview: "linear-gradient(135deg, #065f46, #10b981)"
  },
  {
    id: "savanna",
    name: "สะวันนา (Savanna)",
    desc: "สีทองอมส้มอบอุ่น แบบทุ่งหญ้าสะวันนายามพระอาทิตย์ตก",
    icon: "🦁",
    price: 40,
    preview: "linear-gradient(135deg, #b45309, #fbbf24)"
  },
  {
    id: "amazon",
    name: "อเมซอน (Amazon)",
    desc: "สีเขียวเข้มลึกลับ ตัดด้วยฟ้าน้ำแม่น้ำอเมซอน",
    icon: "🦜",
    price: 50,
    preview: "linear-gradient(135deg, #064e3b, #0284c7)"
  },
  {
    id: "oak",
    name: "ป่าโอ๊ค (Oak Forest)",
    desc: "สีน้ำตาลอบอุ่นตัดเขียวใบไม้ ให้ฟีลธรรมชาติสบายตา",
    icon: "🌳",
    price: 60,
    preview: "linear-gradient(135deg, #3f6212, #78350f)"
  }
];
