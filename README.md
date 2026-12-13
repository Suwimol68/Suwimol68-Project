# Data Mining — สมัครและเข้าสู่ระบบด้วยอีเมลบน Vercel

หน้า /#/login ใช้แบบฟอร์มเดิม ไม่มีผู้เยี่ยมชม การยืนยันบัญชีอาศัย Firebase Authentication ไม่ต้องสร้าง Firestore บัญชีทดลองและบัญชี ChatGPT จะไม่ถูกย้ายมา ผู้เรียนต้องสมัครบัญชีใหม่ ใช้รหัสใหม่ที่ไม่ซ้ำกับบริการอื่น

## 1. ตั้งค่าก่อนเผยแพร่
1. เข้า https://console.firebase.google.com/ สร้างโปรเจกต์สำหรับเว็บนี้ หรือใช้โปรเจกต์ Firebase ที่คุณดูแลสำหรับแอปนี้
2. ใน Authentication เลือก Get started หากยังไม่เคยเปิด จากนั้น Sign-in method → Email/Password เปิด Email/Password แล้ว Save ไม่จำเป็นต้องเปิด Email link
3. ใน Project settings → General → Your apps เพิ่มเว็บด้วยไอคอน </> แล้ว Register app หากยังไม่มีเว็บ ไม่ต้องเปิด Firebase Hosting ใช้ค่า apiKey ใน firebaseConfig ของเว็บนี้ อย่าใช้ไฟล์ service account
4. เปิด Vercel โปรเจกต์ data-mining-learning-seven → Settings → Environments → Production → Environment Variables → Project → Add Environment Variable เพิ่ม FIREBASE_API_KEY ให้ค่าเป็น apiKey ที่คัดลอกมา ไม่ใส่เครื่องหมายคำพูด บันทึกก่อน push ไม่ต้องใส่ไฟล์ .env ใน Git หากใช้ Preview ให้ตั้งค่าแยกด้วย
5. หากมีการจำกัด API key ให้รองรับ Identity Toolkit API จากเซิร์ฟเวอร์ Vercel ตรวจการตั้งค่าสิทธิ์และโควตาส่งอีเมลของ Firebase ก่อนเปิดให้ทั้งชั้นเรียน

## 2. อัปเดต GitHub ด้วยตัวเอง
สำรองงานที่แก้เอง แตก ZIP ลงในโฟลเดอร์ Data-Mining ที่มี .git เดิม วาง package.json และ vercel.json ระดับเดียวกัน ห้ามลบ .git
ใน CMD เข้าโฟลเดอร์ที่ถูกต้อง ตรวจว่า git rev-parse --show-toplevel ลงท้ายด้วย PROJECT/Data-Mining และ git remote -v ชี้ไป Suwimol68/Suwimol68-Project ถ้าไม่ตรงให้หยุด

git add -- README.md package.json vercel.json vite.config.ts scripts/build-worker.mjs scripts/vercel-server.mjs scripts/test-demo.mjs src/account/PasswordSignIn.tsx src/demo.ts src/main.tsx worker/index.ts worker/firebase.ts
git diff --cached --stat
git commit -m "Require verified email for lessons"
git push origin main

คำสั่งนี้สำหรับอัปเดตจาก Data-Mining-Git.zip เวอร์ชันทดลองเดิม ถ้ายังไม่เคยส่งเวอร์ชันทดลอง ให้เพิ่มไฟล์ชุดนี้ก่อน commit ด้วย
git add -- src/account/EmailSignIn.tsx src/account/LearningSession.tsx src/assessment/Assessment.tsx src/assessment/pretest.ts

ใช้ Build Command npm run build:vercel ตาม vercel.json ปิดการบังคับ Output Directory เป็น dist หากเคยตั้งค่าไว้ เพราะใช้ Vercel Build Output API ใน .vercel/output รอ Ready ของ commit ใหม่ หากตั้งค่าตัวแปรหลัง deploy ให้ Redeploy

## 3. ทดสอบ
เปิด https://data-mining-learning-seven.vercel.app/#/login เลือกสมัครสมาชิก กรอกชื่อ อีเมลจริง รหัสใหม่ 8–128 ตัวอักษร กดยืนยันผ่านลิงก์จาก Firebase แล้วกลับมาเข้าสู่ระบบ หากหาเมลไม่พบตรวจสแปม หรือเข้าสู่ระบบเพื่อขอส่งอีกครั้ง ลืมรหัสให้กรอกอีเมลแล้วกดลืมรหัสผ่าน
ทดสอบเปิด /#/lessons/3 ในหน้าต่างส่วนตัวที่ยังไม่ล็อกอิน ต้องปรากฏหน้าล็อกอิน เมื่อเข้าสู่ระบบแล้วจะกลับไปหน้าบทเรียน บัญชีนี้ใช้ได้ข้ามเครื่อง แต่คะแนนและการเรียนเก็บในเบราว์เซอร์แยกตามบัญชี ล้างข้อมูลแล้วสูญหายได้ ไม่เหมาะใช้เป็นหลักฐานสอบจริง ไม่มีระบบรวมคะแนนอาจารย์
เซสชันหมดอายุประมาณ 58 นาที ให้เข้าสู่ระบบใหม่ บัญชี Firebase แยกจาก ChatGPT เว็บไซต์ไม่รับโอนรหัสผ่านเดิม
ทดสอบด้วย Node.js 22.12 ขึ้นไป โดยรัน npm ci แล้ว npm run build:vercel แล้ว node scripts/test-demo.mjs การทดสอบจำลอง Firebase ไม่มีการส่งอีเมลจริง npm run dev เปิดเฉพาะส่วนหน้าจึงไม่รองรับล็อกอินจริง

เอกสาร https://firebase.google.com/docs/auth/web/password-auth และ https://firebase.google.com/docs/reference/rest/auth
